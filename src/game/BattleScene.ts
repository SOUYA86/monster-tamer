import { Battle, type Action, type Battler, type Hit, type Opening, type Outcome, type Step } from './Battle';
import { ITEMS, ITEM_ORDER } from './items';
import { SKILLS, sizeOf, type Area, type Family, type Species } from './data';
import { isBigBout } from './Arena';
import { boonAt } from './Outing';
import { type MonsterData, TACTIC_NAME, type Tactic, gainExp, healFull, maxLevel, skillsOf, speciesOf } from './Monster';
import { type Look, battleSprite, newBattle, SPRITE_H, SPRITE_W, bulk, extent, getSprite, plainWidth, warm, warmBattle } from '../engine/Sprite';
import { view } from '../engine/View';
import { BATTLE_PIC, MARGIN, paintedOf, placeOf } from '../engine/Voxel';
import { hideMessage, menu, say, type MenuItem } from './Ui';
import { kindOf, music, play as playSound, prepareCries, sfx } from './Sfx';

// How big a wild monster of each rank looks (in painted pixels of its plain sprite), to even out the models' sizes:
// a rare one stands bigger than a common one, whatever size its model was made at.
const BULK_BY_RANK = [0, 520, 600, 700, 860, 1100];
function sizeFix(sp: { model: string; rank: number }): number {
  const a = bulk(sp.model);
  if (!a) return 1;
  return Math.max(0.72, Math.min(1.3, Math.pow(BULK_BY_RANK[Math.max(1, Math.min(5, sp.rank))] / a, 0.4)));
}

// A 大 or 特大 against you takes up the width of its places. A long one is seen from its side, one that is best known by
// its face half turned; the rest are broad enough (or spread their wings) seen from the front. By species (a variant stands as its original does).
const SIDEWAYS = new Set(['kirinbo', 'ushimoo', 'zoumaru', 'kabadon', 'yoroisai', 'manmon', 'tenrou', 'washijishi', 'sayamame', 'arinohaha', 'uparupa', 'azarashin', 'manbou',
  'shiirakan', 'ookujira', 'kimera', 'mitsunoryu', 'stegoryu', 'yoroiryu', 'kameryu', 'hokakeryu', 'umitokage', 'hyouryu', 'honeryu', 'haryuu', 'moriryu',
  'kodairyu', 'tirano', 'kazanryu', 'hoshiryu']);
const HALF_TURNED = new Set(['oomukade', 'taiyou', 'umihebi', 'shachiou', 'kubinagaryu', 'mitsukubi', 'yuureisen', 'sufin', 'ryuunoko']);
// How wide a 大 and a 特大 should be (two and three places of 220), between which lines the wild ones must fit (the window
// above and the one below), and how many times as broad as it is a big one may be drawn to get there, by the way it stands.
const BIG_WIDTH = [0, 0, 430, 650];
const ON_THREAD = new Set(['bagworm', 'windchime', 'teruteru']);
const MOST_PIXELS = 420000;
const CEILING = 170;
const SILL = 392;
const FLOOR = [0, 0, 380, 387];
const BROADEST = { side: 1.6, half: 1.5, front: 1.45 };
const sizeNo = (b: Battler): number => sizeOf(speciesOf(b.data));

const EL_COLOR: Record<string, string> = { fire: '#ff7030', ice: '#a0e0ff', bolt: '#fff060', wind: '#90f0b8', earth: '#c89858', dark: '#9050d8', heal: '#fff0c0' };

// A battle on screen: the wild monsters in front, your own seen from behind at the bottom,
// a status window at the top and the messages below. Drives the Battle rules turn by turn.

interface Floater {
  x: number;
  y: number;
  text: string;
  color: string;
  born: number;
}
// Short-lived drawings: a lightning bolt, a pillar of light, a slash, a shield ring.
interface Effect {
  kind: 'bolt' | 'pillar' | 'slash' | 'ring' | 'shards' | 'toss';
  x: number;
  y: number;
  born: number;
  life: number;
  color: string;
  seed: number;
}

// The bag as the battle sees it.
export interface Bag {
  items: Record<string, number>;
  take: (id: string) => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  born: number;
  life: number;
  size: number;
  g?: number; // gravity (default: only for particles that start moving down)
}

// How a wild monster comes on at the start of a battle, by its kind -- and by its shape where that says more.
type Entry = 'fly' | 'sprout' | 'burrow' | 'fade' | 'splash' | 'ooze' | 'dash' | 'thread' | 'thud' | 'smoke' | 'roar';
const ENTRY_FAMILY: Record<Family, Entry> = {
  slime: 'ooze', beast: 'dash', flyer: 'fly', plant: 'sprout', bug: 'burrow',
  water: 'splash', spirit: 'fade', material: 'thud', fiend: 'smoke', dragon: 'roar',
};
const ENTRY_MODEL: Record<string, Entry> = {
  // things with wings (or that float) come down from the sky
  bee: 'fly', dragonfly: 'fly', mosquito: 'fly', firefly: 'fly', cicada: 'fly', ladybug: 'fly', jewelbeetle: 'fly', hercules: 'fly', stagbeetle: 'fly',
  wyvern: 'fly', skydragon: 'fly', ptera: 'fly', featherserpent: 'fly', stardragon: 'fly', moondragon: 'fly', kingdragon: 'fly',
  kite: 'fly', crane: 'fly', umbrella: 'fly', cloud: 'fly', balloon: 'fly', bubble: 'fly', harpy: 'fly', gargoyle: 'fly', imp: 'fly',
  // birds that cannot fly run in
  ostrich: 'dash', penguin: 'dash', kiwi: 'dash', dodo: 'dash', chick: 'dash', rooster: 'dash',
  // these hang down on a thread
  spider: 'thread', caterpillar: 'thread', bagworm: 'thread', silkworm: 'thread', chrysalis: 'thread',
  // these dig up out of the ground
  mole: 'burrow', sandworm: 'burrow', earthshaper: 'burrow', mandrake: 'sprout',
  // these come up out of water
  kappa: 'splash', swamp: 'ooze', wave: 'splash',
};
const ENTRY_TIME: Record<Entry, number> = { fly: 420, sprout: 650, burrow: 620, fade: 850, splash: 620, ooze: 620, dash: 560, thread: 780, thud: 460, smoke: 700, roar: 850 };
function entryOf(sp: Species): Entry {
  return ENTRY_MODEL[sp.model] ?? ENTRY_FAMILY[sp.family] ?? 'fly';
}
const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

export class BattleScene {
  readonly battle: Battle;
  private readonly area: Area | null;
  private shownHp = new Map<Battler, number>();
  private gone = new Set<Battler>(); // knocked out and faded
  private koAt = new Map<Battler, number>();
  private attackAt = new Map<Battler, number>();
  private hurtAt = new Map<Battler, number>();
  private floaters: Floater[] = [];
  private effects: Effect[] = [];
  private shakeAt = -1e9;
  private shakeMag = 0;
  private cheerAt = -1e9;
  // The scout's three hearts over the wild one: how many are filled (and when each was), when one broke, and the wild
  // one's own motions -- a throb at each heartbeat, a shake of its head, hops for joy.
  private heart: { target: Battler; filledAt: number[]; brokeAt: number; beatAt: number; tremble: boolean } | null = null;
  private refuseAt = new Map<Battler, number>();
  private joyAt = new Map<Battler, number>();
  private reviveAt = new Map<Battler, number>();
  private riseAt = new Map<Battler, number>(); // a beaten boss getting up again, to come along
  private defendAt = new Map<Battler, number>();
  private readonly bag: Bag | null;
  private particles: Particle[] = [];
  private flashColor = '';
  private flashAt = -1e9;
  private highlight: Battler | null = null;
  private status: HTMLDivElement;
  private startTime = performance.now();
  private entered = new Set<string>(); // the one-time effects of each wild one's entrance already played

  sand?: { left: number; turn: number }; // a key's room: the sand there was, and what a turn takes

  constructor(party: MonsterData[], foes: MonsterData[], area: Area | null, boss: boolean, bag: Bag | null = null, spar = false, floor = 1, private readonly bout = 0) {
    newBattle();
    this.battle = new Battle(party, foes, boss, spar);
    if (area) this.battle.boon = boonAt(area, floor);
    this.area = area;
    this.bag = bag;
    for (const b of [...this.battle.allies, ...this.battle.enemies]) {
      this.shownHp.set(b, b.data.hp);
      if (b.data.hp <= 0) this.gone.add(b);
      const sp = speciesOf(b.data);
      // (an ally is seen in its box, from the front)
      if (b.side === 'ally') warm(sp.model, sp.color, { dx: 0, dy: 1 }, sp.tints, sp.variant);
      else warmBattle(this.look(b));
    }
    prepareCries([...this.battle.allies, ...this.battle.enemies].map((b) => speciesOf(b.data).model));
    music(bout ? 'arena' : boss && area ? `boss:${area.id}` : 'battle');
    this.status = document.createElement('div');
    this.status.className = 'win battle-status';
    document.getElementById('ui')!.appendChild(this.status);
    this.paintStatus();
  }

  private kind(b: Battler): string {
    return kindOf(speciesOf(b.data).model);
  }

  close(): void {
    this.status.remove();
    hideMessage();
  }

  // --- layout ---------------------------------------------------------------------------

