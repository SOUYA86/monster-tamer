// Still more models made for this game: slimes, beasts and birds.
// Same conventions as NewModels.ts (x right, front is -y, z up; units of 24 x 24 x 28).
import type { Voxels } from './Voxel';
import { TAU, sn, hump, windUp, strike, model, walk, hopAttack } from './NewModels';

const quad = (t: number, k = 0.3): Record<string, { rx: number }> => {
  const s = sn(t, 2);
  return { 'leg.R': { rx: -k * s }, 'leg.L': { rx: k * s }, 'hind.R': { rx: k * s }, 'hind.L': { rx: -k * s } };
};
const bite = (part: string, dist = 7) => (t: number) => {
  const w = windUp(t);
  const h = strike(t);
  return { [part]: { rx: -0.3 * w + 0.4 * h }, '*': { dy: 2 * w - dist * h } };
};
const peck = (dist = 7) => (t: number) => {
  const w = windUp(t);
  const h = strike(t);
  return { head: { rx: -0.3 * w + 0.6 * h }, 'wing.R': { ry: -0.8 * w }, 'wing.L': { ry: 0.8 * w }, '*': { dy: -dist * h, dz: 3 * hump(t, 0.3, 0.5, 0.8) } };
};

// =====================================================================================
// Slimes

// メルトン: a soft-serve swirl melting down its cone, the face in the cream.
const ICECREAM = model((m) => {
  m.scale = 1.1;
  m.cone(0, 0, 7, 0, 3, 'n');
  for (let i = 0; i < 4; i++) m.tint(-4, -4, 1.4 + i * 1.6, 4, 4, 1.8 + i * 1.6, 'd');
  m.part('cream', [0, 0, 7], () => {
    m.ell(0, 0, 8, 4.4, 4.4, 1.8, 'b');
    m.ell(0, 0, 10.2, 3.4, 3.4, 1.6, 'b');
    m.ell(0, 0, 12, 2.2, 2.2, 1.4, 'b');
    m.cone(0, 0, 13, 15.4, 1, 'b');
    for (const [x, y] of [[3.6, -2], [-3.2, -2.6], [0.4, -4], [-4, 1]]) m.ell(x, y, 6.4, 0.8, 0.8, 1.6, 'b');
    for (const [x, y, z] of [[1.6, -2.6, 11], [-2, -2, 9.6], [2.6, -1, 13]]) m.ell(x, y, z, 0.35, 0.35, 0.35, 'p');
  });
  m.sym(() => m.paintFront(1.4, 9.8, 'k', 0.6, 0.8));
  m.paintFront(-0.6, 8.6, 'q', 1.2, 0.4);
  m.idle = (t) => ({ cream: { rz: 0.2 * sn(t, 0.5), sz: 1 + 0.04 * sn(t) } });
  m.attack = hopAttack(6);
});

