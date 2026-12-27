// Voxel monster models taken over from the roguelike (VoxelModels.ts): the hero, gear and item-use parts left out.
import { Voxels, type Pose, type PartPose } from './Voxel';
import { NEW_MODELS } from './NewModels';
import { NEW_MODELS_2 } from './NewModels2';
import { NEW_MODELS_3 } from './NewModels3';
import { NEW_MODELS_4 } from './NewModels4';
import { NEW_MODELS_5 } from './NewModels5';
import { NEW_MODELS_6 } from './NewModels6';
import { NEW_MODELS_7 } from './NewModels7';
import { NEW_MODELS_8 } from './NewModels8';
import { NEW_MODELS_9 } from './NewModels9';
import { NEW_MODELS_10 } from './NewModels10';
import { NEW_MODELS_11 } from './NewModels11';
import { NEW_MODELS_12 } from './NewModels12';
import { NEW_MODELS_13 } from './NewModels13';
import { DRAGONS } from './Dragons';
import { BEASTS } from './Beasts';
import { BIRDS } from './Birds';
import { BUGS } from './Bugs';
import { FISH } from './Fish';
import { FIENDS } from './Fiends';
import { SPIRITS } from './Spirits';
import { BLOBS } from './Blobs';
import { PLANTS } from './Plants';
import { THINGS3D } from './Things';
import { REST } from './Rest';

function trunkProfile(g = 0, z0 = 6.6, stout = 0): Array<[number, number, number]> {
  const rows: Array<[number, number, number]> = [
    [6.6, 3.9 + stout * 1.2, 2.8 + stout * 0.7],
    [9, 3.6 + stout * 1.4, 2.6 + stout * 0.8],
    [12.4, 4.6 + stout, 3.1 + stout * 0.5],
    [14.2, 4.9 + stout, 3 + stout * 0.4],
    [15.4, 3.9 + stout * 0.6, 2.6 + stout * 0.3],
  ];
  const out: Array<[number, number, number]> = [];
  for (let i = 0; i < rows.length; i++) {
    const [z, w, d] = rows[i];
    if (z < z0) {
      const next = rows[i + 1];
      if (next && next[0] > z0) {
        const u = (z0 - z) / (next[0] - z);
        out.push([z0, w + (next[1] - w) * u + g, d + (next[2] - d) * u + g]);
      }
      continue;
    }
    out.push([z, w + g, d + g]);
  }
  out.push([16.2, 2.2, 1.8]);
  return out;
}

function model(build: (m: Voxels) => void): Voxels {
  return new Voxels(build);
}

// --- motion helpers ---------------------------------------------------------

const TAU = Math.PI * 2;
const sn = (t: number, k = 1, ph = 0): number => Math.sin((t * k + ph) * TAU);
const clamp01 = (x: number): number => Math.max(0, Math.min(1, x));
const smooth = (x: number): number => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};
const ramp = (t: number, a: number, b: number): number => smooth((t - a) / (b - a));
// Rises over a..pk, falls over pk..b.
const hump = (t: number, a: number, pk: number, b: number): number => ramp(t, a, pk) * (1 - ramp(t, pk, b));
// The wind-up before a blow, and the blow itself (landing around t = 0.3).
const windUp = (t: number): number => hump(t, 0, 0.2, 0.32);
const strike = (t: number): number => hump(t, 0.2, 0.3, 0.85);
// Parked far outside the grid, i.e. not there.
const HIDE: PartPose = { dz: -40 };

// Marching on the spot: legs swing and lift in turn, arms swing against them,
// and the body bobs up on each step.
function walk(
  t: number,
  o: { leg?: number; lift?: number; arm?: number; bob?: number; sway?: number } = {},
): Pose {
  const leg = o.leg ?? 0.5;
  const lift = o.lift ?? 1.4;
  const arm = o.arm ?? 0.5;
  const bob = o.bob ?? 0.6;
  const s = sn(t);
  return {
    'leg.R': { rx: -leg * s, dz: lift * Math.max(0, s) },
    'leg.L': { rx: leg * s, dz: lift * Math.max(0, -s) },
    'arm.R': { rx: arm * s },
    'arm.L': { rx: -arm * s },
    '*': { dz: bob * Math.abs(s), rz: (o.sway ?? 0) * s },
  };
}

// Overlays extra part motions onto a base pose ('*' entries are merged, not
// replaced, so a character can bob and also lunge).
function pose(...parts: Pose[]): Pose {
  const out: Pose = {};
  for (const p of parts) {
    for (const [name, v] of Object.entries(p)) {
      const cur = out[name] ?? {};
      const merged: PartPose = { ...cur };
      for (const [k, val] of Object.entries(v) as Array<[keyof PartPose, number]>) {
        const isScale = k === 'sx' || k === 'sy' || k === 'sz';
        const prior = merged[k];
        merged[k] = prior === undefined ? val : isScale ? prior * val : prior + val;
      }
      out[name] = merged;
    }
  }
  return out;
}

// Two eyes on the front of a head: white 2x2 with a black pupil toward the
// middle. `spread` is the left edge of the right eye (its mirror is the left).
function eyes(m: Voxels, z: number, spread: number, white = 'w'): void {
  m.sym(() => {
    m.paintFront(spread, z, white, 2, 2);
    m.paintFront(spread, z, 'k', 1, 2);
    m.paintFront(spread, z + 1.5, white, 0.5, 0.5); // the light in the eye
  });
}

// A sharper pair for a fighter: a heavy upper lid over a dark eye with a light in it.
export function keenEyes(m: Voxels, z: number, spread: number): void {
  m.sym(() => {
    m.paintFront(spread, z, 'w', 2, 1.5);
    m.paintFront(spread, z, 'k', 1, 1.5);
    m.paintFront(spread, z + 1, 'w', 0.5, 0.5);
    m.paintFront(spread - 0.5, z + 1.5, 'k', 2.5, 0.5);
  });
}

// A small plus-shaped sparkle floating at (x, z).
function sparkle(m: Voxels, x: number, y: number, z: number, mat: string): void {
  m.box(x - 1.5, y - 0.4, z - 0.4, x + 1.5, y + 0.4, z + 0.4, mat);
  m.box(x - 0.4, y - 0.4, z - 1.5, x + 0.4, y + 0.4, z + 1.5, mat);
}

// --- people -----------------------------------------------------------------

// The trunk of a human figure (GearModels.trunkProfile: hips at z 6.6, shoulders at 14), with its neck.
function humanTrunk(m: Voxels, mat: string, stout = 0): void {
  m.cyl(0, 0, 14.5, 16.6, 1.8, 's'); // neck
  m.hull(0, 0, trunkProfile(0, 6.6, stout), mat);
}

// A long robe standing on the floor, h tall and r wide at the hem: a bell that draws in to the waist and rounds
// over the shoulders.
function robe(m: Voxels, h: number, r: number, mat: string): void {
  m.hull(0, 0, [
    [0, r * 0.94, r * 0.9],
    [h * 0.07, r, r * 0.95],
    [h * 0.45, r * 0.72, r * 0.62],
    [h * 0.78, r * 0.62, r * 0.46],
    [h * 0.93, r * 0.52, r * 0.4],
    [h, r * 0.3, r * 0.26],
  ], mat, 2.2);
}

// A boot on the foot of a leg at x: a shaft and a rounded toe.
function humanBoot(m: Voxels, x: number, mat = 'n'): void {
  m.limb(x, 0, 2.9, 1.6, x, 0, 1.3, 1.75, mat);
  m.ell(x, -0.8, 1.15, 1.85, 2.6, 1.4, mat);
}

// --- slimes --------------------------------------------------------------

function blobBase(m: Voxels): void {
  m.ell(0, 0, 6, 9, 8, 6, 'b');
  // Lopsided on purpose: a bulge on its right and a little tail trailing
  // behind, so left and right (and front and back) can be told apart when it
  // is seen from behind at an angle.
  m.ell(7.2, 1.5, 3.2, 3, 3, 2.6, 'b');
  m.ell(-1, 8, 3, 2.6, 3.2, 2.4, 'b');
  m.ell(-1.6, 10.4, 2.2, 1.4, 1.6, 1.3, 'b');
  m.ell(-3.5, -2.5, 10.5, 2.4, 2, 1.6, 'l');
  eyes(m, 6.5, 2.5);
  m.paintFront(-1.5, 4, 'k', 3, 1);
}

// Wobbles taller/narrower, then shorter/wider, on the spot.
const blobIdle = (t: number): Pose => ({ '*': { sz: 1 + 0.1 * sn(t), sx: 1 - 0.06 * sn(t), sy: 1 - 0.06 * sn(t) } });
// Squashes down, then springs forward onto the target.
const blobAttack = (t: number): Pose => {
  const w = windUp(t);
  const h = strike(t);
  return { '*': { sz: 1 - 0.3 * w + 0.2 * h, sx: 1 + 0.2 * w - 0.1 * h, sy: 1 + 0.15 * w + 0.3 * h, dy: -5 * h } };
};

const BLOB = model((m) => {
  blobBase(m);
  m.idle = blobIdle;
  m.attack = blobAttack;
});

// Two slimes stuck together down the middle.
const SPLITTER = model((m) => {
  // The halves are different sizes (the left one is bigger), and it trails a
  // little tip behind, so its heading can be read from any side.
  m.part('lobe.R', [5.2, 0, 0], () => m.ell(4.6, 0.5, 4.4, 5, 5.2, 4.4, 'b'));
  m.part('lobe.L', [-5.2, 0, 0], () => {
    m.ell(-5.6, -0.4, 5.4, 6.4, 6.4, 5.4, 'b');
    m.ell(-6.8, -2.6, 9.4, 1.8, 1.6, 1.2, 'l');
    m.ell(-3, 7.4, 3, 2.2, 2.8, 2.2, 'b');
  });
  m.box(-0.4, -6, 1, 0.4, 6, 9, 'd');
  eyes(m, 5.6, 3.4);
  m.sym(() => m.paintFront(3.8, 3.4, 'k', 2, 1));
  // The two halves wobble against each other.
  m.idle = (t) => ({
    'lobe.R': { sz: 1 + 0.1 * sn(t), sx: 1 - 0.06 * sn(t) },
    'lobe.L': { sz: 1 - 0.1 * sn(t), sx: 1 + 0.06 * sn(t) },
  });
  // Pulls apart, then both halves slam in together.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return {
      'lobe.R': { dx: 2 * w - 1.5 * h, sz: 1 - 0.25 * w },
      'lobe.L': { dx: -2 * w + 1.5 * h, sz: 1 - 0.25 * w },
      '*': { dy: -5 * h, sy: 1 + 0.2 * h },
    };
  };
});

const REGENSLIME = model((m) => {
  blobBase(m);
  // A bright healing cross on the belly.
  m.paintFront(-1, 2.5, 'w', 2, 4);
  m.paintFront(-2.5, 3.5, 'w', 5, 2);
  m.idle = (t) => ({ '*': { sz: 1 + 0.12 * sn(t), sx: 1 - 0.07 * sn(t), sy: 1 - 0.07 * sn(t), dz: 0.4 * Math.max(0, sn(t)) } });
  m.attack = blobAttack;
});

// --- goblins ---------------------------------------------------------------

function goblinBase(m: Voxels, tunic = 'n'): void {
  m.pair('leg', [2.5, 0, 5], () => {
    m.limb(2.5, 0, 5.2, 1.8, 2.6, 0, 1.8, 1.45, 'd');
    m.ell(2.6, -0.8, 1, 1.7, 2.4, 1.2, 'd'); // foot
  });
  m.pair('arm', [6, 0, 12], () => {
    m.limb(5.5, 0, 11.6, 1.5, 6, 0, 7.6, 1.15, 'b');
    m.ell(6, 0, 6.4, 1.5, 1.5, 1.5, 'b'); // hand
  });
  m.pair('ear', [5, 0.5, 17.5], () => {
    m.ell(7.2, 0.5, 17.5, 3, 1, 1.4, 'b');
    m.ell(9.4, 0.5, 18.4, 1.4, 0.8, 0.8, 'b');
  });
  m.hull(0, 0, [[4.6, 3.9, 3], [6.8, 4.7, 3.8, 0.5], [9.6, 4, 3.2, 0.2], [12, 3.3, 2.7], [13.2, 2, 1.8]], tunic); // a pot-bellied tunic
  m.part('head', [0, 0, 14], () => {
    m.ell(0, 0, 16.5, 5.5, 4.8, 4.8, 'b');
    m.ell(0, -4.6, 15.5, 1, 1.2, 1, 'd'); // nose
  });
  // Narrow eyes under a scowl, and a grin full of teeth.
  m.sym(() => {
    m.paintFront(1.4, 17, 'y', 2.2, 1.5);
    m.paintFront(2, 17, 'k', 0.6, 1.5);
    m.paintFront(0.6, 18.5, 'o', 1.8, 0.6);
    m.paintFront(2.4, 19, 'o', 1.8, 0.6);
  });
  m.paintFront(-2.6, 13.2, 'k', 5.2, 1.2);
  for (const x of [-2.4, -1.2, 0, 1.2, 2.1]) m.paintFront(x, 13.8, 'w', 0.5, 0.6);
  m.part('ear.R', [5, 0.5, 17.5], () => m.ell(8.4, 0.3, 16.5, 0.7, 0.6, 0.9, 'y')); // an earring
  m.hull(0, 0, [[6.2, 4.75, 3.85, 0.5], [7.2, 4.8, 3.9, 0.5]], 'o'); // a rope belt
}

const goblinIdle = (t: number): Pose =>
  pose(walk(t, { leg: 0.5, lift: 1.3, arm: 0.5, bob: 0.6 }), {
    'ear.R': { rz: 0.3 * sn(t, 1, 0.2) },
    'ear.L': { rz: -0.3 * sn(t, 1, 0.2) },
  });

const GOBLIN = model((m) => {
  goblinBase(m);
  // A notched knife in its fist.
  m.part('arm.R', [6, 0, 12], () => {
    m.rod(6, 0.8, 6.4, 6, -1.4, 6.6, 0.6, 'k');
    m.beam(6, -1.4, 6.6, 6, -6.4, 7.6, 1.7, 0.6, 't', 2.4);
  });
  m.idle = goblinIdle;
  // A quick jab.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return {
      'arm.R': { rx: 0.9 * w - 1.7 * h },
      'arm.L': { rx: 0.3 * h },
      head: { dy: -1.2 * h },
      '*': { dy: -2 * h, rx: 0.1 * h },
    };
  };
});

const ARCHER = model((m) => {
  goblinBase(m);
  m.part('head', [0, 0, 14], () => {
    m.ell(0, 0, 19.8, 5.7, 5.2, 3, 'g'); // cap
    m.ell(0, -3.4, 19.7, 5.7, 3, 0.8, 'g'); // its peak
    m.limb(2.6, 0.6, 21, 0.9, 3.8, 1.8, 25.6, 0.35, 'r'); // feather
  });
  // A bow held out to the left, with its string.
  m.part('bow', [-8, -1, 9], () => {
    const bend = (i: number): number => -1 - 3.4 * (1 - (i / 8.5) ** 2);
    for (let i = -8.5; i < 8.5; i++) m.rod(-8, bend(i), 9.5 + i, -8, bend(i + 1), 10.5 + i, 0.55, 'n');
  });
  m.part('string', [-8, -1, 9], () => m.rod(-8, -1, 1.5, -8, -1, 17.5, 0.3, 'w'));
  m.idle = goblinIdle;
  // Raises the bow, draws the string back, and looses.
  m.attack = (t) => {
    const hold = ramp(t, 0, 0.18) * (1 - ramp(t, 0.55, 0.85));
    const pull = ramp(t, 0, 0.26) * (1 - ramp(t, 0.28, 0.34));
    return {
      'arm.L': { rx: -1.3 * hold },
      'arm.R': { rx: -0.9 * pull },
      bow: { dy: -4 * hold, dz: 1 * hold },
      string: { dy: -4 * hold + 3 * pull, dz: 1 * hold },
      '*': { dy: 0.8 * strike(t) },
    };
  };
});

