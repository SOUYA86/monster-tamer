import { GUITAR_VIBRATO, LOW_PERC, Synth, type Kit, type NoteOpts, type Perc, type Voice } from './Instruments';
import { SECTIONS } from './Orchestra';
import { referenceFor, REFERENCE_NOTES } from './SfcReference';
import { HELD_TIMBRES, STRUCK_TIMBRES, type HeldTimbre } from './SfcTimbres';
import { IDEAL_HARMONICS } from './SfcIdealTimbres';
import { voiceHarmonics } from './Voices';
import { rms, runTakeJob, TAKE_TOP, type TakeDone, type TakeJob } from './SfcCode';
import SfcWorker from './SfcWorker?worker&inline';

// The BGM as a Super Famicom would play it (an experiment, off by default: Sound.setSfc). The notes and who plays them
// stay as they are; what changes is how the instruments are made, the way that console's sound chip made them:
//
// - Every instrument is a set of samples, one every three semitones (a keymapped multisample, as the later drivers
//   kept them), played for every note within a semitone and a half of it, faster or slower. Most voices' samples are
//   made from what was measured of real instruments (the timbres below: their harmonics, noise, onset, partials), the
//   rest are taken from our own synthesizer: one note rendered offline (an OfflineAudioContext at 64 samples to its
//   period, so no more than 32 harmonics, and nothing above 11 kHz). A sample played faster is brighter as well (its whole spectrum goes up
//   with it): one take an octave made each octave a ramp, brighter and brighter up to the next take and then a step
//   back, a fifth darker -- a tune and the line in harmony with it on the two sides of that step did not blend, and
//   grated. At three semitones the steps are under a tenth. (One take for the whole range would be played up to eight
//   times as fast in the high notes, its grain and its top pushed up with it into a hiss and a rasp.)
// - The note a take is made of is played the way a sample was recorded: one player, in tune, steady (NoteOpts.sample).
//   A section of detuned players, or a vibrato, frozen into a loop beats the same way at every turn, and every take
//   catches it at another moment -- one note of the instrument bright, its neighbour dull and hollow, and two lines
//   together sound out of tune. The driver gives the vibrato back as it plays (the player's own depth, coming in a
//   moment after the note); each instrument is one clear voice, as on the cartridges.
// - A sustained instrument holds by looping a stretch of its take once its onset has settled (a whole number of
//   periods, of a length where its end runs on most like its start, cross-faded), so it stands still instead of
//   breathing, the frozen "held note" of the cartridge era; while it is held the chip's envelope lets it sink a little.
//   A struck or plucked one is kept whole and played once (a ring is not a whole number of periods, and a loop of it
//   rasps). Every note ends with the chip's release when its key comes off, short enough to keep the lines apart but
//   long enough that a note does not stop dead (as the orchestral cartridges of the early 90s had it; the echo carries
//   what is left).
// - The take is squeezed through BRR, the console's 4-bit sample coding (16 samples to a block, each block with its own
//   shift and prediction filter), and decoded again: the faint grain of its samples. It is then softened the way the
//   chip's Gaussian interpolation softens every sample it plays (gaussian below): the muffled top of its sound.
// - Eight voices at most (claim below), drums included: a line struck again takes its own channel back, and when all
//   eight are busy a new note takes the channel of the least needed one (the tune is never dropped, an inner part
//   first), as the console's music drivers did.
// - The drums are samples as well (16 kHz, cymbals 24 kHz, also BRR), one take per drum, the same every hit.
// - The room is the console's echo (Sound.startTrack, sfcEcho below): one delay line with feedback and a dark filter in
//   its loop, a train of repeats rather than a hall; and a low-pass over the whole mix for the soft top of its output.

