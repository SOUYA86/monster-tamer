import { SECRETS, SPECIES, kitMax, lineOf, sizeOf, type Species } from './data';
import { type MonsterData, createMonster, healFull, statsOf } from './Monster';

// The colosseum: bout after bout against three monsters (or fewer big ones: three places' worth), each bout a little harder than the one before, without end.
// Who waits at each bout is always the same, so runs can be compared (and a hard one prepared for).

// A small dice of its own for each bout.
function dice(seed: number): () => number {
  let a = (seed * 0x9e3779b1) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const isBigBout = (n: number): boolean => n % 10 === 0; // a strong one in the middle, and a prize for the first win

export const boutLevel = (n: number): number => Math.min(99, 1 + n);
// How raised they are: from less than a wild one's strength up to the 50th bout; from there on everything they have grows by
// 6.5% a bout. Even a party raised as far as breeding goes (level 99, +99) comes to its end around the 120th.
const STEEP = 0.065;
export function boutPlus(n: number): number {
  return Math.round(n <= 50 ? -20 + n * 0.4 : 40 * (Math.exp((n - 50) * STEEP) - 1));
}

// Records from when the bouts past the 50th grew slower: the bout that is as strong now as that one was then.
export function boutNow(old: number): number {
  if (old <= 50) return old;
  const might = (n: number, plus: number) => statsOf({ species: SPECIES[0].id, level: boutLevel(n), plus }).hp;
  const was = might(old, Math.round(old <= 98 ? (old - 50) * 0.6 : 29 + (old - 98) * 2));
  let n = 50;
  while (n < old && might(n + 1, boutPlus(n + 1)) <= was) n++;
  return n;
}

const byRank = [0, 1, 2, 3, 4, 5].map((r) => SPECIES.filter((s) => s.rank === r && !s.rare));

export function arenaKinds(n: number): Species[] {
  const d = dice(n);
  const out: Species[] = [];
  const mean = 1 + (n - 1) / 14; // ★: 1 at the start, 5 from bout 57
  for (let left = 3; left > 0; left -= sizeOf(out[out.length - 1])) {
    const lead = isBigBout(n) && !out.length ? 1 : 0;
    const rank = Math.max(1, Math.min(5, Math.floor(mean + d()) + lead));
    const list = byRank[rank].filter((s) => sizeOf(s) <= left && !out.some((o) => o.id === s.id || o.model === s.model));
    out.push(list[Math.floor(d() * list.length)]);
  }
  return out;
}

export function arenaTeam(n: number): MonsterData[] {
  return arenaKinds(n).map((sp, i) => {
    const m = createMonster(sp.id, boutLevel(n), boutPlus(n) + (isBigBout(n) && i === 0 ? 6 : 0));
    // From the 60th bout on, those that have a 秘伝 of their own know it.
    const own = n >= 60 ? Object.keys(SECRETS).find((id) => SECRETS[id].only === sp.id) : undefined;
    if (own && !m.known!.some((k) => lineOf(k) === lineOf(own))) m.known = [own, ...m.known!.slice(1 - kitMax(sp))];
    healFull(m);
    return m;
  });
}

// After a bout won on the way up from the first: part of the HP and MP comes back (those who fell get up with it), and
// all of it after every tenth.
export const REST = 0.25;
export function restAfter(party: MonsterData[], n: number, all: boolean): void {
  for (const m of party) {
    if (all || isBigBout(n)) { healFull(m); continue; }
    const st = statsOf(m);
    m.hp = Math.min(st.hp, m.hp + Math.ceil(st.hp * REST));
    m.mp = Math.min(st.mp, m.mp + Math.ceil(st.mp * REST));
  }
}
