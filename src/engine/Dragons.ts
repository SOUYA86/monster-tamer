// The dragons, made from DragonKit.ts. (They take the place of the first ones, which were too round and plain.)
import type { Knot, Pose, Voxels } from './Voxel';
import { TAU, model, sn, strike, windUp, hopAttack } from './NewModels';
import { type V3, along, crane, crest, foreleg, head, hindleg, horn, motions, neck, plates, scaled, strider, tail, trunk, water, wings } from './DragonKit';

// コダイリュウ: the ancient one on all fours: a deep chest, a neck arched like a bow, great wings raised, horns swept back.
const ELDER = model((m) => {
  const torso: Knot[] = [[0, -5.4, 11.6, 2.6, 2.8], [0, -2.6, 11, 4.1, 4.4], [0, 1.6, 11, 3.7, 3.8], [0, 6, 10.6, 3.5, 3.5], [0, 9, 9.8, 2.2, 2.3]];
  m.spine(torso, 'b');
  plates(m, torso, 7, 'l', 0.05, 0.85, 0.7);
  crest(m, torso, 5, 2, 'd', 0.12, 0.95);
  const neck: Knot[] = [[0, -4.4, 12.6, 2.9, 3], [0, -7.6, 15.4, 2.1, 2.3], [0, -7.6, 19, 1.7, 1.9], [0, -8.2, 22, 1.6, 1.7]];
  const root: V3 = [0, -4.4, 12.6], joint: V3 = [0, -8.8, 22.6];
  m.part('neck', root, () => { m.spine(neck, 'b'); plates(m, neck, 8, 'l', 0.08, 0.95); crest(m, neck, 6, 1.7, 'd', 0.05, 0.9, -0.8); });
  head(m, { at: joint, s: 0.95, pitch: 0.16, horns: 'swept', cheeks: 3, nose: 0.6 });
  const tail: Knot[] = [[0, 7.6, 10, 2.5, 2.6], [0.4, 11.4, 7.6, 1.7, 1.8], [2.4, 14.8, 5, 1.2, 1.2], [6.6, 16, 4.4, 0.8, 0.8], [10, 14.6, 6.4, 0.4, 0.4]];
  m.part('tail', [0, 8, 9.8], () => {
    m.spine(tail, 'b');
    plates(m, tail, 8, 'l', 0.02, 0.8, 0.62);
    crest(m, tail, 9, (t) => 1.9 - t, 'd', 0.02, 0.9);
    m.sheet([10, 14.4, 5.2], [9.4, 15, 7.4], [13, 12.4, 8.6], 0.8, 'd');
  });
  foreleg(m, [3.1, -3, 9.4], { k: 1.1, out: 1.4, step: 1.4 });
  hindleg(m, [3, 6, 9.6], { k: 1.15, out: 1.4 });
  wings(m, { root: [2.6, -1.4, 14], elbow: [5.4, 1.4, 19], wrist: [7.4, -1.8, 25.4], tips: [[11.4, 5.4, 28.6], [12.6, 11.6, 25], [11.6, 14.6, 19.4], [9, 13, 14]], body: [3, 5.4, 13.2], skin: 'p', r: 0.95 });
  motions(m, root, joint);
});

// オウリュウ: the king of dragons, reared up with its wings spread wide, a crown of horns and a mane like fire.
const KING = model((m) => {
  m.scale = 0.95;
  const torso: Knot[] = [[0, 2.6, 6, 3.2, 3], [0, 1.6, 9.4, 3.6, 3.5], [0, 0.2, 13.4, 4.1, 3.8], [0, -0.4, 16.8, 2.8, 2.7]];
  m.spine(torso, 'b');
  plates(m, torso, 7, 'l', 0, 0.98, 0.66);
  const neck: Knot[] = [[0, -0.2, 16, 2.7, 2.6], [0, 0.4, 19, 2, 2], [0, -0.8, 21.6, 1.7, 1.8]];
  const root: V3 = [0, 0, 16], joint: V3 = [0, -1.4, 22];
  m.part('neck', root, () => {
    m.spine(neck, 'b'); plates(m, neck, 5, 'l', 0.05, 0.95);
    crest(m, neck, 6, 1.5, 'p', 0.1, 0.95, -0.7);
  });
  head(m, { at: joint, s: 0.92, pitch: 0.12, horns: 'high', horn: 'e', cheeks: 2, eye: 'r', look: 1.12 }, (T, s, both) => {
    both((k) => horn(m, [T(1.7 * k, 1, 1.8), T(3.6 * k, 3, 3), T(4.8 * k, 3.6, 5.2)], 0.7 * s, 'e'));
    horn(m, [T(0, -1, 2.2), T(0, -0.6, 4.4), T(0, 0.8, 6)], 0.6 * s, 'e');
  });
  const tail: Knot[] = [[0, 3, 6, 2.6, 2.4], [-0.6, 6.6, 3.4, 1.9, 1.8], [-4, 9.4, 1.9, 1.4, 1.3], [-9, 8.4, 1.9, 0.9, 0.9], [-12, 5, 3.4, 0.4, 0.4]];
  m.part('tail', [0, 3.4, 5.6], () => { m.spine(tail, 'b'); crest(m, tail, 9, 1.9, 'p', 0.05, 0.92); horn(m, [[-11.6, 5.4, 3.2], [-13.4, 3.6, 5], [-13, 2, 7]], 1.1, 'p', 0.3); });
  hindleg(m, [2.9, 2.2, 7], { k: 1.15, out: 1.6, name: 'leg', step: 0.6 });
  m.pair('arm', [3.6, -0.6, 14.8], () => {
    m.spine([[3.2, -0.2, 15.2, 1.5, 1.6], [5.2, 0, 12.6, 1.15, 1.2]], 'b');
    m.spine([[5.2, 0, 12.6, 1.1, 1.1], [5.8, -3, 11.6, 0.8, 0.8]], 'b');
    m.ell(5.8, -3.6, 11.6, 1, 1, 0.9, 'b');
    for (const [dx, dz] of [[-0.9, 0.2], [0, 0.7], [0.9, 0.2], [-0.4, -0.9]]) horn(m, [[5.8 + dx * 0.8, -4, 11.6 + dz * 0.6], [5.8 + dx * 1.4, -5.6, 11.8 + dz * 1.3], [5.8 + dx * 1.2, -6.4, 10.9 + dz]], 0.42, 'e');
  });
  wings(m, { root: [2.2, 1.8, 16.4], elbow: [6, 3, 18.4], wrist: [8.8, 2.2, 25], tips: [[16.4, 3.6, 25.4], [17, 5, 17.6], [14, 5.6, 11.4], [9.4, 5, 8]], body: [2.8, 3, 10], skin: 'p', r: 0.95 });
  motions(m, root, joint, { wing: 0.14, lunge: 3 });
});

// ツバサリュウ: a wyvern on two legs, all wing, its barbed tail whipping round.
const WYVERN = model((m) => {
  const torso: Knot[] = [[0, -3, 11.6, 2.1, 2.2], [0, -0.6, 11, 3, 3.2], [0, 3, 9.6, 2.3, 2.4], [0, 5.4, 8.6, 1.5, 1.6]];
  m.spine(torso, 'b');
  plates(m, torso, 6, 'l', 0, 0.9, 0.7);
  const neck: Knot[] = [[0, -2.4, 12, 2, 2.1], [0, -4.6, 14.6, 1.35, 1.5], [0, -4.4, 17.4, 1.15, 1.3]];
  const root: V3 = [0, -2.4, 12], joint: V3 = [0, -5, 18];
  m.part('neck', root, () => { m.spine(neck, 'b'); plates(m, neck, 6, 'l', 0.1, 0.95); crest(m, neck, 6, 1.3, 'd', 0, 0.95, -0.8); });
  head(m, { at: joint, s: 0.85, pitch: 0.2, horns: 'spear', long: 1.1, cheeks: 1 });
  const tail: Knot[] = [[0, 4.4, 9, 1.7, 1.8], [0.4, 8, 6.6, 1.1, 1.1], [3, 11, 5, 0.75, 0.75], [6.6, 10.6, 7, 0.5, 0.5], [7.6, 8.6, 10, 0.4, 0.4]];
  m.part('tail', [0, 4.6, 9], () => {
    m.spine(tail, 'b'); crest(m, tail, 7, 1.2, 'd', 0.05, 0.7);
    m.sheet([7.4, 9, 9.2], [8.8, 8.4, 11], [6.6, 6, 13], 0.8, 'd'); m.sheet([7.4, 9, 9.2], [6.2, 8.4, 11], [6.6, 6, 13], 0.8, 'd');
  });
  hindleg(m, [2.1, 2.2, 8.4], { k: 0.95, out: 1.1, name: 'leg', low: 'd' });
  wings(m, { root: [2.1, -0.6, 13], elbow: [6, 1.4, 15], wrist: [8.6, -0.4, 21.6], tips: [[16.4, 2, 22.6], [17, 4, 14.4], [13.4, 5, 8], [8.4, 5, 6]], body: [2, 4, 9.6], skin: 'p', r: 0.85 });
  motions(m, root, joint, { wing: 0.28, hover: 0.8, beat: 1, lunge: 3 });
});

// ヒョウリュウ: a long low dragon of the ice, great shards standing on its back, a fan of icicles for a crown.
const ICE = model((m) => {
  const torso: Knot[] = [[0, -5, 8.4, 2.4, 2.6], [0, -2.4, 8.2, 3.6, 3.7], [0, 2.4, 8, 3.1, 3.1], [0, 6.4, 7.8, 3, 3], [0, 9.4, 7, 1.9, 2]];
  m.spine(torso, 'b');
  plates(m, torso, 8, 'l', 0.04, 0.88, 0.7);
  const shards = (pts: Knot[], n: number, tall: (t: number) => number, from: number, to: number) => {
    for (let i = 0; i < n; i++) {
      const t = i / Math.max(1, n - 1), q = along(pts, from + (to - from) * t), h = tall(t), z = q.p[2] + q.h * 0.5;
      for (const [x, k] of [[0, 1], [1.1, 0.6], [-1.1, 0.55]]) m.limb(q.p[0] + x * q.w * 0.5, q.p[1], z, 0.9 * k + 0.25, q.p[0] + x * (q.w * 0.6 + h * 0.3), q.p[1] + h * 0.45, z + h * k + 0.6, 0.22, x ? 'q' : 'w');
    }
  };
  shards(torso, 6, (t) => 3.4 + 3 * Math.sin(Math.PI * (0.15 + t * 0.8)), 0.1, 0.92);
  const neck: Knot[] = [[0, -4.2, 9, 2.6, 2.7], [0, -7.4, 11.2, 1.9, 2], [0, -8, 14.6, 1.5, 1.6], [0, -8.8, 17, 1.4, 1.5]];
  const root: V3 = [0, -4.2, 9], joint: V3 = [0, -9.4, 17.6];
  m.part('neck', root, () => { m.spine(neck, 'b'); plates(m, neck, 7, 'l', 0.08, 0.95); shards(neck, 4, () => 2, 0.15, 0.9); });
  head(m, { at: joint, s: 0.95, pitch: 0.14, horns: 'none', horn: 'w', eye: 'p', cheeks: 3 }, (T, s) => {
    for (const [a, l] of [[-1.15, 5], [-0.62, 7], [0, 8], [0.62, 7], [1.15, 5]]) horn(m, [T(Math.sin(a) * 1.4, 0.4, 2), T(Math.sin(a) * l * 0.5, 2, 2 + l * 0.5 * Math.cos(a)), T(Math.sin(a) * l, 4.2, 2.4 + l * Math.cos(a))], 0.8 * s, a === 0 ? 'w' : 'q', 0.24);
  });
  const tail: Knot[] = [[0, 8, 7.4, 2.1, 2.2], [0.4, 12, 5, 1.5, 1.5], [3, 15.4, 3.2, 1, 1], [7.4, 15.6, 3.6, 0.6, 0.6], [10, 13.4, 5.4, 0.35, 0.35]];
  m.part('tail', [0, 8.4, 7.2], () => { m.spine(tail, 'b'); shards(tail, 6, (t) => 2.6 - 1.2 * t, 0.05, 0.85); horn(m, [[9.6, 13.8, 5], [11, 11.8, 7.6], [10.6, 10, 10]], 0.8, 'w'); });
  foreleg(m, [2.8, -3, 7], { k: 1, out: 1.6, step: 1.6, claw: 'w' });
  hindleg(m, [2.7, 6, 7.2], { k: 1.05, out: 1.5, claw: 'w' });
  motions(m, root, joint);
});

// --- four-legged ones ---

// ハリュウ: a slender dragon of crystal, clusters of prisms standing on its back and at the tip of its tail.
const CRYSTAL = model((m) => {
  const prisms = (x: number, y: number, z: number, h: number, a: number) => {
    for (const [dx, dy, k, c] of [[0, 0, 1, 'p'], [1, 0.3, 0.62, 'w'], [-1, -0.2, 0.7, 'q'], [0.2, 1.1, 0.5, 'p']] as Array<[number, number, number, string]>) {
      const t: V3 = [x + dx * (0.8 + h * 0.3), y + dy + h * a * k, z + h * k];
      m.limb(x + dx * 0.7, y + dy, z - 0.6, 0.95, (x + dx * 0.7) * 0.3 + t[0] * 0.7, (y + dy) * 0.3 + t[1] * 0.7, z * 0.3 + t[2] * 0.7, 0.85, c);
      m.limb((x + dx * 0.7) * 0.3 + t[0] * 0.7, (y + dy) * 0.3 + t[1] * 0.7, z * 0.3 + t[2] * 0.7, 0.85, ...t, 0.2, c);
    }
  };
  trunk(m, [[0, -5.6, 11.4, 2.2, 2.5], [0, -3, 11, 3.3, 3.8], [0, 1.8, 10.8, 2.7, 2.8], [0, 5.6, 10.6, 2.9, 2.9], [0, 8.4, 9.8, 1.8, 1.9]], { plates: 7 });
  prisms(0, -2.6, 14, 5.4, 0.45); prisms(0, 1.6, 13, 6.4, 0.5); prisms(0, 5.6, 12.8, 5, 0.6);
  const root = neck(m, [[0, -4.8, 12.4, 2.3, 2.5], [0, -8, 15, 1.6, 1.8], [0, -8, 18.6, 1.35, 1.5], [0, -8.8, 21, 1.3, 1.4]], { plates: 7, crest: [5, 1.8, 'p'] });
  const joint: V3 = [0, -9.4, 21.6];
  head(m, { at: joint, s: 0.88, pitch: 0.18, horns: 'none', eye: 'p', cheeks: 2, horn: 'q', long: 1.05 }, (T, s, both) => {
    both((k) => { horn(m, [T(1.2 * k, 0, 2.2), T(2.2 * k, 3, 4), T(2.8 * k, 6.4, 6.4)], 1.1 * s, 'p', 0.3); horn(m, [T(1.9 * k, 0.4, 1.4), T(3.6 * k, 2.8, 2.4)], 0.7 * s, 'q', 0.3); });
  });
  tail(m, [[0, 7.4, 10, 1.9, 2], [0.4, 11, 7.6, 1.3, 1.3], [2.8, 14.4, 5.4, 0.9, 0.9], [7, 14.8, 5.6, 0.7, 0.7]], { plates: 6, crest: [6, 1.6, 'p'] }, () => { for (const [x, y, z, c] of [[11.4, 13, 8.4, 'p'], [10.4, 14.8, 9.6, 'q'], [11.2, 13.4, 5, 'w']] as Array<[number, number, number, string]>) m.limb(7, 14.8, 5.6, 0.95, x, y, z, 0.25, c); });
  foreleg(m, [2.6, -3.4, 9.6], { k: 0.92, out: 1.3, step: 1.6, claw: 'p' });
  hindleg(m, [2.5, 5.6, 9.8], { k: 0.98, out: 1.3, claw: 'p' });
  motions(m, root, joint);
});

