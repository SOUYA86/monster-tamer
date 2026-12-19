// Still more models made for this game: water creatures, spirits, things, fiends and dragons.
// Same conventions as NewModels.ts (x right, front is -y, z up; units of 24 x 24 x 28).
import type { Voxels } from './Voxel';
import { TAU, sn, windUp, strike, model, eyes, walk, hopAttack } from './NewModels';

const quad = (t: number, k = 0.3): Record<string, { rx: number }> => {
  const s = sn(t, 2);
  return { 'leg.R': { rx: -k * s }, 'leg.L': { rx: k * s }, 'hind.R': { rx: k * s }, 'hind.L': { rx: -k * s } };
};

// =====================================================================================
// Water

// ウニトゲ: a sea urchin, a ball of long spines with a little face peeking out.
const URCHIN = model((m) => {
  m.scale = 1.15;
  m.ell(0, 0, 4.6, 4, 4, 3.6, 'b');
  m.part('spines', [0, 0, 4.6], () => {
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4;
      const zf = 1 - (i / 25) * 1.6;
      const rr = Math.sqrt(Math.max(0, 1 - zf * zf));
      const dx = Math.cos(a) * rr;
      const dy = Math.sin(a) * rr;
      if (dy < -0.6 && Math.abs(zf) < 0.5) continue; // leave the face clear
      m.limb(dx * 3.6, dy * 3.6, 4.6 + zf * 3.2, 0.35, dx * 8, dy * 8, 4.6 + zf * 7, 0.1, 'd');
    }
  });
  eyes(m, 4.6, 0.8);
  m.paintFront(-0.5, 3.2, 'k', 1, 0.4);
  m.idle = (t) => ({ spines: { rz: 0.1 * sn(t), sx: 1 + 0.05 * sn(t, 2), sy: 1 + 0.05 * sn(t, 2), sz: 1 + 0.05 * sn(t, 2) } });
  m.attack = (t) => ({ ...hopAttack(5)(t), spines: { sx: 1 + 0.3 * strike(t), sy: 1 + 0.3 * strike(t), sz: 1 + 0.3 * strike(t) } });
});

// ヒトデン: a starfish standing on two of its arms, waving the others.
const STARFISH = model((m) => {
  m.ell(0, 0, 8, 2.6, 1.4, 2.6, 'b');
  m.pair('leg', [1, 0, 6.4], () => m.limb(1, 0, 6.4, 1.3, 3.6, 0, 0.6, 0.6, 'b'));
  m.pair('arm', [1.4, 0, 9], () => m.limb(1.4, 0, 9, 1.3, 6.6, 0, 11, 0.6, 'b'));
  m.part('head', [0, 0, 10], () => m.limb(0, 0, 10, 1.4, 0, 0, 16, 0.6, 'b'));
  for (const [x, z] of [[0, 12], [0, 14], [-2.4, 9.6], [2.4, 9.6], [-1.6, 5], [1.6, 5]]) m.ell(x, -1.2, z, 0.4, 0.3, 0.4, 'l');
  m.sym(() => m.paintFront(0.6, 8.4, 'k', 0.6, 0.8));
  m.paintFront(-0.6, 7.2, 'o', 1.2, 0.4);
  m.idle = (t) => ({ ...walk(t, { leg: 0.2, lift: 0.4, bob: 0.2 }), 'arm.R': { ry: 0.4 * sn(t, 2) }, 'arm.L': { ry: 0.4 * sn(t, 2, 0.5) }, head: { ry: 0.15 * sn(t) } });
  m.attack = (t) => {
    const h = strike(t);
    return { '*': { ry: TAU * h, dy: -6 * h, dz: 2 * h } };
  };
});

// タツノコ: a seahorse, curled tail, snout and a crest.
const SEAHORSE = model((m) => {
  m.scale = 1.3;
  const pts: Array<[number, number, number]> = [[0, 0.6, 3], [0, 1.6, 1.4], [0, 2.8, 1], [0, 3.6, 2], [0, 3, 3.2]];
  for (let i = 0; i < pts.length - 1; i++) m.limb(...pts[i], 0.9 - i * 0.12, ...pts[i + 1], 0.8 - i * 0.12, 'b');
  m.hull(0, 0, [[3, 1.4, 1.6, 0.4], [7, 2.2, 2.2, -0.6], [11, 1.8, 1.8, 0], [13, 1.4, 1.4, 0.8]], 'b');
  m.hull(0, -1, [[4, 0.9, 0.6, -0.6], [11, 1, 0.6, 0.4]], 'l');
  for (let z = 5; z < 13; z += 1.4) m.cone(0, 1.8, z, z + 1, 0.5, 'd');
  m.part('head', [0, -0.6, 13], () => {
    m.ell(0, -0.6, 14.4, 1.6, 1.8, 1.6, 'b');
    m.limb(0, -2, 14.2, 0.7, 0, -4.4, 13.4, 0.5, 'b');
    m.cone(0, 0, 15.6, 17.6, 0.8, 'd');
  });
  m.pair('fin', [1, 1.4, 9], () => m.ell(1.6, 1.8, 9, 0.4, 1, 1.4, 'p'));
  m.sym(() => m.paintFront(0.6, 14.6, 'k', 0.6, 0.6));
  m.idle = (t) => ({ '*': { dz: 1 * sn(t), rx: 0.05 * sn(t, 1, 0.3) }, 'fin.R': { ry: 0.4 * sn(t, 4) }, 'fin.L': { ry: -0.4 * sn(t, 4) }, head: { rx: 0.08 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.3 * w + 0.4 * h }, '*': { dy: -7 * h, rx: 0.2 * h } };
  };
});

