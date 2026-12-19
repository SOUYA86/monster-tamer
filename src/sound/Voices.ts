// Singing voices. Filtered saws never pass for people, so these are made the way speech and singing synthesizers make
// a voice, once per pitch as a sample and then played back: the puff of air through the vocal folds (a glottal pulse,
// band-limited per pitch), breath riding on it, through the resonances of the throat and mouth for the vowel (a bank
// of formant resonators, as in Klatt's synthesizer). What tells the ear it is a person is in how none of it holds
// still: the pitch drifts and jitters from one cycle of the folds to the next, the loudness shimmers, and the vibrato
// wanders in rate and depth. A choir is a few of these started at different places in the sample, a little apart.
//
// Still no audio files: the samples are computed in a few milliseconds each, when a note first needs one.

export type VoiceKind = 'female' | 'male';
export type Vowel = 'ah' | 'oo';

// [Hz, bandwidth Hz, level dB] of the five formants, side by side (a parallel bank, so each one's level is set
// rather than falling out of the ones under it). The men's third to fifth crowd together near 2.5-3.3 kHz, loud: the
// singer's formant, the ring a trained voice carries over an orchestra with.
const FORMANTS: Record<VoiceKind, Record<Vowel, Array<[number, number, number]>>> = {
  female: {
    ah: [[850, 90, 0], [1250, 100, -3], [3000, 140, -6], [3800, 200, -10], [4800, 260, -16]],
    oo: [[380, 70, 0], [880, 90, -8], [2700, 140, -20], [3600, 200, -24], [4600, 260, -30]],
  },
  male: {
    ah: [[680, 80, 0], [1100, 90, -3], [2550, 110, -4], [2900, 130, -5], [3350, 170, -9]],
    oo: [[330, 70, 0], [780, 90, -8], [2450, 110, -12], [2850, 130, -14], [3300, 170, -18]],
  },
};

// Each voice: the share of a cycle the folds take to open and to close (a quick close makes a bright, clear tone), the
// breath, the vibrato's depth and the jitter from one cycle to the next, in cents. The women are a clear choral
// soprano: little breath, a light vibrato, a steady pitch.
const FOLDS: Record<VoiceKind, { open: number; close: number; breath: number; vibrato: number; jitter: number }> = {
  female: { open: 0.46, close: 0.1, breath: 0.05, vibrato: 24, jitter: 4 },
  male: { open: 0.36, close: 0.14, breath: 0.08, vibrato: 30, jitter: 9 },
};

// The notes a sample is made at (every third semitone), and the reach of each.
export const VOICE_RANGE: Record<VoiceKind, [number, number]> = { female: [52, 94], male: [33, 75] };
export const VOICE_STEP = 3;
export const LOOP_SECONDS = 1.8;
const FADE_SECONDS = 0.3;

export const TABLE = 2048;
const COS = Float64Array.from({ length: TABLE }, (_, i) => Math.cos((2 * Math.PI * i) / TABLE));
const SIN = Float64Array.from({ length: TABLE }, (_, i) => Math.sin((2 * Math.PI * i) / TABLE));
const harmonicsCache = new Map<string, Array<[number, number]>>();

// The harmonics of the glottal pulse (the derivative of the airflow, which is what the lips radiate), from the
// Rosenberg model: a cosine opening over `open` of the cycle, a quicker closing over `close`, then shut.
export function glottalHarmonics(open: number, close: number): Array<[number, number]> {
  const key = `${open},${close}`;
  const cached = harmonicsCache.get(key);
  if (cached) return cached;
  const M = 4096;
  const d = new Float64Array(M);
  for (let m = 0; m < M; m++) {
    const p = m / M;
    if (p < open) d[m] = ((0.5 * Math.PI) / open) * Math.sin((Math.PI * p) / open);
    else if (p < open + close) d[m] = (-Math.PI / (2 * close)) * Math.sin((Math.PI * (p - open)) / (2 * close));
  }
  const cos = Float64Array.from({ length: M }, (_, m) => Math.cos((2 * Math.PI * m) / M));
  const sin = Float64Array.from({ length: M }, (_, m) => Math.sin((2 * Math.PI * m) / M));
  const out: Array<[number, number]> = [];
  for (let k = 1; k <= 600; k++) {
    let a = 0;
    let b = 0;
    for (let m = 0; m < M; m++) {
      const j = (k * m) % M;
      a += d[m] * cos[j];
      b += d[m] * sin[j];
    }
    out.push([(2 * a) / M, (2 * b) / M]);
  }
  harmonicsCache.set(key, out);
  return out;
}

