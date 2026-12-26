import { type FieldMap, TILE, isSolid, reachable } from './Field';
import type { GameState } from './State';

// The floor as far as it has been seen on this outing, laid see-through over the view: the ground tinted blue with a
// faint edge, and marks for the stairs and what has been come across. (The way the roguelike shows its floors.)

export const MAP_COLOR = { next: '#ffd23c', back: '#f4f4ff', item: '#ff9a3c', folk: '#6ee68c', boss: '#ff5050', spring: '#50e0ff', secret: '#e08cff' };
const CELL_MOST = 20; // (a small floor is not blown up to fill the view)
const MARK_LEAST = 13; // px, so that a mark can be told on a phone

const KEY = 'monster-tamer-map';
let on = true;
try { on = localStorage.getItem(KEY) !== 'off'; } catch { /* (no storage: shown) */ }
export const mapShown = (): boolean => on;
export function toggleMap(): void {
  on = !on;
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* (only not remembered) */ }
}

// What has been seen is kept with the outing, a bit a tile, four tiles to a letter.
export function packSeen(seen: Uint8Array): string {
  let s = '';
  for (let i = 0; i < seen.length; i += 4) s += (seen[i] | ((seen[i + 1] ?? 0) << 1) | ((seen[i + 2] ?? 0) << 2) | ((seen[i + 3] ?? 0) << 3)).toString(16);
  return s;
}
export function unpackSeen(s: string | undefined, size: number): Uint8Array {
  const seen = new Uint8Array(size);
  if (s?.length === Math.ceil(size / 4)) for (let i = 0; i < size; i++) seen[i] = (parseInt(s[i >> 2], 16) >> (i & 3)) & 1;
  return seen;
}

interface Sheet { map: FieldMap; loot: GameState['loot']; seen: Uint8Array; ways: Uint8Array; at: string; turn: number; pic: HTMLCanvasElement; key: string; cell: number; ox: number; oy: number }
let sheet: Sheet | null = null;

function sheetOf(map: FieldMap, st: GameState): Sheet {
  if (sheet?.map === map && sheet.loot === st.loot) return sheet;
  const ways = new Uint8Array(map.w * map.h);
  for (const s of reachable(map)) ways[s.y * map.w + s.x] = 1;
  sheet = { map, loot: st.loot, seen: unpackSeen(st.loot?.mapped?.[map.floor], map.w * map.h), ways, at: '', turn: 0, pic: sheet?.pic ?? document.createElement('canvas'), key: '', cell: 0, ox: 0, oy: 0 };
  return sheet;
}

// What is on the screen from where the player stands (x, y) has been seen.
export function lookAround(map: FieldMap, st: GameState, x: number, y: number, W: number, H: number): void {
  const s = sheetOf(map, st);
  const at = `${x},${y},${W}`;
  if (s.at === at) return;
  s.at = at;
  const from = (p: number, view: number, size: number) => (size < view ? 0 : Math.max(0, Math.min(size - view, (p + 0.5) * TILE - view / 2)) / TILE);
  const left = from(x, W, map.w * TILE);
  const top = from(y, H, map.h * TILE);
  let more = false;
  // (a tile counts once its middle is in the picture)
  for (let ty = Math.ceil(top - 0.5); ty <= top + H / TILE - 0.5 && ty < map.h; ty++) {
    for (let tx = Math.ceil(left - 0.5); tx <= left + W / TILE - 0.5 && tx < map.w; tx++) {
      if (!s.seen[ty * map.w + tx]) { s.seen[ty * map.w + tx] = 1; more = true; }
    }
  }
  if (!more) return;
  s.turn++;
  if (st.loot) (st.loot.mapped ??= {})[map.floor] = packSeen(s.seen);
}

