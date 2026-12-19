// Yet more models made for this game: slimes, beasts, flyers, plants and bugs.
// Same conventions as NewModels.ts (x right, front is -y, z up; units of 24 x 24 x 28).
import type { Voxels } from './Voxel';
import { TAU, sn, hump, windUp, strike, model, eyes, walk, hopAttack, pose2 } from './NewModels';

const quad = (t: number, k = 0.3): Record<string, { rx: number }> => {
  const s = sn(t, 2);
  return { 'leg.R': { rx: -k * s }, 'leg.L': { rx: k * s }, 'hind.R': { rx: k * s }, 'hind.L': { rx: -k * s } };
};
const smile = (m: Voxels, z: number, w = 1.6): void => m.paintFront(-w / 2, z, 'k', w, 0.5);

// =====================================================================================
// Slimes

// プリンプル: a wobbling pudding on a plate, caramel on top and a cherry.
const PUDDING = model((m) => {
  m.cyl(0, 0, 0, 0.6, 6, 'w');
  m.part('pud', [0, 0, 1], () => {
    m.lathe(0, 0, [[0.6, 4.6], [4, 4], [7, 3.2], [7.6, 2.8]], 'b');
    m.lathe(0, 0, [[6.4, 3.5], [7.6, 3]], 'p');
    for (const a of [0.4, 2.2, 4.2]) m.ell(Math.cos(a) * 3.4, Math.sin(a) * 3.4, 5.6, 0.6, 0.6, 1.2, 'p');
    m.ell(0, 0, 8.6, 1, 1, 1, 'r');
    m.rod(0, 0, 9.4, 0.8, 0.4, 11, 0.15, 'g');
  });
  eyes(m, 4, 1.2);
  smile(m, 2.6);
  m.idle = (t) => ({ pud: { sx: 1 + 0.06 * sn(t, 2), sy: 1 + 0.06 * sn(t, 2), rz: 0.05 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { pud: { sz: 1 - 0.2 * w + 0.2 * h, rx: 0.4 * h, dy: -4 * h } };
  };
});

// カクゼリ: a clear cube of jelly with a fish bone and a key floating inside.
const CUBEJELLY = model((m) => {
  m.part('cube', [0, 0, 0], () => {
    m.rbox(-4.6, -4.6, 0, 4.6, 4.6, 9.2, 1.4, 'b');
    m.rod(-2, 1, 6.6, 2, 1, 6.6, 0.3, 'w');
    for (const x of [-1, 0, 1]) m.rod(x, 1, 5.6, x, 1, 7.6, 0.2, 'w');
    m.rod(-2.4, 2, 2.4, 0.6, 2, 2.4, 0.3, 'y');
    m.ell(1.2, 2, 2.4, 0.8, 0.3, 0.8, 'y');
    m.ell(-2.6, -4.8, 7.6, 0.9, 0.3, 0.5, 'w');
  });
  eyes(m, 5, 1.4);
  smile(m, 3.4, 2);
  m.idle = (t) => ({ cube: { sz: 1 + 0.05 * sn(t, 2), sx: 1 - 0.03 * sn(t, 2), sy: 1 - 0.03 * sn(t, 2) } });
  m.attack = hopAttack(6);
});

// フウセンゼリ: a slime blown up into a balloon, a string trailing and a little weight below.
const BALLOON = model((m) => {
  m.part('ball', [0, 0, 14], () => {
    m.ell(0, 0, 15, 5, 4.8, 5.4, 'b');
    m.cone(0, 0, 10, 9.4, 0.8, 'b');
    m.ell(-2, -3.8, 17.6, 1, 0.6, 1.2, 'w');
  });
  m.part('string', [0, 0, 9], () => {
    for (let i = 0; i < 8; i++) m.ell(Math.sin(i * 0.9) * 0.8, 0, 9 - i * 1, 0.25, 0.25, 0.6, 'w');
    m.rbox(-1, -1, 0.4, 1, 1, 2, 0.4, 'd');
  });
  eyes(m, 15.4, 1.6);
  m.paintFront(-0.6, 13, 'o', 1.2, 0.8);
  m.idle = (t) => ({ ball: { dz: 1 * sn(t), rz: 0.08 * sn(t, 0.5) }, string: { rz: 0.15 * sn(t, 1, 0.3) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { ball: { sx: 1 + 0.2 * w, sy: 1 + 0.2 * w, sz: 1 + 0.2 * w, dy: -8 * h, dz: -4 * h } };
  };
});

// ドロタール: a black tar slime, bubbles popping on top, dripping down a stone.
const TAR = model((m) => {
  m.rbox(-3, -1, 0, 3, 4, 4, 1, 'n');
  m.part('tar', [0, 0, 0], () => {
    m.ell(0, 0.8, 5.6, 4.4, 4, 3.2, 'b');
    m.ell(0, -1.4, 1.6, 4.6, 3.6, 1.6, 'b');
    for (const [x, y] of [[-2.6, -3.2], [2.8, -3]]) m.limb(x, y, 4, 0.8, x * 1.1, y - 0.4, 0.6, 0.6, 'b');
    for (const [x, z, r] of [[-1.6, 8.6, 0.8], [1.8, 8.2, 0.6], [0.4, 9.2, 0.5]]) m.ell(x, 0.6, z, r, r, r, 'l');
  });
  m.sym(() => m.paintFront(1.2, 6.4, 'y', 1, 0.8));
  m.sym(() => m.paintFront(1.5, 6.4, 'k', 0.4, 0.8));
  m.idle = (t) => ({ tar: { sz: 1 + 0.04 * sn(t), sx: 1 - 0.03 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { tar: { sz: 1 - 0.2 * w + 0.3 * h, dy: -6 * h } };
  };
});

// ケッショウゼリ: a slime full of crystal points growing out of its back.
const CRYSTALSLIME = model((m) => {
  m.ell(0, 0.6, 4, 5, 4.6, 4, 'b');
  m.part('gems', [0, 1, 6], () => {
    for (const [x, y, z, h, r] of [[0, 1.4, 6.6, 8, 1.2], [-2.6, 1.4, 6, 5, 0.9], [2.6, 1.6, 5.8, 5.6, 1], [-1.2, 3, 5.6, 4, 0.8], [1.4, 3.2, 5.4, 4.2, 0.8]]) {
      m.cyl(x, y, z, z + h * 0.5, r, 'p');
      m.cone(x, y, z + h * 0.5, z + h, r, 'p');
      m.tint(x - r, y - r - 0.5, z, x, y, z + h, 'w');
    }
  });
  eyes(m, 4.6, 1.4);
  smile(m, 3);
  m.idle = (t) => ({ '*': { sz: 1 + 0.03 * sn(t) }, gems: { dz: 0.2 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { gems: { sz: 1 + 0.3 * w }, '*': { dy: -6 * h, rx: 0.3 * h } };
  };
});

// =====================================================================================
// Beasts

// カンガルン: a kangaroo standing on its tail, boxing gloves up, a joey in its pouch.
const KANGAROO = model((m) => {
  m.pair('foot', [1.8, 0, 2], () => {
    m.limb(1.8, 0.6, 6, 1.6, 2, 1, 1.6, 1, 'b');
    m.ell(2, -1.6, 0.8, 0.9, 2.6, 0.7, 'b');
  });
  m.part('tail', [0, 2.6, 5], () => m.limb(0, 2.6, 5, 1.4, 0, 7.6, 0.6, 0.6, 'b'));
  m.hull(0, 0, [[4, 3, 2.6], [9, 2.8, 2.4, 0.2], [13, 2, 1.8, 0.4]], 'b');
  m.ell(0, -2.4, 7.4, 1.8, 0.6, 1.6, 'l');
  m.ell(0, -2.8, 9, 1, 0.8, 1, 'b');
  m.pair('arm', [2.2, -1, 12], () => {
    m.limb(2.2, -1, 12, 0.6, 2.4, -3, 11.6, 0.5, 'b');
    m.ell(2.4, -3.6, 11.8, 1.2, 1.1, 1.2, 'r');
  });
  m.part('head', [0, -0.4, 14], () => {
    m.ell(0, -0.8, 15.4, 1.8, 2.2, 1.8, 'b');
    m.ell(0, -2.8, 15, 1, 1, 0.9, 'l');
    m.sym(() => m.ell(1.2, 0.4, 18, 0.6, 0.4, 1.6, 'b'));
  });
  m.sym(() => m.paintFront(0.6, 15.8, 'k', 0.5, 0.6));
  m.idle = (t) => ({ '*': { dz: 0.8 * Math.max(0, sn(t, 2)) }, 'arm.R': { rx: 0.3 * sn(t, 2) }, 'arm.L': { rx: -0.3 * sn(t, 2) }, tail: { rx: 0.1 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: 0.4 * w - 1.4 * h, dy: -3 * h }, '*': { dy: -7 * h, dz: 2 * hump(t, 0.3, 0.5, 0.7) } };
  };
});

// ユーカリン: a sleepy koala hugging a branch it carries everywhere.
const KOALA = model((m) => {
  m.rod(-1, -2.6, 0, -1, -2.6, 16, 0.9, 'n');
  m.ell(-0.4, -2.8, 16, 2, 1.4, 1.2, 'g');
  m.ell(0, 0.6, 6, 3.6, 3.2, 4.4, 'b');
  m.pair('arm', [2.4, -1, 9], () => m.limb(2.4, -1, 9, 0.9, 0.2, -3.4, 8.6, 0.8, 'b'));
  m.pair('leg', [2.2, -1, 3], () => m.limb(2.2, -1, 3, 1, 0.4, -3.2, 3.6, 0.9, 'b'));
  m.part('head', [0, 0, 11], () => {
    m.ell(0, -0.6, 13, 3.4, 2.6, 2.8, 'b');
    m.sym(() => {
      m.ell(3.4, 0, 14.4, 1.8, 0.8, 1.8, 'b');
      m.ell(3.4, -0.6, 14.4, 1.1, 0.4, 1.1, 'l');
    });
    m.ell(0, -3.4, 12.6, 0.9, 0.6, 1.3, 'k');
  });
  m.sym(() => m.paintFront(1.3, 13.6, 'k', 0.6, 0.3));
  m.idle = (t) => ({ head: { rz: 0.1 * sn(t, 0.5), dz: -0.2 * sn(t, 0.5) }, '*': { rz: 0.04 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { rx: -0.2 * w + 0.4 * h, dy: -5 * h } };
  };
});

// カバドン: a huge-mouthed hippo, jaws wide open.
const HIPPO = model((m) => {
  m.ell(0, 2, 5.6, 4.8, 6.4, 4, 'b');
  m.pair('leg', [3, -1.6, 3], () => m.cyl(3, -1.6, 0, 3, 1.6, 'b'));
  m.pair('hind', [3, 5.6, 3], () => m.cyl(3, 5.6, 0, 3, 1.6, 'b'));
  m.part('head', [0, -3, 7], () => {
    m.ell(0, -4, 8.6, 3.6, 3, 2.6, 'b');
    m.part('jaw', [0, -4, 6], () => {
      m.rbox(-3.4, -9.6, 4.4, 3.4, -4, 6.4, 1, 'b');
      m.tint(-3, -9.4, 6, 3, -4, 6.6, 'p');
      m.sym(() => m.cone(2.4, -8.6, 6.4, 8, 0.5, 'w'));
    });
    m.rbox(-3.2, -9.2, 9.4, 3.2, -4.4, 11, 1, 'b');
    m.tint(-3, -9, 9.2, 3, -4.4, 9.8, 'p');
    m.sym(() => {
      m.ell(1.8, -4.4, 11.6, 0.9, 0.8, 0.9, 'b');
      m.ell(1.4, -9, 11, 0.4, 0.3, 0.3, 'k');
      m.ell(2.4, -2.2, 11.6, 0.6, 0.5, 0.6, 'b');
    });
  });
  m.sym(() => m.paintFront(1.8, 11.6, 'k', 0.6, 0.6));
  m.idle = (t) => ({ ...quad(t, 0.12), jaw: { rx: 0.15 + 0.1 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { jaw: { rx: 0.6 * w - 0.1 * h }, head: { rx: -0.2 * w }, '*': { dy: -6 * h } };
  };
});

// サイゴン: an armored rhino, a great horn on its nose, head down to charge.
const RHINO = model((m) => {
  m.ell(0, 1.6, 6.6, 4, 6.4, 3.8, 'b');
  for (const y of [-1, 2, 5]) m.tint(-5, y, 3, 5, y + 0.4, 11, 'd');
  m.pair('leg', [2.8, -2, 4], () => m.limb(2.8, -2, 4, 1.5, 2.9, -2.2, 0.8, 1.3, 'b'));
  m.pair('hind', [2.8, 5.4, 4], () => m.limb(2.8, 5.4, 4, 1.6, 2.9, 5.6, 0.8, 1.3, 'b'));
  m.part('tail', [0, 7.6, 7], () => m.limb(0, 7.6, 7, 0.3, 0, 8.4, 4.6, 0.3, 'd'));
  m.part('head', [0, -3.6, 7], () => {
    m.hull(0, -6, [[4.6, 1.6, 2.4], [7, 2.4, 3], [9, 2, 2.4]], 'b');
    m.cone(0, -8.4, 7.4, 13, 1.1, 'w');
    m.cone(0, -6.4, 8.6, 11, 0.7, 'w');
    m.sym(() => m.ell(1.8, -4.6, 9.6, 0.5, 0.4, 0.9, 'b'));
  });
  m.sym(() => m.paintFront(1.6, 7.4, 'k', 0.5, 0.5));
  m.idle = (t) => ({ ...quad(t, 0.15), head: { rx: 0.06 * sn(t) }, tail: { rz: 0.4 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: 0.3 * w - 0.4 * h }, '*': { dy: 3 * w - 10 * h } };
  };
});

// マキヒツジ: a ram with great curled horns and a woolly coat.
const RAM = model((m) => {
  for (const [x, y, z] of [[0, 1, 8], [-2, 0, 7.4], [2, 0, 7.4], [-2, 3, 7.4], [2, 3, 7.4], [0, 4, 8.4], [0, -1.6, 8], [0, 1.6, 10]]) m.ell(x, y, z, 2.6, 2.6, 2.4, 'w');
  m.pair('leg', [1.8, -1.4, 5], () => m.limb(1.8, -1.4, 5, 0.7, 1.9, -1.6, 0.4, 0.6, 'd'));
  m.pair('hind', [1.8, 4, 5], () => m.limb(1.8, 4, 5, 0.7, 1.9, 4.2, 0.4, 0.6, 'd'));
  m.part('head', [0, -3, 9], () => {
    m.ell(0, -4, 10, 1.7, 2.4, 1.9, 'b');
    m.sym(() => {
      for (let i = 0; i <= 14; i++) {
        const a = -0.6 + (i / 14) * TAU * 0.85;
        const r = 2 - i * 0.07;
        m.ell(2 + i * 0.05, -3 + Math.sin(a) * r, 11 + Math.cos(a) * r, 0.95 - i * 0.04, 0.95 - i * 0.04, 0.95 - i * 0.04, 'y');
      }
    });
  });
  m.sym(() => m.paintFront(0.8, 10.6, 'k', 0.5, 0.4));
  m.idle = (t) => ({ ...quad(t, 0.15), head: { rx: 0.08 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.5 * w + 0.5 * h }, '*': { dy: 3 * w - 9 * h, dz: 1.5 * h } };
  };
});

// クルミン: a squirrel holding a nut, its huge fluffy tail curled over its back.
const SQUIRREL = model((m) => {
  m.part('tail', [0, 2.4, 2], () => {
    m.ell(0, 3.6, 5, 2, 2, 3, 'b');
    m.ell(0, 3.6, 10, 2.4, 2.4, 3.4, 'b');
    m.ell(0, 1.8, 13, 2, 2, 2, 'l');
  });
  m.ell(0, 0, 4.4, 2.6, 2.4, 3.2, 'b');
  m.ell(0, -1.6, 4.4, 1.6, 1, 2.4, 'l');
  m.pair('leg', [1.6, -0.6, 2], () => m.ell(1.8, -1.2, 1, 1, 1.8, 1, 'b'));
  m.ell(0, -2.8, 6.6, 1.2, 1, 1.4, 'n');
  m.pair('arm', [1.4, -1.6, 7], () => m.limb(1.4, -1.6, 7.6, 0.5, 0.8, -2.6, 6.8, 0.4, 'b'));
  m.part('head', [0, -0.6, 8], () => {
    m.ell(0, -0.8, 9.6, 2, 1.9, 1.9, 'b');
    m.sym(() => m.cone(1.2, -0.4, 11, 13, 0.6, 'b'));
  });
  m.sym(() => m.paintFront(0.6, 9.8, 'k', 0.6, 0.7));
  m.idle = (t) => ({ tail: { rx: 0.1 * sn(t, 2) }, head: { rz: 0.15 * sn(t, 1) }, '*': { dz: 0.3 * Math.max(0, sn(t, 3)) } });
  m.attack = hopAttack(6);
});

// クサイタチ: a skunk, its huge striped tail raised in warning.
const SKUNK = model((m) => {
  m.ell(0, 1, 3.6, 2.8, 4, 2.6, 'b');
  m.beam(0, -1, 6, 0, 3, 6, 1.4, 0.6, 'w');
  m.pair('leg', [1.8, -1.6, 2], () => m.limb(1.8, -1.6, 2, 0.6, 1.9, -1.8, 0.3, 0.5, 'b'));
  m.pair('hind', [1.8, 3.2, 2], () => m.limb(1.8, 3.2, 2, 0.6, 1.9, 3.4, 0.3, 0.5, 'b'));
  m.part('tail', [0, 4.4, 4], () => {
    m.limb(0, 4.4, 4, 1.4, 0, 6.6, 9, 2.2, 'b');
    m.limb(0, 6.6, 9, 2.2, 0, 4.6, 13.4, 1.6, 'b');
    m.limb(0, 5.2, 5, 0.8, 0, 6.4, 9.4, 1.2, 'w');
    m.limb(0, 6.4, 9.4, 1.2, 0, 4.4, 13.8, 0.8, 'w');
  });
  m.part('head', [0, -3, 4.6], () => {
    m.ell(0, -3.6, 5, 2, 2, 1.8, 'b');
    m.ell(0, -5.4, 4.6, 0.8, 0.8, 0.7, 'b');
    m.beam(0, -5, 6, 0, -2, 7, 0.6, 0.4, 'w');
    m.sym(() => m.ell(1.4, -2.8, 6.6, 0.6, 0.4, 0.6, 'b'));
  });
  m.sym(() => m.paintFront(0.6, 5.6, 'k', 0.6, 0.6));
  m.idle = (t) => ({ ...quad(t, 0.2), tail: { rz: 0.15 * sn(t), rx: 0.05 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { tail: { rx: -0.6 * w, sx: 1 + 0.2 * h }, '*': { rz: Math.PI * w * (1 - h), dy: -2 * h } };
  };
});

// =====================================================================================
// Flyers

// オオハシ: a toucan, a huge bright bill on a small black bird.
const TOUCAN = model((m) => {
  m.scale = 1.2;
  m.rod(-4, 0.4, 4, 4, 0.4, 4, 0.5, 'n');
  m.ell(0, 0.6, 7.6, 2.2, 2.2, 3, 'b');
  m.ell(0, -0.8, 8.6, 1.4, 1, 1.4, 'w');
  m.pair('wing', [2, 0.8, 8], () => m.ell(2.2, 1.4, 7, 0.6, 1.8, 2.6, 'b'));
  m.part('tail', [0, 2.6, 5.6], () => m.beam(0, 2.6, 5.6, 0, 3, 1, 1.2, 0.4, 'b'));
  m.part('head', [0, 0, 10], () => {
    m.ell(0, -0.2, 11, 1.8, 1.8, 1.8, 'b');
    m.hull(0, -3.2, [[9.4, 1, 2.6, 0.6], [10.6, 1.1, 2.6, 0.4], [11.8, 0.9, 2.2, 0.2]], 'p');
    m.tint(-1.2, -6, 10, 1.2, -5, 12, 'r');
    m.tint(-1.2, -2, 11, 1.2, -1.4, 12, 'y');
  });
  m.sym(() => m.paintFront(0.6, 11.4, 'w', 0.6, 0.6));
  m.sym(() => m.paintFront(0.7, 11.5, 'k', 0.3, 0.4));
  m.idle = (t) => ({ head: { rz: 0.2 * sn(t, 0.5), rx: 0.08 * sn(t, 2) }, tail: { rx: 0.1 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.3 * w + 0.6 * h }, 'wing.R': { ry: -0.8 * w }, 'wing.L': { ry: 0.8 * w }, '*': { dy: -6 * h } };
  };
});

// ハクチョウン: a swan floating, long neck curved, wings half raised.
const SWAN = model((m) => {
  m.ell(0, 0, 0.6, 7, 7, 0.6, 'i');
  m.ell(0, 1.4, 3.4, 3.4, 5.4, 2.6, 'b');
  m.pair('wing', [2.6, 1.6, 4.6], () => m.hull(3.4, 2.4, [[3.6, 1, 3.4], [6, 1.4, 3.6, -0.4], [8, 0.8, 2.6, -0.8]], 'b'));
  m.part('tail', [0, 6, 4], () => m.cone(0, 6.6, 3.6, 6, 1.2, 'b'));
  m.part('neck', [0, -2.4, 4], () => {
    m.limb(0, -3, 4, 1.1, 0, -4.4, 8, 0.8, 'b');
    m.limb(0, -4.4, 8, 0.8, 0, -3.4, 12, 0.7, 'b');
    m.ell(0, -4, 12.8, 1.2, 1.6, 1.1, 'b');
    m.limb(0, -5.4, 12.6, 0.5, 0, -6.8, 12, 0.3, 'p');
    m.ell(0, -5.4, 12.8, 0.5, 0.3, 0.6, 'k');
  });
  m.sym(() => m.paintFront(0.4, 13, 'k', 0.4, 0.4));
  m.idle = (t) => ({ neck: { rx: 0.08 * sn(t), rz: 0.1 * sn(t, 0.5) }, 'wing.R': { ry: 0.1 * sn(t) }, 'wing.L': { ry: -0.1 * sn(t) }, '*': { dz: 0.3 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'wing.R': { ry: -0.8 * w }, 'wing.L': { ry: 0.8 * w }, neck: { rx: -0.3 * w + 0.6 * h }, '*': { dy: -6 * h } };
  };
});

// キウイン: a round flightless kiwi, a long thin bill poking the ground.
const KIWI = model((m) => {
  m.scale = 1.25;
  m.ell(0, 0.6, 4.4, 3.6, 4, 3.2, 'b');
  for (const [x, y, z] of [[-2.4, 2, 5.6], [2.4, 1.6, 4.8], [0, 3.6, 5], [-1, -1, 6.6], [1.6, 0, 7]]) m.ell(x, y, z, 0.4, 0.6, 0.8, 'd');
  m.pair('leg', [1.4, 0, 1.6], () => {
    m.rod(1.4, 0, 1.6, 1.6, -0.6, 0.2, 0.3, 'y');
    m.rod(1.6, -0.6, 0.2, 1.6, -1.8, 0.2, 0.2, 'y');
  });
  m.part('head', [0, -3, 5], () => {
    m.ell(0, -3, 5.6, 1.6, 1.6, 1.4, 'b');
    m.limb(0, -4.4, 5.2, 0.35, 0, -8, 1.6, 0.2, 'l');
  });
  m.sym(() => m.paintFront(0.6, 6, 'k', 0.4, 0.4));
  m.idle = (t) => pose2(walk(t, { leg: 0.4, lift: 0.4, bob: 0.3 }), { head: { rx: 0.2 * Math.max(0, sn(t, 2)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.4 * w + 0.6 * h }, '*': { dy: 3 * w - 8 * h } };
  };
});

// トキノコエ: a proud rooster, red comb, tail feathers in an arch.
const ROOSTER = model((m) => {
  m.ell(0, 0.6, 7, 2.6, 3.2, 3, 'b');
  m.part('tail', [0, 3, 7], () => {
    for (let i = 0; i < 5; i++) m.beam(0, 3, 7, (i - 2) * 0.5, 6 + i * 0.3, 12 - i * 1.6, 1, 0.4, i % 2 ? 'p' : 'd', 0.8);
  });
  m.pair('wing', [2.4, 0.6, 7.6], () => m.ell(2.6, 1.2, 6.6, 0.6, 2.4, 1.8, 'l'));
  m.pair('leg', [1.2, 0, 4.4], () => {
    m.rod(1.2, 0, 4.4, 1.4, -0.4, 0.4, 0.3, 'y');
    m.rod(1.4, -0.4, 0.3, 1.4, -2, 0.2, 0.25, 'y');
  });
  m.part('head', [0, -1.6, 9], () => {
    m.limb(0, -1.4, 8, 1.3, 0, -2, 10.6, 1, 'b');
    m.ell(0, -2.4, 11.4, 1.3, 1.4, 1.3, 'b');
    for (const y of [-3.2, -2.4, -1.6]) m.ell(0, y, 12.8, 0.4, 0.5, 0.8, 'r');
    m.limb(0, -3.6, 11.2, 0.4, 0, -4.6, 11, 0.15, 'y');
    m.ell(0, -3.2, 10.2, 0.4, 0.3, 0.7, 'r');
  });
  m.sym(() => m.paintFront(0.5, 11.6, 'k', 0.4, 0.4));
  m.idle = (t) => ({ head: { rx: 0.15 * sn(t, 2), dy: -0.5 * sn(t, 2) }, tail: { rx: 0.06 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'wing.R': { ry: -1 * w }, 'wing.L': { ry: 1 * w }, '*': { dy: -7 * h, dz: 4 * hump(t, 0.3, 0.5, 0.8) }, 'leg.R': { rx: -1 * h }, 'leg.L': { rx: -1 * h } };
  };
});

// ハゲタカン: a vulture hunched on a dead branch, bare head, ruff of feathers.
const VULTURE = model((m) => {
  m.beam(-6, 0.6, 5, 6, 0.6, 5.6, 1.2, 1.2, 'n');
  m.limb(4, 0.6, 5.6, 0.5, 6, 0.4, 8, 0.3, 'n');
  m.ell(0, 1, 9.6, 3.2, 3, 3.8, 'b');
  m.pair('wing', [3, 1, 11], () => m.hull(3.6, 1.6, [[5.6, 0.8, 2.4], [10, 1.2, 2.8], [13, 0.8, 2, -0.4]], 'd'));
  m.pair('leg', [1.2, 0, 6.6], () => m.rod(1.2, 0, 6.6, 1.2, -0.4, 5.6, 0.4, 'y'));
  m.ell(0, -0.4, 13, 2.4, 2.2, 1.2, 'w');
  m.part('head', [0, -1, 13.4], () => {
    m.limb(0, -0.8, 13.4, 0.7, 0, -2.4, 14.6, 0.6, 'p');
    m.ell(0, -2.8, 15, 1.2, 1.4, 1.1, 'p');
    m.limb(0, -4, 15, 0.5, 0, -4.8, 14, 0.3, 'w');
  });
  m.sym(() => m.paintFront(0.6, 15.2, 'k', 0.4, 0.4));
  m.idle = (t) => ({ head: { rz: 0.2 * sn(t, 0.5), dy: -0.3 * sn(t) }, 'wing.R': { ry: 0.05 * sn(t) }, 'wing.L': { ry: -0.05 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'wing.R': { ry: -1.2 * w }, 'wing.L': { ry: 1.2 * w }, head: { rx: 0.5 * h, dy: -4 * h } };
  };
});

// =====================================================================================
// Plants

// タンポポン: a dandelion: a puff head of seeds on a stem, two leaf arms, seeds drifting off.
const DANDELION = model((m) => {
  m.pair('leaf', [0.6, 0, 1], () => m.beam(0.6, 0, 1, 5, -0.6, 3, 1.4, 0.3, 'g', 1));
  m.rod(0, 0, 0, 0, 0, 10, 0.5, 'g');
  m.part('puff', [0, 0, 10], () => {
    m.ell(0, 0, 13.6, 4.2, 4.2, 4.2, 'b');
    for (let i = 0; i < 20; i++) {
      const a = i * 2.4;
      const zf = 1 - (i / 19) * 2;
      const r = Math.sqrt(1 - zf * zf);
      m.ell(Math.cos(a) * r * 4.6, Math.sin(a) * r * 4.6, 13.6 + zf * 4.6, 0.5, 0.5, 0.5, 'w');
    }
    m.ell(0, -3.4, 13.4, 1.8, 0.8, 1.6, 'y');
  });
  m.part('seeds', [0, 0, 14], () => {
    for (const [x, z] of [[-6, 17], [6.4, 19], [5, 12]]) {
      m.rod(x, -1, z - 1.2, x, -1, z, 0.12, 'w');
      m.ell(x, -1, z + 0.3, 0.6, 0.6, 0.3, 'w');
    }
  });
  m.sym(() => m.paintFront(0.4, 13.8, 'k', 0.4, 0.6));
  m.idle = (t) => ({ puff: { rz: 0.1 * sn(t, 0.5), rx: 0.05 * sn(t) }, seeds: { dz: 2 * (t % 1), dx: 1 * (t % 1) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { puff: { rx: 0.4 * w - 0.6 * h }, seeds: { dy: -9 * h, sx: 1 + h } };
  };
});

// チューリン: a tulip bud with a face peeking out between its petals, leaf skirt below.
const TULIP = model((m) => {
  m.pair('leaf', [0.6, 0, 0], () => m.beam(0.6, 0, 0, 3.4, -0.6, 7, 1.6, 0.4, 'g', 1.6));
  m.rod(0, 0, 0, 0, 0, 7, 0.5, 'g');
  m.part('bloom', [0, 0, 7], () => {
    m.lathe(0, 0, [[7, 1], [8.4, 3], [11, 3.4], [13.4, 3]], 'b');
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + Math.PI / 6;
      m.cone(Math.cos(a) * 2.4, Math.sin(a) * 2.4, 13, 15.6, 1.4, 'b');
    }
    m.ell(0, -2.4, 10.4, 1.8, 1.2, 1.8, 'y');
  });
  m.sym(() => m.paintFront(0.4, 10.6, 'k', 0.5, 0.6));
  m.idle = (t) => ({ bloom: { rz: 0.1 * sn(t, 0.5), rx: 0.08 * sn(t) }, 'leaf.R': { ry: 0.1 * sn(t) }, 'leaf.L': { ry: -0.1 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { bloom: { rx: -0.3 * w + 0.7 * h }, '*': { dy: -3 * h } };
  };
});

// パイナップン: a pineapple on stubby legs, diamond pattern and a spiky crown.
const PINEAPPLE = model((m) => {
  m.pair('leg', [1.4, 0, 2], () => m.limb(1.4, 0, 2, 0.6, 1.6, -0.4, 0.3, 0.6, 'n'));
  m.lathe(0, 0, [[1.4, 2.6], [3.6, 3.6], [7, 3.6], [9.6, 2.8], [10.4, 2]], 'b');
  for (let k = 0; k < 5; k++) for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + (k % 2) * 0.4;
    m.ell(Math.cos(a) * 3.5, Math.sin(a) * 3.5, 2.8 + k * 1.6, 0.4, 0.4, 0.4, 'd');
  }
  m.part('crown', [0, 0, 10], () => {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      m.beam(0, 0, 10, Math.cos(a) * 2.6, Math.sin(a) * 2.6, 15.6 - (i % 2) * 1.6, 1, 0.3, 'g', 1);
    }
    m.beam(0, 0, 10, 0, 0, 17, 1, 0.3, 'g', 1);
  });
  m.sym(() => m.paintFront(1, 6.6, 'w', 1, 1));
  m.sym(() => m.paintFront(1.3, 6.7, 'k', 0.5, 0.6));
  m.idle = (t) => ({ ...walk(t, { leg: 0.4, lift: 0.6, bob: 0.3 }), crown: { rz: 0.15 * sn(t) } });
  m.attack = (t) => {
    const h = strike(t);
    return { '*': { rz: TAU * h, dy: -6 * h, dz: 3 * Math.sin(Math.PI * h) } };
  };
});

// トウガラシン: a hot chili pepper, curved and glossy, flames at its tip, angry brows.
const CHILI = model((m) => {
  const pts: Array<[number, number, number, number]> = [[0, 0, 14, 2.2], [0, -0.6, 10, 2.4], [0, -0.4, 6, 2], [1, 0, 2.6, 1.4], [2.6, 0, 1, 0.6]];
  for (let i = 0; i < pts.length - 1; i++) m.limb(pts[i][0], pts[i][1], pts[i][2], pts[i][3], pts[i + 1][0], pts[i + 1][1], pts[i + 1][2], pts[i + 1][3], 'b');
  m.ell(-1, -2, 12, 0.5, 0.3, 1.4, 'w');
  m.part('cap', [0, 0, 15], () => {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      m.ell(Math.cos(a) * 1.6, Math.sin(a) * 1.6, 15.4, 1, 1, 0.5, 'g');
    }
    m.rod(0, 0, 15.4, 0.6, 0.4, 18, 0.4, 'g');
  });
  m.part('fire', [2.6, 0, 1], () => {
    m.ell(3.6, -0.4, 1.4, 1, 1, 1.4, 'r');
    m.ell(3.8, -0.6, 1.8, 0.5, 0.5, 0.8, 'y');
  });
  m.sym(() => m.paintFront(0.6, 10.6, 'k', 0.8, 0.8));
  m.sym(() => m.paintFront(0.4, 11.8, 'k', 1.4, 0.3));
  m.idle = (t) => ({ '*': { rz: 0.1 * sn(t, 2), dz: 0.5 * Math.abs(sn(t, 2)) }, fire: { sz: 1 + 0.2 * sn(t, 4) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { rx: -0.4 * w + 0.8 * h, dy: -6 * h }, fire: { sx: 1 + h, sz: 1 + h } };
  };
});

// ボンサイ: an old pine in a pot, its twisted trunk and flat cloud-like boughs.
const BONSAI = model((m) => {
  m.rbox(-5, -3.4, 0, 5, 3.4, 3.4, 0.6, 'p');
  m.tint(-5.4, -4, 3, 5.4, 4, 3.4, 'd');
  m.part('tree', [0, 0, 3.4], () => {
    m.limb(-1, 0, 3.4, 1.4, 1.4, 0, 7, 1.1, 'n');
    m.limb(1.4, 0, 7, 1.1, -1.4, 0, 10.4, 0.9, 'n');
    m.limb(-1.4, 0, 10.4, 0.9, 0.6, 0, 13.4, 0.6, 'n');
    for (const [x, z, r] of [[4.4, 8, 2.6], [-4.4, 11, 2.4], [1.4, 14.4, 2.6]]) {
      m.limb(x * 0.3, 0, z - 1, 0.4, x, 0, z, 0.3, 'n');
      m.ell(x, 0, z + 0.4, r, r * 0.8, 1.2, 'b');
    }
  });
  m.sym(() => m.paintFront(1.4, 1.6, 'k', 0.8, 0.6));
  m.paintFront(-0.8, 0.6, 'k', 1.6, 0.3);
  m.idle = (t) => ({ tree: { rz: 0.04 * sn(t, 0.5), rx: 0.03 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { tree: { rx: 0.3 * w - 0.5 * h }, '*': { dy: -4 * h } };
  };
});

// キャベツン: a round cabbage head of layered leaves, a little face peeping between them.
const CABBAGE = model((m) => {
  m.ell(0, 0, 5, 4.4, 4.2, 4.2, 'b');
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.3;
    m.ell(Math.cos(a) * 3.2, Math.sin(a) * 3.2, 4.4, 2.8, 2.8, 3.8, i % 2 ? 'l' : 'b');
  }
  m.ell(0, -3.6, 5, 2.2, 1.2, 2.2, 'l');
  m.part('top', [0, 0, 9], () => {
    m.beam(-3, 0, 8, 3, 0, 8.4, 2.4, 0.5, 'l');
    m.ell(0, 0, 8.6, 1.4, 1.4, 0.8, 'w');
  });
  m.sym(() => m.paintFront(0.6, 5.4, 'k', 0.6, 0.7));
  smile(m, 4);
  m.idle = (t) => ({ '*': { dz: 0.4 * Math.abs(sn(t, 2)), rz: 0.06 * sn(t) }, top: { rx: 0.1 * sn(t) } });
  m.attack = (t) => {
    const h = strike(t);
    return { '*': { rx: -TAU * h, dy: -7 * h, dz: 2 * Math.sin(Math.PI * h) } };
  };
});

// =====================================================================================
// Bugs

// ホタルビ: a firefly with a glowing tail, light rings around it.
const FIREFLY = model((m) => {
  m.scale = 1.25;
  m.part('bug', [0, 0, 9], () => {
    m.ell(0, 0, 9, 1.4, 2.2, 1.3, 'b');
    m.ell(0, 3, 8.6, 1.4, 1.8, 1.3, 'y');
    m.ell(0, -2.4, 9.4, 1.2, 1, 1, 'p');
    m.ell(0, -3.2, 9.4, 0.8, 0.8, 0.8, 'b');
    m.sym(() => m.rod(0.3, -3.6, 10, 1.2, -5.2, 12, 0.12, 'd'));
    m.pair('wing', [0.8, 0, 10], () => m.ell(2.4, 0.8, 10.4, 2.2, 1.2, 0.3, 'w'));
    m.pair('leg', [0.8, -0.6, 8], () => m.rod(0.8, -0.6, 8, 1.6, -0.8, 6.8, 0.15, 'd'));
  });
  m.part('glow', [0, 3, 8.6], () => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      m.ell(Math.cos(a) * 3, 3 + Math.sin(a) * 1, 8.6 + Math.sin(a) * 3, 0.3, 0.3, 0.3, 'y');
    }
  });
  m.sym(() => m.paintFront(0.3, 9.6, 'w', 0.4, 0.4));
  m.idle = (t) => ({ 'wing.R': { ry: 0.6 * sn(t, 8) }, 'wing.L': { ry: -0.6 * sn(t, 8) }, bug: { dz: 1 * sn(t) }, glow: { dz: 1 * sn(t), sx: 1 + 0.3 * sn(t, 2), sz: 1 + 0.3 * sn(t, 2) } });
  m.attack = (t) => {
    const h = strike(t);
    return { bug: { dy: -8 * h }, glow: { dy: -8 * h, sx: 1 + 1.5 * h, sz: 1 + 1.5 * h } };
  };
});

// ナナフシン: a stick insect: all thin twig-like body and legs, standing tall.
const STICKBUG = model((m) => {
  m.scale = 1.3;
  m.rod(0, 4, 9, 0, -2, 11, 0.6, 'b');
  m.rod(0, -2, 11, 0, -3.6, 15, 0.5, 'b');
  m.ell(0, -3.8, 15.6, 0.7, 0.8, 0.7, 'b');
  m.rod(0, 4, 9, 0, 8, 7, 0.4, 'b');
  m.sym(() => {
    m.rod(0.3, -4.4, 16, 1, -7, 18.4, 0.15, 'd');
    m.paintFront(0.3, 15.8, 'k', 0.4, 0.4);
  });
  m.pair('leg', [0.4, -1.4, 11], () => {
    m.rod(0.4, -1.4, 11, 3, -3.6, 9, 0.2, 'b');
    m.rod(3, -3.6, 9, 3.4, -4.6, 0.3, 0.2, 'b');
  });
  m.pair('mid', [0.4, 1.4, 10], () => {
    m.rod(0.4, 1.4, 10, 3.6, 1, 8.6, 0.2, 'b');
    m.rod(3.6, 1, 8.6, 4, 0.8, 0.3, 0.2, 'b');
  });
  m.pair('hind', [0.4, 4, 9], () => {
    m.rod(0.4, 4, 9, 3, 6, 7.6, 0.2, 'b');
    m.rod(3, 6, 7.6, 3.4, 7, 0.3, 0.2, 'b');
  });
  m.ell(0.6, 0.6, 10.4, 0.4, 0.8, 0.3, 'g');
  m.idle = (t) => ({ '*': { dy: 0.6 * sn(t, 1), rx: 0.04 * sn(t, 1) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'leg.R': { rx: 0.4 * w - 1.2 * h }, 'leg.L': { rx: 0.4 * w - 1.2 * h }, '*': { dy: -6 * h } };
  };
});

// ブンブカ: a mosquito with a long needle snout and a red blood-filled belly.
const MOSQUITO = model((m) => {
  m.scale = 1.3;
  m.part('bug', [0, 0, 10], () => {
    m.ell(0, 0, 10, 1.1, 1.4, 1.2, 'b');
    m.limb(0, 1.4, 9.6, 1, 0, 5, 8, 1.4, 'p');
    for (const y of [2.4, 3.4, 4.4]) m.tint(-2, y, 6, 2, y + 0.3, 11, 'b');
    m.ell(0, -1.6, 10.6, 0.9, 0.9, 0.9, 'b');
    m.rod(0, -2.4, 10.4, 0, -6.4, 8, 0.12, 'k');
    m.pair('wing', [0.6, 0.4, 11], () => m.ell(2.4, 1.6, 11.6, 2.4, 1, 0.2, 'w'));
    m.pair('leg', [0.6, 0, 9], () => {
      m.rod(0.6, -0.6, 9.4, 2.8, -2, 5, 0.12, 'd');
      m.rod(0.6, 0.4, 9.4, 3, 0.8, 4.6, 0.12, 'd');
      m.rod(0.6, 1, 9.4, 2.6, 3.6, 5.4, 0.12, 'd');
    });
  });
  m.sym(() => m.paintFront(0.3, 10.8, 'r', 0.5, 0.5));
  m.idle = (t) => ({ 'wing.R': { ry: 0.6 * sn(t, 10) }, 'wing.L': { ry: -0.6 * sn(t, 10) }, bug: { dz: 0.8 * sn(t, 1.5), dx: 0.4 * sn(t, 0.7) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'wing.R': { ry: 0.6 * sn(t, 12) }, 'wing.L': { ry: -0.6 * sn(t, 12) }, bug: { dy: 3 * w - 10 * h, rx: 0.4 * h } };
  };
});

// カイコマル: a plump white silkworm curled on a mulberry leaf, a cocoon beside it.
const SILKWORM = model((m) => {
  m.scale = 1.3;
  m.beam(-6, 0, 0.4, 6, 0, 0.6, 8, 0.4, 'g', 3);
  m.ell(4.6, 3, 2.4, 1.6, 2.4, 1.6, 'w');
  for (let i = 0; i < 6; i++) m.ell(-2 + Math.sin(i * 0.4) * 0.6, 3 - i * 1.2, 2 + Math.sin(i * 0.6) * 0.4 + (i > 3 ? (i - 3) * 1.2 : 0), 1.7, 1, 1.6, 'b');
  m.ell(-1.6, -4.4, 6, 1.6, 1.3, 1.5, 'b');
  for (let i = 0; i < 6; i++) m.tint(-4, 3.4 - i * 1.2, 0.6, 0, 3.5 - i * 1.2, 4, 'l');
  for (const x of [-2.6, -1.1]) m.paintFront(x, 6.4, 'k', 0.5, 0.5);
  m.idle = (t) => ({ '*': { sy: 1 + 0.04 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { sy: 1 - 0.2 * w + 0.2 * h, dy: -5 * h } };
  };
});

// アリジゴク: an antlion lurking in its sand pit, only the huge jaws and eyes showing.
const ANTLION = model((m) => {
  m.scale = 1.2;
  for (let i = 0; i < 5; i++) m.lathe(0, 0, [[i * 0.25, 8 - i * 1.2], [i * 0.25 + 0.25, 7.4 - i * 1.2]], i % 2 ? 'n' : 'l');
  m.part('bug', [0, 0, 2], () => {
    m.ell(0, 0.6, 3, 3, 3.4, 2, 'b');
    for (const z of [3.6, 4.4]) m.tint(-3, -1, z, 3, 4, z + 0.2, 'd');
    m.ell(0, -2.4, 3.8, 2, 1.6, 1.4, 'b');
    m.pair('jaw', [1, -3.6, 4], () => {
      m.limb(1, -3.6, 4, 0.5, 3, -6.6, 4.4, 0.35, 'd');
      m.limb(3, -6.6, 4.4, 0.35, 1.2, -8.2, 4.4, 0.2, 'd');
    });
  });
  m.sym(() => m.paintFront(1, 4.4, 'r', 0.7, 0.7));
  m.idle = (t) => ({ 'jaw.R': { rz: 0.2 * sn(t, 2) }, 'jaw.L': { rz: -0.2 * sn(t, 2) }, bug: { dz: 0.3 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'jaw.R': { rz: 0.6 * w - 0.6 * h }, 'jaw.L': { rz: -0.6 * w + 0.6 * h }, bug: { dy: -5 * h, dz: 2 * h } };
  };
});

export const NEW_MODELS_7: Record<string, Voxels> = {
  pudding: PUDDING,
  cubejelly: CUBEJELLY,
  balloon: BALLOON,
  tar: TAR,
  crystalslime: CRYSTALSLIME,
  kangaroo: KANGAROO,
  koala: KOALA,
  hippo: HIPPO,
  rhino: RHINO,
  ram: RAM,
  squirrel: SQUIRREL,
  skunk: SKUNK,
  toucan: TOUCAN,
  swan: SWAN,
  kiwi: KIWI,
  rooster: ROOSTER,
  vulture: VULTURE,
  dandelion: DANDELION,
  tulip: TULIP,
  pineapple: PINEAPPLE,
  chili: CHILI,
  bonsai: BONSAI,
  cabbage: CABBAGE,
  firefly: FIREFLY,
  stickbug: STICKBUG,
  mosquito: MOSQUITO,
  silkworm: SILKWORM,
  antlion: ANTLION,
};
