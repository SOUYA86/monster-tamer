// Parts for those that go on two legs like people but are none: bodies with chests, waists and jointed limbs; robes that
// fall in folds; heads with brows, noses, jaws and ears; hair, beards, cloaks, blades.
import type { Knot, Voxels } from './Voxel';
import { TAU } from './NewModels';
import type { V3 } from './DragonKit';
import { brawl } from './BeastKit';
import { flip, glare, horn } from './BirdKit';

export type T3 = (x: number, y: number, z: number) => V3;
export interface Man {
  z?: number; k?: number; fat?: number; broad?: number; skin?: string; top?: string; pants?: string; boot?: string | null; sleeve?: string; cuff?: string; glove?: string; claw?: string | null;
  robe?: string; hem?: number; fold?: string; tatter?: boolean; lean?: number; pecs?: string; belt?: string; limb?: number; hoof?: string; legless?: boolean;
  right?: [V3, V3] | null; left?: [V3, V3] | null; step?: number;
}
export interface Frame { root: V3; joint: V3; z: number; k: number; R: V3; L: V3; top: number }
export function man(m: Voxels, o: Man = {}): Frame {
  const k = o.k ?? 1, z = o.z ?? 9, b = o.broad ?? 1, f = o.fat ?? 1, sk = o.skin ?? 'b', top = o.top ?? sk, q = o.limb ?? 1, ln = o.lean ?? 0.6;
  const torso: Knot[] = [[0, 0.6, z - 0.4, 1.9 * k * f, 1.6 * k * f], [0, 0.4 - (f - 1) * 1.6, z + 2.4 * k, 1.9 * k * f, 1.7 * k * f], [0, 0.2 - ln, z + 5.6 * k, 2.7 * k * b, 2.1 * k * (0.5 + 0.5 * f)], [0, 0.2 - ln, z + 7.6 * k, 1.9 * k * b, 1.5 * k]];
  if (!o.legless) {
    if (o.robe) {
      const h = o.hem ?? 5.4; m.lathe(0, 0.6, [[0.5, h * 0.96], [1.2, h], [z * 0.5, h * 0.74], [z + 0.6, 2.2 * k * f], [z + 2, 2 * k * f]], o.robe);
      m.recolor((x, y, w, c) => (c === o.robe && w < z && Math.sin(Math.atan2(y - 0.6, x) * 9 + w * 0.12) > 0.55 ? (o.fold ?? 'd') : c));
      for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, r = h * 0.9; if (o.tatter) horn(m, [[Math.cos(a) * r * 0.9, 0.6 + Math.sin(a) * r * 0.9, 3], [Math.cos(a) * (r + 0.6), 0.6 + Math.sin(a) * (r + 0.6), 1.4], [Math.cos(a) * (r + 1.8), 0.6 + Math.sin(a) * (r + 1.8), 0.3]], 1.1, i % 2 ? o.robe : (o.fold ?? 'd'), 0.2); }
    } else {
      const leg = (st: number): void => {
        const hip: V3 = [1.3 * k * f, 0.6, z], kn: V3 = [2.1 * k * f, st * 0.6 - 1.2 * k, z * 0.52], ft: V3 = [2.4 * k * f, st + 0.6, 1], p = o.pants ?? sk, r = 1.25 * k * q;
        m.limb(...hip, r * 1.15, ...kn, r * 0.85, p); m.limb(...kn, r * 0.85, ...ft, r * 0.62, o.boot ?? p);
        if (o.hoof) { m.spine([[ft[0], ft[1], 1.9, r * 0.8, r * 0.8], [ft[0], ft[1] - 0.6, 0.5, r * 1.1, r * 1.1]], o.hoof); return; }
        m.spine([[ft[0], ft[1] + 0.5 * k, 0.8 * k, 0.9 * k * q, 0.8 * k], [ft[0] + 0.3, ft[1] - 1.8 * k, 0.65 * k, 1.05 * k * q, 0.65 * k]], o.boot ?? p);
        if (o.claw) for (const t of [-0.6, 0, 0.6]) m.limb(ft[0] + 0.3 + t * k * q, ft[1] - 2.4 * k, 0.6 * k, 0.4 * k, ft[0] + 0.4 + t * 1.2 * k * q, ft[1] - 3.4 * k, 0.4, 0.14, o.claw);
      };
      const s = o.step ?? 1.6; m.part('leg.R', [1.3 * k * f, 0.6, z], () => leg(-s)); m.part('leg.L', [-1.3 * k * f, 0.6, z], () => flip(m, () => leg(s)));
    }
  }
  m.part('body', [0, 0, 0], () => {
    m.spine(torso, top, 2.2); m.ell(0, 0.6, z, 1.95 * k * f, 1.7 * k * f, 1.4 * k, o.robe ?? o.pants ?? top);
    if (o.pecs) { m.sym(() => m.ell(1.25 * k * b, -1.35 * k - ln, z + 5.9 * k, 1.35 * k * b, 0.95 * k, 1.05 * k, o.pecs!)); for (const w of [2.2, 3.7]) m.sym(() => m.ell(0.7 * k, 0.4 - 1.5 * k * f - (f - 1) * 1.6, z + w * k, 0.62 * k, 0.5 * k, 0.62 * k, o.pecs!)); }
    if (o.belt) { for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, e = ((i + 1) / 20) * TAU, r = 2.05 * k * f; m.limb(Math.cos(a) * r, 0.5 + Math.sin(a) * r * 0.9, z + 0.8 * k, 0.5 * k, Math.cos(e) * r, 0.5 + Math.sin(e) * r * 0.9, z + 0.8 * k, 0.5 * k, o.belt); } m.ell(0, 0.4 - 1.95 * k * f, z + 0.8 * k, 0.75 * k, 0.5, 0.75 * k, 'y'); }
    m.limb(0, 0.2 - ln, z + 7.4 * k, 1.1 * k, 0, 0 - ln, z + 9 * k, 1 * k, sk);
  });
  const sh: V3 = [2.75 * k * b, 0.2 - ln, z + 6.8 * k], neutral: [V3, V3] = [[sh[0] + 2.4 * k, 0.4, z + 3.8 * k], [sh[0] + 2.2 * k, -3.4 * k, z + 4.8 * k]];
  const R = o.right === undefined ? neutral : o.right, L = o.left === undefined ? neutral : o.left, r = 1.1 * k * q, sl = o.sleeve ?? top;
  const one = (p: [V3, V3]): void => {
    m.ell(...sh, 1.4 * k * q, 1.35 * k * q, 1.4 * k * q, sl); m.limb(...sh, r * 1.05, ...p[0], r * 0.86, sl); m.limb(...p[0], r * 0.92, ...p[1], r * 0.72, o.cuff ?? sl);
    if (o.robe && o.cuff === undefined) m.spine([[...p[0], r, r], [p[1][0] - (p[1][0] - p[0][0]) * 0.2, p[1][1] - (p[1][1] - p[0][1]) * 0.2, p[1][2] - (p[1][2] - p[0][2]) * 0.2 - 0.5, r * 1.4, r * 1.7]], sl);
    const [x, y, w] = p[1]; m.ell(x, y, w, r * 1, r * 1, r * 1, o.glove ?? sk); if (o.claw) for (const t of [-0.6, 0, 0.6]) horn(m, [[x + t * r, y - r * 0.7, w + 0.2], [x + t * r * 1.5, y - r * 1.7, w + r * 0.6], [x + t * r * 1.6, y - r * 2.3, w]], 0.42 * k * Math.max(1, q * 0.85), o.claw, 0.15); else m.ell(x - r * 0.7, y - r * 0.4, w + r * 0.5, r * 0.42, r * 0.5, r * 0.45, o.glove ?? sk);
  };
  if (R) m.part('arm.R', sh, () => one(R)); if (L) m.part('arm.L', [-sh[0], sh[1], sh[2]], () => flip(m, () => one(L)));
  const y = -ln; return { root: [0, y, z + 6 * k], joint: [0, y, z + 8.6 * k], z, k, R: R ? R[1] : sh, L: L ? [-L[1][0], L[1][1], L[1][2]] : [-sh[0], sh[1], sh[2]], top: z + 7.6 * k };
}
export interface Visage {
  s?: number; skin?: string; wide?: number; jaw?: number; eye?: string; pupil?: string; look?: number; brow?: string | null; nose?: 'broad' | 'hook' | 'long' | 'none'; noseMat?: string; ears?: 'point' | 'round' | 'none'; ear?: number;
  mouth?: 'roar' | 'shut' | 'grin' | 'none'; tusk?: number; horns?: string; hl?: number;
}
// The head of a person that is none.
export function visage(m: Voxels, joint: V3, o: Visage = {}, more?: (T: T3, s: number, both: (d: (k: number) => void) => void) => void): T3 {
  const s = o.s ?? 1, sk = o.skin ?? 'b', w = o.wide ?? 1, j = o.jaw ?? 1, T: T3 = (x, y, z) => [joint[0] + x * s, joint[1] + y * s, joint[2] + z * s];
  const both = (d: (k: number) => void): void => { d(1); d(-1); };
  m.part('head', joint, () => {
    m.spine([[...T(0, -0.7, 0.7), 1.5 * s * w * j, 1.5 * s], [...T(0, -0.6, 2.2), 2.15 * s * w, 2.1 * s], [...T(0, -0.3, 3.6), 1.9 * s * w, 1.9 * s]], sk); m.ell(...T(0, -1.6, 0.5), 1.25 * s * w * j, 0.9 * s, 0.9 * s, sk);
    const [, ey, ez] = T(0, -2.2, 2.7); glare(m, 0.92 * s * w, ey, ez, (o.look ?? 1) * 0.72 * s, o.eye ?? 'y', o.brow === undefined ? 'd' : o.brow, 0.25, o.pupil);
    const N = o.nose ?? 'broad', nm = o.noseMat ?? sk; if (N === 'broad') m.spine([[...T(0, -2.4, 2.4), 0.4 * s, 0.4 * s], [...T(0, -3, 1.7), 0.7 * s, 0.5 * s]], nm); else if (N === 'hook') horn(m, [T(0, -2.3, 2.6), T(0, -3.8, 2.2), T(0, -4, 1.2)], 0.62 * s, nm, 0.3); else if (N === 'long') horn(m, [T(0, -2.2, 2.4), T(0, -4.4, 2.2), T(0, -6, 2.4)], 0.8 * s, nm, 0.5);
    if (o.ears !== 'none') both((k) => { const E = o.ear ?? 1; if (o.ears === 'round') m.ell(...T(2.2 * w * k, -0.3, 2.3), 0.5 * s, 0.7 * s, 0.8 * s, sk); else m.spine([[...T(1.9 * w * k, -0.4, 2.3), 0.5 * s, 0.8 * s], [...T((1.9 * w + 1.4 * E) * k, 0.2, 3), 0.4 * s, 0.7 * s], [...T((1.9 * w + 3 * E) * k, 0.9, 4), 0.15 * s, 0.2 * s]], sk); });
    const M = o.mouth ?? 'shut'; if (M === 'roar') { m.ell(...T(0, -2.3, 0.55), 1.1 * s * w * j, 0.6 * s, 0.85 * s, 'm'); both((k) => { m.limb(...T(0.75 * k * w, -2.8, 1.2), 0.28 * s, ...T(0.75 * k * w, -2.9, 0.3), 0.1, 'w'); m.limb(...T(0.35 * k * w, -2.9, -0.1), 0.24 * s, ...T(0.35 * k * w, -2.9, 0.5), 0.1, 'w'); }); } else if (M === 'grin') { m.spine([[...T(-1.2 * w, -2, 1.2), 0.25 * s, 0.25 * s], [...T(0, -2.6, 0.6), 0.4 * s, 0.4 * s], [...T(1.2 * w, -2, 1.2), 0.25 * s, 0.25 * s]], 'm'); } else if (M === 'shut') m.spine([[...T(-0.8 * w, -2.25, 0.5), 0.2 * s, 0.2 * s], [...T(0, -2.55, 0.75), 0.22 * s, 0.2 * s], [...T(0.8 * w, -2.25, 0.5), 0.2 * s, 0.2 * s]], 'o');
    if (o.tusk) both((k) => horn(m, [T(0.95 * k * w * j, -2.4, 0.2), T(1.4 * k * w * j, -3, 0.4 + o.tusk! * 0.5), T(1.25 * k * w * j, -2.9, 0.5 + o.tusk!)], 0.4 * s, 'e', 0.15));
    if (o.horns) both((k) => { const H = o.hl ?? 1; horn(m, [T(1.2 * k, -0.8, 4.8), T((1.2 + 1.8 * H) * k, -1.2, 5.4 + 1.2 * H), T((1.2 + 1.6 * H) * k, -1.8, 5.2 + 3.6 * H)], 0.75 * s, o.horns!, 0.18); });
    more?.(T, s, both);
  }); return T;
}
// Hair: a cap with a parting and locks that fall `len` below the ears.
export function hair(m: Voxels, T: T3, s: number, mat: string, len = 0, o: { fringe?: boolean; spike?: number; w?: number; lock?: string } = {}): void {
  const w = o.w ?? 1; m.ell(...T(0, 0.3, 3.3), 2.35 * s * w, 2.2 * s, 2.3 * s, mat); m.ell(...T(0, 0.8, 2), 2.2 * s * w, 1.8 * s, 2 * s, mat);
  if (o.fringe) for (const x of [-1.5, -0.75, 0, 0.75, 1.5]) horn(m, [T(x * w, -1.2, 5), T(x * 1.15 * w, -2.4, 4.4), T(x * 1.2 * w, -2.7, 3.5 - Math.abs(x) * 0.5)], 0.62 * s, mat, 0.2);
  if (o.spike) for (let i = 0; i < 9; i++) { const a = -0.3 + (i / 8) * 3.74; horn(m, [T(Math.cos(a) * 1.6 * w, 0.4, 3.6 + Math.sin(a) * 1.5), T(Math.cos(a) * 2.8 * w, 1.2, 3.8 + Math.sin(a) * 2.6), T(Math.cos(a) * (2.6 + o.spike) * w, 2.2, 4 + Math.sin(a) * (2.4 + o.spike))], 0.9 * s, i % 2 ? mat : (o.lock ?? mat), 0.2); }
  if (len) { for (const x of [-1.8, -0.9, 0, 0.9, 1.8]) horn(m, [T(x * w, 1.2, 2.6), T(x * 1.3 * w, 2.4, 1 - len * 0.4), T(x * 1.4 * w, 2.6, 0.6 - len)], 1.05 * s, x === 0.9 && o.lock ? o.lock : mat, 0.3); for (const k of [1, -1]) horn(m, [T(2 * k * w, -0.6, 3.2), T(2.5 * k * w, -0.8, 1.2), T(2.4 * k * w, -1, 0.8 - len * 0.6)], 0.75 * s, mat, 0.25); }
}
export function beard(m: Voxels, T: T3, s: number, mat: string, len = 3): void { for (const x of [-1.2, -0.6, 0, 0.6, 1.2]) horn(m, [T(x, -1.9, 0.9), T(x * 1.1, -2.7, -0.4), T(x * 0.6, -2.5, 0.4 - len + Math.abs(x))], 0.8 * s, mat, 0.25); for (const k of [1, -1]) horn(m, [T(0.1 * k, -2.8, 1.3), T(1.2 * k, -3, 1), T(2 * k, -2.6, 0.2)], 0.42 * s, mat, 0.2); }
// A loincloth of ragged strips; `mat2` for every other.
export function skirt(m: Voxels, f: Frame, r: number, len: number, mat: string, mat2 = mat): void { m.part('body', [0, 0, 0], () => { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, c = Math.cos(a), s = Math.sin(a), y = 0.5; m.spine([[c * r * 0.85, y + s * r * 0.8, f.z + 1, 0.9 * f.k, 0.6], [c * r * 1.15, y + s * r * 1.1, f.z + 1 - len * 0.6, 0.95 * f.k, 0.5], [c * r * 1.25, y + s * r * 1.2, f.z + 1 - len * (0.85 + (i % 3) * 0.1), 0.45 * f.k, 0.3]], i % 2 ? mat2 : mat); } }); }
// A cloak from the shoulders, blown back.
export function cloak(m: Voxels, f: Frame, w: number, to: number, mat: string, inner = mat, collar = 0): void {
  const t = f.top; m.part('cape', [0, 1.4, t], () => { const n = 7; for (let i = 0; i < n; i++) { const u = (i / n) * 2 - 1, v = ((i + 1) / n) * 2 - 1, p = (q: number, j: number): V3 => [q * 2.2 * f.k, 1.4 * f.k - q * q * 0.6, t + j * 0], e = (q: number): V3 => [q * w, 4.4 * f.k + Math.cos(q * 5) * 0.8, to + (Math.round((q + 1) * 3.5) % 2) * 1.4]; m.sheet(p(u, 0), p(v, 0), e(u), 0.9, i % 2 ? mat : inner); m.sheet(p(v, 0), e(u), e(v), 0.9, i % 2 ? mat : inner); } });
  if (collar) m.part('body', [0, 0, 0], () => m.sym(() => { m.sheet([0.4, 1.8 * f.k, t], [2.6 * f.k, 0, t], [3.4 * f.k, 1.2, t + collar], 0.9, mat); m.sheet([0.4, 1.8 * f.k, t], [3.4 * f.k, 1.2, t + collar], [1, 2.4 * f.k, t + collar * 0.9], 0.9, inner); }));
}
export function blade(m: Voxels, a: V3, b: V3, w = 1.6, mat = 't', hilt = 'y', grip = 'n'): void { const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), u: V3 = [d[0] / l, d[1] / l, d[2] / l], at = (q: number): V3 => [a[0] + u[0] * q, a[1] + u[1] * q, a[2] + u[2] * q]; m.limb(...at(-1.6), 0.45, ...at(1.2), 0.45, grip); m.ell(...at(-1.9), 0.6, 0.6, 0.6, hilt); const g = at(1.4), sx = Math.abs(u[0]) > 0.8 ? 0 : 1; m.limb(g[0] - 1.7 * sx, g[1], g[2] - 1.7 * (1 - sx), 0.45, g[0] + 1.7 * sx, g[1], g[2] + 1.7 * (1 - sx), 0.45, hilt); m.beam(...at(1.6), ...b, w, 0.7, mat, 0.85); }
export function pole(m: Voxels, x: number, y: number, z0: number, z1: number, r = 0.45, mat = 'n'): void { m.limb(x, y, z0, r, x, y, z1, r, mat); }
export const fight = (m: Voxels, f: Frame, lunge = 6): void => { brawl(m, f.root, f.joint, { lunge }); const a = m.idle; m.idle = (t) => ({ ...a(t), cape: { rx: 0.06 * Math.sin(t * TAU) } }); };
export const plate = (m: Voxels, f: Frame, mat: string, trim: string, spike = 0): void => { for (const s of [1, -1]) m.part(s > 0 ? 'arm.R' : 'arm.L', [2.75 * f.k * s, 0, f.z + 6.8 * f.k], () => { const x = 3.4 * f.k * s, z = f.z + 7.4 * f.k; m.ell(x, f.joint[1] + 0.2, z, 2 * f.k, 1.9 * f.k, 1.6 * f.k, mat); m.ell(x, f.joint[1] + 0.2, z - 0.7 * f.k, 2.15 * f.k, 2.05 * f.k, 0.6 * f.k, trim); if (spike) horn(m, [[x, 0, z + f.k], [x + s * 1.4, 0, z + 1.4 * f.k + spike * 0.5], [x + s * 1.6, 0, z + f.k + spike]], 0.95 * f.k, trim, 0.15); }); };
