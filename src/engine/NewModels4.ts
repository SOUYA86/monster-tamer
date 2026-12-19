// Models for species that used to share a body with another (or looked almost the same as one):
// each now has a shape of its own. Same conventions as NewModels.ts.
import type { Voxels } from './Voxel';
import { TAU, sn, windUp, strike, model, eyes, walk, hopAttack, pose2 } from './NewModels';

// ホノオゼリー: a tall teardrop of jelly whose top licks up like a flame, on a little pool of fire.
const FLAMEJELLY = model((m) => {
  m.ell(0, 0, 0.6, 6, 5.6, 0.6, 'y');
  m.lathe(0, 0, [[0.6, 4.8], [3, 5.4], [6, 4.8], [9, 3.4], [11.4, 1.8]], 'b');
  m.part('flame', [0, 0, 11], () => {
    m.cone(0, 0, 10.6, 17.4, 2, 'b');
    m.cone(-1.8, 0.4, 9.4, 14.6, 1.3, 'r');
    m.cone(1.8, 0.4, 9.4, 15, 1.3, 'r');
    m.cone(0, -0.6, 11, 15, 1, 'y');
  });
  m.ell(0, -2.4, 4, 3.4, 2.8, 2.6, 'y'); // the glowing core seen through the front
  eyes(m, 5.6, 1.2, 'w', 'k');
  m.paintFront(-1, 3.4, 'o', 2, 0.6);
  m.idle = (t) => ({ '*': { sz: 1 + 0.05 * sn(t, 2), sx: 1 - 0.03 * sn(t, 2) }, flame: { rz: 0.15 * sn(t, 1.5), sx: 1 + 0.12 * sn(t, 3), sz: 1 + 0.15 * sn(t, 2.2) } });
  m.attack = (t) => ({ ...hopAttack(6)(t), flame: { sz: 1 + 0.5 * windUp(t), rx: 0.6 * strike(t) } });
});

// キンプルン: a legendary golden orb of jelly floating on little angel wings, a ring of light over it.
const GOLDORB = model((m) => {
  m.part('body', [0, 0, 9], () => {
    m.ell(0, 0, 9, 5.2, 5, 5, 'b');
    m.ell(0, 0, 9, 5.4, 5.2, 0.8, 'l'); // a gold band
    m.ell(-2, -3.4, 11.4, 1.2, 0.8, 1.2, 'w');
  });
  m.pair('wing', [4, 1, 10], () => {
    for (let i = 0; i < 3; i++) m.ell(6 + i * 1.6, 1.4, 11.4 - i * 0.6, 1.4, 0.7, 2.6 - i * 0.4, 'w');
  });
  m.part('halo', [0, 0, 16], () => {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      m.ell(Math.cos(a) * 3.2, Math.sin(a) * 2.2, 16.4, 0.7, 0.7, 0.5, 'y');
    }
  });
  m.ell(0, 0, 0.6, 3.6, 3.4, 0.5, 'o'); // its shadow on the ground
  eyes(m, 9.4, 1.4);
  m.paintFront(-1, 7.4, 'k', 2, 0.6);
  m.idle = (t) => ({ body: { dz: 1 * sn(t) }, 'wing.R': { ry: 0.4 * sn(t, 2), dz: 1 * sn(t) }, 'wing.L': { ry: -0.4 * sn(t, 2), dz: 1 * sn(t) }, halo: { dz: 1 * sn(t), rz: t * TAU } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { body: { dy: -8 * h, sz: 1 - 0.15 * w }, 'wing.R': { ry: 0.8 * w, dy: -8 * h }, 'wing.L': { ry: -0.8 * w, dy: -8 * h }, halo: { dy: -8 * h, sx: 1 + 0.4 * h, sy: 1 + 0.4 * h } };
  };
});

// イヤシズク: a single water drop, pointed on top, with a sprout of healing leaves.
const DROPLET = model((m) => {
  m.lathe(0, 0, [[0, 2.6], [1.4, 4.4], [4, 5.2], [7, 4.2], [10, 2.4], [13, 0.4]], 'b');
  m.ell(-1.8, -3.4, 7.6, 0.9, 0.8, 1.6, 'w');
  m.part('sprout', [0, 0, 13], () => {
    m.rod(0, 0, 12.4, 0, 0, 15, 0.35, 'g');
    m.sym(() => m.ell(1.4, 0, 15.4, 1.4, 0.5, 0.7, 'g'));
  });
  m.part('drops', [0, 0, 6], () => {
    for (const [x, z] of [[-6.4, 9], [6.6, 7], [5, 13]]) m.lathe(x, 0, [[z, 0.8], [z + 1, 0.6], [z + 2, 0]], 'l');
  });
  eyes(m, 5.6, 1.2);
  m.sym(() => m.paintFront(3, 4.6, 'q', 1, 0.5));
  m.paintFront(-0.6, 3.8, 'k', 1.2, 0.5);
  m.idle = (t) => ({ '*': { sz: 1 + 0.06 * sn(t), sx: 1 - 0.04 * sn(t) }, sprout: { rz: 0.15 * sn(t) }, drops: { rz: 0.4 * t * TAU, dz: 0.6 * sn(t, 1, 0.3) } });
  m.attack = (t) => ({ ...hopAttack(6)(t), sprout: { sz: 1 + 0.4 * strike(t) } });
});

