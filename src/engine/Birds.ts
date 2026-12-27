// The birds and the other fliers, built from BirdKit.ts: hunters with hooked beaks and their wings thrown open, waders on
// stilts, singers on a branch, and the great ones out of legend.
import type { Knot, Voxels } from './Voxel';
import { TAU, model, sn } from './NewModels';
import { type V3, along, wings } from './DragonKit';
import { face, quad, tail as brush } from './BeastKit';
import { bird, fan, folded, glare, horn, motions, on, spread, tufts, belly } from './BirdKit';

const perch = (m: Voxels, z: number, y = 0): void => { m.limb(-8, y, z, 1.1, 8.4, y - 0.4, z + 0.5, 0.9, 'n'); m.limb(6, y, z + 0.4, 0.6, 8.6, y - 1.6, z + 3, 0.35, 'n'); m.sheet([8.6, y - 1.6, z + 2.8], [10, y - 2.4, z + 4.6], [7.6, y - 2.2, z + 4.8], 0.7, 'g'); };
const go = { lunge: 6, wing: 0.16 };

// カラスケ: a glossy thief with something bright in its beak.
const CROW = model((m) => { const b = bird(m, { z: 8, k: 1.05, fat: 3, lean: 0.55, head: 1.15, beak: 'hook', bill: 'x', leg: 'x', eye: 'w', brow: 'o', under: 'd', gape: 0.3 });
  tufts(m, [[[0, -4, 9.4], [0.4, -5.6, 6.4], 1.2], [[1.2, -3.8, 9.2], [2, -5, 6.6], 1], [[-1.2, -3.8, 9.2], [-2, -5, 6.6], 1]], 'd');
  spread(m, b.shoulder, { span: 10, rise: 9, n: 8, mat2: 'd', tip: 'o', cover: 'b' }); fan(m, b.rump, { len: 6, wide: 2.6, mat2: 'd', tip: 'o', up: 0 }); m.part('head', b.joint, () => m.ell(...b.T(0, -5.3, -1.7), 0.8, 0.5, 0.8, 'y')); motions(m, b.root, b.joint, go); });
// カザキリ: the hawk, stooping: long blades of wings, a barred breast.
const HAWK = model((m) => { const b = bird(m, { z: 9, k: 1.05, fat: 2.9, len: 4.6, lean: 0.4, head: 1.15, beak: 'hook', bill: 'y', under: 'w', eye: 'y', brow: 'o', claw: 'x', cap: 'd', thigh: 'l' });
  m.recolor((_x, _y, z, c) => (c === 'w' && Math.sin(z * 3.4) > 0.55 ? 'd' : c));
  spread(m, b.shoulder, { span: 12, rise: 10, n: 9, mat2: 'l', tip: 'o', cover: 'd', coverLen: 0.45 }); fan(m, b.rump, { len: 7, wide: 3, tip: 'o', mat2: 'l', up: -0.1 }); motions(m, b.root, b.joint, { lunge: 9, wing: 0.2 }); });
