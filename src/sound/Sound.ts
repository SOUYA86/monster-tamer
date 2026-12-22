import type { GameEvent } from './GameEvent';
import { THEMES, themeForFloor } from './Theme';
import { Synth, type Ambience, type NoteOpts, type Perc, type Voice, type ZoneSound } from './Instruments';
import { SfcSynth, sfcEchoImpulse, type SfcPart } from './Sfc';
import { SFC_PARTS_MEASURED } from './SfcBalance';
import { BOSS_ORCHESTRA, ORCHESTRA_SOUNDS, STRING_VOICES, type Orchestration } from './Orchestra';
import { ALT_TRACKS } from './TracksAlt';
import { NEW_TRACKS } from './TracksNew';
import { bars, REST } from './Tune';
import { Sfx } from './Sfx';

// One track per zone (see Theme.ts, fifteen of them, by zone id), each harsher than the last: the tempo
// climbs, the key darkens (minor -> dorian -> phrygian -> harmonic minor ->
// locrian) and the drums fill in, from a single soft kick up to a driving 16th-note
// beat. Each zone also has its own band (Instruments.ts): bells, a choir, a lute, brass,
// chip-tune pulses..., its own drum kit, room and ambience. All synthesized, like the
// SFX (no audio files).
//
// A track is a chord progression (one chord per bar, as scale degrees) played
// by four layers -- pad, bass, arpeggio, lead -- plus a drum pattern. Every
// layer is written as scale-degree offsets from the current chord's root, so
// whatever the pattern plays always fits the harmony. null / '.' = rest.
//
// The track is not one phrase on repeat: it plays a 32-bar form of four 8-bar
// sections (see buildForm) -- a stripped intro that builds, the main theme with
// everything in, a bridge on different chords with its own bass/arpeggio/lead
// and a half-time beat, then the theme again with the bridge's material mixed
// in -- with drum fills and a cymbal at each seam, before looping.
type Pattern = (number | null)[];

export interface Track {
  tempo: number;
  root: number; // MIDI note of the tonic; bass sits two octaves below
  scale: number[]; // 7 semitone offsets from the tonic
  progression: number[]; // chord root as a scale degree, one per bar (8 bars)
  // The second set of material, used by the bridge and the last section.
  variation: { bridge: number[]; bass: Pattern; arp: Pattern; lead: Pattern[] };
  // What plays each layer (the instrument, the room, the drum kit) is in Instruments.ts, by track index.
  pad: { vol: number; cutoff: number };
  bass: { vol: number; cutoff: number; pattern: Pattern }; // 16 steps
  arp: { vol: number; octave: number; pattern: Pattern }; // 16 steps
  lead: { vol: number; vibrato: number; motifs: Pattern[] }; // 8 eighths per bar
  drums: { kick: string; snare: string; hat: string; vol: number }; // 16 steps
  delay: { feedback: number; mix: number };
  drone?: number; // sub-bass drone volume
  // How the bar is counted. Without it a bar is 4/4: 16 sixteenth steps, a beat every 4, the lead in 8 eighth
  // slots. `steps` 12 makes a 3/4 waltz (beat 4) or a 6/8 jig (beat 6): every pattern of that track is 12 long and
  // the lead has 6 slots. `swing` (0..1) pushes the off-beat eighths late, 1 being a full triplet shuffle.
  // `half` is the step of the snare in the bridge's half-time beat (default: the middle of the bar).
  meter?: { steps: number; beat: number; swing?: number; half?: number };
  // A tune written out bar by bar instead of four motifs: the theme's eight bars, the bridge's (its first two are not
  // played: the bridge's tune comes in at its third bar) and the last section's (the theme's again if left out), and
  // if given a tune for the intro too. The degrees here are from the tonic, not from the bar's chord, so the tune does
  // not move with the chords. A bar is written in eighths (half as many slots as the bar has steps) or in sixteenths
  // (one slot a step); a note holds until the next one, or until a REST, which ends it; a degree with .5 is the note a
  // semitone above that degree (a note outside the scale: the leading tone, a chromatic passing note).
  melody?: { theme: Pattern[]; bridge: Pattern[]; last?: Pattern[]; intro?: Pattern[] };
  // Percussion besides the kit's kick, snare and hat, for the pieces whose rhythm is the point: each line one
  // instrument and its strokes ('x' a stroke, 'X' an accent, 'o' a ghost note, '.' none). A pattern is `bars` bars
  // long (1 if left out) and may count the bar in its own way: 18 strokes to a 12-step bar are triplets against the
  // rest (a bolero's side drum), 12 to a 16-step bar three against four. `in`: the sections of the form it plays in
  // (i the intro, t the theme, b the bridge, l the last; all four if left out).
  perc?: PercLine[];
  // The low line of the Super Famicom take strikes where the written bass does, not on every beat and with the tune.
  groove?: boolean;
}

export interface PercLine {
  voice: Perc;
  pattern: string;
  bars?: number;
  vol?: number;
  in?: string;
}
const PERC_VOL = 0.085;
const PERC_STROKE: Record<string, number> = { x: 1, X: 1.5, o: 0.4 };

type DrumMode = 'light' | 'full' | 'half';
type Bank = 0 | 1 | 2 | 3;

interface Section {
  chords: number[]; // 8 bars
  alt: boolean; // use the variation's bass / arpeggio patterns
  arpFrom: number; // first bar (of 8) the arpeggio plays
  leadBank: Bank | null; // 0 = the theme's motifs, 1 = the bridge's, 2 = a mix, 3 = the intro's tune; null = no lead
  leadFrom: number;
  drums: DrumMode;
  fill: boolean; // a drum fill into the next section
  weight: 0 | 1 | 2 | 3; // how much of the orchestra plays: the intro, the bridge, the theme, the last section
}

const BARS_PER_SECTION = 8;

function buildForm(t: Track): Section[] {
  return [
    { chords: t.progression, alt: false, arpFrom: 4, leadBank: t.melody?.intro ? 3 : null, leadFrom: 0, drums: 'light', fill: false, weight: 0 },
    { chords: t.progression, alt: false, arpFrom: 0, leadBank: 0, leadFrom: 0, drums: 'full', fill: true, weight: 2 },
    { chords: t.variation.bridge, alt: true, arpFrom: 0, leadBank: 1, leadFrom: 2, drums: 'half', fill: false, weight: 1 },
    { chords: t.progression, alt: true, arpFrom: 0, leadBank: 2, leadFrom: 0, drums: 'full', fill: true, weight: 3 },
  ];
}

// The lead's motif for a bar: a bank of four, taken in order and then shifted by
// one in the section's second half so the same four bars don't simply repeat.
function leadMotif(t: Track, bank: Bank, bar: number): Pattern {
  if (t.melody) {
    // (the same chords as buildForm gives the section with this bank)
    const line = bank === 0 ? t.melody.theme : bank === 1 ? t.melody.bridge : bank === 3 ? (t.melody.intro ?? []) : (t.melody.last ?? t.melody.theme);
    const chord = (bank === 1 ? t.variation.bridge : t.progression)[bar];
    return (line[bar] ?? []).map((d) => (d === null ? null : d <= REST / 2 ? REST : d - chord));
  }
  const a = t.lead.motifs;
  const b = t.variation.lead;
  const i = (bar + (bar >= 4 ? 1 : 0)) % 4;
  if (bank === 0) return a[i % a.length];
  if (bank === 1) return b[i % b.length];
  return i % 2 === 0 ? a[i % a.length] : b[i % b.length];
}


// The notes of the tune in a bar: where each starts (a step of the bar), how many steps it lasts, and its degree from
// the bar's chord. The motifs and tunes written in eighths and the ones written in sixteenths come out alike.
interface TuneNote {
  s: number;
  len: number;
  deg: number;
}
function tuneOf(t: Track, bank: Bank, bar: number): TuneNote[] {
  const motif = leadMotif(t, bank, bar);
  const steps = stepsOf(t);
  const unit = motif.length > steps / 2 ? 1 : 2;
  const out: TuneNote[] = [];
  let open: TuneNote | null = null;
  for (let i = 0; i < motif.length; i++) {
    const d = motif[i];
    if (d === null || d === undefined) continue;
    if (open) open.len = i * unit - open.s;
    open = null;
    if (d <= REST / 2) continue;
    open = { s: i * unit, len: 0, deg: d };
    out.push(open);
  }
  if (open) open.len = steps - open.s;
  return out;
}

// The steps between the end of a note of the tune and the next note (0: it follows straight on; Infinity: none in
// this bar or at the start of the next).
function tuneGap(track: Track, form: Section[], formBar: number, n: TuneNote, notes: TuneNote[]): number {
  const i = notes.indexOf(n);
  if (i + 1 < notes.length) return notes[i + 1].s - (n.s + n.len);
  const steps = stepsOf(track);
  const rest = steps - (n.s + n.len);
  const fb = (formBar + 1) % (form.length * BARS_PER_SECTION);
  const sec = form[Math.floor(fb / BARS_PER_SECTION)];
  const bar = fb % BARS_PER_SECTION;
  if (sec.leadBank === null || bar < sec.leadFrom) return Infinity;
  const next = tuneOf(track, sec.leadBank, bar)[0];
  return next ? rest + next.s : Infinity;
}

// The Super Famicom take's balance: the tune in front, the rest under it as its support. Each part's level against the
// tune (dB RMS, the part alone against the tune alone, in the last section where all of them play) is brought to
// SFC_PART_TARGET from what was measured with the balance off (SfcBalance.ts, scripts/probe-parts-level.mjs); a part
// is only ever turned down, never up. A track not measured yet is turned down by the parts' median overshoot.
const SFC_PART_TARGET: Partial<Record<SfcPart, number>> = { counter: -10, chord: -11, low: -5, arp: -10, drums: -6 };
// (a part sung by a choir is turned down less: voices that are hushed away stop sounding like a choir at all, and a
// choir is the colour of the song where there is one)
const SFC_SUNG_TARGET: Partial<Record<SfcPart, number>> = { counter: -5, chord: -7 };
const SUNG_VOICES = new Set<Voice>(['choir', 'malechoir', 'soprano']);
function sfcBalance(index: number, zone?: ZoneSound): Partial<Record<SfcPart, number>> {
  const all = Object.values(SFC_PARTS_MEASURED);
  const out: Partial<Record<SfcPart, number>> = {};
  const sung: Partial<Record<SfcPart, boolean>> = {
    counter: zone?.orch?.counter ? SUNG_VOICES.has(zone.orch.counter.voice) : false,
    chord: zone ? SUNG_VOICES.has(zone.pad) : false,
  };
  for (const part of Object.keys(SFC_PART_TARGET) as SfcPart[]) {
    const known = all.map((m) => m[part]).filter((v): v is number => v !== undefined).sort((a, b) => a - b);
    const typical = known.length ? known[Math.floor(known.length / 2)] : 0;
    const measured = SFC_PARTS_MEASURED[index]?.[part] ?? typical;
    const target = sung[part] ? SFC_SUNG_TARGET[part]! : SFC_PART_TARGET[part]!;
    out[part] = Math.pow(10, Math.min(0, target - measured) / 20);
  }
  return out;
}

const N = null;

