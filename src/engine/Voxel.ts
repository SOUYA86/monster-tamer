import { type Facing, type Rgb, mix, paletteFor, parseHex } from './Color';

// Characters as tiny 3D models: a 24 x 24 x 28 grid of colored cubes ("voxels")
// that is drawn from an oblique bird's-eye camera and shaded by which way each
// face points, then reduced to a 24 x 24 pixel sprite with an outline. Because
// the model really is 3D, turning it to face any of the eight headings is
// just a rotation -- no per-direction artwork.
//
// A model is made of named parts (a leg, an arm, a head, a tail...), each its
// own grid with a pivot, so it can be posed: a pose moves, turns and squashes
// individual parts (and the whole body), which is how the idle and attack
// animations work. Every frame is built by posing the parts, merging them into
// one grid and ray casting that.
//
// Model space (what the authoring helpers below use): x is to the character's
// right, y is "forward" into the screen, z is up, and the character stands
// with its feet on z = 0 at x = y = 0. Its front is -y, i.e. facing the camera
// when it is heading down the map.

// The models are described in units (24 x 24 x 28 of them, see VoxelModels.ts); each unit is RES
// cubes across, so the shapes come out RES times as fine: rounder bodies, smoother outlines, and
// shading that follows the curve instead of the blocks.
// (The large ones of a battle are made of cubes half that size again: see inWideGrid.)
const PLAIN = 2;
let RES = PLAIN;
let NX = 24 * RES;
let NY = 24 * RES;
let NZ = 28 * RES;
let HALF_X = NX / 2;
let HALF_Y = NY / 2;
let CELLS = NX * NY * NZ;

const PIXELS = 24 * PLAIN;

// Runs `f` with a wider grid and picture, so that a long one seen from the side keeps its tail (and its wings, spread).
// A model is built, posed and drawn all in one grid or all in the other: see Voxels.wide.
// With `res` 4 the cubes are half as large, for what is drawn large.
export function inWideGrid<T>(f: () => T, res = PLAIN): T {
  const set = (units: number, r: number) => {
    RES = r;
    NX = NY = units * r;
    NZ = (units > 24 ? 30 : 28) * r;
    HALF_X = HALF_Y = NX / 2;
    CELLS = NX * NY * NZ;
  };
  set(36, res);
  try { return f(); } finally { set(24, PLAIN); }
}
// The room a figure is posed in: wider and higher than the one its parts are made in, and with some below the
// ground, so that nothing of it is cut off however far it leans, reaches or leaps. (Posing puts it there, see
// composePose; what looks at the posed figure is run by onStage.)
interface Stage { across: number; high: number; below: number }
export const BATTLE_STAGE: Stage = { across: 52, high: 57, below: 15 };
export const FIELD_STAGE: Stage = { across: 40, high: 38, below: 6 };
// The room there is around the 48 x 68 pixels that a figure on the map stands in, for what reaches out of them.
export const MARGIN = { x: 20, top: 8, bottom: 24 };
let LIFT = 0; // the cubes below the ground
export function onStage<T>(stage: Stage, f: () => T): T {
  const was = [NX, NZ];
  const set = (x: number, z: number, lift: number) => {
    NX = NY = x;
    NZ = z;
    HALF_X = HALF_Y = x / 2;
    CELLS = NX * NY * NZ;
    LIFT = lift;
  };
  set(stage.across * RES, stage.high * RES, stage.below * RES);
  try { return f(); } finally { set(was[0], was[1], 0); }
}
export const gridNow = () => ({ NX, NY, NZ, RES, LIFT });
// The rows a character's sprite has above its tile: the camera looks down, so a tall figure's head rises past the
// top of a square image. (Items stay low, and square.)
export const HEADROOM = 10 * PLAIN;

// Camera: looking down at this angle above the horizon.
const ELEVATION = (36 * Math.PI) / 180;
// The pixel row where the model's ground center (0, 0, 0) lands.
const GROUND_ROW = 21 * PLAIN;

// Light comes from the upper left, a little toward the viewer.
export const LIGHT = (() => {
  const l: [number, number, number] = [-0.45, -0.5, 0.75];
  const len = Math.hypot(...l);
  return l.map((v) => v / len) as [number, number, number];
})();

type Vec3 = [number, number, number];

// How one part (or the whole figure, under the key '*') is moved this frame:
// scale, then rotate (about x, then y, then z), then shift -- all about the
// part's pivot (the ground center for '*'). Everything defaults to "no change".
export interface PartPose {
  dx?: number;
  dy?: number;
  dz?: number;
  rx?: number;
  ry?: number;
  rz?: number;
  sx?: number;
  sy?: number;
  sz?: number;
}

export type Pose = Record<string, PartPose>;

// A point of a thick curve: where it is, and its half-width and half-height there.
export type Knot = [x: number, y: number, z: number, w: number, h: number];
// The smooth curve through such points, as many short stretches.
export function course(pts: Knot[], each = 1.1): Knot[] {
  const out: Knot[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const steps = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]) / each));
    for (let q = 0; q < steps; q++) {
      const u = q / steps;
      out.push(p1.map((_, c) => {
        if (c > 2) { const e = u * u * (3 - 2 * u); return p1[c] + (p2[c] - p1[c]) * e; }
        return 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * u + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * u * u + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * u * u * u);
      }) as Knot);
    }
  }
  out.push([...pts[pts.length - 1]] as Knot);
  return out;
}

// An eye whose pupil is not drawn but put, frame by frame, where it looks at the viewer (see Voxels.gazing and
// composePose): the ball and its color, which way it looks by itself, and the pupil's color and size (as parts of the ball's).
interface Eye { c: Vec3; r: Vec3; ball: number; ahead: Vec3; pupil: number; w: number; h: number; iris?: { mat: number; w: number; h: number }; open?: Vec3[] }

interface Part {
  name: string;
  pivot: Vec3;
  cells: Uint8Array;
  blocks?: Uint8Array;
  eyes?: Eye[];
  // Bounds of the filled cells, in cell indices (inclusive); null if empty.
  bounds: { i0: number; i1: number; j0: number; j1: number; k0: number; k1: number } | null;
}

export interface Outline { name: string; pivot: Vec3; lo: Vec3; hi: Vec3; mid: Vec3; count: number }

export class Voxels {
  readonly parts: Part[] = [];
  // Called with a phase in [0, 1) -- looped -- for the always-on idle motion,
  // and with attack progress in [0, 1] for the attack motion.
  idle: (t: number) => Pose = () => ({});
  attack: (t: number) => Pose = () => ({});
  // Walking along the map, with a phase in [0, 1) for one stride (two steps); null: see Sprite.walkPose.
  walk: ((t: number) => Pose) | null = null;
  // While true, every shape is also drawn mirrored left/right, so one
  // description makes a symmetric pair (ears, horns, eyes...).
  private mirroring = false;
  // While true, shapes are drawn mirrored *instead*, see pair().
  private flipped = false;
  // Multiplies every position and size passed to the shape helpers below, so a
  // small creature can be described at its natural proportions and then drawn
  // bigger. Sizes of painted details (w, h, d) are left alone.
  scale = 1;
  private current!: Part;
  private merged: Uint8Array | null = null;

  // A model is only described here; its cubes are put together by ready(), the first time it is drawn. (All of them at
  // once, as the game starts, would take many seconds and hundreds of megabytes.)
  constructor(private build: ((m: Voxels) => void) | null) {
    this.source = build;
  }
  private readonly source: ((m: Voxels) => void) | null;
  private twins = new Map<string, Voxels>();
  // The same model for the wider grid (only to be used inside inWideGrid), with what `more` adds to it the first time.
  wide(more?: (m: Voxels) => void): Voxels {
    const key = `${RES}${more ? '+' : ''}`;
    let twin = this.twins.get(key);
    if (!twin) {
      this.twins.set(key, (twin = new Voxels((m) => { this.source?.(m); more?.(m); })));
      twin.gazing = !!more;
    }
    return twin;
  }
  // Lets go of the one of the finest cubes (some tens of megabytes).
  forget(): void {
    this.twins.delete('4+');
  }
  // Whether it does not fit in the plain grid (a long tail, wings): it is cut off at its sides or its top.
  private isCut: boolean | null = null;
  get cut(): boolean {
    return (this.isCut ??= this.ready().parts.some((p) => {
      const b = boundsOf(p);
      return !!b && (b.i0 === 0 || b.j0 === 0 || b.i1 === NX - 1 || b.j1 === NY - 1 || b.k1 === NZ - 1);
    }));
  }

  ready(): this {
    if (this.build) {
      const build = this.build;
      this.build = null;
      this.current = this.newPart('body', [0, 0, 0]);
      build(this);
    }
    return this;
  }

  // What the model is made of, in units: each part's joint, its bounds, its middle and how many cubes it has.
  private outline: Outline[] | null = null;
  shape(): Outline[] {
    return (this.outline ??= this.ready().parts.flatMap((p) => {
      const b = boundsOf(p);
      if (!b) return [];
      let n = 0, x = 0, y = 0, z = 0;
      for (let k = b.k0; k <= b.k1; k++) for (let j = b.j0; j <= b.j1; j++) for (let i = b.i0; i <= b.i1; i++) {
        if (p.cells[this.index(i, j, k)]) { n++; x += i; y += j; z += k; }
      }
      const at = (i: number, j: number, k: number): Vec3 => [(i - HALF_X) / RES, (j - HALF_Y) / RES, k / RES];
      return [{ name: p.name, pivot: p.pivot.map((v) => v / RES) as Vec3, lo: at(b.i0, b.j0, b.k0), hi: at(b.i1 + 1, b.j1 + 1, b.k1 + 1), mid: at(x / n + 0.5, y / n + 0.5, z / n + 0.5), count: n }];
    }));
  }

  private newPart(name: string, pivot: Vec3): Part {
    const part: Part = { name, pivot, cells: new Uint8Array(CELLS), bounds: null };
    this.parts.push(part);
    return part;
  }

  // Draws into the named part (created on first use). `pivot` is the point it
  // turns about, in model coordinates.
  part(name: string, pivot: Vec3, draw: () => void): void {
    const previous = this.current;
    const existing = this.parts.find((p) => p.name === name);
    const k = this.scale * RES;
    this.current = existing ?? this.newPart(name, [pivot[0] * k, pivot[1] * k, pivot[2] * k]);
    draw();
    this.current = previous;
  }