const SUMMONER = model((m) => {
  goblinBase(m, 'd');
  m.part('staff', [8.5, -0.5, 8], () => m.rod(8.5, -0.5, 0.6, 8.5, -0.5, 22, 0.55, 'n'));
  m.part('orb', [8.5, -0.5, 23.5], () => {
    m.ell(8.5, -0.5, 23.5, 2.1, 2.1, 2.1, 'y');
    m.ell(8.5, -1.4, 23.8, 1, 0.8, 1, 'w');
  });
  m.part('head', [0, 0, 14], () => m.limb(0, 0.6, 20.6, 1.6, 0, 1.4, 25, 0.7, 'r')); // topknot
  m.idle = (t) =>
    pose(goblinIdle(t), { orb: { sx: 1 + 0.2 * sn(t, 2), sy: 1 + 0.2 * sn(t, 2), sz: 1 + 0.2 * sn(t, 2) }, staff: { dz: 0.4 * sn(t) } });
  // Lifts the staff and flares the orb.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    const lift = ramp(t, 0, 0.25) * (1 - ramp(t, 0.5, 0.9));
    return {
      'arm.R': { rx: -2.2 * lift },
      staff: { dz: 3 * lift, rx: -0.4 * h },
      orb: { dz: 3 * lift, sx: 1 + 1.2 * h, sy: 1 + 1.2 * h, sz: 1 + 1.2 * h },
      '*': { rx: -0.15 * w + 0.1 * h, dy: -1 * h },
    };
  };
});

// --- orcs ------------------------------------------------------------------

// A hulking, stooped body: a barrel chest over short thick legs, heavy arms hanging to the knees from boulders of
// shoulders, the head sunk between them with a jutting jaw and tusks.
function bruteBase(m: Voxels, eye = 'y', strap = true): void {
  m.pair('leg', [3.5, 0, 6], () => {
    m.limb(3, 0, 6.6, 2.6, 3.9, 0, 2.4, 2, 'd'); // bowed legs
    m.ell(3.9, -0.9, 1.3, 2.3, 3.1, 1.6, 'd'); // feet
  });
  m.pair('arm', [8.5, 0, 16], () => {
    m.ell(7.4, 0.2, 15, 3.1, 3.2, 3, 'b'); // shoulder
    m.limb(7.8, 0.2, 14.4, 2.5, 8.9, 0.2, 11.4, 2.2, 'b'); // the arm bows out to the elbow
    m.limb(8.9, 0.2, 11.4, 2.2, 8.5, -0.8, 8.8, 2, 'b'); // and back in to the wrist
    m.limb(8.75, -0.1, 10.6, 2.3, 8.5, -0.8, 9.2, 2.2, 'n'); // a hide wrapping on the forearm
    m.ell(8.4, -1, 7.1, 2.5, 2.7, 2.5, 'l'); // fists
  });
  m.hull(0, 0, [
    [5.4, 4.4, 3.5],
    [7.4, 5, 4.2, 0.5],
    [10, 5.4, 4.5, 0.6],
    [13, 6.8, 4.9, 0.4],
    [15.2, 6.4, 4.6, 0],
    [17, 4.4, 3.6, -0.3],
    [18, 2.2, 2, -0.4],
  ], 'b'); // a chest like a barrel over a narrower belly
  // A strap from the right shoulder to the left hip, held by an iron ring.
  if (strap) {
    for (let i = 0; i < 11; i++) m.tint(4.4 - i * 1.05, -7, 14.9 - i * 0.8, 6 - i * 1.05, 7, 16.1 - i * 0.8, 'n');
    m.paintFront(-1.3, 10.7, 't', 1.4, 1.4);
    m.paintFront(-0.9, 11.1, 'k', 0.6, 0.6);
  }
  m.hull(0, 0, [[4.8, 4.5, 3.6], [6.2, 5, 4.2, 0.4], [7.6, 5.25, 4.5, 0.5]], 'n'); // loincloth
  m.paintFront(-1, 6.2, 'w', 2, 1.6); // a skull at the belt
  m.sym(() => m.paintFront(0.2, 7, 'k', 0.6, 0.6));
  m.part('head', [0, 0, 16], () => {
    m.ell(0, -1, 19.8, 5.5, 5.1, 4.5, 'b');
    m.ell(0, -2.4, 17.6, 4.7, 3.8, 2.7, 'b'); // jaw
    m.sym(() => {
      m.limb(5, 0, 19.8, 1.1, 6.6, 0.6, 21.4, 0.4, 'b'); // ears
      m.limb(2.9, -5.6, 16.4, 0.95, 3.5, -6.3, 19.5, 0.35, 'w'); // tusks
    });
    m.ell(0, 0.2, 23.8, 0.9, 4.4, 1.7, 'k'); // a crest of black hair from the brow to the nape
  });
  // Burning eyes under brows drawn down to the nose.
  m.sym(() => {
    m.paintFront(1.2, 19.4, eye, 2, 1);
    m.paintFront(2, 19.9, 'w', 0.5, 0.5);
    m.paintFront(0.3, 20.4, 'k', 2, 0.6);
    m.paintFront(2.2, 20.9, 'k', 2.6, 0.7);
  });
  m.paintFront(-2.5, 16.4, 'k', 5, 1); // mouth
}

const bruteIdle = (t: number): Pose => pose(walk(t, { leg: 0.4, lift: 1.0, arm: 0.35, bob: 0.8 }), { head: { rx: 0.06 * sn(t, 2) } });

const BRUTE = model((m) => {
  bruteBase(m);
  m.idle = bruteIdle;
  // Both fists up, then a crushing overhead smash.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    const up = ramp(t, 0, 0.2) * (1 - ramp(t, 0.2, 0.3));
    return {
      'arm.R': { rx: -2.7 * up - 0.6 * h },
      'arm.L': { rx: -2.7 * up - 0.6 * h },
      head: { dy: -1 * h, rx: 0.25 * h },
      '*': { dy: -1.4 * h, rx: -0.1 * w + 0.14 * h },
    };
  };
});

const BERSERKER = model((m) => {
  bruteBase(m, 'y', false);
  // Old claw marks across the chest.
  for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) m.paintFront(-3.6 + j * 1.5 + i * 0.5, 13.6 - i * 0.7, 'o', 0.5, 0.8);
  m.part('head', [0, 0, 16], () => {
    m.sym(() => {
      m.limb(4.1, 0, 22.4, 1.4, 5.7, 0, 25, 0.95, 'w'); // horns
      m.limb(5.7, 0, 25, 0.95, 5.1, -0.4, 27.2, 0.3, 'w');
    });
  });
  m.pair('arm', [8.5, 0, 16], () => m.cone(8.8, 0, 16, 20.5, 1.7, 'w')); // shoulder spikes
  m.paintFront(-3.5, 17.4, 'o', 0.6, 2.4); // scar
  // Restless: twice the pace and a jitter.
  m.idle = (t) => pose(walk(t * 2, { leg: 0.45, lift: 1.2, arm: 0.5, bob: 0.8 }), { '*': { rz: 0.06 * sn(t, 3) } });
  // A flurry of alternating swings.
  m.attack = (t) => {
    const a = hump(t, 0.05, 0.2, 0.45);
    const b = hump(t, 0.3, 0.45, 0.75);
    const h = strike(t);
    return {
      'arm.R': { rx: -1.9 * a },
      'arm.L': { rx: -1.9 * b },
      head: { dy: -1.2 * h },
      '*': { dy: -2.5 * h, rz: 0.3 * (b - a) },
    };
  };
});

const SUNDERER = model((m) => {
  bruteBase(m, 'y', false);
  m.part('head', [0, 0, 16], () => {
    m.ell(0, -0.9, 23.2, 5.8, 5.4, 2.7, 'i'); // iron helmet
    m.ell(0, -0.9, 21.9, 6.1, 5.7, 0.7, 't'); // its rim
    m.cone(0, -0.9, 25, 27.4, 1.2, 't'); // and spike
    m.limb(0, -6, 21.6, 0.75, 0, -6.4, 18.6, 0.5, 't'); // a nose guard
  });
  // An iron plate with a spike on the hammer shoulder, iron studs on the belt.
  m.part('arm.R', [8.5, 0, 16], () => {
    m.ell(7.6, 0.2, 16.6, 3.2, 3.3, 1.9, 'i');
    m.ell(7.6, 0.2, 15.6, 3.4, 3.5, 0.6, 't');
    m.cone(7.8, 0.2, 18, 21, 1.1, 't');
  });
  for (const x of [-3.4, -1.2, 1, 3.2]) m.paintFront(x - 0.4, 6.6, 't', 0.8, 0.8);
  // A sledgehammer planted at its side.
  m.part('hammer', [9.5, 0, 8], () => {
    m.rod(10.1, 0, 0.6, 10.1, 0, 18, 0.6, 'n');
    m.rbox(8.5, -3.2, 15, 11.1, 3.2, 20.5, 0.9, 'i');
    m.tint(8, -0.7, 14, 13, 0.7, 21, 't'); // the band that binds the head
  });
  m.idle = bruteIdle;
  // Hauls the hammer back and brings it down.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return {
      hammer: { rx: -1.2 * w + 1.4 * h },
      'arm.R': { rx: -0.9 * w - 0.4 * h },
      head: { dy: -1.2 * h },
      '*': { dy: -1.5 * h, rx: -0.12 * w + 0.14 * h },
    };
  };
});

// --- beasts ------------------------------------------------------------------

const TOAD = model((m) => {
  m.ell(0, 0, 5, 8, 7, 5, 'b');
  m.ell(0, -1.8, 3.4, 6, 5.2, 3, 'l'); // pale belly
  m.pair('eye', [4, -2.5, 10], () => m.ell(4, -2.5, 10.5, 2.7, 2.7, 2.7, 'b')); // eye bumps
  m.pair('leg', [7, 0, 2], () => {
    m.ell(7, -3.5, 1.8, 2.2, 3, 1.8, 'b'); // front feet
    m.ell(7, 3, 2.2, 2.2, 3, 2.2, 'b'); // hind legs
  });
  // The tongue stays tucked inside the mouth until it lashes out.
  m.part('tongue', [0, -6.5, 5], () => m.box(-0.7, -12, 4.5, 0.7, -6.5, 5.5, 'r'));
  eyes(m, 9.8, 3);
  m.paintFront(-5, 5, 'k', 10, 1); // wide mouth
  m.idle = (t) => ({
    '*': { sz: 1 + 0.07 * sn(t), sx: 1 - 0.03 * sn(t), dz: 0.5 * Math.max(0, sn(t, 2)) },
    'eye.R': { sz: t > 0.62 && t < 0.78 ? 0.25 : 1 },
    'eye.L': { sz: t > 0.62 && t < 0.78 ? 0.25 : 1 },
    tongue: { dy: 6.5 },
  });
  // Rears back, then the tongue shoots out.
  m.attack = (t) => {
    const w = windUp(t);
    const out = hump(t, 0.15, 0.3, 0.6);
    return {
      tongue: { dy: 6.5 * (1 - out) },
      '*': { sz: 1 - 0.1 * w, dy: -1 * out, rx: -0.12 * w + 0.12 * out },
    };
  };
});

const BAT = model((m) => {
  m.ell(0, 0, 11, 3.5, 3, 4.5, 'b');
  m.part('head', [0, -2.5, 13], () => {
    m.ell(0, -2.5, 15, 3.2, 3, 3, 'b');
    m.sym(() => m.cone(2, -2.5, 16, 20.5, 1.3, 'b')); // ears
  });
  m.pair('wing', [3.4, 0, 12], () => {
    for (let i = 0; i < 8; i++) m.box(3.4 + i, -0.6, 9 + 0.5 * i, 4.4 + i, 0.6, 15 - 0.4 * i, 'd');
  });
  m.sym(() => {
    m.paintFront(0.8, 15, 'r', 1, 1);
    m.paintFront(0.6, 12.4, 'w', 1, 1);
  });
  m.idle = (t) => ({
    'wing.R': { ry: 0.8 * sn(t, 2) },
    'wing.L': { ry: -0.8 * sn(t, 2) },
    '*': { dz: 1.4 * sn(t, 2, 0.25) },
  });
  // A swooping dive with a bite.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return {
      'wing.R': { ry: -0.9 * w + 0.9 * h },
      'wing.L': { ry: 0.9 * w - 0.9 * h },
      head: { dy: -2 * h, rx: 0.5 * h },
      '*': { dy: -6 * h, dz: 1.5 * w - 3 * h, rx: 0.4 * h },
    };
  };
});

const MOTH = model((m) => {
  m.pair('wing', [2.5, 0, 12], () => {
    m.ell(5.8, 0.4, 13, 5.8, 0.8, 6.2, 'b'); // wings
    m.ell(5.8, -0.4, 13, 4.2, 0.6, 4.6, 'l');
    m.ell(4.4, 0.2, 7, 3.6, 0.7, 3.6, 'b');
    m.ell(6, -0.8, 13, 2.1, 0.5, 2.1, 'k'); // eye spots
    m.ell(6, -1.1, 13, 1, 0.5, 1, 'w');
  });
  m.pair('antenna', [1, -1, 19.5], () => {
    m.box(1, -1.2, 19.5, 1.5, -0.7, 23, 'd');
    m.box(1.5, -1.2, 21, 2.6, -0.7, 22, 'd');
  });
  m.ell(0, 0, 11, 2.3, 2.5, 6.5, 'd');
  m.ell(0, -1.5, 18, 2.7, 2.5, 2.5, 'l');
  m.sym(() => m.paintFront(0.8, 18, 'r', 1, 1));
  m.idle = (t) => ({
    'wing.R': { ry: 0.55 * sn(t) },
    'wing.L': { ry: -0.55 * sn(t) },
    'antenna.R': { rz: 0.25 * sn(t, 2) },
    'antenna.L': { rz: -0.25 * sn(t, 2) },
    '*': { dz: 1.2 * sn(t, 1, 0.25) },
  });
  // Wings snap shut, then beat hard as it flutters in.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return {
      'wing.R': { ry: -0.7 * w + 0.9 * h * sn(t, 3) },
      'wing.L': { ry: 0.7 * w - 0.9 * h * sn(t, 3) },
      '*': { dy: -4 * h, dz: 1.5 * w, rx: 0.25 * h },
    };
  };
});

const BUG = model((m) => {
  m.scale = 1.3;
  m.ell(0, 0.5, 3.6, 5.6, 6.8, 3.6, 'b');
  m.box(-0.3, -5, 7, 0.3, 6.5, 7.6, 'd'); // seam down the shell
  m.part('head', [0, -5, 3.6], () => m.ell(0, -6.2, 3.6, 2.6, 2.2, 2.2, 'd'));
  // Markings that are not the same on both sides, and a stinger at the rear.
  m.ell(2.6, 2.4, 7.2, 2, 2, 0.8, 'l');
  m.ell(-2.8, -0.6, 7, 1, 1, 0.6, 'd');
  m.ell(-1.8, 3.6, 7.1, 0.8, 0.8, 0.5, 'd');
  m.ell(0.6, 7.6, 2.8, 1.5, 2.4, 1.3, 'd');
  m.pair('legs', [4.5, 0, 1.5], () => {
    for (const y of [-3, 0, 3]) m.box(5.4, y, 0.8, 8, y + 0.8, 1.8, 'd');
  });
  m.pair('antenna', [1.2, -7, 6], () => m.box(1.2, -8.2, 5, 1.7, -6.8, 8, 'd'));
  m.sym(() => m.paintFront(1, 4, 'k', 1, 1));
  m.idle = (t) => ({
    'legs.R': { rz: 0.3 * sn(t, 3) },
    'legs.L': { rz: -0.3 * sn(t, 3) },
    'antenna.R': { rz: 0.35 * sn(t, 2) },
    'antenna.L': { rz: -0.35 * sn(t, 2) },
    '*': { dz: 0.3 * Math.abs(sn(t, 3)) },
  });
  // Rears up, then charges headfirst.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return {
      'legs.R': { rz: 0.5 * sn(t, 4) },
      'legs.L': { rz: -0.5 * sn(t, 4) },
      head: { dy: -1 * h },
      '*': { dy: -5 * h, rx: -0.35 * w + 0.1 * h, dz: 0.8 * w },
    };
  };
});