// カザンリュウ: a mountain of a dragon, its back a burning crater, lava running in the cracks of its hide.
const VOLCANO = model((m) => {
  m.scale = 0.92;
  const torso: Knot[] = [[0, -6.4, 9.4, 3, 3.2], [0, -3, 9.6, 5.4, 5], [0, 2.4, 9.8, 6, 5.4], [0, 7, 9, 4.6, 4.4], [0, 10, 8, 2.8, 2.8]];
  m.spine(torso, 'b', 2.3);
  m.lathe(0, 2, [[10, 6.4], [13, 5.2], [16, 3.7], [18.6, 2.9], [19.4, 3]], 'd');
  m.ell(0, 2, 19.4, 2.3, 2.3, 0.9, 'f');
  // (cracks aglow, running down from the crater)
  m.recolor((x, y, z, c) => {
    const a = Math.atan2(y - 2, x), g = Math.sin(a * 5 + Math.sin(z * 0.9) * 0.8 + (x > 0 ? 0.6 : 0));
    if (z < 19 && z > 6.4 && g > 0.93 - 0.1 * Math.max(0, (z - 9) / 10)) return z > 14 ? 'y' : 'f';
    return c === 'd' && Math.sin(a * 9 + z) > 0.75 ? 'o' : c;
  });
  plates(m, torso, 6, 'l', 0.02, 0.8, 0.6);
  m.part('smoke', [0, 2, 19], () => { for (const [x, y, z, r, c] of [[0.2, 2, 21.4, 1.6, 'f'], [-0.6, 2.6, 23.4, 1.9, 'o'], [0.9, 3.6, 25.6, 2.2, 'x'], [-0.4, 5, 27.6, 1.8, 'o']] as Array<[number, number, number, number, string]>) m.ell(x, y, z, r, r, r * 0.9, c); });
  const root = neck(m, [[0, -5.4, 10, 3.2, 3.4], [0, -8.6, 11.6, 2.6, 2.8], [0, -10, 14, 2.2, 2.4]], { plates: 5, crest: [3, 2, 'd'] });
  const joint: V3 = [0, -10, 14.8];
  head(m, { at: joint, s: 1.05, pitch: 0.12, horns: 'ram', horn: 'x', deep: 1.3, long: 0.85, eye: 'f', cheeks: 3, nose: 0.9, fangs: 1.1 });
  tail(m, [[0, 8.6, 8.4, 3, 3], [0, 12, 5.8, 2.1, 2.1], [2.6, 15, 3.6, 1.5, 1.5], [7, 15.4, 3, 1.1, 1.1]], { plates: 6, crest: [6, 2.2, 'd'] }, () => { m.ell(8.6, 15, 3.4, 2.4, 2.1, 2, 'd'); for (const [x, y, z] of [[10.8, 13.4, 5.4], [8.6, 15, 7], [11.4, 14.6, 2.8], [8.4, 12, 4]] as V3[]) horn(m, [[8.6, 15, 3.4], [x, y, z]], 1, 'f'); });
  foreleg(m, [4.4, -3.6, 8], { k: 1.45, out: 1.5, step: 1.6, low: 'd' });
  hindleg(m, [4.2, 6.6, 8], { k: 1.45, out: 1.5, low: 'd' });
  motions(m, root, joint);
  const base = m.idle;
  m.idle = (t) => ({ ...base(t), smoke: { dz: 0.8 * sn(t), sx: 1 + 0.1 * sn(t, 1, 0.3) } });
});

// モリリュウ: so old that a wood has grown on it: a mossy hump of a back, a leaning tree, antlers like branches.
const MOSS = model((m) => {
  m.scale = 0.92;
  const torso: Knot[] = [[0, -6, 8.4, 3, 3.2], [0, -2.6, 8.8, 5, 4.8], [0, 2.4, 9, 5.2, 5], [0, 7, 8.2, 4, 4], [0, 9.6, 7.4, 2.4, 2.4]];
  m.spine(torso, 'b');
  plates(m, torso, 6, 'l', 0.02, 0.85, 0.62);
  m.recolor((x, y, z, c) => (z > 10.4 + 1.3 * Math.sin(x * 1.3 + y * 0.9) + 0.7 * Math.sin(y * 2.1 - x) ? (Math.sin(x * 2.3 + y * 1.7) > 0.55 ? 'l' : 'g') : c));
  for (const [x, y, z, r] of [[-2.8, -2.6, 12.8, 1.6], [3, 0, 13, 1.7], [-3, 4.4, 12.2, 1.8], [2.4, 6.4, 11.4, 1.4]]) m.ell(x, y, z, r, r, r * 0.8, 'g');
  m.part('tree', [0, 1.6, 13], () => {
    m.spine([[0, 1.6, 12, 1.5, 1.5], [0.5, 2.2, 16, 0.95, 0.95], [-0.4, 2.8, 19.4, 0.8, 0.8]], 'n');
    m.limb(0.3, 2.3, 16.6, 0.6, 3.6, 2.6, 20, 0.45, 'n');
    m.limb(0, 2.6, 18, 0.55, -3.6, 3, 20.4, 0.4, 'n');
    for (const [x, y, z, r, c] of [[-0.6, 3, 22.6, 3.4, 'g'], [3.6, 0.4, 21.4, 2.6, 'g'], [-3.8, 5.6, 21.4, 2.8, 'g'], [1.6, 6.4, 21.8, 2.4, 'g'], [-2.6, -0.6, 22, 2.4, 'g'], [1.4, 1.4, 24.6, 2.4, 'j'], [-2, 4, 24.2, 2.2, 'j']] as Array<[number, number, number, number, string]>) m.ell(x, y, z, r * 1.15, r, r * 0.75, c);
  });
  const root = neck(m, [[0, -5, 9.4, 3, 3.1], [0, -8.4, 11.4, 2.3, 2.5], [0, -9.8, 14.6, 1.9, 2.1]], { plates: 5 }, () => m.recolor((_x, y, z, c) => (c === 'b' && z - 11 > (-y - 7) * 0.9 + 1.2 ? 'g' : c)));
  const joint: V3 = [0, -10, 15.4];
  head(m, { at: joint, s: 1, pitch: 0.2, horns: 'stag', horn: 'n', eye: 'p', cheeks: 2, beard: 'g', deep: 1.1 }, (T, s) => { for (const [x, y] of [[0.4, -1], [-0.8, 0.4]]) { const p = T(x, y, 2.6); m.ell(...p, 1.1 * s, 1.1 * s, 0.6 * s, 'g'); } });
  tail(m, [[0, 8.4, 7.6, 2.6, 2.6], [0, 12, 5, 1.8, 1.8], [2.8, 15, 3, 1.2, 1.2], [7, 15.4, 2.2, 0.7, 0.7], [10, 13.8, 2.6, 0.4, 0.4]], { plates: 6, crest: [7, 1.8, 'g'] });
  foreleg(m, [3.9, -3.4, 7.2], { k: 1.25, out: 1.5, step: 1.4 });
  hindleg(m, [3.8, 6.4, 7.4], { k: 1.25, out: 1.5 });
  motions(m, root, joint);
  const base = m.idle;
  m.idle = (t) => ({ ...base(t), tree: { ry: 0.03 * sn(t) } });
});

// ホシリュウ: a dragon of the night sky, stars pricked into its hide and strung across its wings.
const STAR = model((m) => {
  const stars = (n: number, zone: (x: number, y: number, z: number) => boolean) => m.recolor((x, y, z, c) => {
    if (c === 'l' || !zone(x, y, z)) return c;
    const q = 2.7, a = Math.round(x / q), b = Math.round(y / q), d = Math.round(z / q);
    const h = Math.abs(Math.sin(a * 12.9 + b * 78.2 + d * 37.7 + n) * 43758.5) % 1;
    return h > 0.62 && Math.hypot(x - a * q, y - b * q, z - d * q) < 0.45 + h * 0.4 ? (h > 0.85 ? 'w' : 'p') : c;
  });
  trunk(m, [[0, -5.6, 11.8, 2.3, 2.6], [0, -2.8, 11.2, 3.6, 4.1], [0, 1.6, 11, 3, 3.2], [0, 5.8, 10.8, 3.1, 3.1], [0, 8.6, 10, 1.9, 2]], { plates: 7, crest: [5, 2, 'q'] });
  stars(1, () => true);
  const pts: Knot[] = [[0, -4.6, 12.8, 2.5, 2.6], [0, -7.8, 15.6, 1.8, 2], [0, -7.8, 19.2, 1.45, 1.6], [0, -8.6, 21.8, 1.4, 1.5]];
  const root = neck(m, pts, { plates: 7 }, () => {
    for (let i = 0; i < 6; i++) { const q = along(pts, 0.12 + i * 0.16); const f: V3 = [q.p[0], q.p[1] - q.under[1] * q.h * 0.6, q.p[2] - q.under[2] * q.h * 0.6]; horn(m, [f, [0, f[1] + 2, f[2] + 1.6], [0, f[1] + 4.4, f[2] + 1]], 1, i % 2 ? 'q' : 'p', 0.3); }
    stars(2, () => true);
  });
  const joint: V3 = [0, -9.2, 22.4];
  head(m, { at: joint, s: 0.92, pitch: 0.16, horns: 'swept', horn: 'p', eye: 'p', cheeks: 2, dark: 'q' });
  tail(m, [[0, 7.6, 10.2, 2.1, 2.2], [0.4, 11.4, 8, 1.4, 1.4], [2.8, 14.6, 6, 0.95, 0.95], [7, 15, 6.6, 0.6, 0.6], [10, 13, 9, 0.4, 0.4]], { plates: 7, crest: [8, 1.7, 'q'] }, () => { stars(3, () => true); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3; m.limb(10.4, 12.6, 9.8, 0.9, 10.4 + Math.cos(a) * 2.6, 12.4, 9.8 + Math.sin(a) * 2.6, 0.25, 'p'); } });
  foreleg(m, [2.8, -3.2, 9.8], { k: 1, out: 1.4, step: 1.5, claw: 'p' });
  hindleg(m, [2.7, 5.8, 10], { k: 1.05, out: 1.4, claw: 'p' });
  wings(m, { root: [2.4, -1.6, 14.2], elbow: [5.2, 1.2, 19.4], wrist: [7.2, -2.2, 25.2], tips: [[11, 5, 29], [12.6, 11.4, 25.6], [11.8, 14.6, 20], [9, 13, 14.4]], body: [2.8, 5.2, 13], skin: 'o', bone: 'q', r: 0.85 });
  m.pair('wing', [2.4, -1.6, 14.2], () => stars(5, () => true));
  motions(m, root, joint);
});

// ホウギョクリュウ: a proud young dragon grown over with cut jewels, a great ruby at its breast.
const JEWEL = model((m) => {
  const gem = (x: number, y: number, z: number, r: number, c: string) => { m.lathe(x, y, [[z - r * 1.2, 0.15], [z, r], [z + r * 0.55, r * 0.7], [z + r * 0.75, r * 0.4]], c); };
  trunk(m, [[0, 2.4, 4.6, 2.9, 2.8], [0, 1.4, 7.6, 3.2, 3.2], [0, -0.2, 11, 3.4, 3.3], [0, -0.6, 13.6, 2.3, 2.3]], { plates: 5, from: 0, to: 0.98 });
  m.ell(0, -3.6, 11, 1.7, 1.2, 2, 'r'); m.ell(-0.5, -4.6, 11.8, 0.5, 0.3, 0.5, 'w');
  const root = neck(m, [[0, -0.4, 13, 2.2, 2.2], [0, 0, 15.8, 1.6, 1.7], [0, -1.2, 18, 1.4, 1.5]], { plates: 4, crest: [4, 2, 'q'] });
  const joint: V3 = [0, -1.8, 18.6];
  head(m, { at: joint, s: 0.88, pitch: 0.12, horns: 'none', eye: 'y', cheeks: 1, look: 1.12, long: 0.85 }, (T, s, both) => {
    both((k) => { horn(m, [T(1.2 * k, 0, 2.2), T(2.3 * k, 1.8, 4.6), T(2.5 * k, 2.8, 7.6)], 1 * s, 'q', 0.3); horn(m, [T(1.8 * k, 0.2, 1.4), T(4 * k, 1.8, 2.6)], 0.8 * s, 'p', 0.3); });
    const p = T(0, -1.8, 3); m.ell(...p, 0.9 * s, 0.9 * s, 0.9 * s, 'p');
  });
  for (const [y, z, c] of [[4.6, 9, 'p'], [5, 6, 'y'], [3.6, 12, 'q']] as Array<[number, number, string]>) horn(m, [[0, y - 1.4, z], [0, y + 0.6, z + 1], [0, y + 2.4, z + 3]], 1.3, c, 0.3);
  tail(m, [[0, 3, 4.6, 2.1, 2], [-0.6, 6.6, 2.6, 1.5, 1.4], [-4.4, 8.6, 1.6, 1, 1], [-8, 6.4, 2.4, 0.6, 0.6]], { crest: [5, 1.5, 'q'] }, () => gem(-9, 5.4, 4, 1.6, 'p'));
  hindleg(m, [2.4, 2, 5.8], { k: 0.95, out: 1.5, name: 'leg' });
  m.pair('arm', [3, -0.8, 11.8], () => { m.spine([[2.8, -0.6, 12, 1.1, 1.2], [4.4, -0.8, 9.8, 0.85, 0.9], [4.4, -3, 9.2, 0.65, 0.65]], 'b'); for (const d of [-0.6, 0.1, 0.8]) horn(m, [[4.4 + d * 0.6, -3.2, 9.2], [4.4 + d * 1.2, -4.8, 8.8]], 0.4, 'e'); });
  wings(m, { root: [1.8, 1.2, 13.2], elbow: [4.8, 2.4, 14.4], wrist: [7, 1.4, 19.6], tips: [[12.6, 3, 20.6], [13.4, 4.4, 14.6], [10.6, 5, 9.6], [7, 4.6, 7]], body: [2.2, 3, 8.4], skins: ['q', 'p', 'q', 'p'], bone: 'b', r: 0.75 });
  motions(m, root, joint, { wing: 0.18 });
});