  // A left/right pair of parts, `name.R` (drawn as given, +x) and `name.L` (the
  // same drawing mirrored), so the two sides can move independently.
  pair(name: string, pivot: Vec3, draw: () => void): void {
    this.part(`${name}.R`, pivot, draw);
    this.flipped = true;
    this.part(`${name}.L`, [-pivot[0], pivot[1], pivot[2]], draw);
    this.flipped = false;
  }

  sym(draw: () => void): void {
    this.mirroring = true;
    draw();
    this.mirroring = false;
  }

  private index(i: number, j: number, k: number): number {
    return (k * NY + j) * NX + i;
  }

  private set(i: number, j: number, k: number, mat: string, part: Part = this.current): void {
    if (i < 0 || j < 0 || k < 0 || i >= NX || j >= NY || k >= NZ) return;
    part.cells[this.index(i, j, k)] = mat === '.' ? 0 : mat.charCodeAt(0);
    part.bounds = null;
    part.blocks = undefined;
    this.merged = null;
  }

  // Fills the cubes `pred` says are inside a shape. Only those between (xa, ya, za) and (xb, yb, zb), given in either
  // order, with `r` more on every side, are asked: the shape must lie within that.
  private fill(xa: number, xb: number, ya: number, yb: number, za: number, zb: number, r: number, pred: (x: number, y: number, z: number) => boolean, mat: string): void {
    const m = Math.abs(r) + 1; // (one to spare, for rounding)
    const i0 = Math.max(0, Math.floor(Math.min(xa, xb) - m + HALF_X)), i1 = Math.min(NX - 1, Math.ceil(Math.max(xa, xb) + m + HALF_X));
    const j0 = Math.max(0, Math.floor(Math.min(ya, yb) - m + HALF_Y)), j1 = Math.min(NY - 1, Math.ceil(Math.max(ya, yb) + m + HALF_Y));
    const k0 = Math.max(0, Math.floor(Math.min(za, zb) - m)), k1 = Math.min(NZ - 1, Math.ceil(Math.max(za, zb) + m));
    for (let k = k0; k <= k1; k++) {
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          if (pred(i + 0.5 - HALF_X, j + 0.5 - HALF_Y, k + 0.5)) this.set(i, j, k, mat);
        }
      }
    }
  }

  // Runs a shape once as given (or mirrored, inside pair()), and again mirrored
  // if sym() is active.
  private each(x: number, draw: (cx: number) => void): void {
    const sign = this.flipped ? -1 : 1;
    draw(x * sign);
    if (this.mirroring && x !== 0) draw(-x * sign);
  }

  // While true (the model for a battle), a pupil is not drawn: what there is of the eye is kept in its part's `eyes`.
  // A pupil is known by what it is: a small black ball set into the front of the larger, bright one just drawn.
  private gazing = false;
  private balls: Array<{ c: Vec3; r: Vec3; mat: string; part: Part }> = [];
  readonly pupils: string[] = []; // (what was taken for one, for the tools)
  private takenForPupil(c: Vec3, r: Vec3, mat: string, sure: boolean): boolean {
    if (mat === 'k' || sure) {
      for (let q = this.balls.length - 1; q >= 0; q--) {
        const b = this.balls[q];
        if (sure && q < this.balls.length - 1) break;
        if (b.part !== this.current || b.mat === 'k') continue;
        const d = [0, 1, 2].map((i) => (c[i] - b.c[i]) / b.r[i]) as Vec3, far = Math.hypot(...d);
        const w = r[0] / b.r[0], h = r[2] / b.r[2];
        if (far < 0.35 || far > 1.45 || d[1] > -0.25 || (!sure && (w < 0.2 || w > 0.55 || h < 0.45 || h > 0.95))) continue;
        // (an iris, itself set into a white ball: it goes round with the pupil, and what was drawn of it turns white)
        const o = this.balls[q - 1], t = !sure && o && o.part === b.part && o.mat === 'w' ? [0, 1, 2].map((i) => (b.c[i] - o.c[i]) / o.r[i]) as Vec3 : null;
        const iw = t ? b.r[0] / o.r[0] : 0, ih = t ? b.r[2] / o.r[2] : 0;
        if (t && t[1] < -0.2 && Math.hypot(...t) < 1.45 && iw > 0.3 && iw < 0.85) {
          this.each(b.c[0], (ox) => this.fill(ox - b.r[0], ox + b.r[0], b.c[1] - b.r[1], b.c[1] + b.r[1], b.c[2] - b.r[2], b.c[2] + b.r[2], 0, (x, y, z) => ((x - ox) / b.r[0]) ** 2 + ((y - b.c[1]) / b.r[1]) ** 2 + ((z - b.c[2]) / b.r[2]) ** 2 <= 1, 'w'));
          const l = Math.hypot(...t), big = (s: number): Eye => ({ c: [o.c[0] * s + HALF_X, o.c[1] + HALF_Y, o.c[2]], r: o.r, ball: 119, ahead: [(t[0] / l) * s, t[1] / l, t[2] / l], pupil: mat.charCodeAt(0), w: (r[0] / o.r[0]) * 1.05, h: (r[2] / o.r[2]) * 1.05, iris: { mat: b.mat.charCodeAt(0), w: iw * 1.02, h: ih * 1.02 } });
          const s = this.flipped ? -1 : 1;
          (this.current.eyes ??= []).push(big(s));
          if (this.mirroring && c[0] !== 0) this.current.eyes.push(big(-s));
          this.pupils.push(`${this.current.name} iris ${b.mat} ${iw.toFixed(2)} x ${ih.toFixed(2)}`);
          return true;
        }
        // (in a small eye it is broader for its size: less than a few cubes would be lost in the smoothing)
        const eye = (s: number): Eye => ({ c: [b.c[0] * s + HALF_X, b.c[1] + HALF_Y, b.c[2]], r: b.r, ball: b.mat.charCodeAt(0), ahead: [(d[0] / far) * s, d[1] / far, d[2] / far], pupil: mat.charCodeAt(0), w: Math.min(0.72, Math.max(0.34, w * 1.1, Math.min(0.6, 1.6 / b.r[0]))), h: Math.min(0.78, Math.max(0.36, h * 1.05)) });
        const s = this.flipped ? -1 : 1;
        (this.current.eyes ??= []).push(eye(s));
        if (this.mirroring && c[0] !== 0) this.current.eyes.push(eye(-s));
        this.pupils.push(`${this.current.name} ${b.mat} ball ${b.r.map((v) => (v / RES).toFixed(1))} pupil ${w.toFixed(2)} x ${h.toFixed(2)} at ${d.map((v) => v.toFixed(2))}`);
        return true;
      }
    }
    this.balls.push({ c, r, mat, part: this.current });
    if (this.balls.length > 3) this.balls.shift();
    return false;
  }

  // An ellipsoid centered at (cx, cy, cz) with the given radii. (`pupil`: it is one, though it is not black.)
  ell(cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, mat: string, pupil = false): void {
    const k = this.scale * RES;
    [cx, cy, cz, rx, ry, rz] = [cx * k, cy * k, cz * k, rx * k, ry * k, rz * k];
    if (this.gazing && this.takenForPupil([cx, cy, cz], [rx, ry, rz], mat, pupil)) return;
    this.each(cx, (ox) =>
      this.fill(ox - rx, ox + rx, cy - ry, cy + ry, cz - rz, cz + rz, 0, (x, y, z) => ((x - ox) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2 <= 1, mat),
    );
  }

  // An axis-aligned box between two corners.
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mat: string): void {
    const k = this.scale * RES;
    [x0, y0, z0, x1, y1, z1] = [x0 * k, y0 * k, z0 * k, x1 * k, y1 * k, z1 * k];
    const sign = this.flipped ? -1 : 1;
    const draw = (a: number, b: number): void => {
      const lo = Math.min(a, b) * sign;
      const hi = Math.max(a, b) * sign;
      const xl = Math.min(lo, hi);
      const xh = Math.max(lo, hi);
      this.fill(
        xl, xh, y0, y1, z0, z1, 0,
        (x, y, z) => x >= xl && x <= xh && y >= Math.min(y0, y1) && y <= Math.max(y0, y1) && z >= z0 && z <= z1,
        mat,
      );
    };
    draw(x0, x1);
    if (this.mirroring && !(x0 === -x1)) draw(-x0, -x1);
  }

  // An upright cylinder.
  cyl(cx: number, cy: number, z0: number, z1: number, r: number, mat: string): void {
    const k = this.scale * RES;
    [cx, cy, z0, z1, r] = [cx * k, cy * k, z0 * k, z1 * k, r * k];
    this.each(cx, (ox) => this.fill(ox, ox, cy, cy, z0, z1, r, (x, y, z) => z >= z0 && z <= z1 && (x - ox) ** 2 + (y - cy) ** 2 <= r * r, mat));
  }

  // An upright cone: radius r at z0, shrinking to a point at z1 (which may be below z0: a cone hanging
  // down, like a fang).
  cone(cx: number, cy: number, z0: number, z1: number, r: number, mat: string): void {
    const k = this.scale * RES;
    [cx, cy, z0, z1, r] = [cx * k, cy * k, z0 * k, z1 * k, r * k];
    if (z0 === z1) return;
    const [lo, hi] = z0 < z1 ? [z0, z1] : [z1, z0];
    this.each(cx, (ox) =>
      this.fill(ox, ox, cy, cy, lo, hi, r, (x, y, z) => {
        if (z < lo || z > hi) return false;
        const rr = r * (1 - (z - z0) / (z1 - z0));
        return (x - ox) ** 2 + (y - cy) ** 2 <= rr * rr;
      }, mat),
    );
  }

  // The two sides a shape is drawn on: as given (or mirrored, inside pair()), and also the other
  // side when sym() is active and the shape is not itself centered.
  private sides(centered: boolean): number[] {
    const s = this.flipped ? -1 : 1;
    return this.mirroring && !centered ? [s, -s] : [s];
  }

  // A solid of revolution about the vertical axis through (cx, cy): `profile` is [height, radius]
  // pairs from the bottom up, the radius in between worked out in a straight line. Bottles, bells...
  lathe(cx: number, cy: number, profile: Array<[number, number]>, mat: string): void {
    const k = this.scale * RES;
    const prof = profile.map(([z, r]) => [z * k, r * k]);
    [cx, cy] = [cx * k, cy * k];
    const widest = Math.max(...prof.map(([, r]) => Math.abs(r)));
    this.each(cx, (ox) =>
      this.fill(ox, ox, cy, cy, prof[0][0], prof[prof.length - 1][0], widest, (x, y, z) => {
        if (z < prof[0][0] || z > prof[prof.length - 1][0]) return false;
        let i = 0;
        while (i < prof.length - 2 && z > prof[i + 1][0]) i++;
        const [z0, r0] = prof[i];
        const [z1, r1] = prof[i + 1];
        const r = z1 === z0 ? r1 : r0 + ((r1 - r0) * (z - z0)) / (z1 - z0);
        return (x - ox) ** 2 + (y - cy) ** 2 <= r * r;
      }, mat),
    );
  }

  // A thick straight rod from one point to another, with round ends.
  rod(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r: number, mat: string): void {
    const k = this.scale * RES;
    [x0, y0, z0, x1, y1, z1, r] = [x0 * k, y0 * k, z0 * k, x1 * k, y1 * k, z1 * k, r * k];
    const d: Vec3 = [x1 - x0, y1 - y0, z1 - z0];
    const len2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1;
    for (const s of this.sides(x0 === 0 && x1 === 0)) {
      this.fill(x0 * s, x1 * s, y0, y1, z0, z1, r, (x, y, z) => {
        const p: Vec3 = [x * s - x0, y - y0, z - z0];
        const t = Math.max(0, Math.min(1, (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / len2));
        return (p[0] - d[0] * t) ** 2 + (p[1] - d[1] * t) ** 2 + (p[2] - d[2] * t) ** 2 <= r * r;
      }, mat);
    }
  }

  // A limb: a rod whose thickness runs from r0 at the first point to r1 at the second, with round ends.
  // An arm from shoulder to wrist, a leg from hip to ankle, a tail thinning out.
  limb(x0: number, y0: number, z0: number, r0: number, x1: number, y1: number, z1: number, r1: number, mat: string): void {
    const k = this.scale * RES;
    [x0, y0, z0, r0, x1, y1, z1, r1] = [x0 * k, y0 * k, z0 * k, r0 * k, x1 * k, y1 * k, z1 * k, r1 * k];
    const d: Vec3 = [x1 - x0, y1 - y0, z1 - z0];
    const len2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1;
    for (const s of this.sides(x0 === 0 && x1 === 0)) {
      this.fill(x0 * s, x1 * s, y0, y1, z0, z1, Math.max(Math.abs(r0), Math.abs(r1)), (x, y, z) => {
        const p: Vec3 = [x * s - x0, y - y0, z - z0];
        const t = Math.max(0, Math.min(1, (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / len2));
        const r = r0 + (r1 - r0) * t;
        return (p[0] - d[0] * t) ** 2 + (p[1] - d[1] * t) ** 2 + (p[2] - d[2] * t) ** 2 <= r * r;
      }, mat);
    }
  }

  // A body, neck, tail, snout...: a thick curve through the given points, each with the half-width (sideways, level with
  // the ground) and the half-height (the other way) there; in between they follow a smooth curve. `e` as in hull().
  spine(pts: Knot[], mat: string, e = 2): void {
    const k = this.scale * RES;
    const line = course(pts).map((q) => q.map((v) => v * k) as Knot);
    for (const s of this.sides(pts.every((q) => q[0] === 0))) {
      for (let n = 0; n < line.length - 1; n++) {
        const [x0, y0, z0, w0, h0] = line[n];
        const [x1, y1, z1, w1, h1] = line[n + 1];
        const len = Math.hypot(x1 - x0, y1 - y0, z1 - z0);
        if (len < 1e-6) continue;
        const d: Vec3 = [(x1 - x0) / len, (y1 - y0) / len, (z1 - z0) / len];
        const sl = Math.hypot(d[0], d[1]);
        const side: Vec3 = sl < 0.08 ? [1, 0, 0] : [-d[1] / sl, d[0] / sl, 0];
        const up: Vec3 = [d[1] * side[2] - d[2] * side[1], d[2] * side[0] - d[0] * side[2], d[0] * side[1] - d[1] * side[0]];
        this.fill(x0 * s, x1 * s, y0, y1, z0, z1, Math.max(w0, w1, h0, h1), (x, y, z) => {
          const px = x * s - x0, py = y - y0, pz = z - z0;
          const t = px * d[0] + py * d[1] + pz * d[2];
          const u = Math.max(0, Math.min(1, t / len));
          const w = w0 + (w1 - w0) * u, h = h0 + (h1 - h0) * u;
          const past = t < 0 ? -t : t > len ? t - len : 0;
          const a = Math.abs(px * side[0] + py * side[1] + pz * side[2]) / w, b = Math.abs(px * up[0] + py * up[1] + pz * up[2]) / h, c = past / Math.min(w, h);
          return a <= 1 && b <= 1 && c <= 1 && (e === 2 ? a * a + b * b : a ** e + b ** e) + c * c <= 1;
        }, mat);
      }
    }
  }

  // A triangle of a sheet `th` thick: a wing's skin, a fin, a plate.
  sheet(a: Vec3, b: Vec3, c: Vec3, th: number, mat: string): void {
    const k = this.scale * RES;
    const [A, B, C] = [a, b, c].map((p) => p.map((v) => v * k) as Vec3);
    const u: Vec3 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v: Vec3 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const n: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const nn = n[0] ** 2 + n[1] ** 2 + n[2] ** 2;
    if (nn < 1e-6) return;
    const half = Math.max(0.55, (th * k) / 2) * Math.sqrt(nn);
    const uu = u[0] ** 2 + u[1] ** 2 + u[2] ** 2, vv = v[0] ** 2 + v[1] ** 2 + v[2] ** 2, uv = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
    const det = uu * vv - uv * uv;
    const lo = (i: number) => Math.min(A[i], B[i], C[i]), hi = (i: number) => Math.max(A[i], B[i], C[i]);
    for (const s of this.sides(a[0] === 0 && b[0] === 0 && c[0] === 0)) {
      this.fill(lo(0) * s, hi(0) * s, lo(1), hi(1), lo(2), hi(2), th * k, (x, y, z) => {
        const px = x * s - A[0], py = y - A[1], pz = z - A[2];
        if (Math.abs(px * n[0] + py * n[1] + pz * n[2]) > half) return false;
        const pu = px * u[0] + py * u[1] + pz * u[2], pv = px * v[0] + py * v[1] + pz * v[2];
        const g = (pu * vv - pv * uv) / det, h = (pv * uu - pu * uv) / det;
        return g >= -0.02 && h >= -0.02 && g + h <= 1.02;
      }, mat);
    }
  }

  // Colors the cubes of this part anew: `f` is given where each is (x as on the right side, in pair()) and its material.
  recolor(f: (x: number, y: number, z: number, mat: string) => string): void {
    const part = this.current;
    const b = boundsOf(part);
    if (!b) return;
    const k = this.scale * RES, s = this.flipped ? -1 : 1;
    for (let q = b.k0; q <= b.k1; q++) for (let j = b.j0; j <= b.j1; j++) for (let i = b.i0; i <= b.i1; i++) {
      const n = this.index(i, j, q);
      const was = part.cells[n];
      if (was) { const c = f(((i + 0.5 - HALF_X) * s) / k, (j + 0.5 - HALF_Y) / k, (q + 0.5) / k, String.fromCharCode(was)); part.cells[n] = c === '.' ? 0 : c.charCodeAt(0); }
    }
    this.merged = null;
  }

  // A body: cross-sections stacked up the vertical axis through (cx, cy). `profile` is [height, half-width,
  // half-depth, and optionally how far forward (+) or back (-) of the axis that section sits] from the bottom up;
  // in between they follow a smooth curve through the sections given. Each cross-section is an ellipse squared off
  // by `e` (2 is an ellipse; higher is boxier, still with round corners).
  hull(cx: number, cy: number, profile: Array<[number, number, number, number?]>, mat: string, e = 2): void {
    const k = this.scale * RES;
    const prof = profile.map(([z, rx, ry, fwd]) => [z * k, rx * k, ry * k, -(fwd ?? 0) * k]);
    [cx, cy] = [cx * k, cy * k];
    const n = prof.length;
    // A Catmull-Rom curve through the sections (the ends repeat themselves).
    const at = (i: number, c: number, u: number): number => {
      const p0 = prof[Math.max(0, i - 1)][c];
      const p1 = prof[i][c];
      const p2 = prof[i + 1][c];
      const p3 = prof[Math.min(n - 1, i + 2)][c];
      return 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u);
    };
    // (the curve may swing past its sections, by a quarter of the widest at the most)
    const most = (c: number): number => 1.25 * Math.max(...prof.map((p) => Math.abs(p[c])));
    const wide = most(1);
    const deep = most(2) + most(3);
    this.each(cx, (ox) =>
      this.fill(ox - wide, ox + wide, cy - deep, cy + deep, prof[0][0], prof[n - 1][0], 0, (x, y, z) => {
        if (z < prof[0][0] || z > prof[n - 1][0]) return false;
        let i = 0;
        while (i < n - 2 && z > prof[i + 1][0]) i++;
        const u = (z - prof[i][0]) / (prof[i + 1][0] - prof[i][0] || 1);
        const rx = at(i, 1, u);
        const ry = at(i, 2, u);
        if (rx <= 0 || ry <= 0) return false;
        return Math.abs((x - ox) / rx) ** e + Math.abs((y - cy - at(i, 3, u)) / ry) ** e <= 1;
      }, mat),
    );
  }

  // A box with its edges and corners rounded off by `r`: hewn stone, a pack, a block of anything not razor sharp.
  rbox(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r: number, mat: string): void {
    const k = this.scale * RES;
    [x0, y0, z0, x1, y1, z1, r] = [x0 * k, y0 * k, z0 * k, x1 * k, y1 * k, z1 * k, r * k];
    const c: Vec3 = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
    const h: Vec3 = [Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, Math.abs(z1 - z0) / 2];
    r = Math.min(r, h[0], h[1], h[2]);
    for (const s of this.sides(x0 === -x1)) {
      this.fill(x0 * s, x1 * s, y0, y1, z0, z1, 0, (x, y, z) => {
        const qx = Math.max(0, Math.abs(x * s - c[0]) - (h[0] - r));
        const qy = Math.max(0, Math.abs(y - c[1]) - (h[1] - r));
        const qz = Math.max(0, Math.abs(z - c[2]) - (h[2] - r));
        return qx * qx + qy * qy + qz * qz <= r * r;
      }, mat);
    }
  }

  // A flat bar from one point to another, `w` wide (sideways, level with the ground) and `h` thick
  // (the other way): a blade. With `tip`, the last stretch of that length narrows to a point.
  beam(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, w: number, h: number, mat: string, tip = 0): void {
    const k = this.scale * RES;
    [x0, y0, z0, x1, y1, z1, w, h, tip] = [x0 * k, y0 * k, z0 * k, x1 * k, y1 * k, z1 * k, w * k, h * k, tip * k];
    const len = Math.hypot(x1 - x0, y1 - y0, z1 - z0) || 1;
    const d: Vec3 = [(x1 - x0) / len, (y1 - y0) / len, (z1 - z0) / len];
    let side: Vec3 = [-d[1], d[0], 0];
    const sl = Math.hypot(side[0], side[1]);
    side = sl < 1e-6 ? [1, 0, 0] : [side[0] / sl, side[1] / sl, 0];
    const up: Vec3 = [
      d[1] * side[2] - d[2] * side[1],
      d[2] * side[0] - d[0] * side[2],
      d[0] * side[1] - d[1] * side[0],
    ];
    for (const s of this.sides(x0 === 0 && x1 === 0)) {
      this.fill(x0 * s, x1 * s, y0, y1, z0, z1, (Math.abs(w) + Math.abs(h)) / 2, (x, y, z) => {
        const p: Vec3 = [x * s - x0, y - y0, z - z0];
        const t = p[0] * d[0] + p[1] * d[1] + p[2] * d[2];
        if (t < 0 || t > len) return false;
        let half = w / 2;
        if (tip > 0 && t > len - tip) half *= (len - t) / tip;
        return Math.abs(p[0] * side[0] + p[1] * side[1] + p[2] * side[2]) <= half &&
          Math.abs(p[0] * up[0] + p[1] * up[1] + p[2] * up[2]) <= h / 2;
      }, mat);
    }
  }

  // Recolors the cubes of this part that already lie inside a box (e.g. the opening of a helmet).
  tint(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mat: string): void {
    const k = this.scale * RES;
    [x0, y0, z0, x1, y1, z1] = [x0 * k, y0 * k, z0 * k, x1 * k, y1 * k, z1 * k];
    const part = this.current;
    for (const s of this.sides(x0 === -x1)) {
      const xl = Math.min(x0 * s, x1 * s);
      const xh = Math.max(x0 * s, x1 * s);
      this.fill(xl, xh, y0, y1, z0, z1, 0, (x, y, z) =>
        x >= xl && x <= xh && y >= Math.min(y0, y1) && y <= Math.max(y0, y1) && z >= z0 && z <= z1 &&
        part.cells[this.index(x - 0.5 + HALF_X, y - 0.5 + HALF_Y, z - 0.5)] !== 0, mat);
    }
  }

  // Colors the cubes facing the front: for each column in the w x h window
  // (left edge x, bottom z), the first solid cube seen from the front -- in
  // whichever part it belongs to.
  paintFront(x: number, z: number, mat: string, w = 1, h = 1): void {
    x *= this.scale * RES;
    z *= this.scale * RES;
    w *= RES;
    h *= RES;
    // (eyes and spots are round, where the cubes are fine enough for it)
    const round = RES > PLAIN && w >= RES && h >= RES && w <= RES * 5 && h <= RES * 5;
    const one = (left: number): void => {
      for (let a = 0; a < w; a++) {
        for (let b = 0; b < h; b++) {
          const i = Math.floor(left + a + HALF_X);
          const k = Math.floor(z + b);
          if (round && ((a + 0.5) / w * 2 - 1) ** 2 + ((b + 0.5) / h * 2 - 1) ** 2 > 1.12) continue;
          if (i < 0 || i >= NX || k < 0 || k >= NZ) continue;
          for (let j = 0; j < NY; j++) {
            const owner = this.parts.find((p) => p.cells[this.index(i, j, k)]);
            if (owner) {
              this.set(i, j, k, mat, owner);
              // (among fine cubes a little deeper, so that it has no holes when it is turned)
              if (RES > PLAIN) for (let q = 1; q < RES - 1 && j + q < NY && owner.cells[this.index(i, j + q, k)]; q++) this.set(i, j + q, k, mat, owner);
              break;
            }
          }
        }
      }
    };
    const sign = this.flipped ? -1 : 1;
    one(sign < 0 ? -x - w : x);
    if (this.mirroring && x !== -w / 2) one(sign < 0 ? x : -x - w);
  }

  // Colors the topmost cube in each column of a w x d window (left edge x,
  // front edge y).
  paintTop(x: number, y: number, mat: string, w = 1, d = 1): void {
    x *= this.scale * RES;
    y *= this.scale * RES;
    w *= RES;
    d *= RES;
    const one = (left: number): void => {
      for (let a = 0; a < w; a++) {
        for (let b = 0; b < d; b++) {
          const i = Math.floor(left + a + HALF_X);
          const j = Math.floor(y + b + HALF_Y);
          if (i < 0 || i >= NX || j < 0 || j >= NY) continue;
          for (let k = NZ - 1; k >= 0; k--) {
            const owner = this.parts.find((p) => p.cells[this.index(i, j, k)]);
            if (owner) {
              this.set(i, j, k, mat, owner);
              if (RES > PLAIN) for (let q = 1; q < RES - 1 && k - q >= 0 && owner.cells[this.index(i, j, k - q)]; q++) this.set(i, j, k - q, mat, owner);
              break;
            }
          }
        }
      }
    };
    const sign = this.flipped ? -1 : 1;
    one(sign < 0 ? -x - w : x);
    if (this.mirroring && x !== -w / 2) one(sign < 0 ? x : -x - w);
  }

  // All the parts merged, unposed.
  get rest(): Uint8Array {
    if (!this.merged) {
      const out = new Uint8Array(CELLS);
      for (const part of this.parts) {
        for (let n = 0; n < CELLS; n++) if (part.cells[n]) out[n] = part.cells[n];
      }
      this.merged = out;
    }
    return this.merged;
  }
}

