// Still more models made for this game: slimes, beasts, flyers, plants and bugs.
// Same conventions as NewModels.ts (x right, front is -y, z up; units of 24 x 24 x 28).
import type { Voxels } from './Voxel';
import { TAU, sn, hump, windUp, strike, model, eyes, walk, hopAttack, pose2 } from './NewModels';

const quad = (t: number, k = 0.3): Record<string, { rx: number }> => {
  const s = sn(t, 2);
  return { 'leg.R': { rx: -k * s }, 'leg.L': { rx: k * s }, 'hind.R': { rx: k * s }, 'hind.L': { rx: -k * s } };
};

// =====================================================================================
// Slimes

// ツブツブ: a cluster of clear jelly balls, each with a dark seed in it; the big one has the face.
const SPAWN = model((m) => {
  for (const [x, y, z, r] of [[-4.6, 1, 2.4, 2.4], [4.4, 1.6, 2.2, 2.2], [-2.4, 3.6, 5.6, 2], [2.8, 3.4, 6, 2.1], [0, 4, 9.4, 1.8], [-5, -1.4, 6.6, 1.6]]) {
    m.ell(x, y, z, r, r, r, 'b');
    m.ell(x + r * 0.2, y - r * 0.3, z, r * 0.35, r * 0.35, r * 0.35, 'o');
  }
  m.part('main', [0, -1, 1], () => m.ell(0, -1, 4.4, 4, 3.6, 4, 'l'));
  eyes(m, 4.8, 1.2);
  m.paintFront(-0.6, 3, 'k', 1.2, 0.5);
  m.idle = (t) => ({ main: { sz: 1 + 0.06 * sn(t), sx: 1 - 0.04 * sn(t) }, '*': { dz: 0.2 * Math.abs(sn(t, 2)) } });
  m.attack = hopAttack(6);
});

// バネスラ: a slime stretched over a coiled spring, bouncing.
const SPRING = model((m) => {
  m.part('coil', [0, 0, 0], () => {
    for (let i = 0; i < 28; i++) {
      const a = (i / 7) * TAU;
      m.ell(Math.cos(a) * 2.6, Math.sin(a) * 2.6, 0.6 + i * 0.26, 0.5, 0.5, 0.5, 't');
    }
  });
  m.part('top', [0, 0, 8], () => {
    m.ell(0, 0, 10.4, 4.6, 4.2, 3.6, 'b');
    m.ell(-1.6, -2.6, 12, 1, 0.6, 0.8, 'w');
  });
  m.ell(0, 0, 0.5, 3.4, 3.4, 0.5, 'd');
  eyes(m, 10.6, 1.4);
  m.paintFront(-1, 8.8, 'k', 2, 0.5);
  m.idle = (t) => {
    const b = Math.abs(sn(t, 1));
    return { coil: { sz: 0.8 + 0.3 * b }, top: { dz: -1.8 + 2.4 * b } };
  };
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { coil: { sz: 1 - 0.4 * w + 0.4 * h }, top: { dz: -3 * w + 3 * h, dy: -7 * h }, '*': { dy: -2 * h } };
  };
});

