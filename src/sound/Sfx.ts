import type { BossCue, GameEvent, WeaponFamily } from './GameEvent';
import type { MonsterKind } from './Monster';
import type { Synth, Voice } from './Instruments';
import { cryOf, renderCry, ROARS, whisper, type Moment } from './Cries';

// The sound effects. Each one is built to suit the scene instead of being a beep: a sword whooshes and
// bites, a club thuds, a slime squelches, a ghost wails, a trap snaps, hisses or groans by kind, and a
// pickup rings or rustles by what is picked up. The pitched ones (the chime of healing, the fanfare of
// a title, a spell) are played in the key of the zone's music so they never sound out of tune against
// it, and every effect goes through the zone's own room (a cave rings, a machine hall does not). The hero and
// the monsters cry out when hurt and when they fall, each in a voice of its own (Cries.ts). The boss fights have
// sounds of their own (the 'boss' events, BossCue): each special attack as it is warned of and as it lands, each
// change of the arena's ground, and the boss's roar on its big moves.

type Body = 'slime' | 'beast' | 'bug' | 'humanoid' | 'heavy' | 'undead' | 'plant' | 'magic' | 'swimmer';

// What each monster sounds like when it strikes, is struck, and falls.
const BODY: Record<MonsterKind, Body> = {
  slime: 'slime', goblin: 'humanoid', orc: 'heavy', archer: 'humanoid', toad: 'beast', bat: 'beast',
  ghost: 'undead', rustmite: 'bug', splitter: 'slime', bombrat: 'beast', frostcap: 'plant',
  regenslime: 'slime', leaper: 'beast', berserker: 'heavy', vampire: 'undead', summoner: 'humanoid',
  stalker: 'humanoid', golem: 'heavy', moth: 'bug', confusecap: 'plant', shade: 'undead',
  thief: 'beast', sunderer: 'heavy', mimic: 'heavy', binder: 'plant', famished: 'undead',
  wraith: 'undead', illusionist: 'magic', miasma: 'plant', mirrorspirit: 'magic', earthshaper: 'magic',
  beamer: 'magic', runeeater: 'magic', devourer: 'heavy', piranha: 'swimmer', eel: 'swimmer',
  lavagolem: 'heavy',
  voidshade: 'magic',
  seaserpent: 'swimmer',
  thunderroc: 'beast',
  endking: 'heavy',
  throneward: 'magic',
  blackknight: 'heavy',
  knighthead: 'undead',
  machina: 'heavy',
  elderdragon: 'beast',
  hourglass: 'magic',
  dungeonlord: 'heavy',
  shopkeeper: 'heavy',
  guard: 'humanoid',
  smith: 'heavy',
  seer: 'humanoid',
  priest: 'humanoid',
  gambler: 'humanoid',
  adventurer: 'humanoid',
  traveler: 'humanoid',
  rival: 'humanoid',
};

export interface SfxEnv {
  ctx: AudioContext;
  synth: Synth;
  noise: AudioBuffer;
  // Where the dry sound goes, and the input of the zone's room.
  master: AudioNode;
  room: AudioNode | null;
  // The frequency of a degree of the current zone's scale (degree 0 = the tonic, an octave above middle-ish).
  key: (degree: number, octave?: number) => number;
}

const rand = (a: number, b: number): number => a + Math.random() * (b - a);

// Takes of each cry kept (one picked at random each time), and how loud the voices are against the rest.
const TAKES = 3;
const VOICE_VOL = 0.3;
const MOMENTS: Moment[] = ['hurt', 'big', 'death', 'roar'];

export class Sfx {
  constructor(private readonly env: () => SfxEnv | null) {}

  // When the recent effects began, so that a brawl of many blows at once does not pile into a roar:
  // while it is busy the swings and misses (the quietest, least informative sounds) are dropped, and in
  // a real crush so is everything but the events that matter.
  private recent: number[] = [];

  play(e: GameEvent): void {
    // (an eruption's tiles are only drawn: its sound is the 'explode' that comes with them)
    // (nor is anything a boss's own sound stands in for)
    if (e.type === 'erupt' || e.quiet) return;
    const env = this.env();
    if (!env) return;
    const now = env.ctx.currentTime;
    this.recent = this.recent.filter((x) => now - x < 0.2);
    const busy = this.recent.length >= 4;
    const crushed = this.recent.length >= 8;
    if (busy && (e.type === 'attack' || e.type === 'miss')) return;
    if (crushed && e.type !== 'death' && e.type !== 'explode' && e.type !== 'title' && e.type !== 'heal' && e.type !== 'boss' && e.type !== 'revive') return;
    this.recent.push(now);
    const t = now + 0.004;
    switch (e.type) {
      case 'attack': return this.attack(env, e, t);
      case 'hit': return this.hit(env, e, t);
      case 'block': return this.block(env, t);
      case 'miss': return this.miss(env, e, t);
      case 'death': return this.death(env, e, t);
      case 'explode': return this.explode(env, t);
      case 'heal': return this.heal(env, t);
      case 'weak': return this.weak(env, t);
      case 'title': return this.title(env, t);
      case 'pickup': return this.pickup(env, e, t);
      case 'wand': return e.kind ? this.item(env, e, t) : this.wand(env, t);
      case 'trap': return this.trap(env, e, t);
      case 'descend': return this.descend(env, t);
      case 'boss': return this.boss(env, e, t);
      case 'use': return e.kind === 'eat' ? this.eat(env, e, t) : this.equip(env, e, t);
      case 'revive': return this.revive(env, t);
      case 'special': return this.special(env, e, t);
    }
  }

  // A giant's footfall (the opening's king coming down off his dais): a deep thud and the floor rumbling under it.
  stomp(): void {
    const env = this.env();
    if (!env) return;
    const t = env.ctx.currentTime + 0.004;
    const out = this.bus(env, 1, 0.3);
    this.thud(env, t, 0.42, 58, out);
    this.rumble(env, t, 0.6, 0.16, 150, out, 0.05);
  }

  // The bag's little sounds (VirtualPad's MenuSound), in the zone's key and nearly dry: a short tick as the cursor
  // moves, two notes up as it opens and down as it closes, a brighter pair as an item is chosen and a soft one back.
  menu(kind: 'open' | 'close' | 'move' | 'choose' | 'back'): void {
    const env = this.env();
    if (!env) return;
    const t = env.ctx.currentTime + 0.004;
    const out = this.bus(env, 1, 0.06);
    const s = env.synth;
    const note = (at: number, degree: number, octave: number, dur: number, vol: number): void => this.blip(env, t + at, degree, octave, dur, vol, out);
    switch (kind) {
      case 'move':
        s.tone(t, 2400, 2100, 0.02, 0.035, 0.05, 'square', out);
        s.burst(t, 0.012, 0.03, 'highpass', 4000, 0.7, out, 0.001);
        return;
      case 'open': note(0, 2, 1, 0.09, 0.09); note(0.055, 4, 1, 0.14, 0.1); return;
      case 'close': note(0, 4, 1, 0.08, 0.08); note(0.05, 0, 1, 0.12, 0.08); return;
      case 'choose': note(0, 4, 1, 0.07, 0.09); note(0.045, 0, 2, 0.12, 0.09); return;
      case 'back': note(0, 2, 1, 0.08, 0.07); return;
    }
  }

  // A short clean note of the zone's scale (the bag's sounds, the chime of a find).
  private blip(env: SfxEnv, t: number, degree: number, octave: number, dur: number, vol: number, out: AudioNode): void {
    const f = env.key(degree, octave);
    env.synth.tone(t, f, f, 0.01, dur, vol, 'triangle', out);
    env.synth.tone(t, f * 2, f * 2, 0.01, dur * 0.6, vol * 0.18, 'square', out);
  }

  // The hero's fall.
  heroDown(): void {
    const env = this.env();
    if (!env) return;
    const t = env.ctx.currentTime + 0.01;
    // his last cry instead of a grunt at the blow
    this.held = this.held.filter((h) => h.pos !== 'hero');
    this.cry(env, 'hero', 'death', t + 0.03, 1.1);
    const out = this.bus(env, 1, 0.5);
    // a last heavy blow, a low note sinking, and a breath of air going out
    this.thud(env, t, 0.34, 70, out);
    const s = env.synth;
    s.tone(t + 0.05, env.key(0, -1), env.key(0, -1) * 0.5, 1.4, 2.2, 0.16, 'triangle', out);
    s.tone(t + 0.05, env.key(2, -1), env.key(2, -1) * 0.5, 1.6, 2.2, 0.1, 'sine', out);
    this.whoosh(env, t + 0.1, 1.2, 0.07, 1400, 200, out);
  }

  // The cries of the hero and of these monsters made ahead, a take at a time while the game idles, so that none has
  // to be made in the middle of a fight (the longest take a few tens of milliseconds).
  prepareCries(who: string[]): void {
    for (const m of MOMENTS) for (let v = 0; v < TAKES; v++) for (const w of who) if (m !== 'roar' || ROARS.has(w)) this.wanted.push([w, m, v]);
    if (this.pumping) return;
    this.pumping = true;
    const step = (): void => {
      const env = this.env();
      // (until the audio is unlocked there is no rate to make them at)
      if (!env) return void setTimeout(step, 500);
      const next = this.wanted.shift();
      if (!next) return void (this.pumping = false);
      this.take(env, ...next);
      setTimeout(step, 0);
    };
    setTimeout(step, 0);
  }

  // --- voices ------------------------------------------------------------------------------------

  private takes = new Map<string, Array<{ buffer: AudioBuffer; vol: number } | null | undefined>>();
  private wanted: Array<[string, Moment, number]> = [];
  private pumping = false;
  // when the cries now sounding end (so a brawl does not turn into a crowd shouting), and the hero's last
  private crying: number[] = [];
  private heroCryAt = -1;
  // The hurt cries of this batch of events, held back until the batch is over: a blow that kills comes with the
  // death, and the death cry takes the hurt cry's place.
  private held: Array<{ pos: string; play: () => void }> = [];

  private take(env: SfxEnv, who: string, m: Moment, v: number): { buffer: AudioBuffer; vol: number } | null {
    const key = `${who}:${m}`;
    let list = this.takes.get(key);
    if (!list) this.takes.set(key, (list = []));
    if (list[v] === undefined) {
      let seed = v * 7919 + 1;
      for (const ch of key) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
      const c = cryOf(who, m, seed);
      if (!c) list[v] = null;
      else {
        const rate = env.ctx.sampleRate;
        const x = renderCry(c.cry, rate, seed);
        const buffer = env.ctx.createBuffer(1, x.length, rate);
        buffer.copyToChannel(x, 0);
        list[v] = { buffer, vol: c.vol };
      }
    }
    return list[v] ?? null;
  }

  private cry(env: SfxEnv, who: string, m: Moment, t: number, vol = 1): void {
    const take = this.take(env, who, m, Math.floor(Math.random() * TAKES));
    if (!take) return;
    const src = env.ctx.createBufferSource();
    src.buffer = take.buffer;
    src.playbackRate.value = rand(0.97, 1.03);
    src.connect(this.bus(env, VOICE_VOL * take.vol * vol, 0.3));
    src.start(t);
    this.crying.push(t + take.buffer.duration);
  }

