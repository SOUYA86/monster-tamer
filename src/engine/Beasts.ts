// The beasts, built from the pieces of BeastKit.ts: each with a frame of its own kind -- the hunters lean and long in the
// jaw, the grazers on hooves, the giants on pillars, the climbers with hands -- instead of balls on sticks.
import type { Knot, Voxels } from './Voxel';
import { TAU, model, sn } from './NewModels';
import { type V3, along, horn, motions } from './DragonKit';
import { arm, belly, brawl, face, foreleg, hindleg, quad, ringed, tail, trunk, tufts, upright } from './BeastKit';

const stripes = (m: Voxels, mat = 'd', f = 1.7, over = -99, cut = 0.5) => (): void => m.recolor((x, y, z, c) => (c === 'b' && z > over && Math.sin(y * f + Math.sin(z * 0.8) * 0.8 + Math.abs(x) * 0.3) > cut ? mat : c));
// A mane: locks all round the neck, sweeping back.
const mane = (m: Voxels, c: V3, r: number, len: number, mats: string[], back = 2.6, n = 13, span = TAU): void => {
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + Math.PI + ((i + ring * 0.5) / n - 0.5) * span, x = Math.cos(a), z = Math.sin(a);
    horn(m, [[c[0] + x * r * 0.6, c[1] + ring * 1.4, c[2] + z * r * 0.6], [c[0] + x * r, c[1] + ring * 1.6 + back * 0.4, c[2] + z * r], [c[0] + x * (r + len * 0.6), c[1] + ring * 1.8 + back, c[2] + z * (r + len * 0.6) - 0.6]], 1.25, mats[(i + ring) % mats.length], 0.3);
  }
};

// --- hunters ---
const wolf = (m: Voxels, o: { under?: string; mane?: string[] } = {}): { root: V3; joint: V3; torso: Knot[] } => {
  const q = quad(m, { z: 10.2, len: 9, chest: [2.7, 3.5], waist: [1.9, 2.1], rump: [2.2, 2.7], up: 1, under: o.under, neck: [[0, -6.4, 14, 1.9, 2.3], [0, -7.6, 16.2, 1.6, 1.8]], leg: { k: 0.95, thin: 0.9, step: 1.4, out: 0.6 }, hind: { step: -1.4 } });
  return q;
};
// ツキガロウ: a lean grey wolf with a ruff, the crescent on its brow.
const MOONWOLF = model((m) => {
  const { root, joint } = wolf(m);
  m.part('neck', root, () => { for (let i = 0; i < 5; i++) for (const x of [-1.3, 0, 1.3]) horn(m, [[x, -4.4 + i * 0.5, 15 - i * 0.7], [x * 1.2, -2.8 + i * 0.7, 16 - i * 0.7], [x * 1.4, -0.8 + i * 0.9, 15.8 - i * 0.8]], 1.05, i % 2 ? 'd' : 'b', 0.3); m.sym(() => tufts(m, [[[1.4, -7, 15], [2.9, -5.8, 11.8], 1], [[1, -7.4, 14], [1.4, -7.6, 10.8], 1]], 'l')); });
  face(m, { at: joint, s: 1.05, len: 3.4, mw: 0.9, ears: 'point', ear: 1.25, inner: 'd', fangs: 1, open: 0.36, muz: 'l' }, (T, s, both) => { both((k) => tufts(m, [[T(1.9 * k, -0.6, 0.4), T(3.8 * k, 1, -0.4), 0.9 * s], [T(1.8 * k, -0.6, -0.4), T(3 * k, 0.6, -2), 0.8 * s]], 'l')); for (let i = -3; i <= 3; i++) m.ell(...T(i * 0.26, -3.4 + Math.abs(i) * 0.1, 2.75 + i * i * 0.1), 0.35 * s, 0.4 * s, 0.35 * s, 'y'); });
  tail(m, [[0, 5.8, 10.8, 0.9, 0.9], [0.3, 8.8, 11.6, 1.6, 1.7], [0.8, 12, 13.6, 1.7, 1.7], [1.2, 14.6, 17, 0.4, 0.4]], 'b', 'l');
  motions(m, root, joint, { lunge: 7 });
});
// テンロウ: the wolf of heaven, a mane of starry flame along its neck, wisps at its heels and its tail afire.
const SKYWOLF = model((m) => {
  const { root, joint } = wolf(m);
  m.recolor((x, y, z, c) => { const a = Math.round(x / 2.4), b = Math.round(y / 2.4), d = Math.round(z / 2.4); return c === 'b' && Math.abs(Math.sin(a * 12.9 + b * 78.2 + d * 37.7) * 43758.5) % 1 > 0.6 && Math.hypot(x - a * 2.4, y - b * 2.4, z - d * 2.4) < 0.6 ? 'w' : c; });
  m.part('neck', root, () => { for (let i = 0; i < 7; i++) for (const x of [-1.8, -0.6, 0.6, 1.8]) { const h = Math.abs(Math.sin(i * 12.9 + x * 7.7) * 437.5) % 1, l = 0.75 + h * 0.6; horn(m, [[x, -6.2 + i * 0.75, 16.4 - i * 0.85], [x * 1.6, -6 + i * 0.9 + 2.4 * l, 17 - i * 0.7 + 1.6 * l], [x * (1.8 + h * 0.6), -5.4 + i * 0.9 + 5.6 * l, 16.8 - i * 0.8 + (1.6 + h * 2.4) * l]], 1.15, h > 0.86 ? 'w' : h > 0.45 ? 'p' : 'q', 0.18); } });
  face(m, { at: joint, s: 1.1, len: 3.3, mw: 0.9, ears: 'point', ear: 1.4, inner: 'q', eye: 'p', fangs: 1.1, open: 0.4 }, (T, s, both) => { both((k) => tufts(m, [[T(1.9 * k, -0.6, 0.6), T(4.4 * k, 1.6, 0.8), 0.95 * s], [T(1.8 * k, -0.6, -0.4), T(3.6 * k, 1.2, -1.8), 0.85 * s]], 'p')); const c = T(0, -3.3, 2.9); m.ell(...c, 0.6 * s, 0.6 * s, 0.8 * s, 'y'); });
  tail(m, [[0, 5.8, 10.8, 0.9, 0.9], [0, 8.6, 12.4, 1.7, 1.8], [0, 11.4, 15.6, 1.8, 1.8], [0, 12.6, 20.6, 0.4, 0.4]], 'p', 'w', 0.8);
  m.part('tail', [0, 5.8, 10.8], () => tufts(m, [[[0.6, 9.4, 13], [2.6, 13.8, 15.6], 1.1], [[-0.6, 9.4, 13], [-2.6, 13.8, 16], 1.1], [[0, 11, 15.6], [0.8, 15, 19], 1]], 'q', 0.6));
  for (const [n, y] of [['leg', -5.4], ['hind', 6.6]] as Array<[string, number]>) m.pair(n, [1.6, y + 1, 9], () => tufts(m, [[[2.2, y + 0.4, 3], [3, y + 3.4, 4.8], 0.8], [[2.2, y + 0.4, 2], [2.8, y + 3, 2.4], 0.65]], 'p', 0.3));
  motions(m, root, joint, { lunge: 7 });
});
// イヌマル: a sturdy brown dog, one ear down, tongue out, its tail curled over its back.
const DOG = model((m) => {
  const { root, joint } = quad(m, { z: 8.4, len: 7, chest: [2.7, 3], waist: [2.2, 2.3], rump: [2.4, 2.6], up: 0.8, neck: [[0, -5, 11.6, 1.9, 2.1], [0, -5.6, 13.6, 1.8, 1.8]], leg: { k: 0.95, step: 1, low: 'w', out: 0.5, claw: null } });
  m.part('neck', root, () => { m.spine([[-1.8, -5.6, 11.9, 0.55, 0.55], [0, -7, 11, 0.55, 0.55], [1.8, -5.6, 11.9, 0.55, 0.55], [0, -3.4, 13, 0.55, 0.55], [-1.8, -5.6, 11.9, 0.55, 0.55]], 'r'); m.ell(0, -7.4, 10.3, 0.75, 0.6, 0.8, 'y'); });
  face(m, { at: joint, s: 1.2, len: 2.3, mw: 1.05, ears: 'flop', earMat: 'd', ear: 1.05, muz: 'w', eye: 'w', look: 1.05, open: 0.42, fangs: 0.6 }, (T, s) => m.spine([[...T(0, -3.2, 2.4), 0.5 * s, 0.5 * s], [...T(0, -2, 3.3), 0.6 * s, 0.4 * s]], 'w'));
  m.part('jaw', joint, () => m.spine([[0, joint[1] - 4.4, joint[2] - 2.2, 0.6, 0.35], [0.5, joint[1] - 6, joint[2] - 3.4, 0.7, 0.35], [0.8, joint[1] - 6.4, joint[2] - 4.8, 0.45, 0.3]], 'r'));
  tail(m, [[0, 4.6, 9.8, 0.9, 0.9], [0.4, 7, 12, 1.4, 1.4], [0.9, 6.4, 15, 1.3, 1.3], [1, 4, 15.4, 0.5, 0.5]], 'b', 'w');
  motions(m, root, joint, { tail: 0.4, lunge: 6 });
});
// ココノビ: the fox with nine tails, spread behind it like a fan, a fox-fire on each.
const FOX = model((m) => {
  const { root, joint } = quad(m, { z: 9, len: 7.4, chest: [2.1, 2.7], waist: [1.6, 1.8], rump: [1.9, 2.2], up: 0.8, neck: [[0, -5.4, 12.4, 1.5, 1.8], [0, -6.2, 14.6, 1.3, 1.5]], leg: { k: 0.8, thin: 0.9, step: 1.2, low: 'x', out: 0.5, claw: null }, hind: { step: -1 } });
  m.part('neck', root, () => m.sym(() => tufts(m, [[[0.9, -6, 13.4], [1.6, -7, 9.8], 1.1], [[0.3, -6.6, 13], [0.4, -7.4, 9.4], 1.1]], 'w')));
  face(m, { at: joint, s: 1.05, len: 3.3, mw: 0.78, mh: 0.8, muz: 'w', ears: 'point', ear: 1.55, inner: 'x', fangs: 0.8, open: 0.25 }, (T, s, both) => both((k) => { m.spine([[...T(2 * k, -3.4, 0.9), 0.24 * s, 0.3 * s], [...T(2.6 * k, -2, 1.4), 0.24 * s, 0.3 * s]], 'r'); tufts(m, [[T(1.8 * k, -0.8, 0), T(3.8 * k, 0.4, -1), 0.95 * s]], 'w'); }));
  for (let i = 0; i < 9; i++) {
    const a = ((i - 4) / 4) * 1.45, sx = Math.sin(a), cz = Math.cos(a), y = 9.6 + (i % 2) * 1.2, r = 10.5;
    m.part('tail', [0, 4.6, 9.6], () => {
      const pts: Knot[] = [[sx * 0.4, 4.6, 9.4, 0.6, 0.6], [sx * r * 0.45, y - 1.6, 9.6 + cz * r * 0.42, 1.25, 1.25], [sx * r * 0.85, y, 9.8 + cz * r * 0.8, 1.45, 1.45], [sx * r * 1.05 + 0.4, y - 0.6, 10.6 + cz * r * 1.12, 0.35, 0.35]];
      m.spine(pts, i % 2 ? 'd' : 'b');
      const p = along(pts, 0.78), e = along(pts, 0.98); m.spine([[...p.p, p.w * 1.05, p.h * 1.05], [...e.p, 0.4, 0.4]], 'w');
      m.ell(sx * r * 1.12 + 0.4, y - 1, 11.6 + cz * r * 1.16, 0.75, 0.75, 1, 'p');
    });
  }
  motions(m, root, joint, { tail: 0.08, lunge: 6 });
});
// キバトラ: a heavy-shouldered cat, sabres down past its chin.
const SABERTIGER = model((m) => {
  const { root, joint } = quad(m, { z: 9, len: 9, chest: [3.2, 3.5], waist: [2.4, 2.5], rump: [2.6, 2.9], up: 1, neck: [[0, -6.4, 12.2, 2.3, 2.4], [0, -7.4, 13.8, 2, 2]], leg: { k: 1.2, step: 1.6, out: 0.7 }, hind: { step: -1.2 } }, stripes(m, 'x', 1.5, 6.5, 0.62));
  for (const [n, y] of [['leg', -4], ['hind', 4]] as Array<[string, number]>) m.pair(n, [2, y, 7], () => m.recolor((_x, _y, z, c) => (c === 'b' && z > 2.4 && Math.sin(z * 2.1) > 0.68 ? 'x' : c)));
  face(m, { at: joint, s: 1.3, len: 1.8, mw: 1.35, mh: 1.05, muz: 'w', nose: 'p', ears: 'round', ear: 0.85, inner: 'w', open: 0.62, wide: 1.08 }, (T, s, both) => both((k) => {
    horn(m, [T(0.95 * k, -4, -0.3), T(1.05 * k, -4.4, -2.8), T(1 * k, -3.6, -5)], 0.52 * s, 'e', 0.2);
    for (const z of [0.4, 1.6]) m.spine([[...T(2.7 * k, -1.8, z), 0.28 * s, 0.32 * s], [...T(2.6 * k, -0.2, z + 0.3), 0.28 * s, 0.32 * s]], 'x');
    m.spine([[...T(0.7 * k, -2.6, 3), 0.3 * s, 0.3 * s], [...T(0.9 * k, -0.8, 3.5), 0.3 * s, 0.3 * s]], 'x'); tufts(m, [[T(2 * k, -1, -0.2), T(3.6 * k, 0.4, -1.4), 0.9 * s]], 'w');
  }));
  tail(m, [[0, 5.4, 10, 1, 1], [0.6, 9.4, 9.4, 0.85, 0.85], [1.6, 13, 11, 0.8, 0.8], [1.8, 14.4, 14.6, 0.75, 0.75]], 'b', 'x', 0.84, 'x');
  motions(m, root, joint, { lunge: 7 });
});
// シシオウ: the king, all mane and shoulders, his mouth open in a roar.
const LION = model((m) => {
  const { root, joint } = quad(m, { z: 9.4, len: 9, chest: [3.1, 3.6], waist: [2.2, 2.4], rump: [2.5, 2.8], up: 1.2, neck: [[0, -6, 13.4, 2.3, 2.5], [0, -7, 15.2, 1.9, 2]], leg: { k: 1.15, step: 1.5, out: 0.6 }, hind: { step: -1.2 } });
  m.part('neck', root, () => { mane(m, [0, -5.4, 14.6], 3.2, 3.4, ['p', 'd'], 2.8, 13); tufts(m, [[[0, -6.4, 12.4], [0, -7, 7.6], 1.5], [[1.2, -6, 12.2], [1.7, -6, 7.8], 1.3], [[-1.2, -6, 12.2], [-1.7, -6, 7.8], 1.3]], 'p'); });
  face(m, { at: joint, s: 1.3, len: 2.2, mw: 1.25, mh: 1.05, muz: 'l', nose: 'x', ears: 'round', ear: 0.8, inner: 'p', open: 0.6, fangs: 1.2 }, (T, s, both) => { both((k) => tufts(m, [[T(1.8 * k, -0.4, 1.8), T(3.8 * k, 1.2, 3.6), 1 * s], [T(2 * k, -0.4, 0.4), T(4.4 * k, 1.2, 0.6), 1 * s], [T(1.6 * k, -0.6, -0.8), T(3.4 * k, 0.8, -2.6), 0.95 * s]], 'p')); tufts(m, [[T(0, -1.4, 2.8), T(0, 0.6, 5.2), 1 * s], [T(0.9, -1.2, 2.7), T(1.8, 0.8, 4.8), 0.9 * s], [T(-0.9, -1.2, 2.7), T(-1.8, 0.8, 4.8), 0.9 * s]], 'p'); });
  m.part('jaw', joint, () => tufts(m, [[[0, joint[1] - 4, joint[2] - 3.6], [0, joint[1] - 4.2, joint[2] - 6.6], 1]], 'p'));
  tail(m, [[0, 5.4, 10.4, 0.8, 0.8], [0.6, 9, 9.4, 0.6, 0.6], [1.6, 12.6, 11, 0.55, 0.55], [1.9, 13.6, 14, 1.2, 1.2], [2, 13.4, 16.4, 0.4, 0.4]], 'b', 'p', 0.74);
  motions(m, root, joint, { lunge: 6 });
});

