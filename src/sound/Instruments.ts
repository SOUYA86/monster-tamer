// The instruments of the BGM. Until now every layer of every track was one basic waveform (sine,
// triangle, saw or square) through the same low-pass and the same plucked envelope, so the fourteen
// zones differed in notes and tempo but not in sound. Each zone now has its own band: bells and
// vibraphone made by FM synthesis, plucked strings, a drawbar organ, a choir (formant filters), brass
// and strings, flute and reed, chip-tune pulse waves, and its own drum kit, room (reverb), grit and
// ambience. Everything is still synthesized on the spot with the Web Audio API. (ZONE_SOUNDS is that band: the game now
// plays the zones with an orchestra, ORCHESTRA_SOUNDS in Orchestra.ts, and the bands of TracksAlt.ts are as they were.)

import { LOOP_SECONDS, VOICE_RANGE, VOICE_STEP, renderVoice, type VoiceKind, type Vowel } from './Voices';
import { SECTIONS, SPECTRA, type Orchestration, type SectionDef } from './Orchestra';

export type Voice =
  // tuned, struck or plucked
  | 'bell' | 'glass' | 'epiano' | 'marimba' | 'xylo' | 'pluck' | 'harp'
  // sustained
  | 'organ' | 'pipe' | 'strings' | 'choir' | 'brass' | 'flute' | 'reed' | 'hollow' | 'shimmer' | 'eerie'
  // electronic
  | 'pulse12' | 'pulse25' | 'pulse50' | 'supersaw' | 'sawlead' | 'metal' | 'sine'
  // bass
  | 'sub' | 'sawbass' | 'squarebass' | 'fmbass' | 'pluckbass'
  // the orchestra (Orchestra.ts)
  | 'violins' | 'violas' | 'celli' | 'basses' | 'solovn' | 'tremolo' | 'spiccato' | 'pizz'
  | 'horns' | 'trumpets' | 'trombones' | 'tuba' | 'mutedtp'
  | 'orchflute' | 'piccolo' | 'oboe' | 'clarinet' | 'bassoon'
  | 'celesta' | 'glock'
  // what some zones bring in besides: a church organ, an electric guitar (the tune, and palm-muted power chords),
  // the instruments of an Arab orchestra (mizmar, ney, oud, qanun), sopranos and basses
  | 'pipeorgan' | 'guitar' | 'chug' | 'mizmar' | 'ney' | 'oud' | 'qanun' | 'soprano' | 'malechoir';

export type Kit = 'soft' | 'hand' | 'ice' | 'metal' | 'rock' | 'taiko' | 'dark' | 'chip' | 'bone' | 'electro' | 'orch';
// Percussion besides the kit's three drums, for the pieces whose rhythm is the point (Track.perc): each one sound,
// whatever the zone.
export type Perc =
  | 'clave' | 'block' | 'blocklo' | 'cowbell' | 'agogo' | 'agogolo' | 'conga' | 'tumba' | 'slap' | 'shaker' | 'tamb'
  | 'tom1' | 'tom2' | 'tom3' | 'surdo' | 'side' | 'rim' | 'clap' | 'stomp' | 'anvil' | 'triangle' | 'ride' | 'kickd' | 'snared';
// (the ones deep enough to share the kick's channel in the Super Famicom take)
export const LOW_PERC = new Set<Perc>(['tumba', 'tom2', 'tom3', 'surdo', 'stomp', 'kickd']);
export type Ambience =
  | 'none' | 'toll' | 'drip' | 'wind' | 'chimes' | 'crackle' | 'steam' | 'bubbles' | 'bones' | 'thunder'
  | 'rain' | 'ice' | 'pickaxe' | 'machine' | 'sonar' | 'twinkle' | 'heartbeat' | 'rattle' | 'zills' | 'embers';
export type Layer = 'pad' | 'bass' | 'arp' | 'lead';

// What one zone's band is made of (index = the track's index in Sound.ts).
export interface ZoneSound {
  pad: Voice;
  bass: Voice;
  arp: Voice;
  lead: Voice;
  kit: Kit;
  // The room: reverb length in seconds, how dark its tail is (a low-pass in Hz), how much of it is heard.
  space: { seconds: number; damp: number; mix: number };
  ambience: Ambience | Ambience[];
  // Grit (0..1) on everything but the echoes, and a low-pass over the whole mix (Hz) for a muffled, underwater sound.
  drive?: number;
  lowpass?: number;
  // The vowel of a choir voice.
  vowel?: 'ah' | 'oo';
  // Loudness of the whole track and of each layer, so the zones sit at about the same level.
  level: number;
  trim: { pad: number; bass: number; arp: number; lead: number; drums: number };
  // How wide the stereo field is (0 = mono).
  width: number;
  // An orchestra's zone: what it adds to the four layers (see Orchestra.ts).
  orch?: Orchestration;
}

export const ZONE_SOUNDS: ZoneSound[] = [
  // 0 old stone rooms: a hushed choir, music-box arpeggios, a bell for a lead, a slow toll
  { pad: 'choir', vowel: 'oo', bass: 'sub', arp: 'glass', lead: 'bell', kit: 'soft', space: { seconds: 3.2, damp: 2800, mix: 0.5 }, ambience: 'toll', level: 1.7, trim: { pad: 1, bass: 1, arp: 1, lead: 1, drums: 1 }, width: 0.5 },
  // 1 mossy caves: breathy flute, marimba drips, a woody bass, hand drums
  { pad: 'strings', bass: 'pluckbass', arp: 'marimba', lead: 'flute', kit: 'hand', space: { seconds: 2.4, damp: 2200, mix: 0.4 }, ambience: 'drip', level: 1.7, trim: { pad: 1, bass: 1, arp: 1, lead: 1, drums: 1 }, width: 0.6 },
  // 2 frozen caverns: shimmering pad, bells, vibraphone, a long bright hall
  { pad: 'shimmer', bass: 'sub', arp: 'bell', lead: 'glass', kit: 'ice', space: { seconds: 4.5, damp: 7000, mix: 0.6 }, ambience: 'chimes', level: 0.8, trim: { pad: 1, bass: 1, arp: 1, lead: 1, drums: 1 }, width: 0.8 },
  // 3 scorching mines: raw saws and an anvil beat, crackling heat
  { pad: 'supersaw', bass: 'sawbass', arp: 'pulse25', lead: 'sawlead', kit: 'metal', space: { seconds: 1, damp: 3000, mix: 0.18 }, ambience: 'crackle', drive: 0.3, level: 0.4, trim: { pad: 1, bass: 0.45, arp: 1, lead: 1, drums: 1 }, width: 0.5 },
  // 4 blood temple: church organ, a harpsichord, a plucked cello, a solo violin, timpani
  { pad: 'organ', bass: 'pluckbass', arp: 'pluck', lead: 'strings', kit: 'taiko', space: { seconds: 3.8, damp: 3500, mix: 0.5 }, ambience: 'none', level: 1.9, trim: { pad: 1, bass: 1, arp: 1, lead: 1, drums: 1 }, width: 0.6 },
  // 5 the void: a dissonant drone pad, electric piano, a wailing reed, a huge dark room
  { pad: 'eerie', bass: 'fmbass', arp: 'epiano', lead: 'reed', kit: 'dark', space: { seconds: 6, damp: 1800, mix: 0.65 }, ambience: 'wind', drive: 0.1, level: 0.27, trim: { pad: 1, bass: 0.35, arp: 1, lead: 1, drums: 1 }, width: 0.7 },
  // 6 machine works: chip-tune pulses, FM clangs, 8-bit drums, steam, a small hard room
  { pad: 'pulse50', bass: 'squarebass', arp: 'pulse12', lead: 'metal', kit: 'chip', space: { seconds: 0.5, damp: 5000, mix: 0.16 }, ambience: 'steam', drive: 0.25, level: 0.39, trim: { pad: 1, bass: 0.45, arp: 1, lead: 1, drums: 1 }, width: 0.3 },
  // 7 drowned city: a bossa nova through water -- soft strings, an electric piano comping, a woody bass, a sine tune
  { pad: 'strings', bass: 'pluckbass', arp: 'epiano', lead: 'sine', kit: 'soft', space: { seconds: 4, damp: 1600, mix: 0.6 }, ambience: 'bubbles', lowpass: 2400, level: 1.15, trim: { pad: 1, bass: 1, arp: 1, lead: 1, drums: 1 }, width: 0.8 },
  // 8 ossuary: hollow pipes, a clarinet-like lead, xylophone bones, dry bone clacks
  { pad: 'hollow', bass: 'pluckbass', arp: 'xylo', lead: 'hollow', kit: 'bone', space: { seconds: 2.8, damp: 2500, mix: 0.45 }, ambience: 'bones', level: 1.3, trim: { pad: 1, bass: 1, arp: 1, lead: 1, drums: 1 }, width: 0.5 },
  // 9 starlit hall: a pure airy pad, harp runs, a bright supersaw lead, clean electronic drums
  { pad: 'pipe', bass: 'sub', arp: 'harp', lead: 'supersaw', kit: 'electro', space: { seconds: 5, damp: 8000, mix: 0.6 }, ambience: 'chimes', level: 0.9, trim: { pad: 1, bass: 1, arp: 1, lead: 1, drums: 1 }, width: 1 },
  // 10 storm plateau: brass chords, a choir on the lead, galloping taiko, rolling thunder
  { pad: 'brass', bass: 'fmbass', arp: 'pluck', lead: 'choir', vowel: 'ah', kit: 'taiko', space: { seconds: 2.2, damp: 4500, mix: 0.35 }, ambience: 'thunder', drive: 0.12, level: 0.25, trim: { pad: 1, bass: 0.35, arp: 1, lead: 1, drums: 1 }, width: 0.7 },
  // 11 golden tomb: a droning reed, an oud-like lute, harp, a darbuka march
  { pad: 'reed', bass: 'pluckbass', arp: 'harp', lead: 'pluck', kit: 'hand', space: { seconds: 1.6, damp: 3200, mix: 0.3 }, ambience: 'wind', level: 1.8, trim: { pad: 1, bass: 1, arp: 1, lead: 1, drums: 1 }, width: 0.6 },
  // 12 ash fortress: distorted pulse leads, FM pings, hard hits, embers
  { pad: 'supersaw', bass: 'squarebass', arp: 'metal', lead: 'pulse50', kit: 'metal', space: { seconds: 1.2, damp: 2500, mix: 0.2 }, ambience: 'crackle', drive: 0.5, level: 0.13, trim: { pad: 1, bass: 0.3, arp: 1, lead: 1, drums: 1 }, width: 0.4 },
  // 13 the throne: a full choir, brass, fast pulses, a double kick in a vast hall
  { pad: 'choir', vowel: 'ah', bass: 'sawbass', arp: 'pulse25', lead: 'brass', kit: 'rock', space: { seconds: 5.5, damp: 4000, mix: 0.55 }, ambience: 'none', drive: 0.3, level: 0.155, trim: { pad: 1, bass: 0.35, arp: 1, lead: 1, drums: 1 }, width: 0.8 },
  // 14 misty aqueduct: soft strings, a harp rocking, a woody bass, a reed on the tune, hand drums, dripping
  { pad: 'strings', bass: 'pluckbass', arp: 'harp', lead: 'reed', kit: 'hand', space: { seconds: 3.4, damp: 2600, mix: 0.45 }, ambience: ['drip', 'wind'], level: 1.5, trim: { pad: 1, bass: 1, arp: 1, lead: 1, drums: 1 }, width: 0.6 },
];

