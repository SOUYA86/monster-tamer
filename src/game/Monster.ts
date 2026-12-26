import { needOf, FAMILY_RECIPES, GROWTH, SIZE_MULT, kitMax, sizeOf, LEARN, LEARN_MIN_LEVEL, SECRETS, SKILLS, SKILL_EVOLVE, SPECIES, SPECIES_BY_ID, SPECIES_RECIPES, TRAITS, TRAIT_EVOLVE, VARIANT_BY_ID, baseOf, evolveAny, lineOf, speciesSet, variantOf, type Area, type Species, type Stats } from './data';

// One monster: a wild one met in battle or one of the player's own.

export type Tactic = 'free' | 'attack' | 'save' | 'heal';
export const TACTIC_NAME: Record<Tactic, string> = {
  free: 'おまかせ',
  attack: 'こうげき重視',
  save: 'MPを使わない',
  heal: 'いのち優先',
};

export interface MonsterData {
  uid: number;
  species: string;
  name: string;
  level: number;
  exp: number;
  plus: number; // 配合で上がる強さの値
  hp: number;
  mp: number;
  skills: string[]; // (unused; kept for old saves)
  inherited: string[]; // old saves: skills taken over by breeding
  traits?: string[]; // old saves: traits taken over by breeding
  kit?: string[]; // old saves: the three skills and traits chosen at breeding
  known?: string[]; // the skills and traits it has (eight at most; the big ones more: kitMax), in the form it has them
  pool?: string[]; // what it can still learn
  pending?: string[]; // learned while it had no room: waiting for the player to choose what to drop
  arts?: string[]; // the 秘伝 that came to it (learned or given up: each comes once)
  tactic: Tactic;
  generation: number;
  bonus?: Partial<Stats>; // raised for good by the stat fruits
}

let nextUid = 1;
export function setNextUid(n: number): void {
  nextUid = Math.max(nextUid, n);
}

export function maxLevel(m: { species: string; plus: number; level?: number }): number {
  // (one met in the wild beyond that is fully grown as it is)
  return Math.max(m.level ?? 1, Math.min(99, 25 + SPECIES_BY_ID[m.species].rank * 5 + m.plus));
}

export function expToNext(level: number): number {
  // (the first levels come quickly, so that breeding, at BREED_LEVEL, is soon in reach; from 15 on it is the full amount)
  const ease = Math.min(1, 0.55 + 0.05 * Math.max(0, level - 6));
  return Math.max(4, Math.floor(6 * Math.pow(level, 1.8) * ease));
}

export function statsOf(m: { species: string; level: number; plus: number; bonus?: Partial<Stats> }): Stats {
  const sp = SPECIES_BY_ID[m.species];
  const b = m.bonus ?? {};
  const big = SIZE_MULT[sizeOf(sp)];
  const out = {} as Stats;
  for (const k of Object.keys(GROWTH) as Array<keyof Stats>) {
    const base = sp.base[k] * (big[k] ?? 1);
    out[k] = Math.max(1, Math.floor((base + base * GROWTH[k] * (m.level - 1)) * (1 + m.plus / 40))) + (b[k] ?? 0);
  }
  return out;
}

// --- skills and traits: what it has, what it can learn -----------------------------------------------

// The skills and traits it has now (an old save is brought over first).
export function knownOf(m: MonsterData): string[] {
  if (!m.known) migrate(m);
  return m.known!;
}
export function skillsOf(m: MonsterData): string[] {
  return knownOf(m).filter((id) => SKILLS[id]);
}
export function traitsOf(m: MonsterData): string[] {
  return knownOf(m).filter((id) => TRAITS[id]);
}
export function poolOf(m: MonsterData): string[] {
  if (!m.known) migrate(m);
  return m.pool!;
}