// A part in blocks of cubes: 0 where there is nothing of it in a block or two blocks around it, 2 where all of that is
// filled, 1 between.
const BLOCK = 4;
function blocksOf(part: Part): Uint8Array {
  if (part.blocks) return part.blocks;
  const BX = NX / BLOCK, BY = NY / BLOCK, BZ = NZ / BLOCK;
  let any = new Uint8Array(BX * BY * BZ), all = new Uint8Array(BX * BY * BZ);
  const count = new Uint8Array(BX * BY * BZ);
  for (let k = 0, n = 0; k < NZ; k++) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++, n++) {
    if (part.cells[n]) count[((k >> 2) * BY + (j >> 2)) * BX + (i >> 2)]++;
  }
  for (let n = 0; n < count.length; n++) { any[n] = count[n] ? 1 : 0; all[n] = count[n] === BLOCK ** 3 ? 1 : 0; }
  // (spread, axis by axis)
  for (const [step, size] of [[1, BX], [BX, BY], [BX * BY, BZ]]) {
    const a2 = new Uint8Array(any.length), b2 = new Uint8Array(any.length);
    for (let n = 0; n < any.length; n++) {
      const at = Math.floor(n / step) % size;
      let a = 0, b = 1;
      for (let d = -2; d <= 2; d++) {
        if (at + d < 0 || at + d >= size) { b = 0; continue; }
        if (any[n + d * step]) a = 1;
        if (!all[n + d * step]) b = 0;
      }
      a2[n] = a;
      b2[n] = b;
    }
    any = a2;
    all = b2;
  }
  for (let n = 0; n < any.length; n++) if (all[n]) any[n] = 2;
  return (part.blocks = any);
}

