// Cries: the hero's grunt when a blow lands and his shout when he falls, and a voice for each monster -- a goblin's
// shriek, an orc's growl, a bat's squeak, a ghost's moan. They are made the way the singers are (Voices.ts), a
// glottal pulse and breath through the formants of a vowel, but here everything moves over the cry: the pitch leaps
// and falls, the mouth goes from one vowel to the next ("gu-a!"), the voice breaks into a growl or into breath. The
// length of the throat sets how big the creature sounds: a bat's tract is a third of a man's (its formants three
// times as high), an ogre's longer. A creature with no throat at all hisses or whispers: noise through the vowel.
//
// Still no audio files: a cry is computed in a few milliseconds the first time it is needed (Sfx keeps a few takes
// of each).

import type { MonsterKind } from './Monster';
import { glottalHarmonics, pulseTable, TABLE } from './Voices';

// A blow taken, a heavy blow taken, the fall; and a boss's voice on its big moves (ROARS: the bosses alone have one).
export type Moment = 'hurt' | 'big' | 'death' | 'roar';
type V = 'a' | 'i' | 'u' | 'e' | 'o';
type Pts = Array<[number, number]>;
// A level that holds over the cry, or moves: [share of the cry, level] points.
type Level = number | Pts;

// The first five formants of a man's vowels (Hz), the Japanese ones: 'u' with the lips spread, not rounded.
const VOWELS: Record<V, number[]> = {
  a: [750, 1150, 2500, 3400, 4100],
  i: [290, 2200, 2950, 3500, 4200],
  u: [340, 1250, 2300, 3300, 4000],
  e: [480, 1850, 2550, 3400, 4100],
  o: [500, 850, 2450, 3350, 4000],
};
const LEVELS = [0, -4, -9, -14, -20];
const WIDTHS = [80, 100, 140, 190, 250];

// How the folds open and close: slack (soft, breathy), as in speech, or pressed (a strained shout, bright).
const FOLDS = { lax: [0.5, 0.2], modal: [0.4, 0.13], pressed: [0.32, 0.07] } as const;

export interface Cry {
  dur: number;
  // [share of the cry, Hz], glided between in log pitch
  pitch: Pts;
  vowel: Array<[number, V]>;
  amp: Pts;
  // the formants times this: 1 a man, about 1.2 a woman, 3 a bat; under 1 a bigger throat than a man's
  tract: number;
  folds?: keyof typeof FOLDS;
  // the voice itself (0 for a whisper or a hiss), breath riding on it, noise through the vowel alone
  voice?: Level;
  breath?: Level;
  hiss?: Level;
  // a rough, growling voice: every other cycle of the folds weaker (a subharmonic, the growl of a big throat), or with
  // `growlHz` a flutter at that rate (a croak, a chitter, a creak, bubbling)
  growl?: Level;
  growlHz?: number;
  // a slow, even waver of the pitch (cents) and its rate (eerie: a ghost's moan, an old man's shaking voice); an
  // uneven one (cents), the strain in a shout; how unsteady the pitch is from one cycle to the next (cents)
  wobble?: number;
  wobbleHz?: number;
  shake?: number;
  jitter?: number;
  // a second throat this many cents off, at this level (many voices at once, or an octave over: unearthly)
  chorus?: number;
  chorusLevel?: number;
  // muffled (underwater) above this
  lowpass?: number;
  // the formants' bandwidth times this (a scream is wider than speech)
  wide?: number;
}

type Rand = () => number;
const pick = <T>(r: Rand, xs: T[]): T => xs[Math.floor(r() * xs.length)];
// [0,0] to 1 by `at` and back down to 0 at the end, held at `hold` over the middle: a short cry cut off by the throat
const CUT: Pts = [[0, 0], [0.07, 1], [0.6, 0.75], [0.92, 0.45], [1, 0]];
// a long cry, dying away
const FADE: Pts = [[0, 0], [0.05, 1], [0.45, 0.85], [0.8, 0.45], [1, 0]];
// a consonant's puff of noise at the start ("k", "g", "h")
const ONSET = (level: number): Pts => [[0, level], [0.1, level * 0.3], [0.16, 0], [1, 0]];
// ups and downs of a cry: a start, a peak a quarter in, an end
const arc = (a: number, b: number, c: number, at = 0.25): Pts => [[0, a], [at, b], [1, c]];
// a fall: a start, a peak, a held cry, the end
const wail = (a: number, b: number, c: number, d: number): Pts => [[0, a], [0.1, b], [0.45, c], [1, d]];

type Profile = (m: Moment, r: Rand) => Cry;

// --- the voices --------------------------------------------------------------------------------------------------

// The hero: a man's voice, pressed. "Ugh!", "Gu-ah!", and "U-waaah..." as he falls.
const hero: Profile = (m, r) => {
  if (m === 'hurt') return { dur: 0.2, pitch: arc(145, 172, 120), vowel: [[0, pick(r, ['u', 'o'] as V[])], [1, 'u']], amp: CUT, tract: 1, folds: 'pressed', breath: 0.12, growl: 0.15, hiss: ONSET(pick(r, [0, 0.5])) };
  if (m === 'big') return { dur: 0.34, pitch: arc(180, 232, 150, 0.2), vowel: [[0, 'u'], [0.2, 'a'], [1, 'a']], amp: CUT, tract: 1, folds: 'pressed', breath: 0.15, growl: 0.3, hiss: ONSET(0.5), wide: 1.2 };
  return { dur: 1.5, pitch: [[0, 190], [0.1, 250], [0.4, 225], [1, 105]], vowel: [[0, 'u'], [0.1, 'a'], [0.65, 'a'], [1, 'o']], amp: FADE, tract: 1, folds: 'pressed', breath: [[0, 0.1], [1, 0.45]], growl: [[0, 0.35], [0.4, 0.15], [1, 0.4]], shake: 35, wide: 1.2 };
};