  // A cry at a blow taken: the hero not at every scratch (now and then at a light blow, always at a hard one, and
  // not again straight after), a monster at about every other blow and always at a heavy one; and never more than
  // two monsters crying out at once.
  private hurt(env: SfxEnv, who: string | undefined, e: GameEvent, t: number): void {
    if (!who || !(e.amount ?? 1)) return;
    const hero = who === 'hero';
    const ratio = e.ratio ?? 0.1;
    const big = hero ? ratio >= 0.2 : ratio >= 0.25 || !!e.crit;
    const now = env.ctx.currentTime;
    if (hero ? now - this.heroCryAt < 0.45 || Math.random() > 0.25 + ratio * 6 : !big && Math.random() > 0.55) return;
    if (!this.held.length) {
      queueMicrotask(() => {
        const held = this.held;
        this.held = [];
        for (const h of held) h.play();
      });
    }
    this.held.push({
      pos: hero ? 'hero' : `${e.pos.x},${e.pos.y}`,
      play: () => {
        this.crying = this.crying.filter((end) => end > now);
        if (!hero && this.crying.length >= 2) return;
        if (hero) this.heroCryAt = now;
        // (a monster's a little under its fall: it is heard far more often)
        this.cry(env, who, big ? 'big' : 'hurt', t + 0.03, hero ? 1 : 0.7);
      },
    });
  }

  // --- plumbing ----------------------------------------------------------------------------------

  // One effect's output: dry to the master and a send into the room.
  private bus(env: SfxEnv, vol = 1, wet = 0.25): GainNode {
    const g = env.ctx.createGain();
    g.gain.value = vol;
    g.connect(env.master);
    if (env.room && wet > 0) {
      const send = env.ctx.createGain();
      send.gain.value = wet;
      g.connect(send);
      send.connect(env.room);
    }
    return g;
  }

