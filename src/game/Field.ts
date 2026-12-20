import { AREAS, type Area } from './data';
import { getSprite } from '../engine/Sprite';
import { speciesOf } from './Monster';
import type { GameState } from './State';
import type { Facing } from '../engine/Color';

// The map you walk: the town (a fixed layout) and each area (made from the area's seed, so it is
// the same every visit). Tile-based moves with a smooth slide; the party's lead monster follows.

export const TILE = 48;
export const VIEW_W = 15;
export const VIEW_H = 11;

// '.' grass  ',' tall grass (encounters)  '=' path  '*' flowers  'T' tree / rock  '~' water  'E' way back to town
type Tile = '.' | ',' | '=' | '*' | 'T' | '~' | 'E';
const SOLID = new Set<Tile>(['T', '~']);

export type ObjKind = 'gate' | 'healer' | 'ranch' | 'breeder' | 'boss' | 'sign' | 'shop' | 'portal';
export interface FieldObj {
  kind: ObjKind;
  x: number;
  y: number;
  model?: string;
  color?: string;
  tints?: Record<string, string>;
  fx?: string; // a variant's marks (its form's id)
  area?: string;
  label?: string;
}

export interface FieldMap {
  id: string;
  w: number;
  h: number;
  tiles: Tile[][];
  objs: FieldObj[];
  area: Area | null;
  start: { x: number; y: number };
}

function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hash2 = (x: number, y: number, s = 0): number => {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// Smooth value noise in 0..1.
function noise(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const sm = (t: number) => t * t * (3 - 2 * t);
  const a = hash2(xi, yi, seed);
  const b = hash2(xi + 1, yi, seed);
  const c = hash2(xi, yi + 1, seed);
  const d = hash2(xi + 1, yi + 1, seed);
  const u = sm(fx);
  const v = sm(fy);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function townMap(st: GameState): FieldMap {
  const w = 21;
  const h = 15;
  const tiles: Tile[][] = [];
  for (let y = 0; y < h; y++) {
    const row: Tile[] = [];
    for (let x = 0; x < w; x++) {
      const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1;
      row.push(edge ? 'T' : hash2(x, y, 5) < 0.08 ? '*' : '.');
    }
    tiles.push(row);
  }
  // A pond on the left.
  for (let y = 9; y <= 12; y++) for (let x = 1; x <= 4; x++) if ((x - 2.5) ** 2 / 4 + (y - 10.5) ** 2 / 3 < 1) tiles[y][x] = '~';
  const objs: FieldObj[] = [
    { kind: 'gate', x: 4, y: 2, area: 'meadow', label: AREAS[0].name },
    { kind: 'gate', x: 10, y: 1, area: 'forest', label: AREAS[1].name },
    { kind: 'gate', x: 16, y: 2, area: 'cave', label: AREAS[2].name },
    { kind: 'gate', x: 18, y: 11, area: 'marsh', label: AREAS[3].name },
    { kind: 'gate', x: 13, y: 12, area: 'sky', label: AREAS[4].name },
    { kind: 'healer', x: 12, y: 6, model: 'priest', color: '#e8e0d0', label: 'いやしの神官' },
    { kind: 'ranch', x: 4, y: 7, model: 'smith', color: '#7a6040', label: '牧場番' },
    { kind: 'breeder', x: 16, y: 7, model: 'seer', color: '#6a4aa0', label: '配合師' },
    { kind: 'shop', x: 7, y: 6, model: 'gambler', color: '#b05a30', label: '道具屋' },
    { kind: 'portal', x: 6, y: 12, label: '旅の扉' },
  ];
  const path = (x0: number, y0: number, x1: number, y1: number) => {
    let x = x0;
    let y = y0;
    while (y !== y1) { tiles[y][x] = '='; y += Math.sign(y1 - y); }
    while (x !== x1) { tiles[y][x] = '='; x += Math.sign(x1 - x); }
    tiles[y][x] = '=';
  };
  for (const o of objs) path(10, 10, o.x, o.y + 1);
  path(10, 10, 10, 13);
  // The gates of areas not yet open are shown sealed.
  void st;
  return { id: 'town', w, h, tiles, objs, area: null, start: { x: 10, y: 10 } };
}

export function areaMap(area: Area, st: GameState): FieldMap {
  const w = 44;
  const h = 30;
  const rnd = mulberry(area.seed);
  const tiles: Tile[][] = [];
  for (let y = 0; y < h; y++) {
    const row: Tile[] = [];
    for (let x = 0; x < w; x++) {
      const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1;
      const n1 = noise(x / 5, y / 5, area.seed);
      const n2 = noise(x / 7, y / 7, area.seed + 99);
      const n3 = noise(x / 3, y / 3, area.seed + 7);
      let t: Tile = '.';
      if (n3 > 0.55) t = ',';
      if (n1 > 0.68) t = 'T';
      const wet = area.terrain === 'marsh' ? 0.58 : 0.78;
      if (n2 > wet && area.terrain !== 'rock' && area.terrain !== 'ruins') t = '~';
      if (hash2(x, y, area.seed) < 0.03 && t === '.') t = '*';
      row.push(edge ? 'T' : t);
    }
    tiles.push(row);
  }
  // A winding path from the way in (left) to the boss (right), kept clear.
  const start = { x: 2, y: Math.floor(h / 2) };
  const goal = { x: w - 4, y: 4 + Math.floor(rnd() * (h - 8)) };
  let x = start.x;
  let y = start.y;
  while (x < goal.x || y !== goal.y) {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const yy = y + dy;
      const xx = x + dx;
      if (yy > 0 && yy < h - 1 && xx > 0 && xx < w - 1 && tiles[yy][xx] !== ',') tiles[yy][xx] = tiles[yy][xx] === 'T' || tiles[yy][xx] === '~' ? '.' : tiles[yy][xx];
    }
    tiles[y][x] = '=';
    const r = rnd();
    if (x < goal.x && (r < 0.6 || y === goal.y)) x++;
    else if (y !== goal.y && r < 0.85) y += Math.sign(goal.y - y);
    else y = Math.max(2, Math.min(h - 3, y + (rnd() < 0.5 ? -1 : 1)));
  }
  tiles[y][x] = '=';
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    const t = tiles[goal.y + dy]?.[goal.x + dx];
    if (t && t !== 'E' && goal.x + dx < w - 1 && goal.y + dy > 0 && goal.y + dy < h - 1) tiles[goal.y + dy][goal.x + dx] = '=';
  }
  tiles[start.y][1] = 'E';
  const objs: FieldObj[] = [];
  if (!st.cleared.includes(area.id)) {
    const sp = speciesOf({ species: area.boss.species });
    objs.push({ kind: 'boss', x: goal.x + 1, y: goal.y, model: sp.model, color: sp.color, tints: sp.tints, fx: sp.variant, label: area.boss.name, area: area.id });
  }
  return { id: area.id, w, h, tiles, objs, area, start };
}

