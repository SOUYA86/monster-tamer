// What dragons are made of: wedge-shaped heads with brows, fangs and swept horns, necks and tails that curve and carry
// plates and spines, wings of skin stretched between fingers, legs with a knee, a hock and claws.
// (Conventions as in NewModels.ts: x to the creature's right, its front is -y, z up.)
import { type Knot, type Pose, type Voxels, course } from './Voxel';
import { sn, windUp, strike } from './NewModels';

export type V3 = [number, number, number];
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const mixed = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// A point `u` (0 to 1) along a curve: where, how thick, which way it goes, and which way its underside (or throat) is.
export function along(pts: Knot[], u: number): { p: V3; w: number; h: number; d: V3; under: V3 } {
  const line = course(pts);
  const at = Math.max(0, Math.min(line.length - 1.001, u * (line.length - 1)));
  const i = Math.floor(at), t = at - i;
  const q = line[i].map((v, c) => v + (line[i + 1][c] - v) * t);
  const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 2)];
  const d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const r: V3 = [0, -0.6, -0.8];
  const k = r[0] * d[0] + r[1] * d[1] + r[2] * d[2];
  return { p: [q[0], q[1], q[2]], w: q[3], h: q[4], d, under: unit([r[0] - d[0] * k, r[1] - d[1] * k, r[2] - d[2] * k]) };
}

// Broad plates down the throat and belly.
export function plates(m: Voxels, pts: Knot[], n: number, mat = 'l', from = 0, to = 1, wide = 0.68): void {
  for (let i = 0; i < n; i++) {
    const u0 = from + ((to - from) * i) / n, u1 = from + ((to - from) * (i + 0.58)) / n;
    const a = along(pts, u0), b = along(pts, u1);
    const knot = (q: typeof a, k: number): Knot => { const p = add(q.p, q.under, q.h * 0.36); return [p[0], p[1], p[2], q.w * wide * k, q.h * 0.74 * k]; };
    m.spine([knot(a, 1.03), knot(b, 0.97)], mat);
  }
}

// Spines along the back, from `from` to `to`, `tall` in the middle; they lean the way the curve goes by `lean`.
export function crest(m: Voxels, pts: Knot[], n: number, tall: number | ((t: number) => number), mat = 'd', from = 0.05, to = 0.95, lean = 0.7, broad = 0.55): void {
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 0.5;
    const q = along(pts, from + (to - from) * t);
    const h = typeof tall === 'number' ? tall * (0.6 + 0.4 * Math.sin(Math.PI * t)) : tall(t);
    const foot = add(q.p, q.under, -q.h * 0.72);
    const w = Math.max(0.5, h * broad);
    m.sheet(add(foot, q.d, -w), add(foot, q.d, w), add(add(foot, q.under, -h - q.h * 0.28), q.d, h * lean), Math.max(0.6, Math.min(1.1, h * 0.28)), mat);
  }
}

// A horn, tusk or claw: a curve that thins to a point.
export function horn(m: Voxels, pts: V3[], r: number, mat = 'e', tip = 0.24): void {
  const n = pts.length - 1;
  m.spine(pts.map((p, i) => { const k = tip + (r - tip) * (1 - i / n) ** 0.85; return [p[0], p[1], p[2], k, k] as Knot; }), mat);
}

