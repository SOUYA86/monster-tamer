import type { Track } from './Sound';
import type { ZoneSound } from './Instruments';
import { bars } from './Tune';

// Pieces that were written for the zones' music and then not used, kept as raw material for later
// arrangements (a zone's other variation, a boss fight, a title screen, a new zone). Only the old 神殿 rock
// piece ('rock') is in the game, as the boss fights' track (Sound.ts BOSS_PIECE); the rest are not heard
// anywhere. Each entry is a whole piece: the track (Sound.ts) and the band
// that played it (the zone's entry in ZONE_SOUNDS, Instruments.ts); to try one, put the track in TRACKS at
// the zone's place and the sound in ORCHESTRA_SOUNDS (Orchestra.ts, what the game plays now) at the same place (the
// level is tuned for that piece). The boss fights play this track with the orchestra, not with the band given here.
//
// Heard side by side on 2026-10-27 (the old/new BGM comparison page), these lost to the piece now in the game:
//  - 苔むす洞窟, 灼熱の坑道, 錆びた機関区, 雷鳴の高原: the original modal-minor pieces won. The new ones are
//    the jig, the boogie shuffle ("loose, not like the inside of a dungeon"), the major-key chip tune
//    ("too bright for the zone") and the march.
//  - 血染めの神殿, 沈んだ水底都市: the new baroque toccata and bossa nova won, so the old pieces are kept here.
//
// scripts/write-genres.mjs wrote the new ones, and its BLOCKS still hold them in a form it can render.

const N = null;

export interface AltTrack {
  zone: number; // the zone's place in TRACKS (0 = the first)
  name: string;
  genre: string;
  tag: string;
  track: Track;
  sound: ZoneSound;
}