function paint(s: Sheet, W: number, H: number): void {
  const { map, seen, ways } = s;
  Object.assign(s.pic, { width: W, height: H }); // (which clears it too)
  const g = s.pic.getContext('2d')!;
  const cell = (s.cell = Math.max(2, Math.min(CELL_MOST, Math.floor(Math.min(W / map.w, H / map.h)))));
  const ox = (s.ox = Math.floor((W - map.w * cell) / 2));
  const oy = (s.oy = Math.floor((H - map.h * cell) / 2));
  const known = (x: number, y: number) => x >= 0 && y >= 0 && x < map.w && y < map.h && !!seen[y * map.w + x];
  const open = (x: number, y: number) => known(x, y) && !isSolid(map, x, y) && !!ways[y * map.w + x];
  // (every tile of a kind goes into one path and is filled at once: this is done anew at most steps onto new ground)
  const fill = (color: string, add: (x: number, y: number, px: number, py: number) => void) => {
    g.beginPath();
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) if (known(x, y)) add(x, y, ox + x * cell, oy + y * cell);
    g.fillStyle = color;
    g.fill();
  };
  fill('rgba(30, 90, 230, 0.38)', (x, y, px, py) => { if (map.tiles[y][x] === '~') g.rect(px, py, cell, cell); });
  fill('rgba(30, 90, 170, 0.27)', (x, y, px, py) => { if (open(x, y)) g.rect(px, py, cell, cell); });
  // (the edge light on dark, to be seen on snow as well as in the woods)
  for (const [wide, color] of [[3, 'rgba(10, 40, 90, 0.55)'], [2, 'rgba(180, 230, 255, 0.85)']] as const) {
    fill(color, (x, y, px, py) => {
      if (!open(x, y)) return;
      if (!open(x, y - 1)) g.rect(px, py, cell, wide);
      if (!open(x, y + 1)) g.rect(px, py + cell - wide, cell, wide);
      if (!open(x - 1, y)) g.rect(px, py, wide, cell);
      if (!open(x + 1, y)) g.rect(px + cell - wide, py, wide, cell);
    });
  }
  // The marks, each kind with a shape of its own as well as a color.
  const size = Math.max(MARK_LEAST, cell);
  const mark = (x: number, y: number, color: string, shape: (r: number) => void) => {
    g.save();
    g.translate(ox + (x + 0.5) * cell, oy + (y + 0.5) * cell);
    g.beginPath();
    shape(size / 2);
    g.lineWidth = 3;
    g.lineJoin = 'round';
    g.strokeStyle = 'rgba(0, 0, 0, 0.8)';
    g.stroke();
    g.fillStyle = color;
    g.fill();
    g.restore();
  };
  const square = (r: number) => g.rect(-r, -r, r * 2, r * 2);
  const round = (r: number) => g.arc(0, 0, r * 0.7, 0, Math.PI * 2);
  const gem = (r: number) => { g.moveTo(0, -r); g.lineTo(r, 0); g.lineTo(0, r); g.lineTo(-r, 0); g.closePath(); };
  // Stairs: a square with an arrow, down to the next floor or up on the way back.
  const stairs = (x: number, y: number, color: string, down: boolean) => {
    mark(x, y, color, (r) => square(r + 1));
    const r = (size / 2) * (down ? 0.65 : -0.65);
    g.fillStyle = '#202030';
    g.beginPath();
    const cx = ox + (x + 0.5) * cell;
    const cy = oy + (y + 0.5) * cell;
    g.moveTo(cx - r, cy - r * 0.6);
    g.lineTo(cx + r, cy - r * 0.6);
    g.lineTo(cx, cy + r * 0.8);
    g.fill();
  };
  for (const o of map.objs) {
    if (!known(o.x, o.y)) continue;
    if (o.kind === 'item') mark(o.x, o.y, MAP_COLOR.item, gem);
    else if (o.kind === 'boss') mark(o.x, o.y, MAP_COLOR.boss, (r) => g.arc(0, 0, r, 0, Math.PI * 2));
    else if (o.kind === 'spring') mark(o.x, o.y, MAP_COLOR.spring, round);
    else if (o.kind === 'secret') { if (o.label) mark(o.x, o.y, MAP_COLOR.secret, gem); } // (not given away before it is found)
    else mark(o.x, o.y, MAP_COLOR.folk, round);
  }
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
    const t = map.tiles[y][x];
    if (!known(x, y)) continue;
    if (t === '>') stairs(x, y, MAP_COLOR.next, true);
    else if (t === '<' || t === 'E') stairs(x, y, MAP_COLOR.back, false);
  }
}

// The map over the view, and a ring that pulses gently where the player is (at: in tiles).
export function drawFloorMap(ctx: CanvasRenderingContext2D, map: FieldMap, st: GameState, at: { x: number; y: number }, time: number): void {
  if (!on) return;
  const s = sheetOf(map, st);
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  // (painted anew only when more is seen, or something on it is gone or found)
  const key = `${s.turn}|${W}x${H}|${map.objs.length}|${map.objs.filter((o) => o.label).length}`;
  if (s.key !== key) { s.key = key; paint(s, W, H); }
  ctx.drawImage(s.pic, 0, 0);
  const cx = s.ox + (at.x + 0.5) * s.cell;
  const cy = s.oy + (at.y + 0.5) * s.cell;
  const r = Math.max(8, s.cell * 0.65);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = `rgba(255, 255, 255, ${0.8 + 0.2 * Math.sin(time / 220)})`;
  ctx.stroke();
}
