import type { HeldTimbre, StruckTimbre } from './SfcTimbres';

// The arithmetic of the Super Famicom takes (Sfc.ts): shaping an instrument's note from what was measured of it, and
// coding it as the console kept it. Nothing here touches the page or the audio, so it runs as well in a worker
// (SfcWorker.ts), where the takes are made off the game's own thread.

// What a take may carry (Hz): the top octaves' takes, at 51.2 and 102.4 kHz, are cut to this before and after their
// coding, so that nothing in them is pushed past what the output can carry when they are played a little faster.
export const TAKE_TOP = 11000;
// (the band of players in a take: see Sfc.ts BAND)
export const BAND_PERIODS = 256;

// --- BRR -------------------------------------------------------------------------------------------------------

// Encodes 16-bit audio as the console's BRR and decodes it again (what the chip would play).
export function brr(input: Float32Array): Float32Array {
  const out = new Float32Array(input.length);
  // (the prediction filters, written out: 0 none, 1 p1 * 15/16, 2 p1 * 61/32 - p2 * 15/16, 3 p1 * 115/64 - p2 * 13/16;
  // and the steps of the 13 shifts)
  const predict = (f: number, p1: number, p2: number): number =>
    f === 0 ? 0 : f === 1 ? p1 * (15 / 16) : f === 2 ? p1 * (61 / 32) - p2 * (15 / 16) : p1 * (115 / 64) - p2 * (13 / 16);
  const steps = Array.from({ length: 13 }, (_, s) => Math.pow(2, s) / 2);
  const clamp = (v: number): number => (v < -32768 ? -32768 : v > 32767 ? 32767 : v);
  let p1 = 0;
  let p2 = 0;
  const x = new Float64Array(16);
  for (let start = 0; start < input.length; start += 16) {
    const n = Math.min(16, input.length - start);
    for (let i = 0; i < n; i++) x[i] = clamp(input[start + i] * 32767);
    let bestErr = Infinity;
    let bestF = 0;
    let bestS = 0;
    for (let f = 0; f < 4; f++) {
      for (let s = 0; s <= 12; s++) {
        const step = steps[s];
        let a = p1;
        let b = p2;
        let err = 0;
        for (let i = 0; i < n; i++) {
          const pred = predict(f, a, b);
          let nib = Math.round((x[i] - pred) / step);
          nib = nib < -8 ? -8 : nib > 7 ? 7 : nib;
          const y = clamp(pred + nib * step);
          err += (x[i] - y) * (x[i] - y);
          if (err >= bestErr) break;
          b = a;
          a = y;
        }
        if (err < bestErr) {
          bestErr = err;
          bestF = f;
          bestS = s;
        }
      }
    }
    const step = steps[bestS];
    for (let i = 0; i < n; i++) {
      const pred = predict(bestF, p1, p2);
      let nib = Math.round((x[i] - pred) / step);
      nib = nib < -8 ? -8 : nib > 7 ? 7 : nib;
      const y = clamp(pred + nib * step);
      out[start + i] = Math.fround(y) / 32767;
      p2 = p1;
      p1 = y;
    }
  }
  return out;
}

// The chip reads its samples through a four-point Gaussian interpolation, which (as the sample's own rate goes) takes
// away much of the top: about 4 dB at a quarter of the rate, 11 dB at half. Done once on the take, it is the same.
export function gaussian(d: Float32Array): Float32Array {
  const out = new Float32Array(d.length);
  for (let i = 0; i < d.length; i++) {
    const a = i > 0 ? d[i - 1] : 0;
    const b = i + 1 < d.length ? d[i + 1] : 0;
    out[i] = 0.182 * a + 0.636 * d[i] + 0.182 * b;
  }
  return out;
}

// Takes away what is above `top` Hz from a take (a windowed-sinc filter); within the loop, from `a` for `len` samples,
// it runs round the loop, so that the loop stays seamless.
export function lowpassTake(d: Float32Array, rate: number, top: number, a: number, len: number): Float32Array {
  const taps = 24;
  const fc = top / rate;
  const h: number[] = [];
  for (let k = -taps; k <= taps; k++) {
    const sinc = k === 0 ? 2 * fc : Math.sin(2 * Math.PI * fc * k) / (Math.PI * k);
    h.push(sinc * (0.42 + 0.5 * Math.cos((Math.PI * k) / (taps + 1)) + 0.08 * Math.cos((2 * Math.PI * k) / (taps + 1))));
  }
  const sum = h.reduce((x, y) => x + y, 0);
  const out = new Float32Array(d.length);
  for (let i = 0; i < d.length; i++) {
    let v = 0;
    for (let k = -taps; k <= taps; k++) {
      let j = i + k;
      if (j >= a + len) j -= len;
      if (j < 0 || j >= d.length) continue;
      v += d[j] * h[k + taps];
    }
    out[i] = v / sum;
  }
  return out;
}