function ratBase(m: Voxels): void {
  m.scale = 1.2;
  m.ell(0, 0.5, 4.5, 3.6, 5.8, 3.2, 'b');
  m.part('head', [0, -3, 4.5], () => {
    m.ell(0, -5.4, 4.8, 2.6, 2.7, 2.4, 'b');
    m.ell(0, -7.4, 4.1, 1.2, 1.3, 1, 'b');
    m.ell(0, -8.4, 4.1, 0.6, 0.5, 0.6, 'r');
    m.sym(() => m.ell(2.1, -4.4, 7.3, 1.4, 0.7, 1.6, 'b')); // ears
  });
  m.pair('foot', [2.3, 0, 2], () => {
    m.ell(2.3, -2.5, 0.9, 1, 1.3, 0.9, 'd');
    m.ell(2.3, 3.4, 0.9, 1, 1.3, 0.9, 'd');
  });
  m.part('tail', [0, 5.5, 2], () => {
    for (let i = 0; i < 8; i++) m.ell(0, 6 + i * 0.55, 2 + i * 0.1, 0.55, 0.55, 0.55, 'r');
  });
  m.sym(() => m.paintFront(1.4, 5.4, 'k', 1, 1));
}

// A scurrying idle: tail wag, feet patter, head bob.
const ratIdle = (t: number): Pose => ({
  tail: { rz: 0.6 * sn(t) },
  'foot.R': { dz: 0.8 * Math.max(0, sn(t, 2)) },
  'foot.L': { dz: 0.8 * Math.max(0, -sn(t, 2)) },
  head: { rx: 0.12 * sn(t, 2) },
  '*': { dz: 0.4 * Math.abs(sn(t, 2)) },
});

const THIEF = model((m) => {
  ratBase(m);
  m.part('sack', [0, 1.5, 8], () => {
    m.ell(0, 1.5, 8.2, 3.2, 3.2, 3, 'n'); // loot sack
    m.box(-0.5, 1.1, 10.6, 0.5, 2.1, 11.8, 'd');
  });
  m.paintTop(-1, 1, 'y', 1, 1);
  m.paintFront(-2.6, 4.9, 'k', 5, 2); // bandit's mask
  m.sym(() => m.paintFront(0.8, 5.3, 'w', 1, 1));
  m.idle = (t) => pose(ratIdle(t), { sack: { sz: 1 + 0.06 * sn(t, 2), rx: 0.08 * sn(t, 2) } });
  // A pouncing hop with a snap of the jaws.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return {
      tail: { rz: 0.8 * sn(t, 2) },
      sack: { dy: 1.5 * h, rx: -0.3 * h },
      head: { dy: -1.5 * h, rx: 0.35 * h },
      '*': { dy: -5 * h, dz: 3 * hump(t, 0.1, 0.3, 0.6) - 1 * w, rx: -0.2 * w + 0.15 * h },
    };
  };
});

const BOMBRAT = model((m) => {
  ratBase(m);
  m.part('bomb', [0, 1.5, 8.6], () => {
    m.ell(0, 1.5, 8.6, 3, 3, 3, 'k'); // lit bomb
    m.ell(-1, 0.6, 10.6, 0.8, 0.8, 0.6, 'w');
    m.box(-0.3, 1.5, 11.4, 0.3, 2.1, 13.2, 'n');
  });
  m.part('spark', [0, 1.8, 13.8], () => {
    m.ell(0, 1.8, 13.8, 0.8, 0.8, 0.8, 'y');
    m.ell(0, 1.8, 14.7, 0.5, 0.5, 0.5, 'r');
  });
  m.idle = (t) =>
    pose(ratIdle(t), {
      bomb: { sx: 1 + 0.06 * sn(t, 2), sy: 1 + 0.06 * sn(t, 2), sz: 1 + 0.06 * sn(t, 2) },
      spark: { sz: 0.7 + 0.5 * Math.abs(sn(t, 3)), dz: 0.3 * sn(t, 3) },
    });
  // Swells up, fuse flaring, as it skitters into the target.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    const swell = 1 + 0.3 * (w + h);
    return {
      spark: { sx: 1 + 1.5 * h, sy: 1 + 1.5 * h, sz: 1 + 1.5 * h },
      bomb: { sx: 1 + 0.4 * h, sy: 1 + 0.4 * h, sz: 1 + 0.4 * h },
      tail: { rz: 0.8 * sn(t, 3) },
      '*': { sx: swell, sy: swell, sz: swell, dy: -4 * h },
    };
  };
});

const LEAPER = model((m) => {
  m.scale = 1.3;
  m.ell(0, -0.5, 4.5, 3, 4.8, 2.6, 'b');
  m.ell(0, -0.5, 3.4, 2.1, 4, 1.4, 'l'); // pale belly
  m.part('head', [0, -3, 4.5], () => {
    m.ell(0, -5.6, 5, 2.2, 2.5, 2, 'b');
    m.ell(0, -7.6, 4.6, 1.3, 1.2, 1, 'b');
  });
  m.part('tail', [0, 4, 3.2], () => {
    for (let i = 0; i < 9; i++) {
      m.ell(Math.sin(i * 0.7) * 1.4, 4 + i * 0.55, 3.2 - i * 0.1, 1.9 - i * 0.17, 1, 1.5 - i * 0.12, 'b');
    }
  });
  m.pair('fore', [2.8, -3, 3], () => {
    m.box(2.8, -3.8, 1.4, 4.2, -2.2, 3, 'b');
    m.ell(4.8, -3.6, 0.8, 1.4, 1.7, 0.8, 'b');
  });
  m.pair('hind', [2.8, 2.4, 3], () => {
    m.box(2.8, 1.6, 1.4, 4.2, 3.2, 3, 'b');
    m.ell(4.8, 2.6, 0.8, 1.4, 1.7, 0.8, 'b');
  });
  for (let y = -2.5; y <= 4; y += 1.8) m.box(-0.3, y, 6.6, 0.3, y + 0.8, 7.6, 'd'); // spines
  m.sym(() => m.paintFront(1, 5.4, 'y', 1, 1));
  m.paintFront(-0.4, 3.8, 'r', 1, 1);
  // Crawling: diagonal legs together, tail swaying, a little head bob.
  m.idle = (t) => ({
    'fore.R': { rx: -0.6 * sn(t), dz: 0.8 * Math.max(0, sn(t)) },
    'hind.L': { rx: -0.6 * sn(t), dz: 0.8 * Math.max(0, sn(t)) },
    'fore.L': { rx: 0.6 * sn(t), dz: 0.8 * Math.max(0, -sn(t)) },
    'hind.R': { rx: 0.6 * sn(t), dz: 0.8 * Math.max(0, -sn(t)) },
    tail: { rz: 0.5 * sn(t) },
    head: { rz: 0.12 * sn(t, 2) },
  });
  // Crouches, then pounces with the tail whipping round.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    const leap = hump(t, 0.2, 0.32, 0.6);
    return {
      tail: { rz: 1.2 * sn(t, 1.5) * (w + h) },
      head: { dy: -1.5 * h, rx: 0.3 * h },
      '*': { sz: 1 - 0.3 * w, dy: -6 * h, dz: 4 * leap },
    };
  };
});

// --- ghosts ------------------------------------------------------------------

function ghostBase(m: Voxels): void {
  m.ell(0, 0, 11.5, 6.6, 5.6, 8.5, 'b');
  m.box(-12, -12, 0, 12, 12, 3.9, '.');
  for (let a = 0; a < 6; a++) {
    m.ell(Math.cos((a * Math.PI) / 3) * 5.2, Math.sin((a * Math.PI) / 3) * 4.4, 3.5, 1.3, 1.3, 2, '.');
  }
  m.pair('arm', [6.5, -1, 13], () => m.ell(7, -1, 10, 1.4, 1.4, 3.2, 'b'));
}

const GHOST = model((m) => {
  ghostBase(m);
  m.sym(() => {
    m.paintFront(2, 12.5, 'k', 2, 3);
    m.paintFront(2, 14.5, 'w', 1, 1);
  });
  m.paintFront(-1.5, 8.5, 'k', 3, 3);
  // Drifting up and down, arms waving.
  m.idle = (t) => ({
    'arm.R': { ry: 0.5 * sn(t, 1, 0.1) },
    'arm.L': { ry: -0.5 * sn(t, 1, 0.1) },
    '*': { dz: 1.6 * sn(t), rz: 0.08 * sn(t, 1, 0.25), sz: 1 + 0.03 * sn(t, 2) },
  });
  // Swoops forward, arms reaching out.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return {
      'arm.R': { rx: -1.5 * h, ry: -0.4 * w },
      'arm.L': { rx: -1.5 * h, ry: 0.4 * w },
      '*': { dy: -5 * h, dz: 1.5 * w, sy: 1 + 0.15 * h, sz: 1 - 0.1 * h },
    };
  };
});

const SHADE = model((m) => {
  ghostBase(m);
  m.sym(() => m.paintFront(2, 12.5, 'y', 2, 3));
  m.paintFront(-3, 8.5, 'k', 6, 1); // mouth sewn shut
  for (const x of [-2.5, -0.5, 1.5]) m.paintFront(x, 7.5, 'w', 1, 3);
  // Flickering and drifting.
  m.idle = (t) => ({
    'arm.R': { ry: 0.4 * sn(t) },
    'arm.L': { ry: -0.4 * sn(t) },
    '*': { dz: 1.2 * sn(t, 1, 0.3), sx: 1 + 0.06 * sn(t, 3), sz: 1 - 0.05 * sn(t, 3) },
  });
  // Stretches thin and darts through the target.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return {
      'arm.R': { rx: -1.2 * h },
      'arm.L': { rx: -1.2 * h },
      '*': { dy: -7 * h, sy: 1 + 0.4 * h - 0.2 * w, sx: 1 - 0.25 * h, sz: 1 - 0.15 * h + 0.1 * w },
    };
  };
});

const WRAITH = model((m) => {
  robe(m, 17, 7.2, 'b');
  m.pair('hand', [6.5, -2, 13], () => m.limb(6.3, -2.2, 13, 0.8, 6.6, -2.4, 8, 0.5, 'w')); // bony hands
  m.part('head', [0, 0, 16], () => {
    m.ell(0, 1.4, 18, 5.6, 5.2, 5.4, 'b'); // hood
    m.ell(0, -0.5, 17.5, 4, 3.8, 4.2, 'w'); // skull
  });
  m.sym(() => m.paintFront(1, 17.8, 'k', 2, 2)); // eye sockets
  m.paintFront(-0.5, 16, 'k', 1, 1);
  m.paintFront(-2, 14, 'k', 4, 1);
  for (const x of [-1.5, 0.5]) m.paintFront(x, 14, 'w', 1, 1);
  m.idle = (t) => ({
    'hand.R': { rx: -0.5 * sn(t), ry: 0.2 * sn(t) },
    'hand.L': { rx: -0.5 * sn(t, 1, 0.5), ry: -0.2 * sn(t) },
    head: { rz: 0.1 * sn(t), rx: 0.05 * sn(t, 2) },
    '*': { dz: 1.2 * sn(t, 1, 0.2), sx: 1 + 0.03 * sn(t, 2) },
  });
  // Lunges with grasping claws.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return {
      'hand.R': { rx: -1.6 * h + 0.6 * w },
      'hand.L': { rx: -1.6 * h + 0.6 * w },
      head: { dy: -2 * h, rx: 0.3 * h },
      '*': { dy: -4 * h, rx: 0.2 * h },
    };
  };
});

const MIRRORSPIRIT = model((m) => {
  m.part('glass', [0, 0, 13.5], () => {
    m.ell(0, 0, 13.5, 6.8, 1.6, 9.6, 'y'); // gilded frame
    m.ell(0, -0.9, 13.5, 5.4, 1.1, 8.2, 'b'); // glass
    m.ell(0, -0.6, 22.8, 1.3, 1, 1.3, 'r');
  });
  m.sym(() => m.paintFront(1.5, 14.2, 'k', 2, 3));
  m.paintFront(-2.5, 10.4, 'k', 1, 1);
  m.paintFront(1.5, 10.4, 'k', 1, 1);
  m.paintFront(-1.5, 9.6, 'k', 3, 1);
  m.paintFront(-4, 16.5, 'w', 1, 3); // glint
  m.paintFront(-3, 18, 'w', 1, 2);
  m.box(-1, -1, 0, 1, 1, 4.2, 'y'); // stand
  m.ell(0, 0, 1, 3.4, 3, 1, 'y');
  // Floating and swaying.
  m.idle = (t) => ({
    glass: { rz: 0.2 * sn(t), rx: 0.05 * sn(t, 2) },
    '*': { dz: 1.4 * sn(t, 1, 0.25) },
  });
  // Spins right round, flashing its back.
  m.attack = (t) => ({
    glass: { rz: TAU * ramp(t, 0.05, 0.7) },
    '*': { dy: -3 * strike(t), dz: 1 * windUp(t) },
  });
});

// --- swimmers ----------------------------------------------------------------

// A red-bellied fish with an underbite of teeth, hovering where the water surface would be.
const PIRANHA = model((m) => {
  m.ell(0, 0, 8, 4.4, 7.4, 5.2, 'b');
  m.ell(0, -1.2, 5.4, 3.4, 5.8, 2.5, 'r'); // red belly
  m.ell(0, -0.5, 12.2, 3, 6, 2, 'd'); // dark back
  m.part('tail', [0, 6.5, 8], () => {
    m.ell(0, 9.6, 8, 0.9, 3.2, 4.8, 'd');
    m.ell(0, 12, 8, 0.7, 1.6, 3.2, 'd');
  });
  m.part('fin', [0, 0, 13], () => m.ell(0, 1.5, 14.2, 0.8, 4, 2.8, 'd'));
  m.pair('flipper', [3.8, -2, 6.5], () => m.ell(5.6, -1.5, 6, 2, 1.4, 0.8, 'd'));
  m.part('jaw', [0, -5.5, 6.4], () => m.box(-2.6, -9.2, 4.8, 2.6, -4.8, 6.2, 'd'));
  m.paintFront(-2.4, 6.4, 'w', 5, 1); // teeth
  m.sym(() => {
    m.ell(3.2, -4.6, 10.6, 1.3, 1.3, 1.3, 'w');
    m.ell(3.3, -5.7, 10.6, 0.7, 0.6, 0.8, 'k');
  });
  m.idle = (t) => ({
    tail: { rz: 0.55 * sn(t, 2) },
    fin: { rx: 0.1 * sn(t, 2) },
    'flipper.R': { rz: 0.5 * sn(t, 2) },
    'flipper.L': { rz: -0.5 * sn(t, 2) },
    '*': { dz: 1.3 * sn(t), rz: 0.08 * sn(t, 2, 0.25) },
  });
  // Rears back and snaps its jaw shut.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return {
      jaw: { rx: 0.6 * w - 0.5 * h },
      tail: { rz: 0.7 * sn(t, 4) },
      '*': { dy: -6 * h + 2 * w, dz: 1.5 * w, rx: -0.2 * w + 0.15 * h },
    };
  };
});

