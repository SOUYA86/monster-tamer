import { AREAS, SPECIES_BY_ID, type Area, floorLevels } from './data';
import { getSprite } from '../engine/Sprite';
import { speciesOf } from './Monster';
import type { Folk, GameState, Loot } from './State';
import { rollLoot } from './items';
import type { Facing } from '../engine/Color';

// The map you walk: the town (a fixed layout) and each area (made from the area's seed, so it is
// the same every visit). Tile-based moves with a smooth slide; the party's lead monster follows.

export const TILE = 48;
export const VIEW_W = 15;
export const VIEW_H = 11;

// '.' grass  ',' tall grass (encounters)  '=' path  '*' flowers  'T' tree / rock  '~' water  'E' way back to town
// '>' stairs to the next floor  '<' stairs back
type Tile = '.' | ',' | '=' | '*' | 'T' | '~' | 'E' | '>' | '<';
const SOLID = new Set<Tile>(['T', '~']);

export type ObjKind = 'gate' | 'healer' | 'ranch' | 'breeder' | 'boss' | 'sign' | 'shop' | 'portal' | 'spring' | 'item' | 'nurse' | 'peddler' | 'tamer';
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
  loot?: Loot;
  folk?: Folk;
}

export interface FieldMap {
  id: string;
  w: number;
  h: number;
  tiles: Tile[][];
  objs: FieldObj[];
  area: Area | null;
  floor: number; // 0 in town
  start: { x: number; y: number };
  end: { x: number; y: number }; // beside the stairs on (where you come out when climbing back)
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
  return { id: 'town', w, h, tiles, objs, area: null, floor: 0, start: { x: 10, y: 10 }, end: { x: 10, y: 10 } };
}

// --- an area's floors -----------------------------------------------------------------
// Each floor is a set of clearings on a grid, joined by winding ways: the way in at one, the stairs on in the one
// farthest from it, dead ends besides. The last floor is the boss's, with a spring before it. A floor is made
// from the area's seed, so it is the same every visit; only what lies on the ground changes.

interface Plan {
  w: number;
  h: number;
  tiles: Tile[][];
  start: { x: number; y: number };
  end: { x: number; y: number };
  nooks: Array<{ x: number; y: number }>; // the middles of the dead ends
}

const CELL_W = 11;
const CELL_H = 9;

function plan(area: Area, floor: number): Plan {
  if (floor >= area.floors) return bossPlan(area);
  // The first lay-out whose stairs are a fair walk away (and can be walked to).
  const far = AREAS[0] === area ? 32 : 52;
  let best: Plan | null = null;
  let most = -1;
  for (let k = 0; k < 24 && most < far; k++) {
    const p = floorPlan(area, floor, area.seed + floor * 1000 + k * 77);
    const d = steps(p, p.start, p.end);
    if (d > most) { best = p; most = d; }
  }
  return best!;
}

// How many steps from one tile to another (-1: no way).
function steps(p: Plan, a: { x: number; y: number }, b: { x: number; y: number }): number {
  const dist = new Map<number, number>([[a.y * p.w + a.x, 0]]);
  for (const [at, d] of dist) {
    if (at === b.y * p.w + b.x) return d;
    for (const to of [at - 1, at + 1, at - p.w, at + p.w]) if (!dist.has(to) && !SOLID.has(p.tiles[Math.floor(to / p.w)][to % p.w])) dist.set(to, d + 1);
  }
  return -1;
}

function ground(seed: number, x: number, y: number): Tile {
  if (noise(x / 3, y / 3, seed + 7) > 0.56) return ',';
  return hash2(x, y, seed) < 0.03 ? '*' : '.';
}

