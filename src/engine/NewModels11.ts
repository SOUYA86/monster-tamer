// Still more models made for this game: spirits and things come to life.
// Same conventions as NewModels.ts (x right, front is -y, z up; units of 24 x 24 x 28).
import type { Voxels } from './Voxel';
import { TAU, sn, hump, windUp, strike, model, walk } from './NewModels';

const float = (t: number, k = 1) => ({ '*': { dz: k * sn(t), rz: 0.05 * sn(t, 0.5) } });

// =====================================================================================
// Spirits

// スネコスリ: a small furry spirit like a cat-dog that rubs against travellers' shins on rainy nights.
const SUNEKOSURI = model((m) => {
  m.scale = 1.4;
  m.ell(0, 0.6, 3.6, 3, 4.4, 3, 'b');
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    m.ell(Math.cos(a) * 2.8, 0.6 + Math.sin(a) * 4, 3 + (i % 3) * 0.8, 0.8, 0.8, 0.8, 'l');
  }
  m.pair('leg', [1.4, -1.6, 1], () => m.ell(1.6, -2.6, 0.6, 0.8, 1, 0.6, 'l'));
  m.part('tail', [0, 4.4, 4], () => m.limb(0, 4.4, 4, 1, 0, 6.4, 7, 0.8, 'l'));
  m.part('head', [0, -2.6, 5], () => {
    m.ell(0, -3.4, 5.6, 2.4, 2, 2.2, 'b');
    m.sym(() => m.cone(1.4, -3, 7.2, 9, 0.8, 'b'));
    m.ell(0, -5.2, 5.2, 0.4, 0.3, 0.3, 'p');
  });
  m.sym(() => m.paintFront(0.7, 5.8, 'k', 0.8, 0.3));
  m.idle = (t) => ({ '*': { rz: 0.12 * sn(t, 0.5), dx: 0.6 * sn(t, 0.5) }, tail: { ry: 0.3 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { dy: -8 * h, rz: 0.6 * h, dz: 1.4 * w } };
  };
});

