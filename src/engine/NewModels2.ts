// More voxel models made for this game: slimes, beasts, flyers, plants and bugs.
// Same conventions as NewModels.ts (x right, front is -y, z up; units of 24 x 24 x 28).
import type { Voxels } from './Voxel';
import { TAU, sn, hump, windUp, strike, model, eyes, walk, hopAttack, pose2 } from './NewModels';

// =====================================================================================
// Slimes

// A soap bubble with a face, smaller bubbles drifting round it.
const BUBBLE = model((m) => {
  m.ell(0, 0, 6, 5.6, 5.2, 5.6, 'b');
  m.ell(0, 0.6, 1.2, 4.4, 4, 1, 'd');
  m.part('bubbles', [0, 0, 8], () => {
    for (const [x, y, z, r] of [[-6.6, -1, 11, 1.3], [6.8, 0, 13, 1.6], [4, 1, 16.6, 0.9], [-3.6, 0.4, 15.8, 0.9]]) {
      m.ell(x, y, z, r, r, r, 'l');
      m.ell(x - r * 0.3, y - r * 0.7, z + r * 0.3, r * 0.35, r * 0.3, r * 0.35, 'w');
    }
  });
  eyes(m, 6.4, 1.8);
  m.paintFront(-0.75, 4.4, 'k', 1.5, 0.6);
  m.paintFront(-3.6, 8.8, 'w', 1.4, 1.4);
  m.paintFront(2.4, 9.8, 'w', 0.6, 0.6);
  m.idle = (t) => ({ '*': { sz: 1 + 0.06 * sn(t), sx: 1 - 0.04 * sn(t) }, bubbles: { dz: 1.2 * sn(t, 1, 0.2), rz: 0.2 * sn(t) } });
  m.attack = hopAttack(6);
});