// Goblins: a small, raspy throat. "Gya!" and a screech.
const goblin: Profile = (m) => {
  if (m === 'death') return { dur: 0.95, pitch: wail(500, 640, 560, 280), vowel: [[0, 'i'], [0.12, 'a'], [0.7, 'a'], [1, 'e']], amp: FADE, tract: 1.45, folds: 'pressed', breath: 0.2, growl: [[0, 0.35], [1, 0.6]], shake: 40, hiss: ONSET(0.4), wide: 1.3 };
  const big = m === 'big';
  return { dur: big ? 0.26 : 0.17, pitch: big ? arc(480, 620, 430) : arc(430, 540, 400), vowel: [[0, 'i'], [0.15, 'a'], [1, 'a']], amp: CUT, tract: 1.45, folds: 'pressed', breath: 0.18, growl: 0.35, hiss: ONSET(0.4) };
};

// Orcs and ogres: a big throat growling. "Guoh!" and a long roar sinking.
const orc: Profile = (m) => {
  if (m === 'death') return { dur: 1.6, pitch: wail(120, 150, 125, 60), vowel: [[0, 'u'], [0.1, 'o'], [0.7, 'o'], [1, 'u']], amp: FADE, tract: 0.82, breath: 0.2, growl: [[0, 0.65], [1, 0.9]], shake: 30, hiss: ONSET(0.3), wide: 1.2 };
  const big = m === 'big';
  return { dur: big ? 0.4 : 0.28, pitch: big ? arc(115, 145, 95) : arc(105, 125, 90), vowel: big ? [[0, 'u'], [0.2, 'a'], [1, 'o']] : [[0, 'u'], [0.3, 'o'], [1, 'o']], amp: CUT, tract: 0.82, breath: 0.2, growl: 0.65, hiss: ONSET(0.3) };
};

// Stone grinding in a deep chest: "Goh..." and a long collapse.
const golem: Profile = (m) => {
  // (the lava golem's roar: rock grinding up into a bellow and down again, "Gogoh-OOAAH...")
  if (m === 'roar') return { dur: 1.35, pitch: [[0, 46], [0.25, 66], [0.6, 60], [1, 38]], vowel: [[0, 'o'], [0.25, 'a'], [0.7, 'a'], [1, 'o']], amp: FADE, tract: 0.65, folds: 'lax', growl: 0.95, growlHz: 15, hiss: [[0, 0.8], [0.3, 0.45], [1, 0.6]], breath: 0.35, wide: 1.3 };
  if (m === 'death') return { dur: 1.9, pitch: wail(60, 66, 55, 34), vowel: [[0, 'o'], [0.6, 'o'], [1, 'u']], amp: FADE, tract: 0.65, folds: 'lax', growl: 0.9, growlHz: 17, hiss: [[0, 0.5], [1, 0.8]], breath: 0.3 };
  return { dur: m === 'big' ? 0.5 : 0.36, pitch: arc(55, 63, 48), vowel: [[0, 'o'], [1, 'u']], amp: CUT, tract: 0.65, folds: 'lax', growl: 0.9, growlHz: 17, hiss: 0.5, breath: 0.3 };
};

// Bats: a tiny throat squeaking. "Kii!" and "Kiki-iii...".
const bat: Profile = (m) => {
  if (m === 'death') return { dur: 0.5, pitch: [[0, 1900], [0.15, 2400], [0.3, 1800], [0.4, 2300], [1, 1300]], vowel: [[0, 'i'], [1, 'i']], amp: [[0, 0], [0.05, 1], [0.28, 0.6], [0.33, 0.1], [0.38, 1], [0.9, 0.5], [1, 0]], tract: 3.2, folds: 'pressed', breath: 0.1 };
  return { dur: m === 'big' ? 0.11 : 0.07, pitch: arc(1800, 2300, 1600), vowel: [[0, 'i'], [1, 'i']], amp: CUT, tract: 3.2, folds: 'pressed', breath: 0.1 };
};

// Rats: "Chu!" and "Chuuu...".
const rat: Profile = (m) => {
  if (m === 'death') return { dur: 0.45, pitch: wail(1300, 1550, 1350, 750), vowel: [[0, 'i'], [0.15, 'u'], [1, 'u']], amp: FADE, tract: 2.6, folds: 'pressed', breath: 0.15, hiss: ONSET(0.6) };
  return { dur: m === 'big' ? 0.13 : 0.09, pitch: arc(1150, 1500, 1050), vowel: [[0, 'i'], [0.4, 'u'], [1, 'u']], amp: CUT, tract: 2.6, folds: 'pressed', breath: 0.15, hiss: ONSET(0.6) };
};

// A toad: a croak, the voice chopped into pulses. "Ge-ko!" and "Gueeh...".
const toad: Profile = (m) => {
  if (m === 'death') return { dur: 0.9, pitch: wail(140, 150, 130, 95), vowel: [[0, 'u'], [0.2, 'e'], [1, 'e']], amp: FADE, tract: 1.5, growl: 0.9, growlHz: 22, breath: 0.2 };
  return { dur: 0.26, pitch: arc(150, 162, 120), vowel: [[0, 'e'], [0.45, 'e'], [0.55, 'o'], [1, 'o']], amp: [[0, 0], [0.05, 1], [0.4, 0.8], [0.48, 0.05], [0.56, 0.9], [0.9, 0.6], [1, 0]], tract: 1.5, growl: 0.9, growlHz: 28, breath: 0.2, hiss: [[0, 0], [0.47, 0], [0.5, 0.8], [0.57, 0], [1, 0]] };
};