// A long, dark eel with a pale belly; only its head and the ridge of its back show above the
// surface.
const EEL = model((m) => {
  m.part('head', [0, -5, 6.4], () => {
    m.ell(0, -6.8, 6.6, 3.5, 4.4, 3.3, 'b');
    m.ell(0, -9.4, 5.6, 2.2, 2.6, 1.5, 'b'); // snout
    m.box(-1.8, -11.2, 4.4, 1.8, -7.6, 5.2, 'd'); // lower jaw
    m.sym(() => m.cone(2.9, -6, 8.4, 11.2, 0.8, 'y')); // eye bumps
  });
  m.part('mid', [0, 0, 6], () => {
    m.ell(0, -1, 6.4, 3.2, 4.6, 3.1, 'b');
    m.ell(0, 3.8, 6, 2.8, 4, 2.7, 'b');
    m.ell(0, -1, 4.2, 2.4, 4.6, 1.4, 'l'); // pale belly
    m.box(-0.5, -4.5, 8.6, 0.5, 6.5, 10.2, 'd'); // dorsal ridge
  });
  m.part('tail', [0, 6.8, 6], () => {
    m.ell(0, 9, 5.8, 2.2, 3.6, 2.1, 'b');
    m.ell(0, 12.4, 5.4, 1.4, 3, 1.3, 'd');
    m.box(-0.5, 7.5, 7.6, 0.5, 14, 8.8, 'd');
  });
  m.sym(() => {
    m.ell(2.9, -6.6, 8.6, 0.9, 0.9, 0.9, 'y');
    m.ell(3.1, -7.3, 8.6, 0.5, 0.4, 0.6, 'k');
  });
  m.paintFront(-1.4, 5.2, 'k', 3, 1); // mouth
  m.idle = (t) => ({
    head: { rz: 0.16 * sn(t, 1, 0.5), dx: 0.5 * sn(t, 1, 0.5) },
    mid: { rz: 0.1 * sn(t), dx: 0.7 * sn(t) },
    tail: { rz: 0.4 * sn(t, 1, 0.75), dx: 1 * sn(t, 1, 0.75) },
    '*': { dz: 0.8 * sn(t, 2) },
  });
  // Coils back, then the head shoots forward with the jaw open.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return {
      head: { dy: -7 * h + 3 * w, rx: -0.3 * w + 0.35 * h },
      mid: { dy: -2 * h },
      tail: { rz: 0.5 * sn(t, 3) },
    };
  };
});

// --- mushrooms ---------------------------------------------------------------

function mushroomBase(m: Voxels, spot = 'w'): void {
  m.part('cap', [0, 0, 12], () => {
    m.ell(1.2, 0, 12, 8.6, 8.6, 6.2, 'b'); // cap, a little off-center
    m.ell(5.6, 4.4, 16.2, 3, 3, 2.6, 'b'); // a bud sprouting on its back right
    m.ell(5.6, 4.4, 18.2, 1, 1, 0.6, 'd');
    m.box(-12, -12, 0, 12, 12, 11.9, '.');
    m.cyl(0, 0, 11.2, 12.4, 7.6, 'd'); // gills
    for (const [x, y, z, r] of [[-3, -3.5, 17, 1.8], [3.5, -2.5, 17.2, 1.6], [0.5, 1, 18.3, 2], [-4.5, 2, 16.2, 1.5], [4, 3.5, 16.4, 1.4]]) {
      m.ell(x, y, z, r, r, 1.1, spot);
    }
  });
  m.cyl(0, 0, 0, 12, 3.6, 'w'); // stem
  m.sym(() => m.paintFront(1, 7, 'k', 1, 2)); // face on the stem
  m.paintFront(-1.5, 4.5, 'k', 3, 1);
}

// The cap nods and the whole mushroom breathes.
const mushroomIdle = (t: number): Pose => ({
  cap: { rx: 0.09 * sn(t, 1, 0.25), rz: 0.05 * sn(t), dz: 0.4 * sn(t, 2) },
  '*': { sz: 1 + 0.05 * sn(t, 2), sx: 1 - 0.03 * sn(t, 2), sy: 1 - 0.03 * sn(t, 2) },
});
// Rears back and headbutts with the cap.
const mushroomAttack = (t: number): Pose => {
  const w = windUp(t);
  const h = strike(t);
  return { cap: { rx: -0.4 * w + 0.6 * h, dy: -1.5 * h }, '*': { dy: -3 * h, sz: 1 - 0.1 * w } };
};

const MUSHROOM = model((m) => {
  mushroomBase(m);
  m.idle = mushroomIdle;
  m.attack = mushroomAttack;
});

const FROSTCAP = model((m) => {
  mushroomBase(m);
  m.part('ice', [0, 0, 18], () => {
    m.ell(0, 0, 18, 5.6, 5.6, 1.6, 'w'); // snow
    m.cone(0, 0, 19, 27, 2.4, 'w'); // ice crystals
    m.cone(-3.5, 1, 18, 24, 1.6, 'l');
    m.cone(3.8, -1, 18, 23, 1.5, 'l');
  });
  m.part('cap', [0, 0, 12], () => {
    m.sym(() => m.box(7, 0, 9.4, 8, 1, 12.4, 'l')); // icicles
    m.box(-1, -7.6, 9.4, 0, -6.6, 12.4, 'l');
  });
  // The crystals shiver.
  m.idle = (t) => pose(mushroomIdle(t), { ice: { rz: 0.12 * sn(t, 3), sz: 1 + 0.06 * sn(t, 3) }, cap: {} });
  // The cap slams down and the crystals thrust forward.
  m.attack = (t) => pose(mushroomAttack(t), { ice: { rx: 0.5 * strike(t), dy: -2 * strike(t) }, cap: {} });
});

const CONFUSECAP = model((m) => {
  mushroomBase(m);
  m.sym(() => {
    m.paintFront(1, 6.5, 'k', 3, 3); // swirly eyes
    m.paintFront(2, 7.5, 'w', 1, 1);
  });
  m.part('stars', [0, 0, 25], () => {
    sparkle(m, -6, 0, 24, 'y');
    sparkle(m, 6.5, 0, 25.5, 'y');
    sparkle(m, 0, -3, 26.5, 'y');
  });
  // The stars circle overhead.
  m.idle = (t) => pose(mushroomIdle(t), { stars: { rz: TAU * t } });
  // The cap spins like a top and the stars whirl faster.
  m.attack = (t) => pose(mushroomAttack(t), { cap: { rz: TAU * ramp(t, 0.1, 0.6) }, stars: { rz: TAU * 2 * t, dz: 1 * strike(t) } });
});

const MIASMA = model((m) => {
  mushroomBase(m, 'g');
  m.part('spores', [0, 0, 22], () => {
    m.ell(-8, 0, 21, 2.2, 2.2, 1.8, 'l'); // drifting spores
    m.ell(8, 1, 22, 2.4, 2.2, 1.9, 'l');
    m.ell(4, -5, 24.5, 1.8, 1.8, 1.5, 'l');
    m.ell(-2, 4, 26, 1.7, 1.7, 1.4, 'l');
  });
  m.pair('drip', [7.5, 0, 12], () => m.box(7.2, -1, 8, 8.2, 0, 12.4, 'g')); // dripping slime
  // The spore cloud drifts round and bobs.
  m.idle = (t) =>
    pose(mushroomIdle(t), {
      spores: { rz: TAU * t * 0.5, dz: 1.2 * sn(t) },
      'drip.R': { sz: 1 + 0.2 * sn(t) },
      'drip.L': { sz: 1 + 0.2 * sn(t, 1, 0.5) },
    });
  // Bursts a cloud of spores toward the target.
  m.attack = (t) => pose(mushroomAttack(t), { spores: { dy: -7 * strike(t), sx: 1 + 0.6 * strike(t), sy: 1 + 0.6 * strike(t), sz: 1 + 0.6 * strike(t) } });
});

// --- humanoids -----------------------------------------------------------------

const VAMPIRE = model((m) => {
  m.part('cape', [0, 0, 16], () => robe(m, 17, 7.6, 'b'));
  m.pair('collar', [4, 2, 14], () => m.rbox(3.6, 0, 14, 5.4, 5, 22, 0.85, 'b'));
  m.pair('sleeve', [6, -1, 14], () => m.ell(6, -1, 10, 1.6, 1.6, 4, 'b'));
  m.paintFront(-2.2, 9, 'w', 4.4, 5.8); // shirt front
  m.paintFront(-0.5, 14.5, 'r', 1, 1);
  m.part('head', [0, 0, 17], () => {
    m.ell(0, 0, 19.5, 4.4, 4.2, 4.6, 's');
    m.ell(0, 1.2, 21, 4.8, 4.2, 4, 'k'); // hair
    m.box(-1, -4.4, 22, 1, -3, 24, 'k'); // widow's peak
  });
  m.sym(() => {
    m.paintFront(1.3, 19.5, 'r', 1, 1);
    m.paintFront(0.8, 16.8, 'w', 1, 1);
  });
  m.paintFront(-1, 17.2, 'k', 2, 1);
  // The cape billows gently; the arms rest.
  m.idle = (t) => ({
    cape: { sx: 1 + 0.05 * sn(t), sy: 1 + 0.04 * sn(t, 1, 0.25) },
    'sleeve.R': { rx: 0.15 * sn(t), ry: 0.1 * sn(t) },
    'sleeve.L': { rx: -0.15 * sn(t), ry: -0.1 * sn(t) },
    head: { rz: 0.06 * sn(t), dz: 0.3 * sn(t, 2) },
    '*': { dz: 0.8 * Math.abs(sn(t, 1, 0.25)) },
  });
  // Spreads the cape and pounces, claws out, for a bite.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return {
      cape: { sx: 1 + 0.4 * (w + h), sy: 1 + 0.2 * h },
      'sleeve.R': { rx: -1.4 * h, ry: -0.5 * w },
      'sleeve.L': { rx: -1.4 * h, ry: 0.5 * w },
      head: { dy: -2.5 * h, rx: 0.5 * h },
      '*': { dy: -5 * h, rx: -0.1 * w + 0.3 * h },
    };
  };
});

function robeBase(m: Voxels): void {
  m.part('robe', [0, 0, 16], () => robe(m, 16, 7, 'b'));
  m.pair('sleeve', [5.8, -1, 13], () => {
    m.ell(5.8, -1, 10.5, 1.7, 1.7, 3.2, 'b');
    m.ell(6, -2, 7, 1.5, 1.5, 1.5, 's');
  });
}

const BEAMER = model((m) => {
  robeBase(m);
  m.part('head', [0, 0, 16], () => {
    m.ell(0, 0, 18.5, 4.2, 4, 4.2, 's');
    m.ell(0, -2.5, 15.5, 3, 2, 3.5, 'w'); // beard
    m.ell(0, 0, 21, 7, 7, 0.9, 'b'); // hat
    m.cyl(0, 0, 21, 22.4, 4.9, 'y');
    m.cone(0, 0, 22.4, 27.8, 4.7, 'b');
  });
  m.sym(() => m.paintFront(1.3, 18.8, 'k', 1, 1));
  m.part('staff', [8.5, -0.5, 8], () => m.rod(8.5, -0.5, 0.6, 8.5, -0.5, 22, 0.55, 'n')); // staff with a blazing crystal
  m.part('crystal', [8.5, -0.5, 23.6], () => {
    m.ell(8.5, -0.5, 23.6, 1.9, 1.9, 2.5, 'y');
    m.ell(8.5, -1.2, 24, 0.9, 0.7, 1.2, 'w');
  });
  m.idle = (t) => ({
    crystal: { sx: 1 + 0.18 * sn(t, 2), sy: 1 + 0.18 * sn(t, 2), sz: 1 + 0.18 * sn(t, 2), rz: TAU * t },
    staff: { dz: 0.4 * sn(t) },
    head: { rz: 0.06 * sn(t) },
    'sleeve.R': { rx: 0.2 * sn(t) },
    '*': { dz: 0.7 * Math.abs(sn(t, 1, 0.25)) },
  });
  // Lifts the staff and the crystal flares, firing a blinding beam.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    const lift = ramp(t, 0, 0.25) * (1 - ramp(t, 0.5, 0.9));
    return {
      'sleeve.R': { rx: -2 * lift },
      staff: { dz: 3 * lift, rx: -0.5 * h },
      crystal: { dz: 3 * lift, sx: 1 + 1.3 * h, sy: 1 + 1.3 * h, sz: 1 + 1.3 * h },
      '*': { rx: -0.12 * w + 0.15 * h, dy: -1 * h },
    };
  };
});

const ILLUSIONIST = model((m) => {
  m.part('cape', [0, 0, 16], () => robe(m, 16, 7.4, 'b'));
  m.paintFront(-2.4, 8, 'w', 4.8, 6.2); // shirt
  m.paintFront(-1.5, 14.2, 'r', 3, 1); // bow tie
  m.pair('arm', [5.8, -1, 13], () => {
    m.ell(5.8, -1, 10.5, 1.7, 1.7, 3.2, 'b');
    m.ell(6, -2, 7, 1.5, 1.5, 1.5, 'w');
  });
  m.part('arm.R', [5.8, -1, 13], () => {
    m.box(7.4, -3.5, 8.5, 8, -2.9, 17, 'k'); // wand
    m.box(7.4, -3.5, 17, 8, -2.9, 18.2, 'w');
  });
  m.part('head', [0, 0, 16], () => {
    m.ell(0, 0, 18.5, 4.2, 4, 4.2, 's');
    m.ell(0, 0, 21.4, 6, 6, 0.8, 'k'); // top hat
    m.cyl(0, 0, 21.6, 23, 4.1, 'r');
    m.cyl(0, 0, 23, 27, 3.9, 'k');
  });
  m.paintFront(-3.5, 18.2, 'k', 7, 2); // domino mask
  m.sym(() => m.paintFront(1, 18.7, 'w', 1, 1));
  m.paintFront(-1, 16, 'r', 2, 1);
  m.part('sparks', [0, -8, 18], () => {
    sparkle(m, -1, -8, 20, 'y');
    sparkle(m, 3, -9, 16, 'w');
    sparkle(m, -4, -8, 15, 'y');
  });
  m.idle = (t) => ({
    'arm.R': { rx: -0.5 * sn(t), ry: 0.3 * sn(t, 2) },
    'arm.L': { rx: 0.2 * sn(t) },
    head: { rz: 0.1 * sn(t), rx: 0.04 * sn(t, 2) },
    cape: { sx: 1 + 0.04 * sn(t) },
    sparks: HIDE,
    '*': { dz: 0.6 * Math.abs(sn(t, 1, 0.25)) },
  });
  // A flourish of the wand and a burst of sparks.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return {
      'arm.R': { rx: -2 * w - 1.2 * h, rz: 0.5 * h },
      head: { rz: -0.2 * h },
      sparks: h > 0.15 ? { sx: 0.5 + h, sy: 0.5 + h, sz: 0.5 + h, rz: TAU * t } : HIDE,
      '*': { dy: -1 * h },
    };
  };
});

const STALKER = model((m) => {
  m.pair('leg', [2.4, 0, 7], () => {
    m.limb(2.4, 0, 7, 1.8, 2.4, 0, 2.2, 1.45, 'd');
    m.ell(2.4, -0.7, 1, 1.6, 2.3, 1.2, 'd'); // split-toed shoes
  });
  m.pair('arm', [5.3, 0, 14], () => {
    m.limb(5.1, 0, 14, 1.55, 5.3, 0, 8.8, 1.25, 'b');
    m.ell(5.3, 0, 7.6, 1.5, 1.5, 1.5, 'd');
  });
  m.hull(0, 0, [[6.6, 3.5, 2.6], [9, 3.1, 2.4], [12.6, 4.1, 2.8], [14.4, 4.2, 2.7], [15.5, 2.4, 2]], 'b'); // a lean body
  m.hull(0, 0, [[9, 3.5, 2.8], [10.6, 3.85, 2.95]], 'r'); // sash
  m.part('katana', [-3.5, 3.6, 20], () => {
    m.rod(-3.5, 3.7, 8, -3.5, 3.7, 22, 0.55, 't'); // katana on the back
    m.box(-4.6, 3, 19.5, -2.4, 4.4, 20.5, 'y');
  });
  m.part('head', [0, 0, 15], () => {
    m.ell(0, 0, 18.5, 4.4, 4.2, 4.5, 'b');
    m.ell(0, 0, 20.8, 4.6, 4.4, 0.9, 'r'); // headband
  });
  m.part('tail', [0, 4, 19], () => m.limb(0, 4, 19.4, 0.75, 0, 8.4, 18.6, 0.4, 'r'));
  m.paintFront(-3, 18.2, 's', 6, 2);
  m.sym(() => m.paintFront(1.2, 18.5, 'k', 1, 1));
  // Light, quick steps, headband tail fluttering.
  m.idle = (t) => pose(walk(t * 2, { leg: 0.55, lift: 1.6, arm: 0.6, bob: 0.9 }), { tail: { rz: 0.4 * sn(t, 3), rx: 0.2 * sn(t, 2) } });
  // Draws the katana from behind and cuts across.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return {
      katana: { dy: -9 * h, dz: 2 * h, rx: -1.3 * h + 0.4 * w },
      'arm.R': { rx: -1.3 * h + 0.5 * w },
      'arm.L': { rx: 0.4 * h },
      tail: { rz: 0.7 * h },
      '*': { dy: -3 * h, rx: 0.2 * h - 0.1 * w },
    };
  };
});