const TRACKS: Track[] = [
  // 1. Old stone rooms: A minor, slow and sparse. Bells over a soft pad.
  {
    tempo: 76,
    root: 57,
    scale: [0, 2, 3, 5, 7, 8, 10],
    progression: [0, 5, 2, 6, 0, 5, 3, 4],
    // The tune (melody): the old motifs written out, with breaths: a rest ends each phrase, and a quick turn passes between two notes here and there.
    melody: {
      theme: bars(16, '4:8 2:6 r:2 | r:4 10:4 9:4 7:4 | 9:8 6:6 4:2 | r:4 10:6 9:1 7:1 6:4 | r:4 6:4 4:4 2:4 | 12:8 9:6 7:2 | r:4 7:8 3:4 | 8:8 6:6 r:2'),
      bridge: bars(16, '| | 16:6 14:2 12:6 9:2 | r:2 14:2 12:4 9:4 7:4 | r:4 11:4 9:2 7:2 6:2 r:2 | 17:6 15:2 13:6 10:2 | r:2 13:2 11:4 8:4 6:4 | 11:4 13:4 11:4 8:2 r:2'),
      last: bars(16, '4:8 2:6 r:2 | r:4 14:4 12:2 10:2 9:4 | 9:8 6:6 4:2 | r:2 15:2 13:4 10:4 8:4 | r:4 9:4 7:2 5:2 4:4 | 12:8 9:6 7:2 | r:2 12:2 10:4 7:4 5:4 | 8:8 6:6 r:2'),
    },
    pad: { vol: 0.03, cutoff: 1400 },
    bass: { vol: 0.13, cutoff: 600, pattern: [0, N, N, N, N, N, N, N, 4, N, N, N, N, N, N, N] },
    arp: { vol: 0.05, octave: 0, pattern: [0, N, 2, N, 4, N, 7, N, 4, N, 2, N, 4, N, 2, N] },
    lead: {
      vol: 0.05,
      vibrato: 4,
      motifs: [
        [4, N, N, N, 2, N, N, N],
        [N, N, 5, N, 4, N, 2, N],
        [7, N, N, N, 4, N, N, 2],
        [N, N, 4, N, N, N, 0, N],
      ],
    },
    variation: {
      bridge: [3, 3, 5, 5, 2, 6, 4, 4],
      bass: [0, N, N, N, N, N, 4, N, 0, N, N, N, 2, N, 4, N],
      arp: [0, N, 4, N, 7, N, 4, N, 2, N, 4, N, 7, N, 9, N],
      lead: [
        [7, N, 9, N, 7, N, 4, N],
        [N, N, 9, N, 7, 5, 4, N],
        [11, N, N, 9, 7, N, N, 4],
        [N, 9, 7, N, 4, N, 2, N],
      ],
    },
    drums: { kick: 'x...............', snare: '................', hat: '................', vol: 0.6 },
    delay: { feedback: 0.4, mix: 0.4 },
  },
  // 2. Mossy caves: D dorian, a little brisker, a gentle pulse arrives.
  {
    tempo: 92,
    root: 50,
    scale: [0, 2, 3, 5, 7, 9, 10],
    progression: [0, 0, 3, 3, 6, 6, 4, 0],
    pad: { vol: 0.032, cutoff: 1600 },
    bass: { vol: 0.15, cutoff: 700, pattern: [0, N, N, 0, N, N, 4, N, 0, N, N, 0, N, 7, N, N] },
    arp: { vol: 0.05, octave: 0, pattern: [0, N, 2, 4, 7, N, 4, 2, 0, N, 2, 4, 7, N, 9, 7] },
    lead: {
      vol: 0.06,
      vibrato: 7,
      motifs: [
        [4, N, 5, 4, 2, N, 0, N],
        [N, 2, 4, N, 5, N, 4, 2],
        [7, N, 5, N, 4, 2, 4, N],
        [2, N, 4, 5, 7, N, 5, N],
      ],
    },
    variation: {
      bridge: [2, 2, 3, 3, 6, 6, 0, 4],
      bass: [0, N, 0, N, N, 0, N, 4, 0, N, 0, N, N, 7, N, 4],
      arp: [0, 2, 4, 2, 7, 4, 2, 0, 4, 2, 0, 2, 7, 9, 7, 4],
      lead: [
        [7, N, 5, 4, N, 2, 4, N],
        [N, 5, 7, N, 9, N, 7, 5],
        [9, N, 7, 5, 4, N, 5, N],
        [4, N, 5, 7, N, 9, 7, N],
      ],
    },
    drums: { kick: 'x.....x.x.......', snare: '................', hat: '..x...x...x...x.', vol: 0.7 },
    delay: { feedback: 0.35, mix: 0.3 },
  },
  // 3. Frozen caverns: E minor. Glassy high arpeggios in a long echo, a cold pad.
  {
    tempo: 104,
    root: 52,
    scale: [0, 2, 3, 5, 7, 8, 10],
    progression: [0, 5, 2, 6, 0, 3, 5, 4],
    pad: { vol: 0.045, cutoff: 3200 },
    bass: { vol: 0.15, cutoff: 800, pattern: [0, N, N, N, 0, N, 4, N, 0, N, N, N, 7, N, 4, N] },
    arp: { vol: 0.06, octave: 12, pattern: [N, 4, N, N, 7, N, N, 9, N, N, 7, N, N, 4, N, N] },
    lead: {
      vol: 0.032,
      vibrato: 9,
      motifs: [
        [11, 9, 7, N, N, N, N, 9],
        [9, 7, 5, N, N, N, 9, 7],
        [11, 10, 9, 7, N, N, N, N],
        [9, 7, N, N, 4, N, N, N],
      ],
    },
    variation: {
      bridge: [3, 3, 5, 5, 6, 6, 4, 4],
      bass: [0, N, 0, N, 0, N, 4, N, 0, N, N, N, 0, N, 7, N],
      arp: [9, N, N, 7, N, N, 4, N, N, 2, N, N, 4, N, 7, N],
      lead: [
        [4, 7, 9, N, N, N, N, 11],
        [4, 5, 7, N, 9, N, N, N],
        [7, 9, 11, 12, N, N, N, N],
        [11, 9, N, N, 7, N, N, N],
      ],
    },
    drums: { kick: 'x.......x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', vol: 0.65 },
    delay: { feedback: 0.5, mix: 0.45 },
  },
  // 4. Scorching mines: E phrygian. A driving saw bass and a four-on-the-floor kick.
  {
    tempo: 116,
    root: 52,
    scale: [0, 1, 3, 5, 7, 8, 10],
    progression: [0, 0, 1, 0, 0, 6, 1, 0],
    // The tune (melody): a dotted trumpet call, three blows of the pick to end the phrase, a C# rising in the bridge.
    melody: {
      theme: bars(16, '4:4 7:4 r:4 11:4 | 10:4 7:2 4:2 7:8 | 8:4 12:4 r:4 15:4 | 14:3 12:1 11:2 9:2 7:6 r:2 | 4:4 7:4 r:4 11:4 | 13:8 r:4 17:4 | 15:4 13:2 12:2 10:4 8:4 | 7:2 r:2 7:2 r:2 4:2 r:2 7:4'),
      bridge: bars(16, '| | 12:6 10:2 8:4 12:4 | 13:3 12:1 10:2 8:2 r:4 8:2 9:2 | 9:6 11:2 12:4 14:4 | 16:4 12:2 11:2 9:4 r:4 | 10:4 12:2 12#:2 13:4 10:4 | 11:8 r:4 7:2 9:2'),
      last: bars(16, '11:4 14:4 r:4 16:4 | 17:4 14:2 11:2 14:8 | 8:4 12:4 r:4 15:4 | 14:3 12:1 11:2 9:2 7:6 r:2 | 4:4 7:4 r:4 11:4 | 13:8 r:4 17:4 | 17:6 15:2 12:4 10:4 | 14:2 r:2 14:2 r:2 11:2 r:2 7:4'),
    },
    pad: { vol: 0.02, cutoff: 1100 },
    bass: { vol: 0.1, cutoff: 900, pattern: [0, N, 0, 0, N, 0, 7, N, 0, N, 0, 0, N, 0, 4, 1] },
    arp: { vol: 0.03, octave: 0, pattern: [0, N, 0, 0, N, 0, N, 0, 0, N, 0, 0, N, 0, N, 0] },
    lead: {
      vol: 0.04,
      vibrato: 10,
      motifs: [
        [7, 7, 7, N, 4, N, 4, N],
        [7, 7, 7, N, 9, N, 7, N],
        [9, 9, 9, N, 7, N, 7, 4],
        [7, N, N, 4, N, N, 0, N],
      ],
    },
    variation: {
      bridge: [3, 3, 1, 1, 5, 5, 6, 0],
      bass: [0, 0, N, 0, 0, N, 0, N, 0, 0, N, 0, 7, N, 4, N],
      arp: [0, N, 0, 4, N, 0, N, 4, 0, N, 0, 4, N, 0, N, 7],
      lead: [
        [4, 4, N, 4, 7, N, 4, N],
        [4, 4, N, 5, 7, N, 5, N],
        [5, 5, N, 7, 9, N, 7, N],
        [7, N, 5, N, 4, N, N, N],
      ],
    },
    drums: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.xx', vol: 0.85 },
    delay: { feedback: 0.3, mix: 0.25 },
  },
  // 5. Blood temple: A harmonic minor. A baroque toccata: harpsichord figuration on an organ, a violin running scales, a plucked continuo and timpani.
  {
    tempo: 124,
    root: 57,
    scale: [0, 2, 3, 5, 7, 8, 11],
    progression: [0, 4, 5, 1, 3, 6, 4, 0],
    // The tune (melody): the oboe's mordents and the augmented second F-G#, a run down from the high D (now i V VI ii-dim, iv vii-dim V i).
    melody: {
      theme: bars(16, '9:2 7:2 11:4 9:4 4:4 | 6:2 8:2 11:8 8:4 | 12:4 14:4 12:2 9:2 7:4 | 12:4 10:2 8:2 10:4 r:4 | 12:2 10:2 14:4 12:4 7:4 | 13:2 15:2 17:4 15:4 11:4 | 15:4 13:2 11:2 8:8 | 7:6 r:2 7:1 8:1 7:2 4:4'),
      bridge: bars(16, '| | 10:8 12:6 r:2 | 11:6 12:1 11:1 13:8 | 14:8 r:4 9:4 | 12:6 10:2 7:8 | 6:4 8:4 10:4 13:4 | 11:4 9:3 8:1 7:8'),
      last: bars(16, '16:2 14:2 11:4 9:4 4:4 | 6:2 8:2 11:8 8:4 | 12:4 14:4 12:2 9:2 7:4 | 12:4 10:2 8:2 10:4 r:4 | 12:2 10:2 14:4 12:4 7:4 | 13:2 15:2 17:6 r:2 15:2 13:2 | 18:4 15:2 13:2 11:8 | 7:12 r:4'),
    },
    pad: { vol: 0.026, cutoff: 1500 },
    bass: { vol: 0.11, cutoff: 1000, pattern: [0, N, N, N, 2, N, N, N, 4, N, N, N, 2, N, N, N] },
    arp: { vol: 0.032, octave: 0, pattern: [N, 2, 4, 7, 9, 7, 4, 2, N, 2, 4, 7, 9, 7, 4, 2] },
    lead: {
      vol: 0.05,
      vibrato: 5,
      motifs: [
        [7, 6, 5, 4, 5, 4, 2, 4],
        [4, N, 5, 4, 2, N, 4, N],
        [9, 7, N, 5, 7, N, 4, N],
        [7, 5, 4, 2, 0, 2, 4, 7],
      ],
    },
    variation: {
      bridge: [2, 5, 1, 4, 0, 3, 6, 0],
      bass: [0, N, 4, N, 2, N, 4, N, 0, N, 4, N, 2, N, 4, N],
      arp: [4, 7, 9, 11, 9, 7, 4, 7, 9, 11, 14, 11, 9, 7, 9, 4],
      lead: [
        [11, 9, 7, 9, 11, N, 9, 7],
        [9, N, 7, N, 5, 7, 9, N],
        [7, 9, 11, 14, 11, 9, 7, 9],
        [4, N, 7, N, 4, 2, 0, N],
      ],
    },
    drums: { kick: 'x.......x.......', snare: '................', hat: '................', vol: 0.5 },
    delay: { feedback: 0.3, mix: 0.25 },
  },
  // 6. The void: F# locrian, the tritone-heavy last stretch. A relentless 16th bass,
  //    a sub drone under everything, and the drums nearly empty: two kicks and a tom a bar, a hat that barely ticks.
  {
    tempo: 140,
    root: 54,
    scale: [0, 1, 3, 5, 6, 8, 10],
    progression: [0, 1, 0, 4, 0, 1, 5, 4],
    // The tune in fragments with silence between them: a turn round F# and a fall of a tritone to C, then the same a
    // step up with a fifth; a creeping chromatic line (A A# A, B A# A G) in the bridge; leaps to the top in the last.
    melody: {
      theme: bars(16, '2:2 0:2 r:4 4:6 r:2 | 2:2 1:2 r:4 5:6 r:2 | 2:6 0:2 r:2 -3:6 | -1:4 r:4 4:2 6:2 8:4 | 7:8 r:2 4:6 | 8:8 r:2 5:6 | 9:2 7:2 5:2 2#:2 2:8 | r:4 4:1 3:1 4:2 -3:8'),
      bridge: bars(16, '| | 9:12 7:4 | 6:8 5:8 | 5:4 r:4 7:8 | 6:6 5:2 3:8 | 3:2 2#:2 2:2 1:2 -1:8 | -1:2 r:2 -1:1 0:1 -1:2 4:8'),
      last: bars(16, '8:2 7:2 r:4 4:6 r:2 | 9:2 8:2 r:4 5:6 r:2 | 2:6 0:2 r:2 -3:6 | -1:4 r:4 4:2 6:2 8:4 | 4:2 7:2 11:4 r:2 7:6 | 5:2 8:2 12:4 r:2 8:6 | 9:2 10:2 11:4 r:8 | r:8 4:8'),
    },
    pad: { vol: 0.03, cutoff: 900 },
    bass: { vol: 0.12, cutoff: 1100, pattern: [0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 4, 0, 1, 0] },
    arp: { vol: 0.032, octave: 12, pattern: [0, 0, N, N, N, N, N, N, 0, 0, N, N, N, N, N, N] },
    lead: {
      vol: 0.055,
      vibrato: 16,
      motifs: [
        [4, 5, 4, 5, 4, 5, 4, N],
        [4, 5, 4, 5, 3, 4, 3, N],
        [5, 6, 5, 6, 5, 6, 5, N],
        [4, 3, 4, 3, 2, 3, 2, N],
      ],
    },
    variation: {
      bridge: [0, 0, 5, 5, 3, 3, 1, 4],
      bass: [0, 0, 0, N, 0, 0, 1, 0, 0, 0, 0, N, 4, 0, 1, 0],
      arp: [0, N, N, N, N, N, N, N, N, N, N, N, 1, N, N, N],
      lead: [
        [7, N, N, N, N, N, 6, N],
        [7, N, N, N, 6, N, 5, N],
        [9, N, N, N, N, N, 8, N],
        [7, N, N, N, N, N, N, N],
      ],
    },
    drums: { kick: 'x.........x.....', snare: '........x.......', hat: '......x.......x.', vol: 1.15 },
    delay: { feedback: 0.4, mix: 0.3 },
    drone: 0.06,
  },
  // 7. Machine works: D phrygian dominant. Square-wave pulses; the kick runs the arpeggio's 3+3+2 and the hats tick on the off-sixteenths.
  {
    tempo: 132,
    root: 50,
    scale: [0, 1, 4, 5, 7, 8, 10],
    progression: [0, 0, 1, 0, 0, 1, 5, 4],
    // The tune (melody): a guitar riff: two quick notes, a rest and a stab; long bent notes in the bridge.
    melody: {
      theme: bars(16, '7:4 r:2 11:2 r:4 4:4 | 7:4 r:2 11:2 14:4 11:4 | 8:4 r:2 12:2 r:4 5:4 | 11:3 r:1 11:2 9:2 7:8 | 7:4 r:2 11:2 r:4 4:4 | 8:4 r:2 12:2 15:4 12:4 | 12:4 14:2 16:2 14:4 12:4 | 11:2 r:2 13:2 r:2 15:2 r:2 11:4'),
      bridge: bars(16, '| | 12:12 15:4 | 15:6 14:1 12:1 10:8 | 14:12 16:4 | 16:6 14:2 12:8 | 13:6 11:2 8:8 | 9:4 4:4 r:4 7:4'),
      last: bars(16, '11:4 r:2 16:2 r:4 9:4 | 7:4 r:2 11:2 14:4 11:4 | 8:4 r:2 12:2 r:4 5:4 | 11:3 r:1 11:2 9:2 7:8 | 7:4 r:2 11:2 r:4 4:4 | 8:4 r:2 12:2 15:4 12:4 | 12:4 14:2 16:2 14:4 12:4 | 11:2 r:2 13:2 r:2 15:2 r:2 11:2 r:2'),
    },
    pad: { vol: 0.022, cutoff: 1000 },
    bass: { vol: 0.09, cutoff: 800, pattern: [0, 0, N, 0, N, 0, 0, N, 0, 0, N, 0, N, 7, N, 4] },
    arp: { vol: 0.028, octave: 0, pattern: [0, N, N, 4, N, N, 7, N, 0, N, N, 4, N, N, 7, N] },
    lead: {
      vol: 0.04,
      vibrato: 6,
      motifs: [
        [7, N, N, 9, N, N, 11, N],
        [7, N, N, 9, N, N, 7, 7],
        [9, N, N, 11, N, N, 9, 9],
        [7, N, N, 4, N, N, 0, N],
      ],
    },
    variation: {
      bridge: [3, 3, 1, 1, 5, 5, 4, 0],
      bass: [0, N, 0, N, 0, 0, N, 7, 0, N, 0, N, 4, N, 5, N],
      arp: [0, 4, 7, N, 0, 4, 7, N, 0, 4, 7, N, 0, 4, 7, N],
      lead: [
        [4, 7, 4, 7, N, N, 9, N],
        [5, 8, 5, 8, N, N, 10, N],
        [4, 7, 9, 7, 4, N, N, N],
        [7, N, N, 7, N, N, 7, N],
      ],
    },
    drums: { kick: 'x..x..x.x..x..x.', snare: '....x.......x...', hat: '.x.x.x.x.x.x.x.x', vol: 0.9 },
    delay: { feedback: 0.25, mix: 0.2 },
  },
  // 8. Drowned city: F lydian. A bossa nova heard through water: a soft electric piano comping the clave, a woody bass on 1 and the 5th, a mellow sine tune.
  {
    tempo: 118,
    root: 53,
    scale: [0, 2, 4, 6, 7, 9, 11],
    progression: [0, 1, 2, 1, 5, 4, 1, 0],
    // The tune (melody): bossa phrasing: the notes come before the beat and the beat is left empty; the lydian B on the G chord.
    melody: {
      theme: bars(16, 'r:2 9:4 11:4 9:2 r:2 4:2 | 6:2 5:4 3:4 2:2 r:4 | r:2 6:4 9:4 11:2 13:4 | 12:6 10:1 9:1 8:4 r:4 | r:2 12:4 14:4 12:2 r:2 9:2 | 13:6 11:4 8:2 6:4 | 10:2 12:4 15:4 13:2 12:4 | 11:6 9:1 8:1 7:8'),
      bridge: bars(16, '| | r:2 11:4 13:4 15:2 13:4 | 14:6 12:1 11:1 9:4 r:4 | r:2 9:4 12:4 14:2 12:4 | 15:8 10:4 r:4 | r:2 13:2 11:2 8:2 6:6 8:2 | 8:6 10:2 12:8'),
      last: bars(16, 'r:2 14:4 16:4 14:2 r:2 11:2 | 13:2 12:4 10:4 9:2 r:4 | r:2 6:4 9:4 11:2 13:4 | 12:6 10:1 9:1 8:4 r:4 | r:2 12:4 14:4 16:2 r:2 12:2 | 18:6 15:4 13:2 11:4 | 10:2 12:4 15:4 13:2 12:4 | 11:6 9:1 8:1 7:8'),
    },
    pad: { vol: 0.05, cutoff: 2400 },
    bass: { vol: 0.13, cutoff: 500, pattern: [0, N, N, N, N, N, 4, N, 0, N, N, N, N, N, 4, N] },
    arp: { vol: 0.06, octave: 12, pattern: [2, N, N, 4, N, N, 7, N, N, N, 4, N, N, 2, N, N] },
    lead: {
      vol: 0.055,
      vibrato: 4,
      motifs: [
        [N, 4, N, 7, N, 5, 4, N],
        [5, N, 4, N, 2, N, N, 4],
        [N, 7, N, 9, N, 7, 5, N],
        [4, N, N, 2, N, 0, N, N],
      ],
    },
    variation: {
      bridge: [5, 1, 4, 0, 5, 1, 4, 1],
      bass: [0, N, N, N, N, N, N, N, 4, N, N, N, N, N, 2, N],
      arp: [4, N, N, 7, N, N, 4, N, N, N, 2, N, N, 4, N, N],
      lead: [
        [N, 9, N, 7, N, 9, 11, N],
        [7, N, N, 5, 4, N, 5, N],
        [N, 5, N, 7, N, 9, N, 7],
        [11, N, 9, N, 7, N, N, N],
      ],
    },
    drums: { kick: 'x.....x.x.....x.', snare: 'x..x..x...x.x...', hat: 'x.x.x.x.x.x.x.x.', vol: 0.8 },
    delay: { feedback: 0.45, mix: 0.4 },
    drone: 0.03,
  },
  // 9. Ossuary: A hungarian minor in 3/4. A danse macabre: a waltz of bone xylophone and a clarinet, the bass on one and the chord on two and three.
  {
    tempo: 138,
    root: 45,
    scale: [0, 2, 3, 6, 7, 8, 11],
    progression: [0, 4, 0, 4, 5, 4, 0, 4],
    // The tune (melody): a rattle of short notes and rests, the D#-E rub, a drop of an octave to end the phrase.
    melody: {
      theme: bars(12, '7:2 r:2 11:2 r:4 7:2 | 13:4 11:4 8:4 | 7:2 r:2 11:2 r:2 14:2 12:2 | 11:4 r:2 10:1 11:1 4:4 | 12:2 r:2 14:2 r:2 16:2 15:2 | 18:4 15:2 13:2 11:4 | 14:4 11:2 9:2 7:4 | 6:2 8:1 10:1 11:4 r:4'),
      bridge: bars(12, '| | 11:6 13:2 15:4 | 18:4 r:2 15:2 13:4 | 14:4 r:4 9:4 | 9:2 r:2 11:2 r:2 13:4 | 15:2 13:2 11:4 8:4 | 6:1 r:1 6:1 r:1 8:2 r:2 11:4'),
      last: bars(12, '14:2 r:2 11:2 r:4 7:2 | 13:4 11:4 8:4 | 7:2 r:2 11:2 r:2 14:2 12:2 | 11:4 r:2 10:1 11:1 4:4 | 12:2 r:2 14:2 r:2 16:2 15:2 | 18:2 r:2 15:2 r:2 18:2 r:2 | 14:4 11:2 9:2 7:4 | 11:2 r:2 4:2 r:6'),
    },
    pad: { vol: 0.03, cutoff: 1200 },
    bass: { vol: 0.13, cutoff: 650, pattern: [0, N, N, N, N, N, N, N, N, N, N, N] },
    arp: { vol: 0.05, octave: 0, pattern: [N, N, N, N, 4, N, N, N, 2, N, N, N] },
    lead: {
      vol: 0.055,
      vibrato: 4,
      motifs: [
        [4, N, 5, 4, 2, N],
        [N, N, 4, N, 2, 0],
        [7, N, 6, 5, 4, N],
        [2, N, 4, N, 0, N],
      ],
    },
    variation: {
      bridge: [5, 5, 4, 4, 0, 2, 4, 4],
      bass: [0, N, N, N, N, N, N, N, 4, N, N, N],
      arp: [0, N, 2, N, 4, N, 2, N, 4, N, 7, N],
      lead: [
        [9, N, 7, 9, 11, N],
        [N, N, 9, N, 7, 5],
        [11, N, 9, 7, N, N],
        [7, N, 9, N, N, N],
      ],
    },
    drums: { kick: 'x...........', snare: '....x...x...', hat: '..x...x...x.', vol: 0.7 },
    delay: { feedback: 0.45, mix: 0.35 },
    meter: { steps: 12, beat: 4, half: 4 },
  },
  // 10. Starlit hall: B whole-tone-ish. Fast glittering sine arpeggios, a floating lead.
  {
    tempo: 144,
    root: 59,
    scale: [0, 2, 4, 6, 8, 10, 11],
    progression: [0, 2, 4, 2, 0, 3, 4, 6],
    // The tune (melody): short climbs to a held note and a shooting star: a run of sixteenths falling from the top.
    melody: {
      theme: bars(16, 'r:2 7:2 9:2 11:2 14:6 r:2 | 13:4 11:2 9:2 13:6 r:2 | r:2 11:2 13:2 15:2 18:6 r:2 | 20:8 11:4 r:4 | r:2 7:2 9:2 11:2 14:6 r:2 | 12:6 14:2 17:6 r:2 | 18:4 15:2 13:2 11:4 13:4 | 13:6 r:2 10:2 r:2 8:4'),
      bridge: bars(16, '| | 14:8 12:6 r:2 | 16:4 14:2 12:2 9:8 | 13:8 11:6 r:2 | 16:4 13:2 11:2 9:8 | 15:6 13:2 11:8 | 13:4 15:4 17:4 20:4'),
      last: bars(16, 'r:2 9:2 11:2 13:2 14:6 r:2 | 16:4 13:2 11:2 16:6 r:2 | r:2 11:2 13:2 15:2 18:6 r:2 | 20:8 11:4 r:4 | r:2 7:2 9:2 11:2 14:6 r:2 | 12:6 14:2 17:6 r:2 | 18:4 20:2 18:2 15:4 11:4 | 13:8 r:8'),
    },
    pad: { vol: 0.045, cutoff: 3600 },
    bass: { vol: 0.11, cutoff: 800, pattern: [0, N, 0, N, N, 0, N, N, 0, N, 0, N, N, 4, N, N] },
    arp: { vol: 0.055, octave: 12, pattern: [0, 7, 4, 7, 2, 7, 4, 7, 0, 7, 4, 7, 2, 7, 4, 7] },
    lead: {
      vol: 0.05,
      vibrato: 8,
      motifs: [
        [7, 8, 9, 10, 11, 12, N, N],
        [8, 9, 10, 11, 12, 13, N, 12],
        [9, 10, 11, 12, 13, 14, N, N],
        [14, N, 12, N, 11, N, 9, N],
      ],
    },
    variation: {
      bridge: [3, 3, 5, 5, 2, 2, 4, 6],
      bass: [0, N, N, 0, N, 0, N, 0, N, 4, N, 0, N, N, 6, N],
      arp: [7, 4, 7, 2, 7, 0, 7, 2, 7, 4, 7, 6, 7, 4, 7, 2],
      lead: [
        [11, N, N, N, 14, N, N, N],
        [12, N, N, 11, N, N, 9, N],
        [14, N, 12, N, 11, N, 9, 7],
        [7, N, N, N, N, N, N, N],
      ],
    },
    drums: { kick: 'x.......x..x....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', vol: 0.7 },
    delay: { feedback: 0.5, mix: 0.45 },
  },
  // 11. Storm plateau: G dorian. A galloping saw bass, big saw leads, snare rolls.
  {
    tempo: 156,
    root: 55,
    scale: [0, 2, 3, 5, 7, 9, 10],
    progression: [0, 3, 0, 4, 0, 3, 6, 4],
    pad: { vol: 0.025, cutoff: 1400 },
    bass: { vol: 0.12, cutoff: 1100, pattern: [0, 0, N, 0, 0, N, 0, 0, 0, 0, N, 0, 0, N, 4, 5] },
    arp: { vol: 0.03, octave: 0, pattern: [7, N, N, N, N, N, N, N, 4, N, N, N, N, N, N, N] },
    lead: {
      vol: 0.05,
      vibrato: 11,
      motifs: [
        [0, N, N, 4, N, 7, N, N],
        [2, N, N, 5, N, 9, N, N],
        [4, N, N, 7, N, 11, N, 9],
        [7, N, N, N, 4, N, 0, N],
      ],
    },
    variation: {
      bridge: [5, 5, 3, 3, 0, 0, 4, 6],
      bass: [0, N, 0, 0, N, 0, N, 0, 0, N, 0, 0, N, 7, N, 4],
      arp: [7, N, N, N, 4, N, N, N, 7, N, N, N, 9, N, N, N],
      lead: [
        [7, N, N, N, N, N, 9, N],
        [11, N, N, N, N, N, 9, N],
        [12, N, N, N, 11, N, 9, N],
        [7, N, 9, N, 11, N, 14, N],
      ],
    },
    drums: { kick: 'x..xx..xx..x.x..', snare: '....x.......x.xx', hat: 'xxxxxxxxxxxxxxxx', vol: 1.05 },
    delay: { feedback: 0.3, mix: 0.25 },
  },
  // 12. Golden tomb: E double harmonic. A slow march: brassy saws, a heavy backbeat on the half.
  {
    tempo: 112,
    root: 52,
    scale: [0, 1, 4, 5, 7, 8, 11],
    progression: [0, 5, 3, 0, 0, 5, 4, 0],
    // The tune (melody): a melisma round each note and the augmented seconds of the scale.
    melody: {
      theme: bars(16, '7:8 9:6 r:2 | 12:6 9:2 7:8 | 10:8 10:4 7:4 | 9:4 7:4 4:8 | 7:8 9:6 r:2 | 14:4 12:2 9:2 12:4 14:4 | 15:8 11:4 8:4 | 9:2 8:1 9:1 7:8 r:4'),
      bridge: bars(16, '| | 12:8 r:4 9:4 | 7:6 8:1 9:1 12:8 | 11:8 r:4 9:4 | 6:8 9:8 | 13:4 11:4 8:4 6:4 | 7:12 r:4'),
      last: bars(16, '14:8 16:6 r:2 | 16:4 14:2 12:2 9:8 | 10:8 10:4 7:4 | 9:4 7:4 4:8 | 7:8 9:6 r:2 | 14:4 12:2 9:2 12:4 14:4 | 15:8 11:4 8:4 | 7:12 r:4'),
    },
    pad: { vol: 0.028, cutoff: 1800 },
    bass: { vol: 0.1, cutoff: 700, pattern: [0, N, N, N, 0, N, N, 0, 4, N, N, N, 0, N, N, N] },
    arp: { vol: 0.05, octave: 0, pattern: [0, 0, 0, N, 4, 4, 4, N, 2, 2, 2, N, 4, 4, 4, N] },
    lead: {
      vol: 0.045,
      vibrato: 8,
      motifs: [
        [5, 6, 5, 4, 5, N, N, N],
        [5, 6, 5, 4, 2, N, 4, N],
        [7, 8, 7, 6, 7, N, 5, N],
        [5, 4, 2, N, N, N, N, N],
      ],
    },
    variation: {
      bridge: [3, 3, 5, 5, 2, 2, 4, 0],
      bass: [0, N, N, 0, N, N, 4, N, 0, N, N, 0, N, N, 7, N],
      arp: [4, 4, 4, N, 5, 5, 5, N, 4, 4, 4, N, 2, 2, 2, N],
      lead: [
        [7, N, 5, N, 7, N, 8, N],
        [9, N, 7, N, 9, N, 10, N],
        [9, 10, 9, 8, 7, N, 5, N],
        [4, N, N, N, N, N, N, N],
      ],
    },
    drums: { kick: 'x.....x.x.....x.', snare: '........x.......', hat: '....x.......x...', vol: 0.85 },
    delay: { feedback: 0.35, mix: 0.3 },
  },
  // 13. Ash fortress: C# minor, slow. A lament over what burned: i-VI-III-VII twice, the second time sinking to the
  // dominant; a long-held tune that falls, a harp rocking under it, a kick on the one and nothing else.
  {
    tempo: 84,
    root: 49,
    scale: [0, 2, 3, 5, 7, 8, 10],
    // (now i VI ii-dim v, i III iv v: the diminished chord in the first phrase, the major III lifting the second)
    progression: [0, 5, 1, 4, 0, 2, 3, 4],
    // A cry and a sigh: a leap up a minor sixth (an octave the second time) that falls back by step through a quick
    // note, rests between the phrases, a chromatic A A# B rising into the cadence.
    melody: {
      theme: bars(16, 'r:4 4:2 9:8 7:2 | 7:6 5:2 r:2 2:2 5:4 | 8:6 5:2 3:8 | 4:4 r:2 6:1 5:1 4:8 | r:4 4:2 11:8 7:2 | 11:4 9:2 8:2 9:6 r:2 | 7:4 5:2 3:2 5:4 6:4 | 6:2 5:1 6:1 4:12'),
      bridge: bars(16, '| | 3:2 5:2 7:4 r:4 9:4 | 10:6 9:1 8:1 7:8 | 9:4 7:2 4:2 7:4 9:4 | 11:8 r:2 9:2 7:4 | 8:4 6:2 4:2 6:4 11:4 | 10:2 8:2 6:4 r:8'),
      last: bars(16, 'r:4 4:2 11:8 9:2 | 7:6 5:2 r:2 2:2 5:4 | 8:6 5:2 3:8 | 4:4 r:2 6:1 5:1 4:8 | r:2 7:2 9:2 11:8 9:2 | 11:4 9:2 8:2 9:6 r:2 | 7:4 5:2 3:2 5:4 6:4 | 6:2 5:1 6:1 4:4 r:8'),
    },
    pad: { vol: 0.03, cutoff: 900 },
    bass: { vol: 0.12, cutoff: 1000, pattern: [0, N, N, N, N, N, N, N, 4, N, N, N, N, N, N, N] },
    arp: { vol: 0.03, octave: 12, pattern: [0, N, 2, N, 4, N, 7, N, 4, N, 2, N, 4, N, 2, N] },
    lead: {
      vol: 0.055,
      vibrato: 14,
      motifs: [
        [4, N, N, 3, 2, N, N, N],
        [2, N, 1, N, 0, N, N, N],
        [4, N, 5, N, 4, N, 2, N],
        [0, N, N, N, N, N, N, N],
      ],
    },
    variation: {
      bridge: [5, 5, 3, 3, 0, 0, 4, 4],
      bass: [0, N, N, N, N, N, N, N, 2, N, N, N, 4, N, N, N],
      arp: [7, N, 4, N, 2, N, 4, N, 0, N, 2, N, 4, N, 7, N],
      lead: [
        [7, N, N, 6, 4, N, N, N],
        [5, N, 4, N, 2, N, N, N],
        [4, N, 2, N, 1, N, 0, N],
        [0, N, N, N, N, N, N, N],
      ],
    },
    drums: { kick: 'x...............', snare: '................', hat: '........x.......', vol: 0.6 },
    delay: { feedback: 0.3, mix: 0.25 },
    drone: 0.03,
  },
  // 14. The throne: F# super locrian. Relentless 16ths, a heavy drone, no air left (a little slower now, for the
  // weight of the choir).
  {
    tempo: 132,
    root: 54,
    scale: [0, 1, 3, 4, 6, 8, 10],
    progression: [0, 3, 5, 1, 0, 3, 4, 6],
    // The tune (melody): slow and wide, a D# sliding down in the seventh bar, the high C only in the last section.
    melody: {
      theme: bars(16, '7:6 9:2 11:8 | 10:8 12:8 | 14:6 12:2 9:4 r:4 | 8:2 10:2 12:4 15:8 | 14:8 9:8 | 10:6 12:2 14:4 17:4 | 15:8 11:8 | 13:4 10:4 8:4 r:4'),
      bridge: bars(16, '| | 12:6 14:2 16:8 | 16:3 15:1 14:4 12:4 9:4 | 10:6 12:2 14:8 | 17:4 14:4 12:4 10:4 | 15:6 13:2 12:8 | 11:8 r:4 8:4'),
      last: bars(16, '11:6 9:2 7:8 | 10:8 12:8 | 14:6 12:2 9:4 r:4 | 8:2 10:2 12:4 15:8 | 14:8 9:8 | 10:2 12:2 14:4 17:8 | 18:6 15:2 11:8 | 13:6 10:2 8:8'),
    },
    pad: { vol: 0.035, cutoff: 800 },
    bass: { vol: 0.13, cutoff: 1100, pattern: [0, N, N, N, N, N, N, N, 0, N, N, N, N, N, N, N] },
    arp: { vol: 0.035, octave: 12, pattern: [0, N, N, N, 4, N, N, N, 7, N, N, N, 11, N, N, N] },
    lead: {
      vol: 0.06,
      vibrato: 18,
      motifs: [
        [4, N, N, N, 6, N, N, N],
        [7, N, N, N, 9, N, N, N],
        [9, N, 11, N, 12, N, N, N],
        [12, N, N, N, N, N, N, N],
      ],
    },
    variation: {
      bridge: [0, 0, 5, 5, 3, 3, 1, 4],
      bass: [0, N, N, N, N, N, N, N, 4, N, N, N, N, N, N, N],
      arp: [11, N, N, N, 7, N, N, N, 4, N, N, N, 0, N, N, N],
      lead: [
        [11, N, N, N, 9, N, N, N],
        [12, N, N, N, 11, N, 9, N],
        [11, N, 12, N, 11, N, 9, N],
        [7, N, N, N, 4, N, N, N],
      ],
    },
    drums: { kick: 'x.x.x.x.x.x.x.xx', snare: '....x.......x.x.', hat: 'xxxxxxxxxxxxxxxx', vol: 1.2 },
    delay: { feedback: 0.4, mix: 0.3 },
    drone: 0.08,
  },  // 15. Misty aqueduct (id 14, played before the drowned city): G minor in 6/8. A dark barcarolle, a boat song
  // down the channels: the tune long-short like an oar, a harp rocking under it, the bass on the two beats of the bar.
  {
    tempo: 104,
    root: 55,
    scale: [0, 2, 3, 5, 7, 8, 10],
    progression: [0, 3, 5, 1, 0, 6, 2, 4],
    // The tune (melody): an oar's long-short that lifts by step to the high B-flat (now i iv VI ii-dim, i VII III v).
    melody: {
      theme: bars(12, '0:4 4:2 7:6 | 6:2 5:2 3:2 5:6 | 7:4 9:2 12:4 r:2 | 10:4 8:2 6:6 | 7:4 11:2 14:6 | 13:4 10:2 8:6 | 9:2 11:2 13:2 16:6 | 11:6 r:2 8:2 10:2'),
      bridge: bars(12, '| | 13:6 11:4 9:2 | 9:3 10:1 11:2 13:6 | 14:6 12:4 10:2 | 10:4 12:2 14:6 | 15:6 13:2 11:4 | 11:4 r:2 8:2 10:2 r:2'),
      last: bars(12, '7:4 11:2 14:6 | 13:2 12:2 10:2 12:6 | 7:4 9:2 12:4 r:2 | 10:4 8:2 6:6 | 14:4 11:2 14:6 | 13:4 10:2 13:6 | 9:2 11:2 13:2 16:6 | 11:12'),
    },
    pad: { vol: 0.03, cutoff: 1400 },
    bass: { vol: 0.14, cutoff: 650, pattern: [0, N, N, N, N, N, 4, N, N, N, N, N] },
    arp: { vol: 0.05, octave: 0, pattern: [0, N, 2, N, 4, N, 7, N, 4, N, 2, N] },
    lead: {
      vol: 0.06,
      vibrato: 6,
      motifs: [
        [0, N, 4, 7, N, 5],
        [4, N, 3, 2, N, N],
        [7, N, 5, 2, N, 3],
        [8, N, 6, 4, N, N],
      ],
    },
    variation: {
      bridge: [5, 5, 2, 2, 3, 3, 4, 4],
      bass: [0, N, N, 4, N, N, 0, N, N, 4, N, N],
      arp: [0, N, 4, N, 7, N, 9, N, 7, N, 4, N],
      lead: [
        [7, N, 8, 9, N, 7],
        [6, N, 5, 4, N, N],
        [9, N, 11, 9, N, 7],
        [4, N, N, N, N, N],
      ],
    },
    drums: { kick: 'x...........', snare: '......x.....', hat: '..x..x..x..x', vol: 0.5 },
    delay: { feedback: 0.4, mix: 0.35 },
    meter: { steps: 12, beat: 6 },
  },
];