// Whether it meets what learning `id` asks: its level, or (from level 2) the stat.
export function meets(m: MonsterData, id: string, st: Stats = statsOf(m)): boolean {
  const r = LEARN[id];
  return m.level >= LEARN_MIN_LEVEL && (m.level >= r.lv || st[r.stat] >= r.need);
}

// An old save: what it had under the old rules (its species' own skills by level, what breeding gave it),
// kept as far as eight go; the rest of its species' own is left to learn.
function migrate(m: MonsterData): void {
  const own = speciesSet(SPECIES_BY_ID[m.species]);
  const old = [...(m.kit ?? []), ...(m.inherited ?? []), ...(m.traits ?? [])].filter((id) => SKILLS[id] || TRAITS[id]);
  m.known = [];
  m.pool = [];
  for (const id of [own[0], ...old]) addKnown(m, id);
  m.pool = own.filter((id) => !m.known!.some((k) => lineOf(k) === lineOf(id)));
  learnNew(m, true);
}



function addKnown(m: MonsterData, id: string): boolean {
  if (m.known!.some((k) => lineOf(k) === lineOf(id))) return false;
  m.known!.push(evolveAny(id, m.level));
  return true;
}

// Learns what it now can. A wild one (auto) that has no room drops what it learned earliest; one of the
// player's waits in `pending` for the player to choose. Returns the messages.
export function learnNew(m: MonsterData, auto = false): string[] {
  const out: string[] = [];
  const known = m.known!;
  // What it has grows with its level.
  for (let i = 0; i < known.length; i++) {
    const up = evolveAny(known[i], m.level);
    if (up === known[i]) continue;
    out.push(SKILLS[up] ? `${m.name}の ${SKILLS[known[i]].name}が ${SKILLS[up].name}に 進化した！` : `${m.name}の 体質「${TRAITS[known[i]].name}」が「${TRAITS[up].name}」に 進化した！`);
    known[i] = up;
  }
  const st = statsOf(m);
  const ready = m.pool!.filter((id) => meets(m, id, st)).sort((a, b) => LEARN[a].lv - LEARN[b].lv);
  for (const id of ready) {
    m.pool = m.pool!.filter((x) => x !== id);
    if (known.some((k) => lineOf(k) === lineOf(id)) || m.pending?.includes(id)) continue;
    if (known.length >= kitMax(SPECIES_BY_ID[m.species])) {
      if (auto) {
        known.sort((a, b) => LEARN[a].lv - LEARN[b].lv);
        known.shift();
      } else {
        (m.pending ??= []).push(id);
        continue;
      }
    }
    addKnown(m, id);
    const now = known[known.length - 1];
    if (!auto) out.push(SKILLS[now] ? `${m.name}は ${SKILLS[now].name}を おぼえた！` : `${m.name}は 体質「${TRAITS[now].name}」を 身につけた！`);
  }
  // 秘伝: only for the player's own (a wild one never finds them), one at a time.
  const art = auto || m.pending?.length ? undefined : readyArt(m, st);
  if (art) {
    (m.arts ??= []).push(art);
    out.push(`${m.name}の 中で ちからと ちからが むすびついた…！`);
    if (known.length >= kitMax(SPECIES_BY_ID[m.species])) (m.pending ??= []).push(art);
    else {
      known.push(art);
      out.push(SKILLS[art] ? `秘伝の技 ${SKILLS[art].name}を ひらめいた！` : `秘伝の体質「${TRAITS[art].name}」に めざめた！`);
    }
  }
  return out;
}

// A 秘伝 it has everything for: one of each group of what it is made of, and the level or the stat.
function readyArt(m: MonsterData, st: Stats): string | undefined {
  const lines = new Set(m.known!.map(lineOf));
  return Object.keys(SECRETS)
    .filter((id) => (!SECRETS[id].only || SECRETS[id].only === m.species) && !lines.has(id) && !m.pool!.includes(id) && !m.arts?.includes(id) && SECRETS[id].from.every((g) => g.some((x) => lines.has(x))) && meets(m, id, st))
    .sort((a, b) => Number(!!SECRETS[b].only) - Number(!!SECRETS[a].only) || LEARN[a].lv - LEARN[b].lv)[0];
}