const FAMISHED = model((m) => {
  m.pair('leg', [2.1, 0, 8], () => {
    m.limb(2.1, 0, 8, 1.15, 2.1, 0, 1, 0.95, 'b'); // spindly legs
    m.ell(2.1, -0.8, 0.7, 1.2, 1.9, 0.9, 'b');
  });
  m.pair('arm', [5, 0, 15], () => {
    m.limb(4.6, 0, 15.2, 1.15, 5, 0, 9.2, 0.85, 'b');
    m.ell(5, 0, 8.4, 1.3, 1.3, 1.3, 'b');
  });
  m.part('belly', [0, -1, 9], () => m.ell(0, -1, 9, 6.4, 5.4, 5.4, 'b')); // swollen belly
  m.hull(0, 0, [[11, 3.1, 2.2], [13, 3.6, 2.3], [15.6, 3.9, 2.3], [16.6, 3.3, 2.1], [17.4, 2, 1.7]], 'b'); // ribs
  for (const z of [13, 15]) m.paintFront(-2.5, z, 'd', 5, 1);
  m.part('head', [0, 0, 17], () => m.ell(0, 0, 20, 4.6, 4.3, 4.6, 'b'));
  m.sym(() => {
    m.paintFront(1.4, 20.5, 'k', 2, 3); // hollow eyes
    m.paintFront(1.9, 21, 'y', 1, 1);
  });
  m.paintFront(-2.5, 17.2, 'k', 5, 2); // gaping mouth
  for (const x of [-1.5, 0.5]) m.paintFront(x, 18.2, 'w', 1, 1);
  // A slow, swaying shamble.
  m.idle = (t) =>
    pose(walk(t, { leg: 0.35, lift: 0.8, arm: 0.3, bob: 0.4, sway: 0.07 }), {
      belly: { sx: 1 + 0.05 * sn(t, 2), sy: 1 + 0.05 * sn(t, 2), sz: 1 + 0.05 * sn(t, 2) },
      head: { rx: 0.08 * sn(t, 2), rz: 0.1 * sn(t) },
    });
  // Grabs with both arms and lunges for a bite.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return {
      'arm.R': { rx: -1.7 * h + 0.5 * w },
      'arm.L': { rx: -1.7 * h + 0.5 * w },
      head: { dy: -3 * h, rx: 0.5 * h },
      '*': { dy: -3 * h, rx: 0.2 * h },
    };
  };
});

const GOLEM = model((m) => {
  // Boulders set one on another, worn round.
  m.pair('leg', [3.5, 0, 6], () => {
    m.rbox(1.6, -2.9, 0.8, 5.4, 2.9, 7, 1.7, 'b');
    m.rbox(1.2, -3.6, 0, 5.8, 3.1, 2.4, 1.1, 'd'); // feet
  });
  m.pair('arm', [9, 0, 16], () => {
    m.ell(8.6, 0, 15, 2.7, 3.4, 2.9, 'b'); // shoulder boulder
    m.rbox(7.5, -2.7, 6.4, 10.5, 2.7, 13.6, 1.5, 'b');
    m.ell(9, -0.2, 4.8, 2.3, 3.3, 2.6, 'd'); // fists
  });
  m.rbox(-6.8, -4.5, 9.2, 6.8, 4.5, 16.8, 3.3, 'b'); // chest
  m.rbox(-5.2, -3.7, 5.4, 5.2, 3.7, 10.8, 2.4, 'b'); // waist
  m.ell(0, 0, 9.4, 5.6, 4, 0.8, 'd'); // the joint between them
  m.part('head', [0, 0, 16], () => {
    m.rbox(-4.2, -3.8, 15.8, 4.2, 3.6, 22.2, 2.4, 'b');
    m.ell(0, -1.4, 20.9, 4.5, 3.2, 0.7, 'd'); // brow
  });
  m.part('arm.L', [-9, 0, 16], () => m.ell(-8.2, 1, 17.6, 1.5, 1.9, 0.5, 'g')); // moss on a shoulder
  m.part('head', [0, 0, 16], () => m.ell(1.4, 1.6, 22.1, 1.6, 1.5, 0.45, 'g')); // and on the head
  m.sym(() => {
    m.paintFront(0.8, 18.8, 'y', 2.4, 1); // burning eyes
    m.paintFront(1.4, 19.3, 'w', 0.6, 0.5);
    m.paintFront(8.2, 10, 'y', 0.6, 2.6); // runes down the arms
    m.paintFront(8.8, 11.2, 'y', 0.6, 0.6);
  });
  // The rune on the chest: a diamond with a white heart.
  for (const [dz, w] of [[0, 1], [0.6, 2], [1.2, 3], [1.8, 2], [2.4, 1]]) m.paintFront(-w / 2, 11 + dz, 'y', w, 0.6);
  m.paintFront(-0.5, 12.2, 'w', 1, 0.6);
  // Cracks.
  for (let i = 0; i < 4; i++) m.paintFront(3 + i * 0.5, 14.6 - i * 0.6, 'o', 0.5, 0.7);
  for (let i = 0; i < 3; i++) m.paintFront(-4.6 + i * 0.5, 7 + i * 0.6, 'o', 0.5, 0.7);
  // A ponderous tread.
  m.idle = (t) => pose(walk(t, { leg: 0.3, lift: 0.9, arm: 0.25, bob: 0.9 }), { head: { rz: 0.05 * sn(t) } });
  // Both fists up, then a ground-shaking pound.
  m.attack = (t) => {
    const up = ramp(t, 0, 0.22) * (1 - ramp(t, 0.22, 0.3));
    const h = strike(t);
    return {
      'arm.R': { rx: -2.6 * up - 0.4 * h },
      'arm.L': { rx: -2.6 * up - 0.4 * h },
      head: { dy: -1 * h },
      '*': { dy: -2 * h, rx: 0.2 * h, dx: 0.7 * sn(t, 8) * h },
    };
  };
});

// The floor-20 boss: a hunched heap of dark rock with lava showing through the cracks, drawn larger
// than a tile (see Renderer). Its colour is cooled to grey while ice holds it.
const LAVA_GOLEM = model((m) => {
  m.pair('leg', [4, 0, 6], () => {
    m.rbox(1.8, -3.4, 0.6, 6.4, 3.4, 7, 2, 'b');
    m.rbox(1.5, -4, 0, 6.7, 3.8, 1.9, 0.8, 'd'); // feet
  });
  m.pair('arm', [9.5, 0, 17], () => {
    m.ell(9.4, 0, 17.2, 3.4, 3.4, 3, 'd'); // shoulder boulder
    m.rbox(7.8, -3, 6.2, 11, 3, 16.4, 1.6, 'b');
    m.ell(9.4, -0.4, 5.4, 2.6, 3.2, 2.6, 'd'); // fists
  });
  m.rbox(-7.6, -5.6, 5.6, 7.6, 5.6, 17.8, 3.8, 'b');
  m.ell(0, 1, 17, 7, 5.6, 3.4, 'd'); // the hunch
  // Lava welling up through the flanks and the back.
  for (const side of [-1, 1]) {
    m.box(side > 0 ? 7.4 : -8.2, -2.6, 8, side > 0 ? 8.2 : -7.4, -1.6, 15.5, 'r');
    m.box(side > 0 ? 7.4 : -8.2, 1.4, 10, side > 0 ? 8.2 : -7.4, 2.4, 13, 'y');
  }
  m.box(-2.4, 5.4, 9, -1.2, 6.2, 16, 'r');
  m.box(1.8, 5.4, 11, 3, 6.2, 15, 'y');
  m.part('head', [0, -1, 17], () => {
    m.rbox(-3.7, -4.7, 15.6, 3.7, 1.8, 20.6, 2.1, 'b');
    m.rbox(-4.5, -5.2, 19.6, 4.5, 2.2, 21.4, 0.7, 'd'); // brow ridge
  });
  m.paintFront(-3, 18, 'y', 2, 1); // eyes
  m.paintFront(1, 18, 'y', 2, 1);
  m.paintFront(-1, 16.5, 'r', 2, 1); // mouth
  // Lava in the cracks of the chest and belly.
  m.paintFront(-1, 8, 'r', 2, 8);
  m.paintFront(-5, 13, 'r', 4, 1);
  m.paintFront(1, 11, 'r', 4, 1);
  m.paintFront(-4, 9, 'y', 1, 3);
  m.paintFront(3, 14, 'y', 1, 2);
  m.paintFront(-1, 11, 'y', 2, 2);
  // A slow, heavy tread.
  m.idle = (t) => pose(walk(t, { leg: 0.25, lift: 0.7, arm: 0.2, bob: 0.7 }), { head: { rz: 0.04 * sn(t) } });
  // Both fists raised high, then brought down on the ground.
  m.attack = (t) => {
    const up = ramp(t, 0, 0.3) * (1 - ramp(t, 0.3, 0.38));
    const h = strike(t);
    return {
      'arm.R': { rx: -2.8 * up - 0.5 * h },
      'arm.L': { rx: -2.8 * up - 0.5 * h },
      head: { dy: -1.2 * h },
      '*': { dy: -2.4 * h, rx: 0.25 * h, dx: 0.8 * sn(t, 8) * h },
    };
  };
});

// The floor-40 boss: a tall hooded shadow with a hole of nothing where its heart should be, shards of the
// dark hanging over its head, long sleeves ending in claws. It drifts rather than walks.
const VOID_SHADE = model((m) => {
  robe(m, 16, 7.6, 'b'); // frayed into nothing at the hem
  m.box(-12, -12, 0, 12, 12, 1.6, '.');
  for (let a = 0; a < 8; a++) m.ell(Math.cos((a * Math.PI) / 4) * 6.4, Math.sin((a * Math.PI) / 4) * 6.4, 1.8, 1.4, 1.4, 1.8, '.');
  m.ell(0, 0, 13, 5.6, 4.6, 5, 'b'); // shoulders
  m.ell(0, -3.6, 11, 2, 1.4, 2.2, 'k'); // the void in its chest
  m.paintFront(-0.5, 11, 'l', 1, 1);
  m.pair('arm', [6, -0.5, 15], () => {
    m.cone(7, -0.5, 7.5, 15.5, 2.6, 'd'); // a hanging sleeve
    for (const dx of [-1, 0, 1]) m.box(7 + dx * 0.9 - 0.3, -1.4, 5.6, 7 + dx * 0.9 + 0.3, -0.8, 8, 'w'); // claws
  });
  m.part('head', [0, 0.5, 17], () => {
    m.ell(0, 0.8, 19, 4.6, 4.4, 4.6, 'd'); // hood
    m.ell(0, -1.6, 18.6, 3, 2, 3, 'k'); // nothing inside but the eyes
    m.sym(() => m.paintFront(1, 18.8, 'l', 2, 1));
  });
  // Shards of the dark hanging above it.
  for (const [x, z] of [[-5, 24], [0, 25.5], [5, 24]] as Array<[number, number]>) {
    m.part('shards', [0, 0, 24], () => m.box(x - 0.7, -0.7, z - 1.6, x + 0.7, 0.7, z + 1.6, 'l'));
  }
  m.idle = (t) => ({
    'arm.R': { ry: 0.3 * sn(t), rx: 0.15 * sn(t, 1, 0.3) },
    'arm.L': { ry: -0.3 * sn(t), rx: 0.15 * sn(t, 1, 0.8) },
    head: { rz: 0.08 * sn(t) },
    shards: { rz: t * TAU, dz: 0.6 * sn(t, 2) },
    '*': { dz: 1.4 + 1.2 * sn(t, 1, 0.3), sx: 1 + 0.04 * sn(t, 3) },
  });
  // The sleeves sweep forward together and it stretches toward the target.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return {
      'arm.R': { rx: 1.2 * w - 2 * h, ry: -0.4 * h },
      'arm.L': { rx: 1.2 * w - 2 * h, ry: 0.4 * h },
      head: { dy: -1.5 * h },
      '*': { dy: -6 * h, sy: 1 + 0.3 * h, sz: 1 + 0.08 * w, dz: 1.4 },
    };
  };
});

// The floor-60 boss: a great sea serpent reared up out of its coils, fins along its neck, fangs bared.
const SEA_SERPENT = model((m) => {
  // Coils on the ground.
  m.ell(0, 3, 3, 9.5, 7.5, 3.2, 'b');
  m.ell(0, 3, 3, 5.5, 4, 3.6, '.');
  m.ell(-5, 6, 6, 5, 4, 2.6, 'b');
  m.ell(0, 3, 1.4, 9, 7, 1.4, 'l'); // pale belly scales
  m.part('neck', [0, 0, 6], () => {
    m.ell(1.5, -1, 9, 3.6, 3.4, 4, 'b');
    m.ell(0.5, -2.2, 14, 3, 3, 3.6, 'b');
    m.ell(0, -3.4, 17.5, 2.6, 2.6, 2.8, 'b');
    m.ell(0, -3.8, 12.5, 2.2, 1.6, 5.5, 'l'); // throat
    for (let z = 9; z <= 19; z += 2.5) m.box(-0.4, 0.6, z, 0.4, 3.8, z + 2, 'd'); // the fin down its neck
  });
  m.part('head', [0, -4, 19], () => {
    m.ell(0, -5, 20.2, 3.4, 4.4, 2.6, 'b');
    m.ell(0, -8.6, 19.6, 2.2, 2.4, 1.6, 'b'); // snout
    m.box(-1.8, -10, 17.6, 1.8, -6, 18.6, 'd'); // lower jaw
    m.sym(() => {
      m.cone(2.6, -3, 21.6, 25, 0.9, 'd'); // horns, swept back
      m.box(1, -9.8, 18.4, 1.6, -9.2, 19.4, 'w'); // fangs
      m.ell(2.6, -6.2, 21.2, 0.9, 0.9, 0.8, 'y'); // eyes
    });
  });
  m.pair('fin', [5, -1, 11], () => m.ell(7, -1, 10.8, 2.6, 0.6, 3.2, 'l'));
  m.idle = (t) => ({
    neck: { rz: 0.12 * sn(t), dx: 0.8 * sn(t) },
    head: { rz: 0.18 * sn(t, 1, 0.25), dx: 1.2 * sn(t, 1, 0.25), rx: 0.08 * sn(t, 2) },
    'fin.R': { ry: 0.3 * sn(t, 2) },
    'fin.L': { ry: -0.3 * sn(t, 2) },
    '*': { dz: 0.4 * sn(t, 2) },
  });
  // Rears back, then strikes down with the jaws open.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return {
      neck: { rx: -0.3 * w + 0.5 * h, dy: -2 * h },
      head: { dy: 3 * w - 6 * h, dz: 2 * w - 5 * h, rx: -0.3 * w + 0.5 * h },
    };
  };
});