// ドクヌマ: a living swamp: a wide puddle with bubbles, two eye stalks and a reaching hand.
const SWAMP = model((m) => {
  m.ell(0, 0, 1, 9, 7.4, 1.2, 'b');
  m.ell(-1, 0.6, 2, 6, 5, 1.6, 'b');
  for (const [x, y, r] of [[-5.6, -2, 1.2], [4.4, 2.6, 1.4], [5.8, -3.4, 0.8], [-3, 4, 0.9]]) m.ell(x, y, 2.6, r, r, r, 'l');
  m.pair('stalk', [1.8, -1, 2], () => {
    m.limb(1.8, -1, 2, 0.7, 2.2, -1.6, 7, 0.5, 'b');
    m.ell(2.2, -1.8, 7.8, 1.3, 1.1, 1.3, 'w');
    m.ell(2.2, -2.8, 7.8, 0.6, 0.4, 0.7, 'k');
  });
  m.part('hand', [-4, -3, 2], () => {
    m.limb(-4, -3, 2, 1.1, -4.6, -4.4, 7.6, 0.9, 'd');
    for (const [dx, dz] of [[-1, 9.6], [0, 10], [1, 9.4]]) m.limb(-4.6, -4.4, 8, 0.4, -4.6 + dx, -4.8, dz, 0.3, 'd');
  });
  m.idle = (t) => ({ 'stalk.R': { rz: 0.2 * sn(t), dz: 0.4 * sn(t, 1, 0.2) }, 'stalk.L': { rz: -0.2 * sn(t, 1, 0.3) }, hand: { rx: 0.2 * sn(t), rz: 0.2 * sn(t, 0.5) }, '*': { sx: 1 + 0.03 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { hand: { rx: 0.5 * w - 1 * h, dy: -5 * h, dz: 2 * w }, '*': { sy: 1 + 0.2 * h, dy: -4 * h } };
  };
});

// ヤミネズミ: a night rat standing up in a hooded scarf, big round ears, a long tail and a dagger.
const NIGHTRAT = model((m) => {
  m.pair('leg', [1.4, 0.4, 3.6], () => {
    m.limb(1.4, 0.4, 3.6, 0.9, 1.6, 0, 0.8, 0.8, 'b');
    m.ell(1.6, -1, 0.4, 0.8, 1.6, 0.4, 'p');
  });
  m.part('tail', [0, 2.4, 4], () => {
    m.limb(0, 2.4, 4, 0.5, 0, 7, 3, 0.4, 'p');
    m.limb(0, 7, 3, 0.4, 0, 8.6, 8, 0.25, 'p');
  });
  m.lathe(0, 0, [[3, 2.8], [6, 3], [9, 2.4]], 'b');
  m.lathe(0, 0, [[8, 3.2], [9.4, 3.4], [10, 2.6]], 'k'); // the scarf
  m.part('scarf', [0, 2, 9], () => m.beam(0, 2.4, 9.4, -1, 6, 7, 1.6, 0.4, 'k', 1));
  m.pair('arm', [2.6, 0, 8.4], () => m.limb(2.6, 0, 8.4, 0.6, 3.4, -1.6, 6.6, 0.5, 'b'));
  m.part('arm.R', [2.6, 0, 8.4], () => m.beam(3.6, -2, 6.6, 3.6, -5.6, 7.4, 1, 0.3, 't', 1));
  m.part('head', [0, 0, 10], () => {
    m.ell(0, -0.6, 12, 2.6, 2.6, 2.2, 'b');
    m.limb(0, -2.6, 11.6, 1.2, 0, -4.8, 11.2, 0.5, 'b');
    m.ell(0, -5.2, 11.2, 0.5, 0.5, 0.5, 'p');
    m.sym(() => {
      m.ell(2.6, 0, 14.6, 1.8, 0.5, 1.8, 'b');
      m.ell(2.6, -0.3, 14.6, 1.2, 0.3, 1.2, 'p');
    });
    m.tint(-3, -4, 12.2, 3, -1, 13, 'k'); // a mask across the eyes
  });
  m.sym(() => m.paintFront(0.6, 12.2, 'y', 0.8, 0.6));
  m.idle = (t) => pose2(walk(t, { leg: 0.3, lift: 0.6, arm: 0.2, bob: 0.3 }), { tail: { rz: 0.4 * sn(t) }, scarf: { rz: 0.3 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: 0.8 * w - 1.6 * h }, scarf: { rx: 0.6 * h }, '*': { dy: 3 * w - 9 * h, dz: 2 * h } };
  };
});

// ガマオウ: a huge toad sitting up like a wrestler, arms folded, a thick rope belt and warts.
const SUMOTOAD = model((m) => {
  m.pair('leg', [3.4, 0, 3], () => m.ell(4, -1, 2.4, 2.6, 3.6, 2.4, 'b'));
  m.ell(0, 0.4, 8, 6.4, 5.4, 6.4, 'b');
  m.ell(0, -2.6, 7, 4.6, 3, 4.8, 'l');
  m.lathe(0, 0.4, [[5, 6.6], [6.4, 6.8]], 'w'); // the rope belt
  m.ell(0, -6, 5.6, 1, 0.8, 1.6, 'w');
  for (const [x, z] of [[-4.6, 11], [4.2, 12.6], [-2, 13.6], [5.4, 9.2], [-5.6, 8]]) m.ell(x, -1, z, 0.8, 0.8, 0.8, 'd');
  m.pair('arm', [5, -1, 10], () => {
    m.limb(5, -1, 10, 1.6, 3, -4.6, 9, 1.3, 'b');
    m.limb(3, -4.6, 9, 1.3, -1, -5, 9.4, 1.1, 'b');
  });
  m.part('head', [0, 0, 13], () => {
    m.ell(0, -0.4, 15, 5, 4.2, 2.8, 'b');
    m.sym(() => {
      m.ell(2.6, -3, 17.4, 1.7, 1.5, 1.7, 'b');
      m.ell(2.6, -4.2, 17.6, 1.1, 0.6, 1.1, 'y');
      m.ell(2.6, -4.7, 17.6, 0.5, 0.3, 0.8, 'k');
    });
  });
  m.paintFront(-3.6, 14, 'o', 7.2, 0.6);
  m.sym(() => m.paintFront(1.6, 17, 'y', 2, 1.6));
  m.sym(() => m.paintFront(2.2, 17, 'k', 0.8, 1.4));
  m.idle = (t) => ({ head: { rz: 0.05 * sn(t) }, '*': { sz: 1 + 0.03 * sn(t), sx: 1 + 0.02 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: -1.4 * w + 1.4 * h, dy: -2 * h }, 'arm.L': { rx: -1.4 * w + 1.4 * h, dy: -2 * h }, '*': { dz: 5 * w * (1 - h), dy: -6 * h, sz: 1 - 0.15 * h } };
  };
});

// チスイコウモリ: a big vampire bat standing up, wings wrapped around it like a cloak, fangs out.
const VAMPBAT = model((m) => {
  m.pair('leg', [1.2, 0, 2.6], () => m.limb(1.2, 0, 2.6, 0.5, 1.4, -0.6, 0.4, 0.4, 'd'));
  m.ell(0, 0.4, 7.4, 3.2, 2.8, 4.6, 'b');
  m.ell(0, -1.8, 8, 2, 1.2, 3, 'l');
  m.pair('wing', [2.6, 0.4, 11.4], () => {
    m.limb(2.6, 0.4, 11.4, 0.5, 5.4, 0.4, 13.6, 0.4, 'd');
    m.hull(4.6, 1, [[2.6, 1.2, 2], [7, 2, 2.4], [12, 1.2, 2]], 'd');
    m.cone(5.4, 0.4, 13.6, 15.4, 0.4, 'k');
  });
  m.part('head', [0, 0, 11.6], () => {
    m.ell(0, -1.4, 13.4, 2.6, 2.4, 2.2, 'b');
    m.sym(() => m.cone(1.8, -1, 14.6, 19, 1.2, 'b'));
    m.ell(0, -3.6, 13, 1, 0.6, 0.7, 'd');
    m.sym(() => m.cone(0.6, -3.4, 12, 10.6, 0.35, 'w'));
  });
  m.sym(() => m.paintFront(0.5, 13.8, 'y', 1, 1));
  m.sym(() => m.paintFront(0.8, 13.9, 'k', 0.5, 0.7));
  m.idle = (t) => ({ 'wing.R': { rz: 0.1 * sn(t), ry: 0.1 * sn(t) }, 'wing.L': { rz: -0.1 * sn(t), ry: -0.1 * sn(t) }, head: { rz: 0.1 * sn(t, 0.5) }, '*': { dz: 0.3 * Math.abs(sn(t)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'wing.R': { ry: 1.2 * w, rz: 0.4 * w }, 'wing.L': { ry: -1.2 * w, rz: -0.4 * w }, head: { rx: 0.5 * h }, '*': { dy: -8 * h, dz: 4 * w } };
  };
});

// ドクガ: a poison butterfly at rest, its wings held up together, great eye spots on them.
const BUTTERFLY = model((m) => {
  m.pair('leg', [1, -0.6, 2], () => {
    m.rod(0.6, -1.6, 3, 2, -2.4, 0, 0.25, 'k');
    m.rod(0.6, 1, 3, 2, 1.8, 0, 0.25, 'k');
  });
  m.ell(0, 0, 3.6, 1.2, 4.4, 1.2, 'd');
  m.ell(0, -4.6, 4.2, 1.2, 1.2, 1.2, 'd');
  m.sym(() => m.rod(0.5, -5.4, 5, 2, -8, 8.6, 0.2, 'k'));
  m.pair('wing', [0.4, -0.4, 4.4], () => {
    m.beam(0.8, -1.6, 4.6, 6.4, -1.6, 15, 8.4, 0.6, 'b');
    m.beam(0.8, 2.6, 4.2, 5.4, 2.6, 9.6, 4.4, 0.6, 'b');
    m.ell(4.6, -2.2, 11.6, 1.6, 1.8, 1.6, 'y');
    m.ell(4.8, -2.2, 11.4, 1.1, 1.1, 1.1, 'k');
    m.ell(3.6, 2.6, 7.6, 1, 1.2, 1, 'p');
    m.tint(5.2, -7, 13.6, 8, 3, 16, 'd');
  });
  m.sym(() => m.paintFront(0.4, 4.4, 'r', 0.6, 0.6));
  m.idle = (t) => ({ 'wing.R': { ry: -0.3 * Math.max(0, sn(t, 1.5)) }, 'wing.L': { ry: 0.3 * Math.max(0, sn(t, 1.5)) }, '*': { dz: 0.4 * Math.abs(sn(t)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'wing.R': { ry: -1.2 * w - 0.4 * h }, 'wing.L': { ry: 1.2 * w + 0.4 * h }, '*': { dy: -6 * h, dz: 4 * w } };
  };
});

// イバラヅタ: a knot of thorny vines rising from the roots, one great eye in the middle.
const THORNKNOT = model((m) => {
  m.ell(0, 0, 0.6, 5.6, 5, 0.8, 'n');
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    m.part(`vine${i}`, [Math.cos(a) * 2, Math.sin(a) * 2, 1], () => {
      const x = Math.cos(a) * 4.6;
      const y = Math.sin(a) * 4;
      m.limb(Math.cos(a) * 2, Math.sin(a) * 2, 1, 1.2, x, y, 8, 0.9, 'b');
      m.limb(x, y, 8, 0.9, x * 0.6, y * 0.4, 15, 0.4, 'b');
      for (const k of [0.3, 0.55, 0.8]) m.cone(Math.cos(a) * 2 + (x - Math.cos(a) * 2) * k + Math.cos(a) * 0.9, Math.sin(a) * 2 + (y - Math.sin(a) * 2) * k + Math.sin(a) * 0.9, 1 + 7 * k, 2.2 + 7 * k, 0.4, 'o');
    });
  }
  m.ell(0, 0, 7.6, 3.2, 3, 3.4, 'd');
  m.ell(0, -2.4, 7.8, 2, 1, 2, 'w');
  m.ell(0, -3.1, 7.8, 1, 0.5, 1.6, 'p');
  m.ell(0, -3.4, 7.8, 0.4, 0.3, 1, 'k');
  m.idle = (t) => {
    const p: Record<string, { rz?: number; rx?: number }> = {};
    for (let i = 0; i < 5; i++) p[`vine${i}`] = { rz: 0.1 * sn(t, 1, i * 0.2), rx: 0.08 * sn(t, 1, i * 0.3) };
    return p;
  };
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    const p: Record<string, { rx?: number; dy?: number }> = { '*': { dy: -3 * h } };
    for (let i = 0; i < 5; i++) p[`vine${i}`] = { rx: 0.4 * w - 0.9 * h, dy: -2 * h };
    return p;
  };
});

// ヒカリゴケ: a round mossy stone with glowing spots, peeking eyes under the moss.
const MOSSROCK = model((m) => {
  m.ell(0, 0, 4, 5.6, 5, 4.2, 'd');
  m.ell(0, 0.4, 6, 5.8, 5.2, 3.6, 'b');
  for (const [x, y, z] of [[-3, -3.4, 7.4], [2.6, -3.6, 8.6], [0, -2.6, 9.6], [4.4, -1, 6.8], [-4.4, 0, 8], [1, 2, 9.6]]) m.ell(x, y, z, 0.7, 0.7, 0.7, 'y');
  m.part('spores', [0, 0, 11], () => {
    for (const [x, y, z] of [[-3, -1, 12], [2.6, 0, 13.4], [0, -1, 15], [-1.6, 1, 16.6]]) m.ell(x, y, z, 0.45, 0.45, 0.45, 'y');
  });
  m.sym(() => m.paintFront(1.4, 3.6, 'w', 1.2, 0.8));
  m.sym(() => m.paintFront(1.8, 3.6, 'k', 0.5, 0.8));
  m.idle = (t) => ({ '*': { sz: 1 + 0.03 * sn(t) }, spores: { dz: 2 * ((t * 1) % 1), rz: 0.3 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { spores: { dy: -8 * h, sx: 1 + 0.6 * h }, '*': { sz: 1 - 0.12 * w, dy: -4 * h } };
  };
});

// マドイダケ: three mushrooms growing on a log, swirly caps that make you dizzy to look at.
const MUSHCLUSTER = model((m) => {
  m.part('log', [0, 0, 1], () => {
    m.beam(-7, 1, 1.6, 7, 1, 1.6, 3.2, 3.2, 'n');
    m.sym(() => m.cyl(7, 1, 0, 3.2, 1.2, 'y'));
  });
  const shroom = (name: string, x: number, h: number, r: number): void => {
    m.part(name, [x, 0, 3], () => {
      m.cyl(x, 0, 3, 3 + h, r * 0.4, 'w');
      m.ell(x, 0, 3 + h, r, r, r * 0.6, 'b');
      m.tint(x - r, -r - 1, 3 + h - 0.4, x + r, r, 3 + h, 'd');
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        m.ell(x + Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, 3 + h + r * 0.45, 0.5, 0.5, 0.4, i % 2 ? 'w' : 'p');
      }
    });
  };
  shroom('cap0', -4.4, 5, 2.6);
  shroom('cap1', 0.4, 9, 3.6);
  shroom('cap2', 4.6, 6, 2.4);
  m.sym(() => m.paintFront(0.6, 7.6, 'k', 0.6, 0.8));
  m.idle = (t) => ({ cap0: { rz: 0.15 * sn(t, 1) }, cap1: { rz: 0.1 * sn(t, 1, 0.3) }, cap2: { rz: 0.15 * sn(t, 1, 0.6) }, '*': { dz: 0.2 * Math.abs(sn(t)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { cap0: { rx: -0.8 * h }, cap1: { rx: 0.3 * w - 0.8 * h }, cap2: { rx: -0.8 * h }, '*': { dy: -5 * h, dz: 2 * w } };
  };
});

// ヨロイムシ: a pill bug, a high arch of armored bands; it rolls into a ball to charge.
const PILLBUG = model((m) => {
  for (let i = 0; i < 7; i++) {
    const y = -4.8 + i * 1.6;
    const r = 4.4 - Math.abs(i - 3) * 0.5;
    m.ell(0, y, 2.4, r, 1, r * 0.9, i % 2 ? 'b' : 'l');
  }
  m.ell(0, 0, 0.8, 4, 6, 0.8, 'd');
  m.pair('leg', [2.6, 0, 1], () => {
    for (const y of [-3, -1, 1, 3]) m.rod(2.6, y, 1, 3.6, y - 0.4, 0, 0.3, 'k');
  });
  m.part('head', [0, -5.6, 2.4], () => {
    m.ell(0, -6.6, 2.4, 2.4, 1.2, 1.8, 'd');
    m.sym(() => m.rod(1, -7.4, 3, 3, -9.4, 5, 0.25, 'd'));
  });
  m.sym(() => m.paintFront(0.6, 2.8, 'w', 0.8, 0.8));
  m.sym(() => m.paintFront(0.8, 2.9, 'k', 0.4, 0.5));
  m.idle = (t) => ({ 'leg.R': { rx: 0.3 * sn(t, 4) }, 'leg.L': { rx: -0.3 * sn(t, 4) }, head: { rz: 0.1 * sn(t) }, '*': { dz: 0.2 * Math.abs(sn(t, 2)) } });
  m.attack = (t) => {
    const h = strike(t);
    const ball = Math.max(windUp(t), h);
    return { head: { rx: -1.4 * ball, dy: 2 * ball, dz: 2 * ball }, '*': { sy: 1 - 0.35 * ball, sz: 1 + 0.25 * ball, rx: -TAU * h, dy: -9 * h, dz: 2 * ball } };
  };
});

// キンギョオウ: a fancy goldfish floating upright: bubble eyes, a crown-like head and a great flowing tail.
const GOLDFISH = model((m) => {
  m.ell(0, 0, 10, 3.4, 4.4, 4.2, 'b');
  m.ell(0, -1.4, 8.6, 2.6, 2.6, 2.6, 'w');
  m.ell(0, -3, 12.6, 2.6, 1.6, 2.2, 'p'); // the bumpy hood
  m.sym(() => {
    m.ell(2.6, -2.8, 11, 1.3, 1.3, 1.3, 'w');
    m.ell(2.9, -3.8, 11, 0.6, 0.5, 0.6, 'k');
  });
  m.part('tail', [0, 4, 10], () => {
    m.sym(() => m.beam(0.6, 4, 10, 4.6, 9, 5, 5, 0.4, 'b', 2));
    m.sym(() => m.beam(0.6, 4, 10.6, 3.6, 9.6, 14, 4, 0.4, 'l', 2));
  });
  m.pair('fin', [3, 0, 8], () => m.beam(3, 0, 8, 5.4, 0.4, 5.4, 2.4, 0.4, 'l', 1));
  m.beam(0, 0, 14, 0, 3, 17.4, 2.6, 0.5, 'l', 1.4);
  m.part('bubbles', [0, -4, 15], () => {
    for (const [x, z, r] of [[-1, 16, 0.8], [0.6, 18.4, 0.6], [-0.4, 20.4, 0.45]]) m.ell(x, -4, z, r, r, r, 'w');
  });
  m.paintFront(-0.6, 9.4, 'k', 1.2, 0.6);
  m.idle = (t) => ({ tail: { rz: 0.25 * sn(t, 1.5), sx: 1 + 0.08 * sn(t, 3) }, 'fin.R': { ry: 0.3 * sn(t, 2) }, 'fin.L': { ry: -0.3 * sn(t, 2) }, bubbles: { dz: 2 * (t % 1) }, '*': { dz: 1 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { tail: { rz: 0.6 * sn(t, 4) }, bubbles: { dy: -8 * h }, '*': { dy: 3 * w - 8 * h, rx: 0.2 * h } };
  };
});

// コケイワオ: a great round boulder on stubby legs, overgrown with moss and little flowers.
const BOULDER = model((m) => {
  m.pair('leg', [3, 0, 3], () => m.ell(3.6, -0.4, 1.8, 2, 2.4, 1.8, 'd'));
  m.ell(0, 0.4, 9, 7, 6.2, 6.6, 'd');
  for (const [x, y, z] of [[-3.4, -3, 6], [3, -4, 9.6], [-1, -5, 11], [4.4, -2, 4.6]]) m.ell(x, y, z, 1.4, 1, 1.2, 'o');
  m.ell(0, 0.6, 13.4, 6.4, 5.6, 3.2, 'b'); // the moss cap
  for (const [x, y, c] of [[-3, -2, 'p'], [2, -3, 'y'], [0, 2, 'p'], [3.8, 1, 'w']] as Array<[number, number, string]>) m.ell(x, y, 16.4, 0.8, 0.8, 0.6, c);
  m.pair('arm', [6, 0, 9], () => m.ell(7.6, -0.6, 7, 1.8, 1.8, 2.4, 'd'));
  m.sym(() => m.paintFront(1.4, 9.4, 'y', 1.4, 1));
  m.paintFront(-2, 7, 'o', 4, 0.6);
  m.idle = (t) => ({ ...walk(t, { leg: 0.2, lift: 0.5, arm: 0.2, bob: 0.4 }), '*': { rz: 0.04 * sn(t), dz: 0.3 * Math.abs(sn(t)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: -1.4 * w + 1.6 * h }, 'arm.L': { rx: -1.4 * w + 1.6 * h }, '*': { dz: 3 * w, dy: -5 * h, sz: 1 - 0.1 * h } };
  };
});

// ゼニバコ: a piggy bank come alive, a coin slot on its back and gold coins spilling out.
const PIGGYBANK = model((m) => {
  m.ell(0, 0.6, 6.4, 4.6, 6, 4.6, 'b');
  m.box(-0.4, -1, 10.6, 0.4, 3, 11.4, 'o'); // the coin slot
  m.pair('leg', [2.6, -2.6, 2], () => m.cyl(2.6, -2.6, 0, 3, 1.1, 'b'));
  m.pair('hind', [2.6, 3.6, 2], () => m.cyl(2.6, 3.6, 0, 3, 1.1, 'b'));
  m.ell(0, -5.4, 6, 2, 1, 1.6, 'l'); // snout
  m.sym(() => m.paintFront(0.4, 5.6, 'o', 0.6, 0.8));
  m.sym(() => m.cone(2.6, -2.6, 9.6, 12, 1.2, 'b'));
  m.part('tail', [0, 6.6, 7], () => m.limb(0, 6.6, 7, 0.4, 0, 7.6, 8.6, 0.3, 'l'));
  m.part('coins', [0, 0, 12], () => {
    for (const [x, y, z] of [[-1.6, 0, 13.4], [1.4, 1, 15], [0, -0.6, 17]]) m.cyl(x, y, z, z + 0.4, 1, 'y');
  });
  m.sym(() => m.paintFront(1.8, 7.6, 'k', 0.8, 0.8));
  m.sym(() => m.paintFront(3, 6.4, 'q', 0.8, 0.5));
  m.idle = (t) => {
    const s = sn(t, 2);
    return { 'leg.R': { rx: -0.3 * s }, 'leg.L': { rx: 0.3 * s }, 'hind.R': { rx: 0.3 * s }, 'hind.L': { rx: -0.3 * s }, coins: { dz: 1 * Math.abs(sn(t)), rz: t * TAU }, tail: { rz: 0.5 * sn(t, 3) }, '*': { dz: 0.4 * Math.abs(s) } };
  };
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { coins: { dy: -9 * h, dz: 2 * h }, '*': { dy: 3 * w - 8 * h, rx: -0.15 * w + 0.15 * h } };
  };
});

// ウミオロチ: a great sea serpent: its humps arch out of the waves, a finned crest on its raised head.
const GREATSERPENT = model((m) => {
  m.ell(0, 0, 0.8, 10, 9, 1, 'p');
  for (const [x, y] of [[-7, 4], [6, 6], [-4, -6], [7, -4]]) m.ell(x, y, 1.6, 1.4, 1.2, 1, 'w');
  m.part('humps', [0, 4, 1], () => {
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      m.ell(-7 + u * 14, 6 - u * 1, 1 + Math.abs(Math.sin(u * Math.PI * 2)) * 4, 1.7, 1.7, 1.7, 'b');
    }
    for (const x of [-3.5, 3.5]) m.cone(x, 5.6, 5.6, 7.6, 0.8, 'd');
  });
  m.part('neck', [0, 0, 1], () => {
    m.limb(0, 1, 1, 2.4, 0, -1, 9, 2, 'b');
    m.limb(0, -1, 9, 2, 0, -2, 15, 1.8, 'b');
    m.hull(0, -1.6, [[2, 1.4, 1.6, 1.4], [14, 1.4, 1.6, 0.8]], 'l');
  });
  m.part('head', [0, -2, 15], () => {
    m.ell(0, -3.4, 16.6, 2.6, 3.4, 2.2, 'b');
    m.ell(0, -6.4, 16, 1.6, 1.6, 1.4, 'b');
    for (let i = 0; i < 4; i++) m.beam(0, -2 + i * 1.4, 18 - i * 0.6, 0, -1.4 + i * 1.6, 21.6 - i, 1.6, 0.5, 'd', 1);
    m.sym(() => m.beam(2, -2.6, 16.6, 4.6, -1, 17.6, 1.8, 0.4, 'd', 1));
  });
  m.sym(() => m.paintFront(1, 17, 'y', 0.8, 0.8));
  m.paintFront(-1.2, 15.4, 'o', 2.4, 0.5);
  m.idle = (t) => ({ neck: { rx: 0.06 * sn(t), rz: 0.08 * sn(t, 0.5) }, head: { rx: 0.08 * sn(t, 1, 0.2), rz: 0.08 * sn(t, 0.5), dz: 0.4 * sn(t) }, humps: { dx: 0.8 * sn(t), dz: 0.4 * sn(t, 1, 0.3) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { neck: { rx: -0.3 * w + 0.5 * h }, head: { rx: -0.3 * w + 0.6 * h, dy: -6 * h, dz: -5 * h }, humps: { dz: 1.5 * h } };
  };
});

// ヒョウリュウ: a long low ice dragon, crystals growing down its back, a fan of icicle horns.
const ICEDRAGON = model((m) => {
  m.ell(0, 2, 6, 4, 7.4, 3.4, 'b');
  m.ell(0, 0.6, 4.4, 3, 5.6, 1.6, 'l');
  for (let i = 0; i < 5; i++) m.cone(0, -2.6 + i * 2.2, 8.4 - Math.abs(i - 2) * 0.4, 13 - Math.abs(i - 2) * 1.2, 1.2, 'w');
  m.pair('leg', [3, -2.4, 4], () => m.limb(3, -2.4, 4, 1.4, 3.6, -3, 0.8, 1.2, 'b'));
  m.pair('hind', [3, 6, 4], () => m.limb(3, 6, 4, 1.6, 3.6, 6.4, 0.8, 1.3, 'b'));
  m.part('tail', [0, 9, 5], () => {
    m.limb(0, 9, 5, 1.6, 0, 13, 3, 0.8, 'b');
    m.cone(0, 13.6, 2.6, 6, 1, 'w');
  });
  m.part('head', [0, -4.4, 7], () => {
    m.limb(0, -4.4, 7, 1.8, 0, -6.4, 10.6, 1.5, 'b');
    m.ell(0, -8, 11.4, 2.2, 3, 1.8, 'b');
    m.ell(0, -10.4, 10.8, 1.4, 1.4, 1.1, 'l');
    for (const a of [-0.7, -0.25, 0.25, 0.7]) m.limb(Math.sin(a) * 1.2, -7.4, 12.6, 0.5, Math.sin(a) * 4.4, -5, 16.4, 0.2, 'w');
  });
  m.sym(() => m.paintFront(1, 11.6, 'p', 0.8, 0.6));
  m.idle = (t) => {
    const s = sn(t, 1);
    return { 'leg.R': { rx: -0.2 * s }, 'leg.L': { rx: 0.2 * s }, 'hind.R': { rx: 0.2 * s }, 'hind.L': { rx: -0.2 * s }, tail: { rz: 0.3 * sn(t) }, head: { rz: 0.08 * sn(t, 0.5), rx: 0.05 * sn(t, 1, 0.2) } };
  };
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.5 * w + 0.6 * h, dy: -3 * h }, tail: { rz: 0.5 * h }, '*': { dy: 3 * w - 7 * h } };
  };
});

// オウリュウ: the dragon king rearing up on its hind legs, great wings spread, sweeping horns and a mane.
const KINGDRAGON = model((m) => {
  m.pair('leg', [2.8, 1, 6], () => {
    m.limb(2.8, 1, 6, 2, 3.2, 0.2, 1.6, 1.4, 'b');
    m.ell(3.2, -1, 0.8, 1.4, 2, 0.8, 'd');
  });
  m.part('tail', [0, 4, 5], () => {
    m.limb(0, 4, 5, 2, 0, 9, 2, 1.2, 'b');
    m.limb(0, 9, 2, 1.2, 0, 12, 4, 0.5, 'b');
  });
  m.hull(0, 0.6, [[4, 4, 3.6], [9, 4.6, 4], [14, 3.6, 3.4], [17, 2.6, 2.6, -0.6]], 'b');
  m.hull(0, -1.6, [[5, 2.6, 1.4, 1], [15, 1.8, 1.2, 0.6]], 'l');
  m.pair('arm', [3.6, -0.6, 13], () => {
    m.limb(3.6, -0.6, 13, 1.1, 4.6, -3, 9.6, 0.9, 'b');
    for (const dx of [-0.6, 0.6]) m.cone(4.6 + dx, -3.8, 9.6, 8.4, 0.35, 'w');
  });
  m.pair('wing', [3, 2, 14.6], () => {
    m.limb(3, 2, 14.6, 0.8, 9.4, 3.4, 22, 0.6, 'd');
    for (let i = 0; i < 4; i++) m.beam(9.4, 3.4, 22, 4.6 + i * 1.8, 3.6, 10 + i * 1.4, 3.6, 0.4, i % 2 ? 'p' : 'd', 1.6);
  });
  m.part('head', [0, -0.6, 17], () => {
    m.ell(0, -1.4, 19.4, 2.6, 3, 2.4, 'b');
    m.ell(0, -4.2, 18.8, 1.8, 1.8, 1.4, 'b');
    m.sym(() => {
      m.limb(1.6, -0.4, 21, 0.6, 4, 1.4, 23.6, 0.4, 'y');
      m.limb(4, 1.4, 23.6, 0.4, 4.6, 0, 26.2, 0.2, 'y');
    });
    for (let i = 0; i < 5; i++) m.ell(0, 0.6 + i * 0.8, 21 - i * 1.2, 1.6, 1, 1.2, 'p'); // the mane
  });
  m.sym(() => m.paintFront(1, 19.8, 'r', 0.8, 0.6));
  m.paintFront(-1, 18, 'o', 2, 0.4);
  m.idle = (t) => ({ ...walk(t, { leg: 0.12, lift: 0.3, arm: 0.15, bob: 0.4 }), 'wing.R': { ry: 0.25 * sn(t) }, 'wing.L': { ry: -0.25 * sn(t) }, tail: { rz: 0.2 * sn(t) }, head: { rz: 0.05 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'wing.R': { ry: 0.6 * w - 0.6 * h }, 'wing.L': { ry: -0.6 * w + 0.6 * h }, head: { rx: -0.4 * w + 0.6 * h }, 'arm.R': { rx: -1 * h }, 'arm.L': { rx: -1 * h }, '*': { dy: -6 * h, dz: 3 * w, rx: -0.1 * w + 0.15 * h } };
  };
});

// カゲボウ: a shadow pooled on the ground that rises up into a thin figure with long arms.
const SHADOWPOOL = model((m) => {
  m.ell(0, 0, 0.5, 7, 6, 0.5, 'o');
  m.lathe(0, 0, [[0.5, 3.4], [3, 2], [8, 1.8], [12, 2.2], [14.6, 1.6], [16, 0.4]], 'b');
  m.pair('arm', [1.6, 0, 11.6], () => {
    m.limb(1.6, 0, 11.6, 0.6, 5, -1.4, 9, 0.5, 'b');
    m.limb(5, -1.4, 9, 0.5, 6.4, -3.4, 5.4, 0.3, 'b');
    for (const dx of [-0.5, 0.5]) m.limb(6.4, -3.4, 5.4, 0.25, 6.4 + dx, -4.4, 3.8, 0.15, 'b');
  });
  m.sym(() => m.paintFront(0.4, 13, 'y', 1, 0.6));
  m.paintFront(-1, 11, 'w', 2, 0.4);
  m.idle = (t) => ({ '*': { sz: 1 + 0.08 * sn(t), rz: 0.08 * sn(t, 0.5) }, 'arm.R': { rx: 0.2 * sn(t), rz: 0.1 * sn(t, 1, 0.3) }, 'arm.L': { rx: -0.2 * sn(t), rz: -0.1 * sn(t, 1, 0.3) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: 0.6 * w - 1.2 * h }, 'arm.L': { rx: 0.6 * w - 1.2 * h }, '*': { sz: 1 - 0.3 * w + 0.2 * h, dy: -7 * h } };
  };
});

export const NEW_MODELS_4: Record<string, Voxels> = {
  flamejelly: FLAMEJELLY,
  goldorb: GOLDORB,
  droplet: DROPLET,
  swamp: SWAMP,
  nightrat: NIGHTRAT,
  sumotoad: SUMOTOAD,
  vampbat: VAMPBAT,
  butterfly: BUTTERFLY,
  thornknot: THORNKNOT,
  mossrock: MOSSROCK,
  mushcluster: MUSHCLUSTER,
  pillbug: PILLBUG,
  goldfish: GOLDFISH,
  boulder: BOULDER,
  piggybank: PIGGYBANK,
  greatserpent: GREATSERPENT,
  icedragon: ICEDRAGON,
  kingdragon: KINGDRAGON,
  shadowpool: SHADOWPOOL,
};
