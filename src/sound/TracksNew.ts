import type { PercLine, Track } from './Sound';
import type { ZoneSound } from './Instruments';
import { zone } from './Orchestra';
import { bars } from './Tune';

// New pieces on trial, written after the Super Famicom experiments (Sfc.ts, the comparison page): no floor plays them
// yet (Sound.setTrial, record-bgm.mjs --zones=16,17,18). What those experiments taught, written in:
//  - one tune, written out bar by bar (Track.melody), so that the eight bars ask and answer and end on a cadence
//    instead of four motifs turning over;
//  - the strong eighths of every bar on notes of the chord or a step clear of it, the passing notes between them on the
//    off-beats, so that nothing is moved off the written note (melodyParts) and no part rubs;
//  - few instruments, each with one job, the tune handed on halfway through the theme so that two instruments carry it
//    together from there (the Super Famicom take plays the zone's own lead along with the answer);
//  - each piece its own instrument, meter and speed, and all of them dark enough for the dungeon.

const N = null;

type Row = (number | null)[];

// The other twelve, written the same way but with less said: the layers' levels are the ones every track uses.
interface Piece {
  name: string;
  genre: string;
  note: string;
  tempo: number;
  root: number;
  scale: number[];
  chords: number[];
  bridge: number[];
  bass: Row;
  arp: Row;
  bass2: Row;
  arp2: Row;
  theme: Row[];
  tune2: Row[]; // the bridge's tune (its first two bars are not played)
  last?: Row[]; // the last section's tune (the theme's again if left out)
  intro?: Row[]; // a tune in the intro too
  drums: [string, string, string, number];
  meter?: Track['meter'];
  drone?: number;
  perc?: PercLine[];
  groove?: boolean;
  sound: ZoneSound;
}
function piece(p: Piece): NewTrack {
  return {
    name: p.name,
    genre: p.genre,
    note: p.note,
    track: {
      tempo: p.tempo,
      root: p.root,
      scale: p.scale,
      progression: p.chords,
      pad: { vol: 0.03, cutoff: 1400 },
      bass: { vol: 0.14, cutoff: 700, pattern: p.bass },
      arp: { vol: 0.045, octave: 0, pattern: p.arp },
      lead: { vol: 0.06, vibrato: 6, motifs: [] },
      variation: { bridge: p.bridge, bass: p.bass2, arp: p.arp2, lead: [] },
      melody: { theme: p.theme, bridge: p.tune2, last: p.last, intro: p.intro },
      drums: { kick: p.drums[0], snare: p.drums[1], hat: p.drums[2], vol: p.drums[3] },
      delay: { feedback: 0.3, mix: 0.25 },
      meter: p.meter,
      drone: p.drone,
      perc: p.perc,
      groove: p.groove,
    },
    sound: p.sound,
  };
}

const AEOLIAN = [0, 2, 3, 5, 7, 8, 10];
const HARMONIC = [0, 2, 3, 5, 7, 8, 11];
const DORIAN = [0, 2, 3, 5, 7, 9, 10];
const PHRYGIAN = [0, 1, 3, 5, 7, 8, 10];
const LYDIAN = [0, 2, 4, 6, 7, 9, 11];
const PHRYG_DOM = [0, 1, 4, 5, 7, 8, 10];
const SIX_EIGHT = { steps: 12, beat: 6 };
const THREE_FOUR = { steps: 12, beat: 4 };

export interface NewTrack {
  name: string;
  genre: string;
  note: string; // what the recorder writes under the picture
  track: Track;
  sound: ZoneSound;
}

export const NEW_TRACKS: NewTrack[] = [
  // 1. 地底の行軍 (a march into the deep): D harmonic minor, 112. The horns climb to the high D and come down by the
  // fourth chord; the trumpets take the second phrase with the horns under them; the bridge sings on the subdominant
  // and rises back to the dominant. Trombone chords, a march snare.
  {
    name: '地底の行軍',
    genre: '行進曲',
    note: '新曲・行進曲：ホルンからトランペットへ、トロンボーンの和音、行進の小太鼓',
    track: {
      tempo: 112,
      root: 50,
      scale: [0, 2, 3, 5, 7, 8, 11],
      progression: [0, 0, 5, 4, 3, 1, 4, 0],
      pad: { vol: 0.032, cutoff: 1400 },
      bass: { vol: 0.14, cutoff: 700, pattern: [0, N, N, N, 4, N, N, N, 0, N, N, N, 4, N, N, N] },
      arp: { vol: 0.045, octave: 0, pattern: [0, N, 4, N, 2, N, 4, N, 0, N, 4, N, 2, N, 4, N] },
      lead: { vol: 0.06, vibrato: 5, motifs: [] },
      variation: {
        bridge: [5, 5, 3, 3, 0, 0, 4, 4],
        bass: [0, N, N, 0, 4, N, N, N, 0, N, N, 0, 4, N, 2, N],
        arp: [0, N, 2, N, 4, N, 7, N, 4, N, 2, N, 4, N, 7, N],
        lead: [],
      },
      // The tune (melody): a dotted march with a drum's three strokes to end it; the bridge sings.
      melody: {
        theme: bars(16, '0:4 4:4 7:6 r:2 | 9:4 4:2 2:2 4:6 r:2 | 5:4 9:4 12:4 10:2 9:2 | 8:6 6:2 4:4 r:4 | 3:4 7:4 10:6 r:2 | 12:4 8:2 10:2 12:8 | 13:4 8:2 6:2 11:4 r:4 | 7:4 r:2 7:1 7:1 7:4 r:4'),
        bridge: bars(16, '| | 10:8 9:2 7:2 5:4 | 3:4 5:4 7:6 r:2 | 9:8 11:2 9:2 7:4 | 11:8 9:4 r:4 | 8:4 11:4 13:6 r:2 | 13:3 11:1 8:2 6:2 4:8'),
        last: bars(16, '7:4 11:4 14:6 r:2 | 14:4 9:2 7:2 9:6 r:2 | 5:4 9:4 12:4 10:2 9:2 | 8:6 6:2 4:4 r:4 | 3:4 7:4 10:6 r:2 | 12:4 8:2 10:2 12:8 | 13:4 8:2 6:2 11:4 r:4 | 7:4 r:2 7:1 7:1 7:4 r:4'),
      },
      drums: { kick: 'x.......x.......', snare: '....x.....x.x...', hat: 'x.x.x.x.x.x.x.x.', vol: 0.8 },
      delay: { feedback: 0.3, mix: 0.25 },
    },
    sound: zone({
      pad: 'trombones',
      bass: 'basses',
      arp: 'spiccato',
      lead: 'horns',
      ambience: 'wind',
      hall: [3, 4000, 0.3],
      level: 1.2,
      trim: { bass: 0.6, lead: 1.6 },
      orch: {
        upper: 'violins',
        low: 'tuba',
        answer: { voice: 'trumpets', octave: 0, vol: 0.7 },
        harmony: [{ voice: 'horns', steps: -2, octave: 0, vol: 0.55, from: 2 }],
        crown: { voice: 'piccolo', octave: 12, vol: 0.3 },
        stabs: { voice: 'trombones', pattern: 'x.......x.......', vol: 0.05 },
        run: 'harp',
      },
    }),
  },

  // 2. 忘れられた書庫 (the forgotten archive): E dorian in 3/4, 100. An oboe wanders between the shelves, the raised
  // sixth (C#) of the dorian giving the question in it; a flute takes the second phrase with the oboe under it, a
  // clarinet a third below at the end; a harp turning the pages, pizzicato basses, candles.
  {
    name: '忘れられた書庫',
    genre: '3拍子の幻想曲',
    note: '新曲・3拍子：オーボエからフルートへ、ハープ、ピチカート、ろうそくの火',
    track: {
      tempo: 100,
      root: 52,
      scale: [0, 2, 3, 5, 7, 9, 10],
      progression: [0, 3, 2, 6, 0, 3, 4, 0],
      pad: { vol: 0.03, cutoff: 1500 },
      bass: { vol: 0.14, cutoff: 650, pattern: [0, N, N, N, N, N, N, N, 4, N, N, N] },
      arp: { vol: 0.05, octave: 0, pattern: [0, N, 4, N, 7, N, 9, N, 7, N, 4, N] },
      lead: { vol: 0.06, vibrato: 6, motifs: [] },
      variation: {
        bridge: [2, 2, 6, 6, 3, 3, 4, 4],
        bass: [0, N, N, N, 4, N, N, N, 4, N, N, N],
        arp: [0, N, 2, N, 4, N, 7, N, 4, N, 2, N],
        lead: [],
      },
      // (written in sixteenths: a turn B C# B and a fall to E, a rest and a leap up to E5; the same a third up; a D#
      // leading into the cadence; the last section climbs to B5 and comes home to E)
      melody: {
        theme: bars(12, '4:6 2:2 0:4 | 3:2 r:2 5:2 7:6 | 6:6 4:2 2:4 | 1:2 r:2 3:2 8:6 | 7:6 4:4 6:2 | 10:6 7:2 5:4 | 8:4 4:2 6#:2 7:4 | 7:8 r:4'),
        bridge: bars(12, '| | r:2 1:2 3:2 6:2 8:4 | 10:3 8:1 6:8 | 5:2 7:2 10:4 5:4 | 3:4 r:4 7:4 | 8:6 6:2 4:4 | 6:2 4:2 1:8'),
        last: bars(12, '4:6 2:2 0:4 | 3:2 r:2 5:2 7:6 | 6:6 4:2 2:4 | 1:2 r:2 3:2 8:6 | 7:4 9:2 10:2 11:4 | 10:6 7:2 5:4 | 8:4 4:2 6#:2 7:4 | 7:2 4:2 0:8'),
      },
      drums: { kick: 'x...........', snare: '............', hat: '....x...x...', vol: 0.5 },
      delay: { feedback: 0.35, mix: 0.3 },
      meter: { steps: 12, beat: 4 },
    },
    sound: zone({
      pad: 'violas',
      bass: 'pizz',
      arp: 'harp',
      lead: 'oboe',
      ambience: 'embers',
      hall: [3.8, 3600, 0.38],
      kit: 'soft',
      level: 1.3,
      trim: { lead: 1.44 },
      orch: {
        upper: 'violins',
        low: 'celli',
        horns: 'horns',
        answer: { voice: 'orchflute', octave: 0, vol: 0.75 },
        harmony: [{ voice: 'clarinet', steps: -2, octave: 0, vol: 0.55, from: 3 }],
        run: 'harp',
      },
    }),
  },

  // 3. 追う影 (the shadow on your heels): C minor, 152. A chase: the violins in running eighths over the strings'
  // tremolo and driving spiccato, the horns taking the second phrase an octave down with the violins over them, the
  // bridge climbing VI-VII-iv-v to the top G; a heartbeat under it all.
  {
    name: '追う影',
    genre: '追跡',
    note: '新曲・追跡：ヴァイオリンからホルンへ、弦のトレモロときざみ、心臓の鼓動',
    track: {
      tempo: 152,
      root: 48,
      scale: [0, 2, 3, 5, 7, 8, 10],
      progression: [0, 2, 6, 5, 0, 3, 1, 4],
      pad: { vol: 0.03, cutoff: 1200 },
      bass: { vol: 0.14, cutoff: 800, pattern: [0, N, 0, N, 0, N, 0, N, 0, N, 0, N, 4, N, 4, N] },
      arp: { vol: 0.04, octave: 0, pattern: [0, N, 4, N, 7, N, 4, N, 0, N, 4, N, 7, N, 9, N] },
      lead: { vol: 0.06, vibrato: 6, motifs: [] },
      variation: {
        bridge: [5, 5, 6, 6, 3, 3, 4, 4],
        bass: [0, N, N, 0, N, N, 0, N, 0, N, N, 0, N, N, 4, N],
        arp: [0, N, 2, N, 4, N, 7, N, 0, N, 2, N, 4, N, 7, N],
        lead: [],
      },
      // The tune (melody): breathless turns of four sixteenths and a stab, the B natural before the bridge (now i III VII VI, i iv ii-dim v).
      melody: {
        theme: bars(16, '6:4 11:2 r:6 11:2 r:2 | 9:4 13:2 r:2 13:4 11:4 | 6:4 10:2 r:2 8:2 6:2 3:4 | 12:8 9:2 r:4 12:2 | 6:4 11:2 r:6 14:2 r:2 | 10:4 7:2 5:2 3:4 r:4 | 8:2 r:2 8:2 r:6 10:4 | 11:2 r:2 4:2 r:2 4:2 6:2 7:4'),
        bridge: bars(16, '| | 6:8 8:4 10:4 | 10:6 8:2 6:8 | 5:8 7:4 10:4 | 10:6 8:2 7:4 5:4 | 4:4 6:4 8:4 11:4 | 10:8 4:4 r:4'),
        last: bars(16, '13:4 14:2 r:6 11:2 r:2 | 9:4 13:2 r:2 13:4 11:4 | 6:4 10:2 r:2 8:2 6:2 3:4 | 12:8 9:2 r:4 12:2 | 6:4 11:2 r:6 16:2 r:2 | 10:4 7:2 5:2 3:4 r:4 | 8:2 r:2 8:2 r:6 10:4 | 11:2 r:2 4:2 r:2 4:8'),
      },
      drums: { kick: 'x..x..x.x..x..x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', vol: 0.9 },
      delay: { feedback: 0.3, mix: 0.22 },
    },
    sound: zone({
      pad: 'tremolo',
      bass: 'spiccato',
      arp: 'spiccato',
      lead: 'violins',
      ambience: 'heartbeat',
      hall: [2.6, 4200, 0.28],
      level: 1,
      trim: { bass: 0.45, lead: 2.2 },
      orch: {
        low: 'basses',
        horns: 'horns',
        answer: { voice: 'horns', octave: -12, vol: 0.82 },
        harmony: [{ voice: 'violins', steps: -2, octave: 0, vol: 0.55, from: 2 }],
        stabs: { voice: 'trombones', pattern: 'x.....x.........', vol: 0.05 },
      },
    }),
  },
  ...MORE(),
  ...MORE2(),
  ...MORE3(),
  ...BOSSES(),
];