// ナマズン: a fat catfish with long whiskers, resting on the bottom.
const CATFISH = model((m) => {
  m.ell(0, 1.4, 4, 3.6, 7, 3, 'b');
  m.ell(0, 0.6, 2.4, 2.8, 6, 1.4, 'l');
  m.part('tail', [0, 7.6, 4], () => m.beam(0, 7.6, 4, 0, 11, 4.6, 4, 0.5, 'd', 1));
  m.pair('fin', [3, -1, 3], () => m.beam(3, -1, 3, 5.6, 0, 1.6, 2, 0.4, 'd', 1));
  m.beam(0, 2, 6.6, 0, 5, 8, 2, 0.5, 'd', 1);
  m.ell(0, -5, 4, 3.4, 1.8, 2.4, 'b');
  m.sym(() => {
    m.limb(2, -6.4, 3.6, 0.3, 6, -8.6, 2, 0.15, 'd');
    m.limb(1.4, -6.6, 2.8, 0.25, 3, -9, 1, 0.15, 'd');
  });
  m.sym(() => m.paintFront(1.6, 5, 'y', 0.8, 0.8));
  m.sym(() => m.paintFront(1.8, 5.1, 'k', 0.4, 0.5));
  m.paintFront(-2, 3, 'o', 4, 0.6);
  m.idle = (t) => ({ tail: { rz: 0.3 * sn(t, 1.5) }, 'fin.R': { ry: 0.3 * sn(t, 2) }, 'fin.L': { ry: -0.3 * sn(t, 2) }, '*': { dz: 0.4 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { tail: { rz: 0.6 * sn(t, 4) }, '*': { dy: 3 * w - 8 * h, dz: 3 * h, sx: 1 + 0.1 * h } };
  };
});

// マンボウ: a huge flat round sunfish, standing on its edge, tall fins top and bottom.
const SUNFISH = model((m) => {
  m.scale = 1.2;
  m.ell(0, 0.6, 11, 2.2, 6, 6.6, 'b');
  m.ell(0, -1, 9, 2, 4, 3.4, 'l');
  m.part('fins', [0, 3, 11], () => {
    m.beam(0, 2.6, 16, 0, 4, 22, 3, 0.8, 'd', 2);
    m.beam(0, 2.6, 6, 0, 4, 0.4, 3, 0.8, 'd', 2);
  });
  m.ell(0, 6.4, 11, 1, 1.4, 5.6, 'd');
  m.pair('fin', [2, -1, 10], () => m.ell(2.6, -0.6, 10, 0.4, 1.4, 1, 'd'));
  m.sym(() => m.paintFront(1, 13, 'w', 1.4, 1.4));
  m.sym(() => m.paintFront(1.4, 13.2, 'k', 0.6, 0.8));
  m.paintFront(-0.6, 10.4, 'o', 1.2, 1);
  m.idle = (t) => ({ fins: { rx: 0.1 * sn(t, 1) }, 'fin.R': { ry: 0.4 * sn(t, 3) }, 'fin.L': { ry: -0.4 * sn(t, 3) }, '*': { dz: 0.8 * sn(t), rz: 0.1 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { dy: 3 * w - 7 * h, rz: 0.3 * w, rx: 0.2 * h } };
  };
});

// アザラシン: a round seal pup lying on its belly, flippers out.
const SEAL = model((m) => {
  m.ell(0, 1.4, 4, 4, 6.4, 3.6, 'b');
  m.part('tail', [0, 7, 2], () => {
    m.sym(() => m.ell(1.4, 8.4, 1.4, 1.4, 2, 0.6, 'd'));
  });
  m.pair('fin', [3.6, -1, 3], () => m.ell(4.8, -1.6, 1.6, 2, 1.2, 0.6, 'd'));
  m.part('head', [0, -3, 5], () => {
    m.ell(0, -4, 7, 3.4, 3, 3, 'b');
    m.ell(0, -6.4, 6.2, 1.6, 0.8, 1.2, 'l');
    m.ell(0, -7.2, 6.8, 0.5, 0.4, 0.4, 'k');
    m.sym(() => m.limb(1, -6.8, 6.2, 0.1, 3, -7.4, 6.6, 0.1, 'k'));
  });
  m.sym(() => m.paintFront(1, 7.4, 'k', 1, 1));
  m.sym(() => m.paintFront(1.2, 8, 'w', 0.4, 0.4));
  m.idle = (t) => ({ head: { rx: -0.1 * sn(t), rz: 0.1 * sn(t, 0.5) }, 'fin.R': { rx: 0.3 * sn(t, 2) }, 'fin.L': { rx: -0.3 * sn(t, 2) }, tail: { rx: 0.2 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.4 * w + 0.3 * h }, '*': { dy: -7 * h, dz: 2 * h, rx: 0.1 * w - 0.1 * h } };
  };
});

// シャチオウ: an orca leaping clear of the water.
const ORCA = model((m) => {
  m.ell(0, 0, 0.8, 9, 7, 0.8, 'p');
  for (const [x, y] of [[-5, -3], [5, -4], [-6, 3]]) m.ell(x, y, 1.6, 1.4, 1.2, 1, 'w');
  m.hull(0, 0, [[2, 1.6, 1.6, -4], [5, 3, 3, -2.4], [10, 3.8, 3.8, 0], [15, 3, 3, 2], [19, 1.6, 1.8, 3.4]], 'b');
  m.hull(0, -0.8, [[4, 1.8, 1.4, -2.2], [15, 2.2, 1.8, 2.6]], 'w');
  m.beam(0, 2.6, 11, 0, 7, 14, 2.6, 0.8, 'b', 2); // dorsal fin
  m.pair('fin', [3, -0.6, 12], () => m.beam(3, -0.6, 12, 6.4, 0.6, 10, 2.4, 0.5, 'b', 1));
  m.part('tail', [0, 4.6, 2], () => {
    m.sym(() => m.beam(0, 4.6, 2, 3, 5.6, 0.4, 2.4, 0.5, 'b', 1));
  });
  m.sym(() => m.paintFront(1, 16, 'w', 1.2, 0.8));
  m.sym(() => m.paintFront(1.4, 15.2, 'k', 0.5, 0.5));
  m.idle = (t) => ({ '*': { dz: 1 * sn(t), rx: 0.05 * sn(t, 1, 0.25) }, tail: { rz: 0.2 * sn(t, 2) }, 'fin.R': { ry: 0.2 * sn(t, 2) }, 'fin.L': { ry: -0.2 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { dy: 2 * w - 8 * h, dz: 3 * w, rx: 0.4 * h } };
  };
});

// =====================================================================================
// Spirits

// フウリン: a glass wind chime spirit, its paper tag fluttering.
const WINDCHIME = model((m) => {
  m.scale = 1.2;
  m.rod(0, 0, 18, 0, 0, 26, 0.25, 'w');
  m.part('bell', [0, 0, 18], () => {
    m.lathe(0, 0, [[10, 4], [13, 3.6], [16, 2.6], [18, 1]], 'b');
    m.tint(-5, -5, 12, 5, 5, 13.6, 'p');
    m.rod(0, 0, 10, 0, 0, 7, 0.15, 'w');
    m.ell(0, 0, 9.6, 0.7, 0.7, 0.7, 'y');
  });
  m.part('tag', [0, 0, 7], () => m.box(-1, -0.15, 1, 1, 0.15, 7, 'w'));
  eyes(m, 14, 0.8);
  m.paintFront(-0.5, 12.6, 'k', 1, 0.4);
  m.idle = (t) => ({ bell: { rz: 0.06 * sn(t), rx: 0.1 * sn(t, 1, 0.2) }, tag: { rx: 0.4 * sn(t, 1, 0.1), dz: 0 } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { bell: { rx: 0.4 * w - 0.8 * h, rz: 0.3 * sn(t, 6) * h }, tag: { rx: -1 * h } };
  };
});

// ガシャドクロ: a giant skull rising out of the ground, bony hands beside it.
const GIANTSKULL = model((m) => {
  m.ell(0, 0, 0.8, 9, 7, 1, 'n');
  m.part('skull', [0, 0, 4], () => {
    m.ell(0, 0.6, 11, 6.4, 6, 6, 'b');
    m.rbox(-4, -5, 3, 4, 0, 6.6, 1.2, 'b');
    for (const x of [-3, -1.6, -0.2, 1.2, 2.6]) m.box(x, -5.2, 4.4, x + 1, -4.8, 6.4, 'w');
  });
  m.sym(() => m.paintFront(1, 9.6, 'o', 2.6, 2.6));
  m.sym(() => m.paintFront(1.8, 10.4, 'p', 1, 1));
  m.paintFront(-0.6, 7.6, 'o', 1.2, 1.2);
  m.pair('hand', [6.4, -2, 1], () => {
    m.ell(7, -2, 3, 1.6, 1.4, 1, 'b');
    for (const dx of [-1, 0, 1]) m.rod(7 + dx, -2.6, 3, 7 + dx * 1.3, -4.4, 7, 0.35, 'b');
  });
  m.idle = (t) => ({ skull: { rz: 0.08 * sn(t, 0.5), dz: 0.4 * sn(t) }, 'hand.R': { rx: 0.2 * sn(t) }, 'hand.L': { rx: -0.2 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { skull: { rx: -0.3 * w + 0.4 * h, dy: -4 * h }, 'hand.R': { rx: -1 * h, dy: -4 * h }, 'hand.L': { rx: -1 * h, dy: -4 * h } };
  };
});

// ロクロクビ: a woman in a kimono whose long neck winds up and up.
const LONGNECK = model((m) => {
  m.lathe(0, 0, [[0, 3.6], [3, 3], [7, 2.4], [9, 2.6]], 'b');
  m.tint(-4, -4, 5, 4, 4, 6.2, 'y');
  m.pair('arm', [2.4, 0, 8], () => m.limb(2.4, 0, 8, 1, 3.6, -1.6, 5.6, 1.2, 'b'));
  m.part('neck', [0, 0, 9], () => {
    const pts: Array<[number, number, number]> = [[0, 0, 9], [2.6, -0.6, 12], [-2, -0.4, 15], [2, -0.6, 18], [0, -1, 21]];
    for (let i = 0; i < pts.length - 1; i++) m.limb(...pts[i], 0.6, ...pts[i + 1], 0.6, 's');
    m.ell(0, -1.2, 22.6, 2, 1.8, 2, 's');
    m.ell(0, 0, 23.6, 2.4, 2, 2.2, 'k');
    m.tint(-3, -4, 21, 3, -1.4, 23.4, 's');
  });
  m.sym(() => m.paintFront(0.4, 22.6, 'k', 0.6, 0.4));
  m.paintFront(-0.3, 21.6, 'r', 0.6, 0.4);
  m.idle = (t) => ({ neck: { rz: 0.15 * sn(t, 0.5), rx: 0.05 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { neck: { rx: -0.3 * w + 0.7 * h, dy: -2 * h } };
  };
});

// ユウレイセン: a ghost ship, tattered sails, a wisp at the bow.
const GHOSTSHIP = model((m) => {
  m.hull(0, 0, [[1, 1.6, 5], [3, 3, 7.4, -0.4], [5, 3.4, 8, -0.6]], 'b', 3);
  m.tint(-4, -9, 4.4, 4, 9, 5, 'd');
  m.rod(0, 0.6, 5, 0, 0.6, 20, 0.35, 'n');
  m.part('sail', [0, 0.6, 12], () => {
    m.box(-4.4, 0.4, 9, 4.4, 0.8, 18, 'w');
    for (const [x, z] of [[-2, 10], [2.4, 14], [-3, 16]]) m.box(x, 0.2, z, x + 1.2, 1, z + 1.2, 'b');
  });
  m.cone(0, 0.6, 20, 22, 0.6, 'p');
  m.part('wisp', [0, -8, 7], () => m.ell(0, -8.6, 7.6, 1, 1, 1.4, 'p'));
  m.sym(() => m.paintFront(1, 3, 'p', 0.8, 0.8));
  m.idle = (t) => ({ '*': { rx: 0.06 * sn(t), dz: 1 + 0.6 * sn(t, 1, 0.3) }, sail: { sx: 1 + 0.04 * sn(t, 2), ry: 0.05 * sn(t) }, wisp: { dz: 0.6 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { dy: 3 * w - 7 * h, rx: -0.15 * w + 0.15 * h, dz: 1 }, wisp: { dy: -5 * h } };
  };
});

// ヌリカベ: a great blank wall with tiny legs and sleepy eyes.
const WALL = model((m) => {
  m.pair('leg', [2.4, 0, 2], () => m.limb(2.4, 0, 2.4, 0.8, 2.6, -0.4, 0.4, 0.7, 'd'));
  m.rbox(-6.6, -2, 2.4, 6.6, 2, 20, 0.6, 'b');
  for (const [x, z] of [[-4, 5], [3, 7], [-1, 13], [4.6, 16.4], [-5, 17]]) m.tint(x, -3, z, x + 1.6, 3, z + 0.4, 'd');
  m.pair('arm', [6.6, 0, 12], () => m.limb(6.6, 0, 12, 0.6, 8, -1, 9, 0.5, 'd'));
  m.sym(() => m.paintFront(1.4, 14, 'k', 1.6, 0.5));
  m.idle = (t) => ({ ...walk(t, { leg: 0.2, lift: 0.4, arm: 0.2, bob: 0.3 }), '*': { rz: 0.03 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { rx: -0.15 * w + 0.5 * h, dy: -4 * h } };
  };
});

// テルテル: a paper rain charm hanging by a thread, a round head and a skirt.
const TERUTERU = model((m) => {
  m.rod(0, 0, 16, 0, 0, 26, 0.25, 'w');
  m.part('doll', [0, 0, 16], () => {
    m.ell(0, 0, 13.4, 3.4, 3.2, 3, 'b');
    m.lathe(0, 0, [[4, 4.6], [7, 3.4], [10.4, 1.4]], 'b');
    m.cyl(0, 0, 10.2, 10.8, 1.6, 'p');
    m.sym(() => m.paintFront(1, 13.6, 'k', 0.8, 0.8));
    m.paintFront(-1, 12, 'k', 2, 0.4);
  });
  m.idle = (t) => ({ doll: { rz: 0.15 * sn(t, 0.5), rx: 0.1 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { doll: { rx: 0.6 * w - 1 * h, rz: TAU * h } };
  };
});

// =====================================================================================
// Things

// ヤカンボ: a kettle on legs, steam puffing from its spout.
const KETTLE = model((m) => {
  m.pair('leg', [1.6, 0, 2], () => m.limb(1.6, 0, 2, 0.5, 1.8, -0.4, 0.4, 0.5, 'd'));
  m.lathe(0, 0, [[1.6, 3.6], [4, 4.6], [7, 4.2], [9, 2.6]], 'b');
  m.cyl(0, 0, 9, 9.8, 2.2, 'd');
  m.ell(0, 0, 10.2, 0.6, 0.6, 0.6, 'k');
  m.part('handle', [0, 0, 9], () => {
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * Math.PI;
      m.ell(Math.cos(a) * 3.6, 0, 9 + Math.sin(a) * 3.4, 0.35, 0.35, 0.35, 'k');
    }
  });
  m.limb(-3.4, -1, 4.6, 0.9, -6.4, -2.4, 8, 0.5, 'b');
  m.part('steam', [-6.6, -2.4, 9], () => {
    for (const [x, z, r] of [[-6.6, 9.6, 0.8], [-7.4, 11.4, 1.1], [-6.6, 13.4, 1.3]]) m.ell(x, -2.6, z, r, r, r, 'w');
  });
  m.sym(() => m.paintFront(1, 6, 'w', 1, 1));
  m.sym(() => m.paintFront(1.3, 6.1, 'k', 0.5, 0.6));
  m.idle = (t) => ({ ...walk(t, { leg: 0.4, lift: 0.6, bob: 0.3 }), steam: { dz: 1.4 * (t % 1), sx: 1 + 0.2 * (t % 1) }, handle: { rx: 0.1 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { steam: { dy: -6 * h, sx: 1 + h, sz: 1 + h }, '*': { rz: 0.4 * w - 0.4 * h, dy: -4 * h } };
  };
});

// ハサミン: a pair of scissors walking on its blade tips, opening and shutting.
const SCISSORS = model((m) => {
  m.scale = 1.35;
  m.pair('blade', [0, 0, 9], () => {
    m.beam(0, 0, 9, 2.4, -0.6, 1, 1.6, 0.5, 't', 2.4);
    m.limb(0, 0, 9, 0.4, -1.6, 0, 13, 0.4, 'p');
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      m.ell(-2.2 + Math.cos(a) * 1.8, 0, 15 + Math.sin(a) * 1.8, 0.45, 0.45, 0.45, 'p');
    }
  });
  m.ell(0, -0.6, 9, 0.7, 0.4, 0.7, 'y');
  m.sym(() => m.paintFront(1.4, 15, 'k', 0.6, 0.6));
  m.idle = (t) => ({ 'blade.R': { ry: -0.2 - 0.15 * sn(t, 2) }, 'blade.L': { ry: 0.2 + 0.15 * sn(t, 2) }, '*': { dz: 0.4 * Math.abs(sn(t, 2)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'blade.R': { ry: -0.6 * w + 0.6 * h }, 'blade.L': { ry: 0.6 * w - 0.6 * h }, '*': { dy: -7 * h, rx: 0.5 * h } };
  };
});

// タイコン: a festival drum beating itself with its two stick arms.
const DRUM = model((m) => {
  m.scale = 1.15;
  m.pair('leg', [2, 0, 2], () => m.limb(2, 0, 2.4, 0.6, 2.2, -0.4, 0.4, 0.6, 'd'));
  m.hull(0, 0, [[2.4, 4.4, 4.4], [6.4, 5.4, 5.4], [10.4, 4.4, 4.4]], 'b');
  m.cyl(0, 0, 10.2, 10.6, 4.4, 'w');
  m.cyl(0, 0, 10.4, 10.8, 2, 'p');
  m.tint(-6, -6, 2.2, 6, 6, 2.8, 'k');
  m.tint(-6, -6, 9.8, 6, 6, 10.2, 'k');
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    m.ell(Math.cos(a) * 4.6, Math.sin(a) * 4.6, 9.6, 0.35, 0.35, 0.35, 'y');
  }
  m.pair('arm', [4.6, 0, 7], () => {
    m.limb(4.6, 0, 7, 0.5, 6, -1, 9.6, 0.4, 'd');
    m.rod(6, -1, 9.6, 3, -0.6, 13, 0.4, 'n');
    m.ell(3, -0.6, 13, 0.7, 0.7, 0.7, 'w');
  });
  m.sym(() => m.paintFront(1.4, 6.4, 'k', 1, 1));
  m.paintFront(-1.2, 4.4, 'o', 2.4, 0.8);
  m.idle = (t) => ({ 'arm.R': { ry: 0.5 * Math.max(0, sn(t, 2)) }, 'arm.L': { ry: -0.5 * Math.max(0, sn(t, 2, 0.5)) }, '*': { dz: 0.4 * Math.abs(sn(t, 2)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { ry: -0.6 * w + 1 * h }, 'arm.L': { ry: 0.6 * w - 1 * h }, '*': { dy: -6 * h, dz: 2 * w } };
  };
});

// テンビン: a balance scale with a face on its post, the pans swinging.
const SCALES = model((m) => {
  m.cyl(0, 0, 0, 1, 3.4, 'd');
  m.cyl(0, 0, 1, 13, 0.8, 'b');
  m.ell(0, -0.2, 9, 2, 1.4, 2, 'b');
  m.part('beam', [0, 0, 14], () => {
    m.beam(-7, 0, 14, 7, 0, 14, 0.8, 0.8, 'b');
    m.ell(0, 0, 14.6, 1, 1, 1, 'y');
    for (const x of [-6.6, 6.6]) {
      m.rod(x, 0, 14, x - 1.6, 0, 8, 0.25, 'w');
      m.rod(x, 0, 14, x + 1.6, 0, 8, 0.25, 'w');
      m.cyl(x, 0, 7.4, 8, 2.4, 'y');
    }
    m.ell(-6.6, 0, 8.8, 1, 1, 0.8, 'p');
  });
  m.sym(() => m.paintFront(0.4, 9.4, 'k', 0.6, 0.6));
  m.idle = (t) => ({ beam: { ry: 0.12 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { beam: { ry: 0.5 * w - 0.9 * h }, '*': { dy: -4 * h } };
  };
});

// ダイスン: a die with pips, hopping and tumbling.
const DICE = model((m) => {
  m.part('cube', [0, 0, 5], () => {
    m.rbox(-4.4, -4.4, 0.6, 4.4, 4.4, 9.4, 1, 'b');
    for (const [x, z] of [[-2.4, 2.6], [2.4, 7.4]]) m.paintFront(x - 0.6, z - 0.6, 'r', 1.2, 1.2);
    for (const [x, y] of [[-2.4, -2.4], [0, 0], [2.4, 2.4], [2.4, -2.4], [-2.4, 2.4]]) m.paintTop(x - 0.5, y - 0.5, 'k', 1, 1);
  });
  m.sym(() => m.paintFront(0.6, 5.2, 'k', 0.8, 0.8));
  m.idle = (t) => ({ cube: { dz: 1.4 * Math.max(0, sn(t)), rz: 0.1 * sn(t, 0.5) } });
  m.attack = (t) => {
    const h = strike(t);
    return { cube: { rx: (-TAU / 4) * Math.round(h * 4) / 4 * 4 * h, dy: -7 * h, dz: 3 * Math.sin(h * Math.PI) } };
  };
});

// オルゴール: a music box, the lid up, a tiny dancer spinning on top.
const MUSICBOX = model((m) => {
  m.scale = 1.25;
  m.rbox(-5, -3.6, 0, 5, 3.6, 6, 0.6, 'b');
  m.tint(-6, -5, 2.6, 6, 5, 3.2, 'y');
  m.part('lid', [0, 3.6, 6], () => m.box(-5, 3.2, 6, 5, 4, 13, 'b'));
  m.part('dancer', [0, 0, 6], () => {
    m.rod(0, 0, 6, 0, 0, 8, 0.2, 'y');
    m.lathe(0, 0, [[8, 1.8], [9, 0.6], [11, 0.6]], 'p');
    m.ell(0, 0, 11.8, 0.8, 0.8, 0.8, 's');
    m.rod(-1.6, 0, 11.4, 1.6, 0, 11.4, 0.2, 's');
  });
  m.part('key', [5, 0, 3], () => m.beam(5, 0, 3, 7.4, 0, 3, 0.4, 1.6, 'y'));
  m.sym(() => m.paintFront(1.4, 4, 'k', 1, 0.8));
  m.paintFront(-1, 1.4, 'o', 2, 0.5);
  m.idle = (t) => ({ dancer: { rz: t * TAU }, key: { rx: t * TAU }, lid: { rx: 0.05 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { lid: { rx: 0.5 * w - 0.8 * h }, dancer: { rz: t * TAU * 4, dz: 2 * h }, '*': { dy: -5 * h } };
  };
});

// キョジンゾウ: a giant stone head on a stubby stone body, moss on its brow.
const STONEHEAD = model((m) => {
  m.rbox(-4.6, -3, 0, 4.6, 3, 6, 0.8, 'd');
  m.part('head', [0, 0, 6], () => {
    m.rbox(-4.2, -3.6, 6, 4.2, 3, 21, 1.4, 'b');
    m.box(-4.4, -3.8, 15.4, 4.4, -2.6, 17, 'd'); // brow
    m.rbox(-1, -5.6, 10.6, 1, -3, 16, 0.6, 'b'); // nose
    m.box(-3, -3.8, 8.6, 3, -3.4, 9.6, 'o'); // lips
    m.ell(0, 0, 21, 4, 3, 1, 'g');
    m.sym(() => m.box(4, -1.6, 11, 5, 0.6, 17, 'b')); // ears
  });
  m.sym(() => m.paintFront(1.2, 14, 'o', 1.8, 1.2));
  m.idle = (t) => ({ head: { rz: 0.03 * sn(t, 0.5) }, '*': { dz: 0.2 * Math.abs(sn(t)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.2 * w + 0.5 * h, dy: -3 * h }, '*': { dy: -3 * h } };
  };
});

// =====================================================================================
// Fiends

// カカシン: a scarecrow come alive, straw hat, patched coat, arms on a pole.
const SCARECROW = model((m) => {
  m.rod(0, 0.6, 0, 0, 0.6, 14, 0.4, 'n');
  m.hull(0, 0, [[5, 3, 2], [11, 3.4, 2.2], [13, 2.4, 1.8]], 'b');
  m.tint(-1.4, -3, 7, 0.4, 0, 9, 'p');
  m.part('arms', [0, 0, 12], () => {
    m.beam(-8, 0.4, 12, 8, 0.4, 12, 0.6, 0.6, 'n');
    m.sym(() => m.limb(3, 0, 12, 1.2, 6.4, 0, 11.6, 0.9, 'b'));
    m.sym(() => {
      for (const dz of [-0.6, 0, 0.6]) m.rod(7.6, 0, 11.6 + dz, 9, -0.4, 11 + dz * 1.6, 0.25, 'y');
    });
  });
  m.part('head', [0, 0, 13], () => {
    m.ell(0, 0, 15.4, 2.6, 2.4, 2.4, 'w');
    m.cyl(0, 0, 16.6, 17.2, 4.6, 'y');
    m.cone(0, 0, 17.2, 20, 2.4, 'y');
    m.tint(-3, -3, 17.2, 3, 3, 17.8, 'r');
  });
  m.sym(() => m.paintFront(0.6, 15.6, 'k', 0.8, 0.8));
  m.paintFront(-1.2, 14.2, 'k', 2.4, 0.3);
  m.idle = (t) => ({ arms: { rz: 0.06 * sn(t), ry: 0.08 * sn(t, 2) }, head: { rz: 0.15 * sn(t, 0.5) }, '*': { dz: 0.6 * Math.max(0, sn(t, 2)) } });
  m.attack = (t) => {
    const h = strike(t);
    return { arms: { ry: 0.4 * sn(t, 4) * h }, '*': { rz: TAU * h, dy: -6 * h, dz: 2 * h } };
  };
});

// ハンニャ: a horned demon mask floating, wild hair streaming behind.
const HANNYA = model((m) => {
  m.part('hair', [0, 2, 12], () => {
    for (let i = 0; i < 9; i++) {
      const a = -1.2 + (i / 8) * 2.4;
      m.limb(Math.sin(a) * 4, 1.6, 12 + Math.cos(a) * 4, 1, Math.sin(a) * 7, 6, 10 + Math.cos(a) * 5, 0.5, 'k');
    }
  });
  m.ell(0, 0, 11.6, 5, 2.4, 6, 'b');
  m.sym(() => {
    m.limb(2.6, 0, 16, 0.9, 4.4, -1, 21, 0.4, 'y');
    m.paintFront(1.2, 12.6, 'y', 2.4, 1.4);
    m.paintFront(2, 12.8, 'k', 1, 1);
    m.paintFront(1, 14.6, 'r', 3, 0.5);
  });
  m.ell(0, -2, 10.4, 1, 0.8, 1, 'b');
  m.paintFront(-3, 6.6, 'r', 6, 1.6);
  for (const x of [-2.2, -1, 0.2, 1.4]) m.paintFront(x, 7, 'w', 0.8, 0.8);
  m.sym(() => m.cone(2.4, -2.4, 7.4, 5.6, 0.5, 'w'));
  m.idle = (t) => ({ '*': { dz: 1 + 0.8 * sn(t), rz: 0.08 * sn(t, 0.5) }, hair: { rx: 0.15 * sn(t, 2), sx: 1 + 0.05 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { dy: 3 * w - 9 * h, dz: 1, rx: 0.2 * h }, hair: { rx: 0.6 * h } };
  };
});

// ヘビオンナ: a snake-bodied sorceress, coils on the ground, arms raised.
const LAMIA = model((m) => {
  m.scale = 1.25;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU * 1.2;
    const r = 5 - i * 0.18;
    m.ell(Math.cos(a) * r, Math.sin(a) * r + 1, 1.6 + i * 0.12, 1.8 - i * 0.04, 1.8 - i * 0.04, 1.4, i % 2 ? 'b' : 'd');
  }
  m.limb(-1, 1.4, 2.4, 1.8, 0, 0, 8, 1.8, 'b');
  m.hull(0, 0, [[7, 2.2, 1.6], [11, 2.6, 1.8], [13, 2.2, 1.6]], 's');
  m.tint(-3, -3, 10.6, 3, 3, 11.6, 'p');
  m.pair('arm', [2.4, 0, 12.6], () => m.limb(2.4, 0, 12.6, 0.6, 4.4, -1, 15.6, 0.5, 's'));
  m.part('head', [0, 0, 13], () => {
    m.ell(0, -0.2, 15, 1.9, 1.8, 2, 's');
    for (let i = 0; i < 7; i++) {
      const a = -1.4 + (i / 6) * 2.8;
      m.limb(Math.sin(a) * 1.6, 0.6, 16 + Math.cos(a) * 1.4, 0.4, Math.sin(a) * 3.6, 2.4, 13.6 + Math.cos(a), 0.3, 'g');
      m.ell(Math.sin(a) * 3.6, 2.2, 13.6 + Math.cos(a), 0.5, 0.5, 0.5, 'g');
    }
  });
  m.sym(() => m.paintFront(0.4, 15.2, 'y', 0.8, 0.5));
  m.idle = (t) => ({ head: { rz: 0.1 * sn(t, 0.5) }, 'arm.R': { rx: 0.15 * sn(t) }, 'arm.L': { rx: -0.15 * sn(t) }, '*': { rz: 0.05 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: 0.4 * w - 1.2 * h }, 'arm.L': { rx: 0.4 * w - 1.2 * h }, head: { rx: 0.3 * h }, '*': { dy: -6 * h } };
  };
});

// トカゲヘイ: a lizard soldier with a round shield and a short spear.
const LIZARDMAN = model((m) => {
  m.scale = 1.3;
  m.pair('leg', [1.6, 0.4, 5], () => {
    m.limb(1.6, 0.4, 5, 1, 1.8, 1, 2.4, 0.8, 'b');
    m.limb(1.8, 1, 2.4, 0.8, 1.8, -0.4, 0.4, 0.6, 'b');
  });
  m.part('tail', [0, 2.4, 6], () => m.limb(0, 2.4, 6, 1.2, 0, 8, 1, 0.4, 'b'));
  m.hull(0, 0, [[5, 2.6, 2], [9, 3, 2.2], [12, 2.6, 2]], 'b');
  m.hull(0, -1, [[5.4, 1.6, 1.2], [11, 1.6, 1.2]], 'l');
  m.tint(-4, -4, 8, 4, 4, 9, 'n');
  m.pair('arm', [2.8, 0, 11], () => m.limb(2.8, 0, 11, 0.7, 3.6, -1.6, 8.4, 0.6, 'b'));
  m.part('arm.L', [-2.8, 0, 11], () => {
    m.ell(-4.2, -2.6, 8.6, 2.8, 0.6, 3, 't');
    m.ell(-4.2, -3.2, 8.6, 0.8, 0.4, 0.8, 'y');
  });
  m.part('arm.R', [2.8, 0, 11], () => {
    m.rod(3.8, -2, 3, 3.8, -2, 16, 0.3, 'n');
    m.cone(3.8, -2, 16, 18, 0.8, 't');
  });
  m.part('head', [0, 0, 12], () => {
    m.ell(0, -0.6, 14, 2, 2.2, 1.8, 'b');
    m.limb(0, -2, 13.6, 1.2, 0, -4.6, 13.2, 0.7, 'b');
    for (const y of [-0.6, 0.8]) m.cone(0, y, 15.4, 16.8, 0.5, 'p');
  });
  m.sym(() => m.paintFront(0.6, 14.4, 'y', 0.6, 0.5));
  m.idle = (t) => ({ ...walk(t, { leg: 0.3, lift: 0.5, arm: 0.1, bob: 0.3 }), tail: { rz: 0.3 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: 0.6 * w - 1.6 * h }, '*': { dy: -6 * h } };
  };
});

// ランプマジン: a genie pouring out of a magic lamp, arms folded.
const GENIE = model((m) => {
  m.hull(0, 0, [[0, 2, 2], [1.6, 4.4, 3], [3.6, 3.6, 2.4], [4.4, 1.4, 1.4]], 'y');
  m.limb(-3.6, 0, 2, 0.8, -6.6, -0.6, 4.6, 0.4, 'y');
  m.part('smoke', [0, 0, 4], () => {
    for (let i = 0; i < 6; i++) m.ell(Math.sin(i * 1.4) * 1.2, 0, 4.6 + i * 1.3, 1 + i * 0.35, 1 + i * 0.3, 1, 'l');
  });
  m.hull(0, 0, [[10, 2.6, 2], [13, 4, 2.6], [16, 4.4, 2.8], [17.4, 3.4, 2.4]], 'b');
  m.pair('arm', [4, 0, 16], () => {
    m.limb(4, 0, 16, 1.2, 4.4, -2, 13, 1, 'b');
    m.limb(4.4, -2, 13, 1, 0, -3, 13.6, 0.9, 'b');
    m.cyl(3.6, -2.2, 12, 13, 1.1, 'y');
  });
  m.part('head', [0, 0, 17.6], () => {
    m.ell(0, -0.2, 19.6, 2.2, 2, 2.2, 'b');
    m.lathe(0, 0, [[20.6, 2.6], [22, 2.4], [23.4, 1], [24.2, 0.3]], 'p');
    m.ell(0, -2.6, 21.6, 0.6, 0.4, 0.6, 'r');
    m.ell(0, -1, 17.4, 1, 1, 1.6, 'k');
  });
  m.sym(() => m.paintFront(0.6, 20, 'w', 0.8, 0.5));
  m.idle = (t) => ({ smoke: { rz: 0.2 * sn(t), sx: 1 + 0.05 * sn(t, 2) }, '*': { dz: 0.3 * sn(t) }, head: { rz: 0.05 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: -1.4 * w + 1 * h }, 'arm.L': { rx: -1.4 * w + 1 * h }, head: { dy: -3 * h }, smoke: { sz: 1 + 0.2 * w } };
  };
});

// キメラ: a lion-bodied beast with a goat's head on its back and a snake for a tail.
const CHIMERA = model((m) => {
  m.ell(0, 1.6, 7.4, 3.8, 6, 3.4, 'b');
  m.pair('leg', [2.6, -2.2, 6], () => m.limb(2.6, -2.2, 6, 1.4, 2.8, -2.8, 0.8, 1.2, 'b'));
  m.pair('hind', [2.6, 5, 6], () => m.limb(2.6, 5, 6, 1.5, 2.8, 5.4, 0.8, 1.2, 'b'));
  m.part('snake', [0, 7.4, 8], () => {
    m.limb(0, 7.4, 8, 0.9, 0, 10.4, 12, 0.7, 'g');
    m.limb(0, 10.4, 12, 0.7, 0, 9, 15, 0.7, 'g');
    m.ell(0, 8.4, 15.6, 1, 1.4, 0.9, 'g');
  });
  m.part('goat', [0, 2.4, 10], () => {
    m.limb(0, 2.4, 10, 1, 0, 2, 13.6, 0.8, 'w');
    m.ell(0, 1.4, 14.4, 1.2, 1.8, 1.2, 'w');
    m.sym(() => m.limb(0.8, 2, 15, 0.4, 2, 3.6, 16, 0.3, 'd'));
  });
  m.part('head', [0, -3.6, 9.6], () => {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      m.ell(Math.cos(a) * 2.6, -3.4, 10.6 + Math.sin(a) * 2.6, 1.6, 1.6, 1.6, 'p');
    }
    m.ell(0, -5, 10.6, 2.4, 2.2, 2.2, 'b');
    m.ell(0, -7, 9.8, 1.3, 1, 1, 'l');
  });
  m.sym(() => m.paintFront(0.6, 11.2, 'y', 0.8, 0.6));
  m.sym(() => m.paintFront(0.9, 11.2, 'k', 0.4, 0.6));
  m.idle = (t) => ({ ...quad(t, 0.25), snake: { rz: 0.3 * sn(t), rx: 0.1 * sn(t, 2) }, goat: { rz: 0.15 * sn(t, 0.5) }, head: { rz: 0.06 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.3 * w + 0.5 * h }, snake: { rx: 0.6 * h }, goat: { rx: 0.4 * h }, '*': { dy: 3 * w - 8 * h, dz: 2 * h } };
  };
});

// =====================================================================================
// Dragons

// サラマンダ: a fire salamander, flat and spotted, a flame on its tail tip.
const SALAMANDER = model((m) => {
  m.scale = 1.3;
  m.ell(0, 1, 2.6, 2.6, 5.6, 1.8, 'b');
  for (const [x, y] of [[1.4, -1.6], [-1.6, 0.6], [1.2, 2.6], [-1, 4.4]]) m.ell(x, y, 4, 0.8, 0.8, 0.5, 'y');
  m.pair('leg', [2.2, -2, 2], () => m.limb(2.2, -2, 2, 0.6, 4, -2.6, 0.4, 0.4, 'b'));
  m.pair('hind', [2.2, 3.4, 2], () => m.limb(2.2, 3.4, 2, 0.6, 4, 4, 0.4, 0.4, 'b'));
  m.part('tail', [0, 6, 2.4], () => {
    m.limb(0, 6, 2.4, 1.2, 0, 10, 3, 0.5, 'b');
    m.ell(0, 10.6, 4, 1, 1, 1.8, 'r');
    m.ell(0, 10.6, 4.4, 0.5, 0.5, 1, 'y');
  });
  m.part('head', [0, -4, 3], () => {
    m.ell(0, -5, 3.2, 2.4, 2.4, 1.8, 'b');
  });
  m.sym(() => m.paintFront(1, 3.8, 'k', 0.8, 0.8));
  m.paintFront(-1, 2.4, 'o', 2, 0.3);
  m.idle = (t) => ({ ...quad(t, 0.3), tail: { rz: 0.3 * sn(t) }, head: { rz: 0.1 * sn(t, 1, 0.3) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.3 * w + 0.3 * h }, '*': { dy: 3 * w - 8 * h }, tail: { rx: 0.5 * h } };
  };
});

// カメリュウ: a dragon turtle, a dragon's head on a spiked shell.
const DRAGONTURTLE = model((m) => {
  m.ell(0, 1, 6.6, 6, 6.6, 4.6, 'd');
  for (const [x, y] of [[0, -1], [0, 2.6], [-3, 0.6], [3, 0.6], [-2, 4], [2, 4]]) m.cone(x, y, 9, 12.4, 1.2, 'l');
  m.ell(0, 1, 3, 6, 6.4, 1.6, 'l');
  m.pair('leg', [4.6, -2.6, 3], () => m.ell(5, -2.6, 2, 1.8, 2, 2, 'b'));
  m.pair('hind', [4.6, 4.6, 3], () => m.ell(5, 4.6, 2, 1.8, 2, 2, 'b'));
  m.part('head', [0, -5, 6], () => {
    m.limb(0, -5, 6, 1.8, 0, -7, 9, 1.4, 'b');
    m.ell(0, -8.4, 10, 2, 2.6, 1.6, 'b');
    m.sym(() => m.limb(1, -7.4, 11.4, 0.4, 2.4, -5.4, 13, 0.2, 'y'));
    m.sym(() => m.limb(1.4, -10, 9.4, 0.15, 3, -11, 8, 0.1, 'y'));
  });
  m.part('tail', [0, 7, 4], () => m.limb(0, 7, 4, 1.2, 0, 10.6, 2, 0.4, 'b'));
  m.sym(() => m.paintFront(0.8, 10.4, 'y', 0.8, 0.6));
  m.idle = (t) => ({ ...quad(t, 0.15), head: { rz: 0.1 * sn(t, 0.5), rx: 0.05 * sn(t) }, tail: { rz: 0.2 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { dy: 3 * w - 5 * h, rx: 0.3 * h }, '*': { dy: -3 * h } };
  };
});

// ツチリュウ: a great sandworm bursting from the ground, round mouth ringed with teeth.
const SANDWORM = model((m) => {
  m.ell(0, 0, 1, 8, 7, 1.2, 'n');
  for (const [x, y] of [[-5, -3], [5, -2], [4, 4], [-4, 4]]) m.ell(x, y, 2.2, 1.4, 1.2, 1, 'n');
  m.part('body', [0, 0, 1], () => {
    for (let i = 0; i < 7; i++) m.ell(0, -i * 0.5, 2.4 + i * 2.2, 3.4 - i * 0.05, 3.2, 1.4, i % 2 ? 'b' : 'l');
    m.ell(0, -3.6, 17.4, 3.6, 2, 3.6, 'b');
    m.ell(0, -4.8, 17.4, 2.6, 1, 2.6, 'o');
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      m.cone(Math.cos(a) * 2, -5.2, 17.4 + Math.sin(a) * 2, 17.4 + Math.sin(a) * 2 + 0.6, 0.35, 'w');
    }
  });
  m.idle = (t) => ({ body: { rz: 0.06 * sn(t), rx: 0.06 * sn(t, 1, 0.3), sz: 1 + 0.04 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { body: { rx: -0.2 * w + 0.6 * h, dy: -4 * h, sz: 1 + 0.1 * h } };
  };
});

// ステゴリュウ: a plated dragon, a row of great plates on its back and a spiked tail.
const STEGO = model((m) => {
  m.scale = 1.15;
  m.ell(0, 1.4, 6, 3.6, 6, 3.6, 'b');
  for (let i = 0; i < 6; i++) {
    const y = -2.6 + i * 1.8;
    const h = 3.6 - Math.abs(i - 2.4) * 0.6;
    m.beam(0, y, 8.4, 0, y + 0.4, 9.6 + h * 1.3, 2.6, 0.8, 'p', 1.6);
  }
  m.pair('leg', [2.6, -2, 4], () => m.limb(2.6, -2, 4, 1.2, 2.8, -2.2, 0.8, 1.1, 'b'));
  m.pair('hind', [2.6, 4.6, 4], () => m.limb(2.6, 4.6, 4, 1.5, 2.8, 4.8, 0.8, 1.3, 'b'));
  m.part('tail', [0, 7, 5.6], () => {
    m.limb(0, 7, 5.6, 1.3, 0, 11.6, 4, 0.5, 'b');
    m.sym(() => m.limb(0.3, 10.6, 4.4, 0.25, 2, 11.6, 6.6, 0.15, 'w'));
  });
  m.part('head', [0, -4, 4.4], () => {
    m.limb(0, -4, 4.4, 1.2, 0, -6, 3.6, 1, 'b');
    m.ell(0, -7, 3.6, 1.3, 1.8, 1.1, 'b');
  });
  m.sym(() => m.paintFront(0.4, 4, 'k', 0.6, 0.5));
  m.idle = (t) => ({ ...quad(t, 0.15), tail: { rz: 0.3 * sn(t) }, head: { rx: 0.06 * sn(t), rz: 0.06 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { tail: { rz: 1.2 * w - 2.4 * h }, '*': { rz: -0.5 * w + 1 * h } };
  };
});

// ラプトン: a swift raptor on two legs, a sickle claw raised, feathered arms.
const RAPTOR = model((m) => {
  m.scale = 1.3;
  m.pair('leg', [1.6, 1, 6], () => {
    m.limb(1.6, 1, 6, 1.1, 1.8, 2, 3, 0.7, 'b');
    m.limb(1.8, 2, 3, 0.6, 1.8, 0, 0.4, 0.4, 'b');
    m.limb(1.8, 0, 0.8, 0.25, 1.8, -1.4, 2, 0.15, 'w');
  });
  m.ell(0, 1.4, 7.4, 2.2, 4, 2.4, 'b');
  m.tint(-3, -3, 8.6, 3, 6, 10, 'd');
  m.part('tail', [0, 4.6, 7.6], () => m.limb(0, 4.6, 7.6, 1.2, 0, 11, 8.6, 0.3, 'b'));
  m.pair('arm', [1.6, -1.6, 7.6], () => {
    m.limb(1.6, -1.6, 7.6, 0.4, 2.4, -3.6, 6, 0.3, 'b');
    m.beam(1.8, -1.6, 7.8, 2.6, -2.2, 5.2, 1, 0.3, 'p', 0.8);
  });
  m.part('head', [0, -2.4, 9], () => {
    m.limb(0, -2.4, 8.6, 0.9, 0, -3.6, 11.4, 0.7, 'b');
    m.ell(0, -5, 11.8, 1.2, 2.4, 1.1, 'b');
    m.ell(0, -1.6, 12.6, 0.6, 1.4, 0.8, 'p');
  });
  m.sym(() => m.paintFront(0.6, 12.2, 'y', 0.6, 0.5));
  m.idle = (t) => ({ ...walk(t, { leg: 0.3, lift: 0.6, arm: 0.2, bob: 0.4 }), tail: { rz: 0.25 * sn(t) }, head: { rz: 0.15 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'leg.R': { rx: 0.6 * w - 1.6 * h }, 'arm.R': { rx: -1 * h }, 'arm.L': { rx: -1 * h }, '*': { dy: -9 * h, dz: 4 * h, rx: 0.2 * h } };
  };
});

// ティラノ: the tyrant dragon, a huge head of teeth, tiny arms, a heavy tail.
const TREX = model((m) => {
  m.scale = 1.25;
  m.pair('leg', [2.6, 1.6, 8], () => {
    m.limb(2.6, 1.6, 8, 2, 3, 2.6, 3.4, 1.2, 'b');
    m.limb(3, 2.6, 3.4, 1, 3, 0.6, 0.6, 0.8, 'b');
    m.ell(3, -0.6, 0.5, 1.2, 1.8, 0.5, 'd');
  });
  m.ell(0, 2, 10, 3.6, 5.6, 3.6, 'b');
  m.ell(0, -1, 10, 2.6, 2.6, 3, 'l');
  m.part('tail', [0, 6.6, 9.6], () => m.limb(0, 6.6, 9.6, 2.2, 0, 13, 6, 0.6, 'b'));
  m.pair('arm', [2.6, -2, 11], () => m.limb(2.6, -2, 11, 0.5, 3, -3.6, 9.6, 0.4, 'b'));
  m.part('head', [0, -2.6, 13], () => {
    m.limb(0, -2.4, 12, 2.4, 0, -4, 16, 2.2, 'b');
    m.ell(0, -6.4, 17, 3, 4.2, 2.6, 'b');
    m.ell(0, -7, 14.8, 2.4, 3.4, 1, 'l'); // jaw
    m.tint(-3.4, -11, 15.6, 3.4, -4, 16.2, 'o');
    m.sym(() => {
      for (const y of [-9.6, -8.4, -7.2, -6]) m.cone(2.2, y, 15.8, 15.2, 0.35, 'w');
    });
  });
  m.sym(() => m.paintFront(1.6, 18, 'y', 0.8, 0.6));
  m.sym(() => m.paintFront(1.9, 18, 'k', 0.4, 0.6));
  m.idle = (t) => ({ ...walk(t, { leg: 0.15, lift: 0.5, arm: 0.3, bob: 0.5 }), head: { rx: 0.06 * sn(t, 2), rz: 0.05 * sn(t, 0.5) }, tail: { rz: 0.2 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.4 * w + 0.7 * h, dy: -3 * h }, tail: { rx: -0.3 * w }, '*': { dy: -5 * h, rx: -0.1 * w + 0.15 * h } };
  };
});

export const NEW_MODELS_6: Record<string, Voxels> = {
  urchin: URCHIN,
  starfish: STARFISH,
  seahorse: SEAHORSE,
  catfish: CATFISH,
  sunfish: SUNFISH,
  seal: SEAL,
  orca: ORCA,
  windchime: WINDCHIME,
  giantskull: GIANTSKULL,
  longneck: LONGNECK,
  ghostship: GHOSTSHIP,
  wall: WALL,
  teruteru: TERUTERU,
  kettle: KETTLE,
  scissors: SCISSORS,
  drum: DRUM,
  scales: SCALES,
  dice: DICE,
  musicbox: MUSICBOX,
  stonehead: STONEHEAD,
  scarecrow: SCARECROW,
  hannya: HANNYA,
  lamia: LAMIA,
  lizardman: LIZARDMAN,
  genie: GENIE,
  chimera: CHIMERA,
  salamander: SALAMANDER,
  dragonturtle: DRAGONTURTLE,
  sandworm: SANDWORM,
  stego: STEGO,
  raptor: RAPTOR,
  trex: TREX,
};