export type Horns = 'swept' | 'high' | 'ram' | 'stag' | 'spear' | 'bull' | 'none';
export interface Head {
  at: V3; // the joint: where the jaw hangs, at the back of the skull
  s?: number;
  yaw?: number; // turned to its right
  part?: string; // what it is drawn into, if not a part of its own
  look?: number; // how large the eyes are
  brow?: boolean;
  pitch?: number; // how far the nose points down
  horns?: Horns;
  horn?: string; // material
  skin?: string;
  dark?: string; // brows, the bridge of the nose
  jaw?: string;
  eye?: string;
  open?: number; // how wide the mouth is
  long?: number; // the snout's length
  deep?: number; // ... and its height
  cheeks?: number; // spines at the cheeks (0: none)
  nose?: number; // a horn on the nose
  beard?: string;
  fangs?: number;
}
// The skull is the part `head`, the lower jaw `jaw`, both on the one joint.
export function head(m: Voxels, o: Head, more?: (T: (x: number, y: number, z: number) => V3, s: number, both: (f: (k: number) => void) => void) => void): void {
  const s = o.s ?? 1, a = o.pitch ?? 0.1, L = o.long ?? 1, deep = o.deep ?? 1;
  const c = Math.cos(a), n = Math.sin(a);
  const yc = Math.cos(o.yaw ?? 0), ys = Math.sin(o.yaw ?? 0);
  const put = (x: number, y: number, z: number): V3 => [o.at[0] + (x * yc - y * ys) * s, o.at[1] + (x * ys + y * yc) * s, o.at[2] + z * s];
  const T = (x: number, y: number, z: number): V3 => put(x, y * c - z * n, y * n + z * c);
  const both = (f: (k: number) => void): void => { f(1); f(-1); };
  const K = (y: number, z: number, w: number, h: number): Knot => { const p = T(0, y, z); return [p[0], p[1], p[2], w * s, h * s]; };
  const skin = o.skin ?? 'b', dark = o.dark ?? 'd', hm = o.horn ?? 'e', fang = o.fangs ?? 1;
  const f = (y: number) => (y < -2 ? -2 + (y + 2) * L : y);
  const horns = (pts: V3[], r: number, tip?: number) => both((k) => horn(m, pts.map((p) => T(p[0] * k, p[1], p[2])), r * s, hm, tip));
  m.part(o.part ?? 'head', o.at, () => {
    m.spine([K(1.4, 0.7, 1.7, 1.5), K(-0.6, 1.1, 2.3, 1.8), K(-2.6, 0.9, 1.95, 1.5), K(f(-4.6), 0.55, 1.3, 1.02 * deep), K(f(-6.8), 0.3, 1.15, 0.92 * deep), K(f(-8), 0.05, 0.85, 0.72 * deep)], skin, 2.5);
    m.spine([K(-1.4, 2.2, 0.75, 0.6), K(f(-4.4), 1.25 + (deep - 1), 0.55, 0.5), K(f(-7.4), 0.85 + (deep - 1) * 0.6, 0.45, 0.4)], dark); // the bridge of the nose
    // the roof of the mouth
    m.spine([K(-1.5, -0.35, 1.5, 0.5), K(f(-7), -0.35, 0.8, 0.4)], 'm');
    both((k) => {
      const U = T;
      {
      const T = (x: number, y: number, z: number): V3 => U(x * k, y, z);
      const br = [T(0.7, f(-4.7), 1.6), T(1.75, -2.5, 2.55), T(2.6, 0.2, 3.1)];
      if (o.brow !== false) m.spine([[...br[0], 0.4 * s, 0.4 * s], [...br[1], 0.62 * s, 0.6 * s], [...br[2], 0.3 * s, 0.3 * s]], dark); // the brow, low over the eye
      const e = T(1.42 * (o.look ?? 1), -3.2, 1.6);
      const E = o.look ?? 1;
      m.ell(e[0], e[1], e[2], 0.85 * s * E, 0.95 * s * E, 0.7 * s * E, o.eye ?? 'y');
      const q = T(1.78 * E, -3.2 - 0.72 * E, 1.55);
      m.ell(q[0], q[1], q[2], 0.24 * s * E, 0.3 * s * E, 0.62 * s * E, 'k');
      const v = T(0.6, f(-7.75), 0.62);
      m.ell(v[0], v[1], v[2], 0.32 * s, 0.4 * s, 0.28 * s, 'o'); // nostrils
      if (fang) for (const [x, y, h] of [[0.62, f(-7.2), 1.35], [1.0, f(-5.3), 0.75], [1.25, f(-3.7), 0.6]] as V3[]) {
        const p = T(x, y, -0.25), t = T(x * 1.02, y + 0.15, -0.3 - h * fang);
        m.limb(p[0], p[1], p[2], 0.32 * s, t[0], t[1], t[2], 0.12 * s, 'w');
      }
      for (let i = 0; i < (o.cheeks ?? 2); i++) horn(m, [T(1.9, 0.2, 0.4 - i * 1.0), T(3.1 - i * 0.3, 2 - i * 0.3, 0.7 - i * 1.4)], 0.55 * s, hm === 'e' ? dark : hm);
      }
    });
    switch (o.horns ?? 'swept') {
      case 'swept': horns([[1.2, 0, 2.3], [2.2, 2.4, 3.8], [2.9, 5, 4.6], [2.6, 7.2, 5.9]], 0.95); break;
      case 'high': horns([[1.2, -0.2, 2.3], [2.7, 1.4, 4.6], [3.3, 2.4, 7.2], [2.3, 2.2, 9.6]], 0.95); break;
      case 'ram': horns([[1.3, 0, 2.2], [3, 2, 3.8], [4.4, 2.6, 2], [4.5, 0.4, 0], [4.7, -2.4, 0.2]], 1.15); break;
      case 'bull': horns([[1.4, 0, 2.2], [3.6, 0.6, 3], [4.9, -0.6, 4.4], [4.9, -2.6, 6]], 1); break;
      case 'spear': horns([[1.1, 0, 2.2], [1.7, 3.4, 4], [2.2, 7.4, 5.4]], 0.8); break;
      case 'stag':
        horns([[1, 0, 2.3], [1.9, 1.8, 4.6], [3, 3.2, 6.8], [3.2, 4.8, 9]], 0.7);
        horns([[1.8, 1.6, 4.4], [2.6, -0.2, 6.2]], 0.5);
        horns([[2.8, 3, 6.5], [4.6, 3, 8]], 0.45);
        break;
    }
    if (o.nose) horn(m, [T(0, f(-6.6), 1), T(0, f(-7.4), 2 + o.nose * 0.6), T(0, f(-7), 2 + o.nose * 1.4)], 0.6 * s, hm);
    more?.(T, s, both);
  });
  const g = o.open ?? 0.4;
  const J = (y: number, z: number, w: number, h: number): Knot => { const d = 0.6 - y; const p = T(0, 0.6 - d * Math.cos(g), z - d * Math.sin(g)); return [p[0], p[1], p[2], w * s, h * s]; };
  const Jx = (x: number, y: number, z: number): V3 => { const d = 0.6 - y; return T(x, 0.6 - d * Math.cos(g), z - d * Math.sin(g)); };
  m.part(o.part ?? 'jaw', o.at, () => {
    m.spine([J(1, -0.5, 1.5, 0.8), J(-2, -0.9, 1.5, 0.75), J(f(-5), -0.75, 0.98, 0.55), J(f(-7.2), -0.5, 0.65, 0.42)], o.jaw ?? skin, 2.4);
    m.spine([J(-0.4, -0.35, 1.1, 0.45), J(f(-5), -0.32, 0.62, 0.32), J(f(-6.2), -0.2, 0.5, 0.25)], 'm'); // the tongue
    both((k) => {
      if (fang) for (const [y, h] of [[-6.3, 1], [-4.5, 0.55]]) {
        const w = 0.5 + (y + 7.2) * 0.2;
        const p = Jx(w * k, f(y), -0.4), t = Jx(w * k, f(y), -0.2 + h * fang);
        m.limb(...p, 0.28 * s, ...t, 0.12 * s, 'w');
      }
      if (o.beard) for (const [x, y, l] of [[0.5, -5.4, 2.4], [0.9, -3, 3]]) { const p = Jx(x * k, f(y), -1.1); horn(m, [p, add(p, [x * 0.3 * k * s, 1.4 * s, -l * s])], 0.5 * s, o.beard); }
    });
  });
}