// A lizard hisses: "Shah!" and a long hiss with a chirp in it.
const lizard: Profile = (m) => {
  if (m === 'death') return { dur: 0.8, pitch: wail(900, 1100, 800, 450), vowel: [[0, 'i'], [1, 'e']], amp: FADE, tract: 1.6, voice: [[0, 0.4], [0.3, 0.15], [1, 0]], hiss: 1 };
  return { dur: m === 'big' ? 0.28 : 0.2, pitch: arc(900, 1100, 850), vowel: [[0, 'i'], [1, 'i']], amp: CUT, tract: 1.6, voice: 0.15, hiss: 1 };
};

// The storm bird: a screech. "Kyeeh!" and a long cry falling out of the sky.
const roc: Profile = (m) => {
  // (its war cry: a long, tearing screech, "KYEEEEEH!")
  if (m === 'roar') return { dur: 0.95, pitch: [[0, 720], [0.15, 1120], [0.55, 1000], [1, 640]], vowel: [[0, 'i'], [0.2, 'e'], [0.85, 'e'], [1, 'a']], amp: FADE, tract: 1.8, folds: 'pressed', breath: 0.25, growl: 0.5, shake: 60, wide: 1.6 };
  if (m === 'death') return { dur: 2.1, pitch: [[0, 700], [0.1, 950], [0.5, 850], [1, 380]], vowel: [[0, 'i'], [0.15, 'e'], [0.8, 'e'], [1, 'a']], amp: FADE, tract: 1.7, folds: 'pressed', breath: 0.2, growl: 0.45, shake: 50, wide: 1.4 };
  return { dur: m === 'big' ? 0.42 : 0.3, pitch: arc(650, 850, 600), vowel: [[0, 'i'], [0.3, 'e'], [1, 'e']], amp: CUT, tract: 1.7, folds: 'pressed', breath: 0.2, growl: 0.45, wide: 1.3 };
};

// Ghosts: a breathy wavering voice and a second one beside it. "Hii!" and "Ooooh...".
const ghost: Profile = (m) => {
  if (m === 'death') return { dur: 1.8, pitch: [[0, 420], [0.15, 470], [1, 180]], vowel: [[0, 'o'], [0.7, 'o'], [1, 'u']], amp: FADE, tract: 1.15, folds: 'lax', breath: [[0, 0.5], [1, 0.9]], wobble: 45, wobbleHz: 3.5, chorus: 18 };
  return { dur: m === 'big' ? 0.45 : 0.35, pitch: arc(380, 480, 420), vowel: [[0, 'i'], [1, 'i']], amp: CUT, tract: 1.15, folds: 'lax', breath: 0.55, wobble: 45, wobbleHz: 3.5, chorus: 18, hiss: ONSET(0.8) };
};

// A shade only whispers: "Hah!" and a breath going out.
const shade: Profile = (m) => {
  if (m === 'death') return { dur: 1.2, pitch: [[0, 200], [1, 150]], vowel: [[0, 'a'], [0.6, 'a'], [1, 'o']], amp: FADE, tract: 1.1, voice: 0, hiss: 1 };
  return { dur: 0.22, pitch: [[0, 200], [1, 150]], vowel: [[0, 'a'], [1, 'a']], amp: CUT, tract: 1.1, voice: 0, hiss: 1 };
};

// The vampire: a man hissing through his fangs. "Guuh!" and a scream.
const vampire: Profile = (m) => {
  if (m === 'death') return { dur: 1.6, pitch: [[0, 180], [0.1, 300], [0.5, 260], [1, 120]], vowel: [[0, 'u'], [0.1, 'a'], [0.75, 'a'], [1, 'o']], amp: FADE, tract: 1, folds: 'pressed', breath: 0.2, growl: 0.4, hiss: [[0, 0.5], [1, 0.25]], shake: 40, wide: 1.3 };
  return { dur: m === 'big' ? 0.38 : 0.26, pitch: arc(160, 200, 150), vowel: [[0, 'u'], [1, 'u']], amp: CUT, tract: 1, folds: 'pressed', breath: 0.15, growl: 0.25, hiss: 0.4 };
};

// The starved: a thin, raspy wail. "Gii!" and "Giaaah...".
const starved: Profile = (m) => {
  if (m === 'death') return { dur: 1.3, pitch: wail(290, 340, 300, 150), vowel: [[0, 'i'], [0.15, 'a'], [1, 'a']], amp: FADE, tract: 1.25, breath: 0.45, growl: 0.55, shake: 45 };
  return { dur: m === 'big' ? 0.3 : 0.22, pitch: arc(260, 310, 240), vowel: [[0, 'i'], [1, 'i']], amp: CUT, tract: 1.25, breath: 0.45, growl: 0.55 };
};

