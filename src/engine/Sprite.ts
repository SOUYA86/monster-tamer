import { HEADROOM, composePose, renderCells } from './Voxel';
import { MODELS } from './Models';
import type { Facing } from './Color';

// Plays the voxel models' own idle and attack motions (Models.ts), drawn once per frame and kept.
// A sprite is 48 px wide and 48 + HEADROOM tall; its feet stand 6 px above the bottom edge.

export const SPRITE_W = 48;
export const SPRITE_H = 48 + HEADROOM;

export type Motion = { kind: 'idle'; time: number; phase?: number } | { kind: 'attack'; progress: number } | { kind: 'still' };

const IDLE_FRAMES = 12;
const IDLE_MS = 960;
const ATTACK_FRAMES = 12;

const poseCache = new Map<string, Uint8Array>();
const spriteCache = new Map<string, HTMLCanvasElement>();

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

export function getSprite(name: string, color: string, facing: Facing, motion: Motion = { kind: 'still' }, tints?: Record<string, string>, fx?: string): HTMLCanvasElement | null {
  const model = MODELS[name];
  if (!model) return null;
  let frameKey = 'rest';
  let frame = 0;
  if (motion.kind === 'idle') {
    frame = Math.floor((((motion.time / IDLE_MS + (motion.phase ?? 0)) % 1) + 1) % 1 * IDLE_FRAMES) % IDLE_FRAMES;
    frameKey = `idle${frame}`;
  } else if (motion.kind === 'attack') {
    frame = Math.max(0, Math.min(ATTACK_FRAMES - 1, Math.floor(motion.progress * ATTACK_FRAMES)));
    frameKey = `atk${frame}`;
  }
  const tintKey = tints ? JSON.stringify(tints) : '';
  const key = `${name}|${color}|${Math.sign(facing.dx)},${Math.sign(facing.dy)}|${frameKey}|${tintKey}|${fx ?? ''}`;
  let canvas = spriteCache.get(key);
  if (canvas) return canvas;
  model.ready();
  let cells = model.rest;
  if (frameKey !== 'rest') {
    const pk = `${name}|${frameKey}`;
    let posed = poseCache.get(pk);
    if (!posed) {
      const pose = motion.kind === 'idle' ? model.idle(frame / IDLE_FRAMES) : model.attack(frame / (ATTACK_FRAMES - 1));
      posed = composePose(model, pose);
      poseCache.set(pk, posed);
      if (poseCache.size > 400) poseCache.delete(poseCache.keys().next().value!);
    }
    cells = posed;
  }
  canvas = renderCells(cells, color, facing, tints, HEADROOM, 0, true);
  if (fx) canvas = markVariant(canvas, fx, frame);
  spriteCache.set(key, canvas);
  if (spriteCache.size > 3000) spriteCache.delete(spriteCache.keys().next().value!);
  return canvas;
}

// Builds a few sprites at a time in idle moments, so the first battle with a new monster does not stutter.
const warmQueue: Array<() => void> = [];
export function warm(name: string, color: string, facing: Facing, tints?: Record<string, string>, fx?: string): void {
  for (let f = 0; f < IDLE_FRAMES; f++) warmQueue.push(() => getSprite(name, color, facing, { kind: 'idle', time: (f / IDLE_FRAMES) * IDLE_MS + 1 }, tints, fx));
}
export function warmLeft(): number {
  return warmQueue.length;
}
export function tickWarm(budgetMs = 6): void {
  const end = performance.now() + budgetMs;
  while (warmQueue.length && performance.now() < end) warmQueue.shift()!();
}