function MORE(): NewTrack[] {
  return [
    // 4. 鍾乳洞の子守歌: A minor in 6/8, slow. A flute rocking long-short, a clarinet taking the second phrase.
    piece({
      name: '鍾乳洞の子守歌',
      genre: '6/8拍子の子守歌',
      note: '新曲・子守歌：フルートからクラリネットへ、ハープ、水滴',
      tempo: 84,
      root: 57,
      scale: AEOLIAN,
      chords: [0, 6, 3, 4, 0, 5, 1, 4],
      bridge: [3, 3, 0, 0, 5, 5, 4, 4],
      bass: [0, N, N, N, N, N, 4, N, N, N, N, N],
      arp: [0, N, 4, N, 7, N, 9, N, 7, N, 4, N],
      bass2: [0, N, N, 4, N, N, 0, N, N, 4, N, N],
      arp2: [0, N, 2, N, 4, N, 7, N, 4, N, 2, N],
      // The tune: rocking long-short with a sigh at the end of each phrase (now i VII iv v, i VI ii-dim v).
      theme: bars(12, '4:4 2:2 4:4 7:2 | 6:6 4:2 3:2 1:2 | 3:4 5:2 7:4 r:2 | 8:4 6:2 4:6 | 4:4 2:2 4:4 9:2 | 9:4 7:2 5:6 | 8:8 3:4 | 4:8 r:4'),
      tune2: bars(12, '| | 7:4 9:2 11:6 | 10:3 9:1 7:2 4:6 | 9:4 12:2 9:6 | 12:4 7:2 5:6 | 8:4 6:2 4:6 | 6:3 5:1 4:8'),
      last: bars(12, '11:4 9:2 11:4 9:2 | 13:6 11:2 10:2 8:2 | 3:4 5:2 7:4 r:2 | 8:4 6:2 4:6 | 4:4 2:2 4:4 9:2 | 12:4 9:2 12:6 | 8:8 3:4 | 4:12'),
      drums: ['x...........', '............', '......x.....', 0.4],
      meter: SIX_EIGHT,
      sound: zone({ pad: 'violas', bass: 'pizz', arp: 'harp', lead: 'orchflute', ambience: 'drip', hall: [3.6, 4000, 0.38], kit: 'soft', level: 1.3, trim: { lead: 1.03 }, orch: { upper: 'violins', low: 'celli', horns: 'horns', echo: true, answer: { voice: 'clarinet', octave: 0, vol: 1.3 }, harmony: [{ voice: 'orchflute', steps: -2, octave: 0, vol: 0.55, from: 3 }], run: 'harp' } }),
    }),

    // 5. 鉄格子の牢獄: F harmonic minor, slow and heavy. The cellos low, the violas a third over them at the end, a
    // solo violin crying on top; chains and water.
    piece({
      name: '鉄格子の牢獄',
      genre: '重い歩み',
      note: '新曲・牢獄：チェロの低い旋律、弦のトレモロ、鎖と水滴',
      tempo: 84,
      root: 53,
      scale: HARMONIC,
      chords: [0, 0, 3, 3, 5, 3, 4, 4],
      bridge: [5, 5, 3, 3, 0, 0, 4, 4],
      bass: [0, N, N, N, N, N, N, N, 0, N, N, N, N, N, N, N],
      arp: [0, N, N, N, 4, N, N, N, 7, N, N, N, 4, N, N, N],
      bass2: [0, N, N, N, N, N, 4, N, 0, N, N, N, 4, N, N, N],
      arp2: [0, N, 2, N, 4, N, 2, N, 0, N, 2, N, 4, N, 7, N],
      // The tune: heavy steps with a rest after the first, a lift to the A-flat in the last section.
      theme: bars(16, '0:6 r:2 4:4 2:4 | 3:4 0:4 r:4 7:4 | 5:6 3:2 r:2 3:2 7:4 | 9:4 7:4 5:8 | 7:6 9:2 12:6 r:2 | 10:4 r:4 5:4 3:4 | 6:6 4:2 1:4 r:4 | 4:3 6:1 8:4 11:8'),
      tune2: bars(16, '| | 10:8 12:4 14:4 | 14:6 12:2 10:8 | 11:6 9:2 7:4 r:4 | 9:4 11:4 14:8 | 13:8 11:4 8:4 | 11:12 r:4'),
      last: bars(16, '7:6 r:2 11:4 9:4 | 10:4 7:4 r:4 14:4 | 12:6 10:2 r:2 10:2 14:4 | 14:4 12:4 10:8 | 7:6 9:2 12:6 r:2 | 10:4 r:4 5:4 3:4 | 6:6 4:2 1:4 r:4 | 4:3 6:1 8:4 11:8'),
      drums: ['x.......x.......', '............x...', '....x.......x...', 0.6],
      drone: 0.03,
      sound: zone({ pad: 'tremolo', bass: 'basses', arp: 'pizz', lead: 'celli', ambience: ['rattle', 'drip'], hall: [3.4, 2800, 0.36], kit: 'dark', level: 1.23, trim: { lead: 1.5 }, orch: { low: 'basses', horns: 'horns', leadOctave: -12, harmony: [{ voice: 'violas', steps: 2, octave: -12, vol: 0.5, from: 3 }], crown: { voice: 'solovn', octave: 12, vol: 0.35 } } }),
    }),

    // 6. 古代樹の根: G dorian. A shakuhachi-like reed flute over a koto-like zither, the flute taking the second phrase;
    // hand drums, wind in the roots.
    piece({
      name: '古代樹の根',
      genre: '東洋風',
      note: '新曲・東洋風：尺八風の笛から横笛へ、琴風のつま弾き、手太鼓',
      tempo: 100,
      root: 55,
      scale: DORIAN,
      chords: [0, 3, 0, 3, 6, 2, 3, 0],
      bridge: [6, 6, 2, 2, 3, 3, 4, 4],
      bass: [0, N, N, 4, N, N, 0, N, N, N, 4, N, 0, N, N, N],
      arp: [0, N, 2, N, 4, N, 7, N, 4, N, 2, N, 4, N, 7, N],
      bass2: [0, N, N, N, 4, N, N, N, 0, N, N, N, 4, N, N, N],
      arp2: [0, N, 4, N, 7, N, 9, N, 7, N, 4, N, 2, N, 4, N],
      // The tune: a grace note into each long note, silences between them, as a shakuhachi plays.
      theme: bars(16, '7:10 r:2 4:2 r:2 | 4:8 3:2 0:6 | r:5 10:7 9:2 7:2 | 7:12 r:4 | 10:10 r:2 8:4 | 13:8 11:2 9:6 | r:4 12:4 7:8 | 11:1 9:1 7:14'),
      tune2: bars(16, '| | 13:12 11:2 9:2 | r:4 9:2 11:2 13:8 | 12:8 10:4 7:4 | 10:12 r:4 | 13:10 r:2 11:4 | 8:6 7:2 4:8'),
      last: bars(16, '11:10 r:2 9:2 r:2 | 11:8 10:2 7:6 | r:5 10:7 9:2 7:2 | 7:12 r:4 | 10:10 r:2 8:4 | 13:8 11:8 | r:4 12:4 7:8 | 11:1 9:1 7:14'),
      drums: ['x......x..x.....', '....x.......x...', 'x.x.x.x.x.x.x.x.', 0.6],
      sound: zone({ pad: 'violas', bass: 'pizz', arp: 'qanun', lead: 'ney', ambience: 'wind', hall: [3, 4200, 0.32], kit: 'hand', level: 1.22, trim: { lead: 1.3 }, orch: { low: 'celli', answer: { voice: 'orchflute', octave: 0, vol: 0.8 }, harmony: [{ voice: 'ney', steps: -2, octave: 0, vol: 0.5, from: 3 }], run: 'qanun' } }),
    }),

    // 7. 溶岩の鍛冶場: D phrygian (the flat second). The trombones low and hammering, the trumpets taking the second phrase
    // an octave up; anvils and fire.
    piece({
      name: '溶岩の鍛冶場',
      genre: '鍛冶場',
      note: '新曲・鍛冶場：トロンボーンからトランペットへ、ホルンの和音、炎と金床',
      tempo: 126,
      root: 50,
      scale: PHRYGIAN,
      chords: [0, 1, 0, 1, 5, 6, 1, 0],
      bridge: [5, 5, 6, 6, 1, 1, 0, 0],
      bass: [0, N, 0, N, 0, N, 0, 0, 0, N, 0, N, 0, N, 1, N],
      arp: [0, N, 4, N, 7, N, 4, N, 0, N, 4, N, 7, N, 4, N],
      bass2: [0, N, N, 0, N, N, 0, N, 0, N, N, 0, N, N, 4, N],
      arp2: [0, N, 2, N, 4, N, 7, N, 0, N, 2, N, 4, N, 7, N],
      // The tune: hammer blows: a stroke, a quick second one and a rest; an F# in the bridge.
      theme: bars(16, '7:4 11:4 r:2 9:2 7:4 | 8:4 12:4 r:2 10:2 8:4 | 11:6 9:2 7:2 r:2 4:4 | 10:6 8:2 5:4 r:4 | 9:4 12:4 r:2 11:2 9:4 | 6:4 8:2 6:2 3:6 r:2 | 5:2 r:2 5:2 r:2 8:4 6:2 5:2 | 11:4 r:2 7:1 7:1 7:4 r:4'),
      tune2: bars(16, '| | 13:8 10:4 8:4 | 3:3 5:1 6:4 8:8 | 8:6 6:2 5:8 | 12:4 8:4 r:4 9:2 10:2 | 11:8 9:4 7:4 | 7:2 r:2 7:2 r:2 7:2 r:6'),
      last: bars(16, '4:4 7:4 r:2 9:2 11:4 | 5:4 8:4 r:2 10:2 12:4 | 11:6 9:2 7:2 r:2 4:4 | 10:6 8:2 5:4 r:4 | 9:4 12:4 r:2 11:2 9:4 | 6:4 8:2 6:2 3:6 r:2 | 5:2 r:2 5:2 r:2 8:4 6:2 5:2 | 11:4 r:2 7:2 7:8'),
      drums: ['x...x...x...x.x.', '....x.......x...', 'x.x.x.x.x.x.x.x.', 1],
      sound: zone({ pad: 'horns', bass: 'spiccato', arp: 'spiccato', lead: 'trombones', ambience: ['crackle', 'pickaxe'], hall: [2.2, 3800, 0.24], kit: 'metal', level: 1.19, trim: { bass: 0.45, lead: 1.3 }, orch: { low: 'tuba', leadOctave: -12, answer: { voice: 'trumpets', octave: 0, vol: 0.8 }, harmony: [{ voice: 'trombones', steps: -2, octave: -12, vol: 0.55, from: 2 }], stabs: { voice: 'trombones', pattern: 'x.......x.......', vol: 0.05 } } }),
    }),

    // 8. 亡霊の舞踏会: B harmonic minor, a quick waltz. A solo violin high up, the flute joining it; a harp on the
    // second and third beats.
    piece({
      name: '亡霊の舞踏会',
      genre: 'ワルツ',
      note: '新曲・ワルツ：ヴァイオリン独奏からフルートへ、ハープ、すきま風',
      tempo: 138,
      root: 47,
      scale: HARMONIC,
      // (the ghosts' chords: i, the diminished vii, i, the augmented III, iv, the diminished ii, V; the tune slips by
      // semitones (B A# B, G F E), outlines the diminished chord and vanishes into a rest)
      chords: [0, 6, 0, 2, 3, 1, 4, 4],
      bridge: [5, 5, 3, 3, 1, 1, 4, 4],
      bass: [0, N, N, N, N, N, N, N, N, N, N, N],
      arp: [N, N, N, N, 2, N, N, N, 4, N, N, N],
      bass2: [0, N, N, N, N, N, N, N, 4, N, N, N],
      arp2: [0, N, N, N, 4, N, 7, N, 4, N, 7, N],
      theme: bars(12, '7:8 4:4 | 3:4 1:2 -1:2 r:4 | 2:4 4:2 7:2 9:4 | 6:4 r:2 6:1 7:1 6:4 | 7:6 5:2 3:4 | 5:8 1:4 | 4:2 6:2 8:8 | 8:3 7:1 6:2 4:6'),
      tune2: bars(12, '| | 5:2 5:2 7:8 | 10:3 8:1 7:4 r:4 | 5:4 1:2 3:2 5:4 | 8:6 r:4 5:2 | 6:6 4:2 1:4 | 4:4 6:4 8:4'),
      last: bars(12, '7:8 4:4 | 3:4 1:2 -1:2 r:4 | 2:4 4:2 7:2 9:4 | 6:4 r:2 6:1 7:1 6:4 | 10:4 7:4 5:4 | 5:8 1:4 | 8:4 6:2 4:2 1:4 | -1:2 1:2 4:8'),
      drums: ['x...........', '....x...x...', '............', 0.5],
      meter: THREE_FOUR,
      sound: zone({ pad: 'violas', bass: 'pizz', arp: 'harp', lead: 'solovn', ambience: 'wind', hall: [4, 3600, 0.4], kit: 'soft', level: 1.1, trim: { lead: 1.3 }, orch: { low: 'celli', horns: 'horns', leadOctave: 12, answer: { voice: 'orchflute', octave: 12, vol: 0.8 }, harmony: [{ voice: 'violins', steps: -2, octave: 12, vol: 0.5, from: 3 }] } }),
    }),

    // 9. 水晶の聖域: E lydian (the raised fourth, A#), the one bright piece: a resting place. The sopranos in long
    // notes over a celesta, a flute with them in the second phrase; chimes.
    piece({
      name: '水晶の聖域',
      genre: '聖域（明るい曲）',
      note: '新曲・聖域：女声から横笛へ、チェレスタ、鈴の音',
      tempo: 76,
      root: 52,
      scale: LYDIAN,
      chords: [0, 1, 0, 1, 5, 2, 4, 0],
      bridge: [5, 5, 2, 2, 1, 1, 4, 4],
      bass: [0, N, N, N, N, N, N, N, 4, N, N, N, N, N, N, N],
      arp: [0, N, 4, N, 7, N, 9, N, 11, N, 9, N, 7, N, 4, N],
      bass2: [0, N, N, N, N, N, 4, N, 0, N, N, N, 4, N, N, N],
      arp2: [0, N, 2, N, 4, N, 7, N, 9, N, 7, N, 4, N, 2, N],
      // The tune: a slow float by step, the lydian A# on the F# chord, one high B in the bridge.
      theme: bars(16, '0:8 4:8 | 3:8 5:4 r:4 | 4:4 2:2 0:2 2:8 | 1:3 3:1 5:4 8:8 | 7:6 5:2 4:4 2:4 | 6:4 2:4 r:4 6:4 | 8:8 4:8 | 2:3 1:1 0:8 r:4'),
      tune2: bars(16, '| | 2:8 4:4 6:4 | 9:6 8:1 6:1 4:8 | 5:6 3:2 1:8 | 8:4 5:4 3:8 | 4:6 6:2 8:8 | 11:6 10:1 8:1 6:4 4:4'),
      last: bars(16, '7:8 2:8 | 3:8 8:4 r:4 | 4:4 2:2 0:2 2:8 | 1:3 3:1 5:4 8:8 | 9:6 7:2 5:4 4:4 | 6:4 2:4 r:4 6:4 | 8:8 4:8 | 2:3 1:1 0:12'),
      drums: ['x...............', '................', '................', 0.3],
      sound: zone({ pad: 'violas', bass: 'basses', arp: 'celesta', lead: 'soprano', ambience: 'chimes', hall: [4.5, 6000, 0.42], kit: 'soft', level: 1.19, trim: { lead: 2.2 }, orch: { upper: 'violins', low: 'celli', answer: { voice: 'orchflute', octave: 0, vol: 0.5 }, harmony: [{ voice: 'soprano', steps: -2, octave: 0, vol: 0.55, from: 3 }], run: 'harp' } }),
    }),

    // 10. 地底湖の渡し守: D minor in 6/8. The men of the choir sing the ferryman's song, the cellos singing it with them
    // in the second phrase; a harp, water and wind.
    piece({
      name: '地底湖の渡し守',
      genre: '男声の舟歌',
      note: '新曲・舟歌：男声の歌、後半はチェロが重なる、ハープ、水滴とすきま風',
      tempo: 88,
      root: 50,
      scale: AEOLIAN,
      chords: [0, 6, 3, 1, 0, 5, 4, 0],
      bridge: [5, 5, 2, 2, 6, 6, 4, 4],
      bass: [0, N, N, N, N, N, 4, N, N, N, N, N],
      arp: [0, N, 4, N, 7, N, 9, N, 7, N, 4, N],
      bass2: [0, N, N, 4, N, N, 0, N, N, 4, N, N],
      arp2: [0, N, 2, N, 4, N, 7, N, 4, N, 2, N],
      // The tune: an oar's long-short, the voice going up a step at a time (now i VII iv ii-dim, i VI v i).
      theme: bars(12, '0:4 2:2 4:6 | 6:4 4:2 6:4 8:2 | 7:6 5:2 3:4 | 1:6 r:2 1:2 3:2 | 4:4 7:2 9:6 | 9:4 7:2 5:4 7:2 | 8:4 7:2 4:4 r:2 | 2:4 0:8'),
      tune2: bars(12, '| | 7:6 9:6 | 11:4 9:2 7:6 | 10:6 8:2 6:4 | 8:4 10:2 6:6 | 11:6 8:2 7:4 | 8:4 r:2 4:6'),
      last: bars(12, '7:4 9:2 11:6 | 6:4 4:2 6:4 8:2 | 7:6 5:2 3:4 | 1:6 r:2 1:2 3:2 | 4:4 7:2 9:6 | 12:4 9:2 7:4 5:2 | 8:4 7:2 4:4 r:2 | 0:12'),
      drums: ['x.....x.....', '............', '...x.....x..', 0.4],
      meter: SIX_EIGHT,
      sound: zone({ pad: 'violas', bass: 'basses', arp: 'harp', lead: 'malechoir', vowel: 'ah', ambience: ['drip', 'wind'], hall: [4.2, 3000, 0.4], kit: 'soft', level: 1.1, trim: { lead: 2.4 }, orch: { low: 'basses', horns: 'horns', leadOctave: -12, echo: true, answer: { voice: 'celli', octave: -12, vol: 0.6 } } }),
    }),

    // 11. 盗賊の隠れ家: A dorian, swung. A low clarinet creeping in after a rest each bar, a muted trumpet over it in the
    // second phrase; a nylon-string guitar off the beat, a walking pizzicato bass, the fire.
    piece({
      name: '盗賊の隠れ家',
      genre: '忍び足（はずむリズム）',
      note: '新曲・忍び足：低いクラリネットから弱音器のトランペットへ、ギター、たき火',
      tempo: 112,
      root: 57,
      scale: DORIAN,
      chords: [0, 3, 0, 3, 6, 3, 4, 0],
      bridge: [2, 2, 6, 6, 3, 3, 4, 4],
      bass: [0, N, N, N, 2, N, N, N, 4, N, N, N, 2, N, N, N],
      arp: [N, N, 0, N, N, N, 4, N, N, N, 0, N, N, N, 4, N],
      bass2: [0, N, N, N, 4, N, N, N, 7, N, N, N, 4, N, N, N],
      arp2: [N, N, 2, N, N, N, 4, N, N, N, 2, N, N, N, 7, N],
      // The tune: creeping in pairs of short notes off the beat, with rests on it.
      theme: bars(16, 'r:4 r:4 r:2 7:2 6:2 4:2 | r:4 r:4 5:4 r:4 | r:4 r:4 7:4 9:2 11:2 | 10:6 8:2 7:4 r:4 | r:4 r:4 8:4 r:4 | 10:4 8:2 7:2 5:6 r:2 | 4:2 r:2 6:2 r:2 8:4 11:4 | 7:2 r:2 r:4 0:2 r:6'),
      tune2: bars(16, '| | 8:6 6:2 r:4 10:4 | 13:4 10:2 8:2 6:8 | 12:6 10:2 r:4 10:4 | 12:4 10:2 8:2 7:8 | 8:4 r:4 11:4 r:4 | 11:2 10:2 8:2 6:2 4:4 r:4'),
      last: bars(16, 'r:4 r:4 r:2 14:2 13:2 11:2 | r:4 r:4 12:4 r:4 | r:4 r:4 7:4 9:2 11:2 | 10:6 8:2 7:4 r:4 | r:4 r:4 8:4 r:4 | 10:4 8:2 7:2 5:6 r:2 | 4:2 r:2 6:2 r:2 8:4 11:4 | 7:2 r:2 r:4 0:2 r:6'),
      drums: ['x.......x.......', '....x.......x...', 'x.x.x.x.x.x.x.x.', 0.5],
      meter: { steps: 16, beat: 4, swing: 0.6 },
      sound: zone({ pad: 'violas', bass: 'pizz', arp: 'pluck', lead: 'clarinet', ambience: 'crackle', hall: [2.4, 3600, 0.28], kit: 'soft', level: 1.19, trim: { lead: 1.68 }, orch: { low: 'celli', leadOctave: -12, answer: { voice: 'mutedtp', octave: 0, vol: 0.6 }, harmony: [{ voice: 'clarinet', steps: -2, octave: -12, vol: 0.5, from: 3 }] } }),
    }),

    // 12. 嵐の塔: B minor, fast. Trumpets in a heroic climb, the violins taking the second phrase an octave up with the
    // trumpets under them; galloping strings, a storm wind.
    piece({
      name: '嵐の塔',
      genre: '勇ましい速い曲',
      note: '新曲・勇壮：トランペットからヴァイオリンへ、駆ける弦、ホルンの和音、風',
      tempo: 168,
      root: 47,
      scale: AEOLIAN,
      chords: [0, 6, 2, 5, 0, 3, 6, 4],
      bridge: [5, 5, 3, 3, 2, 2, 4, 4],
      bass: [0, N, 0, N, 0, N, 0, N, 0, N, 0, N, 0, N, 4, N],
      arp: [0, N, 4, N, 7, N, 4, N, 0, N, 4, N, 7, N, 4, N],
      bass2: [0, N, N, 0, N, N, 0, N, 0, N, N, 0, N, N, 4, N],
      arp2: [0, N, 2, N, 4, N, 7, N, 4, N, 2, N, 4, N, 7, N],
      // The tune: a gallop of two quick notes and a long one, a leap to the high E (now i VII III VI, i iv VII v).
      theme: bars(16, '7:4 11:4 9:2 11:2 14:4 | 13:8 8:4 r:4 | 9:4 13:4 11:2 13:2 16:4 | 14:6 12:1 11:1 9:4 r:4 | 7:4 11:4 9:2 7:2 4:4 | 10:4 12:2 14:2 17:6 r:2 | 15:4 10:2 8:2 13:4 10:4 | 11:4 r:2 12:1 12#:1 13:4 11:4'),
      tune2: bars(16, '| | 10:8 12:4 14:4 | 14:6 12:2 10:8 | 9:8 11:4 13:4 | 16:6 13:2 11:8 | 11:4 13:4 15:4 13:4 | 11:4 15:2 11:2 13:4 11:4'),
      last: bars(16, '11:4 14:4 16:2 14:2 11:4 | 13:8 8:4 r:4 | 9:4 13:4 11:2 13:2 16:4 | 14:6 12:1 11:1 9:4 r:4 | 7:4 11:4 9:2 7:2 4:4 | 17:4 14:2 12:2 17:6 r:2 | 15:4 10:2 8:2 13:4 10:4 | 11:4 r:2 12:1 12#:1 13:4 11:4'),
      drums: ['x.x...x.x.x...x.', '....x.......x...', 'x.x.x.x.x.x.x.x.', 1],
      sound: zone({ pad: 'horns', bass: 'spiccato', arp: 'spiccato', lead: 'trumpets', ambience: 'wind', hall: [3, 4400, 0.3], level: 0.98, trim: { bass: 0.45, lead: 1.05 }, orch: { upper: 'violins', low: 'tuba', answer: { voice: 'violins', octave: 12, vol: 1.6 }, harmony: [{ voice: 'trumpets', steps: -2, octave: 0, vol: 0.6, from: 2 }], crown: { voice: 'piccolo', octave: 12, vol: 0.3 }, stabs: { voice: 'trombones', pattern: 'x.....x.........', vol: 0.05 } } }),
    }),

    // 13. 魔導機械の心臓: E harmonic minor. A muted trumpet ticking in eighths like clockwork over a celesta's running
    // sixteenths, a bassoon taking the second phrase; machines and steam.
    piece({
      name: '魔導機械の心臓',
      genre: '機械じかけ',
      note: '新曲・機械じかけ：弱音器のトランペットからファゴットへ、チェレスタ、機械と蒸気',
      tempo: 126,
      root: 52,
      scale: HARMONIC,
      chords: [0, 0, 5, 5, 3, 3, 4, 4],
      bridge: [2, 2, 5, 5, 3, 3, 4, 4],
      bass: [0, N, N, N, 0, N, N, N, 0, N, N, N, 0, N, 4, N],
      arp: [0, 4, 7, 4, 0, 4, 7, 4, 0, 4, 7, 4, 0, 4, 7, 4],
      bass2: [0, N, N, 0, N, N, 0, N, 0, N, N, 0, N, N, 4, N],
      arp2: [7, 4, 2, 4, 7, 4, 2, 4, 7, 4, 2, 4, 7, 4, 2, 4],
      // The tune: clockwork: ticks with rests between them, a held tune in the bridge like steam.
      theme: bars(16, 'r:6 7:2 4:2 r:2 7:2 9:2 | 11:8 r:2 14:2 11:4 | r:6 5:2 2:2 r:2 5:2 7:2 | 12:3 r:1 12:1 r:1 12:2 r:2 9:2 5:4 | r:6 10:2 7:2 r:2 10:2 12:2 | 14:8 r:2 17:2 14:4 | r:6 15:2 13:2 11:2 8:2 6:2 | 11:2 r:2 11:2 r:2 8:4 r:4'),
      tune2: bars(16, '| | 12:8 9:4 7:4 | 9:6 10:1 11:1 12:8 | 14:8 12:4 10:4 | 10:8 14:8 | 13:8 15:4 18:4 | 18:4 r:4 11:4 r:4'),
      last: bars(16, 'r:6 14:2 11:2 r:2 14:2 16:2 | 11:8 r:2 14:2 11:4 | r:6 5:2 2:2 r:2 5:2 7:2 | 12:3 r:1 12:1 r:1 12:2 r:2 9:2 5:4 | r:6 10:2 7:2 r:2 10:2 12:2 | 14:8 r:2 17:2 14:4 | r:6 15:2 13:2 11:2 8:2 6:2 | 11:2 r:2 11:2 r:2 11:8'),
      drums: ['x...x...x...x...', '....x.......x...', 'x.x.x.x.x.x.x.x.', 0.9],
      sound: zone({ pad: 'violas', bass: 'spiccato', arp: 'celesta', lead: 'mutedtp', ambience: ['machine', 'steam'], hall: [2, 4600, 0.22], kit: 'metal', level: 1.06, trim: { bass: 0.45, lead: 1.2 }, orch: { low: 'bassoon', answer: { voice: 'bassoon', octave: -12, vol: 1.2 }, harmony: [{ voice: 'oboe', steps: -2, octave: 0, vol: 0.5, from: 3 }] } }),
    }),

    // 14. 竜の眠る谷: G minor, very slow. The horns low and broad, the cellos with them in the second phrase, the
    // trombones a third under at the end; great drums, a sub-bass, the wind in the valley.
    piece({
      name: '竜の眠る谷',
      genre: '壮大でゆっくり',
      note: '新曲・壮大：ホルンの低い旋律、後半はチェロが重なる、大太鼓、風',
      tempo: 66,
      root: 43,
      // (phrygian now: the A-flat chord over the G is the dragon's weight)
      scale: PHRYGIAN,
      chords: [0, 1, 0, 5, 0, 1, 3, 0],
      bridge: [5, 5, 6, 6, 3, 3, 4, 4],
      bass: [0, N, N, N, N, N, N, N, 0, N, N, N, N, N, N, N],
      arp: [0, N, 4, N, 7, N, 9, N, 7, N, 4, N, 2, N, 4, N],
      bass2: [0, N, N, N, N, N, 4, N, 0, N, N, N, 4, N, N, N],
      arp2: [0, N, 2, N, 4, N, 7, N, 9, N, 7, N, 4, N, 2, N],
      // (a horn call in a dotted rhythm, G G D G, answered on A-flat; the call heard from afar in the intro; the top E-flat
      // held a whole bar in the last section, and an F# leading into each cadence)
      intro: bars(16, '| | | | 0:4 4:4 7:8 | 8:8 10:8 | |'),
      theme: bars(16, '0:4 4:4 7:8 | 8:8 10:8 | 9:4 7:4 4:4 2:4 | 5:6 4:1 5:1 7:4 r:4 | 7:4 9:4 11:8 | 12:8 8:8 | 7:4 5:2 6#:2 7:4 3:4 | 4:3 6#:1 7:12'),
      tune2: bars(16, '| | 6:4 8:4 10:8 | 8:6 6:2 3:8 | 3:4 5:4 7:8 | 10:8 5:8 | 4:4 6:4 8:4 9:4 | 8:6 7:1 6:1 4:8'),
      last: bars(16, '0:4 4:4 7:8 | 8:8 10:8 | 9:4 7:4 4:4 2:4 | 5:6 4:1 5:1 7:4 r:4 | 7:4 11:8 11:4 | 12:12 10:4 | 7:4 5:2 6#:2 7:4 3:4 | 4:3 6#:1 7:4 0:8'),
      drums: ['x..........x....', '........x.......', '................', 0.8],
      drone: 0.04,
      sound: zone({ pad: 'tremolo', bass: 'basses', arp: 'harp', lead: 'horns', ambience: 'wind', hall: [4.5, 3000, 0.42], kit: 'taiko', level: 1.2, trim: { lead: 1.6 }, orch: { low: 'tuba', answer: { voice: 'celli', octave: 0, vol: 0.9 }, harmony: [{ voice: 'trombones', steps: -2, octave: 0, vol: 0.5, from: 2 }] } }),
    }),

    // 15. 帰らぬ者への鎮魂歌: B-flat minor, a hymn. The choir in long notes, the violins singing with it in the second
    // phrase, the choir in two parts from the bridge; a far bell.
    piece({
      name: '帰らぬ者への鎮魂歌',
      genre: '合唱の鎮魂歌',
      note: '新曲・鎮魂歌：合唱、後半はヴァイオリンが重なる、ハープ、遠い鐘',
      tempo: 72,
      root: 46,
      scale: AEOLIAN,
      chords: [0, 2, 3, 1, 5, 3, 4, 0],
      bridge: [5, 5, 2, 2, 6, 6, 4, 4],
      bass: [0, N, N, N, N, N, N, N, 4, N, N, N, N, N, N, N],
      arp: [0, N, 4, N, 7, N, 4, N, 9, N, 7, N, 4, N, 2, N],
      bass2: [0, N, N, N, 4, N, N, N, 0, N, N, N, 4, N, N, N],
      arp2: [0, N, 2, N, 4, N, 7, N, 4, N, 2, N, 4, N, 7, N],
      // The tune: a sigh of two notes and a rest, an A natural rising to the tonic (now i III iv ii-dim, VI iv v i).
      theme: bars(16, '4:6 3:2 4:4 r:4 | 6:6 5:2 4:4 2:4 | 3:4 5:4 7:6 r:2 | 8:6 7:2 5:8 | 7:6 9:2 12:4 9:4 | 10:6 9:2 7:4 5:4 | 8:4 r:4 7:4 4:4 | 7:3 6:1 7:12'),
      tune2: bars(16, '| | 9:8 11:4 13:4 | 13:6 12:2 11:8 | 10:8 8:4 6:4 | 13:8 10:8 | 8:6 11:2 13:4 r:4 | 11:3 10:1 8:4 11:8'),
      last: bars(16, '11:6 10:2 11:4 r:4 | 13:6 12:2 11:4 9:4 | 10:4 12:4 14:6 r:2 | 8:6 7:2 5:8 | 7:6 9:2 12:4 9:4 | 10:6 9:2 7:4 5:4 | 8:4 r:4 7:4 4:4 | 7:12 r:4'),
      drums: ['x...............', '................', '................', 0.4],
      sound: zone({ pad: 'violas', bass: 'celli', arp: 'harp', lead: 'choir', vowel: 'ah', ambience: 'toll', hall: [4.8, 3400, 0.44], kit: 'soft', level: 1.23, trim: { lead: 1.25 }, orch: { low: 'basses', horns: 'horns', answer: { voice: 'violins', octave: 0, vol: 1.7 }, harmony: [{ voice: 'choir', steps: -2, octave: 0, vol: 0.5, from: 2 }] } }),
    }),
  ];
}

