// Voxel models made for this game (the rest came over from the roguelike, see Models.ts).
// Same conventions: x to the creature's right, y forward into the screen (its front is -y), z up,
// feet on z = 0; units of 24 x 24 x 28. Materials: b base, l light, d dark, o darkest, w white, k black,
// r red, y yellow, s skin, n brown, t steel, i iron, g green; p and q are free for a species' tints.
import { Voxels, type Pose } from './Voxel';

const TAU = Math.PI * 2;
const sn = (t: number, k = 1, ph = 0): number => Math.sin((t * k + ph) * TAU);
const clamp01 = (x: number): number => Math.max(0, Math.min(1, x));
const smooth = (x: number): number => { const c = clamp01(x); return c * c * (3 - 2 * c); };
const ramp = (t: number, a: number, b: number): number => smooth((t - a) / (b - a));
const hump = (t: number, a: number, pk: number, b: number): number => ramp(t, a, pk) * (1 - ramp(t, pk, b));
const windUp = (t: number): number => hump(t, 0, 0.2, 0.32);
const strike = (t: number): number => hump(t, 0.2, 0.3, 0.85);

function model(build: (m: Voxels) => void): Voxels {
  const m = new Voxels();
  build(m);
  return m;
}

function eyes(m: Voxels, z: number, spread: number, white = 'w', pupil = 'k'): void {
  m.sym(() => {
    m.paintFront(spread, z, white, 2, 2);
    m.paintFront(spread, z, pupil, 1, 2);
    m.paintFront(spread, z + 1.5, white, 0.5, 0.5);
  });
}

function walk(t: number, o: { leg?: number; lift?: number; arm?: number; bob?: number } = {}): Pose {
  const s = sn(t);
  const leg = o.leg ?? 0.5;
  const lift = o.lift ?? 1.2;
  const arm = o.arm ?? 0.4;
  return {
    'leg.R': { rx: -leg * s, dz: lift * Math.max(0, s) },
    'leg.L': { rx: leg * s, dz: lift * Math.max(0, -s) },
    'arm.R': { rx: arm * s },
    'arm.L': { rx: -arm * s },
    '*': { dz: (o.bob ?? 0.5) * Math.abs(s) },
  };
}

// A hop toward the target, squashing first.
const hopAttack = (dist = 6) => (t: number): Pose => {
  const w = windUp(t);
  const h = strike(t);
  return { '*': { sz: 1 - 0.2 * w + 0.1 * h, sx: 1 + 0.1 * w, dy: -dist * h, dz: 3 * h } };
};

// =====================================================================================
// Slimes

// Two round rice cakes stacked up, a little orange on top.
const MOCHI = model((m) => {
  m.ell(0, 0, 3.4, 7.4, 6.8, 3.4, 'b');
  m.part('top', [0, 0, 6.6], () => {
    m.ell(0, 0, 8.4, 5.2, 4.8, 2.6, 'b');
    m.ell(0, 0, 11.6, 2.4, 2.4, 2.1, 'p');
    m.ell(1.8, -0.3, 13.6, 1.8, 0.5, 0.7, 'g');
  });
  eyes(m, 3.4, 2.4);
  m.sym(() => m.paintFront(4.6, 2.6, 'q', 1.5, 1));
  m.paintFront(-1, 2.2, 'k', 2, 0.6);
  m.idle = (t) => ({ '*': { sz: 1 + 0.08 * sn(t), sx: 1 - 0.05 * sn(t) }, top: { dz: 0.5 * sn(t, 1, 0.15), rz: 0.08 * sn(t) } });
  m.attack = hopAttack(6);
});

// A little cloud with a face; rain drips under it.
const CLOUD = model((m) => {
  m.ell(0, 0, 13, 6.2, 4.6, 3.6, 'b');
  m.ell(-4.6, 0.4, 12, 3.4, 3.4, 2.8, 'b');
  m.ell(4.8, 0.4, 12.2, 3.6, 3.4, 3, 'b');
  m.ell(-1.6, 0.6, 16, 3.6, 3.4, 3, 'b');
  m.ell(2.4, 0.4, 16.4, 3.2, 3.2, 2.8, 'b');
  m.ell(0, 1, 10.4, 6, 3.6, 1.6, 'd');
  m.part('rain', [0, 0, 6], () => {
    for (const [x, y, z] of [[-4, -1, 7], [-1.2, 0, 5], [1.6, -1, 7.6], [4.2, 0.5, 5.4], [-2.6, 1, 3.4], [2.8, 0.8, 2.8]]) m.ell(x, y, z, 0.6, 0.6, 1.1, 'p');
  });
  eyes(m, 13, 1.6);
  m.paintFront(-1, 11.4, 'k', 2, 0.6);
  m.sym(() => m.paintFront(4.2, 11.8, 'q', 1.5, 0.8));
  m.idle = (t) => ({ '*': { dz: 1 * sn(t), dx: 0.6 * sn(t, 0.5) }, rain: { dz: -3 * ((t * 2) % 1), sz: 1 } });
  m.attack = (t) => {
    const h = strike(t);
    return { '*': { dy: -5 * h, sx: 1 + 0.1 * h }, rain: { dz: -4 * h, sz: 1 + 0.5 * h } };
  };
});

// =====================================================================================
// Beasts

const RABBIT = model((m) => {
  m.ell(0, 1, 5, 4, 4.4, 4.4, 'b');
  m.ell(0, -1.6, 4.4, 2.8, 2, 3, 'w'); // belly
  m.pair('foot', [2.4, -2, 1], () => m.ell(2.4, -2.4, 1, 1.4, 2.4, 1, 'b'));
  m.ell(0, 5.4, 4.6, 1.6, 1.6, 1.6, 'w'); // tail puff
  m.part('head', [0, -1, 9], () => {
    m.ell(0, -1.4, 11.2, 3.6, 3.2, 3.2, 'b');
    m.ell(0, -4.2, 10.4, 1.4, 1, 1, 'w');
  });
  m.pair('ear', [1.4, 0, 13.6], () => {
    m.ell(1.7, 0.2, 17.6, 1.1, 0.8, 3.8, 'b');
    m.ell(1.7, -0.5, 17.6, 0.6, 0.4, 3, 'p');
  });
  eyes(m, 11.4, 0.9);
  m.paintFront(-0.5, 10.4, 'p', 1, 0.8);
  m.idle = (t) => ({
    'ear.R': { rx: 0.15 * sn(t, 2), ry: 0.1 },
    'ear.L': { rx: 0.15 * sn(t, 2, 0.3), ry: -0.1 },
    head: { rx: 0.05 * sn(t, 2) },
    '*': { dz: 0.8 * Math.max(0, sn(t, 2)) },
  });
  m.attack = hopAttack(7);
});

const BOAR = model((m) => {
  m.ell(0, 1.4, 7, 4.6, 6.6, 4.2, 'b');
  for (let i = 0; i < 6; i++) m.box(-0.8, -3 + i * 1.6, 10.6, 0.8, -2 + i * 1.6, 12.4 - Math.abs(i - 1.5) * 0.3, 'd'); // the bristly mane
  m.pair('leg', [2.8, -2.6, 4.6], () => m.limb(2.8, -2.6, 5, 1.4, 2.9, -2.6, 0.6, 1.2, 'd'));
  m.pair('hind', [2.8, 5, 4.6], () => m.limb(2.8, 5, 5, 1.6, 2.9, 5, 0.6, 1.2, 'd'));
  m.part('tail', [0, 7.6, 8], () => m.rod(0, 7.6, 8, 0, 9, 6.4, 0.5, 'd'));
  m.part('head', [0, -4.4, 7.6], () => {
    m.ell(0, -6, 7.6, 3.4, 3.2, 3.2, 'b');
    m.ell(0, -9, 6.6, 1.9, 1.2, 1.6, 'l');
    m.sym(() => {
      m.rod(1.4, -8.6, 5.6, 2.4, -10, 8.4, 0.45, 'w'); // tusks
      m.cone(2.2, -5, 10, 12.6, 1.2, 'd'); // ears
    });
  });
  m.sym(() => m.paintFront(0.6, 6.6, 'k', 0.6, 0.6));
  m.sym(() => {
    m.paintFront(1.4, 8.6, 'r', 1, 1);
  });
  m.idle = (t) => {
    const s = sn(t, 2);
    return {
      'leg.R': { rx: -0.3 * s }, 'leg.L': { rx: 0.3 * s }, 'hind.R': { rx: 0.3 * s }, 'hind.L': { rx: -0.3 * s },
      head: { rx: 0.08 * sn(t, 2, 0.2) }, tail: { ry: 0.4 * sn(t, 3) }, '*': { dz: 0.3 * Math.abs(s) },
    };
  };
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: 0.35 * w - 0.3 * h }, '*': { dy: 3 * w - 8 * h, rx: -0.08 * w + 0.1 * h } };
  };
});

