import { SECRETS, SPECIES, lineOf, type Species } from './data';
import { type MonsterData, createMonster, healFull, statsOf } from './Monster';

// The colosseum: bout after bout against three monsters, each bout a little harder than the one before, without end.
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
// How raised they are: from less than a wild one's strength up; beyond level 99 this alone goes on growing.
export function boutPlus(n: number): number {
  return Math.round(n <= 50 ? -20 + n * 0.4 : n <= 98 ? (n - 50) * 0.6 : 29 + (n - 98) * 2);
}

const byRank = [0, 1, 2, 3, 4, 5].map((r) => SPECIES.filter((s) => s.rank === r && !s.rare));

export function arenaKinds(n: number): Species[] {
  const d = dice(n);
  const out: Species[] = [];
  const mean = 1 + (n - 1) / 14; // ★: 1 at the start, 5 from bout 57
  for (let i = 0; i < 3; i++) {
    const lead = isBigBout(n) && i === 1 ? 1 : 0;
    const rank = Math.max(1, Math.min(5, Math.floor(mean + d()) + lead));
    const list = byRank[rank].filter((s) => !out.some((o) => o.id === s.id || o.model === s.model));
    out.push(list[Math.floor(d() * list.length)]);
  }
  return out;
}

export function arenaTeam(n: number): MonsterData[] {
  return arenaKinds(n).map((sp, i) => {
    const m = createMonster(sp.id, boutLevel(n), boutPlus(n) + (isBigBout(n) && i === 1 ? 6 : 0));
    // From the 60th bout on, those that have a 秘伝 of their own know it.
    const own = n >= 60 ? Object.keys(SECRETS).find((id) => SECRETS[id].only === sp.id) : undefined;
    if (own && !m.known!.some((k) => lineOf(k) === lineOf(own))) m.known = [own, ...m.known!.slice(-7)];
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