function boundsOf(part: Part): NonNullable<Part['bounds']> | null {
  if (part.bounds) return part.bounds;
  let i0 = NX, i1 = -1, j0 = NY, j1 = -1, k0 = NZ, k1 = -1;
  for (let k = 0; k < NZ; k++) {
    for (let j = 0; j < NY; j++) {
      for (let i = 0; i < NX; i++) {
        if (!part.cells[(k * NY + j) * NX + i]) continue;
        i0 = Math.min(i0, i); i1 = Math.max(i1, i);
        j0 = Math.min(j0, j); j1 = Math.max(j1, j);
        k0 = Math.min(k0, k); k1 = Math.max(k1, k);
      }
    }
  }
  part.bounds = i1 < 0 ? null : { i0, i1, j0, j1, k0, k1 };
  return part.bounds;
}

// --- posing -------------------------------------------------------------------

interface Xform {
  c: Vec3; // pivot
  t: Vec3;
  s: Vec3;
  r: number[]; // 3x3 rotation, row-major
}

function rotation(rx: number, ry: number, rz: number): number[] {
  const [cx, sx] = [Math.cos(rx), Math.sin(rx)];
  const [cy, sy] = [Math.cos(ry), Math.sin(ry)];
  const [cz, sz] = [Math.cos(rz), Math.sin(rz)];
  // R = Rz * Ry * Rx
  return [
    cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx,
    sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx,
    -sy, cy * sx, cy * cx,
  ];
}

function xform(pose: PartPose | undefined, pivot: Vec3): Xform | null {
  if (!pose) return null;
  const s: Vec3 = [Math.max(0.05, pose.sx ?? 1), Math.max(0.05, pose.sy ?? 1), Math.max(0.05, pose.sz ?? 1)];
  const t: Vec3 = [(pose.dx ?? 0) * RES, (pose.dy ?? 0) * RES, (pose.dz ?? 0) * RES];
  const r = rotation(pose.rx ?? 0, pose.ry ?? 0, pose.rz ?? 0);
  const identity =
    s[0] === 1 && s[1] === 1 && s[2] === 1 && t[0] === 0 && t[1] === 0 && t[2] === 0 && !pose.rx && !pose.ry && !pose.rz;
  return identity ? null : { c: pivot, t, s, r };
}

