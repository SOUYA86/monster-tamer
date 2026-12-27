// What the beasts are built of: heads with a muzzle, a nose and a jaw that opens, ears of all kinds, trunks with a deep
// chest and a waist, legs with an elbow and a hock on paws, hooves or pads, brushes of tails. (x to its right, the front
// is -y, z up; see DragonKit.ts, which this goes on from.)
import type { Knot, Pose, Voxels } from './Voxel';
import { sn, strike, windUp } from './NewModels';
import { type V3, along, horn, motions } from './DragonKit';

export type Both = (f: (k: number) => void) => void;
export type At = (x: number, y: number, z: number) => V3;

// The paler underside of a body, all along it.
export function belly(m: Voxels, pts: Knot[], mat = 'l', from = 0.02, to = 0.95, wide = 0.74): void {
  const out: Knot[] = [];
  for (let i = 0; i <= 7; i++) {
    const q = along(pts, from + ((to - from) * i) / 7);
    out.push([q.p[0] + q.under[0] * q.h * 0.34, q.p[1] + q.under[1] * q.h * 0.34, q.p[2] + q.under[2] * q.h * 0.34, q.w * wide, q.h * 0.74]);
  }
  m.spine(out, mat);
}
export function trunk(m: Voxels, pts: Knot[], under: string | null = 'l', mat = 'b'): void {
  m.spine(pts, mat);
  if (under) belly(m, pts, under);
}

// Locks of hair or feathers: tapering tufts from here to there.
export function tufts(m: Voxels, list: Array<[from: V3, to: V3, r: number]>, mat: string, sag = 0): void {
  for (const [a, b, r] of list) horn(m, [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 + sag], b], r, mat, 0.25);
}