// --- drawing --------------------------------------------------------------------------

function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

export function drawTile(ctx: CanvasRenderingContext2D, map: FieldMap, tx: number, ty: number, px: number, py: number, time: number): void {
  const t = map.tiles[ty]?.[tx] ?? 'T';
  const ground = map.area?.ground ?? '#68a850';
  const terrain = map.area?.terrain;
  const cave = terrain === 'rock' || terrain === 'ruins';
  const h = hash2(tx, ty, 3);
  ctx.fillStyle = shade(ground, (h - 0.5) * 0.08);
  ctx.fillRect(px, py, TILE, TILE);
  // speckles
  ctx.fillStyle = shade(ground, -0.18);
  for (let i = 0; i < 4; i++) {
    const sx = hash2(tx * 7 + i, ty, 1) * (TILE - 4);
    const sy = hash2(tx, ty * 7 + i, 2) * (TILE - 4);
    ctx.fillRect(px + sx, py + sy, 3, 2);
  }
  if (t === '=' && terrain === 'ruins') {
    ctx.fillStyle = '#a09a90';
    ctx.fillRect(px, py, TILE, TILE);
    ctx.strokeStyle = '#7a746a';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 1, py + 1, TILE / 2 - 2, TILE / 2 - 2);
    ctx.strokeRect(px + TILE / 2 + 1, py + TILE / 2 + 1, TILE / 2 - 2, TILE / 2 - 2);
    ctx.strokeRect(px + TILE / 2 + 1, py + 1, TILE / 2 - 2, TILE / 2 - 2);
    ctx.strokeRect(px + 1, py + TILE / 2 + 1, TILE / 2 - 2, TILE / 2 - 2);
  } else if (t === '=') {
    ctx.fillStyle = terrain === 'snow' ? '#c8d4e0' : cave ? '#8a7258' : '#c8b07a';
    ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = cave ? '#77614a' : '#b49a64';
    for (let i = 0; i < 3; i++) ctx.fillRect(px + hash2(tx + i, ty, 8) * 40, py + hash2(tx, ty + i, 9) * 40, 6, 4);
  } else if (t === ',') {
    const sway = Math.sin(time / 500 + tx * 0.7 + ty * 0.3) * 2;
    ctx.strokeStyle = cave ? '#4a3a30' : shade(ground, -0.35);
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      const bx = px + 6 + i * 9 + hash2(tx, ty, i) * 4;
      const by = py + 40 - (i % 2) * 14;
      ctx.beginPath();
      ctx.moveTo(bx - 4, by + 6);
      ctx.lineTo(bx + sway, by - 12);
      ctx.lineTo(bx + 4, by + 6);
      ctx.stroke();
    }
  } else if (t === '*') {
    const cols = ['#f06080', '#f0e060', '#ffffff', '#a080f0'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = cols[Math.floor(hash2(tx, ty, i + 20) * 4)];
      ctx.fillRect(px + 8 + hash2(tx, ty, i + 30) * 30, py + 8 + hash2(tx, ty, i + 40) * 30, 5, 5);
    }
  } else if (t === '~') {
    ctx.fillStyle = terrain === 'marsh' ? '#3a5a50' : terrain === 'snow' ? '#8ec4e4' : '#3a78c0';
    ctx.fillRect(px, py, TILE, TILE);
    ctx.strokeStyle = '#7ab4e8';
    ctx.lineWidth = 2;
    for (let i = 0; i < 2; i++) {
      const wy = py + 14 + i * 20;
      const off = ((time / 60 + tx * 13 + i * 20) % TILE);
      ctx.beginPath();
      ctx.moveTo(px + off - 10, wy);
      ctx.quadraticCurveTo(px + off - 5, wy - 4, px + off, wy);
      ctx.stroke();
    }
  } else if (t === 'E') {
    ctx.fillStyle = '#c8b07a';
    ctx.fillRect(px, py, TILE, TILE);
    const g = ctx.createRadialGradient(px + 24, py + 24, 2, px + 24, py + 24, 22);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.5 + 0.2 * Math.sin(time / 300), 'rgba(120,200,255,0.6)');
    g.addColorStop(1, 'rgba(120,200,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(px, py, TILE, TILE);
  }
}