// The third set: twelve more, each a kind of music the others are not -- a tango, a jig, five and seven beats to the
// bar, an organ toccata, a chip tune, a jazz walk, taiko, a gamelan, a funk vamp, an ambient drift, a flamenco.
function MORE2(): NewTrack[] {
  return [
    // 16. 迷宮のタンゴ: D harmonic minor. A bandoneon-like reed on the tune over a 3-3-2 bass, the violins taking the
    // second phrase; short string chords on the off-beats.
    piece({
      name: '迷宮のタンゴ',
      genre: 'タンゴ',
      note: '新曲・タンゴ：リードからヴァイオリンへ、3-3-2の低音、弦の刻み',
      tempo: 116,
      root: 50,
      scale: HARMONIC,
      chords: [0, 4, 4, 0, 3, 0, 4, 0],
      bridge: [5, 5, 3, 3, 1, 1, 4, 4],
      bass: [0, N, N, 4, N, N, 0, N, 0, N, N, 4, N, N, 4, N],
      arp: [7, N, N, N, 4, N, N, N, 7, N, N, N, 4, N, 2, N],
      bass2: [0, N, N, N, 0, N, N, N, 4, N, N, N, 0, N, 4, N],
      arp2: [0, N, 2, N, 4, N, 7, N, 4, N, 2, N, 4, N, 7, N],
      // The tune: two strokes and a long note (3+3+2), a turn and a stamp to end the phrase.
      theme: bars(16, '7:6 9:2 11:6 r:2 | 13:6 11:2 8:6 r:2 | 15:4 8:2 6:2 4:6 r:2 | r:4 9:2 r:6 9:4 | 10:6 12:2 14:6 r:2 | 16:3 14:3 11:2 9:6 r:2 | 13:4 15:2 13:2 11:4 6:4 | 7:4 r:4 0:2 r:6'),
      tune2: bars(16, '| | 10:12 9:2 7:2 | 12:6 10:2 7:8 | 8:12 10:2 12:2 | 15:6 14:2 12:8 | 13:8 11:4 8:4 | 15:3 15:3 13:2 11:6 r:2'),
      last: bars(16, '11:6 14:2 16:6 r:2 | 13:6 11:2 8:6 r:2 | 15:4 8:2 6:2 4:6 r:2 | r:4 9:2 r:6 9:4 | 10:6 12:2 14:6 r:2 | 16:3 14:3 11:2 9:6 r:2 | 13:4 15:2 13:2 11:4 6:4 | 7:2 r:2 7:2 r:2 0:2 r:6'),
      drums: ['x..x..x.x..x..x.', '............x...', '....x.......x...', 0.5],
      sound: zone({ pad: 'violins', bass: 'basses', arp: 'pizz', lead: 'reed', ambience: 'drip', hall: [2.2, 4000, 0.26], kit: 'hand', level: 1.09, trim: { lead: 1.3 }, orch: { low: 'celli', answer: { voice: 'violins', octave: 0, vol: 1.6 }, harmony: [{ voice: 'reed', steps: -2, octave: 0, vol: 0.5, from: 3 }], stabs: { voice: 'violins', pattern: '..x...x...x...x.', vol: 0.04 } } }),
    }),

    // 17. 地下酒場のジグ: E dorian, a quick jig in 6/8. A whistle-like flute running in eighths, a fiddle taking the
    // second phrase; a plucked strum, the frame drum, a fire in the hearth.
    piece({
      name: '地下酒場のジグ',
      genre: 'ジグ（6/8拍子の速い踊り）',
      note: '新曲・ジグ：笛からフィドルへ、つま弾き、手太鼓、暖炉の火',
      tempo: 168,
      root: 52,
      scale: DORIAN,
      chords: [0, 6, 0, 3, 0, 6, 4, 0],
      bridge: [2, 2, 6, 6, 3, 3, 4, 4],
      bass: [0, N, N, N, N, N, 4, N, N, N, N, N],
      arp: [0, N, 4, N, 7, N, 4, N, 7, N, 4, N],
      bass2: [0, N, N, 4, N, N, 0, N, N, 4, N, N],
      arp2: [0, N, 2, N, 4, N, 7, N, 4, N, 2, N],
      // The tune: the jig's eighths broken by long notes, rolls of two sixteenths and rests.
      theme: bars(12, '7:4 4:4 11:2 9:2 | 8:2 6:2 3:2 6:6 | 7:4 4:4 11:2 14:2 | 12:2 10:2 12:2 14:4 r:2 | 13:2 11:2 9:2 7:6 | 10:2 8:2 6:2 3:4 r:2 | 4:2 6:2 8:4 13:4 | 7:4 r:2 4:2 r:4'),
      tune2: bars(12, '| | 6:2 5:2 6:8 | 6:1 8:1 10:2 8:2 6:4 r:2 | 3:2 5:2 7:2 10:6 | 11:2 10:2 7:2 5:4 r:2 | 8:2 6:2 4:8 | 4:4 r:2 8:2 r:4'),
      last: bars(12, '11:4 7:4 14:2 13:2 | 8:2 6:2 3:2 6:6 | 7:4 4:4 11:2 14:2 | 12:2 10:2 12:2 14:4 r:2 | 13:2 11:2 9:2 7:6 | 10:2 8:2 6:2 3:4 r:2 | 4:2 6:2 8:4 13:4 | 7:2 r:2 7:2 r:2 7:2 r:2'),
      drums: ['x.....x.....', '............', 'x..x..x..x..', 0.7],
      meter: SIX_EIGHT,
      sound: zone({ pad: 'violas', bass: 'pizz', arp: 'pluck', lead: 'orchflute', ambience: 'crackle', hall: [1.8, 4200, 0.22], kit: 'hand', level: 1.13, trim: { lead: 1.03 }, orch: { low: 'celli', leadOctave: 12, answer: { voice: 'solovn', octave: 0, vol: 1 } } }),
    }),

    // 18. 五拍子の罠: C harmonic minor in 5/4, counted 3+3+2+2. An oboe over a marimba ostinato and a tremolo, the
    // bassoon taking the second phrase an octave down; the dark kit, chains.
    piece({
      name: '五拍子の罠',
      genre: '5拍子',
      note: '新曲・5拍子：オーボエからファゴットへ、マリンバの繰り返し、弦のトレモロ',
      tempo: 132,
      root: 48,
      scale: HARMONIC,
      chords: [0, 5, 0, 5, 3, 0, 4, 4],
      bridge: [3, 3, 5, 5, 1, 1, 4, 4],
      bass: [0, N, N, N, N, N, 0, N, N, N, N, N, 4, N, N, N, 4, N, N, N],
      arp: [0, N, 4, N, 7, N, 4, N, 0, N, 4, N, 7, N, 4, N, 9, N, 7, N],
      bass2: [0, N, N, 4, N, N, 0, N, N, 4, N, N, 0, N, N, N, 4, N, N, N],
      arp2: [7, N, 4, N, 2, N, 4, N, 7, N, 4, N, 2, N, 4, N, 7, N, 9, N],
      // The tune: the 3+3+2+2 count in its notes and rests, held notes in the bridge.
      theme: bars(20, '7:4 r:2 11:4 r:2 9:2 r:2 7:2 6:2 | 12:4 r:2 9:4 r:2 7:4 9:4 | 7:4 r:2 11:4 r:2 14:2 r:4 11:2 | 12:6 14:6 16:4 14:4 | 10:6 12:2 14:4 12:4 10:4 | 9:4 r:2 7:4 r:2 4:2 r:4 7:2 | 11:4 r:2 15:4 r:2 13:2 r:2 11:2 8:2 | 13:6 11:6 8:8'),
      tune2: bars(20, '| | 9:6 12:6 14:8 | 16:6 14:6 12:4 9:4 | 8:6 10:6 12:8 | 15:6 13:2 12:4 10:8 | 11:6 13:6 15:8 | 13:6 11:6 8:4 6:4'),
      last: bars(20, '11:4 r:2 14:4 r:2 11:2 r:2 9:2 8:2 | 12:4 r:2 9:4 r:2 7:2 r:2 9:4 | 7:4 r:2 11:4 r:2 14:2 r:4 11:2 | 12:6 14:6 16:4 14:4 | 10:4 r:2 14:4 r:2 16:2 r:2 14:2 12:2 | 9:4 r:2 7:4 r:2 4:2 r:4 7:2 | 11:4 r:2 15:4 r:2 13:2 r:2 11:2 8:2 | 13:6 11:6 4:8'),
      drums: ['x...........x.......', '......x.........x...', 'x.x.x.x.x.x.x.x.x.x.', 0.8],
      meter: { steps: 20, beat: 4 },
      sound: zone({ pad: 'tremolo', bass: 'basses', arp: 'marimba', lead: 'oboe', ambience: 'rattle', hall: [2.6, 3400, 0.3], kit: 'dark', level: 1.2, trim: { lead: 1.44 }, orch: { low: 'celli', answer: { voice: 'bassoon', octave: -12, vol: 1 }, harmony: [{ voice: 'oboe', steps: -2, octave: 0, vol: 0.5, from: 3 }] } }),
    }),

    // 19. 七拍子の市場: A phrygian dominant (the raised third), 7/8 counted 2+2+3. A clarinet's ornamented tune, the
    // mizmar taking the second phrase; an accordion-like reed, plucked strings, a darbuka, finger cymbals.
    piece({
      name: '七拍子の市場',
      genre: '7拍子・バルカン風',
      note: '新曲・7拍子：クラリネットからミズマールへ、リードの和音、手太鼓、指シンバル',
      tempo: 200,
      root: 57,
      scale: PHRYG_DOM,
      chords: [0, 0, 1, 1, 3, 3, 1, 0],
      bridge: [3, 3, 6, 6, 1, 1, 0, 0],
      bass: [0, N, N, N, 4, N, N, N, 0, N, N, 4, N, N],
      arp: [7, N, 4, N, 7, N, 4, N, 7, N, 4, N, 2, N],
      bass2: [0, N, 0, N, 4, N, N, N, 0, N, N, N, 4, N],
      arp2: [0, N, 2, N, 4, N, 2, N, 4, N, 7, N, 4, N],
      // The tune: the 2+2+3 count, a turn on each group.
      theme: bars(14, '7:4 9:2 11:2 7:6 | 11:4 9:2 7:2 4:4 r:2 | 8:2 10:2 12:4 8:6 | 12:2 13:1 12:1 10:2 8:2 5:4 r:2 | 10:2 12:2 14:4 10:6 | 14:4 12:2 10:2 7:4 r:2 | 15:4 12:2 10:2 8:4 r:2 | 9:2 8:1 7:1 4:2 2:2 0:4 r:2'),
      tune2: bars(14, '| | 13:6 10:2 6:6 | 8:4 10:4 13:6 | 12:6 10:2 8:6 | 12:2 13:2 15:4 12:6 | 14:6 11:2 9:6 | 11:4 9:4 4:6'),
      last: bars(14, '11:4 14:2 16:2 11:6 | 11:4 9:2 7:2 4:4 r:2 | 8:2 10:2 12:4 8:6 | 12:2 13:1 12:1 10:2 8:2 5:4 r:2 | 10:2 12:2 14:4 10:6 | 14:4 12:2 10:2 7:4 r:2 | 15:4 12:2 10:2 8:4 r:2 | 7:4 r:4 0:4 r:2'),
      drums: ['x.......x.....', '....x.......x.', 'x.x.x.x.x.x.x.', 0.8],
      meter: { steps: 14, beat: 4 },
      sound: zone({ pad: 'reed', bass: 'pizz', arp: 'pluck', lead: 'clarinet', ambience: 'zills', hall: [2, 4200, 0.24], kit: 'hand', level: 0.96, trim: { lead: 1.68 }, orch: { low: 'celli', answer: { voice: 'mizmar', octave: 0, vol: 1 }, harmony: [{ voice: 'clarinet', steps: -2, octave: 0, vol: 0.5, from: 3 }] } }),
    }),

    // 20. 地下大聖堂のトッカータ: D harmonic minor. The pipe organ alone -- the tune, the pedal, sixteenths running
    // under it, the tune taken an octave up on another manual -- a choir humming in the vaults; the bell.
    piece({
      name: '地下大聖堂のトッカータ',
      genre: 'オルガンのトッカータ',
      note: '新曲・オルガン：パイプオルガンの独奏、細かい走句、遠い合唱と鐘',
      tempo: 120,
      root: 50,
      scale: HARMONIC,
      chords: [0, 4, 0, 4, 5, 3, 4, 0],
      bridge: [3, 3, 0, 0, 5, 5, 4, 4],
      bass: [0, N, N, N, N, N, N, N, 0, N, N, N, 4, N, N, N],
      arp: [7, 4, 2, 4, 7, 4, 2, 4, 9, 7, 4, 7, 9, 7, 4, 2],
      bass2: [0, N, N, N, 4, N, N, N, 0, N, N, N, 4, N, 7, N],
      arp2: [0, 2, 4, 2, 7, 4, 2, 4, 9, 7, 4, 2, 4, 2, 0, 2],
      // The tune: runs of sixteenths up and down over the chords, held notes in the bridge.
      theme: bars(16, '2:6 14:6 r:4 | 15:8 4:4 r:4 | 9:8 2:4 r:4 | 8:8 6:8 | 12:8 7:2 9:2 12:4 | 10:8 5:2 7:2 10:4 | 13:12 1:4 | 0:2 r:2 7:2 r:2 0:8'),
      tune2: bars(16, '| | 11:8 9:4 7:4 | 9:4 11:4 14:8 | 12:8 10:4 9:4 | 9:4 10:2 12:2 14:8 | 13:8 11:4 8:4 | 15:4 8:12'),
      last: bars(16, '11:6 0:6 r:4 | 15:8 4:4 r:4 | 9:8 2:4 r:4 | 8:8 6:8 | 12:8 7:2 9:2 12:4 | 17:8 12:2 14:2 17:4 | 13:12 1:4 | 0:16'),
      drums: ['x...............', '................', '................', 0.3],
      sound: zone({ pad: 'choir', vowel: 'oo', bass: 'pipeorgan', arp: 'pipeorgan', lead: 'pipeorgan', ambience: 'toll', hall: [5.5, 3400, 0.46], level: 1.73, trim: { pad: 0.6, bass: 1.5, arp: 0.6, lead: 1.44 }, orch: { low: 'pipeorgan', answer: { voice: 'pipeorgan', octave: 12, vol: 0.8 }, harmony: [{ voice: 'pipeorgan', steps: -2, octave: 0, vol: 0.7, from: 3 }] } }),
    }),

    // 21. 古代の電子回路: A minor, quick. Pulse waves -- a narrow one on the tune, a square answering an octave up, a
    // thin one spinning the chord -- a square bass jumping octaves, the chip kit; machines humming.
    piece({
      name: '古代の電子回路',
      genre: 'ピコピコ音（チップチューン）',
      note: '新曲・チップチューン：矩形波の旋律、速い分散和音、ピコピコの太鼓',
      tempo: 150,
      root: 57,
      scale: AEOLIAN,
      chords: [0, 5, 6, 4, 3, 5, 6, 6],
      bridge: [3, 3, 4, 4, 5, 5, 6, 6],
      bass: [0, N, 0, N, 7, N, 0, N, 0, N, 0, N, 7, N, 0, N],
      arp: [0, 4, 7, 4, 0, 4, 7, 4, 0, 4, 7, 4, 0, 4, 7, 4],
      bass2: [0, N, N, 0, N, N, 0, N, 4, N, N, 4, N, N, 7, N],
      arp2: [7, 4, 2, 0, 7, 4, 2, 0, 9, 7, 4, 2, 9, 7, 4, 2],
      // The tune: chip arpeggios of an eighth and two sixteenths, a stutter of repeated notes.
      theme: bars(16, '0:4 7:2 4:2 2:4 4:4 | 5:4 9:2 5:2 7:4 9:4 | 6:4 10:2 6:2 8:4 10:4 | 11:3 r:1 11:1 r:1 8:2 r:2 4:2 6:2 7:2 | 3:4 10:2 7:2 5:4 7:4 | 5:4 12:2 9:2 7:4 9:4 | 13:8 r:2 6:2 8:2 10:2 | 6:4 r:2 6:1 6:1 6:4 r:4'),
      tune2: bars(16, '| | 4:6 6:2 7:8 | 8:6 7:1 6:1 4:8 | 5:6 7:2 9:8 | 12:8 7:8 | 8:6 10:2 13:8 | 10:8 -1:8'),
      last: bars(16, '4:4 0:2 4:2 2:4 9:4 | 5:4 9:2 5:2 7:4 9:4 | 6:4 10:2 6:2 8:4 10:4 | 11:3 r:1 11:1 r:1 8:2 r:2 4:2 6:2 7:2 | 3:4 10:2 7:2 5:4 7:4 | 5:4 12:2 9:2 7:4 9:4 | 13:8 r:2 6:2 8:2 10:2 | 6:2 r:2 6:2 r:2 6:2 r:6'),
      drums: ['x.......x.x.....', '....x.......x...', 'x.x.x.x.x.x.x.x.', 0.8],
      sound: zone({ pad: 'pulse50', bass: 'squarebass', arp: 'pulse12', lead: 'pulse25', ambience: 'machine', hall: [0.8, 5000, 0.16], kit: 'chip', level: 1.17, trim: { pad: 0.6, bass: 0.45, arp: 0.6 }, orch: { answer: { voice: 'pulse50', octave: 12, vol: 0.7 }, harmony: [{ voice: 'pulse25', steps: -2, octave: 0, vol: 0.5, from: 3 }] } }),
    }),

    // 22. 霧の地下街: C harmonic minor, a slow swing. A muted trumpet late behind the beat, the horns taking the second
    // phrase an octave down; a walking bass, an electric piano's chords off the beat, brushes, rain.
    piece({
      name: '霧の地下街',
      genre: 'ジャズ（夜の街）',
      note: '新曲・ジャズ：弱音器のトランペットからホルンへ、歩く低音、エレピ、ブラシ、雨',
      tempo: 92,
      root: 48,
      scale: HARMONIC,
      chords: [0, 0, 3, 3, 5, 1, 4, 4],
      bridge: [5, 5, 3, 3, 1, 1, 4, 4],
      bass: [0, N, N, N, 2, N, N, N, 4, N, N, N, 6, N, N, N],
      arp: [N, N, 4, N, N, N, N, N, N, N, 2, N, N, N, N, N],
      bass2: [7, N, N, N, 6, N, N, N, 4, N, N, N, 2, N, N, N],
      arp2: [N, N, 2, N, N, 4, N, N, N, N, 7, N, N, N, N, N],
      // The tune: blue notes (E and A natural) slipped in after the beat, phrases starting after a rest.
      theme: bars(16, 'r:2 7:2 9:4 7:2 4:6 | r:6 11:2 9:2 7:6 | r:2 10:2 12:4 10:2 7:6 | r:4 12:1 12#:1 14:2 12:2 10:6 | 14:6 12:2 9:4 r:4 | 15:4 12:2 10:2 8:6 r:2 | 11:4 15:4 13:2 11:2 8:4 | 13:6 11:2 r:4 6:2 8:2'),
      tune2: bars(16, '| | 10:8 12:4 14:4 | 14:3 13:1 12:4 10:8 | 12:8 10:4 8:4 | 8:4 10:4 12:8 | 11:8 13:4 15:4 | 15:3 14:1 13:4 11:8'),
      last: bars(16, 'r:2 11:2 14:4 11:2 7:6 | r:6 11:2 14:2 11:6 | r:2 10:2 12:4 10:2 7:6 | r:4 12:1 12#:1 14:2 12:2 10:6 | 14:6 12:2 9:4 r:4 | 15:4 12:2 10:2 8:6 r:2 | 11:4 15:4 13:2 11:2 8:4 | 13:6 11:2 r:4 6:2 8:2'),
      drums: ['x.......x.......', '....x.......x...', 'x...x.x.x...x.x.', 0.5],
      meter: { steps: 16, beat: 4, swing: 0.66 },
      sound: zone({ pad: 'violas', bass: 'pizz', arp: 'epiano', lead: 'mutedtp', ambience: 'rain', hall: [2.6, 3000, 0.32], kit: 'soft', level: 1.28, trim: { lead: 1.2 }, orch: { low: 'basses', answer: { voice: 'horns', octave: -12, vol: 1 }, harmony: [{ voice: 'clarinet', steps: -2, octave: -12, vol: 0.45, from: 3 }] } }),
    }),

    // 23. 鬼の棲む洞: D, the notes of the Japanese miyako-bushi (D Eb G A Bb) over phrygian chords. A high flute like a
    // shinobue, the reed flute answering lower; men chanting, a plucked shamisen-like line, the taiko; wind.
    piece({
      name: '鬼の棲む洞',
      genre: '和風・太鼓',
      note: '新曲・和風：篠笛のような笛から尺八のような笛へ、男声の唸り、太鼓、風',
      tempo: 104,
      root: 50,
      scale: PHRYGIAN,
      chords: [0, 0, 1, 0, 3, 3, 1, 0],
      bridge: [3, 3, 5, 5, 1, 1, 0, 0],
      bass: [0, N, N, N, N, N, N, N, 0, N, N, N, 0, N, N, N],
      arp: [7, N, N, 4, N, N, 7, N, 8, N, N, 7, N, N, 4, N],
      bass2: [0, N, N, 0, N, N, 0, N, 0, N, N, N, 4, N, N, N],
      arp2: [0, N, 4, N, 7, N, 4, N, 0, N, 4, N, 7, N, 9, N],
      // The tune: a grace note and a long note, the in scale of Japan.
      theme: bars(16, '11:8 10:2 11:6 | 7:4 r:4 4:8 | 8:4 12:4 10:2 8:2 r:4 | 11:2 r:2 11:2 10:1 8:1 7:8 | 10:8 14:8 | 17:4 14:4 r:4 10:4 | 12:4 10:2 8:2 r:4 12:4 | 11:3 10:1 11:12'),
      tune2: bars(16, '| | 12:12 r:4 | 14:6 12:2 10:8 | 15:12 r:4 | 15:8 10:8 | 11:12 r:4 | 11:4 10:2 8:2 7:8'),
      last: bars(16, '14:8 11:8 | 7:4 r:4 4:8 | 8:4 12:4 10:2 8:2 r:4 | 11:2 r:2 11:2 10:1 8:1 7:8 | 10:8 14:8 | 17:4 14:4 r:4 10:4 | 12:4 10:2 8:2 r:4 12:4 | 7:12 r:4'),
      drums: ['x..x..x...x.x...', '....x.......x...', '................', 1],
      sound: zone({ pad: 'malechoir', vowel: 'oo', bass: 'basses', arp: 'pluck', lead: 'orchflute', ambience: 'wind', hall: [3, 3800, 0.32], kit: 'taiko', level: 0.88, trim: { pad: 0.7, lead: 1.03 }, orch: { low: 'celli', leadOctave: 12, answer: { voice: 'ney', octave: 0, vol: 1 } } }),
    }),

    // 24. 黄金の寺院: E, the notes of a pelog-like gamelan scale (E F G B C) over phrygian chords. A marimba on the
    // tune with bells interlocking round it, a glockenspiel taking the second phrase high; a deep gong, hand drums.
    piece({
      name: '黄金の寺院',
      genre: 'ガムラン風',
      note: '新曲・ガムラン風：マリンバと鐘のからみ合い、グロッケン、深い銅鑼、手太鼓',
      tempo: 100,
      root: 52,
      scale: PHRYGIAN,
      chords: [0, 0, 1, 1, 0, 0, 5, 0],
      bridge: [5, 5, 1, 1, 5, 5, 0, 0],
      bass: [0, N, N, N, N, N, N, N, N, N, N, N, N, N, N, N],
      arp: [7, N, 9, 7, N, 9, 7, N, 11, N, 9, 11, N, 9, 7, N],
      bass2: [0, N, N, N, N, N, N, N, 4, N, N, N, N, N, N, N],
      arp2: [0, 2, N, 4, 2, N, 0, 2, N, 4, 7, N, 4, 2, N, 0],
      // The tune: gamelan-like: a figure, a rest and the figure again, a gong-like long note to end.
      theme: bars(16, '7:2 8:2 9:2 r:4 11:2 9:4 | 4:4 r:4 7:6 r:2 | 8:2 9:2 12:2 r:4 12:2 9:4 | 5:4 r:2 5:1 7:1 8:6 r:2 | 14:2 12:2 11:2 r:4 9:2 11:4 | 16:4 r:4 11:6 r:2 | 12:2 11:2 9:2 r:4 7:2 9:4 | 7:12 r:4'),
      tune2: bars(16, '| | 12:8 r:6 9:2 | 15:8 12:4 9:4 | 14:8 r:6 12:2 | 16:8 14:2 12:2 9:4 | 11:8 r:6 9:2 | 14:8 11:4 7:4'),
      last: bars(16, '11:2 12:2 14:2 r:4 14:2 11:4 | 4:4 r:4 7:6 r:2 | 8:2 9:2 12:2 r:4 12:2 9:4 | 5:4 r:2 5:1 7:1 8:6 r:2 | 14:2 12:2 11:2 r:4 9:2 11:4 | 16:4 r:4 11:6 r:2 | 12:2 11:2 9:2 r:4 7:2 9:4 | 7:2 r:2 7:2 r:2 0:8'),
      drums: ['x.....x...x.....', '...x.......x..x.', '..x...x...x...x.', 0.6],
      sound: zone({ pad: 'hollow', bass: 'basses', arp: 'bell', lead: 'marimba', ambience: ['chimes', 'wind'], hall: [3.2, 5000, 0.36], kit: 'hand', level: 1.36, trim: { lead: 2, arp: 0.7 }, orch: { low: 'basses', answer: { voice: 'glock', octave: 12, vol: 0.6 } } }),
    }),

    // 25. ゴブリンの宴: E dorian, a funk vamp. A bassoon on the tune (comic, a little rude), a muted trumpet answering;
    // a slapped bass in sixteenths, an organ, a clipped plucked chord, the rock kit; the fire.
    piece({
      name: 'ゴブリンの宴',
      genre: 'ファンク（ノリのいい曲）',
      note: '新曲・ファンク：ファゴットから弱音器のトランペットへ、はねる低音、オルガン',
      tempo: 100,
      root: 52,
      scale: DORIAN,
      chords: [0, 3, 0, 3, 0, 3, 6, 4],
      bridge: [2, 2, 6, 6, 3, 3, 4, 4],
      bass: [0, N, N, 0, N, N, 7, N, N, N, 0, N, 4, N, 6, N],
      arp: [N, N, 4, N, N, 2, N, N, N, N, 4, N, N, N, 2, N],
      bass2: [0, N, 0, N, N, 7, N, 0, N, N, 4, N, N, 6, N, 4],
      arp2: [N, 7, N, 4, N, N, 7, N, N, 4, N, N, 7, N, N, N],
      // The tune: funk: sixteenths with rests between them, a stab on the off-beat.
      theme: bars(16, 'r:4 r:4 4:4 r:2 7:2 | r:4 r:4 3:4 r:4 | r:4 r:4 4:4 r:2 9:2 | 10:3 8:1 7:2 5:2 3:4 r:4 | r:4 r:4 11:4 r:2 14:2 | r:4 r:4 10:4 r:4 | 13:4 10:2 8:2 6:2 r:4 13:2 | 11:4 r:2 8:1 r:1 11:2 r:2 4:4'),
      tune2: bars(16, '| | 13:6 10:2 8:4 6:4 | 8:3 10:1 13:4 15:8 | 14:6 12:2 10:8 | 10:4 14:4 12:4 10:4 | 15:6 13:2 11:8 | 11:1 r:1 11:1 r:1 13:2 r:2 15:2 r:2 11:4'),
      last: bars(16, 'r:4 r:4 11:4 r:2 14:2 | r:4 r:4 10:4 r:4 | r:4 r:4 4:4 r:2 9:2 | 10:3 8:1 7:2 5:2 3:4 r:4 | r:4 r:4 11:4 r:2 14:2 | 14:4 10:2 8:2 7:4 r:4 | 13:4 10:2 8:2 6:2 r:4 13:2 | 11:4 r:2 8:1 r:1 11:2 r:2 4:4'),
      drums: ['x..x...x..x.....', '....x.......x..x', 'x.x.x.x.x.x.x.x.', 0.9],
      sound: zone({ pad: 'organ', bass: 'fmbass', arp: 'pluck', lead: 'bassoon', ambience: 'crackle', hall: [1.6, 4200, 0.2], kit: 'rock', level: 1.3, trim: { pad: 0.6, bass: 0.4, lead: 1.3 }, orch: { answer: { voice: 'mutedtp', octave: 0, vol: 0.7 }, harmony: [{ voice: 'bassoon', steps: -2, octave: 0, vol: 0.5, from: 3 }] } }),
    }),

    // 26. 深淵の呼び声: A minor, slow and with no beat. Glass tones far apart over an eerie pad and a deep sub bass, a
    // soprano calling back out of the dark; a slow heartbeat, a draught.
    piece({
      name: '深淵の呼び声',
      genre: '環境音楽（拍のない曲）',
      note: '新曲・環境音楽：ガラスの音、遠くから呼ぶ女声、低いうなり、心臓の鼓動',
      tempo: 60,
      root: 45,
      scale: AEOLIAN,
      chords: [0, 0, 5, 5, 3, 3, 6, 6],
      bridge: [5, 5, 3, 3, 1, 1, 4, 4],
      bass: [0, N, N, N, N, N, N, N, N, N, N, N, N, N, N, N],
      arp: [N, N, N, N, N, N, N, N, 9, N, N, N, N, N, N, N],
      bass2: [0, N, N, N, N, N, N, N, N, N, N, N, N, N, N, N],
      arp2: [7, N, N, N, N, N, N, N, N, N, N, N, 4, N, N, N],
      // The tune: a call of two notes from far off, each after a long silence.
      theme: bars(16, 'r:8 4:2 7:6 | 9:12 r:4 | r:8 5:2 9:6 | 12:6 11:1 9:1 7:8 | r:4 7:2 10:2 12:8 | 14:12 r:4 | r:8 8:2 13:6 | 10:6 9:1 8:1 6:8'),
      tune2: bars(16, '| | r:8 10:2 12:6 | 9:16 | r:8 8:2 12:6 | 10:12 r:4 | r:4 4:2 8:2 11:8 | 13:6 11:2 8:8'),
      last: bars(16, 'r:8 7:2 11:6 | 14:8 9:8 | r:8 9:2 12:6 | 16:6 14:1 12:1 9:8 | r:4 7:2 10:2 12:8 | 14:12 r:4 | r:8 8:2 13:6 | 10:6 9:1 8:1 6:8'),
      drums: ['................', '................', '................', 0],
      drone: 0.03,
      sound: zone({ pad: 'eerie', bass: 'sub', arp: 'bell', lead: 'glass', ambience: ['heartbeat', 'wind'], hall: [6, 1800, 0.6], kit: 'dark', level: 1.22, trim: { lead: 1.5 }, orch: { low: 'basses', echo: true, answer: { voice: 'soprano', octave: 0, vol: 1 } } }),
    }),

    // 27. 炎の踊り子: E phrygian dominant in 3/4. An oud on the tune, a solo violin taking the second phrase; a guitar's
    // rasgueado, the claps (palmas) on the second and third beats, embers.
    piece({
      name: '炎の踊り子',
      genre: 'フラメンコ風',
      note: '新曲・フラメンコ風：ウードからヴァイオリン独奏へ、かき鳴らす弦、手拍子',
      tempo: 152,
      root: 52,
      scale: PHRYG_DOM,
      chords: [0, 1, 0, 1, 3, 6, 1, 0],
      bridge: [3, 3, 6, 6, 1, 1, 0, 0],
      bass: [0, N, N, N, 0, N, N, N, 4, N, N, N],
      arp: [0, N, 4, N, 7, N, 4, N, 2, N, 4, N],
      bass2: [0, N, N, N, 4, N, N, N, 0, N, N, N],
      arp2: [7, 4, 2, 0, 7, 4, 2, 0, 4, 2, 0, N],
      // The tune: a flourish of four sixteenths, the bridge in two long notes a bar against the three beats.
      theme: bars(12, '9:4 7:4 r:2 9:2 | 10:4 8:4 r:2 10:2 | 11:4 7:4 4:4 | 12:4 10:2 8:2 5:4 | 10:2 12:2 14:6 10:2 | 13:6 10:2 8:4 | 15:4 12:2 10:2 8:4 | 9:1 8:1 7:2 r:2 4:2 r:4'),
      tune2: bars(12, '| | 13:6 10:6 | 12:6 8:6 | 12:6 15:6 | 17:6 12:6 | 14:4 11:8 | 4:4 r:2 7:2 r:4'),
      last: bars(12, '16:4 14:4 r:2 16:2 | 17:4 15:4 r:2 17:2 | 11:4 7:4 4:4 | 12:4 10:2 8:2 5:4 | 10:2 12:2 14:6 10:2 | 13:6 10:2 8:4 | 15:4 12:2 10:2 8:4 | 9:1 8:1 7:2 r:2 7:2 r:2 0:2'),
      drums: ['x...........', '....x...x...', 'x.x.x.x.x.x.', 0.7],
      meter: THREE_FOUR,
      sound: zone({ pad: 'violas', bass: 'pizz', arp: 'pluck', lead: 'oud', ambience: 'embers', hall: [2.2, 4000, 0.26], kit: 'hand', level: 1.19, trim: { lead: 2.4 }, orch: { low: 'celli', answer: { voice: 'solovn', octave: 0, vol: 0.6 }, harmony: [{ voice: 'oud', steps: -2, octave: 0, vol: 0.5, from: 3 }] } }),
    }),
  ];
}


