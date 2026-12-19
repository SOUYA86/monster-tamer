// Still more models made for this game: plants, bugs and water creatures.
// Same conventions as NewModels.ts (x right, front is -y, z up; units of 24 x 24 x 28).
import type { Voxels } from './Voxel';
import { TAU, sn, hump, windUp, strike, model, walk, hopAttack } from './NewModels';

const legs6 = (t: number, k = 0.3): Record<string, { rx: number }> => {
  const s = sn(t, 3);
  return { 'leg.R': { rx: k * s }, 'leg.L': { rx: -k * s }, 'mid.R': { rx: -k * s }, 'mid.L': { rx: k * s }, 'hind.R': { rx: k * s }, 'hind.L': { rx: -k * s } };
};
const lunge = (dist = 8) => (t: number) => {
  const w = windUp(t);
  const h = strike(t);
  return { '*': { dy: 2 * w - dist * h, dz: 2 * hump(t, 0.3, 0.5, 0.8) } };
};

// =====================================================================================
// Plants

// ニンジャン: a carrot walking on its root-tips, leafy top tied like a headband.
const CARROT = model((m) => {
  m.pair('leg', [1, 0, 3], () => m.limb(1, 0, 3, 0.4, 1.4, -0.4, 0.3, 0.25, 'b'));
  m.lathe(0, 0, [[1.6, 0.6], [4, 2.2], [11, 3.2], [12.4, 3]], 'b');
  for (const z of [5, 7.4, 9.6]) m.tint(-4, -4, z, 4, 4, z + 0.3, 'd');
  m.part('top', [0, 0, 12.4], () => {
    for (const [x, y] of [[0, 0], [-1.4, 0.4], [1.4, 0.4], [0, 1.2], [-0.6, -0.8]]) m.limb(x * 0.5, y * 0.5, 12.4, 0.4, x * 2.6, y * 2 + 0.4, 18, 0.8, 'g');
  });
  m.box(-3.4, -3.4, 10.4, 3.4, 3.4, 11.2, 'p');
  m.beam(2.6, 2.8, 10.8, 4.4, 5, 9, 1, 0.3, 'p', 0.6);
  m.pair('arm', [2.6, -0.6, 8], () => m.limb(2.6, -0.4, 8, 0.4, 3.6, -1.6, 5.6, 0.3, 'g'));
  m.sym(() => m.paintFront(1, 8.4, 'k', 0.6, 0.7));
  m.idle = (t) => ({ ...walk(t, { leg: 0.4, lift: 0.6, arm: 0.5, bob: 0.4 }), top: { rz: 0.2 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: 0.5 * w - 1.6 * h }, '*': { dy: -8 * h, rz: 0.3 * h } };
  };
});

// ナスビン: a glossy eggplant with a spiky green cap and a lazy look.
const EGGPLANT = model((m) => {
  m.pair('leg', [1.4, 0, 2], () => m.limb(1.4, 0, 2.6, 0.6, 1.6, -0.4, 0.3, 0.5, 'g'));
  m.hull(0, 0.4, [[1.4, 2.4, 2.4], [5, 3.6, 3.6], [9, 3, 3], [12.6, 1.8, 1.8], [13.6, 1.2, 1.2]], 'b');
  m.part('cap', [0, 0.4, 13], () => {
    m.ell(0, 0.4, 13.4, 2, 2, 0.8, 'g');
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.3;
      m.limb(Math.cos(a) * 1.4, 0.4 + Math.sin(a) * 1.4, 13.2, 0.4, Math.cos(a) * 2.8, 0.4 + Math.sin(a) * 2.8, 11.4, 0.15, 'g');
    }
    m.rod(0, 0.4, 13.8, 0.6, 0.8, 16, 0.5, 'g');
  });
  m.sym(() => m.paintFront(1.2, 8.4, 'w', 1, 0.6));
  m.sym(() => m.paintFront(1.4, 8.4, 'k', 0.6, 0.4));
  m.paintFront(-0.8, 6.6, 'k', 1.6, 0.3);
  m.ell(-1.6, -3.2, 8.6, 0.6, 0.3, 1.4, 'l');
  m.idle = (t) => ({ ...walk(t, { leg: 0.3, lift: 0.4, bob: 0.3 }), cap: { rz: 0.1 * sn(t, 0.5) } });
  m.attack = hopAttack(7);
});

// トマトン: a round red tomato, its star-shaped calyx like a crown.
const TOMATO = model((m) => {
  m.ell(0, 0, 5.4, 5, 5, 4.4, 'b');
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    m.tint(Math.cos(a) * 4.6 - 0.2, Math.sin(a) * 4.6 - 0.2, 7, Math.cos(a) * 4.6 + 0.2, Math.sin(a) * 4.6 + 0.2, 9, 'd');
  }
  m.part('crown', [0, 0, 9.6], () => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      m.beam(0, 0, 9.8, Math.cos(a) * 3, Math.sin(a) * 3, 10.6, 1, 0.4, 'g', 1.4);
    }
    m.rod(0, 0, 9.6, 0, 0, 11.8, 0.4, 'g');
  });
  m.ell(-2, -3.6, 7.4, 1, 0.4, 0.6, 'l');
  m.sym(() => m.paintFront(1.4, 5.6, 'k', 0.6, 0.8));
  m.paintFront(-1, 3.6, 'k', 2, 0.4);
  m.idle = (t) => ({ '*': { sz: 1 + 0.05 * sn(t), dz: 0.4 * Math.abs(sn(t)) }, crown: { rz: 0.1 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { sz: 1 - 0.2 * w + 0.2 * h, sx: 1 + 0.15 * w, dy: -7 * h } };
  };
});