export function rms(d: Float32Array, from: number, to: number): number {
  let s = 0;
  const a = Math.max(0, Math.floor(from));
  const b = Math.min(d.length, Math.floor(to));
  for (let i = a; i < b; i++) s += d[i] * d[i];
  return Math.sqrt(s / Math.max(1, b - a));
}

// Cuts a take where it has died away, with a short fade.
export function trim(d: Float32Array, rate: number): Float32Array {
  let peak = 0;
  for (const v of d) peak = Math.max(peak, Math.abs(v));
  const win = Math.floor(rate * 0.02);
  let end = d.length;
  while (end > win && rms(d, end - win, end) < peak * 0.002) end -= win;
  const out = d.slice(0, end);
  const fade = Math.min(end, Math.floor(rate * 0.01));
  for (let i = 0; i < fade; i++) out[end - 1 - i] *= i / fade;
  return out;
}

// A seeded random source, so that a take comes out the same every time it is made.
export function seeded(text: string): () => number {
  let s = 2166136261;
  for (let i = 0; i < text.length; i++) s = Math.imul(s ^ text.charCodeAt(i), 16777619);
  s = s >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

// An inverse transform of a power-of-two length (its real part): the loop's noise is made in its spectrum.
export function inverse(re: Float64Array, im: Float64Array): Float64Array {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const r = re[i];
      re[i] = re[j];
      re[j] = r;
      const m = im[i];
      im[i] = im[j];
      im[j] = m;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const h = i + k + len / 2;
        const vr = re[h] * cr - im[h] * ci;
        const vi = re[h] * ci + im[h] * cr;
        re[h] = re[i + k] - vr;
        im[h] = im[i + k] - vi;
        re[i + k] += vr;
        im[i + k] += vi;
        const t = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = t;
      }
    }
  }
  return re;
}

// When the measured onset levels were taken (s, SfcTimbres.ts, with its start and the loop's start round them) and the
// noise bands (Hz).
const ONSET_AT = [0, 0.01, 0.02, 0.04, 0.07, 0.1, 0.15, 0.2, 0.3, 0.36];
const NOISE_BANDS = [0, 500, 1000, 2000, 4000, 8000, TAKE_TOP];
// The onset's colour turns into the steady one over this long (s).
const ONSET_COLOUR = 0.12;