// リュウノコ: a dragon's child: a great head, bright eyes, small wings already spread, trying to look fierce.
const WYRMLING = model((m) => {
  trunk(m, [[0, 1.8, 4, 3, 2.9], [0, 0.8, 7, 3.1, 3], [0, -0.2, 9.8, 2.3, 2.3]], { plates: 4, from: 0, to: 0.95 });
  const root = neck(m, [[0, -0.2, 9.4, 2, 2], [0, -0.6, 11.6, 1.7, 1.7]], { plates: 0 });
  const joint: V3 = [0, -0.4, 13.2];
  head(m, { at: joint, s: 1.28, pitch: 0.06, horns: 'none', long: 0.6, look: 1.08, cheeks: 1, fangs: 0.7, open: 0.3 }, (T, s, both) => both((k) => horn(m, [T(1.2 * k, 0.2, 2.2), T(1.9 * k, 1.2, 3.8), T(2 * k, 2.4, 5)], 0.85 * s, 'e', 0.3)));
  tail(m, [[0, 2.6, 3.8, 1.9, 1.8], [-0.6, 6, 2.2, 1.3, 1.2], [-3.8, 7.8, 2.2, 0.8, 0.8], [-6, 6.2, 4.4, 0.45, 0.45]], { crest: [5, 1.2, 'd'] }, () => { m.sheet([-6, 6.4, 3.8], [-7.6, 5.4, 5.6], [-5.6, 5, 7.4], 0.8, 'd'); });
  hindleg(m, [2.3, 1.2, 4.2], { k: 0.9, out: 1.2, name: 'leg' });
  m.pair('arm', [2.6, -0.4, 9], () => { m.spine([[2.2, -0.4, 9.2, 1, 1], [3.8, -1.4, 7.8, 0.75, 0.8], [3.6, -3, 8, 0.6, 0.6]], 'b'); for (const d of [-0.5, 0.4]) horn(m, [[3.6 + d, -3.2, 8], [3.6 + d * 1.6, -4.2, 7.7]], 0.36, 'e'); });
  wings(m, { root: [1.6, 1.4, 10], elbow: [4.4, 2.4, 11.6], wrist: [6.2, 1.8, 15.8], tips: [[10.4, 3, 16], [10.6, 4, 11.4], [7.6, 4.4, 8]], body: [2, 2.8, 6.8], skin: 'p', r: 0.65 });
  motions(m, root, joint, { wing: 0.25 });
});

// カメリュウ: a dragon under a mountain of a shell, spikes on every plate of it.
const TURTLE = model((m) => {
  m.scale = 0.92;
  m.spine([[0, -6.4, 6, 4, 2.4], [0, 0, 5.6, 6.6, 3], [0, 6.6, 5.8, 4.4, 2.4]], 'l');
  m.part('shell', [0, 0, 7], () => {
    m.ell(0, 0.6, 7.4, 8.2, 8.8, 8, 'b');
    m.recolor((x, y, z, c) => {
      if (z < 6) return '.';
      if (z < 7.6) return 'e';
      // (six-sided plates: the edges between the nearest two middles)
      let a = 99, b = 99;
      for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const d = Math.hypot(x - i * 4.6 - (j & 1 ? 2.3 : 0), y - 0.6 - j * 4); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
      return b - a < 0.75 ? 'o' : b - a > 2.6 ? c : 'd';
    });
    for (const [x, y] of [[0, 0.6], [0, 5], [0, -3.8], [4.2, 2.8], [4.2, -1.8], [-4.2, 2.8], [-4.2, -1.8]]) { const z = 7.4 + 8 * Math.sqrt(Math.max(0, 1 - (x / 8.2) ** 2 - ((y - 0.6) / 8.8) ** 2)); horn(m, [[x, y, z - 0.8], [x * 1.18, y * 1.05 + 0.6, z + 1.6], [x * 1.3, y * 1.05 + 1.6, z + 3.2]], 1.25, 'e'); }
  });
  const root = neck(m, [[0, -6, 6.6, 2.5, 2.4], [0, -9.4, 8.6, 2, 2.1], [0, -10.6, 11.6, 1.7, 1.8]], { plates: 5 });
  const joint: V3 = [0, -10.8, 12.6];
  head(m, { at: joint, s: 1, pitch: 0.12, horns: 'spear', cheeks: 2, deep: 1.15, long: 0.85 });
  tail(m, [[0, 7.4, 5.6, 1.9, 1.8], [0, 11, 3.8, 1.3, 1.2], [1.8, 14.4, 2.6, 0.5, 0.5]], { crest: [5, 1.4, 'e'] });
  foreleg(m, [4.8, -4.6, 5.2], { k: 1.3, out: 1.8, step: 1.2, mat: 'b', low: 'd' });
  hindleg(m, [4.4, 5.6, 5.2], { k: 1.2, out: 1.8, mat: 'b', low: 'd' });
  motions(m, root, joint);
});

// ミツノリュウ: three horns and a great frill, head down for the charge.
const TRICERA = model((m) => {
  trunk(m, [[0, -4.6, 8.4, 3, 3.2], [0, -1, 9, 4.2, 4.3], [0, 4, 8.8, 4, 4], [0, 8, 7.8, 2.4, 2.4]], { plates: 6 });
  m.recolor((x, y, z, c) => (c === 'b' && z > 10.8 && Math.sin(y * 1.5 + Math.abs(x) * 0.6) > 0.5 ? 'd' : c));
  const root = neck(m, [[0, -4, 9, 2.8, 2.9], [0, -7, 9.6, 2.4, 2.5]], { plates: 0 });
  const joint: V3 = [0, -7.4, 10];
  head(m, { at: joint, s: 1.1, pitch: 0.34, horns: 'none', long: 0.72, deep: 1.25, fangs: 0, cheeks: 1, open: 0.16, eye: 'y', dark: 'b' }, (T, s, both) => {
    // the frill, scalloped, with a painted border
    const N = 14, rim = (i: number, k: number): V3 => { const a = Math.PI * (-0.14 + (1.28 * i) / N); return T(Math.cos(a) * 6.2 * k, 1.6 + 2.4 * k, 1.4 + Math.sin(a) * 6.6 * k); };
    for (let i = 0; i < N; i++) {
      m.sheet(T(0, 0.8, 1.2), rim(i, 0.76), rim(i + 1, 0.76), 1.3, 'b');
      m.sheet(rim(i, 0.74), rim(i + 1, 0.74), rim(i, 1), 1.2, 'p'); m.sheet(rim(i + 1, 0.74), rim(i, 1), rim(i + 1, 1), 1.2, 'p');
    }
    for (let i = 0; i <= N; i += 2) { const a = rim(i, 0.98), b = rim(i, 1.17); m.limb(...a, 0.85, ...b, 0.35, 'e'); }
    both((k) => horn(m, [T(1.3 * k, -1.8, 2.2), T(2.3 * k, -4, 4.8), T(2.4 * k, -7.6, 6.2)], 1.05 * s, 'e'));
    horn(m, [T(0, -4.8, 1.6), T(0, -5.8, 3), T(0, -6.2, 4.4)], 0.85 * s, 'e');
    m.spine([[...T(0, -5.2, 0.4), 1 * s, 1.1 * s], [...T(0, -6.8, -0.8), 0.45 * s, 0.7 * s]], 'e'); // the beak
  });
  tail(m, [[0, 7, 8, 2.4, 2.4], [0, 11, 6, 1.5, 1.5], [0.8, 15.4, 4.4, 0.5, 0.5]]);
  foreleg(m, [3.1, -2.8, 7], { k: 1.2, out: 1, step: 1 });
  hindleg(m, [3, 4.6, 8], { k: 1.3, out: 1 });
  motions(m, root, joint, { lunge: 7 });
});

// ヨロイリュウ: armored from nose to tail, spikes along its sides, a club of bone swung behind it.
const ANKYLO = model((m) => {
  const torso: Knot[] = [[0, -5.4, 6.6, 3.4, 2.8], [0, -1.4, 7.2, 5.6, 3.9], [0, 3.8, 7.2, 5.4, 3.9], [0, 8, 6.4, 3, 2.7]];
  m.spine(torso, 'b');
  m.recolor((_x, y, z, c) => (z < 5.4 ? 'l' : z > 6.4 ? (Math.sin(y * 2.2) > 0.72 ? 'o' : 'd') : c));
  for (let r = 0; r < 5; r++) for (const x of [0, 2.6, -2.6]) m.ell(x, -3.6 + r * 2.6, 10.6 - Math.abs(x) * 0.32 - Math.abs(r - 2) * 0.3, 0.95, 1, 0.9, 'e');
  for (let r = 0; r < 5; r++) m.sym(() => { const q = 5 - Math.abs(r - 2) * 0.55; horn(m, [[q - 1, -4 + r * 2.7, 7.6], [q + 1.2, -3.4 + r * 2.7, 8], [q + 3, -2 + r * 2.7, 9]], 1.15, 'e'); });
  const root = neck(m, [[0, -5, 6.8, 2.7, 2.4], [0, -7.6, 7.8, 2.2, 2.1]], { plates: 0 });
  const joint: V3 = [0, -8, 8.4];
  head(m, { at: joint, s: 1.05, pitch: 0.16, horns: 'none', long: 0.62, deep: 1.2, fangs: 0, open: 0.2, cheeks: 0 }, (T, s, both) => both((k) => { horn(m, [T(1.6 * k, 0.2, 2), T(3 * k, 1.4, 3), T(3.8 * k, 3, 4)], 1.1 * s, 'e'); horn(m, [T(1.9 * k, 0.4, 0.2), T(3.8 * k, 1.8, -0.2)], 0.95 * s, 'e'); }));
  tail(m, [[0, 7, 6.4, 2.3, 2], [0, 10.6, 5.6, 1.4, 1.3], [1.4, 14, 5.8, 1, 1]], { crest: [4, 1.3, 'e'] }, () => { m.spine([[-0.8, 15.4, 6.2, 1.6, 1.4], [3.8, 14.8, 6.2, 1.6, 1.4]], 'e'); m.ell(1.5, 15.4, 6.2, 1.9, 1.7, 1.9, 'd'); });
  foreleg(m, [3.6, -3.2, 5.4], { k: 1.1, out: 1.4, step: 1, low: 'd' });
  hindleg(m, [3.5, 5, 5.8], { k: 1.1, out: 1.4, low: 'd' });
  motions(m, root, joint, { tail: 0.3 });
});

// ステゴリュウ: kite-shaped plates in two rows from neck to tail, four long spikes at the end of it.
const STEGO = model((m) => {
  const torso: Knot[] = [[0, -6, 6.6, 1.9, 2.1], [0, -2, 9, 3.4, 3.9], [0, 3, 10, 3.9, 4.4], [0, 7.4, 8.4, 2.6, 2.8]];
  trunk(m, torso, { plates: 7 });
  const back = (pts: Knot[], n: number, tall: (t: number) => number, from: number, to: number) => {
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), q = along(pts, from + (to - from) * t), h = tall(t), x = (i % 2 ? 1 : -1) * 0.95;
      const o: V3 = [q.p[0] + x * 0.6, q.p[1] - q.under[1] * q.h * 0.8, q.p[2] - q.under[2] * q.h * 0.8];
      const P = (a: number, b: number): V3 => [o[0] + x * b * 0.16, o[1] + q.d[1] * a - q.under[1] * b, o[2] + q.d[2] * a - q.under[2] * b];
      const w = h * 0.42;
      m.sheet(P(-w * 0.5, -0.4), P(w * 0.5, -0.4), P(-w, h * 0.5), 1, 'p'); m.sheet(P(w * 0.5, -0.4), P(-w, h * 0.5), P(w, h * 0.5), 1, 'p');
      m.sheet(P(-w, h * 0.5), P(w, h * 0.5), P(w * 0.25, h), 1, 'q');
    }
  };
  back(torso, 7, (t) => 3.4 + 3.2 * Math.sin(Math.PI * (0.12 + 0.8 * t)), 0.06, 0.95);
  const root = neck(m, [[0, -5, 7, 2, 2.2], [0, -8.4, 7, 1.4, 1.6], [0, -10.4, 8.4, 1.15, 1.3]], { plates: 5 });
  const joint: V3 = [0, -11, 9];
  head(m, { at: joint, s: 0.85, pitch: 0.24, horns: 'none', fangs: 0, cheeks: 0, long: 0.8, look: 1.15, open: 0.2 });
  const T0: Knot[] = [[0, 6.6, 8.6, 2.3, 2.4], [0, 10.4, 7.6, 1.5, 1.6], [0.6, 14, 7.6, 0.9, 0.9], [1.6, 16.6, 8.6, 0.5, 0.5]];
  tail(m, T0, {}, () => { back(T0, 4, (t) => 3 - 1.4 * t, 0.06, 0.66); for (const [x, y] of [[4.6, 16.4], [-2.8, 16.2], [4.2, 14.4], [-2.8, 13.8]]) horn(m, [[1, y - 0.8, 8.2], [(x + 1) / 2, y - 0.2, 9.4], [x, y + 0.8, 11.4]], 0.75, 'e'); });
  foreleg(m, [2.5, -2.6, 6.2], { k: 1, out: 0.9, step: 0.8 });
  hindleg(m, [2.6, 4, 8.6], { k: 1.2, out: 0.9 });
  motions(m, root, joint, { tail: 0.28 });
});

