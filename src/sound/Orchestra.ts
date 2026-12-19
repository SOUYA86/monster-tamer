import type { Kit, Voice, ZoneSound } from './Instruments';

// The BGM as an orchestra plays it: the notes of each track (Sound.ts) stay as they were, and who plays them and
// what is added round them is here. Still synthesized on the spot (no samples). A section of players is a few
// oscillators on the spectrum of the real instrument (SPECTRA, one PeriodicWave, far cheaper and closer than filtered
// saws), a little apart in pitch and not quite together, each with its own vibrato (Synth.section). Strings then go
// through a body and an ensemble on their own bus, and the whole hall has one room with early reflections.
//
// The form of a track (Sound.ts buildForm) now breathes as well: the intro is the strings and one wind, the horns come
// in halfway, the theme is the tutti, the bridge drops back, and the last section adds the crown on top. A harp run
// and a cymbal swell lead into each big entry, and timpani roll into the seams. See Sound.ts orchestrate.

// Amplitudes of the harmonics, drawn a little larger than life so that one instrument cannot be taken for another:
// the string's saw-like slope with its bumps, the horn's few low partials, the trumpet's peak on the third and its
// long bright tail, the oboe's thin bottom and crowded middle, the clarinet's hollow (no even harmonics at all), the
// flute nearly a sine.
export const SPECTRA = {
  violin: [1, 0.72, 0.56, 0.42, 0.46, 0.3, 0.26, 0.2, 0.18, 0.13, 0.11, 0.09, 0.07, 0.05, 0.04, 0.03],
  viola: [1, 0.8, 0.5, 0.46, 0.3, 0.22, 0.2, 0.13, 0.1, 0.07, 0.05, 0.03],
  cello: [1, 0.86, 0.66, 0.42, 0.34, 0.26, 0.17, 0.13, 0.08, 0.05, 0.03],
  horn: [1, 0.46, 0.18, 0.06, 0.02],
  trumpet: [0.5, 0.8, 1, 0.95, 0.85, 0.72, 0.58, 0.46, 0.35, 0.26, 0.19, 0.13, 0.09, 0.06, 0.04],
  trombone: [0.75, 1, 0.9, 0.72, 0.55, 0.4, 0.28, 0.18, 0.1, 0.05],
  tuba: [1, 0.5, 0.24, 0.1, 0.04, 0.02],
  flute: [1, 0.16, 0.05, 0.015],
  piccolo: [1, 0.07, 0.02],
  oboe: [0.25, 0.5, 0.9, 1, 0.85, 0.7, 0.58, 0.46, 0.36, 0.26, 0.18, 0.12, 0.08],
  clarinet: [1, 0, 0.8, 0, 0.55, 0, 0.34, 0, 0.18, 0, 0.09, 0, 0.04],
  bassoon: [0.4, 1, 0.85, 0.66, 0.5, 0.36, 0.24, 0.14, 0.07],
  // the mizmar's reed, loud all the way up; the oud's plucked gut string
  mizmar: [0.45, 0.75, 1, 1, 0.95, 0.88, 0.8, 0.7, 0.6, 0.5, 0.42, 0.34, 0.26, 0.2, 0.14, 0.1],
  oud: [1, 0.7, 0.55, 0.3, 0.32, 0.18, 0.12, 0.08, 0.05],
};

export interface SectionDef {
  wave: keyof typeof SPECTRA;
  // Each player's detune in cents, and how far (seconds) they may fall behind the beat.
  players: number[];
  spread: number;
  // The bow or breath: the attack of a note, and of a held chord; then the level it settles to and the release.
  attack: number;
  padAttack: number;
  sustain: number;
  release: number;
  // A low-pass as a multiple of the note, with a ceiling in Hz, and how fast it opens on the attack (brass).
  bright: number;
  ceiling: number;
  swell?: number;
  // Brass: the low-pass flies open past its level on the attack (the blare, this many times) and settles back.
  blare?: number;
  // Cents; the depth a held note reaches.
  vibrato: number;
  // Where it sits on the stage (-1 left .. 1 right): violins left, cellos right, trumpets and trombones back right.
  seat: number;
  // A fast tremolo of the bow (Hz), and the scrape or breath at the start of a note (share of its volume).
  tremolo?: number;
  chiff?: { share: number; at: number; q: number };
  // Air heard all through the note (a flute), as a share of its volume, around this multiple of the note.
  breath?: { share: number; at: number };
  // The note starts this many cents flat and slides up (a lip or a finger finding it); not on a held chord.
  scoop?: number;
  // An ornament: the note is struck from this many semitones above, for a moment (the mizmar's grace notes).
  grace?: number;
  // The resonances of the body, fixed in Hz whatever the note is (what the ear knows an instrument by): Hz, dB, Q.
  // And a high-pass that thins the bottom (the oboe's reed, the mute).
  formants?: Array<[number, number, number]>;
  highpass?: number;
}