export type Ears = 'point' | 'round' | 'long' | 'flop' | 'leaf' | 'none';
export interface Face {
  at: V3; // the joint, at the back of the skull
  s?: number;
  pitch?: number;
  skin?: string;
  wide?: number; tall?: number; // the skull
  len?: number; mw?: number; mh?: number; muz?: string; // the muzzle: how long, broad, high; its color
  nose?: string; ns?: number;
  ears?: Ears; ear?: number; inner?: string; earMat?: string;
  eye?: string; look?: number; apart?: number; brow?: string | null; mask?: string;
  open?: number; fangs?: number; jaw?: string;
}
// The skull is the part `head`, the lower jaw `jaw`, both on the one joint.
export function face(m: Voxels, o: Face, more?: (T: At, s: number, both: Both) => void): void {
  const s = o.s ?? 1, a = o.pitch ?? 0.1, c = Math.cos(a), n = Math.sin(a);
  const T: At = (x, y, z) => [o.at[0] + x * s, o.at[1] + (y * c - z * n) * s, o.at[2] + (y * n + z * c) * s];
  const both: Both = (f) => { f(1); f(-1); };
  const K = (y: number, z: number, w: number, h: number): Knot => [...T(0, y, z), w * s, h * s];
  const skin = o.skin ?? 'b', muz = o.muz ?? 'l', L = o.len ?? 2.4, mw = o.mw ?? 1, mh = o.mh ?? 1, W = o.wide ?? 1, H = o.tall ?? 1;
  const end = -2.6 - L, inner = o.inner ?? 'l', em = o.earMat ?? skin, e = o.ear ?? 1;
  m.part('head', o.at, () => {
    m.spine([K(1.5, 0.7, 1.8 * W, 1.7 * H), K(-0.8, 1.1, 2.6 * W, 2.3 * H), K(-2.6, 0.9, 2.15 * W, 1.95 * H)], skin, 2.2);
    if (o.mask) both((k) => m.ell(...T(1.5 * (o.apart ?? 1) * k, -2.9, 1.2), 1.35 * s, 1.5 * s, 1.15 * s, o.mask!));
    m.spine([K(-2.2, 0.35, 1.6 * mw, 1.3 * mh), K(-2.6 - L * 0.55, 0.15, 1.25 * mw, 1.05 * mh), K(end, 0.05, 0.95 * mw, 0.85 * mh)], muz, 2.3);
    if (muz !== skin) m.spine([K(-2.4, 1.15, 0.85 * mw, 0.9 * mh), K(-2.6 - L * 0.7, 0.75 * mh, 0.55 * mw, 0.55 * mh)], skin); // the bridge
    m.spine([K(-1.5, -0.55 * mh, 1.2 * mw, 0.45), K(end + 0.5, -0.5 * mh, 0.65 * mw, 0.35)], 'm');
    if (o.nose !== '') m.ell(...T(0, end - 0.55 * mh, 0.45 * mh), 0.75 * s * (o.ns ?? 1), 0.55 * s, 0.5 * s * (o.ns ?? 1), o.nose ?? 'k');
    both((k) => {
      const E = o.look ?? 1, x = 1.4 * (o.apart ?? 1);
      m.ell(...T(x * k, -3.6 * (0.7 + 0.3 * W), 1.5), 0.8 * s * E, 0.95 * s * E, 0.76 * s * E, o.eye ?? 'y');
      m.ell(...T((x + 0.05) * k, -3.6 * (0.7 + 0.3 * W) - 0.8 * E, 1.4), 0.35 * s * E, 0.38 * s * E, 0.5 * s * E, 'k');
      if (o.brow !== null) m.spine([[...T((x - 0.95) * k, -4.4, 1.85), 0.24 * s, 0.24 * s], [...T((x + 0.2) * k, -4, 2.42 + (E - 1) * 0.7), 0.36 * s, 0.32 * s], [...T((x + 0.8) * k, -3.05, 2.3 + (E - 1) * 0.7), 0.2 * s, 0.2 * s]], o.brow ?? 'd');
      if (o.fangs) m.limb(...T(0.62 * mw * k, end + 0.5, -0.3 * mh), 0.34 * s, ...T(0.66 * mw * k, end + 0.45, -0.4 * mh - 1.25 * o.fangs), 0.13 * s, 'w');
      switch (o.ears ?? 'point') {
        case 'point': {
          const p = T(0.5 * W * k, -0.4, 2.7 * H), q = T(2.7 * W * k, 0.2, 1.9 * H), t = T((1.9 + 0.5 * e) * W * k, 0.4, 2.8 * H + 2.7 * e), f = T(1.5 * W * k, -0.9, 2.4 * H);
          m.sheet(p, q, t, 1.2 * s, em); m.sheet(p, f, t, 0.8 * s, em); m.sheet(q, f, t, 0.8 * s, em);
          m.sheet(T(0.95 * W * k, -1.15, 2.8 * H), T(2.2 * W * k, -0.75, 2.4 * H), T((1.85 + 0.4 * e) * W * k, -0.25, 2.7 * H + 1.8 * e), 0.6 * s, inner);
          break;
        }
        case 'round':
          m.ell(...T(2.1 * W * k, 0.2, 2.6 * H + 0.4 * e), 1.35 * s * e, 0.65 * s, 1.35 * s * e, em);
          m.ell(...T(2.1 * W * k, -0.35, 2.55 * H + 0.4 * e), 0.85 * s * e, 0.45 * s, 0.85 * s * e, inner);
          break;
        case 'long':
          m.spine([[...T(1.1 * W * k, 0, 2.4 * H), 0.75 * s, 0.6 * s], [...T(1.35 * W * k, 0.9, 2.4 * H + 3 * e), 1.15 * s, 0.55 * s], [...T(1.5 * W * k, 2.4, 2.4 * H + 6 * e), 0.4 * s, 0.35 * s]], em);
          m.spine([[...T(1.15 * W * k, -0.35, 3 * H), 0.45 * s, 0.4 * s], [...T(1.35 * W * k, 0.5, 2.5 * H + 3 * e), 0.7 * s, 0.4 * s], [...T(1.5 * W * k, 1.8, 2.4 * H + 5 * e), 0.25 * s, 0.25 * s]], inner);
          break;
        case 'flop':
          m.spine([[...T(1.5 * W * k, 0, 2.5 * H), 0.7 * s, 0.6 * s], [...T(2.9 * W * k, -0.2, 2 * H), 0.8 * s, 0.75 * s * e], [...T(3.3 * W * k, -0.5, 1.6 * H - 2.4 * e), 0.6 * s, 0.6 * s * e]], em);
          break;
        case 'leaf':
          m.spine([[...T(1.7 * W * k, 0.2, 1.9 * H), 0.45 * s, 0.5 * s], [...T(1.7 * W * k + 1.7 * e * k, 0.6, 2.1 * H), 0.5 * s, 0.9 * s], [...T(1.7 * W * k + 3.4 * e * k, 0.9, 1.8 * H), 0.25 * s, 0.25 * s]], em);
          m.spine([[...T(2 * W * k, -0.2, 1.9 * H), 0.3 * s, 0.3 * s], [...T(1.7 * W * k + 1.8 * e * k, 0.2, 2.05 * H), 0.35 * s, 0.55 * s]], inner);
          break;
        case 'none': break;
      }
    });
    more?.(T, s, both);
  });
  const g = o.open ?? 0.25;
  const J = (y: number, z: number, w: number, h: number): Knot => { const d = 0.4 - y; return [...T(0, 0.4 - d * Math.cos(g), z - d * Math.sin(g)), w * s, h * s]; };
  m.part('jaw', o.at, () => {
    m.spine([J(0.6, -0.5, 1.5 * W, 0.8), J(-2.2, -0.85 * mh, 1.3 * mw, 0.65), J(end + 0.7, -0.75 * mh, 0.72 * mw, 0.48)], o.jaw ?? muz, 2.3);
    m.spine([J(-1, -0.45 * mh, 0.9 * mw, 0.4), J(end + 1.1, -0.42 * mh, 0.48 * mw, 0.28)], 'm');
    if (o.fangs) both((k) => { const q = J(end + 0.9, -0.5 * mh, 0, 0); m.limb(q[0] + 0.45 * mw * k * s, q[1], q[2], 0.27 * s, q[0] + 0.5 * mw * k * s, q[1] - 0.1, q[2] + 0.85 * o.fangs! * s, 0.12 * s, 'w'); });
  });
}