// The pitches the instruments are taken at (every three semitones, 50 Hz to 1600 Hz, each a whole 64th of a hertz so
// that its rate is whole), and the sample rate of each take: 64 samples to a period, so that the coding treats every
// octave alike (its grain as fine in the high notes as in the low) and a loop of whole periods is exact.
function takeRate(ref: number): number {
  return ref * 64;
}
const DRUM_RATE = 16000;
const CYMBAL_RATE = 24000;
const REFS = Array.from({ length: 25 }, (_, k) => Math.round(50 * Math.pow(2, k / 4) * 64) / 64);
// Our own synthesizer's takes go up to 1600 Hz (played faster above); the voices shaped after real instruments up to
// 3200 Hz, so that a tune high in the seventh octave keeps its colour.
const PLAIN_TOP = 20;
// The take for a note at `freq`: the one within a semitone and a half of it.
function refFor(freq: number, top = PLAIN_TOP): number {
  const k = Math.round(4 * Math.log2(Math.max(1, freq) / 50));
  return REFS[Math.max(0, Math.min(top, k))];
}
// The octave takes, made first when a track starts (the ones between are made as their notes come; till then a note
// plays from the nearest take there is).
const OCTAVE = (hz: number): number => REFS[Math.round(4 * Math.log2(hz / 50))];
// Rendered at this level (and played back scaled), well clear of clipping.
const TAKE_VOL = 0.5;
// The console's eight voices.
const CHANNELS = 8;
// Held voices that sink while they are held (the chip's sustain rate), to this share of their level, this quickly (s);
// the others (organs, the electronic voices) hold level.
const SINKING = new Set<Voice>([
  'strings', 'choir', 'brass', 'flute', 'reed', 'violins', 'violas', 'celli', 'basses', 'solovn', 'tremolo',
  'horns', 'trumpets', 'trombones', 'tuba', 'mutedtp', 'orchflute', 'piccolo', 'oboe', 'clarinet', 'bassoon',
  'mizmar', 'ney', 'soprano', 'malechoir', 'guitar',
]);
const SINK = { level: 0.7, tau: 2.4 };
// (where a note asks to fall, NoteOpts.fall: how soon after it is struck, s)
const FALL_AFTER = 0.04;
// (the onset the ideal trial gives the low line and the chord: % of the steady level at 0.01 ... 0.3 s, HeldTimbre.e)
const CRISP_ONSET = [75, 100, 108, 104, 100, 100, 100, 100];
// (and how much the men's ring, their singer's formant, is lifted there, dB)
const MALE_RING = 5;
// (and a held note there is a few players, not one: their levels and how many cycles more or less each plays in a loop
// of at least BAND_PERIODS periods -- a cycle in 256 is 6.8 cents -- set so that a harmonic's level wavers about as
// much as the reference albums' do, 2.3 dB, against one player's 1.5 (measured in the recordings: 2.2))
const BAND: Array<[number, number]> = [[1, 0], [0.48, -1], [0.4, 2]];
// (and the singers' vibrato, cents: a sung note held dead straight is a machine's)
const SUNG_VIBRATO: Partial<Record<Voice, number>> = { soprano: 20, choir: 14, malechoir: 16 };
// Longer loops for the voices that would sound thin on a very short one.
const WIDE_LOOP = new Set<Voice>(['strings', 'choir', 'violins', 'violas', 'celli', 'basses', 'tremolo', 'soprano', 'malechoir', 'shimmer', 'supersaw']);
// The chip's release when a key comes off (s): a line rings on a moment, a held chord longer.
const RELEASE = { line: 0.2, pad: 0.45 };
// The parts of the Super Famicom take, by the channel line a note is played on.
export type SfcPart = 'tune' | 'counter' | 'chord' | 'low' | 'arp' | 'drums' | 'other';
export function sfcPartOf(line: string | undefined): SfcPart {
  const l = line ?? '';
  return l === 'tune' || l === 'double' ? 'tune' : l === 'harmony' ? 'counter' : l.startsWith('inner') ? 'chord' : l === 'low' ? 'low' : l === 'arp' ? 'arp' : 'other';
}

// How long (s) a note handed over to the next of its line takes to go.
const CUT = 0.025;
// How much each part matters when all the channels are taken (NoteOpts.prio is used first): higher is kept. The held
// chord comes before the arpeggio and the lines in harmony with the tune: dropped first, it left the music with no
// body under its tune (the strings' chord in 古い石室 got no channel at all), where the cartridges kept two or three
// channels for it.
const PRIO: Record<string, number> = { lead: 4, bass: 6, arp: 3, pad: 4.5 };


// --- the echo --------------------------------------------------------------------------------------------------

// The console's echo as an impulse response: the first repeat after `delay` seconds, each further one `feedback` as
// loud and darker (a one-pole low-pass at `damp` Hz in the loop, standing in for its 8-tap filter).
export function sfcEchoImpulse(ctx: BaseAudioContext, delay: number, feedback: number, damp: number): AudioBuffer {
  const sr = ctx.sampleRate;
  const d = Math.max(1, Math.round(delay * sr));
  const repeats = Math.min(40, Math.ceil(Math.log(0.001) / Math.log(Math.max(0.05, feedback))));
  const len = Math.min(Math.floor(sr * 5), d * (repeats + 1));
  const buf = ctx.createBuffer(2, len, sr);
  const data = new Float32Array(len);
  const line = new Float32Array(d);
  const k = 1 - Math.exp((-Math.PI * 2 * damp) / sr);
  let lp = 0;
  for (let n = 0; n < len; n++) {
    const echoed = line[n % d];
    lp += (echoed - lp) * k;
    data[n] = lp;
    line[n % d] = (n === 0 ? 1 : 0) + lp * feedback;
  }
  buf.copyToChannel(data, 0);
  buf.copyToChannel(data, 1);
  return buf;
}

// --- the samples -----------------------------------------------------------------------------------------------