// The floor-80 boss: a lean, hunched bird of prey of the storm -- huge ragged wings raised high, its head thrust
// forward under a scowling brow with red eyes, a great hooked beak, a crest of spikes swept back, heavy thighs
// over steel legs and hooked talons, and yellow streaks of lightning along its wings.
const THUNDER_ROC = model((m) => {
  m.ell(0, 0.4, 12.5, 2.9, 3.8, 4.4, 'b'); // body, lean
  m.ell(0, -1.6, 13.2, 2.2, 1.8, 3.4, 'd'); // breast, dark
  m.sym(() => m.ell(2.3, 0.2, 15.6, 1.7, 2, 1.7, 'o')); // shoulders, hunched up
  m.ell(0, -1.8, 16.8, 1.5, 1.6, 2.2, 'b'); // neck, thrust forward
  m.box(-1.2, 4, 9.4, 1.2, 7, 10.4, 'o'); // tail, long and forked
  m.sym(() => m.box(0.3, 7, 8.4, 1.3, 10.8, 9.4, 'o'));
  m.pair('leg', [1.7, 0, 8.6], () => {
    m.ell(1.7, 0, 8.6, 1.3, 1.4, 1.7, 'o'); // feathered thigh
    m.box(1.3, -0.4, 1.2, 2.1, 0.4, 7.4, 't');
    for (const dy of [-1.8, -0.2]) m.box(1.1, dy - 1.4, 0, 2.3, dy + 0.2, 1.2, 't'); // talons
    m.box(1.3, 0.4, 0, 2.1, 1.8, 1, 't');
    for (const dy of [-1.8, -0.2]) m.box(1.3, dy - 2, 0, 2.1, dy - 1.4, 1.6, 'k'); // their hooked black tips
  });
  m.pair('wing', [2.8, 0.4, 14.5], () => {
    // (the feathers rising outward, the trailing edge ragged, narrowing to the tip)
    for (let i = 0; i < 11; i++) m.box(2.4 + i, -0.3 - 0.2 * i, 10.2 + 1.05 * i - (i % 2 ? 1.6 : 0), 3.4 + i, 0.9 + 0.1 * i, 16.6 + 0.8 * i, i % 3 === 2 ? 'b' : i % 2 ? 'o' : 'd');
    // the long flight feathers at the tip, splayed like fingers
    for (const [z, len] of [[24, 3], [22.4, 3.4], [20.8, 2.8]] as Array<[number, number]>) m.box(13, -2.6, z, 13 + len, -1.6, z + 0.9, 'o');
    // lightning zigzagging along the wing's face
    for (let i = 1; i < 10; i++) m.box(2.4 + i, -0.8 - 0.2 * i, 13.4 + 0.9 * i + (i % 2 ? 1 : 0), 3.4 + i, -0.3 - 0.2 * i, 14.2 + 0.9 * i + (i % 2 ? 1 : 0), 'y');
  });
  m.part('head', [0, -2.4, 18.5], () => {
    m.ell(0, -2.8, 19.6, 2.1, 2.8, 1.9, 'b');
    m.sym(() => m.box(0.7, -5, 20.3, 2.4, -3, 21.3, 'o')); // the scowling brow
    m.sym(() => m.ell(1.6, -4.4, 19.8, 0.7, 0.5, 0.6, 'r')); // red eyes under it
    m.box(-0.8, -6.6, 19, 0.8, -4.4, 20.8, 'y'); // beak, great and hooked
    m.box(-0.6, -7.8, 18, 0.6, -6.4, 20.2, 'y');
    m.box(-0.4, -8.2, 17.2, 0.4, -7.4, 18.4, 'y');
    // the crest: spikes swept back and splayed out like horns
    m.rod(0, -1.8, 21, 0, 2.6, 24.2, 0.45, 'y');
    m.sym(() => {
      m.rod(0.9, -2.6, 20.8, 2.8, 0.8, 24.4, 0.45, 'y');
      m.rod(1.4, -1.2, 20.4, 3.4, 2.6, 22.2, 0.4, 'y');
    });
  });
  m.idle = (t) => ({
    'wing.R': { ry: 0.5 * sn(t, 2) },
    'wing.L': { ry: -0.5 * sn(t, 2) },
    'leg.R': { dz: 0.4 * Math.max(0, sn(t)) },
    'leg.L': { dz: 0.4 * Math.max(0, -sn(t)) },
    head: { rz: 0.15 * sn(t, 0.5), rx: 0.05 * sn(t, 2) },
    '*': { dz: 0.8 + 0.8 * sn(t, 2, 0.25) },
  });
  // Wings flung up, then a dive with the talons out.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return {
      'wing.R': { ry: 0.9 * w - 1.2 * h },
      'wing.L': { ry: -0.9 * w + 1.2 * h },
      'leg.R': { rx: -0.9 * h },
      'leg.L': { rx: -0.9 * h },
      head: { dy: -1.5 * h, rx: 0.4 * h },
      '*': { dy: -6 * h, dz: 2 * w - 1 * h, rx: 0.3 * h },
    };
  };
});

// The floor-100 boss: a king in black plate with a gold crown and a cape the colour of old blood, a
// great sword in his right hand.
const END_KING = model((m) => {
  m.pair('leg', [2.8, 0, 7], () => {
    m.limb(2.8, 0, 7.4, 2, 2.8, 0, 2.4, 1.7, 'k');
    m.ell(2.8, -0.5, 1.1, 2, 2.8, 1.45, 'k'); // sabatons
    m.tint(0.6, -3, 4.4, 5, -0.4, 5.3, 'y'); // knee trim
  });
  m.hull(0, 0, [[6.8, 4.3, 3.1], [9, 4, 3], [12.4, 5.1, 3.4], [14.8, 5.7, 3.5], [16, 4.8, 3.1], [16.9, 2.8, 2.2]], 'k'); // breastplate
  m.hull(0, 0, [[7, 4.6, 3.4], [8.2, 4.45, 3.35]], 'y'); // belt
  m.paintFront(-1, 12, 'y', 2, 3); // a gold sigil
  m.rbox(-6.4, 3.2, 1.2, 6.4, 4.9, 16, 0.85, 'b'); // the cape behind
  m.rbox(-7, 2.4, 15, 7, 4.5, 16.9, 0.8, 'b');
  m.pair('arm', [6.6, 0, 15], () => {
    m.ell(6.6, 0, 15.6, 2.8, 2.8, 2.2, 'k'); // pauldron
    m.limb(6.6, 0, 15, 1.6, 6.7, 0, 9, 1.3, 'k');
    m.ell(6.6, 0, 14.4, 2.95, 2.95, 0.5, 'y');
    m.ell(6.7, -0.2, 8.2, 1.5, 1.5, 1.5, 'k'); // gauntlet
  });
  m.part('sword', [6.7, -0.4, 8.4], () => {
    m.box(6.2, -1.2, 6.6, 7.2, 0.4, 9.6, 'n'); // grip
    m.box(5, -2.4, 9.4, 8.4, 1.6, 10.2, 'y'); // crossguard
    m.box(6.1, -1.8, 10.2, 7.3, 1, 24, 't'); // blade
  });
  m.part('head', [0, 0, 16.5], () => {
    m.rbox(-3.4, -3.2, 16.2, 3.4, 3, 21.8, 2.2, 'k'); // helm
    m.paintFront(-2, 19, 'r', 4, 1); // a red glow through the visor
    for (const x of [-3, -1, 1, 3]) m.box(x - 0.5, -2.6, 21.6, x + 0.5, 2.4, 23.4, 'y'); // crown points
    m.box(-3.4, -3.2, 21.2, 3.4, 3, 22, 'y');
  });
  m.idle = (t) => ({
    'arm.R': { rx: 0.06 * sn(t) },
    sword: { rx: 0.06 * sn(t) },
    'arm.L': { rx: -0.1 * sn(t) },
    head: { rz: 0.04 * sn(t, 0.5) },
    '*': { dz: 0.3 * Math.abs(sn(t)) },
  });
  // The great sword raised overhead and brought down.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    const swing = -2.6 * w + 3.2 * h;
    return {
      'arm.R': { rx: swing },
      sword: { rx: swing },
      'arm.L': { rx: -1.4 * w + 1.4 * h },
      head: { dy: -1 * h },
      '*': { dy: -3 * h, rx: 0.2 * h },
    };
  };
});

// The floor-120 boss: a knight in black plate with no head -- a flame of ghost-light burns over the iron collar of the
// neck -- in a tattered cape ('b'), a long sword of black iron in the right hand.
const BLACK_KNIGHT = model((m) => {
  m.pair('leg', [2.8, 0, 7], () => {
    m.limb(2.8, 0, 7.4, 2.1, 2.8, 0, 2.4, 1.8, 'k');
    m.ell(2.8, -0.5, 1.1, 2.1, 2.9, 1.5, 'k'); // sabatons
    m.tint(0.6, -3, 4.4, 5, -0.4, 5.3, 'i'); // knee plates
  });
  m.hull(0, 0, [[6.8, 4.5, 3.2], [9, 4.1, 3.1], [12.4, 5.3, 3.5], [14.8, 5.9, 3.6], [16, 5, 3.2], [17, 3, 2.3]], 'k'); // breastplate
  m.hull(0, 0, [[7, 4.8, 3.5], [8.2, 4.65, 3.45]], 'i'); // belt
  m.paintFront(-1, 11.4, 'l', 2, 3); // a cold sigil
  m.rbox(-6.4, 3.2, 1.6, 6.4, 4.9, 16, 0.85, 'b'); // the cape behind, torn at the hem
  m.rbox(-7, 2.4, 15, 7, 4.5, 16.9, 0.8, 'b');
  for (const [x, len] of [[-5, 2.6], [-2, 1.4], [1.2, 2.4], [4.2, 1.6]] as Array<[number, number]>) m.box(x, 3.4, 1.6 - len, x + 1.6, 4.6, 1.8, 'd');
  m.pair('arm', [6.6, 0, 15], () => {
    m.ell(6.6, 0, 15.6, 2.8, 2.8, 2.2, 'k'); // pauldron
    m.limb(6.6, 0, 15, 1.6, 6.7, 0, 9, 1.3, 'k');
    m.ell(6.6, 0, 14.4, 2.95, 2.95, 0.5, 'i');
    m.ell(6.7, -0.2, 8.2, 1.5, 1.5, 1.5, 'k'); // gauntlet
  });
  m.part('sword', [6.7, -0.4, 8.4], () => {
    m.box(6.2, -1.2, 6.6, 7.2, 0.4, 9.6, 'n'); // grip
    m.box(5, -2.2, 9.4, 8.4, 1.4, 10.2, 'i'); // crossguard
    m.box(6.1, -1.8, 10.2, 7.3, 1, 24, 'i'); // blade, black iron
    m.box(6.55, -1.9, 10.6, 6.85, 1.1, 23, 'l'); // a thread of cold light down its edge
  });
  m.cyl(0, 0, 16.4, 18.4, 2.7, 'i'); // the iron collar, with nothing above it
  m.part('flame', [0, 0, 18.4], () => {
    m.ell(0, 0, 19.2, 2.2, 2.2, 1.8, 'l');
    m.ell(0, 0, 21, 1.6, 1.6, 2.4, 'w');
    m.ell(0, 0, 23, 0.9, 0.9, 1.8, 'l');
  });
  m.idle = (t) => ({
    'arm.R': { rx: 0.06 * sn(t) },
    sword: { rx: 0.06 * sn(t) },
    'arm.L': { rx: -0.1 * sn(t) },
    flame: { dz: 0.4 * sn(t, 2), sx: 1 + 0.15 * sn(t, 3), sz: 1 + 0.2 * sn(t, 3, 0.4) },
    '*': { dz: 0.3 * Math.abs(sn(t)) },
  });
  // The sword raised and brought down in a long, low cut.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    const swing = -2.4 * w + 3 * h;
    return {
      'arm.R': { rx: swing },
      sword: { rx: swing },
      'arm.L': { rx: -1.2 * w + 1.2 * h },
      flame: { dy: -1.5 * h, sz: 1 + 0.5 * h },
      '*': { dy: -3 * h, rx: 0.2 * h },
    };
  };
});

// The black knight's head: a great helm hanging in the air, a ghost-flame in the visor and trailing behind it.
const KNIGHT_HEAD = model((m) => {
  m.part('helm', [0, 0, 12], () => {
    m.rbox(-3.6, -3.4, 9, 3.6, 3.2, 15.6, 2.4, 'b'); // the helm
    m.paintFront(-2.6, 12.2, 'k', 5.2, 1.1); // the visor slit
    m.paintFront(-2, 12.4, 'w', 1.4, 0.7);
    m.paintFront(0.6, 12.4, 'w', 1.4, 0.7);
    m.box(-0.5, -3.6, 9.6, 0.5, -3, 15, 'd'); // the ridge
    m.rbox(-3.6, -3.4, 9, 3.6, 3.2, 9.8, 0.4, 'd'); // the rim at the neck
    m.ell(0, 3.4, 13.4, 1.6, 1.8, 2.2, 'l'); // flames streaming behind
    m.ell(0, 5.4, 12.4, 1.2, 1.6, 1.6, 'w');
    m.ell(0, 7, 11.6, 0.8, 1.2, 1, 'l');
  });
  m.idle = (t) => ({ helm: { dz: 1.2 * sn(t, 1), rz: 0.2 * sn(t, 1, 0.25) }, '*': { dz: 2 } });
  m.attack = (t) => ({ helm: { dy: -3 * strike(t), rx: 0.4 * strike(t) }, '*': { dz: 2 } });
});

// The floor-140 boss: an engine of the old makers, a squat body of plate ('b') with a red eye in its chest, great
// cannon-arms, and vents on its back that glow when it runs hot.
const MACHINA = model((m) => {
  m.pair('leg', [3.6, 0, 7.4], () => {
    m.limb(3.6, 0, 8, 2.7, 3.6, 0, 2.6, 2.3, 'i');
    m.box(1.2, -3.6, 0, 6, 3, 1.8, 'k'); // foot plate
    m.box(2.6, -3, 4.6, 4.6, -2.2, 5.6, 'y'); // a hazard stripe
  });
  m.rbox(-6.6, -4.6, 7, 6.6, 4.6, 18.4, 1.2, 'b'); // the torso
  m.rbox(-5, -5, 9.4, 5, -3.6, 16.6, 0.6, 'd'); // the chest plate
  m.ell(0, -4.6, 13, 2.2, 1.2, 2.2, 'r'); // the core, an eye
  m.ell(0, -5.1, 13, 0.9, 0.5, 0.9, 'w');
  for (const z of [9.4, 11.2, 13, 14.8]) m.box(-4, 4.5, z, 4, 5.3, z + 0.9, z % 3 > 1 ? 'y' : 'k'); // the vents on its back
  m.pair('arm', [8, 0, 17], () => {
    m.ell(8, 0, 17.4, 3.2, 3.2, 2.8, 'i'); // shoulder
    m.limb(8.2, 0, 16.6, 2.1, 8.4, -1, 9.6, 1.9, 'd');
    m.rbox(6.8, -3.2, 6.2, 10, 1, 10.2, 0.7, 'k'); // the cannon
    m.box(7.6, -6, 7.4, 9.2, -3.2, 9, 'i'); // its barrel
    m.box(8, -6.4, 7.8, 8.8, -5.6, 8.6, 'r'); // a muzzle glow
  });
  m.part('head', [0, 0, 18.4], () => {
    m.rbox(-3.2, -3.2, 18.4, 3.2, 3, 22.6, 1.2, 'i');
    m.paintFront(-2.4, 20, 'r', 4.8, 1.2); // a red slit of a face
    m.rod(1.8, 0, 22, 2.6, 1, 26.2, 0.45, 'k'); // antennae
    m.rod(-1.8, 0, 22, -2.6, 1, 25.2, 0.45, 'k');
  });
  m.idle = (t) => ({
    'arm.R': { rx: 0.06 * sn(t) },
    'arm.L': { rx: -0.06 * sn(t) },
    head: { rz: 0.12 * sn(t, 0.5) },
    '*': { dz: 0.25 * Math.abs(sn(t)) },
  });
  // Both cannons swung up and fired together.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return {
      'arm.R': { rx: -1.1 * w - 0.3 * h },
      'arm.L': { rx: -1.1 * w - 0.3 * h },
      head: { dy: -1 * h },
      '*': { dy: -2 * h, rx: 0.12 * h },
    };
  };
});