export type Foot = 'paw' | 'hoof' | 'pad';
function foot(m: Voxels, x: number, y: number, k: number, kind: Foot, mat: string, claw: string | null): void {
  if (kind === 'hoof') { m.limb(x, y, 1.9 * k, 0.85 * k, x, y - 0.4 * k, 0.55 * k, 1.1 * k, claw ?? 'x'); return; }
  if (kind === 'pad') {
    m.limb(x, y, 2 * k, 1.5 * k, x, y - 0.2 * k, 0.8 * k, 1.75 * k, mat);
    for (const t of [-1, 0, 1]) m.ell(x + t * 0.95 * k, y - 1.65 * k + Math.abs(t) * 0.35 * k, 0.55 * k, 0.5 * k, 0.4 * k, 0.55 * k, claw ?? 'e');
    return;
  }
  m.spine([[x, y + 0.7 * k, 0.9 * k, 1 * k, 0.9 * k], [x, y - 0.9 * k, 0.8 * k, 1.3 * k, 0.85 * k]], mat);
  for (const t of [-1, 0, 1]) {
    const ex = x + t * 0.95 * k, ey = y - 1.9 * k + Math.abs(t) * 0.35 * k;
    m.ell(ex, ey, 0.68 * k, 0.56 * k, 0.8 * k, 0.62 * k, mat);
    if (claw) m.limb(ex, ey - 0.5 * k, 0.7 * k, 0.32 * k, ex + t * 0.12 * k, ey - 1.5 * k, 0.3 * k, 0.16, claw);
  }
}
export interface Leg { k?: number; thin?: number; out?: number; step?: number; mat?: string; low?: string; foot?: Foot; claw?: string | null; name?: string }
export function foreleg(m: Voxels, at: V3, o: Leg = {}): void {
  const k = o.k ?? 1, q = (o.thin ?? 1) * k, out = o.out ?? 0.5, step = o.step ?? 0, mat = o.mat ?? 'b', low = o.low ?? mat;
  const [x, y, z] = at;
  m.pair(o.name ?? 'leg', at, () => {
    m.spine([[x - 0.5 * k, y, z + 1.4 * k, 1.2 * k, 2 * k], [x + 0.2 * k, y + 0.3 * k, z - 0.8 * k, 1.4 * k, 1.75 * k], [x + out * 0.7, y + 0.9 * k, z * 0.54, 0.95 * q, 1.1 * q]], mat);
    m.spine([[x + out * 0.7, y + 0.9 * k, z * 0.54, 0.95 * q, 1.1 * q], [x + out, y - step * 0.5, z * 0.28, 0.78 * q, 0.82 * q], [x + out, y - step, 1.1 * k, 0.78 * q, 0.82 * q]], low);
    foot(m, x + out, y - step, k, o.foot ?? 'paw', low, o.claw === undefined ? (o.foot ? null : 'e') : o.claw);
  });
}
export function hindleg(m: Voxels, at: V3, o: Leg = {}): void {
  const k = o.k ?? 1, q = (o.thin ?? 1) * k, out = o.out ?? 0.5, step = o.step ?? -0.6, mat = o.mat ?? 'b', low = o.low ?? mat;
  const [x, y, z] = at, stiff = o.foot === 'pad' ? 0.35 : 1;
  m.pair(o.name ?? 'hind', at, () => {
    m.spine([[x - 0.5 * k, y + 0.3 * k, z + 1 * k, 1.4 * k, 2.3 * k], [x + 0.35 * k, y - 0.4 * k, z - 1 * k, 1.65 * k, 2.2 * k], [x + out * 0.8, y - 1.5 * k * stiff, z * 0.54, 1.05 * q, 1.25 * q]], mat);
    m.spine([[x + out * 0.8, y - 1.5 * k * stiff, z * 0.54, 1 * q, 1.2 * q], [x + out, y + 1.7 * k * stiff - step * 0.5, z * 0.31, 0.72 * q, 0.8 * q], [x + out, y + 0.6 * k * stiff - step, 1.1 * k, 0.76 * q, 0.8 * q]], low);
    foot(m, x + out, y + 0.4 * k * stiff - step, k, o.foot ?? 'paw', low, o.claw === undefined ? (o.foot ? null : 'e') : o.claw);
  });
}

