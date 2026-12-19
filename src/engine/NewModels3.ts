// More voxel models made for this game: water creatures, spirits, things, fiends and dragons.
// Same conventions as NewModels.ts (x right, front is -y, z up; units of 24 x 24 x 28).
import type { Voxels } from './Voxel';
import { TAU, sn, windUp, strike, model, eyes, walk, hopAttack, pose2 } from './NewModels';

// =====================================================================================
// Water

// A pufferfish that blows itself up into a spiky ball.
const PUFFER = model((m) => {
  m.part('body', [0, 0, 9], () => {
    m.ell(0, 0, 9, 5, 5, 4.6, 'b');
    m.ell(0, -0.6, 7, 4, 4, 2.6, 'w');
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      m.cone(Math.cos(a) * 4.6, 0.6, 9 + Math.sin(a) * 4.2, 9 + Math.sin(a) * 4.2 + 1.4 * Math.sign(Math.sin(a) || 1), 0.5, 'd');
    }
    m.ell(0, 5.2, 9, 0.6, 1.6, 2.2, 'p');
    m.sym(() => m.ell(4.8, 0, 8.4, 0.4, 1, 1.4, 'p'));
  });
  eyes(m, 10.2, 1.4);
  m.paintFront(-0.8, 7.6, 'p', 1.6, 1);
  m.idle = (t) => ({ body: { sx: 1 + 0.05 * sn(t), sy: 1 + 0.05 * sn(t), sz: 1 + 0.05 * sn(t) }, '*': { dz: 0.8 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    const puff = 1 + 0.35 * w + 0.15 * h;
    return { body: { sx: puff, sy: puff, sz: puff }, '*': { dy: -7 * h } };
  };
});

// A shrimp with long feelers, curled tail.
const SHRIMP = model((m) => {
  for (let i = 0; i < 5; i++) {
    const a = 0.3 + i * 0.42;
    m.part(`seg${i}`, [0, Math.sin(a) * 4, 8 - Math.cos(a) * 4], () => m.ell(0, -1 + Math.sin(a) * 5, 9 - Math.cos(a) * 5.4, 2.6 - i * 0.3, 1.6, 1.8, i % 2 ? 'l' : 'b'));
  }
  m.ell(0, 4.4, 9.6, 1.6, 1, 2, 'd'); // tail fan
  m.part('head', [0, -2, 9], () => {
    m.ell(0, -2.6, 10, 2.8, 2.6, 2.4, 'b');
    m.cone(0, -5, 10.6, 11.4, 0.8, 'b');
    m.sym(() => {
      m.limb(1, -4.6, 11.6, 0.2, 4, -6, 17.6, 0.15, 'd');
      m.ell(1.6, -4, 11.8, 0.6, 0.6, 0.6, 'k');
    });
  });
  m.pair('leg', [1.6, -1, 6], () => {
    for (const y of [-2, -0.6, 0.8]) m.rod(1.6, y, 6.6, 2.4, y - 0.4, 3.4, 0.2, 'd');
  });
  m.idle = (t) => ({ head: { rx: 0.05 * sn(t) }, 'leg.R': { rx: 0.3 * sn(t, 3) }, 'leg.L': { rx: -0.3 * sn(t, 3) }, '*': { dz: 0.6 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { seg3: { rx: -0.5 * w + 0.8 * h }, seg4: { rx: -0.6 * w + 1 * h }, '*': { dy: 3 * w - 9 * h, rx: 0.15 * h } };
  };
});

// A squid swimming upright, two long tentacles reaching.
const SQUID = model((m) => {
  m.lathe(0, 0, [[7, 2.8], [11, 3.2], [15, 2.6], [18, 1.4], [19, 0.4]], 'b');
  m.sym(() => m.beam(2, 0, 17, 4.6, 0, 15.4, 2, 0.5, 'b', 0.8)); // fins
  m.part('arms', [0, 0, 7], () => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      m.limb(Math.cos(a) * 1.8, Math.sin(a) * 1.8, 7, 0.7, Math.cos(a) * 3, Math.sin(a) * 3, 1.6, 0.35, 'l');
    }
  });
  m.pair('reach', [1, -1, 7], () => {
    m.limb(1, -1, 7, 0.4, 3.6, -5, 5, 0.3, 'l');
    m.ell(3.8, -5.6, 5, 0.8, 1.2, 0.6, 'l');
  });
  eyes(m, 10.8, 1.2);
  m.idle = (t) => ({ arms: { sz: 1 + 0.12 * sn(t), sx: 1 - 0.06 * sn(t) }, 'reach.R': { rz: 0.2 * sn(t) }, 'reach.L': { rz: -0.2 * sn(t) }, '*': { dz: 1 * sn(t, 1, 0.25) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'reach.R': { rx: 0.4 * w - 0.6 * h, dy: -4 * h }, 'reach.L': { rx: 0.4 * w - 0.6 * h, dy: -4 * h }, arms: { sz: 1 - 0.2 * w }, '*': { dy: -6 * h } };
  };
});

// A shark leaping up nose first.
const SHARK = model((m) => {
  m.scale = 1.15;
  m.ell(0, 0, 8, 3.2, 7.4, 3.4, 'b');
  m.ell(0, -0.6, 6.4, 2.4, 6, 1.8, 'w');
  m.ell(0, -6.4, 7.8, 2.4, 2.6, 2.6, 'b');
  m.beam(0, 0.4, 10.6, 0, 2.6, 15.4, 3, 0.7, 'd', 1.6); // dorsal fin
  m.pair('fin', [2.6, -2, 7], () => m.beam(2.6, -2, 7, 6.4, -0.6, 4.6, 2.4, 0.5, 'd', 1.2));
  m.part('tail', [0, 6.6, 8], () => {
    m.beam(0, 6.6, 8, 0, 10.4, 12.4, 2.6, 0.6, 'd', 1.4);
    m.beam(0, 6.6, 8, 0, 9.6, 4.6, 2.2, 0.6, 'd', 1.2);
  });
  m.sym(() => m.paintFront(1.4, 8.6, 'k', 0.8, 0.8));
  m.paintFront(-1.8, 6.2, 'o', 3.6, 0.8);
  for (const x of [-1.4, -0.4, 0.6]) m.paintFront(x, 6.6, 'w', 0.4, 0.4);
  m.idle = (t) => ({ tail: { rz: 0.4 * sn(t, 2) }, '*': { rz: 0.06 * sn(t, 2), dz: 0.8 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { tail: { rz: 0.6 * sn(t, 4) }, '*': { dy: 3 * w - 10 * h, rx: -0.2 * w + 0.3 * h, dz: 2 * w } };
  };
});

// An anglerfish, a glowing lure dangling in front of its toothy mouth.
const ANGLER = model((m) => {
  m.ell(0, 1, 8, 5, 5.4, 4.8, 'b');
  m.ell(0, -3.4, 6.6, 3.6, 1.4, 2, 'o'); // the mouth
  m.sym(() => {
    for (const x of [0.6, 1.8, 3]) {
      m.cone(x, -4.4, 8.2, 6.8, 0.4, 'w');
      m.cone(x - 0.6, -4.4, 5, 6.4, 0.4, 'w');
    }
  });
  m.pair('fin', [4.6, 1, 7], () => m.beam(4.6, 1, 7, 7, 2, 5, 2.6, 0.5, 'd', 1));
  m.part('tail', [0, 6, 8], () => m.beam(0, 6, 8, 0, 9, 8, 4.4, 0.6, 'd', 1));
  m.part('lure', [0, -1, 12.6], () => {
    m.limb(0, -1, 12.6, 0.35, 0, -4.4, 16, 0.25, 'd');
    m.limb(0, -4.4, 16, 0.25, 0, -6.4, 14, 0.2, 'd');
    m.ell(0, -6.6, 13, 1.2, 1.2, 1.2, 'y');
  });
  m.sym(() => m.paintFront(2.4, 10, 'y', 1, 1));
  m.sym(() => m.paintFront(2.7, 10.2, 'k', 0.5, 0.6));
  m.idle = (t) => ({ lure: { rx: 0.15 * sn(t), rz: 0.1 * sn(t, 0.5) }, tail: { rz: 0.3 * sn(t, 2) }, '*': { dz: 0.8 * sn(t, 1, 0.2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { lure: { rx: -0.5 * w }, '*': { dy: 3 * w - 8 * h, sz: 1 + 0.1 * h } };
  };
});

// A river imp with a dish on its head and a turtle shell on its back.
const KAPPA = model((m) => {
  m.pair('leg', [1.6, 0, 4], () => {
    m.limb(1.6, 0, 4, 0.9, 1.8, -0.4, 0.8, 0.8, 'b');
    m.ell(1.8, -1.2, 0.4, 1, 1.4, 0.4, 'b');
  });
  m.ell(0, 0, 7, 3.2, 2.8, 3.4, 'b');
  m.ell(0, -1.6, 6.6, 2.2, 1.4, 2.4, 'y');
  m.ell(0, 2.6, 7.6, 3.4, 1.8, 3.6, 'n'); // shell
  m.pair('arm', [3, 0, 8.6], () => m.limb(3, 0, 8.6, 0.6, 4, -1.2, 6.4, 0.5, 'b'));
  m.part('head', [0, 0, 10], () => {
    m.ell(0, -0.2, 12.4, 3.2, 3, 2.8, 'b');
    m.limb(0, -2.6, 11.8, 0.9, 0, -4, 11.4, 0.6, 'y'); // beak
    m.cyl(0, 0, 14.2, 15, 2.6, 'w'); // the dish
    m.cyl(0, 0, 14.6, 15, 1.8, 'p');
    m.sym(() => {
      for (const a of [0.4, 1, 1.6]) m.ell(Math.cos(a) * 3, Math.sin(a) * 1.4, 14, 0.8, 0.8, 1.2, 'g');
    });
  });
  eyes(m, 12.8, 0.8);
  m.idle = (t) => pose2(walk(t, { leg: 0.3, lift: 0.6, arm: 0.3, bob: 0.3 }), { head: { rz: 0.1 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: 0.8 * w - 1.4 * h }, '*': { dy: -6 * h, dz: 2 * w } };
  };
});

// A huge shadowy sea monk rising out of the waves.
const SEAMONK = model((m) => {
  m.ell(0, 0, 1, 9, 8, 1.4, 'p'); // waves
  for (const [x, y] of [[-6, -4], [5, -5], [-2, -6.4], [7, 2]]) m.ell(x, y, 2, 1.6, 1.4, 1.4, 'w');
  m.hull(0, 0, [[1, 6.4, 5.4], [6, 6.6, 5.4], [12, 5.8, 4.8], [17, 4.6, 4], [20, 2.6, 2.6]], 'b');
  m.pair('arm', [5.6, 0, 13], () => {
    m.limb(5.6, 0, 13, 1.8, 8.4, -2, 7, 1.4, 'b');
    m.ell(8.6, -2.6, 6.4, 1.6, 1.6, 1.6, 'd');
  });
  m.sym(() => m.paintFront(1.4, 15, 'y', 1.8, 1.4));
  m.sym(() => m.paintFront(1.8, 15.2, 'w', 0.8, 0.8));
  m.paintFront(-2, 11.4, 'o', 4, 1.4);
  m.idle = (t) => ({ '*': { dz: 0.8 * sn(t, 0.5), sz: 1 + 0.03 * sn(t) }, 'arm.R': { rx: 0.2 * sn(t) }, 'arm.L': { rx: -0.2 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: -1.6 * w + 2 * h }, 'arm.L': { rx: -1.6 * w + 2 * h }, '*': { dz: 2 * w, dy: -4 * h, rx: 0.15 * h } };
  };
});

// =====================================================================================
// Spirits

// A one-eyed ghost with a long tongue.
const ONEEYE = model((m) => {
  m.lathe(0, 0, [[3, 2.6], [5, 4], [9, 4.6], [13, 4], [15.6, 1.6]], 'b');
  for (const [x, y] of [[-3, -1.6], [0, -2.6], [3, -1.6], [-1.6, 2.4], [1.8, 2.4]]) m.cone(x, y, 4, 1, 1.4, 'b');
  m.ell(0, -3.4, 11, 2.4, 1.2, 2.4, 'w');
  m.ell(0, -4.2, 11, 1.2, 0.6, 1.4, 'k');
  m.part('tongue', [0, -3.8, 7.6], () => m.limb(0, -3.8, 7.6, 0.9, 0, -6, 5, 0.7, 'p'));
  m.paintFront(-1.6, 7.4, 'o', 3.2, 1);
  m.pair('arm', [4, 0, 10], () => m.limb(4, 0, 10, 0.8, 6, -1.4, 8.6, 0.5, 'b'));
  m.idle = (t) => ({ '*': { dz: 1 * sn(t), rz: 0.08 * sn(t, 0.5) }, tongue: { rx: 0.2 * sn(t, 2) }, 'arm.R': { ry: 0.2 * sn(t) }, 'arm.L': { ry: -0.2 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { tongue: { dy: -4 * h, sy: 1 + h }, '*': { dy: -6 * h, dz: 2 * w } };
  };
});

// A long-nosed mountain goblin with wings and a feather fan.
const TENGU = model((m) => {
  m.pair('leg', [1.4, 0, 5], () => {
    m.limb(1.4, 0, 5, 0.8, 1.6, 0, 1.6, 0.7, 'k');
    m.box(0.6, -1.6, 0, 2.6, 1.4, 1, 'n'); // tall clogs
  });
  m.hull(0, 0, [[4.4, 3, 2.4], [8, 3.4, 2.6], [11.4, 3, 2.4]], 'g');
  m.tint(-0.6, -4, 4, 0.6, 0, 12, 'w');
  m.pair('wing', [2.4, 2, 10], () => {
    for (let i = 0; i < 4; i++) m.beam(2.4, 2, 10, 5 + i * 1.2, 3, 15 - i * 2, 1.6, 0.5, 'k', 1);
  });
  m.pair('arm', [3, 0, 10.6], () => m.limb(3, 0, 10.6, 0.7, 4, -1.4, 7.6, 0.6, 'g'));
  m.part('arm.R', [3, 0, 10.6], () => {
    m.rod(4, -1.6, 7.4, 4.6, -2.6, 11, 0.3, 'n');
    for (const a of [-0.6, 0, 0.6]) m.beam(4.6, -2.6, 11, 4.6 + Math.sin(a) * 3, -2.8, 11 + Math.cos(a) * 3.2, 1.6, 0.4, 'y', 1);
  });
  m.part('head', [0, 0, 11.6], () => {
    m.ell(0, -0.2, 14, 2.8, 2.6, 2.6, 'r');
    m.limb(0, -2.4, 14.2, 0.8, 0, -6.4, 14.8, 0.4, 'r'); // the long nose
    m.cyl(0, -0.4, 16.4, 17.6, 0.9, 'k');
    m.ell(0, 0.6, 15.6, 2.8, 2.4, 1.6, 'w');
  });
  m.sym(() => m.paintFront(0.6, 14.8, 'k', 1, 0.4));
  m.idle = (t) => ({ ...walk(t, { leg: 0.2, lift: 0.4, arm: 0.1, bob: 0.2 }), 'wing.R': { ry: 0.3 * sn(t, 2) }, 'wing.L': { ry: -0.3 * sn(t, 2) }, '*': { dz: 1 + 0.6 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rz: 0.8 * w - 1.6 * h, rx: 0.4 * w - 0.6 * h }, 'wing.R': { ry: 0.6 * w }, 'wing.L': { ry: -0.6 * w }, '*': { dy: -5 * h, dz: 2 } };
  };
});

// A faceless spirit in a kimono: an egg-smooth head with nothing on it.
const FACELESS = model((m) => {
  m.lathe(0, 0, [[0, 4], [3, 3.4], [8, 2.6], [11, 3]], 'b');
  m.tint(-5, -5, 6.2, 5, 5, 7.4, 'p'); // the sash
  m.hull(0, -0.4, [[0, 1, 3, 1.2], [10.6, 1.2, 2.8, 1]], 'l');
  m.pair('arm', [2.8, 0, 10], () => {
    m.limb(2.8, 0, 10, 1.2, 4.2, -1.4, 7, 1.6, 'b');
    m.ell(4.2, -2.6, 6.6, 0.6, 0.6, 0.6, 's');
  });
  m.part('head', [0, 0, 11], () => {
    m.ell(0, 0, 14, 2.8, 2.8, 3.4, 's');
    m.ell(0, 1, 15.4, 3, 2.6, 2.8, 'k');
    m.tint(-4, -4, 14, 4, 0, 18, 'k');
    m.tint(-2.4, -4, 10, 2.4, -1, 16.4, 's');
  });
  m.idle = (t) => ({ '*': { dz: 0.6 * sn(t), rz: 0.05 * sn(t, 0.5) }, head: { rz: 0.15 * sn(t, 0.5) }, 'arm.R': { rx: 0.1 * sn(t) }, 'arm.L': { rx: -0.1 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rz: 3.14 * w * (1 - h) }, 'arm.R': { rx: -1.2 * h }, 'arm.L': { rx: -1.2 * h }, '*': { dy: -6 * h } };
  };
});

// A hooded reaper with a great scythe.
const REAPER = model((m) => {
  m.lathe(0, 0, [[3, 3.6], [7, 3.6], [12, 3.2], [15, 2.8]], 'b');
  for (const [x, y] of [[-3, -1], [0, -2.4], [2.6, -1.4], [-1.4, 2.4], [1.6, 2.2]]) m.cone(x, y, 4, 0.6, 1.4, 'b');
  m.pair('arm', [3, 0, 13], () => m.limb(3, 0, 13, 1, 4.6, -1.4, 10, 0.9, 'b'));
  m.part('arm.R', [3, 0, 13], () => {
    m.ell(4.6, -1.6, 9.6, 0.6, 0.6, 0.6, 'w');
    m.rod(4.8, -1.6, 2, 4.8, -1.6, 21, 0.35, 'n');
    m.beam(4.8, -1.6, 20.4, 4.8, -8.4, 17, 2, 0.4, 't', 3);
  });
  m.part('head', [0, 0, 15], () => {
    m.ell(0, 0, 17, 3.4, 3.4, 3.4, 'b');
    m.cone(0, 1.6, 18, 21.6, 1.6, 'b');
    m.ell(0, -2, 16.6, 2.2, 1.6, 2.4, 'o');
  });
  m.sym(() => m.paintFront(0.4, 17, 'r', 1, 0.8));
  m.idle = (t) => ({ '*': { dz: 1 + 0.8 * sn(t) }, 'arm.R': { rx: 0.05 * sn(t) }, head: { rz: 0.06 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rz: 0.9 * w - 1.8 * h, rx: -0.5 * h }, '*': { dy: -6 * h, dz: 1 + 2 * w } };
  };
});

// A rattly skeleton holding a bone club.
const SKELETON = model((m) => {
  m.pair('leg', [1.4, 0, 6], () => {
    m.rod(1.4, 0, 6, 1.6, 0, 1, 0.45, 'b');
    m.ell(1.6, -0.8, 0.5, 0.9, 1.3, 0.5, 'b');
  });
  m.ell(0, 0, 6.6, 2.4, 1.6, 1, 'b'); // hips
  m.rod(0, 0.4, 6.6, 0, 0.4, 12, 0.5, 'b');
  for (const z of [8.4, 9.8, 11.2]) m.ell(0, 0, z, 2.4 - (12 - z) * 0.1, 1.6, 0.4, 'b');
  m.pair('arm', [2.6, 0, 11.8], () => m.rod(2.6, 0, 11.8, 3.6, -1, 7.6, 0.4, 'b'));
  m.part('arm.R', [2.6, 0, 11.8], () => m.limb(3.6, -1, 7.4, 0.6, 3.6, -1.4, 13, 0.9, 'l'));
  m.part('head', [0, 0, 12.6], () => {
    m.ell(0, 0, 15, 2.8, 2.6, 2.6, 'b');
    m.box(-1.6, -2.6, 12.4, 1.6, -0.4, 13.6, 'b');
  });
  m.sym(() => m.paintFront(0.4, 14.6, 'o', 1.6, 1.4));
  m.paintFront(-0.4, 13.6, 'o', 0.8, 0.6);
  for (const x of [-1.2, -0.2, 0.8]) m.paintFront(x, 12.6, 'o', 0.3, 0.8);
  m.idle = (t) => ({ ...walk(t, { leg: 0.3, lift: 0.5, arm: 0.3, bob: 0.3 }), head: { rz: 0.2 * sn(t, 2), dz: 0.3 * Math.abs(sn(t, 4)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: 1.2 * w - 1.8 * h }, head: { rz: 0.3 * h }, '*': { dy: -5 * h } };
  };
});

// A mummy wrapped in bandages, one end trailing.
const MUMMY = model((m) => {
  m.pair('leg', [1.4, 0, 6], () => m.limb(1.4, 0, 6, 1.1, 1.6, -0.4, 0.8, 1, 'b'));
  m.hull(0, 0, [[5, 3.2, 2.4], [9, 3.4, 2.6], [12, 3, 2.4]], 'b');
  m.pair('arm', [3, 0, 11.2], () => m.limb(3, 0, 11.2, 0.9, 3.4, -4.4, 10.4, 0.8, 'b'));
  m.part('head', [0, 0, 12], () => m.ell(0, 0, 14.2, 2.6, 2.4, 2.6, 'b'));
  for (let z = 1; z < 17; z += 1.6) m.tint(-5, -5, z, 5, 5, z + 0.4, 'd');
  m.part('wrap', [-1.6, 2, 9], () => m.beam(-1.6, 2, 9, -4, 5, 4, 1.2, 0.3, 'l'));
  m.sym(() => m.paintFront(0.6, 14.4, 'r', 0.8, 0.6));
  m.idle = (t) => ({ ...walk(t, { leg: 0.2, lift: 0.4, arm: 0.08, bob: 0.2 }), wrap: { rz: 0.3 * sn(t) }, '*': { rz: 0.05 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: 0.4 * w - 0.4 * h }, 'arm.L': { rx: 0.4 * w - 0.4 * h }, '*': { dy: -6 * h, rx: 0.15 * h } };
  };
});

// A little snow child in a straw cape and hat.
const SNOWCHILD = model((m) => {
  m.pair('leg', [1.2, 0, 3], () => m.limb(1.2, 0, 3, 0.7, 1.3, -0.4, 0.6, 0.7, 'l'));
  m.lathe(0, 0, [[1.6, 4.4], [6, 3.6], [9, 2.6], [10, 2]], 'y');
  for (let i = 0; i < 12; i++) m.tint(-5 + i * 0.9, -5, 1.6, -4.7 + i * 0.9, 5, 9, 'n');
  m.part('head', [0, 0, 9], () => {
    m.ell(0, 0, 11, 2.8, 2.6, 2.6, 'b');
    m.cone(0, 0, 12.4, 16.6, 4.6, 'y');
    m.tint(-6, -6, 12.4, 6, 6, 12.8, 'n');
  });
  m.sym(() => m.paintFront(0.6, 11, 'k', 0.8, 0.8));
  m.sym(() => m.paintFront(1.6, 10, 'q', 0.8, 0.5));
  m.part('flakes', [0, 0, 14], () => {
    for (const [x, y, z] of [[-5, -2, 13], [5.4, -1, 15], [3, -3, 18], [-3.6, -2, 18.6]]) m.ell(x, y, z, 0.5, 0.5, 0.5, 'w');
  });
  m.idle = (t) => ({ ...walk(t, { leg: 0.3, lift: 0.5, bob: 0.3 }), head: { rz: 0.1 * sn(t) }, flakes: { dz: -2 * ((t * 1) % 1), rz: 0.3 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.3 * w + 0.4 * h }, flakes: { dy: -8 * h }, '*': { dy: -4 * h, rz: TAU * h } };
  };
});

// =====================================================================================
// Things

// A folded paper crane that came to life.
const CRANE = model((m) => {
  m.scale = 1.2;
  m.part('body', [0, 0, 8], () => {
    m.beam(0, -2, 7, 0, 3, 7, 2.4, 2.6, 'b');
    m.beam(0, -2.6, 6.4, 0, 2, 8.6, 1.6, 2.4, 'l');
    m.limb(0, -2.6, 7.6, 0.5, 0, -4.6, 13, 0.4, 'b'); // neck
    m.beam(0, -4.6, 12.6, 0, -6.6, 11.6, 0.9, 0.6, 'b', 1);
    m.limb(0, 3, 7.6, 0.5, 0, 5.4, 12, 0.3, 'b'); // tail
  });
  m.pair('wing', [0.6, 0, 8.4], () => {
    m.beam(0.6, 0, 8.4, 6.4, 0.4, 10.4, 3.4, 0.4, 'b', 3);
    m.beam(1.4, 0.4, 8.4, 5, 0.6, 9.6, 1.6, 0.5, 'p', 1.6);
  });
  m.part('body', [0, 0, 8], () => m.ell(0, -4.6, 12.4, 0.4, 0.4, 0.4, 'k'));
  m.idle = (t) => ({ 'wing.R': { ry: 0.4 * sn(t, 1.5) }, 'wing.L': { ry: -0.4 * sn(t, 1.5) }, '*': { dz: 2 + 1 * sn(t, 1, 0.25) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'wing.R': { ry: 0.8 * w - 0.6 * h }, 'wing.L': { ry: -0.8 * w + 0.6 * h }, '*': { dy: -8 * h, dz: 2 + 2 * w - 2 * h, rx: 0.3 * h } };
  };
});

// A candle with a flame for hair, wax dripping down.
const CANDLE = model((m) => {
  m.cyl(0, 0, 0, 1, 4.6, 'n');
  m.cyl(0, 0, 1, 11, 3, 'b');
  for (const [x, z] of [[-2, 8], [1.6, 7], [0, 9.4], [2.6, 9]]) m.ell(x, -2.6, z, 0.7, 0.6, 1.4, 'l');
  m.ell(0, 0, 11, 3, 3, 0.7, 'l');
  m.rod(0, 0, 11, 0, 0, 12.6, 0.25, 'k');
  m.part('flame', [0, 0, 12.6], () => {
    m.ell(0, 0, 14.6, 1.6, 1.6, 2.6, 'r');
    m.ell(0, -0.4, 14.2, 1, 1, 1.8, 'y');
    m.cone(0, 0, 16.4, 18.6, 0.8, 'r');
  });
  m.pair('arm', [3, 0, 6], () => m.limb(3, 0, 6, 0.5, 4.6, -0.6, 4.4, 0.4, 'b'));
  eyes(m, 7, 0.8);
  m.paintFront(-0.6, 5, 'k', 1.2, 0.6);
  m.idle = (t) => ({ flame: { sx: 1 + 0.15 * sn(t, 3), sz: 1 + 0.15 * sn(t, 2.3), rz: 0.2 * sn(t, 1.7) }, 'arm.R': { ry: 0.2 * sn(t) }, 'arm.L': { ry: -0.2 * sn(t) }, '*': { dz: 0.4 * Math.max(0, sn(t, 2)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { flame: { sz: 1 + 0.6 * w, dy: -4 * h, sx: 1 + 0.4 * h }, '*': { dy: -5 * h, rx: 0.2 * h } };
  };
});

// A pair of meshed gears with one eye between them, spinning.
const GEARS = model((m) => {
  const gear = (name: string, cx: number, cz: number, r: number, teeth: number, mat: string): void => {
    m.part(name, [cx, 0, cz], () => {
      for (let i = 0; i < teeth; i++) {
        const a = (i / teeth) * TAU;
        m.box(cx + Math.cos(a) * r - 0.6, -1, cz + Math.sin(a) * r - 0.6, cx + Math.cos(a) * r + 0.6, 1, cz + Math.sin(a) * r + 0.6, mat);
      }
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * TAU;
        m.beam(cx, 0, cz, cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r, 1, 1.6, mat);
      }
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * TAU;
        m.box(cx + Math.cos(a) * (r - 0.6) - 0.5, -0.8, cz + Math.sin(a) * (r - 0.6) - 0.5, cx + Math.cos(a) * (r - 0.6) + 0.5, 0.8, cz + Math.sin(a) * (r - 0.6) + 0.5, mat);
      }
      m.ell(cx, 0, cz, 1.4, 1.2, 1.4, 'd');
    });
  };
  gear('big', -2.6, 9, 5.4, 12, 'b');
  gear('small', 5, 13, 3.4, 8, 'l');
  m.part('eye', [0, -1.4, 9], () => {
    m.ell(-2.6, -1.4, 9, 1.6, 0.6, 1.6, 'w');
    m.ell(-2.6, -1.9, 9, 0.8, 0.4, 0.9, 'r');
  });
  m.rod(-2.6, 0, 0.6, -2.6, 0, 3.6, 0.6, 'd');
  m.cyl(-2.6, 0, 0, 0.8, 2.6, 'd');
  m.idle = (t) => ({ big: { ry: t * TAU * 0.5 }, small: { ry: -t * TAU * 0.8 }, '*': { dz: 0.3 * Math.abs(sn(t, 2)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { big: { ry: t * TAU * 2 }, small: { ry: -t * TAU * 3 }, '*': { dy: -7 * h, dz: 2 * w, rz: 0.2 * h } };
  };
});

// A tin toy robot with a key in its back.
const TINROBOT = model((m) => {
  m.pair('leg', [1.6, 0, 5], () => {
    m.box(0.8, -1, 0.6, 2.4, 1, 5, 'd');
    m.box(0.6, -2, 0, 2.6, 1.2, 1, 'o');
  });
  m.rbox(-3.4, -2.4, 5, 3.4, 2.4, 11.6, 0.6, 'b');
  m.box(-2, -2.6, 7, 2, -2.4, 10, 'd');
  for (const [x, c] of [[-1.2, 'r'], [0, 'y'], [1.2, 'g']] as Array<[number, string]>) m.paintFront(x - 0.3, 8.8, c, 0.6, 0.6);
  m.part('key', [0, 2.4, 9], () => {
    m.rod(0, 2.4, 9, 0, 4, 9, 0.3, 'y');
    m.sym(() => m.ell(1.4, 4.4, 9, 1.4, 0.4, 0.9, 'y'));
  });
  m.pair('arm', [3.6, 0, 10.6], () => {
    m.rod(3.6, 0, 10.6, 4.4, -0.6, 7, 0.6, 'd');
    m.ell(4.4, -0.8, 6.4, 0.9, 0.9, 0.9, 'o');
  });
  m.part('head', [0, 0, 11.6], () => {
    m.rbox(-2.6, -2.2, 11.8, 2.6, 2.2, 15.6, 0.4, 'l');
    m.rod(0, 0, 15.6, 0, 0, 17.4, 0.2, 'd');
    m.ell(0, 0, 17.8, 0.6, 0.6, 0.6, 'r');
  });
  m.sym(() => m.paintFront(0.6, 13.6, 'y', 1, 1));
  m.paintFront(-1.2, 12.4, 'k', 2.4, 0.4);
  m.idle = (t) => ({ ...walk(t, { leg: 0.25, lift: 0.4, arm: 0.4, bob: 0.2 }), key: { ry: t * TAU }, head: { rz: 0.15 * Math.sign(sn(t)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: -1.4 * w + 1.4 * h, dy: -3 * h }, key: { ry: t * TAU * 4 }, '*': { dy: -5 * h } };
  };
});

// A beckoning lucky cat statue, one paw raised, holding a gold coin.
const LUCKYCAT = model((m) => {
  m.rbox(-4.4, -3.6, 0, 4.4, 3.6, 1.4, 0.4, 'p');
  m.ell(0, 0.4, 5.6, 4, 3.6, 4.4, 'b');
  m.part('head', [0, 0, 9], () => {
    m.ell(0, -0.2, 11.6, 3.8, 3.2, 3, 'b');
    m.sym(() => {
      m.cone(2.4, 0, 13.6, 16.4, 1.4, 'b');
      m.cone(2.4, -0.4, 13.8, 15.8, 0.7, 'q');
    });
  });
  m.cyl(0, -3.4, 8.2, 9, 1.6, 'r');
  m.ell(0, -3.6, 7.6, 0.6, 0.4, 0.6, 'y');
  m.part('coin', [-2.6, -2.6, 5], () => m.ell(-2.6, -3.4, 5.2, 1.8, 0.4, 2.2, 'y'));
  m.pair('arm', [3.4, -1, 8], () => m.ell(3.6, -2, 6, 1.2, 1.2, 1.8, 'b'));
  m.part('arm.R', [3.4, -1, 8], () => m.ell(3.8, -1.4, 10.6, 1.1, 1.1, 1.8, 'b'));
  m.sym(() => m.paintFront(0.6, 11.8, 'k', 1.2, 0.4));
  m.paintFront(-0.4, 10.6, 'p', 0.8, 0.5);
  m.sym(() => m.paintFront(1.8, 10.4, 'q', 1, 0.5));
  for (const [x, z] of [[-3.6, 7.6], [2.4, 4.2]]) m.paintFront(x, z, 'd', 1.6, 1.2);
  m.idle = (t) => ({ 'arm.R': { rx: 0.5 * Math.max(0, sn(t, 2)) }, head: { rz: 0.05 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { coin: { dy: -8 * h, dz: 3 * h, rz: TAU * h }, 'arm.R': { rx: 1 * w }, '*': { dy: -3 * h } };
  };
});

// A golem built of toy blocks, a little crown on top.
const BLOCKGOLEM = model((m) => {
  m.pair('leg', [2.4, 0, 5], () => m.box(0.8, -1.6, 0, 4, 1.6, 5, 'p'));
  m.box(-4.6, -2.6, 5, 4.6, 2.6, 10, 'b');
  m.box(-4, -2.4, 10, 4, 2.4, 14, 'q');
  for (const [x, z] of [[-3, 7.6], [2, 6.4], [-1, 11.4]]) m.paintFront(x, z, 'w', 1, 1);
  m.pair('arm', [4.6, 0, 12.6], () => {
    m.box(4.6, -1.4, 9.6, 7.4, 1.4, 13.6, 'y');
    m.box(4.8, -1.6, 6, 7.6, 1.6, 9.6, 'b');
  });
  m.part('head', [0, 0, 14], () => {
    m.box(-2.8, -2.6, 14, 2.8, 2.6, 18.6, 'y');
    for (const x of [-2.2, 0, 2.2]) m.cone(x, 0, 18.6, 20.6, 0.9, 'r');
  });
  m.sym(() => m.paintFront(0.6, 16.4, 'k', 1, 1));
  m.paintFront(-1, 15, 'k', 2, 0.4);
  m.idle = (t) => ({ ...walk(t, { leg: 0.2, lift: 0.6, arm: 0.2, bob: 0.4 }), head: { rz: 0.08 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: -1.6 * w + 2 * h }, 'arm.L': { rx: -1.6 * w + 2 * h }, '*': { dz: 2 * w, dy: -4 * h, sz: 1 - 0.1 * h } };
  };
});

// =====================================================================================
// Fiends

// A one-horned ogre with a spiked club.
const OGRE = model((m) => {
  m.pair('leg', [2.2, 0, 6], () => m.limb(2.2, 0, 6, 1.6, 2.4, -0.4, 1, 1.4, 'b'));
  m.hull(0, 0, [[5, 3.6, 3], [6.6, 3.8, 3.1]], 'y'); // tiger-skin loincloth
  m.tint(-5, -4, 5, -3.4, 4, 7, 'k');
  m.tint(0, -4, 5, 1, 4, 7, 'k');
  m.hull(0, 0.2, [[6.6, 3.6, 2.8], [10, 4.4, 3.2], [13, 4.6, 3.2], [14.4, 3.4, 2.6]], 'b');
  m.pair('arm', [4.6, 0, 13], () => m.limb(4.6, 0, 13, 1.5, 5.8, -0.6, 8, 1.3, 'b'));
  m.part('arm.R', [4.6, 0, 13], () => {
    m.limb(6, -0.8, 7, 0.6, 6, -1.2, 18, 1.4, 'n');
    for (const z of [12, 14.4, 16.8]) m.sym(() => m.cone(6.6, -1.2, z, z + 0.4, 0.6, 'k'));
  });
  m.part('head', [0, 0, 14.4], () => {
    m.ell(0, -0.4, 16.8, 3.2, 3, 3, 'b');
    m.cone(0, -0.6, 19.2, 22.6, 1, 'y');
    for (let i = 0; i < 6; i++) m.ell(Math.cos(i) * 2.6, 1.2 + Math.sin(i) * 0.6, 18.4, 1.4, 1.4, 1.2, 'k');
    m.sym(() => m.cone(1.2, -3, 15, 16.4, 0.4, 'w'));
  });
  m.sym(() => m.paintFront(0.6, 17.4, 'y', 1.2, 0.8));
  m.sym(() => m.paintFront(1, 17.4, 'k', 0.5, 0.8));
  m.idle = (t) => ({ ...walk(t, { leg: 0.25, lift: 0.6, arm: 0.15, bob: 0.4 }), head: { rz: 0.08 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: 1.6 * w - 2.2 * h }, '*': { dy: -4 * h, rx: -0.1 * w + 0.15 * h } };
  };
});

// A witch riding a broom, a big pointed hat.
const WITCH = model((m) => {
  m.part('broom', [0, 0, 6], () => {
    m.rod(0, -7, 7, 0, 6, 5, 0.4, 'n');
    m.cone(0, 6, 5, 9.6, 1.8, 'y');
    for (let i = 0; i < 7; i++) m.rod(Math.cos(i) * 1.2, 6, 5 + Math.sin(i) * 1.2, Math.cos(i) * 2.2, 10, 4.6 + Math.sin(i) * 2.2, 0.35, 'y');
  });
  m.lathe(0, 0.6, [[4, 3.4], [6, 3], [10, 2.4], [12, 2]], 'b');
  m.pair('leg', [1, -0.6, 6], () => m.limb(1, -0.6, 6, 0.6, 1.8, -2.4, 3.2, 0.5, 'k'));
  m.pair('arm', [2.2, 0, 11], () => m.limb(2.2, 0, 11, 0.6, 1.2, -4, 8, 0.5, 'b'));
  m.part('head', [0, 0, 12], () => {
    m.ell(0, -0.2, 13.8, 2.2, 2, 2, 's');
    m.ell(0, 1, 13.2, 2.6, 2, 2.8, 'p');
    m.cyl(0, 0, 15, 15.6, 4.2, 'b');
    m.lathe(0, 0.4, [[15.6, 2.4], [19, 1.4], [21.6, 0.4]], 'b');
    m.tint(-3, -3, 15.6, 3, 3, 16.4, 'y');
    m.limb(0, -2.2, 13.6, 0.4, 0, -3.4, 13, 0.3, 's');
  });
  m.sym(() => m.paintFront(0.4, 14, 'k', 0.8, 0.6));
  m.idle = (t) => ({ '*': { dz: 3 + 1 * sn(t, 1), rx: 0.05 * sn(t, 1, 0.25) }, head: { rz: 0.1 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: -1.2 * w + 0.6 * h }, '*': { dy: 4 * w - 10 * h, dz: 3 + 2 * w - 2 * h, rx: 0.2 * h } };
  };
});

// A stone gargoyle crouching, wings folded.
const GARGOYLE = model((m) => {
  m.box(-4, -3, 0, 4, 3, 2, 'd'); // the plinth
  m.pair('leg', [2.4, -0.4, 4], () => m.ell(2.8, -0.4, 4, 1.6, 2.6, 2, 'b'));
  m.ell(0, 0.6, 7.6, 3.2, 3, 3.8, 'b');
  m.pair('arm', [2.6, -1, 9], () => m.limb(2.6, -1, 9, 0.8, 2.2, -2.8, 3, 0.7, 'b'));
  m.pair('wing', [2.4, 2.4, 10], () => {
    m.beam(2.4, 2.4, 10, 6.6, 3.6, 16, 1.2, 0.6, 'b');
    for (let i = 0; i < 3; i++) m.beam(6.6, 3.6, 16, 6 - i * 1.4, 3.4, 9 - i * 0.4, 2.2, 0.4, 'd', 1);
  });
  m.part('tail', [0, 3, 3], () => {
    m.limb(0, 3, 3, 0.6, 0, 7, 2, 0.4, 'b');
    m.cone(0, 7.2, 2, 4, 0.8, 'b');
  });
  m.part('head', [0, -1, 11], () => {
    m.ell(0, -1.4, 12.6, 2.6, 2.4, 2.2, 'b');
    m.ell(0, -3.6, 12, 1.4, 1, 1, 'b');
    m.sym(() => m.limb(1.6, -0.6, 14, 0.6, 2.8, 0.6, 16.4, 0.3, 'd'));
  });
  m.sym(() => m.paintFront(0.6, 12.8, 'r', 0.8, 0.6));
  m.idle = (t) => ({ head: { rz: 0.15 * sn(t, 0.5) }, 'wing.R': { ry: 0.08 * sn(t) }, 'wing.L': { ry: -0.08 * sn(t) }, tail: { rz: 0.2 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'wing.R': { ry: 0.9 * w }, 'wing.L': { ry: -0.9 * w }, 'arm.R': { rx: -1 * h }, 'arm.L': { rx: -1 * h }, '*': { dz: 4 * w, dy: -7 * h } };
  };
});

// A giggling clown juggling balls.
const CLOWN = model((m) => {
  m.pair('leg', [1.4, 0, 4], () => {
    m.limb(1.4, 0, 4, 0.9, 1.6, 0, 1.2, 0.8, 'p');
    m.ell(1.8, -1.6, 0.6, 1, 2, 0.6, 'r');
  });
  m.ell(0, 0, 7.4, 3.6, 3, 3.6, 'b');
  m.tint(0, -4, 3, 4, 4, 12, 'p');
  for (const z of [6, 8.4]) m.paintFront(-0.4, z, 'y', 0.8, 0.8);
  m.pair('arm', [3.2, 0, 9], () => m.limb(3.2, 0, 9, 0.7, 4.4, -1.6, 11, 0.6, 'b'));
  m.part('balls', [0, -2, 15], () => {
    for (const [x, z, c] of [[-4, 14, 'r'], [0, 17, 'y'], [4, 14.6, 'g']] as Array<[number, number, string]>) m.ell(x, -2.4, z, 1, 1, 1, c);
  });
  m.part('head', [0, 0, 10.6], () => {
    m.ell(0, 0, 12.6, 2.8, 2.6, 2.4, 'w');
    m.ell(0, -2.6, 12.4, 0.9, 0.9, 0.9, 'r');
    m.sym(() => m.ell(2.6, 0.4, 13, 1.4, 1.4, 1.4, 'r'));
    m.cone(0, 0, 14.4, 18, 1.6, 'q');
    m.ell(0, 0, 18.2, 0.6, 0.6, 0.6, 'y');
  });
  m.sym(() => m.paintFront(0.6, 13.2, 'k', 0.8, 0.8));
  m.paintFront(-1.4, 11, 'r', 2.8, 0.6);
  m.idle = (t) => ({ ...walk(t, { leg: 0.3, lift: 0.7, arm: 0.3, bob: 0.4 }), balls: { ry: t * TAU, dz: 0.6 * sn(t, 3) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { balls: { dy: -8 * h, ry: t * TAU * 3 }, 'arm.R': { rx: -1 * h }, 'arm.L': { rx: -1 * h }, '*': { dy: -3 * h, dz: 2 * w } };
  };
});

// A two-tailed cat demon walking upright, ghost flames at its tails.
const NEKOMATA = model((m) => {
  m.pair('leg', [1.4, 0, 4], () => m.limb(1.4, 0, 4, 0.9, 1.6, -0.4, 0.6, 0.8, 'b'));
  m.lathe(0, 0, [[3.6, 2.6], [6, 3], [9, 2.6], [10, 2]], 'b');
  m.tint(-3, -4, 3, 3, -1, 9, 'w');
  m.pair('tail', [0.6, 2, 5], () => {
    m.limb(0.6, 2, 5, 0.5, 3, 5, 9, 0.4, 'b');
    m.limb(3, 5, 9, 0.4, 3.4, 4.4, 13, 0.4, 'b');
    m.ell(3.4, 4.4, 14, 1, 1, 1.6, 'p');
  });
  m.pair('arm', [2.6, 0, 9], () => {
    m.limb(2.6, 0, 9, 0.6, 3.8, -1.6, 10.6, 0.5, 'b');
    m.cone(3.8, -2.4, 10.6, 11.8, 0.3, 'w');
  });
  m.part('head', [0, 0, 10], () => {
    m.ell(0, -0.4, 12.4, 3, 2.6, 2.4, 'b');
    m.sym(() => m.cone(2, 0, 13.8, 16.6, 1.2, 'b'));
    m.ell(0, -2.8, 11.6, 1.2, 0.6, 0.6, 'w');
  });
  m.sym(() => m.paintFront(0.6, 12.6, 'y', 1, 1));
  m.sym(() => m.paintFront(1, 12.6, 'k', 0.3, 1));
  m.paintFront(-0.3, 11.8, 'q', 0.6, 0.4);
  m.idle = (t) => ({ ...walk(t, { leg: 0.3, lift: 0.5, arm: 0.2, bob: 0.3 }), 'tail.R': { rz: 0.2 * sn(t) }, 'tail.L': { rz: 0.2 * sn(t, 1, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: 1 * w - 1.6 * h }, 'arm.L': { rx: 1 * w - 1.6 * h }, '*': { dy: -8 * h, dz: 3 * h } };
  };
});

// A towering one-eyed giant with a rock.
const CYCLOPS = model((m) => {
  m.pair('leg', [2.6, 0, 7], () => m.limb(2.6, 0, 7, 2, 2.8, -0.4, 1.2, 1.7, 'b'));
  m.hull(0, 0, [[6, 4.2, 3.4], [7.6, 4.4, 3.4]], 'n');
  m.hull(0, 0.2, [[7.6, 4, 3.2], [12, 5.4, 3.8], [16, 6, 4], [18, 4.6, 3.2]], 'b');
  m.pair('arm', [5.6, 0, 16.4], () => m.limb(5.6, 0, 16.4, 1.8, 7, -1, 10, 1.6, 'b'));
  m.part('arm.R', [5.6, 0, 16.4], () => m.ell(7.4, -1.6, 8.4, 2.6, 2.4, 2.2, 'd'));
  m.part('head', [0, 0, 18], () => {
    m.ell(0, -0.4, 20.6, 3.4, 3.2, 3, 'b');
    m.ell(0, -3, 21, 1.8, 0.8, 1.8, 'w');
    m.ell(0, -3.6, 21, 0.9, 0.5, 1, 'k');
    m.cone(0, 0, 23, 25.4, 0.9, 'd');
  });
  m.paintFront(-1.4, 19, 'o', 2.8, 0.6);
  m.idle = (t) => ({ ...walk(t, { leg: 0.2, lift: 0.6, arm: 0.15, bob: 0.5 }), head: { rz: 0.06 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: 2 * w - 2.4 * h }, '*': { dy: -4 * h, rx: -0.12 * w + 0.15 * h } };
  };
});

// =====================================================================================
// Dragons

// A baby dragon peeking out of its cracked egg.
const EGGDRAGON = model((m) => {
  m.lathe(0, 0, [[0, 2.6], [2, 4.4], [5, 5], [7.6, 4.6]], 'w');
  for (const x of [-4, -2, 0, 2, 4]) m.cone(x * 0.9, -0.6, 7, 9.4 - Math.abs(x) * 0.2, 1.2, 'w');
  for (const [x, z] of [[-2, 3], [2.4, 4.6]]) m.paintFront(x, z, 'p', 1.4, 1.2);
  m.part('head', [0, 0, 8], () => {
    m.ell(0, 0, 10.6, 3.2, 3, 2.8, 'b');
    m.ell(0, -2.6, 10, 1.6, 1, 1.2, 'l');
    m.sym(() => m.cone(1.6, 0.4, 12.6, 14.6, 0.6, 'y'));
  });
  m.pair('arm', [3, -1, 8], () => m.ell(3.6, -1.8, 8.4, 0.9, 0.9, 0.9, 'b'));
  m.part('shell', [0, 0, 13], () => {
    m.ell(0, 0.4, 13.6, 2.8, 2.6, 1.2, 'w');
    m.cone(1, 0.4, 14.4, 15.6, 1, 'w');
  });
  eyes(m, 10.8, 0.9);
  m.paintFront(-0.5, 9.4, 'k', 1, 0.4);
  m.idle = (t) => ({ '*': { rz: 0.12 * sn(t, 1) }, head: { dz: 0.4 * sn(t, 1, 0.2), rz: 0.1 * sn(t) }, shell: { dz: 0.5 * sn(t, 1, 0.2), rz: 0.2 * sn(t) } });
  m.attack = (t) => ({ ...hopAttack(6)(t), head: { rx: 0.4 * strike(t) }, shell: { dz: 3 * strike(t) } });
});

// A wyvern: two legs, great bat wings, a barbed tail.
const WYVERN = model((m) => {
  m.pair('leg', [2.2, 1, 6], () => {
    m.limb(2.2, 1, 6, 1.4, 2.4, 0.4, 1.4, 0.9, 'b');
    m.ell(2.4, -0.6, 0.6, 1, 1.6, 0.6, 'd');
  });
  m.ell(0, 1, 8.6, 3, 4.4, 3.4, 'b');
  m.ell(0, -1.6, 8, 2, 1.6, 2.6, 'l');
  m.part('tail', [0, 4.4, 7], () => {
    m.limb(0, 4.4, 7, 1.4, 0, 9, 4, 0.6, 'b');
    m.limb(0, 9, 4, 0.6, 0, 11, 7, 0.3, 'b');
    m.cone(0, 11, 7, 9, 1, 'd');
  });
  m.pair('wing', [2.4, 1, 11], () => {
    m.limb(2.4, 1, 11, 0.6, 8, 2, 17, 0.4, 'd');
    for (let i = 0; i < 4; i++) m.beam(8, 2, 17, 4 + i * 1.6, 2.4, 8 + i * 0.6, 3, 0.4, i % 2 ? 'p' : 'd', 1);
  });
  m.part('head', [0, -1.4, 11.4], () => {
    m.limb(0, -1.4, 11, 1.4, 0, -3.4, 15, 1.1, 'b');
    m.ell(0, -4.6, 16, 2, 2.6, 1.6, 'b');
    m.ell(0, -6.6, 15.4, 1.2, 1, 0.9, 'b');
    m.sym(() => m.limb(1.2, -3.6, 17, 0.5, 1.8, -1, 18.6, 0.2, 'y'));
  });
  m.sym(() => m.paintFront(0.6, 16.4, 'y', 0.8, 0.6));
  m.idle = (t) => ({ 'wing.R': { ry: 0.45 * sn(t, 1.5) }, 'wing.L': { ry: -0.45 * sn(t, 1.5) }, tail: { rz: 0.3 * sn(t) }, head: { rx: 0.06 * sn(t, 1.5) }, '*': { dz: 1 + 0.8 * sn(t, 1.5, 0.25) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'wing.R': { ry: 0.8 * w - 0.6 * h }, 'wing.L': { ry: -0.8 * w + 0.6 * h }, head: { rx: -0.4 * w + 0.5 * h }, 'leg.R': { rx: -1 * h }, 'leg.L': { rx: -1 * h }, '*': { dy: -8 * h, dz: 1 + 3 * w } };
  };
});

// An armored low dragon with plates down its back and a club tail.
const ANKYLO = model((m) => {
  m.ell(0, 1.4, 5.6, 4.8, 6.6, 3.4, 'b');
  for (let i = 0; i < 4; i++) m.sym(() => m.cone(2.6, -2.6 + i * 2.6, 7.6, 10, 1, 'l'));
  for (let i = 0; i < 4; i++) m.cone(0, -2 + i * 2.6, 8.4, 11, 1.1, 'l');
  m.pair('leg', [3, -2.6, 4], () => m.limb(3, -2.6, 4, 1.4, 3.4, -2.8, 0.8, 1.3, 'd'));
  m.pair('hind', [3, 5, 4], () => m.limb(3, 5, 4, 1.5, 3.4, 5, 0.8, 1.4, 'd'));
  m.part('tail', [0, 7.4, 5], () => {
    m.limb(0, 7.4, 5, 1.4, 0, 11, 4, 0.7, 'b');
    m.ell(0, 11.6, 4, 2, 1.6, 1.4, 'd');
  });
  m.part('head', [0, -4.8, 5], () => {
    m.ell(0, -6.4, 5, 2.4, 2.4, 2, 'b');
    m.sym(() => m.cone(1.8, -5.6, 6.4, 8, 0.6, 'l'));
  });
  m.sym(() => m.paintFront(0.6, 5.6, 'k', 0.8, 0.6));
  m.idle = (t) => {
    const s = sn(t, 1);
    return { 'leg.R': { rx: -0.2 * s }, 'leg.L': { rx: 0.2 * s }, 'hind.R': { rx: 0.2 * s }, 'hind.L': { rx: -0.2 * s }, tail: { rz: 0.4 * sn(t) }, head: { rz: 0.1 * sn(t, 1, 0.3) } };
  };
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { tail: { rz: 1.4 * w - 2.8 * h }, '*': { rz: -0.6 * w + 1.2 * h, dy: -3 * h } };
  };
});

// A dragon made of bones, ghost-fire in its eye sockets.
const BONEDRAGON = model((m) => {
  m.pair('leg', [2.6, 0, 7], () => {
    m.rod(2.6, 0, 7, 3, -1, 3.6, 0.5, 'b');
    m.rod(3, -1, 3.6, 3, 0, 0.6, 0.45, 'b');
    for (const dx of [-0.6, 0.6]) m.rod(3 + dx, 0, 0.4, 3 + dx * 1.4, -1.6, 0.3, 0.25, 'b');
  });
  m.rod(0, 4, 8, 0, -2, 11, 0.6, 'b'); // spine
  for (let i = 0; i < 4; i++) m.sym(() => m.limb(0.4, -1 + i * 1.4, 10.6 - i * 0.6, 0.35, 2.6, -1 + i * 1.4, 7.6 - i * 0.4, 0.25, 'b'));
  m.part('tail', [0, 4, 8], () => {
    for (let i = 0; i < 6; i++) m.ell(0, 4.6 + i * 1.3, 8 - i * 0.9, 0.6 - i * 0.05, 0.6, 0.6, 'b');
  });
  m.pair('wing', [1, -1, 11], () => {
    m.rod(1, -1, 11, 5, 0, 16, 0.4, 'b');
    m.rod(5, 0, 16, 9, 1, 13, 0.3, 'b');
    for (let i = 0; i < 3; i++) m.rod(5 + i * 1.4, 0.4, 15.4 - i * 0.6, 4 + i * 2, 1, 9, 0.2, 'b');
  });
  m.part('head', [0, -2.4, 12], () => {
    m.limb(0, -2.4, 11.6, 0.6, 0, -4, 15, 0.5, 'b');
    m.ell(0, -5, 16, 2, 2.2, 1.8, 'b');
    m.beam(0, -6.6, 15.4, 0, -9, 14.8, 2, 1.2, 'b');
    m.beam(0, -6.4, 14, 0, -8.6, 13.4, 1.6, 0.6, 'b');
    m.sym(() => m.limb(1.2, -4, 17, 0.4, 2.6, -2, 19, 0.2, 'b'));
  });
  m.sym(() => m.paintFront(0.4, 16.2, 'p', 1, 0.8));
  m.idle = (t) => ({ 'wing.R': { ry: 0.2 * sn(t) }, 'wing.L': { ry: -0.2 * sn(t) }, head: { rx: 0.08 * sn(t, 1, 0.2), rz: 0.05 * sn(t, 0.5) }, tail: { rz: 0.2 * sn(t) }, '*': { dz: 0.3 * Math.abs(sn(t)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.4 * w + 0.6 * h, dy: -2 * h }, 'wing.R': { ry: 0.6 * w }, 'wing.L': { ry: -0.6 * w }, '*': { dy: -6 * h } };
  };
});

// A three-horned plant-eating dragon with a bony frill.
const TRICERA = model((m) => {
  m.ell(0, 1.6, 6.4, 4.2, 6.2, 3.8, 'b');
  m.pair('leg', [2.8, -2, 4], () => m.limb(2.8, -2, 4, 1.4, 3, -2.2, 0.8, 1.3, 'b'));
  m.pair('hind', [2.8, 5, 4], () => m.limb(2.8, 5, 4, 1.6, 3, 5, 0.8, 1.4, 'b'));
  m.part('tail', [0, 7.4, 6], () => m.limb(0, 7.4, 6, 1.4, 0, 11, 4, 0.5, 'b'));
  m.part('head', [0, -4, 7], () => {
    m.ell(0, -6, 7, 2.6, 2.8, 2.4, 'b');
    m.beam(0, -3.4, 9.6, 0, -2, 14, 8, 0.8, 'l'); // frill
    m.tint(-4, -4, 13, 4, 0, 14.4, 'p');
    m.limb(0, -8, 7.4, 0.9, 0, -9.4, 6.4, 0.5, 'l');
    m.sym(() => m.limb(1.4, -6.6, 9.2, 0.6, 2, -10, 11.4, 0.2, 'w'));
    m.cone(0, -8.4, 8, 10, 0.5, 'w');
  });
  m.sym(() => m.paintFront(1.2, 7.6, 'k', 0.6, 0.6));
  m.idle = (t) => {
    const s = sn(t, 1);
    return { 'leg.R': { rx: -0.2 * s }, 'leg.L': { rx: 0.2 * s }, 'hind.R': { rx: 0.2 * s }, 'hind.L': { rx: -0.2 * s }, tail: { rz: 0.3 * sn(t) }, head: { rx: 0.06 * sn(t, 1, 0.3) } };
  };
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.3 * w + 0.3 * h }, '*': { dy: 3 * w - 9 * h, rx: 0.05 * w - 0.08 * h } };
  };
});

// A long eastern sky dragon coiling through the clouds, whiskers and a pearl.
const SKYDRAGON = model((m) => {
  for (const [x, y, z] of [[-5, 2, 2], [4, 3, 1.6], [0, -3, 1.4], [6, -2, 2.4]]) m.ell(x, y, z, 3.4, 2.4, 1.6, 'w');
  const pts: Array<[number, number, number]> = [];
  for (let i = 0; i <= 16; i++) {
    const u = i / 16;
    pts.push([Math.sin(u * TAU * 1.25) * 5.6, 3 - u * 1 + Math.cos(u * TAU * 1.25) * 3, 3 + u * 13]);
  }
  m.part('body', [0, 0, 8], () => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0, z0] = pts[i];
      const [x1, y1, z1] = pts[i + 1];
      m.limb(x0, y0, z0, 1.2 + i * 0.03, x1, y1, z1, 1.2 + (i + 1) * 0.03, 'b');
      if (i % 2 === 0) m.cone(x0, y0 + 0.8, z0 + 1, z0 + 2.4, 0.5, 'y');
    }
  });
  const [hx, hy, hz] = pts[pts.length - 1];
  m.part('head', [hx, hy, hz], () => {
    m.ell(hx, hy - 1.4, hz + 1.4, 2.2, 3, 1.8, 'b');
    m.ell(hx, hy - 4, hz + 1, 1.4, 1.4, 1.2, 'l');
    m.sym(() => {
      m.limb(hx + 1, hy - 0.6, hz + 2.8, 0.4, hx + 2.6, hy + 1.6, hz + 5.4, 0.2, 'y');
      m.limb(hx + 1, hy - 4.6, hz + 0.6, 0.2, hx + 4, hy - 5, hz - 1.4, 0.1, 'y');
    });
  });
  m.part('pearl', [-3, -4, 12], () => m.ell(-3.4, -4.4, 12.4, 1.2, 1.2, 1.2, 'y'));
  m.sym(() => m.paintFront(hx + 0.6, hz + 1.8, 'r', 0.6, 0.6));
  m.idle = (t) => ({ body: { rz: 0.08 * sn(t, 0.5), dz: 0.6 * sn(t) }, head: { rz: 0.1 * sn(t, 0.5), dz: 0.6 * sn(t), rx: 0.05 * sn(t, 1, 0.2) }, pearl: { dz: 0.8 * sn(t, 1, 0.5), rz: 0.4 * sn(t, 0.3) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { dy: -5 * h, dz: -3 * h, rx: 0.4 * h }, body: { dy: -3 * h, sz: 1 - 0.1 * h }, pearl: { dy: -9 * h }, '*': { dz: 2 * w } };
  };
});

export const NEW_MODELS_3: Record<string, Voxels> = {
  puffer: PUFFER,
  shrimp: SHRIMP,
  squid: SQUID,
  shark: SHARK,
  angler: ANGLER,
  kappa: KAPPA,
  seamonk: SEAMONK,
  oneeye: ONEEYE,
  tengu: TENGU,
  faceless: FACELESS,
  reaper: REAPER,
  skeleton: SKELETON,
  mummy: MUMMY,
  snowchild: SNOWCHILD,
  crane: CRANE,
  candle: CANDLE,
  gears: GEARS,
  tinrobot: TINROBOT,
  luckycat: LUCKYCAT,
  blockgolem: BLOCKGOLEM,
  ogre: OGRE,
  witch: WITCH,
  gargoyle: GARGOYLE,
  clown: CLOWN,
  nekomata: NEKOMATA,
  cyclops: CYCLOPS,
  eggdragon: EGGDRAGON,
  wyvern: WYVERN,
  ankylo: ANKYLO,
  bonedragon: BONEDRAGON,
  tricera: TRICERA,
  skydragon: SKYDRAGON,
};