// ザシキコ: a little house spirit child in a bob cut and a red kimono, holding a hand ball.
const ZASHIKIKO = model((m) => {
  m.scale = 1.25;
  m.lathe(0, 0, [[0, 3], [3, 2.6], [7, 1.8], [8, 1.4]], 'b');
  m.tint(-3, -3, 4.4, 3, 3, 5.2, 'q');
  m.pair('arm', [1.6, -0.2, 7], () => {
    m.limb(1.6, -0.2, 7, 0.6, 1.4, -2.2, 5.6, 0.5, 'b');
    m.beam(1.8, -0.6, 7, 2.6, -1, 3.6, 1.8, 0.4, 'b');
  });
  m.part('ball', [0, -2.6, 5], () => {
    m.ell(0, -2.8, 5.4, 1.2, 1.2, 1.2, 'w');
    m.tint(-1.4, -4.2, 5.2, 1.4, -1.4, 5.6, 'p');
    m.tint(-0.2, -4.2, 4, 0.2, -1.4, 7, 'q');
  });
  m.part('head', [0, 0, 8.6], () => {
    m.ell(0, 0, 10.4, 2.2, 2, 2.2, 's');
    m.hull(0, 0.4, [[8.6, 2.4, 2, 0], [11, 2.6, 2.4, 0], [12.6, 2, 2, 0]], 'k', 2);
    m.tint(-1.8, -3, 9, 1.8, -1.2, 11.4, 's');
    m.box(-1.8, -2.2, 11.4, 1.8, -1, 12.6, 'k');
    m.ell(1.6, 0.4, 12.8, 1, 0.5, 0.7, 'q');
    m.ell(2.4, 0.4, 13.2, 0.7, 0.4, 0.6, 'q');
  });
  m.sym(() => m.paintFront(0.6, 10.4, 'k', 0.4, 0.3));
  m.sym(() => m.paintFront(1.2, 9.6, 'r', 0.5, 0.3));
  m.idle = (t) => ({ ball: { dz: 1.4 * Math.abs(sn(t)) }, head: { rz: 0.1 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { ball: { dz: 3 * w, dy: -10 * h }, 'arm.R': { rx: -0.8 * w }, 'arm.L': { rx: -0.8 * w } };
  };
});

// カキノセイ: a ripe persimmon left on the tree too long, grown a face and little stick arms.
const KAKINOSEI = model((m) => {
  m.rod(-6, 0.4, 16, 6, 0.4, 17, 0.5, 'n');
  m.part('body', [0, 0, 16], () => {
    m.rod(0, 0.4, 16, 0, 0.2, 13.4, 0.25, 'n');
    m.ell(0, 0, 9.4, 4, 3.8, 3.4, 'b');
    m.tint(-4.4, -4.4, 12, 4.4, 4.4, 13, 'd');
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4;
      m.beam(0, 0, 12.8, Math.cos(a) * 2.6, Math.sin(a) * 2.6, 13.2, 1.6, 0.3, 'g', 0.8);
    }
    m.pair('arm', [3.8, -0.4, 9], () => m.limb(3.8, -0.4, 9, 0.2, 5.6, -1.2, 7, 0.15, 'n'));
  });
  m.sym(() => m.paintFront(1.4, 9.6, 'k', 0.6, 0.6));
  m.paintFront(-1, 8, 'k', 2, 0.4);
  m.idle = (t) => ({ body: { rx: 0.08 * sn(t), ry: 0.1 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { body: { rx: 0.3 * w - 0.9 * h } };
  };
});

// アズキアライ: a hunched little old spirit by a river, washing beans in a sieve with a rattle.
const AZUKIARAI = model((m) => {
  m.ell(0, -1, 0.4, 6, 4, 0.4, 'i');
  m.pair('leg', [1.4, 0.4, 3], () => m.limb(1.4, 0.6, 3.4, 0.6, 1.8, -0.6, 0.8, 0.5, 's'));
  m.hull(0, 1, [[2.6, 2.6, 2.2], [5.4, 2.6, 2.4, -0.6], [7.4, 2, 2, -1.4]], 'b');
  m.part('head', [0, -1, 7.4], () => {
    m.ell(0, -1.6, 8.6, 2.2, 2, 2.4, 's');
    m.ell(0, -1.4, 10.4, 1.6, 1.6, 1.2, 'w');
    m.ell(0, -3.4, 8.2, 0.5, 0.5, 0.4, 's');
    m.sym(() => m.ell(2.2, -1.4, 8.8, 0.6, 0.4, 0.9, 's'));
  });
  m.pair('arm', [2, -1.4, 6], () => m.limb(2, -1.4, 6, 0.4, 1.6, -3.6, 4.4, 0.35, 's'));
  m.part('sieve', [0, -4.6, 4], () => {
    m.lathe(0, -4.8, [[3, 2.6], [4.2, 3]], 'n');
    for (const [x, y] of [[-1, -5.4], [0.6, -4.2], [1.2, -5.6], [-0.4, -4]]) m.ell(x, y, 4.4, 0.4, 0.4, 0.4, 'p');
  });
  m.sym(() => m.paintFront(0.6, 8.8, 'k', 0.4, 0.3));
  m.idle = (t) => ({ sieve: { dx: 0.6 * sn(t, 3), rz: 0.1 * sn(t, 3) }, 'arm.R': { rx: 0.15 * sn(t, 3) }, 'arm.L': { rx: -0.15 * sn(t, 3) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { sieve: { rx: -0.8 * h, dz: 2 * w }, '*': { dy: -6 * h } };
  };
});

// アカナメ: a spirit that comes to dirty baths at night, one big eye and a long licking tongue.
const AKANAME = model((m) => {
  m.pair('leg', [1.4, 0.4, 3], () => {
    m.limb(1.4, 0.4, 4, 0.6, 1.6, -0.4, 0.4, 0.5, 'b');
    m.ell(1.6, -1.2, 0.4, 0.7, 1.4, 0.4, 'b');
  });
  m.ell(0, 0.6, 7, 3, 2.6, 3.6, 'b');
  m.ell(0, -1.6, 6.4, 2, 0.6, 2.4, 'l');
  m.pair('arm', [2.8, 0, 8.4], () => {
    m.limb(2.8, 0, 8.4, 0.5, 4, -1.6, 6, 0.4, 'b');
    for (const x of [-0.3, 0.3]) m.limb(4 + x, -1.8, 6, 0.15, 4 + x * 2, -2.6, 4.8, 0.1, 'w');
  });
  m.part('head', [0, 0, 10.4], () => {
    m.ell(0, 0, 12, 2.6, 2.4, 2.4, 'b');
    for (const x of [-1.4, 0, 1.4]) m.limb(x, 0.6, 13.6, 0.5, x * 1.4, 1.6, 15.6, 0.2, 'd');
    m.limb(0, -2.4, 10.6, 0.6, 0, -4.4, 8.6, 0.5, 'r');
    m.limb(0, -4.4, 8.6, 0.5, 0, -5, 6.4, 0.6, 'r');
  });
  m.paintFront(-1, 12, 'w', 2, 1.8);
  m.paintFront(-0.4, 12.4, 'k', 0.8, 1);
  m.idle = (t) => ({ ...walk(t, { leg: 0.3, lift: 0.5, arm: 0.3, bob: 0.3 }), head: { rz: 0.1 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.3 * w + 0.6 * h }, '*': { dy: -7 * h } };
  };
});

// テノメ: a blind old wanderer whose eyes sit in the palms of his raised hands.
const TENOME = model((m) => {
  m.pair('leg', [1.2, 0, 3], () => m.limb(1.2, 0, 4, 0.6, 1.3, -0.2, 0.4, 0.5, 's'));
  m.lathe(0, 0.4, [[3, 2.6], [6, 2.4], [9, 2]], 'b');
  m.tint(-3, -3, 3, 3, 3, 3.8, 'd');
  m.part('head', [0, 0, 9.4], () => {
    m.ell(0, 0, 11, 2, 1.8, 2, 's');
    m.tint(-2, -2, 11, 2, 2, 13, 'w');
  });
  m.pair('arm', [2, 0, 8.4], () => {
    m.limb(2, 0, 8.4, 0.5, 4.4, -1, 13, 0.4, 's');
    m.ell(4.6, -1.2, 14, 1.2, 0.5, 1.4, 's');
    for (const dx of [-0.6, 0, 0.6]) m.limb(4.6 + dx, -1.2, 15, 0.2, 4.6 + dx * 1.4, -1.2, 16.4, 0.18, 's');
  });
  m.sym(() => {
    m.paintFront(4.2, 13.6, 'w', 0.9, 0.9);
    m.paintFront(4.4, 13.8, 'p', 0.5, 0.5);
  });
  m.paintFront(-0.8, 11.4, 'k', 1.6, 0.2);
  m.idle = (t) => ({ ...walk(t, { leg: 0.3, lift: 0.4, arm: 0.1, bob: 0.3 }), 'arm.R': { rz: 0.1 * sn(t) }, 'arm.L': { rz: -0.1 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: 0.3 * w - 1.1 * h }, 'arm.L': { rx: 0.3 * w - 1.1 * h }, '*': { dy: -6 * h } };
  };
});

// コナキ: a crying baby-faced old spirit wrapped in a straw cloak who grows heavy as stone.
const KONAKI = model((m) => {
  m.scale = 1.3;
  m.lathe(0, 0.4, [[0.4, 3.4], [3, 3.6], [6.4, 2.6], [8, 1.2]], 'b');
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    m.rod(Math.cos(a) * 1.6, 0.4 + Math.sin(a) * 1.4, 7.6, Math.cos(a) * 3.8, 0.4 + Math.sin(a) * 3.6, 0.6, 0.25, 'd');
  }
  m.part('head', [0, 0, 8], () => {
    m.ell(0, 0, 9.6, 2.4, 2.2, 2.2, 's');
    m.ell(0, 0.2, 11.4, 1.6, 1.4, 0.8, 'l');
    m.ell(0, -2.2, 8.6, 0.8, 0.4, 0.5, 'k');
  });
  m.sym(() => m.paintFront(0.8, 9.8, 'k', 0.6, 0.3));
  m.sym(() => m.paintFront(1, 8.6, 'p', 0.3, 1.2));
  m.idle = (t) => ({ head: { rz: 0.1 * sn(t, 2), dz: 0.2 * sn(t, 4) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { dz: 6 * w - 4 * h, dy: -7 * h, sz: 1 + 0.15 * h } };
  };
});

// ガクブチ: a haunted portrait in a gilt frame, the painted lady's eyes following you, an arm reaching out.
const GAKUBUCHI = model((m) => {
  m.part('frame', [0, 0, 9], () => {
    m.box(-5.4, -0.6, 2.6, 5.4, 0.6, 16.4, 'p');
    m.box(-4.4, -0.8, 3.6, 4.4, 0.4, 15.4, 'b');
    for (const [x, z] of [[-5.4, 2.6], [5.4, 2.6], [-5.4, 16.4], [5.4, 16.4]]) m.ell(x, 0, z, 0.9, 0.9, 0.9, 'p');
    m.ell(0, -0.9, 10.4, 2.2, 0.3, 2.6, 'd');
    m.ell(0, -0.9, 7, 3, 0.3, 2.2, 'q');
    m.ell(0, -1, 10.2, 1.4, 0.3, 1.8, 's');
  });
  m.sym(() => m.paintFront(0.4, 10.4, 'r', 0.5, 0.4));
  m.part('arm.R', [2, -1, 7], () => {
    m.limb(2, -1, 7, 0.5, 4.6, -4.6, 8, 0.4, 's');
    for (const dx of [-0.4, 0, 0.4]) m.limb(4.6 + dx, -4.8, 8, 0.15, 4.6 + dx * 2, -6, 8.4, 0.12, 's');
  });
  m.cyl(0, 0, 0, 2.6, 0.3, 'n');
  m.idle = (t) => ({ ...float(t, 0.8), 'arm.R': { rx: 0.15 * sn(t, 2), rz: 0.1 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { dy: -4 * h, rx: 0.3 * w - 0.4 * h }, '*': { dy: -5 * h } };
  };
});

// ユキオンナ: a pale woman of the snowstorm, long black hair, a white kimono fading into drifting snow.
const YUKIONNA = model((m) => {
  m.part('body', [0, 0, 4], () => {
    m.lathe(0, 0.4, [[1, 0.8], [3, 3], [7, 2.8], [11, 2], [12.4, 1.6]], 'b');
    m.tint(-4, -4, 7.6, 4, 4, 8.4, 'p');
    m.pair('arm', [2, 0, 11], () => m.limb(2, 0, 11, 0.6, 3.6, -2, 9.4, 0.6, 'b'));
    m.ell(0, 0, 14, 1.7, 1.6, 2, 'w');
    m.hull(0, 0.8, [[6, 2, 1.2, 0], [11, 2.2, 1.6, 0], [14.6, 2, 1.8, 0], [16.2, 1.4, 1.4, 0]], 'k', 2);
    m.tint(-1.6, -2, 12.4, 1.6, -0.6, 15.2, 'w');
    for (const [x, z] of [[-3.4, 2], [3, 3.4], [-1.6, 0.6], [4, 0.8]]) m.ell(x, -1, z, 0.5, 0.5, 0.5, 'w');
  });
  m.sym(() => m.paintFront(0.5, 14, 'q', 0.4, 0.3));
  m.paintFront(-0.3, 13, 'r', 0.6, 0.2);
  m.idle = (t) => ({ '*': { dz: 0.8 * sn(t), rz: 0.06 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { dy: -6 * h, rx: -0.2 * w + 0.15 * h }, 'arm.R': { rx: -1.2 * w + 0.4 * h }, 'arm.L': { rx: -1.2 * w + 0.4 * h } };
  };
});

// ヌラリ: a slippery old spirit with a huge bald gourd-shaped head, in a fine robe, smoking a pipe.
const NURARI = model((m) => {
  m.pair('leg', [1, 0, 2], () => {
    m.limb(1, 0, 3, 0.5, 1.2, -0.2, 0.4, 0.4, 's');
    m.box(0.4, -1.4, 0, 1.8, 0.6, 0.4, 'n');
  });
  m.lathe(0, 0.4, [[2, 2.8], [5, 2.6], [8, 2]], 'b');
  m.tint(-3, -3, 5, 3, 3, 5.8, 'p');
  m.ell(0, -1.6, 7, 1, 0.6, 1, 'd');
  m.part('head', [0, 0, 8], () => {
    m.ell(0, 0.6, 13.4, 3.6, 3.8, 4.6, 's');
    m.ell(0, -1.4, 9.6, 2, 1.8, 1.8, 's');
    m.sym(() => m.ell(1.6, -1.6, 8.6, 0.6, 0.4, 1, 'w'));
    m.sym(() => m.ell(2, -0.8, 10, 0.5, 0.3, 0.8, 's'));
  });
  m.part('arm.R', [2.4, 0, 7], () => {
    m.limb(2.4, 0, 7, 0.5, 2.4, -2, 7.6, 0.4, 'b');
    m.rod(2.4, -2.2, 7.8, 1, -4.4, 8.8, 0.15, 'k');
    m.cyl(1, -4.6, 8.8, 9.6, 0.4, 't');
  });
  m.part('smoke', [1, -4.6, 10], () => {
    for (const [dx, z] of [[0, 10.4], [-0.6, 11.6], [0.4, 12.8]]) m.ell(1 + dx, -4.6, z, 0.5, 0.4, 0.4, 'w');
  });
  m.sym(() => m.paintFront(0.6, 10.4, 'k', 0.5, 0.3));
  m.idle = (t) => ({ smoke: { dz: 0.8 * ((t * 0.5) % 1), dx: 0.3 * sn(t) }, head: { rz: 0.06 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { smoke: { dy: -6 * h, sx: 1 + 1.4 * h, sz: 1 + 1.4 * h }, 'arm.R': { rx: -0.4 * w + 0.2 * h } };
  };
});

// クビナシキシ: a headless knight in black armour, carrying its own helmet under one arm.
const HEADLESS = model((m) => {
  m.scale = 1.1;
  m.pair('leg', [1.4, 0, 6], () => {
    m.limb(1.4, 0, 7, 0.9, 1.5, 0, 1, 0.8, 'b');
    m.box(0.6, -1.4, 0, 2.4, 0.8, 1, 'd');
  });
  m.hull(0, 0.2, [[6.4, 2.6, 1.8], [10, 3.2, 2.2], [13, 3.6, 2.4]], 'b');
  m.sym(() => m.ell(3.6, 0, 12.6, 1.4, 1.4, 1.2, 'd'));
  m.cyl(0, 0, 13, 13.6, 1.2, 'd');
  m.part('flame', [0, 0, 13.6], () => {
    m.cone(0, 0, 13.6, 16.6, 1, 'p');
    m.cone(0.6, 0.2, 13.6, 15.4, 0.6, 'q');
  });
  m.tint(-4, -3, 7, 4, 3, 7.6, 'p');
  m.part('arm.L', [-3.6, 0, 12], () => {
    m.limb(-3.6, 0, 12, 0.8, -4, -1.2, 8.6, 0.7, 'b');
    m.ell(-3.4, -2.2, 8.6, 1.8, 1.8, 2, 'd');
    m.box(-4.6, -4, 8.6, -2.2, -3.6, 9, 'k');
    m.paintFront(-4.2, 8.8, 'p', 0.4, 0.3);
    m.paintFront(-3, 8.8, 'p', 0.4, 0.3);
  });
  m.part('arm.R', [3.6, 0, 12], () => {
    m.limb(3.6, 0, 12, 0.8, 4.2, -1, 8, 0.7, 'b');
    m.rod(4.2, -1.2, 8, 4.2, -2.6, 20, 0.25, 't');
    m.beam(4.2, -2.6, 18, 4.2, -2.6, 21.6, 2.4, 0.3, 't', 1);
  });
  m.idle = (t) => ({ ...walk(t, { leg: 0.25, lift: 0.4, arm: 0.1, bob: 0.3 }), flame: { sz: 1 + 0.15 * sn(t, 3), rz: 0.2 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: -1.4 * w + 2 * h }, '*': { dy: -7 * h }, flame: { sz: 1 + 0.6 * h } };
  };
});

// =====================================================================================
// Things

// ケンダマン: a cup-and-ball toy, the ball on its string bouncing as a head.
const KENDAMA = model((m) => {
  m.pair('leg', [1, 0, 2], () => m.limb(1, 0, 2.6, 0.5, 1.2, -0.4, 0.3, 0.4, 'n'));
  m.cyl(0, 0, 2.4, 9, 1, 'b');
  m.box(-3.6, -0.9, 7.6, 3.6, 0.9, 9.6, 'b');
  m.sym(() => m.lathe(3.6, 0, [[7.6, 1.2], [9.6, 1.4]], 'b'));
  m.lathe(0, 0, [[9.6, 1.4], [11, 1.8]], 'b');
  m.part('ball', [0, 0, 12], () => {
    m.ell(0, 0, 14.6, 2.8, 2.8, 2.8, 'p');
    m.tint(-3, -3, 14.2, 3, 3, 14.8, 'w');
    m.rod(0.6, 0, 12, 2, 0, 9, 0.1, 'w');
  });
  m.sym(() => m.paintFront(0.9, 15.4, 'k', 0.6, 0.6));
  m.sym(() => m.paintFront(0.4, 5.6, 'k', 0.3, 0.5));
  m.idle = (t) => ({ ...walk(t, { leg: 0.3, lift: 0.5, bob: 0.3 }), ball: { dz: 1.6 * Math.abs(sn(t)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { ball: { dz: 4 * w, dy: -9 * h } };
  };
});

// トースタン: a chrome toaster on little legs; two slices of toast pop up when it attacks.
const TOASTER = model((m) => {
  m.pair('leg', [2.6, 0, 1], () => m.cyl(3, 0, 0, 1.4, 0.6, 'k'));
  m.rbox(-4.4, -2.6, 1.4, 4.4, 2.6, 8.4, 1.4, 'b');
  for (const x of [-1.6, 1.6]) m.box(x - 0.6, -1.4, 8, x + 0.6, 1.4, 8.6, 'k');
  m.box(4.4, -0.4, 5, 5.2, 0.4, 7, 'k');
  m.part('toast', [0, 0, 6], () => {
    for (const x of [-1.6, 1.6]) {
      m.rbox(x - 0.4, -1.6, 6, x + 0.4, 1.6, 10.4, 0.4, 'p');
      m.tint(x - 0.6, -2, 6, x + 0.6, 2, 10.6, 'p');
      m.tint(x - 0.6, -2, 10, x + 0.6, 2, 10.6, 'q');
    }
  });
  m.sym(() => m.paintFront(1.4, 5, 'k', 0.6, 0.8));
  m.paintFront(-0.6, 3.6, 'k', 1.2, 0.3);
  m.idle = (t) => ({ toast: { dz: 0.4 * Math.max(0, sn(t, 2)) }, '*': { rz: 0.04 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { toast: { dz: 8 * h, dy: -6 * h }, '*': { sz: 1 - 0.15 * w } };
  };
});

// コケシン: a wooden doll with a round head and a painted flower body, swaying side to side.
const KOKESHI = model((m) => {
  m.lathe(0, 0, [[0, 2.4], [1, 2.6], [7, 2], [8.4, 1.6]], 'b');
  for (const [a, z] of [[0, 3], [2.1, 5], [4.2, 3.6]]) {
    m.ell(Math.cos(a - Math.PI / 2) * 2.2, Math.sin(a - Math.PI / 2) * 2.2, z, 0.7, 0.7, 0.7, 'p');
  }
  m.tint(-3, -3, 6.6, 3, 3, 7.2, 'q');
  m.part('head', [0, 0, 8.4], () => {
    m.ell(0, 0, 11, 3, 2.8, 2.8, 'w');
    m.hull(0, 0.6, [[9.6, 3.1, 2.4, 0], [12, 3.1, 2.6, 0], [13.8, 2.2, 2, 0]], 'k', 2);
    m.tint(-2.4, -3.4, 8, 2.4, -1.4, 11.8, 'w');
    m.sym(() => m.ell(1.4, -0.4, 13.8, 0.6, 0.6, 0.6, 'p'));
  });
  m.sym(() => m.paintFront(0.6, 11, 'k', 0.8, 0.2));
  m.paintFront(-0.3, 9.6, 'r', 0.6, 0.3);
  m.idle = (t) => ({ '*': { ry: 0.12 * sn(t) }, head: { rz: 0.1 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { ry: 0.6 * sn(t, 3) * w, dy: -8 * h, rx: 0.3 * h } };
  };
});

// ポストン: a round red post box on a short leg, its slot a mouth that swallows letters.
const MAILBOX = model((m) => {
  m.cyl(0, 0, 0, 1.4, 2.8, 'k');
  m.lathe(0, 0, [[1.4, 3.2], [12, 3.2], [13.4, 2.6], [14, 1.4]], 'b');
  m.box(-2, -3.4, 9, 2, -2.8, 9.6, 'k');
  m.box(-1.6, -3.4, 4, 1.6, -3, 7, 'd');
  m.ell(0, -3.4, 5.6, 0.5, 0.3, 0.5, 'p');
  m.part('letter', [0, -3, 9.4], () => {
    m.box(-1.4, -4.2, 9.2, 1.4, -2.8, 9.4, 'w');
    m.box(-1.4, -4.6, 9.2, 1.4, -4.2, 11, 'w');
    m.box(-0.3, -4.7, 10, 0.3, -4.6, 10.6, 'r');
  });
  m.sym(() => m.paintFront(1, 11, 'k', 0.5, 0.7));
  m.idle = (t) => ({ letter: { dz: 0.3 * sn(t, 2) }, '*': { rz: 0.04 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { letter: { dy: -10 * h, dz: 2 * w, rz: TAU * h }, '*': { sz: 1 - 0.1 * w } };
  };
});

// デンワン: an old rotary telephone, its handset bouncing on top like ears, the dial for a face.
const TELEPHONE = model((m) => {
  m.hull(0, 0, [[0, 4, 3.6], [3, 3.6, 3.2, 0.2], [5.4, 2.6, 2.6, 0.6]], 'b', 3);
  m.cyl(0, -2.6, 2.2, 3.4, 2.4, 'w');
  m.tint(-3, -4, 2, 3, -2, 3.6, 'w');
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU * 0.8 + 0.6;
    m.paintFront(Math.cos(a) * 1.6 - 0.25, 2.6 + Math.sin(a) * 1.4, 'k', 0.5, 0.5);
  }
  m.part('handset', [0, 0, 6], () => {
    m.beam(-4.2, 0, 7.4, 4.2, 0, 7.4, 1.4, 1, 'b');
    m.sym(() => m.lathe(4, 0, [[6, 1.6], [7.2, 1.6]], 'b'));
    m.limb(-4.2, 0.6, 6.4, 0.2, -5, 2.6, 2, 0.2, 'd');
  });
  m.sym(() => m.paintFront(1.4, 4.6, 'k', 0.5, 0.5));
  m.idle = (t) => ({ handset: { dz: 0.8 * Math.max(0, sn(t, 4)), rz: 0.05 * sn(t, 4) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { handset: { dz: 4 * w, dy: -8 * h, rx: 0.5 * h } };
  };
});

// トウロウ: a stone garden lantern with a glowing firebox for eyes and a mossy hat.
const STONELANTERN = model((m) => {
  m.lathe(0, 0, [[0, 3.4], [1.4, 3], [1.6, 1.2], [6, 1], [6.4, 2.6], [7.4, 2.8]], 'b');
  m.box(-2.6, -2.6, 7.4, 2.6, 2.6, 11, 'b');
  m.box(-1.8, -2.8, 8, 1.8, 2.8, 10.4, 'k');
  m.box(-2.8, -1.8, 8, 2.8, 1.8, 10.4, 'k');
  m.part('fire', [0, 0, 9], () => m.ell(0, 0, 9.2, 1.4, 1.4, 1.2, 'p'));
  m.part('roof', [0, 0, 11], () => {
    m.hull(0, 0, [[11, 4.6, 4.6, 0], [12, 4.2, 4.2, 0], [13.4, 2, 2, 0], [14, 0.8, 0.8, 0]], 'b', 4);
    m.tint(-5, -5, 12.6, 5, 5, 13, 'g');
    m.cone(0, 0, 14, 15.6, 0.8, 'b');
  });
  m.sym(() => m.paintFront(0.6, 9, 'q', 0.6, 0.6));
  m.idle = (t) => ({ fire: { sz: 1 + 0.15 * sn(t, 3), sx: 1 + 0.1 * sn(t, 2) }, roof: { rz: 0.03 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { fire: { dy: -9 * h, sx: 1 + h, sz: 1 + h }, roof: { dz: 1.4 * w } };
  };
});

// ビックリバコ: a box with a grinning clown head bursting out on a big coiled spring.
const JACKBOX = model((m) => {
  m.box(-4, -4, 0, 4, 4, 7, 'b');
  m.tint(-4.2, -4.2, 0, 4.2, 4.2, 0.8, 'd');
  m.tint(-4.2, -4.2, 6.2, 4.2, 4.2, 7, 'd');
  m.paintFront(-2, 2.4, 'p', 4, 2.4);
  m.part('lid', [0, 4, 7], () => m.box(-4, 4, 7, 4, 4.8, 15, 'b'));
  m.part('jack', [0, 0, 7], () => {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU * 2.5;
      m.ell(Math.cos(a) * 1.4, Math.sin(a) * 1.4, 7 + i * 0.5, 0.35, 0.35, 0.35, 't');
    }
    m.ell(0, 0, 13.6, 2.6, 2.4, 2.4, 'w');
    m.ell(0, -2.4, 13.4, 0.7, 0.6, 0.7, 'r');
    m.sym(() => m.cone(1.6, 0, 15.4, 18.6, 1, 'q'));
    m.sym(() => m.ell(3.2, 0, 13.6, 1, 1, 1, 'p'));
  });
  m.sym(() => m.paintFront(1, 14.4, 'k', 0.5, 0.5));
  m.paintFront(-1.2, 12.2, 'r', 2.4, 0.4);
  m.idle = (t) => ({ jack: { dz: 0.8 * sn(t, 2), rz: 0.1 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { jack: { dz: -3 * w + 4 * h, dy: -6 * h, sz: 1 + 0.3 * h } };
  };
});

// イレコ: a nesting doll, one painted doll with a smaller one peeking out of its split top.
const MATRYOSHKA = model((m) => {
  m.lathe(0, 0, [[0, 3.4], [2.6, 4.2], [5.4, 3.8], [5.8, 3.4]], 'b');
  for (const [x, z] of [[-1.4, 3], [1.4, 3], [0, 1.6]]) m.ell(x, -3.8, z, 0.7, 0.4, 0.7, 'p');
  m.part('inner', [0, 0, 5], () => {
    m.lathe(0, 0, [[5, 2.4], [7.4, 2.6], [8.6, 2]], 'q');
    m.ell(0, 0, 9.8, 2, 2, 2, 'q');
    m.ell(0, -1.2, 9.8, 1.3, 1, 1.3, 's');
    m.sym(() => m.paintFront(0.5, 10, 'k', 0.4, 0.4));
  });
  m.part('lid', [0, 0, 12], () => {
    m.lathe(0, 0, [[12, 3.4], [13.4, 3.2], [15.6, 2.6]], 'b');
    m.ell(0, 0, 16.8, 2.6, 2.6, 2.4, 'b');
    m.ell(0, -1.6, 16.6, 1.8, 1.2, 1.8, 's');
    m.sym(() => m.paintFront(0.6, 17, 'k', 0.4, 0.4));
    m.sym(() => m.paintFront(1.2, 16, 'r', 0.4, 0.3));
  });
  m.idle = (t) => ({ inner: { dz: 0.3 * sn(t) }, lid: { dz: 0.8 * sn(t, 1, 0.2), rz: 0.08 * sn(t, 0.5) }, '*': { ry: 0.08 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { inner: { dz: 2 * w, dy: -8 * h }, lid: { dz: 3 * w - 2 * h } };
  };
});

// チクオン: a gramophone with a huge flower-shaped horn that blasts sound.
const GRAMOPHONE = model((m) => {
  m.box(-4, -4, 0, 4, 4, 4, 'n');
  m.tint(-4.2, -4.2, 3.4, 4.2, 4.2, 4, 'd');
  m.cyl(0, 0, 4, 4.4, 3.4, 'k');
  m.cyl(0, 0, 4.2, 4.6, 0.8, 'p');
  m.part('horn', [2.4, 2, 6], () => {
    m.rod(2.6, 2.6, 4, 2.6, 2.6, 7, 0.4, 't');
    m.limb(2.6, 2.6, 7, 0.5, 1.6, 0, 10, 0.8, 'p');
    m.hull(0, -3, [[10, 1, 1, 0], [11.6, 2.4, 1.2, -1.4], [13, 4.6, 1.4, -2.6], [13.8, 5.4, 0.8, -3]], 'p', 2);
    m.tint(-4, -7, 10, 4, -4.4, 15, 'q');
  });
  m.part('notes', [0, -6, 14], () => {
    for (const [x, z] of [[-3, 15.4], [2.6, 16.6]]) {
      m.ell(x, -6.4, z, 0.6, 0.4, 0.5, 'k');
      m.rod(x + 0.5, -6.4, z, x + 0.5, -6.4, z + 2, 0.12, 'k');
    }
  });
  m.sym(() => m.paintFront(1.2, 2, 'p', 0.6, 0.6));
  m.idle = (t) => ({ horn: { rz: 0.06 * sn(t) }, notes: { dz: 1 * ((t * 1) % 1), dx: 0.4 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { horn: { rx: -0.2 * w, sx: 1 + 0.2 * h, sz: 1 + 0.2 * h }, notes: { dy: -8 * h, sx: 1 + h } };
  };
});

// ツリガネ: a great temple bell hanging from a beam, a wooden striker swinging beside it.
const TEMPLEBELL = model((m) => {
  m.scale = 1.1;
  m.box(-6, -1, 18.6, 6, 1, 20, 'n');
  m.sym(() => m.box(5, -1, 0, 6, 1, 18.6, 'n'));
  m.part('bell', [0, 0, 18.6], () => {
    m.rod(0, 0, 18.6, 0, 0, 17, 0.5, 'd');
    m.lathe(0, 0, [[4, 4], [5, 3.6], [12, 3.2], [16, 2.8], [17, 1.6]], 'b');
    for (const z of [7, 12.4]) m.tint(-5, -5, z, 5, 5, z + 0.4, 'd');
    for (let i = -1; i <= 1; i++) for (const z of [13.4, 14.8]) m.ell(i * 1.4, -2.9, z, 0.4, 0.3, 0.4, 'd');
    m.ell(0, -3.6, 6, 1, 0.4, 1, 'p');
  });
  m.sym(() => m.paintFront(1.2, 10, 'p', 0.7, 0.7));
  m.part('striker', [-3, -5, 14], () => {
    m.rod(-3, -5, 18.6, -3, -5, 10, 0.15, 'w');
    m.beam(-6, -5, 10, 1, -5, 10, 1.4, 1.4, 'n');
  });
  m.idle = (t) => ({ bell: { rx: 0.03 * sn(t) }, striker: { rx: 0.08 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { striker: { dy: -3 * w + 3 * h, rx: -0.3 * w }, bell: { rx: 0.2 * hump(t, 0.3, 0.4, 0.9) * sn(t, 4), sx: 1 + 0.05 * h }, '*': { dy: -4 * h } };
  };
});

// マケン: a cursed sword floating point-down, its guard grown into wings and a glaring eye on the hilt.
const LIVINGSWORD = model((m) => {
  m.scale = 1.3;
  m.part('sword', [0, 0, 10], () => {
    m.beam(0, 0, 3, 0, 0, 14, 2, 0.5, 't', 2.4);
    m.tint(-0.3, -1, 3, 0.3, 1, 14, 'w');
    m.sym(() => m.beam(0.6, 0, 14.4, 5.4, 0, 16.6, 1.4, 0.6, 'p', 1.6));
    m.box(-1, -0.6, 14, 1, 0.6, 15, 'p');
    m.cyl(0, 0, 15, 18.4, 0.5, 'b');
    m.ell(0, 0, 18.8, 0.9, 0.9, 0.9, 'p');
    m.ell(0, -0.6, 14.5, 0.7, 0.4, 0.5, 'w');
  });
  m.paintFront(-0.25, 14.4, 'r', 0.5, 0.5);
  m.part('aura', [0, 0, 4], () => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      m.ell(Math.cos(a) * 3, Math.sin(a) * 3, 2 + (i % 2), 0.5, 0.5, 0.5, 'q');
    }
  });
  m.idle = (t) => ({ sword: { dz: 1 * sn(t), rz: 0.1 * sn(t, 0.5) }, aura: { rz: t * TAU * 0.5 } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { sword: { rx: -0.5 * w + 1.4 * h, dy: -8 * h, dz: 2 * w } };
  };
});

// トウダイ: a lighthouse on a rock, striped tower, a lamp-eye that sweeps a beam.
const LIGHTHOUSE = model((m) => {
  m.scale = 1.05;
  m.ell(0, 0, 1.4, 6.4, 5.6, 1.8, 'n');
  m.lathe(0, 0, [[2, 3.6], [15, 2.4]], 'w');
  for (const z of [4, 9.4]) m.tint(-4, -4, z, 4, 4, z + 2.6, 'b');
  m.cyl(0, 0, 15, 15.6, 3.2, 'k');
  m.box(-0.6, -3.4, 4, 0.6, -2.8, 6, 'n');
  m.part('lamp', [0, 0, 16], () => {
    m.cyl(0, 0, 15.6, 18.4, 2, 'p');
    m.tint(-2.2, -2.2, 16, 2.2, 2.2, 18, 'q');
    m.beam(0, -2, 17, 0, -9, 17.4, 2, 1.2, 'q', 0);
  });
  m.lathe(0, 0, [[18.4, 2.6], [20, 1.2], [21, 0.4]], 'b');
  m.sym(() => m.paintFront(0.8, 12, 'k', 0.4, 0.6));
  m.idle = (t) => ({ lamp: { rz: 0.5 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { lamp: { sx: 1 + 0.4 * h, sz: 1 + 0.4 * h, rz: 0.4 * w }, '*': { dy: -4 * h } };
  };
});

export const NEW_MODELS_11: Record<string, Voxels> = {
  sunekosuri: SUNEKOSURI,
  zashikiko: ZASHIKIKO,
  kakinosei: KAKINOSEI,
  azukiarai: AZUKIARAI,
  akaname: AKANAME,
  tenome: TENOME,
  konaki: KONAKI,
  gakubuchi: GAKUBUCHI,
  yukionna: YUKIONNA,
  nurari: NURARI,
  headless: HEADLESS,
  kendama: KENDAMA,
  toaster: TOASTER,
  kokeshi: KOKESHI,
  mailbox: MAILBOX,
  telephone: TELEPHONE,
  stonelantern: STONELANTERN,
  jackbox: JACKBOX,
  matryoshka: MATRYOSHKA,
  gramophone: GRAMOPHONE,
  templebell: TEMPLEBELL,
  livingsword: LIVINGSWORD,
  lighthouse: LIGHTHOUSE,
};
