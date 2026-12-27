import { HEADROOM, type Guard, type Pose, type Turn, type Voxels, bendBody, turnHead, twistNeck, cellsExtent, composePose, inWideGrid, renderCells } from './Voxel';
import { MODELS } from './Models';
import type { Facing } from './Color';
import { stanceOf, styleOf } from './Stance';

// Plays the voxel models' own idle and attack motions (Models.ts), drawn once per frame and kept.
// A sprite is 48 px wide and 48 + HEADROOM tall; its feet stand 6 px above the bottom edge.

export const SPRITE_W = 48;
export const SPRITE_H = 48 + HEADROOM;

export type Motion = { kind: 'idle'; time: number; phase?: number } | { kind: 'attack'; progress: number } | { kind: 'walk'; phase: number } | { kind: 'still' };

const IDLE_FRAMES = 12;
const IDLE_MS = 960;
const ATTACK_FRAMES = 12;
const WALK_FRAMES = 8;

// A model's walk: its own if it has one; legs swinging in turn (arms against them, a bob at each step) if it has legs;
// otherwise its idle motion.
function walkPose(model: Voxels, t: number): Pose {
  if (model.walk) return model.walk(t);
  const has = (n: string) => model.parts.some((p) => p.name === n);
  if (!has('leg.L') && !has('leg.R')) return model.idle(t);
  const s = Math.sin(t * Math.PI * 2);
  const pose: Pose = {
    'leg.R': { rx: -0.6 * s, dz: 1.4 * Math.max(0, s) },
    'leg.L': { rx: 0.6 * s, dz: 1.4 * Math.max(0, -s) },
    '*': { dz: 0.7 * Math.abs(s) },
  };
  if (has('arm.L')) pose['arm.L'] = { rx: -0.5 * s };
  if (has('arm.R')) pose['arm.R'] = { rx: 0.5 * s };
  // four legs: the hind ones step with the front ones of the other side
  if (has('hind.L')) pose['hind.L'] = { rx: -0.6 * s, dz: 1.2 * Math.max(0, s) };
  if (has('hind.R')) pose['hind.R'] = { rx: 0.6 * s, dz: 1.2 * Math.max(0, -s) };
  return pose;
}

const poseCache = new Map<string, Uint8Array>();
const spriteCache = new Map<string, HTMLCanvasElement>();

// How much of the picture a model fills (its painted pixels, standing, seen from the front): the models were made
// over time at rather different sizes, so a battle evens them out by this.
const bulkCache = new Map<string, number>();
export function bulk(name: string): number {
  let v = bulkCache.get(name);
  if (v === undefined) {
    v = 0;
    const s = getSprite(name, '#808080', { dx: 0, dy: 1 }, { kind: 'still' });
    const d = s?.getContext('2d')?.getImageData(0, 0, s.width, s.height).data;
    if (d) for (let i = 3; i < d.length; i += 4) if (d[i] > 0) v++;
    bulkCache.set(name, v);
  }
  return v;
}

// The faces of the big ones whose eyes are only a dot or two, or whose head is small: how much bigger the head is drawn,
// and larger eyes with pupils that look at you (the right one's inner edge and lower edge, its size, its color).
const FACES: Record<string, { size?: number; eyes?: [x: number, z: number, size: number, color: string] }> = {
  hippo: { eyes: [1.3, 9.6, 1.2, 'w'] },
  elephant: { eyes: [1.7, 11.2, 1, 'w'] },
  mammoth: { eyes: [2, 12.6, 1, 'w'] },
  peapod: { eyes: [0.5, 6.6, 1.2, 'w'] },
  trex: { eyes: [0.9, 17.4, 1.5, 'y'] },
  stego: { size: 1.7, eyes: [0.2, 3.7, 1, 'w'] },
  spino: { size: 1.5, eyes: [0.2, 10.6, 1, 'y'] },
  crystaldragon: { size: 1.3, eyes: [0.4, 11.6, 1.1, 'w'] },
  icedragon: { size: 1.15 },
  ankylo: { size: 1.2, eyes: [0.6, 5.2, 1.2, 'w'] },
  rhino: { size: 1.15, eyes: [1.5, 7.2, 1, 'k'] },
  mosasaur: { eyes: [0.8, 5.6, 1.4, 'y'] },
  termitequeen: { size: 1.3, eyes: [0.5, 5.6, 1.1, 'w'] },
  plesio: { eyes: [0.3, 18.8, 1, 'w'] },
  stardragon: { eyes: [0.4, 14.2, 1.1, 'y'] },
  dragonturtle: { size: 1.2 },
  bonedragon: { size: 1.1 },
  griffin: { size: 1.15 },
};
function drawFace(name: string, m: Voxels): void {
  const eyes = FACES[name]?.eyes;
  if (!eyes) return;
  const [x, z, size, color] = eyes;
  m.sym(() => {
    m.paintFront(x, z, color, size, size);
    m.paintFront(x, z, 'k', 0.5, size > 1.2 ? 1 : 0.5);
  });
}