// ホウリン: the holy beast: a dragon's head on a stag's body in golden scales, mane, hocks and tail of flame.
const QILIN = model((m) => {
  const torso: Knot[] = [[0, -5, 13.2, 1.9, 2.4], [0, -2.6, 12.8, 2.7, 3.2], [0, 2, 12.6, 2.2, 2.4], [0, 5.8, 13, 2.4, 2.6]];
  trunk(m, torso, { plates: 6 });
  m.recolor((_x, y, z, c) => (c === 'b' && Math.sin(y * 3 + (Math.round(z * 1.4) % 2) * 1.6) > 0.7 && Math.sin(z * 4.4) > 0 ? 'd' : c));
  const flame = (at: V3, to: V3, r: number) => { horn(m, [at, [(at[0] + to[0]) / 2, (at[1] + to[1]) / 2, (at[2] + to[2]) / 2 + 0.8], to], r, 'p', 0.3); };
  const pts: Knot[] = [[0, -4, 14, 2, 2.4], [0, -6.4, 17, 1.5, 1.8], [0, -6.4, 20, 1.2, 1.4]];
  const root = neck(m, pts, { plates: 6 }, () => { for (let i = 0; i < 6; i++) { const q = along(pts, 0.05 + i * 0.18); for (const x of [0, 0.8, -0.8]) flame([x, q.p[1] + q.h * 0.4, q.p[2]], [x * 2.6, q.p[1] + 4.4, q.p[2] + 3 - Math.abs(x)], 1); } });
  const joint: V3 = [0, -7, 20.8];
  head(m, { at: joint, s: 0.78, pitch: 0.2, horns: 'stag', cheeks: 0, eye: 'r', beard: 'p' }, (T, s, both) => both((k) => { const a = T(1.6 * k, 0.2, 1.4), b = T(3.6 * k, 2.4, 2.4); horn(m, [a, b], 0.8 * s, 'b'); horn(m, [T(0.9 * k, -7, 0), T(2.8 * k, -8, -1.4), T(4.4 * k, -6, -2)], 0.35 * s, 'p'); }));
  m.part('tail', [0, 7, 14], () => { for (const [x, y, z, r] of [[0, 13, 19, 1.5], [1.8, 13.6, 15.6, 1.3], [-1.8, 13.4, 16, 1.3], [0.6, 11.6, 11, 1.2], [0, 10.4, 21, 1.1]]) flame([0, 7, 14], [x, y, z], r); });
  const leg = (name: string, x: number, y: number, back: number) => m.pair(name, [x, y, 11.4], () => {
    m.spine([[x - 0.3, y, 12.6, 1.2, 1.7], [x + 0.2, y - back * 0.8, 8.4, 0.85, 1], [x + 0.2, y + back * 1.4, 5, 0.6, 0.65], [x + 0.2, y + back * 0.4, 1.4, 0.55, 0.55]], 'b');
    m.lathe(x + 0.2, y + back * 0.4, [[0, 1], [1.4, 0.7]], 'x');
    flame([x + 0.2, y + back * 1.4 + 0.2, 4.6], [x + 0.9, y + back + 3, 6.8], 0.75);
  });
  leg('leg', 1.7, -3, 0.2); leg('hind', 1.7, 5, 1);
  motions(m, root, joint, { tail: 0.12 });
});

// --- low, creeping ones ---

// A lizard's body flat on its elbows, for the small ones. (Gives root and joint.)
function creeper(m: Voxels, o: { k?: number; z?: number; crest?: [number, number, string]; tail?: Knot[]; toe?: string; plates?: number }): { root: V3; joint: V3 } {
  const k = o.k ?? 1, z = o.z ?? 4;
  trunk(m, [[0, -4 * k, z + 0.6, 2 * k, 1.7 * k], [0, -1 * k, z + 0.3, 2.9 * k, 2.3 * k], [0, 3 * k, z, 2.7 * k, 2.2 * k], [0, 6 * k, z - 0.3, 1.8 * k, 1.6 * k]], { plates: o.plates ?? 7, crest: o.crest });
  const root = neck(m, [[0, -3.4 * k, z + 0.8, 1.9 * k, 1.7 * k], [0, -5.8 * k, z + 2.4, 1.6 * k, 1.5 * k]], { plates: 4, crest: o.crest && [2, o.crest[1], o.crest[2]] });
  tail(m, o.tail ?? [[0, 5.4 * k, z - 0.3, 1.7 * k, 1.5 * k], [1, 9 * k, z - 1.4, 1.2 * k, 1.1 * k], [4.4, 11.6 * k, z - 2, 0.8 * k, 0.8 * k], [8.6, 10.4 * k, z - 1, 0.35, 0.35]], { crest: o.crest });
  const limb = (name: string, y: number, f: number) => m.pair(name, [2 * k, y, z], () => {
    m.spine([[1.6 * k, y, z + 0.2, 1.2 * k, 1.2 * k], [4.8 * k, y + f * 0.8, z + 0.6, 0.9 * k, 0.9 * k]], 'b');
    m.spine([[4.8 * k, y + f * 0.8, z + 0.6, 0.9 * k, 0.9 * k], [5.4 * k, y - 1.4, 0.9, 0.75 * k, 0.75 * k]], 'b');
    for (const t of [-1, 0, 1]) { m.limb(5.4 * k, y - 1.4, 0.7, 0.6 * k, 5.4 * k + t * 1.1, y - 3.2 + Math.abs(t) * 0.4, 0.6, 0.42 * k, 'b'); m.limb(5.4 * k + t * 1.1, y - 3.2 + Math.abs(t) * 0.4, 0.6, 0.36, 5.4 * k + t * 1.3, y - 4.2 + Math.abs(t) * 0.4, 0.3, 0.2, o.toe ?? 'e'); }
  });
  limb('leg', -2.8 * k, -1); limb('hind', 4 * k, 1);
  return { root, joint: [0, -6.4 * k, z + 3] };
}

// オオトカゲ: a monitor lizard with its head up, a banded hide, a forked tongue.
const LIZARD = model((m) => {
  const { root, joint } = creeper(m, { k: 1.1, crest: [6, 1.1, 'd'] });
  m.recolor((_x, y, z, c) => (c === 'b' && z > 3.6 && Math.sin(y * 1.9) > 0.45 ? 'd' : c));
  head(m, { at: joint, s: 0.95, pitch: 0.08, horns: 'none', cheeks: 0, fangs: 0.7, open: 0.32 }, (T, s, both) => { both((k) => horn(m, [T(1.6 * k, 0.4, 1.6), T(2.3 * k, 2, 2.2)], 0.7 * s, 'd')); });
  m.part('jaw', joint, () => { const p: V3 = [0, joint[1] - 5, joint[2] - 1.4]; m.limb(...p, 0.4, 0, p[1] - 3.4, p[2] - 0.6, 0.34, 'r'); m.sym(() => m.limb(0, p[1] - 3.4, p[2] - 0.6, 0.3, 0.9, p[1] - 5, p[2] - 0.2, 0.26, 'r')); });
  motions(m, root, joint, { tail: 0.25 });
});

// サラマンダ: a black salamander with fire running along its back and burning at its tail.
const SALAMANDER = model((m) => {
  const pts: Knot[] = [[0, -4, 4.8, 2, 1.7], [0, 6, 3.8, 2, 1.6]];
  const { root, joint } = creeper(m, { k: 1.05, z: 4.2, toe: 'f' });
  m.recolor((x, y, z, c) => (c === 'b' && Math.sin(x * 1.7 + Math.sin(y * 1.2)) * Math.sin(y * 1.4 + z) > 0.55 ? 'f' : c));
  const fire = (p: V3, h: number) => { horn(m, [p, [p[0], p[1] + h * 0.3, p[2] + h * 0.55], [p[0] + 0.3, p[1] + h * 0.8, p[2] + h]], h * 0.32, 'f', 0.25); horn(m, [p, [p[0], p[1] + h * 0.2, p[2] + h * 0.5]], h * 0.22, 'y', 0.25); };
  m.part('flame', [0, 0, 6], () => { for (let i = 0; i < 5; i++) { const q = along(pts, 0.05 + i * 0.2); fire([0, q.p[1], q.p[2] + 1.2], 4 + 1.4 * Math.sin((i / 4) * Math.PI)); } });
  m.part('tail', [0, 5.6, 4], () => { for (const [x, z, h] of [[8.4, 3.4, 6], [7, 2.8, 4.4], [9.4, 3, 4]]) fire([x, 10.6, z], h); });
  head(m, { at: joint, s: 1, pitch: 0.06, horns: 'none', long: 0.72, look: 1.2, eye: 'f', cheeks: 2, horn: 'f', dark: 'o', fangs: 0.7 });
  motions(m, root, joint, { tail: 0.2 });
  const base = m.idle;
  m.idle = (t) => ({ ...base(t), flame: { sz: 1 + 0.16 * sn(t, 2), sx: 1 - 0.06 * sn(t, 2) } });
});

// ヤモリン: a gecko flat on a plank of a wall, great eyes and pads on its toes.
const GECKO = model((m) => {
  m.rbox(-8, 2.4, 0, 8, 4.4, 23, 0.4, 'n');
  m.recolor((x, _y, z) => (Math.abs(((x + 8) % 5.35) - 0.1) < 0.35 ? 'o' : Math.sin(z * 1.6 + Math.sin(x) * 1.2) > 0.86 ? 'd' : 'n'));
  const back: Knot[] = [[0, 0.6, 16.6, 1.7, 1.5], [0.4, 0.4, 13, 2.4, 1.9], [0, 0.6, 9, 2, 1.7], [-0.8, 1, 6.4, 1.3, 1.2], [-2.6, 1.3, 3.6, 1, 0.9], [-5.4, 1.4, 3, 0.7, 0.7], [-6.4, 1.4, 5.4, 0.4, 0.4]];
  m.part('belly', [0, 0.6, 12], () => { m.spine(back, 'b'); m.recolor((x, _y, z, c) => (Math.sin(z * 1.9 + Math.sin(x * 2)) > 0.6 ? 'd' : c)); });
  for (const [n, z, e, f] of [['leg', 14.6, 17.4, 19.6], ['hind', 8.6, 7, 4.2]] as Array<[string, number, number, number]>) m.pair(n, [1.8, 0.8, z], () => {
    m.spine([[1.4, 0.8, z, 0.9, 0.9], [4.6, 0.8, e, 0.75, 0.75], [5, 1.2, f, 0.65, 0.65]], 'b');
    for (const t of [-1, -0.35, 0.35, 1]) { const s = f > e ? 1 : -1; m.limb(5, 1.2, f, 0.4, 5 + t * 1.8, 1.4, f + s * (2 - Math.abs(t)), 0.3, 'b'); m.ell(5 + t * 1.8, 1.4, f + s * (2 - Math.abs(t)), 0.6, 0.5, 0.6, 'l'); }
  });
  m.part('head', [0, 0.4, 17], () => {
    m.spine([[0, 0.2, 16.8, 1.8, 1.6], [0, -0.2, 19, 2.6, 1.9], [0, 0, 21.4, 1.5, 1.2]], 'b');
    m.sym(() => { m.ell(1.9, -1.4, 19.2, 1.2, 1.1, 1.25, 'p'); m.ell(2, -2.3, 19.2, 0.3, 0.4, 0.95, 'k'); });
    m.spine([[-1.7, -1.7, 21, 0.3, 0.3], [0, -1.3, 21.9, 0.3, 0.3], [1.7, -1.7, 21, 0.3, 0.3]], 'o');
  });
  m.idle = (t) => ({ head: { rz: 0.12 * sn(t), ry: 0.1 * sn(t, 0.5) }, belly: { sy: 1 + 0.06 * sn(t, 2) } });
  m.attack = (t) => ({ head: { rx: -0.3 * windUp(t) + 0.5 * strike(t), dy: -5 * strike(t) }, '*': { dy: -4 * strike(t) } });
});

// カメレオン: gripping its branch, a high casque, eyes on turrets, the tail rolled up.
const CHAMELEON = model((m) => {
  m.limb(-9, 0.6, 3, 1.3, 9, 0.6, 4.4, 1.1, 'n');
  m.recolor((x, _y, z, c) => (Math.sin(x * 2 + z * 3) > 0.8 ? 'd' : c));
  trunk(m, [[0, -3.4, 10.4, 1.4, 2], [0, -0.6, 10.2, 1.9, 3.2], [0, 3, 9, 1.6, 2.6], [0, 5.4, 7.6, 1, 1.4]], { plates: 7, crest: [8, 1.5, 'p'] });
  m.recolor((_x, y, z, c) => (c === 'b' && Math.sin(y * 1.7 + z * 0.35) > 0.35 ? (Math.sin(z * 1.8) > 0.2 ? 'p' : 'q') : c));
  const root = neck(m, [[0, -3, 11, 1.4, 1.9], [0, -4.8, 12, 1.4, 1.7]], { plates: 0 });
  const joint: V3 = [0, -5, 12.4];
  head(m, { at: joint, s: 0.95, pitch: 0.05, horns: 'none', long: 0.62, deep: 1.1, fangs: 0, cheeks: 0, brow: false, look: 0.5, open: 0.2 }, (T, s, both) => {
    m.sheet(T(0, -2.4, 2), T(0, 1.4, 1.2), T(0, 3, 5.6), 1.6 * s, 'p');
    both((k) => { m.sheet(T(1.7 * k, -2, 1.6), T(1.4 * k, 1.2, 0.6), T(0.2 * k, 3, 5.6), 1 * s, 'b'); m.ell(...T(2.1 * k, -2.5, 1.1), 1.5 * s, 1.5 * s, 1.5 * s, 'l'); m.ell(...T(2.9 * k, -3.3, 1.2), 0.85 * s, 0.85 * s, 0.85 * s, 'q'); m.ell(...T(3.3 * k, -3.95, 1.25), 0.42 * s, 0.42 * s, 0.5 * s, 'k'); });
  });
  m.part('tail', [0, 5, 7.8], () => { const p: Knot[] = [[0, 5, 7.8, 1.1, 1.3]]; for (let i = 0; i <= 16; i++) { const a = -0.2 - i * 0.62, r = 3.8 - i * 0.2; p.push([0.2, 6 - Math.sin(a) * 0 + 2.4 + Math.cos(a) * r - 1.6, 4 + Math.sin(a) * r, 0.95 - i * 0.03, 0.95 - i * 0.03]); } m.spine(p, 'b'); });
  for (const [n, y, f] of [['leg', -2.6, -1], ['hind', 3, 1]] as Array<[string, number, number]>) m.pair(n, [1.2, y, 9], () => { m.spine([[1.2, y, 9.2, 0.95, 1.1], [3, y + f * 0.6, 7.4, 0.7, 0.7], [1.6, y + f * 0.3 - 0.3 * y, 5.2, 0.7, 0.7]], 'b'); m.ell(1.5, y * 0.5 + 0.2, 4.4, 1.1, 1, 1.3, 'b'); });
  motions(m, root, joint, { tail: 0.08, lunge: 3 });
});