// ハゲタカン: bald and hunched in its ruff, on a bone.
const VULTURE = model((m) => { m.limb(-6, -0.6, 1, 0.9, 6, -0.8, 1.2, 0.9, 'e'); for (const x of [-6.4, 6.4]) for (const y of [-1.3, 0.2]) m.ell(x, y, 1.1, 1.1, 1, 1.1, 'e');
  const b = bird(m, { z: 10, k: 1.1, fat: 3.4, lean: 0.75, neck: [[0, -5.2, 14], [0, -7, 14.6]], neckR: [1.7, 1.3], neckMat: 'p', head: 1, skull: 'p', floor: 1.8, beak: 'hook', bill: 'e', bw: 1, bl: 1.1, eye: 'y', brow: 'p', under: 'd', leg: 'e', hip: 8 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; horn(m, [[Math.cos(a) * 1.6, -3.4, 13 + Math.sin(a) * 1.4], [Math.cos(a) * 3, -4.2, 12.6 + Math.sin(a) * 2.6], [Math.cos(a) * 3.8, -3.4, 12 + Math.sin(a) * 3.4]], 1.05, 'w', 0.3); }
  spread(m, b.shoulder, { span: 11, rise: 6.5, n: 8, mat2: 'd', tip: 'o', cover: 'b', drop: 4 }); fan(m, b.rump, { len: 5, wide: 2.6, mat: 'd', tip: 'o' }); motions(m, b.root, b.joint, go); });
// ホウホウ: the owl: two great discs of a face, ears up, wings hushed and wide.
const OWL = model((m) => { const b = bird(m, { z: 8, k: 1.1, fat: 3.6, len: 4, lean: 1.05, head: 1.4, beak: 'none', eye: 'y', look: 0.1, brow: null, under: 'l', leg: 'y', legR: 0.8, hip: 3.6 });
  m.recolor((x, _y, z, c) => (c === 'l' && Math.sin(z * 2.4 + Math.abs(Math.sin(x * 2.2)) * 2) > 0.72 ? 'd' : c));
  m.part('head', b.joint, () => { m.sym(() => { const e = b.T(1.35, -2.3, 1.1); m.ell(e[0], e[1] + 0.5, e[2], 2.3, 1.2, 2.4, 'l'); m.ell(e[0], e[1], e[2], 1.5, 1, 1.5, 'y'); m.ell(e[0] - 0.1, e[1] - 0.75, e[2], 0.75, 0.45, 0.85, 'k'); m.spine([[...b.T(0.2, -3, 1.6), 0.5, 0.4], [...b.T(1.6, -2.8, 2.9), 0.7, 0.5], [...b.T(3, -0.8, 4.8), 0.3, 0.3]], 'd'); }); horn(m, [b.T(0, -2.8, 0.7), b.T(0, -3.9, 0), b.T(0, -3.7, -1.1)], 0.85, 'x'); });
  spread(m, b.shoulder, { span: 10.5, rise: 7.5, n: 7, mat2: 'd', tip: 'd', cover: 'b', drop: 4 }); fan(m, b.rump, { len: 4, wide: 2.6, tip: 'd' }); motions(m, b.root, b.joint, go); });
// カモメン: a gull hanging on the wind.
const GULL = model((m) => { const b = bird(m, { z: 9.6, k: 1, fat: 2.6, len: 4.8, lean: 0.25, head: 1.15, beak: 'hook', bill: 'y', leg: 'y', web: true, eye: 'y', brow: 't', under: 'w', gape: 0.5, hip: 7.4 });
  spread(m, b.shoulder, { span: 14, rise: 6, n: 9, mat: 'w', mat2: 't', tip: 'k', cover: 't', coverLen: 0.6, drop: 1 }); fan(m, b.rump, { len: 4.6, wide: 2.2, mat: 'w', up: 0 }); motions(m, b.root, b.joint, { lunge: 9, wing: 0.22 }); });
// ノドブクロ: the frigate bird, its throat blown up like a balloon.
const FRIGATE = model((m) => { m.lathe(0, 1, [[0, 5.4], [1.6, 4.4], [2.6, 2.6]], 'n'); const b = bird(m, { z: 9, k: 1, fat: 2.7, len: 4.4, lean: 0.75, head: 1.1, floor: 2.6, beak: 'hook', bill: 'e', bl: 1.35, eye: 'w', brow: 'o', leg: 'x', pitch: -0.25, hip: 6, under: 'd' });
  m.part('jaw', b.joint, () => { const [, y, z] = b.joint; m.ell(0, y - 3, z - 3.6, 3.6, 3.3, 3.8, 'p'); m.ell(1.3, y - 5.6, z - 2, 0.8, 0.5, 0.9, 'w'); });
  spread(m, b.shoulder, { span: 13, rise: 11, n: 8, mat2: 'd', tip: 'o', cover: 'l', coverLen: 0.35 }); fan(m, b.rump, { len: 7, wide: 2, mat2: 'd', n: 4 }); motions(m, b.root, b.joint, go); });
// --- on the ground ---
// ガアガア: a drake with a temper.
const DUCK = model((m) => { const b = bird(m, { z: 6.6, k: 1.05, fat: 3.4, len: 4.6, lean: 0.35, neck: [[0, -4.4, 10.4], [0, -4.8, 12.6]], neckR: [1.7, 1.4], neckMat: 'p', head: 1.1, skull: 'p', beak: 'duck', leg: 'f', web: true, eye: 'w', brow: 'o', under: 'l', gape: 0.45, legR: 0.8 });
  m.part('neck', b.root, () => m.spine([[-1.5, -4.2, 9.6, 0.5, 0.5], [0, -5.9, 9.2, 0.5, 0.5], [1.5, -4.2, 9.6, 0.5, 0.5]], 'w'));
  spread(m, b.shoulder, { span: 8, rise: 7, n: 6, mat2: 't', tip: 't', cover: 'b' }); fan(m, b.rump, { len: 4, wide: 2.2, up: 0.9 }); motions(m, b.root, b.joint, go); });
// チュンスケ: a street sparrow, puffed up for a fight.
const SPARROW = model((m) => { const b = bird(m, { z: 5.4, k: 0.95, fat: 3.3, len: 3.7, lean: 0.5, head: 1.25, cap: 'd', face: 'w', beak: 'cone', bill: 'x', eye: 'w', leg: 'n', brow: 'o', under: 'w', bl: 0.95, gape: 0.4 });
  m.part('head', b.joint, () => { m.sym(() => m.ell(...b.T(2, -1.5, 0.2), 0.8, 0.8, 0.8, 'k')); m.ell(...b.T(0, -2.4, -0.7), 1.1, 0.9, 0.9, 'k'); });
  spread(m, b.shoulder, { span: 7.6, rise: 6.4, n: 6, mat2: 'd', tip: 'o', cover: 'd', drop: 1 }); fan(m, b.rump, { len: 5, wide: 2, mat2: 'd', up: 0.6 }); motions(m, b.root, b.joint, go); });
// ハトマメ: chest out, neck shimmering green.
const PIGEON = model((m) => { const b = bird(m, { z: 7, k: 1, fat: 3.2, len: 4.4, lean: 0.45, neck: [[0, -4.2, 11], [0, -4.6, 12.6]], neckR: [2, 1.5], neckMat: 'p', head: 1, beak: 'cone', bill: 'x', eye: 'f', leg: 'r', brow: 'd', under: 'l', gape: 0.3 });
  m.part('neck', b.root, () => m.recolor((_x, _y, z, c) => (c === 'p' && Math.sin(z * 2.6) > 0.5 ? 'q' : c)));
  spread(m, b.shoulder, { span: 9.6, rise: 7, n: 7, mat2: 'l', tip: 'o', cover: 'b' }); m.pair('wing', b.shoulder, () => m.recolor((x, _y, z, c) => { const d = Math.hypot(x - b.shoulder[0], z - b.shoulder[2]); return c !== 'o' && ((d > 5 && d < 5.8) || (d > 7 && d < 7.7)) ? 'x' : c; }));
  fan(m, b.rump, { len: 5.4, wide: 2.6, tip: 'x', up: 0 }); motions(m, b.root, b.joint, go); });
// ピヨコ is left in its shell. トキノコエ: the cock: a comb like a flame, a fountain of a tail, spurs.
const ROOSTER = model((m) => { const b = bird(m, { z: 8.6, k: 1.05, fat: 3.2, len: 4.4, lean: 0.55, neck: [[0, -4.4, 13], [0, -4.6, 15.4]], neckR: [2, 1.4], neckMat: 'y', head: 1.05, skull: 'b', beak: 'cone', bill: 'e', eye: 'y', leg: 'y', brow: 'd', under: 'd', gape: 0.55, pitch: -0.15, legR: 0.7 });
  m.part('neck', b.root, () => { for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; horn(m, [[Math.cos(a) * 1.1, -4 + Math.sin(a), 14.4], [Math.cos(a) * 2.2, -3.8 + Math.sin(a) * 2, 12], [Math.cos(a) * 3, -3.4 + Math.sin(a) * 2.8, 9.8]], 1, i % 2 ? 'y' : 'f', 0.25); } });
  m.part('head', b.joint, () => { for (const [y, l] of [[-2.2, 1.9], [-1, 2.6], [0.3, 2.4], [1.4, 1.7]]) horn(m, [b.T(0, y, 2.4), b.T(0, y + 0.3, 3 + l)], 0.85, 'r', 0.3); m.sym(() => m.spine([[...b.T(0.4, -2.9, -0.6), 0.5, 0.5], [...b.T(0.6, -3, -2.4), 0.7, 0.8]], 'r')); });
  spread(m, b.shoulder, { span: 8, rise: 7, n: 6, mat2: 'd', tip: 'p', cover: 'b' });
  m.part('tail', b.rump, () => { for (let i = 0; i < 9; i++) { const a = -0.6 + (i % 3) * 0.6, h = 4 + Math.floor(i / 3) * 2.6; m.spine([[a, b.rump[1] - 0.6, b.rump[2] + 1, 0.8, 0.8], [a * 2, b.rump[1] + 3, b.rump[2] + h * 1.1, 0.95, 0.95], [a * 3.4, b.rump[1] + 6.4, b.rump[2] + h * 0.9, 0.8, 0.8], [a * 4, b.rump[1] + 7.4, b.rump[2] + h * 0.9 - 4, 0.25, 0.25]], i % 2 ? 'p' : 'x'); } });
  motions(m, b.root, b.joint, go); });
// キウイン: a ball of hair with a needle for a beak.
const KIWI = model((m) => { const b = bird(m, { z: 6.6, k: 1, fat: 4, len: 4.4, lean: 0.15, neck: [[0, -5, 8.2]], neckR: [2.4, 1.8], head: 1, beak: 'long', bill: 'e', bl: 1.15, bw: 1.1, pitch: 0.3, eye: 'w', leg: 'e', legR: 0.9, under: null, thigh: 'd', gape: 0.12 });
  for (let i = 0; i < 46; i++) { const u = i / 46, a = i * 2.4, z = 9.4 - u * 6.4, r = Math.sqrt(Math.max(0.1, 1 - ((z - 6.6) / 4.4) ** 2)), x = Math.cos(a) * 3.4 * r, y = 0.4 + Math.sin(a) * 4 * r; if (y < -4) continue; horn(m, [[x, y, z], [x * 1.25, y * 1.1 + 1.2, z - 1.2], [x * 1.3, y * 1.12 + 2.2, z - 2.6]], 0.8, i % 3 ? 'b' : 'd', 0.25); }
  m.part('head', b.joint, () => m.sym(() => { for (const z of [-0.2, 0.5]) m.limb(...b.T(1, -2.6, z), 0.15, ...b.T(3, -3.4, z * 2.4), 0.1, 'x'); })); motions(m, b.root, b.joint, { lunge: 7 }); });