// One cycle of the pulse at `freq`, with only the harmonics that stay under the Nyquist frequency however far the
// note is bent (vibrato, the choir's spread, the playback to neighbouring notes), the last ones tapered.
export function pulseTable(h: Array<[number, number]>, freq: number, rate: number): Float64Array {
  const top = Math.min(h.length, Math.floor(rate / 2 / (freq * 1.16)));
  const table = new Float64Array(TABLE);
  for (let k = 1; k <= top; k++) {
    const taper = k > top * 0.8 ? 0.5 + 0.5 * Math.cos((Math.PI * (k - top * 0.8)) / (top * 0.2)) : 1;
    const [a, b] = h[k - 1];
    for (let i = 0; i < TABLE; i++) {
      const j = (k * i) % TABLE;
      table[i] += taper * (a * COS[j] + b * SIN[j]);
    }
  }
  return table;
}

// The harmonics (dB against the strongest, `count` of them) of a voice of this kind singing this vowel at `f0`: the
// glottal pulse through the same formants as renderVoice, worked out rather than rendered -- each formant's peak
// added by its size (no hollows where two skirts cancel) over the body of the throat under the first one. Formants
// stay where they are in hertz whatever the note, so every note of a line sounds like the one mouth (a table measured
// note by note and smoothed loses them, and the voice turns into a reed). `ring` (dB) lifts the singer's formant.
export function voiceHarmonics(kind: VoiceKind, vowel: Vowel, f0: number, count: number, ring = 0): number[] {
  const folds = FOLDS[kind];
  const pulse = glottalHarmonics(folds.open, folds.close);
  const formants = FORMANTS[kind][vowel].map(([f, bw, db], i) => (i === 0 && f < f0 * 1.08 ? [f0 * 1.08, bw * 1.3, db] : [f, bw, db + (i >= 2 ? ring : 0)]));
  const first = formants[0][0];
  const out: number[] = [];
  for (let k = 1; k <= count; k++) {
    const f = k * f0;
    // (a resonance's size at f: 1 at its peak, falling off with its bandwidth)
    let size = VOICE_BODY / (1 + (f / first) ** 2);
    for (const [fc, bw, db] of formants) {
      const x = (f / fc - fc / f) * (fc / bw);
      size += Math.pow(10, db / 20) / Math.sqrt(1 + x * x);
    }
    const [a, b] = pulse[k - 1] ?? [0, 0];
    const amp = Math.hypot(a, b) * size;
    out.push(amp > 0 ? 20 * Math.log10(amp) : -90);
  }
  const top = Math.max(...out);
  return out.map((x) => Math.max(-90, Math.round(x - top)));
}
const VOICE_BODY = 0.4;