// A big one stands sideways (or half turned) and looks at you all the same: its head turned on its joint, or, where the
// head is of one piece with the neck or the body, the neck twisted or the body bent. (In cubes: 2 to a unit.)
function lookAtYou(name: string, m: Voxels, facing: Facing, broad: number): Turn | null {
  if (!broad || facing.dx !== 1) return null;
  const side = facing.dy === 0;
  const angle = side ? 1.45 : 0.75;
  switch (name) {
    case 'giraffe': return twistNeck(/^neck$/, 0, -7, 28, 35, angle);
    case 'plesio': return twistNeck(/^neck$/, 0, -6, 20, 32, angle);
    case 'whale': return bendBody(/./, 4, 14, 1.45);
    case 'sunfish': return bendBody(/./, 0, 8, 1.2);
    case 'coelacanth': return bendBody(/./, 2, 9, 1.3);
    case 'mosasaur': return bendBody(/^body$/, -6, 8, 0.9);
    case 'peapod': return bendBody(/./, 0, 10, 1.2);
    case 'stardragon': return bendBody(/^body$/, -8, 6, 1.4);
    default: {
      const head = m.parts.find((p) => p.name === 'head');
      return head ? turnHead(/^(head|jaw|trunk|ear\..|sun)$/, head.pivot, angle, side ? 3 : 1, side ? 3 : 1, Math.pow(broad, 0.5), FACES[name]?.size) : null;
    }
  }
}

// A wild one's figure in battle: in its stance (which it mostly gives up while it strikes), and looking at you.
const guards = new Map<string, Guard | null>();
function inBattle(name: string, m: Voxels, pose: Pose, facing: Facing, broad: number, strike = -1): Uint8Array {
  const w = strike < 0 ? 1 : Math.max(0.4, 1 - strike / 0.2, (strike - 0.75) / 0.25);
  const key = `${name}|${w.toFixed(2)}|${facing.dx}`;
  let guard = guards.get(key);
  if (guard === undefined) guards.set(key, (guard = stanceOf(m, styleOf(name, m), Math.min(1, w), facing.dx !== 0)));
  return composePose(m, pose, lookAtYou(name, m, facing, broad), guard);
}

// The painted part of a model's picture, at rest, from the given side: its width and height, and how far its middle
// lies to the right of the picture's, and how far it reaches below the ground's middle (what is nearer is lower).
const extentCache = new Map<string, { w: number; h: number; off: number; low: number }>();
export function extent(name: string, facing: Facing): { w: number; h: number; off: number; low: number } {
  const key = `${name}|${facing.dx},${facing.dy}`;
  let v = extentCache.get(key);
  if (!v) {
    v = { w: 1, h: 1, off: 0, low: 0 };
    const model = MODELS[name];
    if (model) {
      v = inWideGrid(() => {
        const m = model.wide((w) => drawFace(name, w)).ready();
        // (as far as it reaches while it breathes and flaps)
        const at = [0, 4, 8].map((k) => {
          const pk = `${name}|idle${k}|1.00${facing.dx},${facing.dy}`;
          let posed = poseCache.get(pk);
          if (!posed) poseCache.set(pk, (posed = inBattle(name, m, m.idle(k / IDLE_FRAMES), facing, 1)));
          return cellsExtent(posed, facing);
        });
        const x0 = Math.min(...at.map((e) => e.x0));
        const x1 = Math.max(...at.map((e) => e.x1));
        return { w: x1 - x0 + 2, h: Math.max(...at.map((e) => e.top)) - Math.min(...at.map((e) => e.bottom)) + 2, off: (x0 + x1) / 2, low: -Math.min(...at.map((e) => e.bottom)) };
      });
    }
    extentCache.set(key, v);
  }
  return v;
}