// トロミツ: a honey slime oozing out of a chunk of honeycomb, drips hanging.
const HONEY = model((m) => {
  m.part('comb', [0, 2, 4], () => {
    m.rbox(-4, 1.4, 0, 4, 5.4, 9, 0.6, 'y');
    for (const [x, z] of [[-2.4, 2], [0, 3.4], [2.4, 2], [-2.4, 5.6], [0, 7], [2.4, 5.6]]) m.ell(x, 1.2, z, 0.9, 0.5, 0.9, 'n');
  });
  m.ell(0, -1.6, 3, 5, 3.6, 3, 'b');
  m.ell(0, -1, 6.4, 3.4, 3, 2.6, 'b');
  for (const x of [-3.6, 1.6, 4]) m.ell(x, -4.4, 1.2, 0.6, 0.6, 1.2, 'l');
  m.ell(-1.6, -4, 7.4, 0.8, 0.4, 0.6, 'w');
  eyes(m, 5, 1.2);
  m.paintFront(-0.8, 3.2, 'k', 1.6, 0.5);
  m.idle = (t) => ({ '*': { sz: 1 + 0.04 * sn(t), sx: 1 - 0.03 * sn(t) }, comb: { rz: 0.05 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { sy: 1 + 0.3 * h, dy: -6 * h, sz: 1 - 0.15 * w } };
  };
});

// メダマゼリ: a floating jelly covered all over in eyes.
const MANYEYES = model((m) => {
  m.part('body', [0, 0, 9], () => {
    m.ell(0, 0, 9, 5.4, 5, 5, 'b');
    for (const [x, z, r] of [[0, 9.4, 1.8], [-3.2, 11.6, 1.1], [3.4, 11, 1.2], [-3.6, 7, 1], [3.2, 6.6, 1.1], [0, 13.2, 0.9], [0, 5.6, 0.8]]) {
      m.ell(x, -4.4 + Math.abs(x) * 0.3, z, r, 0.8, r, 'w');
      m.ell(x, -5 + Math.abs(x) * 0.3, z, r * 0.5, 0.5, r * 0.55, 'k');
    }
    for (const x of [-3, -1, 1, 3]) m.limb(x, 0, 5, 0.6, x * 1.3, 0.4, 0.6, 0.3, 'd');
  });
  m.idle = (t) => ({ body: { dz: 1 * sn(t), rz: 0.1 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { body: { dy: -7 * h, sx: 1 + 0.15 * w, sz: 1 + 0.15 * w } };
  };
});

// ホシクズ: a five-pointed star of jelly, glittering.
const STARSLIME = model((m) => {
  m.scale = 1.1;
  m.part('star', [0, 0, 8], () => {
    m.ell(0, 0, 8, 3, 2, 3, 'b');
    for (let i = 0; i < 5; i++) {
      const a = TAU / 4 + (i / 5) * TAU;
      m.limb(0, 0, 8, 2.2, Math.cos(a) * 6.4, 0, 8 + Math.sin(a) * 6.4, 0.6, 'b');
    }
    m.ell(-1, -1.8, 9.6, 0.7, 0.4, 0.7, 'w');
  });
  m.part('glit', [0, 0, 8], () => {
    for (const [x, z] of [[-6, 14], [6.6, 12], [5, 2], [-6.4, 3]]) {
      m.ell(x, -1, z, 0.3, 0.3, 1, 'w');
      m.ell(x, -1, z, 1, 0.3, 0.3, 'w');
    }
  });
  eyes(m, 8.2, 0.8);
  m.paintFront(-0.6, 6.6, 'k', 1.2, 0.5);
  m.idle = (t) => ({ star: { ry: 0.15 * sn(t), dz: 0.6 * sn(t, 1, 0.25) }, glit: { sx: 1 + 0.1 * sn(t, 2), sz: 1 + 0.1 * sn(t, 2) } });
  m.attack = (t) => {
    const h = strike(t);
    return { star: { ry: TAU * h, dy: -7 * h }, glit: { dy: -7 * h } };
  };
});

// =====================================================================================
// Beasts

// モグラン: a mole popping out of a dirt mound, big digging claws and a pink nose.
const MOLE = model((m) => {
  m.ell(0, 0, 1.4, 6.4, 6, 2, 'n');
  for (const [x, y] of [[-4, -3], [4.4, -2.4], [3, 3.6], [-3.6, 3]]) m.ell(x, y, 2.6, 1, 1, 0.8, 'n');
  m.part('body', [0, 0, 2], () => {
    m.ell(0, 0, 6, 3.6, 3.4, 4.4, 'b');
    m.ell(0, -3.4, 7, 1.2, 1.2, 1, 'p');
    m.pair('claw', [3, -1.6, 5], () => {
      m.ell(3.8, -2.2, 5, 1.6, 1, 1.4, 'l');
      for (const dz of [-0.8, 0, 0.8]) m.limb(4.8, -2.6, 5 + dz, 0.3, 6, -3.2, 5 + dz * 1.2, 0.2, 'w');
    });
  });
  m.sym(() => m.paintFront(0.6, 8.2, 'k', 0.6, 0.4));
  m.idle = (t) => ({ body: { dz: 0.8 * Math.max(0, sn(t)), rz: 0.1 * sn(t, 0.5) }, 'claw.R': { rx: 0.3 * sn(t, 2) }, 'claw.L': { rx: -0.3 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { body: { dz: -3 * w + 3 * h, dy: -5 * h }, 'claw.R': { rx: -1 * h }, 'claw.L': { rx: -1 * h } };
  };
});

// ナマケ: a sloth hanging from a branch by its long claws, smiling.
const SLOTH = model((m) => {
  m.part('branch', [0, 0, 20], () => {
    m.beam(-9, 0, 20, 9, 0, 20.6, 1.6, 1.6, 'n');
    m.ell(5, -0.6, 21.6, 1.4, 1, 0.6, 'g');
  });
  m.pair('arm', [2.4, 0, 14], () => {
    m.limb(2.4, 0, 14, 0.9, 3.4, 0, 19.6, 0.7, 'b');
    m.limb(3.4, 0, 19.6, 0.3, 3.4, -0.6, 21.6, 0.2, 'w');
  });
  m.ell(0, 0, 12, 3.4, 3, 4, 'b');
  m.pair('leg', [2, 0, 9], () => m.limb(2, 0, 9, 0.8, 3.6, -0.6, 5.6, 0.6, 'b'));
  m.part('head', [0, -1, 15], () => {
    m.ell(0, -1.6, 15.4, 2.6, 2.2, 2.2, 'b');
    m.ell(0, -3.4, 15.2, 1.8, 0.6, 1.4, 'l');
  });
  m.sym(() => m.paintFront(0.6, 15.6, 'o', 1.2, 0.6));
  m.paintFront(-0.8, 14.4, 'k', 1.6, 0.4);
  m.idle = (t) => ({ '*': { rz: 0.06 * sn(t, 0.5) }, head: { rz: 0.15 * sn(t, 0.5) }, 'leg.R': { rx: 0.2 * sn(t, 0.5) }, 'leg.L': { rx: -0.2 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'leg.R': { rx: 0.6 * w - 1.4 * h }, 'leg.L': { rx: 0.6 * w - 1.4 * h }, head: { rx: 0.3 * h } };
  };
});

// ゾウマル: a round elephant with a raised trunk and big ears.
const ELEPHANT = model((m) => {
  m.ell(0, 1.4, 8, 5.6, 6.6, 5, 'b');
  m.pair('leg', [3.2, -2.4, 4], () => m.cyl(3.2, -2.4, 0, 5, 1.8, 'b'));
  m.pair('hind', [3.2, 5, 4], () => m.cyl(3.2, 5, 0, 5, 1.8, 'b'));
  m.part('tail', [0, 8, 8], () => m.limb(0, 8, 8, 0.4, 0, 9, 5, 0.3, 'd'));
  m.part('head', [0, -4, 10], () => {
    m.ell(0, -5, 11, 3.8, 3.2, 3.6, 'b');
    m.part('trunk', [0, -7.6, 9.6], () => {
      m.limb(0, -7.6, 9.6, 1.3, 0, -9.4, 6, 1, 'b');
      m.limb(0, -9.4, 6, 1, 0, -10.6, 8.6, 0.8, 'b');
    });
    m.sym(() => m.limb(2.6, -7.4, 8.6, 0.5, 3.4, -9.4, 9.4, 0.35, 'w'));
  });
  m.pair('ear', [3.6, -4.6, 12], () => m.ell(5.4, -3.4, 11.6, 2.6, 0.6, 3.4, 'd'));
  m.sym(() => m.paintFront(2, 12.4, 'k', 0.8, 0.8));
  m.idle = (t) => ({ ...quad(t, 0.15), 'ear.R': { rz: 0.15 * sn(t, 2) }, 'ear.L': { rz: -0.15 * sn(t, 2) }, trunk: { rx: 0.15 * sn(t) }, tail: { rz: 0.4 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { trunk: { rx: -0.6 * w + 0.9 * h }, 'leg.R': { rx: -0.8 * w }, 'leg.L': { rx: -0.8 * w }, '*': { rx: -0.15 * w + 0.15 * h, dy: -6 * h } };
  };
});

// キリンボ: a young giraffe, long neck and legs, spotted, little horns.
const GIRAFFE = model((m) => {
  m.ell(0, 1.6, 9, 2.8, 4.4, 2.6, 'b');
  m.pair('leg', [1.8, -1.4, 8], () => m.limb(1.8, -1.4, 8, 0.8, 1.9, -1.6, 0.6, 0.6, 'b'));
  m.pair('hind', [1.8, 4.6, 8], () => m.limb(1.8, 4.6, 8, 0.8, 1.9, 4.8, 0.6, 0.6, 'b'));
  m.part('tail', [0, 5.8, 9.6], () => m.limb(0, 5.8, 9.6, 0.3, 0, 7, 6.6, 0.25, 'o'));
  m.part('neck', [0, -1.6, 10], () => {
    m.limb(0, -1.6, 10, 1.4, 0, -3.4, 18.4, 1, 'b');
    m.beam(0, -1, 11, 0, -2.6, 18.6, 0.6, 0.6, 'o');
    m.ell(0, -4.4, 19.6, 1.6, 2.6, 1.5, 'b');
    m.ell(0, -6.6, 19.2, 1.1, 0.8, 0.9, 'l');
    m.sym(() => {
      m.rod(0.7, -3.6, 20.8, 0.9, -3.4, 22.4, 0.3, 'o');
      m.ell(1.8, -3.4, 20.6, 0.8, 0.4, 0.5, 'b');
    });
  });
  for (const [x, y, z] of [[2.4, -1, 10], [2.2, 2, 11], [2.4, 4.4, 9.4], [-2.4, 0.6, 10.6], [-2.3, 3.4, 9.6], [1.6, -2.6, 13], [-1.4, -3, 15.4]]) m.ell(x, y, z, 0.6, 1, 0.7, 'd');
  m.sym(() => m.paintFront(0.6, 19.8, 'k', 0.6, 0.6));
  m.idle = (t) => ({ ...quad(t, 0.15), neck: { rx: 0.06 * sn(t), rz: 0.06 * sn(t, 0.5) }, tail: { rz: 0.4 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { neck: { rx: -0.3 * w + 0.6 * h }, '*': { dy: -5 * h } };
  };
});

// ラクダン: a camel with two humps and a tassled blanket.
const CAMEL = model((m) => {
  m.ell(0, 1.4, 9, 3.2, 5.4, 2.8, 'b');
  m.ell(0, -0.6, 12, 2, 1.8, 2.2, 'b');
  m.ell(0, 3.6, 12, 2, 1.8, 2.2, 'b');
  m.box(-3.4, 0.4, 7.4, 3.4, 2.6, 10.6, 'p');
  m.sym(() => m.ell(3.4, 1.4, 7, 0.4, 0.4, 0.6, 'y'));
  m.pair('leg', [2, -2.2, 8], () => m.limb(2, -2.2, 8, 0.9, 2, -2.4, 0.6, 0.6, 'b'));
  m.pair('hind', [2, 5, 8], () => m.limb(2, 5, 8, 0.9, 2, 5, 0.6, 0.6, 'b'));
  m.part('head', [0, -3, 10], () => {
    m.limb(0, -3.4, 10, 1.2, 0, -5.6, 13.6, 0.9, 'b');
    m.ell(0, -6.6, 14.2, 1.4, 2.4, 1.3, 'b');
    m.ell(0, -8.6, 13.8, 1.1, 0.8, 0.9, 'l');
    m.sym(() => m.ell(1, -5.4, 15.4, 0.5, 0.3, 0.6, 'b'));
  });
  m.sym(() => m.paintFront(0.6, 14.6, 'k', 0.6, 0.5));
  m.idle = (t) => ({ ...quad(t, 0.2), head: { rx: 0.08 * sn(t), dy: -0.3 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.3 * w + 0.5 * h }, 'leg.R': { rx: -1 * h }, 'leg.L': { rx: -1 * h }, '*': { dy: -6 * h, rx: 0.1 * w - 0.1 * h } };
  };
});

// シシオウ: a lion sitting proud, a great mane around its face.
const LION = model((m) => {
  m.ell(0, 2.4, 6, 3.6, 5, 4, 'b');
  m.pair('leg', [2.2, -1.4, 7], () => m.limb(2.2, -1.4, 7, 1.3, 2.3, -2.6, 0.8, 1.1, 'b'));
  m.pair('hind', [3, 4, 3], () => m.ell(3.2, 3.4, 2.6, 1.8, 3.2, 2.4, 'b'));
  m.part('tail', [0, 6.6, 4], () => {
    m.limb(0, 6.6, 4, 0.5, 0, 9.6, 3, 0.4, 'b');
    m.ell(0, 10, 3.6, 0.9, 0.9, 1.2, 'd');
  });
  m.part('head', [0, -1, 11], () => {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      m.ell(Math.cos(a) * 3.4, 0, 13.4 + Math.sin(a) * 3.4, 2, 2.2, 2, i % 2 ? 'd' : 'o');
    }
    m.ell(0, -1.6, 13.4, 2.8, 2.6, 2.6, 'b');
    m.ell(0, -4, 12.6, 1.6, 1.2, 1.2, 'l');
    m.ell(0, -5, 13.2, 0.5, 0.4, 0.4, 'k');
    m.sym(() => m.ell(2.2, -1, 16, 0.8, 0.5, 0.8, 'b'));
  });
  m.sym(() => m.paintFront(0.6, 14, 'y', 1, 0.6));
  m.sym(() => m.paintFront(0.9, 14, 'k', 0.4, 0.6));
  m.idle = (t) => ({ head: { rz: 0.06 * sn(t, 0.5), dz: 0.2 * sn(t) }, tail: { rz: 0.4 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.4 * w + 0.5 * h, sx: 1 + 0.1 * w, sz: 1 + 0.1 * w }, 'leg.R': { rx: -1.2 * h }, 'leg.L': { rx: -1.2 * h }, '*': { dy: -8 * h, dz: 3 * h } };
  };
});

// =====================================================================================
// Flyers

// カラスケ: a cheeky crow on the ground, head cocked.
const CROW = model((m) => {
  m.scale = 1.35;
  m.ell(0, 1, 6.6, 2.8, 4, 3, 'b');
  m.part('tail', [0, 4.4, 6], () => m.beam(0, 4.4, 6, 0, 8, 3.6, 2.4, 0.5, 'd', 0.6));
  m.pair('wing', [2.4, 1, 8], () => m.ell(2.8, 1.8, 6.6, 0.8, 3.4, 2.2, 'd'));
  m.pair('leg', [1, 0, 3.6], () => {
    m.rod(1, 0, 3.6, 1.2, -0.4, 0.4, 0.3, 'k');
    m.rod(1.2, -0.4, 0.3, 1.2, -1.8, 0.2, 0.25, 'k');
  });
  m.part('head', [0, -2, 9], () => {
    m.ell(0, -2.4, 10, 2.2, 2.2, 2, 'b');
    m.limb(0, -4.2, 10, 0.7, 0, -6.6, 9.6, 0.3, 'o');
  });
  m.sym(() => m.paintFront(0.6, 10.4, 'w', 0.8, 0.8));
  m.sym(() => m.paintFront(0.8, 10.5, 'k', 0.4, 0.5));
  m.idle = (t) => ({ head: { rz: 0.3 * Math.sign(sn(t, 0.5)) * Math.min(1, Math.abs(sn(t, 0.5)) * 3) }, tail: { rx: 0.1 * sn(t, 2) }, '*': { dz: 0.5 * Math.max(0, sn(t, 2)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'wing.R': { ry: -1 * w }, 'wing.L': { ry: 1 * w }, head: { rx: 0.5 * h }, '*': { dy: -7 * h, dz: 3 * w } };
  };
});

// オウムン: a bright parrot perched on a ring.
const PARROT = model((m) => {
  m.part('ring', [0, 0, 14], () => {
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU;
      m.ell(Math.cos(a) * 4.4, 0, 10 + Math.sin(a) * 4.4 - 4.4 + 4.4, 0.4, 0.4, 0.4, 'y');
    }
    m.rod(0, 0, 14.4, 0, 0, 20, 0.3, 'n');
  });
  m.ell(0, 0.4, 9.6, 2.4, 2.4, 3.2, 'b');
  m.ell(0, -1.4, 8.6, 1.6, 1, 2, 'y');
  m.pair('wing', [2, 0.6, 10.6], () => m.ell(2.4, 1.2, 9, 0.7, 2.2, 3, 'g'));
  m.part('tail', [0, 2, 7], () => {
    m.beam(0, 2, 7, 0, 3.4, 1, 1.6, 0.4, 'p', 0.6);
    m.beam(0.6, 2, 7, 1, 3, 2, 1, 0.4, 'q', 0.6);
  });
  m.part('head', [0, 0, 12], () => {
    m.ell(0, -0.4, 13.4, 2, 2, 1.9, 'b');
    m.limb(0, -2.2, 13.4, 0.8, 0, -3, 11.8, 0.5, 'w');
    m.cone(0, 0.8, 14.6, 17, 0.8, 'b');
  });
  m.sym(() => m.paintFront(0.6, 13.6, 'w', 0.8, 0.8));
  m.sym(() => m.paintFront(0.8, 13.7, 'k', 0.4, 0.5));
  m.idle = (t) => ({ ring: { rz: 0.1 * sn(t, 0.5) }, head: { rz: 0.2 * sn(t, 0.5), rx: 0.1 * sn(t, 2) }, '*': { rz: 0.06 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'wing.R': { ry: -1 * w - 0.5 * h }, 'wing.L': { ry: 1 * w + 0.5 * h }, head: { rx: 0.5 * h }, '*': { dy: -6 * h, dz: 2 * w } };
  };
});

// ハチドリン: a tiny hummingbird hovering at a flower, wings a blur.
const HUMMINGBIRD = model((m) => {
  m.scale = 1.3;
  m.part('flower', [3, -4, 0], () => {
    m.rod(3, -4, 0, 3, -4, 10, 0.3, 'g');
    m.ell(3, -4.6, 10.4, 1.4, 0.6, 1.4, 'p');
    m.ell(3, -4.8, 10.4, 0.6, 0.4, 0.6, 'y');
  });
  m.ell(-1, 1, 11, 1.6, 2.4, 1.6, 'b');
  m.ell(-1, -0.2, 10.4, 1.1, 1.2, 1.1, 'w');
  m.ell(-1, -1.4, 12.4, 1.3, 1.3, 1.2, 'b');
  m.limb(-1, -2.6, 12.4, 0.3, 1.2, -5.4, 11.6, 0.15, 'k');
  m.part('tail', [-1, 3, 11], () => m.beam(-1, 3, 11, -1, 5.4, 9.6, 1.2, 0.3, 'd', 0.5));
  m.pair('wing', [0.6, 1, 12], () => m.ell(3.4, 1.6, 13.4, 3, 0.9, 0.5, 'l'));
  m.sym(() => m.paintFront(-0.4, 12.6, 'k', 0.4, 0.5));
  m.idle = (t) => ({ 'wing.R': { ry: 0.8 * sn(t, 10) }, 'wing.L': { ry: -0.8 * sn(t, 10) }, '*': { dz: 0.6 * sn(t), dx: 0.3 * sn(t, 0.5) }, flower: { dz: -0.6 * sn(t), dx: -0.3 * sn(t, 0.5), rz: 0.05 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'wing.R': { ry: 0.8 * sn(t, 12) }, 'wing.L': { ry: -0.8 * sn(t, 12) }, '*': { dy: 3 * w - 10 * h, dz: 2 * w }, flower: { dy: -3 * w + 10 * h, dz: -2 * w } };
  };
});

// クジャクン: a peacock with its great eyed tail fanned out behind.
const PEACOCK = model((m) => {
  m.part('fan', [0, 3, 4], () => {
    for (let i = 0; i < 11; i++) {
      const a = Math.PI * 0.08 + (i / 10) * Math.PI * 0.84;
      const x = Math.cos(a) * 9;
      const z = 3 + Math.sin(a) * 10;
      m.limb(0, 3, 4, 0.4, x, 4, z, 0.4, 'd');
      m.ell(x, 4, z, 1.6, 0.4, 2, 'g');
      m.ell(x, 3.8, z, 0.8, 0.4, 1, 'p');
      m.ell(x, 3.7, z, 0.4, 0.3, 0.5, 'k');
    }
  });
  m.ell(0, 0.6, 6.6, 2.4, 3, 3, 'b');
  m.pair('leg', [1, 0, 3.6], () => m.rod(1, 0, 3.6, 1.2, -0.4, 0.4, 0.3, 'y'));
  m.part('head', [0, -1.6, 9], () => {
    m.limb(0, -1.6, 8.6, 1, 0, -2.4, 12.6, 0.7, 'b');
    m.ell(0, -2.8, 13.4, 1.2, 1.4, 1.2, 'b');
    m.cone(0, -3.6, 13.6, 14, 0.4, 'y');
    m.limb(0, -4, 13.2, 0.3, 0, -5, 13, 0.2, 'y');
    for (const x of [-0.6, 0, 0.6]) m.rod(0, -2.6, 14.4, x, -2.6, 16.4, 0.15, 'b');
  });
  m.sym(() => m.paintFront(0.4, 13.6, 'w', 0.6, 0.4));
  m.idle = (t) => ({ fan: { rx: 0.05 * sn(t), sx: 1 + 0.03 * sn(t, 2) }, head: { rz: 0.15 * sn(t, 0.5), dy: -0.3 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { fan: { sx: 1 + 0.2 * w, sz: 1 + 0.15 * w, rx: 0.3 * h }, head: { rx: 0.5 * h }, '*': { dy: -6 * h } };
  };
});

// ダチョーン: an ostrich, a fluffy round body on long strong legs.
const OSTRICH = model((m) => {
  m.pair('leg', [1.6, 0, 10], () => {
    m.limb(1.6, 0, 10, 1, 1.8, 1, 5, 0.6, 'p');
    m.limb(1.8, 1, 5, 0.6, 1.8, -0.4, 0.8, 0.4, 'p');
    m.ell(1.8, -1.2, 0.4, 0.7, 1.4, 0.4, 'p');
  });
  m.ell(0, 1.2, 11.6, 4, 4.8, 3.4, 'b');
  m.part('tail', [0, 5, 12], () => {
    for (const x of [-1.6, 0, 1.6]) m.ell(x, 6, 13, 1.2, 1.4, 1.6, 'w');
  });
  m.pair('wing', [3.6, 1, 12], () => m.ell(4.2, 1.6, 11.6, 0.8, 3, 2.2, 'w'));
  m.part('head', [0, -2, 13], () => {
    m.limb(0, -2.4, 13, 0.8, 0, -3.6, 21, 0.6, 'p');
    m.ell(0, -4, 21.6, 1.4, 1.8, 1.3, 'p');
    m.limb(0, -5.6, 21.4, 0.5, 0, -6.8, 21, 0.3, 'y');
  });
  m.sym(() => m.paintFront(0.4, 21.8, 'k', 0.6, 0.6));
  m.idle = (t) => pose2(walk(t, { leg: 0.3, lift: 0.8, bob: 0.4 }), { head: { rx: 0.1 * sn(t, 2), dy: -0.6 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'leg.R': { rx: 0.6 * w - 1.4 * h }, head: { rx: -0.3 * w + 0.3 * h }, '*': { dy: -6 * h, dz: 2 * w } };
  };
});

// テンバ: a winged horse rearing up, feathered wings raised.
const PEGASUS = model((m) => {
  m.ell(0, 1.6, 9.4, 3, 5.4, 3, 'b');
  m.pair('leg', [2, -2, 9], () => {
    m.limb(2, -2, 9, 0.9, 2.2, -4.4, 6, 0.7, 'b');
    m.ell(2.2, -4.8, 5.4, 0.7, 0.7, 0.6, 'y');
  });
  m.pair('hind', [2, 5, 8.6], () => {
    m.limb(2, 5, 8.6, 1.1, 2.2, 5.4, 0.8, 0.7, 'b');
    m.ell(2.2, 5.2, 0.5, 0.8, 0.9, 0.5, 'y');
  });
  m.part('tail', [0, 6.8, 10], () => m.limb(0, 6.8, 10, 1, 0, 10, 6, 0.6, 'p'));
  m.part('head', [0, -2.4, 11], () => {
    m.limb(0, -2.4, 11, 1.5, 0, -4, 15.4, 1.1, 'b');
    m.ell(0, -5.4, 16, 1.3, 2.4, 1.4, 'b');
    m.ell(0, -7.2, 15.6, 1, 1, 1, 'l');
    for (let i = 0; i < 5; i++) m.ell(0, -2.4 + i * 0.6, 16.6 - i * 1.2, 0.6, 1, 1, 'p');
    m.sym(() => m.cone(0.8, -4.6, 17, 18.6, 0.4, 'b'));
  });
  m.pair('wing', [2.6, 0.6, 11.6], () => {
    for (let i = 0; i < 5; i++) m.beam(2.6, 0.6, 11.6, 5 + i * 1.3, 1.6 + i * 0.4, 20 - i * 1.6, 1.8, 0.5, 'w', 1.2);
  });
  m.sym(() => m.paintFront(0.6, 16.4, 'k', 0.6, 0.6));
  m.idle = (t) => ({ 'wing.R': { ry: 0.3 * sn(t) }, 'wing.L': { ry: -0.3 * sn(t) }, 'leg.R': { rx: 0.4 * sn(t, 1) }, 'leg.L': { rx: -0.4 * sn(t, 1) }, tail: { rz: 0.3 * sn(t) }, '*': { dz: 1 + 0.8 * sn(t, 1, 0.25) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'wing.R': { ry: 0.8 * w - 0.6 * h }, 'wing.L': { ry: -0.8 * w + 0.6 * h }, 'leg.R': { rx: 0.8 * w - 1.2 * h }, 'leg.L': { rx: 0.8 * w - 1.2 * h }, '*': { dy: -8 * h, dz: 1 + 3 * w, rx: -0.2 * w + 0.2 * h } };
  };
});

// =====================================================================================
// Plants

// クローバ: a four-leaf clover sprite with a face in the middle.
const CLOVER = model((m) => {
  m.scale = 1.3;
  m.rod(0, 0, 0, 0, 0, 7, 0.5, 'd');
  m.pair('leaf', [0.4, 0, 5], () => {
    m.ell(1, 0, 3.6, 1.6, 0.6, 1, 'g');
  });
  m.part('head', [0, 0, 7], () => {
    for (let i = 0; i < 4; i++) {
      const a = TAU / 8 + (i / 4) * TAU;
      m.ell(Math.cos(a) * 3, -0.4, 10 + Math.sin(a) * 3, 2.4, 0.6, 2.4, 'b');
      m.ell(Math.cos(a) * 3.6, -0.8, 10 + Math.sin(a) * 3.6, 0.6, 0.3, 0.6, 'l');
    }
    m.ell(0, -0.6, 10, 2, 0.9, 2, 'l');
  });
  m.sym(() => m.paintFront(0.4, 10.2, 'k', 0.6, 0.8));
  m.paintFront(-0.5, 9, 'q', 1, 0.4);
  m.idle = (t) => ({ head: { ry: 0.2 * sn(t), rz: 0.1 * sn(t, 0.5) }, '*': { dz: 0.3 * Math.abs(sn(t, 2)) } });
  m.attack = (t) => {
    const h = strike(t);
    return { head: { ry: TAU * h, dy: -6 * h }, '*': { dy: -2 * h } };
  };
});

// マツボックリ: a pinecone on stubby legs, scale on scale.
const PINECONE = model((m) => {
  m.scale = 1.15;
  m.pair('leg', [1.2, 0, 2], () => m.limb(1.2, 0, 2, 0.5, 1.4, -0.4, 0.4, 0.5, 'd'));
  for (let k = 0; k < 7; k++) {
    const z = 2 + k * 1.5;
    const r = 3.6 - Math.abs(k - 2.4) * 0.6;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + k * 0.4;
      m.ell(Math.cos(a) * r, Math.sin(a) * r, z, 1.3, 1.3, 1, k % 2 ? 'b' : 'd');
      m.limb(Math.cos(a) * r, Math.sin(a) * r, z, 0.6, Math.cos(a) * (r + 1.8), Math.sin(a) * (r + 1.8), z + 0.8, 0.3, 'l');
    }
    m.ell(0, 0, z, r, r, 1, 'd');
  }
  m.cone(0, 0, 12.4, 14, 0.8, 'g');
  m.sym(() => m.paintFront(0.6, 7, 'w', 1, 1));
  m.sym(() => m.paintFront(0.9, 7.1, 'k', 0.5, 0.6));
  m.idle = (t) => ({ ...walk(t, { leg: 0.4, lift: 0.6, bob: 0.3 }), '*': { rz: 0.1 * sn(t) } });
  m.attack = hopAttack(6);
});

// ウツボカズラ: a pitcher plant: a tall jug with a lid, sweet nectar inside, a face on its belly.
const PITCHER = model((m) => {
  m.ell(0, 0, 0.6, 4, 4, 0.6, 'g');
  m.lathe(0, 0, [[0.6, 2.4], [3, 4.4], [7, 4], [10, 3], [12, 3.4], [12.6, 3.6]], 'b');
  m.cyl(0, 0, 11.4, 12.6, 3, 'p');
  m.tint(-5, -5, 11.8, 5, 5, 12.6, 'l');
  m.part('lid', [0, 2.6, 13], () => m.beam(0, 2.6, 13, 0, 0, 18, 5, 0.5, 'd'));
  m.pair('leaf', [3, 0, 2], () => m.beam(3, 0, 2, 7, -0.6, 4, 2.2, 0.4, 'g', 1.4));
  m.sym(() => m.paintFront(0.8, 6.6, 'k', 1, 1));
  m.paintFront(-1.2, 4.4, 'o', 2.4, 0.6);
  m.idle = (t) => ({ lid: { rx: 0.15 * sn(t) }, '*': { rz: 0.05 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { lid: { rx: -0.8 * w + 0.4 * h }, '*': { rx: 0.3 * h, dy: -5 * h } };
  };
});

// ヤシノミ: a small palm tree that walks on its roots, coconuts for eyes... and to throw.
const PALM = model((m) => {
  m.pair('root', [1.2, 0, 1], () => m.limb(1.2, 0, 1.4, 0.6, 2.6, -0.4, 0.2, 0.4, 'n'));
  for (let i = 0; i < 6; i++) m.ell(i * 0.3, 0, 2 + i * 2, 1.4 - i * 0.05, 1.4, 1.2, i % 2 ? 'n' : 'd');
  m.part('crown', [1.6, 0, 13], () => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      m.beam(1.6, 0, 13.4, 1.6 + Math.cos(a) * 6.6, Math.sin(a) * 5, 11, 2, 0.4, 'g', 2.4);
    }
    for (const [x, y] of [[0.6, -1], [2.6, -1], [1.6, 0.6]]) m.ell(x, y, 12.2, 1.1, 1.1, 1.1, 'o');
  });
  m.sym(() => m.paintFront(0.4, 7, 'w', 0.8, 0.8));
  m.sym(() => m.paintFront(0.6, 7.1, 'k', 0.4, 0.5));
  m.idle = (t) => ({ ...walk(t, { leg: 0.3, lift: 0.5, bob: 0.2 }), crown: { rz: 0.1 * sn(t), rx: 0.06 * sn(t, 1, 0.3) }, 'root.R': { rx: 0.3 * sn(t) }, 'root.L': { rx: -0.3 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { crown: { rx: 0.4 * w - 0.6 * h, dy: -3 * h }, '*': { dy: -4 * h } };
  };
});

// ネンリンボク: an old tree stump with year rings on top, a sprout, and an angry face.
const STUMP = model((m) => {
  m.lathe(0, 0, [[0, 5.6], [1.6, 4.6], [8, 4.2]], 'b');
  for (const a of [0, 1.6, 3.2, 4.8]) m.limb(Math.cos(a) * 3.6, Math.sin(a) * 3.6, 1, 1, Math.cos(a) * 6.4, Math.sin(a) * 6.4, 0.3, 0.5, 'b');
  m.cyl(0, 0, 7.8, 8.2, 4, 'l');
  for (const r of [1, 2.2, 3.2]) {
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU;
      m.paintTop(Math.cos(a) * r - 0.25, Math.sin(a) * r - 0.25, 'd', 0.5, 0.5);
    }
  }
  m.part('sprout', [2, 0, 8], () => {
    m.rod(2, 0, 8, 2.4, 0, 11, 0.3, 'g');
    m.ell(3.2, 0, 11.4, 1.2, 0.5, 0.6, 'g');
  });
  m.sym(() => m.paintFront(1, 5.4, 'k', 1, 0.6));
  m.sym(() => m.paintFront(0.6, 6.2, 'o', 1.4, 0.4));
  m.paintFront(-1.4, 3, 'o', 2.8, 0.8);
  m.idle = (t) => ({ sprout: { rz: 0.2 * sn(t) }, '*': { sz: 1 + 0.02 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { dz: 4 * w * (1 - h), dy: -5 * h, sz: 1 - 0.1 * h } };
  };
});

// サクラビト: a cherry tree spirit, a girl-like trunk crowned with a cloud of blossoms, petals falling.
const SAKURA = model((m) => {
  m.lathe(0, 0, [[0, 3.6], [2, 2.6], [8, 1.8], [11, 2.2]], 'n');
  m.pair('arm', [1.6, 0, 10], () => {
    m.limb(1.6, 0, 10, 0.6, 5, -0.6, 13, 0.4, 'n');
    m.ell(5.4, -0.6, 13.6, 1.6, 1.6, 1.4, 'b');
  });
  m.part('crown', [0, 0, 12], () => {
    for (const [x, y, z, r] of [[0, 0, 16, 4.6], [-3.4, 0.6, 14.6, 3], [3.4, 0.6, 14.8, 3], [-1.6, -0.6, 19, 2.8], [2, 0.4, 19, 2.6]]) m.ell(x, y, z, r, r * 0.9, r * 0.8, 'b');
    for (const [x, z] of [[-2.6, 17], [2.6, 15.6], [0, 20.4], [-4, 13.6], [4.4, 18]]) m.ell(x, -3.6, z, 0.6, 0.6, 0.6, 'l');
  });
  m.ell(0, -1.4, 10, 1.8, 0.8, 1.6, 's');
  m.sym(() => m.paintFront(0.4, 10.2, 'k', 0.6, 0.6));
  m.part('petals', [0, -2, 8], () => {
    for (const [x, y, z] of [[-5, -3, 8], [5.6, -2, 6], [-3, -4, 3], [3.6, -4, 2]]) m.ell(x, y, z, 0.6, 0.3, 0.4, 'l');
  });
  m.idle = (t) => ({ crown: { rz: 0.05 * sn(t, 0.5), rx: 0.04 * sn(t) }, petals: { dz: -3 * (t % 1), rz: 0.4 * sn(t, 0.5) }, 'arm.R': { ry: 0.1 * sn(t) }, 'arm.L': { ry: -0.1 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rz: 0.4 * w - 0.8 * h }, 'arm.L': { rz: -0.4 * w + 0.8 * h }, petals: { dy: -9 * h, sx: 1 + h, sz: 1 + h }, '*': { dy: -3 * h } };
  };
});

// =====================================================================================
// Bugs

// ミノムシ: a bagworm hanging by a thread in its coat of twigs and leaves.
const BAGWORM = model((m) => {
  m.scale = 1.25;
  m.rod(0, 0, 14, 0, 0, 26, 0.15, 'w');
  m.part('bag', [0, 0, 14], () => {
    m.lathe(0, 0, [[3, 0.6], [5, 2.4], [9, 3], [12, 2.2], [14, 0.6]], 'b');
    for (const [x, z, a] of [[2.4, 5, 0.3], [-2.6, 7, -0.3], [2.6, 10, 0.2], [-2, 11.6, -0.2], [0.4, 4, 0]]) m.beam(x * 0.8, -1, z, x * 1.1 + a * 3, -1.6, z + 2.6, 0.8, 0.4, 'd');
    m.ell(0, -2.2, 13.4, 1.2, 0.8, 1, 'l');
  });
  m.sym(() => m.paintFront(0.2, 13.4, 'k', 0.5, 0.5));
  m.idle = (t) => ({ bag: { rz: 0.4 * sn(t, 0.5), rx: 0.06 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { bag: { rx: 0.4 * w - 0.8 * h, dy: -4 * h } };
  };
});

// バッタン: a grasshopper with big jumping legs, ready to spring.
const GRASSHOPPER = model((m) => {
  m.scale = 1.35;
  m.ell(0, 1.4, 4.4, 1.6, 4.4, 1.6, 'b');
  m.ell(0, -2.4, 5.4, 1.6, 1.6, 1.8, 'b');
  m.sym(() => m.ell(1.2, -3.4, 6.2, 0.7, 0.7, 0.8, 'y'));
  m.sym(() => m.rod(0.4, -3.6, 7, 1.2, -6, 11, 0.15, 'd'));
  m.pair('wing', [1, 0, 5.8], () => m.ell(1.2, 2.6, 6, 0.6, 3.6, 0.8, 'd'));
  m.pair('jump', [1.4, 1.6, 4], () => {
    m.limb(1.4, 1.6, 4, 0.8, 2.6, 5, 7.6, 0.5, 'b');
    m.limb(2.6, 5, 7.6, 0.4, 2.8, 5.8, 0.4, 0.3, 'd');
  });
  m.pair('leg', [1.2, -1.2, 3.6], () => m.rod(1.2, -1.2, 3.6, 2.6, -2.6, 0.2, 0.2, 'd'));
  m.idle = (t) => ({ 'jump.R': { rx: 0.1 * sn(t, 2) }, 'jump.L': { rx: 0.1 * sn(t, 2) }, '*': { dz: 0.4 * Math.max(0, sn(t, 2)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'jump.R': { rx: 0.4 * w - 1 * h }, 'jump.L': { rx: 0.4 * w - 1 * h }, '*': { dy: -10 * h, dz: 6 * hump(t, 0.2, 0.45, 0.8), sz: 1 - 0.15 * w } };
  };
});

// クモスケ: a round spider sitting in its web.
const SPIDER = model((m) => {
  m.scale = 1.1;
  m.part('web', [0, 3, 10], () => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      m.rod(0, 3, 10, Math.cos(a) * 10, 3, 10 + Math.sin(a) * 9, 0.25, 'w');
    }
    for (const r of [3, 6, 9]) for (let i = 0; i < 8; i++) {
      const a0 = (i / 8) * TAU;
      const a1 = ((i + 1) / 8) * TAU;
      m.rod(Math.cos(a0) * r, 3, 10 + Math.sin(a0) * r * 0.9, Math.cos(a1) * r, 3, 10 + Math.sin(a1) * r * 0.9, 0.22, 'w');
    }
  });
  m.ell(0, 1.6, 10.6, 2.8, 2.4, 3, 'b');
  m.tint(-3, -2, 10, 3, 1, 11, 'p');
  m.ell(0, -0.8, 9, 1.8, 1.6, 1.6, 'b');
  m.pair('leg', [1.4, 0, 9.6], () => {
    for (const [dz, ex] of [[2.6, 6], [0.8, 6.6], [-0.8, 6.4], [-2.4, 5.4]]) {
      m.limb(1.4, 0, 9.6, 0.3, 3.6, -0.8, 9.6 + dz * 1.4, 0.25, 'd');
      m.limb(3.6, -0.8, 9.6 + dz * 1.4, 0.25, ex, 0.4, 9.6 + dz * 0.9, 0.2, 'd');
    }
  });
  for (const [x, z] of [[-0.9, 9.6], [0.9, 9.6], [-0.4, 10.4], [0.4, 10.4]]) m.ell(x, -2.3, z, 0.4, 0.3, 0.4, 'r');
  m.idle = (t) => ({ web: { rz: 0.02 * sn(t) }, 'leg.R': { rz: 0.1 * sn(t, 2) }, 'leg.L': { rz: -0.1 * sn(t, 2) }, '*': { dz: 0.3 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'leg.R': { ry: -0.4 * w }, 'leg.L': { ry: 0.4 * w }, '*': { dy: -6 * h, dz: -2 * h } };
  };
});

// セミマル: a cicada clinging to a trunk, clear veined wings.
const CICADA = model((m) => {
  m.cyl(0, 3.6, 0, 20, 2.6, 'n');
  m.part('bug', [0, 0, 10], () => {
    m.ell(0, 0.4, 10, 2.4, 1.6, 4, 'b');
    m.ell(0, -0.2, 14.4, 2.4, 1.6, 1.4, 'b');
    m.sym(() => m.ell(2, -0.6, 14.6, 0.8, 0.8, 0.8, 'p'));
    m.pair('wing', [1, -0.6, 13], () => {
      m.ell(2.4, -0.8, 9.4, 1.6, 0.3, 5, 'w');
      m.tint(1.4, -2, 4, 3.4, 0, 14, 'l');
    });
    m.pair('leg', [1.6, 0, 11], () => {
      m.rod(1.6, 0, 11, 2.8, 1, 12.4, 0.25, 'd');
      m.rod(1.6, 0, 9.6, 2.8, 1, 8.4, 0.25, 'd');
    });
  });
  m.idle = (t) => ({ bug: { sz: 1 + 0.02 * sn(t, 6) }, 'wing.R': { ry: 0.05 * sn(t, 4) }, 'wing.L': { ry: -0.05 * sn(t, 4) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'wing.R': { ry: -0.9 * w }, 'wing.L': { ry: 0.9 * w }, bug: { dy: -7 * h, rx: 0.3 * h } };
  };
});

// サナギン: a chrysalis hanging from a twig, cracking open: something glows inside.
const CHRYSALIS = model((m) => {
  m.beam(-6, 0, 22, 6, 0, 22, 1, 1, 'n');
  m.rod(0, 0, 21.4, 0, 0, 18, 0.3, 'd');
  m.part('pod', [0, 0, 18], () => {
    m.lathe(0, 0, [[4, 0.4], [6, 2], [10, 3.4], [14, 3], [17, 1.6], [18, 0.6]], 'b');
    m.tint(-0.4, -4, 6, 0.4, 0, 16, 'y'); // the glowing crack
    m.sym(() => m.paintFront(0.6, 13, 'k', 0.8, 0.8));
    for (const z of [8, 11, 14]) m.tint(-4, -4, z, 4, 4, z + 0.3, 'd');
  });
  m.idle = (t) => ({ pod: { rz: 0.15 * sn(t, 0.5), rx: 0.05 * sn(t), sx: 1 + 0.03 * sn(t, 3) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { pod: { rx: 0.5 * w - 1 * h, sz: 1 + 0.1 * h } };
  };
});

// コガネオウ: a great golden scarab rolling a ball almost as big as itself.
const SCARAB = model((m) => {
  m.part('ball', [-4.6, -4.6, 4.6], () => m.ell(-4.6, -4.6, 4.6, 4.2, 4, 4.2, 'n'));
  m.ell(0, 3, 4, 4, 4.4, 2.8, 'b');
  m.tint(-0.3, 0, 0, 0.3, 8, 8, 'd');
  m.ell(0, -0.6, 4.4, 2.6, 1.6, 2, 'b');
  m.cone(0, -1.4, 5.6, 9, 0.8, 'd'); // horn
  m.pair('leg', [2.4, 0, 3], () => {
    m.limb(2.4, 0, 3, 0.4, 3.6, -2.4, 6, 0.3, 'd');
    m.limb(2.6, 2.4, 3, 0.4, 5, 3, 0.3, 0.3, 'd');
    m.limb(2.6, 4.6, 3, 0.4, 4.6, 6.6, 0.3, 0.3, 'd');
  });
  m.sym(() => m.paintFront(1, 5, 'r', 0.6, 0.6));
  m.idle = (t) => ({ ball: { rx: -0.3 * t * TAU }, 'leg.R': { rx: 0.2 * sn(t, 2) }, 'leg.L': { rx: -0.2 * sn(t, 2) }, '*': { dy: -0.3 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { ball: { rx: -TAU * h, dy: -6 * h }, '*': { dy: 2 * w - 4 * h } };
  };
});

export const NEW_MODELS_5: Record<string, Voxels> = {
  spawn: SPAWN,
  spring: SPRING,
  honey: HONEY,
  manyeyes: MANYEYES,
  starslime: STARSLIME,
  mole: MOLE,
  sloth: SLOTH,
  elephant: ELEPHANT,
  giraffe: GIRAFFE,
  camel: CAMEL,
  lion: LION,
  crow: CROW,
  parrot: PARROT,
  hummingbird: HUMMINGBIRD,
  peacock: PEACOCK,
  ostrich: OSTRICH,
  pegasus: PEGASUS,
  clover: CLOVER,
  pinecone: PINECONE,
  pitcher: PITCHER,
  palm: PALM,
  stump: STUMP,
  sakura: SAKURA,
  bagworm: BAGWORM,
  grasshopper: GRASSHOPPER,
  spider: SPIDER,
  cicada: CICADA,
  chrysalis: CHRYSALIS,
  scarab: SCARAB,
};
