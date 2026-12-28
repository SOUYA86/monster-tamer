import type { Guard, Voxels } from './Voxel';
import { DRAGONS } from './Dragons';

// The stances that the wild ones take up in battle, instead of standing there at ease: a fighter on guard, a beast about
// to pounce, a bird with its wings up, a slime coiled to jump. A stance is put on over a model's own idle motion (which
// goes on under it), and given up while it strikes. It is made from the parts the model has: see styleOf.

type V = [number, number, number];
export type Style =
  | 'strike' | 'claws' | 'guard' | 'proud' | 'spell' | 'low' | 'loom' // on two legs, with arms
  | 'pounce' | 'rear' | 'stomp' // on four
  | 'wings' | 'swoop' // with wings
  | 'leap' // fish
  | 'lord' // a dragon, which is made in a pose of its own
  | 'coil' | 'sway' | 'tilt' | 'face' // of one piece: about to jump, leaning with a swing, up on an edge, its upper side turned to you
  | 'none';

const FIGHT: Style[] = ['guard', 'claws', 'strike', 'spell', 'proud', 'low'];
const BEAST: Style[] = ['pounce', 'stomp', 'rear'];
const LUMP: Style[] = ['coil', 'sway'];

// Where the usual one would not suit.
const STYLES: Record<string, Style> = {
  nautilus: 'tilt', swordfish: 'sway', dolphin: 'sway', kiwi: 'sway', gecko: 'tilt', knighthead: 'tilt',
  hannya: 'sway', seaotter: 'sway', orca: 'sway', narwhal: 'wings', plesio: 'sway', walrus: 'sway', // (some in a pool of their own)
  starfish: 'claws', trumpeter: 'claws', domehead: 'claws', lobster: 'claws',
  blackknight: 'loom', 
  sumotoad: 'loom', seamonk: 'loom', wall: 'loom', troll: 'loom', berserker: 'loom', 
  flatfish: 'face', manta: 'face', crocodile: 'coil', trex: 'low', // (the giants)
  thief: 'guard', nightrat: 'guard', leaper: 'loom', bear: 'loom', panda: 'proud', snowape: 'proud', gorilla: 'lord', monkey: 'proud', lemur: 'proud', squirrel: 'proud', tanuki: 'proud', raccoon: 'proud', kangaroo: 'guard', mole: 'proud', sloth: 'none', koala: 'none', // (the beasts)
  giraffe: 'stomp', camel: 'stomp', elephant: 'stomp', mammoth: 'stomp', hippo: 'stomp', rhino: 'stomp', cow: 'pounce', stag: 'pounce', moondeer: 'lord', ram: 'stomp', boar: 'pounce', pig: 'pounce',
  moonwolf: 'pounce', skywolf: 'pounce', sabertiger: 'pounce', lion: 'stomp', dog: 'pounce', fox: 'lord', skunk: 'lord', tapir: 'lord', toad: 'lord', hedgehog: 'pounce', bombrat: 'pounce', armadillo: 'lord', anteater: 'stomp', capybara: 'lord', rabbit: 'lord',
  mantis: 'lord', scorpion: 'lord', ant: 'proud', stagbeetle: 'pounce', hercules: 'pounce', antlion: 'lord', diver: 'pounce', scarab: 'lord', trilobite: 'lord', spider: 'lord', pillbug: 'pounce', caterpillar: 'lord', weevil: 'pounce', // (the insects)
  skeleton: 'proud', headless: 'proud', tenome: 'proud', yukionna: 'proud', nurari: 'proud', voidshade: 'loom', konaki: 'proud', reaper: 'proud', wraith: 'proud', mummy: 'loom', tengu: 'proud', thunderoni: 'proud', stalker: 'low', summoner: 'proud', faceless: 'proud', vampire: 'loom', earthshaper: 'loom', werebeast: 'loom', warmonk: 'proud', minotaur: 'proud', sunderer: 'proud', lamia: 'proud', illusionist: 'proud', centaur: 'lord', cyclops: 'proud', faun: 'proud', beakdoctor: 'proud', fortune: 'proud', lizardman: 'proud', beamer: 'proud', pirate: 'proud', genie: 'proud', dungeonlord: 'proud', // (the fiends)
  mushroom: 'proud', frostcap: 'proud', miasma: 'proud', sapling: 'proud', acorn: 'proud', clover: 'proud', pinecone: 'proud', dandelion: 'proud', tulip: 'proud', carrot: 'proud', eggplant: 'proud', tomato: 'proud', strawberry: 'proud', plant: 'proud', flytrap: 'proud', cactus: 'proud', mandrake: 'proud', sunflower: 'proud', palm: 'proud', pineapple: 'proud', chili: 'proud', corn: 'proud', watermelon: 'proud', daikon: 'proud', asagao: 'proud', pumpkin: 'proud', pitcher: 'proud', stump: 'proud', willow: 'proud', thornknot: 'proud', treant: 'loom', rose: 'proud', rafflesia: 'loom', crystalflower: 'proud', mudslime: 'loom', tar: 'loom', // (what grows)
  giantskull: 'none', teddy: 'proud', imp: 'proud', scarecrow: 'proud', gnome: 'proud', clown: 'proud', shadowblade: 'proud', silverknight: 'proud', gobemperor: 'proud', sumochick: 'proud', sealord: 'proud', sandal: 'proud', snowchild: 'proud', lostone: 'proud', teruteru: 'proud', oneeye: 'proud', ghost: 'proud', cloth: 'proud', zashikiko: 'proud', doll: 'proud', kaguya: 'proud', coral: 'proud', kakinosei: 'proud', sakura: 'proud', candle: 'proud', pot: 'proud', snowman: 'proud', gears: 'proud', mailbox: 'proud', throneward: 'proud', tinrobot: 'proud', hourglass: 'proud', lighthouse: 'proud', umbrella: 'proud', magnet: 'proud', golem: 'loom', boulder: 'loom', lavagolem: 'loom', machina: 'loom', blockgolem: 'loom', // (things and small spirits)
  samurai: 'strike', endking: 'loom', mermaid: 'spell', 
};

