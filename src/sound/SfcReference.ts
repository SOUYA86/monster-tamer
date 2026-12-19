import type { NoteOpts, Voice } from './Instruments';

// The recorded instruments the Super Famicom take's own timbres are measured from (Sfc.ts, SfcTimbres.ts). The cartridges'
// instruments were short recordings of real ones, and that is much of why each of them is so plainly itself and why they
// blend; our takes are synthesized, but shaped after real instruments: notes of the Fluid R3 General MIDI sound set by
// Frank Wen (Creative Commons Attribution 3.0), as rendered one note to a file by gleitz/midi-js-soundfonts, fetched by
// scripts/fetch-sfc-reference.mjs into scripts/.sfc-reference/<name>/<midi>.mp3 and measured by
// scripts/analyze-sfc-reference.mjs into SfcTimbres.ts. Nothing of the recordings themselves is played or shipped.

// The instrument one of our voices is shaped after, by the layer it plays in (`any` for the rest). Voices left out keep
// the timbre of our own synthesizer.
const GM: Partial<Record<Voice, Partial<Record<NoteOpts['layer'] | 'any', string>>>> = {
  violins: { lead: 'violin', pad: 'string_ensemble_1' },
  solovn: { any: 'violin' },
  violas: { lead: 'viola', pad: 'string_ensemble_1' },
  celli: { lead: 'cello', bass: 'cello', pad: 'string_ensemble_1' },
  basses: { any: 'contrabass' },
  tremolo: { any: 'tremolo_strings' },
  spiccato: { arp: 'violin', bass: 'cello' },
  pizz: { any: 'pizzicato_strings' },
  harp: { any: 'orchestral_harp' },
  horns: { any: 'french_horn' },
  trumpets: { any: 'trumpet' },
  trombones: { any: 'trombone' },
  tuba: { any: 'tuba' },
  bassoon: { any: 'bassoon' },
  oboe: { any: 'oboe' },
  clarinet: { any: 'clarinet' },
  orchflute: { any: 'flute' },
  piccolo: { any: 'piccolo' },
  ney: { any: 'shakuhachi' },
  mizmar: { any: 'shanai' },
  oud: { any: 'shamisen' },
  qanun: { any: 'koto' },
  celesta: { any: 'celesta' },
  glock: { any: 'glockenspiel' },
  xylo: { any: 'xylophone' },
  pipeorgan: { any: 'church_organ' },
  choir: { any: 'choir_aahs' },
  soprano: { any: 'voice_oohs' },
  malechoir: { any: 'choir_aahs' },
  guitar: { any: 'distortion_guitar' },
  chug: { any: 'distortion_guitar' },
  pluck: { any: 'acoustic_guitar_nylon' },
};

// The notes measured of each (MIDI numbers, every three semitones from G1: 31 + 3k), over what the tracks play on it
// (found from every part of every track). The set has nothing above its instrument's range (those files are silent: the
// violin over C#7 but for two notes, the choir and the oboe over C#7), so the top notes there are shaped after the
// highest it has.
export const REFERENCE_NOTES: Record<string, number[]> = {
  contrabass: [31, 34, 37, 40, 43, 46, 49, 52, 55],
  bassoon: [31, 34, 37, 40, 43, 46, 49, 52, 55, 58, 61],
  celesta: [58, 61, 64, 67, 70, 73, 76, 79, 82, 85, 88, 91, 94, 97, 100, 103],
  cello: [31, 34, 37, 40, 43, 46, 49, 52, 55, 58, 61, 64, 67, 70, 73, 76, 79],
  string_ensemble_1: [31, 34, 37, 40, 43, 46, 49, 52, 55, 58, 61, 64, 67, 70, 73, 76, 79, 82, 85, 88, 91],
  choir_aahs: [43, 46, 49, 52, 55, 58, 61, 64, 67, 70, 73, 76, 79, 82, 85, 88, 91, 94],
  distortion_guitar: [46, 49, 52, 55, 58, 61, 64, 67, 70, 73, 76, 79, 82, 85, 88, 91],
  clarinet: [55, 58, 61, 64, 67, 70, 73, 76, 79, 82, 85, 88, 91],
  glockenspiel: [79, 82, 85, 88, 91, 94, 97, 100, 103, 106],
  orchestral_harp: [43, 46, 49, 52, 55, 58, 61, 64, 67, 70, 73, 76, 79, 82, 85, 88, 91, 94, 97],
  french_horn: [34, 37, 40, 43, 46, 49, 52, 55, 58, 61, 64, 67, 70, 73, 76, 79, 82, 85, 88],
  shanai: [64, 67, 70, 73, 76, 79, 82, 85, 88],
  shakuhachi: [67, 70, 73, 76, 79, 82, 85, 88, 91, 94, 97, 100],
  oboe: [61, 64, 67, 70, 73, 76, 79, 82, 85, 88, 91, 94],
  flute: [61, 64, 67, 70, 73, 76, 79, 82, 85, 88, 91, 94, 97, 100, 103, 106],
  shamisen: [64, 67, 70, 73, 76, 79, 82, 85, 88],
  piccolo: [73, 76, 79, 82, 85, 88, 91, 94, 97, 100, 103, 106],
  church_organ: [34, 37, 40, 43, 46, 49, 52, 55, 58, 61, 64, 67, 70, 73, 76, 79, 82, 85, 88, 91],
  pizzicato_strings: [31, 34, 37, 40, 43, 46, 49],
  acoustic_guitar_nylon: [49, 52, 55, 58, 61, 64, 67, 70, 73, 76, 79, 82, 85, 88, 91],
  koto: [43, 46, 49, 52, 55, 58, 61, 64, 67, 70, 73, 76],
  violin: [46, 49, 52, 55, 58, 61, 64, 67, 70, 73, 76, 79, 82, 85, 88, 91, 97, 100],
  voice_oohs: [61, 64, 67, 70, 73, 76, 79],
  tremolo_strings: [43, 46, 49, 52, 55, 58, 61],
  trombone: [34, 37, 40, 43, 46, 49, 52, 55, 58, 61, 64, 67, 70, 73, 76, 79, 82, 85],
  trumpet: [58, 61, 64, 67, 70, 73, 76, 79, 82, 85, 88, 91, 94, 97, 100],
  tuba: [31, 34, 37, 40, 43],
  viola: [58, 61, 64, 67, 70, 73, 76, 79],
  xylophone: [52, 55, 58, 61, 64, 67, 70, 73, 76, 79, 82],
  timpani: [34, 37, 40, 43, 46, 49, 52],
};

export function referenceFor(voice: Voice, layer: NoteOpts['layer']): string | null {
  const row = GM[voice];
  return row?.[layer] ?? row?.any ?? null;
}

// The file name the set is published under (flats, as the set names them).
const NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
export function gmNoteName(midi: number): string {
  return `${NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`;
}