  // Noise through a band-pass whose centre glides from f0 to f1: wind, a swing, a spell.
  private whoosh(env: SfxEnv, t: number, dur: number, vol: number, f0: number, f1: number, dest: AudioNode, q = 1.1): void {
    const ctx = env.ctx;
    const src = ctx.createBufferSource();
    src.buffer = env.noise;
    src.loop = dur > 0.4;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = q;
    bp.frequency.setValueAtTime(f0, t);
    bp.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + dur * 0.38);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp).connect(g).connect(dest);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.03);
  }

  // A dull blow: a falling sine and a puff of low noise.
  private thud(env: SfxEnv, t: number, vol: number, f: number, dest: AudioNode): void {
    env.synth.tone(t, f, f * 0.4, 0.09, 0.2, vol, 'sine', dest);
    env.synth.burst(t, 0.08, vol * 0.7, 'lowpass', 520, 0.7, dest, 0.003);
  }

  // A wet, bubbling smack: a sine that wobbles upward.
  private squelch(env: SfxEnv, t: number, vol: number, base: number, dest: AudioNode): void {
    const ctx = env.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(base * 2.1, t + 0.14);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 34;
    const depth = ctx.createGain();
    depth.gain.value = base * 0.35;
    lfo.connect(depth).connect(osc.frequency);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    osc.connect(g).connect(dest);
    osc.start(t);
    lfo.start(t);
    osc.stop(t + 0.23);
    lfo.stop(t + 0.23);
    env.synth.burst(t, 0.07, vol * 0.5, 'lowpass', 900, 0.8, dest, 0.004);
  }

  // A note of the current key, struck on a voice of the synth.
  private noteIn(env: SfxEnv, voice: Voice, degree: number, octave: number, t: number, dur: number, vol: number, dest: AudioNode): void {
    env.synth.note(voice, { layer: 'lead', freq: env.key(degree, octave), t, dur, vol, dest });
  }

  // --- combat ------------------------------------------------------------------------------------

  private swing(env: SfxEnv, weapon: WeaponFamily, t: number, out: AudioNode): void {
    switch (weapon) {
      case 'dagger': return this.whoosh(env, t, 0.09, 0.2, 1800, 5200, out);
      case 'greatsword': return this.whoosh(env, t, 0.22, 0.28, 350, 1700, out, 0.9);
      case 'axe': return this.whoosh(env, t, 0.2, 0.26, 420, 1600, out, 0.9);
      case 'blunt': return this.whoosh(env, t, 0.17, 0.22, 260, 900, out, 0.9);
      case 'bare': return this.whoosh(env, t, 0.1, 0.12, 600, 1800, out);
      default: return this.whoosh(env, t, 0.14, 0.22, 800, 3600, out);
    }
  }

  // The swing, the shot or the bite itself (heard whether or not it lands).
  private attack(env: SfxEnv, e: GameEvent, t: number): void {
    const out = this.bus(env, 1.5, 0.22);
    const s = env.synth;
    if (e.style === 'arrow') {
      // a bowstring and the whistle of the arrow
      s.tone(t, 190, 120, 0.06, 0.1, 0.2, 'triangle', out);
      s.burst(t, 0.02, 0.12, 'bandpass', 1800, 2, out);
      this.whoosh(env, t + 0.02, 0.28, 0.1, 5200, 2400, out, 2);
      return;
    }
    if (e.style === 'beam') {
      this.whoosh(env, t, 0.34, 0.16, 3400, 700, out, 1.6);
      s.ping(t, 2300, 0.5, 0.1, out);
      this.noteIn(env, 'glass', 4, 1, t, 0.3, 0.05, out);
      return;
    }
    if (e.style === 'magic') {
      this.whoosh(env, t, 0.34, 0.16, 400, 3200, out, 1.4);
      this.noteIn(env, 'glass', 0, 1, t + 0.1, 0.4, 0.06, out);
      this.noteIn(env, 'glass', 4, 1, t + 0.2, 0.4, 0.05, out);
      return;
    }
    if (e.style === 'throw') {
      this.whoosh(env, t, 0.15, 0.17, 900, 2600, out);
      // it clatters where it lands
      s.burst(t + 0.14, 0.05, 0.1, 'bandpass', 2600, 1.5, out);
      s.ping(t + 0.14, 1900, 0.14, 0.05, out);
      return;
    }
    if (e.isPlayer) return this.swing(env, e.weapon ?? 'blade', t, out);
    const body = BODY[e.kind as MonsterKind] ?? 'humanoid';
    switch (body) {
      case 'slime':
        return this.squelch(env, t, 0.1, 150, out);
      case 'beast':
        // snap, snap
        s.burst(t, 0.035, 0.18, 'highpass', 2800, 0.8, out);
        s.burst(t + 0.07, 0.035, 0.16, 'highpass', 2400, 0.8, out);
        return s.tone(t, 300, 200, 0.08, 0.14, 0.07, 'triangle', out);
      case 'bug':
        for (let i = 0; i < 4; i++) s.burst(t + i * 0.035, 0.012, 0.2, 'bandpass', rand(4200, 6000), 3, out);
        return;
      case 'heavy':
        this.whoosh(env, t, 0.26, 0.26, 200, 760, out, 0.8);
        return s.tone(t, 100, 62, 0.2, 0.26, 0.1, 'triangle', out);
      case 'undead':
        s.tone(t, 420, 640, 0.18, 0.4, 0.05, 'sine', out);
        s.tone(t + 0.12, 640, 300, 0.3, 0.4, 0.05, 'sine', out);
        return this.whoosh(env, t, 0.4, 0.07, 1500, 700, out, 2);
      case 'plant':
        this.whoosh(env, t, 0.13, 0.18, 500, 1700, out);
        return s.burst(t + 0.08, 0.08, 0.08, 'lowpass', 800, 0.7, out);
      case 'magic':
        this.whoosh(env, t, 0.2, 0.14, 1400, 3400, out, 1.6);
        return s.ping(t + 0.05, 1500, 0.3, 0.07, out);
      case 'swimmer':
        s.burst(t, 0.16, 0.2, 'bandpass', 1900, 0.8, out, 0.012);
        return s.tone(t + 0.04, 500, 1000, 0.05, 0.08, 0.06, 'sine', out);
      default:
        return this.whoosh(env, t, 0.14, 0.2, 800, 2600, out);
    }
  }

  // A blow landing. On a monster it depends on the hero's weapon and on what is hit; on the hero it
  // is the body taking it, harder the bigger the share of their life.
  private hit(env: SfxEnv, e: GameEvent, t: number): void {
    const s = env.synth;
    const weight = Math.min(1.5, 0.55 + (e.ratio ?? 0.1) * 5);
    const out = this.bus(env, e.isPlayer ? 1 : 0.65, 0.2);
    if (e.isPlayer) {
      this.thud(env, t, 0.2 * weight, 130, out);
      s.tone(t, 230, 120, 0.1, 0.16, 0.07 * weight, 'triangle', out);
      s.burst(t, 0.05, 0.1 * weight, 'bandpass', 1100, 0.8, out);
      return this.hurt(env, 'hero', e, t);
    }
    const body = BODY[e.kind as MonsterKind];
    const weapon = e.weapon ?? 'blade';
    // the weapon: steel bites, a club thumps, an axe chops
    if (weapon === 'blunt' || weapon === 'bare') {
      this.thud(env, t, 0.28 * weight, weapon === 'blunt' ? 150 : 120, out);
      if (weapon === 'bare') s.burst(t, 0.03, 0.1, 'bandpass', 900, 1, out);
    } else if (weapon === 'axe') {
      this.thud(env, t, 0.3 * weight, 110, out);
      s.burst(t, 0.05, 0.22 * weight, 'bandpass', 1600, 1, out);
    } else {
      s.burst(t, 0.07, 0.22 * weight, 'bandpass', weapon === 'dagger' ? 3600 : 2600, 1.1, out);
      s.ping(t, rand(2500, 3300), 0.1, 0.06 * weight, out);
      this.thud(env, t, 0.14 * weight, 170, out);
    }
    // what is struck
    switch (body) {
      case 'slime': this.squelch(env, t, 0.1 * weight, 190, out); break;
      case 'bug': s.burst(t, 0.03, 0.14, 'highpass', 5000, 0.8, out); break;
      case 'beast': s.tone(t + 0.02, 720, 330, 0.1, 0.14, 0.07 * weight, 'triangle', out); break;
      case 'undead': this.whoosh(env, t, 0.28, 0.08 * weight, 1800, 500, out, 2); break;
      case 'heavy': s.tone(t, 90, 60, 0.12, 0.2, 0.08 * weight, 'sine', out); break;
      case 'plant': s.burst(t, 0.1, 0.1 * weight, 'bandpass', 1300, 0.8, out, 0.01); break;
      case 'magic': s.ping(t, 1700, 0.3, 0.05 * weight, out); break;
      case 'swimmer': s.burst(t, 0.14, 0.12 * weight, 'bandpass', 1700, 0.8, out, 0.01); break;
      default: s.tone(t + 0.02, 420, 240, 0.08, 0.12, 0.05 * weight, 'triangle', out);
    }
    if (e.crit) {
      // a critical blow rings
      s.ping(t + 0.02, 3600, 0.4, 0.09, out);
      this.noteIn(env, 'bell', 4, 1, t + 0.03, 0.5, 0.05, out);
    }
    this.hurt(env, e.kind, e, t);
  }

  private block(env: SfxEnv, t: number): void {
    const out = this.bus(env, 1, 0.3);
    env.synth.ping(t, 720, 0.4, 0.18, out);
    env.synth.ping(t, 1130, 0.3, 0.1, out);
    env.synth.burst(t, 0.04, 0.12, 'highpass', 3000, 0.8, out);
  }

  private miss(env: SfxEnv, e: GameEvent, t: number): void {
    // the hero slipped a blow: a quick swish past the ear
    if (e.isPlayer) this.whoosh(env, t, 0.12, 0.13, 2600, 900, this.bus(env, 1, 0.1));
  }

  private death(env: SfxEnv, e: GameEvent, t: number): void {
    const out = this.bus(env, 1, 0.3);
    const s = env.synth;
    // its last cry (instead of one at the blow), unless three are already crying out
    this.held = this.held.filter((h) => h.pos !== `${e.pos.x},${e.pos.y}`);
    this.crying = this.crying.filter((end) => end > env.ctx.currentTime);
    if (e.kind && this.crying.length < 3) this.cry(env, e.kind, 'death', t + 0.02);
    switch (BODY[e.kind as MonsterKind]) {
      case 'slime':
        this.squelch(env, t, 0.16, 130, out);
        return s.burst(t + 0.06, 0.2, 0.12, 'lowpass', 600, 0.7, out, 0.01);
      case 'undead':
        s.tone(t, 620, 130, 0.5, 0.7, 0.07, 'sine', out);
        return this.whoosh(env, t, 0.6, 0.09, 1600, 300, out, 2);
      case 'heavy':
        this.thud(env, t, 0.34, 78, out);
        return s.burst(t + 0.05, 0.4, 0.14, 'lowpass', 280, 0.7, out, 0.02);
      case 'beast':
        s.tone(t, 760, 220, 0.2, 0.26, 0.09, 'triangle', out);
        return this.thud(env, t + 0.1, 0.12, 120, out);
      case 'bug':
        for (let i = 0; i < 3; i++) s.burst(t + i * 0.04, 0.05, 0.14, 'highpass', rand(3500, 6000), 0.8, out);
        return;
      case 'plant':
        return s.burst(t, 0.32, 0.12, 'bandpass', 1500, 0.8, out, 0.05);
      case 'magic':
        this.noteIn(env, 'glass', 4, 1, t, 0.5, 0.07, out);
        this.noteIn(env, 'glass', 2, 1, t + 0.08, 0.5, 0.06, out);
        this.noteIn(env, 'glass', 0, 1, t + 0.16, 0.6, 0.06, out);
        return this.whoosh(env, t, 0.4, 0.06, 3000, 800, out, 1.6);
      case 'swimmer':
        s.burst(t, 0.3, 0.16, 'bandpass', 1500, 0.8, out, 0.02);
        return s.tone(t + 0.05, 500, 1100, 0.06, 0.1, 0.05, 'sine', out);
      default:
        s.tone(t, 340, 150, 0.14, 0.2, 0.09, 'triangle', out);
        return this.thud(env, t + 0.08, 0.2, 100, out);
    }
  }

  private explode(env: SfxEnv, t: number): void {
    const out = this.bus(env, 1, 0.45);
    const s = env.synth;
    s.tone(t, 130, 28, 0.5, 0.9, 0.28, 'sine', out);
    s.burst(t, 0.7, 0.2, 'lowpass', 900, 0.7, out, 0.003);
    s.burst(t, 0.12, 0.17, 'highpass', 2500, 0.7, out);
    // debris
    for (let i = 0; i < 5; i++) s.burst(t + rand(0.08, 0.5), 0.03, rand(0.05, 0.1), 'bandpass', rand(1500, 4000), 1.5, out);
  }

  // --- the rest ------------------------------------------------------------------------------------

  // Healing: a soft rising run in the key of the music.
  private heal(env: SfxEnv, t: number): void {
    const out = this.bus(env, 1, 0.4);
    [0, 2, 4].forEach((d, i) => this.noteIn(env, 'harp', d, 1, t + i * 0.07, 0.5, 0.08, out));
    this.noteIn(env, 'bell', 7, 1, t + 0.22, 0.9, 0.04, out);
  }

  // "It's super effective": a bright sparkle.
  private weak(env: SfxEnv, t: number): void {
    const out = this.bus(env, 1, 0.35);
    env.synth.ping(t, 3200, 0.5, 0.08, out);
    this.noteIn(env, 'glass', 4, 2, t, 0.5, 0.06, out);
    this.noteIn(env, 'glass', 7, 2, t + 0.07, 0.6, 0.05, out);
  }

  // A title: a short fanfare, a rising line of bells over a swelling chord.
  private title(env: SfxEnv, t: number): void {
    const out = this.bus(env, 1, 0.5);
    [0, 2, 4, 7].forEach((d, i) => this.noteIn(env, 'bell', d, 1, t + i * 0.1, 1.2, 0.07, out));
    [0, 2, 4].forEach((d) => this.noteIn(env, 'strings', d, 0, t + 0.3, 1.1, 0.04, out));
    this.noteIn(env, 'brass', 0, 0, t + 0.3, 0.9, 0.03, out);
  }

  // Picking something up: what it is decides the sound.
  private pickup(env: SfxEnv, e: GameEvent, t: number): void {
    const out = this.bus(env, 1, 0.2);
    const s = env.synth;
    // (over the sound of the thing itself, which can be as small as a rustle of paper, a little chime of the find that
    // is the same for everything -- but gold, whose coins are clear enough)
    if (e.kind !== 'gold') {
      this.blip(env, t + 0.02, 4, 1, 0.09, 0.06, out);
      this.blip(env, t + 0.08, 0, 2, 0.16, 0.065, out);
    }
    switch (e.kind) {
      case 'weapon':
      case 'armor':
        s.ping(t, 2600, 0.14, 0.09, out);
        return s.ping(t + 0.06, 3500, 0.12, 0.07, out);
      case 'potion':
        // a glug of liquid in a bottle
        s.tone(t, 380, 760, 0.07, 0.1, 0.09, 'sine', out);
        return s.tone(t + 0.09, 460, 900, 0.07, 0.1, 0.08, 'sine', out);
      case 'food':
        s.burst(t, 0.04, 0.16, 'bandpass', 2000, 1.2, out);
        return s.burst(t + 0.07, 0.04, 0.13, 'bandpass', 1700, 1.2, out);
      case 'scroll':
        return s.burst(t, 0.16, 0.14, 'bandpass', 4200, 0.9, out, 0.03);
      case 'rune':
        this.noteIn(env, 'bell', 4, 1, t, 0.8, 0.07, out);
        return this.noteIn(env, 'bell', 7, 1, t + 0.08, 0.9, 0.05, out);
      case 'wand':
        this.noteIn(env, 'glass', 2, 1, t, 0.4, 0.07, out);
        return this.noteIn(env, 'glass', 4, 1, t + 0.06, 0.4, 0.05, out);
      case 'gold':
        // coins chinking into the purse
        for (let i = 0; i < 3; i++) s.ping(t + i * 0.055, 2800 + i * 380, 0.1, 0.07, out);
        return s.ping(t + 0.2, 2100, 0.22, 0.08, out);
      default:
        s.burst(t, 0.08, 0.1, 'bandpass', 2400, 1, out, 0.01);
        return this.noteIn(env, 'pluck', 4, 1, t + 0.02, 0.3, 0.06, out);
    }
  }

  // Casting a staff: a swirl of air and a glassy shimmer up the key.
  private wand(env: SfxEnv, t: number): void {
    const out = this.bus(env, 1, 0.4);
    this.whoosh(env, t, 0.36, 0.14, 500, 3600, out, 1.5);
    [0, 2, 4, 7].forEach((d, i) => this.noteIn(env, 'glass', d, 1, t + 0.06 + i * 0.06, 0.5, 0.05, out));
  }

  // An item used (the 'wand' events with their wandEffect, see ItemFx.ts for what is seen): what is aimed is cast with
  // a rising rush and lands, as its bolt does, about 0.2 s on, in a sound of its element; what is used on the hero has
  // one sound of its own. The heals' chime is the 'heal' event's, heard as well.
  private item(env: SfxEnv, e: GameEvent, t: number): void {
    const out = this.bus(env, 1, 0.35);
    const s = env.synth;
    const n = (voice: Voice, degrees: number[], octave: number, at: number, gap: number, dur: number, vol: number): void =>
      degrees.forEach((d, i) => this.noteIn(env, voice, d, octave, at + i * gap, dur, vol, out));
    const hit = t + 0.2;
    if (e.to) this.whoosh(env, t, 0.22, 0.12, 500, 3000, out, 1.4);
    switch (e.kind) {
      // --- aimed ---
      case 'firebolt':
        s.burst(hit, 0.35, 0.22, 'lowpass', 900, 0.7, out, 0.02);
        s.burst(hit + 0.03, 0.12, 0.12, 'bandpass', 2600, 1.2, out);
        return this.thud(env, hit, 0.16, 110, out);
      case 'fire':
        s.ping(t + 0.12, 3200, 0.12, 0.08, out);
        s.burst(t + 0.12, 0.08, 0.14, 'highpass', 5000, 0.8, out);
        s.burst(hit, 0.7, 0.28, 'lowpass', 700, 0.7, out, 0.03);
        for (let i = 0; i < 4; i++) s.burst(hit + 0.1 + i * 0.09 + rand(0, 0.04), 0.05, 0.1, 'bandpass', rand(1800, 3200), 1.5, out);
        return this.thud(env, hit, 0.26, 80, out);
      case 'ice':
        s.burst(hit, 0.15, 0.12, 'highpass', 6000, 0.8, out);
        s.ping(hit, 2800, 0.35, 0.09, out);
        s.ping(hit + 0.06, 3700, 0.3, 0.07, out);
        return n('glass', [4, 7], 2, hit + 0.04, 0.05, 0.5, 0.05);
      case 'shock':
        s.burst(hit, 0.25, 0.22, 'highpass', 3000, 0.9, out);
        s.tone(hit, 1400, 180, 0.12, 0.16, 0.07, 'square', out);
        return this.thud(env, hit + 0.02, 0.14, 120, out);
      case 'acid':
        this.squelch(env, hit, 0.14, 220, out);
        return s.burst(hit + 0.05, 0.5, 0.1, 'bandpass', 3200, 1, out, 0.05);
      case 'holy':
        n('bell', [0, 4, 7], 2, hit, 0.03, 1, 0.05);
        return n('choir', [0, 4], 1, hit, 0, 0.8, 0.03);
      case 'salt':
        s.burst(t + 0.05, 0.3, 0.1, 'highpass', 7000, 0.8, out, 0.08);
        return s.ping(hit + 0.1, 3600, 0.2, 0.05, out);
      case 'spray':
        return s.burst(t, 0.6, 0.16, 'bandpass', 4200, 0.6, out, 0.02);
      case 'flash':
        s.burst(hit, 0.15, 0.24, 'highpass', 2000, 0.7, out);
        s.ping(hit, 4200, 0.4, 0.08, out);
        return s.tone(hit, 3200, 900, 0.3, 0.35, 0.05, 'sine', out);
      case 'mirror':
        s.ping(t, 3000, 0.4, 0.07, out);
        s.ping(t + 0.07, 4200, 0.35, 0.05, out);
        return n('glass', [7, 11], 2, hit, 0.05, 0.5, 0.04);
      case 'smoke':
        this.thud(env, hit, 0.16, 140, out);
        return s.burst(hit, 0.8, 0.16, 'lowpass', 650, 0.7, out, 0.08);
      case 'magnet':
        s.tone(t, 110, 160, 0.4, 0.45, 0.06, 'sawtooth', out);
        return s.ping(hit, 1500, 0.3, 0.06, out);
      case 'paralyze':
        s.tone(hit, 220, 230, 0.3, 0.32, 0.06, 'sawtooth', out);
        return s.burst(hit, 0.1, 0.12, 'highpass', 4000, 0.8, out);
      case 'confuse':
        s.tone(hit, 420, 560, 0.35, 0.4, 0.06, 'sine', out);
        return s.tone(hit, 450, 360, 0.35, 0.4, 0.06, 'sine', out);
      case 'blind':
        this.whoosh(env, hit, 0.4, 0.12, 1500, 200, out, 1.4);
        return s.tone(hit, 300, 80, 0.4, 0.45, 0.06, 'sine', out);
      case 'poison':
        for (let i = 0; i < 3; i++) s.tone(hit + i * 0.08, 300, 700, 0.06, 0.1, 0.05, 'sine', out);
        return;
      case 'silence':
        this.whoosh(env, hit, 0.35, 0.12, 3000, 300, out, 1.6);
        return s.ping(hit + 0.3, 700, 0.3, 0.04, out);
      case 'drain':
        s.burst(hit, 0.1, 0.12, 'bandpass', 1500, 1, out);
        return s.tone(hit + 0.05, 700, 150, 0.4, 0.45, 0.07, 'sine', out);
      // --- on the hero ---
      case 'heal':
      case 'regen':
        this.whoosh(env, t, 0.4, 0.06, 600, 2600, out, 1.4);
        return n('glass', [7, 9, 11], 1, t + 0.1, 0.06, 0.6, 0.03);
      case 'vitality':
      case 'strength':
      case 'fortify':
        this.whoosh(env, t, 0.5, 0.08, 300, 2400, out, 1.2);
        n('brass', [0, 2, 4], 0, t + 0.05, 0.08, 0.7, 0.04);
        return n('bell', [7, 11, 14], 1, t + 0.35, 0.06, 0.9, 0.04);
      case 'satiate':
        return n('marimba', [0, 2, 4, 7], 1, t, 0.07, 0.5, 0.06);
      case 'haste':
      case 'swift':
        this.whoosh(env, t, 0.3, 0.14, 600, 5000, out, 1.3);
        return n('pluck', [0, 2, 4, 7, 9, 11], 2, t + 0.05, 0.035, 0.25, 0.04);
      case 'might':
        this.thud(env, t, 0.2, 90, out);
        s.burst(t, 0.35, 0.14, 'lowpass', 600, 0.8, out, 0.03);
        return n('brass', [0, 7], 0, t + 0.05, 0, 0.6, 0.05);
      case 'shield':
        s.ping(t, 1800, 0.6, 0.07, out);
        return s.ping(t + 0.05, 2400, 0.5, 0.05, out);
      case 'invincible':
        this.whoosh(env, t, 0.6, 0.08, 400, 4000, out, 1.2);
        n('bell', [0, 2, 4, 7], 1, t, 0.06, 1.3, 0.05);
        return n('choir', [0, 2, 4], 1, t + 0.15, 0, 1.1, 0.03);
      case 'teleport':
        this.whoosh(env, t, 0.4, 0.18, 300, 4200, out, 1.4);
        n('bell', [0, 4, 7], 2, t + 0.24, 0.05, 0.9, 0.04);
        return s.burst(t + 0.38, 0.05, 0.12, 'highpass', 4500, 0.8, out);
      case 'reveal':
        this.whoosh(env, t, 0.7, 0.08, 800, 5000, out, 1.2);
        return n('glass', [0, 4, 7, 11, 14], 1, t, 0.07, 0.7, 0.04);
      // --- gear worked on ---
      case 'enhanceWeapon':
      case 'enhanceArmor':
      case 'smith':
        for (let i = 0; i < 2; i++) {
          s.ping(t + i * 0.18, 1900 + i * 120, 0.35, 0.12, out);
          s.burst(t + i * 0.18, 0.04, 0.14, 'highpass', 3000, 0.8, out);
        }
        return n('bell', [7], 1, t + 0.4, 0, 0.8, 0.04);
      case 'whetstone':
        for (let i = 0; i < 3; i++) s.burst(t + i * 0.11, 0.09, 0.1, 'bandpass', 3600, 1.2, out, 0.02);
        return s.ping(t + 0.36, 3400, 0.3, 0.05, out);
      case 'repair':
        this.whoosh(env, t, 0.5, 0.06, 800, 3000, out, 1.4);
        s.ping(t + 0.45, 2600, 0.4, 0.06, out);
        return n('glass', [4, 7], 1, t + 0.45, 0.05, 0.5, 0.03);
      case 'socketWeapon':
      case 'socketArmor':
      case 'unsocket':
        s.ping(t, 2400, 0.12, 0.09, out);
        s.ping(t + 0.12, 2500, 0.12, 0.07, out);
        return s.burst(t + 0.12, 0.05, 0.1, 'highpass', 4000, 0.8, out);
      case 'rune':
        this.whoosh(env, t, 0.45, 0.06, 2400, 600, out, 1.4);
        this.thud(env, t + 0.5, 0.1, 300, out);
        return n('glass', [0, 7], 1, t + 0.5, 0.05, 0.6, 0.04);
      case 'synergy':
        this.whoosh(env, t, 0.5, 0.07, 2400, 600, out, 1.4);
        this.thud(env, t + 0.55, 0.12, 260, out);
        n('bell', [0, 2, 4, 7], 1, t + 0.55, 0.07, 1.2, 0.05);
        return n('strings', [0, 2, 4], 0, t + 0.6, 0, 1, 0.03);
      // --- over everything in view ---
      case 'massParalyze':
        s.burst(t, 0.9, 0.1, 'bandpass', 2000, 0.5, out, 0.2);
        return s.tone(t + 0.2, 220, 230, 0.5, 0.55, 0.05, 'sawtooth', out);
      case 'massConfuse':
        for (let i = 0; i < 3; i++) s.ping(t + i * 0.16, 1650 + (i % 2) * 70, 0.6, 0.07, out);
        return;
      case 'massPoison':
        this.squelch(env, t, 0.14, 200, out);
        for (let i = 0; i < 5; i++) s.tone(t + 0.1 + i * 0.07, rand(250, 350), rand(600, 800), 0.06, 0.1, 0.04, 'sine', out);
        return;
      case 'massFear':
        s.tone(t, 110, 104, 0.8, 0.9, 0.09, 'sawtooth', out);
        n('brass', [0, 1], -1, t, 0, 0.9, 0.05);
        return s.burst(t, 0.6, 0.1, 'lowpass', 400, 0.7, out, 0.1);
      case 'massSilence':
        s.ping(t, 1500, 0.7, 0.07, out);
        return this.whoosh(env, t + 0.2, 0.5, 0.1, 3000, 300, out, 1.6);
      default:
        return this.wand(env, t);
    }
  }

  // A monster's special at work (the 'special' events, see SpecialFx.ts for what is seen): what it does to the hero
  // is heard as the blow lands, what it does of its own where it does it.
  private special(env: SfxEnv, e: GameEvent, t: number): void {
    const out = this.bus(env, 0.9, 0.3);
    const s = env.synth;
    if (e.from && e.isPlayer) t += 0.08;
    switch (e.kind) {
      case 'poison':
        for (let i = 0; i < 3; i++) s.tone(t + i * 0.07, 280, 660, 0.06, 0.1, 0.05, 'sine', out);
        return;
      case 'runeeat':
        s.burst(t, 0.05, 0.14, 'bandpass', 1200, 1.2, out);
        s.burst(t + 0.09, 0.05, 0.12, 'bandpass', 1000, 1.2, out);
        s.tone(t + 0.18, 320, 110, 0.2, 0.25, 0.08, 'sine', out);
        return this.noteIn(env, 'glass', 4, 1, t + 0.05, 0.4, 0.04, out);
      case 'corrode':
        s.burst(t, 0.4, 0.12, 'highpass', 4000, 0.8, out, 0.05);
        return s.tone(t, 180, 140, 0.3, 0.35, 0.04, 'sawtooth', out);
      case 'freeze':
        s.burst(t, 0.18, 0.14, 'highpass', 6000, 0.8, out);
        s.ping(t, 2600, 0.35, 0.08, out);
        s.ping(t + 0.05, 3400, 0.3, 0.06, out);
        return s.tone(t + 0.02, 1300, 600, 0.3, 0.35, 0.04, 'sine', out);
      case 'blind':
        this.whoosh(env, t, 0.45, 0.13, 1500, 200, out, 1.4);
        return s.tone(t, 220, 60, 0.45, 0.5, 0.07, 'sine', out);
      case 'confuse':
        s.tone(t, 420, 560, 0.4, 0.45, 0.05, 'sine', out);
        return s.tone(t, 450, 360, 0.4, 0.45, 0.05, 'sine', out);
      case 'silence':
        this.whoosh(env, t, 0.35, 0.11, 3000, 300, out, 1.6);
        return s.ping(t + 0.3, 700, 0.3, 0.04, out);
      case 'steal':
        this.whoosh(env, t, 0.2, 0.14, 1200, 4200, out, 1.3);
        s.ping(t + 0.05, 2600, 0.2, 0.07, out);
        return s.ping(t + 0.11, 3300, 0.2, 0.06, out);
      case 'crack':
        s.burst(t, 0.05, 0.24, 'highpass', 2500, 0.8, out);
        s.ping(t, 1800, 0.18, 0.08, out);
        return s.tone(t, 900, 280, 0.08, 0.1, 0.06, 'square', out);
      case 'break':
        s.burst(t, 0.35, 0.28, 'highpass', 3000, 0.7, out);
        for (let i = 0; i < 5; i++) s.ping(t + 0.02 + i * 0.045, rand(2000, 4600), 0.25, 0.05, out);
        return this.thud(env, t, 0.22, 100, out);
      case 'bind':
        s.tone(t, 80, 125, 0.4, 0.45, 0.05, 'sawtooth', out);
        return s.burst(t, 0.35, 0.1, 'bandpass', 700, 0.9, out, 0.05);
      case 'hunger':
        s.tone(t, 72, 52, 0.5, 0.55, 0.07, 'sawtooth', out);
        return this.squelch(env, t + 0.15, 0.08, 120, out);
      case 'expdrain':
        this.whoosh(env, t, 0.5, 0.1, 2400, 400, out, 1.4);
        return s.tone(t, 800, 110, 0.55, 0.6, 0.06, 'sine', out);
      case 'vampiric':
        this.squelch(env, t, 0.1, 300, out);
        return s.tone(t + 0.08, 520, 240, 0.25, 0.3, 0.05, 'sine', out);
      case 'reflect':
        this.whoosh(env, t, 0.18, 0.1, 1500, 4000, out, 1.4);
        s.ping(t, 3000, 0.4, 0.08, out);
        return s.ping(t + 0.06, 4400, 0.35, 0.06, out);
      case 'mshield':
        s.ping(t, 1200, 0.3, 0.12, out);
        return s.burst(t, 0.05, 0.12, 'bandpass', 2500, 1.2, out);
      case 'mimic':
        this.thud(env, t, 0.18, 150, out);
        s.burst(t, 0.06, 0.14, 'bandpass', 1500, 1.2, out);
        s.tone(t + 0.04, 320, 150, 0.1, 0.14, 0.06, 'square', out);
        return s.ping(t + 0.12, 2800, 0.3, 0.06, out);
      case 'split':
        this.squelch(env, t, 0.13, 200, out);
        return this.squelch(env, t + 0.09, 0.1, 270, out);
      case 'summon':
        this.whoosh(env, t, 0.45, 0.1, 3000, 400, out, 1.4);
        return this.noteIn(env, 'eerie', 0, 0, t + 0.1, 0.6, 0.05, out);
      case 'illusion':
        this.whoosh(env, t, 0.35, 0.05, 900, 3000, out, 1.4);
        [7, 9, 11].forEach((d, i) => this.noteIn(env, 'glass', d, 1, t + i * 0.05, 0.4, 0.03, out));
        return;
      case 'rubble':
        this.thud(env, t, 0.2, 80, out);
        s.burst(t, 0.4, 0.12, 'lowpass', 500, 0.7, out, 0.01);
        for (let i = 0; i < 3; i++) s.burst(t + 0.1 + i * 0.07, 0.04, 0.07, 'bandpass', rand(900, 1800), 1.2, out);
        return;
      case 'leap':
        this.whoosh(env, t, 0.25, 0.12, 400, 1600, out, 1.2);
        return this.thud(env, t + 0.2, 0.14, 120, out);
      case 'gas':
        s.burst(t, 0.7, 0.13, 'lowpass', 800, 0.7, out, 0.1);
        return s.tone(t, 150, 110, 0.6, 0.65, 0.04, 'sine', out);
      case 'absorb':
        s.tone(t, 420, 90, 0.25, 0.3, 0.09, 'sine', out);
        return this.thud(env, t + 0.22, 0.12, 140, out);
      default:
        return;
    }
  }

  // Gear put on (the 'use' events that are heard), timed to the hero's motion (HeroMotions.ts): a weapon is drawn with
  // a ring of its metal (a club knocks) and given a test swing about 0.3 s on; armor is tugged down and settled with
  // a shrug -- leather creaks and rustles, plate clanks, scales jingle, the fine (magic) ones shimmer as well.
  private equip(env: SfxEnv, e: GameEvent, t: number): void {
    const out = this.bus(env, 1, 0.25);
    const s = env.synth;
    switch (e.look) {
      case 'sword':
      case 'dagger':
      case 'greatsword':
      case 'axe': {
        const f = { sword: 2900, dagger: 4100, greatsword: 2050, axe: 1750 }[e.look];
        const ring = { sword: 0.55, dagger: 0.35, greatsword: 0.8, axe: 0.45 }[e.look];
        // the blade slid out, ringing as it comes free
        this.whoosh(env, t, 0.16, 0.07, 2600, 7000, out, 2.2);
        this.shing(env, t + 0.1, f, ring, 0.07, out);
        this.swing(env, e.look === 'sword' ? 'blade' : e.look, t + 0.3, out);
        return;
      }
      case 'club':
        // a wooden haft slapped into the palm, then the swing
        s.tone(t + 0.12, 260, 150, 0.05, 0.12, 0.16, 'triangle', out);
        s.burst(t + 0.12, 0.05, 0.12, 'bandpass', 900, 1.4, out);
        this.swing(env, 'blunt', t + 0.3, out);
        return;
      case 'leather':
        // the straps pulled down (a rustle, a creak) and a soft settle
        s.burst(t + 0.1, 0.1, 0.14, 'bandpass', 1500, 0.9, out, 0.02);
        s.burst(t + 0.2, 0.09, 0.12, 'bandpass', 1100, 0.9, out, 0.02);
        this.hum(env, t + 0.22, 0.12, 0.035, 220, 180, 'sawtooth', 0, out);
        this.thud(env, t + 0.32, 0.15, 140, out);
        return;
      case 'scale':
        // a shirt of scales jingling down over the shoulders
        for (let i = 0; i < 9; i++) s.ping(t + 0.1 + i * 0.026 + rand(0, 0.012), rand(2600, 4200), 0.07, 0.035, out);
        this.thud(env, t + 0.32, 0.12, 120, out);
        for (let i = 0; i < 5; i++) s.ping(t + 0.33 + i * 0.03, rand(2400, 3600), 0.06, 0.03, out);
        return;
      default: {
        // plate (the spiked and the fine ones too): a clank as it is pulled down, a heavier one as it settles
        s.ping(t + 0.12, 820, 0.22, 0.09, out);
        s.ping(t + 0.125, 1290, 0.16, 0.06, out);
        s.burst(t + 0.12, 0.04, 0.08, 'highpass', 2600, 0.8, out);
        s.ping(t + 0.32, 610, 0.3, 0.11, out);
        s.ping(t + 0.325, 1010, 0.2, 0.07, out);
        this.thud(env, t + 0.32, 0.12, 110, out);
        if (e.look === 'noble') [0, 4, 7].forEach((d, i) => this.noteIn(env, 'glass', d, 2, t + 0.34 + i * 0.05, 0.5, 0.035, out));
        return;
      }
    }
  }

  // Food eaten (a 'use' event, kind 'eat'), timed to the hero's motion (HeroMotions.ts: at the mouth by 0.13 s, chewing
  // to 0.5 s): a bite, chews and a swallow, each food its own way -- a nut cracks and crunches, a feast is a big juicy
  // mouthful with a happy little chime after, garlic is a fibrous crunch and a sharp breath out, cheese a soft squash.
  private eat(env: SfxEnv, e: GameEvent, t: number): void {
    // (the feast is the fullest already; the others a little up, near the chime of healing)
    const out = this.bus(env, e.look === 'feast' ? 1.2 : 1.8, 0.15);
    const s = env.synth;
    const chews = [0.22, 0.31, 0.4];
    const gulp = (at: number, vol: number): void => s.tone(at, 430, 170, 0.08, 0.11, vol, 'sine', out);
    switch (e.look) {
      case 'feast':
        // a big bite, juicy chewing, a swallow, and a happy sigh of a chime
        s.burst(t + 0.13, 0.07, 0.16, 'bandpass', 950, 1.1, out, 0.004);
        this.squelch(env, t + 0.14, 0.05, 160, out);
        chews.forEach((c, i) => {
          this.squelch(env, t + c, 0.035, 140 + i * 15, out);
          s.burst(t + c, 0.05, 0.07, 'bandpass', 1300, 1, out, 0.006);
        });
        gulp(t + 0.5, 0.14);
        [0, 4].forEach((d, i) => this.noteIn(env, 'harp', d, 1, t + 0.6 + i * 0.08, 0.5, 0.06, out));
        return;
      case 'garlic':
        // a fibrous crunch, crisp chews, and a sharp breath out at the bite of it
        s.burst(t + 0.13, 0.04, 0.17, 'bandpass', 1900, 3, out, 0.002);
        s.burst(t + 0.15, 0.03, 0.1, 'bandpass', 2600, 3, out, 0.002);
        chews.forEach((c) => s.burst(t + c, 0.035, 0.1, 'bandpass', 2100 + rand(-200, 200), 2.5, out, 0.002));
        gulp(t + 0.48, 0.1);
        this.whoosh(env, t + 0.56, 0.32, 0.12, 1500, 500, out, 0.8);
        return;
      case 'cheese':
        // a soft squash, sticky chews and a swallow
        s.burst(t + 0.13, 0.08, 0.12, 'lowpass', 700, 0.7, out, 0.012);
        s.tone(t + 0.13, 210, 300, 0.08, 0.1, 0.05, 'triangle', out);
        chews.forEach((c, i) => {
          s.burst(t + c, 0.06, 0.07, 'lowpass', 600, 0.7, out, 0.01);
          s.tone(t + c, 190 + i * 10, 260, 0.06, 0.08, 0.035, 'triangle', out);
        });
        gulp(t + 0.5, 0.12);
        return;
      default:
        // a nut: a crack between the teeth, crunching, a small swallow
        s.burst(t + 0.13, 0.025, 0.12, 'highpass', 3000, 0.9, out, 0.001);
        s.ping(t + 0.13, 1900, 0.04, 0.05, out);
        chews.forEach((c) => s.burst(t + c, 0.03, 0.12, 'bandpass', 3200 + rand(-400, 400), 1.6, out, 0.001));
        gulp(t + 0.48, 0.1);
    }
  }

  // A blade ringing: a few high, slightly out-of-true partials dying away.
  private shing(env: SfxEnv, t: number, f: number, dur: number, vol: number, dest: AudioNode): void {
    const ctx = env.ctx;
    for (const [ratio, amp] of [[1, 1], [1.47, 0.55], [2.09, 0.35], [2.76, 0.2]] as Array<[number, number]>) {
      const osc = ctx.createOscillator();
      osc.frequency.value = f * ratio;
      const g = ctx.createGain();
      const end = t + dur / Math.sqrt(ratio);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * amp, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, end);
      osc.connect(g).connect(dest);
      osc.start(t);
      osc.stop(end + 0.03);
    }
  }

  // The phoenix feather burning up and the hero getting up again (about 2 s): a roar of flame rising with its
  // crackle, the bird's cry, a run of bells climbing two octaves up the key and a bright chord swelling under them.
  private revive(env: SfxEnv, t: number): void {
    const out = this.bus(env, 1, 0.45);
    const s = env.synth;
    this.whoosh(env, t, 1.1, 0.16, 220, 2600, out, 0.8);
    this.rumble(env, t, 0.9, 0.1, 70, out, 0.15);
    this.crackle(env, t + 0.05, 1.2, 26, 0.05, 2400, out);
    s.burst(t, 0.12, 0.12, 'lowpass', 900, 0.7, out, 0.01);
    // the cry: a call that rises and falls, twice
    this.hum(env, t + 0.25, 0.32, 0.035, 1250, 2100, 'triangle', 9, out);
    this.hum(env, t + 0.55, 0.45, 0.03, 1700, 1150, 'triangle', 9, out);
    [0, 2, 4, 7, 9, 11, 14].forEach((d, i) => this.noteIn(env, 'bell', d, 1, t + 0.15 + i * 0.075, 1.1, 0.055, out));
    [0, 4, 7].forEach((d) => this.noteIn(env, 'strings', d, 0, t + 0.5, 1.5, 0.045, out));
    this.noteIn(env, 'brass', 0, 0, t + 0.5, 1.2, 0.035, out);
    this.noteIn(env, 'brass', 4, 0, t + 0.5, 1.2, 0.025, out);
    this.noteIn(env, 'shimmer', 7, 1, t + 0.7, 1.4, 0.03, out);
  }

  private trap(env: SfxEnv, e: GameEvent, t: number): void {
    const out = this.bus(env, 1, 0.3);
    const s = env.synth;
    switch (e.kind) {
      case 'spike':
        // a steel snap and a stab
        s.ping(t, 1500, 0.1, 0.16, out);
        s.burst(t, 0.05, 0.2, 'highpass', 3000, 0.8, out);
        return this.thud(env, t + 0.02, 0.26, 140, out);
      case 'poison':
        s.burst(t, 0.4, 0.14, 'highpass', 3500, 0.7, out, 0.04);
        s.tone(t + 0.08, 330, 700, 0.06, 0.1, 0.06, 'sine', out);
        return s.tone(t + 0.2, 300, 640, 0.06, 0.1, 0.05, 'sine', out);
      case 'confusion': {
        // two tones beating against each other, swirling
        s.tone(t, 380, 520, 0.4, 0.5, 0.07, 'sine', out);
        s.tone(t, 410, 330, 0.4, 0.5, 0.07, 'sine', out);
        return this.whoosh(env, t, 0.5, 0.1, 700, 2200, out, 1.3);
      }
      case 'weaken':
        s.tone(t, 330, 100, 0.5, 0.6, 0.1, 'triangle', out);
        return this.whoosh(env, t, 0.55, 0.07, 1200, 300, out, 1.6);
      case 'teleport':
        this.whoosh(env, t, 0.4, 0.18, 300, 4200, out, 1.4);
        [0, 4, 7].forEach((d, i) => this.noteIn(env, 'bell', d, 2, t + 0.24 + i * 0.05, 0.9, 0.04, out));
        return s.burst(t + 0.38, 0.05, 0.12, 'highpass', 4500, 0.8, out);
      case 'hunger':
        // a stomach growling
        s.tone(t, 78, 52, 0.5, 0.55, 0.16, 'sawtooth', out);
        return s.burst(t, 0.5, 0.1, 'lowpass', 260, 0.9, out, 0.1);
      case 'doom':
        // a blade falling: a rising hiss, the stroke, a low toll
        this.whoosh(env, t, 0.28, 0.14, 800, 3600, out, 1.2);
        s.ping(t + 0.26, 2100, 0.12, 0.18, out);
        this.thud(env, t + 0.28, 0.4, 90, out);
        return s.tone(t + 0.3, 110, 100, 0.05, 1.1, 0.12, 'sine', out);
      case 'burn':
        // a gout of flame and the crackle after it
        this.whoosh(env, t, 0.5, 0.2, 400, 2600, out, 0.9);
        for (let i = 0; i < 7; i++) s.burst(t + 0.2 + i * 0.07, 0.02, 0.1, 'highpass', 3500 + i * 150, 0.8, out);
        return s.burst(t, 0.6, 0.1, 'lowpass', 500, 0.8, out, 0.05);
      case 'roar':
        // a growl from the dark, then a second, lower
        s.tone(t, 130, 70, 0.4, 0.7, 0.2, 'sawtooth', out);
        s.tone(t + 0.35, 110, 55, 0.4, 0.8, 0.2, 'sawtooth', out);
        return s.burst(t, 1.1, 0.1, 'lowpass', 400, 1.1, out, 0.1);
      case 'pit':
        // the floor giving way, and a long fall
        s.burst(t, 0.12, 0.2, 'lowpass', 700, 0.9, out);
        this.whoosh(env, t + 0.08, 0.7, 0.16, 2400, 180, out, 1.3);
        return this.thud(env, t + 0.78, 0.3, 80, out);
      case 'summon':
        // a circle lighting: a minor chord swelling out of the dark
        [0, 2, 5].forEach((d, i) => this.noteIn(env, 'choir', d, 2, t + i * 0.08, 1.1, 0.07, out));
        return this.whoosh(env, t, 0.8, 0.08, 300, 1800, out, 1.5);
      case 'blind':
        // a flash that whites out the world, and a ringing after it
        s.burst(t, 0.07, 0.3, 'highpass', 2800, 0.7, out, 0.001);
        s.ping(t, 3200, 0.5, 0.1, out);
        return s.tone(t + 0.05, 2600, 2400, 0.1, 0.7, 0.04, 'sine', out);
      case 'silence':
        // everything muffled: a tone swallowed
        s.tone(t, 420, 160, 0.3, 0.6, 0.12, 'sine', out);
        return s.burst(t + 0.05, 0.4, 0.1, 'lowpass', 300, 0.8, out, 0.05);
      case 'rust':
        // grit scraping: a bandpass sweep and a dry creak
        this.whoosh(env, t, 0.6, 0.12, 5200, 900, out, 4);
        return s.tone(t + 0.1, 900, 400, 0.4, 0.45, 0.05, 'sawtooth', out);
      case 'blast':
        return this.explode(env, t);
      case 'transmute':
        // a sparkling shimmer, notes turning over
        [0, 2, 4, 7, 4, 2].forEach((d, i) => this.noteIn(env, 'bell', d, 3, t + i * 0.06, 0.5, 0.05, out));
        return this.whoosh(env, t, 0.45, 0.07, 1500, 5000, out, 2);
      case 'amnesia':
        // a pane of memory fading: a falling soft tone
        s.tone(t, 780, 190, 0.2, 0.7, 0.1, 'sine', out);
        return this.whoosh(env, t + 0.05, 0.6, 0.06, 2400, 300, out, 1.2);
      case 'breed':
        // clicks multiplying
        for (let i = 0; i < 6; i++) s.burst(t + i * (0.1 - i * 0.01), 0.02, 0.12, 'highpass', 3000 + i * 400, 0.8, out);
        return this.thud(env, t, 0.15, 150, out);
      case 'freeze':
        // ice crackling over
        s.ping(t, 3600, 0.4, 0.1, out);
        for (let i = 0; i < 5; i++) s.burst(t + 0.05 + i * 0.06, 0.02, 0.12, 'highpass', 5200, 0.7, out);
        return this.whoosh(env, t, 0.4, 0.08, 6000, 1800, out, 2);
      case 'slow':
        // a heavy, dragging note
        s.tone(t, 300, 90, 0.5, 0.8, 0.15, 'triangle', out);
        return s.tone(t + 0.1, 150, 60, 0.5, 0.7, 0.1, 'sine', out);
      case 'famine':
        // wilting: a dry rattle and a dropping tone
        s.burst(t, 0.4, 0.1, 'bandpass', 2500, 2, out, 0.05);
        return s.tone(t + 0.05, 260, 110, 0.4, 0.6, 0.08, 'sawtooth', out);
      case 'lightning':
        // a crack and a roll
        s.burst(t, 0.06, 0.34, 'highpass', 1800, 0.7, out, 0.001);
        s.burst(t + 0.04, 0.5, 0.18, 'lowpass', 500, 0.8, out, 0.02);
        return this.thud(env, t + 0.05, 0.3, 70, out);
      case 'polymorph':
        // a swirl of glissandi
        s.tone(t, 300, 1200, 0.1, 0.4, 0.08, 'sine', out);
        s.tone(t + 0.1, 1100, 350, 0.1, 0.4, 0.08, 'triangle', out);
        return this.whoosh(env, t, 0.5, 0.08, 500, 3500, out, 1.8);
      case 'gas':
        // a hiss
        s.burst(t, 0.7, 0.16, 'highpass', 3200, 0.7, out, 0.05);
        return s.burst(t, 0.8, 0.08, 'bandpass', 1400, 1.2, out, 0.1);
      case 'gamble':
        // coins: a spin and a landing
        for (let i = 0; i < 4; i++) s.ping(t + i * 0.07, 2400 + i * 300, 0.12, 0.08, out);
        return s.ping(t + 0.34, 1800, 0.35, 0.1, out);
      case 'sacrifice':
        // a low pulse, drawn out
        s.tone(t, 90, 60, 0.3, 0.9, 0.2, 'sine', out);
        return this.whoosh(env, t, 0.7, 0.08, 300, 1200, out, 1.4);
      case 'disarm':
        // metal clattering to the ground
        s.ping(t, 1300, 0.2, 0.14, out);
        s.ping(t + 0.12, 1700, 0.18, 0.1, out);
        return this.thud(env, t + 0.05, 0.25, 160, out);
      case 'net':
        // a rope snapping tight, and a struggle
        this.whoosh(env, t, 0.18, 0.16, 600, 3000, out, 1.5);
        s.tone(t + 0.16, 520, 360, 0.2, 0.25, 0.08, 'triangle', out);
        return this.thud(env, t + 0.2, 0.2, 130, out);
      case 'scatter':
        // things clattering over the floor
        for (let i = 0; i < 8; i++) {
          s.ping(t + i * 0.055 + (i % 3) * 0.01, 1800 + ((i * 397) % 1900), 0.07, 0.07, out);
          s.burst(t + i * 0.055, 0.025, 0.07, 'highpass', 4200, 0.8, out);
        }
        return this.thud(env, t, 0.18, 140, out);
      case 'shake':
        // a gem popping out of its setting, and ringing away
        s.burst(t, 0.03, 0.18, 'highpass', 2500, 0.8, out);
        s.ping(t + 0.03, 2600, 0.5, 0.12, out);
        return s.ping(t + 0.16, 3300, 0.35, 0.08, out);
      default:
        return this.thud(env, t, 0.2, 100, out);
    }
  }

  // Taking the stairs: footsteps on stone and a draught of cold air rising.
  private descend(env: SfxEnv, t: number): void {
    const out = this.bus(env, 1, 0.45);
    const s = env.synth;
    for (let i = 0; i < 4; i++) {
      const at = t + i * 0.13;
      s.tone(at, 120, 70, 0.05, 0.09, 0.11, 'sine', out);
      s.burst(at, 0.035, 0.1, 'bandpass', 1000 + (i % 2) * 220, 1.2, out);
    }
    this.whoosh(env, t + 0.1, 0.7, 0.09, 600, 160, out, 0.9);
    this.noteIn(env, 'pipe', 0, -1, t + 0.4, 0.9, 0.05, out);
  }

  // --- the boss fights ---------------------------------------------------------------------------

  // When each cue last sounded and when a boss last roared: a cue is heard once at a time however many tiles it
  // comes up on (Game sends it once a turn), and a roar not on top of the last one.
  private cueAt = new Map<BossCue, number>();
  private roarAt = -9;
  private whispers: AudioBuffer[] = [];

  // A boss's sound: each special attack as it is warned of ('-warn': a rumble, a hum, a crackle building -- the
  // sound of something about to happen) and as it lands, each change of its arena's ground, and its voice on the
  // big moves (e.voice). `e.amount` scales it (softer for what lands far from the hero).
  private boss(env: SfxEnv, e: GameEvent, t: number): void {
    const cue = e.kind as BossCue;
    const now = env.ctx.currentTime;
    if (now - (this.cueAt.get(cue) ?? -9) < 0.25) return;
    this.cueAt.set(cue, now);
    const out = this.bus(env, e.amount ?? 1, 0.3);
    const s = env.synth;
    // the voice, a little after the sound's start (`at`), as loud as `v`
    const voice = (at: number, v = 1): void => {
      if (!e.voice || now - this.roarAt < 1) return;
      this.roarAt = now;
      this.cry(env, e.voice, 'roar', t + at, v);
    };
    switch (cue) {
      // --- any boss ---
      case 'awaken':
        // a heavy boom, the ground shaking, and its roar
        this.thud(env, t, 0.34, 70, out);
        this.rumble(env, t, 1.6, 0.32, 180, out, 0.15, 7);
        return voice(0.12, 1.1);
      case 'rage':
        // flaring up: a rush of air rising, a blow, and a roar
        this.whoosh(env, t, 0.7, 0.2, 200, 2400, out, 0.8);
        this.rumble(env, t, 1.0, 0.24, 220, out, 0.2);
        this.thud(env, t, 0.3, 80, out);
        return voice(0.05, 1.2);
      case 'fury':
        // two heavy beats like a heart, a low growl of two notes rubbing, and its roar
        this.thud(env, t, 0.38, 62, out);
        this.thud(env, t + 0.24, 0.3, 58, out);
        s.tone(t, 55, 52, 1.2, 1.3, 0.05, 'sawtooth', out);
        s.tone(t, 58.3, 55, 1.2, 1.3, 0.04, 'sawtooth', out);
        return voice(0.45, 1.3);
      case 'call':
        // a stamp, its call, and the swirl of the retinue coming
        this.thud(env, t, 0.3, 90, out);
        s.burst(t, 0.3, 0.14, 'lowpass', 400, 0.8, out, 0.005);
        this.whoosh(env, t + 0.3, 0.8, 0.08, 250, 1600, out, 1.4);
        this.crackle(env, t + 0.4, 0.6, 4, 0.06, 3000, out);
        return voice(0.05);

      // --- the golem ---
      case 'slam-warn':
        // fists raised: the ground groaning louder and louder, rock grinding, a roar
        this.rumble(env, t, 1.1, 0.3, 160, out, 0.8);
        s.tone(t, 42, 55, 1.0, 1.1, 0.05, 'sawtooth', out);
        return voice(0);
      case 'vent-warn':
        // the lava under the floor stirring: a rumble and slow, deep glugs
        this.rumble(env, t, 1.3, 0.35, 260, out, 0.3, 5);
        return this.bubbles(env, t + 0.1, 1.0, 7, 0.14, 80, 180, out);
      case 'lob-warn':
        // heaved up: a heavy swing, a gloop, and the whistle of it coming down, crackling
        this.whoosh(env, t, 0.35, 0.3, 180, 900, out, 0.8);
        this.squelch(env, t + 0.05, 0.12, 100, out);
        s.tone(t + 0.25, 1300, 500, 0.7, 0.75, 0.06, 'sine', out);
        return this.crackle(env, t + 0.2, 0.6, 5, 0.09, 3500, out);
      case 'bind-warn':
        // spat: "pe!" and a thick glob landing, "boto"
        s.burst(t, 0.04, 0.15, 'bandpass', 1800, 1.2, out);
        this.squelch(env, t + 0.02, 0.12, 120, out);
        this.whoosh(env, t, 0.25, 0.08, 1500, 600, out);
        return this.squelch(env, t + 0.3, 0.1, 80, out);
      case 'lava':
        // the ground going up: a gush of fire, a deep boom, crackling, a last glug
        this.whoosh(env, t, 0.55, 0.24, 300, 2400, out, 0.7);
        s.tone(t, 110, 34, 0.5, 0.7, 0.24, 'sine', out);
        s.burst(t, 0.5, 0.15, 'lowpass', 700, 0.7, out, 0.004);
        this.crackle(env, t + 0.15, 0.6, 9, 0.09, 3500, out);
        return this.bubbles(env, t + 0.3, 0.5, 3, 0.05, 80, 150, out);
      case 'bind':
        // the cooling lava closing round the feet: a heavy glop, the hiss of steam, and the crack of it setting
        this.squelch(env, t, 0.16, 75, out);
        s.burst(t, 0.7, 0.07, 'highpass', 4500, 0.7, out, 0.08);
        s.ping(t + 0.45, 700, 0.12, 0.08, out);
        s.burst(t + 0.45, 0.02, 0.15, 'highpass', 2500, 0.8, out);
        return this.thud(env, t + 0.45, 0.12, 120, out);

      // --- the shadow ---
      case 'split':
        // one note bending into three, a breath of dark air, and its laugh
        for (const f of [250, 330, 440]) s.tone(t, 330, f, 0.6, 0.9, 0.05, 'sine', out);
        this.whoosh(env, t, 0.5, 0.08, 2500, 600, out, 2);
        return voice(0.15);
      case 'blink':
        // sucked away ("fwup"), a pop, and back somewhere else ("fwip")
        this.whoosh(env, t, 0.25, 0.24, 3000, 300, out, 1.6);
        s.tone(t + 0.24, 900, 300, 0.06, 0.08, 0.12, 'sine', out);
        return this.whoosh(env, t + 0.35, 0.25, 0.18, 300, 2800, out, 1.6);
      case 'void-warn':
        // the cross laid: two low notes beating against each other and a dark rush of air rising
        this.hum(env, t, 1.2, 0.12, 110, 98, 'triangle', 0, out);
        this.hum(env, t, 1.2, 0.1, 116, 104, 'triangle', 0, out);
        this.whoosh(env, t, 1.0, 0.06, 400, 2200, out, 3);
        return voice(0.1);
      case 'void':
        // the darkness striking: a slash of air falling, a deep thump, a falling zap
        this.whoosh(env, t, 0.3, 0.22, 3500, 200, out, 2.5);
        s.tone(t, 90, 35, 0.3, 0.45, 0.2, 'sine', out);
        return s.tone(t, 1400, 180, 0.3, 0.35, 0.05, 'triangle', out);
      case 'crumble-warn':
        // cracks running through the floor: sharp ticks and a creak
        this.crackle(env, t, 0.5, 6, 0.12, 2200, out);
        s.tone(t, 180, 140, 0.4, 0.45, 0.025, 'sawtooth', out);
        return this.thud(env, t, 0.08, 150, out);
      case 'crumble': {
        // the floor falling away into the void: a crash, a long fall, bits of it rattling away into the deep
        s.burst(t, 0.5, 0.2, 'lowpass', 500, 0.8, out, 0.01);
        this.thud(env, t, 0.2, 90, out);
        this.whoosh(env, t + 0.1, 1.0, 0.12, 1800, 90, out, 1.2);
        for (let i = 0; i < 4; i++) s.ping(t + 0.25 + i * 0.18, 900 - i * 130, 0.12, 0.05 * (1 - i * 0.2), out);
        return;
      }

      // --- the serpent ---
      case 'jet-warn':
        // drawing water in: a hum rising, bubbling, a breath in
        this.hum(env, t, 0.85, 0.09, 200, 460, 'triangle', 9, out);
        this.bubbles(env, t, 0.7, 6, 0.06, 250, 600, out);
        return this.whoosh(env, t, 0.6, 0.06, 2500, 800, out, 1);
      case 'fence-warn':
        // two of them, either side, and its roar
        this.hum(env, t, 0.85, 0.08, 200, 460, 'triangle', 9, out);
        this.hum(env, t + 0.15, 0.85, 0.07, 260, 600, 'triangle', 9, out);
        this.bubbles(env, t, 0.8, 8, 0.06, 250, 700, out);
        return voice(0.3);
      case 'jet':
        // water under pressure: a hard spray, the slap of it landing, bubbles after
        s.burst(t, 0.55, 0.24, 'bandpass', 2400, 0.6, out, 0.015);
        this.whoosh(env, t, 0.45, 0.16, 1200, 4000, out, 0.9);
        this.thud(env, t + 0.05, 0.16, 110, out);
        return this.bubbles(env, t + 0.3, 0.3, 3, 0.04, 400, 900, out);
      case 'wave-warn':
        // the sea swelling, louder and louder, and its roar
        this.rumble(env, t, 1.3, 0.22, 900, out, 0.85);
        return voice(0.05);
      case 'wave':
        // a wave crashing over the floor
        s.burst(t, 1.1, 0.3, 'bandpass', 900, 0.5, out, 0.02);
        s.burst(t, 0.9, 0.12, 'highpass', 3000, 0.7, out, 0.05);
        this.thud(env, t, 0.22, 70, out);
        return this.bubbles(env, t + 0.5, 0.6, 5, 0.04, 300, 800, out);
      case 'tide-warn':
        // "gogogo": a deep, shaking rumble, and water stirring under it
        this.rumble(env, t, 1.8, 0.8, 160, out, 0.3, 9);
        this.rumble(env, t, 1.8, 0.25, 420, out, 0.3, 9);
        return this.rumble(env, t + 0.2, 1.6, 0.18, 900, out, 0.5);
      case 'tide':
        // the water surging up over the floor
        this.whoosh(env, t, 1.1, 0.4, 250, 1400, out, 0.7);
        this.bubbles(env, t, 1.0, 10, 0.08, 200, 700, out);
        return this.rumble(env, t, 1.0, 0.3, 300, out, 0.4);
      case 'ebb': {
        // draining away: a rush sinking, a gurgle going down, a last glug
        this.whoosh(env, t, 1.2, 0.3, 1400, 220, out, 0.8);
        for (let i = 0; i < 6; i++) {
          const f = 620 - i * 70;
          s.tone(t + i * 0.14, f, f * 1.5, 0.04, 0.08, 0.09, 'sine', out);
        }
        return s.tone(t + 0.9, 300, 150, 0.12, 0.2, 0.1, 'sine', out);
      }
      case 'spill':
        // water spreading over the floor: a soft splash and a few drips
        s.burst(t, 0.12, 0.1, 'bandpass', 1600, 0.9, out, 0.01);
        for (const d of [0, 0.13, 0.31]) s.tone(t + d + rand(0, 0.04), 1100, 2000, 0.025, 0.06, 0.06, 'sine', out);
        return;
      case 'drain':
        // a puddle drying up: a faint fizz and a drip falling
        s.burst(t, 0.25, 0.04, 'highpass', 5000, 0.7, out, 0.03);
        return s.tone(t, 1400, 700, 0.05, 0.1, 0.05, 'sine', out);
      case 'dive':
        // a great splash, bubbles, and its hiss
        s.burst(t, 0.6, 0.26, 'bandpass', 1100, 0.6, out, 0.008);
        this.thud(env, t, 0.2, 80, out);
        this.bubbles(env, t + 0.15, 0.7, 8, 0.05, 200, 600, out);
        return voice(0.1, 0.9);

      // --- the bird ---
      case 'bolt-warn': {
        // static gathering on the hero: ticks coming faster and faster over a faint rising buzz
        for (let i = 0; i < 10; i++) s.burst(t + 0.7 * Math.sqrt(i / 10), 0.01, 0.08 + i * 0.015, 'highpass', rand(3000, 6000), 0.8, out, 0.001);
        this.buzz(env, t, 0.7, 0.035, 80, 160, 25, out);
        return s.ping(t + 0.7, 4000, 0.08, 0.06, out);
      }
      case 'bolt':
        // the crack of the bolt and a short roll of thunder
        s.burst(t, 0.07, 0.32, 'highpass', 1500, 0.7, out, 0.001);
        for (let i = 0; i < 3; i++) s.burst(t + rand(0, 0.2), 0.04, 0.12, 'bandpass', rand(1200, 3600), 1.2, out);
        this.rumble(env, t + 0.03, 1.4, 0.22, 280, out, 0.12, 7);
        return this.thud(env, t, 0.2, 60, out);
      case 'charged':
        // lightning running all over it: a buzz rising, sparks, and its screech
        this.buzz(env, t, 1.0, 0.1, 70, 140, 50, out, 1200);
        this.crackle(env, t, 1.0, 10, 0.07, 4000, out);
        s.ping(t, 3200, 0.2, 0.05, out);
        return voice(0.1);
      case 'draw-warn':
        // calling the storm down on itself: its screech, a buzz climbing, sparks and a low roll
        this.buzz(env, t, 1.1, 0.08, 60, 180, 30, out);
        this.crackle(env, t + 0.3, 0.8, 8, 0.06, 4500, out);
        this.rumble(env, t, 1.2, 0.12, 250, out, 0.6);
        return voice(0);
      case 'numb-warn':
        // the numbing cloud gathering: a slow, low, pulsing buzz ("buuun") with sparks in it
        this.buzz(env, t, 1.3, 0.09, 95, 90, 13, out, 700);
        this.crackle(env, t, 1.2, 6, 0.05, 5000, out);
        return voice(0.2, 0.8);
      case 'numb':
        // caught in it: a zap and a long numbing "biri-biri-biri"
        s.burst(t, 0.04, 0.22, 'highpass', 2500, 0.7, out, 0.001);
        this.buzz(env, t, 0.9, 0.14, 130, 85, 34, out, 1500);
        return s.ping(t, 2800, 0.1, 0.06, out);
      case 'thunder-warn':
        // its screech, and the air round it humming louder and louder with sparks
        this.rumble(env, t, 1.4, 0.24, 200, out, 0.7, 11);
        this.crackle(env, t + 0.5, 0.8, 8, 0.07, 3000, out);
        return voice(0);
      case 'swoop-warn':
        // its screech, two beats of its wings, and the wings folding
        this.whoosh(env, t, 0.18, 0.18, 300, 1100, out, 0.8);
        this.whoosh(env, t + 0.22, 0.18, 0.16, 300, 1000, out, 0.8);
        this.whoosh(env, t + 0.45, 0.25, 0.08, 1800, 4000, out, 1.5);
        return voice(0.05);
      case 'swoop':
        // the dive: a rush of air falling in pitch as it passes, the buffet of its wings
        this.whoosh(env, t, 0.55, 0.45, 4000, 500, out, 1.2);
        this.whoosh(env, t, 0.4, 0.22, 250, 700, out, 0.8);
        return this.thud(env, t + 0.4, 0.18, 100, out);

      // --- the king ---
      case 'blade-warn':
        // the great sword drawn back: steel scraping, its ring ("shakiin"), and a low note under it
        this.whoosh(env, t, 0.55, 0.1, 2500, 6500, out, 7);
        s.ping(t + 0.5, 2100, 0.9, 0.09, out);
        s.ping(t + 0.5, 3150, 0.7, 0.05, out);
        return s.tone(t, 82, 80, 1.0, 1.1, 0.08, 'sine', out);
      case 'blade':
        // the cut: a huge swing, the blow, the clang of the blade on stone
        this.whoosh(env, t, 0.3, 0.32, 300, 2600, out, 0.8);
        this.thud(env, t + 0.18, 0.24, 80, out);
        s.ping(t + 0.18, 1350, 0.4, 0.09, out);
        return s.burst(t + 0.18, 0.06, 0.15, 'highpass', 3000, 0.8, out);
      case 'judge-warn':
        // judgment called down: the toll of a great bell, a choir swelling, and his roar
        this.toll(env, t, env.key(0, -1), 3, 0.14, out);
        [0, 2, 4].forEach((d) => this.noteIn(env, 'choir', d, 1, t + 0.2, 2.2, 0.05, out));
        return voice(0.6);
      case 'judge':
        // the light striking: a deep blast, a bright chord, a shimmer of light
        s.tone(t, 140, 30, 0.7, 1.0, 0.28, 'sine', out);
        s.burst(t, 0.8, 0.18, 'lowpass', 1200, 0.7, out, 0.005);
        this.whoosh(env, t, 0.8, 0.12, 7000, 1500, out, 1.2);
        [0, 4].forEach((d) => this.noteIn(env, 'brass', d, 0, t, 1.0, 0.05, out));
        return this.noteIn(env, 'bell', 7, 1, t + 0.05, 1.2, 0.05, out);
      case 'seal':
        // a seal breaking: a cracked bell tolling, and glass shattering
        this.toll(env, t, env.key(4, -1), 2.2, 0.12, out, 1);
        for (let i = 0; i < 8; i++) s.ping(t + rand(0, 0.25), rand(2500, 6000), 0.15, 0.04, out);
        return s.burst(t, 0.1, 0.12, 'highpass', 4000, 0.8, out);
      case 'shield':
        // the seals turning a blow aside: a glassy shimmer
        s.ping(t, 2400, 0.3, 0.06, out);
        this.noteIn(env, 'glass', 4, 2, t, 0.4, 0.04, out);
        return this.whoosh(env, t, 0.2, 0.04, 5000, 2500, out, 3);

      // --- the arenas' bad ground (and the omens of it) ---
      case 'scorch-spread':
        // rock scorching: faint crackling and sizzling over a low rumble
        this.crackle(env, t, 0.7, 8, 0.07, 3000, out);
        s.burst(t, 0.6, 0.05, 'highpass', 4500, 0.7, out, 0.1);
        return s.tone(t, 90, 70, 0.6, 0.7, 0.08, 'sine', out);
      case 'scorch':
        // feet on it: "juu!", a sizzle and crackles
        s.burst(t, 0.45, 0.16, 'highpass', 3200, 0.7, out, 0.005);
        s.burst(t, 0.3, 0.06, 'bandpass', 6500, 2, out, 0.005);
        return this.crackle(env, t + 0.05, 0.4, 4, 0.08, 3000, out);
      case 'mire-spread':
        // shadow pooling: slow, dark bubbles
        this.bubbles(env, t, 0.8, 4, 0.1, 100, 200, out);
        return s.tone(t, 160, 100, 0.5, 0.6, 0.06, 'sine', out);
      case 'mire':
        // stepping in: a sucking squelch ("zubu"), and the drag of it
        this.squelch(env, t, 0.14, 85, out);
        s.tone(t, 260, 70, 0.3, 0.35, 0.1, 'sine', out);
        s.burst(t, 0.25, 0.1, 'lowpass', 400, 0.8, out, 0.02);
        return s.tone(t + 0.15, 300, 120, 0.6, 0.65, 0.03, 'triangle', out);
      case 'charge-spread':
        // the ground charging: faint sparks and a hum
        this.crackle(env, t, 0.5, 7, 0.09, 4000, out);
        return this.buzz(env, t, 0.5, 0.08, 120, 120, 60, out);
      case 'charge':
        // a shock: a zap and a short buzz
        s.burst(t, 0.03, 0.2, 'highpass', 3000, 0.7, out, 0.001);
        this.buzz(env, t, 0.3, 0.12, 160, 120, 45, out, 1800);
        return s.ping(t, 3300, 0.12, 0.05, out);
      case 'curse-spread': {
        // a curse seal: a faint whisper and two glass notes rubbing
        this.whisperAt(env, t, 0.3, out);
        const k = env.key(0, 1);
        s.tone(t, k, k, 1, 1, 0.025, 'sine', out);
        return s.tone(t, k * 1.06, k * 1.06, 1, 1, 0.025, 'sine', out);
      }
      case 'curse': {
        // caught by one: a whisper close by and a chime sinking out of tune
        this.whisperAt(env, t, 0.7, out);
        const k = env.key(0, 1);
        s.tone(t, k, k * 0.7, 0.8, 1, 0.04, 'sine', out);
        s.tone(t, k * 1.059, k * 0.75, 0.8, 1, 0.04, 'sine', out);
        return s.tone(t, env.key(0, -1), env.key(0, -1) * 0.9, 0.8, 0.9, 0.06, 'sine', out);
      }
    }
  }

  // Low noise rolling (a quake, the tide, thunder): it swells in over `rise` of it, fluttering `flutter` times a second.
  private rumble(env: SfxEnv, t: number, dur: number, vol: number, freq: number, dest: AudioNode, rise = 0.25, flutter = 0): void {
    const ctx = env.ctx;
    const src = ctx.createBufferSource();
    src.buffer = env.noise;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = freq;
    lp.Q.value = 0.7;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + dur * rise);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(lp).connect(g);
    const stop = t + dur + 0.05;
    if (flutter) {
      const f = ctx.createGain();
      f.gain.value = 0.6;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = flutter;
      const depth = ctx.createGain();
      depth.gain.value = 0.4;
      lfo.connect(depth).connect(f.gain);
      g.connect(f).connect(dest);
      lfo.start(t);
      lfo.stop(stop);
    } else g.connect(dest);
    src.start(t, Math.random() * 0.5);
    src.stop(stop);
  }

  // An electric buzz: a sawtooth gliding from f0 to f1, chopped `chop` times a second, through a band round `band`.
  private buzz(env: SfxEnv, t: number, dur: number, vol: number, f0: number, f1: number, chop: number, dest: AudioNode, band = 1400): void {
    const ctx = env.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = band;
    bp.Q.value = 0.9;
    const am = ctx.createGain();
    am.gain.value = 0.5;
    const lfo = ctx.createOscillator();
    lfo.type = 'square';
    lfo.frequency.value = chop;
    const depth = ctx.createGain();
    depth.gain.value = 0.5;
    lfo.connect(depth).connect(am.gain);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.03, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    // (the band lets through a small part of the sawtooth: made up for)
    const boost = ctx.createGain();
    boost.gain.value = 2.5;
    osc.connect(bp).connect(am).connect(g).connect(boost).connect(dest);
    osc.start(t);
    lfo.start(t);
    osc.stop(t + dur + 0.03);
    lfo.stop(t + dur + 0.03);
  }

  // A pitched hum gliding from f0 to f1 and swelling (a warning growing), with a vibrato of `vib` a second.
  private hum(env: SfxEnv, t: number, dur: number, vol: number, f0: number, f1: number, type: OscillatorType, vib: number, dest: AudioNode): void {
    const ctx = env.ctx;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.8);
    const stop = t + dur + 0.03;
    if (vib) {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = vib;
      const depth = ctx.createGain();
      depth.gain.value = f0 * 0.025;
      lfo.connect(depth).connect(osc.frequency);
      lfo.start(t);
      lfo.stop(stop);
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(dest);
    osc.start(t);
    osc.stop(stop);
  }

  // `n` bubbles over `dur`, each a quick upward blip between lo and hi.
  private bubbles(env: SfxEnv, t: number, dur: number, n: number, vol: number, lo: number, hi: number, dest: AudioNode): void {
    for (let i = 0; i < n; i++) {
      const f = rand(lo, hi);
      env.synth.tone(t + rand(0, dur), f, f * 1.8, 0.04, 0.07, vol * rand(0.6, 1), 'sine', dest);
    }
  }

  // `n` tiny ticks over `dur`: sparks, embers, cracks.
  private crackle(env: SfxEnv, t: number, dur: number, n: number, vol: number, freq: number, dest: AudioNode): void {
    for (let i = 0; i < n; i++) env.synth.burst(t + rand(0, dur), 0.01, vol * rand(0.5, 1), 'highpass', freq * rand(0.8, 1.3), 0.8, dest, 0.001);
  }

  // A great bell tolling at `f`: its hum an octave down, its partials, the strike; `crack` puts them out of true.
  private toll(env: SfxEnv, t: number, f: number, dur: number, vol: number, dest: AudioNode, crack = 0): void {
    const ctx = env.ctx;
    const partials: Array<[number, number]> = [[0.5, 0.6], [1, 1], [1.19, 0.5], [1.5, 0.35], [2, 0.45], [2.52, 0.25], [3.01, 0.2]];
    for (const [ratio, amp] of partials) {
      const osc = ctx.createOscillator();
      osc.frequency.value = f * ratio * (1 + crack * rand(-0.025, 0.025));
      const g = ctx.createGain();
      const end = t + dur / Math.sqrt(ratio);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * amp, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, end);
      osc.connect(g).connect(dest);
      osc.start(t);
      osc.stop(end + 0.03);
    }
    env.synth.burst(t, 0.03, vol * 0.5, 'bandpass', f * 4, 1, dest);
  }

  // A whisper (Cries.whisper), one of a few takes made the first time.
  private whisperAt(env: SfxEnv, t: number, vol: number, dest: AudioNode): void {
    const rate = env.ctx.sampleRate;
    if (this.whispers.length < 3) {
      const seed = this.whispers.length * 7919 + 11;
      const x = renderCry(whisper(seed), rate, seed);
      const buffer = env.ctx.createBuffer(1, x.length, rate);
      buffer.copyToChannel(x, 0);
      this.whispers.push(buffer);
    }
    const src = env.ctx.createBufferSource();
    src.buffer = this.whispers[Math.floor(Math.random() * this.whispers.length)];
    src.playbackRate.value = rand(0.92, 1.05);
    const g = env.ctx.createGain();
    g.gain.value = vol * 0.5;
    src.connect(g).connect(dest);
    src.start(t);
  }
}