// A sung 'ah' or 'oo' at MIDI note `midi`, LOOP_SECONDS long and seamless when looped.
export function renderVoice(kind: VoiceKind, vowel: Vowel, midi: number, rate: number, seed: number): Float32Array<ArrayBuffer> {
  let s = seed >>> 0 || 1;
  const random = (): number => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
  const f0 = 440 * Math.pow(2, (midi - 69) / 12);
  const folds = FOLDS[kind];
  const table = pulseTable(glottalHarmonics(folds.open, folds.close), f0, rate);
  // A soprano tunes her first formant up to the note when the note climbs over it, or the note would lose its body.
  const formants = FORMANTS[kind][vowel].map(([f, bw, db], i) => (i === 0 && f < f0 * 1.08 ? [f0 * 1.08, bw * 1.3, db] : [f, bw, db]));
  // band-passes with a peak of 0 dB (RBJ), every other one turned over so the skirts between them do not cancel
  const res = formants.map(([f, bw, db], i) => {
    const w = (2 * Math.PI * f) / rate;
    const alpha = Math.sin(w) / (2 * (f / bw));
    const a0 = 1 + alpha;
    const gain = Math.pow(10, db / 20) * (i % 2 ? -1 : 1);
    return { b0: (gain * alpha) / a0, a1: (-2 * Math.cos(w)) / a0, a2: (1 - alpha) / a0, x1: 0, x2: 0, y1: 0, y2: 0 };
  });
  const loop = Math.round(LOOP_SECONDS * rate);
  const fade = Math.round(FADE_SECONDS * rate);
  const total = loop + fade;
  const raw = new Float32Array(total);
  // the slow drift of the pitch (two slow waves at odd rates), the vibrato wandering in rate and depth
  const drift = [0.11 + random() * 0.08, 0.27 + random() * 0.1].map((hz) => ({ hz, ph: random() * 2 * Math.PI }));
  let vibPhase = random() * 2 * Math.PI;
  let vibRate = 5.3 + random() * 0.6;
  let vibDepth = folds.vibrato;
  let phase = 0;
  let jitter = 0;
  let shimmer = 1;
  let wander = 0;
  for (let n = 0; n < total; n++) {
    const t = n / rate;
    if (n % 256 === 0) {
      vibRate += (5.5 - vibRate) * 0.02 + (random() - 0.5) * 0.12;
      vibDepth += (folds.vibrato - vibDepth) * 0.03 + (random() - 0.5) * 2;
      wander += (random() - 0.5) * 1.6 - wander * 0.01;
    }
    vibPhase += (2 * Math.PI * vibRate) / rate;
    const vib = Math.sin(vibPhase);
    let cents = vibDepth * vib + wander + jitter;
    for (const d of drift) cents += 5 * Math.sin(2 * Math.PI * d.hz * t + d.ph);
    phase += (f0 * Math.pow(2, cents / 1200)) / rate;
    if (phase >= 1) {
      // a new cycle of the folds: its length and strength a little off the last one's
      phase -= 1;
      jitter = (random() - 0.5) * folds.jitter;
      shimmer = 1 + (random() - 0.5) * folds.jitter * 0.011;
    }
    const at = phase * TABLE;
    const i = Math.floor(at);
    const pulse = table[i] + (table[(i + 1) % TABLE] - table[i]) * (at - i);
    // breath: louder while the folds are open
    const air = (random() * 2 - 1) * folds.breath * (phase < folds.open + folds.close ? 1 : 0.35);
    const x = (pulse * shimmer + air) * (1 + 0.08 * vib);
    let y = 0;
    for (const r of res) {
      const out = r.b0 * (x - r.x2) - r.a1 * r.y1 - r.a2 * r.y2;
      r.x2 = r.x1;
      r.x1 = x;
      r.y2 = r.y1;
      r.y1 = out;
      y += out;
    }
    raw[n] = y;
  }
  // The end of the take crossfaded over its start, so the loop has no seam.
  const out = new Float32Array(loop);
  for (let n = 0; n < loop; n++) out[n] = n < fade ? raw[n] * (n / fade) + raw[loop + n] * (1 - n / fade) : raw[n];
  let sum = 0;
  for (let n = 0; n < loop; n++) sum += out[n] * out[n];
  const gain = 0.25 / Math.sqrt(sum / loop || 1);
  for (let n = 0; n < loop; n++) out[n] *= gain;
  return out;
}