// The shadow of the void: a huge, slack voice with another an octave over it. "Ooh..." and a long sinking moan.
const voidVoice: Profile = (m) => {
  // (it laughs: four breathy "fu"s and a long "haaa..." sinking, its octave over it)
  if (m === 'roar') {
    return {
      dur: 1.6,
      pitch: [[0, 125], [0.45, 105], [0.52, 135], [1, 70]],
      vowel: [[0, 'u'], [0.48, 'u'], [0.53, 'a'], [1, 'a']],
      amp: [[0, 0], [0.03, 1], [0.09, 0.12], [0.13, 0.9], [0.19, 0.12], [0.23, 0.85], [0.29, 0.1], [0.33, 0.8], [0.4, 0.05], [0.5, 0.05], [0.54, 1], [0.8, 0.55], [1, 0]],
      tract: 0.8,
      folds: 'lax',
      breath: 0.6,
      hiss: [[0, 0.5], [0.5, 0.35], [1, 0.3]],
      wobble: 30,
      wobbleHz: 2.5,
      chorus: 1203,
      chorusLevel: 0.5,
    };
  }
  if (m === 'death') return { dur: 2.6, pitch: [[0, 95], [0.1, 110], [1, 45]], vowel: [[0, 'o'], [0.5, 'a'], [1, 'u']], amp: FADE, tract: 0.75, folds: 'lax', breath: [[0, 0.5], [1, 0.9]], wobble: 30, wobbleHz: 2.5, chorus: 1203, chorusLevel: 0.5 };
  return { dur: m === 'big' ? 0.6 : 0.45, pitch: arc(85, 100, 80), vowel: [[0, 'o'], [1, 'o']], amp: CUT, tract: 0.75, folds: 'lax', breath: 0.5, wobble: 30, wobbleHz: 2.5, chorus: 1203, chorusLevel: 0.5 };
};

// Slimes have no throat: a bubbly squeak. "Pukyu!" and a squeak going flat like a balloon.
const slime: Profile = (m) => {
  if (m === 'death') return { dur: 0.8, pitch: [[0, 700], [0.2, 760], [1, 250]], vowel: [[0, 'u'], [1, 'u']], amp: FADE, tract: 2.2, folds: 'lax', growl: 0.6, growlHz: 34, voice: [[0, 1], [0.4, 0.6], [1, 0]], hiss: [[0, 0], [0.3, 0.4], [1, 0.6]], lowpass: 3000 };
  return { dur: m === 'big' ? 0.2 : 0.14, pitch: arc(600, 800, 650), vowel: [[0, 'u'], [0.6, 'i'], [1, 'i']], amp: CUT, tract: 2.2, folds: 'lax', growl: 0.6, growlHz: 34, lowpass: 3500 };
};

// Fish: the same bubbling, under water.
const fish: Profile = (m) => {
  if (m === 'death') return { dur: 0.6, pitch: [[0, 900], [0.2, 950], [1, 350]], vowel: [[0, 'u'], [1, 'u']], amp: FADE, tract: 2.4, folds: 'lax', growl: 0.7, growlHz: 40, hiss: [[0, 0], [1, 0.4]], lowpass: 2200 };
  return { dur: 0.12, pitch: arc(800, 1000, 850), vowel: [[0, 'u'], [1, 'u']], amp: CUT, tract: 2.4, folds: 'lax', growl: 0.7, growlHz: 40, lowpass: 2200 };
};

// The eel: a low hiss and a gurgle, under water. "Shuh!" and "Shururu...".
const eel: Profile = (m) => {
  if (m === 'death') return { dur: 1.0, pitch: wail(220, 240, 200, 110), vowel: [[0, 'u'], [1, 'o']], amp: FADE, tract: 1.3, voice: 0.4, hiss: 0.8, growl: 0.7, growlHz: 26, lowpass: 1800 };
  return { dur: 0.25, pitch: arc(200, 230, 190), vowel: [[0, 'u'], [1, 'u']], amp: CUT, tract: 1.3, voice: 0.3, hiss: 0.8, growl: 0.5, growlHz: 26, lowpass: 1800 };
};

// The sea serpent: a roar from a huge throat, under water.
const serpent: Profile = (m) => {
  // (a great hiss swelling into a roar, "Shaaa-GOOOH")
  if (m === 'roar') return { dur: 1.35, pitch: arc(62, 86, 55, 0.35), vowel: [[0, 'i'], [0.3, 'a'], [1, 'o']], amp: FADE, tract: 0.6, voice: [[0, 0.1], [0.3, 1], [1, 0.7]], hiss: [[0, 1], [0.3, 0.55], [1, 0.3]], breath: 0.5, growl: 0.8, lowpass: 3200, wide: 1.4 };
  if (m === 'death') return { dur: 2.4, pitch: wail(75, 95, 80, 40), vowel: [[0, 'o'], [0.15, 'a'], [0.7, 'o'], [1, 'u']], amp: FADE, tract: 0.6, breath: 0.5, growl: 0.75, shake: 30, lowpass: 2500, wide: 1.3 };
  return { dur: m === 'big' ? 0.6 : 0.45, pitch: arc(70, 85, 62), vowel: [[0, 'o'], [0.3, 'a'], [1, 'o']], amp: CUT, tract: 0.6, breath: 0.5, growl: 0.7, lowpass: 2500 };
};

// Mites: a chitter, the voice chopped fast. "Gigi!" and "Gigigiii...".
const mite: Profile = (m) => {
  if (m === 'death') return { dur: 0.6, pitch: wail(750, 820, 700, 350), vowel: [[0, 'i'], [1, 'e']], amp: FADE, tract: 2.6, folds: 'pressed', growl: 1, growlHz: 45, hiss: 0.3 };
  return { dur: m === 'big' ? 0.26 : 0.18, pitch: arc(700, 780, 650), vowel: [[0, 'i'], [1, 'i']], amp: CUT, tract: 2.6, folds: 'pressed', growl: 1, growlHz: 45, hiss: 0.3 };
};

// The moth: a thin squeak and the flutter of wings.
const moth: Profile = (m) => {
  if (m === 'death') return { dur: 0.5, pitch: [[0, 2000], [0.15, 2300], [1, 1100]], vowel: [[0, 'i'], [1, 'i']], amp: FADE, tract: 3, growl: 0.8, growlHz: 30, hiss: 0.5 };
  return { dur: 0.12, pitch: arc(1900, 2200, 1800), vowel: [[0, 'i'], [1, 'i']], amp: CUT, tract: 3, growl: 0.5, growlHz: 30, hiss: 0.4 };
};

