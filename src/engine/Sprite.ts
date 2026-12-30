import { BATTLE_PIC, BATTLE_STAGE, FIELD_STAGE, HEADROOM, MARGIN, type Guard, type Picture, toCanvas, type Pose, type Turn, type Voxels, bendBody, turnHead, cellsExtent, composePose, inWideGrid, onStage, renderCells } from './Voxel';
import { MODELS } from './Models';
import { BULKS, EXTENTS } from './sizes';
import { DRAGONS } from './Dragons';
import { BEASTS } from './Beasts';
import { BIRDS } from './Birds';
import { BUGS } from './Bugs';
import { FIENDS } from './Fiends';
import { type Facing, parseHex } from './Color';
import { renderSmooth } from './Smooth';
import { stanceOf, styleOf } from './Stance';

// Plays the voxel models' own idle and attack motions (Models.ts), drawn once per frame and kept.
// A sprite is made to stand in 48 x (48 + HEADROOM) px, its feet 6 px above the bottom edge, and its picture is larger
// than that by MARGIN all round, for what reaches out while it moves: draw it with putSprite.

export const SPRITE_W = 48;
export const SPRITE_H = 48 + HEADROOM;

// Draws a sprite so that the SPRITE_W x SPRITE_H it stands in have their corner at (x, y), `k` times as large.
export function putSprite(ctx: CanvasRenderingContext2D, spr: HTMLCanvasElement, x: number, y: number, k = 1): void {
  ctx.drawImage(spr, x - MARGIN.x * k, y - MARGIN.top * k, spr.width * k, spr.height * k);
}
// Draws one standing still into a small picture of its own, all of it: moved in, and made smaller, as far as it must be.
export function fitSprite(c: HTMLCanvasElement, spr: HTMLCanvasElement): void {
  const ctx = c.getContext('2d')!;
  const d = spr.getContext('2d')!.getImageData(0, 0, spr.width, spr.height).data;
  let x0 = spr.width, x1 = 0, y0 = spr.height, y1 = 0;
  for (let y = 0, i = 3; y < spr.height; y++) for (let x = 0; x < spr.width; x++, i += 4) {
    if (d[i] < 255) continue;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1);
  }
  const k = Math.min(c.width / SPRITE_W, c.width / Math.max(1, x1 - x0), c.height / Math.max(1, y1 - y0));
  const within = (at: number, a: number, b: number, size: number): number => Math.max(-a * k, Math.min(size - b * k, at));
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(spr, within(c.width / 2 - (spr.width * k) / 2, x0, x1, c.width), within(c.height - (spr.height - MARGIN.bottom) * k, y0, y1, c.height), spr.width * k, spr.height * k);
}

export type Motion = { kind: 'idle'; time: number; phase?: number } | { kind: 'attack'; progress: number } | { kind: 'walk'; phase: number } | { kind: 'still' };

const IDLE_FRAMES = 12;
const IDLE_MS = 960;
const ATTACK_FRAMES = 12;
const WALK_FRAMES = 8;