// ツチリュウ: a worm of the deep earth bursting from the ground, plated rings, a round maw of hooked teeth.
const SANDWORM = model((m) => {
  m.lathe(0, 0, [[0, 9], [1.4, 7.4], [2.6, 5], [3, 4]], 'n');
  for (const [x, y, z, r] of [[-7, -3.4, 1.4, 1.7], [6.4, -4.4, 1.2, 1.5], [7.6, 2.4, 1.6, 1.9], [-6, 4.6, 1.6, 1.8], [1.4, -7.6, 1, 1.3]]) m.rbox(x - r, y - r, 0, x + r, y + r, z + r * 0.7, 0.5, 'n');
  const pts: Knot[] = [[1.6, 2.6, 1, 4.2, 4.2], [2.8, 3, 7, 4, 4], [1.4, 3, 13, 3.7, 3.7], [0, 0.4, 18, 3.5, 3.5], [0, -3.4, 20, 3.4, 3.4]];
  const root: V3 = [1.6, 2.6, 4], joint: V3 = [0, -3.4, 20];
  m.part('neck', root, () => {
    m.spine(pts, 'o');
    for (let i = 0; i < 11; i++) { const a = along(pts, 0.02 + i * 0.088), b = along(pts, 0.02 + i * 0.088 + 0.055); m.spine([[...a.p, a.w * 1.08, a.h * 1.08], [...b.p, b.w * 1.2, b.h * 1.2]], 'b'); }
    m.recolor((x, y, z, c) => (c === 'b' && y < 1.4 - (z - 10) * 0.18 && Math.abs(x - 1) < 2 ? 'l' : c));
    for (let i = 1; i < 10; i++) m.sym(() => { const q = along(pts, 0.04 + i * 0.088); horn(m, [[q.p[0] + q.w * 0.8, q.p[1] + 0.8, q.p[2]], [q.p[0] + q.w + 1.8, q.p[1] + 2, q.p[2] - 0.6]], 0.85, 'e'); });
  });
  m.part('head', joint, () => {
    const c: V3 = [0, -4.2, 20.2], N = 4;
    m.spine([[0, -2.4, 20, 3.8, 3.8], [0, -3.4, 20.2, 4.1, 4.1]], 'b');
    m.ell(0, -6.3, 20.3, 3.3, 1.9, 3.3, 'm'); m.ell(0, -7.4, 20.3, 2, 1.2, 2, 'k');
    // four petals of a jaw, laid open
    for (let i = 0; i < N; i++) {
      const a = Math.PI / 4 + (i / N) * TAU, u = (r: number, y: number, b = 0): V3 => [Math.cos(a + b) * r, y, c[2] + Math.sin(a + b) * r];
      m.sheet(u(3.4, -5, -0.6), u(3.4, -5, 0.6), u(8, -9), 1.5, 'b'); m.sheet(u(3, -6.2, -0.55), u(3, -6.2, 0.55), u(7, -9.8), 0.9, 'm');
      for (const [r, b] of [[6.6, 0], [4.6, 0.36], [4.6, -0.36]]) horn(m, [u(r, -7 - (r - 3.6) * 0.8, b), u(r - 0.5, -9.2 - (r - 4) * 0.6, b), u(r - 1.6, -10.4 - (r - 4) * 0.6, b)], 0.5, 'w', 0.15);
    }
  });
  m.idle = (t) => { const c = crane(root, joint, 0.04 * sn(t, 1, 0.1), 0.05 * sn(t), 0); delete c.jaw; return c; };
  m.attack = (t) => { const w = windUp(t), h = strike(t); const c: Pose = crane(root, joint, -0.22 * w + 0.4 * h, 0, 0.1 * h, 0); delete c.jaw; return { ...c, '*': { dz: 1 * w, dy: -3 * h } }; };
});

// --- on two legs ---

// ティラノ: the tyrant: a skull as long as a man, jaws agape, a body all thigh and tail.
const TREX = model((m) => {
  m.scale = 0.9;
  const { root, joint } = strider(m, { hip: 11, k: 1.2, stout: 1.1, arm: 0.62, plates: 7, neck: [[0, -4.4, 13.6, 2.7, 2.9], [0, -7, 16, 2.4, 2.7], [0, -7.6, 18.6, 2.1, 2.3]], crest: [6, 1.1, 'd'] });
  m.recolor((x, y, z, c) => (c === 'b' && z > 11.6 && Math.sin(y * 1.7 + Math.abs(x) * 0.5) > 0.5 ? 'd' : c));
  head(m, { at: joint, s: 1.3, pitch: 0.06, horns: 'none', deep: 1.6, long: 0.95, cheeks: 0, fangs: 1.05, open: 0.55 }, (T, s, both) => { both((k) => { horn(m, [T(1.7 * k, -2.4, 2.6), T(2 * k, -1.6, 3.8)], 0.8 * s, 'd', 0.4); for (const y of [-6.4, -5.4, -4.4, -3.2]) m.limb(...T(1.15 * k, y, -0.4), 0.3 * s, ...T(1.15 * k, y + 0.1, -1.5), 0.14 * s, 'w'); }); });
  m.part('jaw', joint, () => m.ell(joint[0], joint[1] + 0.4, joint[2] - 0.8, 2, 1.8, 1.7, 'b'));
  motions(m, root, joint, { lunge: 7 });
});

// ラプトン: a slim hunter in plumes, one great sickle claw on each foot.
const RAPTOR = model((m) => {
  const { root, joint } = strider(m, { hip: 9.4, k: 0.92, stout: 0.9, arm: 0.95, low: 'd', neck: [[0, -3.6, 11.4, 1.6, 1.8], [0, -5.6, 13.6, 1.2, 1.4], [0, -5.4, 16.2, 1.05, 1.2]] });
  m.recolor((x, y, z, c) => (c === 'b' && z > 9.6 && Math.sin(y * 2.6 + Math.abs(x)) > 0.45 ? 'd' : c));
  const plume = (a: V3, b: V3, w: number, c: string) => { const q: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; m.sheet(a, [q[0], q[1] - w * 0.3, q[2] + w], b, 0.7, c); m.sheet(a, [q[0], q[1] + w * 0.3, q[2] - w], b, 0.7, c); };
  head(m, { at: joint, s: 0.85, pitch: 0.12, horns: 'none', cheeks: 0, long: 1.05, fangs: 0.9 }, (T, _s, both) => { for (const [y, z, l] of [[-1, 2.2, 5], [0.4, 2.2, 5.6], [1.4, 1.4, 5]]) plume(T(0, y, z), T(0, y + l * 0.8, z + l * 0.75), 0.9, 'p'); both((k) => plume(T(1.2 * k, 0.6, 1.8), T(2.2 * k, 5, 4.4), 0.8, 'p')); });
  m.pair('arm', [1.7, -3.7, 10.7], () => { for (const [y, z, l] of [[-4.6, 8.8, 1], [-3.6, 8.8, 1.1], [-2.8, 9.4, 1]]) plume([2.6, y, z], [3.6, y + 4.4 * l, z - 2.2], 0.9, 'p'); });
  m.part('tail', [0, 3.7, 10], () => { for (const [x, z] of [[3.6, 14], [0.6, 15.4], [2.2, 11]]) plume([1.6, 13.4, 11.4], [x, 17.4, z], 1.1, 'p'); });
  m.pair('leg', [1.6, 1.5, 9.4], () => horn(m, [[1.6, -0.2, 1.8], [1.2, -1.3, 3.4], [1.1, -2.7, 3.2]], 0.5, 'e'));
  motions(m, root, joint, { lunge: 9 });
});

// ホカケリュウ: a long-snouted fisher with a tall sail of skin on its back.
const SPINO = model((m) => {
  m.scale = 0.9;
  const { root, joint } = strider(m, { hip: 10, k: 1.1, stout: 1, arm: 1.15, neck: [[0, -4.2, 12.4, 2, 2.2], [0, -7, 14.6, 1.6, 1.8], [0, -8, 17.4, 1.4, 1.6]] });
  const N = 9, top = (i: number): V3 => [0, -5.6 + i * 1.65, 14.4 + 10 * Math.sin(Math.PI * (0.13 + (i / N) * 0.8)) ** 0.8], foot = (i: number): V3 => [0, -4.6 + i * 1.3, 12.6];
  m.part('sail', [0, 0, 12], () => {
    for (let i = 0; i < N; i++) { const a = top(i), b = top(i + 1), d: V3 = [0, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 - 0.9]; m.sheet(foot(i), a, d, 0.8, 'p'); m.sheet(foot(i), d, foot(i + 1), 0.8, 'p'); m.sheet(d, b, foot(i + 1), 0.8, 'p'); }
    m.recolor((_x, y, z, c) => (Math.hypot((y - 0.6) / 4.4, (z - 18.4) / 3.2) < 0.55 ? 'y' : Math.hypot((y - 0.6) / 4.4, (z - 18.4) / 3.2) < 0.85 ? 'o' : c));
    for (let i = 0; i <= N; i++) m.limb(...foot(i), 0.6, ...top(i), 0.35, 'b');
  });
  head(m, { at: joint, s: 1, pitch: 0.14, horns: 'none', long: 1.35, deep: 0.85, cheeks: 0, fangs: 1.1 }, (T, s) => { m.sheet(T(0, -3.4, 2), T(0, 0, 2.2), T(0, -0.6, 4.4), 0.9 * s, 'p'); });
  motions(m, root, joint, { lunge: 6 });
});

// イシアタマ: a dome of bone ringed with spikes, lowered to ram.
const DOMEHEAD = model((m) => {
  const { root, joint } = strider(m, { hip: 8.8, k: 0.95, stout: 1.05, arm: 0.8, neck: [[0, -3.6, 10.8, 1.9, 2], [0, -5.6, 12.4, 1.7, 1.8], [0, -5.8, 14.2, 1.6, 1.7]] });
  m.recolor((x, y, z, c) => (c === 'b' && z > 9.6 && Math.sin(y * 2 + Math.abs(x)) > 0.6 ? 'd' : c));
  head(m, { at: joint, s: 1.1, pitch: 0.3, horns: 'none', long: 0.6, cheeks: 2, fangs: 0, open: 0.18, look: 1.05 }, (T, s, both) => {
    m.ell(...T(0, -0.6, 3), 2.5 * s, 3 * s, 2.6 * s, 'p'); m.ell(...T(-0.7, -1.4, 5), 0.8 * s, 0.9 * s, 0.4 * s, 'w');
    for (const a of [0.35, 0.8, 1.25, 1.75, 2.25]) both((k) => { const x = Math.sin(a) * 2.5 * k, y = -0.4 - Math.cos(a) * 3; horn(m, [T(x, y, 2.1), T(x * 1.45, y * 1.4 + 0.3, 2.7)], 0.72 * s, 'e'); });
  });
  motions(m, root, joint, { lunge: 9 });
});

// ラッパリュウ: a duck-billed singer, a long hollow crest sweeping back from its brow.
const TRUMPETER = model((m) => {
  const { root, joint } = strider(m, { hip: 9.4, k: 1, stout: 1.05, arm: 1, neck: [[0, -4, 11.4, 1.9, 2.1], [0, -6.2, 13.4, 1.4, 1.6], [0, -6, 16, 1.25, 1.4]] });
  m.recolor((x, y, z, c) => (c === 'b' && z > 10 && Math.sin(y * 1.8 + Math.abs(x) * 0.7) > 0.4 ? 'd' : c));
  head(m, { at: joint, s: 1, pitch: 0.16, horns: 'none', cheeks: 0, fangs: 0, long: 0.95, open: 0.34, dark: 'b' }, (T, s) => {
    m.spine([[...T(0, -4, 1.4), 0.7 * s, 0.7 * s], [...T(0, -0.6, 3.4), 0.95 * s, 1.15 * s], [...T(0, 3.6, 5.6), 0.9 * s, 1.1 * s], [...T(0, 8, 6.4), 0.65 * s, 0.75 * s]], 'p');
    m.recolor((_x, y, _z, c) => (c === 'p' && Math.sin(y * 2.4) > 0.6 ? 'r' : c));
    m.spine([[...T(0, -6.4, 0.1), 1.1 * s, 0.7 * s], [...T(0, -8.3, -0.3), 1.6 * s, 0.5 * s]], 'e'); // the bill
  });
  motions(m, root, joint);
});

// エリマキ: a frilled lizard up on its hind legs, the great collar thrown open, hissing.
const FRILLED = model((m) => {
  trunk(m, [[0, 3, 7.4, 1.8, 1.9], [0, 1.4, 9.4, 2.2, 2.3], [0, -0.6, 12.2, 2, 2.1], [0, -1.4, 14.4, 1.4, 1.5]], { plates: 6, from: 0, to: 0.98 });
  const root = neck(m, [[0, -1.2, 13.8, 1.4, 1.5], [0, -2, 16, 1.25, 1.35]], { plates: 0 });
  const joint: V3 = [0, -2.4, 16.8];
  m.part('frill', [0, -1.6, 16.4], () => {
    const N = 16, at = (i: number, r: number): V3 => { const a = (i / N) * TAU + 0.2; return [Math.cos(a) * r, -1.6 - r * 0.1 + (i % 2) * 0.5 * (r / 9), 16.4 + Math.sin(a) * r * 0.92]; };
    for (let i = 0; i < N; i++) { const o: V3 = [0, -1.2, 16.4]; m.sheet(o, at(i, 5.6), at(i + 1, 5.6), 0.9, 'q'); for (const [a, b, c] of [[5.4, 9.4, 'p'], [8.7, 10.2, 'o']] as Array<[number, number, string]>) { m.sheet(at(i, a), at(i + 1, a), at(i, b), 0.9, c); m.sheet(at(i + 1, a), at(i, b), at(i + 1, b), 0.9, c); } m.limb(0, -1.8, 16.4, 0.5, ...at(i, 10.4), 0.32, i % 2 ? 'y' : 'b'); }
  });
  head(m, { at: joint, s: 0.9, pitch: 0.02, horns: 'none', long: 0.8, cheeks: 0, open: 0.75, look: 1.1, fangs: 0.9 });
  tail(m, [[0, 3, 7.4, 1.6, 1.6], [-0.4, 6, 4.4, 1.1, 1.1], [-3, 9.4, 2.4, 0.7, 0.7], [-7.6, 9.6, 2, 0.32, 0.32]]);
  hindleg(m, [1.6, 2.6, 7.6], { k: 0.82, out: 2.4, name: 'leg' });
  m.pair('arm', [1.8, -1, 12.6], () => { m.spine([[1.6, -0.8, 12.6, 0.8, 0.8], [4, -1.8, 11, 0.6, 0.6], [4.8, -3.8, 12, 0.45, 0.45]], 'b'); for (const d of [-0.7, 0, 0.7]) m.limb(4.8, -3.8, 12, 0.35, 4.8 + d, -5, 12.6 - Math.abs(d) * 0.4, 0.22, 'e'); });
  motions(m, root, joint, { lunge: 6 });
  const base = m.idle;
  m.idle = (t) => ({ ...base(t), frill: { sx: 1 + 0.04 * sn(t), sz: 1 + 0.04 * sn(t) } });
});