// Whether a model walks on legs (or has a walk of its own); the rest hop along.
const legsCache = new Map<string, boolean>();
export function hasLegs(name: string): boolean {
  let v = legsCache.get(name);
  if (v === undefined) {
    const m = MODELS[name];
    v = !!m && (!!m.ready().walk || m.parts.some((p) => p.name.startsWith('leg')));
    legsCache.set(name, v);
  }
  return v;
}

export function hasModel(name: string): boolean {
  return name in MODELS;
}

// The marks a variant (an elemental form) wears so it can be told from its original at a glance: a rim of its
// element's color around the figure and a few small signs of it (flames, snowflakes, sparks...) floating by.
type Stamp = Array<[dx: number, dy: number, color: string]>;
const FX: Record<string, { rim: string; stamp: Stamp | null }> = {
  hi: { rim: '#ff7a20', stamp: [[0, -2, '#ffe060'], [0, -1, '#ff9a20'], [-1, 0, '#ff5a1e'], [0, 0, '#ffb030'], [1, 0, '#ff5a1e']] },
  yuki: { rim: '#c8f0ff', stamp: [[0, -1, '#ffffff'], [-1, 0, '#ffffff'], [0, 0, '#a8e0ff'], [1, 0, '#ffffff'], [0, 1, '#ffffff']] },
  rai: { rim: '#ffe830', stamp: [[0, -2, '#fff070'], [1, -1, '#ffe030'], [0, 0, '#fff070'], [1, 1, '#ffe030']] },
  doku: { rim: '#a0e040', stamp: [[0, -1, '#b8f060'], [-1, 0, '#90d040'], [1, 0, '#90d040'], [0, 1, '#b8f060']] },
  yami: { rim: '#b060ff', stamp: [[0, 0, '#c080ff'], [1, -1, '#9040e0'], [1, -2, '#c080ff'], [0, -3, '#9040e0']] },
  kira: { rim: '#fff6a0', stamp: [[0, -1, '#fff6a0'], [-1, 0, '#fff6a0'], [0, 0, '#ffffff'], [1, 0, '#fff6a0'], [0, 1, '#fff6a0']] },
  tetsu: { rim: '#e0e8f0', stamp: [[-1, -1, '#ffffff'], [1, -1, '#ffffff'], [0, 0, '#ffffff'], [-1, 1, '#ffffff'], [1, 1, '#ffffff']] },
  deka: { rim: '#ff5050', stamp: null },
  kaze: { rim: '#80ffc0', stamp: [[-1, 0, '#c0ffe0'], [0, 0, '#80ffc0'], [1, 0, '#80ffc0'], [2, -1, '#c0ffe0']] },
};

function markVariant(src: HTMLCanvasElement, fx: string, frame: number): HTMLCanvasElement {
  const def = FX[fx];
  if (!def) return src;
  const w = src.width;
  const h = src.height;
  const ctx = src.getContext('2d');
  if (!ctx) return src;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const body = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] === 255;
  const hex = (c: string): [number, number, number] => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const put = (x: number, y: number, c: string): void => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const [r, g, b] = hex(c);
    const i = (y * w + x) * 4;
    d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
  };
  let x0 = w, x1 = -1, y0 = h, y1 = -1;
  const rim: Array<[number, number]> = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (body(x, y)) {
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      } else if (body(x - 1, y) || body(x + 1, y) || body(x, y - 1) || body(x, y + 1)) rim.push([x, y]);
    }
  }
  if (x1 < 0) return src;
  for (const [x, y] of rim) put(x, y, def.rim);
  if (def.stamp) {
    // Three signs around the upper half of the figure, drifting up as the frames go by.
    const spots: Array<[number, number]> = [[x0 - 3, y0 + 4], [x1 + 3, y0 + 1], [x1 + 2, Math.round((y0 + y1) / 2) + 2]];
    spots.forEach(([sx, sy], k) => {
      const lift = (frame + k * 4) % 6;
      for (const [dx, dy, c] of def.stamp!) if (!body(sx + dx, sy + dy - lift)) put(sx + dx, sy + dy - lift, c);
    });
  }
  ctx.putImageData(img, 0, 0);
  return src;
}