export interface Quad {
  z: number; // the middle of the body, above the ground
  len: number; // from the shoulders to the hips
  chest: [number, number]; waist: [number, number]; rump: [number, number]; // half-widths and half-heights
  neck: Knot[]; // from the shoulders on (the first is added)
  up?: number; // how much higher the shoulders are than the hips
  leg?: Leg; hind?: Leg; under?: string | null; neckUnder?: string | null;
}
// A beast on four legs, without its head and tail. Gives the neck's root, the head's joint, and the line of its back.
export function quad(m: Voxels, o: Quad, coat?: () => void): { root: V3; joint: V3; torso: Knot[]; neck: Knot[] } {
  const h = o.len / 2, up = o.up ?? 0.6, [cw, ch] = o.chest, [ww, wh] = o.waist, [rw, rh] = o.rump;
  const torso: Knot[] = [[0, -h - cw * 0.55, o.z + up, cw * 0.7, ch * 0.74], [0, -h + 0.4, o.z + up * 0.8, cw, ch], [0, h * 0.25, o.z + (ch - wh) * 0.35, ww, wh], [0, h - 0.2, o.z, rw, rh], [0, h + rw * 0.6, o.z + 0.1, rw * 0.62, rh * 0.68]];
  trunk(m, torso, o.under === undefined ? 'l' : o.under);
  coat?.();
  const n: Knot[] = [[0, -h - cw * 0.15, o.z + up + ch * 0.25, Math.min(cw * 0.82, o.neck[0][3] * 1.35), Math.min(ch * 0.82, o.neck[0][4] * 1.35)], ...o.neck];
  const root: V3 = [n[0][0], n[0][1], n[0][2]];
  m.part('neck', root, () => { m.spine(n, 'b'); if (o.neckUnder !== null && o.under !== null) belly(m, n, o.neckUnder ?? 'l', 0.05, 0.98, 0.7); coat?.(); });
  const k = o.leg?.k ?? 1;
  foreleg(m, [cw * 0.62, -h + 0.2, o.z + up * 0.5 - ch * 0.35], { step: 0.9, ...o.leg });
  hindleg(m, [rw * 0.62, h - 0.4, o.z - rh * 0.2], { ...o.leg, k, ...o.hind });
  const e = n[n.length - 1];
  return { root, joint: [0, e[1] - 0.3, e[2] + 0.2], torso, neck: n };
}

// Bands across what follows a curve: each cube goes by the point of the curve that it is nearest to.
export function ringed(m: Voxels, pts: Knot[], mat: string, ring: string, bands: number): void {
  const at: V3[] = [], r: number[] = [];
  for (let i = 0; i <= 60; i++) { const q = along(pts, i / 60); at.push(q.p); r.push((Math.max(q.w, q.h) * 1.35 + 0.2) ** 2); }
  m.recolor((x, y, z, c) => {
    if (c !== mat) return c;
    let near = 0, d = 1e9;
    for (let i = 0; i <= 60; i++) { const e = (at[i][0] - x) ** 2 + (at[i][1] - y) ** 2 + (at[i][2] - z) ** 2; if (e < d) { d = e; near = i; } }
    return d < r[near] && near > 0 && ((near / 60) * bands + 0.25) % 1 > 0.55 ? ring : c;
  });
}