const FLOOR = 0.0001;

export interface NoteOpts {
  layer: Layer;
  freq: number;
  t: number;
  dur: number;
  vol: number;
  dest: AudioNode;
  // The track's echo and the room's reverb, as sends already scaled for the layer.
  echo?: AudioNode | null;
  verb?: AudioNode | null;
  pan?: number;
  // The shared vibrato LFO (cents), for the voices that sing.
  vibrato?: GainNode | null;
  cutoff?: number;
  vowel?: 'ah' | 'oo';
  // How much the part matters when the Super Famicom take runs out of channels (Sfc.ts): higher is kept.
  prio?: number;
  // The Super Famicom take's channel line the note is played on (a later note of the same line takes its channel);
  // by default its voice and layer.
  line?: string;
  // Rendered to be a Super Famicom sample (Sfc.ts): one player, in tune, without the players' own vibrato or their
  // ragged entries, so that a stretch of it can be looped without freezing a beating in it (the driver adds the
  // vibrato when it plays the sample).
  sample?: boolean;
  // How much of the note goes to `verb` (a factor on that send; the Super Famicom take lays its echo on some notes
  // more than others).
  wet?: number;
  // The Super Famicom take: the chip's envelope falling, a moment after the note is struck, to this share of its level,
  // this quickly (s) -- a struck note's swell and fall, instead of the take's own.
  fall?: { level: number; tau: number };
  // The Super Famicom take: how long (s) the note dies away once its key comes off, instead of the layer's own -- longer
  // for a note a phrase ends on, so that it rings out into the rest after it instead of stopping short.
  release?: number;
}

// The lead guitar's vibrato (cents).
export const GUITAR_VIBRATO = 28;

export class Synth {
  private pulses = new Map<number, PeriodicWave>();
  private impulses = new Map<string, AudioBuffer>();
  private curves = new Map<number, Float32Array<ArrayBuffer>>();
  private spectra = new Map<string, PeriodicWave>();
  // Three slow LFOs the players of the orchestra share, so that a section does not waver as one.
  private vibratos: OscillatorNode[] = [];
  // The sung samples made so far, by voice, vowel and note.
  private voices = new Map<string, AudioBuffer>();

  constructor(
    private readonly ctx: AudioContext,
    private readonly noise: AudioBuffer,
  ) {}

  // --- shared pieces -----------------------------------------------------------------------------

  // A pulse wave of the given duty cycle (the difference of two saws).
  private pulse(duty: number): PeriodicWave {
    let w = this.pulses.get(duty);
    if (!w) {
      const n = 64;
      const real = new Float32Array(n);
      const imag = new Float32Array(n);
      for (let k = 1; k < n; k++) {
        real[k] = Math.sin(Math.PI * 2 * k * duty) / k;
        imag[k] = (1 - Math.cos(Math.PI * 2 * k * duty)) / k;
      }
      w = this.ctx.createPeriodicWave(real, imag);
      this.pulses.set(duty, w);
    }
    return w;
  }

