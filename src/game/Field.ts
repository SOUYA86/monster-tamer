import { AREAS, SPECIES_BY_ID, type Area, fitting, floorLevels, sizeOf, tierOf } from './data';
import { getSprite, hasLegs } from '../engine/Sprite';
import { speciesOf } from './Monster';
import type { Folk, GameState, Loot } from './State';
import { rollLoot } from './items';
import type { Facing } from '../engine/Color';

// The map you walk: the town (a fixed layout) and each area (made from the area's seed, so it is
// the same every visit). Tile-based moves with a smooth slide; the whole party follows in a line.

export const TILE = 48;
export const VIEW_W = 15;
export const VIEW_H = 11;

// '.' grass  ',' tall grass (encounters)  '=' path  '*' flowers  'T' tree / rock  '~' water  'E' way back to town
// '>' stairs to the next floor  '<' stairs back
type Tile = '.' | ',' | '=' | '*' | 'T' | '~' | 'E' | '>' | '<';
const SOLID = new Set<Tile>(['T', '~']);

export type ObjKind = 'boss' | 'spring' | 'item' | 'nurse' | 'peddler' | 'tamer' | 'talker' | 'secret';
export interface FieldObj {
  kind: ObjKind;
  x: number;
  y: number;
  model?: string;
  color?: string;
  tints?: Record<string, string>;
  fx?: string; // a variant's marks (its form's id)
  size?: number; // of the boss (sizeOf)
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
  floor: number; // from 1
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
  const tier = tierOf(area);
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
    if (f === 1 && area.talk) who.push('talker');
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
  const tier = tierOf(area);
  const plus = tier < 3 ? -4 : Math.min(area.hard ? tier * 2 + 2 : 99, (tier - 2) * 5);
  const pool = area.encounters.map(([id, w]) => [id, w * SPECIES_BY_ID[id].rank] as const);
  const total = pool.reduce((n, [, w]) => n + w, 0);
  const team = [0, 1, 2].map((i): [string, number, number] => {
    let x = Math.random() * total;
    const id = (pool.find(([, w]) => (x -= w) <= 0) ?? pool[0])[0];
    return [id, hi + (i === 0 ? 1 : 0), plus];
  });
  return fitting(team, 3, ([id]) => sizeOf(SPECIES_BY_ID[id]));
}

