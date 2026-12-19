// Still more models made for this game: fiends and dragons.
// Same conventions as NewModels.ts (x right, front is -y, z up; units of 24 x 24 x 28).
import type { Voxels } from './Voxel';
import { TAU, sn, hump, windUp, strike, model, walk } from './NewModels';

const quad = (t: number, k = 0.3): Record<string, { rx: number }> => {
  const s = sn(t, 2);
  return { 'leg.R': { rx: -k * s }, 'leg.L': { rx: k * s }, 'hind.R': { rx: k * s }, 'hind.L': { rx: -k * s } };
};
const swing = (arm = 'arm.R', dist = 6) => (t: number) => {
  const w = windUp(t);
  const h = strike(t);
  return { [arm]: { rx: -1.4 * w + 1.8 * h }, '*': { dy: -dist * h } };
};
const cast = (t: number) => {
  const w = windUp(t);
  const h = strike(t);
  return { 'arm.R': { rx: -1.2 * w - 0.4 * h }, 'arm.L': { rx: -1.2 * w - 0.4 * h }, '*': { dz: 1.5 * w, dy: -3 * h } };
};

// =====================================================================================
// Fiends

// フエフキ: a little goat-legged piper with curled horns, playing a set of reed pipes.
const FAUN = model((m) => {
  m.scale = 1.3;
  m.pair('leg', [1.2, 0.4, 5], () => {
    m.limb(1.2, 0.4, 5.6, 1, 1.4, 1.4, 2.6, 0.6, 'd');
    m.limb(1.4, 1.4, 2.6, 0.5, 1.4, 0.2, 0.6, 0.4, 'd');
    m.ell(1.4, 0, 0.4, 0.5, 0.6, 0.4, 'k');
  });
  m.part('tail', [0, 1.6, 5.6], () => m.ell(0, 2.4, 6, 0.6, 0.8, 0.6, 'd'));
  m.lathe(0, 0, [[5, 2.2], [7, 2], [10, 2.2]], 's');
  m.ell(0, 0, 5.4, 2.4, 2, 1.2, 'd');
  m.pair('arm', [2, 0, 9.4], () => m.limb(2, 0, 9.4, 0.5, 0.8, -2.4, 10.6, 0.4, 's'));
  m.part('pipes', [0, -2.6, 10.6], () => {
    for (let i = 0; i < 5; i++) m.cyl(-1.6 + i * 0.8, -2.8, 9.6 - i * 0.6, 12, 0.35, 'n');
  });
  m.part('head', [0, 0, 11], () => {
    m.ell(0, -0.2, 12.4, 1.8, 1.7, 1.8, 's');
    m.ell(0, 0.4, 13.6, 2, 1.8, 1, 'b');
    m.sym(() => {
      for (let i = 0; i < 6; i++) {
        const a = (i / 5) * Math.PI * 1.1;
        m.ell(1.6 + Math.sin(a) * 1.2, 0.4 - Math.cos(a) * 0.6, 14 + Math.cos(a) * 1.2 - i * 0.2, 0.45, 0.45, 0.45, 'l');
      }
    });
    m.ell(0, -1.4, 10.8, 0.6, 0.4, 0.8, 'b');
  });
  m.sym(() => m.paintFront(0.6, 12.8, 'k', 0.4, 0.4));
  m.idle = (t) => ({ ...walk(t, { leg: 0.4, lift: 0.8, arm: 0, bob: 0.5 }), pipes: { dx: 0.4 * sn(t, 2) }, head: { rz: 0.1 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.3 * w + 0.2 * h }, pipes: { dy: -2 * h }, '*': { dy: -4 * h, dz: 2 * hump(t, 0.3, 0.5, 0.8) } };
  };
});

// ノロノロ: a shambling walker raised from the grave, arms out in front, clothes in rags, one eye hanging.
const SHAMBLER = model((m) => {
  m.scale = 1.15;
  m.pair('leg', [1.2, 0, 4], () => {
    m.limb(1.2, 0, 5, 0.7, 1.4, 0.4, 0.6, 0.6, 'b');
    m.ell(1.4, -0.4, 0.4, 0.7, 1.2, 0.4, 'd');
  });
  m.hull(0, 0.4, [[4.6, 2.4, 1.8], [8, 2.6, 1.8, -0.4], [10.4, 2.6, 1.8, -0.8]], 'p');
  for (const [x, z] of [[-1.6, 5], [1, 4.6], [2, 6.4]]) m.box(x - 0.6, -2.4, z - 1.2, x + 0.6, 2.4, z, 'p');
  m.tint(-3, -2.4, 6, 3, 2.4, 6.8, 'q');
  m.ell(1.4, -1.8, 8, 0.6, 0.3, 0.6, 'b');
  m.pair('arm', [2.4, -0.4, 10], () => {
    m.limb(2.4, -0.4, 10, 0.6, 2.2, -4.6, 10.2, 0.5, 'b');
    for (const dx of [-0.4, 0.4]) m.limb(2.2 + dx, -4.8, 10.2, 0.15, 2.2 + dx, -5.8, 9.6, 0.12, 'b');
  });
  m.part('head', [0, -0.8, 11], () => {
    m.ell(0, -1, 12.6, 2, 1.9, 2.1, 'b');
    m.ell(-0.4, 0, 14.2, 1.6, 1.4, 0.6, 'd');
    m.rod(0.9, -2.8, 12.6, 1, -3, 11, 0.12, 'r');
    m.ell(1, -3, 10.8, 0.5, 0.5, 0.5, 'w');
  });
  m.paintFront(-1.4, 12.8, 'k', 0.6, 0.5);
  m.paintFront(-0.8, 11.2, 'k', 1.6, 0.4);
  m.idle = (t) => ({ ...walk(t, { leg: 0.3, lift: 0.4, arm: 0.05, bob: 0.4 }), head: { rz: 0.2 * sn(t, 0.5), rx: 0.1 * sn(t) }, '*': { rz: 0.06 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: 0.3 * w - 0.6 * h }, 'arm.L': { rx: 0.3 * w - 0.6 * h }, head: { rx: 0.4 * h }, '*': { dy: -7 * h, rx: 0.2 * h } };
  };
});

