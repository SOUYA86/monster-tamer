// What the birds are built of: wings of single feathers in two layers, a fan of a tail, beaks of every trade, thin legs
// with toes that grip; and `glare`, the eyes that the insects, the fish and the folk have as well.
// (x to its right, the front is -y, z up; goes on from DragonKit.ts and BeastKit.ts.)
import type { Knot, Voxels } from './Voxel';
import { type V3, horn, motions } from './DragonKit';
import { belly, tufts } from './BeastKit';

export const mid = (a: V3, b: V3, t = 0.5): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export function on(pts: V3[], u: number): V3 {
  const q = Math.max(0, Math.min(pts.length - 1.0001, u * (pts.length - 1))), i = Math.floor(q);
  return mid(pts[i], pts[i + 1], q - i);
}

// A pair of eyes at (±x, y, z), each a ball with a pupil and a brow drawn down over it. `out`: how far to the side they look.
export function glare(m: Voxels, x: number, y: number, z: number, r: number, eye = 'y', brow: string | null = 'd', out = 0.15, pupil = 'k'): void {
  const l = Math.hypot(1, out), ox = out / l, oy = -1 / l;
  m.sym(() => {
    m.ell(x, y, z, r, r, r * 0.95, eye);
    m.ell(x + ox * r * 0.78, y + oy * r * 0.78, z - 0.06 * r, r * (0.36 + 0.14 * out), r * 0.42, r * 0.58, pupil, true);
    if (brow) m.spine([[x - 0.95 * r + ox * r * 0.6, y - 0.95 * r + ox * r * 0.5, z + 0.5 * r, 0.3 * r, 0.28 * r], [x + 0.25 * r + ox * r * 0.3, y - 0.8 * r + ox * r * 0.5, z + 1.05 * r, 0.42 * r, 0.36 * r], [x + 0.95 * r, y + 0.1 * r + ox * r * 0.5, z + 1.15 * r, 0.24 * r, 0.24 * r]], brow);
  });
}

export interface Feathers { mat?: string; mat2?: string; tip?: string; cover?: string; coverLen?: number; th?: number; notch?: number; front?: number }
// `n` feathers from a line (the arm) to a line (their tips), with a shorter layer over them.
export function feathers(m: Voxels, arm: V3[], tips: V3[], n: number, o: Feathers = {}): void {
  const mat = o.mat ?? 'b', th = o.th ?? 0.7, notch = o.notch ?? 0.8, f = o.front ?? -0.55;
  for (let i = 0; i < n; i++) {
    const u = i / n, v = (i + 1) / n, a = on(arm, u), b = on(arm, v), c = mid(a, on(tips, u), notch), d = mid(b, on(tips, v), notch), e = on(tips, (u + v) / 2);
    const q = i % 2 ? o.mat2 ?? mat : mat;
    m.sheet(a, b, c, th, q); m.sheet(b, d, c, th, q); m.sheet(c, d, e, th, o.tip ?? q);
  }
  if (o.cover) {
    const k = o.coverLen ?? 0.5, w = (p: V3): V3 => [p[0], p[1] + f, p[2]], N = Math.max(2, Math.round(n * 0.8));
    for (let i = 0; i < N; i++) {
      const u = i / N, v = (i + 1) / N, a = w(on(arm, u)), b = w(on(arm, v)), c = w(mid(on(arm, u), on(tips, u), k * 0.75)), d = w(mid(on(arm, v), on(tips, v), k * 0.75)), e = w(mid(on(arm, (u + v) / 2), on(tips, (u + v) / 2), k));
      m.sheet(a, b, c, th, o.cover); m.sheet(b, d, c, th, o.cover); m.sheet(c, d, e, th, o.cover);
    }
  }
}
// Wings thrown open: `span` and `rise` reach out and up from the shoulder.
export function spread(m: Voxels, root: V3, o: Feathers & { span?: number; rise?: number; n?: number; r?: number; back?: number; name?: string; drop?: number } = {}): void {
  const s = o.span ?? 10, h = o.rise ?? 9, y = o.back ?? 1.6, r = o.r ?? 0.9, [a, b, c] = root, dr = o.drop ?? 2;
  const arm: V3[] = [root, [a + s * 0.36, b + y * 0.7, c + h * 0.34], [a + s * 0.6, b + y, c + h * 0.62]];
  const tips: V3[] = [[a + s * 0.12, b + y * 1.6, c - dr], [a + s * 0.62, b + y * 1.8, c - dr * 0.8], [a + s, b + y * 1.5, c + h * 0.3], [a + s * 0.98, b + y, c + h * 1.02]];
  m.pair(o.name ?? 'wing', root, () => { feathers(m, arm, tips, o.n ?? 7, o); m.spine(arm.map((p, i) => [p[0], p[1] - 0.2, p[2], r * (1.35 - i * 0.3), r * (1.35 - i * 0.3)] as Knot), o.cover ?? o.mat ?? 'b'); });
}
// Wings folded along the body.
export function folded(m: Voxels, root: V3, o: Feathers & { len?: number; deep?: number; n?: number; name?: string } = {}): void {
  const L = o.len ?? 7, D = o.deep ?? 3.4, [a, b, c] = root;
  m.pair(o.name ?? 'wing', root, () => {
    const arm: V3[] = [[a + 0.2, b - 1, c - D * 0.7], [a + 0.7, b - 1.2, c], [a + 0.5, b + L * 0.3, c + 0.9]], tips: V3[] = [[a + 0.9, b + L * 0.3, c - D * 1.05], [a + 0.9, b + L * 0.72, c - D * 0.8], [a + 0.1, b + L, c - D * 0.3]];
    feathers(m, arm, tips, o.n ?? 5, { ...o, cover: undefined, th: 0.9 });
    m.spine([[...arm[0], 0.9, D * 0.35], [...arm[1], 1.1, D * 0.45], [...arm[2], 0.8, D * 0.32]], o.cover ?? o.mat ?? 'b');
  });
}
export function fan(m: Voxels, at: V3, o: Feathers & { len?: number; wide?: number; up?: number; n?: number; name?: string } = {}): void {
  const L = o.len ?? 6, W = o.wide ?? 4, U = o.up ?? 0.3, [x, y, z] = at, n = o.n ?? 5;
  m.part(o.name ?? 'tail', at, () => feathers(m, [[x - 1, y, z], [x + 1, y, z]], [[x - W, y + L * 0.8, z + L * U], [x, y + L, z + L * U * 1.15], [x + W, y + L * 0.8, z + L * U]], n, o));
}