// Trees and rocks are drawn with the figures, sorted by row, so they can stand in front of them.
export function drawTall(ctx: CanvasRenderingContext2D, map: FieldMap, tx: number, ty: number, px: number, py: number): void {
  if ((map.tiles[ty]?.[tx] ?? 'T') !== 'T') return;
  const terrain = map.area?.terrain;
  const cave = terrain === 'rock';
  const h = hash2(tx, ty, 4);
  if (terrain === 'ruins') {
    // A broken pillar.
    const top = py - 10 - h * 22;
    ctx.fillStyle = '#6a6460';
    ctx.fillRect(px + 10, py + TILE - 8, 28, 8);
    ctx.fillStyle = '#b0a898';
    ctx.fillRect(px + 14, top, 20, py + TILE - 8 - top);
    ctx.fillStyle = '#8a8478';
    ctx.fillRect(px + 14, top, 5, py + TILE - 8 - top);
    ctx.fillRect(px + 28, top, 3, py + TILE - 8 - top);
    ctx.fillStyle = '#c8c0b0';
    ctx.beginPath();
    ctx.moveTo(px + 14, top);
    ctx.lineTo(px + 20, top - 6);
    ctx.lineTo(px + 27, top + 2);
    ctx.lineTo(px + 34, top - 4);
    ctx.lineTo(px + 34, top + 3);
    ctx.lineTo(px + 14, top + 3);
    ctx.fill();
    return;
  }
  if (terrain === 'snow') {
    // A pine under snow.
    ctx.fillStyle = '#5a4030';
    ctx.fillRect(px + 21, py + 30, 6, 16);
    for (let i = 0; i < 3; i++) {
      const w = 20 - i * 5;
      const y = py + 32 - i * 13 - h * 4;
      ctx.fillStyle = '#2a5a48';
      ctx.beginPath();
      ctx.moveTo(px + 24 - w, y);
      ctx.lineTo(px + 24, y - 18);
      ctx.lineTo(px + 24 + w, y);
      ctx.fill();
      ctx.fillStyle = '#f4f8ff';
      ctx.beginPath();
      ctx.moveTo(px + 24 - w * 0.55, y - 8);
      ctx.lineTo(px + 24, y - 18);
      ctx.lineTo(px + 24 + w * 0.55, y - 8);
      ctx.fill();
    }
    return;
  }
  if (cave) {
    ctx.fillStyle = '#5a4a40';
    ctx.beginPath();
    ctx.moveTo(px + 2, py + TILE);
    ctx.lineTo(px + 10 + h * 8, py + 4 - h * 10);
    ctx.lineTo(px + 34, py + 2);
    ctx.lineTo(px + TILE - 2, py + TILE);
    ctx.fill();
    ctx.fillStyle = '#7a6a5a';
    ctx.beginPath();
    ctx.moveTo(px + 10 + h * 8, py + 4 - h * 10);
    ctx.lineTo(px + 34, py + 2);
    ctx.lineTo(px + 26, py + 26);
    ctx.fill();
    return;
  }
  const dark = map.area?.terrain === 'forest' || map.area?.terrain === 'marsh';
  ctx.fillStyle = '#6a4a2a';
  ctx.fillRect(px + 20, py + 26, 8, 20);
  const r = 18 + h * 5;
  ctx.fillStyle = dark ? '#1f4a26' : '#2e6a30';
  ctx.beginPath();
  ctx.arc(px + 24, py + 18 - h * 6, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = dark ? '#2e6234' : '#448a40';
  ctx.beginPath();
  ctx.arc(px + 18, py + 12 - h * 6, r * 0.55, 0, Math.PI * 2);
  ctx.fill();
}

export function drawGate(ctx: CanvasRenderingContext2D, px: number, py: number, open: boolean, time: number, hue: string): void {
  ctx.fillStyle = '#8a8a98';
  ctx.fillRect(px + 2, py - 30, 10, 74);
  ctx.fillRect(px + TILE - 12, py - 30, 10, 74);
  ctx.fillRect(px - 2, py - 38, TILE + 4, 12);
  ctx.fillStyle = '#6a6a78';
  ctx.fillRect(px + 2, py - 26, 10, 4);
  ctx.fillRect(px + TILE - 12, py - 26, 10, 4);
  if (open) {
    const g = ctx.createLinearGradient(px, py - 26, px, py + 44);
    const a = 0.55 + 0.25 * Math.sin(time / 250);
    g.addColorStop(0, `rgba(255,255,255,${a})`);
    g.addColorStop(1, hue);
    ctx.fillStyle = g;
    ctx.fillRect(px + 12, py - 26, TILE - 24, 70);
  } else {
    ctx.fillStyle = '#3a3a44';
    ctx.fillRect(px + 12, py - 26, TILE - 24, 70);
    ctx.fillStyle = '#c0a040';
    ctx.fillRect(px + 20, py + 4, 8, 8);
  }
}

export interface Walker {
  x: number;
  y: number;
  fromX: number;
  fromY: number;
  t: number; // 0..1 along the step
  facing: Facing;
}

export function walkerPos(w: Walker): { x: number; y: number } {
  return { x: w.fromX + (w.x - w.fromX) * w.t, y: w.fromY + (w.y - w.fromY) * w.t };
}

export function drawFigure(ctx: CanvasRenderingContext2D, model: string, color: string, facing: Facing, px: number, py: number, time: number, moving: boolean, tints?: Record<string, string>, fx?: string): void {
  const spr = getSprite(model, color, facing, { kind: 'idle', time: moving ? time * 2 : time }, tints, fx);
  if (spr) ctx.drawImage(spr, px, py + TILE - spr.height + 6);
}

export function isSolid(map: FieldMap, x: number, y: number): boolean {
  const t = map.tiles[y]?.[x];
  return !t || SOLID.has(t);
}

export function objAt(map: FieldMap, x: number, y: number): FieldObj | undefined {
  return map.objs.find((o) => o.x === x && o.y === y);
}