function floorPlan(area: Area, floor: number, seed: number): Plan {
  const rnd = mulberry(seed);
  const first = AREAS[0] === area;
  const gw = first ? 3 : 4;
  const gh = first && floor === 1 ? 2 : 3;
  const w = gw * CELL_W + 2;
  const h = gh * CELL_H + 2;
  const tiles: Tile[][] = Array.from({ length: h }, () => Array<Tile>(w).fill('T'));
  const keep = new Set<number>(); // tiles nothing may stand in
  const dig = (x: number, y: number, hold: boolean) => {
    if (x < 1 || y < 1 || x > w - 2 || y > h - 2) return;
    if (tiles[y][x] === 'T') tiles[y][x] = ground(seed, x, y);
    if (hold) keep.add(y * w + x);
  };
  const rooms = Array.from({ length: gw * gh }, (_, i) => ({
    i,
    x: 1 + (i % gw) * CELL_W + 4 + Math.floor(rnd() * 3),
    y: 1 + Math.floor(i / gw) * CELL_H + 3 + Math.floor(rnd() * 3),
    rx: 3 + rnd() * 1.8,
    ry: 2.4 + rnd() * 1.4,
    links: [] as number[],
  }));
  for (const c of rooms) {
    for (let y = -5; y <= 5; y++) for (let x = -6; x <= 6; x++) {
      const core = Math.abs(x) <= 2 && Math.abs(y) <= 2;
      const ragged = 0.75 + noise((c.x + x) / 2, (c.y + y) / 2, seed + 31) * 0.6;
      if (core || (x / (c.rx + 0.5)) ** 2 + (y / (c.ry + 0.5)) ** 2 < ragged) dig(c.x + x, c.y + y, core);
    }
  }
  // Join them: a tree grown at random from the first, then a way or two more.
  const beside = (i: number) => [i % gw > 0 ? i - 1 : -1, i % gw < gw - 1 ? i + 1 : -1, i - gw, i + gw].filter((n) => n >= 0 && n < gw * gh);
  const join = (a: number, b: number) => {
    rooms[a].links.push(b);
    rooms[b].links.push(a);
    const A = rooms[a];
    const B = rooms[b];
    let { x, y } = A;
    const across = Math.abs(a - b) === 1;
    while (x !== B.x || y !== B.y) {
      for (const [ox, oy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) dig(x + ox, y + oy, true);
      // Wanders: turns off early or late, not at the corner.
      const dx = Math.sign(B.x - x);
      const dy = Math.sign(B.y - y);
      if (dx && (!dy || (across ? rnd() < 0.8 : rnd() < 0.25))) x += dx;
      else y += dy;
    }
  };
  const from = Math.floor(rnd() * gh) * gw; // the way in is on the left
  const done = [from];
  const stack = [from];
  while (stack.length) {
    const at = stack[stack.length - 1];
    const next = beside(at).filter((n) => !done.includes(n));
    if (!next.length) { stack.pop(); continue; }
    const n = next[Math.floor(rnd() * next.length)];
    join(at, n);
    done.push(n);
    stack.push(n);
    if (rnd() < 0.35) stack.unshift(stack.pop()!); // (branches, rather than one long way)
  }
  const dist = new Map<number, number>([[from, 0]]);
  const queue = [from];
  for (const at of queue) for (const n of rooms[at].links) if (!dist.has(n)) { dist.set(n, dist.get(at)! + 1); queue.push(n); }
  const to = queue.reduce((a, b) => (dist.get(b)! > dist.get(a)! ? b : a));
  const nooks = rooms.filter((c) => c.links.length === 1 && c.i !== from && c.i !== to).map(({ x, y }) => ({ x, y }));
  // A loop, where it does not cut the way to the stairs short.
  for (let k = 0; k < 2; k++) {
    const a = Math.floor(rnd() * rooms.length);
    const b = beside(a).find((n) => !rooms[a].links.includes(n) && Math.abs(dist.get(n)! - dist.get(a)!) <= 2);
    if (b !== undefined && ![a, b].includes(to) && ![a, b].includes(from)) join(a, b);
  }
  // Woods, rocks and pools, where nothing is kept clear.
  const wet = area.terrain === 'marsh' ? 0.56 : area.terrain === 'rock' || area.terrain === 'ruins' ? 2 : 0.7;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    if (keep.has(y * w + x) || tiles[y][x] === 'T') continue;
    if (noise(x / 4, y / 4, seed + 99) > wet) tiles[y][x] = '~';
    else if (hash2(x, y, seed + 5) < 0.09) tiles[y][x] = 'T';
  }
  const a = rooms[from];
  const b = rooms[to];
  tiles[a.y - 2][a.x - 2] = floor === 1 ? 'E' : '<';
  tiles[b.y - 2][b.x - 2] = '>';
  return { w, h, tiles, start: { x: a.x - 1, y: a.y - 1 }, end: { x: b.x - 1, y: b.y - 1 }, nooks };
}

function bossPlan(area: Area): Plan {
  const w = 21;
  const h = 13;
  const mid = 6;
  const tiles: Tile[][] = [];
  for (let y = 0; y < h; y++) {
    const row: Tile[] = [];
    for (let x = 0; x < w; x++) {
      const ring = ((x - 10) / 9.4) ** 2 + ((y - mid) / 5.4) ** 2;
      row.push(ring > 1 ? 'T' : ground(area.seed, x, y) === '*' ? '*' : '.');
    }
    tiles.push(row);
  }
  for (let x = 2; x <= 17; x++) tiles[mid][x] = '=';
  for (let y = mid - 1; y <= mid + 1; y++) for (let x = 14; x <= 17; x++) tiles[y][x] = '=';
  tiles[mid][2] = '<';
  return { w, h, tiles, start: { x: 3, y: mid }, end: { x: 3, y: mid }, nooks: [] };
}
const SPRING = { x: 6, y: 4 };
const THRONE = { x: 17, y: 6 };