// --- grazers and others on hooves ---
// ツノイノシ: a wedge of a boar, hackles up, tusks like sickles.
const BOAR = model((m) => {
  const { root, joint } = quad(m, { z: 8, len: 7, chest: [3.3, 4], waist: [2.9, 3.2], rump: [2.5, 2.8], up: 0.8, under: 'd', neck: [[0, -5.6, 9.4, 2.7, 2.9]], leg: { k: 1.05, thin: 0.75, foot: 'hoof', step: 0.8, low: 'd' } });
  for (let i = 0; i < 8; i++) horn(m, [[0, -5 + i * 1.3, 11.8 - Math.abs(i - 1.5) * 0.35], [0, -3.8 + i * 1.3, 14 - i * 0.4], [0, -2 + i * 1.3, 15 - i * 0.55]], 0.95, 'x', 0.25);
  face(m, { at: joint, s: 1.25, pitch: 0.28, len: 3.2, mw: 1.05, mh: 1.05, muz: 'b', nose: 'p', ns: 1.5, ears: 'point', ear: 0.75, inner: 'd', eye: 'r', look: 0.8, open: 0.25 }, (T, s, both) => both((k) => { horn(m, [T(1 * k, -4.6, -0.6), T(2.4 * k, -5.2, 0.2), T(2.7 * k, -5.2, 2.4)], 0.62 * s, 'e', 0.2); m.ell(...T(0.36 * k, -6.9, 0.5), 0.22 * s, 0.4 * s, 0.26 * s, 'k'); }));
  tail(m, [[0, 4.8, 8.8, 0.5, 0.5], [0.4, 6.6, 8.6, 0.35, 0.35], [0.7, 7.6, 6.8, 0.6, 0.6]], 'd');
  motions(m, root, joint, { lunge: 9 });
});
// ブタマル: a round pink pig, but with a snout in earnest.
const PIG = model((m) => {
  const { root, joint } = quad(m, { z: 6.8, len: 5.6, chest: [3.3, 3.5], waist: [3.5, 3.5], rump: [3.1, 3.2], up: 0.3, neck: [[0, -4.8, 8.4, 2.6, 2.6]], leg: { k: 1, thin: 0.9, foot: 'hoof', step: 0.5, claw: 'd' } });
  face(m, { at: joint, s: 1.35, len: 1.7, mw: 1, mh: 1, muz: 'b', nose: 'p', ns: 1.7, ears: 'flop', ear: 0.7, earMat: 'p', eye: 'w', look: 0.95, open: 0.34 }, (T, s, both) => both((k) => { m.ell(...T(0.4 * k, -5.7, 0.45), 0.24 * s, 0.4 * s, 0.32 * s, 'k'); }));
  tail(m, [[0, 4.6, 7.8, 0.45, 0.45], [0.7, 6, 8.6, 0.4, 0.4], [-0.3, 6.6, 9.4, 0.4, 0.4], [0.4, 7.4, 10.2, 0.3, 0.3]], 'd');
  motions(m, root, joint, { lunge: 5 });
});
// ウシモー: a milk cow with a bell, horns lowered.
const COW = model((m) => {
  const patch = () => m.recolor((x, y, z, c) => (c === 'b' && Math.sin(x * 0.7 + 1) + Math.sin(y * 0.75 + 0.6) + Math.sin(z * 0.8) > 0.95 ? 'k' : c));
  const { root, joint } = quad(m, { z: 10.4, len: 10, chest: [3.3, 4], waist: [3.7, 3.9], rump: [3.2, 3.4], up: 0.3, under: null, neck: [[0, -7.6, 12.6, 2, 2.7], [0, -9, 14.4, 1.8, 2.1]], leg: { k: 1.15, thin: 0.85, foot: 'hoof', step: 0.8 } }, patch);
  m.ell(0, 3, 6.6, 1.9, 2, 1.4, 'p'); for (const [x, y] of [[0.8, 2.2], [-0.8, 2.2], [0.8, 3.8], [-0.8, 3.8]]) m.limb(x, y, 6, 0.4, x, y, 4.7, 0.3, 'p');
  m.part('neck', root, () => { m.spine([[-1.9, -8, 12.6, 0.45, 0.45], [0, -9.6, 11, 0.45, 0.45], [1.9, -8, 12.6, 0.45, 0.45]], 'n'); m.lathe(0, -10.2, [[8.6, 1.3], [9.4, 1.2], [10.6, 0.6]], 'y'); });
  face(m, { at: joint, s: 1.15, pitch: 0.3, len: 3.2, mw: 1.2, mh: 1.1, muz: 'p', nose: '', ears: 'leaf', ear: 0.9, inner: 'p', eye: 'w', look: 0.95, open: 0.2, brow: 'k' }, (T, s, both) => { both((k) => { horn(m, [T(1.1 * k, 0.4, 2.8), T(3 * k, 0.4, 3.8), T(3.6 * k, -1, 5.8)], 0.8 * s, 'e'); m.ell(...T(0.6 * k, -6.4, 0.5), 0.3 * s, 0.4 * s, 0.28 * s, 'o'); m.ell(...T(1.6 * k, -2.9, 1.3), 1.2 * s, 0.9 * s, 1.2 * s, 'k'); m.ell(...T(1.5 * k, -3.7, 1.5), 0.8 * s, 0.8 * s, 0.75 * s, 'w'); m.ell(...T(1.55 * k, -4.4, 1.4), 0.38 * s, 0.35 * s, 0.5 * s, 'k'); }); });
  tail(m, [[0, 6.8, 12, 0.6, 0.6], [0, 8.8, 11, 0.4, 0.4], [0.5, 9.4, 7.4, 0.35, 0.35], [0.8, 9.8, 5, 0.9, 0.9]], 'b', 'k', 0.8);
  motions(m, root, joint, { lunge: 6 });
});
// マキヒツジ: a ram, wool in heavy curls, great coiled horns.
const RAM = model((m) => {
  const { root, joint } = quad(m, { z: 9, len: 6.4, chest: [3.2, 3.6], waist: [3.3, 3.5], rump: [3, 3.2], up: 0.5, under: null, neck: [[0, -5.2, 11.6, 2.1, 2.4], [0, -6, 13.2, 1.7, 1.9]], leg: { k: 0.95, thin: 0.8, foot: 'hoof', step: 0.8, low: 'd', mat: 'd' } });
  m.recolor((_x, _y, _z, c) => (c === 'b' ? 'w' : c));
  for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) { const a = -0.5 + (j / 6) * (Math.PI + 1), y = -4.2 + i * 2 + (j % 2) * 0.8; m.ell(Math.cos(a) * 3.1, y, 9.2 + Math.sin(a) * 3.3, 1.25, 1.3, 1.25, 'w'); }
  m.part('neck', root, () => { for (let j = 0; j < 9; j++) { const a = (j / 9) * TAU; m.ell(Math.cos(a) * 1.9, -5 - (j % 2) * 0.6, 11.4 + Math.sin(a) * 2, 1.15, 1.2, 1.15, 'w'); } });
  face(m, { at: joint, s: 1.1, pitch: 0.42, len: 2.6, mw: 0.95, muz: 'd', nose: 'x', ears: 'none', eye: 'y', open: 0.15, brow: 'x' }, (T, s, both) => { for (const [x, y] of [[0, -1.4], [1, -0.6], [-1, -0.6], [0, 0.4]]) m.ell(...T(x, y, 3), 1.05 * s, 1.05 * s, 0.9 * s, 'w'); both((k) => { const pts: Knot[] = []; for (let i = 0; i <= 12; i++) { const a = 1.9 - i * 0.5, r = 2.7 - i * 0.12; pts.push([...T((1.7 + i * 0.2) * k, 1 - Math.cos(a) * r, 0.7 + Math.sin(a) * r), (1.05 - i * 0.065) * s, (1.05 - i * 0.065) * s]); } m.spine(pts, 'e'); m.recolor((_x, y, z, c) => (c === 'e' && Math.sin(Math.atan2(z - T(0, 1, 0.7)[2], y - T(0, 1, 0.7)[1]) * 9) > 0.72 ? 'n' : c)); }); });
  tail(m, [[0, 4.6, 9.6, 1.1, 1.1], [0, 6.4, 8.4, 0.9, 0.9]], 'w');
  motions(m, root, joint, { lunge: 8 });
});
// ラクダン: a camel with a haughty neck, saddle cloth over its humps.
const CAMEL = model((m) => {
  const { root, joint } = quad(m, { z: 12, len: 9, chest: [2.7, 3.2], waist: [2.6, 2.8], rump: [2.5, 2.7], up: 0.4, neck: [[0, -7.4, 11.8, 1.7, 2], [0, -9.8, 13.6, 1.4, 1.6], [0, -9.6, 17.4, 1.2, 1.3], [0, -9.8, 19.8, 1.15, 1.2]], leg: { k: 1, thin: 0.75, foot: 'pad', step: 0.9 } });
  for (const y of [-2.2, 3]) m.spine([[0, y, 13, 2.4, 2.4], [0, y + 0.2, 16, 1.5, 1.6], [0, y + 0.4, 18, 0.6, 0.7]], 'b');
  m.spine([[-3, 0.4, 11.4, 1.6, 0.6], [-1.9, 0.4, 14.6, 1.6, 0.6], [0, 0.4, 15.4, 1.6, 0.6], [1.9, 0.4, 14.6, 1.6, 0.6], [3, 0.4, 11.4, 1.6, 0.6]], 'p'); m.recolor((_x, y, z, c) => (c === 'p' && (z < 11.8 || Math.abs(Math.abs(y - 0.4) - 1.2) < 0.28) ? 'y' : c));
  m.part('neck', root, () => tufts(m, [[[0, -9.8, 13], [0, -10.6, 9.4], 1.3], [[0, -10.4, 15], [0, -11.4, 12], 1]], 'd'));
  face(m, { at: joint, s: 0.98, pitch: 0.12, len: 3, mw: 1, mh: 1, muz: 'l', nose: 'd', ears: 'round', ear: 0.55, eye: 'w', look: 1, open: 0.2 }, (T, s) => tufts(m, [[T(0, -0.6, 2.4), T(0, -0.8, 4.4), 0.9 * s], [T(0.7, -0.4, 2.4), T(1.3, 0, 4), 0.8 * s], [T(-0.7, -0.4, 2.4), T(-1.3, 0, 4), 0.8 * s]], 'd'));
  tail(m, [[0, 6, 12.8, 0.6, 0.6], [0, 7.6, 10.6, 0.4, 0.4], [0.3, 7.8, 8, 0.7, 0.7]], 'b', 'd', 0.75);
  motions(m, root, joint);
});
// キリンボ: a tower of a neck, a net of patches over all of it.
const GIRAFFE = model((m) => {
  m.scale = 0.95;
  const net = () => m.recolor((x, y, z, c) => { if (c !== 'b') return c; let a = 99, b = 99; const u = y * 0.9 + x * 0.6, v = z + x * 0.3; for (let i = -9; i <= 9; i++) for (let j = -1; j <= 16; j++) { const d = Math.hypot(u - i * 2.5 - (j & 1 ? 1.25 : 0), v - j * 2.2); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a > 0.55 ? 'n' : 'b'; });
  const { root, joint } = quad(m, { z: 12.4, len: 7.6, chest: [2.6, 3.1], waist: [2.3, 2.4], rump: [2.2, 2.4], up: 1.6, neck: [[0, -5.4, 17.4, 1.5, 2], [0, -6.8, 22, 1.2, 1.5], [0, -7.6, 25, 1.05, 1.2]], neckUnder: null, leg: { k: 0.95, thin: 0.72, foot: 'hoof', step: 1.1, low: 'l' }, hind: { step: -0.8 } }, net);
  m.part('neck', root, () => { for (let i = 0; i < 8; i++) { const q = along([[0, -3.6, 15, 2, 2.6], [0, -5.4, 17.4, 1.5, 2], [0, -6.8, 22, 1.2, 1.5], [0, -7.6, 25, 1.05, 1.2]], 0.15 + i * 0.12); m.ell(0, q.p[1] - q.under[1] * q.h, q.p[2] - q.under[2] * q.h, 0.45, 0.9, 0.9, 'd'); } });
  face(m, { at: joint, s: 0.92, pitch: 0.24, len: 3, mw: 0.95, muz: 'l', nose: 'd', ears: 'leaf', ear: 0.75, eye: 'w', look: 1.05, open: 0.22 }, (T, s, both) => both((k) => { m.limb(...T(0.75 * k, -0.4, 2.6), 0.5 * s, ...T(0.95 * k, 0, 4.4), 0.42 * s, 'b'); m.ell(...T(0.98 * k, 0, 4.8), 0.7 * s, 0.7 * s, 0.65 * s, 'x'); }));
  tail(m, [[0, 5, 13, 0.55, 0.55], [0, 6.8, 11, 0.35, 0.35], [0.3, 7, 7.6, 0.8, 0.8]], 'b', 'x', 0.78);
  motions(m, root, joint);
});
const deer = (m: Voxels, under?: string) => quad(m, { z: 11, len: 7.6, chest: [2.2, 2.9], waist: [1.7, 1.9], rump: [2, 2.3], up: 0.9, under, neck: [[0, -5.4, 14.4, 1.5, 1.9], [0, -6.6, 17.4, 1.2, 1.4]], leg: { k: 0.82, thin: 0.75, foot: 'hoof', step: 1.3, out: 0.4 }, hind: { step: -1.4 } });
// シカノオウ: the king of the wood under a crown of antlers, a ruff at its throat.
const STAG = model((m) => {
  const { root, joint } = deer(m);
  m.recolor((x, y, z, c) => (c === 'b' && z > 11.6 && Math.hypot(((y + 20) % 2.2) - 1.1, ((Math.abs(x) + z * 0.6 + 20) % 2) - 1) < 0.42 ? 'w' : c));
  m.part('neck', root, () => { for (const x of [-1, 0, 1]) tufts(m, [[[x, -6, 14.4], [x * 1.5, -7.4, 9.8], 1.3], [[x * 1.2, -6.4, 16], [x * 2, -7.8, 12.4], 1]], x ? 'd' : 'l'); });
  face(m, { at: joint, s: 1, pitch: 0.2, len: 2.8, mw: 0.85, mh: 0.85, muz: 'l', ears: 'leaf', ear: 0.8, eye: 'y', open: 0.16 }, (T, s, both) => both((k) => {
    horn(m, [T(0.9 * k, 0, 2.6), T(2.8 * k, 1.6, 4.6), T(5 * k, 1.6, 7), T(5 * k, 0.6, 10.4)], 0.72 * s, 'e', 0.3);
    for (const [a, b] of [[[1.5, 0.6, 3.4], [2, -2, 5.4]], [[3, 1.6, 4.9], [3, -0.6, 7.6]], [[4.4, 1.7, 6.2], [6.8, 1.2, 8]], [[5, 1.3, 8.4], [3.4, 0.8, 10.6]], [[5.1, 1.1, 8.8], [6.8, 0.6, 10.8]]]) horn(m, [T(a[0] * k, a[1], a[2]), T(b[0] * k, b[1], b[2])], 0.5 * s, 'e', 0.25);
  }));
  tail(m, [[0, 5, 12, 0.7, 0.8], [0, 6.6, 12.6, 0.8, 0.7], [0, 7.8, 12, 0.3, 0.3]], 'b', 'w', 0.4);
  motions(m, root, joint, { lunge: 7 });
});
// ゲッコウジカ: a deer of moonlight, the full moon between antlers of crystal, light where it treads.
const MOONDEER = model((m) => {
  const { root, joint } = deer(m, 'w');
  m.recolor((x, y, z, c) => (c === 'b' && z > 11.6 && Math.hypot(((y + 20) % 2.4) - 1.2, ((Math.abs(x) + z * 0.6 + 20) % 2.2) - 1.1) < 0.45 ? 'p' : c));
  m.part('neck', root, () => { for (const x of [-1, 0, 1]) tufts(m, [[[x, -6, 14.4], [x * 1.6, -7.6, 9.6], 1.25], [[x * 0.8, -4.4, 16.6], [x * 1.6, -1.4, 15.4], 1]], x ? 'q' : 'w'); });
  face(m, { at: joint, s: 1, pitch: 0.18, len: 2.8, mw: 0.82, mh: 0.82, muz: 'w', nose: 'd', ears: 'leaf', ear: 0.85, eye: 'q', open: 0.12 }, (T, s, both) => {
    both((k) => {
      horn(m, [T(0.9 * k, 0, 2.6), T(3.4 * k, 1.4, 4.2), T(5.6 * k, 1.4, 7), T(5.4 * k, 1, 11)], 0.75 * s, 'q', 0.3);
      for (const [a, b] of [[[2, 0.8, 3.4], [2.6, -1.4, 5]], [[4.4, 1.4, 5.4], [7, 1, 6.6]], [[5.6, 1.3, 7.8], [7.6, 0.8, 9.6]], [[5.6, 1.2, 9], [4, 0.6, 11.6]]]) horn(m, [T(a[0] * k, a[1], a[2]), T(b[0] * k, b[1], b[2])], 0.5 * s, 'q', 0.25);
    });
    m.ell(...T(0, 1.4, 7.6), 3 * s, 1.3 * s, 3 * s, 'p'); m.ell(...T(0.9, 0.3, 8.4), 0.7 * s, 0.4 * s, 0.7 * s, 'y'); m.ell(...T(-0.9, 0.3, 6.8), 0.5 * s, 0.4 * s, 0.5 * s, 'y');
  });
  tail(m, [[0, 5, 12, 0.8, 0.8], [0, 7.8, 13.6, 1.2, 1.2], [0, 10.8, 13.4, 1.1, 1.1], [0, 13, 11, 0.3, 0.3]], 'q', 'w', 0.6);
  motions(m, root, joint, { lunge: 6 });
});

// --- giants ---
const tusker = (m: Voxels, o: { fur?: boolean; ear: number; tusk: number }): void => {
  if (o.fur) m.scale = 0.89;
  const { root, joint } = quad(m, { z: 11, len: 8.6, chest: [4.5, 5], waist: [4.7, 5], rump: [4, 4.4], up: 1.2, under: null, neck: [[0, -6.4, 14.4, 3.1, 3.4]], leg: { k: 1.6, thin: 1.15, foot: 'pad', step: 0.6, out: 0.3 } });
  if (o.fur) { for (let i = 0; i < 9; i++) m.sym(() => tufts(m, [[[4, -4.8 + i * 1.3, 10.4], [4.6, -4.6 + i * 1.3, 4.8 + (i % 2) * 0.8], 1.3], [[3.2, -5 + i * 1.3, 13], [5.7, -4.2 + i * 1.3, 8.4 + (i % 2) * 1.6], 1.25]], 'b')); for (let i = 0; i < 6; i++) m.sym(() => tufts(m, [[[3.9, -4.6 + i * 1.9, 7.6], [4.7, -4.2 + i * 1.9, 3.4], 1.25]], 'd')); }
  m.part('head', joint, () => {
    const [, y, z] = joint;
    m.spine([[0, y + 1.6, z + 0.6, 3.1, 3.2], [0, y - 1.2, z + 1.6, 3.5, 3.7], [0, y - 3.2, z + 0.4, 2.8, 3]], 'b');
    if (o.fur) { m.ell(0, y - 0.6, z + 4.8, 2.5, 2.3, 1.8, 'd'); for (let i = 0; i < 7; i++) { const a = -1.3 + (i / 6) * 2.6; horn(m, [[Math.sin(a) * 1.6, y - 1.4, z + 5.4], [Math.sin(a) * 2.6, y - 3.2, z + 4.4], [Math.sin(a) * 2.9, y - 3.9 + Math.abs(a) * 0.6, z + 2.2]], 1, 'd', 0.3); } } else m.sym(() => m.ell(1.3, y - 1, z + 4, 1.6, 1.8, 1.3, 'b'));
    const t: Knot[] = [[0, y - 3.4, z + 0.2, 2, 2], [0, y - 5.4, z - 2.4, 1.6, 1.6], [0, y - 6.2, z - 6, 1.25, 1.25], [0, y - 7.8, z - 8.2, 1.05, 1.05], [0, y - 9.4, z - 6.8, 0.95, 0.95], [0, y - 9, z - 4.8, 0.85, 0.85]];
    m.spine(t, 'b'); ringed(m, t, 'b', 'd', 9);
    m.sym(() => {
      m.ell(2.5, y - 3.7, z + 1.9, 0.7, 0.8, 0.7, 'w'); m.ell(2.65, y - 4.35, z + 1.8, 0.36, 0.36, 0.48, 'k');
      m.spine([[1.5, y - 4.4, z + 2.4, 0.4, 0.4], [2.6, y - 4, z + 3, 0.5, 0.45], [3.4, y - 2.6, z + 3, 0.3, 0.3]], 'd');
      const k = o.tusk; horn(m, [[1.8, y - 3.8, z - 1.6], [2.8 + k * 0.4, y - 5.8, z - 4.4 - k * 0.4], [2.8 + k * 0.6, y - 8.4 - k, z - 4.6], [1.6, y - 9.6 - k * 1.4, z - 2 + k * 0.6]], 1, 'e', 0.25);
      const e = o.ear, c: V3 = [2.8, y - 0.4, z + 2];
      const rim: V3[] = [[4.4, y + 0.2, z + 4.6 * e], [6.6, y + 0.8, z + 4.4 * e], [8.2, y + 1.2, z + 1.6], [7.6, y + 1.2, z - 2 * e], [5.6, y + 0.8, z - 4.4 * e], [3.2, y, z - 2.6 * e]].map(([a, b, d]) => [2.8 + (a - 2.8) * e, b, d]);
      for (let i = 0; i < rim.length - 1; i++) { m.sheet(c, rim[i], rim[i + 1], 1.3, 'b'); const f = (q: V3): V3 => [c[0] + (q[0] - c[0]) * 0.72, c[1] + (q[1] - c[1]) * 0.72 - 0.7, c[2] + (q[2] - c[2]) * 0.72]; m.sheet([c[0], c[1] - 0.7, c[2]], f(rim[i]), f(rim[i + 1]), 0.7, o.fur ? 'd' : 'l'); }
    });
  });
  m.part('jaw', joint, () => m.spine([[0, joint[1] - 1.4, joint[2] - 1.8, 1.8, 1.3], [0, joint[1] - 4, joint[2] - 3.4, 1, 0.8]], 'b'));
  tail(m, [[0, 6, 12.6, 0.7, 0.7], [0, 7.6, 10, 0.45, 0.45], [0.3, 8, 6.8, 0.75, 0.75]], 'b', 'x', 0.8);
  motions(m, root, joint, { lunge: 5 });
};
const ELEPHANT = model((m) => tusker(m, { ear: 1.05, tusk: 0.3 }));
const MAMMOTH = model((m) => tusker(m, { fur: true, ear: 0.6, tusk: 1.7 }));
// カバドン: a barrel on short legs, its jaws flung open wide, tusks like pegs.
const HIPPO = model((m) => {
  const { root, joint } = quad(m, { z: 8, len: 9, chest: [4.4, 4.5], waist: [4.8, 4.6], rump: [4.1, 4.1], up: 0.4, neck: [[0, -7, 10, 3.4, 3.5]], leg: { k: 1.45, thin: 1.1, foot: 'pad', step: 0.4, out: 0.2 } });
  m.part('head', joint, () => {
    const [, y, z] = joint;
    m.spine([[0, y + 1.2, z + 0.8, 3, 3], [0, y - 1.6, z + 1.8, 3, 2.7], [0, y - 4, z + 2.8, 2.5, 1.9], [0, y - 7, z + 4, 3.3, 1.8], [0, y - 8.6, z + 4.5, 2.7, 1.3]], 'b');
    m.spine([[0, y - 1, z - 0.4, 2.1, 0.8], [0, y - 7.6, z + 2.8, 2.5, 0.8]], 'm');
    m.sym(() => { m.ell(1.7, y - 1.8, z + 4.3, 1, 1.1, 1.1, 'b'); m.ell(1.95, y - 2.6, z + 4.5, 0.65, 0.6, 0.65, 'w'); m.ell(2, y - 3.1, z + 4.45, 0.34, 0.3, 0.45, 'k'); m.spine([[1, y - 2.9, z + 5, 0.3, 0.3], [2.5, y - 2.2, z + 5.5, 0.4, 0.35]], 'd'); m.ell(2.2, y + 0.8, z + 4.2, 0.8, 0.5, 0.9, 'd'); m.ell(1.2, y - 8.4, z + 5.8, 0.55, 0.55, 0.4, 'o'); m.limb(1.8, y - 8.2, z + 2.8, 0.65, 1.9, y - 8.3, z + 1, 0.45, 'e'); });
  });
  m.part('jaw', joint, () => {
    const [, y, z] = joint;
    m.spine([[0, y + 0.4, z - 1, 2.8, 1.6], [0, y - 4, z - 3.6, 2.7, 1.4], [0, y - 7.4, z - 4.6, 2.9, 1.3]], 'b'); m.spine([[0, y - 1, z - 0.7, 1.9, 0.9], [0, y - 7, z - 3.7, 2.2, 0.8]], 'p');
    m.sym(() => { horn(m, [[2, y - 7.4, z - 4], [2.3, y - 7.8, z - 1.6], [2.2, y - 7.4, z - 0.2]], 0.8, 'e', 0.35); m.limb(0.8, y - 9, z - 3.8, 0.45, 0.8, y - 9.4, z - 2.4, 0.3, 'e'); });
  });
  tail(m, [[0, 6.4, 9.4, 0.7, 0.7], [0, 8, 7.6, 0.5, 0.5]], 'd');
  motions(m, root, joint, { lunge: 5 });
});
// ヨロイサイ: hide in plates like armor, the great horn aimed at you.
const RHINO = model((m) => {
  m.scale = 0.9;
  const { root, joint } = quad(m, { z: 9.2, len: 9.4, chest: [4, 4.4], waist: [4.1, 4.2], rump: [3.8, 4], up: 0.9, under: 'd', neck: [[0, -7, 10.8, 3, 3.1], [0, -8.4, 11.4, 2.5, 2.6]], leg: { k: 1.4, thin: 1.05, foot: 'pad', step: 0.7, out: 0.2 } });
  for (const [y, w, h, z] of [[-3.8, 4.25, 4.65, 9.8], [0.6, 4.3, 4.45, 9.4], [4.4, 4.1, 4.3, 9.2]]) m.spine([[0, y - 1.7, z, w, h], [0, y + 1.7, z, w * 0.98, h * 0.98]], 'b');
  m.recolor((x, y, z, c) => (c === 'b' && z > 6 && Math.hypot(((x + 20) % 1.6) - 0.8, ((y + z * 0.5 + 20) % 1.6) - 0.8) < 0.34 ? 'l' : c));
  face(m, { at: joint, s: 1.35, pitch: 0.3, len: 3.4, mw: 1.1, mh: 1.05, muz: 'b', nose: '', ears: 'point', ear: 0.6, inner: 'd', eye: 'y', look: 0.78, open: 0.16, wide: 0.95 }, (T, s, both) => { horn(m, [T(0, -5.4, 0.8), T(0, -6.6, 3.4), T(0, -6, 7.4)], 1.15 * s, 'e', 0.2); horn(m, [T(0, -3.4, 1.8), T(0, -4, 3), T(0, -3.6, 4.4)], 0.8 * s, 'e', 0.25); both((k) => m.ell(...T(0.65 * k, -6.4, 0.1), 0.25 * s, 0.35 * s, 0.3 * s, 'o')); });
  tail(m, [[0, 6.6, 10.6, 0.7, 0.7], [0, 8.4, 8.4, 0.45, 0.45], [0, 8.8, 6.6, 0.6, 0.6]], 'd');
  motions(m, root, joint, { lunge: 8 });
});

// --- small ones on four ---
// ヨロイアルマ: a scholar in plate mail: overlapping bands over its back, a long nose out in front.
const ARMADILLO = model((m) => {
  trunk(m, [[0, -4, 4.4, 2.6, 2.2], [0, 0, 4.8, 3.6, 2.8], [0, 4, 4.4, 2.8, 2.4]]);
  m.part('shell', [0, 0, 5], () => { for (let i = 0; i < 8; i++) { const y = -4.6 + i * 1.35, r = 4.7 * Math.sqrt(Math.max(0.2, 1 - ((y - 0.2) / 7) ** 2)); m.spine([[0, y, 5.2, r * 1.02, r], [0, y + 0.95, 5.2, r * 0.95, r * 0.93]], i % 2 ? 'd' : 'b'); } m.recolor((x, _y, z, c) => (z < 3.4 ? '.' : c === 'b' && Math.sin(Math.atan2(z - 5, x) * 14) > 0.8 ? 'l' : c)); });
  const root: V3 = [0, -4, 5.4], joint: V3 = [0, -5.4, 6.4];
  m.part('neck', root, () => m.spine([[0, -3.8, 5.2, 2.1, 1.9], [0, -5.6, 6.2, 1.8, 1.7]], 'l'));
  face(m, { at: joint, s: 1.15, pitch: 0.2, len: 3.2, mw: 0.72, mh: 0.72, muz: 'l', nose: 'p', ears: 'long', ear: 0.55, inner: 'p', eye: 'w', open: 0.15 }, (T, s) => m.spine([[...T(0, -2.8, 2.5), 1.4 * s, 0.5 * s], [...T(0, 0.6, 3), 2 * s, 0.7 * s]], 'd'));
  foreleg(m, [2.4, -3, 3.6], { k: 0.9, out: 0.8, step: 0.6 }); hindleg(m, [2.4, 3, 3.6], { k: 0.95, out: 0.8 });
  tail(m, [[0, 5, 3.8, 1.3, 1.2], [0.6, 8, 2.4, 0.9, 0.9], [2.4, 11, 1.6, 0.35, 0.35]], 'b', undefined, 0.6, 'd');
  motions(m, root, joint, { lunge: 6 });
});
// ハリネズ: spines standing up all over it, a small sharp face under them.
const HEDGEHOG = model((m) => {
  trunk(m, [[0, -3.6, 4.6, 2.5, 2.4], [0, 0, 5.4, 3.7, 3.6], [0, 3.8, 4.8, 2.8, 2.8]]);
  m.part('spines', [0, 1, 6], () => { m.ell(0, 1, 6, 4.3, 5, 4, 'n'); for (let i = 0; i < 74; i++) { const u = 1 - (i + 0.5) / 74 * 1.12, a = i * 2.39996, r = Math.sqrt(Math.max(0, 1 - u * u)), d: V3 = [Math.cos(a) * r, Math.sin(a) * r, u]; if (d[1] < -0.72 && u < 0.75) continue; horn(m, [[d[0] * 3.6, 1 + d[1] * 4.2, 6 + u * 3.4], [d[0] * 5.4, 1.5 + d[1] * 6, 6.2 + u * 5.2], [d[0] * 6.4, 2.4 + d[1] * 6.8, 6.4 + u * 6.4]], 0.62, i % 3 ? 'x' : 'e', 0.2); } });
  const root: V3 = [0, -3, 5.4], joint: V3 = [0, -3.8, 5.8];
  face(m, { at: joint, s: 1.25, len: 2.4, mw: 0.8, mh: 0.8, muz: 'l', ears: 'round', ear: 0.7, eye: 'w', look: 1.05, open: 0.28, fangs: 0.5 });
  foreleg(m, [2, -2.4, 3], { k: 0.8, out: 0.7, step: 0.8, mat: 'l' }); hindleg(m, [2.2, 3, 3.2], { k: 0.85, out: 0.7, mat: 'l' });
  motions(m, root, joint, { lunge: 5 });
});
// クサイタチ: a skunk with its back to trouble: the great striped tail up over it like a banner.
const SKUNK = model((m) => {
  const { root, joint } = quad(m, { z: 6.4, len: 6, chest: [2.3, 2.5], waist: [2.1, 2.2], rump: [2.5, 2.7], up: 0, under: null, neck: [[0, -4.6, 8.4, 1.8, 1.9]], leg: { k: 0.85, step: 0.7 } });
  m.spine([[0, -4, 8.8, 0.9, 0.7], [0, 0, 9, 1.1, 0.7], [0, 3.6, 9, 1.2, 0.8]], 'w');
  face(m, { at: joint, s: 1.15, len: 2.4, mw: 0.8, mh: 0.8, muz: 'b', nose: 'p', ears: 'round', ear: 0.65, inner: 'w', eye: 'y', brow: 'l', fangs: 0.7 }, (T, s) => m.spine([[...T(0, -4.4, 1), 0.3 * s, 0.35 * s], [...T(0, -2.4, 2.8), 0.6 * s, 0.6 * s], [...T(0, 1, 3), 1 * s, 0.7 * s]], 'w'));
  const pts: Knot[] = [[0, 4, 7.4, 1.1, 1.1], [0, 7.4, 10, 2, 2], [0, 7.4, 15.4, 2.7, 2.4], [0, 4.4, 19, 2.4, 2], [0, 1, 19.4, 0.6, 0.6]];
  tail(m, pts); m.part('tail', [0, 4, 7.4], () => { m.sym(() => { m.spine(pts.map((p) => [p[0] + p[3] * 0.62, p[1] + p[4] * 0.35, p[2] + p[4] * 0.2, p[3] * 0.5, p[4] * 0.8] as Knot), 'w'); tufts(m, [[[1.6, 7, 14], [4.2, 7.6, 17], 1.2], [[1.8, 6, 16], [3.8, 5.4, 20.4], 1.2], [[1, 5, 18.4], [1.4, 3, 21.6], 1.1]], 'b'); }); });
  motions(m, root, joint, { lunge: 5 });
});
// バクネズミ: a rat with a powder keg strapped to its back, the fuse lit.
const BOMBRAT = model((m) => {
  const { root, joint } = quad(m, { z: 5.6, len: 6, chest: [2.5, 2.4], waist: [2.6, 2.5], rump: [2.9, 2.9], up: 0, neck: [[0, -4.8, 7, 2, 1.9]], leg: { k: 0.85, step: 0.8 } });
  m.part('bomb', [0, 1.2, 10], () => { m.ell(0, 1.2, 11, 4, 4, 4, 'x'); m.ell(-1.4, -1.8, 13, 0.9, 0.6, 0.9, 't'); m.lathe(0, 1.2, [[14.4, 1.3], [15.6, 1.2]], 'i'); m.spine([[0, 1.2, 15.4, 0.4, 0.4], [0.8, 1.6, 17, 0.4, 0.4], [2.2, 1.2, 17.8, 0.4, 0.4]], 'e'); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; horn(m, [[2.4, 1.2, 18], [2.4 + Math.cos(a) * 1.8, 1, 18 + Math.sin(a) * 1.8]], 0.7, i % 2 ? 'y' : 'f', 0.2); } });
  m.spine([[-3, 0.8, 5, 0.8, 0.4], [-4.1, 0.8, 9, 0.8, 0.4], [-2.6, 0.8, 14, 0.8, 0.4]], 'n'); m.spine([[3, 0.8, 5, 0.8, 0.4], [4.1, 0.8, 9, 0.8, 0.4], [2.6, 0.8, 14, 0.8, 0.4]], 'n');
  face(m, { at: joint, s: 1.2, len: 2.8, mw: 0.72, mh: 0.75, muz: 'b', nose: 'p', ears: 'round', ear: 1.1, inner: 'p', open: 0.3 }, (T, s) => { for (const x of [0.28, -0.28]) m.limb(...T(x, -5.1, -0.4), 0.28 * s, ...T(x, -5.1, -1.6), 0.24 * s, 'w'); });
  tail(m, [[0, 4.6, 5, 0.9, 0.9], [1, 8, 3, 0.6, 0.6], [4, 10.4, 2.6, 0.5, 0.5], [7, 9.4, 5, 0.3, 0.3]], 'p');
  motions(m, root, joint, { lunge: 6 });
});
// ユメバク: the eater of dreams: a piebald tapir, its nose curling after a drifting dream.
const TAPIR = model((m) => {
  m.scale = 0.95;
  const { root, joint } = quad(m, { z: 8, len: 7.4, chest: [3, 3.3], waist: [3.2, 3.4], rump: [3.1, 3.3], up: 0, under: null, neck: [[0, -5.6, 10, 2.3, 2.6], [0, -6.6, 11.4, 2, 2.1]], leg: { k: 1.05, step: 0.7, foot: 'pad', claw: 'e' } });
  m.recolor((_x, y, z, c) => (c === 'b' && y > -2 + Math.sin(z) * 0.4 && y < 5.4 ? 'w' : c));
  face(m, { at: joint, s: 1.2, pitch: 0.12, len: 2.6, mw: 0.95, muz: 'b', nose: '', ears: 'round', ear: 0.75, inner: 'w', eye: 'p', open: 0.24 }, (T, s) => { m.spine([[...T(0, -4.6, 0.6), 0.95 * s, 0.9 * s], [...T(0, -6.6, 0.4), 0.8 * s, 0.75 * s], [...T(0, -7.8, -0.8), 0.65 * s, 0.6 * s], [...T(0, -8.8, 0.2), 0.5 * s, 0.5 * s]], 'b'); });
  m.part('dream', [3, -10, 17], () => { for (const [x, y, z, r, c] of [[2, -11, 14, 0.7, 'p'], [3.2, -10.4, 16.2, 1.2, 'p'], [4.6, -9, 19.4, 2.2, 'p'], [6.4, -8.6, 19, 1.6, 'p'], [3, -8.6, 20, 1.5, 'p'], [4.4, -11, 20, 0.5, 'w']] as Array<[number, number, number, number, string]>) m.ell(x, y, z, r, r, r * 0.9, c); });
  tail(m, [[0, 5.4, 8.4, 0.7, 0.7], [0, 6.8, 7.4, 0.4, 0.4]], 'b');
  motions(m, root, joint);
  const a = m.idle; m.idle = (t) => ({ ...a(t), dream: { dz: 0.8 * sn(t), dx: 0.4 * sn(t, 1, 0.25) } });
});
// アリクイ: all snout and claws, a flag of a tail.
const ANTEATER = model((m) => {
  const { root, joint } = quad(m, { z: 8.4, len: 7.4, chest: [2.5, 3], waist: [2.3, 2.6], rump: [2.5, 2.8], up: 0.5, under: null, neck: [[0, -5.6, 10.6, 1.8, 2.1]], leg: { k: 1.1, step: 1.1, low: 'l' }, hind: { low: 'b' } });
  m.sym(() => m.spine([[1.6, -6, 8.4, 0.5, 1], [2.5, -3, 9.6, 0.5, 1.2], [2, 1, 11.2, 0.5, 0.6]], 'k')); for (let i = 0; i < 8; i++) tufts(m, [[[0, -4.4 + i * 1.2, 11.2], [0, -2.6 + i * 1.3, 13.4], 0.9]], 'd');
  m.pair('leg', [1.5, -3.5, 7.6], () => { for (const t of [-0.8, 0.3]) horn(m, [[2 + t, -6.2, 0.9], [2 + t, -8, 1.3], [2 + t * 1.2, -9, 0.3]], 0.5, 'e'); });
  m.part('head', joint, () => { const [, y, z] = joint; m.spine([[0, y + 1, z + 0.4, 1.7, 1.7], [0, y - 1.4, z + 0.8, 1.8, 1.7], [0, y - 4.6, z - 0.6, 1.05, 1.05], [0, y - 8.6, z - 3, 0.7, 0.7]], 'b'); m.ell(0, y - 9, z - 3.1, 0.6, 0.45, 0.5, 'k'); m.sym(() => { m.ell(1.35, y - 2.4, z + 1.4, 0.6, 0.8, 0.6, 'w'); m.ell(1.6, y - 2.9, z + 1.4, 0.3, 0.32, 0.42, 'k'); m.spine([[0.8, y - 3.4, z + 1.8, 0.3, 0.3], [1.9, y - 1.8, z + 2.3, 0.4, 0.35]], 'd'); m.ell(1.5, y + 0.6, z + 2.2, 0.75, 0.45, 0.85, 'd'); }); m.spine([[0, y - 9, z - 3.5, 0.28, 0.28], [0.4, y - 9.6, z - 5.6, 0.28, 0.28], [1.6, y - 8.8, z - 7, 0.24, 0.24]], 'r'); });
  const pts: Knot[] = [[0, 5, 9, 1.2, 1.4], [0, 8, 10.4, 1.5, 2.2], [0.4, 11.4, 13, 1.5, 2.6], [0.8, 13.6, 17, 0.6, 1]];
  tail(m, pts, 'd'); m.part('tail', [0, 5, 9], () => { for (let i = 0; i < 9; i++) { const q = along(pts, 0.2 + i * 0.09); tufts(m, [[q.p, [q.p[0] + (i % 3 - 1) * 1.2, q.p[1] + 1.8, q.p[2] - 4.4], 1.2]], i % 2 ? 'b' : 'd'); } });
  motions(m, root, joint, { lunge: 5 });
});
// カピバラン: calm in person, a small yellow bird on its head.
const CAPYBARA = model((m) => {
  const { root, joint } = quad(m, { z: 7, len: 6.8, chest: [3, 3.2], waist: [3.2, 3.3], rump: [3.1, 3.3], up: 0.2, neck: [[0, -5.2, 9, 2.3, 2.4]], leg: { k: 0.95, step: 0.5, low: 'd', claw: null } });
  face(m, { at: joint, s: 1.3, pitch: 0.08, len: 2.6, mw: 1.25, mh: 1.35, muz: 'b', nose: 'd', ns: 1.5, ears: 'round', ear: 0.5, inner: 'd', eye: 'w', look: 0.8, open: 0.14, brow: 'd' }, (T, s, both) => {
    for (const x of [0.28, -0.28]) m.limb(...T(x, -4.9, -0.7), 0.27 * s, ...T(x, -4.9, -1.6), 0.22 * s, 'w');
    const p = T(0, -0.6, 4.2); m.ell(...p, 1.5, 1.8, 1.4, 'p'); m.ell(p[0], p[1] - 1.2, p[2] + 1.6, 1.15, 1.15, 1.1, 'p'); horn(m, [[p[0], p[1] - 2.2, p[2] + 1.6], [p[0], p[1] - 3.4, p[2] + 1.4]], 0.4, 'f'); horn(m, [[p[0], p[1] + 1.2, p[2]], [p[0], p[1] + 3.2, p[2] + 1]], 0.8, 'p'); both((k) => m.ell(p[0] + 0.7 * k, p[1] - 2.05, p[2] + 1.9, 0.26, 0.26, 0.32, 'k'));
  });
  motions(m, root, joint, { lunge: 5 });
});
// モフウサ: a hare up on its haunches, chest puffed, ears back, ready to kick.
const RABBIT = model((m) => {
  const torso: Knot[] = [[0, 4, 3.6, 2.4, 2.5], [0, 2.2, 4.8, 3.2, 3.4], [0, -1, 7, 2.6, 2.8], [0, -2.4, 9.2, 1.9, 1.9]];
  trunk(m, torso); const root: V3 = [0, -2, 8.4], joint: V3 = [0, -2.6, 10.2];
  m.part('neck', root, () => tufts(m, [[[0, -3, 9.4], [0, -5, 6.4], 1.7], [[1.2, -2.8, 9.4], [2.2, -4.4, 6.6], 1.4], [[-1.2, -2.8, 9.4], [-2.2, -4.4, 6.6], 1.4]], 'w'));
  face(m, { at: joint, s: 1.2, len: 1.3, mw: 0.95, mh: 0.9, muz: 'w', nose: 'p', ns: 0.8, ears: 'long', ear: 1.2, inner: 'p', eye: 'r', look: 1.05, open: 0.2 }, (T, s) => { for (const x of [0.26, -0.26]) m.limb(...T(x, -3.7, -0.4), 0.26 * s, ...T(x, -3.7, -1.3), 0.22 * s, 'w'); });
  foreleg(m, [1.5, -2.2, 6.4], { k: 0.72, out: 0.4, step: 1.6, claw: null });
  m.pair('hind', [2.4, 2.4, 4.6], () => { m.spine([[1.8, 3.4, 5.2, 1.6, 2.2], [2.9, 1, 4, 1.8, 2.4], [3, -0.4, 2.2, 1.2, 1.3]], 'b'); m.spine([[3, 2.6, 0.9, 0.9, 0.8], [3.1, -0.6, 0.9, 1.1, 0.8], [3.2, -3.4, 0.8, 0.9, 0.7]], 'w'); });
  m.part('tail', [0, 5.6, 4], () => m.ell(0, 6.4, 4.6, 1.6, 1.5, 1.6, 'w'));
  motions(m, root, joint, { lunge: 9 });
});