// Mushrooms: a small squeak, "Kyu!", and a squeak going flat as they wilt.
const mushroom: Profile = (m) => {
  if (m === 'death') return { dur: 0.6, pitch: [[0, 1000], [0.15, 1150], [1, 450]], vowel: [[0, 'u'], [0.3, 'u'], [1, 'u']], amp: FADE, tract: 2.4, voice: [[0, 1], [0.6, 0.7], [1, 0.2]], hiss: [[0, 0], [1, 0.5]] };
  return { dur: m === 'big' ? 0.17 : 0.12, pitch: arc(900, 1150, 950), vowel: [[0, 'u'], [0.5, 'i'], [1, 'i']], amp: CUT, tract: 2.4, hiss: ONSET(0.5) };
};

// The vine creature: a creak, like a bough bending (the voice so slow its cycles are heard one by one).
const vine: Profile = (m) => {
  if (m === 'death') return { dur: 1.3, pitch: wail(75, 85, 70, 40), vowel: [[0, 'o'], [1, 'u']], amp: FADE, tract: 1.2, folds: 'lax', growl: 0.9, growlHz: 14, hiss: 0.2 };
  return { dur: 0.36, pitch: arc(70, 80, 60), vowel: [[0, 'o'], [1, 'o']], amp: CUT, tract: 1.2, folds: 'lax', growl: 0.9, growlHz: 14 };
};

// The illusionist: a woman. "Ah!", "Kya!" and a scream.
const witch: Profile = (m) => {
  if (m === 'death') return { dur: 1.3, pitch: wail(380, 520, 470, 240), vowel: [[0, 'i'], [0.1, 'a'], [1, 'a']], amp: FADE, tract: 1.18, breath: [[0, 0.1], [1, 0.4]], shake: 35, hiss: ONSET(0.4), wide: 1.2 };
  if (m === 'big') return { dur: 0.28, pitch: arc(380, 470, 340), vowel: [[0, 'i'], [0.2, 'a'], [1, 'a']], amp: CUT, tract: 1.18, breath: 0.12, hiss: ONSET(0.4) };
  return { dur: 0.2, pitch: arc(330, 400, 300), vowel: [[0, 'a'], [1, 'a']], amp: CUT, tract: 1.18, breath: 0.12 };
};

// The old earth mage: a low, breathy, shaking voice. "Nuu!" and "Guoh...".
const elder: Profile = (m) => {
  if (m === 'death') return { dur: 1.4, pitch: wail(115, 135, 120, 70), vowel: [[0, 'u'], [0.15, 'o'], [1, 'o']], amp: FADE, tract: 0.95, breath: 0.35, growl: 0.35, wobble: 40, wobbleHz: 6, hiss: ONSET(0.3) };
  return { dur: m === 'big' ? 0.38 : 0.28, pitch: arc(105, 125, 95), vowel: [[0, 'u'], [1, 'u']], amp: CUT, tract: 0.95, breath: 0.35, growl: 0.35, wobble: 40, wobbleHz: 6 };
};

// The light mage: a young man, higher than the hero. "Ku!" and "Nuwaaah!".
const mage: Profile = (m) => {
  if (m === 'death') return { dur: 1.2, pitch: wail(230, 310, 280, 140), vowel: [[0, 'u'], [0.1, 'a'], [1, 'a']], amp: FADE, tract: 1.05, folds: 'pressed', breath: [[0, 0.1], [1, 0.4]], growl: 0.2, shake: 35, wide: 1.2 };
  return { dur: m === 'big' ? 0.3 : 0.18, pitch: arc(170, 215, 150), vowel: m === 'big' ? [[0, 'u'], [0.2, 'a'], [1, 'a']] : [[0, 'u'], [1, 'u']], amp: CUT, tract: 1.05, folds: 'pressed', breath: 0.12, hiss: ONSET(0.5) };
};

// The ninja: stifled. A breath forced out, and "Guha..." with a last breath after it.
const ninja: Profile = (m) => {
  if (m === 'death') return { dur: 0.7, pitch: [[0, 150], [0.15, 170], [0.4, 120], [1, 100]], vowel: [[0, 'u'], [0.15, 'a'], [1, 'a']], amp: [[0, 0], [0.05, 1], [0.3, 0.6], [0.4, 0.3], [1, 0]], tract: 1, voice: [[0, 1], [0.35, 1], [0.5, 0], [1, 0]], breath: 0.3, hiss: [[0, 0.5], [0.1, 0], [0.4, 0], [0.5, 0.6], [1, 0.3]] };
  return { dur: 0.12, pitch: arc(140, 155, 120), vowel: [[0, 'u'], [1, 'u']], amp: CUT, tract: 1, breath: 0.4, hiss: 0.3 };
};

// The mirror spirit: a woman's voice and its reflection an octave over it, glassy, wavering.
const mirror: Profile = (m) => {
  if (m === 'death') return { dur: 1.6, pitch: [[0, 620], [0.1, 700], [1, 300]], vowel: [[0, 'a'], [1, 'a']], amp: FADE, tract: 1.3, folds: 'lax', breath: 0.3, wobble: 30, wobbleHz: 4, chorus: 1200, chorusLevel: 0.4 };
  return { dur: m === 'big' ? 0.35 : 0.25, pitch: arc(600, 720, 650), vowel: [[0, 'i'], [1, 'i']], amp: CUT, tract: 1.3, folds: 'lax', breath: 0.3, wobble: 30, wobbleHz: 4, chorus: 1200, chorusLevel: 0.4 };
};