// ダチョーン: all neck and thigh, one foot up to kick.
const OSTRICH = model((m) => { const b = bird(m, { z: 12, k: 1, fat: 3.7, len: 4, lean: 0.2, neck: [[0, -5, 15], [0, -5.4, 19], [0, -5.8, 22]], neckR: [1.4, 0.95], neckMat: 'p', head: 0.95, skull: 'p', beak: 'duck', bill: 'f', bw: 0.8, bl: 0.85, eye: 'w', look: 1.25, brow: 'b', leg: 'p', legR: 0.95, thigh: 'p', stand: 'one', under: null, gape: 0.4, claw: 'x' });
  m.part('neck', b.root, () => { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; m.ell(Math.cos(a) * 1.4, -4.4, 14 + Math.sin(a) * 1.4, 0.95, 0.9, 0.95, 'w'); } }); m.part('head', b.joint, () => tufts(m, [[b.T(0, 0, 2.8), b.T(0.4, 1.6, 5), 0.5], [b.T(0.5, 0, 2.7), b.T(1.6, 1.4, 4.4), 0.45], [b.T(-0.5, 0, 2.7), b.T(-1, 1.6, 4.6), 0.45]], 'x'));
  spread(m, b.shoulder, { span: 8, rise: 5, n: 6, mat2: 'd', tip: 'w', cover: 'b', notch: 0.55 }); fan(m, b.rump, { len: 4.6, wide: 3, mat: 'w', up: 0.8, mat2: 't' }); motions(m, b.root, b.joint, { lunge: 7 }); });
// ドードン: stout, slow, a hook of a beak.
const DODO = model((m) => { const b = bird(m, { z: 7.6, k: 1.15, fat: 3.8, len: 4.2, lean: 0.55, neck: [[0, -4.6, 12.6], [0, -5, 14]], neckR: [2.2, 1.7], head: 1.3, beak: 'pouch', bl: 0.62, bw: 1.15, bill: 'p', face: 'l', eye: 'w', leg: 'y', legR: 1, under: 'l', gape: 0.35 });
  m.part('head', b.joint, () => m.spine([[...b.T(0, -7, 0.6), 0.9, 0.9], [...b.T(0, -7.8, -0.4), 0.7, 1], [...b.T(0, -7.7, -2), 0.3, 0.3]], 'x')); folded(m, b.shoulder, { len: 4.6, deep: 2.6, n: 4, tip: 'w', mat2: 'd' });
  m.part('tail', b.rump, () => tufts(m, [[b.rump, [0, b.rump[1] + 3, b.rump[2] + 4], 1.2], [b.rump, [1.6, b.rump[1] + 3.4, b.rump[2] + 2.6], 1.1], [b.rump, [-1.6, b.rump[1] + 3.4, b.rump[2] + 2.6], 1.1]], 'w', 1)); motions(m, b.root, b.joint, { lunge: 6, wing: 0.3 }); });
const flipper = (m: Voxels, s: V3, l: number, mat: string): void => m.pair('wing', s, () => { m.spine([[...s, 1.2, 1], [s[0] + l * 0.45, s[1] - 0.3, s[2] - l * 0.2, 1, 1.4], [s[0] + l * 0.9, s[1] - 0.6, s[2] - l * 0.75, 0.55, 0.9], [s[0] + l, s[1] - 0.6, s[2] - l, 0.25, 0.3]], mat); });
// ペンタン: a penguin squared up, flippers out like fists.
const PENGUIN = model((m) => { const b = bird(m, { z: 7.4, k: 1.15, fat: 3.5, len: 5, lean: 1.3, head: 1.3, beak: 'cone', bill: 'p', bl: 1.05, eye: 'w', brow: 'y', leg: 'p', web: true, legR: 1, hip: 2.2, under: 'w', gape: 0.35, cheek: 'q' });
  m.part('head', b.joint, () => m.sym(() => tufts(m, [[b.T(1.2, -2.2, 2.8), b.T(3.6, 0.4, 4.4), 0.55], [b.T(1.6, -1.8, 2.5), b.T(4, 0.8, 3), 0.5]], 'y'))); flipper(m, [b.shoulder[0] + 0.3, b.shoulder[1], b.shoulder[2]], 6.6, 'b'); motions(m, b.root, b.joint, { lunge: 7, wing: 0.25 }); });
// ニジバシ: a puffin with a beak full of fish.
const PUFFIN = model((m) => { const b = bird(m, { z: 7, k: 1.05, fat: 3.2, len: 4.6, lean: 1.15, head: 1.35, beak: 'toucan', bill: 'p', bl: 0.66, bw: 0.85, face: 'w', eye: 'w', brow: 'k', leg: 'p', web: true, legR: 0.9, hip: 2.8, under: 'w', look: 0.85 });
  m.part('head', b.joint, () => { m.recolor((_x, y, _z, c) => (c === 'p' && y > b.joint[1] - 3.7 ? 'q' : c === 'p' && y > b.joint[1] - 4.3 ? 'y' : c)); }); m.part('jaw', b.joint, () => { for (const s of [1, -1]) for (const y of [-3.4, -4.6]) m.spine([[...b.T(0, y, -0.5), 0.35, 0.4], [...b.T(1.5 * s, y, -1), 0.4, 0.55], [...b.T(2 * s, y - 0.2, -2.6), 0.3, 0.45], [...b.T(2.5 * s, y - 0.2, -3.2), 0.5, 0.15]], 't'); });
  spread(m, b.shoulder, { span: 7, rise: 4.4, n: 5, mat2: 'q', tip: 'q', drop: 1.6 }); fan(m, b.rump, { len: 3, wide: 1.8 }); motions(m, b.root, b.joint, { lunge: 6 }); });
// --- waders ---
const FLAMINGO = model((m) => { const b = bird(m, { z: 13, k: 0.95, fat: 2.9, len: 4.2, lean: 0.3, neck: [[0, -5.6, 15.4], [0, -7, 18.4], [0, -5, 21], [0, -4.4, 23], [0, -5.6, 24]], neckR: [1.4, 0.85], head: 0.85, beak: 'bent', bill: 'l', eye: 'y', brow: 'd', leg: 'd', legR: 0.55, stand: 'one', web: true, claw: 'd' });
  m.part('head', b.joint, () => m.ell(...b.T(0, -5, -2), 0.7, 0.6, 0.9, 'k')); spread(m, b.shoulder, { span: 9.6, rise: 8, n: 7, mat2: 'l', tip: 'k', cover: 'd' }); fan(m, b.rump, { len: 4, wide: 2, tip: 'd' }); motions(m, b.root, b.joint, go); });
const HERON = model((m) => { const b = bird(m, { z: 13, k: 0.95, fat: 2.7, len: 4.4, lean: 0.4, neck: [[0, -5.2, 16.4], [0, -4.2, 19], [0, -5, 21.6]], neckR: [1.3, 0.9], head: 0.95, beak: 'long', bill: 'y', bl: 1, eye: 'y', cap: 'x', brow: null, leg: 'y', legR: 0.55, stand: 'one', under: 'w', gape: 0.2 });
  m.part('head', b.joint, () => tufts(m, [[b.T(0.3, 0.8, 2.6), b.T(0.6, 6, 1.6), 0.5], [b.T(-0.3, 0.8, 2.6), b.T(-0.4, 5.4, 0.4), 0.5]], 'x')); m.part('neck', b.root, () => tufts(m, [[[0, -5, 15.6], [0.4, -6.4, 11], 0.8], [[0.8, -4.8, 15.4], [1.4, -5.8, 11.8], 0.7], [[-0.8, -4.8, 15.4], [-1, -5.8, 11.4], 0.7]], 'l'));
  spread(m, b.shoulder, { span: 11, rise: 8, n: 8, mat: 't', mat2: 'b', tip: 'i', cover: 'b' }); fan(m, b.rump, { len: 3.6, wide: 2, tip: 't' }); motions(m, b.root, b.joint, { lunge: 8 }); });