// A sloppy heap of mud, drips running down its front.
const MUDSLIME = model((m) => {
  m.ell(0, 0, 3.6, 7, 6.4, 3.6, 'b');
  m.ell(-0.8, 0.4, 6.6, 4.8, 4.4, 3.4, 'b');
  m.ell(1.2, 0.2, 9.4, 2.4, 2.2, 2, 'b');
  for (const x of [-5.4, -2.2, 3, 5.6]) m.ell(x, -4.6, 2.2, 0.9, 0.9, 1.8, 'd');
  m.ell(3.4, -1, 7.8, 0.9, 0.9, 0.9, 'l');
  m.ell(-3, 1, 8.6, 0.7, 0.7, 0.7, 'l');
  eyes(m, 6.6, 1.4, 'y', 'k');
  m.paintFront(-1.6, 4.4, 'o', 3.2, 1);
  m.idle = (t) => ({ '*': { sx: 1 + 0.05 * sn(t), sz: 1 - 0.06 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { sz: 1 - 0.2 * w + 0.15 * h, sy: 1 + 0.4 * h, dy: -6 * h, rx: 0.2 * h } };
  };
});

// A slime with icicles growing out of its head.
const ICICLE = model((m) => {
  m.ell(0, 0, 4.6, 5.4, 5, 4.6, 'b');
  m.ell(0, 0, 0.8, 6.4, 6, 0.8, 'l');
  m.part('spikes', [0, 0, 8], () => {
    m.cone(0, 0.4, 7, 16, 1.9, 'l');
    m.cone(-2.8, 0.8, 6.4, 12.4, 1.4, 'l');
    m.cone(2.8, 0.8, 6.4, 12.8, 1.4, 'l');
    m.cone(0, 2.6, 6, 11.4, 1.3, 'w');
  });
  eyes(m, 5, 1.8);
  m.paintFront(-0.7, 3, 'k', 1.4, 0.6);
  m.sym(() => m.paintFront(3.6, 3.6, 'w', 1, 0.6));
  m.idle = (t) => ({ '*': { sz: 1 + 0.05 * sn(t), sx: 1 - 0.03 * sn(t) }, spikes: { rz: 0.06 * sn(t), dz: 0.3 * sn(t, 1, 0.1) } });
  m.attack = (t) => ({ ...hopAttack(5)(t), spikes: { rx: 0.4 * strike(t) } });
});

// Molten rock with a cracked dark crust, glowing through the cracks.
const MAGMA = model((m) => {
  m.ell(0, 0, 5, 6.4, 6, 5, 'y');
  m.ell(0, 0, 5.6, 6, 5.6, 4.8, 'b');
  for (const [x, z] of [[-4, 7], [3.2, 8.4], [-1, 9.4], [4.4, 4.6], [-4.8, 3.6]]) m.ell(x, -2, z, 1.6, 4.6, 1, 'o');
  m.part('drops', [0, 0, 10], () => {
    for (const [x, y, z] of [[-3, 0, 12.6], [2.6, 0.6, 13.4], [0, -1, 15]]) m.ell(x, y, z, 0.8, 0.8, 1, 'y');
  });
  m.ell(0, 0, 0.6, 6.6, 6.2, 0.6, 'r');
  eyes(m, 6, 1.6, 'y', 'r');
  m.paintFront(-1.4, 3.6, 'y', 2.8, 0.8);
  m.idle = (t) => ({ '*': { sz: 1 + 0.05 * sn(t, 2), sx: 1 - 0.03 * sn(t, 2) }, drops: { dz: 2 * ((t * 2) % 1), sz: 1 - 0.5 * ((t * 2) % 1) } });
  m.attack = (t) => ({ ...hopAttack(6)(t), drops: { dz: 4 * strike(t), dy: -4 * strike(t) } });
});

// A slime living in a spiral sea shell it carries on its back.
const SHELLSLIME = model((m) => {
  m.ell(0, -1.4, 3.6, 5, 4.4, 3.6, 'b');
  m.part('shell', [0, 2, 6], () => {
    m.ell(0, 3.4, 8, 5, 4.4, 6, 'p');
    m.ell(0, 3.4, 13.2, 3.4, 3, 3, 'p');
    m.ell(0, 3.4, 16.6, 1.8, 1.8, 1.8, 'p');
    for (const z of [6, 10.8, 14.8]) m.tint(-6, -2, z, 6, 9, z + 0.7, 'q');
  });
  eyes(m, 4, 1.4);
  m.paintFront(-0.7, 2.2, 'k', 1.4, 0.6);
  m.idle = (t) => ({ '*': { sz: 1 + 0.04 * sn(t) }, shell: { ry: 0.08 * sn(t), dz: 0.3 * sn(t, 1, 0.2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { shell: { rx: 0.5 * w - 0.6 * h }, '*': { dy: -6 * h, dz: 2 * h } };
  };
});

// A tall slime striped like a rainbow, a crown of light on top.
const RAINBOW = model((m) => {
  m.lathe(0, 0, [[0, 6.2], [3, 6], [7, 5.2], [11, 4], [14, 2.4], [15.4, 0.6]], 'b');
  const bands = ['r', 'p', 'y', 'g', 'l', 'q'];
  for (let i = 0; i < bands.length; i++) m.tint(-7, -7, 1.6 + i * 2.2, 7, 7, 2.6 + i * 2.2, bands[i]);
  m.part('halo', [0, 0, 17], () => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      m.ell(Math.cos(a) * 3, Math.sin(a) * 3, 18.4, 0.8, 0.8, 0.8, 'y');
    }
  });
  eyes(m, 8.6, 1.4);
  m.paintFront(-1, 6.4, 'k', 2, 0.6);
  m.idle = (t) => ({ '*': { sz: 1 + 0.05 * sn(t), sx: 1 - 0.04 * sn(t) }, halo: { rz: 0.5 * t * TAU, dz: 0.5 * sn(t) } });
  m.attack = (t) => ({ ...hopAttack(6)(t), halo: { dz: 2 * strike(t), sx: 1 + 0.4 * strike(t), sy: 1 + 0.4 * strike(t) } });
});

// =====================================================================================
// Beasts

// A round hedgehog, its back all spines.
const HEDGEHOG = model((m) => {
  m.ell(0, 1, 4.6, 4.6, 5.4, 4.2, 'l');
  m.part('spines', [0, 1, 5], () => {
    m.ell(0, 1.8, 5.6, 4.8, 5, 4.4, 'd');
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI;
      for (const y of [0, 2.6, 5]) m.cone(Math.cos(a) * 4.2, y, 4 + Math.sin(a) * 4.2, 4 + Math.sin(a) * 4.2 + 2.6, 0.7, 'o');
    }
  });
  m.ell(0, -3.4, 4, 2.4, 2.4, 2.2, 'l');
  m.ell(0, -5.8, 3.6, 0.6, 0.6, 0.6, 'k');
  m.pair('leg', [2.2, -1, 1.4], () => m.ell(2.4, -1.4, 0.8, 1, 1.2, 0.8, 'n'));
  m.sym(() => m.ell(2.4, -2, 6, 0.9, 0.4, 0.9, 'l'));
  m.sym(() => m.paintFront(0.6, 4.6, 'k', 0.8, 0.8));
  m.idle = (t) => ({ '*': { dz: 0.3 * Math.abs(sn(t, 2)) }, spines: { sz: 1 + 0.04 * sn(t) }, 'leg.R': { rx: 0.3 * sn(t, 2) }, 'leg.L': { rx: -0.3 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { spines: { sz: 1 + 0.25 * w, sx: 1 + 0.15 * w }, '*': { rx: -TAU * 0.8 * h, dy: -8 * h } };
  };
});

// A round-bellied raccoon dog with a leaf on its head.
const TANUKI = model((m) => {
  m.pair('leg', [1.8, 0, 3], () => m.limb(1.8, 0, 3, 1.1, 1.9, -0.4, 0.8, 1, 'o'));
  m.ell(0, 0.4, 6.4, 4.4, 4, 4.4, 'b');
  m.ell(0, -1.8, 6, 3, 2.2, 3.2, 'l');
  m.part('tail', [0, 3.6, 4], () => {
    m.limb(0, 3.6, 4, 1.4, 0, 7.6, 6.6, 2, 'b');
    m.tint(-3, 5.4, 5, 3, 6.4, 9, 'o');
  });
  m.pair('arm', [3.6, -0.4, 8], () => m.limb(3.6, -0.4, 8, 0.9, 4, -1.6, 6, 0.8, 'o'));
  m.part('head', [0, -0.4, 10], () => {
    m.ell(0, -0.4, 12.4, 3.6, 3, 3, 'b');
    m.ell(0, -3, 11.6, 1.6, 1.4, 1.2, 'l');
    m.ell(0, -4.3, 12, 0.5, 0.4, 0.4, 'k');
    m.sym(() => m.ell(2.4, -0.2, 15, 1, 0.6, 1, 'o'));
    m.beam(0, 0, 15.4, 0, -0.4, 19, 2.6, 0.5, 'g', 1.2); // the leaf
  });
  m.sym(() => m.paintFront(0.6, 12, 'o', 2.4, 1.6));
  m.sym(() => m.paintFront(1, 12.6, 'w', 0.8, 0.8));
  m.idle = (t) => pose2(walk(t, { leg: 0.25, lift: 0.5, arm: 0.2, bob: 0.3 }), { tail: { rz: 0.3 * sn(t) }, head: { rz: 0.08 * sn(t, 1, 0.2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: 1 * w - 1.4 * h }, 'arm.L': { rx: 1 * w - 1.4 * h }, '*': { dy: -5 * h, sy: 1 + 0.15 * h, dz: 2 * w } };
  };
});

// A big bear standing up on its hind legs.
const BEAR = model((m) => {
  m.pair('leg', [2.6, 0, 6], () => m.limb(2.6, 0, 6, 2, 2.8, -0.6, 1.4, 1.8, 'b'));
  m.hull(0, 0.4, [[5, 4.6, 3.8], [9, 5.6, 4.4], [13, 5, 4], [15.4, 3.8, 3.2]], 'b');
  m.ell(0, -3.2, 10, 3.2, 1.2, 3.4, 'l');
  m.pair('arm', [4.8, 0, 13.4], () => {
    m.limb(4.8, 0, 13.4, 1.6, 6.4, -1.6, 9, 1.4, 'b');
    for (const dx of [-0.6, 0.4, 1.4]) m.cone(5.8 + dx, -2.8, 8.6, 7.6, 0.4, 'w');
  });
  m.part('head', [0, -0.6, 15.6], () => {
    m.ell(0, -0.8, 18, 3.8, 3.4, 3.2, 'b');
    m.ell(0, -3.8, 17, 1.8, 1.4, 1.4, 'l');
    m.ell(0, -5.2, 17.6, 0.7, 0.5, 0.5, 'k');
    m.sym(() => m.ell(2.8, -0.4, 20.8, 1.2, 0.8, 1.2, 'b'));
  });
  m.sym(() => m.paintFront(1, 18.6, 'k', 0.8, 0.8));
  m.idle = (t) => ({ ...walk(t, { leg: 0.15, lift: 0.4, arm: 0.15, bob: 0.4 }), head: { rz: 0.06 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: 1.6 * w - 1.6 * h }, 'arm.L': { rx: 1.6 * w - 1.6 * h }, head: { rx: -0.3 * w + 0.3 * h }, '*': { dy: -4 * h, dz: 2 * w, rx: -0.1 * w + 0.15 * h } };
  };
});

// A striped tiger with two long sabre fangs.
const SABERTIGER = model((m) => {
  m.ell(0, 1.4, 7.4, 3.8, 6.4, 3.4, 'b');
  for (const y of [-1.6, 0.8, 3.2, 5.6]) m.tint(-5, y, 8, 5, y + 0.8, 12, 'k');
  m.ell(0, -1, 6, 2.8, 3, 2, 'w');
  m.pair('leg', [2.6, -2.4, 6], () => m.limb(2.6, -2.4, 6, 1.4, 2.8, -3, 0.8, 1.2, 'b'));
  m.pair('hind', [2.6, 5, 6], () => m.limb(2.6, 5, 6.4, 1.6, 2.8, 5.4, 0.8, 1.2, 'b'));
  m.part('tail', [0, 7.4, 8.6], () => m.limb(0, 7.4, 8.6, 0.8, 0, 11, 12.6, 0.6, 'b'));
  m.part('head', [0, -4.4, 9.6], () => {
    m.ell(0, -5.6, 10.4, 3.2, 3, 2.8, 'b');
    m.ell(0, -8, 9.6, 1.8, 1.2, 1.4, 'w');
    m.ell(0, -9, 10.4, 0.5, 0.4, 0.4, 'k');
    m.sym(() => {
      m.limb(1.2, -8.4, 8.6, 0.5, 1.4, -8.8, 5, 0.25, 'w'); // the sabre fangs
      m.cone(2.2, -5, 12.6, 14.6, 1, 'b');
    });
    m.tint(-0.5, -9, 12, 0.5, -3, 14, 'k');
  });
  m.sym(() => m.paintFront(0.8, 10.8, 'y', 1.2, 0.8));
  m.sym(() => m.paintFront(1.2, 10.8, 'k', 0.5, 0.8));
  m.idle = (t) => {
    const s = sn(t, 2);
    return { 'leg.R': { rx: -0.3 * s }, 'leg.L': { rx: 0.3 * s }, 'hind.R': { rx: 0.3 * s }, 'hind.L': { rx: -0.3 * s }, tail: { rz: 0.4 * sn(t) }, head: { rz: 0.06 * sn(t) }, '*': { dz: 0.3 * Math.abs(s) } };
  };
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.3 * w + 0.5 * h }, 'leg.R': { rx: -1 * h }, 'leg.L': { rx: -1 * h }, '*': { dy: 3 * w - 9 * h, dz: 3 * h, rx: 0.1 * w - 0.2 * h } };
  };
});

// A wolf sitting up and howling at the moon, a crescent mark on its brow.
const MOONWOLF = model((m) => {
  m.part('tail', [0, 4, 3], () => m.limb(0, 4, 3, 1.4, 0, 8.4, 2, 1.6, 'b'));
  m.hull(0, 1.4, [[2, 3.6, 4.4], [6, 3.8, 4], [10, 3, 3], [12.4, 2.2, 2.4, 1]], 'b');
  m.ell(0, -1, 9, 2.6, 1.6, 3.4, 'w');
  m.pair('leg', [2.2, -1.6, 6], () => m.limb(2.2, -1.6, 6, 1.1, 2.2, -2.6, 0.8, 0.9, 'b'));
  m.pair('hind', [3, 2.4, 2.4], () => m.ell(3.2, 2, 2.2, 1.6, 3, 2, 'b'));
  m.part('head', [0, -1, 12.4], () => {
    m.ell(0, -1.4, 14.6, 2.8, 2.8, 2.6, 'b');
    m.limb(0, -3.4, 14.4, 1.6, 0, -6.6, 16, 1, 'b');
    m.ell(0, -7, 16.2, 0.5, 0.5, 0.5, 'k');
    m.sym(() => m.cone(1.8, -0.6, 16.4, 20.4, 1.2, 'b'));
    m.beam(-1.2, -4, 16.6, 1.2, -4, 16.6, 0.9, 0.6, 'y'); // the crescent
  });
  m.sym(() => m.paintFront(0.8, 15, 'y', 0.8, 0.6));
  m.idle = (t) => ({ head: { rx: -0.08 + 0.06 * sn(t, 1) }, tail: { rz: 0.3 * sn(t) }, '*': { dz: 0.2 * Math.abs(sn(t)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.6 * w + 0.6 * h }, 'leg.R': { rx: -0.8 * h }, 'leg.L': { rx: -0.8 * h }, '*': { dy: -8 * h, dz: 4 * h, rx: 0.3 * h } };
  };
});

// A pale dream-eating tapir with a long nose; sleepy bubbles float from it.
const TAPIR = model((m) => {
  m.ell(0, 1.2, 6.6, 4.4, 6, 4, 'b');
  m.tint(-5, -1.6, 0, 5, 4, 14, 'w');
  m.pair('leg', [2.6, -2.6, 4], () => m.limb(2.6, -2.6, 4, 1.4, 2.6, -2.8, 0.8, 1.3, 'd'));
  m.pair('hind', [2.6, 4.6, 4], () => m.limb(2.6, 4.6, 4, 1.4, 2.6, 4.6, 0.8, 1.3, 'd'));
  m.part('head', [0, -4, 8], () => {
    m.ell(0, -5.2, 8.6, 2.8, 2.6, 2.6, 'd');
    m.limb(0, -7.4, 8, 1.2, 0, -10, 6, 0.8, 'd'); // the nose
    m.sym(() => m.ell(1.8, -4.2, 11, 0.9, 0.6, 1, 'd'));
  });
  m.part('dream', [0, -2, 14], () => {
    m.ell(-2, -2, 14.6, 1.4, 1.4, 1.4, 'p');
    m.ell(0.6, -1.6, 17, 1, 1, 1, 'p');
    m.ell(2.4, -1.2, 18.8, 0.6, 0.6, 0.6, 'p');
  });
  m.sym(() => m.paintFront(1, 9.4, 'k', 1.2, 0.4));
  m.idle = (t) => {
    const s = sn(t, 1);
    return { 'leg.R': { rx: -0.2 * s }, 'leg.L': { rx: 0.2 * s }, 'hind.R': { rx: 0.2 * s }, 'hind.L': { rx: -0.2 * s }, head: { rx: 0.08 * sn(t) }, dream: { dz: 1.2 * sn(t, 1, 0.3), rz: 0.3 * sn(t, 0.5) } };
  };
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: 0.4 * w - 0.5 * h }, dream: { dy: -8 * h, dz: -2 * h, sx: 1 + 0.5 * h, sy: 1 + 0.5 * h, sz: 1 + 0.5 * h }, '*': { dy: -3 * h } };
  };
});