const STRING_CHIFF = { share: 0.2, at: 3.2, q: 1.2 };
const WIND_CHIFF = { share: 0.1, at: 2.6, q: 2 };

// Each instrument is pushed toward its own corner, so that a listener who does not know them can still tell one from
// another: the flute pure and airy with a wide vibrato, the oboe nasal and reedy, the clarinet hollow and dark with no
// vibrato, the trumpet bright and blaring, the horn round and soft, the trombone broad and sliding, the muted trumpet a
// thin buzz, the solo violin one player who slides into the note with a wide vibrato, the violins a lush section.
export const SECTIONS: Partial<Record<Voice, SectionDef>> = {
  violins: { wave: 'violin', players: [-9, -4, 1, 5, 9], spread: 0.026, attack: 0.08, padAttack: 0.22, sustain: 0.92, release: 0.5, bright: 7, ceiling: 5200, vibrato: 11, seat: -0.34, chiff: STRING_CHIFF, scoop: 12 },
  violas: { wave: 'viola', players: [-6, 0, 6], spread: 0.022, attack: 0.05, padAttack: 0.22, sustain: 0.92, release: 0.42, bright: 7, ceiling: 4600, vibrato: 8, seat: 0.08, chiff: STRING_CHIFF },
  celli: { wave: 'cello', players: [-5, 1, 6], spread: 0.018, attack: 0.04, padAttack: 0.2, sustain: 0.92, release: 0.3, bright: 9, ceiling: 3400, vibrato: 7, seat: 0.3 },
  basses: { wave: 'cello', players: [-4, 4], spread: 0.018, attack: 0.03, padAttack: 0.2, sustain: 0.9, release: 0.22, bright: 8, ceiling: 1500, vibrato: 0, seat: 0.38 },
  solovn: { wave: 'violin', players: [0], spread: 0, attack: 0.05, padAttack: 0.15, sustain: 0.95, release: 0.22, bright: 14, ceiling: 10000, vibrato: 26, seat: -0.14, chiff: { share: 0.4, at: 3.6, q: 1.4 }, scoop: 60, highpass: 260, formants: [[2600, 9, 1.2], [4300, 6, 2]] },
  tremolo: { wave: 'viola', players: [-6, 0, 6], spread: 0.02, attack: 0.05, padAttack: 0.25, sustain: 0.9, release: 0.36, bright: 7, ceiling: 3000, vibrato: 0, seat: 0, tremolo: 11.5 },
  horns: { wave: 'horn', players: [-4, 3], spread: 0.024, attack: 0.09, padAttack: 0.25, sustain: 0.88, release: 0.3, bright: 4, ceiling: 1300, swell: 0.16, vibrato: 0, seat: -0.24, scoop: 20, formants: [[360, 4, 1.4]] },
  trumpets: { wave: 'trumpet', players: [-3, 3], spread: 0.01, attack: 0.014, padAttack: 0.12, sustain: 0.82, release: 0.1, bright: 14, ceiling: 10000, blare: 1.7, vibrato: 5, seat: 0.22, chiff: WIND_CHIFF, scoop: 35, formants: [[1300, 6, 1.4], [2700, 5, 1.6]] },
  trombones: { wave: 'trombone', players: [-4, 0, 4], spread: 0.016, attack: 0.035, padAttack: 0.14, sustain: 0.84, release: 0.15, bright: 10, ceiling: 4500, blare: 1.8, vibrato: 0, seat: 0.36, chiff: WIND_CHIFF, scoop: 70, formants: [[650, 5, 1]] },
  tuba: { wave: 'tuba', players: [-2, 2], spread: 0.012, attack: 0.04, padAttack: 0.14, sustain: 0.88, release: 0.15, bright: 5, ceiling: 800, swell: 0.08, vibrato: 0, seat: 0.42 },
  mutedtp: { wave: 'trumpet', players: [0], spread: 0, attack: 0.012, padAttack: 0.1, sustain: 0.8, release: 0.08, bright: 14, ceiling: 8000, vibrato: 4, seat: 0.18, scoop: 25, highpass: 1000, formants: [[1800, 15, 5], [3900, 9, 4]] },
  orchflute: { wave: 'flute', players: [0], spread: 0, attack: 0.07, padAttack: 0.14, sustain: 0.92, release: 0.16, bright: 5, ceiling: 6000, vibrato: 16, seat: -0.06, chiff: { share: 0.4, at: 2.4, q: 2 }, breath: { share: 0.14, at: 3 } },
  piccolo: { wave: 'piccolo', players: [0], spread: 0, attack: 0.02, padAttack: 0.1, sustain: 0.92, release: 0.06, bright: 4, ceiling: 10000, vibrato: 0, seat: 0.04, chiff: { share: 0.24, at: 1.4, q: 4 }, highpass: 700 },
  oboe: { wave: 'oboe', players: [0], spread: 0, attack: 0.025, padAttack: 0.14, sustain: 0.92, release: 0.08, bright: 16, ceiling: 8000, vibrato: 9, seat: 0.04, chiff: WIND_CHIFF, highpass: 420, formants: [[1150, 10, 2.6], [2900, 7, 2.6]] },
  clarinet: { wave: 'clarinet', players: [0], spread: 0, attack: 0.04, padAttack: 0.14, sustain: 0.95, release: 0.12, bright: 7, ceiling: 3200, vibrato: 0, seat: 0.1, formants: [[320, 3, 1.5]] },
  mizmar: { wave: 'mizmar', players: [-6, 6], spread: 0.006, attack: 0.015, padAttack: 0.1, sustain: 0.95, release: 0.06, bright: 18, ceiling: 11000, vibrato: 22, seat: 0, chiff: WIND_CHIFF, grace: 2, highpass: 600, formants: [[1500, 10, 2.5], [3200, 8, 3]] },
  ney: { wave: 'flute', players: [0], spread: 0, attack: 0.09, padAttack: 0.16, sustain: 0.9, release: 0.2, bright: 4, ceiling: 5000, vibrato: 22, seat: 0, chiff: { share: 0.5, at: 2, q: 1.5 }, breath: { share: 0.32, at: 2 }, scoop: 40 },
  bassoon: { wave: 'bassoon', players: [0], spread: 0, attack: 0.03, padAttack: 0.14, sustain: 0.9, release: 0.1, bright: 8, ceiling: 2400, vibrato: 6, seat: 0.16, highpass: 200, formants: [[460, 11, 4], [1150, 7, 4]] },
};