export type Beak = 'hook' | 'cone' | 'long' | 'duck' | 'pouch' | 'toucan' | 'bent' | 'none';
export interface Bird {
  z: number; // the middle of the body
  k?: number; fat?: number; len?: number; lean?: number; // stout, long, and how upright (0 level, 1.5 straight up)
  neck?: V3[]; // from the breast on, to the skull (in units of its own); none: the head sits on the breast
  neckR?: [number, number]; neckMat?: string;
  head?: number; pitch?: number; skull?: string; cap?: string; face?: string; cheek?: string;
  beak?: Beak; bill?: string; bl?: number; bw?: number; gape?: number;
  eye?: string; look?: number; brow?: string | null; ring?: string;
  under?: string | null;
  leg?: string; legR?: number; hip?: number; thigh?: string; web?: boolean; stand?: 'one'; knee?: number; claw?: string; floor?: number;
}
export interface Built { root: V3; joint: V3; shoulder: V3; rump: V3; T: (x: number, y: number, z: number) => V3; s: number }
// The body, the neck, the head with its beak (its lower half is the `jaw`) and the legs. Wings and tail are put on after.
export function bird(m: Voxels, o: Bird, more?: (b: Built) => void): Built {
  const k = o.k ?? 1, F = (o.fat ?? 3) * k, L = (o.len ?? 4.2) * k, a = o.lean ?? 0.5, c = Math.cos(a), n = Math.sin(a);
  const P = (u: number, w: number, h: number): Knot => [0, -c * L * u, o.z + n * L * u, F * w, F * h];
  const body: Knot[] = [P(-1.25, 0.28, 0.3), P(-0.7, 0.78, 0.8), P(0.05, 1, 1), P(0.75, 0.72, 0.74)];
  m.spine(body, 'b', 2.1);
  if (o.under !== null) belly(m, body, o.under ?? 'l', 0.2, 0.99, 0.78);
  const breast: V3 = [0, -c * L * 0.62, o.z + n * L * 0.62 + F * 0.15], r = o.neckR ?? [F * 0.6, 1.5 * k], nk = o.neck;
  if (nk) m.part('neck', breast, () => { const pts: V3[] = [breast, ...nk]; m.spine(pts.map((p, i) => { const q = r[0] + ((r[1] - r[0]) * i) / (pts.length - 1); return [...p, q, q] as Knot; }), o.neckMat ?? 'b'); });
  const top = nk ? nk[nk.length - 1] : [0, breast[1] - 0.2, breast[2] + F * 0.55] as V3, joint: V3 = [0, top[1] + 0.2, top[2] + 0.4];
  const s = o.head ?? k, pa = o.pitch ?? 0.05, pc = Math.cos(pa), ps = Math.sin(pa);
  const T = (x: number, y: number, z: number): V3 => [joint[0] + x * s, joint[1] + (y * pc - z * ps) * s, joint[2] + (y * ps + z * pc) * s];
  const S = (y: number, z: number, w: number, h: number): Knot => [...T(0, y, z), w * s, h * s];
  const bill = o.bill ?? 'y', bl = o.bl ?? 1, bw = o.bw ?? 1, g = o.gape ?? 0.22, skull = o.skull ?? 'b';
  const lower = (pts: Knot[], mat: string): void => m.spine(pts.map(([, y, z, w, h]) => { const d = -(y + 1.6); return S(-1.6 - d * Math.cos(g), z - d * Math.sin(g), w, h); }), mat);
  const J = (y: number, z: number, w: number, h: number): Knot => [0, y, z, w, h];
  m.part('head', joint, () => {
    m.spine([S(0.9, 0.7, 1.5, 1.6), S(-0.7, 1.2, 2.25, 2.2), S(-2, 1, 1.7, 1.7)], skull);
    if (o.cap) m.spine([S(1, 1.4, 1.5, 1.4), S(-0.7, 2.1, 2.1, 1.6), S(-2.3, 1.9, 1.3, 1.1)], o.cap);
    if (o.face) m.sym(() => m.ell(...T(1, -2, 0.7), 1.35 * s, 1.1 * s, 1.5 * s, o.face!));
    if (o.cheek) m.sym(() => m.ell(...T(1.6, -1.7, 0), 0.9 * s, 0.8 * s, 0.7 * s, o.cheek!));
    if (o.ring) m.sym(() => m.ell(...T(1.45, -2.1, 1.6), 1.15 * s, 0.9 * s, 1.1 * s, o.ring!));
    const e = T(1.5, -2.25, 1.6); glare(m, e[0], e[1], e[2], 0.88 * s * (o.look ?? 1), o.eye ?? 'y', o.brow === undefined ? 'd' : o.brow, 0.45);
    switch (o.beak ?? 'cone') {
      case 'hook': m.spine([S(-2, 0.7, 1.05 * bw, 1), S(-3.9, 0.8, 0.85 * bw, 0.85), S(-5.1 * bl, 0.1, 0.55 * bw, 0.7), S(-5.4 * bl, -1.1, 0.22, 0.25)], bill); break;
      case 'cone': m.spine([S(-2, 0.6, 1.05 * bw, 0.85), S(-3.6 * bl, 0.5, 0.7 * bw, 0.6), S(-4.9 * bl, 0.25, 0.22, 0.22)], bill); break;
      case 'long': m.spine([S(-2, 0.6, 0.85 * bw, 0.75), S(-5 * bl, 0.4, 0.5 * bw, 0.5), S(-8.6 * bl, 0, 0.2, 0.2)], bill); break;
      case 'duck': m.spine([S(-2, 0.7, 1 * bw, 0.9), S(-4 * bl, 0.35, 1.25 * bw, 0.5), S(-5.8 * bl, 0.4, 1.3 * bw, 0.42)], bill); break;
      case 'pouch': m.spine([S(-2, 0.7, 1.2 * bw, 0.8), S(-6 * bl, 0.5, 0.95 * bw, 0.45), S(-9 * bl, 0, 0.6 * bw, 0.4), S(-9.5 * bl, -0.8, 0.3, 0.35)], bill); break;
      case 'toucan': m.spine([S(-1.8, 0.9, 1.3 * bw, 1.6), S(-4.5 * bl, 1.2, 1.15 * bw, 1.55), S(-7 * bl, 0.5, 0.8 * bw, 1.05), S(-8.4 * bl, -0.9, 0.35, 0.45)], bill); break;
      case 'bent': m.spine([S(-2, 0.7, 0.95 * bw, 0.9), S(-3.9 * bl, 0.4, 0.8 * bw, 0.8), S(-5 * bl, -1.2, 0.6 * bw, 0.65), S(-5 * bl, -2.4, 0.25, 0.3)], bill); break;
    }
    if (o.beak !== 'none' && o.beak !== 'long') m.sym(() => m.ell(...T(0.55 * bw, -3, 1.05), 0.16 * s, 0.3 * s, 0.16 * s, 'o'));
  });
  m.part('jaw', joint, () => {
    switch (o.beak ?? 'cone') {
      case 'hook': case 'cone': lower([J(-1.8, -0.2, 0.9 * bw, 0.65), J(-4 * bl, -0.1, 0.4 * bw, 0.35)], bill); lower([J(-2.2, 0.15, 0.6 * bw, 0.35), J(-3.4 * bl, 0.15, 0.3, 0.2)], 'm'); break;
      case 'long': lower([J(-1.8, 0, 0.7 * bw, 0.5), J(-8 * bl, -0.1, 0.18, 0.18)], bill); break;
      case 'duck': lower([J(-1.8, -0.1, 0.9 * bw, 0.55), J(-5.4 * bl, -0.1, 1.1 * bw, 0.35)], bill); lower([J(-2.2, 0.2, 0.6 * bw, 0.3), J(-4.8 * bl, 0.15, 0.7 * bw, 0.2)], 'm'); break;
      case 'pouch': lower([J(-1.6, -0.9, 1.2 * bw, 1.5), J(-5 * bl, -1.3, 1.3 * bw, 1.7), J(-8.6 * bl, -0.2, 0.5 * bw, 0.4)], bill); lower([J(-2, 0.1, 0.9 * bw, 0.5), J(-6.5 * bl, 0, 0.8 * bw, 0.35)], 'm'); break;
      case 'toucan': lower([J(-1.7, -0.4, 1.1 * bw, 0.8), J(-4.6 * bl, -0.3, 0.9 * bw, 0.75), J(-7 * bl, -0.5, 0.35, 0.35)], bill); break;
      case 'bent': lower([J(-1.8, -0.2, 0.8 * bw, 0.6), J(-4 * bl, -0.9, 0.4 * bw, 0.4)], bill); break;
    }
  });
  const leg = o.leg ?? 'y', q = (o.legR ?? 0.62) * k, hz = o.hip ?? o.z - F * 0.55, hy = 0.4 * k, hx = F * 0.5;
  const draw = (up: boolean): void => {
    const ky = hy + 1.5 * k * (o.knee ?? 1), G = o.floor ?? 0, kz = G + (hz - G) * 0.55, fy = hy - 0.5 * k, lift = up ? (hz - G) * 0.42 : 0, fz = G + 0.6 * k + lift, fx = hx + 0.5 * k;
    m.spine([[hx, hy, hz + 0.6 * k, 1.5 * k, 1.7 * k], [hx + 0.3 * k, hy + 0.7 * k, G + (hz - G) * 0.76, 0.95 * k, 1.05 * k], [fx, ky, kz + lift * 0.4, q * 1.05, q * 1.05]], o.thigh ?? 'b');
    m.limb(fx, ky, kz + lift * 0.4, q, fx, fy, fz, q * 0.9, leg);
    const toe = (dx: number, dy: number): void => { m.limb(fx, fy, fz, q * 0.95, fx + dx * k, fy + dy * k, fz - 0.15 * k, q * 0.7, leg); if (!o.web) m.limb(fx + dx * k, fy + dy * k, fz, q * 0.6, fx + dx * 1.45 * k, fy + dy * 1.45 * k, fz - 0.45 * k, 0.14, o.claw ?? 'x'); };
    toe(-1.1, -1.9); toe(0, -2.3); toe(1.1, -1.9); toe(0, 1.4);
    if (o.web) { m.sheet([fx, fy + 0.3 * k, fz], [fx - 1.5 * k, fy - 2.4 * k, fz - 0.2], [fx + 1.5 * k, fy - 2.4 * k, fz - 0.2], 0.8 * k, leg); }
  };
  if (hz > 0.8) { m.part('leg.R', [hx, hy, hz], () => draw(false)); m.part('leg.L', [-hx, hy, hz], () => { flip(m, () => draw(o.stand === 'one')); }); }
  const b: Built = { root: breast, joint, shoulder: [F * 0.72, -c * L * 0.42, o.z + n * L * 0.42 + F * 0.4], rump: [0, c * L * 1.05, o.z - n * L * 1.05], T, s };
  more?.(b);
  return b;
}
// (draws on the other side)
export function flip(m: Voxels, draw: () => void): void {
  const q = m as unknown as { flipped: boolean }; q.flipped = !q.flipped; draw(); q.flipped = !q.flipped;
}
export { horn, motions, tufts, belly };
