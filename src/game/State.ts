import { type MonsterData, createMonster, expToNext, knownOf, poolOf, setNextUid, statsOf } from './Monster';
import type { Auras } from './Outing';
import { boutNow } from './Arena';
import { AREAS, MAIN_AREAS, SPECIES_BY_ID, fitting, lineOf, sizeOf, speciesSet } from './data';

// Everything that is saved.
export interface GameState {
  version: 1;
  playerName: string;
  party: MonsterData[]; // at most 3, in battle order
  ranch: MonsterData[];
  gold: number;
  cleared: string[]; // areas whose boss is beaten
  place: string; // 'town' or an area id
  x: number;
  y: number;
  seen: string[]; // species met (図鑑)
  owned: string[]; // species ever had
  nextUid: number;
  items: Record<string, number>; // the bag
  floor?: number; // the floor of the area it is on (from 1)
  loot?: { area: string; floors: Record<number, Loot[]>; folk?: Record<number, Folk[]>; sand?: number; grain?: boolean; beaten?: boolean; mapped?: Record<number, string> }; // what lies about, and who is met, on this outing (mapped: what of each floor has been seen, FloorMap.ts)
  auras?: Auras; // what is at work on the party, for so many more steps
  met?: Record<string, string[]>; // the species fought in each area
  springs?: string[]; // areas whose spring (before the boss) has been reached
  open?: string[]; // main lands open whatever is beaten (an older save's, from before lands were added between them)
  known?: string[]; // side lands told of or found
  joined?: string[]; // lands whose boss has joined
  keys?: Record<string, number>; // visits left to each key's room
  keyLv?: number; // the level the key's room it is in was made for
  // The colosseum: the farthest bout won, the most won in one run from the first, and experience not yet handed out.
  arena?: { far: number; run: number; exp: number; v?: number }; // (v: which scale of bouts the records are on)
  sized?: 1; // the 大 and 特大 from before there were sizes have been seen to
  sentHome?: string[]; // who went to the ranch for want of room then: told of once
  cover?: 1; // the monsters from before かばう have been given it to learn
  deeds?: { bred: number; star: number; bought: number; lost: number }; // what the townspeople take note of
}

// Something lying on the ground: an item, or gold.
export interface Loot {
  x: number;
  y: number;
  item?: string;
  gold?: number;
}

// Someone met in an area: a healer or a seller asking gold, or a tamer to spar with.
export interface Folk {
  kind: 'nurse' | 'peddler' | 'tamer' | 'talker';
  x: number;
  y: number;
  look: number; // which of the tamers' looks and names
  team?: Array<[species: string, level: number, plus: number]>;
  done?: boolean; // the tamer is beaten, the seller's rare thing is sold
}

export const PARTY_MAX = 3; // places: a 大 takes two of them, a 特大 all three
const sizeOfMon = (m: MonsterData) => sizeOf(SPECIES_BY_ID[m.species]);
export const placesOf = (list: MonsterData[]): number => list.reduce((n, m) => n + sizeOfMon(m), 0);
export const hasRoom = (st: GameState, m: MonsterData): boolean => placesOf(st.party) + sizeOfMon(m) <= PARTY_MAX;
// Those who no longer fit in the party go to the ranch (`first` stays whatever happens). Returns who went.
export function trimParty(st: GameState, first = st.party[0]): MonsterData[] {
  const keep = fitting([first, ...st.party.filter((m) => m !== first)], PARTY_MAX, sizeOfMon);
  const out = st.party.filter((m) => !keep.includes(m));
  st.party = st.party.filter((m) => keep.includes(m));
  st.ranch.push(...out);
  return out;
}
const KEY = 'monster-tamer-save-v1';

// The main lands in the order they had before more were added between them.
const OLD_LANDS = ['meadow', 'forest', 'cave', 'marsh', 'sky', 'glacier', 'ruins', 'foundry', 'nest', 'abyss', 'starfall', 'underforge', 'skypalace', 'lastthrone'];

export function isOpen(st: GameState, id: string): boolean {
  const i = MAIN_AREAS.findIndex((a) => a.id === id);
  if (i < 0) return !!st.known?.includes(id) || st.keys?.[id] !== undefined;
  // (whatever lies before an open land is open too)
  return i === 0 || MAIN_AREAS.some((a, j) => j >= i && (st.open?.includes(a.id) || st.cleared.includes(a.id) || (j > 0 && st.cleared.includes(MAIN_AREAS[j - 1].id))));
}

export function newGame(starter: string): GameState {
  const first = createMonster(starter, 3);
  return {
    version: 1,
    playerName: 'テイマー',
    party: [first],
    ranch: [],
    gold: 50,
    cleared: [],
    place: 'town',
    x: 10,
    y: 9,
    seen: [starter],
    owned: [starter],
    nextUid: first.uid + 1,
    items: { herb: 3, feather: 1 },
    open: [],
    cover: 1,
    sized: 1,
    deeds: { bred: 0, star: 0, bought: 0, lost: 0 },
  };
}

