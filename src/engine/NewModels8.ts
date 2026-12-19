// Yet more models made for this game: water creatures, spirits, things, fiends and dragons.
// Same conventions as NewModels.ts (x right, front is -y, z up; units of 24 x 24 x 28).
import type { Voxels } from './Voxel';
import { TAU, sn, windUp, strike, model, walk, hopAttack } from './NewModels';

const quad = (t: number, k = 0.3): Record<string, { rx: number }> => {
  const s = sn(t, 2);
  return { 'leg.R': { rx: -k * s }, 'leg.L': { rx: k * s }, 'hind.R': { rx: k * s }, 'hind.L': { rx: -k * s } };
};

// =====================================================================================
// Water

// シンジュガイ: a big clam, its shell open, a shining pearl on its tongue and eyes on stalks.
const CLAM = model((m) => {
  m.hull(0, 0.6, [[0, 4.6, 3.6], [1.6, 5.6, 4.4], [3, 5, 4]], 'b', 2);
  for (let i = -3; i <= 3; i++) m.tint(i * 1.4 - 0.2, -5, 0, i * 1.4 + 0.2, 5, 3, 'd');
  m.part('lid', [0, 3.6, 3], () => {
    m.beam(0, 3.6, 3, 0, 1, 10.6, 10, 1.4, 'b', 0);
    for (let i = -3; i <= 3; i++) m.tint(i * 1.4 - 0.2, 0, 4, i * 1.4 + 0.2, 4, 11, 'd');
  });
  m.ell(0, 0, 3.2, 4, 3, 0.8, 'p');
  m.ell(0, -0.6, 4.6, 1.4, 1.4, 1.4, 'w');
  m.sym(() => {
    m.rod(1.8, -1.6, 3.4, 2.4, -2.4, 6.4, 0.3, 'p');
    m.ell(2.4, -2.6, 6.8, 0.6, 0.6, 0.6, 'w');
    m.ell(2.4, -3.1, 6.8, 0.3, 0.2, 0.3, 'k');
  });
  m.idle = (t) => ({ lid: { rx: 0.1 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { lid: { rx: -0.4 * w + 0.6 * h }, '*': { dy: -5 * h } };
  };
});

// ウパルパ: an axolotl with frilly gills and a wide smile.
const AXOLOTL = model((m) => {
  m.scale = 1.2;
  m.ell(0, 1, 3, 2.4, 4.4, 2, 'b');
  m.pair('leg', [2, -1.4, 2], () => m.limb(2, -1.4, 2, 0.5, 3.2, -2, 0.4, 0.4, 'b'));
  m.pair('hind', [2, 3, 2], () => m.limb(2, 3, 2, 0.5, 3.2, 3.6, 0.4, 0.4, 'b'));
  m.part('tail', [0, 5, 3], () => m.beam(0, 5, 3, 0, 10, 3.4, 0.6, 3, 'b', 1));
  m.part('head', [0, -3, 3.6], () => {
    m.ell(0, -4, 4, 3, 2.4, 2, 'b');
    m.sym(() => {
      for (const [dz, dx] of [[1.6, 0.6], [0.4, 1.2], [-0.8, 0.6]]) m.limb(2.6, -3.4, 4.6 + dz * 0.6, 0.4, 4.4 + dx, -3, 4.6 + dz * 1.4, 0.3, 'p');
    });
  });
  m.sym(() => m.paintFront(1.4, 4.6, 'k', 0.6, 0.6));
  m.paintFront(-1.2, 3.4, 'k', 2.4, 0.3);
  m.idle = (t) => ({ ...quad(t, 0.3), tail: { rz: 0.3 * sn(t) }, head: { rz: 0.1 * sn(t, 0.5) } });
  m.attack = hopAttack(5);
});

// エイマント: a manta ray gliding, great wing-fins, horn-like head fins, a long tail.
const MANTA = model((m) => {
  m.part('body', [0, 0, 8], () => {
    m.hull(0, 0, [[7.4, 1.6, 4], [8, 1.8, 4.4], [8.8, 1.2, 3.6]], 'b');
    m.pair('fin', [1.6, 0, 8], () => m.beam(1.6, -0.4, 8, 9, 2.4, 8.6, 4, 0.8, 'b', 3.4));
    m.ell(0, 0, 7.4, 1.6, 3.6, 0.5, 'w');
    m.sym(() => m.limb(1.2, -4, 8, 0.6, 1.6, -6.4, 8.6, 0.4, 'b'));
    m.rod(0, 4, 8, 0, 11, 7, 0.25, 'd');
  });
  m.sym(() => m.paintFront(1.4, 8.4, 'k', 0.6, 0.5));
  m.idle = (t) => ({ body: { dz: 1 * sn(t) }, 'fin.R': { ry: 0.3 * sn(t) }, 'fin.L': { ry: -0.3 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'fin.R': { ry: -0.6 * w + 0.6 * h }, 'fin.L': { ry: 0.6 * w - 0.6 * h }, body: { dy: -8 * h, dz: 3 * w } };
  };
});

// イッカクン: a narwhal leaping, a long spiral tusk.
const NARWHAL = model((m) => {
  m.ell(0, 0, 0.6, 8, 6, 0.6, 'i');
  m.hull(0, 0, [[2, 1.6, 1.6, -3], [5, 3, 3, -1.4], [9, 3.2, 3.2, 0], [12.4, 2.4, 2.6, 1]], 'b');
  for (const [x, y, z] of [[2, 0, 8], [-2, 1, 6], [2.4, 0.6, 4.6], [-1.6, -1.6, 10]]) m.ell(x, y, z, 0.5, 0.5, 0.4, 'd');
  m.pair('fin', [2.6, -0.6, 9], () => m.beam(2.6, -0.6, 9, 5, 0.6, 7.4, 1.6, 0.4, 'b', 1));
  m.part('tail', [0, 3, 2], () => m.sym(() => m.beam(0, 3, 2, 2.8, 4.6, 0.6, 2, 0.5, 'b', 1)));
  m.part('tusk', [0, -2.4, 12], () => {
    for (let i = 0; i < 10; i++) m.ell(0, -2.4 - i * 0.6, 12.6 + i * 0.9, 0.45 - i * 0.025, 0.45, 0.45 - i * 0.025, i % 2 ? 'w' : 'l');
  });
  m.sym(() => m.paintFront(1.4, 11, 'k', 0.5, 0.5));
  m.idle = (t) => ({ '*': { dz: 0.8 * sn(t), rx: 0.05 * sn(t, 1, 0.25) }, tail: { rz: 0.2 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { dy: 2 * w - 9 * h, rx: -0.2 * w + 0.4 * h } };
  };
});

// オウムガイン: a nautilus with a striped spiral shell and a fringe of tentacles.
const NAUTILUS = model((m) => {
  m.part('shell', [0, 1, 8], () => {
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU * 1.2;
      const r = 5.4 - i * 0.22;
      m.ell(0, 1 + Math.cos(a) * r * 0.9, 8 + Math.sin(a) * r, 2.6 - i * 0.08, 1.6, 1.6, i % 3 ? 'b' : 'p');
    }
  });
  m.ell(0, -3.6, 6, 2.6, 1.6, 2.4, 'l');
  for (let i = 0; i < 7; i++) {
    const a = (i / 6) * Math.PI;
    m.limb(Math.cos(a) * 1.6, -4.6, 4.6 - Math.sin(a) * 0.6, 0.35, Math.cos(a) * 2.6, -6.6, 1 + Math.sin(a), 0.2, 'l');
  }
  m.sym(() => m.paintFront(1.2, 6.8, 'k', 0.8, 0.8));
  m.idle = (t) => ({ '*': { dz: 0.8 * sn(t), rx: 0.06 * sn(t, 1, 0.3) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { shell: { rx: 0.3 * w }, '*': { dy: 3 * w - 9 * h } };
  };
});

// セイウチン: a walrus with long tusks and a bristly moustache, flopped on the ice.
const WALRUS = model((m) => {
  m.ell(0, 0, 0.5, 8, 7, 0.5, 'i');
  m.ell(0, 2.4, 4.4, 4.6, 5.6, 3.8, 'b');
  m.pair('fin', [4, -1, 3], () => m.ell(5.2, -1.6, 1.4, 2.2, 1.4, 0.7, 'd'));
  m.part('tail', [0, 7, 2], () => m.sym(() => m.ell(1.6, 8.4, 1.4, 1.6, 2, 0.6, 'd')));
  m.part('head', [0, -2, 7], () => {
    m.ell(0, -2.6, 8.6, 3.4, 3, 3, 'b');
    m.sym(() => m.ell(1.2, -5.2, 7.4, 1.4, 1, 1.2, 'l'));
    m.sym(() => m.limb(1, -5.6, 6.6, 0.5, 1.1, -6, 2.4, 0.4, 'w'));
    m.sym(() => {
      for (const dz of [0, 0.6]) m.rod(1.6, -6.2, 7.6 + dz, 3, -6.4, 7.2 + dz, 0.12, 'k');
    });
  });
  m.sym(() => m.paintFront(1.4, 9.6, 'k', 0.6, 0.6));
  m.idle = (t) => ({ head: { rx: -0.06 * sn(t), rz: 0.06 * sn(t, 0.5) }, 'fin.R': { rx: 0.2 * sn(t) }, 'fin.L': { rx: -0.2 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.5 * w + 0.6 * h }, '*': { dy: -6 * h, dz: 1.5 * h } };
  };
});

// サンゴヒメ: a branching coral with polyps, a small fish face in its middle.
const CORAL = model((m) => {
  m.ell(0, 0, 0.6, 5, 4, 0.8, 'n');
  const branch = (x0: number, z0: number, x1: number, z1: number, r: number): void => {
    m.limb(x0, 0, z0, r, x1, 0, z1, r * 0.7, 'b');
    m.ell(x1, 0, z1, r * 0.9, r * 0.9, r * 0.9, 'l');
  };
  branch(0, 0.6, 0, 9, 1.6);
  branch(0, 4, -4, 10, 1.1);
  branch(0, 5, 4.4, 12, 1.1);
  branch(-2, 7, -5.6, 14, 0.8);
  branch(0, 8, 1.6, 15, 0.9);
  branch(2.4, 9, 6, 15.4, 0.7);
  for (const [x, z] of [[-1.4, 5], [1.4, 7], [-3, 9], [3, 10]]) m.ell(x, -1.2, z, 0.4, 0.3, 0.4, 'w');
  m.sym(() => m.paintFront(0.6, 7, 'k', 0.6, 0.7));
  m.paintFront(-0.6, 5.6, 'k', 1.2, 0.3);
  m.idle = (t) => ({ '*': { rz: 0.04 * sn(t, 0.5), rx: 0.03 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { sx: 1 + 0.15 * w, sz: 1 + 0.1 * w, rx: 0.3 * h, dy: -3 * h } };
  };
});

// =====================================================================================
// Spirits

// バケゾウリ: an old straw sandal come to life: one big eye, a tongue, the thong for arms.
const SANDAL = model((m) => {
  m.scale = 1.5;
  m.part('sole', [0, 0, 1], () => {
    m.rbox(-2.6, -5, 0.6, 2.6, 5, 2, 1, 'b');
    for (let i = -4; i <= 4; i += 1.4) m.tint(-3, i, 1.6, 3, i + 0.3, 2.2, 'd');
    m.ell(0, -3.2, 3.6, 1.6, 0.6, 1.6, 'w');
    m.ell(0, -3.7, 3.6, 0.8, 0.3, 0.8, 'k');
    m.ell(0, -5.2, 1.6, 0.8, 0.6, 0.4, 'r');
    m.sym(() => m.limb(0.4, -3, 2.2, 0.35, 2.6, 1, 2.6, 0.35, 'p'));
  });
  m.pair('leg', [1.4, 2, 0.6], () => m.limb(1.4, 2, 0.8, 0.3, 1.6, 2, 0, 0.25, 'n'));
  m.idle = (t) => ({ sole: { dz: 0.8 * Math.max(0, sn(t, 2)), rx: 0.1 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { sole: { rx: -0.6 * w + 1 * h, dy: -7 * h, dz: 3 * h } };
  };
});

// メノショウジ: a paper screen door covered in blinking eyes.
const SHOJI = model((m) => {
  m.box(-6, -0.6, 0, 6, 0.6, 18, 'n');
  m.box(-5.4, -0.8, 0.6, 5.4, 0.8, 17.4, 'b');
  for (const x of [-2, 2]) m.box(x - 0.2, -1, 0.6, x + 0.2, 1, 17.4, 'n');
  for (const z of [4.6, 9, 13.4]) m.box(-5.4, -1, z - 0.2, 5.4, 1, z + 0.2, 'n');
  for (const [x, z] of [[-3.8, 2.6], [0, 6.8], [3.8, 11], [-3.8, 15.4], [0, 15.4], [3.8, 2.6], [-3.8, 11]]) {
    m.ell(x, -1, z, 1.1, 0.3, 0.8, 'w');
    m.ell(x, -1.2, z, 0.5, 0.3, 0.6, 'k');
  }
  m.pair('foot', [3, 0, 0], () => m.limb(3, 0, 0.4, 0.5, 3.4, -0.6, 0, 0.5, 'n'));
  m.idle = (t) => ({ '*': { rz: 0.04 * sn(t), dz: 0.3 * Math.abs(sn(t, 2)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { rx: -0.1 * w + 0.4 * h, dy: -4 * h } };
  };
});

// コダマ: small pale tree spirits, three of them with round heads and hollow faces, on a mossy root.
const KODAMA = model((m) => {
  m.ell(0, 0, 1, 7, 4, 1.2, 'g');
  m.limb(-6, 1, 1.4, 1, 6, 1.6, 1.2, 0.8, 'n');
  const one = (x: number, y: number, h: number, name: string): void => {
    m.part(name, [x, y, 1], () => {
      m.lathe(x, y, [[1.4, 1.2], [1.4 + h, 1], [2 + h, 0.8]], 'b');
      m.ell(x, y, 3 + h + 1.2, 1.9, 1.7, 2, 'b');
      m.ell(x - 0.7, y - 1.6, 4 + h + 1.4, 0.35, 0.2, 0.45, 'k');
      m.ell(x + 0.7, y - 1.6, 4 + h + 1.4, 0.35, 0.2, 0.45, 'k');
      m.ell(x, y - 1.6, 3.2 + h + 1.2, 0.35, 0.2, 0.5, 'k');
    });
  };
  one(0, -0.6, 3, 'a');
  one(-3.8, 0.6, 1.4, 'b');
  one(3.8, 0.4, 2, 'c');
  m.idle = (t) => ({ a: { rz: 0.4 * Math.sign(sn(t, 1)) * Math.min(1, Math.abs(sn(t, 1)) * 4) * 0.5 }, b: { rz: 0.3 * sn(t, 1, 0.3) }, c: { rz: -0.3 * sn(t, 1, 0.6) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { a: { rx: 0.5 * h, dy: -5 * h }, b: { rx: 0.5 * h, dy: -5 * h }, c: { rx: 0.5 * h, dy: -5 * h }, '*': { sz: 1 + 0.1 * w } };
  };
});

// イッタンモメン: a long strip of white cloth flying through the air, two slit eyes.
const CLOTH = model((m) => {
  m.part('cloth', [0, 0, 12], () => {
    for (let i = 0; i < 16; i++) {
      const u = i / 15;
      m.box(-2.6, 2 - i * 0.6 + 8 * u * u - 6, 4 + i * 1 + Math.sin(u * 6) * 1.6, 2.6, 2.6 - i * 0.6 + 8 * u * u - 6, 5.2 + i * 1 + Math.sin(u * 6) * 1.6, 'b');
    }
    for (let i = 0; i < 16; i++) {
      const u = i / 15;
      m.box(-2.6 + 0.3 * Math.sin(i), 4 + i * 0.6, 4 - u * 2 - Math.sin(u * 5) * 1.4, 2.6, 4.6 + i * 0.6, 5.2 - u * 2 - Math.sin(u * 5) * 1.4, 'b');
    }
  });
  m.idle = (t) => ({ cloth: { rx: 0.1 * sn(t), rz: 0.15 * sn(t, 0.5), dz: 1 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { cloth: { dy: 3 * w - 9 * h, rx: -0.2 * w + 0.4 * h } };
  };
});

// ワニュウドウ: a burning ox-cart wheel with a fierce face at its hub.
const FIREWHEEL = model((m) => {
  m.part('wheel', [0, 0, 9], () => {
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * TAU;
      m.ell(Math.cos(a) * 7, 0, 9 + Math.sin(a) * 7, 0.9, 0.9, 0.9, 'n');
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      m.rod(0, 0, 9, Math.cos(a) * 6.6, 0, 9 + Math.sin(a) * 6.6, 0.35, 'd');
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      m.limb(Math.cos(a) * 7.4, 0, 9 + Math.sin(a) * 7.4, 0.8, Math.cos(a + 0.4) * 9.6, 0.6, 9 + Math.sin(a + 0.4) * 9.6, 0.2, i % 2 ? 'r' : 'p');
    }
  });
  m.ell(0, -0.6, 9, 3.4, 2.4, 3.4, 'b');
  m.sym(() => m.paintFront(1, 10, 'y', 1.2, 0.8));
  m.sym(() => m.paintFront(1.4, 10, 'k', 0.5, 0.8));
  m.paintFront(-1.6, 7.4, 'k', 3.2, 0.8);
  m.sym(() => m.paintFront(0.6, 11.2, 'k', 1.8, 0.3));
  m.idle = (t) => ({ wheel: { ry: t * TAU }, '*': { dz: 0.3 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { wheel: { ry: t * TAU * 3 }, '*': { dy: 3 * w - 10 * h } };
  };
});

// =====================================================================================
// Things

// ハトドケイ: a cuckoo clock, a little bird springing out of its door.
const CUCKOO = model((m) => {
  m.box(-4, -2, 4, 4, 2, 13, 'b');
  m.beam(-5.4, 0, 13, 0, 0, 17, 4.6, 0.8, 'd');
  m.beam(5.4, 0, 13, 0, 0, 17, 4.6, 0.8, 'd');
  m.cyl(0, -2.2, 6.4, 6.6, 0, 'b');
  m.ell(0, -2.2, 8, 2.6, 0.3, 2.6, 'w');
  m.rod(0, -2.6, 8, 0, -2.6, 9.8, 0.2, 'k');
  m.rod(0, -2.6, 8, 1.4, -2.6, 8, 0.2, 'k');
  m.box(-1, -2.4, 11, 1, -2, 12.6, 'k');
  m.part('bird', [0, -2, 11.8], () => {
    m.rod(0, -2.4, 11.8, 0, -5, 11.8, 0.2, 'y');
    m.ell(0, -5.6, 12, 1, 1.2, 0.9, 'p');
    m.limb(0, -6.6, 12, 0.3, 0, -7.4, 11.8, 0.15, 'y');
  });
  m.part('weights', [0, 0, 4], () => {
    for (const x of [-1.6, 1.6]) {
      m.rod(x, 0, 4, x, 0, 0.8, 0.12, 'y');
      m.ell(x, 0, 1.4, 0.6, 0.6, 1, 'y');
    }
  });
  m.idle = (t) => ({ bird: { dy: -1.4 * Math.max(0, sn(t, 1)) }, weights: { rz: 0.1 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { bird: { dy: 2 * w - 6 * h }, '*': { rx: 0.2 * h, dy: -3 * h } };
  };
});

// ユキノタマ: a snow globe with a tiny house inside, snow swirling.
const SNOWGLOBE = model((m) => {
  m.lathe(0, 0, [[0, 4.4], [1.4, 4], [3, 3.4]], 'p');
  m.tint(-5, -5, 1, 5, 5, 1.6, 'y');
  m.part('glass', [0, 0, 3], () => {
    m.ell(0, 0, 9, 5.2, 5.2, 5.6, 'b');
    m.box(-1.4, -1.2, 3.4, 1.4, 1.2, 6, 'n');
    m.beam(-1.8, 0, 6, 1.8, 0, 6, 2.6, 0.3, 'r');
    m.cone(0, 0, 6, 8, 2, 'r');
    m.cone(3, 0.4, 3.4, 8, 1.2, 'g');
    m.ell(-2.6, -4.6, 11, 1, 0.4, 1.4, 'w');
  });
  m.part('snow', [0, 0, 9], () => {
    for (const [x, y, z] of [[-2, -4.6, 7], [2, -4.6, 9.6], [0, -5, 12], [-3.4, -3.4, 11], [3.4, -3.4, 6.6]]) m.ell(x, y, z, 0.35, 0.3, 0.35, 'w');
  });
  m.sym(() => m.paintFront(1.4, 1.4, 'k', 0.6, 0.6));
  m.idle = (t) => ({ snow: { rz: t * TAU * 0.5, dz: -0.6 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { glass: { rx: 0.3 * w - 0.3 * h }, snow: { rz: t * TAU * 3 }, '*': { dy: -4 * h } };
  };
});

// ヌイグルミ: a patched-up teddy bear, a button eye and stitches, sitting.
const TEDDY = model((m) => {
  m.ell(0, 0.6, 5, 3.6, 3.2, 4, 'b');
  m.ell(0, -2.2, 5, 2, 0.8, 2.4, 'l');
  m.pair('leg', [2.2, -1, 2], () => m.limb(2.2, -0.6, 2.2, 1.3, 2.8, -3, 1.6, 1.2, 'b'));
  m.pair('arm', [3, 0, 7], () => m.limb(3, 0, 7.4, 1, 4.6, -1.2, 4.6, 0.9, 'b'));
  m.part('head', [0, 0, 9], () => {
    m.ell(0, -0.2, 11.4, 3.2, 2.8, 2.8, 'b');
    m.sym(() => m.ell(2.6, 0.4, 13.8, 1.1, 0.6, 1.1, 'b'));
    m.ell(0, -2.8, 10.6, 1.2, 0.8, 0.9, 'l');
    m.ell(0, -3.5, 11, 0.4, 0.2, 0.3, 'k');
    m.ell(1.2, -2.6, 12, 0.7, 0.3, 0.7, 'p');
    m.ell(-1.2, -2.6, 12, 0.4, 0.2, 0.4, 'k');
  });
  for (const z of [3.6, 4.6, 5.6, 6.6]) m.paintFront(-0.2, z, 'k', 0.4, 0.15);
  m.ell(2.4, -2.4, 6.6, 1, 0.3, 0.9, 'q');
  m.idle = (t) => ({ head: { rz: 0.2 * sn(t, 0.5) }, 'arm.R': { rx: 0.15 * sn(t) }, 'arm.L': { rx: -0.15 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: 0.4 * w - 1.4 * h }, 'arm.L': { rx: 0.4 * w - 1.4 * h }, '*': { dy: -6 * h, dz: 2 * h } };
  };
});

// カナトコ: an iron anvil on a stump, a hammer for an arm, sparks flying.
const ANVIL = model((m) => {
  m.cyl(0, 0, 0, 4, 3.4, 'n');
  m.part('anvil', [0, 0, 4], () => {
    m.box(-2, -1.8, 4, 2, 1.8, 7, 'b');
    m.box(-4, -2.4, 7, 4, 2.4, 9.6, 'b');
    m.limb(-4, 0, 8.6, 1.2, -7.4, 0, 9, 0.3, 'b');
    m.tint(-4, -2.6, 9.2, 4, 2.6, 9.6, 'l');
  });
  m.part('hammer', [3, 0, 9.6], () => {
    m.rod(3, 0, 9.6, 5.4, 0, 14, 0.35, 'n');
    m.box(4, -1, 14, 7, 1, 15.6, 'd');
  });
  m.part('sparks', [0, 0, 10], () => {
    for (const [x, z] of [[-2, 12], [1, 13], [-3.6, 11], [2.6, 11.6]]) m.ell(x, -2.6, z, 0.3, 0.3, 0.3, 'y');
  });
  m.sym(() => m.paintFront(1, 8, 'y', 0.8, 0.6));
  m.idle = (t) => ({ hammer: { ry: -0.6 * Math.max(0, sn(t, 1)) }, sparks: { sx: Math.max(0, -sn(t, 1)), sz: Math.max(0, -sn(t, 1)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { hammer: { ry: -1.2 * w + 1.2 * h }, anvil: { dy: -3 * h }, sparks: { dy: -6 * h, sx: 1 + h, sz: 1 + h } };
  };
});

// ジシャクン: a big horseshoe magnet with a face, nails and bolts clinging to its tips.
const MAGNET = model((m) => {
  m.part('mag', [0, 0, 4], () => {
    for (let i = 0; i <= 14; i++) {
      const a = Math.PI + (i / 14) * Math.PI;
      m.ell(Math.cos(a) * 4, 0, 8 + Math.sin(a) * 4, 1.7, 1.7, 1.7, 'b');
    }
    m.sym(() => {
      m.cyl(4, 0, 8, 13, 1.7, 'b');
      m.cyl(4, 0, 13, 15, 1.7, 'w');
      m.rod(3, -0.6, 15.4, 5.6, -1, 17, 0.2, 't');
      m.rod(4.6, 0.6, 15.2, 3.4, 0.6, 17.4, 0.2, 't');
    });
    m.tint(-6, -2, 3, 0, 2, 15, 'p');
  });
  m.pair('leg', [1.6, 0, 3], () => m.limb(1.6, 0, 4, 0.5, 2, -0.4, 0.3, 0.5, 'd'));
  m.sym(() => m.paintFront(3.4, 10.4, 'w', 1.2, 1.2));
  m.sym(() => m.paintFront(3.8, 10.5, 'k', 0.6, 0.8));
  m.paintFront(-1, 4.6, 'k', 2, 0.4);
  m.idle = (t) => ({ ...walk(t, { leg: 0.4, lift: 0.5, bob: 0.3 }), mag: { rz: 0.06 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { mag: { rx: -0.3 * w + 0.8 * h, dy: -3 * h } };
  };
});

// コマワリ: a spinning top, painted rings, a face, spinning on its point.
const TOP = model((m) => {
  m.part('top', [0, 0, 0], () => {
    m.lathe(0, 0, [[0, 0.3], [2, 2.6], [5, 5], [6.6, 5], [7.6, 3], [8, 1]], 'b');
    m.tint(-6, -6, 3.4, 6, 6, 4.2, 'p');
    m.tint(-6, -6, 5.4, 6, 6, 6, 'y');
    m.cyl(0, 0, 8, 11, 0.7, 'n');
  });
  m.sym(() => m.paintFront(1.4, 6.6, 'k', 0.8, 0.6));
  m.idle = (t) => ({ top: { rz: t * TAU * 2, rx: 0.08 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { top: { rz: t * TAU * 6, rx: 0.3 * h }, '*': { dy: 3 * w - 9 * h } };
  };
});

// タコアゲ: a diamond kite with a painted face, its long ribboned tail fluttering.
const KITE = model((m) => {
  m.scale = 1.3;
  m.part('kite', [0, 0, 14], () => {
    for (let z = 8; z < 20; z += 0.5) {
      const hw = 5.2 * (1 - Math.abs(z + 0.25 - 14) / 6);
      m.box(-hw, -0.3, z, hw, 0.3, z + 0.5, 'b');
    }
    m.rod(0, -0.4, 8, 0, -0.4, 20, 0.2, 'n');
    m.rod(-5, -0.4, 14, 5, -0.4, 14, 0.2, 'n');
    m.paintFront(-2.2, 15, 'w', 1.4, 1.4);
    m.paintFront(0.8, 15, 'w', 1.4, 1.4);
    m.paintFront(-1.6, 15.4, 'k', 0.6, 0.8);
    m.paintFront(1.4, 15.4, 'k', 0.6, 0.8);
    m.paintFront(-1.6, 11.6, 'r', 3.2, 0.8);
  });
  m.part('tail', [0, 0, 8], () => {
    for (let i = 0; i < 8; i++) m.ell(Math.sin(i * 0.9) * 1.6, 0.4 + i * 0.3, 8 - i * 1, 0.5, 0.3, 0.5, i % 2 ? 'p' : 'q');
  });
  m.idle = (t) => ({ kite: { rz: 0.1 * sn(t, 0.5), ry: 0.1 * sn(t), dz: 0.6 * sn(t) }, tail: { rz: 0.3 * sn(t, 1.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { kite: { dy: -8 * h, rx: -0.2 * w + 0.5 * h }, tail: { dy: -8 * h } };
  };
});

// =====================================================================================
// Fiends

// ジンバ: a centaur archer, a horse's body and a warrior's chest, bow drawn.
const CENTAUR = model((m) => {
  m.ell(0, 2, 7.6, 2.8, 4.6, 2.6, 'b');
  m.pair('leg', [1.8, -1, 6], () => m.limb(1.8, -1, 6, 0.8, 1.9, -1.2, 0.4, 0.6, 'b'));
  m.pair('hind', [1.8, 5, 6], () => m.limb(1.8, 5, 6, 0.8, 1.9, 5.2, 0.4, 0.6, 'b'));
  m.part('tail', [0, 6.4, 8], () => m.limb(0, 6.4, 8, 0.8, 0, 8.6, 4, 0.5, 'd'));
  m.hull(0, -1.4, [[8, 2, 1.6], [12, 2.4, 1.6], [14, 2, 1.4]], 's');
  m.tint(-3, -4, 10, 3, 0, 12, 'p');
  m.part('arm.L', [-2.2, -1.4, 13], () => {
    m.limb(-2.2, -1.4, 13, 0.5, -3, -4.4, 13, 0.4, 's');
    for (let i = 0; i <= 8; i++) {
      const a = -0.9 + (i / 8) * 1.8;
      m.ell(-3 - Math.cos(a) * 0.6, -5 + Math.cos(a) * 0.2, 13 + Math.sin(a) * 4, 0.3, 0.3, 0.3, 'n');
    }
    m.rod(-3, -4.6, 9.4, -3, -4.6, 16.6, 0.08, 'w');
  });
  m.part('arm.R', [2.2, -1.4, 13], () => m.limb(2.2, -1.4, 13, 0.5, 0.4, -2.6, 13, 0.4, 's'));
  m.part('head', [0, -1.4, 14], () => {
    m.ell(0, -1.6, 15.6, 1.4, 1.4, 1.6, 's');
    m.ell(0, -0.8, 16.6, 1.6, 1.6, 1, 'd');
    m.limb(0, 0, 16.6, 0.6, 0, 2, 14, 0.4, 'd');
  });
  m.sym(() => m.paintFront(0.4, 15.8, 'k', 0.4, 0.4));
  m.idle = (t) => ({ ...quad(t, 0.2), tail: { rz: 0.3 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { dx: 1.6 * w * (1 - h) }, '*': { dy: -6 * h, rx: -0.1 * w } };
  };
});

// ハーピア: a bird-woman with feathered wing arms and taloned legs, hair wild.
const HARPY = model((m) => {
  m.pair('leg', [1, 0, 6], () => {
    m.limb(1, 0, 6, 0.8, 1.2, 0.6, 2.6, 0.6, 'b');
    m.limb(1.2, 0.6, 2.6, 0.4, 1.2, -0.4, 0.4, 0.3, 'y');
    for (const dx of [-0.6, 0, 0.6]) m.rod(1.2, -0.4, 0.4, 1.2 + dx, -1.6, 0.2, 0.15, 'k');
  });
  m.hull(0, 0, [[5, 2, 1.6], [9, 2.2, 1.6], [11, 1.8, 1.4]], 's');
  m.ell(0, 0.4, 6, 2.4, 2, 1.6, 'b');
  m.pair('wing', [2, 0, 10.4], () => {
    for (let i = 0; i < 5; i++) m.beam(2, 0, 10.4, 6.6 + i * 0.6, 1, 13 - i * 2, 1.4, 0.4, i % 2 ? 'b' : 'l', 1);
  });
  m.part('head', [0, 0, 11], () => {
    m.ell(0, -0.2, 12.6, 1.5, 1.5, 1.6, 's');
    for (let i = 0; i < 7; i++) {
      const a = -1.4 + (i / 6) * 2.8;
      m.limb(Math.sin(a) * 1, 0.6, 13.4, 0.6, Math.sin(a) * 3, 2.4, 14 + Math.cos(a) * 1.6, 0.3, 'p');
    }
  });
  m.sym(() => m.paintFront(0.4, 12.8, 'y', 0.6, 0.4));
  m.idle = (t) => ({ 'wing.R': { ry: 0.4 * sn(t, 1.5) }, 'wing.L': { ry: -0.4 * sn(t, 1.5) }, '*': { dz: 1.5 + 1 * sn(t, 1.5, 0.25) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'wing.R': { ry: 0.8 * w - 0.6 * h }, 'wing.L': { ry: -0.8 * w + 0.6 * h }, 'leg.R': { rx: -1.2 * h }, 'leg.L': { rx: -1.2 * h }, '*': { dy: -8 * h, dz: 1.5 + 3 * w } };
  };
});

// トンガリボウ: a little gnome with a tall pointed cap, long white beard and a lantern.
const GNOME = model((m) => {
  m.scale = 1.15;
  m.pair('leg', [1.2, 0, 2], () => {
    m.limb(1.2, 0, 2.6, 0.7, 1.3, 0, 0.8, 0.6, 'd');
    m.ell(1.3, -0.8, 0.5, 0.8, 1.4, 0.5, 'n');
  });
  m.lathe(0, 0, [[2, 2.6], [5, 2.4], [7, 2]], 'b');
  m.tint(-3, -3, 3.4, 3, 3, 4, 'n');
  m.ell(0, -0.6, 8.4, 2, 1.8, 1.8, 's');
  m.ell(0, -1.8, 8.2, 0.7, 0.6, 0.6, 'r');
  m.hull(0, -1.2, [[3.6, 0.6, 0.4], [5.6, 1.8, 1, -0.6], [7.8, 1.8, 1, -0.4]], 'w');
  m.part('cap', [0, 0, 9.4], () => {
    m.cone(0, 0, 9.4, 17, 2.4, 'p');
    m.ell(0.8, 0.6, 16.6, 0.6, 0.6, 0.6, 'y');
  });
  m.part('arm.R', [2.2, 0, 6], () => {
    m.limb(2.2, 0, 6, 0.5, 3.4, -1.4, 4.6, 0.4, 'b');
    m.rod(3.4, -1.4, 4.6, 3.4, -1.4, 3.4, 0.12, 'k');
    m.box(2.8, -2, 1.6, 4, -0.8, 3.4, 'y');
    m.box(2.6, -2.2, 3.2, 4.2, -0.6, 3.6, 'k');
  });
  m.sym(() => m.paintFront(0.5, 9, 'k', 0.4, 0.4));
  m.idle = (t) => ({ ...walk(t, { leg: 0.4, lift: 0.5, bob: 0.3 }), cap: { rz: 0.06 * sn(t), rx: 0.08 * sn(t, 2) }, 'arm.R': { rx: 0.15 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: 0.5 * w - 1.6 * h }, '*': { dy: -6 * h } };
  };
});

// カイゾクオウ: a pirate captain with a tricorn hat, eye patch, peg leg and cutlass.
const PIRATE = model((m) => {
  m.part('leg.R', [1.4, 0, 6], () => m.limb(1.4, 0, 6, 1, 1.6, 0, 0.6, 0.8, 'd'));
  m.part('leg.L', [-1.4, 0, 6], () => {
    m.limb(-1.4, 0, 6, 1, -1.5, 0, 3.6, 0.8, 'd');
    m.rod(-1.5, 0, 3.6, -1.6, 0, 0, 0.4, 'n');
  });
  m.hull(0, 0, [[5, 2.8, 2], [9, 3.2, 2.2], [12, 2.8, 2]], 'b');
  m.tint(-3.6, -3, 6.6, 3.6, 3, 7.2, 'y');
  m.tint(-1, -3, 8, 1, 0, 12, 'w');
  m.part('arm.L', [-3, 0, 11], () => m.limb(-3, 0, 11, 0.8, -3.8, -1.4, 8, 0.7, 'b'));
  m.part('arm.R', [3, 0, 11], () => {
    m.limb(3, 0, 11, 0.8, 3.8, -1.4, 8, 0.7, 'b');
    m.ell(3.8, -1.6, 7.8, 0.6, 0.6, 0.6, 'y');
    m.beam(3.8, -1.8, 8, 4.4, -5.6, 12, 0.8, 0.3, 't', 0.5);
  });
  m.part('head', [0, 0, 12], () => {
    m.ell(0, -0.4, 13.6, 1.9, 1.8, 1.9, 's');
    m.hull(0, -0.6, [[12.6, 2.4, 1.8], [13.6, 1.8, 1.4]], 'r', 2);
    m.cyl(0, -0.2, 15, 15.6, 3, 'k');
    m.hull(0, -0.2, [[15.4, 2.6, 2], [17, 1.6, 1.2]], 'k', 3);
    m.paintFront(-1, 16, 'w', 0.8, 0.6);
  });
  m.paintFront(0.4, 14, 'k', 0.6, 0.6);
  m.paintFront(-1.2, 14, 'k', 0.9, 0.9);
  m.idle = (t) => ({ ...walk(t, { leg: 0.2, lift: 0.4, arm: 0.1, bob: 0.4 }), '*': { rz: 0.06 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: -1.2 * w + 1.8 * h }, '*': { dy: -6 * h } };
  };
});

// アヤツリ: a wooden marionette dangling from crossed sticks held by an unseen hand.
const MARIONETTE = model((m) => {
  m.part('bar', [0, 0, 23], () => {
    m.beam(-5, 0, 23, 5, 0, 23, 0.6, 0.6, 'n');
    m.beam(0, -3, 23.2, 0, 3, 23.2, 0.6, 0.6, 'n');
  });
  for (const [x, z] of [[-4.6, 13], [4.6, 13], [0, 16]]) m.rod(x * 0.9, 0, 22.6, x, -0.4, z, 0.08, 'w');
  m.part('doll', [0, 0, 14], () => {
    m.ell(0, 0, 13.4, 1.8, 1.4, 1.8, 'b');
    m.tint(-2, -2, 13.6, 2, 2, 14.2, 'p');
    m.box(-1.6, -1, 8.6, 1.6, 1, 12.4, 'p');
    m.ell(0, 0, 12.6, 0.4, 0.4, 0.4, 'b');
    m.ell(0, 0, 8.2, 1.4, 1, 0.6, 'b');
    m.pair('arm', [1.8, 0, 12], () => {
      m.limb(1.8, 0, 12, 0.35, 3.6, -0.4, 10.6, 0.3, 'b');
      m.limb(3.6, -0.4, 10.6, 0.3, 4.6, -0.4, 12.8, 0.3, 'b');
    });
    m.pair('leg', [0.8, 0, 8], () => {
      m.limb(0.8, 0, 8, 0.4, 1.2, 0, 4.6, 0.35, 'b');
      m.limb(1.2, 0, 4.6, 0.35, 1.2, -0.6, 1.6, 0.3, 'b');
    });
  });
  m.sym(() => m.paintFront(0.4, 13.8, 'k', 0.6, 0.4));
  m.paintFront(-0.8, 12.6, 'r', 1.6, 0.3);
  m.idle = (t) => ({ bar: { rz: 0.1 * sn(t), ry: 0.1 * sn(t, 2) }, doll: { rz: 0.08 * sn(t, 1, 0.2), dz: 0.4 * Math.abs(sn(t, 2)) }, 'leg.R': { rx: 0.4 * sn(t, 2) }, 'leg.L': { rx: -0.4 * sn(t, 2) }, 'arm.R': { ry: 0.3 * sn(t, 2) }, 'arm.L': { ry: -0.3 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { bar: { ry: 0.4 * w - 0.6 * h }, doll: { dy: -5 * h, rx: 0.4 * h }, 'arm.R': { rx: -1.4 * h }, 'arm.L': { rx: -1.4 * h } };
  };
});

// カミナリオニ: a thunder oni with a ring of drums on his back, beating them with sticks.
const THUNDERONI = model((m) => {
  m.part('drums', [0, 3, 13], () => {
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI * 0.05 + (i / 8) * Math.PI * 0.9;
      m.rod(Math.cos(a) * 6, 3, 10 + Math.sin(a) * 6, Math.cos(a + 0.35) * 6, 3, 10 + Math.sin(a + 0.35) * 6, 0.3, 'y');
    }
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * 0.08 + (i / 5) * Math.PI * 0.84;
      m.ell(Math.cos(a) * 6, 3, 10 + Math.sin(a) * 6, 1.4, 0.9, 1.4, 'p');
      m.ell(Math.cos(a) * 6, 2.2, 10 + Math.sin(a) * 6, 0.9, 0.2, 0.9, 'w');
    }
  });
  m.pair('leg', [1.8, 0, 5], () => m.limb(1.8, 0, 5, 1.3, 2.2, -0.2, 0.6, 1, 'b'));
  m.hull(0, 0, [[4, 3, 2.2], [7, 3.4, 2.4], [11, 3.6, 2.6], [12.6, 3, 2.2]], 'b');
  m.tint(-4, -3, 4, 4, 3, 6, 'y');
  for (const x of [-2.4, 0, 2.4]) m.tint(x - 0.3, -3, 4, x + 0.3, 3, 6, 'k');
  m.pair('arm', [3.4, 0, 11], () => {
    m.limb(3.4, 0, 11, 1, 5, -1.6, 13.6, 0.8, 'b');
    m.rod(5, -1.8, 13.8, 3.8, -2.4, 17, 0.3, 'n');
    m.ell(3.8, -2.4, 17.2, 0.6, 0.6, 0.6, 'w');
  });
  m.part('head', [0, 0, 12.6], () => {
    m.ell(0, -0.4, 14.6, 2.6, 2.4, 2.4, 'b');
    m.sym(() => m.cone(1.4, 0, 16.4, 19, 0.6, 'y'));
    for (let i = 0; i < 7; i++) {
      const a = -1.2 + (i / 6) * 2.4;
      m.ell(Math.sin(a) * 2.4, 0.6, 16 + Math.cos(a) * 0.6, 0.9, 1, 0.9, 'k');
    }
    m.sym(() => m.cone(0.9, -2.6, 13, 14, 0.3, 'w'));
  });
  m.sym(() => m.paintFront(0.6, 15, 'y', 1, 0.6));
  m.sym(() => m.paintFront(0.9, 15, 'k', 0.4, 0.6));
  m.paintFront(-1.2, 13, 'k', 2.4, 0.6);
  m.idle = (t) => ({ 'arm.R': { rx: -0.4 * Math.max(0, sn(t, 2)) }, 'arm.L': { rx: -0.4 * Math.max(0, sn(t, 2, 0.5)) }, drums: { rz: 0.03 * sn(t) }, '*': { dz: 0.3 * Math.abs(sn(t, 2)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: 0.6 * w - 1 * h }, 'arm.L': { rx: 0.6 * w - 1 * h }, drums: { sx: 1 + 0.1 * h, sz: 1 + 0.1 * h }, '*': { dy: -4 * h } };
  };
});

// =====================================================================================
// Dragons

// プテラン: a pterosaur gliding on wide skin wings, a long crested head.
const PTERA = model((m) => {
  m.part('body', [0, 0, 10], () => {
    m.ell(0, 1, 10, 1.6, 2.8, 1.6, 'b');
    m.pair('wing', [1.2, 0, 11], () => {
      m.beam(1.2, -0.4, 11, 10, 1.6, 12.4, 3.6, 0.4, 'p', 3.2);
      m.limb(1.2, -0.4, 11, 0.4, 10, 0, 12.6, 0.2, 'b');
    });
    m.pair('leg', [0.8, 2.6, 9], () => m.limb(0.8, 2.6, 9, 0.3, 1.4, 4.6, 7.4, 0.25, 'b'));
    m.limb(0, -1.4, 10.6, 0.8, 0, -2.6, 12, 0.6, 'b');
    m.ell(0, -3.4, 12.4, 1.1, 1.4, 1, 'b');
    m.limb(0, -4.4, 12.2, 0.6, 0, -8, 11.4, 0.2, 'l');
    m.limb(0, -2.6, 12.8, 0.4, 0, 0.6, 14.6, 0.2, 'p');
  });
  m.sym(() => m.paintFront(0.6, 12.6, 'y', 0.5, 0.4));
  m.idle = (t) => ({ body: { dz: 1 * sn(t) }, 'wing.R': { ry: 0.25 * sn(t) }, 'wing.L': { ry: -0.25 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'wing.R': { ry: 0.6 * w - 0.5 * h }, 'wing.L': { ry: -0.6 * w + 0.5 * h }, body: { dy: -9 * h, dz: 2 * w - 3 * h, rx: 0.3 * h } };
  };
});

// クビナガリュウ: a long-necked sea dragon rising from the waves, four flippers.
const PLESIO = model((m) => {
  m.ell(0, 0, 0.8, 9, 7, 0.8, 'i');
  m.ell(0, 2.4, 3, 3.6, 5, 2.4, 'b');
  m.pair('fin', [3, 0, 3], () => m.beam(3, 0, 3, 6.6, -1.6, 1.6, 1.6, 0.5, 'b', 1));
  m.pair('hfin', [3, 5, 3], () => m.beam(3, 5, 3, 6, 6.6, 1.6, 1.4, 0.5, 'b', 1));
  m.part('neck', [0, -1.4, 4], () => {
    const pts: Array<[number, number, number]> = [[0, -1.4, 4], [0, -3.4, 8], [0, -4, 12], [0, -3, 16], [0, -4, 18.6]];
    for (let i = 0; i < pts.length - 1; i++) m.limb(...pts[i], 1.6 - i * 0.2, ...pts[i + 1], 1.4 - i * 0.2, 'b');
    m.ell(0, -5.2, 18.8, 1.4, 2, 1.1, 'b');
    m.hull(0, -2.6, [[5, 1, 0.6, -1], [14, 1, 0.6, 0.6]], 'l');
  });
  m.sym(() => m.paintFront(0.7, 19.2, 'k', 0.5, 0.5));
  m.idle = (t) => ({ neck: { rx: 0.06 * sn(t), rz: 0.1 * sn(t, 0.5) }, 'fin.R': { ry: 0.2 * sn(t, 2) }, 'fin.L': { ry: -0.2 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { neck: { rx: -0.3 * w + 0.6 * h }, '*': { dy: -4 * h } };
  };
});

// カメレオン: a chameleon dragon on a branch, curled tail, turret eyes, long tongue.
const CHAMELEON = model((m) => {
  m.scale = 1.2;
  m.beam(-7, 0.4, 3, 7, 0.4, 3.4, 1, 1, 'n');
  m.hull(0, 0.6, [[4, 1.6, 3, 0.4], [7, 2, 3.6], [9.6, 1.4, 2.4, -0.4]], 'b');
  for (let i = 0; i < 5; i++) m.cone(0, -1 + i * 1.2, 9.4 - Math.abs(i - 1.6) * 0.4, 10.6 - Math.abs(i - 1.6) * 0.4, 0.4, 'p');
  m.pair('leg', [1.4, -1.4, 5], () => m.limb(1.4, -1.4, 5, 0.5, 1.6, -1.8, 3.6, 0.4, 'b'));
  m.pair('hind', [1.4, 3, 5], () => m.limb(1.4, 3, 5, 0.5, 1.6, 3.6, 3.6, 0.4, 'b'));
  m.part('tail', [0, 4, 6], () => {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU * 0.9;
      const r = 2.2 - i * 0.12;
      m.ell(0, 5.6 + Math.sin(a) * r, 4.4 + Math.cos(a) * r, 0.7 - i * 0.03, 0.7, 0.7, 'b');
    }
  });
  m.part('head', [0, -2.6, 7], () => {
    m.hull(0, -4, [[5.6, 1.4, 1.6], [7.6, 1.6, 2], [9.4, 0.6, 1.4, 0.6]], 'b');
    m.sym(() => {
      m.ell(1.6, -4.6, 7.6, 1, 1, 1, 'l');
      m.ell(2.2, -4.8, 7.6, 0.4, 0.4, 0.4, 'k');
    });
  });
  m.part('tongue', [0, -5.6, 6.4], () => {
    m.rod(0, -5.6, 6.4, 0, -9, 6, 0.2, 'r');
    m.ell(0, -9.4, 6, 0.6, 0.6, 0.6, 'r');
  });
  m.idle = (t) => ({ head: { rz: 0.1 * sn(t, 0.5) }, tail: { rx: 0.06 * sn(t) }, tongue: { sy: 0.2 + 0.2 * Math.max(0, sn(t, 0.5)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { tongue: { sy: 0.2 + 2 * h }, head: { rx: -0.2 * w + 0.2 * h } };
  };
});

// ハリュウ: a crystal dragon, its back and tail covered in gem shards.
const CRYSTALDRAGON = model((m) => {
  m.ell(0, 1.4, 7, 3.4, 5.4, 3.2, 'b');
  for (const [x, y, z, h] of [[0, -1, 9.6, 4], [0, 1.6, 9.6, 5], [0, 4, 9, 4], [-2.4, 0.4, 8.6, 3], [2.4, 0.4, 8.6, 3], [-2.2, 3, 8.4, 2.6], [2.2, 3, 8.4, 2.6]]) {
    m.cone(x, y, z, z + h, 1, 'p');
    m.tint(x - 1, y - 1.2, z, x, y, z + h, 'w');
  }
  m.pair('leg', [2.6, -1.6, 5], () => m.limb(2.6, -1.6, 5, 1.2, 2.8, -2, 0.6, 1, 'b'));
  m.pair('hind', [2.6, 4.6, 5], () => m.limb(2.6, 4.6, 5, 1.3, 2.8, 5, 0.6, 1, 'b'));
  m.part('tail', [0, 6, 6], () => {
    m.limb(0, 6, 6, 1.2, 0, 10.6, 3, 0.5, 'b');
    m.cone(0, 10.4, 3.4, 6.6, 0.8, 'p');
  });
  m.part('head', [0, -3.6, 8], () => {
    m.limb(0, -3.2, 8, 1.4, 0, -5, 11, 1.1, 'b');
    m.ell(0, -6.4, 11.6, 1.8, 2.6, 1.6, 'b');
    m.sym(() => m.cone(1, -5.4, 12.8, 15.6, 0.6, 'p'));
  });
  m.sym(() => m.paintFront(1, 12, 'i', 0.8, 0.6));
  m.idle = (t) => ({ ...quad(t, 0.15), head: { rx: 0.06 * sn(t) }, tail: { rz: 0.25 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.3 * w + 0.5 * h }, '*': { dy: -6 * h, sx: 1 + 0.05 * w, sz: 1 + 0.05 * w } };
  };
});

// ホカケリュウ: a sail-backed dragon with a long crocodile snout.
const SPINO = model((m) => {
  m.ell(0, 1.4, 7, 3, 5.6, 3, 'b');
  m.hull(0, 1.4, [[9, 0.4, 4.6], [13, 0.4, 4, 0.6], [15.6, 0.3, 2.2, 1]], 'p');
  for (const y of [-1.4, 0.4, 2.2, 4]) m.rod(0, y, 9, 0, y + 0.2, 14.6 - Math.abs(y - 1) * 0.6, 0.25, 'd');
  m.pair('leg', [2.2, 4, 6], () => {
    m.limb(2.2, 4, 6, 1.4, 2.4, 4.8, 2.6, 0.9, 'b');
    m.limb(2.4, 4.8, 2.6, 0.8, 2.4, 3.6, 0.4, 0.6, 'b');
  });
  m.pair('arm', [2.2, -2.4, 6.6], () => m.limb(2.2, -2.4, 6.6, 0.6, 2.6, -3.6, 3.6, 0.4, 'b'));
  m.part('tail', [0, 6.6, 6.6], () => m.limb(0, 6.6, 6.6, 1.6, 0, 12, 3.6, 0.5, 'b'));
  m.part('head', [0, -3.4, 8], () => {
    m.limb(0, -3.4, 8, 1.4, 0, -5, 10.4, 1.1, 'b');
    m.hull(0, -8, [[9.4, 0.9, 3.6, 0.6], [10.6, 1.1, 3.6, 0.4], [11.6, 0.9, 2.6, 0]], 'b');
    m.tint(-1.2, -11.6, 9.6, 1.2, -6, 10, 'w');
  });
  m.sym(() => m.paintFront(0.8, 11.2, 'y', 0.5, 0.4));
  m.idle = (t) => ({ ...walk(t, { leg: 0.2, lift: 0.5, arm: 0.2, bob: 0.4 }), tail: { rz: 0.25 * sn(t) }, head: { rx: 0.06 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.3 * w + 0.6 * h, dy: -3 * h }, '*': { dy: -5 * h } };
  };
});

// カザンリュウ: a dragon whose back is a smoking volcano, lava running down its sides.
const VOLCANODRAGON = model((m) => {
  m.scale = 1.1;
  m.ell(0, 2, 6, 5.4, 7, 4.4, 'b');
  m.lathe(0, 2, [[8, 5], [12, 3.4], [15, 2]], 'd');
  m.cyl(0, 2, 14.6, 15.2, 1.6, 'r');
  for (const [x, y] of [[-2, 0.6], [2.4, 1.6], [0.6, 4.4]]) m.limb(x * 0.4, 2 + (y - 2) * 0.4, 14.6, 0.5, x * 1.6, y, 8.4, 0.5, 'r');
  m.part('smoke', [0, 2, 16], () => {
    for (const [x, z, r] of [[0, 16.6, 1.4], [-1, 18.6, 1.8], [0.4, 21, 2.2]]) m.ell(x, 2, z, r, r, r, 'k');
  });
  m.pair('leg', [3.6, -2.6, 4], () => m.limb(3.6, -2.6, 4, 1.8, 3.8, -3, 0.8, 1.5, 'b'));
  m.pair('hind', [3.6, 6.4, 4], () => m.limb(3.6, 6.4, 4, 1.9, 3.8, 6.8, 0.8, 1.5, 'b'));
  m.part('tail', [0, 8.6, 5], () => m.limb(0, 8.6, 5, 1.8, 0, 13, 2, 0.6, 'b'));
  m.part('head', [0, -5, 6], () => {
    m.limb(0, -4.4, 6, 2, 0, -6.6, 7.4, 1.6, 'b');
    m.ell(0, -8.4, 7.6, 2.4, 3, 2, 'b');
    m.sym(() => m.cone(1.4, -7.4, 9, 12, 0.7, 'd'));
    m.tint(-2.4, -11.6, 6.4, 2.4, -8, 7, 'r');
  });
  m.sym(() => m.paintFront(1.2, 8.4, 'y', 0.8, 0.6));
  m.idle = (t) => ({ ...quad(t, 0.12), smoke: { dz: 1.4 * (t % 1), sx: 1 + 0.3 * (t % 1), sz: 1 + 0.3 * (t % 1) }, head: { rx: 0.05 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.3 * w + 0.5 * h }, smoke: { sx: 1 + 1.5 * h, sz: 1 + 1.5 * h }, '*': { dy: -4 * h, rx: 0.05 * w } };
  };
});

export const NEW_MODELS_8: Record<string, Voxels> = {
  clam: CLAM,
  axolotl: AXOLOTL,
  manta: MANTA,
  narwhal: NARWHAL,
  nautilus: NAUTILUS,
  walrus: WALRUS,
  coral: CORAL,
  sandal: SANDAL,
  shoji: SHOJI,
  kodama: KODAMA,
  cloth: CLOTH,
  firewheel: FIREWHEEL,
  cuckoo: CUCKOO,
  snowglobe: SNOWGLOBE,
  teddy: TEDDY,
  anvil: ANVIL,
  magnet: MAGNET,
  top: TOP,
  kite: KITE,
  centaur: CENTAUR,
  harpy: HARPY,
  gnome: GNOME,
  pirate: PIRATE,
  marionette: MARIONETTE,
  thunderoni: THUNDERONI,
  ptera: PTERA,
  plesio: PLESIO,
  chameleon: CHAMELEON,
  crystaldragon: CRYSTALDRAGON,
  spino: SPINO,
  volcanodragon: VOLCANODRAGON,
};