// The floor-160 boss: an old dragon on all fours, red scales over a pale belly ('l'), a long neck, horns, great
// wings folded up and a heavy tail.
const ELDER_DRAGON = model((m) => {
  m.ell(0, 1, 9.4, 5.4, 7.6, 4.6, 'b'); // the body
  m.ell(0, -1.4, 8.4, 3.8, 4.4, 2.8, 'l'); // the pale belly
  for (let i = 0; i < 6; i++) m.box(-0.5, -4 + i * 2, 13.4 + 0.5 * (i % 2) - Math.abs(i - 2.5) * 0.3, 0.5, -3 + i * 2, 15 + 0.5 * (i % 2) - Math.abs(i - 2.5) * 0.3, 'd'); // spines along the back
  m.pair('leg', [3.8, -3.4, 7], () => {
    m.limb(3.8, -3.4, 8, 2.2, 4.4, -4.2, 1.6, 1.7, 'd'); // the forelegs
    for (const dx of [-1, 0, 1]) m.box(4.2 + dx * 0.9, -6.2, 0, 4.6 + dx * 0.9, -4, 1.1, 't'); // claws
  });
  m.pair('hind', [4, 4.2, 7], () => {
    m.ell(4, 4.2, 7.4, 2.8, 3, 3.4, 'b'); // the haunch
    m.limb(4, 4.2, 6, 1.8, 4.2, 3.2, 1.6, 1.6, 'd');
    for (const dx of [-1, 0, 1]) m.box(4 + dx * 0.9, 1.4, 0, 4.4 + dx * 0.9, 3.4, 1.1, 't');
  });
  m.part('tail', [0, 7, 9], () => {
    m.ell(0, 8.6, 8.6, 2.6, 3.2, 2.4, 'b');
    m.ell(0, 11, 8, 1.8, 2.6, 1.6, 'b');
    m.ell(0, 13, 7.6, 1, 2, 0.9, 'd');
  });
  m.pair('wing', [3.6, 1, 14], () => {
    m.rod(3.6, 1, 14, 9.6, 2, 20.6, 0.7, 'd'); // the arm of the wing, folded up
    m.rod(9.6, 2, 20.6, 12.4, 4, 16, 0.55, 'd');
    for (let i = 0; i < 4; i++) m.box(4 + i * 2.2, 1.2 + i * 0.6, 13 + i * 1.2, 5 + i * 2.2, 2 + i * 0.6, 19 - i * 0.6, 'o'); // the membrane
  });
  m.part('head', [0, -5, 14], () => {
    m.ell(0, -5.4, 14.6, 2.1, 3, 2.1, 'b'); // the neck, reared up
    m.ell(0, -8, 16.4, 2.7, 3.6, 2.3, 'b'); // the skull
    m.ell(0, -10.6, 15.4, 1.9, 2.6, 1.3, 'l'); // the snout
    m.box(-1.4, -12, 14.6, 1.4, -9.6, 15.2, 'w'); // teeth
    m.sym(() => {
      m.ell(1.8, -8.8, 17.4, 0.7, 0.6, 0.7, 'y'); // yellow eyes
      m.rod(1.2, -6.8, 17.6, 3, -3, 21, 0.7, 'i'); // horns swept back
    });
  });
  m.idle = (t) => ({
    'wing.R': { ry: 0.1 * sn(t, 1) },
    'wing.L': { ry: -0.1 * sn(t, 1) },
    head: { rz: 0.12 * sn(t, 0.5), rx: 0.05 * sn(t, 1) },
    tail: { rz: 0.2 * sn(t, 1, 0.3) },
    '*': { dz: 0.4 * Math.abs(sn(t)) },
  });
  // The head thrown back and brought down in a bite.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return {
      head: { rx: -0.5 * w + 0.5 * h, dy: -3 * h },
      'wing.R': { ry: 0.4 * w },
      'wing.L': { ry: -0.4 * w },
      '*': { dy: -2 * h, rx: 0.1 * h },
    };
  };
});

// The floor-180 boss: a keeper of time in the shape of a great hourglass, floating -- brass caps and three posts, a bulb
// of glass ('l') above and below with sand ('y') running through the waist, a face in the upper bulb and two gloved hands
// floating at its sides.
const HOURGLASS = model((m) => {
  m.cyl(0, 0, 1, 2.4, 6.4, 'n'); // the lower cap
  for (const [x, y] of [[-4.2, -3.6], [4.2, -3.6], [0, 4.8]] as Array<[number, number]>) m.rod(x, y, 2.4, x, y, 19.6, 0.65, 'y'); // the posts
  m.ell(0, 0, 6.4, 5.2, 5.2, 4.6, 'l'); // the lower bulb
  m.ell(0, 0, 5.4, 4.2, 4.2, 3, 'y'); // its sand
  m.cyl(0, 0, 9.6, 12.4, 1.3, 'k'); // the waist
  m.rod(0, 0, 8.8, 0, 0, 12.8, 0.35, 'y'); // sand running through
  m.part('upper', [0, 0, 16], () => {
    m.ell(0, 0, 15.6, 5.2, 5.2, 4.6, 'l'); // the upper bulb
    m.ell(0, 0, 17.4, 4, 4, 2.2, 'y'); // sand above
    m.paintFront(-2.6, 15.8, 'k', 2, 1.4); // the face
    m.paintFront(0.6, 15.8, 'k', 2, 1.4);
    m.paintFront(-2.2, 16.2, 'w', 0.8, 0.6);
    m.paintFront(1, 16.2, 'w', 0.8, 0.6);
    m.paintFront(-1.4, 13.4, 'k', 2.8, 0.7); // a mouth
  });
  m.cyl(0, 0, 19.6, 21, 6.2, 'n'); // the upper cap
  m.pair('arm', [8.6, -1.4, 13], () => m.ell(8.6, -1.4, 13, 1.7, 1.7, 1.8, 'w')); // gloved hands, floating
  m.idle = (t) => ({
    upper: { rz: 0.06 * sn(t, 0.5) },
    'arm.R': { dz: 0.8 * sn(t, 1) },
    'arm.L': { dz: -0.8 * sn(t, 1) },
    '*': { dz: 1.2 + 0.8 * sn(t, 1, 0.25) },
  });
  // Tipped forward, pouring.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { upper: { rx: 0.4 * h - 0.2 * w }, '*': { dy: -2.5 * h, rx: 0.25 * h } };
  };
});

// The floor-200 boss: the dungeon risen as a hulking king of stone ('b'), in rough blocks, runes glowing through its chest,
// an iron crown, two huge fists -- and a great many smaller stone hands reaching out of its back.
const DUNGEON_LORD = model((m) => {
  m.pair('leg', [3.8, 0, 7], () => {
    m.rbox(1.6, -2.6, 0, 6, 2.8, 7.6, 0.9, 'd'); // a column of a leg
    m.box(1.2, -3.2, 0, 6.4, 3.2, 1.6, 'o');
  });
  m.rbox(-6.8, -4.4, 6.6, 6.8, 4.4, 17.6, 1.1, 'b'); // the body, a block of stone
  m.rbox(-5.4, -4.9, 8, 5.4, -3.6, 15.4, 0.6, 'd'); // a breastplate of slabs
  for (const [x, z] of [[-3, 9.4], [0.6, 11.4], [-1.6, 13.6]] as Array<[number, number]>) m.box(x, -5.3, z, x + 1.2, -4.7, z + 2.4, 'y'); // runes glowing through it
  m.paintFront(-4.8, 14.4, 'l', 9.6, 0.6); // a seam of lighter stone
  m.pair('arm', [8.4, 0, 16.4], () => {
    m.rbox(7.4, -2.4, 14.6, 10.4, 2.6, 18.4, 1, 'd'); // shoulder block
    m.limb(8.8, 0, 15.6, 2.3, 9, -1, 8, 2.1, 'b');
    m.rbox(7.2, -3.4, 5.6, 11, 1.4, 9.8, 1, 'd'); // the fist
  });
  m.pair('hand', [3.6, 4.8, 13], () => {
    m.limb(3.6, 4.8, 12.6, 1.1, 5.4, 7, 17.4, 0.9, 'd'); // smaller hands out of its back
    m.ell(5.6, 7.4, 18, 1.5, 1.4, 1.6, 'b');
  });
  m.part('head', [0, 0, 17.6], () => {
    m.rbox(-3.6, -3.4, 17.6, 3.6, 3.2, 22.6, 1.4, 'b'); // the head, a block
    m.sym(() => m.paintFront(1, 20.4, 'y', 1.8, 1.2)); // eyes
    m.paintFront(-2, 18.4, 'k', 4, 0.7);
    for (const x of [-3, -1.5, 0, 1.5, 3]) m.box(x - 0.45, -2.4, 22.4, x + 0.45, 2.2, 24.6 + (Math.abs(x) < 2 ? 1 : 0), 'i'); // the iron crown
  });
  m.idle = (t) => ({
    'arm.R': { rx: 0.05 * sn(t) },
    'arm.L': { rx: -0.05 * sn(t) },
    'hand.R': { ry: 0.25 * sn(t, 1) },
    'hand.L': { ry: -0.25 * sn(t, 1, 0.3) },
    head: { rz: 0.06 * sn(t, 0.5) },
    '*': { dz: 0.25 * Math.abs(sn(t)) },
  });
  // Both fists raised and brought down together.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    const swing = -2.4 * w + 3 * h;
    return {
      'arm.R': { rx: swing },
      'arm.L': { rx: swing },
      'hand.R': { ry: 0.6 * h },
      'hand.L': { ry: -0.6 * h },
      head: { dy: -1 * h },
      '*': { dy: -3 * h, rx: 0.15 * h },
    };
  };
});

// The seals round the floor-100 king's throne: a stone pillar with a cold flame floating over it.
const THRONE_WARD = model((m) => {
  m.box(-4, -4, 0, 4, 4, 2.4, 'd'); // plinth
  m.cyl(0, 0, 2.4, 13, 2.6, 'b');
  m.box(-3.4, -3.4, 13, 3.4, 3.4, 14.6, 'd');
  m.paintFront(-0.5, 6, 'l', 1, 5); // a carved rune
  m.part('flame', [0, 0, 17], () => {
    m.ell(0, 0, 17.4, 2.4, 2.4, 2.6, 'l');
    m.ell(0, 0, 19.4, 1.4, 1.4, 2, 'w');
  });
  m.idle = (t) => ({ flame: { dz: 0.6 * sn(t, 2), sx: 1 + 0.12 * sn(t, 3), sz: 1 + 0.15 * sn(t, 3, 0.4) } });
  m.attack = (t) => ({ flame: { dz: 2 * strike(t), sx: 1 + 0.4 * strike(t) } });
});

// --- the people met in the dungeon (Npc.ts) ---------------------------------------------------

// A plain human figure: legs in breeches ('d'), arms in sleeves of `sleeve`, a body of `coat`; the people below hang
// their things on it.
function personBase(m: Voxels, coat: string, sleeve = coat, stout = 0): void {
  m.pair('leg', [2.5, 0, 7], () => {
    m.limb(2.3, 0, 7.2, 2, 2.6, 0, 2.8, 1.4, 'd');
    humanBoot(m, 2.6);
  });
  m.pair('arm', [6 + stout, 0, 13.5], () => {
    m.limb(5.7 + stout, 0, 13.7, 1.85 + stout * 0.3, 6.3 + stout, 0, 8.8, 1.35 + stout * 0.25, sleeve);
    m.ell(6.3 + stout, 0, 7.5, 1.65, 1.7, 1.65, 's');
  });
  humanTrunk(m, coat, stout);
}

const personIdle = (t: number): Pose => pose(walk(t, { leg: 0.4, lift: 1, arm: 0.3, bob: 0.5 }), { head: { rz: 0.12 * sn(t, 1, 0.3) } });

// A thrust or swing of what the right hand holds.
const personStrike = (t: number): Pose => {
  const w = windUp(t);
  const h = strike(t);
  return {
    'arm.R': { rx: -1.6 * w + 0.9 * h, dy: -1.5 * h },
    '*': { dy: -1.6 * h, rx: -0.1 * w + 0.15 * h },
  };
};

// The smith: a broad man in a leather apron with bare arms, a short beard, a hammer.
const SMITH = model((m) => {
  personBase(m, 'b', 's', 1);
  m.tint(-4.8, -6, 6.5, 4.8, -1.8, 14.4, 'n'); // apron
  m.part('head', [0, 0, 16], () => {
    m.ell(0, 0, 19.4, 5.2, 5, 5, 's');
    m.ell(0, -3.4, 16.8, 3.8, 2.2, 2.2, 'n'); // beard
    m.ell(0, 0.6, 22.4, 5, 4.8, 2.2, 'k'); // cropped hair
  });
  eyes(m, 19.6, 1.3);
  m.part('arm.R', [7, 0, 13.5], () => {
    m.rod(7.4, -1, 7, 7.4, -7, 8, 0.7, 'n');
    m.rbox(5.8, -9, 6.4, 9, -6.6, 9.6, 0.6, 't'); // the hammer's head
  });
  m.idle = (t) => pose(personIdle(t), { 'arm.R': { rx: -0.25 * Math.max(0, sn(t, 2)) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: -2.4 * w + 1.4 * h }, '*': { dy: -1.5 * h } };
  };
});

// The seer: a hooded robe of her colour with stars on it, and a crystal ball held before her.
const SEER = model((m) => {
  m.part('robe', [0, 0, 14], () => robe(m, 16, 7, 'b'));
  m.pair('arm', [5.5, 0, 13], () => {
    m.limb(5.2, 0.2, 13, 1.6, 4.8, -2.6, 9.8, 1.3, 'b');
    m.ell(4.6, -3.6, 9.4, 1.5, 1.5, 1.5, 's');
  });
  m.paintFront(-3, 6, 'y', 1, 1);
  m.paintFront(2, 9, 'y', 1, 1);
  m.part('head', [0, 0, 15], () => {
    m.ell(0, 0, 18.6, 4.6, 4.4, 4.6, 's');
    m.ell(0, 0.8, 19.6, 5.4, 5.2, 5.4, 'b'); // hood
    m.ell(0, 5, 18, 2, 3, 2.4, 'b');
  });
  m.paintFront(-3, 17.4, 's', 6, 4);
  eyes(m, 18.6, 1.2);
  m.part('orb', [0, -5.6, 10.5], () => {
    m.ell(0, -5.6, 10.5, 2.4, 2.4, 2.4, 'l');
    m.ell(-0.6, -7.2, 11.2, 0.9, 0.6, 0.9, 'w');
  });
  m.idle = (t) => ({
    orb: { dz: 0.6 * sn(t), sx: 1 + 0.12 * sn(t, 2), sy: 1 + 0.12 * sn(t, 2), sz: 1 + 0.12 * sn(t, 2) },
    robe: { rz: 0.06 * sn(t) },
    '*': { dz: 0.3 * Math.abs(sn(t)) },
  });
  m.attack = (t) => {
    const h = strike(t);
    return { orb: { dy: -3 * h, sx: 1 + h, sy: 1 + h, sz: 1 + h }, '*': { dy: -1 * h } };
  };
});