// A wing: an arm from the shoulder by the elbow to the wrist, fingers from there, and the skin between them and back to
// the body, its edge drawn in between the fingers.
export interface Wing { root: V3; elbow: V3; wrist: V3; tips: V3[]; body: V3; r?: number; bone?: string; skin?: string; thumb?: boolean; skins?: string[]; name?: string }
export function wings(m: Voxels, o: Wing): void {
  const r = o.r ?? 0.85, bone = o.bone ?? 'd', th = 0.62;
  m.pair(o.name ?? 'wing', o.root, () => {
    const skin = (i: number) => o.skins?.[i % o.skins.length] ?? o.skin ?? 'p';
    const n = o.tips.length;
    for (let i = 0; i < n - 1; i++) {
      const dip = mixed(mixed(o.tips[i], o.tips[i + 1], 0.5), o.wrist, 0.24);
      m.sheet(o.wrist, o.tips[i], dip, th, skin(i));
      m.sheet(o.wrist, dip, o.tips[i + 1], th, skin(i));
    }
    const last = o.tips[n - 1];
    const dip = mixed(mixed(last, o.body, 0.5), o.elbow, 0.26);
    m.sheet(o.wrist, last, dip, th, skin(n - 1));
    m.sheet(o.wrist, dip, o.elbow, th, skin(n - 1));
    m.sheet(o.elbow, dip, o.body, th, skin(n - 1));
    m.sheet(o.elbow, o.body, o.root, th, skin(n - 1));
    m.limb(...o.root, r * 1.35, ...o.elbow, r, bone);
    m.limb(...o.elbow, r, ...o.wrist, r * 0.8, bone);
    for (const t of o.tips) {
      // (the fingers bow outward a little)
      const mid = add(mixed(o.wrist, t, 0.5), [0.35, 0, 0.5]);
      m.spine([[...o.wrist, r * 0.62, r * 0.62], [...mid, r * 0.5, r * 0.5], [...t, 0.28, 0.28]], bone);
    }
    if (o.thumb !== false) horn(m, [o.wrist, add(o.wrist, [0.3, -0.9, 0.9]), add(o.wrist, [0.4, -1.6, 1.5])], r * 0.6, 'e');
  });
}

