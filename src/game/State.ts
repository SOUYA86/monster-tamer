import { type MonsterData, createMonster, expToNext, setNextUid } from './Monster';
import { AREAS, SPECIES_BY_ID } from './data';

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
  loot?: { area: string; floors: Record<number, Loot[]>; folk?: Record<number, Folk[]> }; // what lies about, and who is met, on this outing
  met?: Record<string, string[]>; // the species fought in each area
  springs?: string[]; // areas whose spring (before the boss) has been reached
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
  kind: 'nurse' | 'peddler' | 'tamer';
  x: number;
  y: number;
  look: number; // which of the tamers' looks and names
  team?: Array<[species: string, level: number, plus: number]>;
  done?: boolean; // the tamer is beaten, the seller's rare thing is sold
}

export const PARTY_MAX = 3;
const KEY = 'monster-tamer-save-v1';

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
    // (an older save did not note where each was fought: what is in the book counts for the areas already open)
    if (!st.met) {
      st.met = {};
      AREAS.forEach((a, i) => {
        if (i > 0 && !st.cleared.includes(AREAS[i - 1].id)) return;
        const met = a.encounters.map(([id]) => id).filter((id) => st.seen.includes(id));
        if (met.length) st.met![a.id] = met;
      });
    }
    for (const id in st.met) st.met[id] = [...new Set(st.met[id].map(fix))];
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
  if (st.party.length < PARTY_MAX) {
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