// What goes through the strings' body and ensemble (Synth.ensemble); not the solo violin, which it would make a section.
export const STRING_VOICES = new Set<Voice>(['violins', 'violas', 'celli', 'basses', 'tremolo', 'spiccato', 'pizz']);

export interface Orchestration {
  // Above the chord in the full sections: the chord an octave up, in this voice.
  upper?: Voice;
  // Under the chord: the root held low.
  low?: Voice;
  // A slow inner line that moves between the notes of the chord.
  horns?: Voice;
  // The octave the tune is played in (the glockenspiel an octave up, the clarinet one down).
  leadOctave?: number;
  // Who takes the second phrase of the tune in the theme and the last section (octaves from the track's tune; the
  // volume evens out how loud the two instruments are), and who plays it once more on top in the last section.
  answer?: { voice: Voice; octave: number; vol: number };
  crown?: { voice: Voice; octave: number; vol: number };
  // Lines that move with the tune, from the section of weight `from` on: `steps` scale steps from it (-2 a third
  // under, -4 a fifth under, 2 a third over), `octave` semitones from the track's tune. Several make chords of it.
  harmony?: Array<{ voice: Voice; steps: number; octave: number; vol: number; from: 1 | 2 | 3 }>;
  // The Super Famicom take's second tune (set by sfcZone from the first line in harmony): who plays it, how loud.
  counter?: { voice: Voice; vol: number };
  // The tune into the track's echo (a cave, the deep).
  echo?: boolean;
  // The tune may rub against the chord in the octaves near it (the void and the ossuary, where the fear is in the
  // grating, and the tomb, whose scale is all semitones).
  rub?: boolean;
  // Short chords on these steps of the bar, in the full sections.
  stabs?: { voice: Voice; pattern: string; vol: number };
  // The run up into a big entry.
  run?: Voice;
}