// The boss fights' track (Boss.ts): the piece written for 血染めの神殿 and not used there (TracksAlt.ts), for the full
// orchestra. It is played after the zone tracks, at BOSS_TRACK.
const BOSS_PIECE = ALT_TRACKS.find((t) => t.tag === 'rock') as (typeof ALT_TRACKS)[number];
// After the boss's track, the new pieces on trial (TracksNew.ts): no floor plays them, only setTrial.
const PLAYLIST: Track[] = [...TRACKS, BOSS_PIECE.track, ...NEW_TRACKS.map((n) => n.track)];
const PLAYLIST_SOUNDS: ZoneSound[] = [...ORCHESTRA_SOUNDS, BOSS_ORCHESTRA, ...NEW_TRACKS.map((n) => n.sound)];
const BOSS_TRACK = TRACKS.length;
const FIRST_NEW_TRACK = BOSS_TRACK + 1;

// Below the floor-100 king the zones (Theme.ts ids 15-29) play the new pieces (TracksNew.ts, numbered from 0 in the
// order of the all-songs page minus 17): `DEEP_ZONE_TRACKS[id - 15]` are the pieces of that zone, the first for the
// first half of its floors and the next for the next share (so a zone of two pieces changes tune half way). The five
// bosses of those floors each have a piece of their own, `DEEP_BOSS_TRACKS[floor]`.
const DEEP_FIRST_ZONE = 15;
const DEEP_ZONE_TRACKS: number[][] = [
  [7, 14], // 101-106 亡者の大広間: 亡霊の舞踏会, 帰らぬ者への鎮魂歌
  [1, 2], // 107-112 禁書の書庫: 忘れられた書庫, 追う影
  [0, 28], // 113-120 戦場跡: 地底の行軍, 果てなき行列
  [8, 3], // 121-126 水晶の聖域: 水晶の聖域, 鍾乳洞の子守歌
  [21, 16], // 127-132 地下酒場街: 霧の地下街, 地下酒場のジグ
  [20, 6], // 133-140 歯車の工房: 古代の電子回路, 溶岩の鍛冶場
  [27, 29], // 141-146 密林の遺跡: 密林の祭壇, 太鼓の谷
  [18, 10, 24], // 147-152 忘れ去られた市場: 七拍子の市場, 盗賊の隠れ家, ゴブリンの宴
  [22, 26], // 153-160 炎の谷: 鬼の棲む洞, 炎の踊り子
  [9, 5], // 161-166 地底湖の岸辺: 地底湖の渡し守, 古代樹の根
  [4, 32], // 167-172 鉄の牢獄: 鉄格子の牢獄, 鎖の労働歌
  [15, 17], // 173-180 時の回廊: 迷宮のタンゴ, 五拍子の罠
  [23], // 181-186 黄金の神殿: 黄金の寺院
  [11], // 187-192 嵐の頂: 嵐の塔
  [19], // 193-200 終末の回廊: 地下大聖堂のトッカータ
];
const DEEP_BOSS_TRACKS: Record<number, number> = { 120: 30, 140: 12, 160: 13, 180: 31, 200: 25 };
// The bosses of floors 20-100 have theirs too (TracksNew.ts BOSSES): the golem, the shade, the serpent, the roc, the king.
// (the old boss piece, BOSS_TRACK, is kept for any other boss floor there may be)
const SHALLOW_BOSS_TRACKS: Record<number, number> = { 20: 33, 40: 34, 60: 35, 80: 36, 100: 37 };
// The piece a floor plays (an index of PLAYLIST): the zone's own below the king, else the zone id's track.
function floorTrack(floor: number): number {
  const zone = themeForFloor(floor);
  if (zone.id < DEEP_FIRST_ZONE) return Math.min(zone.id, TRACKS.length - 1);
  const list = DEEP_ZONE_TRACKS[zone.id - DEEP_FIRST_ZONE];
  const next = THEMES.filter((t) => t.id >= DEEP_FIRST_ZONE && t.fromFloor > zone.fromFloor).reduce((m, t) => Math.min(m, t.fromFloor), 201);
  const share = Math.min(list.length - 1, Math.floor(((floor - zone.fromFloor) * list.length) / (next - zone.fromFloor)));
  return FIRST_NEW_TRACK + list[share];
}
function bossTrack(floor: number): number {
  const own = DEEP_BOSS_TRACKS[floor] ?? SHALLOW_BOSS_TRACKS[floor];
  return own === undefined ? BOSS_TRACK : FIRST_NEW_TRACK + own;
}