// コカトリ: a cock's head and spurs on a dragon's body, leathery wings and a serpent for a tail.
const COCKATRICE = model((m) => {
  trunk(m, [[0, 3, 8, 2.1, 2.1], [0, 1, 9.2, 2.8, 2.9], [0, -1.6, 11.2, 2.6, 2.7], [0, -2.6, 13, 1.8, 1.9]], { plates: 0 });
  m.recolor((x, y, z, c) => (Math.sin(z * 2.4 + (Math.round(x * 1.1) % 2) * 1.5) > 0.6 ? (y > 0 ? 'd' : 'l') : c));
  const root = neck(m, [[0, -2.2, 12.6, 1.9, 2], [0, -3.2, 15, 1.5, 1.6], [0, -2.8, 17.6, 1.3, 1.4]], { plates: 0 }, () => { for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; horn(m, [[Math.cos(a) * 1.2, -3 + Math.sin(a) * 1.2, 15.4], [Math.cos(a) * 2.5, -2.8 + Math.sin(a) * 2.5, 13.4], [Math.cos(a) * 3, -2.4 + Math.sin(a) * 3, 11.6]], 0.8, i % 2 ? 'p' : 'b', 0.3); } });
  const joint: V3 = [0, -3, 18.2];
  m.part('head', joint, () => {
    m.ell(0, -3.4, 19.2, 1.9, 2.3, 1.9, 'b');
    horn(m, [[0, -5, 19.2], [0, -7, 19.2], [0, -8.2, 18]], 1.1, 'y', 0.25);
    for (const [y, z, h] of [[-4.6, 20.4, 2.4], [-3.2, 20.8, 3.2], [-1.6, 20.6, 3], [-0.4, 19.8, 2.4]]) m.sheet([0, y - 0.9, z - 0.6], [0, y + 1.1, z - 0.6], [0, y + 0.6, z + h], 1, 'r');
    m.sym(() => { m.ell(0.7, -5, 17.4, 0.6, 0.6, 1.4, 'r'); m.ell(1.45, -4.4, 19.6, 0.65, 0.75, 0.62, 'y'); m.ell(1.75, -4.9, 19.6, 0.28, 0.35, 0.4, 'k'); m.spine([[0.9, -5.4, 20.1, 0.3, 0.35], [2, -3.6, 20.7, 0.35, 0.4]], 'd'); });
  });
  m.part('jaw', joint, () => horn(m, [[0, -4.6, 18.2], [0, -6.4, 17.4]], 0.75, 'y', 0.25));
  const T0: Knot[] = [[0, 3.4, 8, 1.8, 1.8], [-0.6, 6.6, 5, 1.4, 1.4], [-3.6, 8.6, 3, 1.15, 1.15], [-7.6, 7, 3.4, 0.95, 0.95], [-9, 5, 6.6, 0.85, 0.85], [-8, 3.4, 9, 0.85, 0.85]];
  tail(m, T0, { crest: [7, 1.2, 'd'] }, () => { m.recolor((x, y, _z, c) => (c === 'b' ? (Math.sin((x - y) * 1.6) > 0.2 ? 'g' : 'd') : c)); m.spine([[-8, 3.8, 8.8, 0.9, 0.9], [-7.8, 2, 9.6, 1.3, 0.95], [-7.6, 0.2, 9.2, 0.7, 0.55]], 'g'); for (const x of [-8.6, -7]) m.ell(x, 1.5, 10.3, 0.4, 0.45, 0.4, 'r'); });
  m.pair('leg', [1.7, 1, 7.6], () => { m.spine([[1.6, 1, 8.2, 1.4, 1.7], [2.1, 0.4, 5.4, 0.8, 0.9]], 'b'); m.limb(2.1, 0.4, 5.4, 0.55, 2.2, 1, 1, 0.5, 'y'); for (const t of [-1, 0, 1]) { m.limb(2.2, 1, 0.8, 0.5, 2.2 + t * 1.5, -2 + Math.abs(t) * 0.6, 0.6, 0.4, 'y'); m.limb(2.2 + t * 1.5, -2 + Math.abs(t) * 0.6, 0.6, 0.36, 2.2 + t * 1.8, -3.2 + Math.abs(t) * 0.6, 0.3, 0.2, 'x'); } horn(m, [[2.2, 1, 1.2], [2.3, 2.8, 1.6]], 0.45, 'x'); });
  wings(m, { root: [1.9, 0, 12.6], elbow: [5.2, 1.4, 14], wrist: [7.4, 0.4, 19.4], tips: [[12.8, 2, 20], [13.2, 3.4, 13.8], [10, 4.2, 9], [6.4, 4, 7.4]], body: [1.9, 2.4, 9], skin: 'q', r: 0.7 });
  motions(m, root, joint, { wing: 0.22 });
});

// --- winged and flying ---

// プテラン: broad wings on one long finger each, a spear of a beak and a crest to match.
const PTERA = model((m) => {
  trunk(m, [[0, -3, 12.4, 1.5, 1.6], [0, -0.6, 12, 2.2, 2.3], [0, 3.4, 11, 1.4, 1.5], [0, 5, 10.6, 0.7, 0.7]], { plates: 0 });
  m.recolor((_x, _y, z, c) => (z < 11.6 ? 'l' : c));
  const root = neck(m, [[0, -2.4, 12.8, 1.4, 1.5], [0, -4.4, 14.8, 1, 1.1], [0, -4.4, 16.8, 0.9, 1]], { plates: 0 });
  const joint: V3 = [0, -4.8, 17.4];
  m.part('head', joint, () => {
    m.spine([[0, -4, 17.8, 1.2, 1.2], [0, -6, 18, 1.35, 1.3], [0, -8.4, 17.6, 0.8, 0.75], [0, -13.4, 16.6, 0.28, 0.3]], 'b');
    m.spine([[0, -8, 17.9, 0.75, 0.6], [0, -13.6, 16.7, 0.28, 0.28]], 'e');
    m.sheet([0, -6.6, 18.6], [0, -3.6, 18], [0, 2.4, 23.4], 0.9, 'p'); m.sheet([0, -3.6, 18], [0, -1, 19], [0, 2.4, 23.4], 0.9, 'p');
    m.sym(() => { m.ell(1.05, -6.4, 18.5, 0.55, 0.65, 0.5, 'y'); m.ell(1.3, -6.8, 18.5, 0.26, 0.3, 0.36, 'k'); m.spine([[0.6, -7.4, 19, 0.28, 0.3], [1.4, -5.4, 19.3, 0.3, 0.32]], 'd'); });
  });
  m.part('jaw', joint, () => m.spine([[0, -5, 17, 0.9, 0.6], [0, -8.6, 15.8, 0.55, 0.4], [0, -12.6, 14.4, 0.25, 0.25]], 'e'));
  m.pair('leg', [1, 3, 10.6], () => { m.spine([[1, 3, 10.6, 0.75, 0.8], [1.5, 4.4, 7.6, 0.5, 0.5], [1.6, 3.6, 5, 0.4, 0.4]], 'b'); for (const t of [-0.7, 0, 0.7]) m.limb(1.6, 3.6, 5, 0.36, 1.6 + t, 2, 4, 0.22, 'e'); });
  wings(m, { root: [1.6, -1.4, 13], elbow: [5.4, -0.4, 13.6], wrist: [9, -2, 17], tips: [[17.6, 2, 21.6], [13.6, 4.4, 13.6]], body: [1.2, 4, 10.8], skin: 'p', bone: 'b', r: 0.7 });
  m.part('tail', [0, 5, 10.6], () => m.limb(0, 4.6, 10.8, 0.7, 0, 8, 11, 0.3, 'b'));
  motions(m, root, joint, { wing: 0.28, hover: 1.4, lunge: 2.5 });
});

// The serpents: a part `body` lying in coils, and the neck that rears up out of it.
const swim = (m: Voxels, root: V3, joint: V3, o: { hover?: number; lunge?: number; pool?: boolean } = {}): void => {
  motions(m, root, joint, { hover: o.hover, pool: o.pool, lunge: o.lunge ?? 5, wing: 0.16 });
  const a = m.idle;
  [root, joint] = [scaled(m, root), scaled(m, joint)];
  m.idle = (t) => { const p = a(t), c = crane(root, joint, 0.05 * sn(t, 1, 0.1), 0.05 * sn(t), 0.03 * sn(t, 1, 0.35), 0.05 * sn(t, 1, 0.5)); return { ...p, ...c, 'fin.R': { rz: 0.12 * sn(t) }, 'fin.L': { rz: -0.12 * sn(t) } }; };
};
// A fan of rays with skin between them: a fin, an ear.
const fan = (m: Voxels, from: V3, tips: V3[], ray: string, skin: string, r = 0.45): void => {
  for (let i = 0; i < tips.length - 1; i++) { const d: V3 = [0, 1, 2].map((c) => (tips[i][c] + tips[i + 1][c]) * 0.42 + from[c] * 0.16) as V3; m.sheet(from, tips[i], d, 0.6, skin); m.sheet(from, d, tips[i + 1], 0.6, skin); }
  for (const t of tips) m.limb(...from, r, ...t, 0.26, ray);
};

// ミズチ: a water serpent coiled to strike, ears like fins, a sail down its back.
const SEASERPENT = model((m) => {
  const coil: Knot[] = [[8.6, -4.6, 3, 0.35, 0.35], [5.4, -6.6, 1.5, 0.9, 0.9], [0, -7.2, 1.7, 1.5, 1.5], [-5.6, -4.8, 2, 1.9, 1.9], [-7, 1, 2.2, 2.1, 2.1], [-3, 5.6, 2.8, 2.2, 2.2], [3, 5, 4.6, 2.2, 2.2], [5, 1.4, 7.6, 2.15, 2.15]];
  const up: Knot[] = [[5, 1.4, 7.6, 2.15, 2.15], [3, -0.4, 11.4, 2.05, 2.05], [-0.4, 0.4, 14.6, 1.85, 1.9], [-0.8, 0, 18, 1.6, 1.7], [0, -1.6, 20.6, 1.45, 1.5]];
  m.part('coil', [0, 0, 2], () => { m.spine(coil, 'b'); crest(m, coil, 12, 1.7, 'p', 0.12, 0.98, -0.6); fan(m, [8, -5.2, 2.6], [[11.4, -5, 2.4], [11.4, -4, 5], [9.4, -3, 6.6]], 'd', 'p'); });
  const root = neck(m, up, { plates: 11, crest: [8, 2, 'p'] });
  const joint: V3 = [0, -2.4, 21.2];
  head(m, { at: joint, s: 0.92, pitch: 0.1, horns: 'spear', cheeks: 0, eye: 'y' }, (T, _s, both) => both((k) => fan(m, T(1.7 * k, 0.4, 0.6), [T(4.6 * k, 1.6, 4), T(6.2 * k, 2.2, 1.2), T(5.2 * k, 2.4, -1.8), T(3 * k, 1.6, -3)], 'd', 'p')));
  m.pair('fin', [2, 0, 12.6], () => fan(m, [2.6, 0.2, 12.4], [[7.6, 1.6, 15.4], [9, 2.4, 12], [7.8, 2.2, 8.8]], 'd', 'p'));
  swim(m, root, joint);
});

// ウミオロチ: lord of the sea, its neck a tower out of the waves, a loop of its back and its tail breaking the water far behind.
const GREATSERPENT = model((m) => {
  water(m, 15.5, [[1, -3, 3.4], [-7, 5.4, 3], [6.8, 8, 2.4], [-12, 0.6, 1.8]], 'p');
  const pts: Knot[] = [[1, -1, 0.6, 3.4, 3.4], [2, 0, 6, 3.1, 3.2], [1.2, 1.2, 11.4, 2.7, 2.8], [-0.6, 0.4, 16.4, 2.3, 2.4], [-0.2, -2, 20.6, 2, 2.1]];
  const root = neck(m, pts, { plates: 13, crest: [10, 3, 'q'] });
  const joint: V3 = [0, -3, 21.6];
  head(m, { at: joint, s: 1.16, pitch: 0.14, horns: 'swept', cheeks: 0, eye: 'y', nose: 0.7, fangs: 1.2, open: 0.5 }, (T, _s, both) => both((k) => fan(m, T(1.8 * k, 0.4, 0.4), [T(4.4 * k, 2.4, 2.4), T(5.6 * k, 3, 0), T(4.6 * k, 2.8, -2.6), T(2.6 * k, 1.6, -3.8)], 'd', 'q')));
  m.part('coil', [0, 6, 2], () => {
    const loop: Knot[] = [[-7.6, 3, -0.4, 2.4, 2.4], [-7, 5, 5.4, 2.6, 2.6], [-2, 7.4, 8, 2.6, 2.6], [4, 8, 5.6, 2.3, 2.3], [6.8, 8, -0.4, 2, 2]];
    m.spine(loop, 'b'); crest(m, loop, 8, 2.6, 'q', 0.12, 0.88, 0.5);
    m.spine([[-12, 0.6, 0, 1.4, 1.4], [-13, 0.4, 4.4, 1, 1], [-12.2, 0.2, 7.6, 0.6, 0.6]], 'b'); fan(m, [-12.4, 0.2, 7], [[-16, 0.6, 9.6], [-13.6, 0.4, 12], [-10.4, 0, 11.4], [-8.8, 0, 8.6]], 'd', 'q');
  });
  m.pair('fin', [3, -1, 5], () => fan(m, [3.6, -1, 5.4], [[9.6, 0.4, 9], [11.2, 1, 5.4], [9.4, 0.8, 2.2]], 'd', 'q'));
  swim(m, root, joint, { pool: true });
});

// ミツクビ: three heads on three necks, each with a mind of its own.
const HYDRA = model((m) => {
  const torso: Knot[] = [[0, -4.4, 7.4, 3.6, 3.2], [0, -0.6, 7.6, 4.9, 4.5], [0, 4, 7.2, 4.3, 4], [0, 8, 6, 2.5, 2.5]];
  trunk(m, torso, { plates: 7, crest: [5, 2, 'd'] });
  const one = (part: string, pts: Knot[], yaw: number, s: number, open: number) => {
    const e = pts[pts.length - 1];
    m.part(part, [pts[0][0], pts[0][1], pts[0][2]], () => { m.spine(pts, 'b'); plates(m, pts, 9, 'l', 0.05, 0.96); crest(m, pts, 7, 1.5, 'd', 0.05, 0.92, -0.8); });
    head(m, { part, at: [e[0] + Math.sin(yaw) * 0.6, e[1] - 0.7, e[2] + 0.5], s, yaw, pitch: 0.14, open, horns: 'spear', cheeks: 1, eye: 'y' });
  };
  one('neck.C', [[0, -3.4, 9.4, 2.3, 2.4], [0, -4, 14, 1.75, 1.85], [0, -1.4, 18.6, 1.5, 1.6], [0, -2.6, 22.6, 1.35, 1.45]], 0, 0.95, 0.5);
  one('neck.R', [[2.6, -3.4, 8.6, 2, 2.1], [6.6, -5.4, 11.4, 1.6, 1.7], [8.6, -4, 15, 1.35, 1.45], [8, -5.4, 18, 1.25, 1.3]], 0.3, 0.86, 0.35);
  one('neck.L', [[-2.6, -3.4, 8.2, 2, 2.1], [-6.8, -6, 9.6, 1.6, 1.7], [-9.6, -5.6, 12.4, 1.35, 1.45], [-9.2, -7, 15.2, 1.25, 1.3]], -0.3, 0.86, 0.65);
  tail(m, [[0, 7, 6.4, 2.4, 2.4], [0, 11, 4, 1.6, 1.6], [2.6, 14.6, 2.6, 1, 1], [7, 15, 3.6, 0.4, 0.4]], { plates: 6, crest: [6, 1.6, 'd'] });
  foreleg(m, [3.6, -2.8, 6], { k: 1.2, out: 1.6, step: 1.2 });
  hindleg(m, [3.4, 4.6, 6.4], { k: 1.2, out: 1.6 });
  m.idle = (t) => ({ 'neck.C': { rx: 0.05 * sn(t), rz: 0.05 * sn(t, 1, 0.2) }, 'neck.R': { rx: 0.06 * sn(t, 1, 0.3), rz: 0.07 * sn(t, 1, 0.5) }, 'neck.L': { rx: 0.06 * sn(t, 1, 0.6), rz: 0.07 * sn(t, 1, 0.8) }, tail: { rz: 0.16 * sn(t) } });
  m.attack = (t) => { const w = windUp(t), h = strike(t); return { 'neck.C': { rx: -0.25 * w + 0.4 * h }, 'neck.R': { rx: -0.35 * w + 0.45 * h, rz: 0.2 * w }, 'neck.L': { rx: -0.35 * w + 0.45 * h, rz: -0.2 * w }, tail: { rz: 0.3 * h }, '*': { dy: 1.5 * w - 5 * h } }; };
});