// What lies about and who is met on every floor for one outing: four things or more a floor, at least three of them
// items, most in the dead ends; and one or two people, each kind met at least once on the way down.
export function scatterLoot(area: Area): NonNullable<GameState['loot']> {
  const tier = AREAS.indexOf(area);
  const floors: Record<number, Loot[]> = {};
  const folk: Record<number, Folk[]> = {};
  const far = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  const pick = <T>(list: T[]): T | undefined => list[Math.floor(Math.random() * list.length)];
  const kinds = (['nurse', 'peddler', 'tamer'] as const).map((k) => [Math.random(), k] as const).sort((a, b) => a[0] - b[0]).map(([, k]) => k);
  for (let f = 1; f <= area.floors; f++) {
    const last = f === area.floors;
    const p = plan(area, f);
    const spots = reachable(p).filter((s) => !'<>E='.includes(p.tiles[s.y][s.x]) && far(s, p.start) > 4 && far(s, p.end) > 3 && (!last || (far(s, THRONE) > 3 && far(s, SPRING) > 1)));
    // People stand where there is room to pass on every side.
    const people: Folk[] = [];
    const roomy = spots.filter((s) => [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => { const t = p.tiles[s.y + dy]?.[s.x + dx]; return t && !SOLID.has(t); })));
    const who: Folk['kind'][] = last ? ['peddler'] : [kinds[(f - 1) % 3]];
    if (!last && Math.random() < 0.45) who.push(pick((['nurse', 'peddler', 'tamer'] as const).filter((k) => k !== who[0]))!);
    for (const kind of who) {
      const s = pick(roomy.filter((x) => !people.some((o) => far(o, x) < 5)));
      if (!s) continue;
      const one: Folk = { kind, x: s.x, y: s.y, look: Math.floor(Math.random() * 1000) };
      if (kind === 'tamer') one.team = tamerTeam(area, f);
      people.push(one);
    }
    const list: Loot[] = [];
    const n = last ? 2 : 4 + Math.floor(Math.random() * 3);
    const free = spots.filter((s) => !people.some((o) => o.x === s.x && o.y === s.y));
    for (let i = 0; i < n; i++) {
      const nook = i < p.nooks.length && Math.random() < 0.8 ? p.nooks[i] : null;
      const apart = free.filter((s) => !list.some((l) => far(l, s) < 2));
      const s = pick(nook ? apart.filter((x) => far(x, nook) <= 3) : apart) ?? pick(apart);
      if (s) list.push({ x: s.x, y: s.y, ...rollLoot(tier, i >= 3) });
    }
    floors[f] = list;
    folk[f] = people;
  }
  return { area: area.id, floors, folk };
}

// A tamer's three: the area's own monsters, the better ones likelier, raised rather than wild.
function tamerTeam(area: Area, floor: number): NonNullable<Folk['team']> {
  const [, hi] = floorLevels(area, floor);
  // (a wild one is at -18; farther on, tamers have bred theirs for generations, as the player will have)
  const tier = AREAS.indexOf(area);
  const plus = tier < 3 ? -4 : (tier - 2) * 5;
  const pool = area.encounters.map(([id, w]) => [id, w * SPECIES_BY_ID[id].rank] as const);
  const total = pool.reduce((n, [, w]) => n + w, 0);
  return [0, 1, 2].map((i) => {
    let x = Math.random() * total;
    const id = (pool.find(([, w]) => (x -= w) <= 0) ?? pool[0])[0];
    return [id, hi + (i === 0 ? 1 : 0), plus];
  });
}

const LOOKS = [['adventurer', '#3a8a6a', 'カイ'], ['rival', '#a04a4a', 'ミオ'], ['adventurer', '#8a5ab0', 'ゲン'], ['rival', '#4a70b0', 'ナギ'], ['adventurer', '#b08030', 'トウカ'], ['rival', '#5a8a40', 'ソラ']] as const;
export function tamerName(f: Folk): string {
  return `まもの使い${LOOKS[f.look % LOOKS.length][2]}`;
}
function folkObj(f: Folk): FieldObj {
  const at = { kind: f.kind, x: f.x, y: f.y, folk: f };
  if (f.kind === 'nurse') return { ...at, model: 'priest', color: '#90c8d8', label: '旅の神官' };
  if (f.kind === 'peddler') return { ...at, model: 'gambler', color: '#4a8a5a', label: '行商人' };
  const [model, color] = LOOKS[f.look % LOOKS.length];
  return { ...at, model, color, label: tamerName(f) };
}