function toes(m: Voxels, at: V3, k: number, mat: string, claw: string): void {
  const [x, y] = at;
  m.spine([[x, y + 0.9 * k, 1.0 * k, 1.15 * k, 1.0 * k], [x, y - 0.9 * k, 0.75 * k, 1.35 * k, 0.75 * k]], mat);
  for (const t of [-1, 0, 1]) {
    const ex = x + t * 1.25 * k, ey = y - 2.5 * k + Math.abs(t) * 0.5 * k;
    m.limb(x + t * 0.7 * k, y - 0.9 * k, 0.75 * k, 0.62 * k, ex, ey, 0.75 * k, 0.55 * k, mat);
    m.limb(ex, ey, 0.85 * k, 0.45 * k, ex + t * 0.25 * k, ey - 1.5 * k, 0.25 * k, 0.2, claw);
  }
}
// The legs before (`leg`) and behind (`hind`), or the one pair of one on two legs. `at` is the shoulder or the hip; the
// foot stands `step` before it and `out` beside it; `k` is how stout they are.
export function foreleg(m: Voxels, at: V3, o: { k?: number; out?: number; step?: number; mat?: string; low?: string; claw?: string; name?: string } = {}): void {
  const k = o.k ?? 1, out = o.out ?? 1.2, step = o.step ?? 0.6, mat = o.mat ?? 'b', low = o.low ?? mat;
  const [x, y, z] = at;
  m.pair(o.name ?? 'leg', at, () => {
    m.spine([[x - 0.5 * k, y, z + 1.4 * k, 1.5 * k, 2.1 * k], [x + 0.3 * k, y + 0.6 * k, z - 1 * k, 1.75 * k, 2 * k], [x + out * 0.7, y + 1.5 * k, z * 0.52, 1.15 * k, 1.25 * k]], mat);
    m.spine([[x + out * 0.7, y + 1.5 * k, z * 0.52, 1.15 * k, 1.25 * k], [x + out, y - step * 0.4, z * 0.26, 0.92 * k, 1.0 * k], [x + out, y - step, 1.1 * k, 0.95 * k, 0.95 * k]], low);
    horn(m, [[x + out * 0.7, y + 2.2 * k, z * 0.54], [x + out * 0.9, y + 3.6 * k, z * 0.6]], 0.6 * k, 'd');
    toes(m, [x + out, y - step, 0], k, low, o.claw ?? 'e');
  });
}
export function hindleg(m: Voxels, at: V3, o: { k?: number; out?: number; step?: number; mat?: string; low?: string; claw?: string; name?: string } = {}): void {
  const k = o.k ?? 1, out = o.out ?? 1.2, step = o.step ?? 0, mat = o.mat ?? 'b', low = o.low ?? mat;
  const [x, y, z] = at;
  m.pair(o.name ?? 'hind', at, () => {
    m.spine([[x - 0.4 * k, y + 0.4 * k, z + 0.8 * k, 1.8 * k, 2.6 * k], [x + 0.5 * k, y - 0.6 * k, z - 1.2 * k, 2 * k, 2.4 * k], [x + out * 0.8, y - 2.2 * k, z * 0.52, 1.3 * k, 1.4 * k]], mat); // the thigh, to the knee
    m.spine([[x + out * 0.8, y - 2.2 * k, z * 0.52, 1.25 * k, 1.35 * k], [x + out, y + 1.7 * k - step * 0.5, z * 0.28, 0.8 * k, 0.85 * k]], low); // back to the hock
    m.spine([[x + out, y + 1.7 * k - step * 0.5, z * 0.28, 0.85 * k, 0.9 * k], [x + out, y + 0.2 * k - step, 1.1 * k, 0.9 * k, 0.9 * k]], low);
    toes(m, [x + out, y - 0.4 * k - step, 0], k, low, o.claw ?? 'e');
  });
}