// A held note at `ref` Hz, at rate R (a whole power of two of samples to its period): what is played, and its loop.
// With `band`, the note is played by a few players a little apart in pitch (each a whole number of cycles more or less in
// the loop, so that the loop still comes round seamlessly and every take has the same beating in it).
export function heldShape(t: HeldTimbre, ref: number, R: number, wide: boolean, rand: () => number, band?: Array<[number, number]>): { raw: Float32Array; a: number; len: number } {
  const P = Math.round(R / ref);
  let len = P;
  while (len < (wide ? 0.4 : 0.25) * R || (band && len < BAND_PERIODS * P)) len *= 2;
  const players = band ?? [[1, 0]];
  const norm = 1 / Math.sqrt(players.reduce((x, [g]) => x + g * g, 0));
  const a = P * Math.ceil((ONSET_AT[ONSET_AT.length - 1] * R) / P);
  const n = a + len;
  const top = Math.min(TAKE_TOP, 0.45 * R);
  // The harmonics come round exactly in the loop (each a whole number of cycles in it, its sway too), so the loop is
  // made from its spectrum in one inverse transform: a harmonic at bin m, its sway two side bins at m -/+ turns. Only
  // the onset's colour (harmonic k leaning brighter or darker for the first moments) is added sample by sample, over
  // those moments alone. (Summed sample by sample over the whole take, the ideal take's three players and a loop of 256
  // periods cost a phone seconds a note, while the music held the game up.)
  const re = new Float64Array(len);
  const im = new Float64Array(len);
  const at = (bin: number, amp: number, phase: number): void => {
    re[bin] += amp * Math.cos(phase);
    im[bin] += amp * Math.sin(phase);
  };
  const colourEnd = Math.min(n, Math.floor(ONSET_COLOUR * R));
  const onset = new Float64Array(colourEnd);
  const lift = new Float64Array(colourEnd);
  // (brighter or darker as it comes in: harmonic k weighted by k to this power, turning to none)
  const tilt = Math.max(-1.5, Math.min(1.5, Math.log(Math.max(20, t.b) / 100) / Math.log(4)));
  const sway = Math.min(0.3, t.w) * 0.6;
  let power = 0;
  for (let k = 1; k * ref < top; k++) {
    const level = k <= t.h.length ? t.h[k - 1] : t.h[t.h.length - 1] - 12 * Math.log2(k / t.h.length);
    if (level < -72) continue;
    const amp = Math.pow(10, level / 20);
    power += (amp * amp) / 2;
    const phase = rand() * 2 * Math.PI;
    const turns = 1 + Math.floor(rand() * 3);
    const swayPhase = rand() * 2 * Math.PI;
    const ws = (2 * Math.PI * turns) / len;
    const depth = k === 1 ? sway * 0.3 : sway;
    const lean = Math.log(k) * tilt;
    // (what the onset's colour adds to this harmonic's level, and its sway, over the first moments)
    if (lean !== 0) for (let i = 0; i < colourEnd; i++) lift[i] = (Math.exp(lean * (1 - i / colourEnd)) - 1) * (1 + depth * Math.sin(ws * i + swayPhase));
    for (const [j, [gain, more]] of players.entries()) {
      const m = k * (len / P + more);
      const ph = j === 0 ? phase : rand() * 2 * Math.PI;
      const g = amp * gain * norm;
      // g sin(w i + ph) (1 + depth sin(ws i + sway)): the sine, and its sway's two cosines either side of it
      at(m, g, ph - Math.PI / 2);
      if (depth) {
        at(m - turns, (g * depth) / 2, ph - swayPhase);
        at(m + turns, (g * depth) / 2, ph + swayPhase + Math.PI);
      }
      if (lean === 0) continue;
      const w = (2 * Math.PI * m) / len;
      // (the sine turned on by a fixed step each sample, and set right again now and then)
      const c = Math.cos(w);
      const sn = Math.sin(w);
      let x = Math.sin(ph);
      let y = Math.cos(ph);
      for (let i = 0; i < colourEnd; i++) {
        if ((i & 4095) === 0) {
          x = Math.sin(w * i + ph);
          y = Math.cos(w * i + ph);
        }
        onset[i] += g * lift[i] * x;
        const nx = x * c + y * sn;
        y = y * c - x * sn;
        x = nx;
      }
    }
  }
  const loopTune = inverse(re, im);
  const tune = new Float64Array(n);
  for (let i = 0; i < n; i++) tune[i] = loopTune[i % len] + (i < colourEnd ? onset[i] : 0);
  // the noise between the harmonics, band by band, coming round in the loop: every bin of a band at one level and a
  // random phase, all the bands in one inverse transform (a band of c bins at level s has c * s^2 * len / 2 of power in
  // the loop, so its level is known without making it first)
  const nre = new Float64Array(len);
  const nim = new Float64Array(len);
  for (let b = 0; b < NOISE_BANDS.length - 1; b++) {
    const lo = Math.max(NOISE_BANDS[b], ref * 0.6);
    const hi = Math.min(NOISE_BANDS[b + 1], top);
    if (hi <= lo) continue;
    const want = power * Math.pow(10, Math.min(-10, t.n[b]) / 10) * ((hi - lo) / (NOISE_BANDS[b + 1] - NOISE_BANDS[b]));
    const from = Math.max(1, Math.ceil((lo * len) / R));
    const to = Math.min(Math.floor((hi * len) / R), Math.ceil(len / 2) - 1);
    const scale = to >= from ? Math.sqrt((want * len) / (((to - from + 1) * len) / 2)) : 0;
    for (let i = from; i <= to; i++) {
      const ph = rand() * 2 * Math.PI;
      nre[i] += scale * Math.cos(ph);
      nim[i] += scale * Math.sin(ph);
    }
  }
  const noise = inverse(nre, nim);
  // how it comes in: its measured level, and its noise louder at first
  const burst = Math.pow(10, Math.max(0, Math.min(15, t.z)) / 20) - 1;
  const levels = [0, ...t.e.map((x) => Math.max(0, x) / 100), 1];
  const raw = new Float32Array(n);
  let seg = 0;
  for (let i = 0; i < n; i++) {
    const time = i / R;
    while (seg < ONSET_AT.length - 2 && time > ONSET_AT[seg + 1]) seg++;
    const u = Math.min(1, (time - ONSET_AT[seg]) / (ONSET_AT[seg + 1] - ONSET_AT[seg]));
    const level = i >= a ? 1 : levels[seg] + (levels[seg + 1] - levels[seg]) * u;
    const hiss = noise[(((i - a) % len) + len) % len] * (1 + burst * Math.exp(-time / 0.05));
    raw[i] = (tune[i] + hiss) * level;
  }
  return { raw, a, len };
}