// A white-furred snow ape with long arms.
const SNOWAPE = model((m) => {
  m.pair('leg', [2.4, 0.4, 5], () => m.limb(2.4, 0.4, 5, 1.6, 2.6, -0.4, 1, 1.5, 'b'));
  m.hull(0, 0.6, [[4, 4.2, 3.6], [8, 5.4, 4.4], [12, 5.6, 4.4], [14.4, 4, 3.2]], 'b');
  m.ell(0, -2.8, 9, 3, 1.4, 3.4, 'l');
  m.pair('arm', [5, 0, 13], () => {
    m.limb(5, 0, 13, 1.6, 7, -1, 6, 1.3, 'b');
    m.ell(7.2, -1.2, 4.6, 1.6, 1.6, 1.6, 'd');
  });
  m.part('head', [0, -0.6, 14], () => {
    m.ell(0, -0.6, 16.4, 3.4, 3, 3, 'b');
    m.ell(0, -2.8, 16, 2.2, 1, 2, 'd');
    m.sym(() => m.cone(2.6, -0.6, 18, 20.2, 0.9, 'w'));
  });
  m.sym(() => m.paintFront(0.6, 16.6, 'p', 1, 0.8));
  m.paintFront(-1, 15, 'k', 2, 0.5);
  m.idle = (t) => ({ ...walk(t, { leg: 0.2, lift: 0.5, arm: 0.25, bob: 0.4 }), head: { rz: 0.1 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: -2 * w + 2.4 * h }, 'arm.L': { rx: -2 * w + 2.4 * h }, '*': { dz: 3 * w, dy: -5 * h, sz: 1 - 0.1 * h } };
  };
});