// --- how they move ---
// The neck swayed on its root and the head going along with it (and further, by `more`), the jaw opening by `gape`.
export function crane(root: V3, joint: V3, rx: number, rz: number, more = 0, gape = 0, reach = 0): Pose {
  const d: V3 = [joint[0] - root[0], joint[1] - root[1], joint[2] - root[2]];
  const y1 = d[1] * Math.cos(rx) - d[2] * Math.sin(rx), z1 = d[1] * Math.sin(rx) + d[2] * Math.cos(rx);
  const x2 = d[0] * Math.cos(rz) - y1 * Math.sin(rz), y2 = d[0] * Math.sin(rz) + y1 * Math.cos(rz);
  const at = { dx: x2 - d[0], dy: y2 - d[1] - reach, dz: z1 - d[2], rz };
  return { neck: { rx, rz, dy: -reach * 0.5 }, head: { ...at, rx: rx + more }, jaw: { ...at, rx: rx + more + gape } };
}
export function flap(a: number): Pose {
  return { 'wing.R': { ry: -a }, 'wing.L': { ry: a } };
}
export const scaled = (m: Voxels, p: V3): V3 => [p[0] * m.scale, p[1] * m.scale, p[2] * m.scale];
export function motions(m: Voxels, root: V3, joint: V3, o: { wing?: number; tail?: number; lunge?: number; hover?: number; beat?: number; pool?: boolean } = {}): void {
  [root, joint] = [scaled(m, root), scaled(m, joint)];
  const wing = o.wing ?? 0.12, tail = o.tail ?? 0.16, beat = o.beat ?? 1;
  m.idle = (t) => ({
    ...crane(root, joint, 0.05 * sn(t, 1, 0.1), 0, 0.04 * sn(t, 1, 0.35), 0.05 * sn(t, 1, 0.5)),
    ...flap(wing * sn(t, beat)),
    tail: { rz: tail * sn(t, 1, 0.25) },
    ...(o.hover ? { '*': { dz: o.hover * (1 + 0.6 * sn(t, beat, 0.25)) } } : { '*': { dz: 0.15 * (1 + sn(t)) } }),
  });
  m.attack = (t) => {
    const w = windUp(t), h = strike(t);
    return {
      ...crane(root, joint, -0.3 * w + 0.4 * h, 0, -0.15 * w - 0.15 * h, 0.3 * w + 0.2 * h),
      ...flap(0.5 * w - 0.35 * h),
      tail: { rz: 0.35 * w - 0.45 * h },
      // (with a pool about it, which stays level)
      '*': o.pool ? { dz: 0.5 * w - 0.3 * h } : { dy: 1.5 * w - (o.lunge ?? 5) * h, dz: (o.hover ?? 0) + 1.2 * w, rx: -0.12 * w + 0.08 * h },
    };
  };
}