function forward(x: Xform, p: Vec3): Vec3 {
  const d: Vec3 = [(p[0] - x.c[0]) * x.s[0], (p[1] - x.c[1]) * x.s[1], (p[2] - x.c[2]) * x.s[2]];
  const r = x.r;
  return [
    x.c[0] + r[0] * d[0] + r[1] * d[1] + r[2] * d[2] + x.t[0],
    x.c[1] + r[3] * d[0] + r[4] * d[1] + r[5] * d[2] + x.t[1],
    x.c[2] + r[6] * d[0] + r[7] * d[1] + r[8] * d[2] + x.t[2],
  ];
}

function inverse(x: Xform, p: Vec3, out?: Vec3): Vec3 {
  const d0 = p[0] - x.c[0] - x.t[0], d1 = p[1] - x.c[1] - x.t[1], d2 = p[2] - x.c[2] - x.t[2];
  const r = x.r; // transpose to undo the rotation
  out ??= [0, 0, 0]; // (which may be p itself)
  out[0] = x.c[0] + (r[0] * d0 + r[3] * d1 + r[6] * d2) / x.s[0];
  out[1] = x.c[1] + (r[1] * d0 + r[4] * d1 + r[7] * d2) / x.s[1];
  out[2] = x.c[2] + (r[2] * d0 + r[5] * d1 + r[8] * d2) / x.s[2];
  return out;
}

// Turning part of a figure to its right side (toward the viewer, when it is seen heading to the right): the parts it
// moves, and where a point of the turned figure was before.
export interface Turn {
  parts: RegExp;
  back: (p: Vec3) => Vec3;
  // The box that what lay in the given one is in when turned.
  reach: (lo: Vec3, hi: Vec3) => [Vec3, Vec3];
}

// A head on its joint, turned by `angle` and raised a little, set `out` cubes forward and `up` cubes higher so that it
// does not hide the chest; `thin` undoes the broadening of the picture for the face, and `size` makes it bigger.
export function turnHead(parts: RegExp, pivot: Vec3, angle: number, out: number, up: number, thin: number, size = 1): Turn {
  const x: Xform = { c: pivot, t: [0, 0, 0], s: [size, size, size], r: rotation(-0.22, 0, -angle) };
  const reach: Turn['reach'] = (lo, hi) => {
    const a: Vec3 = [Infinity, Infinity, Infinity];
    const b: Vec3 = [-Infinity, -Infinity, -Infinity];
    for (const px of [lo[0], hi[0]]) for (const py of [lo[1], hi[1]]) for (const pz of [lo[2], hi[2]]) {
      const q = forward(x, [px, py, pz]);
      const at = [q[0], pivot[1] + (q[1] - pivot[1]) / thin - out, q[2] + up];
      for (let i = 0; i < 3; i++) { a[i] = Math.min(a[i], at[i]); b[i] = Math.max(b[i], at[i]); }
    }
    return [a, b];
  };
  return { parts, reach, back: (p) => inverse(x, [p[0], pivot[1] + (p[1] + out - pivot[1]) * thin, p[2] - up]) };
}

// A neck twisted about the upright line through (cx, cy), from nothing at the height z0 to all of `angle` at z1.
export function twistNeck(parts: RegExp, cx: number, cy: number, z0: number, z1: number, angle: number): Turn {
  return {
    parts,
    reach: (lo, hi) => {
      const r = Math.max(...[lo[0], hi[0]].flatMap((x) => [lo[1], hi[1]].map((y) => Math.hypot(x - cx, y - cy))));
      return [[cx - r, cy - r, lo[2]], [cx + r, cy + r, hi[2]]];
    },
    back: (p) => {
      const a = angle * Math.max(0, Math.min(1, (p[2] - z0) / (z1 - z0)));
      const c = Math.cos(a), s = Math.sin(a);
      const x = p[0] - cx, y = p[1] - cy;
      return [cx + c * x - s * y, cy + s * x + c * y, p[2]];
    },
  };
}

// A body bent along its length: from y0 it curves over `len` cubes to `angle`, and is straight again from there on.
export function bendBody(parts: RegExp, y0: number, len: number, angle: number): Turn {
  const R = len / angle;
  const c = Math.cos(angle), s = Math.sin(angle);
  return {
    parts,
    // (behind y0 nothing moves; before it, the front comes round to the side and never further forward than it was, but
    // for the width of its outer side)
    reach: (lo, hi) => lo[1] >= y0 ? [lo, hi] : [[lo[0] - (y0 - lo[1]), lo[1] - Math.max(0, hi[0]), lo[2]], hi],
    back: (p) => {
      if (p[1] >= y0) return p;
      const x = p[0] + R;
      const f = y0 - p[1]; // (how far forward)
      const at = Math.atan2(f, x);
      if (at <= angle) return [Math.hypot(x, f) - R, y0 - at * R, p[2]];
      return [c * x + s * f - R, y0 - len - (c * f - s * x), p[2]];
    },
  };
}

// A stance (see Stance.ts): some joints turned (about a point given in units), after the part's own motion, and then the
// whole figure bent, leant and turned: where a point goes, and where it was before.
export interface Guard {
  joints: Map<string, { c: Vec3; r: number[] }>;
  forward: (p: Vec3) => Vec3;
  back: (p: Vec3) => void; // (moves the point given)
}

const unit = (v: Vec3): Vec3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
// Moves `p` nearer to the point that `back` brings to `aim` (it brings `p` itself to `at`); false when it is there.
function solve(back: (p: Vec3) => Vec3, p: Vec3, at: Vec3, aim: Vec3): boolean {
  const e = [aim[0] - at[0], aim[1] - at[1], aim[2] - at[2]];
  if (Math.hypot(...e) < 0.05) return false;
  const [a, b, c] = [0, 1, 2].map((i) => { const q: Vec3 = [...p]; q[i] += 1; const t = back(q); return [t[0] - at[0], t[1] - at[1], t[2] - at[2]]; });
  const det = (u: number[], v: number[], w: number[]): number => u[0] * (v[1] * w[2] - v[2] * w[1]) - v[0] * (u[1] * w[2] - u[2] * w[1]) + w[0] * (u[1] * v[2] - u[2] * v[1]);
  const n = det(a, b, c);
  if (Math.abs(n) < 1e-3) return false;
  p[0] += det(e, b, c) / n; p[1] += det(a, e, c) / n; p[2] += det(a, b, e) / n;
  return true;
}

// The directions in which a pupil would be seen whole: where the ball is neither sunk in the head nor under a brow.
function openOf(part: Part, e: Eye): Vec3[] {
  const N = 500, all: Vec3[] = [], bare: boolean[] = [];
  const cell = (d: Vec3, far: number, more: number): number => {
    const [x, y, z] = [0, 1, 2].map((i) => Math.floor(e.c[i] + d[i] * (e.r[i] * far + more)));
    return x < 0 || y < 0 || z < 0 || x >= NX || y >= NY || z >= NZ ? 0 : part.cells[(z * NY + y) * NX + x];
  };
  for (let i = 0; i < N; i++) {
    const z = 1 - (2 * i + 1) / N, r = Math.sqrt(1 - z * z), a = i * 2.39996;
    const d: Vec3 = [Math.cos(a) * r, Math.sin(a) * r, z], over = cell(d, 1.05, 1);
    all.push(d);
    bare.push(cell(d, 0.85, 0) === e.ball && (!over || over === e.ball));
  }
  // (how much of what is about each of them is bare)
  const share = all.map((d, i) => {
    if (!bare[i]) return 0;
    let n = 0, m = 0;
    all.forEach((q, k) => { if (d[0] * q[0] + d[1] * q[1] + d[2] * q[2] > 0.9) { n++; if (bare[k]) m++; } });
    return m / n;
  });
  const best = Math.max(...share);
  return best ? all.filter((_, i) => share[i] >= Math.min(0.75, best * 0.9)) : [e.ahead];
}
// Those of them that nothing else of the head (the snout, a cheek) hides from who looks from the direction `to`.
function inSight(part: Part, e: Eye, open: Vec3[], to: Vec3): Vec3[] {
  const seen = open.filter((q) => {
    const p = [0, 1, 2].map((i) => e.c[i] + q[i] * e.r[i] * 1.02);
    if ((q[0] * to[0]) / e.r[0] + (q[1] * to[1]) / e.r[1] + (q[2] * to[2]) / e.r[2] <= 0) return false;
    for (let t = 1; t < 9 * RES; t++) {
      const x = Math.floor(p[0] + to[0] * t), y = Math.floor(p[1] + to[1] * t), z = Math.floor(p[2] + to[2] * t);
      if (x < 0 || y < 0 || z < 0 || x >= NX || y >= NY || z >= NZ) break;
      const mat = part.cells[(z * NY + y) * NX + x];
      if (mat && mat !== e.ball) return false;
    }
    return true;
  });
  // (those at the very edge of what is seen are left out, if there are others)
  const inner = seen.filter((q) => { let n = 0; for (const o of open) if (q[0] * o[0] + q[1] * o[1] + q[2] * o[2] > 0.93 && !seen.includes(o)) n++; return n < 2; });
  return inner.length ? inner : seen.length ? seen : open;
}
// The one of them nearest to `d` (a mean of those about there, so that it glides as the head moves).
function nearest(open: Vec3[], d: Vec3): Vec3 {
  const at: Vec3 = [0, 0, 0];
  const dots = open.map((q) => q[0] * d[0] + q[1] * d[1] + q[2] * d[2]), top = Math.max(...dots);
  open.forEach((q, i) => { const w = Math.exp((dots[i] - top) * 30); at[0] += q[0] * w; at[1] += q[1] * w; at[2] += q[2] * w; });
  return unit(at);
}