// A model's walk: its own if it has one; legs swinging in turn (arms against them, a bob at each step) if it has legs;
// otherwise its idle motion.
export function walkPose(model: Voxels, t: number): Pose {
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
// (Known beforehand, as are the extents below: to measure one takes a good part of a second. See sizes.ts.)
const bulkCache = new Map<string, number>();
export function bulk(name: string): number {
  let v = BULKS[name] ?? bulkCache.get(name);
  if (v === undefined) bulkCache.set(name, (v = measureBulk(name)));
  return v;
}
export function measureBulk(name: string): number {
  const model = MODELS[name];
  if (!model) return 0;
  const d = onStage(roomFor('still'), () => renderCells(figureCells(model, 'still', 0), '#808080', { dx: 0, dy: 1 }, undefined, true)).data;
  let n = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
  return n;
}

// The faces of the big ones whose eyes are only a dot or two, or whose head is small: how much bigger the head is drawn,
// and larger eyes with pupils that look at you (the right one's inner edge and lower edge, its size, its color).
const FACES: Record<string, { size?: number; eyes?: [x: number, z: number, size: number, color: string] }> = {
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
// head is of one piece with the neck or the body, the neck twisted or the body bent. (In plain cubes: 2 to a unit.)
const SNOUTED = new Set([DRAGONS, BEASTS, BIRDS, BUGS, FIENDS].flatMap((r) => Object.keys(r)));
function lookAtYou(name: string, m: Voxels, facing: Facing, broad: number): Turn | null {
  if (!broad || facing.dx !== 1) return null;
  const side = facing.dy === 0;
  // (a long snout is seen best from a little aside)
  const angle = SNOUTED.has(name) ? (side ? (name in DRAGONS ? 1.5 : 1.3) : 0.65) : side ? 1.45 : 0.75;
  switch (name) {
    case 'whale': return bendBody(/./, 4, 14, 0.85);
    case 'sunfish': return bendBody(/./, 0, 8, 1.15);
    case 'coelacanth': return bendBody(/./, 2, 9, 0.88);
    // (three heads, each of one piece with its neck)
    case 'hydra': return turnHead(/^neck\./, m.shape().find((p) => p.name === 'neck.C')!.pivot.map((v) => v * 2) as [number, number, number], 0.28, 0, 0, 1);
    default: {
      const head = m.parts.find((p) => p.name === 'head');
      return head ? turnHead(/^(head|jaw|trunk|ear\..|sun)$/, m.shape().find((p) => p.name === 'head')!.pivot.map((v) => v * 2) as [number, number, number], angle, side ? 2 : 1, 1, broad, (FACES[name]?.size ?? 1) * Math.pow(broad, 0.28)) : null;
    }
  }
}

// A wild one's figure in battle: in its stance (which it goes further into and out of as it breathes, and mostly gives up while it strikes), and looking at you.
const guards = new Map<string, Guard | null>();
function inBattle(name: string, m: Voxels, pose: Pose, facing: Facing, broad: number, kind: 'idle' | 'attack', t: number): Uint8Array {
  const w = kind === 'idle' ? 1 + 0.12 * Math.sin(t * Math.PI * 2) : Math.max(0.4, 1 - t / 0.2, (t - 0.75) / 0.25);
  const key = `${name}|${w.toFixed(2)}|${facing.dx}`;
  let guard = guards.get(key);
  if (guard === undefined) guards.set(key, (guard = stanceOf(m, styleOf(name, m), Math.min(1.12, w), facing.dx !== 0)));
  return composePose(m, pose, lookAtYou(name, m, facing, broad), guard, BATTLE_STAGE, facing);
}

// The painted part of a model's picture in battle, at rest, from the given side: its width and height (above the
// ground's middle and below), how far its middle lies to the right of the picture's, and how far it reaches below the
// ground's middle (what is nearer is lower).
export interface Extent { w: number; h: number; off: number; low: number }
const extentCache = new Map<string, Extent>();
export function extent(name: string, facing: Facing): Extent {
  const key = `${name}|${facing.dx},${facing.dy}`;
  let v = extentCache.get(key);
  if (!v) {
    const known = EXTENTS[key];
    v = known ? { w: known[0], h: known[1], off: known[2], low: known[3] } : measureExtent(name, facing);
    extentCache.set(key, v);
  }
  return v;
}
export function measureExtent(name: string, facing: Facing): Extent {
  if (!MODELS[name]) return { w: 1, h: 1, off: 0, low: 0 };
  return inWideGrid(() => {
    // (as far as it reaches while it breathes and flaps)
    const at = [0, 4, 8].map((k) => battleCells(name, facing, 'idle', k, 1)).map((c) => onStage(BATTLE_STAGE, () => cellsExtent(c, facing)));
    const x0 = Math.min(...at.map((e) => e.x0));
    const x1 = Math.max(...at.map((e) => e.x1));
    return { w: x1 - x0 + 2, h: Math.max(...at.map((e) => e.top)) - Math.min(...at.map((e) => e.bottom)) + 2, off: (x0 + x1) / 2, low: -Math.min(...at.map((e) => e.bottom)) };
  });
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

// The same signs on a picture as fine as the screen, `k` pixels to a plain one (its rim is drawn with it): soft dots,
// behind the figure.
function stampSmooth(p: Picture, fx: string, frame: number, k: number): void {
  const def = FX[fx];
  if (!def?.stamp || !p.at) return;
  const W = p.width / p.at.w, H = p.height / p.at.h;
  const x0 = (p.painted.x0 - p.at.x) * W, x1 = (p.painted.x1 - p.at.x) * W, y0 = (p.painted.y0 - p.at.y) * H, y1 = (p.painted.y1 - p.at.y) * H;
  const R = 0.62 * k;
  [[x0 - 2 * k, y0 + 4 * k], [x1 + 2 * k, y0 + k], [x1 + 1.5 * k, (y0 + y1) / 2 + 2 * k]].forEach(([sx, sy], n) => {
    const lift = (frame + n * 4) % 6;
    for (const [dx, dy, c] of def.stamp!) {
      const [r, g, b] = parseHex(c);
      const cx = sx + dx * k, cy = sy + (dy - lift) * k;
      for (let y = Math.max(0, Math.floor(cy - R - 1)); y <= Math.min(p.height - 1, cy + R + 1); y++) for (let x = Math.max(0, Math.floor(cx - R - 1)); x <= Math.min(p.width - 1, cx + R + 1); x++) {
        const i = (y * p.width + x) * 4;
        const over = p.data[i + 3] / 255;
        const under = Math.max(0, Math.min(1, R + 0.5 - Math.hypot(x + 0.5 - cx, y + 0.5 - cy))) * (1 - over);
        const all = over + under;
        if (under <= 0) continue;
        p.data[i] = (p.data[i] * over + r * under) / all;
        p.data[i + 1] = (p.data[i + 1] * over + g * under) / all;
        p.data[i + 2] = (p.data[i + 2] * over + b * under) / all;
        p.data[i + 3] = all * 255;
      }
    }
  });
}

function markVariant(src: Picture, fx: string, frame: number): Picture {
  const def = FX[fx];
  if (!def) return src;
  const w = src.width;
  const h = src.height;
  const d = src.data;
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
    spots.forEach(([sx, sy], n) => {
      const lift = (frame + n * 4) % 6;
      for (const [dx, dy, c] of def.stamp!) {
        const x = sx + dx, y = sy + dy - lift;
        if (!body(x, y)) put(x, y, c);
      }
    });
  }
  return src;
}

// Which of its frames a motion is at.
function frameOf(motion: Motion): { kind: 'idle' | 'walk' | 'attack' | 'still'; frame: number } {
  if (motion.kind === 'idle') return { kind: 'idle', frame: Math.floor((((motion.time / IDLE_MS + (motion.phase ?? 0)) % 1) + 1) % 1 * IDLE_FRAMES) % IDLE_FRAMES };
  if (motion.kind === 'walk') return { kind: 'walk', frame: Math.floor((((motion.phase % 1) + 1) % 1) * WALK_FRAMES) % WALK_FRAMES };
  if (motion.kind === 'attack') return { kind: 'attack', frame: Math.max(0, Math.min(ATTACK_FRAMES - 1, Math.floor(motion.progress * ATTACK_FRAMES))) };
  return { kind: 'still', frame: 0 };
}

export function getSprite(name: string, color: string, facing: Facing, motion: Motion = { kind: 'still' }, tints?: Record<string, string>, fx?: string): HTMLCanvasElement | null {
  const model = MODELS[name];
  if (!model) return null;
  const { kind, frame } = frameOf(motion);
  const frameKey = `${kind}${frame}`;
  const key = `${name}|${color}|${Math.sign(facing.dx)},${Math.sign(facing.dy)}|${frameKey}|${tints ? JSON.stringify(tints) : ''}|${fx ?? ''}`;
  let canvas = spriteCache.get(key);
  if (canvas) return canvas;
  const pk = `${name}|${frameKey}`;
  let cells = poseCache.get(pk);
  if (!cells) keepPose(pk, (cells = figureCells(model, kind, frame)));
  const pic = onStage(roomFor(kind), () => renderCells(cells, color, facing, tints, true));
  canvas = toCanvas(fx ? markVariant(pic, fx, frame) : pic);
  spriteCache.set(key, canvas);
  if (spriteCache.size > 1800) spriteCache.delete(spriteCache.keys().next().value!);
  return canvas;
}
// (attacks reach much further than what is seen on the map)
export const roomFor = (kind: string) => (kind === 'attack' ? BATTLE_STAGE : FIELD_STAGE);
export function figureCells(model: Voxels, kind: 'idle' | 'walk' | 'attack' | 'still', frame: number): Uint8Array {
  const pose = (m: Voxels) => composePose(m, kind === 'idle' ? m.idle(frame / IDLE_FRAMES) : kind === 'walk' ? walkPose(m, frame / WALK_FRAMES) : kind === 'attack' ? m.attack(frame / (ATTACK_FRAMES - 1)) : {}, null, null, roomFor(kind));
  return model.cut ? inWideGrid(() => pose(model.wide().ready())) : pose(model.ready());
}
function keepPose(key: string, cells: Uint8Array): void {
  poseCache.set(key, cells);
  if (poseCache.size > 60) poseCache.delete(poseCache.keys().next().value!);
}

// --- the wild ones in battle ---------------------------------------------------------------
// They are drawn by a camera of their own (see BATTLE_PIC), in their stances. `broad` (1 or more) makes the figure and
// the picture that many times as broad: a longer body, a wider stand. `zoom` is how many pixels are drawn for a plain
// one: as many as the screen has there, with a smooth skin (see Smooth.ts); 1 is the plain picture, of cubes.
export interface Look { name: string; color: string; facing: Facing; tints?: Record<string, string>; fx?: string; broad: number; zoom: number }

// (to be called in the wide grid)
export function battleCells(name: string, facing: Facing, kind: 'idle' | 'attack', frame: number, broad: number, keep = true): Uint8Array {
  const pk = `${name}|${kind}${frame}|${broad.toFixed(2)}${facing.dx},${facing.dy}`;
  let posed = keep ? poseCache.get(pk) : undefined;
  if (!posed) {
    const m = MODELS[name].wide((w) => drawFace(name, w)).ready();
    const t = frame / (kind === 'idle' ? IDLE_FRAMES : ATTACK_FRAMES - 1);
    posed = inBattle(name, m, kind === 'idle' ? m.idle(t) : m.attack(t), facing, broad, kind, t);
    if (keep) keepPose(pk, posed);
  }
  return posed;
}
export function battlePicture(l: Look, kind: 'idle' | 'attack', frame: number): Picture {
  const fine = l.zoom > 1;
  const pic = inWideGrid(() => {
    const cells = battleCells(l.name, l.facing, kind, frame, l.broad, !fine);
    return onStage(BATTLE_STAGE, () => fine
      ? renderSmooth(cells, l.color, l.facing, l.tints, l.broad, l.zoom, l.fx ? FX[l.fx]?.rim : undefined, l.fx ? 8 * l.zoom : 0)
      : renderCells(cells, l.color, l.facing, l.tints, true, l.broad, l));
  }, fine ? 4 : 2);
  if (l.fx && !fine) return markVariant(pic, l.fx, frame);
  if (l.fx) stampSmooth(pic, l.fx, frame, l.zoom);
  return pic;
}

// They are drawn on the side (Fine.worker.ts, two of them where the machine has the cores), as a frame takes a tenth of
// a second or more; the battle's curtain stays shut until the first has come. Where that cannot be had, the plain picture is
// shown larger.
type Set_ = { idle: Array<HTMLCanvasElement | undefined>; attack: Array<HTMLCanvasElement | undefined>; any: boolean; bytes: number; full: boolean; asked: number; by?: Worker };
const fineSets = new Map<string, Set_>();
let workers: Worker[] | null = null;
let turn = 0; // whose turn it is to be given a figure
let battleNo = 0;
const KEEP = 80e6; // bytes of pictures kept from battle to battle
// A battle begins: what it asks for is drawn before whatever is left of the last one's.
export function newBattle(): void {
  battleNo++;
}
const lookKey = (l: Look): string => JSON.stringify([l.name, l.color, l.facing.dx, l.facing.dy, l.tints ?? 0, l.fx ?? 0, l.broad, l.zoom]);
// (the list page, which is one bundled script, has a file of its own for them)
let makeWorker = (): Worker => new Worker(new URL('./Fine.worker.ts', import.meta.url), { type: 'module' });
export function workersFrom(make: () => Worker): void {
  makeWorker = make;
}
// (started before the first battle, so that it need not wait for them)
export function startWorkers(): Worker[] {
  if (workers) return workers;
  workers = [];
  try {
    const n = (navigator.hardwareConcurrency ?? 2) >= 4 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const w = makeWorker();
      w.onmessage = (e: MessageEvent<{ key: string; kind: 'idle' | 'attack'; frame: number; pic: Picture }>) => {
        const s = fineSets.get(e.data.key);
        if (!s) return;
        s[e.data.kind][e.data.frame] = toCanvas(e.data.pic);
        s.any = true;
        s.bytes += e.data.pic.data.length;
        let all = 0;
        for (const x of fineSets.values()) all += x.bytes;
        // (never those of a battle going on: there are three kinds in it at the most)
        for (const [k, x] of fineSets) {
          if (all <= KEEP || fineSets.size <= 3) break;
          all -= x.bytes;
          fineSets.delete(k);
        }
      };
      w.onerror = () => { w.terminate(); workers = workers!.filter((x) => x !== w); };
      workers.push(w);
    }
  } catch { /* the plain ones will do */ }
  return workers;
}
// (`ahead`: only its first pictures, for a battle that may come)
function fineSet(l: Look, ahead = false): Set_ {
  const key = lookKey(l);
  let set = fineSets.get(key);
  if (set) {
    fineSets.delete(key);
    fineSets.set(key, set); // (the last asked for, the last let go)
    if (!ahead && !set.full) {
      set.full = true;
      set.asked = performance.now();
      set.by?.postMessage({ key, look: l, battle: battleNo, ahead });
    }
    return set;
  }
  set = { idle: new Array(IDLE_FRAMES), attack: new Array(ATTACK_FRAMES), any: false, bytes: 0, full: !ahead, asked: performance.now() };
  fineSets.set(key, set);
  const all = startWorkers();
  if (all.length) {
    set.by = all[turn++ % all.length];
    set.by.postMessage({ key, look: l, battle: ahead ? battleNo + 0.5 : battleNo, ahead, anew: true });
  }
  return set;
}
const nearest = (list: Array<HTMLCanvasElement | undefined>, at: number, round: boolean): HTMLCanvasElement | undefined => {
  for (let d = 0; d < list.length; d++) {
    for (const i of [at - d, at + d]) {
      const c = list[round ? (i + list.length) % list.length : i];
      if (c) return c;
    }
  }
  return undefined;
};

export function drawAhead(l: Look): void {
  if (l.zoom > 1) fineSet(l, true);
}
// Whether there is a picture to show (or none will come).
export function drawnYet(l: Look): boolean {
  return l.zoom <= 1 || fineSet(l).any || !workers?.length;
}
const PATIENCE = 6000; // ms a picture may take; then the plain one is made here, though that holds up the game

// (the picture's own zoom is its width over that of a plain one)
export function battleSprite(l: Look, motion: Motion): HTMLCanvasElement | null {
  if (!MODELS[l.name]) return null;
  const { kind: k, frame } = frameOf(motion);
  const kind = k === 'attack' ? 'attack' : 'idle';
  if (l.zoom > 1) {
    const set = fineSet(l);
    const c = set[kind][frame] ?? (set.any ? (kind === 'attack' ? nearest(set.attack, frame, false) : undefined) ?? nearest(set.idle, frame, true) : undefined);
    if (c) return c;
    if (!set.any && workers?.length && performance.now() - set.asked < PATIENCE) return null;
    l = { ...l, zoom: 1 };
  }
  const key = `${lookKey(l)}${kind}${frame}`;
  let canvas = spriteCache.get(key);
  if (!canvas) {
    spriteCache.set(key, (canvas = toCanvas(battlePicture(l, kind, frame))));
    if (spriteCache.size > 2000) spriteCache.delete(spriteCache.keys().next().value!);
  }
  return canvas;
}
export function plainWidth(broad: number): number {
  return BATTLE_PIC.across * broad;
}
export function warmBattle(l: Look): void {
  if (l.zoom > 1) { fineSet(l); return; }
  for (let f = 0; f < IDLE_FRAMES; f++) warmQueue.push(() => battleSprite(l, { kind: 'idle', time: (f / IDLE_FRAMES) * IDLE_MS + 1 }));
}
export const FRAMES = { idle: IDLE_FRAMES, attack: ATTACK_FRAMES };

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