const STEPS_PER_BAR = 16;
// The level of the whole orchestra by the section's weight, and the notes of the run into the theme.
const EXPRESSION = [0.72, 0.82, 1, 1.1];
const RUN_NOTES = 15;
// Sixteenth steps in a bar of this track (16 for 4/4, 12 for 3/4 and 6/8), and the eighth slots of its lead.
function stepsOf(t: Track): number {
  return t.meter?.steps ?? STEPS_PER_BAR;
}
const FADE_OUT_SECONDS = 1.4;
const FADE_IN_SECONDS = 1.2;
// A raging boss's track goes on this much quicker (Sound.setBossRage).
const RAGE_TEMPO = 1.1;

// The short pieces for the moments of a run (Sound.jingle), played by the zone's own band over the music held down:
// down the stairs, a title earned, the hero's fall, the dungeon cleared. Each note: [beat it starts on, beats it lasts,
// part, pitch...]. The pitches are scale degrees of the zone's track (`major` false: in its key and mode, so the stairs
// and the fall sound as dark as the zone) or semitones over its tonic (`major`: a title and a clear are bright wherever
// they come). The tune is pitched as the zone's tune is, the chord an octave under it, the bass an octave lower still.
export type JingleKind = 'stairs' | 'title' | 'down' | 'clear';
type JinglePart = 'lead' | 'pad' | 'bass' | 'horn';
interface Jingle {
  beat: number;
  major: boolean;
  notes: Array<[number, number, JinglePart, ...number[]]>;
  // how far the music is held down under it, and how loud the piece is
  duck: number;
  vol: number;
}
const JINGLES: Record<JingleKind, Jingle> = {
  // a step down into the dark: a falling line onto the tonic chord
  stairs: { beat: 0.16, major: false, duck: 0.35, vol: 0.8, notes: [[0, 2, 'lead', 11], [2, 2, 'lead', 9], [4, 2, 'lead', 7], [6, 6, 'lead', 4], [6, 6, 'pad', 0, 2, 4], [6, 6, 'bass', 0]] },
  // a title: a quick climb to a held major chord
  title: { beat: 0.12, major: true, duck: 0.3, vol: 0.9, notes: [[0, 1, 'lead', 7], [1, 1, 'lead', 12], [2, 1, 'lead', 16], [3, 8, 'lead', 19], [3, 8, 'pad', 0, 4, 7], [3, 8, 'bass', 0]] },
  // the fall: the tune sinks by steps to the tonic over VI, iv, i
  down: { beat: 0.34, major: false, duck: 0, vol: 1, notes: [[0, 2, 'lead', 11], [2, 2, 'lead', 10], [4, 2, 'lead', 9], [6, 2, 'lead', 8], [8, 8, 'lead', 7], [0, 4, 'pad', 5, 7, 9], [4, 4, 'pad', 3, 5, 7], [8, 8, 'pad', 0, 2, 4], [0, 4, 'bass', 5], [4, 4, 'bass', 3], [8, 8, 'bass', 0]] },
  // the clear: a fanfare, the trumpets with the tune, I - IV - V - I
  clear: {
    beat: 0.2,
    major: true,
    duck: 0,
    vol: 1,
    notes: [
      [0, 1, 'lead', 0], [1, 1, 'lead', 4], [2, 1, 'lead', 7], [3, 3, 'lead', 12], [6, 1, 'lead', 9], [7, 1, 'lead', 12], [8, 1, 'lead', 14], [9, 1, 'lead', 11], [10, 8, 'lead', 12],
      [0, 1, 'horn', 0], [1, 1, 'horn', 4], [2, 1, 'horn', 7], [3, 3, 'horn', 12], [6, 1, 'horn', 9], [7, 1, 'horn', 12], [8, 1, 'horn', 14], [9, 1, 'horn', 11], [10, 8, 'horn', 12],
      [3, 3, 'pad', 0, 4, 7], [6, 2, 'pad', 5, 9, 12], [8, 2, 'pad', 7, 11, 14], [10, 8, 'pad', 0, 4, 7, 12],
      [0, 3, 'bass', 0], [3, 3, 'bass', 0], [6, 2, 'bass', 5], [8, 2, 'bass', 7], [10, 8, 'bass', 0],
    ],
  },
};
// How long a jingle lasts (s), to its last note's end.
function jingleSeconds(j: Jingle): number {
  return Math.max(...j.notes.map(([at, len]) => at + len)) * j.beat;
}

function midiToFreq(m: number): number {
  return 440 * Math.pow(2, (m - 69) / 12);
}

// The MIDI note of scale degree `degree` (may be negative or above 7: it wraps
// through the octaves).
function scaleNote(track: Track, degree: number): number {
  const base = Math.floor(degree);
  const octave = Math.floor(base / 7);
  const idx = ((base % 7) + 7) % 7;
  return track.root + track.scale[idx] + 12 * octave + (degree > base ? 1 : 0);
}

// Two notes the ear takes for a wrong one when they sound together: a minor second (or a major
// seventh, when close) and a tritone.
function clashes(a: number, b: number): boolean {
  const d = Math.abs(a - b);
  const ic = d % 12;
  return ((ic === 1 || ic === 11) && d <= 13) || (ic === 6 && d <= 24);
}

// The scale degree nearest to `deg` whose note (`offset` semitones up) does not clash with any of the
// notes `against` (the chord and the bass root). The odd scales (hungarian, whole-tone-ish, locrian)
// keep their colour in the notes that sit well, and the ones that would grate step to a neighbour.
function avoidClash(track: Track, deg: number, offset: number, against: number[]): number {
  // A note of the chord itself always stands (a diminished chord is a tritone within itself).
  const ok = (d: number): boolean => {
    const m = scaleNote(track, d) + offset;
    return against.some((p) => (m - p) % 12 === 0) || !against.some((p) => clashes(m, p));
  };
  if (ok(deg)) return deg;
  // (a note outside the scale that grates goes to the scale's note beside it)
  if (deg % 1 !== 0) for (const d of [Math.floor(deg), Math.ceil(deg)]) if (ok(d)) return d;
  for (const k of [1, -1, 2, -2, 3, -3]) if (ok(deg + k)) return deg + k;
  return deg;
}

// Who plays a note of the tune (`deg` from the chord, at this eighth slot, held `slots` eighths) and on what MIDI
// notes: the tune itself (or the instrument answering it), the crown on top, and the lines in harmony. A line moves
// `steps` along the scale from the tune and steps aside where it would grate.
//
// With the orchestra the chord is heard in every octave (the strings an octave over it, the arpeggio, the horns), so a
// note a semitone off one of its notes grates wherever it is: the tune is kept clear of the chord in all octaves, not
// only of the pad two octaves down -- except where the zone wants it to rub (Orchestration.rub). Each line is kept
// clear of the parts already chosen too, and one far under the tune (the men of the choir) of its passing notes as
// well, which down among the chord are no longer passing.
interface MelodyPart {
  voice: Voice;
  midi: number;
  vol: number;
  double?: boolean;
}
function melodyParts(track: Track, zone: ZoneSound, sec: Section, bar: number, chord: number, note: TuneNote, against: number[]): MelodyPart[] {
  const orch = zone.orch;
  const deg = note.deg;
  // (a short note off the beat passes between the notes that count, and is played as written)
  const passing = note.s % 4 !== 0 && note.len <= 2;
  const wide = orch ? against.flatMap((p) => [0, 12, 24, 36, 48].map((k) => p + k)) : against;
  const leadAbs = passing ? chord + deg : avoidClash(track, chord + deg, 12 + (orch?.leadOctave ?? 0), orch?.rub ? against : wide);
  const sounding = [scaleNote(track, leadAbs) + 12 + (orch?.leadOctave ?? 0)];
  const part = (voice: Voice, octave: number, vol: number, steps = 0): MelodyPart | null => {
    const low = octave <= -12;
    let abs = leadAbs;
    // (a line in harmony keeps to the scale: under a note outside it, it moves from the scale's note below)
    const from = Math.floor(leadAbs);
    if (low && passing) abs = avoidClash(track, from + steps, 12 + octave, wide);
    else if (steps) abs = passing ? from + steps : avoidClash(track, from + steps, 12 + octave, [...wide, ...sounding]);
    const midi = scaleNote(track, abs) + 12 + octave;
    // (a line that could only land a semitone off the tune, where the tune rubs, sits that note out)
    if (steps && clashes(midi, sounding[0])) return null;
    sounding.push(midi);
    return { voice, midi, vol };
  };
  const parts: Array<MelodyPart | null> = [];
  // (in the theme and the last section the second phrase may be handed to another instrument)
  if (orch?.answer && sec.weight >= 2 && bar >= BARS_PER_SECTION / 2) parts.push(part(orch.answer.voice, orch.answer.octave, orch.answer.vol));
  else parts.push(part(zone.lead, orch?.leadOctave ?? 0, 1));
  if (orch?.crown && sec.weight === 3) parts.push(part(orch.crown.voice, orch.crown.octave, orch.crown.vol));
  for (const h of orch?.harmony ?? []) if (sec.weight >= h.from) parts.push(part(h.voice, h.octave, h.vol, h.steps));
  return parts.filter((p): p is MelodyPart => p !== null);
}

// The notes of the tune's parts sounding at step `s` of the bar (the last note struck at or before it, while it lasts).
function melodyAt(track: Track, zone: ZoneSound, sec: Section, bar: number, chord: number, s: number, against: number[]): number[] {
  if (sec.leadBank === null || bar < sec.leadFrom) return [];
  const notes = tuneOf(track, sec.leadBank, bar);
  for (let i = notes.length - 1; i >= 0; i--) {
    const n = notes[i];
    if (n.s > s) continue;
    if (s >= n.s + n.len * 0.92) return [];
    return melodyParts(track, zone, sec, bar, chord, n, against).map((p) => p.midi);
  }
  return [];
}

// The arpeggio's note (a scale degree; `deg` from the chord's root): clear of the chord, and with the orchestra it
// gives way to the tune as well, moving to the next note of the chord, as the accompaniment does (null: it sits out).
function arpNote(track: Track, zone: ZoneSound, sec: Section, bar: number, chord: number, deg: number, s: number, against: number[]): number | null {
  const octave = track.arp.octave;
  const abs = avoidClash(track, chord + deg, octave, against);
  if (!zone.orch) return abs;
  // (the tune as long as the note rings, two steps and a little: a note of the tune that comes in under it counts too)
  const melody = [s, s + 1, s + 2].filter((x) => x < stepsOf(track)).flatMap((x) => melodyAt(track, zone, sec, bar, chord, x, against));
  const fits = (d: number): boolean => {
    const m = scaleNote(track, d) + octave;
    return !melody.some((p) => clashes(m, p)) && avoidClash(track, d, octave, against) === d;
  };
  if (fits(abs)) return abs;
  for (const k of [2, -2, 4, -4]) if (fits(abs + k)) return abs + k;
  // (where no note of the chord keeps clear of the tune, the arpeggio sits that note out, unless the zone wants it to rub)
  return zone.orch.rub ? abs : null;
}

// How the Super Famicom take plays the notes. The cartridges' music was written for eight voices, each with one job and
// every note of it heard: the tune, a line in harmony with it, a bass that is a second tune of its own, two inner voices
// holding the chord, an arpeggio and two drums -- few notes at once, but each one moving with the others. The take
// plays our tracks the same way: the orchestra's extras are left out (sfcZone), the bass and the second tune are one
// low line (sfcScore), the chord is two voices led from chord to chord, and the whole band rises and falls with the
// phrase (phrase). Eight lines for eight channels, so that no note is dropped for another.

// What the Super Famicom take plays of a zone: the tune, the instrument it is handed to, its first line in harmony;
// none of the chord an octave up, the low root, the horns' line, the stabs, the crown or the run.
const sfcZones = new WeakMap<ZoneSound, ZoneSound>();
function sfcZone(zone: ZoneSound): ZoneSound {
  let z = sfcZones.get(zone);
  if (!z) {
    const o = zone.orch;
    // (no line in harmony moving with the tune: its instrument plays the second tune instead, sfcScore's counter; where
    // the zone has none, the instrument the tune is handed to, or the tune's own)
    const h = o?.harmony?.[0];
    // (but a choir's line in harmony stays as it was written, singing with the tune -- the men two octaves under the
    // throne's violins, the sopranos a third under theirs: the second tune would not sound like a choir, and the choir
    // is the colour of those songs)
    if (h && SUNG_VOICES.has(h.voice)) {
      z = { ...zone, orch: { leadOctave: o?.leadOctave, answer: o?.answer, harmony: [h], echo: o?.echo, rub: o?.rub } };
      sfcZones.set(zone, z);
      return z;
    }
    const counter = h ? { voice: h.voice, vol: h.vol } : o?.answer ? { voice: o.answer.voice, vol: 0.55 } : { voice: zone.lead, vol: 0.5 };
    z = { ...zone, orch: { leadOctave: o?.leadOctave, answer: o?.answer, echo: o?.echo, rub: o?.rub, counter } };
    sfcZones.set(zone, z);
  }
  return z;
}

// Who plays the low line: the zone's bass, but a held one where the bass was short strokes of the bow (trombones in
// the brass zones, cellos elsewhere); and the lowest note each can play.
const LOW_VOICE: Record<number, Voice> = { 3: 'trombones', 6: 'trombones' };
const LOW_FLOOR: Partial<Record<Voice, number>> = { celli: 36, trombones: 40, bassoon: 34 };
// (how loud the low line is where it is not the zone's own bass, against the track's bass; and the two inner voices
// against the orchestra's held chord)
const LOW_TRIM = 0.8;
// (and by playlist index, dB: each zone's low line set about 2 dB over its tune as measured alone, a low line needing
// that much more to be heard as loud)
const SFC_LOW_DB: Record<number, number> = { 0: -1.5, 1: -4.3, 2: 5, 3: -4.8, 4: -5.3, 6: 2.3, 7: 2.4, 8: -1.4, 9: -1.8, 10: 1.4, 11: -1.2, 12: -2.8, 14: -1.4, [BOSS_TRACK]: -6 };
const SFC_CHORD = 1.6;
// (the blend, on the orchestra's instruments: the low line by playlist index, dB, the two inner voices, and its rooms --
// the hall's longest time and share of the room, and the short echo's)
const BLEND_LOW_DB: Record<number, number> = { 0: 1, 1: 2.9, 2: -0.7, 3: 1.4, 4: -1.8, 5: 1, 6: 1.6, 7: 3, 8: 0.2, 9: 1.9, 10: 1.5, 11: 2, 12: -3, 13: 1, 14: 4, [BOSS_TRACK]: 1 };
const BLEND_CHORD = 1.6;
// (the trial with the reference albums' timbres: how the low line and the chord fall after each stroke, and the chord's
// level, struck on the beat and falling, against the held one)
const PULSE_LOW = { level: 0.5, tau: 0.22 };
const PULSE_CHORD = { level: 0.45, tau: 0.3 };
const PULSE_CHORD_VOL = 1.25;
// (the second tune's level against the line in harmony it replaces; and the low line keeps to the written bass)
const COUNTER_VOL = 1;
const RHYTHM_LOW = true;
// (and the tune doubled: in the theme's second phrase and the whole last section a second instrument plays it too, at
// the same pitch or an octave off -- the instrument a zone's tune is handed to, by the tune's own; `trim` that
// instrument's own level as a zone's tune, so the two keep their balance -- and how loud it is against the tune; and
// the men of the choir lifted so that they are heard)
const DOUBLE: Partial<Record<Voice, { voice: Voice; octave: number; trim: number }>> = {
  violins: { voice: 'orchflute', octave: 0, trim: 1.03 },
  orchflute: { voice: 'violins', octave: 0, trim: 2.2 },
  glock: { voice: 'orchflute', octave: 0, trim: 1.03 },
  trumpets: { voice: 'horns', octave: -12, trim: 1.6 },
  horns: { voice: 'violins', octave: 0, trim: 2.2 },
  oboe: { voice: 'clarinet', octave: -12, trim: 1.3 },
  clarinet: { voice: 'violins', octave: 0, trim: 2.2 },
  guitar: { voice: 'trumpets', octave: 0, trim: 1.05 },
  xylo: { voice: 'clarinet', octave: 0, trim: 1.3 },
  choir: { voice: 'trumpets', octave: 0, trim: 1.05 },
  mizmar: { voice: 'ney', octave: 0, trim: 1.3 },
  soprano: { voice: 'orchflute', octave: 0, trim: 1.03 },
  celli: { voice: 'oboe', octave: 12, trim: 1.44 },
};
const DOUBLE_VOL = 0.6;
const MALE_LIFT = 1.5;
const BLEND_HALL_SECONDS = 3;
const BLEND_HALL = 0.6;
const BLEND_ECHO = 1;
// (and its tune's vibrato, the reference cartridges' being half the orchestra's; and how much brighter it is over 2.5 kHz, dB)
const BLEND_VIBRATO = 0.5;
const BLEND_BRIGHT = 3;
function lowVoice(track: Track, zone: ZoneSound): Voice {
  return zone.bass === 'spiccato' ? (LOW_VOICE[PLAYLIST.indexOf(track)] ?? 'celli') : zone.bass;
}