// The priest: a long robe of his pale colour with a gold stole, a tall cap, a staff with a ring at the top.
const PRIEST = model((m) => {
  m.part('robe', [0, 0, 14], () => robe(m, 16, 6.8, 'b'));
  m.paintFront(-1, 2.5, 'y', 2, 12.5); // stole
  m.pair('arm', [5.5, 0, 13.5], () => {
    m.limb(5.3, 0, 13.4, 1.6, 5.7, 0, 9, 1.35, 'b');
    m.ell(5.6, 0, 8, 1.6, 1.6, 1.6, 's');
  });
  m.part('head', [0, 0, 15], () => {
    m.ell(0, 0, 18.6, 4.8, 4.6, 4.8, 's');
    m.cone(0, 0.4, 21.6, 27, 3.6, 'b'); // cap
    m.box(-0.5, -3.8, 23, 0.5, -3.2, 25.6, 'y');
  });
  eyes(m, 18.8, 1.2);
  m.part('arm.R', [5.6, 0, 13.5], () => {
    m.rod(5.8, -1, 0, 5.8, -1, 24, 0.6, 'n');
    m.ell(5.8, -1, 25.4, 1.8, 0.6, 1.8, 'y');
  });
  m.idle = (t) => pose(walk(t, { leg: 0, lift: 0, arm: 0.12, bob: 0.3 }), { head: { rx: 0.08 * sn(t) } });
  m.attack = (t) => {
    const h = strike(t);
    return { 'arm.R': { rx: -0.6 * h }, '*': { dy: -1 * h } };
  };
});

// The gambler: a waistcoat of his colour over a white shirt, a wide black hat, a pair of dice in his hand.
const GAMBLER = model((m) => {
  personBase(m, 'w', 'w');
  m.tint(-7, -5, 8, 7, 5, 15.3, 'b'); // waistcoat
  m.tint(-1, -5, 8, 1, -1.5, 15.3, 'w');
  m.part('head', [0, 0, 16], () => {
    m.ell(0, 0, 19.4, 5, 4.8, 4.8, 's');
    m.ell(0, 0.6, 23.4, 6.6, 6.2, 0.8, 'k'); // brim
    m.ell(0, 0.6, 25, 4, 3.8, 2.2, 'k');
    m.ell(0, 0.6, 24.2, 4.25, 4.05, 0.6, 'r'); // band
  });
  m.paintFront(-2, 17, 'k', 4, 1); // a thin moustache
  eyes(m, 19.6, 1.3);
  m.part('dice', [-6.2, -2.6, 8], () => {
    m.rbox(-7.4, -3.6, 7, -5.6, -1.8, 8.8, 0.35, 'w');
    m.rbox(-6, -4, 8.4, -4.4, -2.4, 10, 0.35, 'w');
  });
  m.idle = (t) => pose(personIdle(t), { dice: { dz: 1.6 * Math.max(0, sn(t)), rz: 1.2 * sn(t) }, 'arm.L': { rx: -0.4 * Math.max(0, sn(t)) } });
  m.attack = personStrike;
});

// An adventurer: a tunic of his colour under mail at the shoulders, a big pack on his back, a sword.
const ADVENTURER = model((m) => {
  personBase(m, 'b', 'b');
  m.tint(-7, -5, 12, 7, 5, 16.2, 't'); // mail
  m.hull(0, 0, [[7, 4.15, 3.05], [8.2, 4, 2.95]], 'n'); // belt
  m.part('pack', [0, 4, 12], () => {
    m.rbox(-4, 2.8, 7, 4, 7, 15, 1.3, 'n');
    m.ell(0, 5, 16, 3.4, 2.2, 1.8, 'r'); // bedroll
  });
  m.part('head', [0, 0, 16], () => {
    m.ell(0, 0, 19.4, 5, 4.8, 4.8, 's');
    m.ell(0, 1, 22, 5.2, 4.8, 2.8, 'n'); // hair
  });
  eyes(m, 19.6, 1.3);
  m.part('arm.R', [6, 0, 13.5], () => {
    m.rod(6.4, -1, 7, 6.4, -1, 21, 0.6, 't');
    m.box(4.6, -2, 7.4, 8.2, 0, 8.2, 'y'); // crossguard
  });
  m.idle = (t) => pose(personIdle(t), { pack: { dz: 0.4 * sn(t) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: -2 * w + 1.6 * h }, '*': { dy: -2 * h, rx: 0.15 * h } };
  };
});

// The hungry traveler: a patched cloak of his colour, thin, stooped over a stick.
const TRAVELER = model((m) => {
  m.pair('leg', [2.2, 0, 7], () => {
    m.limb(2.2, 0, 7, 1.4, 2.2, 0, 1.4, 1.15, 'd');
    m.ell(2.2, -0.6, 0.9, 1.4, 2, 1.1, 'd');
  });
  m.part('body', [0, 0, 7], () => {
    m.hull(0, 0, [[6, 4.3, 2.9], [10, 3.7, 2.6], [13.2, 4.2, 2.8], [14.8, 3.2, 2.3]], 'b');
    m.ell(0, 0.4, 14.6, 4.8, 3.4, 1.6, 'b'); // hood down on the shoulders
  });
  m.paintFront(-2, 9, 'n', 2, 2); // a patch
  m.paintFront(2, 12, 'd', 1, 2);
  m.pair('arm', [5, 0, 13], () => {
    m.limb(4.9, 0, 13.2, 1.4, 5.1, 0, 8.6, 1.15, 'b');
    m.ell(5.1, 0, 7.6, 1.4, 1.4, 1.4, 's');
  });
  m.part('head', [0, 0, 15], () => {
    m.ell(0, -0.6, 18, 4.2, 4.2, 4.4, 's');
    m.ell(0, 0.6, 21, 4.4, 4, 2, 'k');
    m.ell(0, -3.6, 15.8, 2.4, 1.4, 1.4, 'k'); // stubble
  });
  eyes(m, 18.2, 1.1);
  m.part('arm.R', [5, 0, 13], () => m.rod(5.4, -3, 0, 5.4, -1.6, 15, 0.6, 'n'));
  m.idle = (t) => ({
    body: { rx: 0.18 + 0.04 * sn(t) },
    head: { rx: 0.25 + 0.05 * sn(t), dy: -1 },
    'arm.L': { rx: -0.5 },
    '*': { dz: 0.2 * Math.abs(sn(t)) },
  });
  // Striding: legs well apart and lifted, the free arm swinging, the stick planted forward at each step.
  m.walk = (t) =>
    pose(walk(t, { leg: 0.8, lift: 2, arm: 0.6, bob: 0.9, sway: 0.05 }), {
      body: { rx: 0.14 },
      head: { rx: 0.12, dy: -0.6 },
    });
  m.attack = personStrike;
});

// The rival: a dark hooded cloak of his colour over leather, a dagger in each hand.
const RIVAL = model((m) => {
  personBase(m, 'b', 'd');
  m.rbox(-5.5, 0, 5.4, 5.5, 3.9, 15.8, 1.5, 'b'); // the cloak behind
  m.hull(0, 0, [[9, 3.95, 2.9], [9.9, 4.1, 3]], 'n'); // belt
  m.part('head', [0, 0, 16], () => {
    m.ell(0, 0, 19.4, 4.8, 4.6, 4.8, 's');
    m.ell(0, 1, 20.4, 5.6, 5.4, 5.4, 'b'); // hood
  });
  m.paintFront(-3, 17.6, 's', 6, 3);
  m.paintFront(-3, 17, 'k', 6, 1); // a scarf over the mouth
  eyes(m, 19.4, 1.3, 'y');
  m.pair('arm', [6, 0, 13.5], () => m.rod(6.2, -0.8, 7, 6.2, -5, 8.6, 0.5, 't'));
  m.idle = (t) => pose(walk(t, { leg: 0.5, lift: 1.2, arm: 0.2, bob: 0.4 }), { head: { rz: 0.25 * sn(t, 1, 0.4) } });
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return { 'arm.R': { rx: -1.2 * w - 1 * h, dy: -2 * h }, 'arm.L': { rx: -1.2 * h, dy: -2 * h }, '*': { dy: -2.2 * h, rx: 0.2 * h } };
  };
});

const EARTHSHAPER = model((m) => {
  m.part('robe', [0, 0, 16], () => robe(m, 18, 7.6, 'b'));
  m.part('head', [0, 0, 16], () => {
    m.ell(0, 0, 18.4, 5.2, 5, 5, 'b'); // hood
    m.ell(0, 5, 17.4, 2.2, 3.6, 2.4, 'b'); // its point trailing behind
    m.ell(0, 8, 15.8, 1.2, 1.8, 1.2, 'b');
  });
  // A stone pauldron on the right shoulder and a satchel on the left hip.
  m.part('robe', [0, 0, 16], () => {
    m.ell(6, 0, 14.5, 3, 2.8, 2.4, 't');
    m.ell(5.2, -1, 15.6, 1.2, 1, 0.8, 'w');
    m.rbox(-8.2, -1.6, 7, -5.2, 2, 11, 0.8, 'n');
    m.rbox(-8.4, -1.8, 10.2, -5, 2.2, 11.3, 0.5, 'd');
  });
  m.paintFront(-3, 16.4, 'k', 6, 4);
  m.sym(() => m.paintFront(1, 17.6, 'y', 1, 1));
  m.part('stones', [0, 0, 12], () => {
    for (const [x, y, z, r] of [[-9, -1, 15, 2.4], [9, 0, 18, 2.2], [-8, 3, 8, 2], [8.5, -2, 9, 2.4]]) {
      m.ell(x, y, z, r, r, r, 't'); // stones orbiting it
      m.ell(x - 0.5, y - 1, z + 0.6, r * 0.5, r * 0.4, r * 0.4, 'w');
    }
  });
  // The stones orbit it.
  m.idle = (t) => ({ stones: { rz: TAU * t, dz: 0.8 * sn(t, 2) }, head: { rz: 0.06 * sn(t) }, '*': { dz: 0.6 * Math.abs(sn(t, 1, 0.25)) } });
  // The stones are hurled forward.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return {
      stones: { rz: TAU * t * 2, dy: -8 * h, dz: 2 * w },
      head: { rx: 0.2 * h },
      '*': { rx: -0.12 * w + 0.15 * h, dy: -1 * h },
    };
  };
});

// --- plant and chest --------------------------------------------------------------

const PLANT = model((m) => {
  m.cyl(0, 0, 0, 9, 2.4, 'g'); // stem
  m.pair('leaf', [3, 0, 5], () => m.ell(5, 0, 5, 3.8, 0.9, 1.6, 'g'));
  m.pair('tendril', [7.5, 0, 12], () => {
    for (let i = 0; i < 5; i++) m.ell(7.5 + 0.35 * i, 0, 12 - i * 1.9, 1.3, 1.3, 1.3, 'g');
  });
  m.part('bulb', [0, 0, 11], () => {
    m.ell(0, 0, 15.5, 6.2, 5.8, 5.8, 'b');
    m.sym(() => m.ell(2.5, 0, 21.4, 2.4, 0.9, 1.3, 'g')); // leaf crown
  });
  m.paintFront(-4, 12.8, 'k', 8, 3); // mouth
  for (let x = -3; x <= 2; x += 2) {
    m.paintFront(x, 14.8, 'w', 1, 1);
    m.paintFront(x + 1, 12.8, 'w', 1, 1);
  }
  eyes(m, 17.8, 1.8);
  // Swaying, tendrils and leaves waving.
  m.idle = (t) => ({
    bulb: { rx: 0.1 * sn(t), rz: 0.1 * sn(t, 1, 0.25) },
    'tendril.R': { ry: 0.4 * sn(t) },
    'tendril.L': { ry: -0.4 * sn(t) },
    'leaf.R': { ry: 0.15 * sn(t, 2) },
    'leaf.L': { ry: -0.15 * sn(t, 2) },
  });
  // Tendrils lash forward and the bulb bites.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    return {
      'tendril.R': { rx: -1.4 * h + 0.5 * w },
      'tendril.L': { rx: -1.4 * h + 0.5 * w },
      bulb: { dy: -4 * h, rx: -0.2 * w + 0.5 * h },
      '*': { dy: -1 * h },
    };
  };
});

const MIMIC = model((m) => {
  m.box(-8, -5, 0, 8, 5, 8, 'b'); // chest base
  m.box(-7.4, -4.4, 8, 7.4, 4.4, 12, 'k'); // gaping mouth
  m.sym(() => m.box(5, -5.2, 0, 6.6, 5.2, 8, 't')); // iron bands
  for (const x of [-6, -2, 2, 5.5]) m.box(x, -4.7, 8, x + 1.4, -3.5, 10.8, 'w'); // lower teeth
  m.box(-2, -4, 8, 2, -1, 9.2, 'r'); // tongue
  // The lid hinges at the back and carries the upper teeth.
  m.part('lid', [0, 5, 12], () => {
    m.box(-8, -5, 12, 8, 5, 17, 'b');
    m.sym(() => m.box(5, -5.2, 12, 6.6, 5.2, 17, 't'));
    for (const x of [-6, -2, 2, 5.5]) m.box(x, -4.7, 9.5, x + 1.4, -3.5, 12, 'w');
  });
  m.paintFront(-1, 4, 'y', 2, 2); // lock
  // Chomps idly.
  m.idle = (t) => ({ lid: { rx: -0.13 * (1 + sn(t)) }, '*': { dz: 0.4 * Math.abs(sn(t, 2)) } });
  // Gapes wide, then snaps shut as it lunges.
  m.attack = (t) => {
    const w = windUp(t);
    const h = strike(t);
    const open = ramp(t, 0, 0.2) * (1 - ramp(t, 0.24, 0.32));
    return { lid: { rx: -0.8 * open - 0.1 }, '*': { dy: -5 * h, dz: 1.5 * w, rx: 0.1 * h } };
  };
});


export const MODELS: Record<string, Voxels> = {
  ...NEW_MODELS,
  ...NEW_MODELS_2,
  ...NEW_MODELS_3,
  ...NEW_MODELS_4,
  ...NEW_MODELS_5,
  ...NEW_MODELS_6,
  ...NEW_MODELS_7,
  ...NEW_MODELS_8,
  ...NEW_MODELS_9,
  ...NEW_MODELS_10,
  ...NEW_MODELS_11,
  ...NEW_MODELS_12,
  ...NEW_MODELS_13,
  blob: BLOB,
  splitter: SPLITTER,
  regenslime: REGENSLIME,
  goblin: GOBLIN,
  archer: ARCHER,
  summoner: SUMMONER,
  brute: BRUTE,
  berserker: BERSERKER,
  sunderer: SUNDERER,
  toad: TOAD,
  bat: BAT,
  moth: MOTH,
  bug: BUG,
  thief: THIEF,
  bombrat: BOMBRAT,
  leaper: LEAPER,
  ghost: GHOST,
  shade: SHADE,
  wraith: WRAITH,
  mirrorspirit: MIRRORSPIRIT,
  piranha: PIRANHA,
  eel: EEL,
  mushroom: MUSHROOM,
  frostcap: FROSTCAP,
  confusecap: CONFUSECAP,
  miasma: MIASMA,
  vampire: VAMPIRE,
  beamer: BEAMER,
  illusionist: ILLUSIONIST,
  stalker: STALKER,
  famished: FAMISHED,
  golem: GOLEM,
  lavagolem: LAVA_GOLEM,
  voidshade: VOID_SHADE,
  seaserpent: SEA_SERPENT,
  thunderroc: THUNDER_ROC,
  endking: END_KING,
  blackknight: BLACK_KNIGHT,
  knighthead: KNIGHT_HEAD,
  machina: MACHINA,
  elderdragon: ELDER_DRAGON,
  hourglass: HOURGLASS,
  dungeonlord: DUNGEON_LORD,
  throneward: THRONE_WARD,
  smith: SMITH,
  seer: SEER,
  priest: PRIEST,
  gambler: GAMBLER,
  adventurer: ADVENTURER,
  traveler: TRAVELER,
  rival: RIVAL,
  earthshaper: EARTHSHAPER,
  plant: PLANT,
  mimic: MIMIC,
  ...DRAGONS, // (the last: in place of the older ones)
  ...BEASTS,
  ...BIRDS,
  ...BUGS,
  ...FISH,
  ...FIENDS,
  ...SPIRITS,
  ...BLOBS,
  ...PLANTS,
  ...THINGS3D,
  ...REST,
};