// The player's choice for something waiting to be learned: drop `drop` (one it has, or `id` itself) to make room.
export function settleLearn(m: MonsterData, id: string, drop: string): string {
  m.pending = (m.pending ?? []).filter((x) => x !== id);
  const name = (x: string) => (SKILLS[x] ? SKILLS[x].name : `「${TRAITS[x].name}」`);
  if (drop === id) return `${m.name}は ${name(id)}を おぼえるのを あきらめた。`;
  m.known = knownOf(m).filter((x) => x !== drop);
  addKnown(m, id);
  return `${m.name}は ${name(drop)}を わすれて ${name(m.known[m.known.length - 1])}を おぼえた！`;
}

export function createMonster(speciesId: string, level: number, plus = 0): MonsterData {
  const sp = SPECIES_BY_ID[speciesId];
  const m: MonsterData = {
    uid: nextUid++,
    species: speciesId,
    name: sp.name,
    level,
    exp: 0,
    plus,
    hp: 0,
    mp: 0,
    skills: [],
    inherited: [],
    tactic: 'free',
    generation: 0,
  };
  // It is born knowing its species' first skill; the rest it learns by its level and stats.
  const own = speciesSet(sp);
  m.known = [];
  addKnown(m, own[0]);
  m.pool = own.slice(1);
  learnNew(m, true);
  const st = statsOf(m);
  m.hp = st.hp;
  m.mp = st.mp;
  return m;
}

// An area's boss (first) and its followers.
// A wild monster of an area. A つわもの is of few stars, and raised to make up for it.
export function wildOne(area: Area, id: string, level: number): MonsterData {
  const vet = area.vets.includes(id);
  const m = createMonster(id, level, area.wildPlus + (vet ? VET_PLUS[SPECIES_BY_ID[id].rank] ?? 0 : 0));
  if (vet) m.name = `つわもの${m.name}`;
  if (area.kind === 'key') shell(m);
  return m;
}
const VET_PLUS = [0, 30, 18, 8];

// The monsters of a key's room take long to bring down: more HP but little MP, and most are proof against blows or against spells
// (always the same way for a species, and told by the name).
const SHELLS: Array<[name: string, traits: string[]]> = [
  ['いわはだ', ['sturdy2', 'critGuard', 'bulwark']],
  ['まよけ', ['mguard2', 'elemGuard', 'allRes']],
  ['', []],
];
function shell(m: MonsterData): void {
  let h = 7;
  for (const c of m.species) h = (h * 31 + c.charCodeAt(0)) % 9973;
  const [name, traits] = SHELLS[[0, 1, 0, 1, 2][h % 5]];
  m.name = name + m.name;
  // (what strikes with HP or defense would be deadly from one with so much of them)
  m.known = [...knownOf(m).filter((id) => id !== 'lastWill' && !SKILLS[id]?.selfDestruct && !SKILLS[id]?.useDef && !traits.some((t) => lineOf(t) === lineOf(id))), ...traits];
  const s = statsOf(m);
  m.bonus = { hp: Math.round(s.hp * 3), mp: -Math.round(s.mp * 0.75), atk: -Math.round(s.atk * 0.3), wis: -Math.round(s.wis * 0.3), def: name === 'いわはだ' ? Math.round(s.def * 0.7) : 0 };
  healFull(m);
}

export function bossTeam(area: Area): MonsterData[] {
  const b = area.boss;
  const team = [createMonster(b.species, b.level, b.plus), ...b.minions.map(([id, lv]) => createMonster(id, lv, b.minionPlus ?? 0))];
  team[0].name = b.name;
  team.forEach((m, i) => {
    const kit = b.kits?.[i];
    const hp = (i ? b.minionHp : b.hp) ?? 0;
    if (!kit && !hp) return;
    if (kit) {
      m.known = [...kit];
      m.pool = [];
      m.tactic = 'attack';
    }
    m.bonus = { hp };
    healFull(m);
  });
  return team;
}