// トウモロン: an ear of corn peeking out of its husk, silk hair on top.
const CORN = model((m) => {
  m.pair('husk', [0, 0, 2], () => m.beam(1.2, 0.6, 0, 3.2, 0.6, 13, 3, 0.4, 'g', 3));
  m.beam(0, 2.6, 0, 0, 3.6, 12, 3, 0.4, 'g', 3);
  m.lathe(0, 0, [[0.6, 1.8], [3, 2.6], [11, 2.4], [14, 1.2]], 'b');
  for (let z = 1.6; z < 13.6; z += 1.1) m.tint(-3, -3, z, 3, 3, z + 0.25, 'd');
  for (let i = -2; i <= 2; i++) m.tint(i * 1.1 - 0.15, -3, 1, i * 1.1 + 0.15, -1.6, 14, 'd');
  m.part('silk', [0, 0, 14], () => {
    for (const x of [-1, -0.4, 0.3, 1]) m.limb(x, 0, 14, 0.3, x * 3, 0.6, 17, 0.2, 'p');
  });
  m.sym(() => m.paintFront(0.8, 9, 'k', 0.6, 0.8));
  m.paintFront(-0.6, 7.2, 'r', 1.2, 0.4);
  m.idle = (t) => ({ silk: { rz: 0.2 * sn(t) }, 'husk.R': { ry: 0.1 * sn(t) }, 'husk.L': { ry: -0.1 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'husk.R': { ry: -0.6 * h }, 'husk.L': { ry: 0.6 * h }, '*': { dy: -7 * h, rx: 0.2 * w - 0.3 * h } };
  };
});

// スイカン: a round striped watermelon with a slice cut out as its grinning mouth.
const WATERMELON = model((m) => {
  m.ell(0, 0, 6, 6, 5.6, 5.4, 'b');
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    m.tint(Math.cos(a) * 5.4 - 0.6, Math.sin(a) * 5.4 - 0.6, 0, Math.cos(a) * 5.4 + 0.6, Math.sin(a) * 5.4 + 0.6, 12, 'd');
  }
  m.tint(-3.6, -6, 3, 3.6, -3.2, 5, 'w');
  m.tint(-3, -6, 3.4, 3, -3.4, 4.8, 'p');
  m.sym(() => m.paintFront(1.2, 3.8, 'k', 0.4, 0.5));
  m.sym(() => m.paintFront(2, 7.4, 'k', 0.8, 1.2));
  m.part('vine', [0, 0, 11], () => {
    m.limb(0, 0, 11, 0.3, 0.6, 0.6, 13, 0.25, 'g');
    m.beam(0.6, 0.6, 13, 3, 1, 13.6, 1.8, 0.3, 'g', 1);
  });
  m.idle = (t) => ({ '*': { ry: 0.1 * sn(t), dz: 0.4 * Math.abs(sn(t)) }, vine: { rz: 0.2 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { rx: -0.9 * h, dy: -8 * h, dz: 1.5 * w } };
  };
});

// イチゴン: a strawberry with seeds for freckles and a leafy hat.
const STRAWBERRY = model((m) => {
  m.pair('leg', [1, 0, 2], () => m.limb(1, 0, 2, 0.4, 1.2, -0.4, 0.3, 0.4, 'g'));
  m.lathe(0, 0, [[1.4, 1], [4, 3.4], [8, 4.2], [10.4, 3.6], [11.2, 2.4]], 'b');
  for (const [a, z] of [[0, 4], [0.7, 6], [1.4, 4.6], [2.1, 7], [2.8, 5], [3.5, 8.4], [4.2, 3.6], [4.9, 6.4], [5.6, 8.8], [-0.4, 9]]) {
    m.ell(Math.cos(a) * (2.6 + z * 0.15), Math.sin(a) * (2.6 + z * 0.15), z, 0.3, 0.3, 0.4, 'y');
  }
  m.part('hat', [0, 0, 11], () => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      m.beam(0, 0, 11.2, Math.cos(a) * 4, Math.sin(a) * 4, 10.4, 1.6, 0.4, 'g', 1.6);
    }
    m.rod(0, 0, 11, 0, 0, 13.4, 0.4, 'g');
  });
  m.sym(() => m.paintFront(1.2, 7.6, 'k', 0.6, 0.7));
  m.sym(() => m.paintFront(2.2, 6.4, 'q', 0.8, 0.4));
  m.idle = (t) => ({ ...walk(t, { leg: 0.3, lift: 0.5, bob: 0.4 }), hat: { rz: 0.12 * sn(t) } });
  m.attack = hopAttack(7);
});