// タレゼリ: a slime hanging from a rock overhead by long sticky strands, dripping.
const DRIP = model((m) => {
  m.box(-6, -3, 19, 6, 3, 21, 'n');
  m.ell(0, 0, 21.4, 6.6, 3.4, 1.2, 'n');
  m.part('body', [0, 0, 19], () => {
    m.cone(0, 0, 19, 13, 2.4, 'b');
    m.ell(0, 0, 10, 4.6, 4, 3.8, 'b');
    m.ell(0, 0, 6, 1, 1, 1.4, 'b');
    m.ell(0, 0, 3, 0.7, 0.7, 1, 'b');
    for (const x of [-4, 3.6]) m.rod(x, 0, 19, x * 0.9, 0, 11, 0.35, 'l');
  });
  m.sym(() => m.paintFront(1.4, 10.8, 'k', 0.6, 0.8));
  m.paintFront(-1, 9, 'k', 2, 0.4);
  m.idle = (t) => ({ body: { rx: 0.08 * sn(t), sz: 1 + 0.05 * sn(t, 1, 0.2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { body: { rx: -0.6 * h + 0.2 * w, sz: 1 + 0.2 * h } };
  };
});

// オンセン: a slime soaking in a wooden tub of hot water, a towel folded on its head.
const ONSEN = model((m) => {
  m.lathe(0, 0, [[0, 6], [4.6, 6.4]], 'n');
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    m.rod(Math.cos(a) * 6.3, Math.sin(a) * 6.3, 0, Math.cos(a) * 6.5, Math.sin(a) * 6.5, 4.6, 0.2, 'd');
  }
  m.tint(-7, -7, 1.6, 7, 7, 2.2, 't');
  m.ell(0, 0, 4.6, 5.6, 5.6, 0.4, 'p');
  m.part('body', [0, 0, 4], () => {
    m.ell(0, 0.4, 6.4, 3.8, 3.4, 3.4, 'b');
    m.box(-2.4, -1.6, 9.4, 2.4, 1.6, 10.4, 'w');
  });
  m.part('steam', [0, 0, 10], () => {
    for (const [x, z] of [[-4, 9], [4.4, 10.4], [-2, 13]]) m.ell(x, -1, z, 1, 0.6, 1.4, 'w');
  });
  m.sym(() => m.paintFront(1.2, 7, 'k', 0.6, 0.3));
  m.sym(() => m.paintFront(2.2, 6, 'r', 0.8, 0.4));
  m.idle = (t) => ({ body: { dz: 0.3 * sn(t), rz: 0.05 * sn(t, 0.5) }, steam: { dz: 1.4 * ((t * 1) % 1), sx: 1 + 0.1 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { body: { dz: 3 * w + 2 * h, dy: -6 * h } };
  };
});

// カサネゼリ: three slimes of shrinking size balanced on each other's heads.
const STACKSLIME = model((m) => {
  m.ell(0, 0, 3.2, 5.6, 5, 3.2, 'b');
  m.part('mid', [0, 0, 6], () => {
    m.ell(0, 0, 8.4, 4, 3.6, 2.6, 'p');
    m.part('top', [0, 0, 11], () => m.ell(0, 0, 12.6, 2.6, 2.4, 1.8, 'q'));
  });
  m.sym(() => {
    m.paintFront(2, 3.4, 'k', 0.6, 0.8);
    m.paintFront(1.4, 8.6, 'k', 0.6, 0.6);
    m.paintFront(0.8, 12.8, 'k', 0.4, 0.4);
  });
  m.paintFront(-0.8, 2, 'k', 1.6, 0.4);
  m.idle = (t) => ({ mid: { dx: 0.6 * sn(t), rz: 0.1 * sn(t) }, top: { dx: -0.8 * sn(t, 1, 0.2) }, '*': { sz: 1 + 0.04 * sn(t, 2) } });
  m.attack = hopAttack(5);
});

// アメダマ: a round candy slime twisted into a wrapper at both sides.
const CANDY = model((m) => {
  m.part('body', [0, 0, 6], () => {
    m.ell(0, 0, 6, 4.4, 3.8, 4.4, 'b');
    for (const x of [-2.6, 0, 2.6]) m.tint(x - 0.5, -5, 1, x + 0.5, 5, 11, 'w');
    m.sym(() => {
      m.cone(4.2, 0, 6.6, 5.4, 0.9, 'p');
      for (const dz of [-2.4, -1.2, 0, 1.2, 2.4]) m.beam(4.6, 0, 6, 8, 0, 6 + dz * 1.2, 0.6, 1.2, 'p');
    });
  });
  m.sym(() => m.paintFront(1.4, 6.6, 'k', 0.6, 0.7));
  m.paintFront(-0.6, 4.8, 'r', 1.2, 0.5);
  m.idle = (t) => ({ body: { ry: 0.15 * sn(t), dz: 0.6 * Math.abs(sn(t)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { body: { rz: TAU * h, dy: -8 * h, dz: 2 * w } };
  };
});

// ラバラン: a lamp-glass slime: blobs float up and down inside a tall bottle on a metal base.
const LAVALAMP = model((m) => {
  m.lathe(0, 0, [[0, 3.4], [2.4, 2.6], [3, 2]], 't');
  m.lathe(0, 0, [[3, 2.4], [8, 3.4], [13, 2.4], [15, 1.4]], 'l');
  m.lathe(0, 0, [[15, 1.6], [16.6, 1.2]], 't');
  m.part('blobs', [0, 0, 8], () => {
    m.ell(0.4, 0, 5.6, 1.8, 1.8, 1.6, 'b');
    m.ell(-0.6, 0, 9.4, 1.4, 1.4, 1.8, 'b');
    m.ell(0.6, 0, 12.6, 0.9, 0.9, 0.9, 'b');
  });
  m.sym(() => m.paintFront(1, 9.6, 'k', 0.5, 0.6));
  m.idle = (t) => ({ blobs: { dz: 0.8 * sn(t, 0.5), sz: 1 + 0.08 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { rx: -0.3 * h + 0.1 * w, dy: -5 * h }, blobs: { dz: 2 * h } };
  };
});

// シズクカン: the crown of a drop hitting milk: a ring of splashing points around a round face.
const SPLASH = model((m) => {
  m.ell(0, 0, 0.6, 7, 7, 0.6, 'l');
  m.lathe(0, 0, [[0.6, 4.4], [3, 4], [5, 4.6]], 'b');
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    m.limb(Math.cos(a) * 4.6, Math.sin(a) * 4.6, 5, 0.5, Math.cos(a) * 5.6, Math.sin(a) * 5.6, 7.6, 0.2, 'b');
    m.ell(Math.cos(a) * 5.8, Math.sin(a) * 5.8, 8.2, 0.5, 0.5, 0.5, 'b');
  }
  m.part('drop', [0, 0, 11], () => {
    m.ell(0, 0, 11, 1.8, 1.8, 2, 'w');
    m.cone(0, 0, 12.6, 15, 1, 'w');
  });
  m.sym(() => m.paintFront(1.4, 2.6, 'k', 0.6, 0.8));
  m.idle = (t) => ({ drop: { dz: 1.4 * sn(t) }, '*': { sz: 1 + 0.05 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { drop: { dz: 4 * w - 4 * h, dy: -8 * h }, '*': { sz: 1 + 0.2 * h } };
  };
});

// ナミノコ: a breaking wave curling forward, foam on its lip, a face in the hollow.
const WAVE = model((m) => {
  m.ell(0, 1, 2.6, 6, 4.4, 2.6, 'b');
  m.part('crest', [0, 1, 4], () => {
    for (let i = 0; i < 14; i++) {
      const a = (i / 13) * Math.PI * 1.25;
      const y = 2.4 - Math.sin(a) * 4.6;
      const z = 4 + (1 - Math.cos(a)) * 4.4;
      m.ell(0, y, z, 5.4 - i * 0.12, 1.6 - i * 0.05, 1.6 - i * 0.05, i > 9 ? 'w' : 'b');
    }
    for (const x of [-4, -1.4, 1.2, 3.8]) m.ell(x, -2.6, 13.4, 0.9, 0.9, 0.8, 'w');
  });
  m.ell(0, 3, 0.6, 6.4, 3, 0.6, 'd');
  m.sym(() => m.paintFront(1.4, 3.2, 'k', 0.6, 0.8));
  m.paintFront(-0.8, 1.8, 'k', 1.6, 0.4);
  m.idle = (t) => ({ crest: { rx: 0.05 * sn(t), dz: 0.3 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { crest: { rx: 0.2 * w - 0.5 * h }, '*': { dy: -7 * h } };
  };
});

// アワアワ: a heap of soap foam, bubbles of all sizes rising from it.
const FOAM = model((m) => {
  for (const [x, y, z, r] of [[0, 0, 3, 4.6], [-3.6, 0.6, 2.4, 2.8], [3.8, 0.6, 2.6, 3], [-1.6, 0.4, 6.4, 3], [2, 0.6, 6.6, 2.6], [0, 0.6, 9, 2]]) m.ell(x, y, z, r, r * 0.9, r * 0.9, 'b');
  m.part('bubbles', [0, 0, 12], () => {
    for (const [x, z, r] of [[3.6, 11, 1.2], [-3, 12.6, 0.9], [1.2, 14.6, 0.7], [-0.6, 17, 0.5]]) {
      m.ell(x, -0.4, z, r, r, r, 'p');
      m.ell(x - r * 0.3, -0.4 - r * 0.7, z + r * 0.3, r * 0.3, 0.2, r * 0.3, 'w');
    }
  });
  m.sym(() => m.paintFront(1.4, 4.4, 'k', 0.6, 0.6));
  m.paintFront(-0.6, 3, 'q', 1.2, 0.5);
  m.idle = (t) => ({ bubbles: { dz: 1.6 * ((t * 0.5) % 1), dx: 0.4 * sn(t) }, '*': { sz: 1 + 0.05 * sn(t) } });
  m.attack = hopAttack(5);
});

// ハンジュク: a soft-boiled egg slime, the white wobbly, the runny yolk spilling from the top.
const EGGSLIME = model((m) => {
  m.ell(0, 0, 5, 5, 4.6, 5, 'w');
  m.part('yolk', [0, 0, 9], () => {
    m.ell(0, 0, 9, 3, 2.8, 1.4, 'b');
    m.ell(1.6, -2.4, 7.6, 1, 0.8, 1.6, 'b');
  });
  m.ell(0, 0, 0.4, 6, 6, 0.4, 'p');
  m.sym(() => m.paintFront(1.4, 5.4, 'k', 0.6, 0.8));
  m.sym(() => m.paintFront(2.6, 4.2, 'q', 0.8, 0.5));
  m.idle = (t) => ({ '*': { sz: 1 + 0.07 * sn(t), sx: 1 - 0.04 * sn(t) }, yolk: { dx: 0.3 * sn(t, 0.5) } });
  m.attack = hopAttack(6);
});

// =====================================================================================
// Beasts

// ササクイ: a black-and-white bear sitting up and chewing a stalk of bamboo.
const PANDA = model((m) => {
  m.ell(0, 0.6, 5, 4.4, 4, 4.6, 'b');
  m.tint(-5, -4, 7, 5, 5, 9, 'k');
  m.pair('leg', [2.4, -1.6, 2], () => m.ell(2.8, -2.6, 1.8, 1.6, 2.4, 1.6, 'k'));
  m.part('arm.R', [3.4, -1, 8], () => {
    m.limb(3.4, -1, 8, 1.3, 1.6, -3.6, 9, 1.1, 'k');
    m.rod(1.2, -4, 4, 1.4, -4, 15, 0.45, 'g');
    for (const z of [7, 11]) m.tint(0.6, -5, z, 2, -3, z + 0.4, 'd');
    m.beam(1.4, -4, 14, 3.6, -4, 15.6, 1, 0.2, 'g', 0.8);
  });
  m.part('arm.L', [-3.4, -1, 8], () => m.limb(-3.4, -1, 8, 1.3, -1.8, -3.4, 8.6, 1.1, 'k'));
  m.part('head', [0, -0.4, 11], () => {
    m.ell(0, -0.6, 12.6, 3.8, 3.4, 3.2, 'b');
    m.sym(() => m.ell(2.8, 0, 15.4, 1.1, 0.8, 1.1, 'k'));
    m.sym(() => m.ell(1.4, -3.4, 13, 0.9, 0.4, 1.1, 'k'));
    m.ell(0, -3.8, 11.8, 0.6, 0.3, 0.4, 'k');
  });
  m.sym(() => m.paintFront(1.4, 13.2, 'w', 0.4, 0.4));
  m.idle = (t) => ({ 'arm.R': { rx: 0.15 * sn(t, 2) }, head: { rx: 0.06 * sn(t, 2), rz: 0.08 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: 0.8 * w - 1.6 * h }, '*': { dy: -6 * h, dz: 2 * hump(t, 0.3, 0.5, 0.8) } };
  };
});

// アライマ: a masked ringtailed washer standing at a puddle, rubbing something between its paws.
const RACCOON = model((m) => {
  m.ell(0, 0, 0.3, 5, 4, 0.3, 'p');
  m.pair('leg', [1.8, 1, 3], () => m.limb(1.8, 1, 3, 1, 2, 0.4, 0.6, 0.8, 'd'));
  m.hull(0, 0.4, [[2.4, 3, 2.6], [6.4, 2.8, 2.4, -0.4], [9, 2.2, 2, -0.6]], 'b');
  m.part('tail', [0, 2.6, 4], () => {
    m.limb(0, 2.6, 4, 1.4, 0, 7, 7, 1.2, 'b');
    for (const k of [0.25, 0.5, 0.75]) m.tint(-2, 2.6 + 4.4 * k - 0.4, 4 + 3 * k - 1.4, 2, 2.6 + 4.4 * k + 0.4, 4 + 3 * k + 1.4, 'k');
  });
  m.pair('arm', [2, -1.6, 8], () => {
    m.limb(2, -1.4, 8, 0.6, 0.8, -3.4, 6, 0.5, 'd');
  });
  m.ell(0, -3.6, 5.8, 1, 0.8, 0.8, 'w');
  m.part('head', [0, -0.6, 10], () => {
    m.ell(0, -0.8, 11.4, 2.8, 2.4, 2.2, 'b');
    m.ell(0, -3, 10.8, 1.2, 1.2, 0.9, 'l');
    m.ell(0, -4, 11, 0.4, 0.3, 0.3, 'k');
    m.sym(() => m.cone(1.8, 0, 13, 15.4, 0.9, 'b'));
    m.tint(-2.8, -4, 11.2, 2.8, -1, 12.4, 'k');
  });
  m.sym(() => m.paintFront(1, 11.6, 'w', 0.5, 0.5));
  m.idle = (t) => ({ 'arm.R': { rx: 0.3 * sn(t, 3), dx: -0.3 * sn(t, 3) }, 'arm.L': { rx: -0.3 * sn(t, 3), dx: 0.3 * sn(t, 3) }, tail: { rz: 0.2 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: 0.4 * w - 1.2 * h }, 'arm.L': { rx: 0.4 * w - 1.2 * h }, '*': { dy: -7 * h } };
  };
});

// シカノオウ: a stag with branching antlers, white spots on its flanks.
const STAG = model((m) => {
  m.hull(0, 0.6, [[7.6, 2.2, 5], [9.4, 2.4, 5.2], [11, 2, 4.6]], 'b');
  for (const [x, y] of [[2.2, -1], [2.3, 1.6], [2.1, 3.6], [2.4, 0.4]]) m.sym(() => m.paintTop(x - 0.4, y, 'w', 0.6, 0.6));
  m.pair('leg', [1.4, -2.6, 8], () => m.limb(1.4, -2.6, 8, 0.7, 1.4, -2.6, 0.4, 0.4, 'd'));
  m.pair('hind', [1.4, 3.8, 8], () => m.limb(1.4, 3.8, 8, 0.8, 1.4, 4.2, 0.4, 0.4, 'd'));
  m.ell(0, 5.6, 11, 0.8, 0.6, 0.8, 'w');
  m.part('head', [0, -3.6, 11], () => {
    m.limb(0, -3.6, 11, 1.2, 0, -4.6, 14, 0.9, 'b');
    m.ell(0, -5.4, 15, 1.4, 2, 1.3, 'b');
    m.ell(0, -7.2, 14.6, 0.6, 0.5, 0.5, 'k');
    m.sym(() => {
      m.ell(1.8, -4.6, 15.8, 0.9, 0.3, 0.5, 'b');
      m.rod(0.8, -5, 16, 2.6, -4.4, 20, 0.3, 'n');
      m.rod(2.6, -4.4, 20, 4.6, -3.6, 23, 0.25, 'n');
      m.rod(2.6, -4.4, 20, 2.4, -5.4, 23, 0.22, 'n');
      m.rod(1.8, -4.6, 18, 3.8, -6, 19, 0.22, 'n');
      m.rod(3.6, -4, 21.4, 5.8, -4, 21.4, 0.2, 'n');
    });
  });
  m.sym(() => m.paintFront(0.8, 15.4, 'k', 0.4, 0.5));
  m.idle = (t) => ({ ...quad(t, 0.15), head: { rx: 0.05 * sn(t), rz: 0.06 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: 0.5 * w - 0.3 * h }, '*': { dy: -9 * h }, 'leg.R': { rx: -0.6 * w }, 'leg.L': { rx: -0.6 * w } };
  };
});

// サルボウ: a little monkey hanging from a branch by its curled tail, holding a fruit.
const MONKEY = model((m) => {
  m.rod(-8, 0, 21, 8, 0, 21, 0.6, 'n');
  m.ell(5, 0, 21.8, 1, 0.6, 0.6, 'g');
  m.part('body', [0, 0, 21], () => {
    m.limb(0, 1.6, 21, 0.4, 0, 2, 14, 0.5, 'b');
    m.lathe(0, 2, [[20.4, 0.6], [21.4, 0.6]], 'b');
    m.ell(0, 0.6, 12.4, 2.4, 2, 2.8, 'b');
    m.ell(0, -1.2, 12, 1.4, 0.6, 2, 'l');
    m.sym(() => m.limb(1.4, 0.4, 10, 0.6, 1.8, -0.6, 6.6, 0.5, 'b'));
    m.sym(() => m.limb(2.2, 0, 13.6, 0.5, 2.6, -1.4, 10.4, 0.45, 'b'));
    m.ell(-2.6, -1.8, 10, 1, 1, 1, 'r');
    m.ell(0, -0.2, 6.2 + 10.6 - 2, 2.4, 2.2, 2.2, 'b');
    m.ell(0, -2, 6.2 + 10.6 - 2.4, 1.6, 0.8, 1.6, 'l');
    m.sym(() => m.ell(2.6, 0, 6.2 + 10.6 - 1.6, 0.9, 0.4, 0.9, 'l'));
  });
  m.sym(() => m.paintFront(0.5, 15, 'k', 0.4, 0.5));
  m.idle = (t) => ({ body: { ry: 0.12 * sn(t), rx: 0.08 * sn(t, 1, 0.25) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { body: { rx: 0.5 * w - 0.9 * h } };
  };
});

// ムネタタキ: a big silver-backed ape on its knuckles, beating its chest when it attacks.
const GORILLA = model((m) => {
  m.hull(0, 0.6, [[4, 3.2, 3], [9, 4.6, 3.6, -0.8], [13, 4, 3, -1.4]], 'b');
  m.tint(-4, 1.4, 8, 4, 5, 13, 'l');
  m.ell(0, -2.4, 9.6, 2.8, 1, 2.6, 'd');
  m.pair('leg', [2.2, 1.6, 4], () => m.limb(2.2, 1.6, 4, 1.4, 2.4, 0.4, 0.8, 1.1, 'b'));
  m.pair('arm', [4.4, -1, 12], () => {
    m.limb(4.4, -1, 12, 1.5, 5.4, -2.4, 6, 1.3, 'b');
    m.limb(5.4, -2.4, 6, 1.3, 5.2, -2.6, 1.2, 1.2, 'b');
    m.ell(5.2, -2.8, 0.8, 1.4, 1.6, 0.8, 'd');
  });
  m.part('head', [0, -2, 13.6], () => {
    m.ell(0, -1.8, 14.6, 2.6, 2.4, 2.6, 'b');
    m.ell(0, -1.4, 16.6, 1.8, 1.6, 1.4, 'b');
    m.ell(0, -3.8, 13.8, 1.8, 0.8, 1.4, 'd');
    m.box(-2, -4.2, 15, 2, -3.4, 15.6, 'k');
  });
  m.sym(() => m.paintFront(0.8, 14.6, 'y', 0.6, 0.4));
  m.idle = (t) => ({ head: { rz: 0.08 * sn(t, 0.5) }, '*': { dz: 0.3 * sn(t) }, 'arm.R': { rx: 0.06 * sn(t) }, 'arm.L': { rx: -0.06 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    const beat = sn(t, 6) * w;
    return { 'arm.R': { rx: -1.2 * w + 0.6 * beat - 0.6 * h }, 'arm.L': { rx: -1.2 * w - 0.6 * beat - 0.6 * h }, '*': { dy: -7 * h, dz: 1.5 * w } };
  };
});

// ウシモー: a patched dairy cow with a cowbell at its neck.
const COW = model((m) => {
  m.hull(0, 0.4, [[6, 3, 5.6], [8, 3.4, 6], [10, 3, 5.4]], 'b');
  for (const [x, y, z] of [[3, -1, 8.4], [3, 3, 7], [-3, 1, 9], [-3, -2.6, 7], [0, 2, 10.4]]) m.ell(x, y, z, 1.6, 1.8, 1.4, 'k');
  m.pair('leg', [2, -3.4, 6], () => m.limb(2, -3.4, 6, 1, 2, -3.4, 0.6, 0.8, 'b'));
  m.pair('hind', [2, 4, 6], () => m.limb(2, 4, 6, 1, 2, 4.4, 0.6, 0.8, 'b'));
  m.sym(() => m.cyl(2, -3.4, 0, 1, 0.9, 'k'));
  m.ell(0, 3.4, 5.4, 1.4, 1, 0.8, 'q');
  m.part('tail', [0, 6, 9], () => m.limb(0, 6, 9.4, 0.3, 0, 6.8, 5, 0.25, 'b'));
  m.part('head', [0, -5, 9], () => {
    m.ell(0, -6, 10, 2.2, 2.2, 2.2, 'b');
    m.ell(0, -8, 9, 2, 1, 1.4, 'q');
    m.sym(() => m.ell(0.8, -9, 9.2, 0.3, 0.2, 0.3, 'k'));
    m.sym(() => {
      m.ell(2.8, -5.4, 11, 1.2, 0.4, 0.6, 'b');
      m.limb(1.4, -5.6, 12, 0.5, 2.6, -5.6, 13.6, 0.25, 'y');
    });
    m.ell(-1, -5.6, 11.6, 1, 1.2, 1, 'k');
    m.cone(0, -5.6, 7.8, 6, 0.9, 'y');
  });
  m.sym(() => m.paintFront(1, 10.8, 'k', 0.5, 0.5));
  m.idle = (t) => ({ ...quad(t, 0.1), head: { rx: 0.08 * sn(t), rz: 0.05 * sn(t, 0.5) }, tail: { rz: 0.4 * sn(t) } });
  m.attack = bite('head', 8);
});

// ブタマル: a round pink pig with a curly tail and a big snout.
const PIG = model((m) => {
  m.ell(0, 0.6, 5.4, 4, 5, 3.8, 'b');
  m.pair('leg', [2.2, -2.4, 3], () => m.limb(2.2, -2.4, 3, 0.9, 2.2, -2.4, 0.4, 0.8, 'b'));
  m.pair('hind', [2.2, 3.4, 3], () => m.limb(2.2, 3.4, 3, 0.9, 2.2, 3.4, 0.4, 0.8, 'b'));
  m.sym(() => m.cyl(2.2, -2.4, 0, 0.6, 0.85, 'd'));
  m.part('tail', [0, 5.4, 7], () => {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU * 1.3;
      m.ell(Math.cos(a) * 0.8, 6 + i * 0.12, 7.4 + Math.sin(a) * 0.8, 0.3, 0.3, 0.3, 'b');
    }
  });
  m.part('head', [0, -3.4, 7], () => {
    m.ell(0, -4, 7, 3, 2.6, 2.8, 'b');
    m.cyl(0, -6.4, 5.6, 7.8, 1.3, 'l');
    m.tint(-1.4, -7.8, 5.4, 1.4, -6.3, 8, 'l');
    m.sym(() => m.paintFront(0.6, 6.6, 'd', 0.4, 0.6));
    m.sym(() => m.beam(1.8, -3.6, 9.2, 3, -4.6, 10.6, 1.4, 0.4, 'b', 0.8));
  });
  m.sym(() => m.paintFront(1.4, 8.4, 'k', 0.5, 0.5));
  m.idle = (t) => ({ ...quad(t, 0.15), tail: { ry: 0.4 * sn(t, 2) }, head: { rx: 0.06 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { dy: 2 * w - 9 * h }, head: { rx: 0.3 * w - 0.2 * h } };
  };
});

// イヌマル: a curly-tailed little dog sitting with its ears up and tongue out.
const DOG = model((m) => {
  m.hull(0, 1, [[1, 2.6, 2.8], [5, 2.6, 2.4, -0.6], [8, 2, 1.8, -1]], 'b');
  m.ell(0, -1.2, 5.6, 1.8, 1, 2.6, 'w');
  m.pair('leg', [1.4, -1.4, 4], () => m.limb(1.4, -1.4, 4, 0.6, 1.4, -1.8, 0.4, 0.5, 'b'));
  m.pair('hind', [2.4, 2.6, 2], () => m.ell(2.6, 1.6, 1.4, 1.2, 2.4, 1.4, 'b'));
  m.part('tail', [0, 3.4, 5], () => {
    m.limb(0, 3.4, 5, 0.7, 0, 4.6, 8, 0.6, 'b');
    m.limb(0, 4.6, 8, 0.6, 0, 3.4, 9, 0.4, 'w');
  });
  m.part('head', [0, -1, 9], () => {
    m.ell(0, -1, 10.6, 2.6, 2.4, 2.2, 'b');
    m.ell(0, -3.2, 10, 1.3, 1.2, 1, 'w');
    m.ell(0, -4.2, 10.6, 0.5, 0.3, 0.4, 'k');
    m.ell(0, -3.6, 8.8, 0.5, 0.6, 0.6, 'r');
    m.sym(() => m.cone(1.6, -0.6, 12.2, 15, 0.9, 'b'));
    m.sym(() => m.ell(1.8, -3, 10.8, 0.6, 0.4, 0.5, 'w'));
  });
  m.sym(() => m.paintFront(1, 11.4, 'k', 0.5, 0.6));
  m.idle = (t) => ({ tail: { ry: 0.5 * sn(t, 3) }, head: { rz: 0.1 * sn(t, 0.5), rx: 0.05 * sn(t, 2) } });
  m.attack = bite('head', 8);
});

// アリクイ: an anteater with a long tube nose, a bushy fan tail and big claws.
const ANTEATER = model((m) => {
  m.hull(0, 0.4, [[4, 2.4, 4.6], [6, 2.8, 5], [8, 2.2, 4.4]], 'b');
  m.beam(-3, -2, 7, 3, 2.6, 7.4, 0.6, 6, 'k');
  m.tint(-3, -4, 4, 3, 5, 7.6, 'b');
  m.pair('leg', [1.8, -2.6, 5], () => {
    m.limb(1.8, -2.6, 5, 0.9, 1.8, -2.8, 0.6, 0.7, 'w');
    for (const x of [-0.4, 0.4]) m.limb(1.8 + x, -3.2, 0.6, 0.2, 1.8 + x, -4.4, 0.2, 0.15, 'k');
  });
  m.pair('hind', [1.8, 3.4, 5], () => m.limb(1.8, 3.4, 5, 0.9, 1.8, 3.4, 0.6, 0.7, 'b'));
  m.part('tail', [0, 4.6, 6], () => m.beam(0, 4.6, 6, 0, 9, 12, 2.6, 1.4, 'd', 2));
  m.part('head', [0, -4, 7], () => {
    m.limb(0, -4, 7.4, 1.4, 0, -10, 5.6, 0.45, 'b');
    m.sym(() => m.ell(1.2, -4, 9, 0.5, 0.3, 0.5, 'b'));
    m.limb(0, -10, 5.6, 0.15, 0, -11.6, 4, 0.1, 'r');
  });
  m.sym(() => m.paintFront(0.6, 7.8, 'k', 0.4, 0.4));
  m.idle = (t) => ({ ...quad(t, 0.15), head: { rx: 0.1 * sn(t, 2) }, tail: { rz: 0.15 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'leg.R': { rx: 0.6 * w - 1.4 * h, dz: 2 * w }, 'leg.L': { rx: 0.6 * w - 1.4 * h, dz: 2 * w }, '*': { dy: -6 * h } };
  };
});

// カピバラン: a calm, barrel-shaped water rodent with a little bird resting on its head.
const CAPYBARA = model((m) => {
  m.rbox(-3.2, -3.8, 2, 3.2, 4.6, 8.4, 2.6, 'b');
  m.pair('leg', [2, -2.6, 2.6], () => m.limb(2, -2.6, 2.6, 0.7, 2, -2.6, 0.3, 0.6, 'd'));
  m.pair('hind', [2, 3.4, 2.6], () => m.limb(2, 3.4, 2.6, 0.8, 2, 3.4, 0.3, 0.6, 'd'));
  m.part('head', [0, -3.6, 7], () => {
    m.rbox(-2, -9, 5.6, 2, -3.4, 10, 1.6, 'b');
    m.box(-1.2, -9.2, 7.4, 1.2, -8.8, 8.6, 'd');
    m.sym(() => m.ell(1.6, -4, 10.2, 0.6, 0.4, 0.5, 'd'));
    m.part('bird', [0, -5, 10], () => {
      m.ell(0, -5.4, 11, 0.9, 1.2, 0.9, 'p');
      m.limb(0, -6.4, 11.2, 0.2, 0, -7, 11, 0.1, 'y');
      m.sym(() => m.paintFront(0.3, 11.2, 'k', 0.3, 0.3));
    });
  });
  m.sym(() => m.box(1.6, -7.4, 8.6, 2.1, -6.8, 8.9, 'k'));
  m.idle = (t) => ({ ...quad(t, 0.06), bird: { rz: 0.4 * sn(t, 0.5), dz: 0.2 * Math.max(0, sn(t, 2)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { dy: 2 * w - 8 * h }, bird: { dz: 4 * h } };
  };
});

// ワオン: a lemur with huge round eyes and a long ringed tail held high.
const LEMUR = model((m) => {
  m.ell(0, 0.6, 6, 2.2, 2.4, 3, 'b');
  m.ell(0, -1.2, 6, 1.4, 0.8, 2.2, 'w');
  m.pair('leg', [1.6, 0, 3], () => m.limb(1.6, 0.4, 3.6, 0.8, 1.8, -0.8, 0.6, 0.5, 'b'));
  m.pair('arm', [1.8, -0.6, 7.6], () => m.limb(1.8, -0.6, 7.6, 0.5, 2.2, -2, 5.4, 0.4, 'b'));
  m.part('tail', [0, 2.6, 4.6], () => {
    for (let i = 0; i < 12; i++) {
      const a = (i / 11) * Math.PI * 0.9;
      m.ell(0, 3 + Math.sin(a) * 3.6, 4.6 + (1 - Math.cos(a)) * 7, 0.7, 0.7, 0.8, i % 2 ? 'k' : 'w');
    }
  });
  m.part('head', [0, -0.4, 9], () => {
    m.ell(0, -0.6, 10.4, 2, 1.8, 1.8, 'w');
    m.ell(0, -2.6, 10, 0.8, 1.2, 0.7, 'k');
    m.sym(() => m.ell(1.6, 0, 12, 0.8, 0.3, 0.8, 'b'));
    m.sym(() => m.ell(0.8, -1.8, 10.8, 0.8, 0.5, 0.8, 'k'));
  });
  m.sym(() => m.paintFront(0.4, 10.6, 'y', 0.8, 0.8));
  m.sym(() => m.paintFront(0.6, 10.8, 'k', 0.3, 0.4));
  m.idle = (t) => ({ tail: { rx: 0.08 * sn(t), rz: 0.15 * sn(t, 0.5) }, head: { rz: 0.15 * sn(t, 0.5) } });
  m.attack = hopAttack(7);
});

// マンモン: a woolly mammoth with great curling tusks and a long trunk.
const MAMMOTH = model((m) => {
  m.scale = 1.15;
  m.hull(0, 0.8, [[4, 4, 5.6], [9, 4.6, 6, -0.4], [13, 3.6, 4.6, -1.4]], 'b');
  for (let i = 0; i < 6; i++) m.tint(-5, -6, 3 + i * 1.6, 5, 7, 3.4 + i * 1.6, 'd');
  m.pair('leg', [2.6, -2.8, 5], () => m.limb(2.6, -2.8, 5, 1.6, 2.6, -2.8, 0.6, 1.4, 'b'));
  m.pair('hind', [2.6, 4, 5], () => m.limb(2.6, 4, 5, 1.6, 2.6, 4, 0.6, 1.4, 'b'));
  m.part('head', [0, -4, 11], () => {
    m.ell(0, -4.6, 12, 3, 2.6, 3.2, 'b');
    m.sym(() => m.ell(3, -3.4, 11.4, 1.2, 1.6, 2.2, 'd'));
    m.limb(0, -6.6, 11, 1.2, 0, -8, 6, 0.8, 'b');
    m.limb(0, -8, 6, 0.8, 0, -8.4, 2.6, 0.5, 'b');
    m.sym(() => {
      for (let i = 0; i < 9; i++) {
        const a = (i / 8) * Math.PI * 1.1;
        m.ell(1.6 + i * 0.2, -6.4 - Math.sin(a) * 3.4, 9.4 - (1 - Math.cos(a)) * 1.8 + i * 0.4, 0.6 - i * 0.03, 0.6, 0.6, 'w');
      }
    });
  });
  m.sym(() => m.paintFront(1.4, 13.4, 'k', 0.5, 0.5));
  m.idle = (t) => ({ ...quad(t, 0.08), head: { rx: 0.05 * sn(t), rz: 0.04 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.3 * w + 0.4 * h }, '*': { dy: -6 * h }, 'leg.R': { rx: -0.6 * w, dz: 2 * w }, 'leg.L': { rx: -0.6 * w, dz: 2 * w } };
  };
});

// =====================================================================================
// Birds

// ガアガア: a waddling duck with a flat orange bill.
const DUCK = model((m) => {
  m.ell(0, 1, 5, 3, 4, 2.8, 'b');
  m.part('tail', [0, 4.6, 6], () => m.cone(0, 5, 5.8, 8.4, 1.2, 'b'));
  m.pair('wing', [2.6, 1, 6], () => m.ell(3, 1.8, 5.6, 0.6, 2.6, 1.6, 'l'));
  m.pair('leg', [1.2, 0, 2.4], () => {
    m.rod(1.2, 0, 2.4, 1.2, 0, 0.6, 0.3, 'y');
    m.beam(1.2, 0, 0.3, 1.2, -1.8, 0.3, 1.6, 0.3, 'y');
  });
  m.part('head', [0, -2, 7], () => {
    m.limb(0, -1.6, 6.6, 1.1, 0, -2.2, 9, 1, 'p');
    m.ell(0, -2.4, 10, 1.6, 1.6, 1.6, 'p');
    m.beam(0, -3.6, 9.6, 0, -5.8, 9.4, 1.6, 0.6, 'y');
  });
  m.ell(0, -1.4, 7.4, 1.4, 0.4, 0.4, 'w');
  m.sym(() => m.paintFront(0.8, 10.4, 'k', 0.4, 0.4));
  m.idle = (t) => ({ ...walk(t, { leg: 0.3, lift: 0.3, bob: 0.3 }), '*': { rz: 0.06 * sn(t) }, tail: { rz: 0.2 * sn(t, 2) } });
  m.attack = peck(7);
});

// チュンスケ: a round sparrow, puffed up against the cold.
const SPARROW = model((m) => {
  m.ell(0, 0.4, 5, 3.6, 3.6, 3.4, 'b');
  m.ell(0, -1.4, 4.2, 2.8, 2, 2.4, 'w');
  m.part('tail', [0, 3.4, 5], () => m.beam(0, 3.4, 5, 0, 6.4, 6.4, 1.8, 0.4, 'd'));
  m.pair('wing', [3, 0.6, 5.6], () => {
    m.ell(3.2, 1, 5.2, 0.7, 2.4, 1.8, 'd');
    for (const z of [4.4, 5.4]) m.tint(3, -1, z, 4, 3.4, z + 0.3, 'w');
  });
  m.pair('leg', [1, 0, 1.6], () => m.rod(1, 0, 1.6, 1, -0.4, 0, 0.2, 'n'));
  m.ell(0, -1, 8.4, 2.6, 2.2, 1.8, 'n');
  m.cone(0, -3.6, 6.6, 6.6, 0.4, 'k');
  m.limb(0, -3.2, 6.4, 0.5, 0, -4.4, 6.4, 0.1, 'k');
  m.sym(() => m.paintFront(2.4, 5.6, 'k', 0.6, 0.6));
  m.sym(() => m.paintFront(1.2, 7, 'k', 0.5, 0.5));
  m.idle = (t) => ({ '*': { dz: 0.8 * Math.max(0, sn(t, 2)) }, tail: { rx: 0.2 * sn(t, 2) } });
  m.attack = peck(7);
});

// ハトマメ: a pigeon bobbing its head as it walks, a shimmer of green at its neck.
const PIGEON = model((m) => {
  m.scale = 1.2;
  m.ell(0, 1, 6, 2.6, 4, 2.8, 'b');
  m.part('tail', [0, 4.6, 6], () => m.beam(0, 4.4, 6.4, 0, 8, 5.4, 2, 0.4, 'd'));
  m.pair('wing', [2.4, 1, 7], () => {
    m.ell(2.6, 2, 6.6, 0.6, 3, 1.8, 'l');
    for (const y of [1.4, 3]) m.tint(2, y, 5, 4, y + 0.5, 8, 'k');
  });
  m.pair('leg', [1, 0.6, 3.4], () => m.rod(1, 0.6, 3.4, 1.1, 0.2, 0.3, 0.25, 'r'));
  m.part('head', [0, -1.6, 8], () => {
    m.limb(0, -1.4, 7.6, 1.5, 0, -2.4, 10, 1.1, 'p');
    m.ell(0, -2.6, 10.8, 1.3, 1.5, 1.3, 'b');
    m.limb(0, -3.8, 10.6, 0.4, 0, -4.8, 10.2, 0.2, 'k');
    m.ell(0, -3.8, 11, 0.4, 0.3, 0.2, 'w');
  });
  m.sym(() => m.paintFront(0.7, 11, 'r', 0.4, 0.4));
  m.idle = (t) => ({ ...walk(t, { leg: 0.3, lift: 0.4, bob: 0.2 }), head: { dy: -0.8 * sn(t, 2) } });
  m.attack = peck(8);
});

// カモメン: a gull gliding on bent wings, a red spot on its yellow bill.
const GULL = model((m) => {
  m.part('body', [0, 0, 10], () => {
    m.ell(0, 0.6, 10, 1.8, 4, 1.8, 'w');
    m.pair('wing', [1.4, 0, 11], () => {
      m.beam(1.4, 0.2, 11, 6, 0.6, 13.4, 3, 0.4, 'b');
      m.beam(6, 0.6, 13.4, 11, 1.4, 11.6, 2.6, 0.4, 'b', 2);
      m.tint(9, -2, 10, 12, 4, 14, 'k');
    });
    m.beam(0, 4, 10.4, 0, 6.4, 10.4, 2, 0.3, 'w');
    m.ell(0, -3.4, 11.4, 1.3, 1.6, 1.3, 'w');
    m.beam(0, -4.6, 11.2, 0, -6.4, 10.8, 0.8, 0.5, 'y');
    m.ell(0, -5.8, 10.6, 0.3, 0.3, 0.3, 'r');
    m.pair('leg', [0.8, 1.6, 9], () => m.rod(0.8, 1.6, 8.6, 0.8, 3, 7.6, 0.2, 'y'));
  });
  m.sym(() => m.paintFront(0.6, 11.8, 'k', 0.4, 0.4));
  m.idle = (t) => ({ '*': { dz: 1.2 * sn(t), rx: 0.06 * sn(t, 1, 0.25), ry: 0.1 * sn(t, 0.5) }, 'wing.R': { ry: 0.15 * sn(t) }, 'wing.L': { ry: -0.15 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { dy: -5 * h, dz: 2 * w - 3 * h, rx: 0.1 * h }, 'wing.R': { ry: 0.5 * w }, 'wing.L': { ry: -0.5 * w } };
  };
});

// サギノミ: a tall heron standing on one leg, its neck folded in an S, a spear bill.
const HERON = model((m) => {
  m.scale = 1.15;
  m.rod(0.6, 0, 9.4, 0.6, 0, 0.4, 0.4, 'y');
  m.beam(0.6, 0, 0.3, 0.6, -1.6, 0.3, 1.2, 0.3, 'y');
  m.limb(-0.6, 0.6, 9.4, 0.4, -1.6, 1.6, 7, 0.35, 'y');
  m.limb(-1.6, 1.6, 7, 0.35, -0.6, 0.6, 5.6, 0.3, 'y');
  m.ell(0, 1, 11, 2, 3.6, 2.2, 'b');
  m.part('tail', [0, 4, 10.4], () => m.beam(0, 4, 10.4, 0, 6.4, 9, 1.8, 0.4, 'd'));
  m.pair('wing', [1.8, 1, 11.4], () => m.ell(2, 1.6, 10.8, 0.5, 3, 1.6, 'd'));
  m.part('head', [0, -1.6, 12], () => {
    m.limb(0, -1.6, 12, 0.7, 0, -0.4, 14.4, 0.5, 'b');
    m.limb(0, -0.4, 14.4, 0.5, 0, -1.4, 16.6, 0.5, 'b');
    m.ell(0, -1.6, 17.2, 0.9, 1.2, 0.9, 'w');
    m.beam(0, -2.6, 17, 0, -6.4, 16.4, 0.6, 0.5, 'y', 1.4);
    m.limb(0, -0.6, 17.8, 0.2, 0, 2.4, 17.4, 0.1, 'k');
  });
  m.sym(() => m.paintFront(0.5, 17.2, 'k', 0.3, 0.3));
  m.idle = (t) => ({ head: { rx: 0.06 * sn(t, 0.5), dy: -0.4 * sn(t, 0.5) }, '*': { rz: 0.03 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.2 * w + 0.8 * h, dy: 2 * w - 5 * h }, '*': { dy: -3 * h } };
  };
});

// ニジバシ: a puffin standing upright, its big striped bill holding a row of little fish.
const PUFFIN = model((m) => {
  m.ell(0, 0.4, 6, 2.6, 2.4, 3.6, 'k');
  m.ell(0, -1.2, 5.6, 2, 1, 3, 'w');
  m.pair('wing', [2.4, 0.4, 7], () => m.ell(2.6, 0.8, 6, 0.5, 1.6, 2.6, 'k'));
  m.pair('leg', [1, -0.6, 2.4], () => {
    m.rod(1, -0.4, 2.6, 1, -0.4, 0.8, 0.3, 'r');
    m.beam(1, -0.4, 0.4, 1, -2, 0.4, 1.4, 0.4, 'r');
  });
  m.part('head', [0, -0.4, 9.6], () => {
    m.ell(0, -0.4, 10.8, 2.2, 2, 2, 'k');
    m.tint(-2.4, -3, 9.6, 2.4, -0.4, 11.6, 'w');
    m.hull(0, -2.6, [[9.2, 0.6, 0.6, -0.6], [10.4, 0.8, 1.4, -1], [11.6, 0.5, 0.6, -0.6]], 'p');
    m.tint(-1, -4, 9, 1, -2.8, 12, 'q');
    m.tint(-1, -3.2, 9, 1, -2.9, 12, 'y');
    for (const x of [-1, 0, 1]) m.ell(x, -3.6, 9.4, 0.25, 0.3, 0.6, 't');
  });
  m.sym(() => m.paintFront(0.8, 11.2, 'k', 0.4, 0.4));
  m.idle = (t) => ({ ...walk(t, { leg: 0.2, lift: 0.3, bob: 0.2 }), '*': { rz: 0.08 * sn(t) }, 'wing.R': { ry: 0.2 * Math.max(0, sn(t, 2)) }, 'wing.L': { ry: -0.2 * Math.max(0, sn(t, 2)) } });
  m.attack = peck(7);
});

// カワセミン: a tiny kingfisher perched on a reed, bright blue back and an orange breast.
const KINGFISHER = model((m) => {
  m.scale = 1.25;
  m.rod(-1, 0, 0, -1, 0.4, 8, 0.4, 'n');
  m.beam(-1, 0.4, 8, -2.6, 0.6, 10, 0.8, 0.2, 'g', 0.8);
  m.part('body', [0, 0, 8], () => {
    m.ell(0, 0.6, 9.6, 2, 2.2, 2.4, 'b');
    m.ell(0, -0.6, 9, 1.6, 1.4, 1.8, 'p');
    m.beam(0, 2.4, 9, 0, 3.8, 7, 1.2, 0.3, 'd');
    m.sym(() => m.ell(2, 1.2, 9.4, 0.4, 1.8, 1.4, 'd'));
    m.ell(0, -0.4, 12.4, 1.6, 1.6, 1.4, 'b');
    m.tint(-2, -2, 11.8, 2, 0, 12.2, 'p');
    m.beam(0, -1.6, 12.2, 0, -5.6, 11.8, 0.6, 0.5, 'k', 1.6);
  });
  m.sym(() => m.paintFront(0.8, 12.6, 'k', 0.4, 0.4));
  m.idle = (t) => ({ body: { rz: 0.1 * sn(t, 0.5), rx: 0.04 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { body: { rx: 0.2 * w + 0.3 * h, dy: -4 * h, dz: -1 * h } };
  };
});

// ムササビン: a flying squirrel spread flat as a cloth, gliding down.
const FLYSQUIRREL = model((m) => {
  m.part('body', [0, 0, 10], () => {
    m.ell(0, 0.4, 10, 2, 3.6, 1.2, 'b');
    m.hull(0, 0.6, [[9.6, 6, 3.6], [10.2, 6.4, 3.8]], 'b', 4);
    m.tint(-7, -4, 9, 7, 5, 9.8, 'l');
    m.sym(() => m.ell(6, -3, 10, 0.6, 0.6, 0.5, 'd'));
    m.sym(() => m.ell(6, 4.2, 10, 0.6, 0.6, 0.5, 'd'));
    m.beam(0, 4, 10, 0, 9, 9.4, 2.2, 1, 'b', 1);
    m.ell(0, -3.6, 10.8, 1.6, 1.4, 1.4, 'b');
    m.sym(() => m.cone(1, -3.4, 12, 13.2, 0.5, 'b'));
  });
  m.sym(() => m.paintFront(0.4, 11, 'k', 0.6, 0.7));
  m.idle = (t) => ({ body: { dz: 1.4 * sn(t), rx: 0.08 * sn(t, 1, 0.25), ry: 0.12 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { body: { dy: -5 * h, dz: 3 * w - 3 * h, rx: 0.15 * h } };
  };
});

// ワタリドリ: an albatross with enormous long narrow wings, gliding the ocean winds.
// ノドブクロ: a black seabird perched on a rock, its throat blown up into a huge red balloon.
const FRIGATE = model((m) => {
  m.ell(0, 0.6, 1.4, 4.4, 3.6, 1.6, 'n');
  m.ell(0, 1, 8, 2.2, 3.4, 2.4, 'b');
  m.part('tail', [0, 4, 8], () => m.sym(() => m.beam(0.2, 4, 8, 1.4, 9, 6, 0.8, 0.3, 'b', 1.4)));
  m.pair('wing', [2, 0.6, 9.4], () => m.beam(2, 0.6, 9.4, 9.4, 2.6, 14, 2.2, 0.4, 'b', 3));
  m.pair('leg', [1, 0.6, 6], () => m.rod(1, 0.6, 6, 1, 0.2, 2.8, 0.3, 'd'));
  m.part('pouch', [0, -2, 7], () => {
    m.ell(0, -2.8, 7, 2.6, 2.4, 2.8, 'p');
    m.ell(-0.8, -4.6, 8, 0.6, 0.3, 0.8, 'w');
  });
  m.part('head', [0, -1.6, 10.6], () => {
    m.ell(0, -1.8, 11.6, 1.4, 1.6, 1.4, 'b');
    m.limb(0, -3, 11.4, 0.45, 0, -6, 11.2, 0.3, 'd');
    m.limb(0, -6, 11.2, 0.3, 0, -6.4, 10.4, 0.2, 'd');
  });
  m.sym(() => m.paintFront(0.6, 12, 'w', 0.4, 0.4));
  m.idle = (t) => ({ pouch: { sx: 1 + 0.06 * sn(t), sz: 1 + 0.06 * sn(t) }, 'wing.R': { ry: 0.1 * sn(t, 0.5) }, 'wing.L': { ry: -0.1 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { pouch: { sx: 1 + 0.3 * w, sz: 1 + 0.3 * w }, 'wing.R': { ry: 0.6 * w - 0.6 * h }, 'wing.L': { ry: -0.6 * w + 0.6 * h }, head: { rx: 0.5 * h }, '*': { dy: -8 * h, dz: 3 * hump(t, 0.3, 0.5, 0.8) } };
  };
});

// ドードン: a fat flightless bird with a huge hooked beak and a curly tuft for a tail.
const DODO = model((m) => {
  m.ell(0, 0.8, 6, 3.8, 4.4, 3.8, 'b');
  m.pair('wing', [3.4, 0.8, 7], () => m.ell(3.8, 1.2, 6.4, 0.6, 1.4, 1.2, 'l'));
  m.part('tail', [0, 4.6, 8], () => {
    for (const x of [-0.8, 0, 0.8]) m.limb(x, 4.6, 8, 0.5, x * 1.6, 5.6, 10.4, 0.4, 'w');
  });
  m.pair('leg', [1.6, 0.6, 2.6], () => {
    m.limb(1.6, 0.6, 2.6, 0.6, 1.6, 0, 0.6, 0.5, 'y');
    m.ell(1.6, -1, 0.4, 0.8, 1.4, 0.3, 'y');
  });
  m.part('head', [0, -2.4, 9], () => {
    m.limb(0, -2, 8.4, 1.8, 0, -2.6, 10.6, 1.4, 'b');
    m.ell(0, -2.8, 11.6, 1.6, 1.8, 1.6, 'w');
    m.hull(0, -5, [[9.6, 0.6, 1.4, 0.6], [10.6, 1, 2.2, 0], [12, 0.8, 2, 0], [12.8, 0.5, 1.4, 0.4]], 'p');
    m.tint(-1.2, -7.2, 9.4, 1.2, -6, 12.8, 'y');
  });
  m.sym(() => m.paintFront(1, 12, 'k', 0.4, 0.4));
  m.idle = (t) => ({ ...walk(t, { leg: 0.3, lift: 0.4, bob: 0.4 }), '*': { rz: 0.1 * sn(t) }, tail: { rz: 0.2 * sn(t, 2) } });
  m.attack = peck(7);
});

// ミツアシ: a crow of the sun on three legs, a blazing disk behind its back.
const SUNCROW = model((m) => {
  m.part('sun', [0, 3, 12], () => {
    m.beam(-6, 3.4, 12, 6, 3.4, 12, 12, 0.6, 'p');
    m.ell(0, 3.4, 12, 6, 0.4, 6, 'p');
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      m.beam(Math.cos(a) * 6, 3.4, 12 + Math.sin(a) * 6, Math.cos(a) * 8.4, 3.4, 12 + Math.sin(a) * 8.4, 1, 0.4, 'q', 1);
    }
  });
  m.ell(0, 0.6, 9, 2.8, 3, 3, 'b');
  m.pair('wing', [2.6, 0.6, 10], () => m.beam(2.6, 0.6, 10, 9, 1.6, 14, 2.6, 0.4, 'b', 2.4));
  for (const x of [-1.2, 0, 1.2]) {
    m.rod(x, 0, 6.6, x * 1.4, -0.4, 0.6, 0.25, 'd');
    m.beam(x * 1.4, -0.4, 0.3, x * 1.4, -1.8, 0.3, 0.8, 0.3, 'd');
  }
  m.part('head', [0, -1.6, 11], () => {
    m.ell(0, -1.8, 12.4, 1.8, 1.8, 1.7, 'b');
    m.beam(0, -3.4, 12.2, 0, -6, 11.6, 1, 0.8, 'k', 1);
  });
  m.sym(() => m.paintFront(0.8, 12.8, 'r', 0.5, 0.5));
  m.idle = (t) => ({ sun: { ry: 0.1 * sn(t, 0.5), dz: 0.3 * sn(t) }, 'wing.R': { ry: 0.15 * sn(t) }, 'wing.L': { ry: -0.15 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'wing.R': { ry: 0.6 * w - 0.6 * h }, 'wing.L': { ry: -0.6 * w + 0.6 * h }, head: { rx: 0.5 * h }, '*': { dy: -8 * h, dz: 3 * hump(t, 0.3, 0.5, 0.8) } };
  };
});

export const NEW_MODELS_9: Record<string, Voxels> = {
  icecream: ICECREAM,
  drip: DRIP,
  onsen: ONSEN,
  stackslime: STACKSLIME,
  candy: CANDY,
  lavalamp: LAVALAMP,
  splash: SPLASH,
  wave: WAVE,
  foam: FOAM,
  eggslime: EGGSLIME,
  panda: PANDA,
  raccoon: RACCOON,
  stag: STAG,
  monkey: MONKEY,
  gorilla: GORILLA,
  cow: COW,
  pig: PIG,
  dog: DOG,
  anteater: ANTEATER,
  capybara: CAPYBARA,
  lemur: LEMUR,
  mammoth: MAMMOTH,
  duck: DUCK,
  sparrow: SPARROW,
  pigeon: PIGEON,
  gull: GULL,
  heron: HERON,
  puffin: PUFFIN,
  kingfisher: KINGFISHER,
  flysquirrel: FLYSQUIRREL,
  frigate: FRIGATE,
  dodo: DODO,
  suncrow: SUNCROW,
};