// --- on two legs ---
const rat = (m: Voxels, o: { cloak?: string; sword?: boolean }): void => {
  const { root, joint } = upright(m, { z: 4.6, k: 0.95, fat: 0.85, chest: 0.85, leg: { low: 'p' }, arm: { elbow: [3.6, -0.6, 8.4], hand: [3.4, -3.8, 9.2], r: 0.8, low: 'b' } });
  if (o.cloak) { m.part('cloak', [0, 0, 11], () => { for (let i = 0; i < 9; i++) { const a = -0.25 + (i / 8) * (Math.PI + 0.5); horn(m, [[Math.cos(a) * 1.7, 0.4 + Math.sin(a) * 1.3, 11.8], [Math.cos(a) * 3.3, 1 + Math.sin(a) * 2.8, 8], [Math.cos(a) * 4, 1.6 + Math.sin(a) * 3.6, 2.6 + (i % 2) * 1.1]], 1.5, o.cloak!, 0.7); } m.spine([[-2, -0.8, 11.6, 0.9, 0.9], [0, -2, 11, 0.9, 0.9], [2, -0.8, 11.6, 0.9, 0.9], [0, 1.2, 12.2, 0.9, 0.9], [-2, -0.8, 11.6, 0.9, 0.9]], 'r'); }); }
  face(m, { at: joint, s: 1.12, pitch: 0.12, len: 3, mw: 0.72, mh: 0.75, muz: o.cloak ? 'b' : 'l', nose: 'p', ears: 'round', ear: 1.35, inner: 'p', eye: o.cloak ? 'r' : 'y', open: 0.3, mask: o.cloak ? undefined : 'x', fangs: 0 }, (T, s, both) => { for (const x of [0.28, -0.28]) m.limb(...T(x, -5.2, -0.4), 0.27 * s, ...T(x, -5.2, -1.6), 0.23 * s, 'w'); both((k) => { for (const z of [-0.2, 0.4]) m.limb(...T(0.8 * k, -4.8, z), 0.17, ...T(3 * k, -4.6, z * 2.2), 0.13, 'x'); }); });
  if (o.sword) for (const side of [1, -1]) m.part(side > 0 ? 'arm.R' : 'arm.L', [2 * side, -0.2, 10.4], () => { m.limb(3.4 * side, -3, 9.2, 0.35, 3.4 * side, -5.2, 9.6, 0.35, 'n'); m.beam(3.4 * side, -5, 9.6, 3.6 * side, -9.4, 11.4, 0.35, 1, 't', 0.8); });
  else m.part('arm.L', [-2, -0.2, 10.4], () => { m.ell(-3.6, -5.2, 10, 1.4, 1, 1.4, 'y'); m.ell(-3.6, -6, 10, 0.75, 0.4, 0.75, 'e'); });
  if (!o.cloak) { m.part('sack', [0, 3, 8], () => { m.ell(0.6, 4.6, 8.4, 2.6, 2.3, 2.9, 'n'); m.limb(0.6, 4, 11, 0.9, 1.4, 1, 12, 0.5, 'n'); }); }
  tail(m, [[0, 2.4, 4.2, 0.8, 0.8], [-1, 6, 2.2, 0.6, 0.6], [-4.4, 8, 2.4, 0.5, 0.5], [-7, 6.6, 5.4, 0.28, 0.28]], 'p');
  brawl(m, root, joint, { lunge: 6 });
};
const THIEF = model((m) => rat(m, {}));
const NIGHTRAT = model((m) => rat(m, { cloak: 'o', sword: true }));
// ハネトビ: a long-legged leaper, bent double like a spring.
const LEAPER = model((m) => {
  const torso: Knot[] = [[0, 3.6, 7.4, 2, 2], [0, 1, 8.6, 2.6, 2.7], [0, -2.4, 11, 2.2, 2.4], [0, -4, 12.6, 1.6, 1.7]];
  trunk(m, torso); const root: V3 = [0, -3, 12], joint: V3 = [0, -4.6, 13.8];
  for (let i = 0; i < 7; i++) { const q = along(torso, 0.05 + i * 0.14); tufts(m, [[[0, q.p[1], q.p[2] + q.h * 0.7], [0, q.p[1] + 2.4, q.p[2] + q.h + 1.8], 0.95]], 'd'); }
  face(m, { at: joint, s: 1.15, len: 2.6, mw: 0.95, ears: 'point', ear: 1.6, inner: 'd', fangs: 1.1, open: 0.5 }, (T, s) => tufts(m, [[T(0, -1, 2.8), T(0, 2.2, 5), 0.9 * s], [T(0.7, -0.6, 2.7), T(1, 2.6, 4), 0.8 * s], [T(-0.7, -0.6, 2.7), T(-1, 2.6, 4), 0.8 * s]], 'd'));
  m.pair('hind', [2, 2.4, 7.6], () => { m.spine([[1.6, 3, 8, 1.6, 2.2], [3, -0.4, 6.4, 1.9, 2.2], [3.5, -2, 4.6, 1.2, 1.3]], 'b'); m.spine([[3.5, -2, 4.6, 1.15, 1.25], [3.8, 3.2, 2.6, 0.85, 0.9]], 'b'); m.spine([[3.8, 3.2, 2.4, 0.85, 0.85], [3.9, -0.4, 0.9, 1, 0.8], [4, -2.6, 0.8, 1.2, 0.7]], 'd'); for (const t of [-1, 0, 1]) horn(m, [[4 + t * 0.8, -3, 0.9], [4 + t, -4.9, 0.4]], 0.42, 'e'); });
  arm(m, [1.9, -2.8, 11.4], { elbow: [3.6, -2.4, 9.2], hand: [3.6, -5.4, 9.2], r: 0.85, low: 'd' });
  tail(m, [[0, 4.4, 7.2, 1.2, 1.2], [0.4, 8, 6, 1, 1], [1.4, 11.4, 8, 0.9, 0.9], [1.6, 12.6, 11.4, 1.3, 1.3], [1.2, 12, 13.6, 0.4, 0.4]], 'b', 'd', 0.72);
  brawl(m, root, joint, { lunge: 10 });
});
// カンガルン: a boxer in red gloves, its joey looking out of the pouch.
const KANGAROO = model((m) => {
  const torso: Knot[] = [[0, 3, 6.6, 2.5, 2.5], [0, 1.6, 9, 2.9, 3], [0, 0, 12.6, 2.1, 2.2], [0, -0.8, 15, 1.5, 1.6]];
  trunk(m, torso); const root: V3 = [0, -0.4, 14], joint: V3 = [0, -1.2, 16.6];
  m.part('neck', root, () => m.spine([[0, -0.6, 14.4, 1.5, 1.6], [0, -1.2, 16.6, 1.3, 1.4]], 'b'));
  face(m, { at: joint, s: 1, pitch: 0.12, len: 3, mw: 0.85, mh: 0.9, muz: 'l', ears: 'long', ear: 0.8, inner: 'l', eye: 'w', look: 1.05, open: 0.2 });
  m.spine([[-1.8, -1.2, 8.4, 0.6, 0.6], [0, -2.4, 7.8, 0.7, 0.6], [1.8, -1.2, 8.4, 0.6, 0.6]], 'd'); m.ell(0, -2, 9.6, 1.4, 1.3, 1.5, 'b'); m.ell(0, -3.2, 9.3, 0.7, 0.6, 0.55, 'l'); m.sym(() => { m.ell(0.6, -3, 10, 0.24, 0.3, 0.32, 'k'); m.ell(0.9, -1.8, 11.4, 0.5, 0.4, 1, 'b'); });
  m.pair('leg', [2, 2, 7], () => { m.spine([[1.6, 2.6, 7.4, 1.6, 2.3], [2.8, 0, 6, 1.8, 2.2], [3, -1.4, 4.4, 1.1, 1.2]], 'b'); m.spine([[3, -1.4, 4.4, 1, 1.1], [3.1, 2.8, 1.8, 0.8, 0.8]], 'b'); m.spine([[3.1, 2.8, 1, 0.85, 0.8], [3.2, -3.6, 0.9, 1.05, 0.75]], 'd'); for (const t of [-0.6, 0.6]) horn(m, [[3.2 + t, -4, 0.9], [3.2 + t, -5.6, 0.4]], 0.4, 'x'); });
  m.pair('arm', [1.7, -0.6, 13.4], () => { m.spine([[1.5, -0.4, 13.6, 1, 1.1], [3.4, -1, 11.8, 0.8, 0.85], [3.2, -4, 13, 0.7, 0.7]], 'b'); m.ell(3.2, -5.2, 13.4, 1.6, 1.7, 1.5, 'r'); m.ell(2.1, -4.9, 13.9, 0.65, 0.8, 0.65, 'r'); m.lathe(3.2, -3.9, [[12.2, 1], [13.8, 1]], 'w'); });
  tail(m, [[0, 4, 6.4, 1.8, 1.8], [0, 8, 3, 1.3, 1.3], [0.8, 12, 1.3, 0.9, 0.9], [2, 15, 1.2, 0.4, 0.4]], 'b', 'd');
  brawl(m, root, joint, { tail: 0.1, swing: 0.7 });
});
// クマゴロ: a bear reared up to its full height, arms wide, roaring.
const BEAR = model((m) => {
  const { root, joint } = upright(m, { z: 5.4, k: 1.2, fat: 1.2, chest: 1.35, leg: { k: 1.35, step: 0.6 }, arm: { elbow: [6, -0.8, 10.6], hand: [6.4, -4.4, 12.2], r: 1.45 } });
  m.spine([[-1.8, -2.8, 12.4, 0.6, 0.6], [0, -3.8, 11, 0.7, 0.7], [1.8, -2.8, 12.4, 0.6, 0.6]], 'y');
  m.sym(() => tufts(m, [[[2, 0.6, 14.4], [4.6, 1.6, 13.4], 1.4], [[1, 1, 15], [2, 3.4, 14.6], 1.4]], 'b'));
  face(m, { at: joint, s: 1.35, len: 2.5, mw: 1.05, mh: 1.05, muz: 'l', ears: 'round', ear: 0.8, inner: 'l', fangs: 1.1, open: 0.58, wide: 1.05 });
  m.part('tail', [0, 4, 6], () => m.ell(0, 4.6, 6.4, 1.2, 1, 1.2, 'b'));
  brawl(m, root, joint);
});
// ササクイ: a panda in fighting form, a bamboo pole across its shoulders.
const PANDA = model((m) => {
  const { root, joint } = upright(m, { z: 4.8, k: 1.12, fat: 1.35, chest: 1.3, under: null, leg: { k: 1.3, mat: 'k', step: 0.8 }, arm: { elbow: [5.4, -0.8, 9.6], hand: [4.8, -4.2, 11], r: 1.3, mat: 'k' } }, () => m.recolor((_x, _y, z, c) => (c === 'b' && z > 10.2 ? 'k' : c)));
  face(m, { at: joint, s: 1.35, len: 1.7, mw: 1.05, mh: 0.95, muz: 'w', ears: 'round', ear: 0.85, earMat: 'k', inner: 'k', mask: 'k', eye: 'w', look: 1.15, brow: null, open: 0.3, fangs: 0.7, wide: 1.1 });
  m.part('arm.L', [-2.9, -0.2, 12], () => { m.limb(-4.8, -5, 3, 0.75, -4.8, -4.6, 21.6, 0.7, 'g'); for (const z of [6, 10, 14, 18]) m.ell(-4.8, -4.9 + z * 0.02, z, 0.95, 0.95, 0.35, 'j'); for (const [x, z] of [[-7.4, 21], [-2.6, 22.6], [-7, 17]]) m.sheet([-4.8, -4.7, z - 2.4], [x, -5, z - 1], [(x - 4.8) / 2 - 0.6 * Math.sign(x + 4.8), -4.8, z - 2.6], 0.7, 'j'); });
  brawl(m, root, joint);
});
// ユキザル / ムネタタキ: great apes: a wedge of shoulders, arms to the ground.
const ape = (m: Voxels, o: { fur: string; skin: string; shaggy?: boolean; thump?: boolean }): void => {
  const torso: Knot[] = [[0, 3, 6, 2.6, 2.6], [0, 1.6, 8.4, 3.4, 3.3], [0, -0.6, 13, 4.5, 3.7], [0, -1.6, 15.6, 2.8, 2.6]];
  m.spine(torso, o.fur); m.sym(() => m.ell(1.8, -3.5, 13, 1.9, 1.2, 1.9, o.skin)); m.spine([[0, -2, 7.4, 2, 1.2], [0, -2.8, 10.6, 2.2, 1.2]], o.skin);
  const root: V3 = [0, -1.4, 15], joint: V3 = [0, -2.6, 16.6];
  m.part('head', joint, () => {
    const [, y, z] = joint;
    m.spine([[0, y + 1.6, z, 2.1, 2.3], [0, y - 0.2, z + 1.4, 2.4, 2.8], [0, y - 1.4, z + 0.8, 2.2, 2.3]], o.fur); if (!o.shaggy) m.ell(0, y + 0.8, z + 3.6, 1.2, 1.8, 1.5, o.fur);
    m.spine([[0, y - 2.6, z + 1, 1.9, 1.5], [0, y - 3.8, z - 0.4, 1.7, 1.1]], o.skin); m.spine([[-2, y - 2.8, z + 2, 0.6, 0.55], [0, y - 3.8, z + 1.9, 0.7, 0.55], [2, y - 2.8, z + 2, 0.6, 0.55]], o.fur === 'b' ? 'd' : 'o');
    m.sym(() => { m.ell(0.95, y - 3.8, z + 1.1, 0.55, 0.5, 0.5, 'y'); m.ell(0.95, y - 4.2, z + 1.05, 0.24, 0.25, 0.32, 'k'); m.ell(0.42, y - 4.9, z - 0.1, 0.32, 0.3, 0.28, 'o'); m.ell(2.4, y - 0.8, z + 0.8, 0.5, 0.6, 0.8, o.skin); m.limb(0.9, y - 4.5, z - 1.1, 0.34, 0.92, y - 4.7, z - 2.3, 0.14, 'w'); });
    m.spine([[-1.2, y - 4.2, z - 1.3, 0.5, 0.4], [1.2, y - 4.2, z - 1.3, 0.5, 0.4]], 'm');
    if (o.shaggy) { for (let i = 0; i < 9; i++) { const a = -1.9 + (i / 8) * 3.8; horn(m, [[Math.sin(a) * 1.8, y - 0.6, z + 1 + Math.cos(a) * 2], [Math.sin(a) * 3.2, y, z + 1 + Math.cos(a) * 3.4], [Math.sin(a) * 4, y + 1, z + 0.4 + Math.cos(a) * 4]], 1.1, 'b', 0.25); } }
  });
  m.part('jaw', joint, () => { const [, y, z] = joint; m.spine([[0, y - 1.4, z - 1.8, 1.9, 1], [0, y - 3.8, z - 2.8, 1.6, 0.85]], o.skin); m.spine([[0, y - 2, z - 1.4, 1.3, 0.6], [0, y - 4, z - 2.3, 1.1, 0.45]], 'm'); m.sym(() => m.limb(1, y - 4.3, z - 2.4, 0.3, 1.05, y - 4.5, z - 1.3, 0.13, 'w')); });
  m.pair('arm', [4, -0.8, 13.8], () => {
    m.spine([[3.4, -0.6, 14, 2.1, 2.3], [6.2, -1, 11.4, 1.9, 2], [7.2, -1, 7.8, 1.6, 1.7]], o.fur);
    m.spine([[7.2, -1, 7.8, 1.6, 1.7], [7.2, -3, 4.8, 1.9, 1.9], [7, -4, 2.2, 1.4, 1.4]], o.fur);
    if (o.shaggy) for (let i = 0; i < 5; i++) tufts(m, [[[6.4 + i * 0.2, 0.4 - i * 0.6, 11 - i * 1.4], [8.4, 1.4 - i * 0.6, 7.6 - i * 1.4], 1.3]], i % 2 ? 'l' : 'b');
    m.ell(7, -4.4, 1.6, 1.7, 1.6, 1.5, o.skin); for (const t of [-1.2, -0.4, 0.4, 1.2]) m.ell(7 + t, -5.6, 1.1, 0.5, 0.7, 0.7, o.skin);
  });
  hindleg(m, [2.2, 2.2, 6], { k: 1.35, name: 'leg', out: 1.3, step: 0.4, mat: o.fur, claw: null });
  if (o.shaggy) for (let i = 0; i < 7; i++) m.sym(() => tufts(m, [[[1 + i * 0.45, 2.4 - i * 0.7, 13 - (i % 2)], [2 + i * 0.6, 3.6 - i * 0.9, 7.6 - (i % 2)], 1.4]], i % 2 ? 'l' : 'b')); else m.spine([[0, 2.6, 7, 2.6, 2.6], [0, 2, 11, 3.2, 2.2]], 'l');
  brawl(m, root, joint, { swing: 0.8 });
  if (o.thump) m.idle = ((a) => (t: number) => { const b = Math.sin(t * TAU * 2); return { ...a(t), 'arm.R': { rx: -0.12 * Math.max(0, b) }, 'arm.L': { rx: -0.12 * Math.max(0, -b) } }; })(m.idle);
};
const SNOWAPE = model((m) => ape(m, { fur: 'b', skin: 'p', shaggy: true }));
const GORILLA = model((m) => ape(m, { fur: 'b', skin: 'd', thump: true }));
// サルボウ: a monkey on the ground for once, tail in a question mark, a stolen fruit in hand.
const MONKEY = model((m) => {
  const { root, joint } = upright(m, { z: 5.2, k: 0.92, fat: 0.8, chest: 0.95, leg: { k: 0.9, out: 1.8, claw: null, step: 0.8 }, arm: { elbow: [4.6, 0.4, 9], hand: [6, -3, 10.6], r: 0.85, claw: null } });
  m.part('head', joint, () => { const [, y, z] = joint; m.ell(0, y - 1, z + 1.8, 2.9, 2.7, 2.7, 'b'); m.sym(() => { m.ell(1.1, y - 3, z + 2.1, 1.3, 1, 1.3, 'l'); m.ell(1.05, y - 3.8, z + 2.1, 0.75, 0.6, 0.75, 'w'); m.ell(1, y - 4.3, z + 2, 0.36, 0.3, 0.46, 'k'); m.ell(3.2, y - 0.8, z + 1.7, 0.9, 0.5, 1.2, 'l'); m.spine([[0.4, y - 3.9, z + 2.9, 0.3, 0.3], [1.9, y - 3.3, z + 3.5, 0.4, 0.35]], 'd'); }); m.spine([[0, y - 3, z + 0.4, 1.7, 1.2], [0, y - 4, z + 0.2, 1.4, 1]], 'l'); m.sym(() => { m.ell(0.35, y - 4.9, z + 0.8, 0.22, 0.2, 0.2, 'o'); m.limb(0.8, y - 4.4, z - 0.4, 0.28, 0.82, y - 4.6, z - 1.3, 0.13, 'w'); }); tufts(m, [[[0, y - 1.6, z + 4], [0.6, y - 1, z + 6.2], 0.9], [[0.4, y - 0.6, z + 4], [1.2, y + 0.6, z + 5.8], 0.9]], 'd'); });
  m.part('jaw', joint, () => { const [, y, z] = joint; m.spine([[0, y - 1.8, z - 0.8, 1.6, 0.8], [0, y - 3.7, z - 1.4, 1.2, 0.7]], 'l'); m.spine([[0, y - 2.4, z - 0.4, 1.1, 0.45], [0, y - 3.8, z - 0.95, 0.85, 0.35]], 'm'); });
  m.part('arm.R', [1.9, -0.2, 11], () => { m.ell(6, -4.8, 12, 1.6, 1.6, 1.6, 'r'); m.limb(6, -4.8, 13.4, 0.25, 6.3, -4.8, 14.4, 0.2, 'n'); m.sheet([6.3, -4.8, 14], [7.8, -4.8, 15], [7.2, -4.8, 13.8], 0.6, 'g'); });
  tail(m, [[0, 2.2, 5, 0.75, 0.75], [-1.4, 6, 4.4, 0.65, 0.65], [-4.6, 7.6, 7.4, 0.6, 0.6], [-5, 6.6, 12, 0.6, 0.6], [-2.6, 6, 14, 0.55, 0.55], [-1.6, 6, 12, 0.45, 0.45]], 'b', 'd', 0.8);
  brawl(m, root, joint);
});
// ワオン: a lemur, its ringed tail a banner over its head.
const LEMUR = model((m) => {
  const { root, joint } = upright(m, { z: 5, k: 0.9, fat: 0.82, chest: 0.85, under: 'w', leg: { k: 0.9, out: 1.4, claw: 'x', step: 0.8 }, arm: { elbow: [4.2, 0, 8.8], hand: [5.4, -3, 10.8], r: 0.78, claw: 'x' } });
  face(m, { at: joint, s: 1.12, len: 2.6, mw: 0.75, mh: 0.78, muz: 'x', ears: 'point', ear: 0.9, inner: 'w', earMat: 'w', skin: 'w', mask: 'x', eye: 'f', look: 1.1, brow: 'x', fangs: 0.7 }, (T, s) => m.spine([[...T(0, -1, 2.9), 1.7 * s, 0.8 * s], [...T(0, 1.4, 1.6), 1.8 * s, 1.6 * s]], 'b'));
  tail(m, [[0, 2.4, 5, 0.9, 0.9], [-1.6, 6.4, 6, 1.2, 1.2], [-4.6, 7.6, 11, 1.4, 1.4], [-4.8, 6.4, 17, 1.4, 1.4], [-2, 5.4, 20.4, 1.2, 1.2], [0.4, 5, 19, 0.5, 0.5]], 'w', undefined, 0, 'x', 7);
  brawl(m, root, joint, { tail: 0.1 });
});
// クルミン: a squirrel behind the wave of its tail, a walnut raised to throw.
const SQUIRREL = model((m) => {
  const { root, joint } = upright(m, { z: 4.2, k: 0.92, fat: 1, chest: 0.9, under: 'w', leg: { k: 0.95, step: 0.8 }, arm: { elbow: [3.8, -0.8, 8.4], hand: [3.4, -3.8, 9.6], r: 0.78 } });
  face(m, { at: joint, s: 1.22, len: 1.8, mw: 0.9, mh: 0.85, muz: 'w', ears: 'point', ear: 1.35, inner: 'l', eye: 'w', look: 1.12, open: 0.22 }, (T, s, both) => { for (const x of [0.26, -0.26]) m.limb(...T(x, -4.2, -0.4), 0.27 * s, ...T(x, -4.2, -1.4), 0.23 * s, 'w'); both((k) => m.ell(...T(1.7 * k, -2.6, -0.2), 1 * s, 1.1 * s, 0.95 * s, 'w')); });
  m.part('arm.R', [1.9, -0.2, 10.2], () => { m.ell(3.2, -5, 11.4, 1.7, 1.6, 1.7, 'n'); m.lathe(3.2, -5, [[12, 1.6], [13, 1.1], [13.6, 0.3]], 'd'); });
  const pts: Knot[] = [[0, 2.4, 4, 1, 1], [0, 6.6, 4.8, 2, 2.2], [0, 8, 10.4, 2.7, 2.8], [0, 6.4, 16, 2.6, 2.5], [0, 7.6, 20, 1.8, 1.7], [0, 9.6, 20.4, 0.5, 0.5]];
  tail(m, pts, 'b'); m.part('tail', [0, 2.4, 4], () => { m.spine(pts.slice(1).map((p) => [p[0], p[1] - p[4] * 0.45, p[2], p[3] * 0.5, p[4] * 0.62] as Knot), 'l'); for (let i = 0; i < 6; i++) m.sym(() => { const q = along(pts, 0.35 + i * 0.09); tufts(m, [[[q.w * 0.6, q.p[1], q.p[2]], [q.w + 1.4, q.p[1] + 0.8, q.p[2] + 2], 1]], 'b'); }); });
  brawl(m, root, joint, { tail: 0.08 });
});
// タヌキチ: a racoon dog, pot-bellied, the leaf on its brow and a flask in its paw.
const TANUKI = model((m) => {
  const { root, joint } = upright(m, { z: 4.4, k: 1.02, fat: 1.3, chest: 1.1, leg: { k: 1.05, low: 'x', step: 0.8 }, arm: { elbow: [4.8, -0.4, 9], hand: [5.2, -3.6, 10.4], r: 0.95, low: 'x', claw: null } });
  m.ell(0, -3, 7.4, 2.3, 1.2, 2.4, 'w');
  face(m, { at: joint, s: 1.25, len: 2.1, mw: 0.92, mh: 0.88, muz: 'l', ears: 'round', ear: 0.85, inner: 'x', mask: 'x', eye: 'w', look: 1.08, brow: 'l', fangs: 0.6, open: 0.34, wide: 1.08 }, (T, s, both) => { both((k) => tufts(m, [[T(2 * k, -1, 0.2), T(4.2 * k, 0.4, -0.8), 1.05 * s]], 'l')); m.sheet(T(-0.1, -1.6, 3.3), T(1.9, -0.8, 4.8), T(0.4, 0.4, 7), 0.8 * s, 'g'); m.sheet(T(-0.1, -1.6, 3.3), T(-1.7, -0.6, 5), T(0.4, 0.4, 7), 0.8 * s, 'j'); });
  m.part('arm.R', [2.3, -0.2, 11], () => { m.ell(5.2, -5, 9.4, 1.4, 1.3, 1.6, 'e'); m.lathe(5.2, -5, [[10.6, 0.6], [12, 0.5], [12.4, 0.8]], 'e'); });
  tail(m, [[0, 3, 4.6, 1.2, 1.2], [-1, 6.4, 4.4, 2.2, 2.2], [-3.6, 8.6, 7, 2.3, 2.3], [-5.4, 8.4, 10.6, 0.6, 0.6]], 'b', 'x', 0.7, 'x');
  brawl(m, root, joint);
});
// アライマ: a racoon with rolled sleeves over its pool, water flying from its claws.
const RACCOON = model((m) => {
  m.ell(0, -1, 0.5, 7.4, 6.4, 0.6, 'p'); m.ell(0, -3.4, 0.75, 3, 2.2, 0.5, 'w'); m.ell(0, -3.4, 0.95, 2.3, 1.5, 0.5, 'p');
  const { root, joint } = upright(m, { z: 5, k: 0.96, fat: 1.05, chest: 0.98, leg: { low: 'x', step: 0.6 }, arm: { elbow: [4.2, -0.4, 9], hand: [4.4, -3.8, 10], r: 0.86, low: 'x' } });
  face(m, { at: joint, s: 1.2, len: 2.3, mw: 0.82, mh: 0.82, muz: 'w', ears: 'round', ear: 0.9, inner: 'w', mask: 'k', eye: 'y', look: 1.12, brow: 'w', fangs: 0.8, open: 0.3 }, (T, s, both) => { both((k) => tufts(m, [[T(2 * k, -1.2, 0), T(3.8 * k, 0.2, -1), 0.95 * s]], 'w')); });
  m.pair('arm', [2, -0.2, 11.3], () => { for (const [x, y, z, r] of [[5.6, -5.6, 12, 0.6], [6.6, -5, 13.8, 0.45], [4.6, -6.2, 13.2, 0.4]]) m.ell(x, y, z, r, r, r * 1.2, 'p'); });
  tail(m, [[0, 2.6, 5, 1, 1], [-1.4, 6.4, 5.4, 1.7, 1.7], [-4.4, 8, 9, 1.8, 1.8], [-5.4, 7.4, 13, 0.6, 0.6]], 'b', 'k', 0.82, 'k');
  brawl(m, root, joint);
});
// モグラン: a mole bursting from its hill, shovels for hands.
const MOLE = model((m) => {
  m.lathe(0, 0, [[0, 7.6], [1.4, 6.6], [3, 4.8], [4.4, 3.8]], 'n'); for (const [x, y, z, r] of [[-5.4, -3.4, 1.4, 1.5], [5, -4.4, 1.2, 1.3], [5.6, 2.4, 1.6, 1.6], [-4.6, 3.8, 1.6, 1.5], [1.4, -6, 1, 1.1]]) m.rbox(x - r, y - r, 0, x + r, y + r, z + r * 0.7, 0.5, 'n');
  const torso: Knot[] = [[0, 0.8, 2.6, 3.2, 3.2], [0, 0.6, 7, 3.5, 3.4], [0, -0.2, 11, 2.7, 2.6]]; trunk(m, torso);
  const root: V3 = [0, 0, 10], joint: V3 = [0, -0.6, 12];
  face(m, { at: joint, s: 1.22, len: 3, mw: 0.85, mh: 0.85, muz: 'b', nose: 'p', ns: 1.35, ears: 'none', eye: 'y', look: 0.62, open: 0.3, fangs: 0.7 }, (T, s, both) => { both((k) => { m.spine([[...T(0.7 * k, -4.6, 0.9), 0.6 * s, 0.6 * s], [...T(2 * k, -3.6, 1.5), 0.9 * s, 0.8 * s], [...T(2.8 * k, -1.4, 1.6), 0.4 * s, 0.4 * s]], 'x'); m.ell(...T(1.5 * k, -4.55, 1.35), 0.45 * s, 0.35 * s, 0.4 * s, 'y'); }); });
  m.pair('arm', [2.8, -0.4, 8.6], () => { m.spine([[2.4, -0.2, 8.8, 1.5, 1.5], [5, -1.4, 9.2, 1.25, 1.25]], 'b'); m.ell(6.4, -2.4, 10, 2, 1, 1.9, 'p'); for (let i = 0; i < 5; i++) { const a = 0.05 + i * 0.5; horn(m, [[6.4 + Math.cos(a) * 1.4, -2.8, 10 + Math.sin(a) * 1.4], [6.6 + Math.cos(a) * 3.2, -3.6, 10.2 + Math.sin(a) * 3.2], [6.6 + Math.cos(a) * 4.4, -4.6, 10 + Math.sin(a) * 4.4]], 0.62, 'e', 0.25); } });
  brawl(m, root, joint, { lunge: 3 });
});
// ナマケ: a sloth along its branch, hooks for claws, a slow smile.
const SLOTH = model((m) => {
  m.limb(-11, 1.6, 17.4, 1.3, 11, 1.6, 19, 1.1, 'n'); m.limb(6, 1.6, 18.6, 0.7, 9.4, 0.4, 22, 0.45, 'n'); for (const [x, z] of [[10.4, 23], [8.4, 23.6]]) m.sheet([9.2, 0.4, 21.8], [x, 0.2, z], [x + 0.6, 0.4, z - 1.6], 0.7, 'g');
  const torso: Knot[] = [[-5, 1, 9.4, 2, 2], [-2.6, 0.6, 8.6, 2.9, 3], [1.4, 0.2, 9, 2.7, 2.8], [4, -0.6, 10.4, 1.8, 1.8]]; m.spine(torso, 'b');
  for (let i = 0; i < 9; i++) tufts(m, [[[-5 + i, -0.6 + (i % 2), 7.4], [-5.4 + i, -0.8 + (i % 2) * 1.4, 4.2 + (i % 3) * 0.6], 1.2]], i % 3 ? 'b' : 'd');
  const root: V3 = [3.6, -0.4, 10.2], joint: V3 = [4.6, -2, 11.2];
  face(m, { at: joint, s: 1.15, len: 1.3, mw: 1.1, mh: 0.95, muz: 'l', nose: 'x', ns: 1.2, ears: 'none', mask: 'l', eye: 'w', look: 0.9, brow: 'd', open: 0.3 }, (T, s, both) => both((k) => m.spine([[...T(1.1 * k, -3.4, 1.4), 0.4 * s, 0.4 * s], [...T(2.7 * k, -2, 0.7), 0.45 * s, 0.5 * s]], 'd')));
  for (const [n, x, z] of [['arm.R', 4, 11], ['arm.L', 1, 11], ['leg.R', -3, 10.4], ['leg.L', -5, 10.4]] as Array<[string, number, number]>) m.part(n, [x, 1, z], () => { const u = x * 1.35 + (n === 'arm.R' ? 2 : 0), t = 18.2 + u * 0.07; m.spine([[x, 0.6, z, 1.3, 1.3], [(x + u) / 2, -0.4, z + 3.6, 1.05, 1.05], [u, 0.2, t - 0.6, 0.85, 0.85]], 'b'); for (const d of [-0.7, 0, 0.7]) horn(m, [[u + d, -0.2, t], [u + d, 0.4, t + 2], [u + d, 2.8, t + 1.8], [u + d, 3.4, t]], 0.42, 'e', 0.2); });
  motions(m, root, joint, { lunge: 2 });
  const b = m.idle; m.idle = (t) => ({ ...b(t), '*': { ry: 0.05 * sn(t) } });
});
// ユーカリン: a koala astride its trunk, claws in the bark, not amused at being woken.
const KOALA = model((m) => {
  m.spine([[0.4, -3.2, 0, 1.6, 1.6], [0, -3, 5.4, 1.35, 1.35], [0, -2.9, 9, 1.25, 1.25]], 'n'); m.limb(0, -3, 5, 0.7, 5, -4.4, 8, 0.4, 'n'); for (const [x, y, z] of [[6.8, -5, 9.6], [7, -4.2, 7.4], [4.8, -5.4, 9.8]] as V3[]) m.sheet([4.8, -4.4, 8], [x, y, z], [x - 0.4, y, z - 1.5], 0.7, 'g');
  const torso: Knot[] = [[0, 2.8, 4.4, 2.7, 2.6], [0, 2.2, 7.4, 3.2, 3], [0, 1, 11.4, 2.5, 2.4]]; trunk(m, torso, 'w');
  const root: V3 = [0, 0.8, 11], joint: V3 = [0, 0, 13];
  face(m, { at: joint, s: 1.35, len: 0.9, mw: 0.95, mh: 0.95, muz: 'l', nose: 'k', ears: 'round', ear: 1.5, inner: 'w', eye: 'y', look: 0.85, open: 0.28, fangs: 0.6 }, (T, s, both) => { m.spine([[...T(0, -3.7, 1.5), 0.6 * s, 0.6 * s], [...T(0, -4.2, 0.2), 0.95 * s, 0.8 * s]], 'k'); both((k) => tufts(m, [[T(2.6 * k, 0.2, 2.4), T(4.8 * k, 0.4, 1.4), 0.9 * s], [T(2.6 * k, 0.2, 2.8), T(5 * k, 0.4, 3.4), 0.9 * s]], 'w')); });
  arm(m, [2.4, 0.6, 10.4], { elbow: [4, -1.6, 9.2], hand: [2, -4, 10.4], r: 1.05, claw: 'x' }); m.pair('leg', [2.4, 2.4, 4.6], () => { m.spine([[1.8, 2.6, 5, 1.7, 1.9], [4, 0, 5, 1.3, 1.4], [2.2, -3.2, 3.6, 1, 1]], 'b'); for (const d of [-0.6, 0.2, 1]) horn(m, [[2.2, -3.8, 3.6 + d], [0.9, -5, 3.4 + d]], 0.35, 'x'); });
  brawl(m, root, joint, { lunge: 2, swing: 0.5 });
});