export function speciesOf(m: { species: string }): Species {
  return SPECIES_BY_ID[m.species];
}

// Adds experience; returns the messages for each level gained (and skills learned).
export function gainExp(m: MonsterData, amount: number): string[] {
  const out: string[] = [];
  if (m.level >= maxLevel(m)) {
    // (fully grown, it may still find a 秘伝 in what it has learned since)
    knownOf(m);
    return learnNew(m);
  }
  m.exp += amount;
  while (m.level < maxLevel(m) && m.exp >= expToNext(m.level)) {
    m.exp -= expToNext(m.level);
    m.level++;
    healFull(m); // (a level gained fills its HP and MP)
    out.push(`${m.name}は レベル${m.level}に あがった！`);
    knownOf(m);
    out.push(...learnNew(m));
  }
  if (m.level >= maxLevel(m)) m.exp = 0;
  return out;
}

export function healFull(m: MonsterData): void {
  const st = statsOf(m);
  m.hp = st.hp;
  m.mp = st.mp;
}

// --- breeding ---------------------------------------------------------------------

export const BREED_LEVEL = 10;

// The child, the first of these that the line is up to:
// 1. what an exact recipe for the two species (by their original forms) says, the one asking the most first;
// 2. when the partner is a variant, the pedigree's own species in the partner's form;
// 3. what the recipe for the two families says;
// 4. a monster of the pedigree's family.
// A variant pedigree passes its form on. Every ★4 and ★5 asks for a +value (needOf); and but for the exact recipes, a
// child is a rank above its parents' average at the most, a ★5 never comes of the families, nor a ★5 form of lesser
// parents, nor a rare one at all.
export function breedResult(pedigree: MonsterData, partner: MonsterData): Species {
  const a = speciesOf(pedigree);
  const b = speciesOf(partner);
  const ba = baseOf(a);
  const bb = baseOf(b);
  const plus = breedPlus(pedigree, partner);
  const cap = Math.floor((a.rank + b.rank) / 2) + 1;
  const ready = (sp: Species | undefined, exact = false): sp is Species =>
    !!sp && needOf(sp) <= plus && (exact || sp.rank <= cap) && !(sp.variant && sp.rank >= 5 && Math.min(a.rank, b.rank) < 4);
  const inForm = (sp: Species, exact = false): Species | undefined => {
    const v = a.variant && variantOf(sp.id, a.variant);
    return ready(v || undefined, exact) ? (v as Species) : ready(sp, exact) ? sp : undefined;
  };
  for (const id of recipesFor(ba, bb)) {
    const child = inForm(SPECIES_BY_ID[id], true);
    if (child) return child;
  }
  if (b.variant) {
    const v = variantOf(ba.id, b.variant);
    if (ready(v)) return v;
  }
  const fam = FAMILY_RECIPES.find(([p, q]) => p === ba.family && q === bb.family);
  const own = SPECIES.filter((sp) => !sp.parent && !sp.rare && sp.family === ba.family && sp.rank < 5 && ready(sp));
  own.sort((x, y) => y.rank - x.rank || +(x.id === ba.id) - +(y.id === ba.id));
  return (fam && inForm(SPECIES_BY_ID[fam[2]])) ?? (own[0] && inForm(own[0])) ?? ba;
}
function recipesFor(ba: Species, bb: Species): string[] {
  return SPECIES_RECIPES.filter(([p, q]) => p === ba.id && q === bb.id).map(([, , c]) => c).sort((x, y) => needOf(SPECIES_BY_ID[y]) - needOf(SPECIES_BY_ID[x]));
}