// A tail: a curve, thick in the middle for a brush, its end in another color.
export function tail(m: Voxels, pts: Knot[], mat = 'b', tip?: string, from = 0.66, rings?: string, bands = 5): void {
  m.part('tail', [pts[0][0], pts[0][1], pts[0][2]], () => {
    m.spine(pts, mat);
    if (rings) ringed(m, pts, mat, rings, bands);
    if (tip) { const out: Knot[] = []; for (let i = 0; i <= 4; i++) { const q = along(pts, from + ((1 - from) * i) / 4); out.push([...q.p, q.w * 1.04, q.h * 1.04]); } m.spine(out, tip); }
  });
}

export interface Arm { elbow: V3; hand: V3; r?: number; mat?: string; low?: string; claw?: string | null }
export function arm(m: Voxels, at: V3, o: Arm, more?: () => void): void {
  const r = o.r ?? 1, mat = o.mat ?? 'b', low = o.low ?? mat;
  m.pair('arm', at, () => {
    const [hx, hy, hz] = o.hand;
    m.spine([[at[0] - 0.4 * r, at[1], at[2] + 0.2, 1.35 * r, 1.4 * r], [...o.elbow, 1 * r, 1.05 * r]], mat);
    m.spine([[...o.elbow, 1 * r, 1.05 * r], [...o.hand, 0.85 * r, 0.85 * r]], low);
    m.ell(hx, hy - 0.3 * r, hz, 1.1 * r, 1.05 * r, 0.95 * r, low);
    const down = o.elbow[2] > hz + 1 ? -1 : 0.3;
    for (const t of [-1, 0, 1]) {
      const x = hx + t * 0.75 * r, y = hy - 1.15 * r, z = hz + down * 0.35 * r;
      m.ell(x, y, z, 0.42 * r, 0.55 * r, 0.45 * r, low);
      if (o.claw !== null) m.limb(x, y - 0.3 * r, z, 0.3 * r, x + t * 0.15 * r, y - 1.2 * r, z - 0.55 * r, 0.14, o.claw ?? 'e');
    }
    more?.();
  });
}
export interface Upright { z: number; k?: number; fat?: number; tall?: number; chest?: number; under?: string | null; leg?: Leg; arm?: Arm; neck?: number }
// One that stands on its hind legs. Gives the neck's root, the head's joint and the line of its body.
export function upright(m: Voxels, o: Upright, coat?: () => void): { root: V3; joint: V3; torso: Knot[] } {
  const k = o.k ?? 1, f = (o.fat ?? 1) * k, t = (o.tall ?? 1) * k, c = (o.chest ?? 1) * k;
  const torso: Knot[] = [[0, 1.5 * k, o.z - 0.4 * k, 2 * f, 1.9 * f], [0, 1 * k, o.z + 2.2 * t, 2.9 * f, 2.7 * f], [0, 0.2 * k, o.z + 5.6 * t, 2.6 * c, 2.3 * c], [0, -0.3 * k, o.z + 8 * t, 1.7 * c, 1.6 * c]];
  trunk(m, torso, o.under === undefined ? 'l' : o.under);
  coat?.();
  hindleg(m, [1.7 * f, 1 * k, o.z + 0.4 * k], { k: 0.95 * k, out: 0.9 * k, name: 'leg', step: 0.6, ...o.leg });
  if (o.arm) arm(m, [2.1 * c, -0.2 * k, o.z + 6.6 * t], o.arm);
  const e = torso[3];
  return { root: [0, 0, o.z + 7 * t], joint: [0, e[1] - 0.2, e[2] + (o.neck ?? 0.6) * k], torso };
}

// --- how they move ---
// (as the dragons do, and the arms along: raised, then brought down)
export function brawl(m: Voxels, root: V3, joint: V3, o: { tail?: number; lunge?: number; swing?: number } = {}): void {
  motions(m, root, joint, { tail: o.tail, lunge: o.lunge ?? 5 });
  const idle = m.idle, attack = m.attack, q = o.swing ?? 1;
  m.idle = (t) => ({ ...idle(t), 'arm.R': { rx: 0.08 * sn(t, 1, 0.2) }, 'arm.L': { rx: 0.08 * sn(t, 1, 0.5) } });
  m.attack = (t): Pose => { const w = windUp(t), h = strike(t); return { ...attack(t), 'arm.R': { rx: (-1.5 * w - 0.7 * h) * q }, 'arm.L': { rx: (-0.5 * w - 0.9 * h) * q } }; };
}