// オオブクロ: the pelican, its bag open.
const PELICAN = model((m) => { const b = bird(m, { z: 8, k: 1.05, fat: 3.5, len: 4.4, lean: 0.5, neck: [[0, -5, 12.6], [0, -4.2, 15.6]], neckR: [1.9, 1.4], head: 1.15, beak: 'pouch', bill: 'p', bw: 1.15, eye: 'w', brow: 'i', leg: 'p', web: true, legR: 0.85, gape: 0.55, under: 'w' });
  spread(m, b.shoulder, { span: 11, rise: 8, n: 8, mat2: 't', tip: 'x', cover: 'b' }); fan(m, b.rump, { len: 3.6, wide: 2.4 }); motions(m, b.root, b.joint, { lunge: 6 }); });
// ハクチョウン: a swan reared on its lake, wings like sails.
const SWAN = model((m) => { m.ell(0, 0, 0.5, 8.6, 8, 0.6, 'p'); m.recolor((_x, _y, _z, c) => (c === 'p' ? 'i' : c)); m.ell(0, -0.4, 0.8, 5, 6, 0.6, 'w');
  const b = bird(m, { z: 4.6, k: 1.1, fat: 3.6, len: 5, lean: 0.25, neck: [[0, -6.6, 8.4], [0, -5, 12.4], [0, -4.4, 16], [0, -5.6, 18]], neckR: [1.9, 1.05], head: 1, beak: 'duck', bill: 'p', bw: 0.75, bl: 0.95, eye: 'k', look: 0.9, brow: 'k', under: 'w', hip: 0, gape: 0.4 });
  m.part('head', b.joint, () => m.sym(() => m.ell(...b.T(0.8, -2.8, 1), 0.7, 0.8, 0.6, 'k'))); spread(m, b.shoulder, { span: 9.4, rise: 11, n: 9, mat: 'w', mat2: 't', cover: 'w', coverLen: 0.6, drop: 0 }); fan(m, b.rump, { len: 4, wide: 2.4, up: 0.8 }); motions(m, b.root, b.joint, { pool: true, wing: 0.14 }); });
// --- on a branch ---
const KINGFISHER = model((m) => { perch(m, 2); const b = bird(m, { z: 8, k: 0.95, fat: 2.9, len: 3.8, lean: 0.75, head: 1.45, floor: 3, beak: 'long', bill: 'x', bl: 0.95, bw: 1.15, eye: 'w', brow: 'd', under: 'p', cheek: 'w', leg: 'r', hip: 5 });
  m.part('head', b.joint, () => { tufts(m, [[b.T(0, 0.4, 3), b.T(0, 3.4, 4.8), 0.9], [b.T(0, 1.2, 2.2), b.T(0, 4, 3), 0.8]], 'd'); m.sym(() => m.ell(...b.T(2, -0.8, 0), 0.8, 1, 0.6, 'p')); });
  spread(m, b.shoulder, { span: 7.6, rise: 7.4, n: 6, mat2: 'd', tip: 'd', cover: 'b' }); fan(m, b.rump, { len: 3, wide: 1.4, up: -0.6, mat: 'd' }); motions(m, b.root, b.joint, { lunge: 7 }); });
const TOUCAN = model((m) => { perch(m, 2); const b = bird(m, { z: 9, k: 1, fat: 3, len: 4.2, lean: 0.8, head: 1.3, floor: 3, beak: 'toucan', bill: 'p', eye: 'w', ring: 'p', face: 'w', brow: 'k', leg: 'i', hip: 5.6, under: 'w', look: 0.95 });
  m.part('head', b.joint, () => m.recolor((_x, y, z, c) => (c === 'p' && y < b.joint[1] - 8.6 ? 'k' : c === 'p' && y < b.joint[1] - 3 && z < b.joint[2] + 0.7 ? 'r' : c))); spread(m, b.shoulder, { span: 8, rise: 7, n: 6, mat2: 'd', tip: 'o', cover: 'b' }); fan(m, b.rump, { len: 5, wide: 1.8, up: -0.8, tip: 'r' }); motions(m, b.root, b.joint, { lunge: 5 }); });
const PARROT = model((m) => { perch(m, 2.4); const b = bird(m, { z: 9.4, k: 1, fat: 2.9, len: 4.2, lean: 0.95, head: 1.35, floor: 3.4, beak: 'hook', bill: 'e', bw: 1.25, bl: 0.95, face: 'w', eye: 'y', brow: 'd', leg: 'i', hip: 6, under: 'y', gape: 0.5 });
  m.part('head', b.joint, () => tufts(m, [[b.T(0, -0.8, 3), b.T(0, 0.4, 6.6), 0.9], [b.T(0, 0.2, 2.8), b.T(0, 2.4, 5.8), 0.85], [b.T(0, 1, 2), b.T(0, 3.6, 4), 0.8]], 'p')); spread(m, b.shoulder, { span: 9.4, rise: 8.4, n: 8, mat: 'q', mat2: 'b', tip: 'q', cover: 'p', coverLen: 0.42 });
  m.part('tail', b.rump, () => { for (const x of [-0.9, 0, 0.9]) m.spine([[x, b.rump[1] - 0.6, b.rump[2] + 0.6, 0.8, 0.7], [x * 1.4, b.rump[1] + 2, b.rump[2] - 3.4, 0.8, 0.6], [x * 2, b.rump[1] + 3, Math.max(0.6, b.rump[2] - 7), 0.3, 0.3]], x ? 'q' : 'p'); }); motions(m, b.root, b.joint, { lunge: 5 }); });
// コツコツ: braced on its stump, beak like a chisel.
const WOODPECKER = model((m) => { m.lathe(0, 0.4, [[0, 5], [1, 4], [5, 3.7]], 'n'); m.recolor((x, y, z, c) => (c === 'n' && Math.sin(Math.atan2(y - 0.4, x) * 11 + Math.sin(z)) > 0.75 ? 'x' : c)); m.lathe(0, 0.4, [[5, 3.6], [5.5, 3.3]], 'e'); m.lathe(0, 0.4, [[5.4, 1.9], [5.7, 1.8]], 'n');
  const b = bird(m, { z: 12, k: 1, fat: 2.8, len: 4.4, lean: 0.95, head: 1.25, beak: 'long', bill: 'e', bl: 0.72, bw: 1.35, face: 'w', eye: 'y', brow: 'k', leg: 'i', hip: 9.6, floor: 5.4, under: 'w', gape: 0.2 });
  m.part('head', b.joint, () => tufts(m, [[b.T(0, -1.8, 2.8), b.T(0, -0.6, 5.6), 1], [b.T(0, -0.6, 3), b.T(0, 2, 6.2), 1.1], [b.T(0, 0.6, 2.4), b.T(0, 3.8, 5), 1]], 'r')); spread(m, b.shoulder, { span: 8.6, rise: 7.4, n: 7, mat2: 'w', tip: 'o', cover: 'b' }); fan(m, b.rump, { len: 5, wide: 1.8, up: -0.6, tip: 'o' }); motions(m, b.root, b.joint, { lunge: 6 }); });