// A beast's snarl: "Gau!" and a long growl (the rune eater, the mimic, the devourer, by size).
const beast: Profile = (m) => {
  if (m === 'death') return { dur: 1.2, pitch: wail(140, 175, 150, 75), vowel: [[0, 'a'], [0.6, 'a'], [1, 'o']], amp: FADE, tract: 1.1, breath: 0.3, growl: [[0, 0.6], [1, 0.85]], hiss: ONSET(0.4), wide: 1.2 };
  return { dur: m === 'big' ? 0.36 : 0.26, pitch: arc(130, 165, 115), vowel: [[0, 'a'], [0.5, 'a'], [1, 'u']], amp: CUT, tract: 1.1, breath: 0.25, growl: 0.65, hiss: ONSET(0.4) };
};

// The king at the end: a deep, commanding voice. "Nuu!", "Guoh!" and a long roar as he falls.
const king: Profile = (m) => {
  // (a commanding roar with a second voice an octave under it, "Nuuoooh!")
  if (m === 'roar') return { dur: 1.25, pitch: [[0, 95], [0.15, 140], [0.6, 125], [1, 82]], vowel: [[0, 'u'], [0.15, 'o'], [0.8, 'o'], [1, 'u']], amp: FADE, tract: 0.85, folds: 'pressed', breath: 0.15, growl: [[0, 0.3], [1, 0.6]], shake: 25, wide: 1.2, chorus: -1200, chorusLevel: 0.45, hiss: ONSET(0.3) };
  if (m === 'death') return { dur: 3, pitch: [[0, 110], [0.08, 150], [0.5, 135], [1, 55]], vowel: [[0, 'u'], [0.08, 'o'], [0.75, 'o'], [1, 'u']], amp: FADE, tract: 0.85, folds: 'pressed', breath: [[0, 0.1], [1, 0.5]], growl: [[0, 0.3], [1, 0.7]], shake: 30, wide: 1.2 };
  if (m === 'big') return { dur: 0.45, pitch: arc(110, 140, 100), vowel: [[0, 'u'], [0.2, 'o'], [1, 'o']], amp: CUT, tract: 0.85, folds: 'pressed', breath: 0.12, growl: 0.35, hiss: ONSET(0.3) };
  return { dur: 0.32, pitch: arc(100, 125, 95), vowel: [[0, 'u'], [1, 'u']], amp: CUT, tract: 0.85, folds: 'pressed', breath: 0.12, growl: 0.3 };
};

// Who sounds like what, bent to suit: the pitch and the throat times these, and how loud (bosses louder).
interface Casting { voice: Profile; pitch?: number; tract?: number; vol?: number }
const CAST: Record<MonsterKind, Casting | null> = {
  slime: { voice: slime },
  splitter: { voice: slime, pitch: 1.2, tract: 1.1 },
  regenslime: { voice: slime, pitch: 0.85 },
  goblin: { voice: goblin },
  archer: { voice: goblin, pitch: 1.08 },
  summoner: { voice: goblin, pitch: 0.9, tract: 0.95 },
  orc: { voice: orc },
  berserker: { voice: orc, pitch: 1.3, tract: 0.9 },
  sunderer: { voice: orc, pitch: 0.8, tract: 0.85 },
  golem: { voice: golem },
  lavagolem: { voice: golem, pitch: 0.9, tract: 0.85, vol: 1.4 },
  bat: { voice: bat },
  bombrat: { voice: rat },
  thief: { voice: rat, pitch: 0.85, tract: 0.9 },
  toad: { voice: toad },
  leaper: { voice: lizard },
  thunderroc: { voice: roc, vol: 1.4 },
  ghost: { voice: ghost },
  wraith: { voice: ghost, pitch: 0.75, tract: 0.88 },
  shade: { voice: shade },
  vampire: { voice: vampire },
  famished: { voice: starved },
  voidshade: { voice: voidVoice, vol: 1.4 },
  rustmite: { voice: mite },
  moth: { voice: moth },
  frostcap: { voice: mushroom },
  confusecap: { voice: mushroom, pitch: 1.12 },
  miasma: { voice: mushroom, pitch: 0.78, tract: 0.9 },
  binder: { voice: vine },
  illusionist: { voice: witch },
  earthshaper: { voice: elder },
  beamer: { voice: mage },
  stalker: { voice: ninja },
  mirrorspirit: { voice: mirror },
  runeeater: { voice: beast },
  mimic: { voice: beast, pitch: 0.9, tract: 0.95 },
  devourer: { voice: beast, pitch: 0.62, tract: 0.78 },
  piranha: { voice: fish },
  eel: { voice: eel },
  seaserpent: { voice: serpent, vol: 1.4 },
  endking: { voice: king, vol: 1.4 },
  blackknight: { voice: king, pitch: 0.82, tract: 0.8, vol: 1.4 },
  // (the flying head wails)
  knighthead: { voice: ghost, pitch: 0.8, tract: 0.9, vol: 1.1 },
  machina: { voice: golem, pitch: 0.7, tract: 0.75, vol: 1.4 },
  elderdragon: { voice: serpent, pitch: 0.6, tract: 0.7, vol: 1.5 },
  hourglass: { voice: voidVoice, pitch: 0.75, tract: 0.9, vol: 1.4 },
  dungeonlord: { voice: king, pitch: 0.7, tract: 0.75, vol: 1.5 },
  // the seals round the king's throne are candlesticks
  throneward: null,
  // the shop's men: grown men's voices (the hero's, lower)
  shopkeeper: { voice: hero, pitch: 0.78, tract: 0.9 },
  guard: { voice: hero, pitch: 0.9 },
  // the people met in the dungeon (Npc.ts): men's voices, higher and lower
  smith: { voice: hero, pitch: 0.74, tract: 0.88 },
  seer: { voice: hero, pitch: 1.1, tract: 1.05 },
  priest: { voice: hero, pitch: 0.95 },
  gambler: { voice: hero, pitch: 1.05 },
  adventurer: { voice: hero, pitch: 1.02 },
  traveler: { voice: hero, pitch: 0.85, tract: 0.95 },
  rival: { voice: hero, pitch: 0.92, tract: 0.96 },
};