// Things: up on an edge.
const THINGS = new Set(('dice kettle magnet top kendama toaster kokeshi piggybank scissors cuckoo snowglobe kite mailbox telephone stonelantern jackbox matryoshka mimic ' +
  'throneward book scales musicbox anvil gramophone templebell livingsword gears umbrella lighthouse orrery skycastle sandal lantern firewheel shoji mirrorspirit kodama').split(' '));

const hash = (s: string): number => {
  let h = 7;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
};

export function styleOf(name: string, m: Voxels): Style {
  if (name in DRAGONS) return 'lord';
  const own = STYLES[name];
  if (own) return own;
  const has = (n: string) => m.parts.some((p) => p.name === n || p.name === `${n}.R`);
  const h = hash(name);
  if (has('arm') || has('sleeve')) return FIGHT[h % FIGHT.length];
  if (has('wing')) return has('hind') ? 'pounce' : has('leg') || has('head') ? 'wings' : 'swoop';
  if (has('hind')) return BEAST[h % BEAST.length];
  if (has('fin')) return 'leap';
  if (THINGS.has(name)) return 'tilt';
  return LUMP[h % LUMP.length];
}

// Turning by `a` about the axis `n` (of length 1).
function about(n: V, a: number): number[] {
  const c = Math.cos(a), s = Math.sin(a), k = 1 - c;
  const [x, y, z] = n;
  return [c + x * x * k, x * y * k - z * s, x * z * k + y * s, y * x * k + z * s, c + y * y * k, y * z * k - x * s, z * x * k - y * s, z * y * k + x * s, c + z * z * k];
}
function mul(a: number[], b: number[]): number[] {
  const o: number[] = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]);
  return o;
}
const X: V = [1, 0, 0], Y: V = [0, 1, 0], Z: V = [0, 0, 1];
// From the direction d to t (by `most` at the most), times w.
function toward(d: V, t: V, most: number, w: number): number[] {
  const ld = Math.hypot(...d) || 1, lt = Math.hypot(...t);
  const u = d.map((v) => v / ld), v = t.map((q) => q / lt);
  const n: V = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const s = Math.hypot(...n);
  if (s < 1e-4) return about(X, 0);
  return about([n[0] / s, n[1] / s, n[2] / s], Math.min(most, Math.atan2(s, u[0] * v[0] + u[1] * v[1] + u[2] * v[2])) * w);
}