// With `broad` (1 or more), in a picture of 72 px instead of 48 (room for a long one seen from the side), and the
// figure and the picture that many times as broad: a longer body, a wider stand.
export function getSprite(name: string, color: string, facing: Facing, motion: Motion = { kind: 'still' }, tints?: Record<string, string>, fx?: string, broad = 0): HTMLCanvasElement | null {
  const model = MODELS[name];
  if (!model) return null;
  let frameKey = 'rest';
  let frame = 0;
  if (motion.kind === 'idle') {
    frame = Math.floor((((motion.time / IDLE_MS + (motion.phase ?? 0)) % 1) + 1) % 1 * IDLE_FRAMES) % IDLE_FRAMES;
    frameKey = `idle${frame}`;
  } else if (motion.kind === 'walk') {
    frame = Math.floor((((motion.phase % 1) + 1) % 1) * WALK_FRAMES) % WALK_FRAMES;
    frameKey = `walk${frame}`;
  } else if (motion.kind === 'attack') {
    frame = Math.max(0, Math.min(ATTACK_FRAMES - 1, Math.floor(motion.progress * ATTACK_FRAMES)));
    frameKey = `atk${frame}`;
  }
  const tintKey = tints ? JSON.stringify(tints) : '';
  const key = `${name}|${color}|${Math.sign(facing.dx)},${Math.sign(facing.dy)}|${frameKey}|${tintKey}|${fx ?? ''}${broad ? `|${broad.toFixed(2)}` : ''}`;
  let canvas = spriteCache.get(key);
  if (canvas) return canvas;
  const paint = (m: Voxels, big: boolean): HTMLCanvasElement => {
    m.ready();
    let cells = m.rest;
    if (frameKey !== 'rest') {
      const pk = `${name}|${frameKey}${big ? `|${broad.toFixed(2)}${facing.dx},${facing.dy}` : ''}`;
      let posed = poseCache.get(pk);
      if (!posed) {
        const pose = motion.kind === 'idle' ? m.idle(frame / IDLE_FRAMES) : motion.kind === 'walk' ? walkPose(m, frame / WALK_FRAMES) : m.attack(frame / (ATTACK_FRAMES - 1));
        posed = big ? inBattle(name, m, pose, facing, broad, motion.kind === 'attack' ? frame / (ATTACK_FRAMES - 1) : -1) : composePose(m, pose);
        poseCache.set(pk, posed);
        if (poseCache.size > 300) poseCache.delete(poseCache.keys().next().value!);
      }
      cells = posed;
    }
    const pic = renderCells(cells, color, facing, tints, HEADROOM, 0, true, broad || 1);
    return fx ? markVariant(pic, fx, frame) : pic;
  };
  canvas = broad ? inWideGrid(() => paint(model.wide((w) => drawFace(name, w)), true)) : paint(model, false);
  spriteCache.set(key, canvas);
  if (spriteCache.size > 3000) spriteCache.delete(spriteCache.keys().next().value!);
  return canvas;
}

// Builds a few sprites at a time in idle moments, so the first battle with a new monster does not stutter.
const warmQueue: Array<() => void> = [];
export function warm(name: string, color: string, facing: Facing, tints?: Record<string, string>, fx?: string, broad = 0): void {
  for (let f = 0; f < IDLE_FRAMES; f++) warmQueue.push(() => getSprite(name, color, facing, { kind: 'idle', time: (f / IDLE_FRAMES) * IDLE_MS + 1 }, tints, fx, broad));
}
export function warmLeft(): number {
  return warmQueue.length;
}
export function tickWarm(budgetMs = 6): void {
  const end = performance.now() + budgetMs;
  while (warmQueue.length && performance.now() < end) warmQueue.shift()!();
}