// The fourth set: six whose rhythm is the point. Each has percussion of its own besides the kit (Track.perc) -- a
// clave and congas, a bolero's side drum in triplets, an iron bell in twelve, hooves, a drum break, feet and an anvil --
// and a bass that keeps its written rhythm in the Super Famicom take too (Track.groove).
function MORE3(): NewTrack[] {
  const NONE = '................';
  return [
    // 28. 密林の祭壇: F harmonic minor, an Afro-Cuban son. The clave (3-2) is the clock; the congas' tumbao, a bell and
    // maracas round it; the bass comes in ahead of the beat, a marimba plays the montuno; two trumpets, then a flute.
    piece({
      name: '密林の祭壇',
      genre: 'キューバ風（クラーベ）',
      note: '新曲・クラーベ：拍子木の「3つ・2つ」、コンガ、カウベル、トランペットからフルートへ',
      tempo: 100,
      root: 53,
      scale: HARMONIC,
      chords: [0, 0, 4, 4, 0, 5, 4, 0],
      bridge: [3, 3, 0, 0, 5, 5, 4, 4],
      bass: [0, N, N, 4, N, N, 7, N, N, N, N, 4, N, N, 0, N],
      arp: [7, N, 4, 7, N, 4, N, 7, N, 4, N, 7, N, 4, N, 2],
      bass2: [0, N, N, N, N, N, 4, N, N, N, N, 4, N, N, 7, N],
      arp2: [0, N, 2, 4, N, 2, N, 4, N, 7, N, 4, N, 2, N, 4],
      // The tune: the 3-2 clave in the tune's notes (now i i V V, i VI V i).
      theme: bars(16, '7:6 9:4 r:2 11:2 r:2 | r:2 11:2 9:2 7:2 r:2 9:2 11:4 | 8:6 11:4 r:2 13:2 r:2 | r:2 13:2 11:2 8:2 r:2 6:2 4:4 | 11:6 14:4 r:2 11:2 r:2 | 12:6 14:4 r:2 9:2 r:2 | r:2 13:2 11:2 8:2 r:4 13:4 | 14:3 r:1 11:2 r:2 7:4 r:4'),
      tune2: bars(16, '| | 9:8 11:4 9:4 | 7:6 9:2 11:8 | 12:8 9:4 7:4 | 7:4 12:4 14:8 | 13:8 11:4 8:4 | 8:3 8:3 11:4 r:2 13:2 r:2'),
      last: bars(16, '14:6 11:4 r:2 9:2 r:2 | r:2 9:2 11:2 14:2 r:2 11:2 9:4 | 8:6 11:4 r:2 13:2 r:2 | r:2 13:2 11:2 8:2 r:2 6:2 4:4 | 11:6 14:4 r:2 11:2 r:2 | 12:6 14:4 r:2 9:2 r:2 | r:2 13:2 11:2 8:2 r:4 13:4 | 7:3 r:1 7:2 r:2 0:4 r:4'),
      drums: ['......x.......x.', NONE, NONE, 0.5],
      perc: [
        { voice: 'clave', pattern: 'x..x..x...x.x...', vol: 1.1 },
        { voice: 'slap', pattern: '..x.......x.....', vol: 0.9 },
        { voice: 'conga', pattern: 'o.....xxo.....xx' },
        { voice: 'tumba', pattern: '............x...', in: 'tl' },
        { voice: 'cowbell', pattern: 'X...x.x.X...x.x.', vol: 0.7, in: 'tl' },
        { voice: 'shaker', pattern: 'x.xxx.xxx.xxx.xx', vol: 0.45, in: 'tbl' },
      ],
      groove: true,
      sound: zone({ pad: 'trombones', bass: 'pizz', arp: 'marimba', lead: 'trumpets', ambience: 'embers', hall: [2, 4200, 0.24], kit: 'hand', level: 1.35, trim: { pad: 0.7, lead: 1.05, arp: 1.3 }, orch: { low: 'celli', answer: { voice: 'orchflute', octave: 0, vol: 1 }, harmony: [{ voice: 'trumpets', steps: -2, octave: 0, vol: 0.55, from: 3 }], stabs: { voice: 'trombones', pattern: '...x..x....x..x.', vol: 0.04 } } }),
    }),

    // 29. 果てなき行列: D dorian in 3/4, a bolero. One side drum plays the same two bars from the first to the last, in
    // triplets against everything else; pizzicato on the beats, a harp; a long winding tune on the flute, then the oboe.
    piece({
      name: '果てなき行列',
      genre: 'ボレロ（小太鼓のくり返し）',
      note: '新曲・ボレロ：同じリズムをくり返す小太鼓、フルートからオーボエへ、ピチカート、ハープ',
      tempo: 69,
      root: 50,
      scale: DORIAN,
      chords: [0, 0, 3, 0, 6, 3, 4, 0],
      bridge: [3, 3, 6, 6, 0, 0, 4, 4],
      bass: [0, N, N, N, 4, N, N, N, 4, N, N, N],
      arp: [N, N, 7, N, 9, N, N, N, 7, N, N, N],
      bass2: [0, N, N, N, 4, N, N, N, 0, N, N, N],
      arp2: [0, N, 4, N, 7, N, 9, N, 7, N, 4, N],
      // The tune: a long note that winds round itself, a turn of three sixteenths.
      theme: bars(12, '7:10 4:2 | 7:8 r:4 | 7:4 3:4 5:2 7:2 | 9:8 4:4 | 6:8 10:4 | 12:8 14:4 | 13:4 11:4 8:4 | 9:3 8:1 7:8'),
      tune2: bars(12, '| | 13:8 10:4 | 8:4 10:4 13:4 | 14:8 11:4 | 9:4 11:4 14:4 | 13:6 11:2 8:4 | 11:3 10:1 8:8'),
      last: bars(12, '11:10 9:2 | 7:8 r:4 | 7:4 3:4 5:2 7:2 | 9:8 4:4 | 6:8 10:4 | 12:8 14:4 | 15:4 11:4 8:4 | 7:12'),
      drums: ['x...........', '............', '............', 0.5],
      meter: THREE_FOUR,
      perc: [
        { voice: 'side', pattern: 'X..xxxX..xxxX..x..X..xxxX..xxxxxxxxx', bars: 2, vol: 1.1 },
        { voice: 'triangle', pattern: 'x...........', vol: 0.5, in: 'bl' },
        { voice: 'tamb', pattern: 'x...x...x...', vol: 0.5, in: 'l' },
      ],
      groove: true,
      sound: zone({ pad: 'violas', bass: 'pizz', arp: 'harp', lead: 'orchflute', ambience: 'wind', hall: [3, 4000, 0.3], level: 1.55, trim: { lead: 1.03 }, orch: { low: 'celli', answer: { voice: 'oboe', octave: 0, vol: 1 }, harmony: [{ voice: 'clarinet', steps: -2, octave: 0, vol: 0.5, from: 3 }] } }),
    }),

    // 30. 太鼓の谷: G minor in 12/8, West African. An iron bell plays the twelve-pulse pattern, hand drums answer one
    // another under it, and the marimba's tune goes three to the drums' four; a flute takes the second phrase.
    piece({
      name: '太鼓の谷',
      genre: 'アフリカ風（鉄の鐘と太鼓）',
      note: '新曲・アフリカ風：鉄の鐘のリズム、かけ合う太鼓、マリンバからフルートへ',
      tempo: 88,
      root: 55,
      scale: AEOLIAN,
      chords: [0, 6, 0, 6, 5, 6, 0, 0],
      bridge: [5, 5, 6, 6, 3, 3, 4, 4],
      bass: [0, N, N, N, N, 0, 4, N, N, N, N, 4],
      arp: [7, N, 4, N, 7, N, N, 4, N, 7, N, 4],
      bass2: [0, N, N, 4, N, N, 0, N, N, 4, N, 7],
      arp2: [N, 4, N, 7, N, 9, N, 7, N, 4, N, 2],
      // The tune: four notes over the three beats, a call and its answer.
      theme: bars(12, '7:8 9:4 | 8:3 6:3 8:2 10:4 | 11:4 9:4 7:2 6:2 | 6:6 r:6 | 9:3 12:3 9:2 7:4 | 10:4 8:4 6:4 | 7:3 11:3 14:2 r:4 | 11:3 9:3 7:6'),
      tune2: bars(12, '| | 13:8 8:4 | 8:3 10:3 13:6 | 12:6 10:2 7:4 | 7:3 9:3 10:2 12:4 | 11:6 13:2 15:4 | 15:3 13:3 11:6'),
      last: bars(12, '14:8 11:4 | 13:3 10:3 8:2 6:4 | 11:4 9:4 7:2 6:2 | 6:6 r:6 | 9:3 12:3 9:2 7:4 | 10:4 8:4 6:4 | 7:3 11:3 14:2 r:4 | 7:3 r:3 0:3 r:3'),
      drums: ['x.....x.....', '............', '............', 0.6],
      meter: { steps: 12, beat: 3 },
      perc: [
        { voice: 'agogo', pattern: 'X.x.xx.x.x.x', vol: 0.9 },
        { voice: 'shaker', pattern: 'XooXooXooXoo', vol: 0.5, in: 'tbl' },
        { voice: 'tumba', pattern: 'x.....x..x..', in: 'tbl' },
        { voice: 'conga', pattern: '..xx....xx..', in: 'tl' },
        { voice: 'slap', pattern: '.....x.....x', vol: 0.8, in: 'tl' },
      ],
      groove: true,
      sound: zone({ pad: 'hollow', bass: 'pizz', arp: 'xylo', lead: 'marimba', ambience: ['wind', 'crackle'], hall: [2.4, 4200, 0.26], kit: 'hand', level: 1.26, trim: { lead: 2, arp: 0.8 }, orch: { low: 'celli', answer: { voice: 'orchflute', octave: 0, vol: 0.6 } } }),
    }),

    // 31. 首なし騎士の疾走: E minor, a gallop. Hooves on two wood blocks, a side drum and the low strings all in the
    // long-short-short of a horse at full stretch; a solo violin over it, the horns taking the second phrase.
    piece({
      name: '首なし騎士の疾走',
      genre: 'ギャロップ（馬の駆け足）',
      note: '新曲・ギャロップ：ひづめの音、駆ける弦と小太鼓、ヴァイオリン独奏からホルンへ',
      tempo: 138,
      root: 52,
      scale: AEOLIAN,
      chords: [0, 0, 5, 6, 0, 3, 1, 4],
      bridge: [3, 3, 5, 5, 6, 6, 4, 4],
      bass: [0, N, 0, 0, 0, N, 0, 0, 4, N, 4, 4, 0, N, 0, 0],
      arp: [7, N, 7, 7, 4, N, 4, 4, 7, N, 7, 7, 9, N, 7, 7],
      bass2: [0, N, 0, 0, 4, N, 4, 4, 7, N, 7, 7, 4, N, 4, 4],
      arp2: [0, N, 0, 0, 2, N, 2, 2, 4, N, 4, 4, 7, N, 7, 7],
      // The tune: hoofbeats: two quick notes and a long one, a leap to the top (now i i VI VII, i iv ii-dim v).
      theme: bars(16, '7:2 11:6 14:4 11:4 | 13:4 9:2 7:2 4:6 r:2 | 5:2 9:6 12:4 9:4 | 13:3 12:1 10:2 8:2 6:6 r:2 | 7:2 11:6 14:4 16:4 | 17:4 14:2 12:2 10:6 r:2 | 15:2 r:2 15:2 r:6 12:4 | 11:4 r:2 8:1 10:1 11:4 r:4'),
      tune2: bars(16, '| | 12:8 9:4 7:4 | 9:6 10:2 12:8 | 13:8 10:4 8:4 | 10:6 12:2 13:8 | 11:8 13:4 15:4 | 15:2 r:2 15:2 r:6 11:4'),
      last: bars(16, '11:2 14:6 16:4 14:4 | 13:4 9:2 7:2 4:6 r:2 | 5:2 9:6 12:4 9:4 | 13:3 12:1 10:2 8:2 6:6 r:2 | 7:2 11:6 14:4 16:4 | 17:4 14:2 12:2 10:6 r:2 | 15:2 r:2 15:2 r:6 12:4 | 11:2 r:2 11:2 r:2 4:4 r:4'),
      drums: ['x.......x.......', '....x.......x...', NONE, 0.8],
      perc: [
        { voice: 'block', pattern: 'x...x...x...x...', vol: 0.9 },
        { voice: 'blocklo', pattern: '..xx..xx..xx..xx', vol: 1.15 },
        { voice: 'side', pattern: 'X.xxX.xxX.xxX.xx', vol: 0.95, in: 'tl' },
        { voice: 'tom2', pattern: '..............xx', vol: 0.8, in: 'b' },
      ],
      groove: true,
      sound: zone({ pad: 'tremolo', bass: 'basses', arp: 'spiccato', lead: 'solovn', ambience: 'wind', hall: [2.6, 4200, 0.28], level: 1.2, trim: { bass: 0.6, lead: 1.3 }, orch: { low: 'tuba', answer: { voice: 'horns', octave: -12, vol: 1 }, harmony: [{ voice: 'violins', steps: -2, octave: 0, vol: 0.5, from: 3 }], stabs: { voice: 'trombones', pattern: 'x.......x.......', vol: 0.05 } } }),
    }),

    // 32. 砕けた砂時計: C minor, a drum break at 164 under a tune of long notes. A dry kick and snare with ghost notes
    // between them, two bars long, and a cymbal's eighths; a sub bass off the beat; a soprano far off, glass answering.
    piece({
      name: '砕けた砂時計',
      genre: 'ブレイクビーツ（速い太鼓と遅い歌）',
      note: '新曲・ブレイクビーツ：細かく刻む速い太鼓、ゆっくり歌う女声、ガラスの音、低いうなり',
      tempo: 164,
      root: 48,
      scale: AEOLIAN,
      chords: [0, 0, 5, 5, 3, 3, 6, 4],
      bridge: [5, 5, 6, 6, 3, 3, 4, 4],
      bass: [0, N, N, N, N, N, 0, N, N, N, 0, N, N, N, N, N],
      arp: [N, N, N, 7, N, N, 4, N, N, N, N, 7, N, N, 2, N],
      bass2: [0, N, N, N, N, N, N, N, N, N, 0, N, N, 0, N, N],
      arp2: [N, N, 4, N, N, 7, N, N, N, N, 4, N, N, N, 9, N],
      // The tune: long notes, a quick turn at the end of some, a rest in the middle of others.
      theme: bars(16, '4:14 4:2 | 7:8 r:4 9:2 7:2 | 9:12 r:4 | 5:6 7:2 12:8 | 10:14 10:2 | 7:8 r:4 5:2 7:2 | 8:6 6:2 8:4 10:4 | 11:12 r:4'),
      tune2: bars(16, '| | 13:12 10:2 8:2 | 10:8 r:4 13:4 | 12:12 10:2 r:2 | 14:8 12:4 10:4 | 11:14 11:2 | 8:8 r:4 6:2 6#:2'),
      last: bars(16, '11:14 11:2 | 14:8 r:4 11:2 14:2 | 9:12 r:4 | 5:6 7:2 12:8 | 10:14 10:2 | 7:8 r:4 5:2 7:2 | 8:6 6:2 8:4 10:4 | 11:8 r:8'),
      drums: [NONE, NONE, NONE, 0.8],
      perc: [
        { voice: 'kickd', pattern: 'x.x.......x.....x.x.......xx....', bars: 2, vol: 1.3, in: 'tl' },
        { voice: 'snared', pattern: '....x..o.o..x.......x..o.o..x.oo', bars: 2, vol: 1.6, in: 'tl' },
        { voice: 'ride', pattern: 'x.x.x.x.x.x.x.x.', vol: 0.5 },
        { voice: 'shaker', pattern: '.o.x.o.x.o.x.o.x', vol: 0.4, in: 'tl' },
        { voice: 'rim', pattern: '....x.......x...', vol: 0.8, in: 'i' },
        { voice: 'kickd', pattern: 'x.........x.....', vol: 1.3, in: 'b' },
        { voice: 'snared', pattern: '........x.......', vol: 1.6, in: 'b' },
      ],
      groove: true,
      sound: zone({ pad: 'shimmer', bass: 'sub', arp: 'epiano', lead: 'soprano', vowel: 'ah', ambience: 'chimes', hall: [3.6, 5000, 0.4], kit: 'electro', level: 1.6, trim: { lead: 1.25, bass: 0.4 }, orch: { echo: true, answer: { voice: 'glass', octave: 0, vol: 1 } } }),
    }),

    // 33. 鎖の労働歌: D minor, a work song. Feet come down together, the hammer answers on the anvil, the chain drags
    // after it; the men sing low in the gaps, the trombones taking their second phrase; a plucked string, picks far off.
    piece({
      name: '鎖の労働歌',
      genre: '労働歌（足踏みと金床）',
      note: '新曲・労働歌：足踏みと金床の音、低く歌う男声、後半はトロンボーン、鎖とつるはし',
      tempo: 76,
      root: 50,
      scale: AEOLIAN,
      chords: [0, 0, 3, 0, 5, 6, 0, 0],
      bridge: [3, 3, 5, 5, 6, 6, 4, 4],
      bass: [0, N, N, N, N, N, N, N, 0, N, 0, N, N, N, N, N],
      arp: [N, N, N, N, 4, N, N, 7, N, N, N, N, 4, N, 7, N],
      bass2: [0, N, N, N, N, N, N, N, 0, N, 0, N, N, N, 4, N],
      arp2: [N, N, 2, N, 4, N, N, 7, N, N, 2, N, 4, N, N, N],
      // The tune: a call and a silence for the answer (the anvil), the bridge held.
      theme: bars(16, '4:4 7:4 r:8 | r:8 7:2 4:2 2:4 | 3:4 7:4 r:8 | r:8 9:2 7:2 4:4 | 9:4 12:4 r:4 10:2 9:2 | 10:4 6:4 r:4 8:2 10:2 | 11:6 9:2 7:4 4:4 | 7:4 r:4 0:4 r:4'),
      tune2: bars(16, '| | 9:8 12:8 | 12:6 10:2 9:8 | 10:8 13:8 | 13:6 11:2 10:8 | 11:8 8:4 6:4 | 8:3 8:1 11:4 r:8'),
      last: bars(16, '11:4 14:4 r:8 | r:8 14:2 11:2 9:4 | 3:4 7:4 r:8 | r:8 9:2 7:2 4:4 | 9:4 12:4 r:4 10:2 9:2 | 10:4 6:4 r:4 8:2 10:2 | 11:6 9:2 7:4 4:4 | 7:4 r:4 0:8'),
      drums: [NONE, NONE, NONE, 1],
      perc: [
        { voice: 'stomp', pattern: 'x.......x.x.....', vol: 1.8 },
        { voice: 'anvil', pattern: '....x.......X...', vol: 1.1, in: 'itl' },
        { voice: 'tamb', pattern: '......o.......x.', vol: 0.6, in: 'tl' },
        { voice: 'clap', pattern: '....x.......x...', vol: 0.9, in: 'b' },
      ],
      groove: true,
      sound: zone({ pad: 'violas', bass: 'basses', arp: 'pluck', lead: 'malechoir', vowel: 'ah', ambience: ['rattle', 'pickaxe'], hall: [3.2, 3400, 0.34], kit: 'taiko', level: 1.18, trim: { lead: 2.4 }, orch: { low: 'tuba', leadOctave: -12, answer: { voice: 'trombones', octave: -12, vol: 0.7 } } }),
    }),
  ];
}