// The band's breath over a phrase of four bars (a factor on every part's level): it grows to the third bar and eases off
// into the fourth, as players do.
function phrase(bar: number, s: number, steps: number): number {
  const at = (bar % 4) + s / steps;
  return at < 3 ? 0.94 + 0.04 * at : 1.06 - 0.12 * (at - 3);
}

// A note of the low line or of an inner voice: step of the bar, MIDI note, steps held, its strength, which voice.
interface ScoreNote {
  s: number;
  midi: number;
  held: number;
  k: number;
  v: number;
  // (a rest follows it: it is let go and rings out)
  free?: boolean;
}
interface ScoreBar {
  low: ScoreNote[];
  inner: ScoreNote[];
  counter: ScoreNote[];
}

const NEVER = 1e9;
const pcOf = (m: number): number => ((m % 12) + 12) % 12;

// The cheapest way through: at each place one of `states` (or none), each place costing `node` and each move from one
// state to the next `move` (Viterbi). Returns the state chosen at each place (-1: none).
function cheapest(places: number, states: number, node: (i: number, j: number) => number, move: (i: number, from: number, to: number) => number, rest: (i: number) => number): number[] {
  // (state `states` is the rest)
  const n = states + 1;
  let cost = Array.from({ length: n }, (_, j) => (j === states ? rest(0) : node(0, j)));
  const back: Int16Array[] = [];
  for (let i = 1; i < places; i++) {
    const next = new Array<number>(n).fill(NEVER * 4);
    const from = new Int16Array(n);
    for (let j = 0; j < n; j++) {
      const here = j === states ? rest(i) : node(i, j);
      if (here >= NEVER) continue;
      for (let k = 0; k < n; k++) {
        if (cost[k] >= NEVER) continue;
        const c = cost[k] + here + (j === states || k === states ? 0 : move(i, k, j));
        if (c < next[j]) {
          next[j] = c;
          from[j] = k;
        }
      }
    }
    back.push(from);
    cost = next;
  }
  let j = cost.indexOf(Math.min(...cost));
  const out = [j];
  for (let i = places - 1; i > 0; i--) {
    j = back[i - 1][j];
    out.unshift(j);
  }
  return out.map((x) => (x === states ? -1 : x));
}

// The low line and the inner voices of the whole form, bar by bar.
//
// The low line is the bass and the second tune at once, about two octaves under the tune. It strikes on every beat and
// with the tune wherever the tune strikes (and through a beat the tune leaves empty, in eighths, in a slow track): so
// the two move together, as in the reference cartridges, where three in four of the tune's notes come with a note of the
// bass (scripts/.sfc-ideal). A note it repeats is struck again on the beat (a pulse), held over off it. Where the tune
// is silent (the intro, the bridge's first bars) it keeps the rhythm of the track's bass. Its notes are chosen over the whole form at once: the
// root of the chord on the bar's first beat (its third or fifth now and then, never at a phrase's end), chord notes or a
// step between them elsewhere, a third or a sixth under the tune before a fifth or an octave, the other way from the tune
// where it can, by a step before a leap, never a semitone or a tritone off the tune or its line in harmony while they
// sound, never in fifths or octaves with the tune twice running, always under them.
//
// The inner voices are two notes of the chord between the low line and the tune, chosen each half bar (each bar in 3/4):
// the chord's third if neither the tune nor the low line has it, then its root and fifth; each voice moving as little as
// it can from its last note, and a note that stays is held on, not struck again (but for the first bar of a phrase).
const sfcScores = new WeakMap<Track, Map<ZoneSound, ScoreBar[]>>();
function sfcScore(track: Track, zone: ZoneSound): ScoreBar[] {
  let byZone = sfcScores.get(track);
  if (!byZone) sfcScores.set(track, (byZone = new Map()));
  const have = byZone.get(zone);
  if (have) return have;

  const form = buildForm(track);
  const steps = stepsOf(track);
  const beat = track.meter?.beat ?? 4;
  const bars = form.length * BARS_PER_SECTION;
  const total = bars * steps;
  const secOf = (fb: number): Section => form[Math.floor(fb / BARS_PER_SECTION)];
  const chordOf = (fb: number): number => secOf(fb).chords[fb % BARS_PER_SECTION];
  const playing = (fb: number): boolean => {
    const sec = secOf(fb);
    return sec.leadBank !== null && fb % BARS_PER_SECTION >= sec.leadFrom;
  };

  // What the tune and its line sound at every step of the form, the tune's own note, and where the tune strikes.
  const sounding: number[][] = [];
  const struck = new Set<number>();
  for (let fb = 0; fb < bars; fb++) {
    const sec = secOf(fb);
    const bar = fb % BARS_PER_SECTION;
    const chord = chordOf(fb);
    const against = [0, 2, 4, 7].map((o) => scaleNote(track, chord + o) - 12);
    against.push(scaleNote(track, chord) - 24);
    for (let s = 0; s < steps; s++) sounding.push(melodyAt(track, zone, sec, bar, chord, s, against));
    if (playing(fb)) for (const n of tuneOf(track, sec.leadBank as Bank, bar)) struck.add(fb * steps + n.s);
  }
  // (the tune's note at a step: the one sounding, or the next one struck before `until`)
  const tuneFrom = (g: number, until: number): number | null => {
    for (let x = g; x < until; x++) if (sounding[x].length) return sounding[x][0];
    return null;
  };

  // --- the low line ---
  const slow = track.tempo <= 104;
  // (the tune's middle: the low line sits about two octaves under it, the inner voices between)
  const tuneNotes = sounding.map((p) => p[0]).filter((m): m is number => m !== undefined).sort((a, b) => a - b);
  const tuneMid = tuneNotes.length ? tuneNotes[Math.floor(tuneNotes.length / 2)] : track.root + 12;
  const pos: number[] = [];
  for (let fb = 0; fb < bars; fb++) {
    const base = fb * steps;
    // (the low line is the rhythm's: it keeps to the track's written bass, whatever the tune does)
    if (!playing(fb) || track.groove || RHYTHM_LOW) {
      const sec = secOf(fb);
      const line = sec.alt ? track.variation.bass : track.bass.pattern;
      for (let s = 0; s < steps; s++) if (s === 0 || (line[s] !== null && line[s] !== undefined)) pos.push(base + s);
      continue;
    }
    for (let x = 0; x < steps; x += beat) {
      let busy = false;
      for (let i = 0; i < beat; i++) if (struck.has(base + x + i)) busy = true;
      for (let e = x; e < x + beat && e < steps; e += 2) {
        // (on every beat; with the tune wherever it strikes; and through a beat it leaves empty, in a slow track)
        if (e === x || struck.has(base + e) || (!busy && slow)) pos.push(base + e);
      }
    }
  }
  const ends = pos.map((_, i) => (i + 1 < pos.length ? pos[i + 1] : total));
  const voice = lowVoice(track, zone);
  // (about two octaves under the tune's middle, as the cartridges had it: high enough to be heard as a tune, no lower
  // than the instrument goes, and round E2 at the lowest where the tune itself is low -- the cartridges' weight is in
  // 120-300 Hz, not under it)
  const centre = Math.max((LOW_FLOOR[voice] ?? 28) + 9, tuneMid - 26, 43);
  const lo = Math.max(LOW_FLOOR[voice] ?? 28, centre - 10);
  const hi = Math.min(tuneMid - 10, centre + 10);
  const lows: number[] = [];
  for (let d = -21; d <= 35; d++) {
    const m = scaleNote(track, d) - 24;
    if (m >= lo && m <= hi) lows.push(m);
  }
  const tuneAt = pos.map((g, i) => tuneFrom(g, ends[i]));
  const lowNode = (i: number, j: number): number => {
    const m = lows[j];
    const g = pos[i];
    const fb = Math.floor(g / steps);
    const s = g % steps;
    const bar = fb % BARS_PER_SECTION;
    const chord = chordOf(fb);
    for (let x = g; x < ends[i]; x++) for (const u of sounding[x]) if (clashes(m, u) || u - m < 3) return NEVER;
    let c = 0;
    const tune = tuneAt[i];
    if (tune !== null) {
      const iv = pcOf(tune - m);
      c += iv === 3 || iv === 4 || iv === 8 || iv === 9 ? 0 : iv === 7 ? 0.8 : iv === 0 ? 1 : iv === 5 ? 2.5 : iv === 2 || iv === 10 ? (s === 0 ? 3 : 1.5) : 6;
    }
    const role = [0, 2, 4].map((o) => pcOf(scaleNote(track, chord + o))).indexOf(pcOf(m));
    if (s === 0) {
      const cadence = bar % 4 === 3;
      c += role === 0 ? (cadence ? -0.5 : 0) : role === 1 ? (cadence ? 2.5 : 1.2) : role === 2 ? (cadence ? 3.5 : 2.2) : 14;
    } else c += role >= 0 ? 0 : 1.2;
    if (!playing(fb)) {
      const sec = secOf(fb);
      const d = (sec.alt ? track.variation.bass : track.bass.pattern)[s];
      if (d !== null && d !== undefined && pcOf(scaleNote(track, chord + d)) === pcOf(m)) c -= 0.8;
    }
    return c + Math.abs(m - centre) * 0.04;
  };
  const lowMove = (i: number, k: number, j: number): number => {
    const from = lows[k];
    const m = lows[j];
    const leap = Math.abs(m - from);
    const down = pos[i] % steps === 0;
    let c = leap === 0 ? (pos[i] % beat === 0 ? 0.9 : 2.5) : leap <= 2 ? 0 : leap <= 4 ? 0.3 : leap === 5 || leap === 7 ? (down ? 0.3 : 0.8) : leap === 6 ? 4 : leap <= 9 ? 2 : leap === 12 ? 2 : 6;
    const tune = tuneAt[i];
    const was = tuneAt[i - 1];
    if (tune !== null && was !== null && tune !== was) {
      const dt = Math.sign(tune - was);
      const dl = Math.sign(m - from);
      c += dl === -dt ? -0.7 : dl === 0 ? 0 : 0.5;
      const a = pcOf(was - from);
      if ((a === 0 || a === 7) && a === pcOf(tune - m) && dl !== 0) c += 8;
    }
    return c;
  };
  const lowRest = (i: number): number => (pos[i] % steps === 0 ? 8 : 5);
  const lowPick = cheapest(pos.length, lows.length, lowNode, lowMove, lowRest);
  // (the low line's note sounding at each step, for the inner voices)
  const lowSounding = new Array<number | null>(total).fill(null);
  pos.forEach((g, i) => {
    if (lowPick[i] >= 0) for (let x = g; x < ends[i]; x++) lowSounding[x] = lows[lowPick[i]];
  });

  const halves = steps === 16 ? [0, 8] : beat === 6 ? [0, 6] : [0];
  const span = steps / halves.length;

  // --- the second tune ---
  // A line under the tune that answers it: where the tune moves (three notes or more in a half bar) it holds one note;
  // where the tune moves a little it holds too and steps in on a beat the tune leaves alone; where the tune holds or
  // rests it moves, a note a beat. It comes in with the theme's second phrase and plays on through the bridge and the
  // last section, so that the piece fills out as it goes. Its notes: a third or a sixth under the tune before anything
  // else, the chord's notes on the half bar, by step before a leap, the other way from the tune where it can, never a
  // semitone or a tritone off the tune or the low line, always between them.
  const counterOn = (fb: number): boolean => {
    const sec = secOf(fb);
    return playing(fb) && (sec.weight === 1 || sec.weight === 3 || (sec.weight === 2 && fb % BARS_PER_SECTION >= BARS_PER_SECTION / 2));
  };
  const cpos: number[] = [];
  for (let fb = 0; fb < bars; fb++) {
    if (!counterOn(fb)) continue;
    for (const h of halves) {
      const g0 = fb * steps + h;
      let strikes = 0;
      for (let x = g0; x < g0 + span; x++) if (struck.has(x)) strikes++;
      cpos.push(g0);
      if (strikes >= 3) continue;
      for (let b = beat; b < span; b += beat) {
        let quiet = true;
        for (let x = g0 + b; x < Math.min(g0 + b + beat, g0 + span); x++) if (struck.has(x)) quiet = false;
        if (quiet) {
          cpos.push(g0 + b);
          if (strikes) break;
        }
      }
    }
  }
  const cends = cpos.map((g, i) => Math.min(i + 1 < cpos.length ? cpos[i + 1] : total, (Math.floor(g / steps) + 1) * steps));
  const cHi = tuneMid - 3;
  const cLo = tuneMid - 16;
  const cCentre = tuneMid - 8;
  const cs: number[] = [];
  for (let d = -21; d <= 42; d++) {
    const m = scaleNote(track, d);
    if (m >= cLo && m <= cHi) cs.push(m);
  }
  const ctune = cpos.map((g, i) => tuneFrom(g, cends[i]));
  const counterNode = (i: number, j: number): number => {
    const m = cs[j];
    const g = cpos[i];
    const s = g % steps;
    const chord = chordOf(Math.floor(g / steps));
    for (let x = g; x < cends[i]; x++) {
      for (const u of sounding[x]) if (clashes(m, u) || (u >= sounding[x][0] - 12 && u - m < 2)) return NEVER;
      const l = lowSounding[x];
      if (l !== null && (clashes(m, l) || m - l < 5)) return NEVER;
    }
    let c = 0;
    const tune = ctune[i];
    if (tune !== null) {
      const iv = pcOf(tune - m);
      c += iv === 3 || iv === 4 || iv === 8 || iv === 9 ? 0 : iv === 7 ? 1 : iv === 0 ? 2.5 : iv === 5 ? 2 : 5;
    }
    const role = [0, 2, 4].map((o) => pcOf(scaleNote(track, chord + o))).indexOf(pcOf(m));
    c += role >= 0 ? 0 : s % span === 0 ? 3 : 0.6;
    return c + Math.abs(m - cCentre) * 0.05;
  };
  const counterMove = (i: number, k: number, j: number): number => {
    const from = cs[k];
    const m = cs[j];
    const leap = Math.abs(m - from);
    let c = leap === 0 ? 1.2 : leap <= 2 ? 0 : leap <= 4 ? 0.3 : leap === 5 || leap === 7 ? 1 : leap <= 9 ? 2.5 : 5;
    const tune = ctune[i];
    const was = ctune[i - 1];
    if (tune !== null && was !== null && tune !== was) {
      const dt = Math.sign(tune - was);
      const dl = Math.sign(m - from);
      c += dl === -dt ? -0.5 : dl === 0 ? 0 : 0.4;
      const a = pcOf(was - from);
      if ((a === 0 || a === 7) && a === pcOf(tune - m) && dl !== 0) c += 8;
    }
    return c;
  };
  const counterPick = cpos.length ? cheapest(cpos.length, cs.length, counterNode, counterMove, () => 6) : [];
  const counterSounding = new Array<number | null>(total).fill(null);
  cpos.forEach((g, i) => {
    if (counterPick[i] >= 0) for (let x = g; x < cends[i]; x++) counterSounding[x] = cs[counterPick[i]];
  });

  // --- the inner voices ---
  const innerHi = tuneMid - 4;
  const innerLo = innerHi - 15;
  const innerCentre = (innerLo + innerHi) / 2;
  const ipos: number[] = [];
  for (let fb = 0; fb < bars; fb++) for (const h of halves) ipos.push(fb * steps + h);
  // (the states: two notes of the chord, a third to a sixth or so apart, or one of them; null where a voice rests)
  const statesAt = new Map<number, Array<[number | null, number | null]>>();
  const statesFor = (fb: number): Array<[number | null, number | null]> => {
    const chord = chordOf(fb);
    const key = pcOf(scaleNote(track, chord));
    const got = statesAt.get(key);
    if (got) return got;
    const pcs = [0, 2, 4].map((o) => pcOf(scaleNote(track, chord + o)));
    const tones: number[] = [];
    for (let m = innerLo; m <= innerHi; m++) if (pcs.includes(pcOf(m))) tones.push(m);
    const out: Array<[number | null, number | null]> = [];
    for (const a of tones) for (const b of tones) if (b - a >= 3 && b - a <= 12) out.push([a, b]);
    for (const a of tones) out.push([a, null], [null, a]);
    statesAt.set(key, out);
    return out;
  };
  // (the states are the same for every place on one chord; the rest state is both voices null, given as `rest`)
  const innerStates: Array<[number | null, number | null]>[] = ipos.map((g) => statesFor(Math.floor(g / steps)));
  const widest = Math.max(...innerStates.map((x) => x.length));
  const innerNode = (i: number, j: number): number => {
    const st = innerStates[i][j];
    if (!st) return NEVER;
    const g = ipos[i];
    const chord = chordOf(Math.floor(g / steps));
    for (const n of st) {
      if (n === null) continue;
      for (let x = g; x < g + span; x++) {
        // (under the tune and a line near it; a line far down, as the throne's men, only kept clear of)
        for (const u of sounding[x]) if (clashes(n, u) || (u >= sounding[x][0] - 12 && u - n < 2)) return NEVER;
        const l = lowSounding[x];
        if (l !== null && (clashes(n, l) || n - l < 3)) return NEVER;
        const c2 = counterSounding[x];
        if (c2 !== null && (clashes(n, c2) || Math.abs(n - c2) < 2)) return NEVER;
      }
    }
    const tune = tuneFrom(g, g + span);
    const low = lowSounding[g];
    const have = new Set([...st, tune, low].filter((m): m is number => m !== null).map(pcOf));
    const [root, third, fifth] = [0, 2, 4].map((o) => pcOf(scaleNote(track, chord + o)));
    let c = (have.has(third) ? 0 : 2.5) + (have.has(root) ? 0 : 1) + (have.has(fifth) ? 0 : 0.3);
    for (const n of st) {
      if (n === null) {
        c += 2;
        continue;
      }
      if (tune !== null && pcOf(n) === pcOf(tune)) c += 0.6;
      c += Math.abs(n - innerCentre) * 0.03;
    }
    return c;
  };
  const voiceMove = (a: number | null, b: number | null): number => {
    if (a === null || b === null) return a === b ? 0 : 0.3;
    const d = Math.abs(a - b);
    return d === 0 ? 0 : d <= 2 ? 0.3 : d <= 4 ? 0.8 : d <= 7 ? 1.6 : 3;
  };
  const innerMove = (i: number, k: number, j: number): number => {
    const from = innerStates[i - 1][k];
    const to = innerStates[i][j];
    if (!from || !to) return NEVER;
    return voiceMove(from[0], to[0]) + voiceMove(from[1], to[1]);
  };
  const innerPick = cheapest(ipos.length, widest, innerNode, innerMove, () => 7);

  // --- the bars ---
  const score: ScoreBar[] = Array.from({ length: bars }, () => ({ low: [], inner: [], counter: [] }));
  cpos.forEach((g, i) => {
    if (counterPick[i] < 0) return;
    const fb = Math.floor(g / steps);
    const s = g % steps;
    const next = i + 1 < cpos.length && counterPick[i + 1] >= 0 ? cpos[i + 1] : Infinity;
    score[fb].counter.push({ s, midi: cs[counterPick[i]], held: cends[i] - g, k: s === 0 ? 1 : s % beat === 0 ? 0.94 : 0.88, v: 0, free: next > cends[i] });
  });
  pos.forEach((g, i) => {
    if (lowPick[i] < 0) return;
    const fb = Math.floor(g / steps);
    const s = g % steps;
    const midi = lows[lowPick[i]];
    // (the same note again within the bar is held on; the bar's root leans in; a note between rises towards the next bar)
    const last = score[fb].low[score[fb].low.length - 1];
    if (last && last.midi === midi && last.s + last.held === s && s % beat !== 0) {
      last.held += ends[i] - g;
      return;
    }
    score[fb].low.push({ s, midi, held: ends[i] - g, k: s === 0 ? 1.08 : 0.88 + (0.12 * s) / steps, v: 0 });
  });
  for (const v of [0, 1]) {
    let open: { fb: number; note: ScoreNote } | null = null;
    ipos.forEach((g, i) => {
      const st = innerPick[i] >= 0 ? innerStates[i][innerPick[i]] : null;
      const m = st ? st[v] : null;
      const fb = Math.floor(g / steps);
      const s = g % steps;
      const fresh = s === 0 && fb % 4 === 0;
      if (open && m !== null && open.note.midi === m && !fresh) {
        open.note.held += span;
        return;
      }
      open = null;
      if (m === null) return;
      const note: ScoreNote = { s, midi: m, held: span, k: 1, v };
      score[fb].inner.push(note);
      open = { fb, note };
    });
  }
  byZone.set(zone, score);
  return score;
}