interface Take {
  buffer: AudioBuffer;
  // the pitch it was taken at (Hz); 0 for a drum
  ref: number;
  // the loop, in seconds into the take
  loop: [number, number] | null;
  // the chip's envelope from the loop on: falls to `level` of the note's volume, `tau` seconds to the e-fold
  env: { level: number; tau: number } | null;
}

// One of the console's channels, while a note has it.
interface Channel {
  // the line (voice and layer, or the drum pair): a later note of the same line takes over its channel
  line: string;
  prio: number;
  start: number;
  until: number;
  cut: (t: number) => void;
}

function makeNoise(ctx: BaseAudioContext): AudioBuffer {
  const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

// Plays something on a synthesizer of its own, offline, and returns what came out.
// (`top`: what it may carry, Hz)
async function record(rate: number, seconds: number, play: (synth: Synth, dest: AudioNode) => void, top = 0): Promise<Float32Array> {
  const off = new OfflineAudioContext(1, Math.ceil(rate * seconds), rate);
  const synth = new Synth(off as unknown as AudioContext, makeNoise(off));
  let dest: AudioNode = off.destination;
  if (top && top < rate / 2) {
    for (let i = 0; i < 3; i++) {
      const f = off.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = top;
      f.Q.value = 0.6;
      f.connect(dest);
      dest = f;
    }
  }
  play(synth, dest);
  const buf = await off.startRendering();
  return buf.getChannelData(0).slice();
}

// The takes' arithmetic (SfcCode.ts) is done in a worker of its own: made on the game's thread, a track's first
// minute of takes held a phone's game up in stutters (a step taken late, a frame dropped). Where there is no worker
// (an old browser, a script run in Node), it is done here as before.
let worker: Worker | null | undefined;
let jobs = 0;
const waiting = new Map<number, { ok: (d: TakeDone) => void; fail: (e: Error) => void }>();
function work(job: TakeJob): Promise<TakeDone> {
  if (worker === undefined) {
    try {
      worker = typeof Worker === 'undefined' ? null : new SfcWorker();
      worker?.addEventListener('message', (e: MessageEvent<{ id: number; done?: TakeDone; error?: string }>) => {
        const w = waiting.get(e.data.id);
        waiting.delete(e.data.id);
        if (e.data.done) w?.ok(e.data.done);
        else w?.fail(new Error(e.data.error));
      });
      worker?.addEventListener('error', () => {
        // (a worker that cannot run: everything waiting on it, and all from now on, done here)
        worker = null;
        for (const [, w] of waiting) w.fail(new Error('take worker failed'));
        waiting.clear();
      });
    } catch {
      worker = null;
    }
  }
  if (!worker) return Promise.resolve(runTakeJob(job));
  const id = ++jobs;
  const sent = worker;
  return new Promise<TakeDone>((ok, fail) => {
    waiting.set(id, { ok, fail });
    // (its samples copied, not handed over: should the worker fail, the job is still here to be done)
    sent.postMessage({ id, job });
  }).catch(() => runTakeJob(job));
}

// The level of the loudest 50 ms of the first second.
function loudest(d: Float32Array, rate: number): number {
  const w = Math.floor(rate * 0.05);
  let best = 0;
  for (let a = 0; a + w <= Math.min(d.length, rate); a += Math.floor(w / 2)) best = Math.max(best, rms(d, a, a + w));
  return best;
}

// How many cycles of its note a loop (`len` samples from `a`, of a note named at `period` samples) holds: its mean
// period, found by its autocorrelation taken round the loop (as it is heard, end into start) within a semitone of the
// named one; 0 when it has none.
function loopCycles(d: Float32Array, a: number, len: number, period: number): number {
  const lo = Math.max(2, Math.floor(period / 1.06));
  const hi = Math.ceil(period * 1.06);
  const at = (lag: number): number => {
    let s = 0;
    for (let i = 0; i < len; i++) s += d[a + i] * d[a + ((i + lag) % len)];
    return s;
  };
  const c = new Map<number, number>();
  for (let lag = lo - 1; lag <= hi + 1; lag++) c.set(lag, at(lag));
  let best = lo;
  for (let lag = lo; lag <= hi; lag++) if (c.get(lag)! > c.get(best)!) best = lag;
  const [y0, y1, y2] = [c.get(best - 1)!, c.get(best)!, c.get(best + 1)!];
  if (!(y1 > 0)) return 0;
  const bend = y0 - 2 * y1 + y2;
  const mean = best + (bend < 0 ? (y0 - y2) / (2 * bend) : 0);
  return Math.round(len / mean);
}


// --- the timbres --------------------------------------------------------------------------------------------------

// Most of our voices are shaped after real instruments (SfcReference.ts, measured into SfcTimbres.ts): a take is made
// straight from what was measured of the nearest note of that instrument, as a sum of its harmonics or partials and its
// noise, the way a cartridge's sample was a short recording of the real thing. A held one: its harmonics at their
// measured levels, a little brighter or darker as it comes in, wavering a little from moment to moment (as a player's
// sound does, and as a recorded loop keeps it), with its breath or bow noise between them, all of it coming round
// exactly in a loop of a power of two of samples (the loop is the sound, so it has no seam); coming in as the real one
// does. A struck or plucked one: its partials, each at its own pitch against the note and dying away at its own rate.

// The measured note of an instrument nearest `freq`.
function nearestOf<T>(table: Record<number, T>, freq: number): T {
  const midi = 69 + 12 * Math.log2(Math.max(1, freq) / 440);
  let best = NaN;
  for (const k of Object.keys(table).map(Number)) if (Number.isNaN(best) || Math.abs(k - midi) < Math.abs(best - midi)) best = k;
  return table[best];
}



export class SfcSynth extends Synth {
  private takes = new Map<string, Take | 'pending'>();

  constructor(
    private readonly live: AudioContext,
    noise: AudioBuffer,
  ) {
    super(live, noise);
  }

  // The trial of timbres shaped after the reference albums' own (SfcIdealTimbres.ts): their harmonics, the rest as the
  // instrument's own.
  ideal = false;

  // (and the low line and the chord come in at once, a little bright, as the albums' do, to fall away after: NoteOpts.fall)
  private held(name: string, ref: number, o: Pick<NoteOpts, 'layer' | 'vowel'>, voice: Voice): HeldTimbre {
    const own = HELD_TIMBRES[name];
    const t = nearestOf(own, ref);
    if (!this.ideal) return t;
    const struck = o.layer === 'bass' || o.layer === 'pad' ? { e: CRISP_ONSET, b: Math.max(t.b, 125) } : {};
    // (the singers keep a mouth: their harmonics from the formants of the vowel, the men's ring lifted so that they
    // carry, and a little life in the held note)
    const kind = voice === 'soprano' ? 'female' : voice === 'malechoir' ? 'male' : voice === 'choir' ? (ref < 260 ? 'male' : 'female') : null;
    if (kind) return { ...t, h: voiceHarmonics(kind, o.vowel ?? 'ah', ref, 64, kind === 'male' ? MALE_RING : 0), w: Math.max(t.w, 0.12), ...struck };
    const at = Object.entries(own).find(([, v]) => v === t)?.[0];
    const h = at !== undefined ? IDEAL_HARMONICS[name]?.[Number(at)] : undefined;
    return { ...t, ...(h ? { h } : {}), ...struck };
  }

  private take(key: string, make: () => Promise<Take>): Take | null {
    const have = this.takes.get(key);
    if (have === 'pending') return null;
    if (have) return have;
    this.takes.set(key, 'pending');
    const made = make();
    this.lastMade = made;
    made.then(
      (t) => this.takes.set(key, t),
      () => this.takes.delete(key),
    );
    return null;
  }

  // An instrument's take, as the console would have kept it: one note's first moments and a few periods of it looped.
  // A held note loops once it has come up to its level; a struck one just after its attack, and its fall is measured
  // so that the chip's envelope can give it the same fall.
  private async instrument(voice: Voice, o: NoteOpts, ref: number): Promise<Take> {
    const hold = 1.6;
    const R = takeRate(ref);
    const raw = await record(
      R,
      hold + 2.4,
      (s, dest) => s.note(voice, { layer: o.layer, freq: ref, t: 0.01, dur: hold, vol: TAKE_VOL, dest, cutoff: o.cutoff, vowel: o.vowel, echo: null, verb: null, vibrato: null, sample: true }),
      TAKE_TOP,
    );
    return await this.finish(voice, raw, R, ref);
  }

  // A take of one of our voices shaped after the real instrument `name` (SfcTimbres.ts), as loud as our own synthesizer's
  // voice is on that note (so that the mix keeps its balance), and as the console kept it: at a rate of a whole power of
  // two of samples to its period between 16 and 32 kHz for a held one (so that its loop is exact), 32 kHz for a struck
  // one, played once.
  private async shaped(voice: Voice, o: NoteOpts, name: string, ref: number): Promise<Take> {
    const seed = `${voice}|${o.layer}|${ref}`;
    const struck = STRUCK_TIMBRES[name];
    let R = 32000;
    let raw: Float32Array;
    let loop: { a: number; len: number } | null = null;
    if (struck) raw = (await work({ kind: 'struck', t: nearestOf(struck, ref), freq: ref, R, seed })).data;
    else {
      R = ref;
      while (R < 16000) R *= 2;
      const made = await work({ kind: 'held', t: this.held(name, ref, o, voice), ref, R, wide: WIDE_LOOP.has(voice), seed, band: this.ideal ? BAND : undefined });
      raw = made.data;
      loop = made;
    }
    const own = await record(
      R,
      0.8,
      (s, dest) => s.note(voice, { layer: o.layer, freq: ref, t: 0.01, dur: 0.7, vol: TAKE_VOL, dest, cutoff: o.cutoff, vowel: o.vowel, echo: null, verb: null, vibrato: null, sample: true }),
      TAKE_TOP,
    );
    this.level(raw, own, R);
    return loop ? this.pack(raw, R, ref, loop.a, loop.len, SINKING.has(voice) ? { ...SINK } : null) : this.whole(raw, R, ref);
  }

  // (as loud at its loudest as `own`: our voice's note may be a short stroke, the real one a held one)
  private level(raw: Float32Array, own: Float32Array, R: number): void {
    const want = loudest(own, R);
    const have = loudest(raw, R);
    if (have > 0 && want > 0) for (let i = 0; i < raw.length; i++) raw[i] *= want / have;
  }

  // A struck or plucked take, kept whole to where it has died away and played once: a bell's or a glockenspiel's ring is
  // not a whole number of periods of its pitch, and any loop of it rasps.
  private async whole(raw: Float32Array, R: number, ref: number): Promise<Take> {
    const whole = (await work({ kind: 'whole', data: raw, R })).data;
    const buffer = this.live.createBuffer(1, whole.length, R);
    buffer.getChannelData(0).set(whole);
    return { buffer, ref, loop: null, env: null };
  }

  // A held take with its loop (`len` samples from `a`), coded as the console kept it.
  private async pack(data: Float32Array, R: number, ref: number, a: number, len: number, env: Take['env']): Promise<Take> {
    const coded = (await work({ kind: 'pack', data, R, a, len })).data;
    const buffer = this.live.createBuffer(1, coded.length, R);
    buffer.getChannelData(0).set(coded);
    return { buffer, ref, loop: [a / R, (a + len) / R], env };
  }

  // Makes a take of what was played: held, a loop once it has settled; struck, the whole of it.
  private finish(voice: Voice, raw: Float32Array, R: number, ref: number): Promise<Take> {
    const period = R / ref;
    const level = (at: number): number => rms(raw, (at - 0.01) * R, (at + 0.01) * R);
    const early = rms(raw, 0, R * 0.5);
    const late = rms(raw, R * 1.2, R * 1.45);
    const holds = late > early * 0.3;
    let at: number;
    let env: Take['env'];
    if (holds) {
      // (once the note has come up to its level and its onset has settled: a loop that takes in the last of the onset
      // changes colour at every turn)
      at = 0.08;
      while (at < 0.5 && level(at) < late * 0.85) at += 0.01;
      at = Math.max(at, 0.35);
      env = SINKING.has(voice) ? { ...SINK } : null;
    } else {
      return this.whole(raw, R, ref);
    }
    const a = period * Math.ceil((at * R) / period);
    // (the loop's length, a whole number of periods: of those from its shortest to `longest`, the one whose end runs on
    // most like its start. A voice of two slightly detuned layers, or with a breath in it, does not come round in one
    // period, and a loop cut where it does not meet itself has a jump at every turn -- a rasp, worst in the high notes,
    // where the same detuning drifts further in the same time.)
    const shortest = Math.max(4, Math.round(((WIDE_LOOP.has(voice) ? 0.14 : 0.07) * R) / period));
    const longest = Math.max(shortest, Math.floor(((holds ? 0.45 : 0.3) * R) / period));
    const w = Math.max(3 * period, Math.round(0.02 * R));
    let periods = shortest;
    let best = -Infinity;
    for (let n = shortest; n <= longest && a + n * period + w <= raw.length; n++) {
      const b = a + n * period;
      let xy = 0;
      let xx = 0;
      let yy = 0;
      for (let i = 0; i < w; i++) {
        const p = raw[a + i];
        const q = raw[b + i];
        xy += p * q;
        xx += p * p;
        yy += q * q;
      }
      const score = xy / Math.sqrt(xx * yy || 1);
      if (score > best + 1e-4) {
        best = score;
        periods = n;
      }
    }
    const len = period * periods;
    const data = raw.slice(0, a + len);
    // (the loop is evened out, so that it does not swell or fade on its own, and its end cross-faded into what comes
    // before its start)
    const r1 = rms(data, a, a + period);
    const r2 = rms(data, a + len - period, a + len);
    if (r1 > 0 && r2 > 0) for (let i = 0; i < len; i++) data[a + i] *= 1 + (r1 / r2 - 1) * (i / len);
    const x = Math.min(Math.floor(len / 2), a);
    for (let i = len - x; i < len; i++) {
      const w = (i - (len - x)) / x;
      data[a + i] = data[a + i] * (1 - w) + data[a + i - len] * w;
    }
    // (the pitch the held note has: a loop comes round in `len`, so it sounds a whole number of its own cycles to that,
    // whatever the note was named -- a recorded player's vibrato caught in it, or a choir a little flat, leaves it up
    // to a fifth of a semitone off, and held against the others in tune it sours the chord)
    const cycles = loopCycles(data, a, len, period);
    const held = cycles > 0 && Math.abs(Math.log2((cycles * R) / len / ref)) < 1 / 12 ? (cycles * R) / len : ref;
    return this.pack(data, R, held, a, len, env);
  }

  private async drum(seconds: number, play: (synth: Synth, dest: AudioNode) => void, rate = DRUM_RATE): Promise<Take> {
    const coded = (await work({ kind: 'drum', data: await record(rate, seconds, play), R: rate })).data;
    const buffer = this.live.createBuffer(1, coded.length, rate);
    buffer.getChannelData(0).set(coded);
    return { buffer, ref: 0, loop: null, env: null };
  }

  // Each part's level (a factor), set per track so that the tune stays in front (Sound.ts SFC_BALANCE): the parts by
  // their channel lines -- the second tune, the held chord, the low line, the arpeggio -- and the drums.
  partGain: Partial<Record<SfcPart, number>> = {};

  // The channels in use, and how the notes fared (for scripts that look at it).
  private channels: Channel[] = [];
  readonly counts = { notes: 0, dropped: 0, stolen: 0 };

  // A channel for a note of `line` from `start` to `until`: the line's earlier note gives its channel up; with all
  // eight taken, the least needed note gives way (an older one, if they matter as much), or this one is not played.
  private claim(line: string, prio: number, start: number, until: number, cut: (t: number) => void): boolean {
    this.counts.notes++;
    this.channels = this.channels.filter((c) => {
      if (c.until <= start) return false;
      if (c.line === line && c.start < start) {
        c.cut(start);
        return false;
      }
      return true;
    });
    if (this.channels.length >= CHANNELS) {
      let victim: Channel | null = null;
      for (const c of this.channels) {
        if (c.prio > prio || (c.prio === prio && c.start >= start)) continue;
        if (!victim || c.prio < victim.prio || (c.prio === victim.prio && c.start < victim.start)) victim = c;
      }
      if (!victim) {
        this.counts.dropped++;
        return false;
      }
      this.counts.stolen++;
      victim.cut(start);
      this.channels.splice(this.channels.indexOf(victim), 1);
    }
    this.channels.push({ line, prio, start, until, cut });
    return true;
  }

  // Starts making the takes a track will need, so that its first bars are not missing them (the middle octaves first;
  // a bass's low ones).
  prepare(voices: Array<{ voice: Voice | undefined; layer: NoteOpts['layer']; vowel?: 'ah' | 'oo' }>): void {
    for (const midi of REFERENCE_NOTES.timpani) this.timpaniTake(midi);
    for (const v of voices) {
      if (!v.voice) continue;
      const voice = v.voice;
      const o: NoteOpts = { layer: v.layer, freq: 0, t: 0, dur: 0, vol: 0, dest: this.live.destination, vowel: v.vowel };
      const key = `${voice}|${v.layer}|${v.vowel ?? ''}|`;
      const name = referenceFor(voice, v.layer);
      if (name) {
        // the octaves first, then (one at a time, so that the game does not stall) every take its range wants
        const notes = REFERENCE_NOTES[name];
        const lo = refFor(440 * Math.pow(2, (notes[0] - 71) / 12), REFS.length - 1);
        const hi = refFor(440 * Math.pow(2, (notes[notes.length - 1] - 69 + (v.layer === 'lead' ? 12 : 3)) / 12), REFS.length - 1);
        const refs = REFS.filter((r) => r >= lo && r <= hi);
        const octaves = (v.layer === 'bass' ? [100, 50, 200, 400] : [200, 400, 800, 100, 1600, 3200]).map(OCTAVE).filter((r) => refs.includes(r));
        for (const ref of [...octaves, ...refs.filter((r) => !octaves.includes(r))]) this.later(() => this.take(key + ref, () => this.shaped(voice, o, name, ref)));
        continue;
      }
      for (const ref of (v.layer === 'bass' ? [100, 50, 200, 400] : [200, 400, 800, 100, 1600]).map(OCTAVE)) this.take(key + ref, () => this.instrument(voice, o, ref));
    }
  }

  // Takes to make, one at a time between frames: the next is begun once the last is done and a frame or two has been
  // drawn (begun every 8 ms, a slow phone was making them back to back for the length of a track, and the game
  // crawled).
  private queue: Array<() => void> = [];
  private lastMade: Promise<unknown> = Promise.resolve();
  private later(make: () => void): void {
    this.queue.push(make);
    if (this.queue.length === 1) this.drain();
  }
  private drain(): void {
    const next = this.queue[0];
    if (!next) return;
    this.lastMade = Promise.resolve();
    next();
    const go = (): void => {
      setTimeout(() => {
        this.queue.shift();
        this.drain();
      }, 40);
    };
    this.lastMade.then(go, go);
  }

  // The take for a note: its own, or while that is still being made, the nearest one there is.
  private takeFor(voice: Voice, o: NoteOpts): Take | null {
    const name = referenceFor(voice, o.layer);
    const base = `${voice}|${o.layer}|${o.vowel ?? ''}|`;
    const ref = refFor(o.freq, name ? REFS.length - 1 : PLAIN_TOP);
    const own = this.take(base + ref, () => (name ? this.shaped(voice, o, name, ref) : this.instrument(voice, o, ref)));
    if (own) return own;
    let near: Take | null = null;
    for (const r of REFS) {
      const t = this.takes.get(base + r);
      if (t && t !== 'pending' && (!near || Math.abs(Math.log2(r / ref)) < Math.abs(Math.log2(near.ref / ref)))) near = t;
    }
    return near;
  }

  override note(voice: Voice, o: NoteOpts): void {
    const take = this.takeFor(voice, o);
    if (!take) return;
    const ctx = this.live;
    const rate = o.freq / take.ref;
    const vol = (o.vol / TAKE_VOL) * (this.partGain[sfcPartOf(o.line)] ?? 1);
    const end = o.t + Math.max(0.03, o.dur);
    const rel = o.release ?? (o.layer === 'pad' ? RELEASE.pad : RELEASE.line);
    // (the envelope: the take as it is up to its loop, then the chip's sink; a struck note's take is played whole)
    const from = take.loop ? (o.fall ? o.t + FALL_AFTER : o.t + take.loop[0] / rate) : Infinity;
    const env = take.loop && o.fall ? o.fall : take.env;
    const at = (time: number): number => {
      if (time <= o.t) return 0;
      if (!env || time <= from) return vol;
      const goal = vol * env.level;
      return goal + (vol - goal) * Math.exp(-(time - from) / env.tau);
    };
    const src = ctx.createBufferSource();
    const g = ctx.createGain();
    g.gain.value = 0;
    const cut = (t: number): void => {
      g.gain.cancelScheduledValues(t);
      // (handed over, not chopped off: the next note of the line comes in over the last few hundredths of this one)
      g.gain.setValueAtTime(at(t), t);
      g.gain.linearRampToValueAtTime(0, t + CUT);
      src.stop(Math.max(t, o.t) + CUT + 0.01);
    };
    if (!this.claim(o.line ?? `${voice}|${o.layer}`, o.prio ?? PRIO[o.layer] ?? 3, o.t, end + rel, cut)) return;
    src.buffer = take.buffer;
    src.playbackRate.value = rate;
    if (take.loop) {
      src.loop = true;
      src.loopStart = take.loop[0];
      src.loopEnd = take.loop[1];
    }
    g.gain.setValueAtTime(vol, o.t);
    if (env && from < end) g.gain.setTargetAtTime(vol * env.level, from, env.tau);
    // the key comes off: the note dies away, quickly at first and then slowly, as a string or a breath does (it is
    // down 35 dB at `rel`)
    g.gain.setValueAtTime(at(end), end);
    g.gain.setTargetAtTime(0, end, rel / 4);
    // (the player's vibrato, as the driver gave it: the instrument's own depth, coming in a moment after the note)
    const depth = o.layer === 'pad' || o.dur <= 0.3 || !take.loop ? 0 : voice === 'guitar' ? GUITAR_VIBRATO : (SECTIONS[voice]?.vibrato ?? (this.ideal ? SUNG_VIBRATO[voice] ?? 0 : 0));
    if (depth) {
      const wave = ctx.createOscillator();
      wave.frequency.value = SUNG_VIBRATO[voice] ? 5.6 : 5.4;
      const amount = ctx.createGain();
      amount.gain.value = 0;
      amount.gain.setValueAtTime(0, o.t + 0.16);
      amount.gain.linearRampToValueAtTime(depth, o.t + 0.5);
      wave.connect(amount).connect(src.detune);
      wave.start(o.t);
      wave.stop(end + rel * 1.5);
    }
    const lfo = o.vibrato;
    if (lfo) {
      lfo.connect(src.detune);
      src.onended = () => {
        try {
          lfo.disconnect(src.detune);
        } catch {
          // the track was already torn down
        }
      };
    }
    src.connect(g);
    let tail: AudioNode = g;
    if (o.pan) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, o.pan));
      g.connect(p);
      tail = p;
    }
    tail.connect(o.dest);
    if (o.echo) tail.connect(o.echo);
    if (o.verb) {
      if (o.wet === undefined || o.wet === 1) tail.connect(o.verb);
      else {
        const share = ctx.createGain();
        share.gain.value = o.wet;
        tail.connect(share).connect(o.verb);
      }
    }
    src.start(o.t);
    src.stop(end + rel * 1.5);
  }

  // A drum: the kick, snare and timpani share one channel and the hats and cymbals another, as the drivers had them.
  private hit(key: string, seconds: number, play: (synth: Synth, dest: AudioNode) => void, t: number, vol: number, dest: AudioNode, pair: 'a' | 'b', prio: number, rate = DRUM_RATE): void {
    this.strike(this.take(key, () => this.drum(seconds, play, rate)), t, vol, dest, pair, prio, 1);
  }

  private strike(take: Take | null, t: number, vol: number, dest: AudioNode, pair: 'a' | 'b', prio: number, speed: number): void {
    if (!take) return;
    vol *= this.partGain.drums ?? 1;
    const src = this.live.createBufferSource();
    src.buffer = take.buffer;
    src.playbackRate.value = speed;
    const g = this.live.createGain();
    g.gain.value = 0;
    const cut = (at: number): void => {
      g.gain.cancelScheduledValues(at);
      g.gain.setValueAtTime(at <= t ? 0 : vol / TAKE_VOL, at);
      g.gain.linearRampToValueAtTime(0, at + 0.006);
      src.stop(Math.max(at, t) + 0.02);
    };
    if (!this.claim(`drum ${pair}`, prio, t, t + take.buffer.duration / speed, cut)) return;
    g.gain.setValueAtTime(vol / TAKE_VOL, t);
    src.connect(g).connect(dest);
    src.start(t);
  }

  override kick(kit: Kit, t: number, vol: number, dest: AudioNode, freq = 65): void {
    const f = Math.round(freq);
    this.hit(`kick|${kit}|${f}`, 1.5, (s, d) => s.kick(kit, 0.005, TAKE_VOL, d, f), t, vol, dest, 'a', 5);
  }

  override snare(kit: Kit, t: number, vol: number, dest: AudioNode): void {
    this.hit(`snare|${kit}`, 1.2, (s, d) => s.snare(kit, 0.005, TAKE_VOL, d), t, vol, dest, 'a', 5);
  }

  override hat(kit: Kit, t: number, vol: number, dest: AudioNode): void {
    this.hit(`hat|${kit}`, 0.8, (s, d) => s.hat(kit, 0.005, TAKE_VOL, d), t, vol, dest, 'b', 3, CYMBAL_RATE);
  }

  // (the deep ones on the kick's channel, the rest on the hats', and the hats give way to them)
  override perc(name: Perc, t: number, vol: number, dest: AudioNode): void {
    const low = LOW_PERC.has(name);
    this.hit(`perc|${name}`, 0.9, (s, d) => s.perc(name, 0.005, TAKE_VOL, d), t, vol, dest, low ? 'a' : 'b', low ? 5 : 3.5, low ? DRUM_RATE : CYMBAL_RATE);
  }

  // Makes the takes of a track's percussion before its first bar wants them.
  preparePerc(names: Perc[]): void {
    for (const name of names) this.take(`perc|${name}`, () => this.drum(0.9, (s, d) => s.perc(name, 0.005, TAKE_VOL, d), LOW_PERC.has(name) ? DRUM_RATE : CYMBAL_RATE));
  }

  override crash(kit: Kit, t: number, vol: number, dest: AudioNode, freq: number): void {
    const f = Math.round(freq);
    this.hit(`crash|${kit}|${f}`, 3, (s, d) => s.crash(kit, 0.005, TAKE_VOL, d, f), t, vol, dest, 'b', 2, CYMBAL_RATE);
  }

  // The timpani, shaped after real ones (SfcTimbres.ts) at each measured note, played faster or slower for the rest.
  private timpaniTake(midi: number): Take | null {
    return this.take(`timp|${midi}`, async () => {
      const freq = 440 * Math.pow(2, (midi - 69) / 12);
      const R = 32000;
      const raw = (await work({ kind: 'struck', t: STRUCK_TIMBRES.timpani[midi], freq, R, seed: `timpani|${midi}` })).data;
      this.level(raw, await record(R, 0.8, (s, d) => s.timpani(0.01, freq, TAKE_VOL, d)), R);
      return this.whole(raw, R, freq);
    });
  }

  override timpani(t: number, freq: number, vol: number, dest: AudioNode): void {
    const notes = REFERENCE_NOTES.timpani;
    const want = 69 + 12 * Math.log2(Math.max(1, freq) / 440);
    const midi = notes.reduce((x, y) => (Math.abs(y - want) < Math.abs(x - want) ? y : x));
    const take = this.timpaniTake(midi);
    this.strike(take, t, vol, dest, 'a', 5, take ? freq / take.ref : 1);
  }
}