  // Which way a wild one stands: toward you, or, a long and big one, sideways: looking to the
  // right, as the window of commands lies on the left.
  private stance(b: Battler): { dx: number; dy: number } {
    const { id, parent } = speciesOf(b.data);
    const kind = parent ?? id;
    if (sizeNo(b) < 2 || !(SIDEWAYS.has(kind) || HALF_TURNED.has(kind))) return { dx: 0, dy: 1 };
    return { dx: 1, dy: SIDEWAYS.has(kind) ? 0 : 1 };
  }

  // How large a big one is drawn (0: as a plain one), and how many times as broad.
  private build(b: Battler): { scale: number; broad: number } {
    const z = sizeNo(b);
    if (z < 2) return { scale: 0, broad: 1 };
    const at = this.stance(b);
    const { w, h, low } = extent(speciesOf(b.data).model, at);
    // (one that hovers must not rise into the window above)
    const scale = Math.min(9, (FLOOR[z] - CEILING) / (h + Math.max(0, -low)), BIG_WIDTH[z] / w);
    const most = BROADEST[at.dy === 0 ? 'side' : at.dx ? 'half' : 'front'];
    return { scale, broad: Math.round(Math.max(1, Math.min(most, BIG_WIDTH[z] / (w * scale))) * 20) / 20 };
  }

  // How a wild one is drawn: with as many pixels as the screen has for it (the largest a little fewer, for the memory's sake).
  private look(b: Battler): Look {
    const sp = speciesOf(b.data);
    const { scale, broad } = this.build(b);
    const { w, h } = extent(sp.model, this.stance(b));
    const zoom = Math.max(1.3, Math.min((scale || this.plainScale(b)) * view.sharp, Math.sqrt(MOST_PIXELS / (w * broad * h))));
    return { name: sp.model, color: sp.color, facing: this.stance(b), tints: sp.tints, fx: sp.variant, broad, zoom: Math.round(zoom * 100) / 100 };
  }
  private plainScale(b: Battler): number {
    const sp = speciesOf(b.data);
    const { h, low } = extent(sp.model, this.stance(b));
    return Math.min((this.battle.boss && b.index === 0 ? 3.2 : 2.2) * sizeFix(sp), (342 - CEILING) / (h - low));
  }

  private enemyX(b: Battler, W: number): number {
    const n = this.battle.enemies.length;
    const z = sizeNo(b);
    const lead = this.battle.boss && b.index === 0;
    // Side by side, each with room for its size.
    const places = this.battle.enemies.reduce((k, e) => k + sizeNo(e), 0);
    const spread = Math.min(220, (W - 160) / Math.max(1, places - 1));
    const before = this.battle.enemies.slice(0, b.index).reduce((k, e) => k + sizeNo(e), 0);
    if (this.battle.boss && n === 2 && places > 2) return W / 2 + (lead ? 75 : -265);
    if (this.battle.boss && n > 1) return b.index === 0 ? W / 2 : W / 2 + (b.index === 1 ? -1 : 1) * 230;
    return W / 2 + (before + (z - 1) / 2 - (places - 1) / 2) * spread;
  }

  private enemyPos(b: Battler, W: number): { x: number; y: number; scale: number } {
    const sp = speciesOf(b.data);
    const z = sizeOf(sp);
    const scale = z > 1 ? this.build(b).scale : this.plainScale(b);
    // (a big one's nearest part is at the line over the window below)
    const y = z > 1 ? FLOOR[z] - Math.max(0, extent(sp.model, this.stance(b)).low) * scale : 342;
    return { x: this.enemyX(b, W), y, scale };
  }

  private allyPos(b: Battler, W: number, H: number): { x: number; y: number; scale: number } {
    const n = this.battle.allies.length;
    return { x: W / 2 + (b.index - (n - 1) / 2) * 210, y: H - 95, scale: 2.1 };
  }

  private posOf(b: Battler, W: number, H: number) {
    return b.side === 'enemy' ? this.enemyPos(b, W) : this.allyPos(b, W, H);
  }

  // Whether anything but the idle breathing is on the move (main.ts draws less often when not).
  lively(time: number): boolean {
    if (this.heart || this.particles.length || this.floaters.length || this.effects.length || this.koAt.size || this.riseAt.size) return true;
    if (time - this.startTime < 1900 || time - this.shakeAt < 400 || time - this.flashAt < 240 || time - this.cheerAt < 950) return true;
    for (const [m, ms] of [[this.attackAt, 460], [this.hurtAt, 430], [this.defendAt, 710], [this.refuseAt, 710], [this.joyAt, 1310], [this.reviveAt, 710]] as const) {
      for (const at of m.values()) if (time - at < ms) return true;
    }
    return false;
  }

  // --- drawing ------------------------------------------------------------------------------

  draw(ctx: CanvasRenderingContext2D, time: number): void {
    const W = ctx.canvas.width / view.k;
    const H = ctx.canvas.height / view.k;
    const [top, bottom] = this.area?.sky ?? (this.bout ? ['#5a9ad8', '#cfe4f0'] : ['#202840', '#606a90']);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, top);
    g.addColorStop(0.52, bottom);
    g.addColorStop(0.53, this.area?.ground ?? (this.bout ? '#c8a870' : '#4a6a40'));
    g.addColorStop(1, '#202018');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    if (this.bout) ctx.drawImage(stands(W, H), 0, Math.sin(time / 300) > 0.6 ? -1 : 0);
    ctx.save();
    const sk = 1 - (time - this.shakeAt) / 380;
    if (sk > 0) ctx.translate((Math.random() - 0.5) * this.shakeMag * sk * 2, (Math.random() - 0.5) * this.shakeMag * sk);
    // A ring of ground where the wild monsters stand.
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(W / 2, 335, Math.min(W * 0.42, 400), 40, 0, 0, Math.PI * 2);
    ctx.fill();

    for (const b of this.battle.enemies) this.drawBattler(ctx, b, time, W, H);
    for (const b of this.battle.allies) this.drawPortrait(b, time);
    this.drawEffects(ctx, time);
    this.drawHearts(ctx, time);