// The bosses, who have a roar (Moment 'roar').
export const ROARS = new Set<string>(['lavagolem', 'voidshade', 'seaserpent', 'thunderroc', 'endking', 'blackknight', 'machina', 'elderdragon', 'hourglass', 'dungeonlord']);

// A whisper of no one in particular (the king's curse): breath through the vowels, a syllable at a time.
export function whisper(seed: number): Cry {
  const r = xorshift(seed);
  const vowels: V[] = ['a', 'i', 'u', 'e', 'o'];
  const n = 5;
  const vowel: Array<[number, V]> = [];
  const amp: Pts = [[0, 0]];
  for (let i = 0; i < n; i++) {
    const u = i / n;
    vowel.push([u + 0.02, pick(r, vowels)]);
    amp.push([u + 0.04, 0.7 + r() * 0.3], [u + 0.14, 0.5], [u + 0.19, 0.08]);
  }
  amp.push([1, 0]);
  return { dur: 1 + r() * 0.2, pitch: [[0, 180], [1, 150]], vowel, amp, tract: 1.05 + r() * 0.1, voice: 0, hiss: 1, breath: 0 };
}

// The cry of 'hero' or a monster kind, at `m`, varied by `seed` (a little higher or lower, longer or shorter), and
// how loud to play it. Null for what has no voice.
export function cryOf(who: string, m: Moment, seed: number): { cry: Cry; vol: number } | null {
  const cast: Casting | null = who === 'hero' ? { voice: hero } : (CAST[who as MonsterKind] ?? null);
  if (!cast || (m === 'roar' && !ROARS.has(who))) return null;
  const r = xorshift(seed);
  const cry = cast.voice(m, r);
  const pitch = (cast.pitch ?? 1) * (0.94 + r() * 0.12);
  const length = 0.9 + r() * 0.2;
  return {
    cry: { ...cry, dur: cry.dur * length, pitch: cry.pitch.map(([u, f]) => [u, f * pitch]), tract: cry.tract * (cast.tract ?? 1) * (0.97 + r() * 0.06) },
    vol: cast.vol ?? 1,
  };
}

// --- the synthesis -----------------------------------------------------------------------------------------------

function xorshift(seed: number): Rand {
  // (the seed mixed first: seeds close together would start out alike)
  let s = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b);
  s = Math.imul(s ^ (s >>> 16), 0x45d9f3b);
  s = (s ^ (s >>> 16)) >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

const lerp = (pts: Pts, u: number): number => {
  if (u <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    const [u1, v1] = pts[i];
    if (u <= u1) {
      const [u0, v0] = pts[i - 1];
      return v0 + ((v1 - v0) * (u - u0)) / Math.max(1e-9, u1 - u0);
    }
  }
  return pts[pts.length - 1][1];
};
const level = (l: Level | undefined, u: number, otherwise: number): number => (l === undefined ? otherwise : typeof l === 'number' ? l : lerp(l, u));

// The formants at `u`, between the vowels on either side.
function vowelAt(vowel: Array<[number, V]>, u: number): number[] {
  let i = 0;
  while (i < vowel.length - 1 && vowel[i + 1][0] < u) i++;
  const [u0, v0] = vowel[i];
  const next = vowel[Math.min(i + 1, vowel.length - 1)];
  const k = next[0] > u0 ? Math.min(1, Math.max(0, (u - u0) / (next[0] - u0))) : 0;
  return VOWELS[v0].map((f, j) => f + (VOWELS[next[1]][j] - f) * k);
}

// Pulse tables a half octave apart, each holding only the harmonics that stay under the Nyquist frequency up to the
// top of its half octave, scaled to the same loudness (RMS 1) so the breath and hiss sit the same against any of them.
const BAND_BASE = 30;
const tables = new Map<string, Float64Array>();
function table(open: number, close: number, band: number, rate: number): Float64Array {
  const key = `${open},${close},${band},${rate}`;
  let t = tables.get(key);
  if (!t) {
    t = pulseTable(glottalHarmonics(open, close), BAND_BASE * Math.pow(2, (band + 1) / 2), rate);
    let sum = 0;
    for (let i = 0; i < TABLE; i++) sum += t[i] * t[i];
    const k = 1 / Math.sqrt(sum / TABLE || 1);
    for (let i = 0; i < TABLE; i++) t[i] *= k;
    tables.set(key, t);
  }
  return t;
}
const bandOf = (f: number): number => Math.max(0, Math.ceil(2 * Math.log2(f / BAND_BASE)) - 1);