// --- whole pieces ---
export function trunk(m: Voxels, pts: Knot[], o: { plates?: number; crest?: [n: number, tall: number, mat: string]; from?: number; to?: number } = {}): void {
  m.spine(pts, 'b');
  if (o.plates) plates(m, pts, o.plates, 'l', o.from ?? 0.04, o.to ?? 0.9, 0.7);
  if (o.crest) crest(m, pts, o.crest[0], o.crest[1], o.crest[2], 0.08, 0.95);
}
export function neck(m: Voxels, pts: Knot[], o: { plates?: number; crest?: [n: number, tall: number, mat: string] } = {}, more?: () => void): V3 {
  const root: V3 = [pts[0][0], pts[0][1], pts[0][2]];
  m.part('neck', root, () => {
    m.spine(pts, 'b');
    if (o.plates !== 0) plates(m, pts, o.plates ?? 6, 'l', 0.05, 0.95);
    if (o.crest) crest(m, pts, o.crest[0], o.crest[1], o.crest[2], 0.05, 0.92, -0.8);
    more?.();
  });
  return root;
}
export function tail(m: Voxels, pts: Knot[], o: { plates?: number; crest?: [n: number, tall: number, mat: string] } = {}, more?: () => void): void {
  m.part('tail', [pts[0][0], pts[0][1], pts[0][2]], () => {
    m.spine(pts, 'b');
    if (o.plates) plates(m, pts, o.plates, 'l', 0.02, 0.8, 0.62);
    if (o.crest) { const h = o.crest[1]; crest(m, pts, o.crest[0], (t) => h * (1 - 0.55 * t), o.crest[2], 0.04, 0.9); }
    more?.();
  });
}
// One on two strong hind legs, its back level and its tail stretched out behind: the hunters and their prey. Gives the
// neck's root and the head's joint.
export function strider(m: Voxels, o: { hip: number; k?: number; neck?: Knot[]; stout?: number; arm?: number; tail?: Knot[]; crest?: [n: number, tall: number, mat: string]; low?: string; plates?: number }): { root: V3; joint: V3 } {
  const k = o.k ?? 1, z = o.hip, q = o.stout ?? 1;
  const torso: Knot[] = [[0, -4.6 * k, z + 2 * k, 1.9 * k * q, 2.1 * k * q], [0, -2 * k, z + 1.3 * k, 2.8 * k * q, 3.1 * k * q], [0, 1.6 * k, z + 0.6 * k, 2.8 * k * q, 3 * k * q], [0, 5 * k, z + 0.6 * k, 2.1 * k * q, 2.3 * k * q]];
  trunk(m, torso, { plates: o.plates ?? 6, crest: o.crest });
  const n: Knot[] = o.neck ?? [[0, -3.8 * k, z + 2.4 * k, 1.9 * k, 2.1 * k], [0, -6 * k, z + 4.4 * k, 1.5 * k, 1.7 * k], [0, -6.4 * k, z + 6.8 * k, 1.35 * k, 1.5 * k]];
  const root = neck(m, n, { crest: o.crest && [4, o.crest[1] * 0.8, o.crest[2]] });
  tail(m, o.tail ?? [[0, 4 * k, z + 0.8 * k, 2 * k * q, 2.1 * k * q], [0, 8 * k, z + 1 * k, 1.35 * k, 1.4 * k], [0.6, 12 * k, z + 1.6 * k, 0.8 * k, 0.8 * k], [2, 16 * k, z + 3 * k, 0.35, 0.35]], { plates: 5, crest: o.crest });
  hindleg(m, [1.9 * k * q, 1.6 * k, z], { k, out: 0.9 * k, name: 'leg', low: o.low });
  const a = o.arm ?? 1;
  if (a) m.pair('arm', [1.9 * k, -4 * k, z + 1.4 * k], () => {
    m.spine([[1.7 * k, -3.8 * k, z + 1.6 * k, 0.95 * a, 1.05 * a], [2.7 * k, -3.6 * k, z + 1.4 * k - 2.2 * a, 0.7 * a, 0.75 * a], [2.8 * k, -3.8 * k - 1.9 * a, z + 1.4 * k - 2.2 * a, 0.55 * a, 0.55 * a]], 'b');
    for (const d of [-0.5, 0.5]) horn(m, [[2.8 * k + d * a, -3.8 * k - 1.9 * a, z + 1.4 * k - 2.2 * a], [2.8 * k + d * 1.5 * a, -3.8 * k - 3.2 * a, z + 1.4 * k - 2.9 * a]], 0.42 * a, 'e');
  });
  const e = n[n.length - 1];
  return { root, joint: [0, e[1] - 0.7 * k, e[2] + 0.5 * k] };
}
// The surface of the water that one rises from, with rings and foam where it breaks it.
export function water(m: Voxels, r: number, at: Array<[x: number, y: number, r: number]>, mat = 'q'): void {
  m.ell(0, 0, 0.5, r, r * 0.92, 0.6, mat);
  for (const [x, y, q] of at) {
    m.ell(x, y, 0.75, q + 1, q + 0.9, 0.55, 'w');
    m.ell(x, y, 0.95, q + 0.3, q + 0.2, 0.6, mat);
  }
}