interface Row {
  pad: Voice;
  bass: Voice;
  arp: Voice;
  lead: Voice;
  ambience: ZoneSound['ambience'];
  hall: [number, number, number];
  level: number;
  orch: Orchestration;
  kit?: Kit;
  vowel?: 'ah' | 'oo';
  lowpass?: number;
  trim?: Partial<ZoneSound['trim']>;
}

export function zone(r: Row): ZoneSound {
  const { hall, orch, kit = 'orch', trim, ...rest } = r;
  return {
    ...rest,
    kit,
    space: { seconds: hall[0], damp: hall[1], mix: hall[2] },
    trim: { pad: 1, bass: 1, arp: 1, lead: 1, drums: 1, ...trim },
    width: 1,
    orch,
  };
}

const STAB = 0.05;

// One per zone, in the order of ZONE_SOUNDS. One instrument carries each zone's tune, so that it is plainly heard,
// with others moving under it in harmony as the form builds; and each zone has the sounds of its place.
export const ORCHESTRA_SOUNDS: ZoneSound[] = [
  // 0 old stone rooms: the violins over hushed strings, a second violin line a third under, a celesta; water dripping
  // and a slow toll
  zone({ pad: 'violas', bass: 'basses', arp: 'celesta', lead: 'violins', ambience: ['toll', 'drip'], hall: [3.4, 4200, 0.34], level: 1.01, trim: { lead: 2.2 }, orch: { upper: 'violins', low: 'celli', horns: 'horns', harmony: [{ voice: 'violins', steps: -2, octave: 0, vol: 0.55, from: 2 }], crown: { voice: 'orchflute', octave: 12, vol: 0.4 }, run: 'harp' } }),
  // 1 mossy caves: a flute, echoing down the cave, and a second flute under it at the end; a harp, pizzicato basses
  zone({ pad: 'violas', bass: 'pizz', arp: 'harp', lead: 'orchflute', ambience: 'drip', hall: [2.6, 4000, 0.3], trim: { lead: 1.03 }, level: 1.29, orch: { upper: 'violins', low: 'celli', horns: 'horns', echo: true, harmony: [{ voice: 'orchflute', steps: -2, octave: 0, vol: 0.6, from: 3 }], run: 'harp' } }),
  // 2 frozen caverns: a glockenspiel with a celesta in thirds under it, high strings; chimes and the ice cracking
  zone({ pad: 'violins', bass: 'basses', arp: 'celesta', lead: 'glock', ambience: ['chimes', 'ice'], hall: [4, 6500, 0.4], level: 0.831, trim: { lead: 12.1 }, orch: { upper: 'violins', low: 'celli', horns: 'horns', leadOctave: 12, harmony: [{ voice: 'celesta', steps: -2, octave: 12, vol: 0.6, from: 2 }], run: 'harp' } }),
  // 3 scorching mines: two trumpets in thirds over trombone chords and driving low strings; fire, and pickaxes down the
  // tunnel
  zone({ pad: 'trombones', bass: 'spiccato', arp: 'spiccato', lead: 'trumpets', ambience: ['crackle', 'pickaxe'], hall: [2.2, 3800, 0.24], level: 1.84, trim: { bass: 0.45, lead: 1.05 }, orch: { low: 'tuba', horns: 'horns', harmony: [{ voice: 'trumpets', steps: -2, octave: 0, vol: 0.6, from: 2 }], stabs: { voice: 'trombones', pattern: 'x.....x.........', vol: STAB } } }),
  // 4 blood temple: a pipe organ in a stone church -- the chords, the pedal, the organ taking the tune's chords at the
  // end -- an oboe on the tune, a harpsichord; the bell
  zone({ pad: 'pipeorgan', bass: 'pipeorgan', arp: 'pluck', lead: 'oboe', ambience: 'toll', hall: [5.5, 3400, 0.46], level: 1.51, trim: { pad: 1.4, bass: 1.5, lead: 1.44 }, orch: { low: 'pipeorgan', harmony: [{ voice: 'pipeorgan', steps: -2, octave: 0, vol: 0.8, from: 3 }, { voice: 'pipeorgan', steps: -4, octave: 0, vol: 0.8, from: 3 }] } }),
  // 5 the void: a clarinet echoing into the dark with another a sixth under it, a tremolo in the low strings; wind and a
  // slow heartbeat
  zone({ pad: 'tremolo', bass: 'spiccato', arp: 'celesta', lead: 'clarinet', ambience: ['wind', 'heartbeat'], hall: [4.5, 2400, 0.4], level: 1.07, trim: { bass: 0.4, lead: 1.01 }, orch: { low: 'basses', horns: 'horns', echo: true, rub: true, harmony: [{ voice: 'clarinet', steps: -5, octave: 0, vol: 0.5, from: 2 }], crown: { voice: 'violins', octave: 12, vol: 0.4 } } }),
  // 6 machine works: a distorted electric guitar on the tune (two in harmony at the end), palm-muted power chords, the
  // anvil kit; steam, presses and gears
  zone({ pad: 'horns', bass: 'spiccato', arp: 'chug', lead: 'guitar', ambience: ['steam', 'machine'], hall: [1.8, 4600, 0.22], kit: 'metal', level: 1.44, trim: { bass: 0.45, arp: 0.6, lead: 0.674 }, orch: { low: 'bassoon', harmony: [{ voice: 'guitar', steps: -2, octave: 0, vol: 0.7, from: 3 }], stabs: { voice: 'trombones', pattern: 'x.......x.......', vol: STAB * 0.8 } } }),
  // 7 drowned city: the bossa nova on a clarinet, a flute a third over it at the end, strings and a harp, heard through
  // water; bubbles and sonar
  zone({ pad: 'violins', bass: 'pizz', arp: 'harp', lead: 'clarinet', ambience: ['bubbles', 'sonar'], hall: [3.6, 2600, 0.42], lowpass: 3800, kit: 'soft', level: 0.874, trim: { lead: 1.68 }, orch: { upper: 'violas', low: 'celli', horns: 'horns', leadOctave: -12, harmony: [{ voice: 'orchflute', steps: 2, octave: 0, vol: 0.5, from: 3 }], run: 'harp' } }),
  // 8 ossuary: a danse macabre in 3/4 on the xylophone, two in thirds, short strokes of the strings and pizzicato;
  // bones clicking and rattling
  zone({ pad: 'violas', bass: 'pizz', arp: 'spiccato', lead: 'xylo', ambience: ['bones', 'rattle'], hall: [2.8, 3400, 0.3], trim: { lead: 3.85 }, level: 1.96, orch: { low: 'bassoon', horns: 'horns', rub: true, harmony: [{ voice: 'xylo', steps: -2, octave: 0, vol: 0.6, from: 2 }], crown: { voice: 'piccolo', octave: 12, vol: 0.28 } } }),
  // 9 starlit hall: the violins sing, in two parts, a harp, a glockenspiel on top; stars glinting and falling
  zone({ pad: 'violas', bass: 'basses', arp: 'harp', lead: 'violins', ambience: ['chimes', 'twinkle'], hall: [4.2, 7000, 0.4], level: 0.821, trim: { lead: 2.53 }, orch: { upper: 'violins', low: 'celli', horns: 'horns', harmony: [{ voice: 'violins', steps: -2, octave: 0, vol: 0.55, from: 2 }], crown: { voice: 'glock', octave: 12, vol: 0.4 }, run: 'harp' } }),
  // 10 storm plateau: the choir in two parts with the horns answering, horn chords, timpani galloping; thunder and rain
  zone({ pad: 'horns', bass: 'basses', arp: 'spiccato', lead: 'choir', vowel: 'ah', ambience: ['thunder', 'rain'], hall: [3, 4600, 0.32], level: 1, trim: { bass: 0.4, lead: 1.25 }, orch: { upper: 'violins', low: 'tuba', answer: { voice: 'horns', octave: -12, vol: 0.82 }, harmony: [{ voice: 'choir', steps: -2, octave: 0, vol: 0.5, from: 2 }], crown: { voice: 'trumpets', octave: 0, vol: 0.4 }, stabs: { voice: 'trombones', pattern: 'x.......x.......', vol: STAB } } }),
  // 11 golden tomb: an Arab orchestra -- the mizmar (a shrill double reed) on the tune and the oud answering, a qanun,
  // the strings in unison, the darbuka, a ney (a reed flute) on top at the end; desert wind and finger cymbals
  zone({ pad: 'violas', bass: 'pizz', arp: 'qanun', lead: 'mizmar', ambience: ['wind', 'zills'], hall: [2.4, 4200, 0.28], kit: 'hand', level: 1.77, trim: { lead: 1.25 }, orch: { low: 'celli', rub: true, answer: { voice: 'oud', octave: 0, vol: 2.6 }, crown: { voice: 'ney', octave: 12, vol: 0.35 }, run: 'qanun' } }),
  // 12 ash fortress: a lament, slow -- sopranos over hushed strings (no violins in their register), two parts at the end,
  // a harp; embers and wind
  zone({ pad: 'violas', bass: 'celli', arp: 'harp', lead: 'soprano', ambience: ['embers', 'wind'], hall: [4.5, 3000, 0.42], level: 1.09, trim: { lead: 2.2 }, orch: { low: 'basses', horns: 'horns', harmony: [{ voice: 'soprano', steps: -2, octave: 0, vol: 0.55, from: 3 }], run: 'harp' } }),
  // 13 the throne: the violins on the tune with the men of the choir two octaves under them, the whole choir and
  // orchestra, in the largest hall; the bell
  zone({ pad: 'choir', vowel: 'ah', bass: 'basses', arp: 'spiccato', lead: 'violins', ambience: 'toll', hall: [4.6, 4000, 0.4], level: 0.526, trim: { pad: 0.5, bass: 0.35, lead: 1.11 }, orch: { low: 'tuba', harmony: [{ voice: 'malechoir', steps: 0, octave: -24, vol: 2.2, from: 1 }, { voice: 'violins', steps: -2, octave: 0, vol: 0.5, from: 3 }], crown: { voice: 'piccolo', octave: 12, vol: 0.3 }, stabs: { voice: 'trombones', pattern: 'x.....x...x.....', vol: STAB }, run: 'harp' } }),
  // 14 misty aqueduct: the barcarolle on the cellos, echoing down the tunnel, violas a third over them at the end and a
  // solo violin above; a harp rocking, pizzicato basses, soft drums; water dripping and a draught
  zone({ pad: 'violas', bass: 'pizz', arp: 'harp', lead: 'celli', ambience: ['drip', 'wind'], hall: [3.8, 3000, 0.4], kit: 'soft', level: 1.1, trim: { lead: 1.5 }, orch: { upper: 'violins', low: 'basses', horns: 'horns', leadOctave: -12, echo: true, harmony: [{ voice: 'violas', steps: 2, octave: -12, vol: 0.5, from: 3 }], crown: { voice: 'solovn', octave: 12, vol: 0.35 }, run: 'harp' } }),
];

// The boss fights: the full orchestra and the choir, the strings on the tune and the trumpets answering, with the
// trombones making chords under it and the men of the choir doubling it two octaves below.
export const BOSS_ORCHESTRA: ZoneSound = zone({
  pad: 'choir',
  vowel: 'ah',
  bass: 'spiccato',
  arp: 'spiccato',
  lead: 'violins',
  ambience: 'none',
  hall: [3.2, 4200, 0.3],
  level: 1.25,
  trim: { pad: 0.5, bass: 0.35, lead: 1.14 },
  orch: {
    upper: 'horns',
    low: 'tuba',
    answer: { voice: 'trumpets', octave: 0, vol: 1.1 },
    harmony: [
      { voice: 'trombones', steps: -2, octave: -12, vol: 0.55, from: 2 },
      { voice: 'trombones', steps: -4, octave: -12, vol: 0.55, from: 2 },
      { voice: 'malechoir', steps: 0, octave: -24, vol: 2.2, from: 2 },
    ],
    crown: { voice: 'piccolo', octave: 12, vol: 0.3 },
    stabs: { voice: 'trombones', pattern: 'x..x..x.........', vol: STAB },
  },
});