// ハチドリン: hung in the air at its flower, wings a blur.
const HUMMINGBIRD = model((m) => { m.spine([[4, -9.6, 0, 0.5, 0.5], [3, -9.8, 6, 0.45, 0.45], [0, -10.6, 9.4, 0.45, 0.45]], 'g'); m.sheet([3.4, -9.7, 3], [7, -10, 5.4], [5.4, -9.8, 2.6], 0.6, 'g'); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; m.ell(Math.cos(a) * 1.7, -10.4, 9.8 + Math.sin(a) * 1.7, 1.1, 0.9, 1.1, 'p'); } m.ell(0, -10, 9.8, 0.9, 0.9, 0.9, 'y');
  const b = bird(m, { z: 11.4, k: 0.85, fat: 2.4, len: 4, lean: 0.85, head: 1.1, beak: 'long', bill: 'x', bl: 0.8, bw: 0.7, pitch: 0.35, eye: 'w', look: 1.1, brow: 'd', under: 'w', hip: 0 }); m.part('head', b.joint, () => m.ell(...b.T(0, -1.7, -0.8), 1.3, 1.1, 0.9, 'p'));
  spread(m, b.shoulder, { span: 9, rise: 9, n: 7, mat2: 'l', tip: 'l', cover: 'b', coverLen: 0.36 }); fan(m, b.rump, { len: 4.6, wide: 2.4, up: -0.7, tip: 'd' }); motions(m, b.root, b.joint, { lunge: 3, hover: 1.4, wing: 0.5, beat: 3 }); });

// --- bats and the glider ---
const bat = (m: Voxels, o: { blood?: boolean }): void => {
  const z = 11, root: V3 = [0, -0.6, z + 2], joint: V3 = [0, -1.6, z + 3.6];
  m.spine([[0, 1.4, z - 3, 1.5, 1.4], [0, 0.6, z - 0.6, 2.4, 2.2], [0, -0.6, z + 2, 2.1, 2]], 'b'); belly(m, [[0, 1.4, z - 3, 1.5, 1.4], [0, 0.6, z - 0.6, 2.4, 2.2], [0, -0.6, z + 2, 2.1, 2]], 'l');
  m.sym(() => tufts(m, [[[0.8, -2, z + 2.4], [1.6, -3, z - 0.4], 1.1], [[1.8, -1.2, z + 2.6], [3, -1.6, z + 0.6], 1]], o.blood ? 'd' : 'l'));
  face(m, { at: joint, s: 1.2, len: 0.9, mw: 1, mh: 0.95, muz: 'b', nose: o.blood ? 'o' : 'p', ears: 'point', ear: o.blood ? 1.9 : 2.2, inner: o.blood ? 'o' : 'l', eye: o.blood ? 'y' : 'r', open: 0.55, fangs: o.blood ? 1.6 : 1 });
  wings(m, { root: [1.8, 0, z + 2.2], elbow: [5.6, 1, z + 5], wrist: [9.4, 0.8, z + 8.4], tips: [[16.4, 1.6, z + 7], [14.6, 2, z + 0.6], [10, 2, z - 2.6]], body: [1.4, 1.4, z - 2], r: 0.7, bone: 'd', skin: o.blood ? 'x' : 'd' });
  m.pair('leg', [0.9, 1.2, z - 3], () => { m.limb(0.9, 1.2, z - 3, 0.6, 1.2, 0.8, z - 5.4, 0.45, 'd'); for (const t of [-0.5, 0, 0.5]) horn(m, [[1.2 + t, 0.7, z - 5.4], [1.3 + t * 1.4, -0.4, z - 6.6]], 0.32, 'e'); });
  motions(m, root, joint, { hover: 1.2, wing: 0.35, lunge: 9 });
};
const BAT = model((m) => bat(m, {}));
const VAMPBAT = model((m) => bat(m, { blood: true }));
// ムササビン: mid-glide, its skin stretched from wrist to ankle.
const FLYSQUIRREL = model((m) => {
  const pts: Knot[] = [[0, 5, 8.6, 2, 1.7], [0, 0.6, 9.4, 2.7, 2.1], [0, -4, 11, 2.2, 1.9]]; m.spine(pts, 'b'); belly(m, pts, 'w'); const root: V3 = [0, -4, 11], joint: V3 = [0, -5, 12];
  face(m, { at: joint, s: 1.2, len: 1.6, mw: 0.95, mh: 0.9, muz: 'w', nose: 'p', ears: 'round', ear: 0.9, eye: 'w', look: 1.25, open: 0.35 }, (T, s) => { for (const x of [0.25, -0.25]) m.limb(...T(x, -4, -0.4), 0.27 * s, ...T(x, -4, -1.4), 0.22 * s, 'w'); });
  m.pair('wing', [2, 0, 9.6], () => { const w: V3 = [11.6, -5.4, 14], a: V3 = [9.6, 6.4, 7.4]; m.sheet([1.6, -3.6, 10.8], w, [8.4, 0.6, 9.6], 0.8, 'l'); m.sheet([1.6, -3.6, 10.8], [8.4, 0.6, 9.6], [1.6, 4.6, 8.6], 0.8, 'l'); m.sheet([8.4, 0.6, 9.6], a, [1.6, 4.6, 8.6], 0.8, 'l'); m.limb(1.6, -3.8, 11, 1.1, ...w, 0.8, 'b'); m.limb(1.4, 4.8, 8.8, 1.2, ...a, 0.8, 'b'); for (const q of [w, a]) for (const t of [-0.6, 0, 0.6]) horn(m, [q, [q[0] + 1.6, q[1] + t * 1.8, q[2] + 0.4 + t]], 0.4, 'e'); });
  brush(m, [[0, 5.6, 8.8, 1.1, 1], [0, 9, 9.6, 2, 1.4], [0, 13, 12, 2.1, 1.4], [0, 15.4, 14, 0.6, 0.5]], 'b', 'd', 0.7); motions(m, root, joint, { hover: 1, wing: 0.14, lunge: 9 }); });