// ウラナイ: a veiled fortune teller hunched over a glowing crystal ball on a little table.
const FORTUNE = model((m) => {
  m.lathe(0, 1.4, [[0, 3.4], [4, 3], [8, 2.2], [10, 1.6]], 'b');
  m.part('head', [0, 1, 10], () => {
    m.ell(0, 0.6, 11.6, 2, 2, 2.2, 'b');
    m.tint(-1.4, -2, 10.4, 1.4, -0.6, 12.4, 'k');
    m.cone(0, 1, 13, 15.4, 1.6, 'b');
    m.ell(0, 1, 15.6, 0.5, 0.5, 0.5, 'q');
  });
  m.sym(() => m.paintFront(0.4, 11.6, 'q', 0.4, 0.4));
  m.cyl(0, -3, 0, 5, 0.5, 'n');
  m.cyl(0, -3, 5, 5.6, 3, 'n');
  m.part('orb', [0, -3, 7.2], () => {
    m.ell(0, -3, 7.4, 1.8, 1.8, 1.8, 'p');
    m.ell(-0.6, -4.2, 8.2, 0.5, 0.3, 0.5, 'w');
  });
  m.pair('arm', [2, 0, 8.4], () => {
    m.limb(2, 0, 8.4, 0.6, 2.2, -2.6, 7.8, 0.5, 'b');
    m.ell(2, -3, 7.6, 0.5, 0.5, 0.5, 's');
  });
  m.idle = (t) => ({ orb: { sz: 1 + 0.06 * sn(t, 2), sx: 1 + 0.06 * sn(t, 2) }, 'arm.R': { rz: 0.15 * sn(t) }, 'arm.L': { rz: -0.15 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { orb: { dz: 3 * w, dy: -9 * h, sx: 1 + 0.4 * h, sz: 1 + 0.4 * h }, 'arm.R': { rx: -1 * w }, 'arm.L': { rx: -1 * w } };
  };
});

// レンキン: an alchemist in goggles and a long coat, holding up a bubbling flask.
const ALCHEMIST = model((m) => {
  m.pair('leg', [1.2, 0, 3], () => m.limb(1.2, 0, 4, 0.6, 1.3, -0.2, 0.4, 0.5, 'k'));
  m.lathe(0, 0.2, [[1.6, 2.8], [5, 2.4], [10, 2.2]], 'b');
  m.tint(-0.2, -3, 1.6, 0.2, -1.6, 10, 'd');
  m.ell(0, -1.8, 8.6, 1.2, 0.4, 1.4, 'w');
  m.part('head', [0, 0, 10.4], () => {
    m.ell(0, 0, 12, 2, 1.9, 2, 's');
    m.ell(0, 0.4, 13.2, 2.2, 2, 1.2, 'l');
    for (const [x, y, z] of [[-2, 0.8, 11.4], [2, 0.6, 12.6], [-1, 1.6, 14], [1.6, 1, 14.2]]) m.ell(x, y, z, 0.8, 0.8, 0.8, 'l');
    m.tint(-2.4, -2.4, 12.4, 2.4, 2.4, 12.8, 'k');
  });
  m.sym(() => {
    m.paintFront(0.4, 12.2, 't', 1.2, 1);
    m.paintFront(0.6, 12.4, 'p', 0.8, 0.6);
  });
  m.part('arm.R', [2.2, 0, 9], () => {
    m.limb(2.2, 0, 9, 0.6, 3.4, -1.4, 12, 0.5, 'b');
    m.ell(3.4, -1.6, 13.4, 1.2, 1.2, 1.2, 'w');
    m.ell(3.4, -1.6, 13, 1, 1, 0.7, 'q');
    m.cyl(3.4, -1.6, 14.4, 15.6, 0.4, 'w');
  });
  m.part('bubbles', [3.4, -1.6, 16], () => {
    for (const [dx, z] of [[0, 16.4], [0.6, 17.6], [-0.4, 18.6]]) m.ell(3.4 + dx, -1.6, z, 0.4, 0.4, 0.4, 'q');
  });
  m.part('arm.L', [-2.2, 0, 9], () => m.limb(-2.2, 0, 9, 0.6, -2.6, -0.6, 5.6, 0.5, 'b'));
  m.idle = (t) => ({ ...walk(t, { leg: 0.3, lift: 0.4, arm: 0.1, bob: 0.3 }), bubbles: { dz: 1 * ((t * 1) % 1) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: 0.6 * w - 1.6 * h }, bubbles: { dy: -8 * h, sx: 1 + h }, '*': { dy: -4 * h } };
  };
});

// トリマスク: a doctor in a long dark coat and a beaked mask, wide hat and a cane.
const BEAKDOCTOR = model((m) => {
  m.pair('leg', [1, 0, 3], () => m.limb(1, 0, 4, 0.6, 1.1, -0.2, 0.4, 0.5, 'k'));
  m.lathe(0, 0.3, [[1, 3.2], [4, 2.8], [10, 2.2]], 'b');
  m.part('head', [0, 0, 10.4], () => {
    m.ell(0, 0, 12, 1.9, 1.9, 1.9, 'b');
    m.limb(0, -1.4, 11.8, 1, 0, -6, 10.4, 0.2, 'p');
    m.sym(() => m.ell(0.9, -1.6, 12.6, 0.6, 0.3, 0.6, 'q'));
    m.cyl(0, 0, 13.4, 13.8, 3.6, 'k');
    m.cyl(0, 0, 13.8, 16, 1.8, 'k');
  });
  m.part('arm.R', [2, 0, 9], () => {
    m.limb(2, 0, 9, 0.6, 3, -1.4, 7, 0.5, 'b');
    m.rod(3, -1.6, 7, 3.4, -2, 0, 0.2, 'n');
    m.ell(3, -1.6, 7.6, 0.5, 0.5, 0.5, 'y');
  });
  m.part('arm.L', [-2, 0, 9], () => m.limb(-2, 0, 9, 0.6, -2.6, -0.6, 5.6, 0.5, 'b'));
  m.idle = (t) => ({ ...walk(t, { leg: 0.3, lift: 0.4, arm: 0.1, bob: 0.3 }), head: { rz: 0.1 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.4 * w + 0.6 * h }, '*': { dy: -7 * h } };
  };
});

// ソウヘイ: a warrior monk, head wrapped in a white hood, a long curved-bladed polearm.
const WARMONK = model((m) => {
  m.pair('leg', [1.4, 0, 3], () => {
    m.limb(1.4, 0, 4.4, 0.9, 1.6, -0.2, 0.6, 0.6, 'b');
    m.box(0.8, -1.4, 0, 2.4, 0.6, 0.5, 'n');
  });
  m.lathe(0, 0.2, [[2.4, 3.2], [6, 3], [11, 2.6]], 'b');
  m.beam(-2.6, -2.8, 10, 2.6, 2.8, 5, 1, 0.4, 'p');
  m.part('head', [0, 0, 11.4], () => {
    m.ell(0, 0, 13, 2.2, 2.2, 2.2, 'w');
    m.box(-1.4, -2.4, 12.2, 1.4, -1.6, 13.8, 's');
  });
  m.sym(() => m.paintFront(0.4, 12.8, 'k', 0.4, 0.4));
  m.part('arm.R', [2.8, 0, 10], () => {
    m.limb(2.8, 0, 10, 0.8, 3.6, -1.6, 8, 0.7, 'b');
    m.rod(3.6, -1.6, 2, 3.6, -1.6, 17, 0.3, 'n');
    m.beam(3.6, -1.6, 17, 3.6, -3.4, 21, 1.4, 0.3, 't', 2);
  });
  m.part('arm.L', [-2.8, 0, 10], () => m.limb(-2.8, 0, 10, 0.8, -2.6, -2, 7.6, 0.7, 'b'));
  m.idle = (t) => ({ ...walk(t, { leg: 0.3, lift: 0.4, arm: 0.1, bob: 0.3 }), 'arm.R': { rx: 0.06 * sn(t) } });
  m.attack = swing('arm.R', 7);
});

// ケモノビト: a man-beast on two legs, shaggy fur, a wolf's muzzle and ragged clothes.
const WEREBEAST = model((m) => {
  m.pair('leg', [1.8, 0.6, 5], () => {
    m.limb(1.8, 0.6, 6, 1.2, 2, 2, 2.6, 0.8, 'b');
    m.limb(2, 2, 2.6, 0.7, 2, 0.4, 0.4, 0.6, 'b');
    m.ell(2, -0.6, 0.4, 0.8, 1.4, 0.4, 'd');
  });
  m.hull(0, 0.6, [[5, 3, 2.4], [9, 3.8, 2.8, -0.6], [12, 4, 2.8, -1.4]], 'b');
  m.box(-3, -2.4, 4.6, 3, 3, 6.4, 'n');
  m.ell(0, -1.6, 9.6, 2.4, 0.8, 2, 'l');
  m.part('tail', [0, 2.6, 6], () => m.limb(0, 2.6, 6, 0.8, 0, 6, 4, 0.6, 'b'));
  m.pair('arm', [3.8, -1, 11], () => {
    m.limb(3.8, -1, 11, 1, 4.6, -2.6, 6.6, 0.8, 'b');
    for (const dx of [-0.5, 0, 0.5]) m.limb(4.6 + dx, -3, 6.4, 0.2, 4.8 + dx * 1.4, -4, 5, 0.12, 'w');
  });
  m.part('head', [0, -1.6, 12.6], () => {
    m.ell(0, -1.8, 14, 2.4, 2.2, 2.2, 'b');
    m.limb(0, -3.6, 13.4, 1.2, 0, -6, 12.8, 0.7, 'b');
    m.ell(0, -6.4, 13, 0.5, 0.4, 0.4, 'k');
    m.sym(() => m.cone(1.6, -1, 15.6, 18.4, 0.9, 'b'));
    m.sym(() => m.cone(0.6, -5.4, 12.4, 11.6, 0.25, 'w'));
  });
  m.sym(() => m.paintFront(0.8, 14.4, 'y', 0.5, 0.4));
  m.idle = (t) => ({ ...walk(t, { leg: 0.3, lift: 0.6, arm: 0.3, bob: 0.4 }), tail: { rz: 0.3 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: -1.2 * w + 1.6 * h }, 'arm.L': { rx: -1.2 * w + 1.6 * h }, head: { rx: 0.3 * h }, '*': { dy: -8 * h } };
  };
});

// ヘビガミ: a sorceress whose hair is a crown of living snakes, a stone-turning stare.
const SNAKEHAIR = model((m) => {
  m.lathe(0, 0.2, [[0, 3.2], [3, 2.8], [8, 2], [10.6, 1.8]], 'b');
  m.tint(-3.4, -3.4, 6, 3.4, 3.4, 6.6, 'y');
  m.pair('arm', [2, 0, 9.4], () => {
    m.limb(2, 0, 9.4, 0.5, 3.6, -1.4, 11, 0.4, 's');
    m.ell(3.8, -1.6, 11.6, 0.5, 0.5, 0.5, 's');
  });
  m.part('head', [0, 0, 11], () => {
    m.ell(0, 0, 12.6, 1.8, 1.8, 1.9, 's');
    m.part('snakes', [0, 0.4, 14], () => {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.2;
        const ex = Math.cos(a) * 3.6;
        const ey = 0.4 + Math.sin(a) * 3;
        m.limb(Math.cos(a) * 1.2, 0.4 + Math.sin(a) * 1.2, 13.6, 0.45, ex, ey, 15.6 + (i % 2) * 1.4, 0.35, 'g');
        m.ell(ex, ey - 0.3, 16 + (i % 2) * 1.4, 0.6, 0.8, 0.5, 'g');
      }
    });
  });
  m.sym(() => m.paintFront(0.5, 12.8, 'q', 0.5, 0.4));
  m.idle = (t) => ({ snakes: { rz: 0.15 * sn(t), sz: 1 + 0.05 * sn(t, 2) }, '*': { dz: 0.4 * sn(t) } });
  m.attack = cast;
});

// ハシノシタ: a lumpy troll that lives under bridges, a long nose and a tree-trunk club.
const TROLL = model((m) => {
  m.scale = 1.1;
  m.pair('leg', [1.8, 0.4, 4], () => {
    m.limb(1.8, 0.4, 5, 1.3, 2, 0, 1, 1.1, 'b');
    m.ell(2, -0.8, 0.6, 1.3, 1.8, 0.6, 'b');
  });
  m.ell(0, 0.6, 7.6, 3.6, 3.2, 3.8, 'b');
  m.ell(0, -1.6, 6.6, 2.6, 1.4, 2.4, 'l');
  m.box(-3.6, -3, 4, 3.6, 3.6, 5.6, 'n');
  for (const [x, y, z] of [[2.8, -1, 10], [-3, 1, 8], [1, 2.6, 11]]) m.ell(x, y, z, 0.6, 0.6, 0.6, 'd');
  m.part('head', [0, -0.6, 11], () => {
    m.ell(0, -0.6, 12.4, 2, 2, 1.8, 'b');
    m.limb(0, -2.4, 12.6, 0.7, 0, -4.6, 11.4, 0.5, 'b');
    m.sym(() => m.ell(2.2, -0.4, 12.8, 0.8, 0.4, 0.6, 'b'));
    m.ell(0, 0, 14.2, 1.4, 1.2, 0.6, 'g');
  });
  m.sym(() => m.paintFront(0.6, 13, 'k', 0.4, 0.4));
  m.part('arm.R', [3.6, 0, 10], () => {
    m.limb(3.6, 0, 10, 1.1, 4.4, -1.4, 6, 0.9, 'b');
    m.limb(4.4, -1.6, 6, 0.7, 4.6, -1.8, 16, 1.4, 'n');
  });
  m.part('arm.L', [-3.6, 0, 10], () => m.limb(-3.6, 0, 10, 1.1, -4.2, -0.6, 4.4, 0.9, 'b'));
  m.idle = (t) => ({ ...walk(t, { leg: 0.25, lift: 0.4, arm: 0.1, bob: 0.4 }), head: { rz: 0.08 * sn(t, 0.5) } });
  m.attack = swing('arm.R', 6);
});

// サムライ: a lacquer-armoured warrior, a horned helmet crest and a long curved sword raised.
const SAMURAI = model((m) => {
  m.pair('leg', [1.4, 0, 3.6], () => {
    m.limb(1.4, 0, 5, 0.8, 1.6, 0, 0.8, 0.7, 'k');
    m.box(0.8, -1.2, 0, 2.4, 0.8, 0.5, 'n');
  });
  m.hull(0, 0, [[3, 3.6, 2.4], [5, 3.2, 2], [7, 2.6, 1.8], [11, 3, 2]], 'b');
  for (const z of [3.6, 5, 8.4, 9.6]) m.tint(-4, -3, z, 4, 3, z + 0.3, 'p');
  m.sym(() => m.box(2.6, -1.6, 9.6, 4.6, 1.6, 11.6, 'b'));
  m.part('head', [0, 0, 11.4], () => {
    m.ell(0, -0.2, 12.8, 1.8, 1.8, 1.8, 's');
    m.lathe(0, 0.2, [[12.6, 2.8], [13.4, 2.4], [15, 2]], 'b');
    m.tint(-2.2, -2.6, 11.4, 2.2, -1.2, 14, 's');
    m.sym(() => m.beam(0.4, -2.2, 14.4, 3, -2.6, 18, 1, 0.3, 'y', 1.2));
  });
  m.sym(() => m.paintFront(0.5, 13.2, 'k', 0.4, 0.3));
  m.part('arm.R', [2.8, 0, 10], () => {
    m.limb(2.8, 0, 10, 0.7, 2, -2.4, 9, 0.6, 'b');
    m.rod(1.4, -2.6, 8.6, 1.4, -2.8, 10.4, 0.25, 'k');
    m.beam(1.4, -2.8, 10.4, 1.4, -4.6, 20, 0.8, 0.3, 'w', 1);
  });
  m.part('arm.L', [-2.8, 0, 10], () => m.limb(-2.8, 0, 10, 0.7, -1.4, -2.4, 9, 0.6, 'b'));
  m.idle = (t) => ({ ...walk(t, { leg: 0.2, lift: 0.3, arm: 0, bob: 0.2 }), 'arm.R': { rx: 0.05 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: -0.6 * w + 1.8 * h }, 'arm.L': { rx: -0.6 * w + 1.8 * h }, '*': { dy: -9 * h } };
  };
});

// スフィン: a winged lion with a crowned human face, lying like a guardian on a step.
const SPHINX = model((m) => {
  m.scale = 1.1;
  m.box(-6, -7, 0, 6, 8, 1.2, 'n');
  m.hull(0, 1.8, [[1.2, 3, 5.6], [4.4, 3.4, 6], [6.6, 2.4, 4.6]], 'b', 2.4);
  m.pair('leg', [2.2, -3, 2], () => m.ell(2.2, -5, 2, 1, 3, 0.9, 'b'));
  m.pair('wing', [2.4, 1.4, 6], () => {
    m.beam(2.4, 1.4, 6, 6.6, 3.6, 12.6, 3.4, 0.4, 'p', 2.4);
    for (const k of [0.4, 0.7]) m.tint(2, 1, 6 + 6.6 * k, 8, 5, 6.4 + 6.6 * k, 'q');
  });
  m.part('tail', [0, 6.4, 3], () => m.limb(0, 6.4, 3, 0.4, 2.6, 8.6, 1.6, 0.3, 'b'));
  m.part('head', [0, -2.6, 7], () => {
    m.ell(0, -2.8, 9, 2, 1.8, 2.2, 's');
    m.hull(0, -2, [[6, 3, 1.4, 0], [9, 3, 1.6, 0], [11.4, 2.2, 1.8, 0]], 'q', 2);
    m.tint(-1.8, -5, 7.4, 1.8, -3.4, 10.6, 's');
    for (const z of [7.4, 8.4, 9.4]) m.tint(-3.2, -3.4, z, 3.2, 0, z + 0.4, 'p');
    m.cone(0, -2.6, 11.2, 13.6, 1, 'p');
  });
  m.sym(() => m.paintFront(0.5, 9.4, 'k', 0.4, 0.4));
  m.idle = (t) => ({ 'wing.R': { ry: 0.08 * sn(t) }, 'wing.L': { ry: -0.08 * sn(t) }, tail: { rz: 0.3 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'wing.R': { ry: 0.5 * w - 0.4 * h }, 'wing.L': { ry: -0.5 * w + 0.4 * h }, 'leg.R': { rx: -0.8 * w + 0.6 * h }, 'leg.L': { rx: -0.8 * w + 0.6 * h }, '*': { dy: -6 * h } };
  };
});

// ムツウデ: a red demon with six arms, each hand gripping a weapon or forming a sign.
const SIXARM = model((m) => {
  m.scale = 1.1;
  m.pair('leg', [1.6, 0, 4], () => {
    m.limb(1.6, 0, 5, 1, 2, -0.2, 0.6, 0.8, 'b');
    m.ell(2, -0.8, 0.4, 0.9, 1.4, 0.4, 'b');
  });
  m.box(-3, -2, 3.6, 3, 2, 5, 'p');
  m.hull(0, 0, [[5, 2.4, 1.8], [9, 3, 2, -0.2], [12, 3.4, 2.2]], 'b');
  m.part('head', [0, 0, 12.4], () => {
    m.ell(0, -0.2, 14, 2, 1.9, 2, 'b');
    m.lathe(0, 0.6, [[14.6, 1.6], [16.6, 1]], 'k');
    m.cone(0, 0.6, 16.6, 18.6, 0.7, 'y');
    m.ell(0, -1.9, 14.6, 0.3, 0.2, 0.5, 'y');
  });
  m.sym(() => m.paintFront(0.6, 14, 'y', 0.5, 0.4));
  m.pair('arm', [3, 0, 11.6], () => {
    m.limb(3, 0, 11.6, 0.7, 5.6, -1, 15, 0.5, 'b');
    m.beam(5.6, -1.2, 14, 5.6, -1.6, 21, 1, 0.3, 't', 1.4);
  });
  m.pair('mid', [3, 0, 10.4], () => {
    m.limb(3, 0, 10.4, 0.7, 6.4, -1.4, 10, 0.5, 'b');
    m.cyl(6.6, -1.6, 9, 11, 0.6, 'y');
    m.ell(6.6, -1.6, 11.4, 1, 1, 0.5, 'y');
  });
  m.pair('hind', [3, 0, 9.2], () => {
    m.limb(3, 0, 9.2, 0.6, 2, -2.6, 8.4, 0.5, 'b');
  });
  m.idle = (t) => ({ ...walk(t, { leg: 0.2, lift: 0.3, arm: 0, bob: 0.2 }), 'arm.R': { rx: 0.1 * sn(t) }, 'arm.L': { rx: -0.1 * sn(t) }, 'mid.R': { rz: 0.12 * sn(t, 1, 0.3) }, 'mid.L': { rz: -0.12 * sn(t, 1, 0.3) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: -0.8 * w + 1.6 * h }, 'arm.L': { rx: -0.8 * w + 1.6 * h }, 'mid.R': { ry: -0.6 * w + 0.6 * h }, 'mid.L': { ry: 0.6 * w - 0.6 * h }, '*': { dy: -7 * h } };
  };
});

// =====================================================================================
// Dragons

// ヤモリン: a gecko clinging to a wall, sticky round toes and big lidless eyes.
const GECKO = model((m) => {
  m.box(-6, 2.4, 0, 6, 3.4, 18, 'n');
  m.part('body', [0, 2, 8], () => {
    m.ell(0, 1.6, 9, 1.6, 0.9, 4, 'b');
    for (const z of [7, 9, 11]) m.tint(-2, 0, z, 2, 1, z + 0.4, 'd');
    m.pair('leg', [1.4, 1.6, 12], () => {
      m.limb(1.4, 1.6, 12, 0.4, 3.4, 1.6, 13.6, 0.3, 'b');
      for (const a of [-0.6, 0, 0.6]) m.ell(3.4 + Math.sin(a) * 0.9, 1.8, 13.6 + Math.cos(a) * 0.9, 0.35, 0.3, 0.35, 'l');
    });
    m.pair('hind', [1.4, 1.6, 6], () => {
      m.limb(1.4, 1.6, 6, 0.4, 3.4, 1.6, 4.6, 0.3, 'b');
      for (const a of [-0.6, 0, 0.6]) m.ell(3.4 + Math.sin(a) * 0.9, 1.8, 4.6 - Math.cos(a) * 0.9, 0.35, 0.3, 0.35, 'l');
    });
    m.limb(0, 1.8, 5.2, 0.8, 1.4, 1.8, 1, 0.3, 'b');
    m.ell(0, 1.2, 14, 1.6, 1.2, 1.8, 'b');
  });
  m.sym(() => m.paintFront(0.9, 14.4, 'p', 0.8, 0.8));
  m.sym(() => m.paintFront(1.1, 14.6, 'k', 0.3, 0.5));
  m.idle = (t) => ({ body: { dz: 0.3 * sn(t, 0.5), rz: 0.04 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { body: { dy: -7 * h, dz: 2 * w, rx: 0.3 * h } };
  };
});

// エリマキ: a frilled lizard running upright on its hind legs, its frill spread open.
const FRILLED = model((m) => {
  m.pair('leg', [1.4, 0.6, 4], () => {
    m.limb(1.4, 0.6, 4.6, 0.7, 1.6, 1.6, 2, 0.4, 'b');
    m.limb(1.6, 1.6, 2, 0.4, 1.6, 0, 0.3, 0.3, 'b');
  });
  m.ell(0, 0.8, 6.4, 1.8, 2, 2.8, 'b');
  m.part('tail', [0, 2.4, 5], () => m.limb(0, 2.4, 5, 1, 0, 8, 0.6, 0.3, 'b'));
  m.pair('arm', [1.6, -0.6, 7.6], () => m.limb(1.6, -0.6, 7.6, 0.3, 2.2, -1.6, 5.6, 0.25, 'b'));
  m.part('head', [0, -0.6, 9], () => {
    m.ell(0, -1.6, 10.4, 1.4, 1.8, 1.2, 'b');
    m.ell(0, -1.4, 9.6, 1.2, 1.4, 0.6, 'r');
    m.part('frill', [0, -0.4, 10], () => {
      m.hull(0, -0.4, [[6, 1, 0.3, 0], [8, 5.4, 0.3, 0], [11, 6, 0.3, 0], [14, 4.6, 0.3, 0], [15.4, 1.6, 0.3, 0]], 'p', 2);
      for (let i = 0; i < 7; i++) {
        const a = (i / 6) * Math.PI - Math.PI / 2;
        m.rod(0, -0.2, 10.4, Math.sin(a) * 5, -0.2, 10.4 + Math.cos(a) * 4.4, 0.2, 'q');
      }
    });
  });
  m.sym(() => m.paintFront(0.8, 10.8, 'k', 0.4, 0.4));
  m.idle = (t) => ({ ...walk(t, { leg: 0.5, lift: 1, arm: 0.2, bob: 0.5 }), frill: { sx: 1 + 0.06 * sn(t, 2) }, tail: { rz: 0.2 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { frill: { sx: 1 + 0.3 * w, sz: 1 + 0.2 * w, rx: 0.4 * h }, head: { rx: 0.4 * h }, '*': { dy: -8 * h } };
  };
});

// イシアタマ: a dome-headed dinosaur, a thick bony skull ringed with knobs, butting with it.
const DOMEHEAD = model((m) => {
  m.scale = 1.2;
  m.pair('leg', [1.8, 1, 5], () => {
    m.limb(1.8, 1, 6, 1.4, 2, 2.6, 2.6, 0.8, 'b');
    m.limb(2, 2.6, 2.6, 0.7, 2, 0.8, 0.4, 0.6, 'b');
  });
  m.hull(0, 1.4, [[5, 2.6, 4, 0], [7, 3, 4.6, 0], [9, 2.2, 3.6, -0.6]], 'b');
  m.tint(-3, -4, 4, 3, 7, 5.6, 'l');
  m.part('tail', [0, 5, 7], () => m.limb(0, 5, 7, 1.4, 0, 11, 5, 0.4, 'b'));
  m.pair('arm', [2, -1.4, 7.4], () => m.limb(2, -1.4, 7.4, 0.4, 2.4, -2.6, 6, 0.3, 'b'));
  m.part('head', [0, -2.4, 9], () => {
    m.limb(0, -2.4, 9, 1.4, 0, -3.6, 10.6, 1.2, 'b');
    m.ell(0, -4.4, 11.4, 1.8, 2, 1.6, 'b');
    m.ell(0, -3.6, 12.8, 2.2, 2.2, 1.8, 'p');
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      m.ell(Math.cos(a) * 2.2, -3.6 + Math.sin(a) * 2.2, 12, 0.45, 0.45, 0.45, 'd');
    }
  });
  m.sym(() => m.paintFront(1, 11.6, 'k', 0.4, 0.4));
  m.idle = (t) => ({ ...walk(t, { leg: 0.3, lift: 0.5, arm: 0.1, bob: 0.3 }), tail: { rz: 0.2 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.3 * w + 0.7 * h }, '*': { dy: 2 * w - 10 * h } };
  };
});

// ラッパリュウ: a crested duck-billed dinosaur that trumpets through the long tube on its head.
const TRUMPETER = model((m) => {
  m.hull(0, 1, [[5, 2.4, 4.6], [7.6, 3, 5], [9.6, 2.4, 4.4]], 'b');
  for (const y of [-2, 0, 2, 4]) m.tint(-3.4, y, 9, 3.4, y + 0.8, 11, 'd');
  m.pair('leg', [1.8, 2.6, 6], () => {
    m.limb(1.8, 2.6, 7, 1.3, 2, 3.6, 3, 0.8, 'b');
    m.limb(2, 3.6, 3, 0.7, 2, 2.6, 0.4, 0.6, 'b');
  });
  m.pair('arm', [1.8, -2.4, 7], () => m.limb(1.8, -2.4, 7, 0.5, 2, -3, 1, 0.4, 'b'));
  m.part('tail', [0, 5.6, 8], () => m.limb(0, 5.6, 8, 1.4, 0, 11, 6, 0.4, 'b'));
  m.part('head', [0, -3.4, 10], () => {
    m.limb(0, -3.4, 10, 1.2, 0, -4.4, 13, 0.9, 'b');
    m.ell(0, -5.4, 13.6, 1.2, 1.8, 1.2, 'b');
    m.hull(0, -7.6, [[12.6, 1, 1.2, 0], [13.6, 1.2, 1.4, -0.2], [14.2, 0.9, 1, -0.2]], 'l');
    m.limb(0, -5.6, 14.6, 0.6, 0, -2, 18, 0.5, 'p');
    m.limb(0, -2, 18, 0.5, 0, 0.6, 18.4, 0.4, 'p');
  });
  m.sym(() => m.paintFront(0.9, 14, 'k', 0.4, 0.4));
  m.idle = (t) => ({ ...quad(t, 0.12), head: { rx: 0.06 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: 0.3 * w - 0.3 * h }, '*': { dy: -4 * h } };
  };
});

// コカトリ: a rooster-headed serpent dragon, bat wings, a coiled scaly tail.
const COCKATRICE = model((m) => {
  m.part('tail', [0, 2, 2], () => {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      m.ell(Math.cos(a) * (3.4 - i * 0.12), 2 + Math.sin(a) * (3 - i * 0.1), 1.2 + i * 0.08, 1.4 - i * 0.06, 1.4 - i * 0.06, 1.2, 'd');
    }
  });
  m.ell(0, 0.4, 6, 2.6, 2.6, 3, 'b');
  m.pair('wing', [2.2, 0.8, 7.6], () => {
    m.beam(2.2, 0.8, 7.6, 8, 2.2, 11.6, 3, 0.3, 'd', 2.4);
    m.limb(2.2, 0.8, 7.6, 0.3, 8, 2.2, 12, 0.2, 'b');
  });
  m.pair('leg', [1.4, -0.6, 3.4], () => {
    m.rod(1.4, -0.6, 3.4, 1.6, -1, 0.6, 0.3, 'y');
    m.beam(1.6, -1, 0.3, 1.6, -2.6, 0.3, 1.2, 0.3, 'y');
  });
  m.part('head', [0, -1.4, 8.4], () => {
    m.limb(0, -1, 8, 1.4, 0, -1.8, 10.6, 1, 'b');
    m.ell(0, -2.2, 11.4, 1.3, 1.4, 1.3, 'b');
    for (const y of [-3, -2.2, -1.4]) m.ell(0, y, 12.8, 0.4, 0.5, 0.8, 'r');
    m.limb(0, -3.4, 11.2, 0.5, 0, -4.6, 10.8, 0.15, 'y');
    m.ell(0, -3, 10.2, 0.4, 0.3, 0.7, 'r');
  });
  m.sym(() => m.paintFront(0.5, 11.6, 'p', 0.5, 0.4));
  m.idle = (t) => ({ head: { rx: 0.12 * sn(t, 2) }, 'wing.R': { ry: 0.2 * sn(t) }, 'wing.L': { ry: -0.2 * sn(t) }, tail: { rz: 0.06 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.3 * w + 0.6 * h }, 'wing.R': { ry: 0.8 * w }, 'wing.L': { ry: -0.8 * w }, '*': { dy: -8 * h, dz: 3 * hump(t, 0.3, 0.5, 0.8) } };
  };
});

// ハネヘビ: a feathered serpent flying in waves, a crest of plumes and broad feathered wings.
const FEATHERSERPENT = model((m) => {
  m.part('body', [0, 0, 10], () => {
    for (let i = 0; i < 18; i++) {
      const s = i / 17;
      const y = -5 + s * 14;
      const z = 10 + Math.sin(s * TAU * 1.2) * 3;
      const x = Math.sin(s * TAU * 0.6) * 1.4;
      m.ell(x, y, z, 1.4 - s * 0.8, 1.2, 1.4 - s * 0.8, i % 3 ? 'b' : 'l');
    }
    m.pair('wing', [1, -2, 12], () => {
      for (let i = 0; i < 5; i++) m.beam(1, -2 + i * 0.6, 12, 7 + i * 0.4, -1 + i * 1.2, 15 - i * 1.2, 1.4, 0.3, i % 2 ? 'p' : 'q', 1);
    });
    m.ell(0, -6.4, 10.6, 1.8, 2, 1.6, 'b');
    m.limb(0, -8, 10.2, 0.8, 0, -9.4, 9.8, 0.4, 'b');
    for (const [x, c] of [[-1, 'p'], [0, 'q'], [1, 'p']] as Array<[number, string]>) m.beam(x * 0.6, -6, 11.6, x * 1.6, -4, 15.4, 0.8, 0.3, c, 0.8);
  });
  m.sym(() => m.paintFront(0.8, 11, 'y', 0.5, 0.5));
  m.idle = (t) => ({ '*': { dz: 1 * sn(t), rx: 0.06 * sn(t, 1, 0.25) }, 'wing.R': { ry: 0.3 * sn(t, 2) }, 'wing.L': { ry: -0.3 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { dy: 2 * w - 5 * h, dz: 2 * w - 1 * h, rx: 0.1 * h }, 'wing.R': { ry: 0.6 * w }, 'wing.L': { ry: -0.6 * w } };
  };
});

// ウミトカゲ: a great sea lizard with paddle flippers, a long toothy snout and a finned tail.
const MOSASAUR = model((m) => {
  m.ell(0, 0, 0.5, 8, 8, 0.5, 'i');
  m.part('body', [0, 0, 6], () => {
    m.hull(0, 0.6, [[3, 2.4, 6, 0], [5.6, 3.4, 7, 0], [8, 2.4, 6, 0]], 'b');
    m.tint(-4, -8, 2, 4, 8, 4.4, 'l');
    m.pair('fin', [3, -3, 5], () => m.beam(3, -3, 5, 6.6, -4, 3, 2.4, 0.4, 'd', 1.4));
    m.pair('hind', [2.6, 3.4, 5], () => m.beam(2.6, 3.4, 5, 5.4, 4.6, 3.4, 1.8, 0.4, 'd', 1.2));
    m.limb(0, 6, 5.4, 1.6, 0, 11, 5, 0.6, 'b');
    m.beam(0, 10.4, 5, 0, 12.4, 8, 2.4, 0.4, 'd', 0.8);
    m.hull(0, -8.4, [[3.8, 1.4, 3, 0], [5.4, 1.6, 3.4, 0], [6.6, 1.2, 2.6, 0]], 'b');
    m.sym(() => {
      for (let i = 0; i < 5; i++) m.cone(1.2, -7 - i * 0.9, 4.4, 3.6, 0.25, 'w');
    });
  });
  m.sym(() => m.paintFront(1.2, 6, 'y', 0.5, 0.4));
  m.idle = (t) => ({ '*': { dz: 0.8 * sn(t), rz: 0.05 * sn(t, 0.5) }, 'fin.R': { rx: 0.3 * sn(t) }, 'fin.L': { rx: -0.3 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { dy: 2 * w - 10 * h, dz: 3 * hump(t, 0.25, 0.45, 0.75), rx: -0.2 * h } };
  };
});

// モリリュウ: an old dragon asleep so long that moss, ferns and a small tree grow on its back.
const MOSSDRAGON = model((m) => {
  m.scale = 1.1;
  m.hull(0, 1, [[1, 4, 6.4], [4, 5, 7], [6.4, 3.6, 5.6]], 'b', 2.4);
  for (const [x, y, z, r] of [[-2, -1, 6, 2.4], [2.4, 2, 5.6, 2.2], [0, 4.6, 5, 1.8], [-3, 3, 4.6, 1.4]]) m.ell(x, y, z, r, r, r * 0.5, 'g');
  m.part('tree', [0, 0.6, 6.4], () => {
    m.rod(0, 0.6, 6, 0.4, 0.6, 12, 0.5, 'n');
    m.ell(0.4, 0.6, 13, 2.6, 2.4, 1.8, 'g');
    m.ell(-0.8, 0.2, 14.4, 1.6, 1.6, 1.2, 'l');
  });
  m.pair('leg', [3.6, -2.6, 2], () => m.limb(3.6, -2.6, 2.6, 1.2, 4.6, -3.4, 0.6, 1, 'b'));
  m.pair('hind', [3.6, 4, 2], () => m.limb(3.6, 4, 2.6, 1.2, 4.6, 4.6, 0.6, 1, 'b'));
  m.part('tail', [0, 6.4, 2.6], () => m.limb(0, 6.4, 2.6, 1.6, 2, 11, 1, 0.5, 'b'));
  m.part('head', [0, -4.4, 4], () => {
    m.limb(0, -4.4, 4, 2, 0, -6.6, 4.6, 1.6, 'b');
    m.hull(0, -8, [[2.6, 1.6, 2.4, 0], [4.4, 2, 2.8, 0], [6, 1.6, 2.4, 0]], 'b');
    m.sym(() => m.limb(1.2, -7, 6, 0.4, 2.4, -5.4, 8.4, 0.25, 'd'));
    m.ell(-1, -7.6, 6.2, 0.8, 0.8, 0.4, 'g');
  });
  m.sym(() => m.paintFront(1, 4.8, 'p', 0.6, 0.3));
  m.idle = (t) => ({ '*': { sz: 1 + 0.02 * sn(t, 0.5) }, tree: { rz: 0.05 * sn(t, 0.5) }, tail: { rz: 0.06 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.3 * w + 0.4 * h, dz: 2 * w }, '*': { dy: -6 * h }, tree: { rz: 0.3 * sn(t, 4) * h } };
  };
});

// ツキリュウ: a slender pale dragon curled round a crescent moon, starlight on its wings.
const MOONDRAGON = model((m) => {
  m.part('moon', [0, 2, 12], () => {
    for (let i = 0; i < 16; i++) {
      const a = (i / 15) * Math.PI * 1.3 - Math.PI * 0.15;
      const r = 1.6 * Math.sin((i / 15) * Math.PI) + 0.4;
      m.ell(Math.cos(a) * 6.4, 2.6, 12 + Math.sin(a) * 6.4, r, 0.8, r, 'p');
    }
  });
  m.part('body', [0, 0, 10], () => {
    for (let i = 0; i < 14; i++) {
      const a = (i / 13) * Math.PI * 1.2 + Math.PI * 0.9;
      m.ell(Math.cos(a) * 5, 1, 12 + Math.sin(a) * 5.4, 1.4 - i * 0.05, 1.2, 1.4 - i * 0.05, 'b');
    }
    m.pair('wing', [1.4, 0.6, 14], () => m.beam(1.4, 0.6, 14, 8, 1.6, 20, 3.4, 0.3, 'l', 2.4));
    m.ell(-4.4, -1.2, 15.6, 1.6, 2, 1.4, 'b');
    m.limb(-4.4, -2.8, 15.4, 0.8, -4.6, -4.6, 15, 0.5, 'b');
    m.sym(() => m.limb(-4.4 + 0.8, -1, 16.6, 0.25, -4.4 + 1.8, 0.4, 19, 0.15, 'w'));
  });
  m.paintFront(-4.2, 16, 'q', 0.5, 0.4);
  m.paintFront(-5.4, 16, 'q', 0.5, 0.4);
  m.idle = (t) => ({ moon: { dz: 0.6 * sn(t, 0.5) }, '*': { dz: 0.8 * sn(t, 0.5, 0.1) }, 'wing.R': { ry: 0.15 * sn(t) }, 'wing.L': { ry: -0.15 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { dy: -8 * h, dz: 2 * w }, moon: { ry: 0.4 * w, dy: -3 * h } };
  };
});

// ホウリン: a hooved, scaled holy beast with a single branched horn and flames streaming at its legs.
const QILIN = model((m) => {
  m.hull(0, 0.6, [[7, 2.2, 4.4], [9, 2.6, 4.8], [11, 2.2, 4.2]], 'b');
  for (const y of [-2, -0.4, 1.2, 2.8]) m.tint(-3, y, 9.6, 3, y + 0.8, 11.4, 'l');
  m.pair('leg', [1.4, -2.4, 8], () => {
    m.limb(1.4, -2.4, 8, 0.8, 1.4, -2.6, 1, 0.5, 'b');
    m.cyl(1.4, -2.6, 0, 1, 0.6, 'k');
    m.beam(1.4, -2.2, 5, 1.6, 0, 3, 1.4, 0.3, 'p', 1);
  });
  m.pair('hind', [1.4, 3.4, 8], () => {
    m.limb(1.4, 3.4, 8, 0.8, 1.4, 3.8, 1, 0.5, 'b');
    m.cyl(1.4, 3.8, 0, 1, 0.6, 'k');
    m.beam(1.4, 3.8, 5, 1.6, 6, 3, 1.4, 0.3, 'p', 1);
  });
  m.part('tail', [0, 4.8, 10], () => {
    for (let i = 0; i < 5; i++) m.beam(0, 4.8, 10, (i - 2) * 0.8, 8, 12 - i * 0.6, 0.8, 0.3, 'p', 1);
  });
  m.part('head', [0, -3.4, 11], () => {
    m.limb(0, -3.4, 11, 1.2, 0, -4.6, 14, 0.9, 'b');
    m.ell(0, -5.4, 14.8, 1.4, 2, 1.3, 'b');
    m.hull(0, -3.8, [[10.6, 0.6, 1, 0], [13, 0.6, 1.4, 0], [15.6, 0.4, 1, 0]], 'p');
    m.sym(() => m.limb(0.8, -7, 14.2, 0.15, 2.6, -8, 13, 0.1, 'p'));
    m.rod(0, -5, 16, 0, -5.6, 20, 0.35, 'y');
    m.sym(() => m.rod(0, -5.3, 18, 1.4, -5.6, 19.4, 0.2, 'y'));
  });
  m.sym(() => m.paintFront(0.8, 15.2, 'k', 0.4, 0.4));
  m.idle = (t) => ({ ...quad(t, 0.15), head: { rx: 0.05 * sn(t) }, tail: { rz: 0.2 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'leg.R': { rx: -0.8 * w }, 'leg.L': { rx: -0.8 * w }, '*': { dy: -9 * h, dz: 3 * hump(t, 0.2, 0.4, 0.7), rx: -0.2 * w } };
  };
});

// ホシリュウ: a great dragon of the night sky, its dark body pricked with stars joined into a constellation.
const STARDRAGON = model((m) => {
  m.scale = 1.15;
  m.part('body', [0, 0, 8], () => {
    m.hull(0, 1, [[5, 2.6, 4.4], [8, 3.4, 5], [11, 2.6, 4]], 'b');
    m.pair('wing', [2.4, 0.6, 10.4], () => {
      m.beam(2.4, 0.6, 10.4, 9.4, 2.6, 16.6, 4.4, 0.4, 'd', 3);
      m.limb(2.4, 0.6, 10.4, 0.4, 9.4, 2.6, 17, 0.3, 'b');
    });
    m.part('tail', [0, 5, 6], () => {
      m.limb(0, 5, 6.4, 1.6, 0, 9, 3.4, 1, 'b');
      m.limb(0, 9, 3.4, 1, 1.6, 12, 4.6, 0.4, 'b');
    });
    m.pair('leg', [2.2, -2, 6], () => m.limb(2.2, -2, 6, 1, 2.6, -2.4, 0.4, 0.8, 'b'));
    m.pair('hind', [2.2, 3.6, 6], () => m.limb(2.2, 3.6, 6, 1.1, 2.6, 4, 0.4, 0.8, 'b'));
    m.limb(0, -2.6, 9.4, 1.6, 0, -4.4, 13, 1.2, 'b');
    m.hull(0, -6.4, [[12.4, 1.4, 2.6, 0], [14, 1.6, 3, 0], [15.4, 1.2, 2.4, 0]], 'b');
    m.sym(() => m.limb(0.8, -5, 15.4, 0.4, 1.6, -3, 19, 0.2, 'p'));
    const stars: Array<[number, number, number]> = [[0, -1, 13.4], [1.6, 1, 13.2], [-1.4, 3.4, 12.6], [0.4, 6, 9.6], [6, 1.6, 13.4], [-6.6, 1.8, 14.2], [0, -5.4, 16.4]];
    for (const [x, y, z] of stars) m.ell(x, y, z, 0.45, 0.45, 0.45, 'p');
    for (let i = 0; i < 3; i++) {
      const [a, b] = [stars[i], stars[i + 1]];
      m.rod(a[0], a[1], a[2] + 0.2, b[0], b[1], b[2] + 0.2, 0.08, 'q');
    }
  });
  m.sym(() => m.paintFront(0.8, 14.6, 'p', 0.6, 0.4));
  m.idle = (t) => ({ '*': { dz: 0.6 * sn(t) }, 'wing.R': { ry: 0.2 * sn(t) }, 'wing.L': { ry: -0.2 * sn(t) }, tail: { rz: 0.15 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'wing.R': { ry: 0.6 * w - 0.5 * h }, 'wing.L': { ry: -0.6 * w + 0.5 * h }, '*': { dy: -8 * h, dz: 3 * w - 2 * h, rx: 0.2 * h } };
  };
});

export const NEW_MODELS_12: Record<string, Voxels> = {
  faun: FAUN,
  shambler: SHAMBLER,
  fortune: FORTUNE,
  alchemist: ALCHEMIST,
  beakdoctor: BEAKDOCTOR,
  warmonk: WARMONK,
  werebeast: WEREBEAST,
  snakehair: SNAKEHAIR,
  troll: TROLL,
  samurai: SAMURAI,
  sphinx: SPHINX,
  sixarm: SIXARM,
  gecko: GECKO,
  frilled: FRILLED,
  domehead: DOMEHEAD,
  trumpeter: TRUMPETER,
  cockatrice: COCKATRICE,
  featherserpent: FEATHERSERPENT,
  mosasaur: MOSASAUR,
  mossdragon: MOSSDRAGON,
  moondragon: MOONDRAGON,
  qilin: QILIN,
  stardragon: STARDRAGON,
};