// What the two would make (either way round) had their line come further: shown as something still to reach.
export function breedLater(pedigree: MonsterData, partner: MonsterData): Species[] {
  const [a, b] = [baseOf(speciesOf(pedigree)), baseOf(speciesOf(partner))];
  const plus = breedPlus(pedigree, partner);
  return [...new Set([...recipesFor(a, b), ...recipesFor(b, a)])].map((id) => SPECIES_BY_ID[id]).filter((sp) => needOf(sp) > plus);
}

export function breedPlus(pedigree: MonsterData, partner: MonsterData): number {
  return Math.min(99, Math.floor((pedigree.plus + partner.plus) / 2) + 1 + Math.floor((pedigree.level + partner.level) / 20));
}

// --- what the child takes over ------------------------------------------------------------
// The child is born knowing what both parents know (grown, if both have it grown). Everything else either
// parent knows, and everything the parents' species and its own species learn, it can learn as it grows.
// A form's signature skill stays with that kind of form.
export interface BreedPlan {
  known: string[];
  pool: string[];
}
export function breedPlan(pedigree: MonsterData, partner: MonsterData, child: Species): BreedPlan {
  const label = child.variant ? VARIANT_BY_ID[child.variant].label : undefined;
  const fits = (id: string) => !SKILLS[id]?.signature || SKILLS[id].signature === label;
  const a = knownOf(pedigree).filter(fits);
  const b = knownOf(partner).filter(fits);
  const depth = (id: string) => {
    let n = 0;
    for (let x = lineOf(id); x !== id; x = (SKILL_EVOLVE[x] ?? TRAIT_EVOLVE[x])[1]) n++;
    return n;
  };
  const known: string[] = [];
  for (const id of a) {
    const other = b.find((x) => lineOf(x) === lineOf(id));
    if (other) known.push(depth(other) < depth(id) ? other : id);
  }
  // What it can learn: one of each line, in the form that comes soonest.
  const cands = [...a, ...b].map(lineOf).concat(speciesSet(speciesOf(pedigree)), speciesSet(speciesOf(partner)), speciesSet(child)).filter(fits);
  const best = new Map<string, string>();
  for (const id of cands) {
    const l = lineOf(id);
    if (known.some((k) => lineOf(k) === l)) continue;
    const cur = best.get(l);
    if (!cur || LEARN[id].lv < LEARN[cur].lv) best.set(l, id);
  }
  const pool = [...best.values()].sort((x, y) => LEARN[x].lv - LEARN[y].lv);
  return { known: known.slice(0, kitMax(child)), pool };
}

// The species the child may be: what the two make together -- with either as the pedigree, since that can make
// another -- or either parent's own. Each with where it comes from (a parent's own species said as such).
export type ChildFrom = 'cross' | 'reverse' | 'pedigree' | 'partner';
export function breedChoices(pedigree: MonsterData, partner: MonsterData): Array<{ species: Species; from: ChildFrom }> {
  const a = speciesOf(pedigree);
  const b = speciesOf(partner);
  const from = (sp: Species, made: ChildFrom): ChildFrom => (sp === a ? 'pedigree' : sp === b ? 'partner' : made);
  const out: Array<{ species: Species; from: ChildFrom }> = [];
  for (const [sp, f] of [[breedResult(pedigree, partner), 'cross'], [breedResult(partner, pedigree), 'reverse'], [a, 'pedigree'], [b, 'partner']] as const) {
    if (!out.some((c) => c.species === sp)) out.push({ species: sp, from: from(sp, f) });
  }
  return out;
}

export function breed(pedigree: MonsterData, partner: MonsterData, child = breedResult(pedigree, partner)): MonsterData {
  const plus = breedPlus(pedigree, partner);
  const plan = breedPlan(pedigree, partner, child);
  const m = createMonster(child.id, 1, plus);
  m.known = plan.known;
  m.pool = plan.pool;
  m.pending = [];
  m.generation = Math.max(pedigree.generation, partner.generation) + 1;
  return m;
}