// --- moths and butterflies ---
const moth = (m: Voxels, o: { up: V3[]; low: V3[]; paint: (x: number, z: number, c: string) => string; fat?: number; eye: string; plume?: boolean; fur?: string; legs?: string }): void => {
  const z = 11, f = o.fat ?? 1, root: V3 = [0, -1, z + 2], joint: V3 = [0, -2, z + 3.4];
  m.spine([[0, 2.4, z - 5.4, 0.5, 0.5], [0, 2, z - 3, 1.3 * f, 1.3 * f], [0, 0.6, z, 1.7 * f, 1.7 * f], [0, -0.6, z + 2.4, 1.6 * f, 1.6 * f]], 'd'); m.recolor((_x, _y, q, c) => (c === 'd' && q < z && Math.sin(q * 2.6) > 0.3 ? 'l' : c));
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; horn(m, [[Math.cos(a) * 0.9, -0.6 + Math.sin(a) * 0.8, z + 3], [Math.cos(a) * 2.2 * f, -0.4 + Math.sin(a) * 1.9 * f, z + 1.8], [Math.cos(a) * 2.6 * f, 0, z + 0.2]], 1, o.fur ?? 'l', 0.3); }
  m.part('head', joint, () => { m.ell(0, -2.6, z + 4, 1.7, 1.5, 1.5, 'd'); glare(m, 1.2, -3.3, z + 4.3, 0.95, o.eye, null, 0.5); m.sym(() => { const t: V3[] = [[0.6, -3, z + 5.2], [2.2, -4, z + 8], [4.4, -4.2, z + 9.8]]; horn(m, t, 0.4, 'x'); if (o.plume) for (let i = 1; i < 6; i++) { const p = on(t, i / 5.5); for (const s of [1, -1]) m.limb(...p, 0.28, p[0] + s * 1, p[1], p[2] + 0.9, 0.15, 'x'); } else m.ell(4.5, -4.2, z + 9.9, 0.5, 0.5, 0.6, 'x'); }); m.spine([[0, -3.8, z + 3.4, 0.24, 0.24], [0, -5, z + 2.2, 0.24, 0.24], [0, -4.6, z + 1.2, 0.24, 0.24]], 'x'); });
  m.pair('wing', [1.2, 0.4, z + 1.6], () => { const c: V3 = [1, 0.4, z + 1.8], d: V3 = [1, 0.8, z + 0.4]; for (const [q, p, y] of [[d, o.low, 0.5], [c, o.up, 0]] as Array<[V3, V3[], number]>) for (let i = 0; i < p.length - 1; i++) m.sheet([q[0], q[1] + y, q[2]], [p[i][0], p[i][1] + y, z + p[i][2]], [p[i + 1][0], p[i + 1][1] + y, z + p[i + 1][2]], 0.8, 'b'); m.recolor((x, _y, q, c2) => (c2 === 'b' ? o.paint(Math.abs(x), q - z, c2) : c2)); });
  m.sym(() => { for (const y of [-1.2, -0.2, 0.8]) { m.limb(1, y, z + 0.6, 0.35, 2.8, y - 1.6, z - 1.6, 0.28, o.legs ?? 'x'); m.limb(2.8, y - 1.6, z - 1.6, 0.28, 2, y - 1.8, z - 4, 0.18, o.legs ?? 'x'); } });
  motions(m, root, joint, { hover: 1.4, wing: 0.3, lunge: 6 });
};
const ring = (x: number, z: number, a: number, b: number, r: number, mats: string[]): string | null => { const d = Math.hypot(x - a, z - b); for (let i = 0; i < mats.length; i++) if (d < (r * (i + 1)) / mats.length) return mats[i]; return null; };
// ヨルガ: the night moth: owls' eyes on its wings.
const MOTH = model((m) => moth(m, { fat: 1.35, eye: 'r', plume: true, up: [[3, 0, 7], [9, 0, 10], [14.4, 0, 9.4], [14.6, 0, 5], [12, 0, 0.6], [6, 0, -0.6]], low: [[10.4, 0.4, 0.4], [11, 0.4, -4], [8.6, 0.8, -8], [4.6, 0.8, -7.4], [1.6, 0.4, -3]], paint: (x, z) => ring(x, z, 9.4, 5, 2.7, ['w', 'k', 'y', 'd']) ?? ring(x, z, 7.2, -4, 2.2, ['w', 'k', 'd']) ?? (Math.abs(Math.hypot(x, z - 1) - 13.4) < 0.7 || Math.abs(Math.hypot(x, z - 1) - 5) < 0.45 ? 'd' : Math.sin(Math.hypot(x, z) * 1.4) > 0.7 ? 'l' : 'b') }));
// ドクガ: poison made pretty: black-edged wings, red drops, long tails.
const BUTTERFLY = model((m) => moth(m, { eye: 'p', fur: 'd', up: [[2, 0, 6], [7, 0, 12.6], [13, 0, 14], [14, 0, 10], [11.6, 0, 4], [6, 0, 0.4]], low: [[9.6, 0.4, 1], [10.6, 0.4, -3], [8.2, 0.8, -5], [8.4, 0.8, -10.4], [5.6, 0.8, -6.4], [1.6, 0.4, -2.6]], paint: (x, z) => { const a = Math.atan2(z, x), r = Math.hypot(x, z); return ring(x, z, 10.6, 9, 1.5, ['w', 'p', 'p']) ?? ring(x, z, 7.6, -2.6, 1.6, ['p', 'p', 'k']) ?? (r > (z > 0.6 ? 11.4 + 4.4 * Math.sin(a) : 8.6) || Math.abs(Math.sin(a * 5.5)) < 0.14 ? 'x' : r < 5 ? 'j' : 'b'); } }));
// ギンガチョウ: a galaxy wheeling over its wings.
const GALAXYFLY = model((m) => moth(m, { eye: 'q', fur: 'p', legs: 'p', up: [[1.6, 0, 7], [6, 0, 14], [13, 0, 15.6], [15.6, 0, 11], [13, 0, 4], [6.6, 0, 0.4]], low: [[11.4, 0.4, 1], [12.4, 0.4, -4], [9.4, 0.8, -6.4], [10, 0.8, -10.8], [6, 0.8, -7.6], [1.6, 0.4, -3]], paint: (x, z) => { const h = Math.abs(Math.sin(Math.round(x * 1.7) * 12.9 + Math.round(z * 1.7) * 78.2) * 43758.5) % 1; const c: [number, number] = z > 0.8 ? [9, 8.6] : [7.6, -3.4], dx = x - c[0], dz = z - c[1], r = Math.hypot(dx, dz); if (r < 0.9) return 'w'; if (r < (z > 0.8 ? 5 : 3.6) && Math.sin(Math.atan2(dz, dx) * 2 - r * 1.5) > 0.35) return r < 2.6 ? 'q' : 'p'; if (h > 0.93) return h > 0.965 ? 'y' : 'w'; return Math.hypot(x, z) > (z > 0.6 ? 16.6 : 12) ? 'q' : 'b'; } }));

// --- out of legend ---
// クジャクン: the peacock, a hundred eyes behind it.
const PEACOCK = model((m) => { const b = bird(m, { z: 8, k: 0.95, fat: 2.7, len: 4.2, lean: 0.55, neck: [[0, -4.4, 12.4], [0, -4, 15.6]], neckR: [1.7, 1.1], head: 0.95, beak: 'cone', bill: 'e', cheek: 'w', eye: 'y', brow: 'd', leg: 'e', under: 'd' });
  m.part('head', b.joint, () => m.sym(() => { for (const a of [0.15, 0.5]) { m.limb(...b.T(0, 0, 2.8), 0.2, ...b.T(a * 3, 0.6, 5.6), 0.16, 'b'); m.ell(...b.T(a * 3, 0.6, 5.8), 0.45, 0.4, 0.45, 'p'); } }));
  m.part('tail', [0, 2.6, 7], () => { for (const [r, n, y] of [[15.4, 13, 4.4], [11.6, 10, 3.8], [8, 8, 3.2]]) for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n - 0.5) * 3.5, X = Math.sin(a), Z = Math.cos(a), e: V3 = [X * r, y, 7.4 + Z * r]; if (e[2] < 1) continue; const f: V3 = [X * r * 0.45, y, 7.4 + Z * r * 0.45], q: V3 = [Z * 1.5, 0, -X * 1.5]; m.sheet([0, y - 1, 7.4], [f[0] + q[0], y, f[2] + q[2]], [f[0] - q[0], y, f[2] - q[2]], 0.6, 'g'); m.limb(0, y - 1, 7.4, 0.5, ...e, 0.4, 'g'); m.ell(e[0], y, e[2], 1.75, 0.6, 1.75, 'g'); m.ell(e[0], y - 0.35, e[2], 1.25, 0.5, 1.25, 'p'); m.ell(e[0], y - 0.7, e[2], 0.72, 0.4, 0.72, 'b'); } });
  folded(m, b.shoulder, { len: 6, deep: 3, n: 5, mat: 'n', mat2: 'd', cover: 'b' }); motions(m, b.root, b.joint, { tail: 0.03, lunge: 6 }); });