// A struck or plucked note at `freq` Hz, at rate R: its partials from when it sounds to where they have died away.
export function struckShape(t: StruckTimbre, freq: number, R: number, rand: () => number): Float32Array {
  const top = Math.min(TAKE_TOP, 0.45 * R);
  const parts = t.p.filter(([ratio]) => ratio * freq < top && ratio * freq > 20);
  let seconds = 0.15;
  for (const [, level, decay] of parts) seconds = Math.max(seconds, (60 + level) / Math.max(1, decay));
  const n = Math.ceil(Math.min(3, seconds) * R);
  const raw = new Float32Array(n);
  const rise = Math.max(1, Math.min(12, t.r)) * 0.001 * R;
  for (const [ratio, level, decay] of parts) {
    const w = (2 * Math.PI * ratio * freq) / R;
    const fall = Math.pow(10, -decay / 20 / R);
    const phase = rand() * 2 * Math.PI;
    let amp = Math.pow(10, level / 20);
    // (the sine turned on by a fixed step each sample, and set right again now and then)
    const c = Math.cos(w);
    const sn = Math.sin(w);
    let x = 0;
    let y = 0;
    for (let i = 0; i < n; i++, amp *= fall) {
      if ((i & 4095) === 0) {
        x = Math.sin(w * i + phase);
        y = Math.cos(w * i + phase);
      }
      raw[i] += amp * x;
      const nx = x * c + y * sn;
      y = y * c - x * sn;
      x = nx;
    }
  }
  for (let i = 0; i < rise && i < n; i++) raw[i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / rise);
  return raw;
}

// --- the work of a take, as one job --------------------------------------------------------------------------------

// What a take's making asks for: a held or struck note shaped (from its timbre, with the seed of its random source),
// or what was shaped or recorded coded as the console kept it -- a struck take kept whole (cut where it died away), a
// held one with its loop (`len` samples from `a`), a drum's.
export type TakeJob =
  | { kind: 'held'; t: HeldTimbre; ref: number; R: number; wide: boolean; seed: string; band?: Array<[number, number]> }
  | { kind: 'struck'; t: StruckTimbre; freq: number; R: number; seed: string }
  | { kind: 'whole'; data: Float32Array; R: number }
  | { kind: 'pack'; data: Float32Array; R: number; a: number; len: number }
  | { kind: 'drum'; data: Float32Array; R: number };

export interface TakeDone {
  data: Float32Array;
  a: number;
  len: number;
}

export function runTakeJob(job: TakeJob): TakeDone {
  switch (job.kind) {
    case 'held': {
      const made = heldShape(job.t, job.ref, job.R, job.wide, seeded(job.seed), job.band);
      return { data: made.raw, a: made.a, len: made.len };
    }
    case 'struck':
      return { data: struckShape(job.t, job.freq, job.R, seeded(job.seed)), a: 0, len: 0 };
    case 'whole': {
      const coded = gaussian(brr(trim(job.data, job.R)));
      return { data: TAKE_TOP < job.R / 2 ? lowpassTake(coded, job.R, TAKE_TOP, coded.length, 0) : coded, a: 0, len: 0 };
    }
    case 'pack': {
      const coded = gaussian(brr(job.data));
      return { data: TAKE_TOP < job.R / 2 ? lowpassTake(coded, job.R, TAKE_TOP, job.a, job.len) : coded, a: job.a, len: job.len };
    }
    case 'drum':
      return { data: gaussian(brr(trim(job.data, job.R))), a: 0, len: 0 };
  }
}