// Merges a model's parts, each moved by its entry in `pose` (and everything by
// the '*' entry), into one grid. Later parts overwrite earlier ones where they
// overlap.
// With `turn`, some of the parts are turned aside after that (a head toward the viewer): see Turn. With `guard`, the
// figure takes up a stance over all this: see Guard. `watched`: the side a battle's camera sees it from, which is where its
// eyes look, however the head is held. `staged`: into a roomier grid (see onStage).
export function composePose(model: Voxels, pose: Pose, turn: Turn | null = null, guard: Guard | null = null, staged: Stage | null = null, watched: Facing | null = null): Uint8Array {
  const global = xform(pose['*'], [0, 0, 0]);
  if (!staged && !turn && !guard && !global && model.parts.every((p) => !xform(pose[p.name], p.pivot))) return model.rest;

  const [OX, OY, OZ, low] = staged ? [staged.across * RES, staged.across * RES, staged.high * RES, staged.below * RES] : [NX, NY, NZ, 0];
  const MX = OX / 2, MY = OY / 2;
  const out = new Uint8Array(OX * OY * OZ);
  const at: Vec3 = [0, 0, 0];
  // (turns and stances are reckoned in plain cubes, 2 to a unit)
  const F = PLAIN / RES;
  const G = 1 / F;
  for (const part of model.parts) {
    const local = xform(pose[part.name], part.pivot);
    const turned = turn && turn.parts.test(part.name) ? turn : null;
    const j = guard?.joints.get(part.name);
    const joint: Xform | null = j ? { c: [j.c[0] * RES, j.c[1] * RES, j.c[2] * RES], t: [0, 0, 0], s: [1, 1, 1], r: j.r } : null;
    if (!staged && !local && !global && !turned && !guard) {
      for (let n = 0; n < CELLS; n++) if (part.cells[n]) out[n] = part.cells[n];
      continue;
    }
    const b = boundsOf(part);
    if (!b) continue;
    // Where the part's bounding box ends up, to limit the search.
    let lo: Vec3 = [Infinity, Infinity, Infinity];
    let hi: Vec3 = [-Infinity, -Infinity, -Infinity];
    for (const ci of [b.i0, b.i1 + 1]) {
      for (const cj of [b.j0, b.j1 + 1]) {
        for (const ck of [b.k0, b.k1 + 1]) {
          let p: Vec3 = [ci - HALF_X, cj - HALF_Y, ck];
          if (local) p = forward(local, p);
          if (joint) p = forward(joint, p);
          if (global) p = forward(global, p);
          lo = [Math.min(lo[0], p[0]), Math.min(lo[1], p[1]), Math.min(lo[2], p[2])];
          hi = [Math.max(hi[0], p[0]), Math.max(hi[1], p[1]), Math.max(hi[2], p[2])];
        }
      }
    }
    if (turned) {
      [lo, hi] = turned.reach(lo.map((v) => v * F) as Vec3, hi.map((v) => v * F) as Vec3).map((c) => c.map((v) => v * G)) as [Vec3, Vec3];
    }
    if (guard) {
      // (it bends: more than the corners must be asked)
      const a = lo, b = hi;
      lo = [Infinity, Infinity, Infinity];
      hi = [-Infinity, -Infinity, -Infinity];
      for (let q = 0; q < 63; q++) {
        const p = guard.forward([(a[0] + ((b[0] - a[0]) * (q % 3)) / 2) * F, (a[1] + ((b[1] - a[1]) * (Math.floor(q / 3) % 3)) / 2) * F, (a[2] + ((b[2] - a[2]) * Math.floor(q / 9)) / 6) * F]).map((v) => v * G);
        for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i] - G); hi[i] = Math.max(hi[i], p[i] + G); }
      }
    }
    const i0 = Math.max(0, Math.floor(lo[0] + MX) - 1);
    const i1 = Math.min(OX - 1, Math.ceil(hi[0] + MX) + 1);
    const j0 = Math.max(0, Math.floor(lo[1] + MY) - 1);
    const j1 = Math.min(OY - 1, Math.ceil(hi[1] + MY) + 1);
    const k0 = Math.max(0, Math.floor(lo[2]) + low - 1);
    const k1 = Math.min(OZ - 1, Math.ceil(hi[2]) + low + 1);
    // Where the middle of a cube of the posed figure was in the part (in cubes of its grid).
    // (one point, moved about in place: this is run for every cube of every part of every frame)
    const from = (x: number, y: number, z: number): Vec3 => {
      let p = at;
      p[0] = x - MX;
      p[1] = y - MY;
      p[2] = z - low;
      if (guard) {
        p[0] *= F; p[1] *= F; p[2] *= F;
        guard.back(p);
        p[0] *= G; p[1] *= G; p[2] *= G;
      }
      if (global) inverse(global, p, p);
      if (turned) {
        p = turned.back([p[0] * F, p[1] * F, p[2] * F]);
        p[0] *= G; p[1] *= G; p[2] *= G;
      }
      if (joint) inverse(joint, p, p);
      if (local) inverse(local, p, p);
      p[0] += HALF_X;
      p[1] += HALF_Y;
      return p;
    };
    const looks = watched && part.eyes ? part.eyes.map((e) => {
      // Where the eye is in the posed figure: found by its parts' motions, and set right by the way back.
      let p: Vec3 = [e.c[0] - HALF_X, e.c[1] - HALF_Y, e.c[2]];
      if (local) p = forward(local, p);
      if (joint) p = forward(joint, p);
      if (turned) { const f = p.map((v) => v * F) as Vec3, [a, b] = turned.reach(f, f); p = a.map((v, i) => ((v + b[i]) / 2) * G) as Vec3; }
      if (global) p = forward(global, p);
      if (guard) p = guard.forward(p.map((v) => v * F) as Vec3).map((v) => v * G) as Vec3;
      p = [p[0] + MX, p[1] + MY, p[2] + low];
      const back = (v: Vec3): Vec3 => [...from(v[0], v[1], v[2])];
      for (let q = 0; q < 6; q++) { const at = back(p); if (!solve(back, p, at, e.c)) break; }
      // The way from there to the camera, as the head has it.
      const yaw = Math.atan2(-Math.sign(watched.dy), Math.sign(watched.dx)) + Math.PI / 2, D = NEARBY * RES, away = -D * Math.cos(LOW);
      const to: Vec3 = [Math.sin(yaw) * away + MX - p[0], Math.cos(yaw) * away + MY - p[1], AIM * RES + D * Math.sin(LOW) + low - p[2]];
      const l = Math.hypot(...to), here = back(p), there = back([p[0] + to[0] / l, p[1] + to[1] / l, p[2] + to[2] / l]);
      const d = nearest(inSight(part, e, e.open ??= openOf(part, e), unit([0, 1, 2].map((i) => there[i] - here[i]) as Vec3)), unit([0, 1, 2].map((i) => (there[i] - here[i]) / e.r[i]) as Vec3));
      const across = unit([-d[1], d[0], 0]);
      return { e, d, across, up: [across[1] * d[2], -across[0] * d[2], across[0] * d[1] - across[1] * d[0]] as Vec3 };
    }) : null;
    const seen = (mat: number, x: number, y: number, z: number): number => {
      for (const { e, d, across, up } of looks!) {
        if (mat !== e.ball) continue;
        const a = (x - e.c[0]) / e.r[0], b = (y - e.c[1]) / e.r[1], c = (z - e.c[2]) / e.r[2], l = Math.hypot(a, b, c);
        if (l > (e.iris ? 1.6 : 1.15) || l < 0.4 || a * d[0] + b * d[1] + c * d[2] < 0) continue;
        const u = (a * across[0] + b * across[1]) / l, v = (a * up[0] + b * up[1] + c * up[2]) / l;
        if ((u / e.w) ** 2 + (v / e.h) ** 2 <= 1) return e.pupil;
        if (e.iris && (u / e.iris.w) ** 2 + (v / e.iris.h) ** 2 <= 1) return e.iris.mat;
      }
      return mat;
    };
    if (RES === PLAIN) {
      for (let k = k0; k <= k1; k++) {
        for (let j = j0; j <= j1; j++) {
          for (let i = i0; i <= i1; i++) {
            const p = from(i + 0.5, j + 0.5, k + 0.5);
            const si = Math.floor(p[0]);
            const sj = Math.floor(p[1]);
            const sk = Math.floor(p[2]);
            if (si < 0 || sj < 0 || sk < 0 || si >= NX || sj >= NY || sk >= NZ) continue;
            const mat = part.cells[(sk * NY + sj) * NX + si];
            if (mat) out[(k * OY + j) * OX + i] = looks ? seen(mat, p[0], p[1], p[2]) : mat;
          }
        }
      }
      continue;
    }
    // Among fine cubes, block by block: most lie wholly outside the part, or deep inside it, where no one sees them.
    const near = blocksOf(part);
    const BX = NX / BLOCK, BY = NY / BLOCK, BZ = NZ / BLOCK;
    for (let k = k0 - (k0 % BLOCK); k <= k1; k += BLOCK) {
      for (let j = j0 - (j0 % BLOCK); j <= j1; j += BLOCK) {
        for (let i = i0 - (i0 % BLOCK); i <= i1; i += BLOCK) {
          const p = from(i + BLOCK / 2, j + BLOCK / 2, k + BLOCK / 2);
          const bi = Math.floor(p[0] / BLOCK), bj = Math.floor(p[1] / BLOCK), bk = Math.floor(p[2] / BLOCK);
          // (just past the grid's edge there may still be something at the edge)
          const inside = bi >= 0 && bj >= 0 && bk >= 0 && bi < BX && bj < BY && bk < BZ;
          if (!inside && (bi < -2 || bj < -2 || bk < -2 || bi >= BX + 2 || bj >= BY + 2 || bk >= BZ + 2)) continue;
          const state = inside ? near[(bk * BY + bj) * BX + bi] : 1;
          if (!state) continue;
          if (state === 2) {
            const mat = part.cells[(Math.floor(p[2]) * NY + Math.floor(p[1])) * NX + Math.floor(p[0])];
            for (let c = k; c < k + BLOCK; c++) for (let b2 = j; b2 < j + BLOCK; b2++) out.fill(mat, (c * OY + b2) * OX + i, (c * OY + b2) * OX + i + BLOCK);
            continue;
          }
          // (within a block the way back is as good as straight: worked out from its middle and three points beside it)
          const x = p[0], y = p[1], z = p[2];
          const h = BLOCK / 2;
          const a = from(i + BLOCK, j + h, k + h), ax = (a[0] - x) / h, ay = (a[1] - y) / h, az = (a[2] - z) / h;
          const b2 = from(i + h, j + BLOCK, k + h), bx = (b2[0] - x) / h, by = (b2[1] - y) / h, bz = (b2[2] - z) / h;
          const c = from(i + h, j + h, k + BLOCK), cx = (c[0] - x) / h, cy = (c[1] - y) / h, cz = (c[2] - z) / h;
          for (let w = 0; w < BLOCK; w++) for (let v = 0; v < BLOCK; v++) for (let u = 0; u < BLOCK; u++) {
            const du = u + 0.5 - h, dv = v + 0.5 - h, dw = w + 0.5 - h;
            const si = Math.floor(x + ax * du + bx * dv + cx * dw);
            const sj = Math.floor(y + ay * du + by * dv + cy * dw);
            const sk = Math.floor(z + az * du + bz * dv + cz * dw);
            if (si < 0 || sj < 0 || sk < 0 || si >= NX || sj >= NY || sk >= NZ) continue;
            const mat = part.cells[(sk * NY + sj) * NX + si];
            if (mat) out[((k + w) * OY + j + v) * OX + i + u] = looks ? seen(mat, si + 0.5, sj + 0.5, sk + 0.5) : mat;
          }
        }
      }
    }
  }
  return out;
}