// ゴクラクドリ: plumes of every color streaming off it.
const PARADISE = model((m) => { const b = bird(m, { z: 10, k: 0.95, fat: 2.7, len: 4.2, lean: 0.75, head: 1.15, neck: [[0, -3.4, 14.4], [0, -3.6, 15.6]], neckR: [1.9, 1.4], beak: 'hook', bill: 'l', bl: 1.1, bw: 0.8, eye: 'w', brow: 'd', leg: 'y', under: 'y', cap: 'y' });
  m.part('head', b.joint, () => { for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.4; m.limb(...b.T(0, 0, 2.6), 0.3, ...b.T(Math.sin(a) * 4, 1.4, 2.6 + Math.cos(a) * 4), 0.24, 'p'); m.ell(...b.T(Math.sin(a) * 4.2, 1.4, 2.8 + Math.cos(a) * 4.2), 0.65, 0.5, 0.65, 'y'); } });
  m.part('tail', b.rump, () => { const [, y, z] = b.rump; for (let i = 0; i < 11; i++) { const u = (i / 10 - 0.5) * 2, c = ['p', 'y', 'q'][i % 3], r = 13 - Math.abs(u) * 1.6, t: Knot[] = [[u * 0.6, y - 0.6, z + 0.6, 0.7, 0.7], [u * 6, y + 3.4, z + 6.4 - Math.abs(u) * 3, 1, 0.8], [u * r * 0.8, y + 4.6, z + 11.4 - Math.abs(u) * 7, 0.9, 0.7], [u * r * 1.12, y + 4.4, z + 11 - Math.abs(u) * 12, 0.28, 0.28]]; m.spine(t, c); const e = along(t, 0.8).p; m.ell(...e, 1.1, 0.7, 1.1, c === 'y' ? 'p' : 'y'); } });
  spread(m, b.shoulder, { span: 9.4, rise: 7, n: 7, mat: 'b', mat2: 'q', tip: 'p', cover: 'b' }); motions(m, b.root, b.joint, { tail: 0.05, lunge: 7 }); });
// ミツアシ: the crow of the sun, three-legged before its disc.
const SUNCROW = model((m) => { m.part('sun', [0, 6, 14], () => { m.ell(0, 6.6, 14, 8, 1, 8, 'p'); m.ell(0, 6, 14, 6, 0.9, 6, 'y'); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, r = i % 2 ? 11.4 : 13.4; horn(m, [[Math.cos(a) * 7.6, 6.6, 14 + Math.sin(a) * 7.6], [Math.cos(a + 0.1) * r * 0.85, 6.6, 14 + Math.sin(a + 0.1) * r * 0.85], [Math.cos(a - 0.05) * r, 6.6, 14 + Math.sin(a - 0.05) * r]], 1.2, i % 2 ? 'q' : 'p', 0.2); } });
  const b = bird(m, { z: 9.4, k: 1, fat: 2.8, len: 4.2, lean: 0.7, head: 1.2, beak: 'hook', bill: 'i', eye: 'q', brow: 'x', leg: 'p', legR: 0.7, claw: 'y', under: 'x', gape: 0.4 }); m.part('body', [0, 0, 0], () => { m.limb(0, 1.4, 7.6, 0.9, 0, 2, 4, 0.7, 'p'); m.limb(0, 2, 4, 0.7, 0, 0.4, 0.8, 0.6, 'p'); for (const x of [-1, 0, 1]) m.limb(0, 0.4, 0.8, 0.6, x, -1.6, 0.5, 0.35, 'p'); });
  spread(m, b.shoulder, { span: 12, rise: 9.4, n: 9, mat2: 'x', tip: 'q', cover: 'b' }); fan(m, b.rump, { len: 5, wide: 2.8, tip: 'q', up: -0.2 }); motions(m, b.root, b.joint, go); const f = m.idle; m.idle = (t) => ({ ...f(t), sun: { ry: 0.12 * sn(t) } }); });
// フシチョウ: born of fire: every feather's end is flame.
const PHOENIX = model((m) => { const b = bird(m, { z: 10.6, k: 1, fat: 2.7, len: 4.4, lean: 0.8, neck: [[0, -3.6, 15.4], [0, -3.6, 18]], neckR: [1.9, 1.2], head: 1.05, beak: 'hook', bill: 'e', eye: 'w', brow: 'r', leg: 'y', legR: 0.7, under: 'y', gape: 0.4, thigh: 'r' });
  m.part('head', b.joint, () => tufts(m, [[b.T(0, -0.4, 2.8), b.T(0, 2.4, 7.6), 0.9], [b.T(0.5, 0.2, 2.6), b.T(1.6, 3.8, 6), 0.8], [b.T(-0.5, 0.2, 2.6), b.T(-1.6, 3.8, 6), 0.8], [b.T(0, 1, 2), b.T(0, 4.8, 4), 0.8]], 'y', 0.6));
  spread(m, b.shoulder, { span: 13.4, rise: 11.6, n: 10, mat: 'b', mat2: 'r', tip: 'y', cover: 'r', coverLen: 0.45, drop: 1 });
  m.part('tail', b.rump, () => { const [, y, z] = b.rump; for (let i = 0; i < 7; i++) { const u = (i - 3) / 3; const t: Knot[] = [[u * 0.7, y - 0.8, z + 0.6, 0.8, 0.8], [u * 4, y + 3, z - 2.6 + Math.abs(u) * 2, 1.15, 0.9], [u * 8, y + 5, Math.max(1.4, z - 5 + Math.abs(u) * 5), 1.05, 0.8], [u * 12, y + 5, z - 3 + Math.abs(u) * 9, 0.3, 0.3]]; m.spine(t, i % 2 ? 'r' : 'b'); const e = along(t, 0.72), g = along(t, 0.97); m.spine([[...e.p, 1.15, 1], [...g.p, 0.4, 0.4]], 'y'); } });
  motions(m, b.root, b.joint, { lunge: 8, wing: 0.2, tail: 0.06 }); });
// イカヅチドリ: a storm with a beak: its feathers are bolts.
const THUNDERROC = model((m) => { m.scale = 0.92; const b = bird(m, { z: 11, k: 1.2, fat: 3, len: 4.4, lean: 0.75, neck: [[0, -4.4, 16.4], [0, -5, 18.6]], neckR: [2.2, 1.6], head: 1.3, beak: 'hook', bill: 'x', bw: 1.1, eye: 'r', brow: 'o', leg: 'i', legR: 0.95, claw: 'x', under: 'w', gape: 0.6, thigh: 'd', cap: 'd' });
  const bolt = (a: V3, c: V3, r: number, mat: string): void => { const d: V3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], j = (u: number, k: number): V3 => [a[0] + d[0] * u + d[2] * k, a[1] + d[1] * u, a[2] + d[2] * u - d[0] * k]; horn(m, [a, j(0.36, 0.12), j(0.42, -0.1), j(0.74, 0.08), j(0.78, -0.08), c], r, mat, 0.2); };
  m.part('head', b.joint, () => { for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.42; bolt(b.T(Math.sin(a) * 1.2, 0.2, 2.4), b.T(Math.sin(a) * 5, 2.4, 3 + Math.cos(a) * 5.4), 0.7, i % 2 ? 'b' : 'w'); } });
  spread(m, b.shoulder, { span: 12.6, rise: 10, n: 9, mat: 'd', mat2: 'o', tip: 'b', cover: 'b', coverLen: 0.42, r: 1.1 }); m.pair('wing', b.shoulder, () => { for (let i = 0; i < 5; i++) { const p: V3 = [6 + i * 1.6, 2.4, 14 + i * 1.8], a = -0.5 + i * 0.32; bolt(p, [p[0] + Math.cos(a) * 7, 2, p[2] + Math.sin(a) * 7], 0.7, i % 2 ? 'w' : 'y'); } });
  m.part('tail', b.rump, () => { for (let i = -2; i <= 2; i++) bolt(b.rump, [i * 3, b.rump[1] + 6, 2 + Math.abs(i)], 1.1, i % 2 ? 'd' : 'b'); }); motions(m, b.root, b.joint, { lunge: 8, wing: 0.16 }); });
