import type { Area } from './data';
import { type MonsterData, traitsOf } from './Monster';

// Getting about in a land: how often monsters are met, how fast one walks, and the sand of a key's room.

// A key's room lasts as long as the sand in the glass. Walking and fighting use it up; standing still, menus and
// talking do not. What a won battle gives grows with the floor, so the way down has to be weighed against it.
export const SAND = 500;
const TURN_SAND = 8; // a turn of a battle
export const CALL_SAND = 4; // calling a monster up
export const GRAIN_SAND = 120; // what 時の砂 puts back (once a visit)

const DEEP = [1, 1.6, 2.4, 3.5];
const deepAt = (floor: number) => DEEP[Math.max(1, Math.min(DEEP.length, floor)) - 1];
// How many times the experience, the gold and the chance of a scout on a floor.
export function boonAt(a: Area, floor: number): { exp: number; gold: number; scout: number } {
  const k = a.kind === 'key' ? deepAt(floor) : 1;
  const of = (n: number | undefined, by: number) => (n && n > 1 ? n * by : 1);
  return { exp: of(a.exp, k), gold: of(a.gold, k), scout: of(a.scout, 1 + (k - 1) * 0.6) };
}

// What is at work on the party for so many more steps.
export type AuraId = 'lure' | 'hush' | 'haste';
export type Auras = Partial<Record<AuraId, number>>;
export const AURA_NAME: Record<AuraId, string> = { lure: 'まものよせ', hush: 'まものよけ', haste: '早足' };

const has = (party: MonsterData[], id: string) => party.some((m) => traitsOf(m).includes(id));

// The chance that a step meets a monster (tall: in tall grass; since: steps since the last battle).
export function meetRate(party: MonsterData[], auras: Auras, tall: boolean, since: number): number {
  if (auras.hush || since <= (auras.lure ? 2 : 5)) return 0;
  let k = auras.lure ? 3 : 1;
  k *= has(party, 'noisy2') ? 2 : has(party, 'noisy') ? 1.5 : 1;
  k *= has(party, 'stealth2') ? 0.25 : has(party, 'stealth') ? 0.5 : 1;
  return Math.min(0.6, (tall ? 0.1 : 0.045) * k);
}
// How many times as fast as usual the party walks.
export function walkSpeed(party: MonsterData[], auras: Auras): number {
  return Math.min(2.2, (auras.haste ? 1.6 : 1) * (has(party, 'strider2') ? 1.5 : has(party, 'strider') ? 1.25 : 1));
}
const thrift = (party: MonsterData[]) => (has(party, 'sandkeep') ? 0.8 : 1);
export const stepSand = (party: MonsterData[], auras: Auras) => thrift(party) / walkSpeed(party, auras);
export const turnSand = (party: MonsterData[]) => TURN_SAND * thrift(party);