  // The room: a decaying stereo noise tail, darker the later it is. A hall has a moment of silence and then a few
  // early reflections off its walls before the tail, which is most of what tells the ear how big it is.
  impulse(seconds: number, damp: number, hall = false): AudioBuffer {
    const key = `${seconds}|${damp}|${hall}`;
    let buf = this.impulses.get(key);
    if (!buf) {
      const sr = this.ctx.sampleRate;
      const len = Math.max(1, Math.floor(sr * seconds));
      buf = this.ctx.createBuffer(2, len, sr);
      for (let ch = 0; ch < 2; ch++) {
        const data = buf.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const x = i / len;
          const k = 1 - Math.exp((-Math.PI * 2 * damp * (1 - 0.75 * x)) / sr);
          lp += ((Math.random() * 2 - 1) - lp) * k;
          data[i] = lp * Math.pow(1 - x, 2.4) * (i < 64 ? i / 64 : 1);
        }
        if (hall) {
          const gap = Math.floor(sr * 0.022);
          data.copyWithin(gap, 0, len - gap);
          data.fill(0, 0, gap);
          // (the tail comes up behind the reflections)
          for (let i = gap; i < gap * 4; i++) data[i] *= (i - gap) / (gap * 3);
          [0.024, 0.033, 0.041, 0.056, 0.067, 0.079].forEach((at, k) => {
            const i = Math.floor(sr * at * (ch ? 1.07 : 1));
            if (i < len) data[i] += (k % 2 ? -1 : 1) * (0.55 - k * 0.06);
          });
        }
      }
      this.impulses.set(key, buf);
    }
    return buf;
  }

  // A soft clipper for grit.
  shaper(amount: number): WaveShaperNode {
    let curve = this.curves.get(amount);
    if (!curve) {
      const n = 1024;
      curve = new Float32Array(new ArrayBuffer(n * 4));
      const k = 1 + amount * 14;
      for (let i = 0; i < n; i++) {
        const x = (i / (n - 1)) * 2 - 1;
        curve[i] = Math.tanh(k * x) / Math.tanh(k);
      }
      this.curves.set(amount, curve);
    }
    const s = this.ctx.createWaveShaper();
    s.curve = curve;
    s.oversample = '2x';
    return s;
  }

  private osc(type: OscillatorType, freq: number, t: number, detune = 0): OscillatorNode {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (detune) o.detune.value = detune;
    return o;
  }

  private gain(v = 1): GainNode {
    const g = this.ctx.createGain();
    g.gain.value = v;
    return g;
  }

  private filter(type: BiquadFilterType, freq: number, q = 0.7): BiquadFilterNode {
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    return f;
  }

  // Attack, a decay to a sustain level, a hold until `hold` seconds, then a release. Returns the time
  // the voice is silent.
  private shape(g: AudioParam, t: number, vol: number, a: number, dec: number, sus: number, hold: number, rel: number): number {
    const top = t + a;
    const end = Math.max(t + hold, top + 0.02);
    const level = Math.max(FLOOR, vol * sus);
    g.setValueAtTime(FLOOR, t);
    g.linearRampToValueAtTime(vol, top);
    g.exponentialRampToValueAtTime(level, Math.min(end, top + dec));
    g.setValueAtTime(level, end);
    g.exponentialRampToValueAtTime(FLOOR, end + rel);
    return end + rel + 0.05;
  }

  // A struck sound: a quick attack and one long exponential fall.
  private ring(g: AudioParam, t: number, vol: number, life: number, a = 0.003): number {
    g.setValueAtTime(FLOOR, t);
    g.linearRampToValueAtTime(vol, t + a);
    g.exponentialRampToValueAtTime(FLOOR, t + a + life);
    return t + a + life + 0.05;
  }

  // Vibrato from the shared LFO.
  private wobble(osc: OscillatorNode, o: NoteOpts): void {
    const lfo = o.vibrato;
    if (!lfo) return;
    lfo.connect(osc.detune);
    osc.onended = () => {
      try {
        lfo.disconnect(osc.detune);
      } catch {
        // the track was already torn down
      }
    };
  }

  // The end of a voice: through a pan, to the mix, the echo and the room.
  private out(node: AudioNode, o: NoteOpts): void {
    let tail: AudioNode = node;
    if (o.pan && this.ctx.createStereoPanner) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, o.pan));
      node.connect(p);
      tail = p;
    }
    tail.connect(o.dest);
    if (o.echo) tail.connect(o.echo);
    if (o.verb) tail.connect(o.verb);
  }

  private stopAll(oscs: OscillatorNode[], at: number): void {
    for (const o of oscs) o.stop(at);
  }

  // --- the voices --------------------------------------------------------------------------------

  note(voice: Voice, o: NoteOpts): void {
    switch (voice) {
      case 'bell': return this.bell(o);
      case 'glass': return this.glass(o);
      case 'epiano': return this.epiano(o);
      case 'marimba': return this.marimba(o, false);
      case 'xylo': return this.marimba(o, true);
      case 'pluck': return this.pluck(o, 6, 1);
      case 'harp': return this.pluck(o, 4, 1.8);
      case 'organ': return this.organ(o);
      case 'pipe': return this.pipe(o);
      case 'strings': return this.strings(o);
      case 'choir': return this.choir(o);
      case 'brass': return this.brass(o);
      case 'flute': return this.flute(o);
      case 'reed': return this.reed(o, true);
      case 'hollow': return this.reed(o, false);
      case 'shimmer': return this.shimmer(o);
      case 'eerie': return this.eerie(o);
      case 'pulse12': return this.chip(o, 0.125);
      case 'pulse25': return this.chip(o, 0.25);
      case 'pulse50': return this.chip(o, 0.5);
      case 'supersaw': return this.supersaw(o);
      case 'sawlead': return this.sawlead(o);
      case 'metal': return this.metal(o);
      case 'sine': return this.sine(o);
      case 'sub': return this.sub(o);
      case 'sawbass': return this.analogBass(o, 'sawtooth');
      case 'squarebass': return this.analogBass(o, 'square');
      case 'fmbass': return this.fmbass(o);
      case 'pluckbass': return this.pluckbass(o);
      case 'spiccato': return this.bowShort(o, 'violin', 0.22, 2);
      case 'pizz': return this.bowShort(o, 'cello', 0.55, 1);
      case 'celesta': return this.struck(o, Math.max(o.dur, 0.9), [[1, 1, 1], [4, 0.26, 0.4], [8, 0.05, 0.15]]);
      case 'glock': return this.struck(o, Math.max(o.dur, 0.8), [[1, 1, 1], [2.76, 0.3, 0.35], [5.4, 0.12, 0.15]]);
      case 'pipeorgan': return this.pipeOrgan(o);
      case 'guitar': return this.guitar(o, false);
      case 'chug': return this.guitar(o, true);
      case 'oud': return this.oud(o);
      case 'qanun': return this.pluck(o, 8, 1.1);
      case 'soprano': return this.sung(o, 'female');
      case 'malechoir': return this.sung(o, 'male');
      default: {
        const def = SECTIONS[voice];
        if (def) this.section(o, def);
      }
    }
  }

  // Two operators: a sine carrier, a sine modulator at `ratio`, whose depth (Hz) falls from `from` to `to`
  // over `over` seconds.
  private fm(o: NoteOpts, ratio: number, from: number, to: number, over: number): { car: OscillatorNode; mod: OscillatorNode } {
    const car = this.osc('sine', o.freq, o.t);
    const mod = this.osc('sine', o.freq * ratio, o.t);
    const depth = this.gain();
    depth.gain.setValueAtTime(Math.max(0.01, from), o.t);
    depth.gain.exponentialRampToValueAtTime(Math.max(0.01, to), o.t + over);
    mod.connect(depth).connect(car.frequency);
    return { car, mod };
  }

  // Bell: FM at 1:3, ringing (a whole-number ratio, so the pitch stays clear).
  private bell(o: NoteOpts): void {
    const life = Math.max(o.dur, 1.5);
    const { car, mod } = this.fm(o, 3, o.freq * 1.3, o.freq * 0.04, life * 0.6);
    const g = this.gain(0);
    const stop = this.ring(g.gain, o.t, o.vol, life);
    const top = this.osc('sine', o.freq * 2.01, o.t);
    const tg = this.gain(0);
    this.ring(tg.gain, o.t, o.vol * 0.22, life * 0.5);
    car.connect(g);
    top.connect(tg);
    this.out(g, o);
    this.out(tg, o);
    car.start(o.t);
    mod.start(o.t);
    top.start(o.t);
    this.stopAll([car, mod, top], stop);
  }

  // Vibraphone: sine partials at 1, 4 and 10 (the tuned bars of the real thing), with a tremolo.
  private glass(o: NoteOpts): void {
    const life = Math.max(o.dur, 1.2);
    const g = this.gain(0);
    const stop = this.ring(g.gain, o.t, o.vol, life);
    const oscs: OscillatorNode[] = [];
    for (const [ratio, amp, fall] of [[1, 1, 1], [4, 0.3, 0.45], [10, 0.08, 0.2]] as const) {
      const p = this.osc('sine', o.freq * ratio, o.t);
      const pg = this.gain(amp);
      // the higher partials die away sooner
      pg.gain.setValueAtTime(amp, o.t);
      pg.gain.exponentialRampToValueAtTime(0.001, o.t + life * fall);
      p.connect(pg).connect(g);
      p.start(o.t);
      oscs.push(p);
    }
    const trem = this.osc('sine', 5.4, o.t);
    const depth = this.gain(o.vol * 0.28);
    trem.connect(depth).connect(g.gain);
    trem.start(o.t);
    oscs.push(trem);
    this.out(g, o);
    this.stopAll(oscs, stop);
  }

  // Electric piano: FM at 1:1 with a little tine.
  private epiano(o: NoteOpts): void {
    const life = Math.max(o.dur, 0.5) * 1.4;
    const { car, mod } = this.fm(o, 1, o.freq * 1.7, o.freq * 0.12, 0.45);
    const tine = this.osc('sine', o.freq * 14, o.t);
    const tg = this.gain(0);
    tg.gain.setValueAtTime(o.freq * 0.5, o.t);
    tg.gain.exponentialRampToValueAtTime(0.01, o.t + 0.05);
    tine.connect(tg).connect(car.frequency);
    const g = this.gain(0);
    const stop = this.ring(g.gain, o.t, o.vol, life, 0.004);
    car.connect(g);
    this.out(g, o);
    car.start(o.t);
    mod.start(o.t);
    tine.start(o.t);
    this.stopAll([car, mod, tine], stop);
  }

  // Marimba / xylophone: a sine with a short, bright overtone.
  private marimba(o: NoteOpts, bright: boolean): void {
    const life = bright ? 0.24 : 0.5;
    const g = this.gain(0);
    const stop = this.ring(g.gain, o.t, o.vol, life, 0.002);
    const oscs: OscillatorNode[] = [];
    const parts: Array<[number, number, number]> = bright ? [[1, 1, 1], [3, 0.42, 0.5], [6, 0.16, 0.2]] : [[1, 1, 1], [4, 0.34, 0.2]];
    for (const [ratio, amp, fall] of parts) {
      const p = this.osc('sine', o.freq * ratio, o.t);
      const pg = this.gain(amp);
      pg.gain.setValueAtTime(amp, o.t);
      pg.gain.exponentialRampToValueAtTime(0.001, o.t + life * fall);
      p.connect(pg).connect(g);
      p.start(o.t);
      oscs.push(p);
    }
    this.out(g, o);
    this.stopAll(oscs, stop);
  }

  // A plucked string: harmonics that die away the faster the higher they are.
  private pluck(o: NoteOpts, partials: number, sustain: number): void {
    const life = Math.max(o.dur, 0.45) * 1.4 * sustain;
    const g = this.gain(0);
    const stop = this.ring(g.gain, o.t, o.vol, life, 0.002);
    const oscs: OscillatorNode[] = [];
    for (let h = 1; h <= partials; h++) {
      const p = this.osc(h % 2 ? 'sine' : 'triangle', o.freq * h, o.t);
      const amp = 1 / (h * h * 0.55 + 0.45);
      const pg = this.gain(amp);
      pg.gain.setValueAtTime(amp, o.t);
      pg.gain.exponentialRampToValueAtTime(0.001, o.t + life / (1 + 1.1 * (h - 1)));
      p.connect(pg).connect(g);
      p.start(o.t);
      oscs.push(p);
    }
    this.out(g, o);
    this.stopAll(oscs, stop);
  }

  // Drawbar organ with a slow rotary shimmer.
  private organ(o: NoteOpts): void {
    const g = this.gain(0);
    const stop = this.shape(g.gain, o.t, o.vol, 0.014, 0.05, 1, o.dur, 0.12);
    const oscs: OscillatorNode[] = [];
    for (const [ratio, amp] of [[1, 0.8], [2, 1], [3, 0.7], [4, 0.45], [6, 0.28], [8, 0.16]] as const) {
      const p = this.osc('sine', o.freq * ratio, o.t);
      const pg = this.gain(amp * 0.3);
      p.connect(pg).connect(g);
      p.start(o.t);
      oscs.push(p);
    }
    const rot = this.osc('sine', 6.1, o.t);
    const depth = this.gain(o.vol * 0.16);
    rot.connect(depth).connect(g.gain);
    rot.start(o.t);
    oscs.push(rot);
    this.out(g, o);
    this.stopAll(oscs, stop);
  }

  // Flue pipes: a few sines, no edge.
  private pipe(o: NoteOpts): void {
    const g = this.gain(0);
    const stop = this.shape(g.gain, o.t, o.vol, Math.min(0.5, o.dur * 0.3), 0.1, 1, o.dur, 0.3);
    const oscs: OscillatorNode[] = [];
    for (const [ratio, amp, det] of [[1, 1, -3], [1, 1, 3], [2, 0.35, 0], [4, 0.12, 0]] as const) {
      const p = this.osc('sine', o.freq * ratio, o.t, det);
      const pg = this.gain(amp * 0.5);
      p.connect(pg).connect(g);
      p.start(o.t);
      oscs.push(p);
    }
    this.out(g, o);
    this.stopAll(oscs, stop);
  }

  // Bowed strings: three detuned saws behind a low-pass, a slow bow on a pad and a quicker one on a lead.
  private strings(o: NoteOpts): void {
    const pad = o.layer === 'pad';
    const lp = this.filter('lowpass', Math.min(o.freq * 7, o.cutoff ?? 3200), 0.4);
    const g = this.gain(0);
    const stop = this.shape(g.gain, o.t, o.vol, pad ? Math.min(0.7, o.dur * 0.35) : 0.1, 0.2, 0.9, o.dur, pad ? 0.35 : 0.2);
    const oscs: OscillatorNode[] = [];
    for (const det of [-9, 0, 9]) {
      const p = this.osc('sawtooth', o.freq, o.t, det);
      const pg = this.gain(0.34);
      p.connect(pg).connect(lp);
      p.start(o.t);
      oscs.push(p);
      if (!pad) this.wobble(p, o);
    }
    lp.connect(g);
    this.out(g, o);
    this.stopAll(oscs, stop);
  }

  // A choir: saws through the formants of a vowel.
  // The choir: the men on the low notes, the women on the high, both in the middle.
  private choir(o: NoteOpts): void {
    const midi = 69 + 12 * Math.log2(o.freq / 440);
    if (midi < 64) this.sung(o, 'male', 1.5 * (midi < 57 ? 1 : 0.7));
    if (midi >= 57) this.sung(o, 'female', 1.5 * (midi >= 64 ? 1 : 0.7));
  }

  // Brass: saws whose filter swells open on the attack.
  private brass(o: NoteOpts): void {
    const pad = o.layer === 'pad';
    const lp = this.filter('lowpass', o.freq * 1.5, 1.1);
    const open = Math.min(o.freq * 6, 5000);
    const swell = pad ? 0.3 : 0.09;
    lp.frequency.setValueAtTime(o.freq * 1.5, o.t);
    lp.frequency.linearRampToValueAtTime(open, o.t + swell);
    lp.frequency.exponentialRampToValueAtTime(Math.max(o.freq * 2.5, 200), o.t + swell + 0.3);
    const g = this.gain(0);
    const stop = this.shape(g.gain, o.t, o.vol, pad ? 0.25 : 0.045, 0.2, 0.78, o.dur, pad ? 0.3 : 0.09);
    const oscs: OscillatorNode[] = [];
    for (const det of [-4, 4]) {
      const p = this.osc('sawtooth', o.freq, o.t, det);
      const pg = this.gain(0.5);
      p.connect(pg).connect(lp);
      p.start(o.t);
      oscs.push(p);
      if (!pad) this.wobble(p, o);
    }
    lp.connect(g);
    this.out(g, o);
    this.stopAll(oscs, stop);
  }

  // A flute: a near-sine with a breath of noise.
  private flute(o: NoteOpts): void {
    const g = this.gain(0);
    const stop = this.shape(g.gain, o.t, o.vol, 0.06, 0.1, 0.9, o.dur, 0.12);
    const oscs: OscillatorNode[] = [];
    const a = this.osc('sine', o.freq, o.t);
    const b = this.osc('sine', o.freq * 2, o.t);
    const bg = this.gain(0.1);
    a.connect(g);
    b.connect(bg).connect(g);
    a.start(o.t);
    b.start(o.t);
    oscs.push(a, b);
    this.wobble(a, o);
    const breath = this.ctx.createBufferSource();
    breath.buffer = this.noise;
    const bp = this.filter('bandpass', Math.min(o.freq * 2.4, 6000), 2.2);
    const ng = this.gain(0);
    ng.gain.setValueAtTime(FLOOR, o.t);
    ng.gain.linearRampToValueAtTime(o.vol * 0.5, o.t + 0.05);
    ng.gain.exponentialRampToValueAtTime(o.vol * 0.12, o.t + 0.3);
    ng.gain.setValueAtTime(o.vol * 0.12, o.t + Math.max(o.dur, 0.2));
    ng.gain.exponentialRampToValueAtTime(FLOOR, o.t + Math.max(o.dur, 0.2) + 0.12);
    breath.connect(bp).connect(ng).connect(g);
    breath.start(o.t, Math.random() * 0.5);
    breath.stop(stop);
    this.out(g, o);
    this.stopAll(oscs, stop);
  }

  // Reed: a nasal oboe (saw through a resonant peak), or, hollow, a clarinet (a square through a low-pass).
  private reed(o: NoteOpts, nasal: boolean): void {
    const pad = o.layer === 'pad';
    const g = this.gain(0);
    const stop = this.shape(g.gain, o.t, o.vol, pad ? Math.min(0.5, o.dur * 0.3) : 0.04, 0.12, 0.92, o.dur, pad ? 0.3 : 0.1);
    const p = this.osc(nasal ? 'sawtooth' : 'square', o.freq, o.t);
    const lp = this.filter('lowpass', nasal ? 2600 : 1300, 0.6);
    if (nasal) {
      const peak = this.filter('peaking', 1250, 2.5);
      peak.gain.value = 10;
      p.connect(lp).connect(peak).connect(g);
    } else {
      p.connect(lp).connect(g);
    }
    p.start(o.t);
    this.wobble(p, o);
    this.out(g, o);
    this.stopAll([p], stop);
  }

  // A cold, airy pad: sines in pairs a few cents apart, so the upper partials slowly beat.
  private shimmer(o: NoteOpts): void {
    const g = this.gain(0);
    const stop = this.shape(g.gain, o.t, o.vol, Math.min(0.8, o.dur * 0.4), 0.2, 1, o.dur, 0.45);
    const oscs: OscillatorNode[] = [];
    for (const [ratio, amp] of [[1, 1], [2, 0.7], [3, 0.5], [4, 0.35], [6, 0.18]] as const) {
      for (const det of [-5, 5]) {
        const p = this.osc('sine', o.freq * ratio, o.t, det);
        const pg = this.gain(amp * 0.22);
        p.connect(pg).connect(g);
        p.start(o.t);
        oscs.push(p);
      }
    }
    this.out(g, o);
    this.stopAll(oscs, stop);
  }

  // An uneasy pad: the note, a slightly detuned fifth and an octave, with a slow tremor (uneasy, not out of tune).
  private eerie(o: NoteOpts): void {
    const g = this.gain(0);
    const stop = this.shape(g.gain, o.t, o.vol, Math.min(0.9, o.dur * 0.4), 0.2, 1, o.dur, 0.5);
    const oscs: OscillatorNode[] = [];
    for (const [ratio, amp, type] of [[1, 1, 'triangle'], [1.5, 0.5, 'sine'], [2, 0.3, 'sine']] as const) {
      const p = this.osc(type, o.freq * ratio, o.t, ratio === 1 ? 0 : 4);
      const pg = this.gain(amp * 0.5);
      p.connect(pg).connect(g);
      p.start(o.t);
      oscs.push(p);
    }
    const trem = this.osc('sine', 0.4 + Math.random() * 0.3, o.t);
    const depth = this.gain(o.vol * 0.35);
    trem.connect(depth).connect(g.gain);
    trem.start(o.t);
    oscs.push(trem);
    this.out(g, o);
    this.stopAll(oscs, stop);
  }

  // Chip tune: a pulse wave of a fixed duty, a hard attack and a short decay.
  private chip(o: NoteOpts, duty: number): void {
    const pad = o.layer === 'pad';
    const p = this.ctx.createOscillator();
    p.setPeriodicWave(this.pulse(duty));
    p.frequency.setValueAtTime(o.freq, o.t);
    const lp = this.filter('lowpass', pad ? Math.min(o.cutoff ?? 1400, 1800) : 7000, 0.5);
    const g = this.gain(0);
    const stop = this.shape(g.gain, o.t, o.vol, pad ? 0.1 : 0.003, 0.14, pad ? 0.9 : 0.5, o.dur, pad ? 0.25 : 0.04);
    p.connect(lp).connect(g);
    p.start(o.t);
    this.wobble(p, o);
    this.out(g, o);
    this.stopAll([p], stop);
  }

  // Five detuned saws.
  private supersaw(o: NoteOpts): void {
    const pad = o.layer === 'pad';
    const lp = this.filter('lowpass', pad ? (o.cutoff ?? 3000) : Math.min(o.freq * 8, 6500), 0.5);
    const g = this.gain(0);
    const stop = this.shape(g.gain, o.t, o.vol, pad ? Math.min(0.5, o.dur * 0.3) : 0.012, 0.25, pad ? 1 : 0.6, o.dur, pad ? 0.25 : 0.07);
    const oscs: OscillatorNode[] = [];
    for (const det of [-22, -11, 0, 11, 22]) {
      const p = this.osc('sawtooth', o.freq, o.t, det);
      const pg = this.gain(0.2);
      p.connect(pg).connect(lp);
      p.start(o.t);
      oscs.push(p);
      if (!pad) this.wobble(p, o);
    }
    lp.connect(g);
    this.out(g, o);
    this.stopAll(oscs, stop);
  }

  // An analog-style lead: a saw whose filter closes as the note goes.
  private sawlead(o: NoteOpts): void {
    const lp = this.filter('lowpass', 5500, 3);
    lp.frequency.setValueAtTime(Math.min(o.freq * 9, 7000), o.t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(o.freq * 2, 400), o.t + Math.max(o.dur, 0.3));
    const g = this.gain(0);
    const stop = this.shape(g.gain, o.t, o.vol, 0.008, 0.2, 0.7, o.dur, 0.08);
    const oscs: OscillatorNode[] = [];
    for (const det of [-6, 6]) {
      const p = this.osc('sawtooth', o.freq, o.t, det);
      const pg = this.gain(0.5);
      p.connect(pg).connect(lp);
      p.start(o.t);
      oscs.push(p);
      this.wobble(p, o);
    }
    lp.connect(g);
    this.out(g, o);
    this.stopAll(oscs, stop);
  }

  // An FM clang: a harsh modulator at 1:2 that dies away fast (whole-number, so it is still a note).
  private metal(o: NoteOpts): void {
    const life = Math.max(o.dur, 0.35) * 1.2;
    const { car, mod } = this.fm(o, 2, o.freq * 2.2, o.freq * 0.15, life * 0.5);
    const g = this.gain(0);
    const stop = this.ring(g.gain, o.t, o.vol, life, 0.002);
    car.connect(g);
    this.out(g, o);
    car.start(o.t);
    mod.start(o.t);
    this.stopAll([car, mod], stop);
  }

  // A pure sine with a slow swell, for a mellow lead.
  private sine(o: NoteOpts): void {
    const g = this.gain(0);
    const stop = this.shape(g.gain, o.t, o.vol, 0.05, 0.2, 0.85, o.dur, 0.2);
    const p = this.osc('sine', o.freq, o.t);
    const h = this.osc('sine', o.freq * 2, o.t);
    const hg = this.gain(0.18);
    p.connect(g);
    h.connect(hg).connect(g);
    p.start(o.t);
    h.start(o.t);
    this.wobble(p, o);
    this.out(g, o);
    this.stopAll([p, h], stop);
  }

  // --- the orchestra ----------------------------------------------------------------------------

  private spectrum(name: keyof typeof SPECTRA): PeriodicWave {
    let w = this.spectra.get(name);
    if (!w) {
      const amps = SPECTRA[name];
      const real = new Float32Array(amps.length + 1);
      const imag = new Float32Array(amps.length + 1);
      amps.forEach((a, i) => {
        imag[i + 1] = a;
      });
      w = this.ctx.createPeriodicWave(real, imag);
      this.spectra.set(name, w);
    }
    return w;
  }

  // One player's vibrato: it comes in a moment after the note, as a player's does.
  private vibrate(p: OscillatorNode, t: number, cents: number, player: number): void {
    if (!this.vibratos.length) {
      this.vibratos = [4.9, 5.4, 5.9].map((hz) => {
        const lfo = this.osc('sine', hz, this.ctx.currentTime);
        lfo.start();
        return lfo;
      });
    }
    const lfo = this.vibratos[player % 3];
    const depth = this.gain(0);
    depth.gain.setValueAtTime(0, t + 0.16);
    depth.gain.linearRampToValueAtTime(cents, t + 0.5);
    lfo.connect(depth).connect(p.detune);
    p.onended = () => lfo.disconnect(depth);
  }

  // A section of players on one note (see SectionDef).
  private section(o: NoteOpts, def: SectionDef): void {
    const pad = o.layer === 'pad';
    const seated = { ...o, pan: def.seat + (o.pan ?? 0) * 0.35 };
    const open = Math.min(o.freq * def.bright, def.ceiling);
    const lp = this.filter('lowpass', open, 0.5);
    if (def.blare && !pad) {
      const top = o.t + 0.035;
      lp.frequency.setValueAtTime(open * 0.3, o.t);
      lp.frequency.linearRampToValueAtTime(Math.min(open * def.blare, 16000), top);
      lp.frequency.setTargetAtTime(open, top, 0.1);
    } else if (def.swell) {
      lp.frequency.setValueAtTime(open * 0.4, o.t);
      lp.frequency.linearRampToValueAtTime(open, o.t + def.swell * (pad ? 2 : 1));
    }
    const g = this.gain(0);
    const attack = Math.min(pad ? def.padAttack : def.attack, Math.max(0.01, o.dur * 0.4));
    const stop = this.shape(g.gain, o.t, o.vol, attack, 0.18, def.sustain, o.dur, def.release);
    const oscs: OscillatorNode[] = [];
    const players = o.sample ? [0] : def.players;
    const each = 1 / Math.sqrt(players.length);
    const scoop = def.scoop && !pad ? def.scoop : 0;
    const grace = def.grace && !pad && o.dur > 0.2 ? def.grace : 0;
    players.forEach((cents, i) => {
      const p = this.ctx.createOscillator();
      p.setPeriodicWave(this.spectrum(def.wave));
      if (grace) {
        p.frequency.setValueAtTime(o.freq * Math.pow(2, grace / 12), o.t);
        p.frequency.setValueAtTime(o.freq * Math.pow(2, grace / 12), o.t + 0.05);
        p.frequency.exponentialRampToValueAtTime(o.freq, o.t + 0.075);
      } else {
        p.frequency.setValueAtTime(o.freq * Math.pow(2, -scoop / 1200), o.t);
        if (scoop) p.frequency.exponentialRampToValueAtTime(o.freq, o.t + 0.05 + scoop / 1500);
      }
      p.detune.value = o.sample ? 0 : cents + Math.random() * 2 - 1;
      const pg = this.gain(each);
      p.connect(pg).connect(lp);
      p.start(o.t + (o.sample ? 0 : Math.random() * def.spread));
      oscs.push(p);
      if (def.vibrato && o.dur > 0.3 && !o.sample) this.vibrate(p, o.t, def.vibrato, i);
    });
    let tail: AudioNode = lp;
    if (def.highpass) tail = tail.connect(this.filter('highpass', def.highpass, 0.7));
    for (const [hz, db, q] of def.formants ?? []) {
      const peak = this.filter('peaking', hz, q);
      peak.gain.value = db;
      tail = tail.connect(peak);
    }
    tail.connect(g);
    if (def.tremolo) {
      const trem = this.osc('sine', def.tremolo + (o.sample ? 0.5 : Math.random()), o.t);
      const depth = this.gain(o.vol * 0.4);
      trem.connect(depth).connect(g.gain);
      trem.start(o.t);
      oscs.push(trem);
    }
    this.out(g, seated);
    this.stopAll(oscs, stop);
    if (def.chiff && !pad) {
      const noise = this.gain(1);
      this.out(noise, { ...seated, echo: null });
      this.burst(o.t, 0.05, o.vol * def.chiff.share, 'bandpass', Math.min(o.freq * def.chiff.at, 6500), def.chiff.q, noise);
    }
    if (def.breath && !pad) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noise;
      src.loop = true;
      const air = this.filter('bandpass', Math.min(o.freq * def.breath.at, 9000), 0.9);
      const ag = this.gain(0);
      this.shape(ag.gain, o.t, o.vol * def.breath.share, attack, 0.18, 0.7, o.dur, def.release);
      src.connect(air).connect(ag);
      this.out(ag, { ...seated, echo: null });
      src.start(o.t, Math.random() * 0.5);
      src.stop(stop);
    }
  }

  // A short stroke of a section: spiccato off the string, or pizzicato.
  private bowShort(o: NoteOpts, wave: keyof typeof SPECTRA, life: number, players: number): void {
    const span = Math.min(life, Math.max(o.dur * 1.3, 0.12));
    const lp = this.filter('lowpass', 900, 0.6);
    lp.frequency.setValueAtTime(Math.min(o.freq * 10, 6000), o.t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(o.freq * 2, 180), o.t + span);
    const g = this.gain(0);
    const stop = this.ring(g.gain, o.t, o.vol, span, 0.004);
    const oscs: OscillatorNode[] = [];
    for (let i = 0; i < players; i++) {
      const p = this.ctx.createOscillator();
      p.setPeriodicWave(this.spectrum(wave));
      p.frequency.setValueAtTime(o.freq, o.t);
      p.detune.value = (i - (players - 1) / 2) * 8;
      p.connect(lp);
      p.start(o.t + i * 0.004);
      oscs.push(p);
    }
    lp.connect(g);
    this.out(g, o);
    this.stopAll(oscs, stop);
  }

  // Tuned metal: each partial of `parts` (ratio, level, and its share of the life).
  private struck(o: NoteOpts, life: number, parts: Array<[number, number, number]>): void {
    const g = this.gain(0);
    const stop = this.ring(g.gain, o.t, o.vol, life, 0.002);
    const oscs: OscillatorNode[] = [];
    for (const [ratio, amp, fall] of parts) {
      const p = this.osc('sine', o.freq * ratio, o.t);
      const pg = this.gain(amp);
      pg.gain.setValueAtTime(amp, o.t);
      pg.gain.exponentialRampToValueAtTime(0.001, o.t + life * fall);
      p.connect(pg).connect(g);
      p.start(o.t);
      oscs.push(p);
    }
    this.out(g, o);
    this.stopAll(oscs, stop);
  }

  // A church organ: flue ranks at 8', 4', 2' and a mixture, each pipe speaking with a puff of air and no tremulant;
  // in the bass, the pedal's 8', 4' and 2' (the bass line is already two octaves down).
  private pipeOrgan(o: NoteOpts): void {
    const ranks: Array<[number, number]> = o.layer === 'bass' ? [[1, 1], [2, 0.55], [4, 0.18]] : [[1, 1], [2, 0.62], [4, 0.34], [3, 0.22], [6, 0.13], [8, 0.08]];
    const g = this.gain(0);
    const stop = this.shape(g.gain, o.t, o.vol, 0.07, 0.1, 0.95, o.dur, 0.28);
    const oscs: OscillatorNode[] = [];
    ranks.forEach(([ratio, amp], i) => {
      const p = this.osc(i % 2 ? 'triangle' : 'sine', o.freq * ratio, o.t, ((i % 3) - 1) * 2);
      const pg = this.gain(amp * 0.3);
      p.connect(pg).connect(g);
      p.start(o.t);
      oscs.push(p);
    });
    this.out(g, o);
    this.stopAll(oscs, stop);
    const puff = this.gain(1);
    this.out(puff, { ...o, echo: null });
    this.burst(o.t, 0.05, o.vol * 0.1, 'bandpass', Math.min(o.freq * 6, 7000), 2, puff);
  }

  // An electric guitar through a driven amp: two saws a little apart, clipped hard, then the speaker cabinet (a
  // low-pass with a bump in the upper mids). The tune slides up into its notes with a wide vibrato on the long ones;
  // `chug` is a palm-muted power chord (the root, the fifth and the octave struck together and choked).
  private guitar(o: NoteOpts, chug: boolean): void {
    const pre = this.gain(chug ? 2.4 : 3);
    const hp = this.filter('highpass', chug ? 90 : 160, 0.7);
    const drive = this.shaper(0.9);
    const cab = this.filter('lowpass', chug ? 2400 : 4200, 0.9);
    const mid = this.filter('peaking', 1500, 1.1);
    mid.gain.value = 5;
    const g = this.gain(0);
    const stop = chug ? this.ring(g.gain, o.t, o.vol, 0.16, 0.003) : this.shape(g.gain, o.t, o.vol, 0.006, 0.25, 0.75, o.dur, 0.12);
    pre.connect(hp).connect(drive).connect(cab).connect(mid).connect(g);
    const oscs: OscillatorNode[] = [];
    const notes = chug ? [1, 1.5, 2] : o.sample ? [1] : [1, 1];
    notes.forEach((ratio, i) => {
      const p = this.osc('sawtooth', o.freq * ratio, o.t, chug || o.sample ? 0 : i ? 7 : -7);
      if (!chug) {
        p.frequency.setValueAtTime(o.freq * Math.pow(2, -60 / 1200), o.t);
        p.frequency.exponentialRampToValueAtTime(o.freq, o.t + 0.07);
        if (o.dur > 0.3 && !o.sample) this.vibrate(p, o.t, GUITAR_VIBRATO, i);
      }
      const pg = this.gain(1 / notes.length);
      p.connect(pg).connect(pre);
      p.start(o.t);
      oscs.push(p);
    });
    this.out(g, o);
    this.stopAll(oscs, stop);
  }

  // An oud: a fretless lute plucked with a plectrum, woody and a little nasal; a long note is a fast tremolo of the
  // plectrum, as an oud player holds one.
  private oud(o: NoteOpts): void {
    const body = this.filter('peaking', 950, 1.6);
    body.gain.value = 6;
    const g = this.gain(1);
    body.connect(g);
    this.out(g, o);
    const strokes = o.dur > 0.45 ? Math.min(14, Math.floor(o.dur / 0.105)) : 1;
    let end = o.t;
    for (let k = 0; k < strokes; k++) {
      const t = o.t + k * 0.105;
      const life = strokes > 1 && k < strokes - 1 ? 0.16 : 0.75;
      const p = this.ctx.createOscillator();
      p.setPeriodicWave(this.spectrum('oud'));
      p.frequency.setValueAtTime(o.freq, t);
      const lp = this.filter('lowpass', Math.min(o.freq * 9, 7000), 0.7);
      lp.frequency.setValueAtTime(Math.min(o.freq * 9, 7000), t);
      lp.frequency.exponentialRampToValueAtTime(Math.max(o.freq * 1.6, 200), t + life);
      const sg = this.gain(0);
      end = this.ring(sg.gain, t, o.vol * (k === 0 ? 1 : 0.6), life, 0.002);
      p.connect(lp).connect(sg).connect(body);
      p.start(t);
      p.stop(end);
    }
    void end;
  }

  // The sample of a voice singing a vowel at MIDI note `ref` (one of the VOICE_STEP grid), made the first time.
  private voiceSample(kind: VoiceKind, vowel: Vowel, ref: number): AudioBuffer {
    const key = `${kind} ${vowel} ${ref}`;
    let buffer = this.voices.get(key);
    if (!buffer) {
      const rate = this.ctx.sampleRate;
      const data = renderVoice(kind, vowel, ref, rate, ref * 7919 + (kind === 'male' ? 1 : 2) + (vowel === 'oo' ? 3 : 0));
      buffer = this.ctx.createBuffer(1, data.length, rate);
      buffer.copyToChannel(data, 0);
      this.voices.set(key, buffer);
    }
    return buffer;
  }

  // Makes a voice's samples over its whole range ahead of time, one every few milliseconds (about 10 ms each).
  prepareVoices(kind: VoiceKind, vowel: Vowel): void {
    const [lo, hi] = VOICE_RANGE[kind];
    const refs: number[] = [];
    for (let ref = lo; ref <= hi; ref += VOICE_STEP) if (!this.voices.has(`${kind} ${vowel} ${ref}`)) refs.push(ref);
    const next = (): void => {
      const ref = refs.shift();
      if (ref === undefined) return;
      this.voiceSample(kind, vowel, ref);
      setTimeout(next, 15);
    };
    next();
  }

  // Singers, from the sung samples (Voices.ts): three of them on a note, each started at its own place in the take (so
  // their vibratos and wavers do not line up), a few cents apart and not quite together, scooping up into the note.
  private sung(o: NoteOpts, kind: VoiceKind, share = 1): void {
    const pad = o.layer === 'pad';
    const midi = 69 + 12 * Math.log2(o.freq / 440);
    const [lo, hi] = VOICE_RANGE[kind];
    const ref = Math.max(lo, Math.min(hi, lo + VOICE_STEP * Math.round((midi - lo) / VOICE_STEP)));
    const buffer = this.voiceSample(kind, o.vowel ?? 'ah', ref);
    const g = this.gain(0);
    // (as loud as the formant saws they replace, so the zones keep their balance)
    const level = share * (kind === 'male' ? 1.47 : 1.37);
    const stop = this.shape(g.gain, o.t, o.vol * level, pad ? Math.min(0.6, o.dur * 0.35) : 0.1, 0.2, 0.9, o.dur, pad ? 0.45 : 0.28);
    const singers = o.sample ? 1 : pad ? 2 : 3;
    const rate = o.freq / (440 * Math.pow(2, (ref - 69) / 12));
    for (let i = 0; i < singers; i++) {
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.loopEnd = LOOP_SECONDS;
      src.playbackRate.value = rate;
      const cents = o.sample ? 0 : (i - (singers - 1) / 2) * 9 + (Math.random() - 0.5) * 4;
      if (pad) src.detune.value = cents;
      else {
        src.detune.setValueAtTime(cents - 45, o.t);
        src.detune.setTargetAtTime(cents, o.t, 0.035);
      }
      const sg = this.gain(1 / Math.sqrt(singers));
      src.connect(sg).connect(g);
      src.start(o.t + Math.random() * 0.03, Math.random() * LOOP_SECONDS);
      src.stop(stop);
    }
    this.out(g, o);
  }

  // The strings' bus: the body of the instruments, and the ensemble (two short wavering delays, left and right) that
  // turns a few oscillators into a section. Returns its input; the nodes it makes go on `owned`.
  ensemble(dest: AudioNode, owned: AudioNode[]): GainNode {
    const input = this.gain(1);
    const warm = this.filter('peaking', 280, 1);
    warm.gain.value = 3;
    const bite = this.filter('peaking', 2800, 0.9);
    bite.gain.value = 3;
    const air = this.filter('highshelf', 8000);
    air.gain.value = -5;
    input.connect(warm).connect(bite).connect(air).connect(dest);
    owned.push(input, warm, bite, air);
    for (const [ms, hz, pan] of [[15, 0.31, -0.65], [23, 0.43, 0.65]] as const) {
      const delay = this.ctx.createDelay(0.05);
      delay.delayTime.value = ms / 1000;
      const lfo = this.osc('sine', hz, this.ctx.currentTime);
      const depth = this.gain(0.0018);
      const wet = this.gain(0.42);
      const side = this.ctx.createStereoPanner();
      side.pan.value = pan;
      lfo.connect(depth).connect(delay.delayTime);
      air.connect(delay).connect(wet).connect(side).connect(dest);
      lfo.start();
      owned.push(delay, lfo, depth, wet, side);
    }
    return input;
  }

  // Timpani: a tuned head (its partials are not quite whole numbers, which is what makes it a drum).
  timpani(t: number, freq: number, vol: number, dest: AudioNode): void {
    for (const [ratio, amp, life] of [[1, 1, 0.8], [1.5, 0.42, 0.5], [1.98, 0.24, 0.32], [2.44, 0.1, 0.2]] as const) {
      this.tone(t, freq * ratio * 1.03, freq * ratio, 0.04, life, vol * amp, 'sine', dest);
    }
    this.burst(t, 0.03, vol * 0.5, 'bandpass', freq * 4, 0.8, dest);
  }

  // A suspended cymbal rising with a soft stick to the moment it stops.
  cymbalRise(t: number, dur: number, vol: number, dest: AudioNode): void {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = this.filter('bandpass', 6000, 0.5);
    const g = this.gain(0);
    g.gain.setValueAtTime(FLOOR, t);
    g.gain.exponentialRampToValueAtTime(vol, t + dur);
    g.gain.exponentialRampToValueAtTime(FLOOR, t + dur + 0.05);
    src.connect(f).connect(g).connect(dest);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.08);
  }

  // --- the basses ------------------------------------------------------------------------------

  private sub(o: NoteOpts): void {
    const g = this.gain(0);
    const stop = this.shape(g.gain, o.t, o.vol * 1.1, 0.012, 0.3, 0.7, o.dur, 0.12);
    const p = this.osc('sine', o.freq, o.t);
    const h = this.osc('sine', o.freq * 2, o.t);
    const hg = this.gain(0.22);
    p.connect(g);
    h.connect(hg).connect(g);
    p.start(o.t);
    h.start(o.t);
    this.out(g, o);
    this.stopAll([p, h], stop);
  }

  private analogBass(o: NoteOpts, type: OscillatorType): void {
    const cutoff = o.cutoff ?? 900;
    const lp = this.filter('lowpass', cutoff * 1.8, 4);
    lp.frequency.setValueAtTime(cutoff * 1.8, o.t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(120, cutoff * 0.3), o.t + o.dur);
    const g = this.gain(0);
    const stop = this.shape(g.gain, o.t, o.vol, 0.006, o.dur * 0.8, 0.5, o.dur, 0.05);
    const p = this.osc(type, o.freq, o.t);
    p.connect(lp).connect(g);
    p.start(o.t);
    this.out(g, o);
    this.stopAll([p], stop);
  }

  private fmbass(o: NoteOpts): void {
    const { car, mod } = this.fm(o, 1, o.freq * 1.4, o.freq * 0.05, 0.16);
    const g = this.gain(0);
    const stop = this.shape(g.gain, o.t, o.vol * 1.1, 0.004, o.dur * 0.7, 0.45, o.dur, 0.06);
    car.connect(g);
    this.out(g, o);
    car.start(o.t);
    mod.start(o.t);
    this.stopAll([car, mod], stop);
  }

  // A woody, plucked bass.
  private pluckbass(o: NoteOpts): void {
    const lp = this.filter('lowpass', 700, 1.2);
    lp.frequency.setValueAtTime(1500, o.t);
    lp.frequency.exponentialRampToValueAtTime(220, o.t + o.dur * 0.9);
    const g = this.gain(0);
    const stop = this.ring(g.gain, o.t, o.vol * 1.15, Math.max(o.dur * 1.3, 0.3), 0.004);
    const p = this.osc('triangle', o.freq, o.t);
    const h = this.osc('sine', o.freq * 2, o.t);
    const hg = this.gain(0.25);
    p.connect(lp).connect(g);
    h.connect(hg).connect(lp);
    p.start(o.t);
    h.start(o.t);
    this.out(g, o);
    this.stopAll([p, h], stop);
  }

  // --- drums -------------------------------------------------------------------------------------

  burst(t: number, dur: number, vol: number, type: BiquadFilterType, freq: number, q: number, dest: AudioNode, att = 0.002): void {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = dur > 0.5;
    const f = this.filter(type, freq, q);
    const g = this.gain(0);
    g.gain.setValueAtTime(FLOOR, t);
    g.gain.linearRampToValueAtTime(vol, t + att);
    g.gain.exponentialRampToValueAtTime(FLOOR, t + att + dur);
    src.connect(f).connect(g).connect(dest);
    src.start(t, Math.random() * 0.5);
    src.stop(t + att + dur + 0.02);
  }

  tone(t: number, f0: number, f1: number, drop: number, dur: number, vol: number, type: OscillatorType, dest: AudioNode): void {
    const p = this.osc(type, f0, t);
    p.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + drop);
    const g = this.gain(0);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(FLOOR, t + dur);
    p.connect(g).connect(dest);
    p.start(t);
    p.stop(t + dur + 0.03);
  }

  // A metallic ping at a fixed pitch, for clangs and tick-tocks.
  ping(t: number, f: number, dur: number, vol: number, dest: AudioNode): void {
    const car = this.osc('sine', f, t);
    const mod = this.osc('sine', f * 2.76, t);
    const depth = this.gain(f * 2);
    depth.gain.setValueAtTime(f * 2, t);
    depth.gain.exponentialRampToValueAtTime(f * 0.1, t + dur * 0.5);
    mod.connect(depth).connect(car.frequency);
    const g = this.gain(0);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(FLOOR, t + dur);
    car.connect(g).connect(dest);
    car.start(t);
    mod.start(t);
    car.stop(t + dur + 0.03);
    mod.stop(t + dur + 0.03);
  }

  // `freq`: what the orchestra's timpani are tuned to.
  kick(kit: Kit, t: number, vol: number, dest: AudioNode, freq = 65): void {
    switch (kit) {
      case 'orch':
        return this.timpani(t, freq, vol * 0.6, dest);
      case 'soft':
        return this.tone(t, 150, 42, 0.12, 0.22, vol, 'sine', dest);
      case 'hand':
        this.tone(t, 130, 78, 0.07, 0.17, vol * 1.1, 'sine', dest);
        return this.burst(t, 0.03, vol * 0.5, 'bandpass', 700, 1.2, dest);
      case 'ice':
        return this.tone(t, 210, 80, 0.05, 0.13, vol * 0.7, 'sine', dest);
      case 'metal':
        this.tone(t, 140, 40, 0.1, 0.3, vol * 1.2, 'sine', dest);
        return this.ping(t, 190, 0.22, vol * 0.35, dest);
      case 'rock':
        this.tone(t, 150, 48, 0.1, 0.3, vol * 1.2, 'sine', dest);
        return this.burst(t, 0.015, vol * 0.7, 'highpass', 3500, 0.7, dest);
      case 'taiko':
        this.tone(t, 108, 46, 0.22, 0.6, vol * 1.5, 'sine', dest);
        return this.burst(t, 0.1, vol * 0.7, 'lowpass', 260, 0.7, dest, 0.004);
      case 'dark':
        return this.tone(t, 86, 36, 0.25, 0.65, vol * 1.3, 'sine', dest);
      case 'chip':
        return this.tone(t, 230, 55, 0.07, 0.11, vol * 0.8, 'triangle', dest);
      case 'bone':
        this.tone(t, 170, 92, 0.05, 0.11, vol, 'sine', dest);
        return this.ping(t, 1300, 0.04, vol * 0.25, dest);
      case 'electro':
        this.tone(t, 175, 45, 0.1, 0.27, vol * 1.1, 'sine', dest);
        return this.tone(t, 1500, 400, 0.01, 0.012, vol * 0.4, 'sine', dest);
    }
  }

  snare(kit: Kit, t: number, vol: number, dest: AudioNode): void {
    switch (kit) {
      case 'orch':
        // a field drum, the snares under a tight head
        this.burst(t, 0.15, vol * 0.8, 'bandpass', 3200, 0.6, dest);
        return this.tone(t, 240, 170, 0.04, 0.09, vol * 0.7, 'triangle', dest);
      case 'soft':
        this.burst(t, 0.14, vol, 'highpass', 1500, 0.7, dest);
        return this.tone(t, 220, 120, 0.08, 0.1, vol * 0.9, 'triangle', dest);
      case 'hand':
        this.burst(t, 0.07, vol, 'bandpass', 2600, 1, dest);
        return this.tone(t, 820, 700, 0.03, 0.05, vol * 0.5, 'sine', dest);
      case 'ice':
        this.ping(t, 2400, 0.12, vol * 0.5, dest);
        return this.burst(t, 0.05, vol * 0.5, 'highpass', 6000, 0.7, dest);
      case 'metal':
        this.burst(t, 0.2, vol, 'highpass', 2000, 0.7, dest);
        return this.ping(t, 340, 0.28, vol * 0.5, dest);
      case 'rock':
        this.burst(t, 0.18, vol * 1.1, 'highpass', 1000, 0.7, dest);
        return this.tone(t, 200, 110, 0.07, 0.11, vol, 'triangle', dest);
      case 'taiko':
        this.tone(t, 210, 120, 0.08, 0.2, vol * 1.1, 'sine', dest);
        return this.burst(t, 0.12, vol * 0.7, 'bandpass', 1300, 0.9, dest);
      case 'dark':
        this.burst(t, 0.4, vol * 0.9, 'bandpass', 900, 0.7, dest, 0.004);
        return this.tone(t, 130, 80, 0.1, 0.2, vol * 0.7, 'sine', dest);
      case 'chip':
        this.burst(t, 0.09, vol, 'lowpass', 9000, 0.5, dest);
        return this.tone(t, 190, 100, 0.04, 0.05, vol * 0.6, 'triangle', dest);
      case 'bone':
        this.burst(t, 0.035, vol * 1.2, 'bandpass', 2400, 2, dest);
        return this.ping(t, 900, 0.05, vol * 0.45, dest);
      case 'electro':
        // a clap: three quick bursts and a tail
        for (const d of [0, 0.011, 0.022]) this.burst(t + d, 0.02, vol * 0.8, 'bandpass', 1500, 0.9, dest);
        return this.burst(t + 0.03, 0.13, vol * 0.7, 'bandpass', 1400, 0.9, dest);
    }
  }

  hat(kit: Kit, t: number, vol: number, dest: AudioNode): void {
    switch (kit) {
      case 'orch':
        // a tambourine, barely touched
        return this.burst(t, 0.05, vol * 0.55, 'bandpass', 8200, 1.2, dest);
      case 'soft':
      case 'hand':
        return this.burst(t, 0.06, vol, 'bandpass', 6500, 1, dest, 0.012);
      case 'ice':
        return this.ping(t, 4200, 0.07, vol * 0.7, dest);
      case 'metal':
        return this.burst(t, 0.09, vol, 'highpass', 3500, 0.7, dest);
      case 'rock':
      case 'electro':
        return this.burst(t, 0.04, vol, 'highpass', 7500, 0.7, dest);
      case 'taiko':
        return this.ping(t, 1800, 0.03, vol * 0.5, dest);
      case 'dark':
        return this.tone(t, 3200, 2600, 0.01, 0.015, vol * 0.7, 'sine', dest);
      case 'chip':
        return this.burst(t, 0.02, vol, 'highpass', 9000, 0.7, dest);
      case 'bone':
        return this.burst(t, 0.018, vol * 0.8, 'bandpass', 4200, 2.5, dest);
    }
  }

  // One stroke of a percussion instrument (Track.perc).
  perc(name: Perc, t: number, vol: number, dest: AudioNode): void {
    switch (name) {
      case 'clave':
        // two sticks of hard wood: one clear, short note
        this.tone(t, 2480, 2440, 0.01, 0.07, vol, 'sine', dest);
        return this.tone(t, 4950, 4900, 0.01, 0.025, vol * 0.3, 'sine', dest);
      case 'block':
        this.tone(t, 1150, 1100, 0.01, 0.05, vol, 'sine', dest);
        return this.burst(t, 0.012, vol * 0.5, 'bandpass', 2300, 3, dest);
      case 'blocklo':
        this.tone(t, 760, 730, 0.01, 0.06, vol, 'sine', dest);
        return this.burst(t, 0.014, vol * 0.5, 'bandpass', 1500, 3, dest);
      case 'cowbell':
        this.tone(t, 587, 587, 0.01, 0.22, vol * 0.5, 'square', dest);
        this.tone(t, 845, 845, 0.01, 0.16, vol * 0.4, 'square', dest);
        return this.burst(t, 0.01, vol * 0.4, 'bandpass', 3000, 1, dest);
      case 'agogo':
        this.ping(t, 1175, 0.2, vol * 0.7, dest);
        return this.tone(t, 1175, 1175, 0.01, 0.16, vol * 0.4, 'triangle', dest);
      case 'agogolo':
        this.ping(t, 784, 0.24, vol * 0.7, dest);
        return this.tone(t, 784, 784, 0.01, 0.2, vol * 0.4, 'triangle', dest);
      case 'conga':
        // the open tone of the higher drum
        this.tone(t, 330, 262, 0.03, 0.2, vol, 'sine', dest);
        this.tone(t, 560, 500, 0.02, 0.06, vol * 0.3, 'sine', dest);
        return this.burst(t, 0.015, vol * 0.4, 'bandpass', 1400, 1.5, dest);
      case 'tumba':
        this.tone(t, 215, 165, 0.04, 0.3, vol * 1.1, 'sine', dest);
        return this.burst(t, 0.02, vol * 0.35, 'bandpass', 800, 1.2, dest);
      case 'slap':
        this.burst(t, 0.035, vol, 'bandpass', 2100, 1.6, dest);
        return this.tone(t, 420, 380, 0.01, 0.035, vol * 0.5, 'sine', dest);
      case 'shaker':
        return this.burst(t, 0.045, vol, 'highpass', 6000, 0.8, dest, 0.014);
      case 'tamb':
        this.burst(t, 0.09, vol * 0.8, 'bandpass', 9000, 1.4, dest);
        return this.burst(t, 0.03, vol * 0.5, 'bandpass', 5200, 3, dest);
      case 'tom1':
        this.tone(t, 250, 165, 0.08, 0.26, vol, 'sine', dest);
        return this.burst(t, 0.015, vol * 0.3, 'bandpass', 1200, 1, dest);
      case 'tom2':
        this.tone(t, 180, 115, 0.09, 0.32, vol * 1.1, 'sine', dest);
        return this.burst(t, 0.015, vol * 0.3, 'bandpass', 900, 1, dest);
      case 'tom3':
        this.tone(t, 128, 78, 0.1, 0.4, vol * 1.2, 'sine', dest);
        return this.burst(t, 0.018, vol * 0.3, 'bandpass', 600, 1, dest);
      case 'surdo':
        this.tone(t, 96, 62, 0.08, 0.55, vol * 1.4, 'sine', dest);
        return this.burst(t, 0.03, vol * 0.3, 'lowpass', 400, 0.7, dest);
      case 'side':
        // a side drum played near the rim: dry and short, the snares rattling under it
        this.burst(t, 0.07, vol * 0.9, 'bandpass', 4200, 0.7, dest);
        this.burst(t, 0.03, vol * 0.5, 'highpass', 7000, 0.7, dest);
        return this.tone(t, 330, 250, 0.02, 0.05, vol * 0.5, 'triangle', dest);
      case 'rim':
        this.tone(t, 1750, 1700, 0.01, 0.03, vol * 0.8, 'sine', dest);
        this.tone(t, 480, 440, 0.01, 0.04, vol * 0.5, 'triangle', dest);
        return this.burst(t, 0.008, vol * 0.6, 'highpass', 3000, 0.7, dest);
      case 'clap':
        for (const d of [0, 0.01, 0.021]) this.burst(t + d, 0.018, vol * 0.8, 'bandpass', 1300, 1.1, dest);
        return this.burst(t + 0.03, 0.11, vol * 0.7, 'bandpass', 1200, 1, dest);
      case 'stomp':
        this.tone(t, 90, 44, 0.06, 0.2, vol * 1.4, 'sine', dest);
        return this.burst(t, 0.07, vol * 0.8, 'lowpass', 500, 0.7, dest, 0.004);
      case 'anvil':
        this.ping(t, 1930, 0.3, vol * 0.6, dest);
        this.ping(t, 2870, 0.22, vol * 0.4, dest);
        return this.burst(t, 0.012, vol * 0.5, 'highpass', 5000, 0.7, dest);
      case 'triangle':
        this.tone(t, 4400, 4400, 0.01, 0.5, vol * 0.5, 'sine', dest);
        return this.tone(t, 6230, 6230, 0.01, 0.35, vol * 0.3, 'sine', dest);
      case 'ride':
        this.burst(t, 0.22, vol * 0.6, 'bandpass', 7200, 1.2, dest);
        return this.tone(t, 5200, 5200, 0.01, 0.12, vol * 0.2, 'sine', dest);
      case 'kickd':
        // a tight, dry kick and snare of their own, for a drum break in whatever zone
        this.tone(t, 165, 46, 0.07, 0.2, vol * 1.3, 'sine', dest);
        return this.burst(t, 0.01, vol * 0.5, 'highpass', 3000, 0.7, dest);
      case 'snared':
        this.burst(t, 0.13, vol, 'highpass', 1400, 0.7, dest);
        this.burst(t, 0.05, vol * 0.5, 'bandpass', 4800, 1, dest);
        return this.tone(t, 230, 160, 0.03, 0.08, vol * 0.8, 'triangle', dest);
    }
  }

  // The cymbal at the seam of two sections.
  crash(kit: Kit, t: number, vol: number, dest: AudioNode, freq: number): void {
    switch (kit) {
      case 'orch':
        // clashed cymbals over a bass drum
        this.tone(t, 72, 44, 0.1, 0.9, vol * 3, 'sine', dest);
        this.burst(t, 2, vol * 1.3, 'bandpass', 5200, 0.4, dest, 0.004);
        return this.burst(t, 1, vol * 0.8, 'highpass', 8500, 0.7, dest, 0.002);
      case 'soft':
      case 'dark':
        // a deep bell toll
        this.ping(t, freq / 2, 2.2, vol * 1.3, dest);
        return this.burst(t, 0.9, vol * 0.4, 'highpass', 5000, 0.7, dest);
      case 'taiko':
        this.ping(t, 150, 1.4, vol * 1.2, dest);
        return this.burst(t, 1.1, vol * 0.6, 'bandpass', 3000, 0.6, dest, 0.01);
      case 'chip':
        return this.burst(t, 0.5, vol, 'lowpass', 9000, 0.5, dest);
      case 'ice':
        return this.ping(t, 3100, 1.6, vol, dest);
      default:
        return this.burst(t, 0.9, vol, 'highpass', 5000, 0.7, dest);
    }
  }

  // --- ambience ------------------------------------------------------------------------------------

  // A swell of wind (or thunder) lasting `dur` seconds.
  swell(t: number, dur: number, vol: number, freq: number, type: BiquadFilterType, dest: AudioNode, verb: AudioNode | null): void {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = this.filter(type, freq, type === 'bandpass' ? 1.4 : 0.7);
    f.frequency.setValueAtTime(freq * 0.7, t);
    f.frequency.linearRampToValueAtTime(freq * 1.3, t + dur * 0.5);
    f.frequency.linearRampToValueAtTime(freq * 0.8, t + dur);
    const g = this.gain(0);
    g.gain.setValueAtTime(FLOOR, t);
    g.gain.linearRampToValueAtTime(vol, t + dur * 0.45);
    g.gain.linearRampToValueAtTime(FLOOR, t + dur);
    src.connect(f).connect(g).connect(dest);
    if (verb) g.connect(verb);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.05);
  }

  // The little events: a drip, a bubble, a crackle, a bone click, a steam hiss, a toll, a chime.
  blip(kind: Ambience, t: number, vol: number, dest: AudioNode, verb: AudioNode | null, freq: number): void {
    const wet = (n: AudioNode): void => {
      if (verb) n.connect(verb);
    };
    switch (kind) {
      case 'drip': {
        const f = 1500 + Math.random() * 1400;
        const p = this.osc('sine', f * 1.5, t);
        p.frequency.exponentialRampToValueAtTime(f, t + 0.04);
        const g = this.gain(0);
        const stop = this.ring(g.gain, t, vol, 0.16, 0.002);
        p.connect(g).connect(dest);
        wet(g);
        p.start(t);
        p.stop(stop);
        return;
      }
      case 'bubbles': {
        const f = 300 + Math.random() * 500;
        const p = this.osc('sine', f, t);
        p.frequency.exponentialRampToValueAtTime(f * 2.2, t + 0.09);
        const g = this.gain(0);
        const stop = this.ring(g.gain, t, vol, 0.12, 0.004);
        p.connect(g).connect(dest);
        wet(g);
        p.start(t);
        p.stop(stop);
        return;
      }
      case 'crackle': {
        const g = this.gain(1);
        g.connect(dest);
        this.burst(t, 0.012 + Math.random() * 0.02, vol * (0.5 + Math.random()), 'highpass', 3500 + Math.random() * 3000, 0.7, g);
        return;
      }
      case 'bones': {
        this.burst(t, 0.03, vol * 1.5, 'bandpass', 1400 + Math.random() * 800, 2.5, dest);
        this.ping(t, 600 + Math.random() * 300, 0.05, vol * 0.7, dest);
        return;
      }
      case 'steam': {
        const g = this.gain(1);
        g.connect(dest);
        this.burst(t, 0.35, vol, 'highpass', 2600, 0.7, g, 0.04);
        return;
      }
      case 'toll': {
        const g = this.gain(1);
        g.connect(dest);
        wet(g);
        this.ping(t, freq, 3.4, vol, g);
        return;
      }
      case 'chimes': {
        const g = this.gain(1);
        g.connect(dest);
        wet(g);
        this.ping(t, freq, 1.6, vol, g);
        return;
      }
      default:
    }
  }

  // --- the zones' sound effects ---------------------------------------------------------------------

  // Thunder: the crack of the strike, a few splinters of it, then a long rolling rumble that flutters as it goes.
  thunder(t: number, vol: number, dest: AudioNode, verb: AudioNode | null): void {
    const g = this.gain(1);
    g.connect(dest);
    if (verb) g.connect(verb);
    this.burst(t, 0.18, vol * 0.9, 'highpass', 900, 0.7, g, 0.001);
    for (let i = 0; i < 5; i++) this.burst(t + 0.03 + Math.random() * 0.35, 0.05, vol * (0.25 + Math.random() * 0.3), 'bandpass', 900 + Math.random() * 2600, 1.2, g);
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const lp = this.filter('lowpass', 320, 0.8);
    const roll = this.gain(0);
    const dur = 4.5 + Math.random() * 1.5;
    roll.gain.setValueAtTime(FLOOR, t + 0.05);
    roll.gain.linearRampToValueAtTime(vol * 2.2, t + 0.45);
    roll.gain.exponentialRampToValueAtTime(vol * 0.6, t + dur * 0.5);
    roll.gain.exponentialRampToValueAtTime(FLOOR, t + dur);
    const flutter = this.osc('sine', 4 + Math.random() * 4, t);
    const depth = this.gain(vol * 0.9);
    flutter.connect(depth).connect(roll.gain);
    src.connect(lp).connect(roll).connect(g);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.1);
    flutter.start(t);
    flutter.stop(t + dur + 0.1);
  }

  // Ice giving way on a frozen lake: a snap, then the long falling "pew" that runs through the sheet.
  iceCrack(t: number, vol: number, dest: AudioNode, verb: AudioNode | null): void {
    const g = this.gain(1);
    g.connect(dest);
    if (verb) g.connect(verb);
    this.burst(t, 0.02, vol, 'highpass', 2500, 0.7, g);
    const top = 3500 + Math.random() * 2500;
    for (const [delay, share] of [[0, 1], [0.09, 0.5]] as const) {
      const p = this.osc('sine', top, t + delay);
      p.frequency.exponentialRampToValueAtTime(top * 0.12, t + delay + 0.45);
      const pg = this.gain(0);
      const stop = this.ring(pg.gain, t + delay, vol * 0.5 * share, 0.45, 0.002);
      p.connect(pg).connect(g);
      p.start(t + delay);
      p.stop(stop);
    }
  }

  // A pickaxe on rock somewhere down the tunnel: the ring of the iron and the chips.
  pickaxe(t: number, vol: number, dest: AudioNode, verb: AudioNode | null): void {
    const g = this.gain(1);
    g.connect(dest);
    if (verb) g.connect(verb);
    this.ping(t, 1900 + Math.random() * 900, 0.22, vol, g);
    this.burst(t, 0.03, vol * 0.8, 'bandpass', 3200, 1.5, g);
  }

  // The machine: a press coming down (a thud and the clank of the iron), and the ratchet of its gears between.
  machine(t: number, part: 'press' | 'clank' | 'tick', vol: number, dest: AudioNode, verb: AudioNode | null): void {
    const g = this.gain(1);
    g.connect(dest);
    if (verb && part !== 'tick') g.connect(verb);
    if (part === 'press') {
      this.tone(t, 90, 42, 0.12, 0.22, vol, 'sine', g);
      this.burst(t, 0.06, vol * 0.4, 'lowpass', 500, 0.8, g);
    } else if (part === 'clank') {
      this.ping(t, 640 + Math.random() * 60, 0.3, vol, g);
      this.ping(t + 0.004, 1530, 0.18, vol * 0.5, g);
    } else {
      this.burst(t, 0.008, vol, 'bandpass', 4200, 3, g);
    }
  }

  // Sonar from somewhere above: a clean ping with a long tail, and its echo off the bottom.
  sonar(t: number, vol: number, dest: AudioNode, verb: AudioNode | null): void {
    const g = this.gain(1);
    g.connect(dest);
    if (verb) g.connect(verb);
    for (const [delay, share] of [[0, 1], [0.7, 0.35]] as const) {
      this.tone(t + delay, 1180, 1120, 1.5, 1.6, vol * share, 'sine', g);
    }
  }

  // Stars: a few quick glints high up, and now and then one falling across the sky.
  twinkle(t: number, vol: number, dest: AudioNode, verb: AudioNode | null, falling: boolean): void {
    const g = this.gain(1);
    g.connect(dest);
    if (verb) g.connect(verb);
    if (!falling) {
      for (let i = 0; i < 3; i++) this.tone(t + i * 0.05, 3000 + Math.random() * 4000, 3000, 0.01, 0.12, vol * (1 - i * 0.25), 'sine', g);
      return;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = this.filter('bandpass', 8000, 3);
    f.frequency.setValueAtTime(8000, t);
    f.frequency.exponentialRampToValueAtTime(1200, t + 0.9);
    const fg = this.gain(0);
    fg.gain.setValueAtTime(FLOOR, t);
    fg.gain.linearRampToValueAtTime(vol * 1.6, t + 0.2);
    fg.gain.exponentialRampToValueAtTime(FLOOR, t + 1);
    src.connect(f).connect(fg).connect(g);
    src.start(t, Math.random() * 0.5);
    src.stop(t + 1.05);
    this.tone(t, 5200, 1500, 0.9, 1, vol * 0.6, 'sine', g);
  }

  // A slow heartbeat in the dark: two low thumps.
  heartbeat(t: number, vol: number, dest: AudioNode): void {
    this.tone(t, 70, 40, 0.1, 0.2, vol, 'sine', dest);
    this.tone(t + 0.26, 65, 38, 0.1, 0.18, vol * 0.7, 'sine', dest);
  }

  // A skeleton shaking: a run of dry clicks of bone on bone.
  rattle(t: number, vol: number, dest: AudioNode, verb: AudioNode | null): void {
    const g = this.gain(1);
    g.connect(dest);
    if (verb) g.connect(verb);
    let at = t;
    const n = 5 + Math.floor(Math.random() * 5);
    for (let i = 0; i < n; i++) {
      this.burst(at, 0.02, vol * (0.6 + Math.random() * 0.4), 'bandpass', 1300 + Math.random() * 1300, 3, g);
      at += 0.025 + Math.random() * 0.025;
    }
  }

  // Finger cymbals (zills): two small bells of brass struck together.
  zill(t: number, vol: number, dest: AudioNode, verb: AudioNode | null): void {
    const g = this.gain(1);
    g.connect(dest);
    if (verb) g.connect(verb);
    for (const [f, share] of [[3150, 1], [4890, 0.6], [7020, 0.35]] as const) this.tone(t, f, f, 0.01, 0.55, vol * share, 'sine', g);
  }
}