// ワシジシ: the griffin: an eagle's front, a lion's rear.
const GRIFFIN = model((m) => { const { root, joint } = quad(m, { z: 10, len: 9.4, chest: [3, 3.6], waist: [2.3, 2.5], rump: [2.6, 2.9], up: 1.2, neck: [[0, -6.2, 14.4, 2.2, 2.5], [0, -7.2, 17, 1.7, 1.9]], neckUnder: null, leg: { k: 1.1, step: 1.6, low: 'y', claw: 'x' }, hind: { low: 'b', claw: 'e', step: -1 } });
  m.part('neck', root, () => { for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const a = ((i + (r % 2) * 0.5) / 9) * TAU, y = -7 + r * 0.9, z = 17 - r * 1.7, q = 1.2 + r * 0.45; horn(m, [[Math.cos(a) * q, y + Math.sin(a) * q * 0.7, z + Math.sin(a) * q * 0.5], [Math.cos(a) * (q + 1.1), y + 0.5 + Math.sin(a) * (q + 1) * 0.8, z - 1.6 + Math.sin(a) * q * 0.4], [Math.cos(a) * (q + 1.3), y + 0.8 + Math.sin(a) * (q + 1.2) * 0.8, z - 3.4 + Math.sin(a) * q * 0.4]], 1.05, r > 2 ? 'l' : 'w', 0.3); } });
  const [, y, z] = joint; m.part('head', joint, () => { m.spine([[0, y + 1.2, z + 1, 2, 2.1], [0, y - 1, z + 1.6, 2.8, 2.7], [0, y - 2.6, z + 1.3, 2.2, 2.1]], 'w'); glare(m, 1.8, y - 3, z + 2.1, 1.15, 'y', 'd', 0.45); m.spine([[0, y - 2.6, z + 0.9, 1.4, 1.35], [0, y - 5.2, z + 1.1, 1.1, 1.2], [0, y - 6.8, z + 0.1, 0.75, 0.95], [0, y - 7.1, z - 1.8, 0.25, 0.3]], 'y'); m.sym(() => { m.ell(0.75, y - 4.4, z + 1.7, 0.25, 0.4, 0.25, 'o'); tufts(m, [[[1.6, y + 0.4, z + 3.4], [3, y + 2.4, z + 6.6], 0.95], [[2, y + 0.6, z + 2.8], [4.2, y + 2.6, z + 4.6], 0.9]], 'w'); }); });
  m.part('jaw', joint, () => { m.spine([[0, y - 1, z - 0.6, 1.6, 1], [0, y - 4.6, z - 1.8, 0.75, 0.6]], 'y'); m.spine([[0, y - 1.6, z - 0.1, 1, 0.5], [0, y - 4.2, z - 1.3, 0.5, 0.3]], 'm'); });
  spread(m, [2.4, -3, 13], { span: 11, rise: 13, n: 9, mat: 'b', mat2: 'd', tip: 'o', cover: 'w', coverLen: 0.4, back: 4, drop: 0 });
  brush(m, [[0, 5.6, 11, 0.9, 0.9], [0.4, 9.4, 10, 0.6, 0.6], [1.4, 12.8, 12, 0.55, 0.55], [1.6, 14, 14.4, 1.3, 1.3], [1.6, 13.8, 17, 0.35, 0.35]], 'b', 'd', 0.74); motions(m, root, joint, { lunge: 7 }); });
// テンバ: the winged horse, mane and tail like wind.
const PEGASUS = model((m) => { const { root, joint } = quad(m, { z: 11, len: 8.6, chest: [2.5, 3.2], waist: [2.1, 2.4], rump: [2.4, 2.9], up: 1, under: null, neck: [[0, -6.4, 15, 1.7, 2.3], [0, -7.6, 18.4, 1.3, 1.6]], leg: { k: 0.92, thin: 0.8, foot: 'hoof', step: 1.5, out: 0.4, claw: 'y' }, hind: { step: -1.4 } });
  m.part('neck', root, () => { for (let i = 0; i < 6; i++) horn(m, [[0, -6.6 + i * 0.7, 19 - i * 1.3], [0.5, -3.8 + i * 0.8, 19.6 - i * 1.3], [1.2 * (i % 2 ? 1 : -1), -1 + i * 0.7, 17.4 - i * 1.4]], 1.15, i % 2 ? 'p' : 'w', 0.2); });
  face(m, { at: joint, s: 1.05, pitch: 0.32, len: 3.4, mw: 0.85, mh: 0.95, muz: 'l', skin: 'b', nose: '', ears: 'point', ear: 0.7, inner: 'p', eye: 'p', open: 0.18, brow: 't' }, (T, s, both) => { both((k) => m.ell(...T(0.5 * k, -6.5, 0.5), 0.22 * s, 0.35 * s, 0.25 * s, 'i')); tufts(m, [[T(0, 0, 2.8), T(0.4, -3.6, 3.6), 0.9 * s], [T(0, 0.6, 2.8), T(0, 2.8, 4), 0.9 * s]], 'p', 0.8); });
  spread(m, [2, -3, 14], { span: 11, rise: 13, n: 9, mat: 'w', mat2: 'l', tip: 'p', cover: 'w', coverLen: 0.5, back: 4, drop: 0 });
  brush(m, [[0, 5.4, 12.6, 0.9, 0.9], [0.4, 8.4, 13.6, 1.4, 1.4], [1, 11.6, 11, 1.6, 1.6], [1.2, 13, 6.6, 0.4, 0.4]], 'p', 'w', 0.7); motions(m, root, joint, { lunge: 7 }); });

export const BIRDS: Record<string, Voxels> = {
  crow: CROW, hawk: HAWK, vulture: VULTURE, owl: OWL, gull: GULL, frigate: FRIGATE, duck: DUCK, sparrow: SPARROW, pigeon: PIGEON, rooster: ROOSTER, kiwi: KIWI,
  ostrich: OSTRICH, dodo: DODO, penguin: PENGUIN, puffin: PUFFIN, flamingo: FLAMINGO, heron: HERON, pelican: PELICAN, swan: SWAN, kingfisher: KINGFISHER,
  woodpecker: WOODPECKER, toucan: TOUCAN, parrot: PARROT, hummingbird: HUMMINGBIRD, bat: BAT, vampbat: VAMPBAT, flysquirrel: FLYSQUIRREL, moth: MOTH, butterfly: BUTTERFLY,
  galaxyfly: GALAXYFLY, peacock: PEACOCK, paradise: PARADISE, suncrow: SUNCROW, phoenix: PHOENIX, thunderroc: THUNDERROC, griffin: GRIFFIN, pegasus: PEGASUS,
};