// The boss fights of floors 20-100, one piece each (Sound.ts SHALLOW_BOSS_TRACKS; playlist 49-53, trial 33-37): faster
// and heavier than the zones they close, each in the colour of its boss. When the boss rages, the music goes on at a
// quicker pace and leaves out the intro and the bridge (Sound.setBossRage).
function BOSSES(): NewTrack[] {
  return [
    // 20F 溶岩の大ゴーレム: D phrygian, 138. The horns, low, stamp out the tune over taiko and an anvil, the trumpets
    // taking the second phrase; the flat second (Eb) is the heat in it; three hammer blows to end each phrase.
    piece({
      name: '灼熱の巨人',
      genre: 'ボス戦（太鼓と金床）',
      note: 'ボス戦・20階：低いホルンからトランペットへ、和太鼓と金床、フリギア旋法',
      tempo: 138,
      root: 50,
      scale: PHRYGIAN,
      chords: [0, 1, 0, 6, 5, 6, 1, 0],
      bridge: [3, 3, 5, 5, 6, 6, 1, 1],
      bass: [0, N, N, 0, N, N, 0, N, 0, N, N, 0, N, N, 7, N],
      arp: [0, N, 4, N, 7, N, 4, N, 0, N, 4, N, 7, N, 4, N],
      bass2: [0, N, N, N, 0, N, N, N, 0, N, N, N, 4, N, N, N],
      arp2: [7, N, N, 4, N, N, 7, N, N, 4, N, N, 7, N, 4, N],
      theme: bars(16, '7:6 4:2 7:4 9:4 | 8:6 10:2 12:8 | 11:4 9:4 7:8 | 10:4 8:2 6:2 8:1 6:1 5:2 6:4 | 12:6 9:2 7:4 9:4 | 15:6 13:2 10:8 | 12:6 10:2 8:4 r:4 | 7:2 r:2 7:2 r:2 7:8'),
      tune2: bars(16, '| | 9:8 12:4 14:4 | 14:6 12:2 9:8 | 10:8 13:4 15:4 | 15:6 13:2 10:4 8:4 | 12:8 10:4 8:4 | 8:2 r:2 8:2 r:2 8:2 10:2 12:4'),
      last: bars(16, '14:6 11:2 14:4 16:4 | 8:6 10:2 12:8 | 11:4 9:4 7:8 | 10:4 8:2 6:2 8:1 6:1 5:2 6:4 | 12:6 9:2 7:4 9:4 | 15:6 13:2 10:8 | 12:6 10:2 8:4 r:4 | 7:2 r:2 7:2 r:2 0:8'),
      drums: ['x..x..x.x..x..x.', '....x.......x...', 'x.x.x.x.x.x.x.x.', 0.9],
      perc: [
        { voice: 'surdo', pattern: 'x.......x.......', vol: 0.9 },
        { voice: 'anvil', pattern: '....x.......x...', vol: 0.5, in: 'tl' },
      ],
      sound: zone({ pad: 'trombones', bass: 'spiccato', arp: 'spiccato', lead: 'horns', ambience: 'crackle', hall: [2.4, 3800, 0.26], kit: 'taiko', level: 1.2, trim: { bass: 0.45, lead: 1.3 }, orch: { low: 'tuba', leadOctave: -12, answer: { voice: 'trumpets', octave: -12, vol: 0.8 }, harmony: [{ voice: 'horns', steps: -2, octave: -12, vol: 0.55, from: 2 }], stabs: { voice: 'trombones', pattern: 'x..x..x.........', vol: 0.05 } } }),
    }),

    // 40F 深淵の影法師: B harmonic minor, 160. The violins run over a string tremolo, the men of the choir answer low in
    // the second phrase; a rim ticking like a clock; the A# of the dominant pulling everything back into the dark.
    piece({
      name: '影法師の追走',
      genre: 'ボス戦（追跡）',
      note: 'ボス戦・40階：走るヴァイオリンと低い男声合唱、弦のトレモロ、刻む縁打ち',
      tempo: 160,
      root: 47,
      scale: HARMONIC,
      chords: [0, 5, 3, 4, 0, 3, 5, 4],
      bridge: [5, 5, 3, 3, 0, 0, 4, 4],
      bass: [0, N, 0, 0, N, 0, 0, N, 0, N, 0, 0, N, 0, 4, N],
      arp: [7, N, 4, N, 2, N, 4, N, 7, N, 4, N, 2, N, 4, N],
      bass2: [0, N, N, 0, N, N, 0, N, 0, N, N, 0, N, N, 4, N],
      arp2: [0, N, 2, N, 4, N, 7, N, 9, N, 7, N, 4, N, 2, N],
      theme: bars(16, '11:4 7:4 11:4 14:4 | 12:6 9:2 7:8 | 10:4 12:4 14:4 12:4 | 13:4 11:2 13:1 11:1 8:4 r:4 | 14:6 11:2 9:4 7:4 | 10:6 12:2 14:8 | 12:4 9:4 7:4 9:4 | 11:2 r:2 11:2 r:2 11:1 13:1 15:2 11:4'),
      tune2: bars(16, '| | 10:8 12:4 14:4 | 14:6 12:2 10:8 | 11:8 14:4 16:4 | 16:6 14:2 11:8 | 13:8 11:4 8:4 | 11:2 r:2 11:2 r:2 13:2 r:2 15:4'),
      last: bars(16, '14:4 11:4 14:4 18:4 | 12:6 9:2 7:8 | 10:4 12:4 14:4 12:4 | 13:4 11:2 13:1 11:1 8:4 r:4 | 14:6 11:2 9:4 7:4 | 10:6 12:2 14:8 | 12:4 9:4 7:4 9:4 | 11:2 r:2 11:2 r:2 11:8'),
      drums: ['x...x..x..x.x...', '....x.......x...', 'xxx.xxx.xxx.xxx.', 0.85],
      perc: [{ voice: 'rim', pattern: '..x...x...x...x.', vol: 0.6, in: 'tbl' }],
      sound: zone({ pad: 'tremolo', bass: 'spiccato', arp: 'celesta', lead: 'violins', vowel: 'ah', ambience: ['wind', 'heartbeat'], hall: [3.4, 2800, 0.34], level: 0.72, trim: { bass: 0.45, lead: 2 }, orch: { low: 'basses', horns: 'horns', answer: { voice: 'malechoir', octave: -12, vol: 1.6 }, harmony: [{ voice: 'violins', steps: -2, octave: 0, vol: 0.5, from: 2 }], stabs: { voice: 'trombones', pattern: 'x.....x.........', vol: 0.05 } } }),
    }),

    // 60F 水底の大海蛇: F# harmonic minor in 6/8, 150. A solo violin rides the swell, the cellos taking the second phrase an
    // octave under it; a harp in waves, low drums rolling like the deep.
    piece({
      name: '大海蛇の渦',
      genre: 'ボス戦（8分の6拍子）',
      note: 'ボス戦・60階：8分の6拍子、独奏ヴァイオリンからチェロへ、ハープの波、低い太鼓',
      tempo: 150,
      root: 54,
      scale: HARMONIC,
      chords: [0, 5, 0, 4, 3, 5, 4, 0],
      bridge: [3, 3, 5, 5, 0, 0, 4, 4],
      bass: [0, N, 0, 4, N, N, 0, N, 0, 4, N, N],
      arp: [7, N, 4, N, 2, N, 7, N, 4, N, 2, N],
      bass2: [0, N, N, N, N, N, 4, N, N, N, N, N],
      arp2: [0, N, 2, N, 4, N, 7, N, 4, N, 2, N],
      theme: bars(12, '7:4 9:2 11:6 | 12:6 9:4 7:2 | 9:4 11:2 14:6 | 13:3 11:3 8:2 11:4 | 10:4 12:2 14:6 | 14:6 12:4 9:2 | 11:4 13:2 15:4 13:2 | 14:2 r:2 11:2 7:6'),
      tune2: bars(12, '| | 12:8 14:4 | 14:6 12:4 9:2 | 11:8 14:4 | 14:6 11:4 9:2 | 13:8 11:4 | 15:4 13:2 11:6'),
      last: bars(12, '14:4 16:2 18:6 | 12:6 9:4 7:2 | 9:4 11:2 14:6 | 13:3 11:3 8:2 11:4 | 10:4 12:2 14:6 | 14:6 12:4 9:2 | 11:4 13:2 15:4 13:2 | 14:2 r:2 11:2 7:6'),
      drums: ['x.....x.x...', '......x.....', 'x.x.x.x.x.x.', 0.8],
      meter: SIX_EIGHT,
      perc: [{ voice: 'tom3', pattern: 'x.....x.....', vol: 0.8, in: 'tl' }],
      sound: zone({ pad: 'tremolo', bass: 'spiccato', arp: 'harp', lead: 'solovn', ambience: 'bubbles', hall: [3.6, 2800, 0.38], level: 1.24, trim: { bass: 0.5, lead: 1.3 }, orch: { low: 'basses', horns: 'horns', leadOctave: -12, answer: { voice: 'celli', octave: -24, vol: 1.2 }, harmony: [{ voice: 'violins', steps: -2, octave: -12, vol: 0.5, from: 2 }], run: 'harp' } }),
    }),

    // 80F 雷霆の大鷲: E dorian, 168. Trumpets cry out over galloping strings and a side drum, the choir answering them;
    // a roll of the toms into each return. (no thunder of its own: the fight's bolts are thunder enough)
    piece({
      name: '雷霆の翼',
      genre: 'ボス戦（嵐）',
      note: 'ボス戦・80階：トランペットに合唱が応える、駆ける弦と小太鼓、雷と雨',
      tempo: 168,
      root: 52,
      scale: DORIAN,
      chords: [0, 3, 0, 6, 2, 6, 3, 4],
      bridge: [2, 2, 6, 6, 3, 3, 4, 4],
      bass: [0, N, 0, N, 0, N, 0, N, 0, N, 0, N, 0, N, 4, N],
      arp: [0, N, 4, N, 7, N, 4, N, 0, N, 4, N, 7, N, 9, N],
      bass2: [0, N, N, 0, N, N, 0, N, 0, N, N, 0, N, N, 0, N],
      arp2: [7, N, 9, N, 7, N, 4, N, 7, N, 9, N, 11, N, 9, N],
      theme: bars(16, '7:4 11:4 14:6 r:2 | 12:4 10:2 12:2 14:8 | 14:4 11:4 9:4 7:4 | 8:6 10:2 13:1 10:1 8:2 6:4 | 9:4 11:4 13:6 r:2 | 15:6 13:2 10:8 | 12:4 14:4 17:6 r:2 | 15:2 r:2 15:2 r:2 15:1 13:1 11:2 r:4'),
      tune2: bars(16, '| | 13:8 15:4 13:4 | 10:6 13:2 15:8 | 14:8 17:4 14:4 | 12:6 14:2 17:8 | 15:8 13:4 11:4 | 11:2 r:2 13:2 r:2 15:2 r:2 18:4'),
      last: bars(16, '14:4 11:4 14:6 r:2 | 12:4 10:2 12:2 14:8 | 14:4 11:4 9:4 7:4 | 8:6 10:2 13:1 10:1 8:2 6:4 | 9:4 11:4 13:6 r:2 | 15:6 13:2 10:8 | 12:4 14:4 17:6 r:2 | 15:2 r:2 15:2 r:2 15:1 13:1 11:2 r:4'),
      drums: ['x.x...x.x.x...x.', '....x.......x...', 'xxxxxxxxxxxxxxxx', 0.9],
      perc: [
        { voice: 'side', pattern: '....X..x....X.xx', vol: 0.55, in: 'tl' },
        { voice: 'tom2', pattern: '............xxxx', vol: 0.7, in: 'b' },
      ],
      sound: zone({ pad: 'horns', bass: 'basses', arp: 'spiccato', lead: 'trumpets', vowel: 'ah', ambience: 'none', hall: [3, 4600, 0.3], level: 1.45, trim: { bass: 0.45, lead: 1.1 }, orch: { low: 'tuba', leadOctave: -12, answer: { voice: 'choir', octave: -12, vol: 1.2 }, harmony: [{ voice: 'trumpets', steps: -2, octave: -12, vol: 0.55, from: 2 }], stabs: { voice: 'trombones', pattern: 'x.....x.....x...', vol: 0.05 } } }),
    }),

    // 100F 終焉の王: C# harmonic minor, 128. Judgment: the violins with the men of the choir two octaves under them, the
    // whole choir holding the chords, a pipe organ's pedal, the trumpets taking the second phrase; the bell.
    piece({
      name: '終焉の玉座',
      genre: 'ボス戦（審判）',
      note: 'ボス戦・100階：ヴァイオリンと男声合唱、合唱の和音、パイプオルガンの低音、トランペット、鐘',
      tempo: 128,
      root: 49,
      scale: HARMONIC,
      chords: [0, 3, 4, 0, 5, 3, 4, 0],
      bridge: [5, 5, 3, 3, 0, 0, 4, 4],
      bass: [0, N, N, N, 0, N, N, N, 0, N, N, N, 4, N, N, N],
      arp: [0, N, 4, N, 7, N, 4, N, 0, N, 4, N, 7, N, 4, N],
      bass2: [0, N, N, 0, N, N, 0, N, 0, N, N, 0, N, N, 4, N],
      arp2: [7, N, 4, N, 2, N, 4, N, 7, N, 4, N, 2, N, 4, N],
      theme: bars(16, '7:8 9:4 11:4 | 12:6 10:2 7:8 | 11:4 13:4 15:6 13:2 | 14:6 11:2 9:1 11:1 9:2 7:4 | 12:8 14:4 16:4 | 17:6 14:2 12:8 | 15:4 13:4 11:4 13:4 | 14:2 r:2 14:2 r:2 14:8'),
      tune2: bars(16, '| | 10:8 12:4 14:4 | 14:6 12:2 10:8 | 11:8 14:4 16:4 | 16:6 14:2 11:8 | 13:8 15:4 13:4 | 11:2 r:2 11:2 r:2 13:2 r:2 15:4'),
      last: bars(16, '14:8 16:4 18:4 | 12:6 10:2 7:8 | 11:4 13:4 15:6 13:2 | 14:6 11:2 9:1 11:1 9:2 7:4 | 12:8 14:4 16:4 | 17:6 14:2 12:8 | 15:4 13:4 11:4 13:4 | 14:2 r:2 14:2 r:2 7:8'),
      drums: ['x.......x.......', '....x.......x...', '..x...x...x...x.', 0.8],
      perc: [{ voice: 'surdo', pattern: 'x...............', vol: 0.9, in: 'tl' }],
      sound: zone({ pad: 'choir', vowel: 'ah', bass: 'pipeorgan', arp: 'spiccato', lead: 'violins', ambience: 'toll', hall: [4.2, 4000, 0.38], level: 0.76, trim: { pad: 0.5, bass: 0.6, lead: 1.11 }, orch: { low: 'tuba', answer: { voice: 'trumpets', octave: -12, vol: 1 }, harmony: [{ voice: 'malechoir', steps: 0, octave: -24, vol: 2.2, from: 1 }], stabs: { voice: 'trombones', pattern: 'x.....x...x.....', vol: 0.05 } } }),
    }),
  ];
}