// Every tile that can be walked to from the way in.
export function reachable(p: { w: number; h: number; tiles: string[][]; start: { x: number; y: number } }): Array<{ x: number; y: number }> {
  const seen = new Set<number>([p.start.y * p.w + p.start.x]);
  const out = [p.start];
  for (const at of out) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = at.x + dx;
      const y = at.y + dy;
      const t = p.tiles[y]?.[x];
      if (!t || SOLID.has(t as Tile) || seen.has(y * p.w + x)) continue;
      seen.add(y * p.w + x);
      out.push({ x, y });
    }
  }
  return out;
}

export function areaMap(area: Area, st: Pick<GameState, 'cleared' | 'loot'>, floor = 1): FieldMap {
  const p = plan(area, floor);
  const objs: FieldObj[] = [];
  if (floor >= area.floors) {
    objs.push({ kind: 'spring', ...SPRING, label: 'いやしの泉' });
    if (!st.cleared.includes(area.id)) {
      const sp = speciesOf({ species: area.boss.species });
      objs.push({ kind: 'boss', ...THRONE, model: sp.model, color: sp.color, tints: sp.tints, fx: sp.variant, label: area.boss.name, area: area.id });
    } else openWayHome(p.tiles);
  }
  if (st.loot?.area === area.id) for (const l of st.loot.floors[floor] ?? []) objs.push({ kind: 'item', x: l.x, y: l.y, loot: l });
  if (st.loot?.area === area.id) for (const f of st.loot.folk?.[floor] ?? []) objs.push(folkObj(f));
  return { id: area.id, w: p.w, h: p.h, tiles: p.tiles, objs, area, floor, start: p.start, end: p.end };
}

// The boss beaten, a way straight back to town stands where it was.
export function openWayHome(tiles: Tile[][]): void {
  tiles[THRONE.y][THRONE.x] = 'E';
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
  } else if (t === '>' || t === '<') {
    // Stairs: into the dark to go on, up into the light to go back.
    const on = t === '>';
    ctx.fillStyle = '#4a4650';
    ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
    for (let i = 0; i < 5; i++) {
      const v = on ? 190 - i * 38 : 90 + i * 34;
      ctx.fillStyle = `rgb(${v},${v - 6},${v - 18})`;
      ctx.fillRect(px + 6 + (on ? i * 2 : 8 - i * 2), py + 5 + i * 8, TILE - 12 - (on ? i * 4 : 16 - i * 4), 6);
    }
    const a = 0.35 + 0.25 * Math.sin(time / 320);
    ctx.strokeStyle = on ? `rgba(255,220,110,${a + 0.2})` : `rgba(170,210,255,${a})`;
    ctx.lineWidth = 3;
    ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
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

// Something on the ground: a tied pouch, with a glint now and then.
export function drawLoot(ctx: CanvasRenderingContext2D, px: number, py: number, time: number): void {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(px + 24, py + 40, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a3818';
  ctx.beginPath();
  ctx.arc(px + 24, py + 30, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b87a3a';
  ctx.beginPath();
  ctx.arc(px + 24, py + 30, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(px + 18, py + 12, 12, 8);
  ctx.fillStyle = '#e0b060';
  ctx.fillRect(px + 16, py + 25, 4, 7);
  ctx.fillStyle = '#f0e0a0';
  ctx.fillRect(px + 17, py + 18, 14, 3);
  const k = ((time + px * 7) % 1600) / 1600;
  if (k < 0.3) {
    const r = Math.sin((k / 0.3) * Math.PI) * 9;
    ctx.fillStyle = '#fffbe0';
    ctx.fillRect(px + 33 - r, py + 19, r * 2, 2);
    ctx.fillRect(px + 32, py + 20 - r, 2, r * 2);
  }
}

// The spring before a boss: a stone ring of shining water.
export function drawSpring(ctx: CanvasRenderingContext2D, px: number, py: number, time: number): void {
  const oval = (rx: number, ry: number, fill: string, dy = 0) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(px + 24, py + 28 + dy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  oval(27, 19, '#77727e', 3);
  oval(27, 19, '#b4b0bc');
  oval(21, 13, '#3aa0d8');
  oval(15 + Math.sin(time / 400) * 2, 8, 'rgba(190,240,255,0.55)');
  for (let i = 0; i < 4; i++) {
    const k = (time / 1500 + i / 4) % 1;
    ctx.fillStyle = `rgba(220,250,255,${1 - k})`;
    ctx.fillRect(px + 12 + i * 8, py + 24 - k * 34, 3, 3);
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