export function save(st: GameState): void {
  localStorage.setItem(KEY, JSON.stringify(st));
}

export function load(): GameState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const st = JSON.parse(raw) as GameState;
    if (st.version !== 1) return null;
    st.items ??= { herb: 3, feather: 1 };
    // Forms that are no longer in the book turn back into their original species.
    const fix = (id: string): string => (SPECIES_BY_ID[id] ? id : SPECIES_BY_ID[id.replace(/^[a-z]+_/, '')] ? id.replace(/^[a-z]+_/, '') : 'purun');
    for (const m of [...st.party, ...st.ranch]) {
      m.species = fix(m.species);
      m.exp = Math.min(m.exp, expToNext(m.level) - 1); // (a level asks for less than it once did)
    }
    st.seen = [...new Set(st.seen.map(fix))];
    st.owned = [...new Set(st.owned.map(fix))];
    if (st.arena && !st.arena.v) st.arena = { ...st.arena, far: boutNow(st.arena.far), run: boutNow(st.arena.run), v: 2 };
    st.open ??= OLD_LANDS.filter((_, i) => i === 0 || st.cleared.includes(OLD_LANDS[i - 1]));
    // (what an older save did not count is read off the monsters themselves)
    const own = [...st.party, ...st.ranch];
    st.deeds ??= {
      bred: Math.max(0, ...own.map((m) => m.generation ?? 0)), bought: 0, lost: 0,
      star: Math.max(0, ...own.filter((m) => m.generation > 0).map((m) => SPECIES_BY_ID[m.species].rank)),
    };
    // (an older save did not note where each was fought: what is in the book counts for the areas already open)
    if (!st.met) {
      st.met = {};
      AREAS.forEach((a) => {
        if (!isOpen(st, a.id)) return;
        const met = a.encounters.map(([id]) => id).filter((id) => st.seen.includes(id));
        if (met.length) st.met![a.id] = met;
      });
    }
    for (const id in st.met) st.met[id] = [...new Set(st.met[id].map(fix))];
    // (a key's room from before the hourglass, now laid out anew: back in town, with the visit given back)
    if (st.loot && st.loot.sand === undefined && AREAS.some((a) => a.id === st.place && a.kind === 'key')) {
      (st.keys ??= {})[st.place] = (st.keys[st.place] ?? 0) + 1;
      st.place = 'town';
      delete st.loot;
    }
    // (かばう came later: those of a kind that learns it have it still to learn, once)
    if (!st.cover) for (const m of own) if (speciesSet(SPECIES_BY_ID[m.species]).includes('kabau') && ![...knownOf(m), ...poolOf(m)].some((id) => lineOf(id) === 'kabau')) m.pool!.push('kabau');
    st.cover = 1;
    // (sizes came later: the big ones have more to learn, once, and take more places)
    if (!st.sized) {
      for (const m of own.filter((x) => sizeOfMon(x) > 1)) {
        const has = [...knownOf(m), ...poolOf(m), ...(m.pending ?? [])].map(lineOf);
        m.pool!.push(...speciesSet(SPECIES_BY_ID[m.species]).filter((id) => !has.includes(lineOf(id))));
        const full = statsOf(m);
        if (m.hp > 0) Object.assign(m, { hp: full.hp, mp: full.mp });
      }
      const sent = trimParty(st);
      if (!st.party.some((m) => m.hp > 0)) st.party[0].hp = statsOf(st.party[0]).hp;
      if (sent.length) st.sentHome = sent.map((m) => m.name);
    }
    st.sized = 1;
    setNextUid(st.nextUid);
    return st;
  } catch {
    return null;
  }
}

export function hasSave(): boolean {
  return !!localStorage.getItem(KEY);
}

export function addMonster(st: GameState, m: MonsterData): 'party' | 'ranch' {
  st.nextUid = Math.max(st.nextUid, m.uid + 1);
  if (!st.owned.includes(m.species)) st.owned.push(m.species);
  if (!st.seen.includes(m.species)) st.seen.push(m.species);
  if (hasRoom(st, m)) {
    st.party.push(m);
    return 'party';
  }
  st.ranch.push(m);
  return 'ranch';
}

export function addItem(st: GameState, id: string, n = 1): void {
  st.items[id] = Math.min(99, (st.items[id] ?? 0) + n);
}

export function takeItem(st: GameState, id: string): boolean {
  if (!st.items[id]) return false;
  st.items[id]--;
  if (st.items[id] <= 0) delete st.items[id];
  return true;
}