export const ALT_TRACKS: AltTrack[] = [
  // 苔むす洞窟: 6/8拍子のジグ.
  // 2. Mossy caves: D dorian in 6/8. A jig: flute over a bodhran and an oom-pah bass, the marimba strumming off the beat.
  {
    zone: 1,
    name: '苔むす洞窟',
    genre: '6/8拍子のジグ',
    tag: 'jig',
    track: {
        tempo: 132,
        root: 50,
        scale: [0, 2, 3, 5, 7, 9, 10],
        progression: [0, 6, 0, 6, 3, 6, 0, 4],
        pad: { vol: 0.032, cutoff: 1600 },
        bass: { vol: 0.15, cutoff: 700, pattern: [0, N, N, N, N, N, 4, N, N, N, N, N] },
        arp: { vol: 0.05, octave: 0, pattern: [N, N, 2, N, 4, N, N, N, 2, N, 4, N] },
        lead: {
          vol: 0.06,
          vibrato: 7,
          motifs: [
            [4, 5, 4, 2, 4, 7],
            [5, 4, 2, 4, N, 0],
            [7, 5, 4, 5, 7, 9],
            [7, N, 4, 2, N, 0],
          ],
        },
        variation: {
          bridge: [3, 3, 6, 6, 2, 6, 4, 4],
          bass: [0, N, N, 0, N, N, 4, N, N, 4, N, N],
          arp: [0, N, 2, N, 4, N, 7, N, 4, N, 2, N],
          lead: [
            [9, 7, 5, 7, 9, 11],
            [9, N, 7, 5, 4, N],
            [11, 9, 7, 9, 11, 14],
            [9, 7, N, 4, N, N],
          ],
        },
        drums: { kick: 'x.....x.....', snare: '....x.....x.', hat: 'x.x.x.x.x.x.', vol: 0.7 },
        delay: { feedback: 0.3, mix: 0.25 },
        meter: { steps: 12, beat: 6 },
      },
    // 1 mossy caves: breathy flute, marimba drips, a woody bass, hand drums
    sound: { pad: 'strings', bass: 'pluckbass', arp: 'marimba', lead: 'flute', kit: 'hand', space: { seconds: 2.4, damp: 2200, mix: 0.4 }, ambience: 'drip', level: 1.7, trim: { pad: 1, bass: 1, arp: 1, lead: 1, drums: 1 }, width: 0.6 },
  },
  // 灼熱の坑道: ブギ・シャッフル.
  // 4. Scorching mines: E mixolydian, swung. A boogie shuffle: the walking bass, organ stabs and a growling guitar over an anvil backbeat.
  {
    zone: 3,
    name: '灼熱の坑道',
    genre: 'ブギ・シャッフル',
    tag: 'shuffle',
    track: {
        tempo: 112,
        root: 52,
        scale: [0, 2, 4, 5, 7, 9, 10],
        progression: [0, 0, 3, 0, 3, 3, 0, 4],
        pad: { vol: 0.02, cutoff: 1100 },
        bass: { vol: 0.1, cutoff: 900, pattern: [0, N, 0, N, 4, N, 5, N, 6, N, 5, N, 4, N, 2, N] },
        arp: { vol: 0.035, octave: 0, pattern: [N, N, N, N, 4, N, N, 2, N, N, N, N, 4, N, N, 7] },
        lead: {
          vol: 0.055,
          vibrato: 5,
          motifs: [
            [4, N, 5, 4, N, 2, N, 0],
            [N, N, 4, N, 5, N, 6, N],
            [7, N, N, 6, 5, N, 4, N],
            [2, N, 4, N, N, 2, 0, N],
          ],
        },
        variation: {
          bridge: [3, 3, 0, 0, 3, 3, 0, 4],
          bass: [0, N, N, N, N, N, N, N, 0, N, N, 0, N, N, 4, N],
          arp: [0, N, 2, N, 4, N, 2, N, 0, N, 2, N, 4, N, 7, N],
          lead: [
            [9, N, 7, N, 6, 5, N, 4],
            [N, N, 7, N, 9, N, 7, N],
            [11, N, N, 9, 7, N, N, 5],
            [4, N, N, 2, 0, N, N, N],
          ],
        },
        drums: { kick: 'x.......x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', vol: 0.85 },
        delay: { feedback: 0.3, mix: 0.25 },
        meter: { steps: 16, beat: 4, swing: 0.9 },
      },
    // 3 scorching mines: a boogie band -- an organ, a growling bass and guitar, electric-piano stabs -- on an anvil beat, crackling heat
    sound: { pad: 'organ', bass: 'sawbass', arp: 'epiano', lead: 'sawlead', kit: 'metal', space: { seconds: 1, damp: 3000, mix: 0.18 }, ambience: 'crackle', drive: 0.3, level: 0.4, trim: { pad: 1, bass: 0.45, arp: 1, lead: 1, drums: 1 }, width: 0.5 },
  },
  // 血染めの神殿: 歪んだロック(ギャロップ・ベースと重いバックビート).
  // 5. Blood temple: A harmonic minor. A galloping bass, saw arpeggios, a heavy backbeat.
  {
    zone: 4,
    name: '血染めの神殿',
    genre: '歪んだロック(ギャロップ・ベースと重いバックビート)',
    tag: 'rock',
    track: {
        tempo: 128,
        root: 57,
        scale: [0, 2, 3, 5, 7, 8, 11],
        progression: [0, 5, 4, 0, 0, 5, 6, 4],
        // The tune (melody): stabbing repeated notes, a run of sixteenths down from the high A, a climb through the diminished chord.
        melody: {
          theme: bars(16, '7:4 11:2 7:2 14:4 11:4 | 9:4 12:2 9:2 14:4 10:4 | 8:4 11:2 8:2 13:4 15:4 | 14:8 7:4 r:4 | 7:4 11:2 7:2 14:4 11:4 | 12:2 14:2 16:8 12:4 | 13:4 17:4 15:2 13:2 10:4 | 11:4 r:2 6:1 8:1 11:8'),
          bridge: bars(16, '| | 12:6 14:2 16:8 | 17:3 16:1 14:4 12:4 9:4 | 11:6 13:2 15:8 | 18:4 15:4 13:4 11:4 | 13:2 15:2 17:4 13:4 8:4 | 11:12 r:4'),
          last: bars(16, '14:4 18:2 14:2 16:4 14:4 | 12:4 16:2 12:2 14:4 10:4 | 8:4 11:2 8:2 13:4 15:4 | 14:8 7:4 r:4 | 7:4 11:2 7:2 14:4 11:4 | 12:2 14:2 16:8 12:4 | 13:4 17:4 15:2 13:2 10:4 | 11:4 r:2 6:1 8:1 11:8'),
        },
        pad: { vol: 0.026, cutoff: 1500 },
        bass: { vol: 0.11, cutoff: 1000, pattern: [0, N, N, N, 4, N, N, N, 5, N, N, N, 4, N, N, N] },
        arp: { vol: 0.032, octave: 0, pattern: [0, 7, N, N, 2, 9, N, N, 4, 11, N, N, 2, 9, N, N] },
        lead: {
          vol: 0.05,
          vibrato: 12,
          motifs: [
            [9, N, 9, N, 7, N, N, N],
            [9, N, 9, N, 8, N, 7, N],
            [11, N, N, N, 10, N, 9, N],
            [7, N, 8, N, 9, N, N, N],
          ],
        },
        variation: {
          bridge: [3, 3, 5, 5, 4, 4, 6, 4],
          bass: [3, N, N, N, 5, N, N, N, 4, N, N, N, 2, N, N, N],
          arp: [0, 7, N, N, 4, 11, N, N, 7, 14, N, N, 4, 11, N, N],
          lead: [
            [7, 8, 9, 10, 11, N, 9, N],
            [11, 10, 9, 8, 7, N, N, N],
            [7, 9, 8, 10, 9, 11, 10, N],
            [12, N, N, N, 11, N, N, N],
          ],
        },
        drums: { kick: 'x..xx..xx..xx.x.', snare: '....x.......x..x', hat: 'xxxxxxxxxxxxxxxx', vol: 1 },
        delay: { feedback: 0.3, mix: 0.25 },
      },
    // 4 blood temple: church organ, a plucked lute, a solo violin, a hard backbeat
    sound: { pad: 'organ', bass: 'sawbass', arp: 'pluck', lead: 'strings', kit: 'rock', space: { seconds: 3.8, damp: 3500, mix: 0.5 }, ambience: 'none', level: 0.9, trim: { pad: 1, bass: 1, arp: 1, lead: 1, drums: 1 }, width: 0.6 },
  },
  // 錆びた機関区: 長調のチップチューン.
  // 7. Machine works: G major. An upbeat chip tune: a bouncing octave bass, fast pulse arpeggios and a bright square-wave tune.
  {
    zone: 6,
    name: '錆びた機関区',
    genre: '長調のチップチューン',
    tag: 'chiptune',
    track: {
        tempo: 140,
        root: 55,
        scale: [0, 2, 4, 5, 7, 9, 11],
        progression: [0, 4, 5, 3, 0, 4, 3, 4],
        pad: { vol: 0.022, cutoff: 1000 },
        bass: { vol: 0.09, cutoff: 800, pattern: [0, N, 7, N, 0, N, 7, N, 0, N, 7, N, 0, N, 7, N] },
        arp: { vol: 0.028, octave: 0, pattern: [0, 2, 4, 7, 0, 2, 4, 7, 0, 2, 4, 7, 0, 2, 4, 7] },
        lead: {
          vol: 0.05,
          vibrato: 0,
          motifs: [
            [4, N, 7, N, 9, 7, N, 4],
            [5, N, 4, 2, N, 4, N, N],
            [7, N, 9, N, 11, 9, 7, N],
            [9, 7, N, 4, N, 2, N, 0],
          ],
        },
        variation: {
          bridge: [5, 3, 0, 4, 5, 3, 4, 4],
          bass: [0, N, 0, N, 4, N, 4, N, 5, N, 5, N, 4, N, 4, N],
          arp: [0, 4, 7, 4, 0, 4, 7, 4, 2, 4, 7, 4, 2, 4, 7, 4],
          lead: [
            [11, 9, 7, 9, 11, N, 14, N],
            [12, N, 11, 9, N, 7, N, N],
            [9, N, 7, 9, 11, N, 9, N],
            [7, N, 4, N, 7, N, N, N],
          ],
        },
        drums: { kick: 'x.......x.x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', vol: 0.9 },
        delay: { feedback: 0.25, mix: 0.2 },
      },
    // 6 machine works: chip-tune pulses, FM clangs, 8-bit drums, steam, a small hard room
    sound: { pad: 'pulse50', bass: 'squarebass', arp: 'pulse12', lead: 'pulse25', kit: 'chip', space: { seconds: 0.5, damp: 5000, mix: 0.16 }, ambience: 'steam', drive: 0.25, level: 0.39, trim: { pad: 1, bass: 0.45, arp: 1, lead: 1, drums: 1 }, width: 0.3 },
  },
  // 沈んだ水底都市: 水中のただよう曲(広い旋律とエレピ).
  // 8. Drowned city: F lydian. Slow, wide and wet: sine arpeggios in a long echo, a deep drone.
  {
    zone: 7,
    name: '沈んだ水底都市',
    genre: '水中のただよう曲(広い旋律とエレピ)',
    tag: 'drifting',
    track: {
        tempo: 108,
        root: 53,
        scale: [0, 2, 4, 6, 7, 9, 11],
        progression: [0, 4, 1, 5, 0, 4, 2, 1],
        pad: { vol: 0.05, cutoff: 2400 },
        bass: { vol: 0.13, cutoff: 500, pattern: [0, N, N, N, N, N, N, N, 0, N, N, N, 4, N, N, N] },
        arp: { vol: 0.06, octave: 12, pattern: [0, 2, 4, 7, 4, 2, 0, N, 2, 4, 7, 9, 7, 4, 2, N] },
        lead: {
          vol: 0.05,
          vibrato: 5,
          motifs: [
            [4, N, N, 6, 7, N, N, N],
            [N, 9, N, 7, 6, N, 4, N],
            [7, N, 9, N, 11, N, 9, 7],
            [N, 6, N, 4, N, 2, N, N],
          ],
        },
        variation: {
          bridge: [4, 4, 5, 5, 1, 1, 2, 0],
          bass: [0, N, N, N, 0, N, N, 4, N, N, 0, N, N, N, 7, N],
          arp: [4, 7, 9, 11, 9, 7, 4, 2, 4, 7, 9, 7, 4, 2, 0, 2],
          lead: [
            [11, N, 9, N, 7, N, 6, N],
            [N, 9, 11, N, 12, N, 11, 9],
            [7, N, 6, N, 4, N, N, 2],
            [N, 11, N, 9, N, 7, N, N],
          ],
        },
        drums: { kick: 'x.......x.......', snare: '................', hat: '..x..x..x..x..x.', vol: 0.55 },
        delay: { feedback: 0.58, mix: 0.5 },
        drone: 0.04,
      },
    // 7 drowned city: electric-piano chords and glass bubbles heard through water
    sound: { pad: 'epiano', bass: 'sub', arp: 'glass', lead: 'sine', kit: 'soft', space: { seconds: 4, damp: 1600, mix: 0.6 }, ambience: 'bubbles', lowpass: 2400, level: 1, trim: { pad: 1, bass: 1, arp: 1, lead: 1, drums: 1 }, width: 0.8 },
  },
  // 雷鳴の高原: ブラスバンドの行進曲.
  // 11. Storm plateau: G mixolydian. A brass-band march: oom-pah bass and strings, the choir singing a fanfare over snare and taiko.
  {
    zone: 10,
    name: '雷鳴の高原',
    genre: 'ブラスバンドの行進曲',
    tag: 'march',
    track: {
        tempo: 126,
        root: 55,
        scale: [0, 2, 4, 5, 7, 9, 10],
        progression: [0, 6, 3, 0, 5, 6, 3, 0],
        pad: { vol: 0.025, cutoff: 1400 },
        bass: { vol: 0.12, cutoff: 1100, pattern: [0, N, N, N, N, N, N, N, 4, N, N, N, N, N, N, N] },
        arp: { vol: 0.03, octave: 0, pattern: [N, N, N, N, 2, N, 4, N, N, N, N, N, 2, N, 4, N] },
        lead: {
          vol: 0.06,
          vibrato: 5,
          motifs: [
            [0, N, N, 4, 7, N, N, N],
            [9, N, 7, N, 5, N, 4, N],
            [7, N, N, 9, 11, N, N, N],
            [9, N, 7, N, 4, N, 0, N],
          ],
        },
        variation: {
          bridge: [5, 5, 3, 3, 6, 6, 4, 4],
          bass: [0, N, N, N, 4, N, N, N, 5, N, N, N, 4, N, N, N],
          arp: [0, 2, 4, 2, 0, 2, 4, 2, 0, 2, 4, 2, 0, 2, 4, 7],
          lead: [
            [11, N, N, 9, 7, N, 9, N],
            [11, N, 9, N, 7, N, N, N],
            [7, N, 9, N, 11, N, 14, N],
            [14, N, N, 11, 9, N, 7, N],
          ],
        },
        drums: { kick: 'x.......x.......', snare: '....x..x....x.xx', hat: '................', vol: 0.8 },
        delay: { feedback: 0.3, mix: 0.25 },
      },
    // 10 storm plateau: brass chords, a choir on the lead, galloping taiko, rolling thunder
    sound: { pad: 'brass', bass: 'fmbass', arp: 'pluck', lead: 'choir', vowel: 'ah', kit: 'taiko', space: { seconds: 2.2, damp: 4500, mix: 0.35 }, ambience: 'thunder', drive: 0.12, level: 0.6, trim: { pad: 1, bass: 0.35, arp: 1, lead: 1, drums: 1 }, width: 0.7 },
  },
];