// =====================================================================================
// Flyers

// A little penguin, flippers out.
const PENGUIN = model((m) => {
  m.lathe(0, 0.4, [[1, 3.6], [5, 4.4], [9, 3.8], [12, 3], [14.4, 1.6]], 'b');
  m.hull(0, -0.4, [[1.6, 2.8, 3, 0.6], [6, 3.2, 3.4, 0.6], [11, 2.4, 2.6, 0.6]], 'w');
  m.ell(0, -3.6, 11.2, 1.2, 1.4, 0.7, 'p');
  m.pair('wing', [3.8, 0.4, 9], () => m.ell(4.4, 0.6, 7, 0.8, 1.6, 3, 'b'));
  m.pair('foot', [1.6, -1.6, 0.6], () => m.ell(1.6, -2, 0.5, 1.2, 1.6, 0.5, 'p'));
  eyes(m, 11.8, 0.8, 'w', 'k');
  m.sym(() => m.paintFront(2, 10.2, 'q', 1, 0.6));
  m.idle = (t) => ({ '*': { rz: 0.12 * sn(t, 2), dz: 0.3 * Math.abs(sn(t, 2)) }, 'wing.R': { ry: -0.3 * Math.abs(sn(t, 2)) }, 'wing.L': { ry: 0.3 * Math.abs(sn(t, 2)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'wing.R': { ry: -0.8 * w }, 'wing.L': { ry: 0.8 * w }, '*': { rx: 1.2 * h, dy: -8 * h, dz: 2 * w - 2 * h } };
  };
});

// A woodpecker clinging to a stump, red crest up.
const WOODPECKER = model((m) => {
  m.cyl(0, 3.4, 0, 9, 3.2, 'n');
  m.tint(-4, 0, 8, 4, 7, 9, 'l');
  m.part('bird', [0, 0, 10], () => {
    m.ell(0, 0.6, 12.6, 2.8, 2.8, 3.8, 'b');
    m.ell(0, -1.6, 12, 2, 1.2, 2.8, 'w');
    m.part('head', [0, 0, 15], () => {
      m.ell(0, -0.4, 17.4, 2.4, 2.4, 2.2, 'b');
      m.limb(0, -2.6, 17.4, 0.7, 0, -6, 17, 0.3, 'y');
      for (const [y, z] of [[-0.4, 20.4], [1, 20], [2.2, 19]]) m.ell(0, y, z, 1, 1.2, 1, 'r');
      m.sym(() => m.paintFront(0.6, 17.8, 'w', 1, 1));
      m.sym(() => m.paintFront(0.9, 17.9, 'k', 0.5, 0.7));
    });
    m.pair('wing', [2.6, 1, 13], () => m.ell(3, 1.6, 12, 0.8, 2.4, 3.2, 'd'));
    m.part('tail', [0, 2.6, 9.6], () => m.ell(0, 3.4, 8.4, 1.4, 1, 2.4, 'd'));
  });
  m.idle = (t) => ({ head: { rx: 0.15 * Math.max(0, sn(t, 3)) }, bird: { dz: 0.2 * sn(t) }, tail: { rx: 0.1 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    const peck = Math.max(0, sn(t, 4)) * hump(t, 0.2, 0.5, 0.9);
    return { head: { rx: -0.3 * w + 0.6 * peck }, bird: { dy: -5 * h }, 'wing.R': { ry: -0.5 * h }, 'wing.L': { ry: 0.5 * h } };
  };
});

// A flamingo standing on one leg.
const FLAMINGO = model((m) => {
  m.part('legs', [0, 0, 10], () => {
    m.rod(0.6, 0, 0, 0.6, 0, 11, 0.4, 'd');
    m.rod(-0.6, 0, 11, -1.6, 0.6, 8.6, 0.4, 'd');
    m.rod(-1.6, 0.6, 8.6, -0.6, 0.2, 7, 0.4, 'd');
    m.ell(0.6, -0.8, 0.4, 0.8, 1.4, 0.4, 'd');
  });
  m.ell(0, 1, 12.6, 3, 4.4, 2.6, 'b');
  m.pair('wing', [2.6, 1, 13], () => m.ell(2.9, 1.8, 12.8, 0.8, 3.6, 2, 'l'));
  m.ell(0, 5.4, 13.2, 1.6, 1.6, 1, 'l');
  m.part('neck', [0, -2, 13], () => {
    m.limb(0, -2.2, 13, 1, 0, -3.8, 17, 0.8, 'b');
    m.limb(0, -3.8, 17, 0.8, 0, -1.6, 20.4, 0.8, 'b');
    m.ell(0, -2, 21.6, 1.6, 1.8, 1.5, 'b');
    m.limb(0, -3.6, 21.6, 0.6, 0, -5, 20.2, 0.5, 'w');
    m.ell(0, -5.2, 19.8, 0.5, 0.5, 0.5, 'k');
  });
  m.sym(() => m.paintFront(0.8, 21.8, 'k', 0.6, 0.6));
  m.idle = (t) => ({ neck: { rx: 0.08 * sn(t) }, '*': { rz: 0.05 * sn(t, 0.5) }, 'wing.R': { ry: -0.05 * Math.abs(sn(t)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { neck: { rx: -0.3 * w + 0.9 * h }, 'wing.R': { ry: -0.9 * w }, 'wing.L': { ry: 0.9 * w }, '*': { dy: -4 * h } };
  };
});

// A pelican with a big pouched bill.
const PELICAN = model((m) => {
  m.ell(0, 1.6, 7.4, 3.8, 5.4, 3.8, 'b');
  m.pair('leg', [1.6, 0.6, 4], () => {
    m.rod(1.6, 0.6, 4, 1.6, 0.4, 0.8, 0.4, 'p');
    m.ell(1.6, -0.6, 0.4, 1, 1.4, 0.4, 'p');
  });
  m.pair('wing', [3.4, 1.6, 9], () => m.ell(3.8, 2.4, 8, 0.9, 4.2, 2.8, 'd'));
  m.part('head', [0, -2, 10], () => {
    m.limb(0, -2, 10, 1.4, 0, -2.4, 14, 1.2, 'b');
    m.ell(0, -2.6, 15.2, 1.8, 2, 1.7, 'b');
    m.beam(0, -4, 15, 0, -10, 14, 2, 0.8, 'y');
    m.ell(0, -7, 12.4, 1.4, 3, 1.8, 'p'); // the pouch
  });
  m.sym(() => m.paintFront(0.6, 15.6, 'k', 0.6, 0.6));
  m.idle = (t) => ({ head: { rx: 0.06 * sn(t) }, 'wing.R': { ry: -0.08 * Math.abs(sn(t)) }, 'wing.L': { ry: 0.08 * Math.abs(sn(t)) }, '*': { rz: 0.04 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.5 * w + 0.6 * h, sz: 1 + 0.1 * h }, 'wing.R': { ry: -0.6 * w }, 'wing.L': { ry: 0.6 * w }, '*': { dy: -6 * h } };
  };
});

// An eagle-headed lion with great wings: a griffin.
const GRIFFIN = model((m) => {
  m.ell(0, 1.6, 8, 3.8, 6.4, 3.6, 'l');
  m.ell(0, -2.4, 9.6, 3.4, 2.6, 3.4, 'w');
  m.pair('leg', [2.6, -2.6, 6], () => {
    m.limb(2.6, -2.6, 6, 1.3, 2.8, -3.6, 0.8, 0.9, 'y');
    for (const dx of [-0.6, 0.6]) m.cone(2.8 + dx, -4.6, 0.6, 0.2, 0.4, 'k');
  });
  m.pair('hind', [2.6, 5.6, 6], () => m.limb(2.6, 5.6, 6, 1.6, 2.8, 6, 0.8, 1.2, 'l'));
  m.part('tail', [0, 8, 8], () => {
    m.limb(0, 8, 8, 0.6, 0, 11, 11, 0.4, 'l');
    m.ell(0, 11.2, 11.6, 0.9, 0.9, 1.2, 'd');
  });
  m.pair('wing', [2.6, 0.6, 11], () => {
    m.ell(6, 1.6, 15, 4.6, 2, 4, 'b');
    for (let i = 0; i < 4; i++) m.beam(4 + i * 1.6, 2, 12, 6 + i * 1.6, 2.6, 19 - i * 0.6, 1.4, 0.6, 'w', 1);
  });
  m.part('head', [0, -3.6, 12], () => {
    m.ell(0, -4.4, 14, 2.4, 2.6, 2.4, 'w');
    m.limb(0, -6.6, 14, 0.9, 0, -8, 12.8, 0.5, 'y');
    m.sym(() => m.cone(1.2, -3, 15.6, 17.8, 0.7, 'w'));
  });
  m.sym(() => m.paintFront(0.6, 14.4, 'y', 1, 0.8));
  m.sym(() => m.paintFront(0.9, 14.5, 'k', 0.5, 0.6));
  m.idle = (t) => ({ 'wing.R': { ry: 0.3 * sn(t, 1) }, 'wing.L': { ry: -0.3 * sn(t, 1) }, tail: { rz: 0.3 * sn(t) }, head: { rz: 0.08 * sn(t, 1, 0.3) }, '*': { dz: 0.5 * Math.abs(sn(t)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'wing.R': { ry: 0.8 * w - 0.6 * h }, 'wing.L': { ry: -0.8 * w + 0.6 * h }, 'leg.R': { rx: -1.2 * h }, 'leg.L': { rx: -1.2 * h }, head: { rx: 0.4 * h }, '*': { dy: -8 * h, dz: 4 * w } };
  };
});

// =====================================================================================
// Plants

// An acorn in its cup, on little legs.
const ACORN = model((m) => {
  m.pair('leg', [1.4, 0, 2], () => m.limb(1.4, 0, 2.2, 0.6, 1.6, -0.4, 0.4, 0.6, 'n'));
  m.ell(0, 0, 6.6, 4, 3.8, 4.8, 'b');
  m.part('cap', [0, 0, 9], () => {
    m.ell(0, 0, 10, 4.4, 4.2, 2.4, 'd');
    for (let i = 0; i < 10; i++) m.paintTop(Math.cos(i) * 2.6 - 0.3, Math.sin(i) * 2.6 - 0.3, 'o', 0.6, 0.6);
    m.rod(0, 0, 12, 0.6, 0.4, 13.6, 0.5, 'o');
  });
  eyes(m, 6.4, 1.2);
  m.paintFront(-0.6, 4.6, 'k', 1.2, 0.5);
  m.idle = (t) => ({ ...walk(t, { leg: 0.4, lift: 0.6, bob: 0.3 }), cap: { rz: 0.1 * sn(t) } });
  m.attack = (t) => ({ ...hopAttack(6)(t), cap: { rx: -0.4 * strike(t), dz: 1.5 * strike(t) } });
});

// A root pulled from the ground that screams: leafy top, a wailing face.
const MANDRAKE = model((m) => {
  m.pair('leg', [1, 0, 3], () => m.limb(1, 0, 3.4, 0.8, 1.8, -0.4, 0.4, 0.4, 'b'));
  m.lathe(0, 0, [[2.4, 1.4], [5, 3.4], [8.4, 3.6], [11, 2.6], [12, 1.4]], 'b');
  m.pair('arm', [2.8, 0, 8], () => m.limb(2.8, 0, 8, 0.6, 5, -0.4, 10, 0.4, 'b'));
  m.part('leaves', [0, 0, 11.6], () => {
    for (const [x, y] of [[0, 0], [-2.2, 0.6], [2.2, 0.6], [0, 2]]) m.beam(0, 0, 11.6, x * 1.4, y, 18 - Math.abs(x) * 0.6, 1.8, 0.6, 'g', 2);
  });
  m.sym(() => m.paintFront(0.8, 8, 'k', 1.2, 1.4));
  m.paintFront(-0.8, 5, 'o', 1.6, 2);
  m.tint(-4, -4, 4, 4, 4, 4.4, 'd');
  m.idle = (t) => ({ ...walk(t, { leg: 0.4, lift: 0.6, arm: 0.6, bob: 0.4 }), leaves: { rz: 0.15 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { ry: -0.8 * h }, 'arm.L': { ry: 0.8 * h }, leaves: { sx: 1 + 0.4 * h, sy: 1 + 0.4 * h }, '*': { sz: 1 - 0.15 * w + 0.15 * h, dy: -3 * h } };
  };
});

// A frog-like sprite sitting on a lily pad, a lotus bloom on its head.
const LOTUS = model((m) => {
  m.cyl(0, 0, 0, 0.8, 7, 'g');
  m.tint(-0.6, -8, 0, 0.6, -2, 1, 'd');
  m.ell(0, 0.4, 3.6, 3.8, 3.4, 2.8, 'b');
  m.pair('leg', [2.8, -1.8, 1.6], () => m.ell(3.2, -2.2, 1.6, 1.2, 1.6, 0.8, 'b'));
  m.part('flower', [0, 0, 6], () => {
    m.ell(0, 0, 7, 1.6, 1.6, 1, 'y');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      m.ell(Math.cos(a) * 2.2, Math.sin(a) * 2.2, 8, 1.4, 1.4, 1.8, 'p');
    }
    m.ell(0, 0, 9.4, 1.2, 1.2, 1.6, 'q');
  });
  m.sym(() => m.ell(1.8, -2.4, 5, 1, 0.8, 1, 'w'));
  m.sym(() => m.paintFront(1.4, 4.6, 'k', 0.8, 0.8));
  m.paintFront(-1.6, 3, 'o', 3.2, 0.4);
  m.idle = (t) => ({ flower: { rz: 0.2 * sn(t, 0.5), sz: 1 + 0.08 * sn(t) }, '*': { dz: 0.2 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { flower: { dz: 2 * w, dy: -3 * h }, '*': { sz: 1 - 0.15 * w, dy: -5 * h, dz: 3 * h } };
  };
});

// A jack-o'-lantern pumpkin, fire glowing in its carved face, a curly vine.
const PUMPKIN = model((m) => {
  for (const x of [-3, 0, 3]) m.ell(x, 0, 6, 3.4, 5, 5, 'b');
  m.ell(0, 0, 6, 5.8, 5.6, 5, 'b');
  for (const x of [-4.6, -1.6, 1.6, 4.6]) m.tint(x - 0.3, -7, 1, x + 0.3, 7, 11, 'd');
  m.part('stem', [0, 0, 11], () => {
    m.rod(0, 0, 10.6, 0.6, 0.4, 13, 0.7, 'g');
    m.rod(0.6, 0.4, 12.4, 2.6, 0, 13.2, 0.35, 'g');
    m.ell(-1.8, 0.4, 11.6, 1.8, 1, 0.5, 'g');
  });
  m.sym(() => {
    m.paintFront(1.4, 7, 'y', 1.6, 1.4);
    m.paintFront(1.8, 8.4, 'y', 0.8, 0.6);
  });
  m.paintFront(-3, 3.4, 'y', 6, 1.2);
  for (const x of [-2, 0.2]) m.paintFront(x, 4, 'b', 0.8, 0.6);
  m.paintFront(-0.6, 5.4, 'y', 1.2, 0.8);
  m.idle = (t) => ({ '*': { rz: 0.1 * sn(t), dz: 0.4 * Math.max(0, sn(t, 2)) }, stem: { rz: 0.2 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { sz: 1 - 0.15 * w, dy: -7 * h, dz: 4 * h, rx: TAU * 0.5 * h } };
  };
});

// A rose princess: a gown of petals, thorny vines for arms, a great bloom for a head.
const ROSE = model((m) => {
  m.lathe(0, 0, [[0, 5], [2, 4.4], [6, 2.6], [8, 1.8], [10, 2]], 'g');
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU;
    m.ell(Math.cos(a) * 3.6, Math.sin(a) * 3.6, 2.6, 2.2, 2.2, 2.6, 'd');
  }
  m.pair('arm', [1.8, 0, 9], () => {
    m.limb(1.8, 0, 9, 0.5, 5.6, -1.4, 6.4, 0.4, 'g');
    for (const k of [0.3, 0.6]) m.cone(1.8 + 3.8 * k, -0.6 - 1.4 * k, 8.8 - 2.6 * k, 9.8 - 2.6 * k, 0.3, 'o');
  });
  m.part('head', [0, 0, 10], () => {
    m.ell(0, 0, 13.6, 3.8, 3.6, 3.4, 'b');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      m.ell(Math.cos(a) * 2.4, Math.sin(a) * 2.4, 16, 1.8, 1.8, 1.4, i % 2 ? 'b' : 'l');
    }
    m.ell(0, 0, 16.8, 1.4, 1.4, 1, 'd');
  });
  eyes(m, 13, 1, 'w', 'k');
  m.paintFront(-0.5, 11.8, 'd', 1, 0.5);
  m.idle = (t) => ({ head: { rz: 0.08 * sn(t), rx: 0.04 * sn(t, 2) }, 'arm.R': { ry: 0.15 * sn(t) }, 'arm.L': { ry: -0.15 * sn(t) }, '*': { rz: 0.04 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rz: 0.6 * w - 1.2 * h, rx: -0.6 * h }, 'arm.L': { rz: -0.6 * w + 1.2 * h, rx: -0.6 * h }, head: { rx: 0.3 * h }, '*': { dy: -4 * h } };
  };
});

// A bamboo shoot poking up out of the ground, wrapped in its sheath.
const BAMBOO = model((m) => {
  m.scale = 1.2;
  m.ell(0, 0, 0.6, 4.6, 4.4, 1, 'n');
  m.cone(0, 0, 0.6, 14, 4, 'b');
  for (const [z, r] of [[1, 4], [4, 3.2], [7, 2.4], [10, 1.6]] as Array<[number, number]>) {
    m.cone(0, 0, z, z + 4, r + 0.2, 'd');
  }
  m.cone(0, 0, 12, 15.4, 1, 'l');
  eyes(m, 5.6, 0.8);
  m.paintFront(-0.6, 4, 'k', 1.2, 0.5);
  m.sym(() => m.paintFront(2.2, 4.6, 'q', 0.8, 0.5));
  m.idle = (t) => ({ '*': { sz: 1 + 0.05 * sn(t), rz: 0.06 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { '*': { sz: 1 - 0.2 * w + 0.4 * h, dy: -6 * h } };
  };
});

// A sunflower with a face in its seeds, swaying.
const SUNFLOWER = model((m) => {
  m.ell(0, 0, 1, 3, 3, 1, 'n');
  m.rod(0, 0, 1, 0, 0, 12, 0.8, 'g');
  m.pair('leaf', [0.6, 0, 6], () => m.beam(0.6, 0, 6, 4.6, -0.6, 8, 2.4, 0.5, 'g', 1.6));
  m.part('head', [0, 0, 12], () => {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      m.ell(Math.cos(a) * 4.6, -0.4, 15 + Math.sin(a) * 4.6, 1.4, 0.6, 1.4, 'y');
    }
    m.ell(0, -0.4, 15, 3.6, 1.2, 3.6, 'n');
    m.sym(() => m.paintFront(0.8, 15.6, 'k', 1, 1));
    m.paintFront(-1.2, 13.4, 'o', 2.4, 0.6);
  });
  m.idle = (t) => ({ head: { rz: 0.12 * sn(t, 0.5), rx: 0.05 * sn(t) }, 'leaf.R': { ry: 0.15 * sn(t) }, 'leaf.L': { ry: -0.15 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.4 * w + 0.7 * h, dy: -3 * h }, '*': { dy: -3 * h } };
  };
});

// =====================================================================================
// Bugs

// A round ladybug, spotted shell, wings ready to open.
const LADYBUG = model((m) => {
  m.pair('leg', [2.6, -1, 1.6], () => m.limb(2.6, -1, 1.6, 0.4, 4.4, -1.6, 0.3, 0.3, 'k'));
  m.pair('hind', [2.6, 2, 1.6], () => m.limb(2.6, 2, 1.6, 0.4, 4.4, 3, 0.3, 0.3, 'k'));
  m.ell(0, 0.8, 2.4, 4.4, 5, 1.6, 'k');
  m.pair('shell', [0, 0, 4], () => {
    m.ell(2.2, 1, 4.4, 2.6, 5, 3.2, 'b');
    for (const [x, y, z] of [[2.4, -1.6, 6.4], [3.6, 2, 5.4], [1.6, 3.2, 6.6]]) m.ell(x, y, z, 0.9, 0.9, 0.9, 'k');
  });
  m.part('head', [0, -3.4, 3], () => {
    m.ell(0, -4, 3.4, 2.4, 1.8, 2, 'k');
    m.sym(() => m.rod(0.8, -5, 5, 1.8, -6, 7.4, 0.25, 'k'));
  });
  m.sym(() => m.paintFront(0.6, 3.6, 'w', 1, 1));
  m.sym(() => m.paintFront(0.8, 3.7, 'k', 0.5, 0.6));
  m.idle = (t) => ({ 'shell.R': { ry: 0.05 * sn(t) }, 'shell.L': { ry: -0.05 * sn(t) }, 'leg.R': { rx: 0.3 * sn(t, 3) }, 'leg.L': { rx: -0.3 * sn(t, 3) }, head: { rz: 0.1 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'shell.R': { ry: 0.8 * w }, 'shell.L': { ry: -0.8 * w }, '*': { dz: 3 * w, dy: -7 * h } };
  };
});

// A snail with a big spiral shell.
const SNAIL = model((m) => {
  m.scale = 1.15;
  m.hull(0, -1, [[0, 2.4, 7], [1.6, 2.2, 6.8], [3, 1.6, 6]], 'b');
  m.part('head', [0, -5, 2], () => {
    m.limb(0, -5.6, 2, 1.6, 0, -6.6, 5.6, 1.4, 'b');
    m.sym(() => {
      m.rod(0.8, -6.6, 6.4, 1.4, -7, 9.2, 0.3, 'b');
      m.ell(1.4, -7, 9.4, 0.6, 0.6, 0.6, 'k');
    });
  });
  m.part('shell', [0, 2, 4], () => {
    m.ell(0, 2, 8, 3, 5.2, 5.2, 'p');
    m.ell(0, 2, 8, 3.2, 3.8, 3.8, 'q');
    m.ell(0, 2, 8, 3.4, 2.4, 2.4, 'p');
    m.ell(0, 2, 8, 3.6, 1, 1, 'q');
  });
  m.paintFront(-0.6, 4.4, 'k', 1.2, 0.4);
  m.idle = (t) => ({ head: { dy: -0.4 * sn(t), rx: 0.05 * sn(t) }, shell: { dz: 0.2 * sn(t, 1, 0.2) }, '*': { sy: 1 + 0.04 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { dy: 2 * w }, shell: { rx: -0.3 * w + 0.4 * h }, '*': { dy: -5 * h } };
  };
});

// A stag beetle with two huge jaws.
const STAGBEETLE = model((m) => {
  m.pair('leg', [2.6, -0.6, 2.4], () => m.limb(2.6, -0.6, 2.4, 0.4, 5, -1.6, 0.3, 0.3, 'k'));
  m.pair('mid', [2.6, 1.6, 2.4], () => m.limb(2.6, 1.6, 2.4, 0.4, 5, 2, 0.3, 0.3, 'k'));
  m.pair('hind', [2.6, 3.6, 2.4], () => m.limb(2.6, 3.6, 2.4, 0.4, 4.6, 5.6, 0.3, 0.3, 'k'));
  m.ell(0, 2.4, 3.8, 3.6, 4.6, 2.4, 'b');
  m.tint(-0.3, -3, 0, 0.3, 8, 8, 'd');
  m.part('head', [0, -2, 4], () => {
    m.ell(0, -2.6, 4.4, 3.2, 2.4, 1.8, 'b');
    m.pair('jaw', [1.6, -4.4, 4.6], () => {
      m.limb(1.6, -4.4, 4.6, 0.7, 3.6, -8, 5.4, 0.5, 'd');
      m.limb(3.6, -8, 5.4, 0.5, 1.6, -10.4, 6, 0.3, 'd');
      m.cone(2.8, -7, 5.4, 6.6, 0.4, 'd');
    });
  });
  m.sym(() => m.paintFront(1.8, 4.8, 'y', 0.8, 0.6));
  m.idle = (t) => ({ 'jaw.R': { rz: 0.15 * sn(t) }, 'jaw.L': { rz: -0.15 * sn(t) }, 'leg.R': { rx: 0.2 * sn(t, 2) }, 'leg.L': { rx: -0.2 * sn(t, 2) }, head: { rx: 0.05 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'jaw.R': { rz: -0.5 * w + 0.6 * h }, 'jaw.L': { rz: 0.5 * w - 0.6 * h }, head: { rx: 0.2 * w - 0.4 * h }, '*': { dy: -7 * h } };
  };
});

// An ant soldier standing up with a little spear.
const ANT = model((m) => {
  m.pair('leg', [1.4, 0.6, 5], () => m.limb(1.4, 0.6, 5, 0.5, 2.4, -0.4, 0.4, 0.4, 'b'));
  m.ell(0, 3.4, 5.4, 2.6, 3, 2.6, 'b');
  m.ell(0, 0.6, 8, 1.6, 1.4, 2.4, 'b');
  m.pair('arm', [1.4, 0, 9.6], () => m.limb(1.4, 0, 9.6, 0.4, 3, -1.6, 8, 0.35, 'b'));
  m.part('arm.R', [1.4, 0, 9.6], () => {
    m.rod(3.2, -1.8, 2, 3.2, -1.8, 15, 0.3, 'n');
    m.cone(3.2, -1.8, 15, 17, 0.7, 't');
  });
  m.part('head', [0, -0.4, 10.4], () => {
    m.ell(0, -0.6, 12.4, 2.4, 2.2, 2.2, 'b');
    m.sym(() => {
      m.rod(0.8, -1.2, 14.2, 2, -2.4, 16.6, 0.25, 'b');
      m.rod(1, -2.6, 11.2, 0.4, -3.4, 10.6, 0.3, 'd');
    });
  });
  m.sym(() => m.paintFront(0.6, 12.6, 'w', 1.2, 1));
  m.sym(() => m.paintFront(0.9, 12.7, 'k', 0.6, 0.7));
  m.idle = (t) => ({ ...walk(t, { leg: 0.35, lift: 0.6, arm: 0.15, bob: 0.3 }), head: { rz: 0.1 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: 0.6 * w - 1.4 * h }, '*': { dy: -6 * h } };
  };
});

// A dragonfly hovering, four long wings.
const DRAGONFLY = model((m) => {
  m.scale = 1.15;
  m.ell(0, -1.6, 13, 1.6, 1.8, 1.4, 'b');
  m.ell(0, -3.6, 13.4, 1.8, 1.4, 1.6, 'b');
  m.sym(() => m.ell(1.1, -4.4, 14, 0.9, 0.8, 1, 'g'));
  for (let i = 0; i < 6; i++) m.ell(0, 0.6 + i * 1.5, 13 - i * 0.2, 0.7, 0.8, 0.7, i % 2 ? 'd' : 'b');
  m.pair('wing', [1, -1.4, 14], () => {
    m.ell(6, -2.2, 14.4, 5, 1.3, 0.5, 'w');
    m.ell(5.6, 0.2, 14.2, 4.6, 1.2, 0.5, 'l');
  });
  m.sym(() => m.rod(0.8, -1.6, 12, 1.4, -2.6, 9, 0.2, 'k'));
  m.idle = (t) => ({ 'wing.R': { ry: 0.5 * sn(t, 6) }, 'wing.L': { ry: -0.5 * sn(t, 6) }, '*': { dz: 1 * sn(t, 1), dx: 0.6 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'wing.R': { ry: 0.5 * sn(t, 8) }, 'wing.L': { ry: -0.5 * sn(t, 8) }, '*': { dy: 4 * w - 10 * h, dz: -3 * h, rx: 0.3 * h } };
  };
});

// A long centipede rearing up, many legs down its body.
const CENTIPEDE = model((m) => {
  m.scale = 1.35;
  const segs = 7;
  for (let i = 0; i < segs; i++) {
    const y = -1 + i * 1.6;
    const z = i < 3 ? 10 - i * 3 : 2;
    const yy = i < 3 ? -3 + i * 1 : y;
    m.part(`seg${i}`, [0, yy, z], () => {
      m.ell(0, yy, z, 2.4, 1.5, 1.8, i % 2 ? 'b' : 'd');
      m.sym(() => m.limb(2, yy, z - 0.6, 0.35, 3.6, yy - 0.4, Math.max(0.3, z - 3), 0.25, 'y'));
    });
  }
  m.part('head', [0, -4, 12], () => {
    m.ell(0, -4.6, 12.6, 2.4, 2, 1.8, 'r');
    m.sym(() => {
      m.limb(1.2, -6, 12, 0.5, 2, -7.6, 11, 0.3, 'y');
      m.rod(1, -5, 14, 2.6, -6.6, 17, 0.25, 'r');
    });
  });
  m.sym(() => m.paintFront(0.6, 12.8, 'y', 0.8, 0.6));
  m.idle = (t) => {
    const pose: Record<string, { dz?: number; dx?: number; rz?: number }> = { head: { rz: 0.12 * sn(t), dz: 0.4 * sn(t, 1) } };
    for (let i = 0; i < segs; i++) pose[`seg${i}`] = { dx: 0.5 * sn(t, 1, i * 0.12) };
    return pose;
  };
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.4 * w + 0.6 * h, dy: -4 * h, dz: -3 * h }, seg0: { dy: -3 * h, dz: -2 * h }, seg1: { dy: -2 * h, dz: -1 * h }, '*': { dy: -3 * h } };
  };
});

export const NEW_MODELS_2: Record<string, Voxels> = {
  bubble: BUBBLE,
  mudslime: MUDSLIME,
  icicle: ICICLE,
  magma: MAGMA,
  shellslime: SHELLSLIME,
  rainbow: RAINBOW,
  hedgehog: HEDGEHOG,
  tanuki: TANUKI,
  bear: BEAR,
  sabertiger: SABERTIGER,
  moonwolf: MOONWOLF,
  tapir: TAPIR,
  snowape: SNOWAPE,
  penguin: PENGUIN,
  woodpecker: WOODPECKER,
  flamingo: FLAMINGO,
  pelican: PELICAN,
  griffin: GRIFFIN,
  acorn: ACORN,
  mandrake: MANDRAKE,
  lotus: LOTUS,
  pumpkin: PUMPKIN,
  rose: ROSE,
  bamboo: BAMBOO,
  sunflower: SUNFLOWER,
  ladybug: LADYBUG,
  snail: SNAIL,
  stagbeetle: STAGBEETLE,
  ant: ANT,
  dragonfly: DRAGONFLY,
  centipede: CENTIPEDE,
};