    // particles
    this.particles = this.particles.filter((p) => time - p.born < p.life);
    for (const p of this.particles) {
      const age = (time - p.born) / 1000;
      ctx.globalAlpha = 1 - (time - p.born) / p.life;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x + p.vx * age, p.y + p.vy * age + (p.g ?? (p.vy < 0 ? 0 : 120)) * age * age, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    // floating numbers: jump up and bounce once
    this.floaters = this.floaters.filter((f) => time - f.born < 1100);
    ctx.font = 'bold 30px "DotGothic16", monospace';
    ctx.textAlign = 'center';
    for (const f of this.floaters) {
      const k = Math.max(0, (time - f.born) / 1100);
      const jump = k < 0.25 ? Math.sin((k / 0.25) * Math.PI) * 34 : k < 0.4 ? Math.sin(((k - 0.25) / 0.15) * Math.PI) * 10 : 0;
      const y = f.y - 20 - jump;
      ctx.globalAlpha = k > 0.75 ? (1 - k) * 4 : 1;
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#000';
      ctx.strokeText(f.text, f.x, y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    // screen flash
    const fa = 1 - (time - this.flashAt) / 220;
    if (fa > 0) {
      ctx.globalAlpha = fa * 0.5;
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }
    if (this.sand) {
      const left = Math.max(0, Math.ceil(this.sand.left - this.battle.turn * this.sand.turn));
      ctx.font = '16px "DotGothic16", monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(W - 128, H * 0.36, 120, 26);
      ctx.fillStyle = left < 100 ? '#ff8060' : '#f0d890';
      ctx.fillText(`のこり砂 ${left}`, W - 16, H * 0.36 + 19);
    }
    if (this.bout) {
      ctx.font = '18px "DotGothic16", monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(W - 98, H * 0.215, 90, 28);
      ctx.fillStyle = isBigBout(this.bout) ? '#ff9a70' : '#ffe080';
      ctx.fillText(`第${this.bout}戦`, W - 16, H * 0.215 + 21);
    }
    // battle start: bars wipe open
    const intro = (time - this.startTime) / 450;
    if (intro < 1) {
      ctx.fillStyle = '#000';
      const h = (H / 2) * (1 - intro);
      ctx.fillRect(0, 0, W, h);
      ctx.fillRect(0, H - h, W, h);
    }
  }

  private drawBattler(ctx: CanvasRenderingContext2D, b: Battler, time: number, W: number, H: number): void {
    if (this.gone.has(b) && !this.koAt.has(b)) return;
    const sp = speciesOf(b.data);
    const look = this.look(b);
    const { broad } = look;
    const plain = extent(sp.model, look.facing);
    const ext = { w: plain.w * broad, h: plain.h, off: plain.off * broad, low: plain.low };
    const at = this.attackAt.get(b);
    const atkP = at !== undefined ? (time - at) / 450 : 2;
    const motion = atkP < 1 ? { kind: 'attack' as const, progress: Math.max(0, atkP) } : { kind: 'idle' as const, time: time * (b.sleep > 0 ? 0.3 : 1), phase: b.index * 0.27 + (b.side === 'ally' ? 0.5 : 0) };
    const spr = battleSprite(look, motion);
    if (!spr) return;
    const wide = plainWidth(broad), high = BATTLE_PIC.above + BATTLE_PIC.below; // (the whole picture's, in plain pixels)
    const pos = this.posOf(b, W, H);
    let { x, y, scale } = pos;
    let dx = 0;
    let dy = 0;
    let alpha = 1;
    let white = 0;
    let squash = 1;
    let tilt = 0;
    let sx = 1; // widened (or narrowed)
    let dark = 0; // drawn as a black shape (1) .. in its own colors (0)
    let clipY: number | null = null; // nothing below this line is drawn (coming up out of the ground)
    let thread = false;
    // Entering: each in its own way (see ENTRY_FAMILY).
    const entry = entryOf(sp);
    const e = (time - this.startTime - 250 - b.index * 120) / ENTRY_TIME[entry];
    if (e < 1) {
      if (e < 0) return;
      const foot = y + Math.max(6, ext.low) * scale;
      const tall = (ext.h + 12) * scale;
      this.entryFx(b, entry, e, time, x, foot, Math.max(48, ext.w + 6) * scale, tall);
      if (entry === 'fly') {
        dy -= (1 - e) * (1 - e) * 260;
        dx += Math.sin(e * Math.PI * 2) * 18 * (1 - e);
        if (e > 0.85) squash = 1 - Math.sin(((e - 0.85) / 0.15) * Math.PI) * 0.12;
      } else if (entry === 'sprout' || entry === 'burrow') {
        // grows up out of the ground, then stretches like a stem
        const r = entry === 'sprout' ? 1 - Math.pow(1 - clamp01(e / 0.8), 3) : clamp01(e / 0.75);
        clipY = foot;
        dy += (1 - r) * (tall + 6);
        if (entry === 'burrow' && e < 0.8) dx += Math.sin(time / 16) * 4;
        if (e > 0.75) {
          const k = Math.sin(((e - 0.75) / 0.25) * Math.PI);
          squash = 1 + k * (entry === 'sprout' ? 0.14 : 0.06);
          sx = 1 - k * 0.07;
        }
      } else if (entry === 'splash') {
        // leaps up out of the water and lands
        clipY = foot;
        if (e < 0.55) {
          const t = e / 0.55;
          dy += (1 - t) * (tall + 6) - Math.sin(t * Math.PI * 0.5) * 40;
        } else {
          const t = (e - 0.55) / 0.45;
          dy -= 40 * (1 - t * t);
          if (t > 0.7) squash = 1 - Math.sin(((t - 0.7) / 0.3) * Math.PI) * 0.14;
        }
      } else if (entry === 'ooze') {
        // spreads up out of a puddle, wobbling
        const v = 1 - Math.pow(2, -8 * e) * Math.cos(e * Math.PI * 3.5);
        squash = Math.max(0.05, v);
        sx = Math.max(0.75, 1 + (1 - v) * 0.9);
        alpha = clamp01(e * 6);
      } else if (entry === 'dash') {
        // runs in from the nearer edge with little hops
        const from = x < W / 2 - 1 ? -1 : x > W / 2 + 1 ? 1 : b.index % 2 ? 1 : -1;
        const r = 1 - Math.pow(1 - clamp01(e / 0.85), 2);
        dx += from * (1 - r) * (W / 2 + 120);
        dy -= Math.abs(Math.sin(e * Math.PI * 4)) * 16 * (1 - r);
        if (e > 0.85) squash = 1 - Math.sin(((e - 0.85) / 0.15) * Math.PI) * 0.1;
      } else if (entry === 'thread') {
        // lets itself down on a thread, swinging
        const r = 1 - Math.pow(1 - e, 3);
        dy -= (1 - r) * (foot + 40);
        dx += Math.sin(e * Math.PI * 3) * 14 * (1 - e);
        tilt = Math.sin(e * Math.PI * 3) * 0.12 * (1 - e);
        thread = true;
      } else if (entry === 'thud') {
        // a heavy thing: falls faster and faster and lands with a thump
        if (e < 0.55) {
          const t = e / 0.55;
          dy -= (1 - t * t) * 480;
        } else {
          const k = Math.sin(((e - 0.55) / 0.45) * Math.PI) * (1 - (e - 0.55) / 0.45);
          squash = 1 - k * 0.3;
          sx = 1 + k * 0.25;
        }
      } else if (entry === 'smoke') {
        // a puff of dark smoke, and out of it a shadow that takes on its colors
        alpha = clamp01((e - 0.2) / 0.3);
        dark = 1 - clamp01((e - 0.45) / 0.45);
        scale *= 0.9 + 0.1 * clamp01(e / 0.6);
      } else if (entry === 'roar') {
        // a shadow rears up, roars (the ground shakes) and shows its colors
        alpha = clamp01(e / 0.25);
        scale *= 0.7 + 0.3 * (1 - Math.pow(1 - clamp01(e / 0.5), 3));
        dark = 1 - clamp01((e - 0.5) / 0.4);
        if (e > 0.5 && e < 0.8) dx += Math.sin(time / 14) * 3;
      } else if (entry === 'fade') {
        // fades in, swaying, like heat over a road
        alpha = Math.pow(e, 1.4);
        sx = 1 + Math.sin(time / 55) * 0.18 * (1 - e);
        dy -= (1 - e) * 26;
      }
    }
    // Attacking: lunges toward you, growing a little.
    if (atkP >= 0 && atkP < 1) {
      const l = Math.sin(atkP * Math.PI);
      scale *= 1 + 0.12 * l;
      dy += 26 * l;
    }
    // Struck: a white flash, knocked back and shaking.
    const hurt = this.hurtAt.get(b);
    if (hurt !== undefined && time - hurt < 420 && time >= hurt) {
      const k = (time - hurt) / 420;
      dx = Math.sin((time - hurt) / 16) * 9 * (1 - k);
      dy -= 16 * Math.sin(Math.min(1, k * 2.2) * Math.PI) * (1 - k);
      if (time - hurt < 90) white = 1;
      else if (Math.floor((time - hurt) / 60) % 2 === 0) alpha = 0.55;
    }
    // Defending: a blue ring under it.
    const def = this.defendAt.get(b);
    if (def !== undefined && time - def < 700) {
      ctx.strokeStyle = `rgba(120,190,255,${1 - (time - def) / 700})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(x, y + 4, 40 * scale * 0.5 + (time - def) / 20, 14, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Knocked out: flashes, then topples and squashes flat as it melts into sparks.
    const ko = this.koAt.get(b);
    if (ko !== undefined) {
      const k = (time - ko) / 700;
      if (k >= 1) {
        this.koAt.delete(b);
        return;
      }
      if (k >= 0) {
        if (k < 0.18) white = Math.floor(k * 40) % 2 ? 1 : 0;
        else {
          const f = (k - 0.18) / 0.82;
          tilt = f * (sizeNo(b) > 1 ? 0.08 : 0.5) * (b.index % 2 ? -1 : 1);
          squash = 1 - f * 0.92;
          alpha *= 1 - f * 0.6;
        }
      }
    }
    // Getting up again: the way it went down, backwards and slower -- stirring, up on its feet, a stretch.
    const rise = this.riseAt.get(b);
    if (rise !== undefined) {
      const k = (time - rise) / RISE_TIME;
      if (k >= 1) this.riseAt.delete(b);
      else {
        const f = 1 - Math.pow(clamp01((k - 0.25) / 0.55), 2) * (3 - 2 * clamp01((k - 0.25) / 0.55));
        tilt = f * (sizeNo(b) > 1 ? 0.08 : 0.5) * (b.index % 2 ? -1 : 1);
        squash = 1 - f * 0.92;
        if (k > 0.8) squash = 1 + Math.sin(((k - 0.8) / 0.2) * Math.PI) * 0.08;
        else if (k < 0.3) dx += Math.sin(time / 20) * 4;
        alpha = clamp01(k / 0.2);
      }
    }
    // The scout: a throb at each heartbeat (and a tremble before the last), a shake of its head, hops for joy.
    if (this.heart?.target === b) {
      const bk = (time - this.heart.beatAt) / 260;
      if (bk >= 0 && bk < 1) squash *= 1 + Math.sin(bk * Math.PI) * 0.07;
      if (this.heart.tremble) dx += Math.sin(time / 22) * 2.5;
    }
    const rf = this.refuseAt.get(b);
    if (rf !== undefined && time - rf < 700 && time >= rf) dx += Math.sin((time - rf) / 45) * 14 * (1 - (time - rf) / 700);
    const jy = this.joyAt.get(b);
    if (jy !== undefined && time - jy < 1300 && time >= jy) dy -= Math.abs(Math.sin(((time - jy) / 1300) * Math.PI * 3)) * 34 * (1 - (time - jy) / 1300);
    // Whatever it does, once it is there it stays in sight: between the windows and within the screen, moved in as far as
    // it takes (and made smaller where it is too tall for that).
    const mirrored = b.side === 'enemy' && sizeNo(b) < 2 && x > W / 2 + 1;
    if (e >= 1 && ko === undefined && rise === undefined) {
      let p = paintedOf(spr);
      // (one that hangs from a thread is as high as its body: the thread may well go up behind the window)
      if (ON_THREAD.has(sp.model)) p = { ...p, y0: Math.max(p.y0, (BATTLE_PIC.above - (plain.h - 2 - plain.low)) / high) };
      const tall = (p.y1 - p.y0) * high;
      scale = Math.min(scale, (SILL - CEILING) / (tall * squash));
      const foot = y + 6 * scale + dy; // (the sole of the picture, as below)
      const pw = wide * scale * sx, ph = high * scale * squash;
      const from = foot + (BATTLE_PIC.below - 6) * scale * squash - ph;
      dy += Math.max(0, CEILING - (from + p.y0 * ph)) - Math.max(0, from + p.y1 * ph - SILL);
      const at0 = (p.x0 - 0.5) * pw - ext.off * scale * sx, at1 = (p.x1 - 0.5) * pw - ext.off * scale * sx;
      const [l, r] = mirrored ? [-at1, -at0] : [at0, at1];
      if (r - l < W - 8) dx += Math.max(0, 4 - (x + dx + l)) - Math.max(0, x + dx + r - (W - 4));
    }
    const w = wide * scale * sx;
    const h = high * scale * squash;
    const footX = x + dx;
    const footY = y + 6 * scale + dy;
    if (thread) {
      ctx.strokeStyle = 'rgba(235,235,245,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(footX, footY - ext.h * scale * 0.9);
      ctx.stroke();
    }
    // A big one's own shadow on the ground.
    if (b.side === 'enemy' && sizeNo(b) > 1 && alpha > 0.5) {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.ellipse(x + dx, y + 2, ext.w * 0.42 * scale * Math.min(1.1, sx), 4 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.save();
    if (clipY !== null) {
      ctx.beginPath();
      ctx.rect(0, 0, W, clipY);
      ctx.clip();
    }
    ctx.globalAlpha = alpha;
    // (the fine picture holds only a part of the whole)
    const part = placeOf(spr);
    ctx.imageSmoothingEnabled = part.w !== 1;
    ctx.translate(footX, footY);
    if (tilt) ctx.rotate(tilt);
    // (those on the right turn toward the middle, as those on the left do)
    if (mirrored) ctx.scale(-1, 1);
    const filters: string[] = [];
    if (white) filters.push('brightness(0) invert(1)');
    else if (dark > 0) filters.push(`brightness(${(1 - dark).toFixed(2)})`);
    if (filters.length) ctx.filter = filters.join(' ');
    ctx.drawImage(!filters.length && b.poison && b.data.hp > 0 ? sickly(spr) : spr, -w / 2 - ext.off * scale * sx + part.x * w, -h + (BATTLE_PIC.below - 6) * scale * squash + part.y * h, part.w * w, part.h * h);
    ctx.restore();
    if (this.highlight === b) {
      ctx.fillStyle = '#fff';
      const ty = footY - (ext.h + 8) * scale * squash + 18;
      const bob = Math.sin(time / 120) * 4;
      ctx.beginPath();
      ctx.moveTo(x - 10, ty - 14 + bob);
      ctx.lineTo(x + 10, ty - 14 + bob);
      ctx.lineTo(x, ty + bob);
      ctx.fill();
    }
    if (b.sleep > 0 && b.data.hp > 0) {
      ctx.fillStyle = '#e0e8ff';
      ctx.font = 'bold 22px monospace';
      for (let i = 0; i < 3; i++) {
        const p = ((time / 900 + i / 3) % 1);
        ctx.globalAlpha = 1 - p;
        ctx.fillText('z', x + ext.w * scale * 0.4 + p * 20, footY - ext.h * scale - p * 40);
      }
      ctx.globalAlpha = 1;
    }
    if (b.poison && b.data.hp > 0 && Math.random() < 0.05) {
      this.particles.push({ x: x + (Math.random() - 0.5) * w * 0.5, y: footY - h * 0.5, vx: 0, vy: -40, color: '#90e040', born: time, life: 700, size: 5 });
    }
  }

  // The dust, water, smoke and shaking that go with an entrance: some once at a set moment, some all the way through.
  private entryFx(b: Battler, entry: Entry, e: number, time: number, x: number, foot: number, w: number, tall: number): void {
    const once = (key: string, at: number): boolean => {
      const id = `${b.index}:${key}`;
      if (e < at || this.entered.has(id)) return false;
      this.entered.add(id);
      return true;
    };
    const puff = (n: number, colors: string[], o: { x?: number; y?: number; spread?: number; vx?: number; vy?: number; g?: number; size?: number; life?: number }): void => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        this.particles.push({
          x: (o.x ?? x) + (Math.random() - 0.5) * (o.spread ?? w * 0.6),
          y: (o.y ?? foot) + (Math.random() - 0.5) * 8,
          vx: Math.cos(a) * (o.vx ?? 60) * Math.random(),
          vy: (o.vy ?? -60) * (0.5 + Math.random()),
          color: colors[i % colors.length],
          born: time + Math.random() * 80,
          life: (o.life ?? 600) * (0.7 + Math.random() * 0.5),
          size: (o.size ?? 5) * (0.6 + Math.random() * 0.8),
          g: o.g,
        });
      }
    };
    const dirt = ['#8a6a40', '#a8845a', '#6a5030'];
    // A big one shakes the ground as it comes to stand there.
    if (sizeNo(b) > 1 && entry !== 'thud' && entry !== 'roar' && once('big', 0.8)) {
      this.shakeAt = time;
      this.shakeMag = sizeNo(b) > 2 ? 18 : 10;
      puff(16, dirt, { vy: -80, vx: 220, spread: w, size: 7, life: 650 });
    }
    if (entry === 'sprout') {
      if (once('dirt', 0)) puff(14, [...dirt, '#70c050'], { vy: -170, vx: 90, g: 420 });
      if (e < 0.8 && Math.random() < 0.3) puff(1, ['#70c050', '#a0e070'], { vy: -90, vx: 40, g: 200, life: 500 });
    } else if (entry === 'burrow') {
      if (once('dirt', 0)) puff(18, dirt, { vy: -200, vx: 120, g: 480, size: 6 });
      if (e < 0.75 && Math.random() < 0.5) puff(2, dirt, { vy: -140, vx: 90, g: 420 });
    } else if (entry === 'splash') {
      if (once('in', 0)) puff(22, ['#a0d8ff', '#e0f4ff', '#5aa8e8'], { vy: -260, vx: 110, g: 560 });
      if (once('land', 0.92)) puff(10, ['#a0d8ff', '#e0f4ff'], { vy: -120, vx: 120, g: 400, spread: w });
    } else if (entry === 'ooze') {
      const col = speciesOf(b.data).color;
      if (once('drops', 0.1)) puff(10, [col, '#ffffff'], { vy: -150, vx: 80, g: 450, size: 4 });
    } else if (entry === 'dash') {
      if (e < 0.85 && Math.random() < 0.45) puff(1, ['#c8b898', '#a89878'], { x: x, spread: 20, vy: -30, vx: 30, size: 6, life: 450 });
      if (once('stop', 0.85)) puff(8, ['#c8b898', '#a89878'], { vy: -40, vx: 120, size: 6, life: 450 });
    } else if (entry === 'thud') {
      if (once('land', 0.55)) {
        this.shakeAt = time;
        this.shakeMag = 12 + (sizeNo(b) - 1) * 5;
        puff(20, ['#b0a490', '#d8ccb8', '#8a8070'], { vy: -70, vx: 200, spread: w, size: 7, life: 650 });
      }
    } else if (entry === 'smoke') {
      if (once('puff', 0)) puff(34, ['#3a2a4a', '#5a3a6a', '#2a2030', '#7a5a8a'], { y: foot - tall * 0.45, spread: w * 0.8, vy: -30, vx: 110, size: 12, life: 900, g: 0 });
    } else if (entry === 'roar') {
      if (once('roar', 0.5)) {
        this.shakeAt = time;
        this.shakeMag = 16;
        puff(18, ['#ff9040', '#ffd060', '#c04020'], { y: foot - tall * 0.4, spread: w * 0.7, vy: -80, vx: 180, size: 6, life: 700, g: 0 });
      }
    } else if (entry === 'fade') {
      if (e < 0.9 && Math.random() < 0.35) puff(1, ['#e0e8ff', '#b0c0f0'], { y: foot - tall * (0.2 + Math.random() * 0.6), spread: w * 0.8, vy: -40, vx: 10, size: 5, life: 700, g: 0 });
    }
  }

  // Lightning, light, slashes, rings and falling ice, drawn over the monsters.
  private drawEffects(ctx: CanvasRenderingContext2D, time: number): void {
    this.effects = this.effects.filter((e) => time - e.born < e.life);
    for (const e of this.effects) {
      const k = (time - e.born) / e.life;
      if (k < 0) continue;
      ctx.save();
      if (e.kind === 'bolt') {
        ctx.globalAlpha = Math.floor(k * 10) % 2 ? 0.4 : 1;
        ctx.strokeStyle = e.color;
        ctx.lineWidth = 6;
        ctx.shadowColor = '#fff';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        let x = e.x + (hashf(e.seed) - 0.5) * 60;
        ctx.moveTo(x, 0);
        const steps = 7;
        for (let i = 1; i <= steps; i++) {
          x = i === steps ? e.x : e.x + (hashf(e.seed + i) - 0.5) * 70;
          ctx.lineTo(x, (e.y * i) / steps);
        }
        ctx.stroke();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#fff';
        ctx.stroke();
      } else if (e.kind === 'pillar') {
        const g = ctx.createLinearGradient(e.x - 40, 0, e.x + 40, 0);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.5, e.color);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalAlpha = Math.sin(k * Math.PI);
        ctx.fillStyle = g;
        ctx.fillRect(e.x - 40, 0, 80, e.y + 30);
      } else if (e.kind === 'slash') {
        ctx.globalAlpha = 1 - k;
        ctx.strokeStyle = e.color;
        ctx.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
          const off = (i - 1) * 14;
          const len = 90 * Math.min(1, k * 4);
          ctx.lineWidth = i === 1 ? 6 : 3;
          ctx.beginPath();
          ctx.moveTo(e.x - 45 + off, e.y - 45 - off);
          ctx.lineTo(e.x - 45 + off + len, e.y - 45 - off + len);
          ctx.stroke();
        }
      } else if (e.kind === 'toss') {
        // A wrapped sweet, spinning in an arc from the tamer to the wild one.
        const x = ctx.canvas.width / view.k / 2 + (e.x - ctx.canvas.width / view.k / 2) * k;
        const y = ctx.canvas.height / view.k + (e.y - ctx.canvas.height / view.k) * k - Math.sin(k * Math.PI) * 70;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(k * Math.PI * 4);
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#402030';
        ctx.fillStyle = '#ffe9a0';
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(s * 7, 0);
          ctx.lineTo(s * 19, -9);
          ctx.lineTo(s * 19, 9);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.fillStyle = e.color;
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else if (e.kind === 'ring') {
        ctx.globalAlpha = 1 - k;
        ctx.strokeStyle = e.color;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(e.x, e.y, 20 + k * 70, 0, Math.PI * 2);
        ctx.stroke();
      } else if (e.kind === 'shards') {
        ctx.fillStyle = e.color;
        for (let i = 0; i < 9; i++) {
          const sx = e.x + (hashf(e.seed + i * 3) - 0.5) * 120;
          const fall = Math.min(1, k * 1.6 + hashf(e.seed + i) * 0.3);
          const sy = e.y - 140 + fall * 140;
          ctx.globalAlpha = fall >= 1 ? Math.max(0, 1 - (k - 0.6) * 3) : 1;
          ctx.beginPath();
          ctx.moveTo(sx, sy + 16);
          ctx.lineTo(sx - 5, sy - 6);
          ctx.lineTo(sx + 5, sy - 6);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  // Three hearts over the scouted one: grey outlines that fill pink one heartbeat at a time, or one that cracks in two
  // and falls.
  private drawHearts(ctx: CanvasRenderingContext2D, time: number): void {
    const hs = this.heart;
    if (!hs) return;
    const c = this.center(hs.target);
    const y0 = c.y - 78;
    for (let i = 0; i < 3; i++) {
      const x = c.x + (i - 1) * 46;
      const fa = hs.filledAt[i];
      const broken = !fa && hs.brokeAt > 0 && i === hs.filledAt.length;
      if (broken) {
        const k = Math.min(1, (time - hs.brokeAt) / 700);
        ctx.globalAlpha = 1 - k * 0.8;
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(x + side * (4 + k * 10), y0 + k * k * 40);
          ctx.rotate(side * k * 0.6);
          ctx.beginPath();
          ctx.rect(side < 0 ? -20 : 0, -20, 20, 40);
          ctx.clip();
          heartPath(ctx, 0, 0, 18);
          ctx.fillStyle = '#7a6070';
          ctx.fill();
          ctx.restore();
        }
        ctx.globalAlpha = 1;
        continue;
      }
      const pop = fa ? (time - fa) / 260 : 1;
      const sz = 18 * (pop >= 0 && pop < 1 ? 1 + Math.sin(pop * Math.PI) * 0.55 : 1);
      heartPath(ctx, x, y0, sz);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#000';
      ctx.stroke();
      ctx.fillStyle = fa ? '#ff5a8c' : 'rgba(40,40,56,0.85)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = fa ? '#ffd0e0' : '#9090a8';
      ctx.stroke();
    }
  }

  private addEffect(kind: Effect['kind'], b: Battler, color: string, life: number, delay = 0): void {
    const c = this.center(b);
    this.effects.push({ kind, x: c.x, y: c.y, born: performance.now() + delay, life, color, seed: Math.floor(Math.random() * 1e6) });
  }

  private shake(mag: number): void {
    const now = performance.now();
    this.shakeMag = now - this.shakeAt < 380 ? Math.max(mag, this.shakeMag) : mag;
    this.shakeAt = now;
  }

  private center(b: Battler): { x: number; y: number } {
    const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    if (b.side === 'ally') {
      // Just under the ally's box in the status window.
      const box = this.boxes.get(b);
      const cr = canvas.getBoundingClientRect();
      if (box && cr.width) {
        const r = box.el.getBoundingClientRect();
        const k = canvas.width / view.k / cr.width;
        return { x: (r.left + r.width / 2 - cr.left) * k, y: (r.bottom - cr.top) * k + 26 };
      }
    }
    const p = this.posOf(b, canvas.width / view.k, canvas.height / view.k);
    const big = b.side === 'enemy' && sizeNo(b) > 1;
    return { x: p.x, y: p.y - (big ? extent(speciesOf(b.data).model, this.stance(b)).h / 2 : 30) * p.scale };
  }

  private boxes = new Map<Battler, { el: HTMLDivElement; info: HTMLDivElement; port: HTMLCanvasElement; spr?: HTMLCanvasElement | null; falling?: number; white?: boolean }>();

  // An ally's portrait in its status box: its idle motion, its attack, a shake when struck.
  private drawPortrait(b: Battler, time: number): void {
    const box = this.boxes.get(b);
    if (!box) return;
    const sp = speciesOf(b.data);
    const at = this.attackAt.get(b);
    const atkP = at !== undefined ? (time - at) / 450 : 2;
    const ko = this.koAt.get(b);
    const dead = b.data.hp <= 0 && this.gone.has(b);
    const falling = ko !== undefined && time >= ko ? Math.min(1, (time - ko) / 500) : dead ? 1 : 0;
    const motion = dead && falling >= 1 ? { kind: 'still' as const } : atkP >= 0 && atkP < 1 ? { kind: 'attack' as const, progress: atkP } : { kind: 'idle' as const, time: time * (b.sleep > 0 ? 0.3 : 1), phase: b.index * 0.31 };
    const spr = getSprite(sp.model, sp.color, { dx: 0, dy: 1 }, motion, sp.tints, sp.variant);
    // (painted again only when it has changed)
    const hurt = this.hurtAt.get(b);
    const hk = hurt !== undefined ? (time - hurt) / 400 : 1;
    const white = hk >= 0 && hk < 0.22 && falling === 0;
    if (box.spr !== spr || box.falling !== falling || box.white !== white) {
      Object.assign(box, { spr, falling, white });
      paintPort(box.port, spr, falling, white);
    }
    // The box: jumps when it attacks, shakes when struck, hops for joy after a win
    // (no higher than the window's own rim, or the name would be lost behind it).
    let tx = 0;
    let ty = 0;
    if (atkP >= 0 && atkP < 1) ty -= Math.sin(atkP * Math.PI) * 4;
    if (hk >= 0 && hk < 1) tx = Math.sin((time - hurt!) / 18) * 7 * (1 - hk);
    const ck = (time - this.cheerAt) / 900;
    if (ck >= 0 && ck < 1 && !dead) ty -= Math.abs(Math.sin(ck * Math.PI * 3 + b.index)) * 4 * (1 - ck);
    const rv = this.reviveAt.get(b);
    const glow = rv !== undefined && time - rv < 700 ? 1 - (time - rv) / 700 : 0;
    box.el.style.transform = tx || ty ? `translate(${tx}px, ${ty}px)` : '';
    box.el.style.boxShadow = glow ? `0 0 ${16 * glow}px rgba(140,255,160,${glow})` : '';
  }

  private burst(b: Battler, color: string, n: number, up = false): void {
    const c = this.center(b);
    const now = performance.now();
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 160;
      this.particles.push({
        x: c.x + (Math.random() - 0.5) * 50,
        y: c.y + (Math.random() - 0.5) * 50,
        vx: Math.cos(a) * sp * (up ? 0.3 : 1),
        vy: up ? -60 - Math.random() * 80 : Math.sin(a) * sp,
        color,
        born: now + Math.random() * 150,
        life: 500 + Math.random() * 400,
        size: 4 + Math.random() * 5,
      });
    }
  }

  paintStatus(): void {
    for (const b of this.battle.allies) {
      let box = this.boxes.get(b);
      if (!box) {
        const el = document.createElement('div');
        const port = document.createElement('canvas');
        // (larger than the place it takes up, so that nothing of it is cut off when it lunges: see .pt)
        port.width = SPRITE_W + 2 * MARGIN.x;
        port.height = SPRITE_H + MARGIN.top + MARGIN.bottom;
        const place = document.createElement('div');
        place.className = 'pt';
        place.append(port);
        const info = document.createElement('div');
        info.className = 'info';
        el.append(place, info);
        this.status.appendChild(el);
        box = { el, info, port };
        this.boxes.set(b, box);
      }
      const hp = this.shownHp.get(b) ?? b.data.hp;
      const low = hp <= 0 ? 'dead' : hp < b.stats.hp / 4 ? 'low' : '';
      const marks = hp <= 0 ? [] : [b.poison && '<span class="pois">毒</span>', b.sleep > 0 && '<span class="zz">眠</span>', b.paralyze > 0 && '<span class="mahi">痺</span>', b.confuse > 0 && '<span class="konran">混</span>', b.seal > 0 && '<span class="fuu">封</span>'];
      const mark = marks.filter(Boolean).join('');
      box.el.className = `st z${sizeNo(b)} ${low} ${this.highlight === b ? 'hl' : ''}`;
      box.info.innerHTML = `<div class="nm">${b.data.name}${mark}</div>
          <div class="ln"><span>HP</span><b>${hp}</b></div><div class="ln"><span>MP</span><b>${b.data.mp}</b><span>Lv</span><b>${b.data.level}</b></div>`;
    }
  }

  // --- playing out a turn ----------------------------------------------------------------

  private async play(step: Step): Promise<void> {
    const now = () => performance.now();
    const [first, ...rest] = step.text;
    void say(first, { wait: false, keep: true });
    if (step.actor && (step.fx === 'blow' || step.fx === 'magic' || step.fx === 'heal' || step.fx === 'buff' || step.fx === 'status')) {
      if (step.actor.side === 'enemy' || step.fx === 'blow') this.attackAt.set(step.actor, now());
      if (step.fx === 'blow') playSound({ type: 'attack', kind: this.kind(step.actor), style: 'melee' });
      if (step.actor.side === 'ally') this.highlight = step.actor;
      this.paintStatus();
      await wait(step.fx === 'blow' ? 200 : 300);
    }
    if (step.fx === 'magic') {
      const snd: Record<string, string> = { fire: 'fire', ice: 'ice', bolt: 'shock', wind: 'wind', earth: 'rock', dark: 'dark' };
      playSound({ type: 'wand', kind: snd[step.element ?? ''] ?? 'holy', to: { x: 0, y: 0 } });
      const col = EL_COLOR[step.element ?? ''] ?? '#fff0c0';
      this.flashColor = col;
      this.flashAt = now();
      for (const h of step.hits ?? []) {
        if (step.element === 'bolt') this.addEffect('bolt', h.target, '#fff27a', 320);
        else if (step.element === 'ice') this.addEffect('shards', h.target, '#c8f0ff', 600);
        else if (step.element === 'heal') this.addEffect('pillar', h.target, 'rgba(255,248,200,0.9)', 600);
        if (step.element === 'fire') this.burst(h.target, '#ffb030', 22, true);
        else if (step.element === 'wind') this.addEffect('slash', h.target, '#b0ffd0', 300);
        else if (step.element === 'earth') this.burst(h.target, '#a07848', 26, true);
        else if (step.element === 'dark') this.addEffect('ring', h.target, '#8040c0', 500);
        this.burst(h.target, col, 22);
      }
      if (step.skill && SKILLS[step.skill].target === 'enemies' && SKILLS[step.skill].power >= 30) this.shake(10);
      await wait(380);
    }
    const multi = !!(step.skill && SKILLS[step.skill]?.hits);
    const elColor = step.element && step.element !== 'heal' ? EL_COLOR[step.element] ?? '' : '';
    const strike = (h: Hit) => {
      if (h.miss || h.amount < 0) return;
      this.addEffect('slash', h.target, h.note?.includes('かいしん') ? '#ffe060' : elColor || '#ffffff', 260);
      if (step.element === 'bolt') this.addEffect('bolt', h.target, '#fff27a', 260);
      if (elColor) this.burst(h.target, elColor, 16, step.element === 'fire');
    };
    if (step.fx === 'blow' && !multi) for (const h of step.hits ?? []) strike(h);
    if (step.fx === 'blow' && step.skill && SKILLS[step.skill]?.signature) this.shake(6);
    if (step.fx === 'defend' && step.actor) {
      this.defendAt.set(step.actor, now());
      if (step.actor.side === 'ally') this.addEffect('ring', step.actor, '#80c0ff', 600);
      playSound({ type: 'wand', kind: 'vitality' });
    }
    if (step.fx === 'item') sfx.scout();
    if (step.fx === 'treat') {
      sfx.scout();
      for (const h of step.hits ?? []) this.addEffect('toss', h.target, step.color ?? '#ff7aa8', 560);
      await wait(560);
      sfx.sparkle();
      for (const h of step.hits ?? []) {
        this.burst(h.target, '#ff9ac0', 16, true);
        this.joyAt.set(h.target, now());
      }
    }
    if (step.revived) {
      this.gone.delete(step.revived);
      this.koAt.delete(step.revived);
      this.reviveAt.set(step.revived, now());
    }
    if (step.fx === 'heal') {
      playSound({ type: 'heal' });
      for (const h of step.hits ?? []) this.burst(h.target, '#80ffa0', 18, true);
    }
    if (step.fx === 'buff') {
      playSound({ type: 'wand', kind: 'vitality' });
      for (const h of step.hits ?? []) this.burst(h.target, '#ffe080', 14, true);
    }
    if (step.fx === 'status') {
      const sk = step.skill ? SKILLS[step.skill] : undefined;
      const kind = sk?.kind === 'debuff' ? 'weaken' : sk?.status === 'poison' ? 'poison' : sk?.status === 'paralyze' ? 'paralyze' : sk?.status === 'seal' ? 'seal' : 'confuse';
      playSound({ type: 'wand', kind, to: { x: 0, y: 0 } });
    }
    if (step.fx === 'scoutShow') await this.scoutShow(step.hits![0].target);
    if (step.fx === 'scoutBeat') await this.scoutBeats(step.hits![0].target, step.beats ?? 0);
    if (step.fx === 'scoutJoin') { this.scoutJoin(step.hits![0].target); await wait(1100); }
    if (step.fx === 'scoutFail') this.scoutFail(step.hits![0].target);
    if (step.fx === 'run') sfx.run();

    for (const h of step.hits ?? []) {
      const c = this.center(h.target);
      if (multi) {
        await wait(150);
        strike(h);
        playSound({ type: 'attack', kind: this.kind(step.actor!), style: 'melee' });
      }
      if (h.miss) {
        playSound({ type: 'miss', kind: this.kind(h.target) });
        this.floaters.push({ x: c.x, y: c.y, text: 'MISS', color: '#ddd', born: now() });
        continue;
      }
      if (h.amount > 0) {
        if (step.fx !== 'magic') playSound({ type: 'hit', kind: this.kind(h.target), amount: h.amount, crit: !!h.note?.includes('かいしん'), ratio: h.amount / h.target.stats.hp });
        this.hurtAt.set(h.target, now());
        const big = !!h.note?.includes('かいしん') || h.amount / h.target.stats.hp > 0.3;
        if (h.target.side === 'ally') { this.flashColor = '#ff2020'; this.flashAt = now(); this.shake(big ? 14 : 6); }
        else if (big) this.shake(9);
        this.floaters.push({ x: c.x, y: c.y, text: String(h.amount), color: h.target.side === 'ally' ? '#ff8080' : '#ffffff', born: now() });
        this.shownHp.set(h.target, Math.max(0, (this.shownHp.get(h.target) ?? 0) - h.amount));
      } else if (h.amount < 0) {
        this.floaters.push({ x: c.x, y: c.y, text: `+${-h.amount}`, color: '#80ff90', born: now() });
        this.shownHp.set(h.target, (this.shownHp.get(h.target) ?? 0) - h.amount);
      }
      if (h.ko) {
        this.gone.add(h.target);
        this.koAt.set(h.target, now() + 250);
        const kind = this.kind(h.target);
        const target = h.target;
        const color = speciesOf(target.data).color;
        setTimeout(() => {
          playSound({ type: 'death', kind });
          if (target.side === 'enemy') setTimeout(() => this.burst(target, color, 30, true), 150);
        }, 250);
      }
    }
    this.paintStatus();
    await say(step.text.join('\n'), { auto: 520 + rest.length * 260, keep: true });
    this.highlight = null;
    this.paintStatus();
  }

  // --- scouting ------------------------------------------------------------------------------

  // Each ally in turn jumps up in its box and flares, a note higher each time, while the wild one looks on.
  private async scoutShow(target: Battler): Promise<void> {
    const allies = this.battle.alive('ally');
    for (const [i, b] of allies.entries()) {
      this.attackAt.set(b, performance.now());
      this.highlight = b;
      this.paintStatus();
      sfx.scoutShow(i);
      this.burst(b, '#ffe080', 14, true);
      await wait(320);
    }
    this.highlight = target;
    this.addEffect('ring', target, '#ffe080', 500);
    await wait(260);
  }

  // Three heartbeats, slower and then quicker, each filling a heart -- or, where it falls short, breaking one. The
  // last is held back a moment, the wild one trembling, before it comes.
  private async scoutBeats(target: Battler, beats: number): Promise<void> {
    const hs = { target, filledAt: [] as number[], brokeAt: 0, beatAt: -1e9, tremble: false };
    this.heart = hs;
    await wait(500);
    for (let i = 0; i < 3; i++) {
      if (i === 2) {
        hs.tremble = true;
        sfx.heartbeat(true);
        hs.beatAt = performance.now();
        await wait(420);
        sfx.heartbeat(true);
        hs.beatAt = performance.now();
        await wait(520);
        hs.tremble = false;
      } else {
        sfx.heartbeat(i > 0);
        hs.beatAt = performance.now();
        await wait(i === 0 ? 380 : 300);
      }
      if (i < beats) {
        hs.filledAt.push(performance.now());
        sfx.heartFill(i);
        const c = this.center(target);
        this.particles.push(...Array.from({ length: 8 }, () => ({ x: c.x + (i - 1) * 46, y: c.y - 78, vx: (Math.random() - 0.5) * 140, vy: -40 - Math.random() * 90, color: '#ff8ab0', born: performance.now(), life: 500, size: 4 })));
        await wait(i === 2 ? 300 : 520);
      } else {
        hs.brokeAt = performance.now();
        sfx.heartBreak();
        await wait(700);
        return;
      }
    }
  }

  // It joins: a pink flash, a shower of hearts and sparks, and it hops for joy.
  private scoutJoin(target: Battler): void {
    this.flashColor = '#ffb0d0';
    this.flashAt = performance.now();
    sfx.sparkle();
    this.joyAt.set(target, performance.now());
    this.burst(target, '#ff8ab0', 30, true);
    this.burst(target, '#fff0a0', 20);
    const c = this.center(target);
    for (let i = 0; i < 5; i++) this.floaters.push({ x: c.x + (i - 2) * 30, y: c.y - 40 - (i % 2) * 20, text: '♥', color: '#ff6a9a', born: performance.now() + i * 90 });
    this.cheerAt = performance.now();
    setTimeout(() => { if (this.heart?.target === target) this.heart = null; }, 1400);
  }

  // The beaten boss gets up where it fell, in a column of light, well again.
  async bossRises(): Promise<void> {
    const b = this.battle.enemies[0];
    healFull(b.data);
    this.shownHp.set(b, b.data.hp);
    Object.assign(b, { poison: false, sleep: 0, paralyze: 0, confuse: 0, seal: 0 });
    this.addEffect('pillar', b, '#fff0a0', 900);
    this.effects[this.effects.length - 1].y = this.enemyPos(b, 720).y; // (down to the ground it lies on)
    playSound({ type: 'heal' });
    await wait(300);
    this.koAt.delete(b);
    this.gone.delete(b);
    this.riseAt.set(b, performance.now());
    await wait(RISE_TIME * 0.8);
    this.addEffect('ring', b, '#ffe080', 600);
    this.burst(b, '#fff0a0', 26, true);
    await wait(RISE_TIME * 0.2 + 150);
  }

  // And comes along: as a scouted one does.
  bossJoins(): void {
    this.scoutJoin(this.battle.enemies[0]);
  }

  // It turns away: shakes its head, and the hearts go.
  private scoutFail(target: Battler): void {
    this.refuseAt.set(target, performance.now());
    setTimeout(() => { if (this.heart?.target === target) this.heart = null; this.highlight = null; }, 900);
  }

  // --- commands ---------------------------------------------------------------------------

  private async pickEnemy(title: string, hint?: (b: Battler) => string): Promise<Battler | null> {
    // In a row along the bottom, in the order they stand, so none of them is covered.
    const foes = this.battle.alive('enemy').sort((a, b) => this.enemyPos(a, 720).x - this.enemyPos(b, 720).x);
    const r = await menu(foes.map((b) => ({ label: this.battle.label(b), value: b, hint: hint?.(b) })), {
      title,
      className: 'foes',
      cols: foes.length,
      onMove: (i) => { this.highlight = foes[i]; },
    });
    this.highlight = null;
    return r;
  }

  // Something from the bag to go with the scout: an item id, '' for nothing, null when backed out. Not asked with
  // nothing to use, or while one is still working.
  private async pickLure(target: Battler): Promise<string | null> {
    // (only what would do better than what is already working)
    if (!this.bag) return '';
    const ids = ITEM_ORDER.filter((id) => lureRate(id) > this.battle.lure && (this.bag!.items[id] ?? 0) > 0);
    if (!ids.length) return '';
    this.highlight = target;
    const rate = lureRate;
    const r = await menu([
      { label: 'そのまま さそう', value: '', hint: this.battle.scoutMood(target) },
      ...ids.map((id) => ({ label: ITEMS[id].name, value: id, sub: `×${this.bag!.items[id]}`, hint: `成功率${rate(id)}倍（この戦い中 ずっと）→ ${this.battle.scoutMood(target, rate(id))}` })),
    ], { title: 'どうぐも つかう？', className: 'foes', cols: 2 });
    this.highlight = null;
    return r;
  }

  private async pickAlly(title: string): Promise<Battler | null> {
    const friends = this.battle.alive('ally');
    const r = await menu(friends.map((b) => ({ label: b.data.name, value: b, sub: `HP${b.data.hp}` })), {
      title,
      className: 'side',
      onMove: (i) => { this.highlight = friends[i]; this.paintStatus(); },
    });
    this.highlight = null;
    this.paintStatus();
    return r;
  }

  // Asks each ally what to do; null when backed out of the first.
  private async orders(): Promise<Map<number, Action> | null> {
    const out = new Map<number, Action>();
    const allies = this.battle.alive('ally');
    for (let i = 0; i < allies.length; i++) {
      const b = allies[i];
      this.highlight = b;
      this.paintStatus();
      const items: MenuItem<string>[] = [
        { label: 'こうげき', value: 'attack' },
        { label: 'とくぎ', value: 'skill', disabled: skillsOf(b.data).length === 0 },
        { label: 'ぼうぎょ', value: 'defend' },
      ];
      const choice = await menu(items, { title: b.data.name, className: 'cmd2' });
      if (choice === null) {
        if (i === 0) { this.highlight = null; this.paintStatus(); return null; }
        i -= 2;
        continue;
      }
      if (choice === 'defend') { out.set(b.data.uid, { kind: 'defend' }); continue; }
      if (choice === 'attack') {
        const t = await this.pickEnemy('だれを？');
        if (!t) { i--; continue; }
        out.set(b.data.uid, { kind: 'attack', target: t });
        continue;
      }
      const skills = skillsOf(b.data).map((id) => SKILLS[id]);
      const fallen = this.battle.allies.filter((a) => a.data.hp <= 0);
      const sk = await menu(skills.map((s) => ({ label: s.name, value: s, sub: `${this.battle.cost(b, s)}`, disabled: this.battle.cost(b, s) > b.data.mp || s.kind === 'field' || (s.kind === 'revive' && !fallen.length), hint: s.desc })), { title: 'とくぎ (消費MP)', className: 'side wide' });
      if (!sk) { i--; continue; }
      let target: Battler | null | undefined;
      if (sk.kind === 'revive') target = await menu(fallen.map((a) => ({ label: a.data.name, value: a, sub: 'たおれた' })), { title: sk.name, className: 'side' });
      else if (sk.target === 'enemy') target = await this.pickEnemy(sk.name);
      else if (sk.target === 'ally') target = await this.pickAlly(sk.name);
      if (target === null) { i--; continue; }
      out.set(b.data.uid, { kind: 'skill', skill: sk.id, target: target ?? undefined });
    }
    this.highlight = null;
    this.paintStatus();
    return out;
  }

  // The tamer's own turn: an item from the bag. Null when backed out.
  private async pickItem(): Promise<Opening | null> {
    if (!this.bag) return null;
    for (;;) {
      const ids = ITEM_ORDER.filter((id) => ITEMS[id].battle && (this.bag!.items[id] ?? 0) > 0);
      if (!ids.length) {
        await say('つかえる どうぐを もっていない。');
        return null;
      }
      const id = await menu(ids.map((i) => {
        // (a lure with nobody to scout, or on top of another, would be wasted)
        const no = ITEMS[i].effect.kind !== 'lure' ? '' : this.battle.boss || this.battle.spar ? 'ここでは スカウトできない' : lureRate(i) <= this.battle.lure ? 'もう おなじくらいの こうかが 出ている' : '';
        return { label: ITEMS[i].name, value: i, sub: `${this.bag!.items[i]}`, disabled: !!no, hint: no || ITEMS[i].desc };
      }), { title: 'どうぐ', className: 'side wide' });
      if (!id) return null;
      const it = ITEMS[id];
      let target: Battler | undefined;
      if (it.target === 'ally') {
        const all = this.battle.allies;
        const revive = it.effect.kind === 'revive';
        const t = await menu(all.map((b) => ({ label: b.data.name, value: b, sub: b.data.hp > 0 ? `HP${b.data.hp}` : 'たおれた', disabled: revive ? b.data.hp > 0 : b.data.hp <= 0 })), {
          title: it.name,
          className: 'side',
          onMove: (i) => { this.highlight = all[i]; this.paintStatus(); },
        });
        this.highlight = null;
        this.paintStatus();
        if (!t) continue;
        target = t;
      }
      this.bag.take(id);
      return { item: id, target };
    }
  }

  private async tactics(): Promise<void> {
    for (;;) {
      const b = await this.pickAlly('さくせん');
      if (!b) return;
      const t = await menu(
        (Object.keys(TACTIC_NAME) as Tactic[]).map((k) => ({ label: TACTIC_NAME[k], value: k, sub: b.data.tactic === k ? '●' : '' })),
        { title: b.data.name, className: 'side' },
      );
      if (t) b.data.tactic = t;
    }
  }

  // --- the whole battle -----------------------------------------------------------------------

  async run(intro: string): Promise<Outcome> {
    sfx.encounter();
    await wait(450);
    await say(intro);
    for (;;) {
      hideMessage();
      const cmd = await menu<string>(
        [
          { label: 'たたかう', value: 'fight', hint: 'なかまが さくせんどおりに たたかう' },
          { label: 'めいれい', value: 'order', hint: 'ひとりずつ こうどうを えらぶ' },
          { label: 'スカウト', value: 'scout', hint: '力を見せて なかまに さそう', disabled: this.battle.boss || this.battle.spar },
          { label: 'どうぐ', value: 'item', hint: 'テイマーが どうぐを つかう（なかまは さくせんどおりに うごく）', disabled: !this.bag },
          { label: 'さくせん', value: 'tactic', hint: 'なかまの たたかいかたを かえる' },
          this.battle.spar ? { label: 'こうさん', value: 'run', hint: this.bout ? '負けを みとめて ちょうせんを おわる' : '手合わせを やめる' } : { label: 'にげる', value: 'run', hint: 'たたかいから にげる' },
        ],
        { className: 'cmd', cancel: false, cols: 2 },
      );
      if (cmd === 'tactic') { await this.tactics(); continue; }
      let orders = new Map<number, Action>();
      let opening: Opening | undefined = cmd === 'run' ? 'run' : undefined;
      if (cmd === 'order') {
        const o = await this.orders();
        if (!o) continue;
        orders = o;
      }
      if (cmd === 'scout') {
        // (with one left there is nothing to choose)
        const foes = this.battle.alive('enemy');
        const title = this.battle.lure > 1 ? `だれを さそう？（こうか中 ${this.battle.lure}倍）` : 'だれを さそう？';
        let t: Battler | null = null;
        let item: string | null = null;
        do {
          t = foes.length === 1 ? foes[0] : await this.pickEnemy(title, (b) => `★${speciesOf(b.data).rank}  ${this.battle.scoutMood(b)}`);
          if (t) item = await this.pickLure(t);
        } while (t && item === null && foes.length > 1); // (back: choose again)
        if (!t || item === null) continue;
        if (item) this.bag!.take(item);
        opening = { scout: t, gift: item || undefined };
      }
      if (cmd === 'item') {
        const o = await this.pickItem();
        if (!o) continue;
        opening = o;
      }
      const res = this.battle.runTurn(orders, opening);
      for (const step of res.steps) await this.play(step);
      if (res.outcome !== 'none') return res.outcome;
    }
  }

  // After a win: experience and level-ups, gold.
  async rewards(onGold: (g: number) => void, onLearn?: (m: MonsterData) => Promise<void>, ranch: MonsterData[] = []): Promise<void> {
    const { exp, gold } = this.battle.rewards();
    sfx.win();
    this.cheerAt = performance.now();
    await say([this.battle.spar ? '手合わせに 勝った！' : `まものたちを やっつけた！`, `${gold}ゴールドを 手に入れた！`]);
    onGold(gold);
    const alive = this.battle.alive('ally');
    const each = Math.max(1, Math.floor(exp / Math.max(1, alive.reduce((n, b) => n + sizeNo(b), 0))) + Math.floor(exp * 0.15));
    await say(`なかまは それぞれ ${each}ポイントの 経験値を かくとく！`);
    for (const b of alive) {
      const lv = b.data.level;
      const lines = gainExp(b.data, each);
      if (lines.length) {
        sfx.levelup();
        this.shownHp.set(b, b.data.hp); // (filled up again)
        this.paintStatus();
        await say(b.data.level > lv ? [...lines, 'HPと MPが 満タンに なった！'] : lines);
      }
      if (b.data.pending?.length) await onLearn?.(b.data);
    }
    // Those left at the ranch get a share too. (What they learn with no room for it waits for the menu.)
    await ranchShare(ranch, each);
  }

  // A bout won: the cheers, and the party with what it has got back.
  cheer(): void {
    sfx.win();
    this.cheerAt = performance.now();
  }
  refresh(): void {
    for (const b of this.battle.allies) {
      if (b.data.hp > 0 && this.gone.has(b)) { this.gone.delete(b); this.reviveAt.set(b, performance.now()); }
      this.shownHp.set(b, b.data.hp);
    }
    this.paintStatus();
  }

  get dropRate(): number {
    return this.battle.dropRate;
  }

  get joinedMonster(): MonsterData | null {
    return this.battle.scouted;
  }
}

// Those at the ranch get part of what each fighter got.
export async function ranchShare(ranch: MonsterData[], each: number): Promise<void> {
  const growing = ranch.filter((m) => m.level < maxLevel(m));
  if (!growing.length) return;
  const share = Math.max(1, Math.floor(each * RANCH_SHARE));
  const up = growing.filter((m) => gainExp(m, share).length);
  const names = up.slice(0, 3).map((m) => `${m.name}は レベル${m.level}に あがった！`);
  if (up.length > 3) names.push(`ほかに ${up.length - 3}匹も レベルが あがった！`);
  await say([`牧場の まものたちも ${share}ポイントの 経験値を かくとく！`, ...names], up.length ? undefined : { auto: 700 });
}

// The colosseum's stands, full of people: painted once.
let standsCanvas: HTMLCanvasElement | null = null;
function stands(W: number, H: number): HTMLCanvasElement {
  if (standsCanvas?.width === W) return standsCanvas;
  const c = (standsCanvas = document.createElement('canvas'));
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const foot = Math.round(H * 0.53) + 1;
  const top = Math.round(H * 0.26);
  const rows = 5;
  const step = (foot - 30 - top) / rows;
  for (let r = 0; r < rows; r++) {
    const y = top + r * step;
    g.fillStyle = r % 2 ? '#a08a68' : '#ae9874';
    g.fillRect(0, y, W, step + 1);
    g.fillStyle = 'rgba(0,0,0,0.18)';
    g.fillRect(0, y + step - 3, W, 3);
    for (let x = (r % 2) * 9 - 4; x < W; x += 18) {
      const h = hashf(x * 3 + r * 71);
      if (h < 0.12) continue;
      const cx = x + h * 6;
      const cy = y + step - 15 - hashf(x + r) * 3;
      g.fillStyle = ['#7a4848', '#48607a', '#5a7048', '#7a6a40', '#6a5078'][Math.floor(h * 97) % 5];
      g.fillRect(cx - 5, cy + 6, 11, 9);
      g.fillStyle = ['#d8b898', '#c8a080', '#a88060'][Math.floor(h * 31) % 3];
      g.fillRect(cx - 3, cy - 1, 7, 7);
      g.fillStyle = ['#3a2a20', '#6a4a28', '#28283a'][Math.floor(h * 53) % 3];
      g.fillRect(cx - 4, cy - 3, 9, 3);
    }
  }
  g.fillStyle = 'rgba(20,16,30,0.28)'; // (behind the fighters: dimmed)
  g.fillRect(0, top, W, foot - top);
  g.fillStyle = '#8a7452';
  g.fillRect(0, foot - 30, W, 30);
  g.fillStyle = '#c0a67a';
  g.fillRect(0, foot - 32, W, 5);
  g.fillStyle = '#4a3828';
  for (let x = 40; x < W; x += 128) {
    g.fillRect(x, foot - 18, 34, 18);
  }
  return c;
}

const RISE_TIME = 1300;

// A poisoned one's colors: each picture tinted once and kept (a filter on every frame is dear on a phone).
const sickCache = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
function sickly(spr: HTMLCanvasElement): HTMLCanvasElement {
  let c = sickCache.get(spr);
  if (!c) {
    c = document.createElement('canvas');
    c.width = spr.width;
    c.height = spr.height;
    const g = c.getContext('2d')!;
    g.filter = 'sepia(0.5) hue-rotate(50deg) saturate(1.6)';
    g.drawImage(spr, 0, 0);
    sickCache.set(spr, c);
  }
  return c;
}

// A portrait: down (`falling` to 1) it topples over and goes grey; `white`: struck just now.
function paintPort(port: HTMLCanvasElement, spr: HTMLCanvasElement | null, falling: number, white: boolean): void {
  const c = port.getContext('2d')!;
  c.clearRect(0, 0, port.width, port.height);
  if (!spr) return;
  c.save();
  c.imageSmoothingEnabled = false;
  if (falling > 0) {
    const foot = port.height - MARGIN.bottom - 4;
    c.translate(port.width / 2, foot);
    c.rotate(falling * 1.2);
    c.translate(-port.width / 2, -foot);
    c.globalAlpha = 1 - falling * 0.55;
    c.filter = `grayscale(${falling})`;
  }
  if (white) c.filter = 'brightness(0) invert(1)';
  c.drawImage(spr, 0, 0);
  c.restore();
}

// How much of what a fighter gets each monster at the ranch does.
const RANCH_SHARE = 0.5;

export function wait(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function hashf(n: number): number {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

// How much likelier a scout is with this item in effect (1: not that kind of item).
function lureRate(id: string): number {
  const e = ITEMS[id].effect;
  return e.kind === 'lure' ? e.rate : 1;
}

// A heart, centred on (x, y), about 2r across.
function heartPath(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.95);
  ctx.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.9, y - r * 1.25, x, y - r * 0.45);
  ctx.bezierCurveTo(x + r * 0.9, y - r * 1.25, x + r * 1.5, y - r * 0.1, x, y + r * 0.95);
  ctx.closePath();
}