const HEADLIKE = /^(jaw|ear|tongue|trunk|snakes|sun|moon|frill|halo|ring|collar|antenna|hat|cap$|crown|flame|leaves|mane|eye)/;
// What is held in a hand, though it is a part of its own: the arm it goes along with.
const HELD: Record<string, 'L' | 'R'> = { sword: 'R', hammer: 'R', staff: 'R', crystal: 'R', orb: 'R', bow: 'L', string: 'L' };

// The stance of a model, `w` of the way into it (0: none). `turned` is for one that is seen from the side already (a big
// one): it is not turned any further, nor its head.
export function stanceOf(m: Voxels, style: Style, w: number, turned: boolean): Guard | null {
  if (style === 'none' || w <= 0) return null;
  const parts = m.shape();
  const all = parts.reduce((b, p) => ({ lo: b.lo.map((v, i) => Math.min(v, p.lo[i])) as V, hi: b.hi.map((v, i) => Math.max(v, p.hi[i])) as V }), { lo: [99, 99, 99] as V, hi: [-99, -99, -99] as V });
  const H = Math.max(8, all.hi[2]);
  const by = new Map(parts.map((p) => [p.name, p]));
  const joints: Guard['joints'] = new Map();
  const set = (n: string, r: number[], c?: V) => { const p = by.get(n); if (p) joints.set(n, { c: c ?? p.pivot, r }); };
  const count = (n: string) => by.get(n)?.count ?? 0;
  const limb = by.has('arm.R') ? 'arm' : 'sleeve';
  // The hand with something in it (or the right one) does the main thing; the body is turned so that the other leads.
  const armed: 'L' | 'R' = count(`${limb}.L`) > count(`${limb}.R`) * 1.12 ? 'L' : 'R';
  const s = armed === 'R' ? 1 : -1;
  let yaw = 0, twist = 0, leanX = 0, leanY = 0, sway = 0, head = 0.97, nod = 0, cock = 0.1;
  // How much taller than at rest, how much its foot spreads, and how far it is off the ground.
  let tall = 1, flare = 0, hop = 0;
  const tilt: Array<[V, number]> = [];
  let tiltAt: V = [0, 0, 0];

  const arms = (main: V, other: V, most = 1.7): void => {
    for (const side of ['R', 'L'] as const) {
      const p = by.get(`${limb}.${side}`);
      if (!p) continue;
      const k = side === 'R' ? 1 : -1;
      const t = side === armed ? main : other;
      const r = toward([p.mid[0] - p.pivot[0], p.mid[1] - p.pivot[1], p.mid[2] - p.pivot[2]], [t[0] * k, t[1], t[2]], most, w);
      set(p.name, r);
      for (const [n, at] of Object.entries(HELD)) if (at === side && by.has(n) && !(n === 'orb' && by.get(n)!.lo[2] < 20)) joints.set(n, { c: p.pivot, r });
    }
  };
  let stoop = 0;
  const legs = (wide: number, stride: number): void => {
    const p = by.get('leg.R');
    if (p) stoop = Math.max(0, p.pivot[2] - p.lo[2]) * (1 - Math.cos(wide * w) * Math.cos(stride * w)) * 0.8;
    for (const side of ['R', 'L'] as const) {
      const k = side === 'R' ? 1 : -1;
      set(`leg.${side}`, mul(about(Y, -k * wide * w), about(X, (side === armed ? 1 : -1) * stride * w)));
    }
  };
  const paws = (front: number, back: number, wide: number, lift = 0): void => {
    for (const side of ['R', 'L'] as const) {
      const k = side === 'R' ? 1 : -1;
      const raised = side === 'L' ? lift : 0;
      set(`leg.${side}`, mul(about(Y, -k * wide * w), about(X, -(front + raised) * w)));
      set(`fore.${side}`, mul(about(Y, -k * wide * w), about(X, -(front + raised) * w)));
      set(`hind.${side}`, mul(about(Y, -k * wide * 0.7 * w), about(X, (back + (side === 'L' ? 0.15 : -0.15)) * w)));
    }
  };
  const wings = (up: V, most: number): void => {
    for (const side of ['R', 'L'] as const) {
      const p = by.get(`wing.${side}`);
      if (!p) continue;
      const k = side === 'R' ? 1 : -1;
      set(p.name, toward([p.mid[0] - p.pivot[0], p.mid[1] - p.pivot[1], p.mid[2] - p.pivot[2]], turned ? [0.75 * k, 0.5, 0.95] : [up[0] * k, up[1], up[2]], most, w)); // (seen from the side: swept back)
    }
  };
  const tail = (up: number, aside: number): void => {
    for (const p of parts) if (/^tail/.test(p.name)) set(p.name, mul(about(Z, aside * w), about(X, up * w)));
  };

  switch (style) {
    // (a weapon or a fist far back over the head, the other hand thrust at you)
    case 'strike': arms([0.35, 0.3, 1], [0.55, -1, -0.15], 2.7); legs(0.4, 0.6); yaw = 0.55; twist = 0.5; leanY = 3.4; leanX = -2.2; tall = 1.06; cock = -0.16; break;
    // (both hands up and out, towering over you)
    case 'claws': arms([0.75, -0.5, 0.95], [0.95, -0.7, 0.35], 2.5); legs(0.52, 0.3); yaw = 0.25; twist = 0.35; leanY = 4.6; leanX = 1; tall = 1.1; nod = -0.08; cock = 0.2; break;
    // (low behind the leading hand, the other drawn back)
    case 'guard': arms([0.85, 0.55, 0.35], [0.5, -1, -0.05], 2.2); legs(0.45, 0.65); yaw = 0.6; twist = 0.45; leanY = 3; leanX = -2.4; break;
    // (arms flung open, the chest out)
    case 'proud': arms([1, -0.25, 0.75], [1, 0.15, -0.2], 2.3); legs(0.45, 0.25); yaw = 0.45; twist = 0.4; leanY = -1.6; leanX = 2.4; tall = 1.12; nod = 0.16; cock = 0.22; break;
    case 'spell': arms([0.3, -0.35, 1], [0.9, -0.85, 0.15], 2.6); legs(0.38, 0.5); yaw = 0.45; twist = 0.5; leanX = -2.8; leanY = 1.8; tall = 1.08; cock = -0.2; break;
    // (for the giants: arms flung wide, the whole breadth of it coming down on you)
    case 'loom': arms([1, -0.55, 0.5], [1, -0.75, 0.05], 2.4); legs(0.55, 0.3); yaw = 0.2; twist = 0.4; leanY = 4.4; leanX = 1.6; nod = -0.05; cock = 0.18; break;
    // (a dash, close to the ground)
    case 'low': arms([0.7, 0.9, 0.55], [0.4, -1, 0], 2.4); legs(0.5, 0.85); yaw = 0.65; twist = 0.5; leanY = 5.6; leanX = -2.2; tall = 0.97; nod = -0.3; break;
    // (in the middle of its leap: the forepaws reaching for you, the hind legs still pushing off)
    case 'pounce': paws(0.4, 0.7, 0.28, 0.5); yaw = 0.6; tilt.push([X, -0.36], [Y, -0.12]); tiltAt = [0, all.hi[1] * 0.7, 0]; nod = 0.1; tail(-0.7, 0.5); wings([0.8, 0.3, 0.9], 1.1); break;
    // (one forepaw high, about to come down)
    case 'stomp': paws(0.05, 0.4, 0.3, 1.35); yaw = 0.7; tilt.push([X, -0.24], [Y, 0.1]); tiltAt = [0, all.hi[1] * 0.7, 0]; nod = 0.12; tail(-0.6, -0.6); wings([0.8, 0.3, 0.9], 1.1); break;
    // (up on its hind legs)
    case 'rear': paws(0.7, 0.55, 0.3, 0.6); yaw = 0.55; tilt.push([X, -0.75]); tiltAt = [0, all.hi[1] * 0.6, 0]; nod = -0.35; tail(0.5, 0.5); wings([0.8, 0.3, 0.9], 1.1); break;
    // (a step forward, one forefoot lifted, the chest up)
    case 'lord': paws(0.12, 0.12, 0.08, 0.3); yaw = by.has('wing.R') ? 0.42 : by.has('leg.R') ? 0.7 : 0.25; twist = 0.12; tilt.push([X, by.has('hind.R') ? -0.1 : 0]); tiltAt = [0, all.hi[1] * 0.4, 0]; head = 0.88; tail(-0.05, 0.12); break;
    // (the wings thrown up and wide, the breast toward you)
    case 'wings': wings([0.85, -0.1, 0.8], 2); legs(0.4, 0.7); yaw = 0.4; twist = 0.25; leanY = 2.6; leanX = -1.8; tall = 1.08; nod = -0.05; cock = 0.18; tail(-0.5, 0.45); break;
    // (banking in a dive)
    case 'swoop': wings([0.85, 0.1, 0.75], 1); yaw = 0.45; tilt.push([Y, 0.38], [X, 0.12]); legs(0.35, 0.6); tail(-0.4, 0.5); break;
    // (out of the water, the body flung round)
    case 'leap': yaw = 0.45; twist = 0.15; tilt.push([X, -0.5], [Y, -0.3]); tail(0.2, 0.85); for (const side of ['R', 'L']) set(`fin.${side}`, about(Y, (side === 'R' ? -1 : 1) * 0.6 * w)); break;
    // (surging up and over at you like a wave)
    case 'coil': yaw = -0.12; twist = 0.75; leanY = H * 0.34; leanX = -H * 0.14; tall = 1.22; flare = 0.16; legs(0.4, 0.6); break;
    case 'sway': yaw = -0.2; twist = 0.9; sway = H * 0.17; leanX = H * 0.2; leanY = H * 0.16; tall = 1.14; flare = 0.1; legs(0.4, 0.6); break;
    case 'face': yaw = 0.15; tilt.push([X, 0.7], [Y, 0.22]); hop = 1; break;
    // (flung up on one corner)
    case 'tilt': yaw = 0.3; tilt.push([Y, -0.36], [X, 0.12]); leanX = -1; legs(0.35, 0.6); hop = 1.2; break;
  }
  // One that is long and low keeps its face up, or it would only show its back.
  const long = all.hi[1] - all.lo[1] > all.hi[2] * 1.1;
  const face = by.get('head');
  if (long && (style === 'coil' || style === 'sway')) { leanY = 0; leanX *= 0.6; yaw = 0.3; twist = 0.25; tall = 1; tilt.push([X, -0.55], [Y, 0.15]); }
  if (style === 'wings' && face && face.mid[2] < 11) leanY = 0;
  // (a giant's weight shows in it: it does not come so far off the ground)
  if (turned) { for (const t of tilt) t[1] *= t[0] === X ? 0.6 : 0.3; yaw = 0; twist *= 0.4; head = 0; cock = 0; }
  // (where the face is on the body itself, that turns less aside, or the face would)
  else if (!face) { yaw *= 0.55; twist *= 0.55; }
  yaw *= s; twist *= s; leanX *= s; sway *= s; cock *= s;

  // The head keeps looking at you, however the body is turned; what sits on it goes along.
  const hd = by.get('head');
  if (hd && !turned) {
    const r = mul(about(Z, -(yaw + twist * 0.9) * head * w), mul(about(Y, cock * w), about(X, -nod * w)));
    set('head', r);
    for (const p of parts) if (HEADLIKE.test(p.name) && !joints.has(p.name) && (p.name === 'jaw' || (p.mid[2] >= hd.pivot[2] - 1.5 && Math.abs(p.mid[1] - hd.mid[1]) < 5))) joints.set(p.name, { c: hd.pivot, r });
  }

  // In cubes (2 to a unit) from here on, by height.
  const top = H * 2;
  const curve = (z: number): number => { const u = Math.max(0, Math.min(1.3, z / top)); return u * u * (1.6 - 0.6 * u); };
  const row = (z: number) => {
    const c = curve(z);
    const a = (yaw + twist * c) * w;
    return { c: Math.cos(a), s: Math.sin(a), x: (leanX * c + sway * Math.sin(Math.max(0, Math.min(1, z / top)) * Math.PI)) * 2 * w, y: -leanY * c * 2 * w, k: 1 + flare * w * (1 - 2 * Math.max(0, Math.min(1, z / top))) };
  };
  const ROWS = 90, FIRST = 20; // (heights -20 .. 70)
  const rows = Array.from({ length: ROWS * 2 }, (_, i) => row(i / 2 - FIRST));
  const at = (z: number) => rows[Math.max(0, Math.min(rows.length - 1, Math.round((z + FIRST) * 2)))];
  const high = 1 + (tall - 1) * w;
  const T = tilt.reduce((r, [n, a]) => mul(about(n, a * w), r), about(X, 0));
  const tilts = tilt.length > 0;
  // (tilted, it stands on its lowest edge)
  let up = 0;
  const c0: V = [tiltAt[0] * 2, tiltAt[1] * 2, 0];
  if (tilts) {
    let low = 0;
    for (const p of parts) {
      for (const x of [p.lo[0], p.hi[0]]) for (const y of [p.lo[1], p.hi[1]]) {
        if (p.lo[2] > 2.5) continue;
        low = Math.min(low, T[6] * (x * 2 * 0.75 - c0[0]) + T[7] * (y * 2 * 0.75 - c0[1]) + T[8] * p.lo[2] * 2);
      }
    }
    up = /rear|pounce|stomp/.test(style) ? 0 : -low;
  }
  // (with its legs apart, it comes down until it stands on them)
  up += hop * 2 * w - stoop * 2;
  return {
    joints,
    forward: (p) => {
      let [x, y, z] = p;
      if (tilts) {
        const d = [x - c0[0], y - c0[1], z];
        x = c0[0] + T[0] * d[0] + T[1] * d[1] + T[2] * d[2];
        y = c0[1] + T[3] * d[0] + T[4] * d[1] + T[5] * d[2];
        z = T[6] * d[0] + T[7] * d[1] + T[8] * d[2];
      }
      z = z * high + up;
      const r = at(z);
      x *= r.k;
      y *= r.k;
      return [r.c * x - r.s * y + r.x, r.s * x + r.c * y + r.y, z];
    },
    back: (p) => {
      const r = at(p[2]);
      const a = p[0] - r.x, b = p[1] - r.y;
      let x = (r.c * a + r.s * b) / r.k, y = (-r.s * a + r.c * b) / r.k, z = (p[2] - up) / high;
      if (tilts) {
        const d0 = x - c0[0], d1 = y - c0[1], d2 = z;
        x = c0[0] + T[0] * d0 + T[3] * d1 + T[6] * d2;
        y = c0[1] + T[1] * d0 + T[4] * d1 + T[7] * d2;
        z = T[2] * d0 + T[5] * d1 + T[8] * d2;
      }
      p[0] = x;
      p[1] = y;
      p[2] = z;
    },
  };
}