// テンリュウ: the dragon of heaven, winding through the clouds, antlered and maned, a pearl in its claw.
const SKYDRAGON = model((m) => {
  m.part('cloud', [0, 0, 2], () => { for (const [x, y, z, r] of [[-7, 3, 2.4, 2.9], [-3.4, 4, 1.8, 2.5], [-10.4, 3.4, 1.8, 2.1], [6.4, 2, 2, 2.7], [10, 3, 1.6, 2.1], [2.8, 2.6, 1.6, 2]]) m.ell(x, y, z, r * 1.35, r, r * 0.8, 'w'); });
  const pts: Knot[] = [[14.4, 5, 20, 0.4, 0.4], [12.4, 5, 14.4, 1, 1], [7, 5.4, 9.8, 1.6, 1.6], [-0.6, 5.4, 8.6, 1.95, 1.95], [-7.6, 4.4, 11, 2.15, 2.15], [-10.4, 3.4, 16.6, 2.2, 2.2], [-7.4, 2.8, 22, 2.15, 2.15], [-1, 2, 23.4, 2.1, 2.1], [3.6, 0.6, 20.4, 2, 2]];
  m.part('coil', [0, 4, 14], () => {
    m.spine(pts, 'b'); plates(m, pts, 30, 'l', 0.06, 0.98, 0.66); crest(m, pts, 24, 1.9, 'p', 0.03, 0.97, -0.6);
    for (const [x, z, a] of [[1.6, 1.8, 0.4], [-1.6, 2.4, 0], [0, 3.4, 0.2]]) horn(m, [[14.2, 5, 19], [14.2 + x, 5 + a, 19 + z * 0.8], [14.6 + x * 1.7, 5, 19 + z * 1.5]], 1, 'p', 0.3);
    for (const [x, y, z, s] of [[-9, 3, 12.4, -1], [6.4, 4.4, 9, 1], [-6, 1.6, 21, -1]]) { m.spine([[x, y, z, 1.1, 1.2], [x + s * 1.6, y - 2, z - 2, 0.75, 0.75], [x + s * 1.2, y - 4, z - 1.8, 0.6, 0.6]], 'b'); for (const d of [-0.9, 0, 0.9]) horn(m, [[x + s * 1.2, y - 4, z - 1.8], [x + s * 1.2 + d, y - 5.4, z - 1.6], [x + s * 1.2 + d * 1.2, y - 6, z - 2.6]], 0.42, 'e'); }
  });
  const up: Knot[] = [[3.6, 0.6, 20.4, 2, 2], [4.8, -1.8, 18.2, 1.9, 1.9], [2.6, -4.2, 16.8, 1.7, 1.75], [0, -5.4, 16.8, 1.6, 1.6]];
  const root = neck(m, up, { plates: 0 }, () => { for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI * 1.5 - Math.PI * 0.25; horn(m, [[Math.cos(a) * 1.4, -4.6, 17 + Math.sin(a) * 1.4], [Math.cos(a) * 3.6, -3.4, 17.2 + Math.sin(a) * 3.8], [Math.cos(a) * 5.4, -1.4, 17.4 + Math.sin(a) * 5.4]], 1.15, i % 2 ? 'p' : 'q', 0.3); } });
  const joint: V3 = [0, -6, 17.4];
  head(m, { at: joint, s: 1.12, pitch: 0.06, horns: 'stag', cheeks: 0, eye: 'r', beard: 'p', open: 0.5, long: 0.9 }, (T, s, both) => both((k) => horn(m, [T(0.9 * k, -6.6, 0.4), T(2.8 * k, -7.6, 1.2), T(4.8 * k, -6, -1.2), T(5.4 * k, -5.4, -4.4)], 0.36 * s, 'y', 0.3)));
  m.part('pearl', [-6, -5, 12.6], () => { m.ell(-6, -5, 12.6, 1.8, 1.8, 1.8, 'j'); m.ell(-6.5, -6.3, 13.3, 0.6, 0.5, 0.6, 'w'); });
  swim(m, root, joint, { hover: 0.6 });
  const a = m.idle;
  m.idle = (t) => ({ ...a(t), pearl: { dz: 0.7 * sn(t, 1, 0.4) }, cloud: { dx: 0.5 * sn(t) }, coil: { dz: 0.3 * sn(t, 1, 0.2) } });
});

// ツキリュウ: a slender pale dragon wound round the crescent moon, its wings full of its light.
const MOONDRAGON = model((m) => {
  m.scale = 0.95;
  m.part('moon', [0, 3, 13], () => {
    for (let i = 0; i <= 30; i++) { const u = i / 30, a = -Math.PI * 0.62 + u * Math.PI * 1.3 + Math.PI * 0.72, r = 2.5 * Math.sin(u * Math.PI) ** 0.8 + 0.25; m.ell(Math.cos(a) * 8.4 , 3.4, 13.4 + Math.sin(a) * 8.4, r, Math.min(1.1, r), r, 'p'); }
  });
  const pts: Knot[] = [[10.4, 1.4, 6.4, 0.35, 0.35], [8.6, 0.4, 3.6, 0.8, 0.8], [3.8, -0.4, 2.2, 1.3, 1.3], [-2, 0.4, 3.4, 1.6, 1.6], [-5.6, 0.4, 7.4, 1.8, 1.8], [-4.6, 0, 12, 1.9, 1.9], [-0.6, -0.4, 14.6, 1.8, 1.8]];
  m.part('coil', [0, 0, 6], () => { m.spine(pts, 'b'); plates(m, pts, 16, 'l', 0.12, 0.98, 0.66); crest(m, pts, 13, 1.5, 'q', 0.06, 0.96, -0.6); m.sheet([10, 1.2, 5.6], [12.6, 1.6, 7], [10.8, 1.6, 10], 0.7, 'q'); });
  const root = neck(m, [[-0.6, -0.4, 14.6, 1.8, 1.8], [2, -1, 17, 1.5, 1.6], [1.4, -1.6, 20, 1.3, 1.4], [0.2, -3, 21.8, 1.2, 1.3]], { plates: 6, crest: [5, 1.5, 'q'] });
  const joint: V3 = [0, -3.8, 22.2];
  head(m, { at: joint, s: 0.85, pitch: 0.14, horns: 'high', horn: 'p', eye: 'q', cheeks: 2, long: 1.05, dark: 'd' });
  for (const [x, z, s] of [[-5.4, 9.4, -1], [-2, 14, -1]]) m.part('coil', [0, 0, 6], () => { m.spine([[x, -0.6, z, 0.95, 1], [x + s * 1.4, -2.6, z - 1.4, 0.65, 0.65], [x + s * 0.8, -4.2, z - 1.2, 0.5, 0.5]], 'b'); for (const d of [-0.7, 0, 0.7]) horn(m, [[x + s * 0.8, -4.2, z - 1.2], [x + s * 0.8 + d, -5.6, z - 1.6]], 0.36, 'e'); });
  wings(m, { root: [1.4, 0.6, 15.4], elbow: [5.6, 1.6, 16.6], wrist: [8.4, 0.6, 22], tips: [[15.4, 2, 24], [16.4, 3, 16.6], [13, 3.4, 11], [8, 3, 9]], body: [1.2, 1.4, 12], skin: 'q', bone: 'b', r: 0.7 });
  swim(m, root, joint, { hover: 0.8, lunge: 2.5 });
});

// ハネヘビ: the plumed serpent: a crown of feathers, wings in two colors, a fan at the end of its tail.
const FEATHERSERPENT = model((m) => {
  const feather = (a: V3, b: V3, w: number, c: string) => { const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, n: V3 = Math.abs(d[2]) > Math.abs(d[0]) ? [w, 0, (-d[0] / l) * w] : [(-d[2] / l) * w, 0, w], q: V3 = [a[0] + d[0] * 0.66, a[1] + d[1] * 0.66, a[2] + d[2] * 0.66]; m.sheet(a, [q[0] + n[0], q[1] + n[1], q[2] + n[2]], b, 0.65, c); m.sheet(a, [q[0] - n[0], q[1] - n[1], q[2] - n[2]], b, 0.65, c); };
  const pts: Knot[] = [[9, 5, 5.6, 0.5, 0.5], [5.6, 4.4, 2.6, 1, 1], [0, 3.6, 2.6, 1.5, 1.5], [-4.6, 3, 5.4, 1.8, 1.8], [-4.2, 2.2, 9.4, 1.95, 1.95], [0, 1.4, 11.6, 1.95, 1.95]];
  m.part('coil', [0, 2, 6], () => { m.spine(pts, 'b'); plates(m, pts, 13, 'l', 0.12, 0.98, 0.66); crest(m, pts, 10, 1.5, 'p', 0.1, 0.95, -0.6); [[13.6, 9.4, 'q'], [12.4, 11.6, 'p'], [14, 6.6, 'p'], [10, 12, 'q']].forEach(([x, z, c]) => feather([9, 5, 5.4], [x as number, 5, z as number], 1.1, c as string)); });
  const root = neck(m, [[0, 1.4, 11.6, 1.95, 1.95], [2.4, 0, 14.4, 1.7, 1.75], [1.2, -0.6, 17.4, 1.5, 1.55], [0, -2, 19.2, 1.4, 1.45]], { plates: 6 });
  const joint: V3 = [0, -2.8, 19.6];
  head(m, { at: joint, s: 0.95, pitch: 0.1, horns: 'none', cheeks: 0, eye: 'y', dark: 'q', long: 0.9 }, (T, _s, both) => { feather(T(0, 0.6, 1.6), T(0, 5, 8.4), 1.2, 'q'); both((k) => { feather(T(0.8 * k, 0.6, 1.8), T(3.4 * k, 4.4, 7.6), 1.1, 'p'); feather(T(1.4 * k, 0.6, 1.2), T(6 * k, 3.8, 5), 1.1, 'q'); feather(T(1.6 * k, 0.6, 0), T(6.4 * k, 3.2, 1.4), 1, 'p'); }); });
  m.pair('wing', [1.6, 0.8, 13], () => {
    const w: V3 = [7.4, 1, 18.6];
    [[15.6, 21.4], [16.6, 17.6], [15.8, 13.8], [13.6, 10.6], [10.6, 8.6], [7.4, 8]].forEach(([x, z], i) => { const a: V3 = [w[0] - i * 0.9, 1.4 + i * 0.2, w[2] - i * 0.8]; feather(a, [x, 2.6 + i * 0.3, z], 1.6, i % 2 ? 'q' : 'p'); });
    [[11.6, 17.4], [11.6, 14.4], [9.4, 12], [6.6, 10.6]].forEach(([x, z], i) => feather([w[0] - 0.6 - i * 1.2, 0.8, w[2] - 0.4 - i * 1.1], [x, 1.2, z], 1.3, 'b'));
    m.limb(1.6, 0.8, 13, 1, 4.6, 1, 14.6, 0.8, 'b'); m.limb(4.6, 1, 14.6, 0.8, ...w, 0.6, 'b');
  });
  swim(m, root, joint, { hover: 1, lunge: 2.5 });
});

// ナガクビ: a long-necked lord of the lake, four broad flippers, water breaking round it.
const PLESIO = model((m) => {
  water(m, 13, [[0, 2, 6.4]], 'q');
  trunk(m, [[0, -4, 3.4, 2.6, 2.2], [0, 0, 3.8, 4.8, 3.4], [0, 5, 3.4, 4.2, 3], [0, 8.6, 2.4, 1.8, 1.5]], { plates: 0, crest: [5, 1.3, 'd'] });
  const pts: Knot[] = [[0, -3.4, 4, 2.5, 2.4], [0, -6.4, 7.6, 1.9, 1.9], [0, -5.6, 13, 1.5, 1.55], [0, -4.4, 17.6, 1.3, 1.35], [0, -5.6, 21.4, 1.2, 1.25]];
  const root = neck(m, pts, { plates: 14, crest: [11, 1.2, 'd'] });
  m.recolor((x, y, z, c) => (c === 'b' && z > 4.6 && Math.sin(x * 1.6) * Math.sin(y * 1.6) > 0.5 ? 'd' : c));
  const joint: V3 = [0, -6.4, 22];
  head(m, { at: joint, s: 0.86, pitch: 0.16, horns: 'none', cheeks: 0, long: 1, fangs: 1.2, eye: 'y' }, (T, s) => m.sheet(T(0, -2, 2), T(0, 1.6, 1.4), T(0, 2.6, 4.6), 0.9 * s, 'd'));
  const flip = (n: string, y: number, b: number) => m.pair(n, [3.6, y, 3.4], () => { m.spine([[3.4, y, 3.4, 1.4, 1.1], [7, y + b, 3.4, 2, 0.75], [10.6, y + b * 2.6, 2.2, 0.9, 0.5]], 'b'); });
  flip('fin', -1.4, 0.8); flip('hind', 5.4, 1);
  tail(m, [[0, 8, 2.8, 1.6, 1.4], [0, 11.4, 2.6, 0.9, 0.9], [0.6, 13.4, 4.6, 0.5, 0.5]], {}, () => m.sheet([0.4, 12.4, 3.4], [0.6, 14.6, 5], [0.6, 13.6, 7.8], 0.8, 'd'));
  swim(m, root, joint, { pool: true });
});