// --- toads and the snake ---
const toadHead = (m: Voxels, joint: V3, s: number, o: { eye: string; pout: string }): void => {
  const [, y, z] = joint;
  m.part('head', joint, () => {
    m.spine([[0, y + 1.6 * s, z, 3.6 * s, 2 * s], [0, y - 1 * s, z + 0.6 * s, 4.2 * s, 1.9 * s], [0, y - 3.6 * s, z + 0.4 * s, 3 * s, 1.1 * s]], 'b'); m.spine([[0, y, z - 0.8 * s, 3.4 * s, 0.7 * s], [0, y - 3.4 * s, z - 0.4 * s, 2.5 * s, 0.6 * s]], 'm');
    m.sym(() => { m.ell(2.3 * s, y - 0.8 * s, z + 2.4 * s, 1.5 * s, 1.5 * s, 1.5 * s, 'b'); m.ell(2.5 * s, y - 1.7 * s, z + 2.6 * s, 1.1 * s, 1 * s, 1.1 * s, o.eye); m.ell(2.6 * s, y - 2.5 * s, z + 2.5 * s, 0.75 * s, 0.35 * s, 0.35 * s, 'k', true); m.spine([[1.1 * s, y - 2.4 * s, z + 3.1 * s, 0.4 * s, 0.4 * s], [2.6 * s, y - 2 * s, z + 3.8 * s, 0.6 * s, 0.5 * s], [3.8 * s, y - 0.8 * s, z + 3.6 * s, 0.35 * s, 0.35 * s]], 'd'); m.ell(0.6 * s, y - 4.4 * s, z + 1 * s, 0.25 * s, 0.3 * s, 0.22 * s, 'o'); for (const [a, b, c] of [[0.8, 0.6, 2.4], [1.4, 1.8, 1.8], [3.6, 0.8, 1.2]]) m.ell(a * s, y + b * s, z + c * s, 0.6 * s, 0.6 * s, 0.5 * s, 'd'); });
  });
  m.part('jaw', joint, () => { m.spine([[0, y + 1.2 * s, z - 1.7 * s, 3.6 * s, 1.3 * s], [0, y - 1.4 * s, z - 2.3 * s, 3.8 * s, 1.3 * s], [0, y - 3.4 * s, z - 2 * s, 2.7 * s, 0.8 * s]], o.pout); m.spine([[0, y, z - 1.3 * s, 3 * s, 0.6 * s], [0, y - 3 * s, z - 1.7 * s, 2.2 * s, 0.45 * s]], 'm'); });
};
// ガマグチ: a broad toad low on its haunches, mouth from ear to ear, a tongue ready.
const TOAD = model((m) => {
  const torso: Knot[] = [[0, 5, 3.6, 2.8, 2.6], [0, 2, 5, 4.4, 4], [0, -1.6, 6.4, 3.8, 3.4]]; trunk(m, torso);
  for (const [x, y, z] of [[1.6, 3, 8.4], [-2, 1.6, 8.8], [0, 4.4, 7.2], [2.8, 0.6, 8.6], [-3.2, 3.8, 6.6]] as V3[]) m.ell(x, y, z, 0.8, 0.8, 0.6, 'd');
  const root: V3 = [0, -1, 7], joint: V3 = [0, -2, 8.4]; toadHead(m, joint, 1.12, { eye: 'y', pout: 'l' });
  m.part('jaw', joint, () => m.spine([[0, -4, 6.6, 1, 0.5], [0.6, -7.4, 6, 0.9, 0.45], [2, -9.4, 7.4, 0.8, 0.5], [2.8, -9.6, 9, 0.9, 0.6]], 'r'));
  const web = (x: number, y: number) => { for (const t of [-1.6, -0.5, 0.6, 1.6]) { m.limb(x, y, 0.8, 0.7, x + t * 1.2, y - 2.8 + Math.abs(t) * 0.4, 0.5, 0.45, 'b'); m.ell(x + t * 1.2, y - 2.8 + Math.abs(t) * 0.4, 0.6, 0.6, 0.6, 0.55, 'd'); } };
  m.pair('leg', [3, -1.6, 5], () => { m.spine([[2.8, -1.4, 5.4, 1.4, 1.5], [5, -2, 3.8, 1.1, 1.1], [4.8, -3.6, 1, 0.9, 0.9]], 'b'); web(4.8, -3.8); });
  m.pair('hind', [3.4, 3.6, 4], () => { m.spine([[2.6, 4, 4, 1.7, 1.9], [6, 1.4, 5, 1.7, 1.8]], 'b'); m.spine([[6, 1.4, 5, 1.6, 1.7], [6, 4.4, 1.6, 1, 1]], 'b'); m.spine([[6, 4.4, 1, 0.9, 0.8], [6.6, 1, 0.8, 1, 0.7]], 'b'); web(6.6, 0.6); });
  motions(m, root, joint, { lunge: 8 });
});
// ガマオウ: a golden toad in a wrestler's belt, hands open for the clinch.
const SUMOTOAD = model((m) => {
  const torso: Knot[] = [[0, 1.6, 5.4, 4.6, 4], [0, 1, 8.4, 5.6, 5], [0, 0, 12.4, 4.4, 3.8], [0, -0.6, 14.6, 2.8, 2.6]]; trunk(m, torso);
  m.spine([[-4.9, 1, 6.6, 0.9, 1.2], [0, -4, 6.2, 0.9, 1.2], [4.9, 1, 6.6, 0.9, 1.2], [0, 5.6, 6.8, 0.9, 1.2], [-4.9, 1, 6.6, 0.9, 1.2]], 'w'); m.spine([[0, -4.4, 6.6, 1.3, 0.8], [0, -3.4, 3, 1.1, 0.8]], 'w'); m.ell(0, -5.1, 6.6, 1.2, 0.6, 1.2, 'y');
  for (const x of [-3.4, -1.7, 1.7, 3.4]) m.limb(x, -4 + Math.abs(x) * 0.3, 5.4, 0.45, x, -4.2 + Math.abs(x) * 0.3, 2.8, 0.3, 'r');
  const root: V3 = [0, -0.6, 14], joint: V3 = [0, -1, 15.8]; toadHead(m, joint, 1.08, { eye: 'r', pout: 'l' });
  m.part('head', joint, () => { m.ell(0, 0.8, 18.8, 1.3, 1.6, 1, 'k'); m.ell(0, -0.6, 19.8, 0.7, 1.2, 0.6, 'k'); });
  arm(m, [4, -0.4, 12.6], { elbow: [7.4, -1.4, 10.8], hand: [7.6, -5, 12.4], r: 1.5, claw: null });
  m.pair('leg', [3.2, 1, 5.4], () => { m.spine([[2.8, 1.2, 6, 2.4, 2.6], [6, -1, 4.8, 2.1, 2.2], [6.2, 0.8, 1.6, 1.4, 1.4]], 'b'); for (const t of [-1.6, -0.5, 0.6, 1.6]) { m.limb(6.2, 0, 0.9, 0.9, 6.4 + t * 1.2, -3 + Math.abs(t) * 0.4, 0.6, 0.55, 'b'); m.ell(6.4 + t * 1.2, -3 + Math.abs(t) * 0.4, 0.7, 0.7, 0.7, 0.65, 'd'); } });
  brawl(m, root, joint);
});
// ツチノコ: the snake nobody has caught: thick as a barrel in the middle, head reared, fangs bared.
const SNAKE = model((m) => {
  const pts: Knot[] = [[7.4, 5.6, 3.6, 0.3, 0.3], [5.4, 5, 1.6, 0.8, 0.8], [2.4, 4, 2.4, 2, 2], [-1.6, 2.4, 3.8, 3.7, 3.5], [-1.4, -0.4, 5.6, 3.5, 3.3], [0, -1.4, 9, 1.9, 1.9]];
  const pat = () => m.recolor((x, y, z, c) => { if (c !== 'b') return c; const v = Math.sin((x - y) * 1.05) * Math.sin((x + y + z) * 0.9); return v > 0.5 ? 'x' : v > 0.28 ? 'l' : c; });
  m.part('coil', [0, 2, 2], () => { m.spine(pts, 'b'); belly(m, pts, 'l', 0.3, 0.98, 0.7); pat(); });
  const root: V3 = [0, -1.4, 9], joint: V3 = [0, -2.4, 13.4];
  m.part('neck', root, () => { const n: Knot[] = [[0, -1.4, 9, 1.9, 1.9], [0, -0.8, 11.6, 1.6, 1.6], [0, -2.2, 13.6, 1.5, 1.4]]; m.spine(n, 'b'); belly(m, n, 'l', 0, 1, 0.7); pat(); });
  face(m, { at: joint, s: 1.15, wide: 1.1, tall: 0.75, len: 1.8, mw: 1.25, mh: 0.8, muz: 'b', jaw: 'l', nose: '', ears: 'none', eye: 'y', look: 0.95, open: 0.75, brow: null }, (T, s, both) => { both((k) => { horn(m, [T(0.8 * k, -3.8, -0.3), T(0.85 * k, -4, -1.8), T(0.8 * k, -3.5, -3)], 0.36 * s, 'w', 0.2); m.ell(...T(0.5 * k, -4.9, 0.5), 0.2 * s, 0.25 * s, 0.2 * s, 'o'); m.spine([[...T(0.6 * k, -4.2, 1.7), 0.3 * s, 0.3 * s], [...T(1.6 * k, -3.7, 2.3), 0.4 * s, 0.35 * s], [...T(2.2 * k, -2, 2.1), 0.25 * s, 0.25 * s]], 'x'); }); });
  m.part('jaw', joint, () => { const p: V3 = [0, joint[1] - 3, joint[2] - 2.6]; m.limb(...p, 0.35, 0, p[1] - 3.4, p[2] - 0.8, 0.3, 'r'); m.sym(() => m.limb(0, p[1] - 3.4, p[2] - 0.8, 0.28, 0.9, p[1] - 4.9, p[2] - 0.4, 0.24, 'r')); });
  motions(m, root, joint, { lunge: 7 });
});

export const BEASTS: Record<string, Voxels> = {
  thief: THIEF, leaper: LEAPER, toad: TOAD, bombrat: BOMBRAT, nightrat: NIGHTRAT, sumotoad: SUMOTOAD, snake: SNAKE, rabbit: RABBIT, boar: BOAR,
  armadillo: ARMADILLO, fox: FOX, hedgehog: HEDGEHOG, tanuki: TANUKI, tapir: TAPIR, bear: BEAR, sabertiger: SABERTIGER, snowape: SNOWAPE,
  moonwolf: MOONWOLF, mole: MOLE, sloth: SLOTH, giraffe: GIRAFFE, camel: CAMEL, elephant: ELEPHANT, lion: LION, koala: KOALA, squirrel: SQUIRREL,
  ram: RAM, skunk: SKUNK, kangaroo: KANGAROO, hippo: HIPPO, rhino: RHINO, panda: PANDA, raccoon: RACCOON, stag: STAG, monkey: MONKEY,
  gorilla: GORILLA, cow: COW, pig: PIG, dog: DOG, anteater: ANTEATER, capybara: CAPYBARA, lemur: LEMUR, mammoth: MAMMOTH, moondeer: MOONDEER,
  skywolf: SKYWOLF,
};
