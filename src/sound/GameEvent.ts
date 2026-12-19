import type { Position } from './types';

// Emitted by Game whenever something effect/sound-worthy happens, so the
// rendering and audio layers can react without Game knowing anything
// about how it's presented.
export type GameEventType =
  | 'hit'
  | 'miss'
  | 'block'
  | 'heal'
  | 'death'
  | 'explode'
  | 'title'
  | 'weak'
  | 'pickup'
  | 'wand'
  | 'trap'
  | 'attack'
  | 'descend'
  // A boss's eruption: the ground at pos (drawn only; the sound comes with the 'explode' sent alongside).
  | 'erupt'
  // A boss fight's own sounds (Sfx.boss): a special attack warned of or landing, the arena's ground changing, the
  // boss's voice -- `kind` is the BossCue, `voice` the boss whose cry goes with it.
  | 'boss'
  // The hero using or throwing an item: `kind` is the UseMotion, `color` the item's; drawn only, but for gear put on
  // and food eaten (`look`: the WeaponLook or ArmorLook, or the sort of food), which are heard too.
  | 'use'
  // A phoenix feather burning up to bring the fallen hero back (drawn and heard; `color` the feather's).
  | 'revive'
  // A monster's special at work (SpecialFx.ts, Sfx.special): `kind` what it did -- to the hero ('poison', 'freeze',
  // 'steal', 'crack', ..., `from` the monster) or of its own ('split', 'summon', 'leap', 'mimic', ...).
  | 'special';

// The boss fights' sounds, one each: '-warn' when a move is warned of (its marks laid), the bare name when it lands;
// '-spread' when a boss's bad ground (BLIGHTS) or an omen of it shows up, the bare name when the hero is on it.
export type BossCue =
  // any boss: the fight begins, it rages, it loses patience (fury), it calls up its retinue
  | 'awaken' | 'rage' | 'fury' | 'call'
  // the golem: fists raised, the floor's lava stirring, lava lobbed, cooling lava spat; the lava going up, setting
  | 'slam-warn' | 'vent-warn' | 'lob-warn' | 'bind-warn' | 'lava' | 'bind'
  // the shadow: splitting, blinking away, the cross of darkness laid and striking, the floor cracking and falling
  | 'split' | 'blink' | 'void-warn' | 'void' | 'crumble-warn' | 'crumble'
  // the serpent: the jet (and the fence of jets), the wave, the tide coming in and going out, water spilling and
  // drying up, making for the water
  | 'jet-warn' | 'fence-warn' | 'jet' | 'wave-warn' | 'wave' | 'tide-warn' | 'tide' | 'ebb' | 'spill' | 'drain' | 'dive'
  // the bird: the storm's bolts, charged by one, calling one down, the numbing cloud, the thunder round it, the swoop
  | 'bolt-warn' | 'bolt' | 'charged' | 'draw-warn' | 'numb-warn' | 'numb' | 'thunder-warn' | 'swoop-warn' | 'swoop'
  // the king: the cut of his sword, judgment, a seal broken, the seals turning a blow aside
  | 'blade-warn' | 'blade' | 'judge-warn' | 'judge' | 'seal' | 'shield'
  // the bad ground of the arenas and the omens of it
  | 'scorch-spread' | 'scorch' | 'mire-spread' | 'mire' | 'charge-spread' | 'charge' | 'curse-spread' | 'curse';

// Every BossCue (for the checks and the listening scripts).
export const BOSS_CUES: BossCue[] = [
  'awaken', 'rage', 'fury', 'call',
  'slam-warn', 'vent-warn', 'lob-warn', 'bind-warn', 'lava', 'bind',
  'split', 'blink', 'void-warn', 'void', 'crumble-warn', 'crumble',
  'jet-warn', 'fence-warn', 'jet', 'wave-warn', 'wave', 'tide-warn', 'tide', 'ebb', 'spill', 'drain', 'dive',
  'bolt-warn', 'bolt', 'charged', 'draw-warn', 'numb-warn', 'numb', 'thunder-warn', 'swoop-warn', 'swoop',
  'blade-warn', 'blade', 'judge-warn', 'judge', 'seal', 'shield',
  'scorch-spread', 'scorch', 'mire-spread', 'mire', 'charge-spread', 'charge', 'curse-spread', 'curse',
];

// What the hero swings, as far as the sound of it goes.
export type WeaponFamily = 'bare' | 'blade' | 'dagger' | 'greatsword' | 'axe' | 'blunt';

// How an 'attack' is drawn: a melee lunge toward the target, or a
// projectile/beam travelling from `from` to `pos`.
export type AttackStyle = 'melee' | 'arrow' | 'beam' | 'magic' | 'throw';

export interface GameEvent {
  type: GameEventType;
  pos: Position;
  amount?: number;
  isPlayer?: boolean;
  // 'attack' only: where it came from (possibly off-screen) and its style.
  from?: Position;
  // 'wand' only: where the item was aimed, when it was aimed at something (`from` is where the hero stood, which a
  // teleport leaves behind; `kind` is the wandEffect, or 'rune' / 'synergy' / 'smith' / 'potion' / 'cure').
  to?: Position;
  style?: AttackStyle;
  // 'title' only: the name of the title just earned.
  text?: string;
  // For the sound: the kind of monster involved (attack, hit, miss, block, death), of trap (trap) or of
  // item (pickup); the hero's weapon (attack, hit); a critical blow; the blow as a share of the
  // defender's max HP (hit).
  kind?: string;
  weapon?: WeaponFamily;
  // 'use' only: the look of the weapon or armor put on, or the sort of food eaten (for its sound).
  look?: string;
  crit?: boolean;
  ratio?: number;
  // 'boss' only: the boss (its kind) whose voice goes with the sound.
  voice?: string;
  // 'use' only: the color of the item in the hero's hand.
  color?: string;
  // Drawn but not heard: a boss's own sound ('boss') stands in for it.
  quiet?: boolean;
}