// --- ray casting ----------------------------------------------------------------

interface Hit {
  mat: number;
  t: number;
  // The face the ray came through, in model space (-1/0/1 per axis).
  nx: number;
  ny: number;
  nz: number;
  // The cube that was hit.
  ci: number;
  cj: number;
  ck: number;
}

// A smooth surface normal at a hit cube: points away from the solid cubes
// around it, so a rounded body shades as a gentle gradient instead of the
// speckle that the raw (axis-aligned) face normals give.
// The fourth number is how much of the neighbourhood is solid (about a half on a flat face, more in
// a crease between two parts): the lighting darkens creases with it, a cheap ambient occlusion.
// (the neighbourhood, in the order it is summed: each cube's offsets, its weight and its step in the grid)
const NEAR = (() => {
  const R = 2 * PLAIN - 1;
  const dx: number[] = [];
  const dy: number[] = [];
  const dz: number[] = [];
  const w: number[] = [];
  for (let z = -R; z <= R; z++) {
    for (let y = -R; y <= R; y++) {
      for (let x = -R; x <= R; x++) {
        if (x === 0 && y === 0 && z === 0) continue;
        dx.push(x);
        dy.push(y);
        dz.push(z);
        w.push(1 / (x * x + y * y + z * z));
      }
    }
  }
  return { R, dx, dy, dz, w, n: dx.length };
})();
const NEAR_AT = new Map<number, number[]>(); // (by the grid's width)
function nearAt(): number[] {
  let at = NEAR_AT.get(NX);
  if (!at) NEAR_AT.set(NX, (at = NEAR.dx.map((x, q) => ((NEAR.dz[q] * NY + NEAR.dy[q]) * NX + x) * (RES / PLAIN))));
  return at;
}
function smoothNormal(cells: Uint8Array, hit: Hit): [number, number, number, number] {
  let gx = 0;
  let gy = 0;
  let gz = 0;
  let solid = 0;
  let total = 0;
  const { dx, dy, dz, w, n } = NEAR;
  const far = RES / PLAIN; // (among finer cubes, as far around: every other one is asked)
  const R = NEAR.R * far;
  const at = nearAt();
  const ci = hit.ci;
  const cj = hit.cj;
  const ck = hit.ck;
  const here = (ck * NY + cj) * NX + ci;
  if (ci >= R && cj >= R && ck >= R && ci < NX - R && cj < NY - R && ck < NZ - R) {
    // (well inside the grid: every neighbour is in it)
    total = n;
    for (let q = 0; q < n; q++) {
      if (!cells[here + at[q]]) continue;
      solid++;
      gx -= dx[q] * w[q];
      gy -= dy[q] * w[q];
      gz -= dz[q] * w[q];
    }
  } else {
    for (let q = 0; q < n; q++) {
      const i = ci + dx[q] * far;
      const j = cj + dy[q] * far;
      const k = ck + dz[q] * far;
      if (i < 0 || j < 0 || k < 0 || i >= NX || j >= NY || k >= NZ) continue;
      total++;
      if (!cells[here + at[q]]) continue;
      solid++;
      gx -= dx[q] * w[q];
      gy -= dy[q] * w[q];
      gz -= dz[q] * w[q];
    }
  }
  const len = Math.hypot(gx, gy, gz);
  const occ = total > 0 ? solid / total : 0.5;
  if (len < 1e-6) return [hit.nx, hit.ny, hit.nz, occ];
  return [gx / len, gy / len, gz / len, occ];
}

// Walks a ray (model-grid coordinates) through the cube grid and returns the
// first filled cube, with the face it entered through.
// (`box` is what the filled cubes lie in, from its low corner to its high one: most rays miss it, and are done.)
function trace(cells: Uint8Array, o: number[], d: number[], box: number[]): Hit | null {
  // (written out axis by axis, with no arrays made per ray: it is run for every pixel of every sprite)
  let tmin = -Infinity;
  let tmax = Infinity;
  let entryAxis = 0;
  const o0 = o[0];
  const o1 = o[1];
  const o2 = o[2];
  const d0 = d[0];
  const d1 = d[1];
  const d2 = d[2];
  const slab = (a: number, oa: number, da: number, from: number, size: number): boolean => {
    if (Math.abs(da) < 1e-9) return oa >= from && oa < size;
    let t1 = (from - oa) / da;
    let t2 = (size - oa) / da;
    if (t1 > t2) {
      const t = t1;
      t1 = t2;
      t2 = t;
    }
    if (t1 > tmin) {
      tmin = t1;
      entryAxis = a;
    }
    tmax = Math.min(tmax, t2);
    return true;
  };
  if (!slab(0, o0, d0, box[0], box[3]) || !slab(1, o1, d1, box[1], box[4]) || !slab(2, o2, d2, box[2], box[5])) return null;
  if (tmin > tmax) return null;

  const t0 = tmin + 1e-6;
  const p0 = o0 + d0 * t0;
  const p1 = o1 + d1 * t0;
  const p2 = o2 + d2 * t0;
  let c0 = Math.min(NX - 1, Math.max(0, Math.floor(p0)));
  let c1 = Math.min(NY - 1, Math.max(0, Math.floor(p1)));
  let c2 = Math.min(NZ - 1, Math.max(0, Math.floor(p2)));
  const s0 = d0 > 0 ? 1 : d0 < 0 ? -1 : 0;
  const s1 = d1 > 0 ? 1 : d1 < 0 ? -1 : 0;
  const s2 = d2 > 0 ? 1 : d2 < 0 ? -1 : 0;
  const dt0 = s0 === 0 ? Infinity : Math.abs(1 / d0);
  const dt1 = s1 === 0 ? Infinity : Math.abs(1 / d1);
  const dt2 = s2 === 0 ? Infinity : Math.abs(1 / d2);
  let n0 = s0 === 0 ? Infinity : t0 + (s0 > 0 ? c0 + 1 - p0 : p0 - c0) / Math.abs(d0);
  let n1 = s1 === 0 ? Infinity : t0 + (s1 > 0 ? c1 + 1 - p1 : p1 - c1) / Math.abs(d1);
  let n2 = s2 === 0 ? Infinity : t0 + (s2 > 0 ? c2 + 1 - p2 : p2 - c2) / Math.abs(d2);
  let nx = 0;
  let ny = 0;
  let nz = 0;
  if (entryAxis === 0) nx = -(s0 || 1);
  else if (entryAxis === 1) ny = -(s1 || 1);
  else nz = -(s2 || 1);
  let t = t0;
  for (let n = 0; n < 150 * RES; n++) {
    const mat = cells[(c2 * NY + c1) * NX + c0];
    if (mat) return { mat, t, nx, ny, nz, ci: c0, cj: c1, ck: c2 };
    if (n0 <= n1 && n0 <= n2) {
      // (ties go to the lower axis, as they always have)
      if (n0 > tmax) return null;
      c0 += s0;
      if (c0 < 0 || c0 >= NX) return null;
      t = n0;
      n0 += dt0;
      nx = -s0;
      ny = 0;
      nz = 0;
    } else if (n1 <= n2) {
      if (n1 > tmax) return null;
      c1 += s1;
      if (c1 < 0 || c1 >= NY) return null;
      t = n1;
      n1 += dt1;
      nx = 0;
      ny = -s1;
      nz = 0;
    } else {
      if (n2 > tmax) return null;
      c2 += s2;
      if (c2 < 0 || c2 >= NZ) return null;
      t = n2;
      n2 += dt2;
      nx = 0;
      ny = 0;
      nz = -s2;
    }
  }
  return null;
}

// Shadows lean toward a deep violet and highlights toward a warm white, as a painter shades: the colours stay rich
// in the dark instead of going to grey.
export const SHADE: Rgb = [22, 14, 54];
export const SHINE: Rgb = [255, 246, 216];
// The materials that are metal (steel, gold, and the hero's armor and weapon): they flash where they face the light.
export const METAL = new Set(['t', 'i', 'y', 'Q', 'U', 'V', 'P', 'W']);
// A second, faint light from behind on the right picks out the edge that the main light leaves dark.
export const RIM = (() => {
  const l: [number, number, number] = [0.62, 0.5, 0.3];
  const len = Math.hypot(...l);
  return l.map((v) => v / len) as [number, number, number];
})();

// The colour of a surface that the light reaches with the given intensity (0.35 facing away to 1.15
// facing it): seven steps from shadow to highlight, the middle one being the colour itself, so the
// shading rounds off smoothly instead of falling into three flat bands. Past 1.15 (metal, flashing) it goes on
// toward white.
function colorOf(palette: Record<string, string>, mat: string, intensity: number, made: Map<number, Rgb>): Rgb {
  const steps = 7;
  const t = Math.max(0, Math.min(1.34, (intensity - 0.35) / 0.8));
  const step = Math.round(t * (steps - 1));
  const key = mat.charCodeAt(0) * 32 + step;
  let c = made.get(key);
  if (!c) {
    const base = parseHex(palette[mat] ?? palette.b);
    const m = (step - (steps - 1) / 2) / ((steps - 1) / 2); // -1 .. 1 (.. 1.67 for a flash)
    made.set(key, (c = m < 0 ? mix(base, SHADE, -m * 0.5) : mix(base, SHINE, Math.min(0.75, m * 0.3))));
  }
  return c;
}

// The camera of a battle: low, looking up at them more than down, and close by, so that what is thrust toward it looms.
// (Its height above the horizon, how far off it is and the height it looks at, in units.)
export const LOW = (19 * Math.PI) / 180;
export const NEARBY = 46;
export const AIM = 9;
export interface View { zoom: number }
// The picture it gives, in plain pixels: rows above the ground's middle and below it, and the breadth.
export const BATTLE_PIC = { above: 116, below: 48, across: 184 };