// A banded shell on short legs; it rolls up into a ball to attack.
const ARMADILLO = model((m) => {
  m.ell(0, 1, 6, 5.2, 6.6, 5.2, 'b');
  for (const y of [-3, -0.6, 1.8, 4.2]) m.tint(-6, y, 0, 6, y + 0.7, 13, 'd');
  m.ell(0, 0.6, 2.2, 4.4, 5.6, 1.6, 'l'); // underside
  m.pair('leg', [3, -2.8, 2], () => m.ell(3.2, -2.8, 1.2, 1.3, 1.5, 1.4, 'l'));
  m.pair('hind', [3, 4, 2], () => m.ell(3.2, 4, 1.2, 1.3, 1.5, 1.4, 'l'));
  m.part('head', [0, -5.4, 5], () => {
    m.ell(0, -6.6, 4.6, 2.2, 2.6, 2.2, 'l');
    m.ell(0, -9, 3.8, 1, 1.4, 0.9, 'l');
    m.sym(() => m.cone(1.5, -6, 6.4, 9, 0.9, 'l'));
  });
  m.part('tail', [0, 7, 3], () => m.limb(0, 7, 3, 1.1, 0, 10.4, 1.4, 0.4, 'd'));
  m.sym(() => m.paintFront(0.6, 5, 'k', 0.8, 0.8));
  m.idle = (t) => ({ head: { rz: 0.2 * sn(t), dz: 0.3 * sn(t, 2) }, tail: { rz: 0.3 * sn(t) }, '*': { dz: 0.2 * Math.abs(sn(t, 2)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    const ball = hump(t, 0.05, 0.25, 0.8);
    return { head: { dy: 3 * ball, dz: -1 * ball }, tail: { rx: 1.5 * ball }, '*': { rx: -TAU * h * 0.9, dy: -9 * h, sz: 1 - 0.15 * ball + 0 * w } };
  };
});

// A sitting fox with nine tails fanned out behind it.
const FOX = model((m) => {
  m.part('tails', [0, 4, 5], () => {
    for (let i = 0; i < 9; i++) {
      const a = -1.1 + (2.2 * i) / 8;
      const x = Math.sin(a) * 8.4;
      const z = 5 + Math.cos(a) * 8.6;
      m.limb(0, 4, 5, 1.2, x, 7, z, 1.6, 'b');
      m.ell(x * 1.06, 7.2, z + 0.4, 1.3, 1.3, 1.3, 'w');
    }
  });
  m.ell(0, 1.4, 6, 3.6, 4, 5, 'b');
  m.ell(0, -1.4, 7, 2.4, 1.6, 3.8, 'w'); // chest
  m.pair('leg', [2, -1.8, 4], () => m.limb(2, -1.8, 4, 1, 2, -2.6, 0.6, 0.8, 'b'));
  m.part('head', [0, -1, 11], () => {
    m.ell(0, -1, 13.2, 3.3, 2.8, 2.8, 'b');
    m.ell(0, -3.8, 12.4, 1.5, 2, 1.3, 'w');
    m.ell(0, -5.6, 12.6, 0.5, 0.4, 0.4, 'k');
    m.sym(() => {
      m.cone(2.1, -0.4, 14.8, 19.2, 1.5, 'b');
      m.cone(2.1, -0.7, 17.4, 19.2, 0.6, 'k');
    });
  });
  m.sym(() => {
    m.paintFront(0.8, 13.4, 'y', 1.4, 1);
    m.paintFront(0.8, 13.4, 'k', 0.6, 1);
    m.paintFront(2.2, 12.2, 'r', 0.8, 0.6);
  });
  m.idle = (t) => ({ tails: { rz: 0.12 * sn(t), sx: 1 + 0.04 * sn(t, 2) }, head: { rz: 0.1 * sn(t, 1, 0.3), rx: 0.04 * sn(t, 2) }, '*': { dz: 0.2 * Math.abs(sn(t)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { tails: { sx: 1 + 0.25 * w, sz: 1 + 0.15 * w, rx: 0.3 * h }, head: { rx: 0.3 * h }, '*': { dy: -6 * h, dz: 2 * h } };
  };
});

// =====================================================================================
// Flyers

// A round chick still wearing a bit of its shell as a cap.
const CHICK = model((m) => {
  m.ell(0, 0.4, 5.4, 4.4, 4.2, 4.4, 'b');
  m.part('head', [0, 0, 9], () => {
    m.ell(0, -0.2, 10.4, 3.4, 3.2, 3.2, 'b');
    m.lathe(0, 0, [[11.6, 3.4], [13, 3], [14.2, 1.8], [14.6, 0.6]], 'w');
    for (const x of [-2.6, -0.8, 1, 2.8]) m.cone(x, -1.6, 12.6, 13.8, 0.9, 'w');
    m.ell(0, -3.4, 9.8, 1.2, 1.4, 0.7, 'p'); // beak
  });
  m.pair('wing', [4, 0.6, 6.6], () => m.ell(4.6, 0.8, 5.8, 1, 2.2, 2.4, 'd'));
  m.pair('leg', [1.6, -0.4, 1.4], () => m.box(1, -2.4, 0, 2.4, 0.4, 0.8, 'p'));
  eyes(m, 10.4, 1, 'k', 'k');
  m.idle = (t) => ({ 'wing.R': { ry: -0.3 * Math.max(0, sn(t, 2)) }, 'wing.L': { ry: 0.3 * Math.max(0, sn(t, 2)) }, head: { rz: 0.15 * sn(t) }, '*': { dz: 0.7 * Math.max(0, sn(t, 2)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.3 * w + 0.6 * h, dy: -2 * h }, '*': { dy: -5 * h, rx: 0.2 * h } };
  };
});

const OWL = model((m) => {
  m.ell(0, 0.4, 8.6, 4.8, 4.2, 7.4, 'b');
  m.ell(0, -2.6, 6.4, 3.2, 2, 4, 'l'); // breast
  for (const [x, z] of [[-1.6, 7], [0.6, 5.4], [1.8, 7.6], [-0.6, 4.4]]) m.paintFront(x, z, 'd', 0.8, 0.6);
  m.ell(0, -3, 12, 4, 1.4, 3, 'l'); // the face disc
  m.sym(() => {
    m.ell(1.8, -4, 12.4, 1.5, 0.7, 1.5, 'y');
    m.ell(1.8, -4.5, 12.4, 0.7, 0.4, 0.8, 'k');
    m.cone(2.8, 0, 14.6, 18.4, 1.1, 'd'); // ear tufts
  });
  m.box(-0.5, -4.8, 10.2, 0.5, -3.8, 11.4, 'y'); // beak
  m.pair('wing', [4.4, 0.4, 12], () => m.ell(4.8, 0.8, 8.4, 1.4, 3.2, 5.2, 'd'));
  m.pair('leg', [1.6, -1, 1], () => m.box(0.8, -2.2, 0, 2.4, -0.6, 1.4, 'y'));
  m.idle = (t) => ({ '*': { rz: 0.18 * sn(t, 0.5), dz: 0.3 * Math.abs(sn(t)) }, 'wing.R': { ry: -0.08 * Math.abs(sn(t)) }, 'wing.L': { ry: 0.08 * Math.abs(sn(t)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'wing.R': { ry: -1.1 * w - 0.6 * h }, 'wing.L': { ry: 1.1 * w + 0.6 * h }, '*': { dy: -6 * h, dz: 3 * w } };
  };
});

// A hawk in flight, wings spread wide.
const HAWK = model((m) => {
  m.ell(0, 0.4, 12, 2.6, 5, 2.6, 'b');
  m.ell(0, -1.4, 11, 2, 3, 1.8, 'w');
  m.part('head', [0, -4, 13], () => {
    m.ell(0, -4.8, 13.8, 2.2, 2.4, 2.2, 'b');
    m.rod(0, -6.8, 13.6, 0, -7.6, 12.6, 0.55, 'y');
    m.sym(() => m.ell(1.6, -5.8, 14.4, 0.6, 0.5, 0.6, 'y'));
  });
  m.pair('wing', [2.2, 0, 13], () => {
    m.ell(6.4, 0.6, 13.6, 5, 2.8, 0.7, 'b');
    for (let i = 0; i < 4; i++) m.box(9 + i * 0.6, 1 + i * 0.4, 13, 10.4 + i * 0.6, 3.2 + i * 0.3, 14, 'd');
  });
  m.part('tail', [0, 4.6, 12], () => m.ell(0, 7, 11.6, 2.4, 2.6, 0.6, 'd'));
  m.sym(() => m.rod(1, -0.6, 9.6, 1.2, -1.4, 7.8, 0.45, 'y'));
  m.idle = (t) => ({ 'wing.R': { ry: 0.5 * sn(t, 2) }, 'wing.L': { ry: -0.5 * sn(t, 2) }, tail: { rx: 0.1 * sn(t, 2) }, '*': { dz: 1.2 * sn(t, 2, 0.25) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'wing.R': { ry: -0.8 * w + 0.6 * h }, 'wing.L': { ry: 0.8 * w - 0.6 * h }, head: { rx: 0.4 * h }, '*': { dy: -7 * h, dz: 2 * w - 4 * h, rx: 0.4 * h } };
  };
});

// The undying bird: flame-feathered wings raised, a long trailing tail, a crest of fire.
const PHOENIX = model((m) => {
  m.part('tail', [0, 3, 8], () => {
    for (const [x, c] of [[-2.4, 'r'], [0, 'y'], [2.4, 'r']] as Array<[number, string]>) {
      m.limb(x * 0.4, 3, 8, 1, x, 10.4, 3, 0.9, c);
      m.ell(x * 1.1, 11, 2.4, 1.2, 1.4, 1.2, 'y');
    }
  });
  m.ell(0, 0.6, 9, 3.6, 4.2, 4.4, 'b');
  m.ell(0, -1.8, 9.4, 2.6, 2, 3.2, 'y');
  m.pair('leg', [1.4, 0, 5], () => m.limb(1.4, 0, 5.4, 0.6, 1.6, -0.6, 0.6, 0.5, 'y'));
  m.part('head', [0, -1.6, 13], () => {
    m.limb(0, -1, 12, 1.8, 0, -2.4, 15.4, 1.6, 'b');
    m.ell(0, -2.8, 16.6, 2.1, 2.4, 2, 'b');
    m.cone(0, -5.2, 16, 16.6, 0.9, 'y');
    m.rod(0, -4.6, 16.2, 0, -6, 15.6, 0.5, 'y');
    for (const [y, z] of [[-1.6, 21], [0.2, 21.6], [1.8, 20.4]]) m.rod(0, -2.4, 18, 0, y, z, 0.45, 'y');
    m.sym(() => m.ell(1.4, -4, 17.2, 0.5, 0.4, 0.5, 'k'));
  });
  m.pair('wing', [3, 0.6, 12], () => {
    for (let i = 0; i < 5; i++) {
      const x = 4 + i * 1.4;
      m.limb(3, 0.6, 12, 0.9, x, 1.2 + i * 0.3, 15 + i * 1.6 - i * i * 0.25, 0.8, i % 2 ? 'r' : 'b');
      m.ell(x, 1.2 + i * 0.3, 15.6 + i * 1.6 - i * i * 0.25, 0.9, 0.7, 1.2, 'y');
    }
  });
  m.idle = (t) => ({ 'wing.R': { ry: 0.25 * sn(t) }, 'wing.L': { ry: -0.25 * sn(t) }, tail: { rz: 0.1 * sn(t, 1, 0.3) }, head: { rx: 0.05 * sn(t, 2) }, '*': { dz: 0.8 * sn(t, 1, 0.25) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'wing.R': { ry: 0.6 * w - 1 * h }, 'wing.L': { ry: -0.6 * w + 1 * h }, head: { rx: 0.3 * h }, '*': { dy: -6 * h, dz: 3 * w } };
  };
});

// =====================================================================================
// Plants

const CACTUS = model((m) => {
  m.lathe(0, 0, [[0, 3.6], [10, 3.6], [12, 3], [13.4, 1.6], [13.8, 0.6]], 'b');
  for (const a of [0, 1, 2, 3, 4, 5]) {
    const x = Math.cos(a * 1.05) * 3.7;
    const y = Math.sin(a * 1.05) * 3.7;
    m.box(x - 0.3, y - 0.3, 1, x + 0.3, y + 0.3, 12, 'd');
  }
  m.pair('arm', [3.4, 0, 6.4], () => {
    m.rod(3.4, 0, 6.4, 6.4, 0, 6.4, 1.4, 'b');
    m.rod(6.4, 0, 6.4, 6.4, 0, 10.6, 1.4, 'b');
    m.ell(6.4, 0, 10.6, 1.4, 1.4, 1, 'b');
  });
  m.part('flower', [0, 0, 13.6], () => {
    for (let i = 0; i < 5; i++) m.ell(Math.cos(i * 1.26) * 1.4, Math.sin(i * 1.26) * 1.4, 14.4, 1.1, 1.1, 0.6, 'p');
    m.ell(0, 0, 14.8, 0.8, 0.8, 0.6, 'y');
  });
  for (const [x, z] of [[-2.6, 4], [2.2, 3], [-1.4, 11], [2.6, 9.4]]) m.paintFront(x, z, 'w', 0.5, 0.5);
  eyes(m, 8, 0.6);
  m.paintFront(-1, 6.2, 'k', 2, 0.6);
  m.idle = (t) => ({ 'arm.R': { ry: 0.15 * sn(t) }, 'arm.L': { ry: -0.15 * sn(t, 1, 0.5) }, flower: { rz: 0.3 * sn(t) }, '*': { sz: 1 + 0.03 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: -1.2 * h }, 'arm.L': { rx: -1.2 * h }, '*': { dy: -4 * h, rx: -0.1 * w + 0.15 * h } };
  };
});

// A snapping trap on a stalk, leaves splayed at its foot.
const FLYTRAP = model((m) => {
  m.sym(() => {
    m.ell(4, -1, 1, 4, 1.6, 0.6, 'g');
    m.ell(1.6, 4, 1, 1.6, 4, 0.6, 'g');
  });
  m.ell(0, -3.6, 1, 1.6, 3.2, 0.6, 'g');
  m.limb(0, 0, 0, 1.5, 0, 0.6, 9, 1, 'g');
  m.part('head', [0, 0.4, 10], () => {
    m.ell(0, -1.6, 10.6, 4.6, 4.4, 1.8, 'b'); // the lower jaw
    m.ell(0, -1.8, 11.6, 3.8, 3.6, 0.6, 'p');
    for (let i = -3; i <= 3; i += 1.5) m.box(i - 0.3, -6, 11.2, i + 0.3, -5.4, 12.6, 'w');
  });
  m.part('jaw', [0, 2.4, 12], () => {
    m.ell(0, -1.4, 13.8, 4.6, 4.4, 1.8, 'b');
    m.ell(0, -1.6, 12.8, 3.8, 3.6, 0.6, 'p');
    for (let i = -2.25; i <= 2.25; i += 1.5) m.box(i - 0.3, -6, 11.8, i + 0.3, -5.4, 13.2, 'w');
    m.sym(() => m.ell(2, -2.6, 15.2, 0.9, 0.9, 0.9, 'y'));
  });
  m.idle = (t) => ({ jaw: { rx: 0.25 + 0.15 * sn(t) }, head: { rz: 0.12 * sn(t, 0.5) }, '*': { rz: 0.06 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { jaw: { rx: 0.7 * w - 0.1 * h }, head: { dy: -4 * h, rx: 0.2 * h }, '*': { dy: -2 * h } };
  };
});

// A walking tree: a face in the bark, branch arms, a crown of leaves.
const TREANT = model((m) => {
  m.pair('leg', [2.6, 0, 4], () => {
    m.limb(2.4, 0, 6, 1.9, 3.2, -0.6, 1, 1.6, 'n');
    m.limb(3.2, -0.6, 1, 1.2, 4.8, -2.6, 0.5, 0.8, 'n');
  });
  m.hull(0, 0, [[4, 4, 3.4], [10, 3.6, 3], [15, 3.8, 3.2], [18, 4.2, 3.4]], 'n');
  for (const x of [-2.4, 0.6, 2.8]) m.tint(x, -4, 4, x + 0.5, 4, 17, 'o');
  m.paintFront(-2.6, 13, 'k', 2, 1.6);
  m.paintFront(0.8, 13, 'k', 2, 1.6);
  m.paintFront(-1.8, 13.4, 'y', 1, 0.8);
  m.paintFront(1.4, 13.4, 'y', 1, 0.8);
  m.paintFront(-1.6, 9.6, 'k', 3.2, 1.2);
  m.pair('arm', [3.6, 0, 15], () => {
    m.limb(3.6, 0, 15, 1.5, 7.6, -1, 11, 1, 'n');
    m.limb(7.6, -1, 11, 1, 8.4, -2.6, 8.4, 0.6, 'n');
    m.ell(8.8, -1.4, 12.4, 2.2, 2, 1.8, 'b');
  });
  m.part('crown', [0, 0, 18], () => {
    m.ell(0, 0.6, 21, 6.4, 5, 3.6, 'b');
    m.ell(-3.6, 0, 23.2, 3.4, 3.2, 2.6, 'l');
    m.ell(3.2, 1.2, 23.8, 3.2, 3, 2.6, 'b');
    m.ell(0, 1, 25, 3, 3, 2.2, 'l');
  });
  m.idle = (t) => pose2(walk(t, { leg: 0.25, lift: 0.6, arm: 0.15, bob: 0.3 }), { crown: { rz: 0.06 * sn(t), rx: 0.04 * sn(t, 1, 0.25) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: 1.2 * w - 1.6 * h }, 'arm.L': { rx: 1.2 * w - 1.6 * h }, crown: { rx: 0.2 * h }, '*': { dy: -3 * h, rx: -0.1 * w + 0.15 * h } };
  };
});

function pose2(a: Pose, b: Pose): Pose {
  const out: Pose = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = { ...(out[k] ?? {}), ...v };
  return out;
}

// A sapling that pulled up its roots and walks.
const SAPLING = model((m) => {
  m.pair('leg', [1.4, 0, 3], () => {
    m.limb(1.4, 0, 3.6, 1, 2, -0.4, 0.6, 0.8, 'n');
    m.ell(2.2, -1.2, 0.5, 1, 1.4, 0.5, 'n');
  });
  m.hull(0, 0, [[3, 2.6, 2.2], [6.5, 2.4, 2], [9.6, 2, 1.8]], 'n');
  m.pair('arm', [2, 0, 7.4], () => {
    m.rod(2, 0, 7.4, 4.8, -0.6, 9.6, 0.5, 'n');
    m.ell(5.2, -0.6, 10.2, 1.3, 0.6, 0.9, 'b');
  });
  m.part('crown', [0, 0, 10], () => {
    m.ell(0, 0, 12.8, 4.6, 4.2, 3.4, 'b');
    m.ell(-2.6, -0.4, 15, 2.6, 2.4, 2.4, 'l');
    m.ell(2.4, 0.8, 15.4, 2.4, 2.4, 2.2, 'b');
    m.ell(0, -0.6, 16.6, 2, 2, 1.8, 'l');
    m.ell(1.4, -3.4, 14.4, 0.9, 0.9, 0.9, 'r'); // a berry
  });
  eyes(m, 6.4, 0.3);
  m.paintFront(-0.5, 4.8, 'k', 1, 0.6);
  m.idle = (t) => pose2(walk(t, { leg: 0.45, lift: 0.8, arm: 0.3, bob: 0.4 }), { crown: { rz: 0.1 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: 1 * w - 1.5 * h }, 'arm.L': { rx: 1 * w - 1.5 * h }, crown: { rx: 0.3 * h }, '*': { dy: -4 * h } };
  };
});

// A ball of dandelion fluff with a face, a seed hanging under it.
const PUFFBALL = model((m) => {
  m.ell(0, 0, 12, 5.2, 5.2, 5.2, 'b');
  const n = 26;
  for (let i = 0; i < n; i++) {
    const z = 1 - (2 * (i + 0.5)) / n;
    const r = Math.sqrt(1 - z * z);
    const a = i * 2.4;
    m.ell(Math.cos(a) * r * 5.6, Math.sin(a) * r * 5.6, 12 + z * 5.6, 1.9, 1.9, 1.9, 'l');
  }
  m.part('seed', [0, 0, 7], () => {
    m.limb(0, 0, 7, 0.6, 0, 0, 3.4, 0.4, 'd');
    m.ell(0, 0, 2.6, 1.1, 1.1, 1.6, 'n');
  });
  m.ell(0, -6.2, 11.6, 3.6, 1.2, 3, 'b'); // the face, pushed out of the fluff
  eyes(m, 12, 1.2);
  m.paintFront(-0.5, 10.2, 'k', 1, 0.6);
  m.sym(() => m.paintFront(2.6, 10.6, 'p', 1, 0.8));
  m.idle = (t) => ({ '*': { dz: 1.4 * sn(t), rz: 0.12 * sn(t, 0.5) }, seed: { ry: 0.2 * sn(t, 1, 0.3) } });
  m.attack = (t) => {
    const h = strike(t);
    return { '*': { dy: -6 * h, sz: 1 - 0.15 * h, sx: 1 + 0.12 * h }, seed: { rx: 0.6 * h } };
  };
});

// =====================================================================================
// Bugs

const CATERPILLAR = model((m) => {
  m.scale = 1.35;
  for (let i = 0; i < 4; i++) {
    m.part(`seg${i}`, [0, 1.8 + i * 2.6, 2.6], () => {
      m.ell(0, 1.8 + i * 2.6, 2.8, 2.8 - i * 0.2, 1.8, 2.6 - i * 0.2, i % 2 ? 'b' : 'l');
      m.sym(() => m.ell(1.8, 1.8 + i * 2.6, 0.6, 0.6, 0.6, 0.6, 'd'));
    });
  }
  m.part('head', [0, -1, 3], () => {
    m.ell(0, -1.6, 5, 3.2, 2.6, 3, 'b');
    m.sym(() => {
      m.rod(1.2, -1.4, 7.4, 2.2, -2, 10, 0.35, 'd');
      m.ell(2.2, -2, 10.2, 0.6, 0.6, 0.6, 'y');
    });
  });
  eyes(m, 5.4, 0.6);
  m.paintFront(-1, 3.4, 'k', 2, 0.6);
  m.idle = (t) => ({
    head: { dz: 0.5 * sn(t, 1, 0) }, seg0: { dz: 0.6 * Math.max(0, sn(t, 1, 0.1)) }, seg1: { dz: 0.8 * Math.max(0, sn(t, 1, 0.25)) },
    seg2: { dz: 0.6 * Math.max(0, sn(t, 1, 0.4)) }, seg3: { dz: 0.4 * Math.max(0, sn(t, 1, 0.55)) },
  });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { dz: 3 * w, rx: -0.3 * w + 0.4 * h }, '*': { dy: -5 * h } };
  };
});

const MANTIS = model((m) => {
  m.ell(0, 4.6, 6, 2.2, 4.2, 2, 'b'); // abdomen
  m.ell(0, 5, 7.4, 1.8, 3.6, 0.8, 'l'); // folded wings
  m.limb(0, 1.6, 6.4, 1.2, 0, -0.4, 12, 1, 'b'); // thorax, upright
  m.sym(() => {
    m.limb(0.8, 1.8, 6, 0.4, 4, 0, 0, 0.35, 'd');
    m.limb(0.8, 3.6, 6, 0.4, 4, 6.4, 0, 0.35, 'd');
  });
  m.part('head', [0, -0.6, 13], () => {
    m.hull(0, -0.8, [[12.4, 1, 1], [13.6, 3, 1.6], [14.6, 2.2, 1.3]], 'b');
    m.sym(() => {
      m.ell(2.6, -1.2, 14, 1, 1, 1.1, 'y');
      m.rod(0.6, -1, 15, 2, -2.4, 19, 0.3, 'd');
    });
  });
  m.pair('arm', [1.2, -0.8, 11], () => {
    m.limb(1.2, -0.8, 11, 0.7, 2.6, -3.6, 13.4, 0.6, 'b');
    m.beam(2.6, -3.6, 13.4, 2.8, -4.4, 7.6, 1.2, 0.5, 'l', 1.6);
  });
  m.idle = (t) => ({ head: { rz: 0.15 * sn(t, 0.5) }, 'arm.R': { rx: 0.1 * sn(t, 2) }, 'arm.L': { rx: 0.1 * sn(t, 2, 0.5) }, '*': { rz: 0.05 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: 0.9 * w - 1.4 * h }, 'arm.L': { rx: 0.9 * w - 1.4 * h }, '*': { dy: -5 * h, rx: 0.15 * h } };
  };
});

const SCORPION = model((m) => {
  m.ell(0, 0.6, 3.4, 4, 4.6, 2.2, 'b');
  for (const y of [-1.4, 0.8, 3]) m.tint(-5, y, 0, 5, y + 0.6, 7, 'd');
  m.sym(() => {
    for (const y of [-1.6, 0.8, 3]) m.limb(3.4, y, 3, 0.4, 6.4, y - 0.6, 0, 0.35, 'd');
  });
  m.pair('claw', [2.6, -3.6, 3.6], () => {
    m.limb(2.6, -3.6, 3.6, 0.8, 5, -6.4, 4, 0.8, 'b');
    m.ell(5.2, -8, 4.2, 1.6, 2, 1.2, 'b');
    m.limb(4.6, -9.4, 4.2, 0.6, 4.4, -11.4, 4.4, 0.35, 'd');
    m.limb(5.8, -9.4, 4.2, 0.6, 6.2, -11.2, 4.4, 0.35, 'd');
  });
  m.part('tail', [0, 4.6, 4], () => {
    const pts: Array<[number, number]> = [[5, 4], [7.4, 5.8], [8.6, 8.6], [8, 11.6], [6, 13.8], [3.4, 14.2]];
    for (let i = 0; i < pts.length - 1; i++) m.limb(0, pts[i][0], pts[i][1], 1.3 - i * 0.12, 0, pts[i + 1][0], pts[i + 1][1], 1.2 - i * 0.12, 'b');
    m.limb(0, 3.4, 14.2, 0.8, 0, 1.4, 12.6, 0.2, 'k');
  });
  m.sym(() => m.paintFront(0.6, 4.4, 'r', 0.8, 0.8));
  m.idle = (t) => ({ tail: { rx: 0.08 * sn(t) }, 'claw.R': { rz: 0.15 * sn(t, 1) }, 'claw.L': { rz: -0.15 * sn(t, 1, 0.3) }, '*': { dz: 0.15 * Math.abs(sn(t, 2)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { tail: { rx: 0.3 * w - 0.9 * h, dy: -2 * h }, 'claw.R': { rz: -0.3 * w }, 'claw.L': { rz: 0.3 * w }, '*': { dy: -4 * h } };
  };
});

const BEE = model((m) => {
  m.ell(0, 2.4, 11, 3, 3.8, 3, 'b');
  for (const y of [1.2, 3.4]) m.tint(-4, y, 7, 4, y + 1, 15, 'k');
  m.limb(0, 5.6, 10.4, 0.8, 0, 8, 9.6, 0.1, 'k'); // the sting
  m.ell(0, -1.4, 12, 2, 2, 2, 'd'); // thorax
  m.part('head', [0, -3, 12.6], () => {
    m.ell(0, -3.8, 13.4, 2.4, 2, 2.2, 'b');
    m.sym(() => {
      m.ell(1.6, -4.8, 13.8, 1, 0.8, 1.1, 'k');
      m.rod(0.8, -4, 15.2, 1.8, -5, 17.6, 0.3, 'k');
    });
  });
  m.pair('wing', [1.2, -0.6, 13.6], () => {
    m.ell(4, 0.2, 15.4, 3.4, 1.4, 0.4, 'w');
    m.ell(3.4, 1.6, 14, 2.4, 1, 0.4, 'w');
  });
  m.sym(() => m.limb(1, -1, 10.4, 0.3, 1.6, -1.4, 7.6, 0.25, 'k'));
  m.idle = (t) => ({ 'wing.R': { ry: 0.6 * sn(t, 4) }, 'wing.L': { ry: -0.6 * sn(t, 4) }, '*': { dz: 1.2 * sn(t), rz: 0.06 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'wing.R': { ry: 0.6 * sn(t, 6) }, 'wing.L': { ry: -0.6 * sn(t, 6) }, '*': { dy: -7 * h, rx: 0.6 * w - 1.2 * h, dz: 2 * w } };
  };
});

// A firefly: a glowing tail, thin wings, round dark eyes.
const FIREFLY = model((m) => {
  m.ell(0, 0, 12, 2.6, 2.6, 2.4, 'b');
  m.ell(0, 4, 11.2, 2.8, 3.6, 2.8, 'y');
  m.tint(-3, 2, 8, 3, 2.8, 15, 'd');
  m.ell(0, 5.8, 11, 2, 1.6, 2, 'w'); // the hottest part of the glow
  m.part('head', [0, -2.6, 12.6], () => {
    m.ell(0, -3.4, 13, 2.2, 2, 2, 'd');
    m.sym(() => {
      m.ell(1.6, -4.2, 13.6, 1.1, 1, 1.1, 'k');
      m.ell(1.9, -5, 14.2, 0.3, 0.3, 0.3, 'w');
      m.rod(0.8, -4, 14.6, 2, -6, 17.4, 0.3, 'd');
    });
  });
  m.pair('wing', [1.4, 0, 14], () => m.ell(4.2, 1.6, 15, 3.6, 2, 0.4, 'l'));
  m.sym(() => m.limb(1.2, -0.6, 10, 0.3, 2, -1, 7.6, 0.25, 'd'));
  m.idle = (t) => ({ 'wing.R': { ry: 0.6 * sn(t, 3) }, 'wing.L': { ry: -0.6 * sn(t, 3) }, '*': { dz: 1.2 * sn(t), rz: 0.08 * sn(t, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'wing.R': { ry: 0.6 * sn(t, 6) }, 'wing.L': { ry: -0.6 * sn(t, 6) }, '*': { dy: -6 * h, dz: 2 * w, rx: 0.3 * h } };
  };
});

// =====================================================================================
// Water

const OCTOPUS = model((m) => {
  m.ell(0, 1, 13, 4.6, 4.6, 5.6, 'b');
  for (const [x, z] of [[-2.4, 16], [2, 17], [0, 15]]) m.ell(x, -2.4, z, 0.6, 0.4, 0.6, 'l');
  m.ell(0, -1.2, 7.8, 3.2, 3, 1.8, 'b');
  for (let i = 0; i < 4; i++) {
    const a = -1.2 + i * 0.8;
    const x = Math.sin(a) * 3;
    const y = -Math.cos(a) * 2.6;
    m.pair(`arm${i}`, [x, y, 7], () => {
      m.limb(x, y, 7, 1.2, x * 2, y * 1.8, 3, 0.9, 'b');
      m.limb(x * 2, y * 1.8, 3, 0.9, x * 2.6, y * 2.4, 1, 0.5, 'b');
      m.ell(x * 2.6, y * 2.5, 0.8, 0.6, 0.6, 0.5, 'l');
    });
  }
  m.part('mouth', [0, -3.4, 9], () => m.limb(0, -3.4, 9.4, 1, 0, -5.4, 9, 0.9, 'd'));
  m.sym(() => {
    m.ell(2.2, -2.8, 11.4, 1.4, 1, 1.6, 'w');
    m.ell(2.2, -3.6, 11, 0.7, 0.5, 0.9, 'k');
  });
  const arms = (t: number, k: number): Pose => {
    const p: Pose = {};
    for (let i = 0; i < 4; i++) {
      p[`arm${i}.R`] = { rz: k * sn(t, 1, i * 0.2), rx: 0.15 * sn(t, 1, i * 0.25) };
      p[`arm${i}.L`] = { rz: -k * sn(t, 1, i * 0.2 + 0.5), rx: 0.15 * sn(t, 1, i * 0.25 + 0.5) };
    }
    return p;
  };
  m.idle = (t) => ({ ...arms(t, 0.2), '*': { dz: 0.8 * sn(t, 1, 0.25), sz: 1 + 0.04 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { ...arms(t * 3, 0.4), mouth: { sy: 1 + 0.6 * h }, '*': { dy: -6 * h, sz: 1 + 0.15 * w - 0.1 * h } };
  };
});

const CRAB = model((m) => {
  m.ell(0, 0.6, 5.4, 6, 4.4, 2.8, 'b');
  m.ell(0, 0.4, 7, 5, 3.6, 1.6, 'l');
  m.sym(() => {
    for (const y of [-1, 1, 3]) {
      m.limb(5, y, 4.6, 0.6, 8, y + 0.6, 3.6, 0.5, 'd');
      m.limb(8, y + 0.6, 3.6, 0.5, 9, y + 1, 0, 0.35, 'd');
    }
  });
  m.pair('eye', [1.6, -2.4, 7.4], () => {
    m.rod(1.6, -2.6, 7.4, 1.8, -2.8, 10, 0.35, 'd');
    m.ell(1.8, -2.8, 10.6, 0.9, 0.9, 0.9, 'w');
    m.ell(1.8, -3.5, 10.7, 0.5, 0.3, 0.5, 'k');
  });
  m.pair('arm', [4.6, -2.6, 6], () => {
    m.limb(4.6, -2.6, 6, 0.8, 6.6, -5, 7.4, 0.8, 'b');
    m.ell(6.8, -6.8, 8, 2.2, 2, 1.6, 'b');
  });
  m.pair('pincer', [6.8, -7.6, 9], () => m.limb(6.4, -8, 9, 0.8, 5.6, -9.8, 9.4, 0.4, 'b'));
  m.paintFront(-1.4, 4.2, 'k', 2.8, 0.5);
  m.idle = (t) => ({ 'pincer.R': { rx: -0.25 * Math.max(0, sn(t, 2)) }, 'pincer.L': { rx: -0.25 * Math.max(0, sn(t, 2, 0.5)) }, 'eye.R': { dz: 0.3 * sn(t, 2) }, 'eye.L': { dz: 0.3 * sn(t, 2, 0.4) }, '*': { dx: 1.2 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: 0.4 * w - 0.4 * h }, 'arm.L': { rx: 0.4 * w - 0.4 * h }, 'pincer.R': { rx: -0.5 * w, dy: -3 * h }, 'pincer.L': { rx: -0.5 * w, dy: -3 * h }, '*': { dy: -5 * h } };
  };
});

const TURTLE = model((m) => {
  m.lathe(0, 1.2, [[2, 6.2], [4, 6.6], [7, 5.6], [9.4, 3.6], [10.4, 1.4]], 'b');
  m.ell(0, 1.2, 2.2, 6.4, 6.4, 1.2, 'y');
  for (const [x, y] of [[0, 1.2], [-3, -1.4], [3, -1.4], [-3, 3.8], [3, 3.8]]) m.ell(x, y, 8.6 - Math.hypot(x, y - 1.2) * 0.5, 1.7, 1.7, 1.4, 'd');
  m.pair('leg', [4.4, -3.4, 2], () => m.ell(5.4, -4, 1.6, 2, 1.6, 1.4, 'l'));
  m.pair('hind', [4.4, 5, 2], () => m.ell(5, 5.6, 1.6, 1.8, 1.6, 1.4, 'l'));
  m.part('head', [0, -5, 4], () => {
    m.limb(0, -4, 4, 1.6, 0, -6.6, 5.6, 1.4, 'l');
    m.ell(0, -8, 6.2, 2.3, 2.4, 2, 'l');
    m.sym(() => m.ell(1.4, -9.6, 6.8, 0.5, 0.4, 0.6, 'k'));
  });
  m.paintFront(-1, 5.4, 'k', 2, 0.5);
  m.idle = (t) => ({ head: { dy: 0.8 * sn(t), rz: 0.1 * sn(t, 0.5) }, 'leg.R': { rx: 0.2 * sn(t) }, 'leg.L': { rx: -0.2 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { dy: 2 * w - 3 * h, rx: 0.2 * h }, '*': { dy: -4 * h } };
  };
});

// A whale: a great blue back, a pale grooved throat, flukes raised behind, a spout.
const WHALE = model((m) => {
  m.ell(0, 1, 8, 6.4, 10, 6.4, 'b');
  m.ell(0, -1, 4.4, 5.4, 8.4, 3.4, 'l');
  for (const x of [-3, -1, 1, 3]) m.tint(x, -9, 0, x + 0.4, 6, 5.6, 'w');
  m.pair('fin', [5.6, -2.4, 5.4], () => m.ell(8, -1.6, 4, 3, 1.6, 0.8, 'd'));
  m.part('tail', [0, 10, 9], () => {
    m.limb(0, 10, 9, 2.4, 0, 11.6, 13, 1.4, 'b');
    m.sym(() => m.ell(3, 11.6, 14, 3.6, 1.2, 1.2, 'd'));
  });
  m.part('spout', [0, -2, 14.4], () => {
    m.cyl(0, -2, 14.4, 17.6, 0.7, 'p');
    m.sym(() => m.ell(1.6, -2, 18.6, 1.6, 1.2, 1.2, 'p'));
    m.ell(0, -2, 19.4, 1.4, 1.2, 1.2, 'p');
  });
  m.sym(() => {
    m.ell(4.6, -6.6, 8.4, 0.8, 0.6, 0.8, 'w');
    m.ell(4.8, -7, 8.4, 0.5, 0.4, 0.5, 'k');
  });
  m.idle = (t) => ({ '*': { rx: 0.05 * sn(t), dz: 0.4 * sn(t) }, tail: { rx: 0.2 * sn(t) }, 'fin.R': { ry: 0.25 * sn(t) }, 'fin.L': { ry: -0.25 * sn(t) }, spout: { sz: 0.8 + 0.25 * sn(t, 2), dz: 0.4 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { tail: { rx: -0.6 * w + 0.4 * h }, spout: { sz: 1 + 0.6 * h }, '*': { dy: -6 * h, dz: 3 * w - 2 * h, rx: -0.12 * w + 0.15 * h } };
  };
});

// A long round jellyfish bell with trailing tentacles.
const JELLYFISH = model((m) => {
  m.part('bell', [0, 0, 12], () => {
    m.lathe(0, 0, [[10, 6.2], [11, 6.6], [14, 5.8], [16.6, 4], [18, 1.4]], 'b');
    m.lathe(0, 0, [[9.2, 6.6], [10.2, 6.8]], 'l');
    m.ell(0, 0, 15, 2.8, 2.8, 2.2, 'w');
  });
  m.part('tent', [0, 0, 10], () => {
    for (const [x, y] of [[-4, -2.4], [-1.4, -3.6], [1.4, -3.6], [4, -2.4], [-3, 2.6], [3, 2.6], [0, 3.6]]) {
      m.limb(x, y, 9.6, 0.7, x * 1.1, y * 1.1, 5, 0.5, 'l');
      m.limb(x * 1.1, y * 1.1, 5, 0.5, x * 0.9, y * 1.2, 1.4, 0.3, 'l');
    }
  });
  eyes(m, 12.6, 1.5);
  m.paintFront(-0.5, 11.2, 'k', 1, 0.5);
  m.idle = (t) => ({ bell: { sz: 1 + 0.08 * sn(t), sx: 1 - 0.05 * sn(t), sy: 1 - 0.05 * sn(t) }, tent: { sz: 1 - 0.08 * sn(t), rx: 0.08 * sn(t, 1, 0.3) }, '*': { dz: 1.4 * sn(t, 1, 0.25) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { bell: { sz: 1 - 0.2 * w + 0.1 * h }, tent: { rx: -0.8 * h }, '*': { dy: -6 * h, dz: 2 * w } };
  };
});

// =====================================================================================
// Spirits

// A paper lantern come alive: one eye, a lolling tongue.
const LANTERN = model((m) => {
  m.lathe(0, 0, [[4, 3.4], [6, 5.4], [10, 6], [14, 5.4], [16, 3.4]], 'b');
  for (const z of [6, 8.2, 10.4, 12.6, 14.6]) m.tint(-7, -7, z, 7, 7, z + 0.5, 'd');
  m.cyl(0, 0, 3, 4.4, 3.4, 'k');
  m.cyl(0, 0, 15.6, 17, 3.4, 'k');
  m.cyl(0, 0, 17, 18.6, 0.5, 'k');
  m.paintFront(-1.2, 11.4, 'w', 3, 2.4);
  m.paintFront(-0.2, 11.6, 'k', 1.2, 1.8);
  m.paintFront(-3, 7, 'k', 6, 2);
  m.part('tongue', [0, -5.6, 8], () => m.ell(0.6, -6.4, 6.6, 1.3, 1.6, 0.5, 'r'));
  m.idle = (t) => ({ '*': { rz: 0.1 * sn(t), dz: 1 + 0.8 * sn(t, 1, 0.25), rx: 0.06 * sn(t, 0.5) }, tongue: { rx: 0.2 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { tongue: { sy: 1 + 1.2 * h, dy: -2 * h }, '*': { dy: -6 * h, dz: 1 + 2 * w, rx: 0.2 * h } };
  };
});

// A cursed festival doll in a wide robe, long black hair, a white face.
const DOLL = model((m) => {
  m.lathe(0, 0, [[1, 6.4], [3, 6], [8, 4.4], [11, 3.2], [12.4, 2.8]], 'b');
  m.lathe(0, 0, [[1, 6.6], [2, 6.6]], 'y');
  m.box(-0.8, -6.6, 3, 0.8, -3, 11.2, 'q');
  m.pair('arm', [3, 0, 11], () => m.ell(4.2, -0.6, 8.6, 2, 2, 2.8, 'b'));
  m.part('head', [0, 0, 12.4], () => {
    m.ell(0, 0.6, 16, 3.8, 3.6, 4.2, 'k'); // the hair
    m.box(-3.6, 0, 9, 3.6, 3.6, 16, 'k');
    m.ell(0, -0.8, 15.2, 3, 2.8, 3.2, 'w');
    m.box(-3, -3.8, 17, 3, -1, 18.6, 'k'); // bangs
    m.cyl(0, 1, 19.6, 20.6, 1.4, 'y');
  });
  m.sym(() => m.paintFront(0.8, 15.6, 'k', 1.2, 0.5));
  m.paintFront(-0.4, 13.6, 'r', 0.8, 0.6);
  m.idle = (t) => ({ head: { rz: 0.25 * Math.max(0, sn(t, 0.5)), ry: 0.12 * sn(t, 0.5) }, '*': { dz: 0.6 + 0.6 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rz: 0.6 * w, rx: 0.3 * h }, '*': { dy: -6 * h, dz: 1 + 2 * w } };
  };
});

// A will-o'-the-wisp: a flame with a face.
const WISP = model((m) => {
  m.ell(0, 0, 8.6, 4.6, 4.4, 4.4, 'b');
  m.ell(0, 0, 12, 3.4, 3.2, 3.6, 'b');
  m.part('tip', [0, 0, 13], () => {
    m.cone(0, 0.6, 13, 20, 2.6, 'b');
    m.sym(() => m.cone(2.4, 0.4, 11, 16.4, 1.4, 'b'));
    m.cone(0, 0.6, 14, 18.4, 1.4, 'l');
  });
  m.ell(0, -0.4, 9, 3.2, 3.4, 3, 'l');
  m.ell(0, -1.2, 9, 1.8, 3, 1.8, 'w');
  eyes(m, 9.6, 1.2, 'w', 'o');
  m.paintFront(-0.8, 7.6, 'o', 1.6, 0.8);
  m.idle = (t) => ({ tip: { rz: 0.2 * sn(t, 2), sz: 1 + 0.15 * sn(t, 3) }, '*': { dz: 1.4 + 1 * sn(t), sx: 1 + 0.05 * sn(t, 3) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { tip: { rx: 0.7 * h, sz: 1 + 0.3 * w }, '*': { dy: -7 * h, dz: 1.4 + 2 * w } };
  };
});

// =====================================================================================
// Material

const POT = model((m) => {
  m.lathe(0, 0, [[0, 3.4], [2, 5.6], [7, 6.2], [11, 4.6], [13, 3], [14.4, 3.6], [15, 3.6]], 'b');
  m.cyl(0, 0, 13.6, 15.1, 2.8, 'k');
  for (const z of [5, 9.4]) m.tint(-7, -7, z, 7, 7, z + 0.6, 'd');
  m.part('lid', [0, 0, 15], () => {
    m.cyl(0, 0, 15.1, 16, 3.8, 'd');
    m.ell(0, 0, 16.6, 1, 1, 0.9, 'y');
  });
  m.pair('arm', [5.6, 0, 8], () => {
    m.limb(5.6, 0, 8, 0.8, 7.8, -1.6, 9.4, 0.7, 'o');
    m.ell(8.2, -2, 9.8, 1.1, 1.1, 1.1, 'o');
  });
  m.paintFront(-2.6, 7.6, 'k', 5.2, 3);
  m.paintFront(-2, 8.6, 'y', 1.2, 1.2);
  m.paintFront(0.8, 8.6, 'y', 1.2, 1.2);
  m.idle = (t) => ({ lid: { dz: 1.2 * Math.max(0, sn(t, 2)), rz: 0.2 * sn(t) }, '*': { ry: 0.08 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { lid: { dz: 3 * w }, '*': { dy: -6 * h, rx: 0.3 * h - 0.1 * w } };
  };
});

const SNOWMAN = model((m) => {
  m.ell(0, 0.4, 5, 6, 5.6, 5, 'b');
  m.part('head', [0, 0, 10], () => {
    m.ell(0, 0, 13.4, 4.2, 4, 3.8, 'b');
    m.rod(0, -3.6, 13, 0, -6.6, 12.4, 0.7, 'p'); // a carrot nose
    m.cyl(0, 0, 16.4, 20, 2.8, 'i');
    m.cyl(0, 0, 16.2, 16.8, 3.8, 'i');
    m.sym(() => m.paintFront(1, 14, 'k', 1, 1));
    m.paintFront(-1.6, 11.4, 'k', 3.2, 0.5);
  });
  m.lathe(0, 0, [[9, 4.6], [10.4, 4.6]], 'r'); // scarf
  m.box(2, -4.6, 5, 3.4, -3.4, 9.8, 'r');
  for (const z of [3, 5.6, 8]) m.paintFront(-0.5, z, 'k', 1, 1);
  m.pair('arm', [5.2, 0, 8], () => {
    m.rod(5.2, 0, 8, 9, -0.6, 11, 0.45, 'n');
    m.rod(8, -0.4, 10.2, 9.4, -0.6, 9.6, 0.35, 'n');
  });
  m.idle = (t) => ({ '*': { rz: 0.1 * sn(t, 0.5), ry: 0.05 * sn(t) }, head: { rz: 0.1 * sn(t, 0.5, 0.2) }, 'arm.R': { ry: 0.2 * sn(t) }, 'arm.L': { ry: -0.2 * sn(t, 1, 0.5) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: 1.2 * w - 1.6 * h }, 'arm.L': { rx: 1.2 * w - 1.6 * h }, '*': { dy: -4 * h, rx: -0.1 * w + 0.15 * h } };
  };
});

// A one-eyed paper umbrella hopping on its handle.
const UMBRELLA = model((m) => {
  m.part('canopy', [0, 0, 10], () => {
    m.cone(0, 0, 9, 17, 8.4, 'b');
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8;
      m.rod(0, 0, 17, Math.cos(a) * 8.2, Math.sin(a) * 8.2, 9.2, 0.3, 'd');
    }
    m.cyl(0, 0, 16.6, 18.6, 0.6, 'n');
  });
  m.cyl(0, 0, 3, 9.2, 0.6, 'n');
  m.ell(0, -0.6, 2.2, 1.4, 2.2, 1, 's'); // its one foot
  m.paintFront(-1.4, 11.4, 'w', 2.8, 2.6);
  m.paintFront(-0.4, 11.6, 'k', 1, 2.2);
  m.part('tongue', [0, -5, 10], () => m.ell(0, -6, 9, 1.1, 2, 0.5, 'r'));
  m.idle = (t) => ({ '*': { dz: 2 * Math.max(0, sn(t, 2)), rz: 0.15 * sn(t) }, canopy: { rz: 0.2 * sn(t, 0.5) }, tongue: { rx: 0.2 * sn(t, 2) } });
  m.attack = (t) => {
    const h = strike(t);
    return { canopy: { rz: TAU * ramp(t, 0.15, 0.6) }, '*': { dy: -6 * h, dz: 3 * h } };
  };
});

// A floating grimoire, open, its pages fluttering, a rune on each cover.
const BOOK = model((m) => {
  m.pair('cover', [0, 1, 12], () => {
    m.beam(0, 1, 12, 7, -2.2, 12, 9, 0.8, 'b');
    m.beam(0.4, 0.4, 12, 6.6, -2.4, 12, 8.2, 0.8, 'w'); // pages
    m.beam(6.6, -2.7, 12, 6.8, -2.8, 12, 0.6, 0.6, 'y');
  });
  m.part('page', [0, 0, 12], () => {
    m.beam(0, 0, 13, 2.6, -3.4, 16.4, 3.4, 0.3, 'w');
    m.beam(0, 0, 12.4, -2.8, -3.4, 15, 3, 0.3, 'w');
  });
  m.box(-0.6, 0.4, 7.4, 0.6, 1.6, 16.6, 'd'); // spine
  m.sym(() => {
    m.ell(4, -1.6, 13.6, 0.9, 0.4, 0.9, 'y');
    m.ell(4, -1.8, 13.6, 0.4, 0.4, 0.4, 'k');
  });
  m.idle = (t) => ({ 'cover.R': { rz: 0.12 * sn(t) }, 'cover.L': { rz: -0.12 * sn(t) }, page: { ry: 0.6 * sn(t, 2), dz: 0.5 * sn(t, 2) }, '*': { dz: 1.4 + 0.8 * sn(t, 1, 0.25), rx: 0.05 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    const shut = hump(t, 0.1, 0.3, 0.7);
    return { 'cover.R': { rz: 0.9 * shut }, 'cover.L': { rz: -0.9 * shut }, page: { dz: 3 * w }, '*': { dy: -6 * h, dz: 1.4 + 2 * w } };
  };
});

// =====================================================================================
// Fiends

const IMP = model((m) => {
  m.pair('leg', [1.4, 0, 3.6], () => {
    m.limb(1.4, 0, 3.8, 0.9, 1.6, 0, 0.8, 0.7, 'd');
    m.ell(1.6, -0.8, 0.5, 0.8, 1.2, 0.5, 'd');
  });
  m.ell(0, 0, 6, 2.8, 2.4, 2.8, 'b');
  m.part('tail', [0, 2, 4.6], () => {
    m.limb(0, 2, 4.6, 0.4, 0, 5, 3, 0.35, 'd');
    m.limb(0, 5, 3, 0.35, 0, 7, 6, 0.3, 'd');
    m.cone(0, 7.2, 6, 8, 1, 'd');
  });
  m.pair('wing', [1.8, 1.6, 8], () => {
    for (let i = 0; i < 4; i++) m.box(2 + i, 1.6, 7 + 0.6 * i, 3 + i, 2.2, 10.6 - 0.2 * i, 'o');
  });
  m.pair('arm', [2.6, 0, 7.6], () => m.limb(2.6, 0, 7.6, 0.7, 3.6, -0.6, 5.4, 0.6, 'b'));
  m.part('arm.R', [2.6, 0, 7.6], () => m.rod(3.8, -1.2, 2, 3.8, -1.2, 12, 0.35, 'y'));
  m.part('arm.R', [2.6, 0, 7.6], () => {
    for (const dx of [-0.8, 0, 0.8]) m.cone(3.8 + dx, -1.2, 12, 13.6, 0.35, 'y');
  });
  m.part('head', [0, 0, 8.6], () => {
    m.ell(0, -0.2, 11.4, 3.4, 3, 3, 'b');
    m.sym(() => {
      m.cone(2.2, 0, 13, 16.2, 0.9, 'k');
      m.ell(3.4, 0, 11.4, 1, 0.4, 1.4, 'b'); // pointed ears
    });
  });
  eyes(m, 11.6, 0.9, 'y');
  m.paintFront(-1, 9.8, 'k', 2, 0.6);
  m.paintFront(0.6, 9.6, 'w', 0.5, 0.5);
  m.idle = (t) => ({ ...walk(t, { leg: 0.4, lift: 0.8, arm: 0.2, bob: 0.3 }), 'wing.R': { ry: 0.4 * sn(t, 2) }, 'wing.L': { ry: -0.4 * sn(t, 2) }, tail: { rz: 0.4 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: 1 * w - 1.2 * h }, 'wing.R': { ry: 0.6 * w }, 'wing.L': { ry: -0.6 * w }, '*': { dy: -5 * h, dz: 2 * w } };
  };
});

// A huge bull-headed warrior with an axe.
const MINOTAUR = model((m) => {
  m.pair('leg', [2.6, 0, 7], () => {
    m.limb(2.6, 0, 7.4, 2, 2.8, -0.4, 2.4, 1.6, 'b');
    m.ell(2.8, -0.8, 1, 1.8, 2.2, 1, 'k'); // hooves
  });
  m.hull(0, 0, [[6.6, 4.4, 3], [8.6, 4.4, 3.1]], 'n'); // loincloth
  m.hull(0, 0.2, [[8, 4, 3], [12, 5, 3.6], [15, 6.2, 3.8], [16.6, 5, 3]], 'b');
  m.paintFront(-3.4, 11, 'l', 6.8, 4);
  m.pair('arm', [6, 0, 15], () => {
    m.limb(6.2, 0, 15, 1.9, 7.2, -0.4, 9.4, 1.5, 'b');
    m.ell(7.4, -0.6, 8.4, 1.6, 1.6, 1.6, 'b');
  });
  m.part('arm.R', [6, 0, 15], () => {
    m.rod(7.6, -0.8, 3, 7.6, -0.8, 17.6, 0.5, 'n');
    m.beam(7.6, -0.8, 15.6, 7.6, -5.6, 15.6, 4.6, 0.6, 't');
  });
  m.part('head', [0, -1, 16.6], () => {
    m.ell(0, -1.6, 19, 3.4, 3.4, 3, 'b');
    m.ell(0, -4.2, 18, 2.4, 1.8, 1.8, 'l');
    m.cyl(0, -5.8, 17.4, 17.8, 0.9, 'y');
    m.sym(() => {
      m.limb(2.8, -1.4, 20.4, 0.9, 6, -1, 21.6, 0.6, 'w');
      m.limb(6, -1, 21.6, 0.6, 6.6, -1.6, 24.4, 0.3, 'w');
      m.ell(3.6, -1, 18.6, 1.2, 0.5, 0.8, 'b');
    });
  });
  m.sym(() => m.paintFront(1.2, 19.4, 'r', 1, 0.8));
  m.idle = (t) => ({ ...walk(t, { leg: 0.3, lift: 0.8, arm: 0.2, bob: 0.5 }), head: { rx: 0.08 * sn(t, 2) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: 1.6 * w - 2.2 * h }, head: { rx: 0.3 * h }, '*': { dy: -3 * h, rx: -0.12 * w + 0.15 * h } };
  };
});

// =====================================================================================
// Dragons

// A plump young dragon sitting up: big head, stubby wings, nub horns.
const WYRMLING = model((m) => {
  m.ell(0, 0.6, 6.6, 4.8, 4.4, 5.6, 'b');
  m.ell(0, -1.8, 6.2, 3.4, 2.4, 4.2, 'y');
  for (const z of [4, 6, 8]) m.tint(-3, -5, z, 3, -3, z + 0.4, 'd');
  m.pair('foot', [2.8, -1.4, 1], () => m.ell(3, -2, 1.1, 1.8, 2.4, 1.1, 'd'));
  m.pair('arm', [4, -1, 9], () => m.limb(4, -1, 9.4, 1.1, 4.4, -3, 7.2, 0.9, 'b'));
  m.part('tail', [0, 4, 3.6], () => {
    m.limb(0, 4, 3.6, 2, 0, 8, 2, 1.2, 'b');
    m.limb(0, 8, 2, 1.2, 0, 10.6, 3.4, 0.5, 'b');
    m.cone(0, 10.6, 3.6, 5.6, 1, 'd');
  });
  m.pair('wing', [3.2, 2.6, 11], () => {
    m.rod(3.2, 2.6, 11, 6.8, 3.4, 14.6, 0.5, 'd');
    for (let i = 0; i < 3; i++) m.box(3.6 + i * 1.1, 2.8, 10.6 + i * 0.9, 4.6 + i * 1.1, 3.4, 14 - i * 0.4, 'o');
  });
  m.part('head', [0, -0.6, 12], () => {
    m.ell(0, -0.6, 15.4, 4.6, 4.2, 4, 'b');
    m.ell(0, -4.2, 14.2, 2.6, 1.8, 2, 'l');
    m.sym(() => {
      m.cone(2, 0.6, 18.4, 21.4, 1, 'y');
      m.paintFront(0.6, 14.4, 'k', 0.5, 0.5);
    });
  });
  eyes(m, 16, 1.4);
  m.idle = (t) => ({ 'wing.R': { ry: 0.3 * sn(t, 2) }, 'wing.L': { ry: -0.3 * sn(t, 2) }, tail: { rz: 0.3 * sn(t) }, head: { rz: 0.1 * sn(t, 0.5) }, '*': { dz: 0.4 * Math.abs(sn(t)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.3 * w + 0.4 * h, dy: -2 * h }, 'wing.R': { ry: 0.6 * w }, 'wing.L': { ry: -0.6 * w }, '*': { dy: -5 * h, dz: 2 * w } };
  };
});

// A three-headed serpent dragon on a squat body.
const HYDRA = model((m) => {
  m.ell(0, 2, 6, 5.6, 6, 4.4, 'b');
  m.ell(0, 0, 4.4, 4.2, 4.4, 2.6, 'l');
  m.pair('leg', [4, -1.4, 4], () => {
    m.limb(4, -1.4, 4.4, 1.6, 5, -2, 0.8, 1.2, 'd');
    for (const dx of [-0.7, 0, 0.7]) m.box(4.8 + dx, -3.6, 0, 5.2 + dx, -2.4, 0.8, 'w');
  });
  m.pair('hind', [4, 5, 4], () => m.limb(4, 5, 4.4, 1.8, 4.6, 5, 0.8, 1.3, 'd'));
  m.part('tail', [0, 7.6, 5], () => m.limb(0, 7.6, 5, 1.8, 0, 11.6, 2.6, 0.5, 'b'));
  const head = (x: number, top: number): void => {
    m.limb(x * 0.4, -1, 8, 1.6, x, -3, top - 2, 1.2, 'b');
    m.ell(x, -4.4, top, 1.8, 2.6, 1.6, 'b');
    m.ell(x, -6.6, top - 0.6, 1.1, 1.4, 0.9, 'l');
    m.ell(x + 0.9, -5.4, top + 0.8, 0.45, 0.4, 0.45, 'y');
    m.ell(x - 0.9, -5.4, top + 0.8, 0.45, 0.4, 0.45, 'y');
    m.rod(x, -3.8, top + 1, x, -2, top + 3, 0.4, 'd');
  };
  m.part('neck.C', [0, -1, 8], () => head(0, 19.6));
  m.pair('neck', [1.6, -1, 8], () => head(6.2, 16));
  m.idle = (t) => ({
    'neck.C': { rx: 0.06 * sn(t), rz: 0.08 * sn(t, 1, 0.2) },
    'neck.R': { rz: 0.12 * sn(t, 1, 0.5), rx: 0.08 * sn(t, 1, 0.1) },
    'neck.L': { rz: -0.12 * sn(t, 1, 0.8), rx: 0.08 * sn(t, 1, 0.4) },
    tail: { rz: 0.2 * sn(t) },
  });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    const late = hump(t, 0.3, 0.42, 0.9);
    return { 'neck.C': { rx: -0.3 * w + 0.5 * h }, 'neck.R': { rx: 0.5 * late }, 'neck.L': { rx: 0.5 * late }, '*': { dy: -3 * h } };
  };
});

// A big monitor lizard, low and long, tongue flicking.
const LIZARD = model((m) => {
  m.ell(0, 1, 3.4, 3.6, 6, 2.6, 'b');
  m.ell(0, 0.6, 2, 3, 5, 1.4, 'l');
  for (let i = 0; i < 5; i++) m.paintTop(-0.5, -3 + i * 2, 'd', 1, 1);
  m.pair('leg', [3, -3, 3], () => {
    m.limb(3, -3, 3, 0.9, 5.4, -3.6, 1.6, 0.8, 'b');
    m.limb(5.4, -3.6, 1.6, 0.8, 5.6, -4.4, 0.3, 0.6, 'b');
  });
  m.pair('hind', [3, 4, 3], () => {
    m.limb(3, 4, 3, 1, 5.4, 4.4, 1.6, 0.9, 'b');
    m.limb(5.4, 4.4, 1.6, 0.9, 5.6, 3.6, 0.3, 0.6, 'b');
  });
  m.part('tail', [0, 6.6, 3], () => {
    m.limb(0, 6.6, 3, 1.8, 2, 10.6, 2, 1, 'b');
    m.limb(2, 10.6, 2, 1, 5, 11.4, 1.2, 0.3, 'b');
  });
  m.part('head', [0, -4.6, 3.6], () => {
    m.limb(0, -4, 3.6, 2, 0, -6.4, 4.6, 1.8, 'b');
    m.ell(0, -8.4, 4.6, 2.2, 2.8, 1.6, 'b');
    m.sym(() => m.ell(1.6, -8.4, 5.8, 0.6, 0.6, 0.6, 'y'));
  });
  m.part('tongue', [0, -11, 4.2], () => {
    m.box(-0.2, -12.6, 4, 0.2, -10.6, 4.4, 'r');
    m.sym(() => m.box(0, -13.4, 4, 0.6, -12.4, 4.4, 'r'));
  });
  m.sym(() => m.paintFront(0.6, 5.6, 'k', 0.6, 0.6));
  m.idle = (t) => {
    const s = sn(t);
    return {
      'leg.R': { rz: 0.3 * s }, 'leg.L': { rz: 0.3 * s }, 'hind.R': { rz: -0.3 * s }, 'hind.L': { rz: -0.3 * s },
      tail: { rz: 0.35 * s }, head: { rz: -0.15 * s },
      tongue: { dy: t % 0.5 < 0.15 ? 0 : 2.4, sy: t % 0.5 < 0.15 ? 1 : 0.1 },
      '*': { rz: 0.06 * s },
    };
  };
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.3 * w + 0.2 * h, dy: -3 * h }, tongue: { dy: 2.4 * (1 - h) }, '*': { dy: -6 * h } };
  };
});

// A fat, short snake: the tsuchinoko of tall tales.
const SNAKE = model((m) => {
  m.scale = 1.3;
  m.ell(0, 1.4, 3.6, 3.8, 5.4, 3.4, 'b');
  m.ell(0, 0.8, 2.2, 3, 4.8, 1.6, 'l');
  for (const y of [-1.6, 1.2, 4]) m.tint(-5, y, 3, 5, y + 0.9, 8, 'd');
  m.part('tail', [0, 6.2, 2.4], () => m.limb(0, 6.4, 2.4, 1.4, 1.6, 10.8, 1, 0.3, 'b'));
  m.part('head', [0, -3, 5], () => {
    m.limb(0, -2.6, 4.6, 2.2, 0, -4.4, 8, 1.8, 'b');
    m.ell(0, -5.6, 9.6, 2.6, 3.2, 2, 'b');
    m.ell(0, -6.4, 8.6, 2, 2.4, 1, 'l');
    m.sym(() => {
      m.ell(1.8, -6.6, 10.4, 0.8, 0.8, 0.8, 'y');
      m.ell(1.9, -7.2, 10.4, 0.3, 0.3, 0.6, 'k');
    });
  });
  m.part('tongue', [0, -8.6, 9], () => {
    m.box(-0.2, -10.4, 8.8, 0.2, -8.6, 9.2, 'r');
    m.sym(() => m.box(0, -11.2, 8.8, 0.6, -10.2, 9.2, 'r'));
  });
  m.idle = (t) => ({ head: { rz: 0.25 * sn(t, 0.5), dz: 0.4 * sn(t) }, tongue: { sy: t % 0.5 < 0.2 ? 1 : 0.1, dy: t % 0.5 < 0.2 ? 0 : 1.6 }, tail: { rz: 0.4 * sn(t) }, '*': { sz: 1 + 0.04 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { head: { rx: -0.4 * w + 0.4 * h, dy: -4 * h }, '*': { dy: -4 * h, sz: 1 - 0.1 * w } };
  };
});

export const NEW_MODELS: Record<string, Voxels> = {
  mochi: MOCHI,
  cloud: CLOUD,
  rabbit: RABBIT,
  boar: BOAR,
  armadillo: ARMADILLO,
  fox: FOX,
  chick: CHICK,
  owl: OWL,
  hawk: HAWK,
  phoenix: PHOENIX,
  cactus: CACTUS,
  flytrap: FLYTRAP,
  treant: TREANT,
  sapling: SAPLING,
  puffball: PUFFBALL,
  caterpillar: CATERPILLAR,
  mantis: MANTIS,
  scorpion: SCORPION,
  bee: BEE,
  firefly: FIREFLY,
  octopus: OCTOPUS,
  crab: CRAB,
  turtle: TURTLE,
  whale: WHALE,
  jellyfish: JELLYFISH,
  lantern: LANTERN,
  doll: DOLL,
  wisp: WISP,
  pot: POT,
  snowman: SNOWMAN,
  umbrella: UMBRELLA,
  book: BOOK,
  imp: IMP,
  minotaur: MINOTAUR,
  wyrmling: WYRMLING,
  hydra: HYDRA,
  lizard: LIZARD,
  snake: SNAKE,
};

// Shared with the other model files.
export { TAU, sn, ramp, hump, windUp, strike, model, eyes, walk, hopAttack, pose2 };
