// A face for a thing that has none: eyes with lids, a mouth that is up to something, set into a rounded front.
import type { Knot, Voxels } from './Voxel';
import { TAU, sn } from './NewModels';
import type { V3 } from './DragonKit';
import { glare, horn } from './BirdKit';

export interface Mug { gap?: number; look?: number; eye?: string; pupil?: string; brow?: string | null; mouth?: 'grin' | 'roar' | 'smile' | 'o' | 'none'; fang?: number; r?: number; blush?: string; drop?: number; x?: number }
// At the front surface `y`, eyes at height `z`; `r` is how round the front is.
export function mug(m: Voxels, y: number, z: number, s = 1, o: Mug = {}): void {
  const r = o.r ?? 6, X = o.x ?? 0, at = (x: number): number => y + r - Math.sqrt(Math.max(0.5, r * r - x * x)), g = (o.gap ?? 1.75) * s, k = z - (o.drop ?? 2.5) * s;
  const both = (d: (q: number) => void): void => { d(1); d(-1); }, e = (o.look ?? 1) * 1.12 * s;
  if (X === 0) glare(m, g, at(g) + 0.25, z, e, o.eye ?? 'w', o.brow === undefined ? 'd' : o.brow, 0.3, o.pupil);
  else both((q) => { m.ell(X + g * q, at(g) + 0.2, z, e, e * 0.7, e * 1.05, o.eye ?? 'w'); m.ell(X + g * q * 0.86, at(g) - e * 0.5, z, e * 0.5, e * 0.4, e * 0.66, 'k'); if (o.brow !== null) m.spine([[X + g * q - 1.1 * e * q, at(0) - e * 0.4, z + e * 0.65, 0.35 * e, 0.3 * e], [X + g * q + 1.1 * e * q, at(g) - e * 0.1, z + e * 1.35, 0.4 * e, 0.3 * e]], o.brow ?? 'd'); });
  const M = o.mouth ?? 'grin', f = o.fang ?? 1;
  if (M === 'roar') { m.ell(X, at(0) + 0.1, k - 0.3 * s, 1.6 * s, 0.7 * s, 1.35 * s, 'm'); m.ell(X, at(0) - 0.35 * s, k - 0.9 * s, 0.9 * s, 0.4 * s, 0.5 * s, 'r'); if (f) both((q) => { m.limb(X + 0.8 * s * q, at(1) - 0.4 * s, k + 0.7 * s, 0.34 * s, X + 0.8 * s * q, at(1) - 0.6 * s, k - 0.4 * s * f, 0.1, 'w'); }); }
  else if (M === 'grin' || M === 'smile') { const w = M === 'grin' ? 0.42 : 0.24, c = M === 'grin' ? 'm' : 'o', p = (x: number, h: number, q: number): Knot => [X + x * s, at(x * s), k + h * s, q * s, q * s]; m.spine([p(-2, 0.7, w * 0.5), p(-1, -0.1, w), p(0, -0.35, w), p(1, -0.1, w), p(2, 0.7, w * 0.5)], c); if (M === 'grin' && f) both((q) => m.limb(X + 1 * s * q, at(s) - 0.35 * s, k + 0.25 * s, 0.3 * s, X + 1 * s * q, at(s) - 0.5 * s, k - 0.75 * s * f, 0.1, 'w')); }
  else if (M === 'o') m.ell(X, at(0), k, 0.65 * s, 0.4 * s, 0.75 * s, 'm');
  if (o.blush) both((q) => m.ell(X + (g + 1.5 * s) * q, at(g + 1.5 * s) + 0.1, z - 1.4 * s, 0.75 * s, 0.4 * s, 0.45 * s, o.blush!));
}
// The motion of what is soft: it swells and sinks, then flings itself.
export function squish(m: Voxels, o: { hover?: number; lunge?: number; soft?: number; parts?: Record<string, (t: number) => object> } = {}): void {
  const q = o.soft ?? 0.05, h = o.hover ?? 0; m.idle = (t) => { const p: Record<string, object> = { '*': { dz: h * (1 + 0.5 * sn(t)), sx: 1 + q * sn(t, 1, 0.25), sy: 1 + q * sn(t, 1, 0.25), sz: 1 - q * sn(t, 1, 0.25) } }; for (const k in o.parts) p[k] = o.parts[k](t); return p; };
  m.attack = (t) => { const w = Math.sin(Math.min(1, t / 0.22) * Math.PI), s = Math.max(0, Math.sin(Math.min(1, Math.max(0, (t - 0.15) / 0.55)) * Math.PI)); const p: Record<string, object> = { '*': { dy: 1.4 * w - (o.lunge ?? 8) * s, dz: h + 3.4 * s, sx: 1 + 0.14 * w - 0.06 * s, sy: 1 + 0.14 * w + 0.08 * s, sz: 1 - 0.2 * w + 0.1 * s } }; for (const k in o.parts) p[k] = o.parts[k](t); return p; };
}
export const gloss = (m: Voxels, x: number, y: number, z: number, r: number, mat = 'w'): void => { m.ell(x, y, z, r, r * 0.55, r * 1.25, mat); m.ell(x + r * 1.1, y - r * 0.1, z - r * 1.9, r * 0.45, r * 0.35, r * 0.5, mat); };
export const drips = (m: Voxels, z: number, r: number, n: number, l: number, w: number, mat: string, y = 0): void => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.2, c = Math.cos(a), s = Math.sin(a), d = l * (0.55 + 0.45 * Math.abs(Math.sin(i * 2.3 + 1))); m.spine([[c * r * 0.86, y + s * r * 0.86, z + w * 0.4, w, w * 0.8], [c * r * 1.02, y + s * r * 1.02, z - d * 0.6, w * 0.72, w * 0.6], [c * r * 1.03, y + s * r * 1.03, z - d, w * 0.95, w * 0.8]], mat); } };
export const puddle = (m: Voxels, r: number, mat: string, y = 0): void => { m.ell(0, y, 0.5, r, r * 0.92, 0.75, mat); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.3, q = r * (0.86 + 0.16 * Math.sin(i * 2.7)); m.ell(Math.cos(a) * q, y + Math.sin(a) * q * 0.92, 0.5, r * 0.24, r * 0.22, 0.75, mat); } };
export const leafy = (m: Voxels, a: V3, b: V3, w: number, mat: string, vein?: string): void => { const c: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[2]) || 1, n: V3 = [(-d[2] / l) * w, 0, (d[0] / l) * w]; if (Math.hypot(d[0], d[2]) < 0.6) { n[0] = w; n[2] = 0; } const L: V3 = [c[0] + n[0], c[1], c[2] + n[2]], R: V3 = [c[0] - n[0], c[1], c[2] - n[2]]; m.sheet(a, L, b, 0.8, mat); m.sheet(a, R, b, 0.8, mat); if (vein) m.limb(...a, 0.35, ...b, 0.2, vein); };
export const thorns = (m: Voxels, pts: V3[], l: number, mat: string): void => { for (let i = 0; i < pts.length; i++) { const p = pts[i], a = i * 2.4; horn(m, [p, [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l * 0.8, p[2] + l * 0.3]], 0.5, mat, 0.12); } };