// ダイコン: a big white radish, legs split at the bottom, a bush of leaves on top.
const DAIKON = model((m) => {
  m.pair('leg', [1.4, 0, 4], () => m.limb(1.4, 0, 4.6, 1.2, 2.2, -0.2, 0.4, 0.4, 'b'));
  m.lathe(0, 0, [[3, 2.4], [8, 3], [14, 2.8], [16, 2.4]], 'b');
  m.tint(-3, -3, 13, 3, 3, 16, 'g');
  for (const z of [6, 9.4]) m.tint(-3.2, -3.2, z, 3.2, 3.2, z + 0.2, 'l');
  m.part('leaves', [0, 0, 16], () => {
    for (const [x, y, h] of [[0, 0, 6], [-2.4, 0.6, 4.6], [2.4, 0.6, 4.6], [-1.2, 1.6, 5], [1.2, -1.4, 5.4]]) {
      m.beam(x * 0.3, y * 0.3, 16, x, y, 16 + h, 1.8, 0.4, 'g', 1.6);
    }
  });
  m.pair('arm', [2.8, 0, 11], () => m.limb(2.8, 0, 11, 0.6, 4, -1, 8.4, 0.4, 'b'));
  m.sym(() => m.paintFront(1, 11.4, 'k', 0.5, 0.7));
  m.paintFront(-0.8, 10, 'k', 1.6, 0.3);
  m.idle = (t) => ({ ...walk(t, { leg: 0.3, lift: 0.5, arm: 0.3, bob: 0.3 }), leaves: { rz: 0.15 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'leg.R': { rx: 0.4 * w - 1.4 * h }, '*': { dy: -7 * h, rx: 0.2 * h } };
  };
});

// アサガオン: a morning glory climbing a bamboo pole, its trumpet flower as a face.
const ASAGAO = model((m) => {
  m.rod(0, 1.6, 0, 0, 1.6, 16, 0.4, 'n');
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU * 2.5;
    m.ell(Math.cos(a) * 0.8, 1.6 + Math.sin(a) * 0.8, i * 0.9, 0.3, 0.3, 0.6, 'g');
  }
  for (const [x, z] of [[1.6, 4], [-1.8, 7.4], [1.8, 11]]) m.ell(x, 1.4, z, 1.6, 0.3, 1.2, 'g');
  m.part('flower', [0, 0, 13], () => {
    m.hull(0, 0, [[13, 0.6, 0.6, 0], [14, 1.2, 1.2, -1], [15, 3, 3, -2.2], [15.6, 4, 4, -2.4]], 'b', 2);
    m.tint(-1.4, -6, 12, 1.4, -1, 16, 'w');
    m.tint(-0.6, -6, 12, 0.6, -1, 16, 'p');
  });
  m.ell(-3, 0.6, 9.4, 1, 1, 1.2, 'p');
  m.sym(() => m.paintFront(1.2, 15, 'k', 0.5, 0.6));
  m.idle = (t) => ({ flower: { rz: 0.1 * sn(t, 0.5), rx: 0.08 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { flower: { rx: -0.3 * w + 0.5 * h, dy: -4 * h } };
  };
});

// イガグリ: a spiky chestnut burr split open, the glossy nut peeking out with eyes.
const CHESTNUT = model((m) => {
  m.ell(0, 0, 5, 5, 5, 4.6, 'b');
  for (let i = 0; i < 40; i++) {
    const u = (i * 0.618) % 1;
    const v = (i / 40) * 0.9 + 0.05;
    const a = u * TAU;
    const p = Math.acos(1 - 2 * v);
    const x = Math.cos(a) * Math.sin(p);
    const y = Math.sin(a) * Math.sin(p);
    const z = Math.cos(p);
    if (y < -0.5 && z > -0.2 && z < 0.7) continue;
    m.rod(x * 4.4, y * 4.4, 5 + z * 4, x * 6.6, y * 6.6, 5 + z * 6.4, 0.2, 'l');
  }
  m.tint(-3.4, -6, 4, 3.4, -3.4, 8, 'd');
  m.ell(0, -2.6, 5.6, 2.8, 1.6, 2.4, 'p');
  m.ell(0, -2.8, 7.4, 1, 1, 0.6, 'q');
  m.sym(() => m.paintFront(1, 5.4, 'k', 0.5, 0.6));
  m.idle = (t) => ({ '*': { rz: 0.06 * sn(t), dz: 0.3 * Math.abs(sn(t)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { rx: -0.9 * h, sz: 1 - 0.15 * w, dy: -8 * h, dz: 2 * hump(t, 0.25, 0.45, 0.7) } };
  };
});

// サヤマメ: a pea pod split open, three round peas sitting in it like brothers.
const PEAPOD = model((m) => {
  m.scale = 1.4;
  m.hull(0, 0, [[0.6, 1.6, 1.6, 0], [1.6, 2.2, 6, 0], [3, 2.4, 6.6, 0], [3.6, 1, 6.2, 0]], 'b', 2.4);
  m.tint(-1.6, -7, 2.4, 1.6, 7, 4, 'd');
  m.limb(0, 6.4, 2.4, 0.4, 0, 8, 4.6, 0.2, 'd');
  m.part('peas', [0, 0, 4], () => {
    for (const [y, h] of [[-3.4, 0], [0, 0.4], [3.4, 0]]) {
      m.ell(0, y, 4.8 + h, 1.8, 1.7, 1.8, 'l');
    }
  });
  for (const y of [-3.4, 0, 3.4]) m.ell(0, y - 1.4, 5.2 + (y === 0 ? 0.4 : 0), 0.9, 0.4, 0.3, 'l');
  m.sym(() => m.paintFront(0.5, 5.2, 'k', 0.4, 0.5));
  m.idle = (t) => ({ peas: { dz: 0.4 * Math.max(0, sn(t, 2)) }, '*': { rz: 0.05 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { peas: { dz: 3 * w + 2 * h, dy: -7 * h } };
  };
});

// ヤナギ: a weeping willow, long hanging fronds over a dark hollow face in its trunk.
const WILLOW = model((m) => {
  m.scale = 1.1;
  m.lathe(0, 1, [[0, 3.4], [2, 2.4], [10, 2], [14, 2.4]], 'n');
  m.ell(0, -1, 8, 1.6, 0.5, 2, 'k');
  m.sym(() => m.paintFront(1, 10.4, 'p', 0.6, 0.6));
  m.part('fronds', [0, 1, 15], () => {
    m.ell(0, 1, 16, 6, 5, 2.6, 'b');
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      const r = 5 + (i % 2) * 0.6;
      m.beam(Math.cos(a) * r * 0.8, 1 + Math.sin(a) * r * 0.7, 16, Math.cos(a) * r, 1 + Math.sin(a) * r * 0.8, 5 + (i % 3) * 2, 1.2, 0.4, i % 3 ? 'b' : 'l');
    }
  });
  m.ell(0, 1, 0.5, 4.6, 3.6, 0.5, 'd');
  m.idle = (t) => ({ fronds: { rz: 0.08 * sn(t, 0.5), dx: 0.5 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { fronds: { rx: 0.2 * w - 0.4 * h, dy: -4 * h }, '*': { dy: -3 * h } };
  };
});

// オオハナビラ: a giant five-petalled flower lying on the ground, a dark well in its middle.
const RAFFLESIA = model((m) => {
  m.scale = 1.15;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU - Math.PI / 2;
    m.hull(Math.cos(a) * 5, Math.sin(a) * 5, [[0, 2.6, 2.6], [1.4, 3.2, 3.2], [2.2, 2.6, 2.6]], 'b', 2);
    for (const [dx, dy] of [[0.8, 0.4], [-1.2, -0.6], [0.2, -1.6], [-0.4, 1.4]]) m.paintTop(Math.cos(a) * 5 + dx - 0.3, Math.sin(a) * 5 + dy - 0.3, 'w', 0.8, 0.8);
  }
  m.lathe(0, 0, [[0, 3.6], [3, 3.8], [4.4, 3.6], [4.6, 2.6]], 'd');
  m.cyl(0, 0, 3.8, 4.6, 2.4, 'k');
  m.part('spikes', [0, 0, 4], () => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      m.cone(Math.cos(a) * 1.2, Math.sin(a) * 1.2, 3.6, 6.2, 0.4, 'p');
    }
  });
  m.sym(() => m.paintFront(1.6, 3.2, 'y', 0.8, 0.6));
  m.idle = (t) => ({ spikes: { sz: 1 + 0.1 * sn(t) }, '*': { sz: 1 + 0.02 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { spikes: { dz: 3 * h, sz: 1 + 0.6 * h }, '*': { sz: 1 + 0.1 * w } };
  };
});

// =====================================================================================
// Bugs

// コオロギン: a cricket fiddling a tune on its raised wings, long back legs folded.
const CRICKET = model((m) => {
  m.scale = 1.4;
  m.ell(0, 1, 3.4, 2, 4, 1.6, 'b');
  m.part('wings', [0, 0, 5], () => {
    m.sym(() => m.beam(0.4, -0.8, 4.6, 1.6, 5, 7, 2, 0.3, 'd', 1));
  });
  m.pair('leg', [1.4, -2, 3], () => m.limb(1.4, -2, 3, 0.3, 2.6, -3.4, 0.2, 0.2, 'b'));
  m.pair('mid', [1.6, 0, 3], () => m.limb(1.6, 0, 3, 0.3, 3.4, 0, 0.2, 0.2, 'b'));
  m.pair('hind', [1.6, 2.4, 3], () => {
    m.limb(1.6, 2.4, 3, 0.7, 2.6, 0.6, 6.6, 0.5, 'b');
    m.limb(2.6, 0.6, 6.6, 0.3, 2.8, 5.6, 0.3, 0.2, 'b');
  });
  m.part('head', [0, -2.6, 4], () => {
    m.ell(0, -3.4, 4.4, 1.8, 1.6, 1.8, 'b');
    m.sym(() => m.limb(0.6, -4.6, 5.4, 0.15, 3, -7, 11, 0.1, 'd'));
  });
  m.sym(() => m.paintFront(1, 5, 'y', 0.6, 0.6));
  m.idle = (t) => ({ wings: { rx: 0.08 * sn(t, 6), dz: 0.2 * sn(t, 6) }, head: { rz: 0.05 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { dy: -9 * h, dz: 5 * hump(t, 0.25, 0.45, 0.75) }, 'hind.R': { rx: 0.5 * w - 0.6 * h }, 'hind.L': { rx: 0.5 * w - 0.6 * h } };
  };
});

// アメンボン: a water strider skating on four very long legs over a ripple.
const STRIDER = model((m) => {
  m.scale = 1.1;
  m.ell(0, 0, 0.3, 9, 9, 0.3, 'p');
  m.lathe(0, 0, [[0.3, 7], [0.5, 6.6]], 'l');
  m.lathe(0, 0, [[0.3, 4], [0.5, 3.6]], 'p');
  m.part('body', [0, 0, 4], () => {
    m.ell(0, 1.4, 4.4, 0.9, 4.6, 0.7, 'b');
    m.ell(0, -3.6, 4.6, 0.8, 1, 0.7, 'b');
    m.pair('leg', [0.6, -2.6, 4.4], () => m.limb(0.6, -2.6, 4.4, 0.2, 2, -4.6, 3.6, 0.15, 'd'));
    m.pair('mid', [0.6, 0, 4.4], () => {
      m.limb(0.6, 0, 4.4, 0.2, 5, -2, 6, 0.15, 'd');
      m.limb(5, -2, 6, 0.15, 9.4, -6, 0.6, 0.12, 'd');
    });
    m.pair('hind', [0.6, 1.6, 4.4], () => {
      m.limb(0.6, 1.6, 4.4, 0.2, 4.6, 3.4, 6, 0.15, 'd');
      m.limb(4.6, 3.4, 6, 0.15, 8, 9, 0.6, 0.12, 'd');
    });
  });
  m.sym(() => m.paintFront(0.4, 4.8, 'y', 0.4, 0.4));
  m.idle = (t) => ({ '*': { dy: 0.8 * sn(t, 0.5), dz: 0.2 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { dy: 3 * w - 10 * h }, 'mid.R': { rz: -0.3 * h }, 'mid.L': { rz: 0.3 * h } };
  };
});

// ミミズン: an earthworm rising out of the soil in a loop, a pink band round its middle.
const EARTHWORM = model((m) => {
  m.ell(0, 0, 0.6, 5.6, 4.6, 0.8, 'n');
  for (const [x, y] of [[-3, 1.4], [3.4, -1], [1, 2.6]]) m.ell(x, y, 1.2, 0.8, 0.7, 0.5, 'd');
  m.part('body', [0, 0, 1], () => {
    for (let i = 0; i < 20; i++) {
      const s = i / 19;
      const a = s * Math.PI * 1.2;
      const x = -3 + s * 4.4;
      const z = 1 + Math.sin(a) * 10 - s * 1;
      const y = Math.cos(a) * 1.4;
      m.ell(x, y, Math.max(1, z), 1.2, 1.2, 1.2, i === 9 || i === 10 ? 'p' : 'b');
    }
  });
  m.part('head', [-2, 0, 9], () => {
    m.ell(-1.6, -1.4, 10.4, 1.4, 1.4, 1.4, 'b');
  });
  m.paintFront(-2.6, 10.6, 'k', 0.4, 0.5);
  m.paintFront(-1, 10.6, 'k', 0.4, 0.5);
  m.idle = (t) => ({ body: { rz: 0.1 * sn(t), sz: 1 + 0.06 * sn(t, 2) }, head: { dz: 0.4 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { body: { rx: -0.2 * w + 0.5 * h }, head: { rx: 0.5 * h, dy: -4 * h }, '*': { dy: -4 * h } };
  };
});

// タマムシン: a jewel beetle with a shimmering metallic shell, striped lengthwise.
const JEWELBEETLE = model((m) => {
  m.scale = 1.4;
  m.hull(0, 0, [[1.6, 2, 4.6], [3, 2.6, 5], [4, 2, 4.4]], 'b', 2.4);
  for (const x of [-1.6, 1.6]) m.tint(x - 0.4, -6, 2, x + 0.4, 6, 5, 'p');
  m.tint(-0.15, -6, 3, 0.15, 6, 5, 'k');
  m.pair('leg', [1.6, -2, 2], () => m.limb(1.6, -2, 2, 0.25, 3.4, -3.6, 0.2, 0.2, 'd'));
  m.pair('mid', [1.8, 0, 2], () => m.limb(1.8, 0, 2, 0.25, 3.8, 0, 0.2, 0.2, 'd'));
  m.pair('hind', [1.6, 2, 2], () => m.limb(1.6, 2, 2, 0.25, 3.4, 3.6, 0.2, 0.2, 'd'));
  m.part('head', [0, -4.6, 3], () => {
    m.ell(0, -5.4, 3, 1.4, 1.2, 1.1, 'p');
    m.sym(() => m.limb(0.6, -6.2, 3.4, 0.15, 1.6, -7.6, 5, 0.12, 'd'));
  });
  m.sym(() => m.paintFront(0.8, 3.2, 'y', 0.5, 0.5));
  m.idle = (t) => ({ ...legs6(t, 0.2), head: { rz: 0.06 * sn(t, 0.5) } });
  m.attack = lunge(8);
});

// ゾウムシン: a weevil with a long down-curved snout, elbowed antennae near its tip.
const WEEVIL = model((m) => {
  m.scale = 1.3;
  m.ell(0, 1.4, 4, 3, 4, 3, 'b');
  for (let i = 0; i < 8; i++) m.ell((i % 3) - 1, -1 + i * 0.7, 6.4 + (i % 2) * 0.4, 0.4, 0.4, 0.3, 'd');
  m.pair('leg', [2, -1, 3], () => m.limb(2, -1, 3, 0.4, 3.2, -2.6, 0.2, 0.3, 'b'));
  m.pair('mid', [2.4, 1, 3], () => m.limb(2.4, 1, 3, 0.4, 3.8, 1, 0.2, 0.3, 'b'));
  m.pair('hind', [2, 3.4, 3], () => m.limb(2, 3.4, 3, 0.4, 3.2, 5, 0.2, 0.3, 'b'));
  m.part('head', [0, -2.4, 4.6], () => {
    m.ell(0, -3, 5, 1.6, 1.4, 1.5, 'b');
    m.limb(0, -4, 5.2, 0.6, 0, -7, 3.6, 0.45, 'b');
    m.limb(0, -7, 3.6, 0.45, 0, -8, 1.4, 0.3, 'b');
    m.sym(() => {
      m.limb(0.3, -6.4, 4, 0.12, 1.8, -6.4, 6, 0.12, 'd');
      m.limb(1.8, -6.4, 6, 0.12, 2.6, -7.2, 7.2, 0.18, 'd');
    });
  });
  m.sym(() => m.paintFront(1, 5.4, 'k', 0.5, 0.5));
  m.idle = (t) => ({ ...legs6(t, 0.2), head: { rx: 0.1 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.4 * w + 0.6 * h }, '*': { dy: -7 * h } };
  };
});

// ゲンゴロウ: a diving beetle, smooth oval shell with a yellow rim, oar-like hind legs.
const DIVER = model((m) => {
  m.scale = 1.4;
  m.ell(0, 0.6, 2.8, 3.4, 5, 1.8, 'b');
  m.tint(-3.6, -6, 2, -2.8, 7, 4, 'p');
  m.tint(2.8, -6, 2, 3.6, 7, 4, 'p');
  m.tint(-0.1, -2, 3.4, 0.1, 6, 5, 'k');
  m.pair('leg', [2, -2.4, 2], () => m.limb(2, -2.4, 2, 0.25, 3.4, -4, 0.4, 0.2, 'd'));
  m.pair('hind', [2.4, 3, 2], () => m.beam(2.4, 3, 2, 6.4, 6, 1.6, 1.4, 0.3, 'd', 0.8));
  m.ell(0, -4.2, 2.6, 1.8, 1, 1.2, 'b');
  m.sym(() => m.paintFront(0.9, 2.8, 'y', 0.5, 0.5));
  m.ell(0, 5.6, 2, 0.5, 0.5, 0.5, 'w');
  m.idle = (t) => ({ 'hind.R': { rz: 0.4 * sn(t, 2) }, 'hind.L': { rz: -0.4 * sn(t, 2) }, '*': { dz: 0.3 * sn(t) } });
  m.attack = lunge(9);
});

// サンヨウ: a trilobite, a ribbed three-lobed shell, crescent eyes on its head shield.
const TRILOBITE = model((m) => {
  m.scale = 1.3;
  m.hull(0, -3.6, [[0.4, 4.4, 2.4], [1.6, 4.6, 2.4], [2.6, 3.4, 1.6]], 'b', 2.4);
  m.sym(() => m.limb(4, -3, 1, 0.5, 4.6, 2, 0.8, 0.2, 'd'));
  for (let i = 0; i < 8; i++) {
    const y = -1 + i * 1;
    const w = 3.8 - i * 0.3;
    m.rbox(-w, y, 0.4, w, y + 0.8, 2.6 - i * 0.1, 0.4, i % 2 ? 'b' : 'd');
  }
  m.ell(0, 7.4, 1, 1, 1, 0.8, 'd');
  m.lathe(0, 2.4, [[2.2, 1.2], [3.2, 0.8]], 'l');
  m.rbox(-1, -1, 2, 1, 7, 3.2, 0.5, 'l');
  m.sym(() => m.ell(1.8, -3.6, 2.8, 0.7, 0.4, 0.5, 'p'));
  m.sym(() => m.paintFront(1.6, 2.4, 'k', 0.5, 0.5));
  m.idle = (t) => ({ '*': { dy: 0.3 * sn(t), rx: 0.04 * sn(t, 2) } });
  m.attack = lunge(7);
});

// ハチノス: a papery hornets' nest hanging from a branch, bees buzzing round it.
const HIVE = model((m) => {
  m.rod(-6, 0, 20, 6, 0, 21, 0.6, 'n');
  m.part('nest', [0, 0, 20], () => {
    m.lathe(0, 0, [[4, 1.4], [6, 3.6], [11, 4.6], [16, 3.8], [19.6, 1.2]], 'b');
    for (let z = 6; z < 19; z += 1.6) m.tint(-6, -6, z, 6, 6, z + 0.3, 'd');
    m.cyl(0, -2.4, 6.4, 8.6, 1.2, 'k');
    m.sym(() => m.paintFront(1.6, 12, 'k', 0.8, 0.8));
  });
  m.part('bees', [0, 0, 10], () => {
    for (const [x, y, z] of [[-6, -2, 9], [5.6, -1, 14], [4, -3, 6], [-4.6, 1, 16]]) {
      m.ell(x, y, z, 0.8, 0.6, 0.6, 'p');
      m.tint(x - 0.2, y - 1, z - 1, x + 0.2, y + 1, z + 1, 'k');
      m.ell(x, y + 0.4, z + 0.8, 0.6, 0.3, 0.3, 'w');
    }
  });
  m.idle = (t) => ({ nest: { rz: 0.05 * sn(t, 0.5) }, bees: { rz: 0.4 * sn(t, 0.5), dz: 0.6 * sn(t, 3) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { bees: { dy: -10 * h, dz: -3 * h, sx: 1 + 0.3 * h }, nest: { rz: 0.2 * sn(t, 6) * w } };
  };
});

// カレハ: a moth whose folded wings look exactly like a dead leaf, veins and all.
const DEADLEAF = model((m) => {
  m.scale = 1.4;
  m.part('body', [0, 0, 4], () => {
    m.ell(0, 0.4, 4, 1, 3.4, 1, 'd');
    m.sym(() => {
      m.beam(0.4, -2.4, 4.6, 0.8, 5.4, 9.6, 4.6, 0.3, 'b', 2.4);
    });
    m.rod(0, -2.4, 4.4, 0, 5, 10, 0.25, 'n');
    for (const k of [0.3, 0.55, 0.8]) m.sym(() => m.rod(0.5, -2.4 + 7.6 * k, 4.6 + 5 * k, 2.4, -1.6 + 7.6 * k, 4 + 5 * k, 0.15, 'n'));
    m.ell(0, -3.2, 4.4, 1, 1, 0.9, 'd');
    m.sym(() => m.limb(0.4, -3.8, 5, 0.12, 1.6, -5, 7.4, 0.1, 'n'));
    m.sym(() => m.limb(0.6, -1, 3.4, 0.15, 1.6, -2, 0.2, 0.12, 'n'));
  });
  m.sym(() => m.paintFront(0.5, 4.4, 'k', 0.4, 0.4));
  m.idle = (t) => ({ body: { rz: 0.06 * sn(t, 0.5), ry: 0.04 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { body: { dy: -8 * h, dz: 3 * hump(t, 0.25, 0.45, 0.75), ry: 0.4 * w } };
  };
});

// シロアリクイーン: a termite queen, a huge swollen pale abdomen pulled behind a tiny head, workers about her.
const TERMITEQUEEN = model((m) => {
  m.scale = 1.1;
  m.hull(0, 4, [[0, 3.4, 5], [3, 5, 7], [6, 4.4, 6.6], [8.4, 2.4, 4]], 'l', 2);
  for (let y = -1.6; y < 10; y += 1.6) m.tint(-6, y, 0, 6, y + 0.3, 9, 'b');
  m.ell(0, -3.4, 4, 2, 2, 1.8, 'b');
  m.part('head', [0, -5, 4.6], () => {
    m.ell(0, -6, 5.6, 1.8, 1.6, 1.6, 'p');
    m.sym(() => m.limb(0.6, -7.4, 5, 0.3, 1, -8.6, 4, 0.2, 'd'));
    m.sym(() => m.limb(0.8, -7, 6.6, 0.15, 2.6, -8, 9, 0.1, 'p'));
  });
  m.pair('leg', [1.6, -3, 3], () => m.limb(1.6, -3, 3, 0.3, 3.2, -4.6, 0.2, 0.25, 'p'));
  m.part('workers', [0, 0, 0], () => {
    for (const [x, y] of [[-6, -4], [6.4, -2], [-5.6, 2]]) {
      m.ell(x, y, 1, 0.8, 1.4, 0.7, 'w');
      m.ell(x, y - 1.6, 1.2, 0.6, 0.6, 0.6, 'p');
    }
  });
  m.sym(() => m.paintFront(0.9, 6, 'k', 0.4, 0.4));
  m.idle = (t) => ({ '*': { sz: 1 + 0.03 * sn(t) }, workers: { dy: 0.6 * sn(t, 2) }, head: { rz: 0.08 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.3 * w + 0.6 * h, dy: -2 * h }, workers: { dy: -8 * h } };
  };
});

// オオツノカブト: a giant horned beetle, a long upper horn and a curved lower one forming pincers.
const HERCULES = model((m) => {
  m.scale = 1.1;
  m.hull(0, 2, [[1.6, 3, 5], [3.6, 3.6, 5.4], [5, 2.6, 4.4]], 'p', 2.4);
  m.tint(-0.15, -3, 3, 0.15, 8, 6, 'k');
  m.ell(0, -2.6, 4, 2.6, 2, 2, 'b');
  m.pair('leg', [2, -2, 3], () => m.limb(2, -2, 3, 0.35, 4, -3.6, 0.2, 0.3, 'b'));
  m.pair('mid', [2.6, 1, 3], () => m.limb(2.6, 1, 3, 0.35, 4.6, 1.4, 0.2, 0.3, 'b'));
  m.pair('hind', [2.4, 4, 3], () => m.limb(2.4, 4, 3, 0.35, 4, 6, 0.2, 0.3, 'b'));
  m.part('horn', [0, -3, 5], () => {
    m.limb(0, -2, 5.6, 1, 0, -8, 8, 0.6, 'b');
    m.limb(0, -8, 8, 0.6, 0, -10, 6.4, 0.3, 'b');
    for (const y of [-5, -6.4]) m.ell(0, y, 6.6, 0.4, 0.4, 0.5, 'n');
  });
  m.part('jaw', [0, -4, 3.4], () => {
    m.ell(0, -4.4, 3.6, 1.2, 1, 1, 'b');
    m.limb(0, -5, 3.6, 0.6, 0, -8, 3.6, 0.45, 'b');
    m.limb(0, -8, 3.6, 0.45, 0, -9, 5.2, 0.3, 'b');
  });
  m.sym(() => m.paintFront(1, 4, 'y', 0.5, 0.4));
  m.idle = (t) => ({ ...legs6(t, 0.15), horn: { rx: 0.06 * sn(t) }, jaw: { rx: -0.06 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { horn: { rx: -0.3 * w + 0.3 * h }, jaw: { rx: 0.3 * w - 0.3 * h }, '*': { dy: -8 * h, rx: -0.15 * h } };
  };
});

// =====================================================================================
// Water

// ラッコン: a sea otter floating on its back, cracking a shell on a stone on its belly.
const SEAOTTER = model((m) => {
  m.ell(0, 0, 0.4, 7, 7, 0.4, 'i');
  m.ell(0, 1, 2.6, 3.4, 6, 2.2, 'b');
  m.ell(0, 0, 4.4, 2.6, 3, 0.6, 'l');
  m.ell(0, 0.6, 5.2, 1.4, 1.2, 0.8, 'd');
  m.part('head', [0, -4.4, 4], () => {
    m.ell(0, -5.4, 4.6, 2.4, 2.2, 2.2, 'b');
    m.ell(0, -6.6, 5.6, 1.6, 0.9, 1.4, 'l');
    m.ell(0, -7.4, 6, 0.4, 0.3, 0.3, 'k');
    m.sym(() => m.ell(2, -5, 6, 0.4, 0.3, 0.4, 'd'));
  });
  m.pair('arm', [2, -1.6, 4.4], () => m.limb(2.2, -1.6, 4, 0.6, 0.9, -0.6, 6.2, 0.5, 'b'));
  m.part('shell', [0, -0.4, 6.4], () => m.hull(0, -0.4, [[6, 1.2, 1, 0], [7, 1.4, 1.2, 0], [7.6, 0.8, 0.6, 0]], 'p'));
  m.pair('leg', [1.6, 6, 2], () => m.ell(2, 7.4, 2.6, 1, 1.6, 0.4, 'd'));
  m.part('tail', [0, 7, 2], () => m.ell(0, 8.6, 2, 1, 2, 0.6, 'b'));
  m.sym(() => m.paintFront(0.8, 6.4, 'k', 0.5, 0.5));
  m.idle = (t) => ({ '*': { dz: 0.4 * sn(t), rx: 0.05 * sn(t, 1, 0.25) }, 'arm.R': { rx: 0.3 * sn(t, 3) }, 'arm.L': { rx: 0.3 * sn(t, 3) }, shell: { dz: 0.3 * sn(t, 3) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { shell: { dz: 3 * w, dy: -9 * h }, 'arm.R': { rx: -0.8 * w }, 'arm.L': { rx: -0.8 * w } };
  };
});

// イルカン: a dolphin arching out of the water, smiling beak and a curved fin.
const DOLPHIN = model((m) => {
  m.scale = 1.15;
  m.ell(0, 0, 0.6, 7, 6, 0.6, 'i');
  m.part('body', [0, 0, 6], () => {
    for (let i = 0; i < 12; i++) {
      const s = i / 11;
      const a = s * Math.PI;
      const r = 2.4 * Math.sin(Math.PI * (0.15 + s * 0.75)) + 0.4;
      m.ell(0, -6 + s * 12, 3 + Math.sin(a) * 8, r * 0.9, 1.2, r, 'b');
    }
    m.tint(-3, -6, 2, 3, 6, 7, 'l');
    m.beam(0, -0.6, 11, 0, 1.4, 14.4, 2, 0.5, 'b', 2);
    m.sym(() => m.beam(2, -3, 7.4, 4, -2, 5.4, 1.4, 0.4, 'b', 1));
    m.beam(-3, 6, 3, 3, 6, 3, 2, 0.5, 'b', 0);
    m.limb(0, -6.6, 4.6, 0.8, 0, -8.6, 3, 0.5, 'b');
  });
  m.sym(() => m.paintFront(1.3, 6.2, 'k', 0.4, 0.4));
  m.idle = (t) => ({ body: { dz: 1 * sn(t), rx: 0.08 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { body: { dy: 3 * w - 10 * h, dz: 3 * hump(t, 0.25, 0.45, 0.75), rx: -0.3 * h } };
  };
});

// ウミウシン: a sea slug, soft and frilly, bright spots, two horns and a flower of gills on its back.
const SEASLUG = model((m) => {
  m.scale = 1.4;
  m.hull(0, 0.6, [[0, 2.6, 6], [1.4, 3, 6.4], [3, 2, 5]], 'b', 2.4);
  m.ell(0, 0.6, 0.8, 3.6, 6.6, 0.6, 'l');
  for (const [x, y] of [[-1.4, -2.6], [1.2, -0.4], [-0.6, 1.6], [1.4, 3], [-1.6, 4]]) m.paintTop(x - 0.4, y - 0.4, 'p', 0.8, 0.8);
  m.sym(() => m.limb(1, -4, 2.6, 0.4, 1.4, -4.6, 5.4, 0.3, 'q'));
  m.part('gills', [0, 4, 3.4], () => {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      m.beam(0, 4, 3, Math.cos(a) * 2, 4 + Math.sin(a) * 1.4, 5.6, 0.8, 0.3, 'q', 0.6);
    }
  });
  m.sym(() => m.paintFront(0.8, 2.4, 'k', 0.4, 0.4));
  m.idle = (t) => ({ gills: { rz: 0.3 * sn(t), sz: 1 + 0.1 * sn(t, 2) }, '*': { sx: 1 + 0.04 * sn(t) } });
  m.attack = lunge(6);
});

// ヤドカリン: a hermit crab with a borrowed spiral shell, one big claw.
const HERMIT = model((m) => {
  m.scale = 1.15;
  m.part('shell', [0, 2, 5], () => {
    m.lathe(0, 2, [[0.4, 3.6], [3, 4], [6, 3], [9, 1.8], [11, 0.6]], 'p');
    for (let z = 2; z < 10; z += 1.8) m.tint(-5, -3, z, 5, 7, z + 0.4, 'q');
  });
  m.ell(0, -2.6, 2.6, 2, 1.6, 1.4, 'b');
  m.pair('leg', [1.6, -2, 2], () => {
    m.limb(1.6, -2, 2, 0.3, 3.4, -3, 0.2, 0.25, 'b');
    m.limb(1.6, -1.6, 2, 0.3, 3.6, -1.4, 0.2, 0.25, 'b');
  });
  m.part('claw', [1.8, -3.4, 2.6], () => {
    m.limb(1.8, -3.4, 2.6, 0.5, 2.4, -5.2, 3, 0.6, 'd');
    m.ell(2.4, -6, 3.2, 1.2, 1, 1, 'd');
    m.limb(2.4, -6.6, 3.6, 0.4, 2.4, -7.6, 3.8, 0.2, 'd');
  });
  m.limb(-1.6, -3.4, 2.6, 0.3, -2, -4.6, 2.4, 0.4, 'b');
  m.sym(() => {
    m.rod(0.6, -3.8, 3.4, 0.8, -4, 5.6, 0.15, 'b');
    m.ell(0.8, -4.1, 5.9, 0.4, 0.4, 0.4, 'k');
  });
  m.idle = (t) => ({ '*': { dx: 0.4 * sn(t) }, claw: { rx: 0.1 * sn(t, 2) }, shell: { rz: 0.04 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { claw: { rx: 0.6 * w - 0.8 * h, dy: -2 * h }, '*': { dy: -6 * h } };
  };
});

// ヨロイエビ: a great spiny lobster, long whip antennae and heavy armoured tail.
const LOBSTER = model((m) => {
  m.scale = 1.1;
  m.hull(0, -1, [[2, 2, 3], [3.6, 2.6, 3.4], [5, 1.8, 3]], 'b', 2.4);
  for (const [x, y] of [[1, -3], [-1, -2], [1.4, 0], [-1.4, 0.6]]) m.cone(x, y, 4.6, 6, 0.4, 'p');
  m.part('tail', [0, 2, 3], () => {
    for (let i = 0; i < 5; i++) m.rbox(-2.2 + i * 0.2, 2 + i * 1.3, 1.8 - i * 0.1, 2.2 - i * 0.2, 3.4 + i * 1.3, 4.4 - i * 0.2, 0.5, i % 2 ? 'b' : 'd');
    m.beam(0, 8.4, 2.6, 0, 10.6, 2.6, 3.6, 0.4, 'd', 1);
  });
  m.pair('leg', [2, -1, 2], () => {
    for (const y of [-2, -0.6, 0.8]) m.limb(2, y, 2.4, 0.25, 4, y - 0.6, 0.2, 0.2, 'd');
  });
  m.pair('arm', [2, -3.6, 3], () => {
    m.limb(2, -3.6, 3, 0.4, 3.4, -6, 3.4, 0.35, 'b');
    m.limb(3.4, -6, 3.4, 0.3, 3, -7.8, 3, 0.25, 'b');
  });
  m.ell(0, -5, 4, 1.4, 1.4, 1.2, 'b');
  m.sym(() => {
    m.limb(0.6, -5.6, 4.6, 0.3, 4, -9, 9, 0.2, 'p');
    m.limb(4, -9, 9, 0.2, 7, -7, 15, 0.12, 'p');
  });
  m.sym(() => m.paintFront(0.6, 4.6, 'k', 0.4, 0.4));
  m.idle = (t) => ({ tail: { rx: 0.06 * sn(t) }, 'arm.R': { rx: 0.1 * sn(t, 2) }, 'arm.L': { rx: -0.1 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { tail: { rx: 0.6 * w - 0.3 * h }, '*': { dy: -9 * h, dz: 2 * hump(t, 0.25, 0.45, 0.75) } };
  };
});

// ヒラメン: a flatfish lying on the sand, both eyes squeezed onto its upper side.
const FLATFISH = model((m) => {
  m.ell(0, 0, 0.3, 7, 8, 0.3, 'i');
  m.hull(0, 0, [[0.4, 4.6, 6], [1.4, 4.8, 6.4], [2.4, 3.2, 5]], 'b', 2.2);
  m.tint(-5, -7, 0, 5, 7, 0.9, 'l');
  for (const [x, y] of [[-2.4, 1], [2, 2.6], [0, 4], [2.6, -1], [-1.4, -2.4]]) m.paintTop(x - 0.4, y - 0.4, 'd', 0.8, 0.8);
  m.part('tail', [0, 6, 1.4], () => m.beam(0, 6, 1.4, 0, 9, 1.4, 4, 0.4, 'd', 0));
  m.ell(-1.4, -3.6, 2.6, 0.8, 0.8, 0.8, 'w');
  m.ell(1, -2.8, 2.8, 0.8, 0.8, 0.8, 'w');
  m.ell(-1.4, -4.2, 2.8, 0.4, 0.3, 0.4, 'k');
  m.ell(1, -3.4, 3, 0.4, 0.3, 0.4, 'k');
  m.paintFront(-1.6, 1, 'k', 1.4, 0.4);
  m.idle = (t) => ({ tail: { rz: 0.2 * sn(t) }, '*': { sz: 1 + 0.06 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { dy: -8 * h, dz: 4 * hump(t, 0.25, 0.45, 0.75), rx: -0.4 * h, sz: 1 - 0.2 * w } };
  };
});

// カジキン: a swordfish leaping, a long flat sword on its nose and a tall sail fin.
const SWORDFISH = model((m) => {
  m.ell(0, 0, 0.5, 7, 8, 0.5, 'i');
  m.part('body', [0, 0, 7], () => {
    m.ell(0, 0.6, 7, 2.2, 5.6, 2.6, 'b');
    m.tint(-3, -6, 4, 3, 7, 6.4, 'l');
    m.limb(0, 5, 7, 1.2, 0, 7.6, 7, 0.5, 'b');
    m.beam(0, 7.6, 7, 0, 9.6, 11, 1.4, 0.4, 'd', 1);
    m.beam(0, 7.6, 7, 0, 9.6, 3, 1.4, 0.4, 'd', 1);
    m.hull(0, -0.6, [[9, 0.3, 3, 0], [12, 0.3, 2.6, 0.6], [14.4, 0.3, 1.4, 1.2]], 'p');
    m.pair('fin', [2, -1.6, 6], () => m.beam(2, -1.6, 6, 4.4, 0, 4.4, 1.2, 0.3, 'd', 1));
    m.beam(0, -4.6, 7.6, 0, -13, 8.4, 0.8, 0.4, 'd', 2.4);
  });
  m.sym(() => m.paintFront(1.2, 8, 'k', 0.5, 0.5));
  m.idle = (t) => ({ body: { dz: 0.8 * sn(t), rz: 0.05 * sn(t, 0.5) }, 'fin.R': { rx: 0.2 * sn(t) }, 'fin.L': { rx: -0.2 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { dy: 3 * w - 11 * h } };
  };
});

// ワニオ: a crocodile with a long toothy jaw, ridged back and a heavy tail.
const CROCODILE = model((m) => {
  m.scale = 1.1;
  m.hull(0, 1.6, [[1, 3, 5.6], [3.4, 3.4, 6], [4.6, 2.6, 5]], 'b', 2.4);
  for (let y = -3; y < 7; y += 1.4) m.sym(() => m.cone(1.2, y, 4.2, 5.4, 0.5, 'd'));
  m.pair('leg', [2.6, -2, 2], () => m.limb(2.6, -2, 2.4, 0.7, 4, -2.6, 0.3, 0.6, 'b'));
  m.pair('hind', [2.6, 4.6, 2], () => m.limb(2.6, 4.6, 2.4, 0.7, 4, 5.4, 0.3, 0.6, 'b'));
  m.part('tail', [0, 6.6, 2.6], () => {
    m.hull(0, 9.6, [[1, 1.6, 3.4], [2.6, 1.2, 3.6], [3.4, 0.6, 3]], 'b', 2.4);
    for (const y of [7.4, 9, 10.6]) m.cone(0, y, 3, 4.4, 0.4, 'd');
  });
  m.part('head', [0, -3.6, 2.6], () => {
    m.hull(0, -7.6, [[1.6, 1.6, 4, 0], [2.6, 1.8, 4.2, 0], [3.2, 1.4, 3.6, 0]], 'b', 2.4);
    m.sym(() => m.ell(1.2, -5, 3.6, 0.7, 0.7, 0.7, 'b'));
    m.sym(() => {
      for (let i = 0; i < 5; i++) m.cone(1.5, -6 - i * 1.1, 1.8, 1.2, 0.25, 'w');
    });
  });
  m.sym(() => m.paintFront(1.2, 3.8, 'y', 0.4, 0.4));
  m.idle = (t) => ({ ...walk(t, { leg: 0.2, lift: 0.2, bob: 0.1 }), tail: { rz: 0.2 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.4 * w + 0.4 * h }, '*': { dy: -8 * h }, tail: { rz: 0.4 * h } };
  };
});

// イソギン: a sea anemone on a rock, a crown of waving tentacles, a little fish hiding in it.
const ANEMONE = model((m) => {
  m.ell(0, 0, 1.4, 5.6, 5, 1.6, 'n');
  m.lathe(0, 0, [[2, 3], [5, 2.6], [7, 3.4]], 'b');
  m.part('tentacles', [0, 0, 7], () => {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      const r = i % 2 ? 2.2 : 3.2;
      m.limb(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8, 7, 0.45, Math.cos(a) * (r + 2.4), Math.sin(a) * (r + 2.4), 10.4 - (i % 2) * 1.4, 0.35, 'p');
    }
  });
  m.part('fish', [0, -1, 9], () => {
    m.ell(1.6, -2.6, 9.6, 0.8, 1.4, 0.8, 'q');
    m.tint(1, -3.4, 8.6, 2.4, -3.2, 10.6, 'w');
    m.beam(1.6, -1.2, 9.6, 1.6, -0.2, 9.6, 1, 0.3, 'q');
  });
  m.sym(() => m.paintFront(1, 5, 'k', 0.6, 0.6));
  m.idle = (t) => ({ tentacles: { rz: 0.15 * sn(t), sz: 1 + 0.06 * sn(t, 2) }, fish: { dx: 0.8 * sn(t, 0.5), dz: 0.3 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { tentacles: { sz: 1 - 0.3 * w + 0.4 * h, sx: 1 + 0.3 * h }, '*': { dy: -4 * h } };
  };
});

// ナマコン: a sea cucumber lying on the sea floor, warty, with a ring of feeding tentacles.
const SEACUCUMBER = model((m) => {
  m.scale = 1.4;
  m.hull(0, 0.4, [[0.4, 2, 6], [2, 2.6, 6.4], [3.6, 1.8, 5.6]], 'b', 2);
  for (let i = 0; i < 14; i++) {
    const y = -5 + (i * 0.8) % 10;
    const x = ((i * 37) % 7) / 7 * 3 - 1.5;
    m.cone(x, y, 3, 4.4, 0.4, 'd');
  }
  m.part('mouth', [0, -5.6, 2], () => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      m.limb(Math.cos(a) * 1, -6, 2 + Math.sin(a) * 1, 0.3, Math.cos(a) * 2.2, -7.6, 2 + Math.sin(a) * 2.2, 0.25, 'p');
    }
  });
  m.sym(() => m.paintFront(0.8, 3.4, 'k', 0.4, 0.4));
  m.idle = (t) => ({ '*': { sy: 1 + 0.06 * sn(t), sz: 1 - 0.04 * sn(t) }, mouth: { rx: 0.2 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { sy: 1 - 0.2 * w + 0.3 * h, dy: -6 * h } };
  };
});

// シーラカン: an ancient lobe-finned fish, armour scales dotted with white, fins on little legs.
const COELACANTH = model((m) => {
  m.part('body', [0, 0, 8], () => {
    m.hull(0, 0, [[4.6, 1.2, 4, 0], [6.4, 2.4, 5.6, 0], [9, 2.4, 5.4, 0], [11, 1.4, 4, 0]], 'b');
    for (const [x, y, z] of [[2.4, -2, 8], [2.4, 1, 6.6], [2.3, 2.6, 9], [-2.4, -0.6, 9.4], [-2.4, 2, 7], [2.2, -1, 10.4]]) m.ell(x, y, z, 0.4, 0.5, 0.4, 'w');
    m.beam(0, 5, 8, 0, 9, 8, 0.8, 4, 'd', 0);
    m.ell(0, 9.6, 8, 0.4, 1, 1.4, 'd');
    m.beam(0, 1, 11, 0, 3, 13, 1.8, 0.4, 'd', 1);
    m.pair('fin', [2, -1, 6.4], () => {
      m.limb(2, -1, 6.4, 0.6, 3.4, -1.6, 4.4, 0.4, 'b');
      m.beam(3.4, -1.6, 4.4, 4, -2, 2.8, 1.4, 0.3, 'd', 0.6);
    });
    m.pair('hind', [1.6, 3, 6.4], () => m.limb(1.6, 3, 6.4, 0.5, 2.6, 3.6, 4.4, 0.3, 'd'));
  });
  m.sym(() => m.paintFront(1.4, 9.2, 'p', 0.8, 0.8));
  m.sym(() => m.paintFront(1.6, 9.4, 'k', 0.4, 0.4));
  m.idle = (t) => ({ '*': { dz: 0.6 * sn(t), rz: 0.04 * sn(t, 0.5) }, 'fin.R': { rx: 0.3 * sn(t) }, 'fin.L': { rx: -0.3 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { dy: 2 * w - 9 * h, rz: 0.2 * w } };
  };
});

// ニンギョ: a mermaid sitting on a rock, long hair, scaled tail curling down into the water.
const MERMAID = model((m) => {
  m.ell(0, 1, 2.6, 5, 4, 2.6, 'n');
  m.part('tail', [0, 0, 5], () => {
    m.limb(0, 0, 6, 1.6, 1.6, -2, 3.4, 1.2, 'b');
    m.limb(1.6, -2, 3.4, 1.2, 3.4, -3.4, 1.4, 0.7, 'b');
    m.beam(3.4, -3.4, 1.4, 4.6, -4.6, 0.6, 3, 0.4, 'p', 0);
  });
  m.ell(0, 0.4, 8, 1.8, 1.4, 2.4, 's');
  m.ell(0, -0.6, 9, 1.8, 0.8, 0.8, 'p');
  m.pair('arm', [1.8, 0, 9.6], () => m.limb(1.8, 0, 9.6, 0.4, 2.8, -0.4, 6.6, 0.35, 's'));
  m.part('head', [0, 0, 11], () => {
    m.ell(0, -0.2, 12.4, 1.6, 1.6, 1.7, 's');
    m.hull(0, 0.6, [[8, 2.2, 1.4, 0], [11, 2, 1.6, 0], [14, 1.8, 1.8, 0], [14.6, 1, 1, 0]], 'q', 2);
    m.tint(-2, -2, 13, 2, 0.4, 15, 'q');
    m.ell(1.4, 0, 14, 0.5, 0.5, 0.5, 'w');
  });
  m.sym(() => m.paintFront(0.5, 12.4, 'k', 0.4, 0.5));
  m.idle = (t) => ({ tail: { rz: 0.06 * sn(t), rx: 0.05 * sn(t) }, head: { rz: 0.08 * sn(t, 0.5) }, 'arm.R': { rx: 0.1 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: -1 * w - 0.6 * h }, 'arm.L': { rx: -1 * w - 0.6 * h }, head: { rx: -0.2 * w + 0.3 * h }, '*': { dy: -4 * h } };
  };
});

export const NEW_MODELS_10: Record<string, Voxels> = {
  carrot: CARROT,
  eggplant: EGGPLANT,
  tomato: TOMATO,
  corn: CORN,
  watermelon: WATERMELON,
  strawberry: STRAWBERRY,
  daikon: DAIKON,
  asagao: ASAGAO,
  chestnut: CHESTNUT,
  peapod: PEAPOD,
  willow: WILLOW,
  rafflesia: RAFFLESIA,
  cricket: CRICKET,
  strider: STRIDER,
  earthworm: EARTHWORM,
  jewelbeetle: JEWELBEETLE,
  weevil: WEEVIL,
  diver: DIVER,
  trilobite: TRILOBITE,
  hive: HIVE,
  deadleaf: DEADLEAF,
  termitequeen: TERMITEQUEEN,
  hercules: HERCULES,
  seaotter: SEAOTTER,
  dolphin: DOLPHIN,
  seaslug: SEASLUG,
  hermit: HERMIT,
  lobster: LOBSTER,
  flatfish: FLATFISH,
  swordfish: SWORDFISH,
  crocodile: CROCODILE,
  anemone: ANEMONE,
  seacucumber: SEACUCUMBER,
  coelacanth: COELACANTH,
  mermaid: MERMAID,
};