// ウミトカゲ: the terror of the open sea, surging out of a wave with its jaws wide.
const MOSASAUR = model((m) => {
  m.scale = 0.9;
  water(m, 14, [[0, -3, 4.2], [0, 9.6, 2.4]], 'q');
  const torso: Knot[] = [[0, -5.4, 9.4, 2.7, 2.6], [0, -1.6, 7.6, 4, 3.8], [0, 3, 4.6, 3.8, 3.4], [0, 7, 1.6, 2.4, 2.4]];
  trunk(m, torso, { plates: 8, crest: [7, 1.7, 'd'] });
  m.recolor((x, y, z, c) => (c === 'b' && Math.sin(y * 1.8 + Math.abs(x) * 0.4 - z * 0.5) > 0.62 ? 'd' : c));
  const root = neck(m, [[0, -4.6, 9.2, 2.7, 2.6], [0, -8, 11.4, 2.2, 2.2]], { plates: 4, crest: [2, 1.6, 'd'] });
  const joint: V3 = [0, -8.4, 12];
  head(m, { at: joint, s: 1.12, pitch: -0.12, horns: 'none', long: 1.25, cheeks: 0, fangs: 1.05, open: 0.62, dark: 'd' }, (T, s, both) => both((k) => { for (const y of [-8.4, -7, -4.6]) m.limb(...T(0.9 * k, y, -0.2), 0.28 * s, ...T(0.95 * k, y, -1.3), 0.13 * s, 'w'); }));
  m.part('tail', [0, 10, 1], () => { m.spine([[0, 9.6, 0, 1.6, 1.6], [0.4, 12, 4.4, 1.2, 1.2], [0.6, 12.6, 8.4, 0.7, 0.7]], 'b'); fan(m, [0.6, 12.4, 7.4], [[0.6, 9.4, 14], [0.6, 12.6, 12], [0.6, 16.8, 13.6], [0.6, 15.6, 9]], 'd', 'd', 0.55); });
  const flip = (n: string, y: number, z: number) => m.pair(n, [3, y, z], () => m.spine([[2.8, y, z, 1.4, 1.1], [6.4, y + 0.6, z - 0.4, 2, 0.75], [10, y + 2.6, z + 0.6, 0.8, 0.5]], 'd'));
  flip('fin', -3, 6.4); flip('hind', 4.4, 3);
  swim(m, root, joint, { pool: true });
});

// ムゲンリュウ: a dragon without end: it winds through itself in a figure of eight, night on its back, a mane of light.
const ENDLESS = model((m) => {
  const pts: Knot[] = [];
  for (let i = 0; i <= 22; i++) { const u = i / 22, a = u * TAU * 0.955 + 0.12; const w = 1 + 1.35 * Math.min(1, u * 2.4); pts.push([Math.sin(a) * 11.6, 3 - Math.cos(a) * 1.8, 12.6 + Math.sin(a * 2) * 7.4, w, w]); }
  m.part('coil', [0, 2, 12], () => {
    m.spine(pts, 'b'); plates(m, pts, 40, 'l', 0.05, 0.97, 0.62); crest(m, pts, 30, 2, 'q', 0.02, 0.97, -0.6);
    m.recolor((x, y, z, c) => { if (c !== 'b') return c; const q = 2.6, a = Math.round(x / q), b = Math.round(y / q), d = Math.round(z / q), h = Math.abs(Math.sin(a * 12.9 + b * 78.2 + d * 37.7) * 43758.5) % 1; return h > 0.55 && Math.hypot(x - a * q, y - b * q, z - d * q) < 0.7 ? 'p' : c; });
  });
  const e = pts[pts.length - 1];
  const up: Knot[] = [[e[0], e[1], e[2], 2.35, 2.35], [-1.8, -0.8, 13.4, 2.2, 2.2], [0, -4, 15.4, 1.9, 1.9]];
  const root = neck(m, up, { plates: 0 }, () => { for (let i = 0; i < 10; i++) { const a = (i / 9) * Math.PI * 1.5 - Math.PI * 0.25; horn(m, [[Math.cos(a) * 1.5, -3.6, 15.6 + Math.sin(a) * 1.5], [Math.cos(a) * 4, -2.4, 15.8 + Math.sin(a) * 4], [Math.cos(a) * 6.2, -0.6, 16 + Math.sin(a) * 6]], 1.2, i % 2 ? 'p' : 'q', 0.3); } });
  const joint: V3 = [0, -4.8, 16];
  head(m, { at: joint, s: 1.12, pitch: 0.06, horns: 'swept', horn: 'p', eye: 'p', cheeks: 2, beard: 'q', open: 0.45, dark: 'q' }, (T, s, both) => both((k) => { horn(m, [T(1.6 * k, 0.4, 1.8), T(3.8 * k, 2, 4), T(4.4 * k, 3, 7)], 0.9 * s, 'p'); horn(m, [T(0.9 * k, -7, 0.3), T(2.8 * k, -8, 0.8), T(4.6 * k, -6.4, -1.6), T(5 * k, -5.6, -4.6)], 0.36 * s, 'p', 0.3); }));
  swim(m, root, joint, { hover: 0.8, lunge: 2.5 });
});

// ホネリュウ: a dragon's skeleton that walks: bare skull and ribs, tattered wings, cold fire where its heart was.
const BONE = model((m) => {
  const spineOf = (pts: Knot[], n: number, h: number) => { m.spine(pts.map((p) => [p[0], p[1], p[2], p[3] * 0.55, p[4] * 0.55] as Knot), 'd'); for (let i = 0; i < n; i++) { const q = along(pts, (i + 0.5) / n); m.ell(...q.p, q.w, Math.min(0.75, q.w), q.h, 'b'); m.limb(...q.p, 0.5, q.p[0], q.p[1] - q.under[1] * (q.h + h) + 0.5, q.p[2] - q.under[2] * (q.h + h), 0.28, 'b'); } };
  const back: Knot[] = [[0, -4.6, 13.4, 1.1, 1.1], [0, -1, 13.8, 1.15, 1.15], [0, 3, 12.8, 1.1, 1.1], [0, 6.4, 11.6, 1.1, 1.1]];
  spineOf(back, 9, 1.3);
  for (let i = 0; i < 6; i++) m.sym(() => { const y = -4.4 + i * 1.7, w = 3.5 - Math.abs(i - 1.6) * 0.35, z = 13.4 - i * 0.2; m.spine([[0.6, y, z, 0.42, 0.42], [w, y + 0.2, z - 1.6, 0.42, 0.42], [w * 0.95, y - 0.2, z - 4.6, 0.38, 0.38], [w * 0.3, y - 0.8, z - 6.6 + i * 0.25, 0.32, 0.32]], 'b'); });
  m.part('heart', [0, -1.4, 10.4], () => { m.ell(0, -1.4, 10.4, 1.5, 1.7, 1.6, 'p'); horn(m, [[0, -1.4, 11], [0, -0.6, 12.4], [0, 0.4, 13.4]], 1, 'p', 0.3); });
  const nk: Knot[] = [[0, -4.4, 13.4, 1.1, 1.1], [0, -7.4, 15.8, 1, 1], [0, -7.6, 19.4, 0.95, 0.95], [0, -8.4, 22, 0.9, 0.9]];
  const root: V3 = [0, -4.4, 13.4], joint: V3 = [0, -9, 22.6];
  m.part('neck', root, () => spineOf(nk, 9, 0.8));
  head(m, { at: joint, s: 1, pitch: 0.16, horns: 'swept', horn: 'd', cheeks: 1, eye: 'k', open: 0.55, dark: 'b', fangs: 1.2 }, (T, s, both) => both((k) => { m.ell(...T(1.55 * k, -3.2, 1.6), 0.95 * s, 1 * s, 0.85 * s, 'k'); m.ell(...T(1.95 * k, -3.7, 1.6), 0.55 * s, 0.6 * s, 0.5 * s, 'p'); m.ell(...T(1.5 * k, -0.4, 0.6), 0.9 * s, 1 * s, 0.6 * s, 'k'); }));
  const tl: Knot[] = [[0, 6, 11.6, 1.1, 1.1], [0.4, 10, 8.4, 0.95, 0.95], [2.8, 13.6, 5.6, 0.8, 0.8], [7, 14.4, 5.4, 0.65, 0.65], [10, 12.8, 7.4, 0.45, 0.45]];
  m.part('tail', [0, 6, 11.6], () => spineOf(tl, 14, 0.6));
  const leg = (n: string, x: number, y: number, z: number, b: number) => m.pair(n, [x, y, z], () => {
    const knee: V3 = [x + 1, y - b * 2, z * 0.54], hock: V3 = [x + 1.3, y + b * 1.6, z * 0.27], foot: V3 = [x + 1.3, y - 0.6, 0.9];
    m.limb(x, y, z, 0.75, ...knee, 0.6, 'b'); m.ell(...knee, 0.95, 0.95, 0.95, 'b'); m.limb(...knee, 0.55, ...hock, 0.5, 'b'); m.ell(...hock, 0.75, 0.75, 0.75, 'b'); m.limb(...hock, 0.48, ...foot, 0.5, 'b');
    for (const t of [-1, 0, 1]) { m.limb(...foot, 0.42, foot[0] + t * 1.3, foot[1] - 2.2, 0.6, 0.36, 'b'); m.limb(foot[0] + t * 1.3, foot[1] - 2.2, 0.7, 0.36, foot[0] + t * 1.5, foot[1] - 3.5, 0.3, 0.2, 'd'); }
  });
  leg('leg', 2.2, -3.4, 11.4, -1); leg('hind', 1.8, 5.8, 11, 1);
  m.ell(0, 6, 11.4, 2.2, 1.6, 1.4, 'b');
  // (what is left of the skin, in rags)
  m.pair('wing', [1.4, -2, 14.6], () => {
    const e: V3 = [5, 0.8, 19.6], w: V3 = [7, -2.4, 25.4], tips: V3[] = [[11, 5, 28.8], [12.4, 11.4, 25], [11.4, 14.4, 19], [8.6, 12.6, 14]];
    tips.slice(0, 3).forEach((t, i) => { const u = tips[i + 1], c = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; m.sheet(w, c(w, t, 0.8), c(w, u, 0.42), 0.6, 'q'); m.sheet(c(w, u, 0.5), c(w, u, 0.86), c(w, t, 0.55), 0.6, 'q'); });
    m.limb(1.4, -2, 14.6, 0.8, ...e, 0.6, 'b'); m.ell(...e, 0.95, 0.95, 0.95, 'b'); m.limb(...e, 0.6, ...w, 0.5, 'b'); m.ell(...w, 0.85, 0.85, 0.85, 'b');
    for (const t of tips) m.limb(...w, 0.45, ...t, 0.3, 'b');
  });
  motions(m, root, joint);
  const a = m.idle;
  m.idle = (t) => ({ ...a(t), heart: { sx: 1 + 0.12 * sn(t, 2), sz: 1 + 0.12 * sn(t, 2) } });
});

// タマゴリュウ: a hatchling bursting out of its shell, claws on the rim, a bit of it still for a hat.
const EGGDRAGON = model((m) => {
  m.lathe(0, 0.6, [[0, 2.6], [1.4, 4.4], [4, 5.7], [6.6, 5.8], [8, 5.6]], 'w');
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, b = ((i + 1) / 9) * TAU, c = (a + b) / 2, P = (q: number, r: number, z: number): V3 => [Math.cos(q) * r, 0.6 + Math.sin(q) * r, z]; m.sheet(P(a, 5.2, 7.4), P(b, 5.2, 7.4), P(c, 5.5, 9.6 + (i % 3) * 0.7), 1.1, 'w'); }
  m.recolor((x, y, z, c) => { for (const [a, b, d, r] of [[-3.6, -3.6, 3.6, 1.5], [3.4, -4, 5.6, 1.3], [0.6, -5, 2.4, 1.1], [5, 1.6, 3.4, 1.5], [-5, 2, 6, 1.4]]) if (Math.hypot(x - a, y - b, z - d) < r + 0.3) return 'p'; return c; });
  const root = neck(m, [[0, 0.4, 7.6, 2.8, 2.6], [0, 0, 10.4, 2.2, 2.1]], { plates: 0 });
  const joint: V3 = [0, 0, 12.4];
  head(m, { at: joint, s: 1.3, pitch: 0.06, horns: 'none', long: 0.55, look: 1.1, cheeks: 1, fangs: 0.6, open: 0.42 }, (T, s, both) => { both((k) => horn(m, [T(1.4 * k, 0.2, 2), T(2.4 * k, 1.2, 3.4)], 0.8 * s, 'e', 0.3)); const p = T(0.2, 0.2, 2.7); m.ell(p[0], p[1], p[2], 2.2 * s, 2 * s, 1.3 * s, 'w'); for (const [x, y] of [[1.4, -1], [-1, -1.6], [-1.7, 0.6], [0.4, 1.8]]) { const q = T(x, y, 2.6), u = T(x * 1.45, y * 1.4, 1.6); m.limb(...q, 0.7 * s, ...u, 0.3, 'w'); } });
  m.pair('arm', [3.6, -2, 8.4], () => { m.spine([[2.6, -1.6, 8.6, 1, 1], [3.9, -3.6, 10, 0.95, 0.95]], 'b'); for (const d of [-0.8, 0, 0.8]) horn(m, [[3.9 + d * 0.7, -4, 10], [4.1 + d, -5.2, 9.4], [4.1 + d, -5.4, 8.4]], 0.42, 'e'); });
  m.idle = (t) => ({ ...crane(root, joint, 0.05 * sn(t), 0.08 * sn(t, 1, 0.2), 0, 0.06 * sn(t, 2)), '*': { rz: 0.06 * sn(t), ry: 0.03 * sn(t, 1, 0.25) } });
  m.attack = (t) => ({ ...hopAttack(6)(t), ...crane(root, joint, 0.25 * strike(t) - 0.15 * windUp(t), 0, 0, 0.25 * windUp(t)) });
});

export const DRAGONS: Record<string, Voxels> = {
  elderdragon: ELDER, kingdragon: KING, wyvern: WYVERN, icedragon: ICE, crystaldragon: CRYSTAL, volcanodragon: VOLCANO, mossdragon: MOSS, stardragon: STAR,
  jeweldragon: JEWEL, wyrmling: WYRMLING, dragonturtle: TURTLE, tricera: TRICERA, ankylo: ANKYLO, stego: STEGO, qilin: QILIN, lizard: LIZARD,
  salamander: SALAMANDER, gecko: GECKO, chameleon: CHAMELEON, sandworm: SANDWORM, trex: TREX, raptor: RAPTOR, spino: SPINO, domehead: DOMEHEAD,
  trumpeter: TRUMPETER, frilled: FRILLED, cockatrice: COCKATRICE, ptera: PTERA, seaserpent: SEASERPENT, greatserpent: GREATSERPENT, hydra: HYDRA,
  skydragon: SKYDRAGON, moondragon: MOONDRAGON, featherserpent: FEATHERSERPENT, plesio: PLESIO, mosasaur: MOSASAUR, endless: ENDLESS,
  bonedragon: BONE, eggdragon: EGGDRAGON,
};