// Where a posed figure lies in the picture, without drawing it: left and right of the middle, above and below its ground.
export function cellsExtent(cells: Uint8Array, facing: Facing): { x0: number; x1: number; top: number; bottom: number } {
  const yaw = Math.atan2(-Math.sign(facing.dy), Math.sign(facing.dx)) + Math.PI / 2;
  const cy = Math.cos(yaw), sy = Math.sin(yaw), ce = Math.cos(LOW), se = Math.sin(LOW);
  const D = NEARBY * RES, C = AIM * RES;
  let x0 = Infinity, x1 = -Infinity, top = -Infinity, bottom = Infinity;
  let n = 0;
  let ground = LIFT;
  for (let k = 0; k < NZ; k++) {
    for (let j = 0; j < NY; j++) {
      for (let i = 0; i < NX; i++, n++) {
        if (!cells[n]) continue;
        if (k < ground) ground = k;
        const x = i + 0.5 - HALF_X, y = j + 0.5 - HALF_Y;
        const f = sy * x + cy * y;
        const h = k - ground + 0.5 - C;
        const m = (D / (D + f * ce - h * se)) * (PLAIN / RES);
        const u = (cy * x - sy * y) * m;
        const v = (f * se + h * ce) * m + AIM * PLAIN * ce;
        if (u < x0) x0 = u;
        if (u > x1) x1 = u;
        if (v > top) top = v;
        if (v < bottom) bottom = v;
      }
    }
  }
  return n && x1 >= x0 ? { x0, x1, top, bottom } : { x0: 0, x1: 0, top: 0, bottom: 0 };
}

// Draws a grid for one heading (components -1..1; (0, 1) is "down", i.e.
// toward the viewer) into a picture of the 48 x 68 pixels it stands in and MARGIN around them, tinted by the monster's
// color. With `shadow`, the floor under the figure is darkened where it stands (or
// hovers) over it. `broad` draws it that many times as broad (and the picture with it). With `view`, it is seen by the
// camera of a battle, in `zoom` pixels to a plain one.
export interface Picture { width: number; height: number; data: Uint8ClampedArray<ArrayBuffer>; painted: Painted; at?: Place }
// Where a picture that holds only the figure's own part lies in the whole one, in shares of its width and height.
export interface Place { x: number; y: number; w: number; h: number }
// What of it the figure takes up, in shares of its width and height.
export interface Painted { x0: number; x1: number; y0: number; y1: number }
export function renderCells(cells: Uint8Array, base: string, facing: Facing, tints?: Record<string, string>, shadow = false, broad = 1, view: View | null = null): Picture {
  const zoom = view?.zoom ?? 1;
  const across = Math.round(((view ? BATTLE_PIC.across : PIXELS + 2 * MARGIN.x) * broad * zoom) / 2) * 2;
  const fx = Math.sign(facing.dx);
  const fy = Math.sign(facing.dy);
  // Map "down" is toward the camera, which is model -y.
  const yaw = Math.atan2(-fy, fx) + Math.PI / 2;
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const ce = Math.cos(view ? LOW : ELEVATION);
  const se = Math.sin(view ? LOW : ELEVATION);
  const D = NEARBY * RES;
  const palette = { ...paletteFor(base), ...tints };

  const rows = view ? Math.round((BATTLE_PIC.above + BATTLE_PIC.below) * zoom) : PIXELS + HEADROOM + MARGIN.top + MARGIN.bottom;
  const color: Array<Rgb | null> = new Array(across * rows).fill(null);
  const depth = new Array<number>(across * rows).fill(Infinity);
  const made = new Map<number, Rgb>();
  // The floor in the figure's shade: what lies straight under any part of it.
  const shaded = new Uint8Array(across * rows);
  let foot: Uint8Array | null = null;
  if (shadow) foot = new Uint8Array(NX * NY);
  const box = [NX, NY, NZ, 0, 0, 0];
  for (let k = 0, n = 0; k < NZ; k++) {
    for (let j = 0; j < NY; j++) {
      for (let i = 0; i < NX; i++, n++) {
        if (!cells[n]) continue;
        if (foot) foot[j * NX + i] = 1;
        if (i < box[0]) box[0] = i;
        if (i >= box[3]) box[3] = i + 1;
        if (j < box[1]) box[1] = j;
        if (j >= box[4]) box[4] = j + 1;
        if (k < box[2]) box[2] = k;
        box[5] = k + 1;
      }
    }
  }
  // (what would sink into the ground, rolling over or leaning low, is set on top of it instead)
  const ground = Math.min(LIFT, box[2]);
  const under = (x: number, y: number): boolean => {
    const i = Math.floor(x);
    const j = Math.floor(y);
    return !!foot && i >= 0 && j >= 0 && i < NX && j < NY && foot[j * NX + i] === 1;
  };

  for (let py = 0; py < rows; py++) {
    for (let px = 0; px < across; px++) {
      const u = view ? ((px + 0.5 - across / 2) / (broad * zoom)) * (RES / PLAIN) : (px + 0.5 - across / 2) / broad;
      const v = view ? ((BATTLE_PIC.above * zoom - py - 0.5) / zoom) * (RES / PLAIN) : GROUND_ROW + HEADROOM + MARGIN.top - py;
      // Ray from far in front of the model, heading into the scene (world
      // space), rotated into the model's own frame.
      const t = -60 * RES;
      let wx = u;
      let wy = v * se + t * ce;
      let wz = v * ce - t * se;
      let dwx = 0;
      let dwy = ce;
      let dwz = -se;
      if (view) {
        // (or from the eye, through this pixel's place on the picture's plane)
        const up = v - AIM * RES * ce;
        wx = 0;
        wy = -D * ce;
        wz = AIM * RES + D * se;
        dwx = u / D;
        dwy = ce + (up * se) / D;
        dwz = -se + (up * ce) / D;
      }
      const o = [cy * wx + sy * wy + HALF_X, -sy * wx + cy * wy + HALF_Y, wz + ground];
      const d = [cy * dwx + sy * dwy, -sy * dwx + cy * dwy, dwz];
      const hit = trace(cells, o, d, box);
      if (!hit) {
        if (foot && d[2] < 0) {
          // Where this ray meets the floor.
          const s = (ground - o[2]) / d[2];
          const gx = o[0] + d[0] * s;
          const gy = o[1] + d[1] * s;
          if (under(gx, gy) && under(gx - 1, gy) && under(gx + 1, gy) && under(gx, gy - 1) && under(gx, gy + 1)) shaded[py * across + px] = 1;
        }
        continue;
      }
      // Surface normal back in world space, for the lighting.
      const [lnx, lny, lnz, occ] = smoothNormal(cells, hit);
      const nwx = cy * lnx - sy * lny;
      const nwy = sy * lnx + cy * lny;
      const lambert = Math.max(0, nwx * LIGHT[0] + nwy * LIGHT[1] + lnz * LIGHT[2]);
      const mat = String.fromCharCode(hit.mat);
      const rim = Math.max(0, nwx * RIM[0] + nwy * RIM[1] + lnz * RIM[2]);
      // A little sheen where the surface faces the light (a flash, on metal), the far edge lifted by the light
      // behind, and the creases kept in shade.
      const sheen = METAL.has(mat) ? 0.3 * Math.pow(lambert, 9) : 0.12 * Math.pow(lambert, 10);
      const intensity = 0.35 + 0.8 * lambert + sheen + 0.16 * rim * rim * (1 - lambert) - Math.max(0, occ - 0.52) * 0.9;
      color[py * across + px] = colorOf(palette, mat, intensity, made);
      depth[py * across + px] = hit.t;
    }
  }

  const at = (x: number, y: number): number => (x < 0 || y < 0 || x >= across || y >= rows ? -1 : y * across + x);
  const finalColor = [...color];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < across; x++) {
      const i = y * across + x;
      const neighbors = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)];
      const c = color[i];
      if (!c) {
        // Silhouette outline around the whole figure.
        const solid = neighbors.find((n) => n >= 0 && color[n]);
        if (solid !== undefined) finalColor[i] = mix(color[solid] as Rgb, SHADE, 0.72);
      } else if (neighbors.some((n) => n >= 0 && color[n] && depth[n] < depth[i] - 3 * RES)) {
        // A nearer part overlapping this one (an arm in front of the body):
        // a dark seam along the edge.
        finalColor[i] = mix(c, SHADE, 0.55);
      }
    }
  }

  const data = new Uint8ClampedArray(across * rows * 4);
  const px = { x0: across, x1: 0, y0: rows, y1: 0 };
  for (let i = 0; i < across * rows; i++) {
    const c = finalColor[i];
    if (c) {
      const x = i % across, y = (i - x) / across;
      if (x < px.x0) px.x0 = x;
      if (x >= px.x1) px.x1 = x + 1;
      if (y < px.y0) px.y0 = y;
      px.y1 = y + 1;
    }
    if (!c) {
      if (shaded[i]) data[i * 4 + 3] = 96;
      continue;
    }
    data[i * 4] = c[0];
    data[i * 4 + 1] = c[1];
    data[i * 4 + 2] = c[2];
    data[i * 4 + 3] = 255;
  }
  return { width: across, height: rows, data, painted: { x0: px.x0 / across, x1: px.x1 / across, y0: px.y0 / rows, y1: px.y1 / rows } };
}

const PAINTED = new WeakMap<HTMLCanvasElement, Painted>();
export function paintedOf(c: HTMLCanvasElement): Painted {
  return PAINTED.get(c) ?? { x0: 0, x1: 1, y0: 0, y1: 1 };
}
const PLACES = new WeakMap<HTMLCanvasElement, Place>();
const WHOLE: Place = { x: 0, y: 0, w: 1, h: 1 };
export function placeOf(c: HTMLCanvasElement): Place {
  return PLACES.get(c) ?? WHOLE;
}
export function toCanvas(p: Picture): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = p.width;
  canvas.height = p.height;
  PAINTED.set(canvas, p.painted);
  if (p.at) PLACES.set(canvas, p.at);
  canvas.getContext('2d')?.putImageData(new ImageData(p.data, p.width, p.height), 0, 0);
  return canvas;
}