export function renderCry(cry: Cry, rate: number, seed: number): Float32Array<ArrayBuffer> {
  const random = xorshift(seed * 7919 + 13);
  const total = Math.max(1, Math.round(cry.dur * rate));
  const [open, close] = FOLDS[cry.folds ?? 'modal'];
  const shut = open + close;
  const jit = cry.jitter ?? 8;
  const wobbleHz = cry.wobbleHz ?? 5;
  const chorusRatio = cry.chorus ? Math.pow(2, cry.chorus / 1200) : 0;
  const chorusLevel = cry.chorusLevel ?? 0.8;
  const lpA = cry.lowpass ? 1 - Math.exp((-2 * Math.PI * cry.lowpass) / rate) : 1;
  const top = rate * 0.42;
  const res = LEVELS.map((db, i) => ({ gain: Math.pow(10, db / 20) * (i % 2 ? -1 : 1), b0: 0, a1: 0, a2: 0, x1: 0, x2: 0, y1: 0, y2: 0 }));
  const out = new Float32Array(total);
  let f0 = 100;
  let amp = 0;
  let voice = 1;
  let breath = 0;
  let hiss = 0;
  let growl = 0;
  let walk = 0;
  let shake = 0;
  let shakeTo = 0;
  let phase = 0;
  let phase2 = random();
  let cycle = 0;
  let cycleAmp = 1;
  let jitter = 0;
  let lp = 0;
  let pulseTab = table(open, close, 0, rate);
  const logPitch: Pts = cry.pitch.map(([a, f]) => [a, Math.log(f)]);
  const growlPh = random() * 2 * Math.PI;
  const wobblePh = random() * 2 * Math.PI;
  for (let n = 0; n < total; n++) {
    const u = n / total;
    const t = n / rate;
    if (n % 32 === 0) {
      // the pitch glides in log frequency
      f0 = Math.exp(lerp(logPitch, u));
      pulseTab = table(open, close, bandOf(f0 * 1.15), rate);
      amp = lerp(cry.amp, u);
      voice = level(cry.voice, u, 1);
      breath = level(cry.breath, u, 0.08);
      hiss = level(cry.hiss, u, 0);
      growl = level(cry.growl, u, 0);
      walk += (random() - 0.5) * 3 - walk * 0.02;
      // the uneven waver: a new aim about eight times a second, glided to
      if (random() < (32 / rate) * 8) shakeTo = (random() * 2 - 1) * (cry.shake ?? 0);
      shake += (shakeTo - shake) * (1 - Math.exp(-32 / rate / 0.04));
      const freqs = vowelAt(cry.vowel, u);
      for (let i = 0; i < res.length; i++) {
        let f = freqs[i] * cry.tract;
        // a squeak over its first formant pulls the formant up with it, or the note would lose its body
        if (i === 0 && f < f0 * 1.1) f = f0 * 1.1;
        f = Math.min(f, top - (res.length - i) * 400);
        const bw = WIDTHS[i] * Math.max(1, cry.tract) * (cry.wide ?? 1);
        const w = (2 * Math.PI * f) / rate;
        const alpha = Math.sin(w) / (2 * (f / bw));
        const a0 = 1 + alpha;
        const r = res[i];
        r.b0 = (r.gain * alpha) / a0;
        r.a1 = (-2 * Math.cos(w)) / a0;
        r.a2 = (1 - alpha) / a0;
      }
    }
    const cents = (cry.wobble ?? 0) * Math.sin(2 * Math.PI * wobbleHz * t + wobblePh) + shake + walk + jitter;
    const f = f0 * Math.pow(2, cents / 1200);
    phase += f / rate;
    if (phase >= 1) {
      // a new cycle of the folds, a little off the last; with a growl, every other one weak (a subharmonic)
      phase -= 1;
      cycle++;
      jitter = (random() - 0.5) * jit;
      const sub = cry.growlHz ? 0 : growl;
      cycleAmp = 1 - sub * 0.6 * (cycle % 2) - sub * 0.35 * random();
    }
    let at = phase * TABLE;
    let i = Math.floor(at);
    let pulse = (pulseTab[i] + (pulseTab[(i + 1) % TABLE] - pulseTab[i]) * (at - i)) * cycleAmp;
    if (chorusRatio) {
      phase2 += (f * chorusRatio) / rate;
      if (phase2 >= 1) phase2 -= 1;
      at = phase2 * TABLE;
      i = Math.floor(at);
      pulse += (pulseTab[i] + (pulseTab[(i + 1) % TABLE] - pulseTab[i]) * (at - i)) * chorusLevel;
    }
    const air = (random() * 2 - 1) * breath * (phase < shut ? 1 : 0.4);
    const flutter = cry.growlHz ? 1 - growl * (0.5 + 0.5 * Math.sin(2 * Math.PI * cry.growlHz * t + growlPh)) : 1;
    const x = (pulse * voice + air) * flutter + (random() * 2 - 1) * hiss;
    let y = 0;
    for (const r of res) {
      const o = r.b0 * (x - r.x2) - r.a1 * r.y1 - r.a2 * r.y2;
      r.x2 = r.x1;
      r.x1 = x;
      r.y2 = r.y1;
      r.y1 = o;
      y += o;
    }
    lp += (y - lp) * lpA;
    out[n] = lp * amp;
  }
  // as loud as each other (by the loudness of its louder half, in 10 ms windows), no clicks at either end
  const fadeIn = Math.min(total, Math.round(0.003 * rate));
  const fadeOut = Math.min(total, Math.round(0.008 * rate));
  for (let n = 0; n < fadeIn; n++) out[n] *= n / fadeIn;
  for (let n = 0; n < fadeOut; n++) out[total - 1 - n] *= n / fadeOut;
  const win = Math.round(0.01 * rate);
  const windows: number[] = [];
  let peak = 0;
  for (let w = 0; w < total; w += win) {
    let sum = 0;
    const end = Math.min(total, w + win);
    for (let n = w; n < end; n++) {
      sum += out[n] * out[n];
      peak = Math.max(peak, Math.abs(out[n]));
    }
    windows.push(sum / (end - w));
  }
  windows.sort((a, b) => b - a);
  const loud = windows.slice(0, Math.max(1, Math.ceil(windows.length / 2)));
  const power = loud.reduce((a, b) => a + b, 0) / loud.length;
  const gain = Math.min(0.2 / Math.sqrt(power || 1), 0.9 / (peak || 1));
  for (let n = 0; n < total; n++) out[n] *= gain;
  return out;
}