const LOOKS = [['adventurer', '#3a8a6a', 'カイ'], ['rival', '#a04a4a', 'ミオ'], ['adventurer', '#8a5ab0', 'ゲン'], ['rival', '#4a70b0', 'ナギ'], ['adventurer', '#b08030', 'トウカ'], ['rival', '#5a8a40', 'ソラ']] as const;
export function tamerName(f: Folk): string {
  return `まもの使い${LOOKS[f.look % LOOKS.length][2]}`;
}
function folkObj(f: Folk): FieldObj {
  const at = { kind: f.kind, x: f.x, y: f.y, folk: f };
  if (f.kind === 'nurse') return { ...at, model: 'priest', color: '#90c8d8', label: '旅の神官' };
  if (f.kind === 'peddler') return { ...at, model: 'gambler', color: '#4a8a5a', label: '行商人' };
  if (f.kind === 'talker') return { ...at, model: 'seer', color: '#8a7a50', label: '旅の人' };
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

// A hidden way in: a tree or rock at the end of a dead end, on the floor where another land is said to lie. It looks like
// any other, but for a glint now and then.
function secretSpot(p: Plan): { x: number; y: number } | null {
  const open = reachable(p).filter((s) => !'<>E'.includes(p.tiles[s.y][s.x]));
  const far = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  const nook = p.nooks[0] ?? open.reduce((a, b) => (far(b, p.start) + far(b, p.end) > far(a, p.start) + far(a, p.end) ? b : a));
  // (stood below, so that it can be seen well)
  const spots = open.filter((s) => p.tiles[s.y - 1][s.x] === 'T').sort((a, b) => far(a, nook) - far(b, nook));
  return spots.length ? { x: spots[0].x, y: spots[0].y - 1 } : null;
}

// Whether a land's boss is there to be met.
export function bossThere(area: Area, st: Pick<GameState, 'cleared' | 'joined' | 'loot'>): boolean {
  if (area.kind === 'key' && st.loot?.area === area.id && st.loot.beaten) return false; // (once a visit)
  return !!area.again || !st.cleared.includes(area.id) || (!!area.joins && !st.joined?.includes(area.id));
}

export function areaMap(area: Area, st: Pick<GameState, 'cleared' | 'loot' | 'joined' | 'known'>, floor = 1): FieldMap {
  const p = plan(area, floor);
  const objs: FieldObj[] = [];
  if (floor >= area.floors) {
    objs.push({ kind: 'spring', ...SPRING, label: 'いやしの泉' });
    if (bossThere(area, st)) {
      const sp = speciesOf({ species: area.boss.species });
      objs.push({ kind: 'boss', ...THRONE, model: sp.model, color: sp.color, tints: sp.tints, fx: sp.variant, size: sizeOf(sp), label: area.boss.name, area: area.id });
    } else openWayHome(p.tiles);
  }
  if (st.loot?.area === area.id) for (const l of st.loot.floors[floor] ?? []) objs.push({ kind: 'item', x: l.x, y: l.y, loot: l });
  if (st.loot?.area === area.id) for (const f of st.loot.folk?.[floor] ?? []) objs.push(folkObj(f));
  for (const a of AREAS) if (a.host?.[0] === area.id && a.host[1] === floor) {
    const at = secretSpot(p);
    if (at) objs.push({ kind: 'secret', ...at, area: a.id, label: st.known?.includes(a.id) ? a.name : undefined });
  }
  return { id: area.id, w: p.w, h: p.h, tiles: p.tiles, objs, area, floor, start: p.start, end: p.end };
}

// The boss beaten, a way straight back to town stands where it was.
export function openWayHome(tiles: Tile[][]): void {
  tiles[THRONE.y][THRONE.x] = 'E';
}

// --- drawing --------------------------------------------------------------------------

// The ground of a map is painted once into a picture of the whole map (soft patches of color, paths and shores with
// rounded edges, flowers, pebbles, the shadows of trees) and kept; what moves -- tall grass in the wind, ripples,
// the stairs' glow -- is drawn over it each frame.

type Rgb = [number, number, number];
const rgbOf = (hex: string): Rgb => {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
const tone = (c: Rgb, k: number): Rgb => c.map((v) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)))) as Rgb;
const css = (c: Rgb, a = 1): string => (a >= 1 ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`);
const TOWN_GROUND = '#68a850';

function seedOf(map: FieldMap): number {
  let h = 7;
  for (const ch of map.id + map.floor) h = (Math.imul(h, 31) + ch.charCodeAt(0)) | 0;
  return Math.abs(h) % 9973;
}

// What a path or a pool joins up with on each side (so the edges round off only where it meets the ground).
const PATHLIKE = new Set<string>(['=', 'E', '>', '<']);
function sides(map: FieldMap, x: number, y: number, like: (t: string) => boolean): { n: boolean; s: boolean; w: boolean; e: boolean } {
  const at = (dx: number, dy: number) => {
    const t = map.tiles[y + dy]?.[x + dx];
    return t === undefined ? true : like(t);
  };
  return { n: at(0, -1), s: at(0, 1), w: at(-1, 0), e: at(1, 0) };
}

// A tile's share of a rounded shape: pulled in by `inset` on the sides that do not join, corners rounded where two
// such sides meet.
function blob(g: CanvasRenderingContext2D, px: number, py: number, j: { n: boolean; s: boolean; w: boolean; e: boolean }, inset: number, r: number): void {
  const x0 = px + (j.w ? 0 : inset);
  const y0 = py + (j.n ? 0 : inset);
  const x1 = px + TILE - (j.e ? 0 : inset);
  const y1 = py + TILE - (j.s ? 0 : inset);
  const nw = !j.n && !j.w ? r : 0;
  const ne = !j.n && !j.e ? r : 0;
  const se = !j.s && !j.e ? r : 0;
  const sw = !j.s && !j.w ? r : 0;
  g.beginPath();
  g.moveTo(x0 + nw, y0);
  g.lineTo(x1 - ne, y0);
  g.quadraticCurveTo(x1, y0, x1, y0 + ne);
  g.lineTo(x1, y1 - se);
  g.quadraticCurveTo(x1, y1, x1 - se, y1);
  g.lineTo(x0 + sw, y1);
  g.quadraticCurveTo(x0, y1, x0, y1 - sw);
  g.lineTo(x0, y0 + nw);
  g.quadraticCurveTo(x0, y0, x0 + nw, y0);
  g.fill();
}

function pathColors(terrain: string | undefined): { fill: string; edge: string; dot: string; lite: string } {
  if (terrain === 'snow') return { fill: '#c4d0de', edge: '#9eb0c4', dot: '#aebccc', lite: '#e4ecf6' };
  if (terrain === 'rock') return { fill: '#8a7258', edge: '#5e4c3a', dot: '#77614a', lite: '#a08a70' };
  if (terrain === 'marsh') return { fill: '#7a7050', edge: '#54503a', dot: '#686044', lite: '#948a66' };
  return { fill: '#cdb27a', edge: '#9c8050', dot: '#b49a64', lite: '#e2cc98' };
}

function waterColors(terrain: string | undefined): { deep: string; mid: string; shallow: string; bank: string } {
  if (terrain === 'marsh') return { deep: '#2a4640', mid: '#36564c', shallow: '#4e7464', bank: '#2a3a2a' };
  if (terrain === 'snow') return { deep: '#5a9cc8', mid: '#78b4dc', shallow: '#b0dcf2', bank: '#90a4b8' };
  return { deep: '#2a64b0', mid: '#3a7cc8', shallow: '#78b8e8', bank: '#3c5a2c' };
}

function paintGround(map: FieldMap): HTMLCanvasElement {
  const W = map.w * TILE;
  const H = map.h * TILE;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d')!;
  const terrain = map.area?.terrain;
  const base = rgbOf(map.area?.ground ?? TOWN_GROUND);
  const seed = seedOf(map);
  // Soft patches of lighter and darker ground, in little blocks so it stays pixel-like.
  const img = g.createImageData(W, H);
  const d = img.data;
  const B = 3;
  for (let by = 0; by < H; by += B) {
    for (let bx = 0; bx < W; bx += B) {
      const n = noise(bx / 90, by / 90, seed) * 0.6 + noise(bx / 26, by / 26, seed + 1) * 0.4;
      const k = (n - 0.5) * 0.24 + (hash2(bx, by, seed + 2) - 0.5) * 0.05;
      const [r, gg, b] = tone(base, k);
      for (let y = by; y < Math.min(H, by + B); y++) {
        for (let x = bx; x < Math.min(W, bx + B); x++) {
          const i = (y * W + x) * 4;
          d[i] = r;
          d[i + 1] = gg;
          d[i + 2] = b;
          d[i + 3] = 255;
        }
      }
    }
  }
  g.putImageData(img, 0, 0);

  const tiles = map.tiles;
  const each = (fn: (t: string, x: number, y: number, px: number, py: number) => void) => {
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) fn(tiles[y][x], x, y, x * TILE, y * TILE);
  };
  const dark = css(tone(base, -0.22));
  const darker = css(tone(base, -0.36));
  const lite = css(tone(base, 0.16));

  // Little things on the open ground: short blades, pebbles, a fallen leaf; by the land.
  each((t, x, y, px, py) => {
    if (t !== '.' && t !== ',' && t !== '*') return;
    for (let i = 0; i < 6; i++) {
      const sx = px + 3 + hash2(x * 9 + i, y, seed + 3) * (TILE - 6);
      const sy = py + 4 + hash2(x, y * 9 + i, seed + 4) * (TILE - 8);
      const kind = hash2(x + i, y - i, seed + 5);
      if (terrain === 'rock' || terrain === 'ruins') {
        g.fillStyle = kind < 0.5 ? darker : lite;
        g.fillRect(Math.round(sx), Math.round(sy), kind < 0.2 ? 4 : 2, 2);
        if (kind > 0.85) {
          g.fillStyle = dark;
          g.fillRect(Math.round(sx) - 3, Math.round(sy) + 2, 7, 1);
        }
      } else if (terrain === 'snow') {
        g.fillStyle = kind < 0.6 ? 'rgba(150,175,210,0.45)' : 'rgba(255,255,255,0.9)';
        g.fillRect(Math.round(sx), Math.round(sy), kind < 0.6 ? 5 : 2, kind < 0.6 ? 2 : 2);
      } else {
        // a tuft of two or three short blades
        g.fillStyle = kind < 0.55 ? dark : lite;
        g.fillRect(Math.round(sx), Math.round(sy), 1, 3);
        g.fillRect(Math.round(sx) + 2, Math.round(sy) - 1, 1, 4);
        if (kind < 0.3) g.fillRect(Math.round(sx) + 4, Math.round(sy) + 1, 1, 2);
      }
    }
    if (terrain === 'marsh' && hash2(x, y, seed + 6) < 0.12) {
      // a puddle
      const w = waterColors('marsh');
      g.fillStyle = w.bank;
      g.beginPath();
      g.ellipse(px + 24, py + 28, 14, 7, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = w.mid;
      g.beginPath();
      g.ellipse(px + 24, py + 27, 12, 5.5, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(200,230,210,0.35)';
      g.fillRect(px + 17, py + 25, 6, 1);
    }
  });

  // Paths: a darker rim, then the trodden earth (or flagstones) with rounded ends.
  const pc = pathColors(terrain);
  const pathTiles: Array<[number, number]> = [];
  each((t, x, y) => {
    if (t === '=') pathTiles.push([x, y]);
  });
  const pathLike = (t: string) => PATHLIKE.has(t);
  g.fillStyle = terrain === 'ruins' ? '#6e685e' : pc.edge;
  for (const [x, y] of pathTiles) blob(g, x * TILE, y * TILE, sides(map, x, y, pathLike), 3, 12);
  g.fillStyle = terrain === 'ruins' ? '#a39c90' : pc.fill;
  for (const [x, y] of pathTiles) blob(g, x * TILE, y * TILE, sides(map, x, y, pathLike), 6, 11);
  for (const [x, y] of pathTiles) {
    const px = x * TILE;
    const py = y * TILE;
    if (terrain === 'ruins') {
      // flagstones, each row set off from the last, some cracked, moss in the joints
      g.save();
      g.beginPath();
      g.rect(px + 6, py + 6, TILE - 12, TILE - 12);
      const j = sides(map, x, y, pathLike);
      g.rect(px + (j.w ? 0 : 6), py + (j.n ? 0 : 6), TILE - (j.w ? 0 : 6) - (j.e ? 0 : 6), TILE - (j.n ? 0 : 6) - (j.s ? 0 : 6));
      g.clip();
      g.strokeStyle = '#7c766a';
      g.lineWidth = 2;
      for (let r = 0; r < 3; r++) {
        const yy = py + r * 16;
        g.beginPath();
        g.moveTo(px, yy);
        g.lineTo(px + TILE, yy);
        g.stroke();
        const off = (r + y) % 2 ? 0 : 12;
        for (let c = -1; c < 3; c++) {
          const xx = px + off + c * 24;
          g.beginPath();
          g.moveTo(xx, yy);
          g.lineTo(xx, yy + 16);
          g.stroke();
        }
      }
      g.fillStyle = 'rgba(255,255,255,0.12)';
      g.fillRect(px + 2, py + 2, TILE - 4, 3);
      if (hash2(x, y, seed + 7) < 0.3) {
        g.strokeStyle = '#6a645a';
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(px + 10, py + 20);
        g.lineTo(px + 18, py + 26);
        g.lineTo(px + 16, py + 32);
        g.stroke();
      }
      if (hash2(x, y, seed + 8) < 0.35) {
        g.fillStyle = '#6a8a50';
        g.fillRect(px + 20 + hash2(x, y, 9) * 10, py + 15, 5, 2);
      }
      g.restore();
      continue;
    }
    for (let i = 0; i < 4; i++) {
      const sx = px + 9 + hash2(x + i, y, seed + 10) * 28;
      const sy = py + 9 + hash2(x, y + i, seed + 11) * 28;
      g.fillStyle = pc.dot;
      g.beginPath();
      g.ellipse(sx, sy, 3, 2, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = pc.lite;
      g.fillRect(Math.round(sx) - 2, Math.round(sy) - 2, 2, 1);
    }
  }

  // Water: a dark bank, the water, and lighter shallows along the shore.
  const wc = waterColors(terrain);
  const wet: Array<[number, number]> = [];
  each((t, x, y) => {
    if (t === '~') wet.push([x, y]);
  });
  const waterLike = (t: string) => t === '~';
  g.fillStyle = wc.bank;
  for (const [x, y] of wet) blob(g, x * TILE, y * TILE, sides(map, x, y, waterLike), 1, 21);
  g.fillStyle = wc.shallow;
  for (const [x, y] of wet) blob(g, x * TILE, y * TILE, sides(map, x, y, waterLike), 4, 19);
  g.fillStyle = wc.mid;
  for (const [x, y] of wet) blob(g, x * TILE, y * TILE, sides(map, x, y, waterLike), 9, 15);
  g.fillStyle = wc.deep;
  for (const [x, y] of wet) blob(g, x * TILE, y * TILE, sides(map, x, y, waterLike), 16, 8);

  // Flowers: a few small blooms with leaves (in rocky lands, glowing crystals).
  if (terrain === 'rock') {
    const hot = map.area?.id === 'cave' || map.area?.id === 'nest';
    const cols = hot ? ['#ff8a40', '#ffc060'] : ['#80c8ff', '#c0a0ff'];
    each((t, x, y, px, py) => {
      if (t !== '*') return;
      for (let i = 0; i < 2; i++) {
        const fx = Math.round(px + 12 + hash2(x, y, i + 30) * 24);
        const fy = Math.round(py + 18 + hash2(x, y, i + 40) * 20);
        const h = 8 + Math.round(hash2(x, y, i + 50) * 6);
        g.fillStyle = 'rgba(0,0,0,0.3)';
        g.fillRect(fx - 4, fy, 9, 2);
        g.fillStyle = cols[i % 2];
        g.beginPath();
        g.moveTo(fx - 3, fy);
        g.lineTo(fx, fy - h);
        g.lineTo(fx + 3, fy);
        g.fill();
        g.fillStyle = '#ffffff';
        g.fillRect(fx - 1, fy - h + 3, 1, h - 4);
      }
    });
  }
  const blooms = terrain === 'snow' ? ['#ffffff', '#c8e0ff', '#ffd0e8'] : ['#f06080', '#f0e060', '#ffffff', '#a080f0', '#ff9a50'];
  each((t, x, y, px, py) => {
    if (t !== '*' || terrain === 'rock') return;
    for (let i = 0; i < 3; i++) {
      const fx = px + 9 + hash2(x, y, i + 30) * 28;
      const fy = py + 10 + hash2(x, y, i + 40) * 26;
      g.fillStyle = darker;
      g.fillRect(Math.round(fx), Math.round(fy) + 2, 1, 5);
      g.fillStyle = dark;
      g.fillRect(Math.round(fx) - 3, Math.round(fy) + 5, 3, 2);
      g.fillStyle = blooms[Math.floor(hash2(x, y, i + 20) * blooms.length)];
      for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) g.fillRect(Math.round(fx) + dx - 1, Math.round(fy) + dy - 1, 3, 3);
      g.fillStyle = '#ffe070';
      g.fillRect(Math.round(fx) - 1, Math.round(fy) - 1, 2, 2);
    }
  });

  // Tall grass grows from darker, thicker ground; the way home is a ring of pale stones.
  each((t, x, y, px, py) => {
    if (t === ',') {
      g.fillStyle = css(tone(base, -0.16), 0.75);
      const j = sides(map, x, y, (u) => u === ',');
      blob(g, px, py, j, 3, 14);
    } else if (t === 'E') {
      g.fillStyle = '#c8b890';
      g.beginPath();
      g.ellipse(px + 24, py + 26, 21, 17, 0, 0, Math.PI * 2);
      g.fill();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        g.fillStyle = '#6a6458';
        circle(g, px + 24 + Math.cos(a) * 20, py + 27 + Math.sin(a) * 16, 4);
        g.fillStyle = '#d8d2c4';
        circle(g, px + 23 + Math.cos(a) * 20, py + 25 + Math.sin(a) * 16, 3.2);
      }
    }
  });

  // The ground under trees and rocks lies in their shade.
  each((t, _x, _y, px, py) => {
    if (t !== 'T') return;
    g.fillStyle = 'rgba(0,0,0,0.22)';
    g.beginPath();
    g.ellipse(px + 26, py + 42, 22, 8, 0, 0, Math.PI * 2);
    g.fill();
  });
  return cv;
}

const groundCache = new WeakMap<FieldMap, { sig: string; canvas: HTMLCanvasElement }>();

// The still ground of the whole view, from the map's kept picture.
export function drawGround(ctx: CanvasRenderingContext2D, map: FieldMap, camX: number, camY: number, W: number, H: number): void {
  // (the one tile that changes once a map is made: the way home opening on the throne, openWayHome)
  const sig = map.tiles[THRONE.y]?.[THRONE.x] ?? '';
  let c = groundCache.get(map);
  if (!c || c.sig !== sig) {
    c = { sig, canvas: paintGround(map) };
    groundCache.set(map, c);
  }
  ctx.fillStyle = css(tone(rgbOf(map.area?.ground ?? TOWN_GROUND), -0.3));
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(c.canvas, Math.round(-camX), Math.round(-camY));
}

// Tall grass: a few kinds of tile in each moment of its sway, drawn once for a land and kept. (Blade by blade on every
// frame it was nine tenths of the whole picture's work, and warmed a phone.)
const GRASS_KINDS = 8;
const GRASS_PHASES = 20;
const GRASS_W = 72;
const GRASS_H = 60;
const GRASS_X = 12; // where the tile's corner lies in its picture
const GRASS_Y = 8;
const grassCache = new Map<string, HTMLCanvasElement>();
function grassSheet(map: FieldMap): HTMLCanvasElement {
  const terrain = map.area?.terrain;
  const key = `${terrain}|${map.area?.ground ?? ''}`;
  const kept = grassCache.get(key);
  if (kept) return kept;
  const cv = document.createElement('canvas');
  cv.width = GRASS_W * GRASS_PHASES;
  cv.height = GRASS_H * GRASS_KINDS;
  const g = cv.getContext('2d')!;
  const base = rgbOf(map.area?.ground ?? TOWN_GROUND);
  const cave = terrain === 'rock' || terrain === 'ruins';
  const root = cave ? '#3a2e26' : css(tone(base, -0.42));
  const mid = cave ? '#5a4a3a' : css(tone(base, -0.18));
  const tip = cave ? '#7a6a54' : terrain === 'snow' ? '#e8f0f8' : css(tone(base, 0.22));
  for (let v = 0; v < GRASS_KINDS; v++) {
    for (let p = 0; p < GRASS_PHASES; p++) {
      const px = p * GRASS_W + GRASS_X;
      const py = v * GRASS_H + GRASS_Y;
      const wind = ((p + 0.5) / GRASS_PHASES) * Math.PI * 2;
      for (let c = 0; c < 4; c++) {
        const cx = px + 11 + (c % 2) * 24 + (hash2(v, 7, c + 50) - 0.5) * 8;
        const cy = py + 22 + Math.floor(c / 2) * 22 + (hash2(v, 7, c + 60) - 0.5) * 6;
        const sway = Math.sin(wind + c * 0.8) * 2.5;
        for (let b = 0; b < 7; b++) {
          const bx = cx + (b - 3) * 2.4;
          const hgt = 15 + ((b * 7 + c * 3) % 5) * 1.8;
          const lean = (b - 3) * 1.3 + sway;
          g.fillStyle = b % 2 ? root : mid;
          g.beginPath();
          g.moveTo(bx - 1.8, cy);
          g.lineTo(bx + lean, cy - hgt);
          g.lineTo(bx + 1.8, cy);
          g.fill();
          g.fillStyle = tip;
          g.fillRect(Math.round(bx + lean - 0.5), Math.round(cy - hgt), 1, 3);
        }
      }
    }
  }
  if (grassCache.size > 3) grassCache.delete(grassCache.keys().next().value!);
  grassCache.set(key, cv);
  return cv;
}

// What moves on a tile: tall grass in the wind, ripples and glints on water, the stairs, the way home.
export function drawTile(ctx: CanvasRenderingContext2D, map: FieldMap, tx: number, ty: number, px: number, py: number, time: number): void {
  const t = map.tiles[ty]?.[tx] ?? 'T';
  const terrain = map.area?.terrain;
  if (t === ',') {
    const wind = time / 520 + tx * 0.55 + ty * 0.35;
    const phase = Math.floor(((((wind / (Math.PI * 2)) % 1) + 1) % 1) * GRASS_PHASES) % GRASS_PHASES;
    const v = Math.floor(hash2(tx, ty, 50) * GRASS_KINDS) % GRASS_KINDS;
    ctx.drawImage(grassSheet(map), phase * GRASS_W, v * GRASS_H, GRASS_W, GRASS_H, px - GRASS_X, py - GRASS_Y, GRASS_W, GRASS_H);
  } else if (t === '~') {
    const lite = terrain === 'marsh' ? 'rgba(170,210,190,0.55)' : 'rgba(210,236,255,0.7)';
    for (let i = 0; i < 2; i++) {
      const k = (time / 2600 + hash2(tx, ty, i + 70)) % 1;
      const wx = px + 12 + hash2(tx, ty, i + 80) * 22;
      const wy = py + 16 + i * 14;
      ctx.strokeStyle = lite.replace(/[\d.]+\)$/, `${(Math.sin(k * Math.PI) * 0.7).toFixed(2)})`);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wx - 6 - k * 4, wy);
      ctx.quadraticCurveTo(wx, wy - 3, wx + 6 + k * 4, wy);
      ctx.stroke();
    }
    const s = (time / 1700 + hash2(tx, ty, 90)) % 1;
    if (s < 0.12 && terrain !== 'marsh') {
      const r = Math.sin((s / 0.12) * Math.PI) * 4;
      ctx.fillStyle = '#ffffff';
      const sx = px + 14 + hash2(tx, ty, 91) * 20;
      const sy = py + 14 + hash2(tx, ty, 92) * 20;
      ctx.fillRect(sx - r, sy, r * 2, 1);
      ctx.fillRect(sx, sy - r, 1, r * 2);
    }
  } else if (t === '>' || t === '<') {
    // Stairs: into the dark to go on, up into the light to go back.
    const on = t === '>';
    ctx.fillStyle = '#3a3640';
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
    const g = ctx.createRadialGradient(px + 24, py + 24, 2, px + 24, py + 24, 22);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.5 + 0.2 * Math.sin(time / 300), 'rgba(120,200,255,0.6)');
    g.addColorStop(1, 'rgba(120,200,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(px, py, TILE, TILE);
  }
}

// --- trees and rocks --------------------------------------------------------------------
// Each is drawn once into a small picture (a few shapes per land) and kept.

const TALL_W = 72;
const TALL_H = 104;
const tallCache = new Map<string, HTMLCanvasElement>();

function circle(g: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}

// A leafy tree, its foot at (36, 100): a trunk, then a crown of round clumps -- outline, shade, leaves, sunlit tops.
function paintTree(g: CanvasRenderingContext2D, v: number, pal: { line: string; dark: string; mid: string; lite: string; trunk: string }): void {
  const r = (k: number) => hash2(v, k, 77);
  const cx = 36;
  const top = 46 - r(1) * 10;
  g.fillStyle = '#2a1a10';
  g.fillRect(cx - 6, 64, 12, 36);
  g.fillStyle = pal.trunk;
  g.fillRect(cx - 4, 64, 8, 35);
  g.fillStyle = 'rgba(0,0,0,0.25)';
  g.fillRect(cx + 1, 64, 3, 35);
  g.fillStyle = '#2a1a10';
  g.fillRect(cx - 9, 96, 5, 3);
  g.fillRect(cx + 4, 97, 5, 2);
  const clumps: Array<[number, number, number]> = [
    [cx - 13 - r(2) * 3, top + 10, 14 + r(3) * 3],
    [cx + 12 + r(4) * 3, top + 12, 13 + r(5) * 3],
    [cx, top + 18, 16],
    [cx - 2 + r(6) * 4, top - 2, 15 + r(7) * 3],
  ];
  g.fillStyle = pal.line;
  for (const [x, y, rr] of clumps) circle(g, x, y, rr + 2);
  g.fillStyle = pal.dark;
  for (const [x, y, rr] of clumps) circle(g, x, y, rr);
  g.fillStyle = pal.mid;
  for (const [x, y, rr] of clumps) circle(g, x - rr * 0.22, y - rr * 0.25, rr * 0.72);
  g.fillStyle = pal.lite;
  for (const [x, y, rr] of clumps) circle(g, x - rr * 0.38, y - rr * 0.45, rr * 0.32);
  // leaf flecks
  for (let i = 0; i < 14; i++) {
    const [x, y, rr] = clumps[i % clumps.length];
    const a = r(20 + i) * Math.PI * 2;
    const d = r(40 + i) * rr * 0.8;
    g.fillStyle = i % 3 ? pal.dark : pal.lite;
    g.fillRect(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d), 2, 2);
  }
}

function paintPine(g: CanvasRenderingContext2D, v: number): void {
  const r = (k: number) => hash2(v, k, 78);
  const cx = 36;
  g.fillStyle = '#3a2618';
  g.fillRect(cx - 4, 82, 8, 18);
  const tiers = 4;
  const lift = r(1) * 8;
  for (let i = 0; i < tiers; i++) {
    const w = 25 - i * 5;
    const y = 88 - i * 15 - lift;
    const tri = (dw: number, dy: number, fill: string) => {
      g.fillStyle = fill;
      g.beginPath();
      g.moveTo(cx - w - dw, y + dy);
      g.lineTo(cx, y - 24 - dw + dy);
      g.lineTo(cx + w + dw, y + dy);
      g.fill();
    };
    tri(2, 1, '#14302a');
    tri(0, 0, '#2a5a48');
    g.fillStyle = '#3a7058';
    g.beginPath();
    g.moveTo(cx - w * 0.7, y - 2);
    g.lineTo(cx, y - 24);
    g.lineTo(cx - 2, y - 2);
    g.fill();
    // snow on the boughs
    g.fillStyle = '#f4f8ff';
    g.beginPath();
    g.moveTo(cx - w * 0.6, y - 9);
    g.lineTo(cx, y - 24);
    g.lineTo(cx + w * 0.6, y - 9);
    g.quadraticCurveTo(cx + w * 0.3, y - 6, cx, y - 9);
    g.quadraticCurveTo(cx - w * 0.3, y - 6, cx - w * 0.6, y - 9);
    g.fill();
    g.fillStyle = '#c8d8ec';
    g.fillRect(cx + 2, y - 11, Math.round(w * 0.4), 2);
  }
}

function paintRock(g: CanvasRenderingContext2D, v: number, base: Rgb): void {
  const r = (k: number) => hash2(v, k, 79);
  const cx = 36;
  const body = css(tone(base, -0.1 - r(9) * 0.12));
  const lite = css(tone(base, 0.22));
  const dark = css(tone(base, -0.42));
  if (r(1) < 0.4) {
    // a spire of rock
    const h = 58 + r(2) * 20;
    const pts: Array<[number, number]> = [[cx - 18, 100], [cx - 10, 100 - h * 0.55], [cx - 3, 100 - h], [cx + 6, 100 - h * 0.7], [cx + 18, 100]];
    const poly = (p: Array<[number, number]>, fill: string, grow = 0) => {
      g.fillStyle = fill;
      g.beginPath();
      p.forEach(([x, y], i) => (i ? g.lineTo(x + (x < cx ? -grow : grow), y - grow) : g.moveTo(x - grow, y)));
      g.fill();
    };
    poly(pts, '#1e1612', 2);
    poly(pts, body);
    poly([[cx - 10, 100 - h * 0.55], [cx - 3, 100 - h], [cx - 1, 100 - h * 0.4], [cx - 8, 96]], lite);
    g.fillStyle = dark;
    g.fillRect(cx + 4, 100 - h * 0.45, 2, h * 0.3);
    return;
  }
  // a boulder, lit from the upper left, with a crack and a little moss or ash
  const w = 18 + r(3) * 12;
  const h = 22 + r(4) * 18;
  const y = 100 - h;
  g.fillStyle = '#1e1612';
  g.beginPath();
  g.ellipse(cx, 100 - h / 2, w + 2, h / 2 + 2, 0, Math.PI, 0);
  g.lineTo(cx + w + 2, 100);
  g.lineTo(cx - w - 2, 100);
  g.fill();
  g.fillStyle = body;
  g.beginPath();
  g.ellipse(cx, 100 - h / 2, w, h / 2, 0, Math.PI, 0);
  g.lineTo(cx + w, 99);
  g.lineTo(cx - w, 99);
  g.fill();
  g.fillStyle = lite;
  g.beginPath();
  g.ellipse(cx - w * 0.3, y + h * 0.3, w * 0.45, h * 0.2, -0.3, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = dark;
  g.beginPath();
  g.ellipse(cx + w * 0.35, 100 - h * 0.25, w * 0.5, h * 0.22, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = dark;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(cx + 2, y + 6);
  g.lineTo(cx + 6, y + h * 0.4);
  g.lineTo(cx + 2, y + h * 0.6);
  g.stroke();
  if (r(5) < 0.5) {
    // a smaller stone leaning on it
    const sx = cx + (r(6) < 0.5 ? -w : w) * 0.8;
    g.fillStyle = '#1e1612';
    g.beginPath();
    g.ellipse(sx, 94, 11, 8, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = body;
    g.beginPath();
    g.ellipse(sx, 94, 9.5, 6.5, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = lite;
    g.fillRect(Math.round(sx) - 5, 90, 5, 2);
  }
}

function paintPillar(g: CanvasRenderingContext2D, v: number): void {
  const r = (k: number) => hash2(v, k, 80);
  const cx = 36;
  const top = 50 - r(1) * 26;
  g.fillStyle = '#3e3a36';
  g.fillRect(cx - 17, 90, 34, 10);
  g.fillStyle = '#6a6460';
  g.fillRect(cx - 15, 91, 30, 8);
  g.fillStyle = '#3e3a36';
  g.fillRect(cx - 12, top - 2, 24, 92 - top);
  g.fillStyle = '#b0a898';
  g.fillRect(cx - 10, top, 20, 90 - top);
  g.fillStyle = '#c8c0b0';
  g.fillRect(cx - 10, top, 5, 90 - top);
  g.fillStyle = '#8a8478';
  g.fillRect(cx + 1, top, 2, 90 - top);
  g.fillRect(cx + 6, top, 2, 90 - top);
  g.fillStyle = '#d8d0c0';
  g.beginPath();
  g.moveTo(cx - 10, top);
  g.lineTo(cx - 4, top - 7);
  g.lineTo(cx + 3, top + 1);
  g.lineTo(cx + 10, top - 5);
  g.lineTo(cx + 10, top + 3);
  g.lineTo(cx - 10, top + 3);
  g.fill();
  if (r(2) < 0.6) {
    g.fillStyle = '#5a7a44';
    g.fillRect(cx - 10, top + 30 + r(3) * 20, 6, 4);
    g.fillRect(cx - 8, 86, 10, 4);
  }
}

// Trees and rocks are drawn with the figures, sorted by row, so they can stand in front of them.
export function drawTall(ctx: CanvasRenderingContext2D, map: FieldMap, tx: number, ty: number, px: number, py: number): void {
  if ((map.tiles[ty]?.[tx] ?? 'T') !== 'T') return;
  const terrain = map.area?.terrain ?? 'town';
  const v = Math.floor(hash2(tx, ty, 4) * 6);
  const key = `${terrain}|${map.area?.ground ?? ''}|${v}`;
  let spr = tallCache.get(key);
  if (!spr) {
    spr = document.createElement('canvas');
    spr.width = TALL_W;
    spr.height = TALL_H;
    const g = spr.getContext('2d')!;
    if (terrain === 'ruins') paintPillar(g, v);
    else if (terrain === 'snow') paintPine(g, v);
    else if (terrain === 'rock') paintRock(g, v, rgbOf(map.area?.ground ?? TOWN_GROUND));
    else if (terrain === 'forest') paintTree(g, v, { line: '#0c2010', dark: '#1c4422', mid: '#2c6030', lite: '#4a8040', trunk: '#5a3e24' });
    else if (terrain === 'marsh') paintTree(g, v, { line: '#14221a', dark: '#2c4634', mid: '#3e5e44', lite: '#5c7e58', trunk: '#4a3a2a' });
    else paintTree(g, v, { line: '#163418', dark: '#2a6a2e', mid: '#3e8a3c', lite: '#6cb454', trunk: '#6a4a2a' });
    tallCache.set(key, spr);
  }
  // a little shift from tile to tile so rows of them do not line up like soldiers
  const jx = Math.round((hash2(tx, ty, 6) - 0.5) * 6);
  ctx.drawImage(spr, px + TILE / 2 - TALL_W / 2 + jx, py + TILE - TALL_H + 2);
}

// --- the air over a land -----------------------------------------------------------------
// Snow falling, leaves drifting, fireflies over the marsh, sparks in a hot cave, dust in old halls; and the edges of
// the view in shade.

const vignetteCache = new Map<string, HTMLCanvasElement>();
export function drawAmbient(ctx: CanvasRenderingContext2D, map: FieldMap, camX: number, camY: number, W: number, H: number, time: number): void {
  const terrain = map.area?.terrain;
  const id = map.area?.id ?? 'town';
  const t = time / 1000;
  const wrap = (v: number, m: number) => ((v % m) + m) % m;
  const field = (n: number, fn: (i: number, x: number, y: number) => void, par = 0.6) => {
    for (let i = 0; i < n; i++) {
      const x = wrap(hash2(i, 1, 99) * (W + 60) - camX * par, W + 60) - 30;
      const y = wrap(hash2(i, 2, 99) * (H + 60) - camY * par, H + 60) - 30;
      fn(i, x, y);
    }
  };
  if (terrain === 'snow') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    field(46, (i, x, y) => {
      const s = 1 + (i % 3);
      const fy = wrap(y + t * (18 + s * 10), H + 60) - 30;
      const fx = x + Math.sin(t * 1.3 + i) * 8;
      ctx.fillRect(Math.round(fx), Math.round(fy), s + 1, s + 1);
    }, 0.8);
  } else if (terrain === 'forest' || terrain === 'grass' || !map.area) {
    const n = terrain === 'forest' ? 12 : 5;
    field(n, (i, x, y) => {
      const fy = wrap(y + t * 22, H + 60) - 30;
      const fx = x + Math.sin(t * 1.6 + i * 2) * 18;
      const flip = Math.sin(t * 3 + i) > 0;
      ctx.fillStyle = i % 2 ? '#d8a040' : terrain === 'forest' ? '#6aa040' : '#f0f0d0';
      ctx.fillRect(Math.round(fx), Math.round(fy), flip ? 4 : 2, flip ? 2 : 3);
    });
  } else if (terrain === 'marsh') {
    field(16, (i, x, y) => {
      const glow = 0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.7);
      const fx = x + Math.sin(t * 0.7 + i) * 20;
      const fy = y + Math.cos(t * 0.9 + i * 2) * 14;
      ctx.fillStyle = `rgba(200,255,140,${(glow * 0.25).toFixed(2)})`;
      circle(ctx, fx, fy, 6);
      ctx.fillStyle = `rgba(240,255,190,${glow.toFixed(2)})`;
      ctx.fillRect(Math.round(fx) - 1, Math.round(fy) - 1, 3, 3);
    });
  } else if (terrain === 'rock' || terrain === 'ruins') {
    const hot = id === 'cave' || id === 'nest';
    field(hot ? 22 : 14, (i, x, y) => {
      const fy = wrap(y - t * (hot ? 26 : 8), H + 60) - 30;
      const fx = x + Math.sin(t + i) * 10;
      const a = 0.4 + 0.4 * Math.sin(t * 3 + i);
      ctx.fillStyle = hot ? `rgba(255,${150 + (i % 4) * 25},60,${a.toFixed(2)})` : `rgba(230,220,200,${(a * 0.6).toFixed(2)})`;
      ctx.fillRect(Math.round(fx), Math.round(fy), 2, 2);
    });
  }
  const dim = terrain === 'rock' || terrain === 'ruins' ? 0.5 : terrain === 'forest' || terrain === 'marsh' ? 0.42 : terrain === 'snow' ? 0.16 : 0.26;
  const key = `${W}x${H}|${dim}`;
  let vg = vignetteCache.get(key);
  if (!vg) {
    vg = document.createElement('canvas');
    vg.width = W;
    vg.height = H;
    const g = vg.getContext('2d')!;
    const grad = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) / 2);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(0,0,0,${dim})`);
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    vignetteCache.set(key, vg);
  }
  ctx.drawImage(vg, 0, 0);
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
// The hidden way in, over the tree or rock it is behind: a glint now and then; once found, an opening with a light in it.
export function drawSecret(ctx: CanvasRenderingContext2D, px: number, py: number, time: number, found: boolean): void {
  if (found) {
    ctx.fillStyle = '#0a0810';
    ctx.beginPath();
    ctx.ellipse(px + 24, py + 32, 13, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255,220,130,${0.45 + 0.25 * Math.sin(time / 350)})`;
    ctx.beginPath();
    ctx.ellipse(px + 24, py + 36, 7, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const k = (time % 2600) / 500;
  if (k > 1) return;
  const r = 7 * Math.sin(k * Math.PI);
  ctx.fillStyle = 'rgba(255,250,200,0.9)';
  ctx.fillRect(px + 27 - r, py + 25, r * 2, 2);
  ctx.fillRect(px + 26, py + 26 - r, 2, r * 2);
}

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

// A figure on the map with its shadow. `stride` (how far it has walked, in strides of two tiles) drives its legs while it
// moves, so its feet keep pace with the ground; one with no legs hops along instead.
// How much bigger the 大 and 特大 are drawn on the map and in town.
export const FIELD_LOOK = [1, 1, 1.35, 1.75];
export function drawFigure(ctx: CanvasRenderingContext2D, model: string, color: string, facing: Facing, px: number, py: number, time: number, moving: boolean, tints?: Record<string, string>, fx?: string, stride = 0, size = 1): void {
  const spr = getSprite(model, color, facing, moving ? { kind: 'walk', phase: stride } : { kind: 'idle', time }, tints, fx);
  if (!spr) return;
  const hop = moving && !hasLegs(model) ? Math.abs(Math.sin(stride * Math.PI * 2)) * 5 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  const k = FIELD_LOOK[size];
  ctx.ellipse(px + TILE / 2, py + TILE - 3, 15 * k - hop, 5 * k, 0, 0, Math.PI * 2);
  ctx.fill();
  if (size === 1) ctx.drawImage(spr, px, Math.round(py + TILE - spr.height + 6 - hop));
  else ctx.drawImage(spr, Math.round(px + TILE / 2 - (spr.width * k) / 2), Math.round(py + TILE - (spr.height - 6) * k - hop), spr.width * k, spr.height * k);
}

export function isSolid(map: FieldMap, x: number, y: number): boolean {
  const t = map.tiles[y]?.[x];
  return !t || SOLID.has(t);
}

export function objAt(map: FieldMap, x: number, y: number): FieldObj | undefined {
  return map.objs.find((o) => o.x === x && o.y === y);
}