// The strength of a note of the tune (a factor on its level): the bar's first note leans in and the off-beats are
// lighter, a note above the bar's others a little stronger, a long one fuller, and the note that ends a phrase (the
// last of the fourth and eighth bars) set down softly; the intro and the bridge are played quieter than the theme.
const SECTION_STRENGTH = [0.9, 0.92, 1, 1.06];
function strength(track: Track, sec: Section, bar: number, note: TuneNote, notes: TuneNote[]): number {
  const beat = track.meter?.beat ?? 4;
  let k = note.s === 0 ? 1.12 : note.s % beat === 0 ? 1 : 0.9;
  if (notes.length > 1) {
    const mean = notes.reduce((a, n) => a + n.deg, 0) / notes.length;
    k += Math.max(-0.08, Math.min(0.08, (note.deg - mean) * 0.03));
  }
  if (note.len >= 6) k += 0.06;
  if (bar % 4 === 3 && note === notes[notes.length - 1]) k *= 0.85;
  return k * SECTION_STRENGTH[sec.weight];
}

// How much of a note of the tune goes into the echo (a factor on its send): a long note and the note that ends a
// phrase ring on in it, a short one hardly; and more in the intro and the bridge, where the tune is sparse.
function echoShare(sec: Section, bar: number, note: TuneNote, last: boolean): number {
  let k = note.len >= 6 ? 1.6 : note.len <= 2 ? 0.6 : 1;
  if (bar % 4 === 3 && last) k = 2;
  return k * (sec.weight <= 1 ? 1.3 : 1);
}

// No audio assets in this project -- every sound here is synthesized on
// the spot with the Web Audio API (oscillators + noise), which keeps the
// game self-contained and gives it a consistent retro/chiptune voice
// instead of needing to source and license real sound files.
interface Rig {
  zone: ZoneSound;
  bus: GainNode;
  // Where the strings go in (an orchestra's own bus, or just `bus`), and the swell of the whole band over the form.
  strings: GainNode;
  expression: GainNode;
  drums: GainNode;
  echo: GainNode;
  verb: { pad: GainNode; arp: GainNode; lead: GainNode; amb: GainNode };
}

export class Sound {
  private ctx: AudioContext | null = null;
  // Every sound-producing node connects to this bus instead of the
  // destination directly, so a demo-capture script can tap the same
  // signal into a MediaRecorder (see getRecordingStream) without
  // touching anything else here.
  private master: GainNode | null = null;
  private recordDest: MediaStreamAudioDestinationNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private sfxOut: GainNode | null = null;

  // The BGM: everything the current track plays goes through `trackGain` (so a
  // zone change can fade it out as a whole) into `musicBus` under the SFX.
  private musicBus: GainNode | null = null;
  private trackGain: GainNode | null = null;
  private lfoGain: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private synth: Synth | null = null;
  // The input of the zone's room for the sound effects (see startTrack).
  private sfxRoom: GainNode | null = null;
  // The current track's mixing board (see startTrack).
  private rig: Rig | null = null;
  private trackIndex = 0;
  private wantedTrack = 0;
  // The floor the hero is on (setFloor): the boss's track is the floor's.
  private floor = 1;
  private bossTrackNow(): number {
    return bossTrack(this.floor);
  }
  // A boss fight is on: its track plays instead of the zone's (see setBossFight).
  private bossFight = false;
  // A new piece on trial plays instead of either (see setTrial).
  private trial: number | null = null;
  private introBars = BARS_PER_SECTION;
  private musicStep = 0;
  private musicNextTime = 0;
  // Bumped whenever the track changes, so the old scheduler loop stops itself.
  private musicToken = 0;
  // The BGM played the way a Super Famicom would (Sfc.ts): an experiment, off unless asked for.
  private sfc = false;
  // The blend: the orchestra's own instruments, playing the Super Famicom take's arrangement in its short echo (an
  // experiment, off unless asked for).
  private blend = false;

  isSfc(): boolean {
    return this.sfc;
  }

  isBlend(): boolean {
    return this.blend;
  }

  // The Super Famicom take with its held timbres shaped after the reference albums' (an experiment; SfcSynth.ideal).
  private sfcIdeal = false;
  // (scripts/probe-parts-level.mjs measures the parts with the SFC take's balance off)
  balanceOff = false;
  setSfcIdeal(on: boolean): void {
    this.sfcIdeal = on;
    if (on) this.setSfc(true);
    if (this.synth instanceof SfcSynth && this.synth.ideal !== on && this.ctx && this.noise) {
      this.synth = this.sfcSynth(this.ctx, this.noise);
      this.startTrack(this.trackIndex, true);
    }
  }

  private sfcSynth(ctx: AudioContext, noise: AudioBuffer): SfcSynth {
    const s = new SfcSynth(ctx, noise);
    s.ideal = this.sfcIdeal;
    return s;
  }

  // The track at this index and what plays it (the Super Famicom take: the same notes, fewer players, sfcZone).
  private take(index: number): { track: Track; zone: ZoneSound } {
    const zone = PLAYLIST_SOUNDS[index];
    return { track: PLAYLIST[index], zone: this.sfc || this.blend ? sfcZone(zone) : zone };
  }

  // Switches the BGM between the orchestra as it is and the blend (setSfc's take off); the track starts again.
  setBlend(on: boolean): void {
    if (on === this.blend && !(on && this.sfc)) return;
    this.blend = on;
    const wasSfc = this.sfc;
    if (on) this.sfc = false;
    if (!this.ctx || !this.noise) return;
    if (wasSfc) this.synth = new Synth(this.ctx, this.noise);
    this.startTrack(this.trackIndex, true);
  }

  // Switches the BGM between the orchestra as it is and its Super Famicom take; the track starts again.
  setSfc(on: boolean): void {
    if (on === this.sfc) return;
    this.sfc = on;
    if (on) this.blend = false;
    if (!this.ctx || !this.noise) return;
    this.synth = on ? this.sfcSynth(this.ctx, this.noise) : new Synth(this.ctx, this.noise);
    this.startTrack(this.trackIndex, true);
  }

  // Browsers block audio until a user gesture; call this from the first
  // keydown (see InputHandler's onAnyKey) rather than at page load. A touch's
  // pointerdown is no such gesture, so a context made there starts suspended:
  // every later call resumes it (and one an iPhone suspended on its own).
  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state !== 'running') void this.ctx.resume();
      return;
    }
    // On an iPhone, Web Audio is silenced by the silent switch unless the page
    // says it plays media (Safari 16.4+).
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'playback';
    const AudioContextCtor =
      window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AudioContextCtor();
    this.master = this.ctx.createGain();
    // A limiter at the very end: a fight of many blows at once (and the music under it) would
    // otherwise add up past full scale and distort.
    this.limiter = this.ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -14;
    this.limiter.knee.value = 8;
    this.limiter.ratio.value = 14;
    this.limiter.attack.value = 0.002;
    this.limiter.release.value = 0.16;
    this.master.connect(this.limiter).connect(this.ctx.destination);
    // The sound effects go in a little under the music's own level.
    this.sfxOut = this.ctx.createGain();
    this.sfxOut.gain.value = 0.55;
    this.sfxOut.connect(this.master);
    this.musicBus = this.ctx.createGain();
    // The tracks are fuller than the SFX, so sit them well under.
    this.musicBus.gain.value = 0.45;
    this.musicBus.connect(this.master);
    this.musicDuck = this.ctx.createGain();
    this.musicDuck.connect(this.musicBus);
    this.noise = this.makeNoise(1);
    this.synth = this.sfc ? this.sfcSynth(this.ctx, this.noise) : new Synth(this.ctx, this.noise);
    this.startTrack(this.trial ?? (this.bossFight ? this.bossTrackNow() : this.wantedTrack), false);
  }

  // Which floor the hero is on: picks the zone's track, crossfading when it
  // changes. Safe to call before the audio is unlocked (it is picked up then).
  setFloor(floor: number): void {
    const index = floorTrack(floor);
    this.floor = floor;
    if (this.bossFight && this.ctx && this.trial === null && this.bossTrackNow() !== this.trackIndex) this.startTrack(this.bossTrackNow(), true);
    if (index === this.wantedTrack) return;
    this.wantedTrack = index;
    if (this.ctx && !this.bossFight && this.trial === null) this.startTrack(index, true);
  }

  // A boss fight begins (the boss's track crossfades in) or ends (back to the zone's).
  setBossFight(on: boolean): void {
    if (on === this.bossFight) return;
    this.bossFight = on;
    this.bossRage = false;
    this.rageJump = false;
    if (this.ctx && this.trial === null) this.startTrack(on ? this.bossTrackNow() : this.wantedTrack, true);
  }

  // The boss is raging (its HP under its rageAt, or its patience gone): its track goes on RAGE_TEMPO quicker and plays
  // only the theme and the last section, from the last section on at the next bar if it was in the intro or the bridge.
  private bossRage = false;
  private rageJump = false;
  setBossRage(on: boolean): void {
    if (on === this.bossRage) return;
    this.bossRage = on;
    this.rageJump = on;
  }
  private raging(): boolean {
    return this.bossRage && this.bossFight && this.trial === null && this.trackIndex === this.bossTrackNow();
  }
  // (at a bar line, while raging: out of the intro into the theme, out of the bridge into the last section)
  private rageForm(track: Track): void {
    const steps = stepsOf(track);
    if (this.musicStep % steps !== 0) return;
    const bars = 4 * BARS_PER_SECTION;
    const bar = Math.floor(this.musicStep / steps);
    const sec = Math.floor((bar % bars) / BARS_PER_SECTION);
    const start = bar - (bar % bars);
    if (this.rageJump) {
      this.rageJump = false;
      if (sec === 0 || sec === 2) this.musicStep = (start + 3 * BARS_PER_SECTION) * steps;
      return;
    }
    if (sec === 0 || sec === 2) this.musicStep = (start + (sec + 1) * BARS_PER_SECTION) * steps;
  }

  // (at a bar line: over the bars of the intro that are left out, see setTrial)
  private skipIntro(track: Track): void {
    const steps = stepsOf(track);
    if (this.musicStep % steps !== 0) return;
    const bar = (this.musicStep / steps) % (4 * BARS_PER_SECTION);
    const from = BARS_PER_SECTION - this.introBars;
    if (bar < from) this.musicStep += (from - bar) * steps;
  }

  // --- the jingles ---------------------------------------------------------------------------------

  // Between the tracks and the music bus: held down under a jingle, silent after the hero's fall (musicBack).
  private musicDuck: GainNode | null = null;
  private silenced = false;
  private lastJingle = new Map<JingleKind, number>();

  private duck(level: number, hold: number, back: number): void {
    const g = this.musicDuck;
    const ctx = this.ctx;
    if (!g || !ctx) return;
    const now = ctx.currentTime;
    g.gain.cancelScheduledValues(now);
    g.gain.setValueAtTime(g.gain.value, now);
    g.gain.linearRampToValueAtTime(level, now + 0.12);
    if (!Number.isFinite(hold)) return;
    g.gain.setValueAtTime(level, now + 0.12 + hold);
    g.gain.linearRampToValueAtTime(1, now + 0.12 + hold + back);
  }

  // After the fall (or a clear), the music comes back (a new run, or going on down).
  musicBack(): void {
    if (!this.silenced) return;
    this.silenced = false;
    this.duck(1, 0, 1.5);
  }

  // Plays a jingle on the zone's band, holding the music down under it (`delay` s from now).
  jingle(kind: JingleKind, delay = 0): void {
    const ctx = this.ctx;
    const synth = this.synth;
    const rig = this.rig;
    if (!ctx || !synth || !rig || !this.musicBus) return;
    const now = ctx.currentTime;
    // (a second title in the same moment is not a second fanfare)
    if (now - (this.lastJingle.get(kind) ?? -99) < 2.5) return;
    this.lastJingle.set(kind, now);
    const j = JINGLES[kind];
    const { track } = this.take(this.trackIndex);
    const zone = rig.zone;
    const sfc = synth instanceof SfcSynth;
    const length = jingleSeconds(j);
    const t0 = now + 0.05 + delay;
    if (kind === 'down') {
      this.silenced = true;
      this.duck(0, Infinity, 0);
    } else if (kind === 'clear') {
      this.silenced = true;
      this.duck(0, Infinity, 0);
      // (the clear: the music comes back on its own a little after the fanfare)
      window.setTimeout(() => this.musicBack(), (delay + length + 2.5) * 1000);
    } else if (!this.silenced) this.duck(j.duck, delay + length, 1.2);

    const out = ctx.createGain();
    out.gain.value = j.vol * zone.level;
    out.connect(this.musicBus);
    const room = ctx.createConvolver();
    room.buffer = sfc ? sfcEchoImpulse(ctx, 0.064, Math.pow(0.001, 0.064 / 1.2), 4000) : synth.impulse(2.4, 4000, true);
    const send = ctx.createGain();
    const wet = ctx.createGain();
    wet.gain.value = sfc ? 0.45 : 0.35;
    send.connect(room).connect(wet).connect(out);
    window.setTimeout(() => {
      out.disconnect();
      send.disconnect();
      room.disconnect();
      wet.disconnect();
    }, (delay + length + 4) * 1000);

    const leadOctave = zone.orch?.leadOctave ?? 0;
    const pitch = (p: number): number => (j.major ? track.root + p : scaleNote(track, p));
    const lows = sfc ? lowVoice(track, zone) : zone.bass;
    j.notes.forEach(([at, len, part, ...ps], i) => {
      ps.forEach((p, k) => {
        const voice: Voice = part === 'lead' ? zone.lead : part === 'pad' ? zone.pad : part === 'bass' ? lows : 'trumpets';
        // (the trumpets in unison with the tune where it is at its own pitch)
        const midi = part === 'lead' ? pitch(p) + 12 + leadOctave : part === 'horn' ? pitch(p) + 12 : part === 'pad' ? pitch(p) : pitch(p) - 12;
        const vol =
          part === 'lead' ? track.lead.vol * zone.trim.lead
          : part === 'horn' ? track.lead.vol * 1.1
          : part === 'pad' ? track.pad.vol * zone.trim.pad * (sfc ? SFC_CHORD : 1)
          : track.bass.vol * (lows === zone.bass ? zone.trim.bass : LOW_TRIM);
        synth.note(voice, {
          layer: part === 'horn' ? 'lead' : part,
          line: `jingle ${part} ${k}`,
          prio: 8,
          freq: midiToFreq(midi),
          t: t0 + at * j.beat,
          dur: len * j.beat * (i === j.notes.length - 1 || len >= 4 ? 1 : 0.92),
          vol,
          dest: out,
          verb: send,
          release: len >= 4 ? 0.8 : 0.25,
          vowel: zone.vowel,
          pan: part === 'pad' ? (k - (ps.length - 1) / 2) * 0.3 : 0,
          cutoff: part === 'bass' ? track.bass.cutoff : part === 'pad' ? track.pad.cutoff : undefined,
        });
      });
    });
  }

  // Plays the `n`th new piece on trial (TracksNew.ts, from 0) whatever the floor, or (null) goes back to the floor's.
  // `introBars`: only the last so many bars of its eight-bar intro are played, at the start and each time round.
  setTrial(n: number | null, introBars = BARS_PER_SECTION): void {
    const index = n === null ? null : FIRST_NEW_TRACK + n;
    if (index === this.trial) return;
    this.introBars = introBars;
    this.trial = index;
    if (this.ctx) this.startTrack(index ?? (this.bossFight ? this.bossTrackNow() : this.wantedTrack), true);
  }

  // For the measuring scripts: jump the current track to the start of a bar of its 32-bar form.
  seekBar(bar: number): void {
    this.musicStep = Math.max(0, Math.floor(bar)) * stepsOf(this.take(this.trackIndex).track);
  }

  private makeNoise(seconds: number): AudioBuffer {
    const ctx = this.ctx as AudioContext;
    const size = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  private startTrack(index: number, crossfade: boolean): void {
    const ctx = this.ctx;
    const synth = this.synth;
    if (!ctx || !this.musicBus || !synth) return;
    const now = ctx.currentTime;

    // Let the old track ring out under a fade instead of cutting off.
    const old = this.trackGain;
    if (old) {
      old.gain.cancelScheduledValues(now);
      old.gain.setValueAtTime(old.gain.value, now);
      old.gain.linearRampToValueAtTime(0, now + (crossfade ? FADE_OUT_SECONDS : 0.05));
      window.setTimeout(() => old.disconnect(), (FADE_OUT_SECONDS + 0.5) * 1000);
    }

    const { track, zone } = this.take(index);
    this.trackIndex = index;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(1, now + (crossfade ? FADE_OUT_SECONDS * 0.6 + FADE_IN_SECONDS : 0.6));
    gain.connect(this.musicDuck ?? this.musicBus);
    this.trackGain = gain;

    // The track's mixing board: everything it plays goes into `bus`, through the zone's grit and
    // muffling (if any) and its level, into `gain`. The room (a convolution reverb) and the echo
    // return into the bus; each layer sends to them by its own amount.
    const bus = ctx.createGain();
    const owned: AudioNode[] = [bus];
    let tail: AudioNode = bus;
    if (zone.drive) {
      const grit = synth.shaper(zone.drive);
      tail.connect(grit);
      tail = grit;
      owned.push(grit);
    }
    if (zone.lowpass) {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = zone.lowpass;
      tail.connect(lp);
      tail = lp;
      owned.push(lp);
    }
    const sfc = synth instanceof SfcSynth;
    const blend = this.blend && !sfc;
    if (sfc) {
      // (the soft top of the console's output, its interpolation and filters; but the reference cartridges are brighter
      // than our takes above 2.5 kHz, by 7 dB, so most of it is given back)
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 10000;
      lp.Q.value = 0.5;
      const shelf = ctx.createBiquadFilter();
      shelf.type = 'highshelf';
      shelf.frequency.value = 3000;
      shelf.gain.value = 6;
      // (and they have 3 dB less under 120 Hz)
      const floor = ctx.createBiquadFilter();
      floor.type = 'lowshelf';
      floor.frequency.value = 110;
      floor.gain.value = -3;
      tail.connect(floor).connect(shelf).connect(lp);
      tail = lp;
      owned.push(shelf, floor);
      owned.push(lp);
    }
    if (blend) {
      const shelf = ctx.createBiquadFilter();
      shelf.type = 'highshelf';
      shelf.frequency.value = 2500;
      shelf.gain.value = BLEND_BRIGHT;
      tail.connect(shelf);
      tail = shelf;
      owned.push(shelf);
    }
    const level = ctx.createGain();
    level.gain.value = zone.level;
    const expression = ctx.createGain();
    tail.connect(expression).connect(level).connect(gain);
    owned.push(level, expression);
    let strings: GainNode = bus;
    if (zone.orch && !sfc) strings = synth.ensemble(bus, owned);
    else if (zone.orch) {
      // (no ensemble on the console; the strings are only brought up as loud as it would have made them)
      const lift = ctx.createGain();
      lift.gain.value = 1.45;
      lift.connect(bus);
      owned.push(lift);
      strings = lift;
    }

    const room = ctx.createConvolver();
    // The console had no hall, only its echo.
    // The reference cartridges' echo, measured (scripts/.sfc-ideal, power cepstrum): 40-96 ms apart, in the chip's 16 ms
    // steps -- so close that it does not repeat a note but thickens it, as if more players held it. The same here: 48 ms
    // in a quick track, 96 in the largest halls, 64 elsewhere, dying away in half the room's time (at most 2.2 s).
    const echoDelay = zone.space.seconds >= 4.2 ? 0.096 : track.tempo >= 132 ? 0.048 : 0.064;
    const echoTail = Math.min(2.2, zone.space.seconds * 0.5);
    const echoImpulse = (): AudioBuffer => sfcEchoImpulse(ctx, echoDelay, Math.pow(0.001, echoDelay / echoTail), Math.min(zone.space.damp, 4000));
    room.buffer = sfc
      ? echoImpulse()
      : synth.impulse(blend ? Math.min(zone.space.seconds, BLEND_HALL_SECONDS) : zone.space.seconds, zone.space.damp, !!zone.orch);
    const roomIn = ctx.createGain();
    const roomWet = ctx.createGain();
    // (the console's echo was laid on thick: most of the room the old orchestral cartridges had)
    roomWet.gain.value = zone.space.mix * (sfc ? 1.3 : blend ? BLEND_HALL : 1);
    roomIn.connect(room).connect(roomWet).connect(bus);
    owned.push(room, roomIn, roomWet);
    // (the blend: a smaller hall, and the console's short echo beside it)
    if (blend) {
      const echo = ctx.createConvolver();
      echo.buffer = echoImpulse();
      const echoWet = ctx.createGain();
      echoWet.gain.value = zone.space.mix * BLEND_ECHO;
      roomIn.connect(echo).connect(echoWet).connect(bus);
      owned.push(echo, echoWet);
    }
    const send = (amount: number): GainNode => {
      const g = ctx.createGain();
      g.gain.value = amount;
      g.connect(roomIn);
      owned.push(g);
      return g;
    };
    // The same room for the sound effects, which go to the master and not through the track (so a
    // zone change does not fade them): a cave rings, a machine hall barely does, water muffles.
    if (this.master) {
      const sfxIn = ctx.createGain();
      const sfxRoom = ctx.createConvolver();
      sfxRoom.buffer = synth.impulse(Math.min(zone.space.seconds, 2.6), zone.space.damp);
      const sfxWet = ctx.createGain();
      sfxWet.gain.value = Math.min(0.7, zone.space.mix);
      sfxIn.connect(sfxRoom);
      let wetTail: AudioNode = sfxRoom;
      if (zone.lowpass) {
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = zone.lowpass;
        sfxRoom.connect(lp);
        wetTail = lp;
        owned.push(lp);
      }
      wetTail.connect(sfxWet).connect(this.sfxOut ?? this.master);
      const previous = this.sfxRoom;
      this.sfxRoom = sfxIn;
      owned.push(sfxIn, sfxRoom, sfxWet);
      // the old room lets its tail ring out
      if (previous) window.setTimeout(() => previous.disconnect(), 3000);
    }
    const drums = ctx.createGain();
    drums.connect(bus);
    owned.push(drums);
    // (an orchestra's tune is kept drier, so that what plays it is heard plainly)
    const verb = { pad: send(0.9), arp: send(0.7), lead: send(zone.orch ? 0.5 : 0.8), amb: send(1) };
    const drumSend = send(0.22);
    drums.connect(drumSend);

    // An echo shared by the arpeggio and the lead: a dotted-eighth delay with
    // a darkening feedback loop.
    const beat = 60 / track.tempo;
    const delay = ctx.createDelay(2);
    delay.delayTime.value = beat * 0.75;
    const feedback = ctx.createGain();
    feedback.gain.value = track.delay.feedback;
    const damp = ctx.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 2400;
    const wet = ctx.createGain();
    // (with the console's echo in the room, no second echo)
    wet.gain.value = sfc || blend ? 0 : track.delay.mix;
    const send0 = ctx.createGain();
    send0.connect(delay);
    delay.connect(damp).connect(feedback).connect(delay);
    damp.connect(wet).connect(bus);
    this.rig = { zone, bus, strings, expression, drums, echo: send0, verb };
    // The singers' samples, made a few at a time while the track starts rather than on the beat that first needs one.
    if (synth instanceof SfcSynth) {
      const o = zone.orch;
      const layers: Array<[NoteOpts['layer'], Voice | undefined]> = [
        ['pad', zone.pad], ['bass', lowVoice(track, zone)], ['arp', zone.arp], ['lead', zone.lead],
        ['lead', o?.answer?.voice], ...(o?.harmony ?? []).map((h): [NoteOpts['layer'], Voice] => ['lead', h.voice]),
        ['lead', this.sfcIdeal ? DOUBLE[zone.lead]?.voice : undefined],
      ];
      if (o?.counter) layers.push(['lead', o.counter.voice]);
      // (the clear's fanfare has trumpets in it, whatever the zone)
      layers.push(['lead', 'trumpets']);
      synth.prepare(layers.map(([layer, voice]) => ({ voice, layer, vowel: zone.vowel })));
      synth.partGain = this.balanceOff ? {} : sfcBalance(PLAYLIST.indexOf(track), zone);
      if (track.perc) synth.preparePerc([...new Set(track.perc.map((p) => p.voice))]);
    } else if (this.synth) {
      const sung = [zone.pad, zone.bass, zone.arp, zone.lead, ...(zone.orch?.harmony ?? []).map((h) => h.voice), zone.orch?.answer?.voice, zone.orch?.crown?.voice];
      const vowel = zone.vowel ?? 'ah';
      if (sung.includes('choir') || sung.includes('malechoir')) this.synth.prepareVoices('male', vowel);
      if (sung.includes('choir') || sung.includes('soprano')) this.synth.prepareVoices('female', vowel);
    }

    // One slow LFO shared by the lead notes for vibrato (cents).
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 5.2;
    const lfoGain = ctx.createGain();
    // A wide vibrato just sounds out of tune, so the depth is capped.
    lfoGain.gain.value = Math.min(track.lead.vibrato, 7) * (this.blend && !(synth instanceof SfcSynth) ? BLEND_VIBRATO : 1);
    lfo.connect(lfoGain);
    lfo.start(now);
    this.lfoGain = lfoGain;

    const drone = track.drone ? this.playDrone(track, gain, now) : [];

    const token = ++this.musicToken;
    this.musicStep = 0;
    this.musicNextTime = now + (crossfade ? 0.2 : 0.05);
    this.scheduleMusic(token, [lfo, ...drone, ...owned, delay, feedback, damp, wet, send0, lfoGain]);
  }

  // A sustained sub tone under the whole track (the last zone).
  private playDrone(track: Track, dest: AudioNode, t: number): OscillatorNode[] {
    const ctx = this.ctx as AudioContext;
    const f = midiToFreq(track.root - 24);
    const out: OscillatorNode[] = [];
    // the root and its octave: a drone sits under every chord, so it must not add a note of its own
    for (const [ratio, vol] of [[1, 1], [2, 0.5]] as const) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f * ratio;
      g.gain.value = (track.drone ?? 0) * vol;
      osc.connect(g).connect(dest);
      osc.start(t);
      out.push(osc);
    }
    return out;
  }

  private scheduleMusic(token: number, owned: AudioNode[]): void {
    const ctx = this.ctx;
    if (!ctx) return;
    if (token !== this.musicToken) {
      // Superseded: stop what only this track owned once its fade is done.
      window.setTimeout(() => {
        for (const n of owned) {
          if (n instanceof OscillatorNode) {
            try {
              n.stop();
            } catch {
              // already stopped
            }
          }
          n.disconnect();
        }
      }, (FADE_OUT_SECONDS + 1.5) * 1000);
      return;
    }
    const track = this.take(this.trackIndex).track;
    const rage = this.raging();
    const stepSeconds = 60 / (track.tempo * (rage ? RAGE_TEMPO : 1)) / 4; // 16th notes
    // Look ahead a little at a time and schedule notes with the AudioContext's
    // own clock (not setTimeout's), so the tempo doesn't drift from timer jitter.
    while (this.musicNextTime < ctx.currentTime + 0.25) {
      if (rage) this.rageForm(track);
      this.skipIntro(track);
      this.scheduleStep(track, this.musicStep, this.musicNextTime, stepSeconds);
      this.musicNextTime += stepSeconds;
      this.musicStep++;
    }
    window.setTimeout(() => this.scheduleMusic(token, owned), 90);
  }

  private scheduleStep(track: Track, step: number, t0: number, stepSeconds: number): void {
    const rig = this.rig;
    const synth = this.synth;
    if (!rig || !synth) return;
    const zone = rig.zone;
    let form = this.forms.get(track);
    if (!form) {
      form = buildForm(track);
      this.forms.set(track, form);
    }
    const steps = stepsOf(track);
    const beat = track.meter?.beat ?? 4;
    const formBar = Math.floor(step / steps) % (form.length * BARS_PER_SECTION);
    const sec = form[Math.floor(formBar / BARS_PER_SECTION)];
    const bar = formBar % BARS_PER_SECTION;
    const s = step % steps;
    const chord = sec.chords[bar];
    const v = track.variation;
    const orch = zone.orch;
    const desk = (voice: Voice): GainNode => (STRING_VOICES.has(voice) ? rig.strings : rig.bus);
    // Swing: the off-beat eighth falls late (a third of a beat at full swing, as in a triplet shuffle) and the
    // sixteenth after it follows.
    const swing = track.meter?.swing ?? 0;
    const t = t0 + (s % 4 === 2 ? swing * stepSeconds * 0.667 : s % 2 === 1 ? swing * stepSeconds * 0.333 : 0);

    // (the Super Famicom take: the low line and the two inner voices of its arrangement, sfcScore, and the band's breath)
    // (and the blend plays the same arrangement on the orchestra's instruments)
    const sfc = synth instanceof SfcSynth || this.blend;
    const breath = sfc ? phrase(bar, s, steps) : 1;
    if (sfc) {
      const score = sfcScore(track, zone)[formBar];
      const low = lowVoice(track, zone);
      // (the trial with the reference albums' timbres plays them as the albums do: the low line and the chord falling
      // away a little after they are struck, so that the band swells and ebbs with the rhythm)
      const pulse = this.sfcIdeal;
      const lowAt = (x: number): ScoreNote | undefined => score.low.find((n) => n.s === x);
      for (const n of score.low) {
        if (n.s !== s) continue;
        synth.note(low, {
          layer: 'bass',
          line: 'low',
          prio: 6,
          freq: midiToFreq(n.midi),
          t,
          dur: stepSeconds * n.held * (pulse ? 0.9 : 0.95),
          fall: pulse ? PULSE_LOW : undefined,
          vol: track.bass.vol * (low === zone.bass ? zone.trim.bass : LOW_TRIM) * Math.pow(10, ((this.blend ? BLEND_LOW_DB : SFC_LOW_DB)[PLAYLIST.indexOf(track)] ?? 0) / 20) * n.k * breath,
          dest: desk(low),
          verb: rig.verb.pad,
          cutoff: track.bass.cutoff,
        });
      }
      for (const n of score.inner) {
        // (in the trial: struck again with the low line on each beat it is held over)
        // (held through: a chord struck again under every beat chopped itself off and crowded the tune)
        const restrike = (x: number): boolean => x === n.s;
        if (pulse ? !(s >= n.s && s < n.s + n.held && restrike(s)) : n.s !== s) continue;
        let held = n.held;
        if (pulse) {
          held = 1;
          while (s + held < n.s + n.held && !restrike(s + held)) held++;
        }
        const accent = pulse ? (lowAt(s)?.k ?? 0.9) : 1;
        synth.note(zone.pad, {
          layer: 'pad',
          line: `inner ${n.v}`,
          prio: 4.5,
          freq: midiToFreq(n.midi),
          t,
          dur: stepSeconds * held * (pulse ? 0.92 : 1),
          fall: pulse ? PULSE_CHORD : undefined,
          vol: track.pad.vol * zone.trim.pad * (this.blend ? BLEND_CHORD : SFC_CHORD) * breath * accent * (pulse ? PULSE_CHORD_VOL : 1),
          dest: desk(zone.pad),
          verb: rig.verb.pad,
          pan: (n.v ? 0.3 : -0.3) * zone.width,
          cutoff: track.pad.cutoff,
          vowel: zone.vowel,
        });
      }
      const counter = zone.orch?.counter;
      if (counter)
        for (const n of score.counter) {
          if (n.s !== s) continue;
          const len = stepSeconds * n.held;
          synth.note(counter.voice, {
            layer: 'lead',
            line: 'harmony',
            prio: 4.6,
            freq: midiToFreq(n.midi),
            t,
            dur: n.free ? len * 0.97 : len,
            release: n.free ? Math.min(1, 0.15 + 0.6 * len) : undefined,
            vol: track.lead.vol * zone.trim.lead * counter.vol * COUNTER_VOL * n.k * breath,
            dest: desk(counter.voice),
            echo: rig.echo,
            verb: rig.verb.lead,
            pan: -0.2 * zone.width,
            vibrato: this.lfoGain,
            vowel: zone.vowel,
          });
        }
    }

    // Pad: the chord (root, third, fifth, and the root again an octave up),
    // held for the bar and re-struck on each downbeat, spread across the stereo field.
    if (!sfc && s === 0) {
      [0, 2, 4, 7].forEach((offset, i) => {
        synth.note(zone.pad, {
          layer: 'pad',
          freq: midiToFreq(scaleNote(track, chord + offset) - 12),
          t,
          dur: stepSeconds * steps,
          vol: track.pad.vol * zone.trim.pad,
          dest: desk(zone.pad),
          verb: rig.verb.pad,
          pan: (i - 1.5) * 0.28 * zone.width,
          cutoff: track.pad.cutoff,
          vowel: zone.vowel,
        });
      });
    }

    // What the melody has to sit with: the chord, and the bass's root.
    const against = [0, 2, 4, 7].map((o) => scaleNote(track, chord + o) - 12);
    against.push(scaleNote(track, chord) - 24);

    const bassLine = sec.alt ? v.bass : track.bass.pattern;
    const bassDeg = sfc ? null : bassLine[s];
    if (bassDeg !== null && bassDeg !== undefined) {
      const bassAbs = avoidClash(track, chord + bassDeg, -24, against);
      // (a bow holds the note until the next one)
      let held = 1;
      while (orch && held < 8 && s + held < steps && bassLine[s + held] === null) held++;
      synth.note(zone.bass, {
        layer: 'bass',
        freq: midiToFreq(scaleNote(track, bassAbs) - 24),
        t,
        dur: stepSeconds * (orch ? held * 0.94 : 1.7),
        vol: track.bass.vol * zone.trim.bass,
        dest: desk(zone.bass),
        verb: orch ? rig.verb.pad : undefined,
        cutoff: track.bass.cutoff,
      });
    }

    // The arpeggio ping-pongs between the speakers.
    const arpDeg = bar >= sec.arpFrom ? (sec.alt ? v.arp : track.arp.pattern)[s] : null;
    if (arpDeg !== null && arpDeg !== undefined) {
      const arpAbs = arpNote(track, zone, sec, bar, chord, arpDeg, s, against);
      if (arpAbs !== null) synth.note(zone.arp, {
        layer: 'arp',
        line: 'arp',
        freq: midiToFreq(scaleNote(track, arpAbs) + track.arp.octave),
        t,
        dur: stepSeconds * 2.2,
        vol: track.arp.vol * zone.trim.arp * breath,
        dest: desk(zone.arp),
        echo: orch ? null : rig.echo,
        verb: rig.verb.arp,
        pan: (s % 2 ? 1 : -1) * 0.4 * zone.width,
      });
    }

    // Lead: the notes of the tune that start on this step (tuneOf: written in eighths or in sixteenths).
    if (sec.leadBank !== null && bar >= sec.leadFrom) {
      const notes = tuneOf(track, sec.leadBank, bar);
      const n = notes.find((x) => x.s === s);
      if (n) {
        // (the Super Famicom take plays each note with its own strength and echo: strength, echoShare)
        const k = sfc ? strength(track, sec, bar, n, notes) : 1;
        const wet = sfc ? echoShare(sec, bar, n, n === notes[notes.length - 1]) : undefined;
        const parts = melodyParts(track, zone, sec, bar, chord, n, against);
        // (the Super Famicom take: a note the next one follows straight on is held to it, so the line sings on; one
        // before a rest is let go and rings out, the longer it was the longer it rings)
        const gap = sfc ? tuneGap(track, form, formBar, n, notes) : 0;
        const dur = !sfc ? stepSeconds * n.len * 0.92 : gap === 0 ? stepSeconds * n.len : stepSeconds * n.len * (n.len <= 2 ? 0.85 : 0.97);
        const release = sfc && gap > 0 ? Math.min(1, 0.15 + 0.6 * n.len * stepSeconds) : undefined;
        const second = sec.weight === 3 || (sec.weight === 2 && bar >= BARS_PER_SECTION / 2);
        if (this.sfcIdeal && second && parts[0]) {
          // (where the tune has been handed to another instrument, its own goes on with it; elsewhere a second one)
          const handed = parts[0].voice !== zone.lead && orch?.answer;
          const d = handed ? { voice: zone.lead, octave: (orch?.leadOctave ?? 0) - orch.answer!.octave, trim: zone.trim.lead } : DOUBLE[zone.lead];
          if (d) parts.splice(1, 0, { voice: d.voice, midi: parts[0].midi + d.octave, vol: (DOUBLE_VOL * d.trim) / zone.trim.lead, double: true });
        }
        for (const [i, part] of parts.entries()) {
          synth.note(part.voice, {
            layer: 'lead',
            // (the tune itself is never dropped; the line the zone pairs with it -- its first line in harmony, or a loud one
            // such as the men under the throne's violins -- goes before the held chord, the rest after it; the Super
            // Famicom take has a channel for each)
            prio: i === 0 ? 7 : part.voice === orch?.harmony?.[0]?.voice || part.vol >= 1 ? 4.6 : 4,
            line: sfc ? (i === 0 ? 'tune' : part.double ? 'double' : 'chorus') : undefined,
            freq: midiToFreq(part.midi),
            t,
            dur,
            release,
            vol: track.lead.vol * zone.trim.lead * part.vol * k * breath * (this.sfcIdeal && part.voice === 'malechoir' ? MALE_LIFT : 1),
            dest: desk(part.voice),
            echo: orch && !orch.echo ? null : rig.echo,
            verb: rig.verb.lead,
            wet,
            pan: (part.double ? -0.25 : 0.15) * zone.width,
            vibrato: this.lfoGain,
            vowel: zone.vowel,
          });
        }
      }
    }

    if (orch) this.orchestrate(orch, track, sec, bar, s, t, stepSeconds, rig, synth, desk);

    // Drums, in the zone's own kit: the intro keeps to a light kick and quarter-note hats, the
    // bridge goes half-time, and the sections that end a theme roll into the next one on a snare
    // fill and a cymbal.
    const d = track.drums;
    const kit = zone.kit;
    const dv = zone.trim.drums;
    const hasSnare = d.snare.includes('x');
    const kickOn = sec.drums === 'half' ? s === 0 : d.kick[s] === 'x';
    // (the timpani stay in their own range, and come down to the root of the chord or as near as they get)
    const timp = 41 + (((scaleNote(track, chord) % 12) + 12 - 5) % 12);
    if (kickOn) synth.kick(kit, t, 0.28 * d.vol * dv, rig.drums, midiToFreq(timp));
    if (sec.drums === 'full' && d.snare[s] === 'x') synth.snare(kit, t, 0.11 * d.vol * dv, rig.drums);
    if (sec.drums === 'half' && hasSnare && s === (track.meter?.half ?? steps / 2)) synth.snare(kit, t, 0.11 * d.vol * dv, rig.drums);
    if (d.hat[s] === 'x' && (sec.drums !== 'light' || s % beat === 0)) {
      synth.hat(kit, t, (s % beat === 0 ? 0.05 : 0.032) * d.vol * dv * (sec.drums === 'light' ? 0.7 : 1), rig.drums);
    }
    if (sec.fill && bar === BARS_PER_SECTION - 1 && s >= steps - 4) {
      synth.snare(kit, t, (0.05 + 0.025 * (s - (steps - 4))) * d.vol * dv, rig.drums);
    }
    // A timpani roll into the next section, swelling.
    if (kit === 'orch' && bar === BARS_PER_SECTION - 1 && s >= steps - 6) {
      const swell = 0.05 + 0.02 * (s - (steps - 6));
      synth.timpani(t, midiToFreq(timp), swell * d.vol * dv, rig.drums);
      synth.timpani(t + stepSeconds / 2, midiToFreq(timp), swell * d.vol * dv * 0.85, rig.drums);
    }
    if (s === 0 && bar === 0 && step > 0) synth.crash(kit, t, 0.07 * d.vol * dv, rig.drums, midiToFreq(track.root));
    // The percussion: the strokes of each line that fall within this step, at their own places in it.
    for (const line of track.perc ?? []) {
      if (line.in && !line.in.includes('itbl'[Math.floor(formBar / BARS_PER_SECTION)])) continue;
      const bars = line.bars ?? 1;
      const per = line.pattern.length / bars;
      const from = (bar % bars) * per;
      for (let i = Math.ceil((s * per) / steps - 1e-6); i < ((s + 1) * per) / steps - 1e-6; i++) {
        const k = PERC_STROKE[line.pattern[from + i]];
        if (!k) continue;
        const at = per === steps ? t : t0 + ((i * steps) / per - s) * stepSeconds;
        synth.perc(line.voice, at, PERC_VOL * (line.vol ?? 1) * k * dv, rig.drums);
      }
    }

    for (const kind of Array.isArray(zone.ambience) ? zone.ambience : [zone.ambience]) this.ambience(kind, track, sec, chord, bar, s, t, stepSeconds, rig, synth);
  }
  private forms = new WeakMap<Track, Section[]>();
  // Where the horns' line got to (a MIDI note).
  private hornNote = 0;

  // What an orchestra's zone adds to the four layers, more of it the heavier the section (Section.weight): the swell over
  // the form, the chord an octave up and held low, the inner line, the short brass chords, and the run into a big entry.
  private orchestrate(
    orch: Orchestration,
    track: Track,
    sec: Section,
    bar: number,
    s: number,
    t: number,
    stepSeconds: number,
    rig: Rig,
    synth: Synth,
    desk: (voice: Voice) => GainNode,
  ): void {
    const zone = rig.zone;
    const steps = stepsOf(track);
    const chord = sec.chords[bar];
    const barSeconds = stepSeconds * steps;
    const volume = track.pad.vol * zone.trim.pad;
    const last = bar === BARS_PER_SECTION - 1;

    if (s === 0) {
      const swell = rig.expression.gain;
      if (sec.weight < 2 && bar >= BARS_PER_SECTION - 2) swell.setTargetAtTime(1, t, barSeconds * 0.7);
      else swell.setTargetAtTime(EXPRESSION[sec.weight], t, 0.25);
    }
    if (s === 0 && sec.weight >= 2 && orch.upper) {
      [7, 9, 11].forEach((offset, i) => {
        synth.note(orch.upper as Voice, {
          layer: 'pad',
          freq: midiToFreq(scaleNote(track, chord + offset) - 12),
          t,
          dur: barSeconds,
          vol: volume * 0.8,
          prio: 1,
          dest: desk(orch.upper as Voice),
          verb: rig.verb.pad,
          pan: (i - 1) * 0.5,
        });
      });
    }
    if (s === 0 && sec.weight >= 1 && orch.low) {
      synth.note(orch.low, {
        layer: 'pad',
        freq: midiToFreq(scaleNote(track, chord) - 24),
        t,
        dur: barSeconds,
        vol: volume * 1.6,
        dest: desk(orch.low),
        verb: rig.verb.pad,
      });
    }

    // The inner line: each half bar the note of the chord nearest the last one (but not the same, if it can move).
    const halfBar = steps === STEPS_PER_BAR ? steps / 2 : steps;
    if (orch.horns && s % halfBar === 0 && (sec.weight > 0 || bar >= BARS_PER_SECTION / 2)) {
      const home = track.root + 5;
      const tones = [0, 2, 4].map((o) => {
        const m = scaleNote(track, chord + o) - 12;
        return m + 12 * Math.round((home - m) / 12);
      });
      const from = this.hornNote || home;
      const distance = (m: number): number => Math.abs(m - from) + (m === from ? 3 : 0);
      this.hornNote = tones.reduce((a, b) => (distance(b) < distance(a) ? b : a));
      synth.note(orch.horns, {
        layer: 'pad',
        freq: midiToFreq(this.hornNote),
        t,
        dur: stepSeconds * halfBar * 0.97,
        vol: volume * 1.3,
        dest: desk(orch.horns),
        verb: rig.verb.pad,
      });
    }

    if (orch.stabs && sec.weight >= 2 && orch.stabs.pattern[s] === 'x') {
      for (const offset of [0, 2, 4]) {
        synth.note(orch.stabs.voice, {
          layer: 'lead',
          freq: midiToFreq(scaleNote(track, chord + offset) - 12),
          t,
          dur: stepSeconds * 1.6,
          vol: orch.stabs.vol * zone.trim.lead,
          prio: 1,
          dest: desk(orch.stabs.voice),
          verb: rig.verb.lead,
        });
      }
    }

    // Up into the theme, from the intro and from the bridge: a cymbal, and a run over the last half of the bar.
    if (last && sec.weight < 2 && s === steps / 2) {
      const span = stepSeconds * (steps / 2);
      synth.cymbalRise(t, span, 0.05, rig.drums);
      if (orch.run) {
        for (let i = 0; i < RUN_NOTES; i++) {
          synth.note(orch.run, {
            layer: 'arp',
            freq: midiToFreq(scaleNote(track, chord - 3 + i)),
            t: t + (span * i) / RUN_NOTES,
            dur: 0.5,
            vol: 0.018 + 0.03 * (i / RUN_NOTES),
            dest: rig.bus,
            verb: rig.verb.arp,
            pan: -0.5,
          });
        }
      }
    }
  }

  // The zone's weather and small noises: wind, thunder, drips, bubbles, crackling embers, bone clicks,
  // steam, a distant toll, chimes. Scattered at random, so they never repeat in step with the music.
  private ambience(kind: Ambience, track: Track, sec: Section, chord: number, bar: number, s: number, t: number, stepSeconds: number, rig: Rig, synth: Synth): void {
    const bus = rig.bus;
    const room = rig.verb.amb;
    const roll = (p: number): boolean => Math.random() < p;
    switch (kind) {
      case 'wind':
        if (s === 0 && bar % 2 === 0) synth.swell(t, stepSeconds * stepsOf(track) * 2, 0.035, 520, 'bandpass', bus, room);
        break;
      // (a strike on the entry of the theme and of the last section, and now and then between)
      case 'thunder':
        if (s === 0 && ((bar === 0 && sec.weight >= 2) || (bar % 4 === 2 && roll(0.45)))) synth.thunder(t, 0.3, bus, room);
        break;
      case 'rain':
        if (s === 0) synth.swell(t, stepSeconds * stepsOf(track) * 2, 0.018, 4200, 'highpass', bus, null);
        break;
      case 'ice':
        if (roll(0.012)) synth.iceCrack(t, 0.12, bus, room);
        break;
      case 'pickaxe':
        if (s % 2 === 0 && roll(0.06)) synth.pickaxe(t, 0.07, bus, room);
        break;
      // (a press on the beats of the bar, a clank, and the gears ticking in eighths; in the intro only the gears)
      case 'machine': {
        const beat = track.meter?.beat ?? 4;
        if (sec.weight > 0 && s % (beat * 2) === 0) synth.machine(t, 'press', 0.1, bus, room);
        if (sec.weight > 0 && s === beat * 3) synth.machine(t, 'clank', 0.06, bus, room);
        if (s % 2 === 1) synth.machine(t, 'tick', 0.06, bus, null);
        break;
      }
      case 'sonar':
        if (s === 0 && bar % 4 === 0) synth.sonar(t, 0.035, bus, room);
        break;
      case 'twinkle':
        if (roll(0.04)) synth.twinkle(t, 0.05, bus, room, false);
        if (s === 0 && bar % 8 === 5 && roll(0.6)) synth.twinkle(t, 0.06, bus, room, true);
        break;
      case 'heartbeat':
        if (s === 0) synth.heartbeat(t, 0.12, bus);
        break;
      case 'rattle':
        if (roll(0.012)) synth.rattle(t, 0.18, bus, room);
        break;
      case 'zills':
        if (sec.weight >= 2 && s % 4 === 2) synth.zill(t, s % 8 === 6 ? 0.024 : 0.015, bus, room);
        break;
      case 'embers':
        if (roll(0.08)) synth.blip('crackle', t, 0.035, bus, null, 0);
        break;
      case 'steam':
        if (s === 8 && bar % 2 === 1) synth.blip('steam', t, 0.03, bus, null, 0);
        break;
      case 'drip':
        if (roll(0.05)) synth.blip('drip', t, 0.05, bus, room, 0);
        break;
      case 'bubbles':
        if (roll(0.07)) synth.blip('bubbles', t, 0.045, bus, room, 0);
        break;
      case 'crackle':
        if (roll(0.35)) synth.blip('crackle', t, 0.05, bus, null, 0);
        break;
      case 'bones':
        if (roll(0.06)) synth.blip('bones', t, 0.05, bus, room, 0);
        break;
      case 'toll':
        if (s === 0 && bar % 4 === 2) synth.blip('toll', t, 0.05, bus, room, midiToFreq(track.root - 12));
        break;
      case 'chimes':
        if (roll(0.05)) {
          const deg = [0, 2, 4, 7, 9][Math.floor(Math.random() * 5)];
          synth.blip('chimes', t, 0.035, bus, room, midiToFreq(scaleNote(track, chord + deg) + 24));
        }
        break;
      default:
    }
  }

  // Taps the synthesized audio as a MediaStream, for a script recording a
  // demo video to mux alongside a canvas.captureStream() video track.
  // Normal playback through speakers is unaffected.
  getRecordingStream(): MediaStream | null {
    if (!this.ctx || !this.master) return null;
    if (!this.recordDest) {
      this.recordDest = this.ctx.createMediaStreamDestination();
      (this.limiter ?? this.master).connect(this.recordDest);
    }
    return this.recordDest.stream;
  }

  // The sound effects (Sfx.ts): built from the same synth as the music, in the music's key and in
  // the zone's room.
  private sfx = new Sfx(() => {
    const ctx = this.ctx;
    const synth = this.synth;
    const noise = this.noise;
    if (!ctx || !synth || !noise || !this.master) return null;
    const track = this.take(this.trackIndex).track;
    return {
      ctx,
      synth,
      noise,
      master: this.sfxOut ?? this.master,
      room: this.sfxRoom,
      key: (degree: number, octave = 0) => midiToFreq(scaleNote(track, degree) + 12 * octave),
    };
  });

  play(event: GameEvent): void {
    if (!this.ctx) return;
    // (a title earned has its jingle instead of its chime; the stairs have their footsteps and then the jingle)
    if (event.type === 'title') return this.jingle('title');
    this.sfx.play(event);
    if (event.type === 'descend') this.jingle('stairs', 0.45);
  }

  // The bag's sounds (Sfx.menu).
  menu(kind: 'open' | 'close' | 'move' | 'choose' | 'back'): void {
    if (this.ctx) this.sfx.menu(kind);
  }

  // A giant's footfall (the opening).
  stomp(): void {
    if (this.ctx) this.sfx.stomp();
  }

  // The hero's death: the music stops, the fall's jingle after the last cry.
  heroDown(): void {
    if (!this.ctx) return;
    this.sfx.heroDown();
    this.jingle('down', 0.9);
  }

  // The dungeon cleared: the fanfare, the music coming back after it.
  cleared(): void {
    if (this.ctx) this.jingle('clear', 0.2);
  }

  // The cries of the hero and of these monsters, made ahead (see Sfx.prepareCries).
  prepareCries(who: string[]): void {
    this.sfx.prepareCries(who);
  }
}

// For the harmony check script (scripts/check-harmony.mjs).
export { TRACKS, PLAYLIST, PLAYLIST_SOUNDS, sfcZone, sfcScore, lowVoice, strength, echoShare, melodyParts, arpNote, buildForm, leadMotif, tuneOf, scaleNote, avoidClash, clashes, stepsOf, STEPS_PER_BAR, BARS_PER_SECTION };
