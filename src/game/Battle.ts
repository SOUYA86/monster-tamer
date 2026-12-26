import { ELEMENT_NAME, SKILLS, STATUS_NAME, TRAITS, resistOf, sizeOf, type Element, type Skill, type Stats, type StatusId } from './data';
import { type MonsterData, skillsOf, speciesOf, statsOf, traitsOf } from './Monster';
import { ITEMS } from './items';
import { planAllies } from './Tactics';

// The rules of a battle, with no drawing: each turn is worked out into a list of steps the view plays back.

export type Side = 'ally' | 'enemy';

export interface Battler {
  side: Side;
  index: number;
  data: MonsterData;
  stats: Stats;
  atkUp: number; // turns left
  defUp: number;
  sleep: number;
  poison: boolean;
  paralyze: number; // turns left
  confuse: number;
  seal: number;
  atkDown: number;
  defDown: number;
  mdefUp: number;
  agiUp: number;
  agiDown: number;
  regenT: number; // さいせいのいのり: turns left
  traits: Set<string>; // its 体質
  rise?: boolean; // 不死鳥の魂: about to rise again
  braced: number; // times くいしばり/不屈 was used
}

export type Action =
  | { kind: 'attack'; target?: Battler }
  | { kind: 'skill'; skill: string; target?: Battler }
  | { kind: 'defend' };

export interface Hit {
  target: Battler;
  amount: number; // damage (+) or healing (-)
  miss?: boolean;
  ko?: boolean;
  note?: string;
  after?: string; // said after the damage (a status it added, a stat it lowered)
}

export interface Step {
  text: string[];
  actor?: Battler;
  fx?: 'blow' | 'magic' | 'heal' | 'buff' | 'status' | 'scoutShow' | 'scoutBeat' | 'scoutJoin' | 'scoutFail' | 'run' | 'item' | 'treat' | 'defend' | 'none';
  color?: string; // of something thrown
  // A scout's three heartbeats: how many of them it got through (all three: it joins).
  beats?: number;
  revived?: Battler;
  element?: Element;
  skill?: string;
  hits?: Hit[];
}

export type Outcome = 'none' | 'win' | 'lose' | 'run' | 'scouted';
export type Opening = { scout: Battler; gift?: string } | 'run' | { item: string; target?: Battler };

export interface TurnResult {
  steps: Step[];
  outcome: Outcome;
}

const elementsOf = (sk: Skill): Element[] => sk.elements ?? (sk.element ? [sk.element] : []);
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

// The most a deep land's monster gives over the plain amount of experience (1.8: x2.8).
const DEEP_EXP = 1.8;

export class Battle {
  allies: Battler[];
  enemies: Battler[];
  readonly boss: boolean;
  scouted: MonsterData | null = null;
  lure = 1; // scouting goes this many times better (the strongest of the treats thrown)
  turn = 0;
  covers: Array<{ by: Battler; all: boolean }> = []; // who takes what is meant for its friends this turn
  boon = { exp: 1, gold: 1, scout: 1 }; // (some lands give more)

  // (`spar`: a friendly bout with another tamer)
  constructor(party: MonsterData[], foes: MonsterData[], boss = false, readonly spar = false) {
    this.allies = party.map((d, i) => this.battler('ally', i, d));
    this.enemies = foes.map((d, i) => this.battler('enemy', i, d));
    this.boss = boss;
  }

  private battler(side: Side, index: number, data: MonsterData): Battler {
    // (a 秘伝 trait may stand for several others)
    const traits = new Set(traitsOf(data).flatMap((id) => [id, ...(TRAITS[id].grants ?? [])]));
    const stats = statsOf(data);
    // 俊足・賢者の心得: only in battle.
    stats.agi = Math.round(stats.agi * (traits.has('swift2') ? 1.4 : traits.has('swift') ? 1.2 : 1));
    stats.wis = Math.round(stats.wis * (traits.has('sage2') ? 1.4 : traits.has('sage') ? 1.2 : 1));
    // デメリットも ある 体質: one stat for another.
    const k = (id: string, v: number) => (traits.has(id) ? v : 1);
    stats.agi = Math.max(1, Math.round(stats.agi * k('rearguard', 0.7) * k('heavy', 0.7) * k('hasty', 1.35)));
    stats.def = Math.max(1, Math.round(stats.def * k('heavy', 1.4) * k('hasty', 0.75)));
    stats.atk = Math.max(1, Math.round(stats.atk * k('focus', 0.7) * k('brute', 1.3)));
    stats.wis = Math.max(1, Math.round(stats.wis * k('focus', 1.3) * k('brute', 0.7)));
    return {
      side, index, data, stats, atkUp: traits.has('fervor') ? 3 : 0, defUp: traits.has('bulwark') ? 3 : 0, sleep: 0, poison: false,
      paralyze: 0, confuse: 0, seal: 0, atkDown: 0, defDown: 0, mdefUp: 0, agiUp: 0, agiDown: 0, regenT: 0, traits, braced: 0,
    };
  }

  alive(side: Side): Battler[] {
    return (side === 'ally' ? this.allies : this.enemies).filter((b) => b.data.hp > 0);
  }

  // --- AI ---------------------------------------------------------------------

  // One of the party picks by weighing it all (Tactics.ts); what they meet goes more by its mood.
  choose(b: Battler): Action {
    if (b.side === 'ally') return planAllies(this, [b]).get(b) ?? { kind: 'attack' };
    const foes = this.alive('ally');
    const friends = this.alive('enemy');
    const tactic = b.data.tactic; // (a wild one's is 'free'; the hard lands' bosses go for the attack)
    const usable = b.seal > 0 ? [] : skillsOf(b.data).map((id) => SKILLS[id]).filter((sk) => this.cost(b, sk) <= b.data.mp);
    const weakest = friends.reduce((w, f) => (f.data.hp / f.stats.hp < w.data.hp / w.stats.hp ? f : w), friends[0]);
    const hurt = weakest && weakest.data.hp / weakest.stats.hp < 0.35;
    const fallen = this.enemies.filter((f) => f.data.hp <= 0);
    if (fallen.length) {
      const rev = usable.find((sk) => sk.kind === 'revive');
      if (rev && Math.random() < 0.8) return { kind: 'skill', skill: rev.id, target: fallen[0] };
    }
    const ailing = friends.find((f) => f.poison || f.sleep > 0 || f.paralyze > 0 || f.confuse > 0 || f.seal > 0);
    const cure = usable.find((sk) => sk.kind === 'cure');
    if (ailing && cure && Math.random() < 0.7) return { kind: 'skill', skill: cure.id, target: ailing };
    if (hurt) {
      const heal = usable.find((sk) => sk.kind === 'heal');
      if (heal) return { kind: 'skill', skill: heal.id, target: weakest };
    }
    const offense = usable.filter((sk) => sk.kind !== 'heal' && sk.kind !== 'revive' && sk.kind !== 'cure' && sk.kind !== 'field' && (!sk.cover || friends.length > 1) && (!sk.selfDestruct || b.data.hp < b.stats.hp * 0.3) && ((sk.kind !== 'buff' && sk.kind !== 'debuff') || Math.random() < 0.25));
    const chance = tactic === 'attack' ? 0.55 : 0.4;
    if (offense.length && Math.random() < chance) {
      // Prefer a skill hitting all foes when there are several, and one the target is weak to.
      const scored = offense.map((sk) => {
        let score = sk.kind === 'magic' ? sk.power : sk.kind === 'physical' ? sk.power * (sk.hits ?? 1) * b.stats.atk * (sk.pierce ? 0.7 : 0.5) : 8;
        if (sk.signature) score *= 1.25;
        if (sk.target === 'enemies') score *= Math.min(foes.length, 3) * 0.7;
        const els = elementsOf(sk);
        if (foes.some((f) => els.includes(speciesOf(f.data).weak!))) score *= 1.5;
        if (sk.crit) score *= 2;
        if (sk.kind === 'magic' && (b.traits.has('magicUp') || b.traits.has('magicUp2') || b.traits.has('madou'))) score *= 1.3;
        if (sk.element && b.traits.has(`master_${sk.element}`)) score *= 1.3;
        if (sk.useDef) score *= b.stats.def / Math.max(1, b.stats.atk);
        if (sk.element && foes.every((f) => this.skillFactor(f, sk, b).k <= 0)) score *= 0.05;
        if (sk.breath) score = sk.power * (1 + this.attackPower(b) / 60) / (1 + b.stats.wis / 60) * (sk.target === 'enemies' ? Math.min(foes.length, 3) * 0.7 : 1);
        if (sk.kind === 'mpdrain') score = b.data.mp < b.stats.mp / 3 ? 20 : 2;
        if (sk.selfDestruct) score = b.data.hp < b.stats.hp * 0.3 ? 60 : 0;
        if (sk.kind === 'status') score = sk.target === 'enemies' && foes.length > 1 ? 18 : foes.length > 1 ? 14 : 6;
        if (sk.kind === 'debuff') score = sk.target === 'enemies' && foes.length > 1 ? 14 : 8;
        if (sk.secret && (sk.sure || sk.buffs)) score *= 1.6;
        return { sk, score: score * rnd(0.7, 1.3) };
      });
      scored.sort((x, y) => y.score - x.score);
      const sk = scored[0].sk;
      let target: Battler | undefined;
      if (sk.target === 'enemy') target = this.pickTarget(foes, elementsOf(sk));
      return { kind: 'skill', skill: sk.id, target };
    }
    return { kind: 'attack', target: this.pickTarget(foes) };
  }

  private pickTarget(foes: Battler[], elements: Element[] = []): Battler {
    if (elements.length) {
      const weak = foes.filter((f) => elements.includes(speciesOf(f.data).weak!));
      if (weak.length) return weak[Math.floor(Math.random() * weak.length)];
    }
    // Lean toward the weakest-looking foe.
    return Math.random() < 0.5 ? foes.reduce((w, f) => (f.data.hp < w.data.hp ? f : w)) : foes[Math.floor(Math.random() * foes.length)];
  }

  // --- a turn ---------------------------------------------------------------------

  // `orders` fixes what some allies do (by uid); the rest follow their tactic.
  runTurn(orders: Map<number, Action> = new Map(), opening?: Opening): TurnResult {
    this.turn++;
    this.covers = [];
    const steps: Step[] = [];
    if (opening === 'run') {
      const myAgi = Math.max(...this.alive('ally').map((b) => b.stats.agi));
      const theirAgi = Math.max(...this.alive('enemy').map((b) => b.stats.agi));
      if (this.spar) {
        steps.push({ text: ['「まいりました」と つたえた。'], fx: 'run' });
        return { steps, outcome: 'run' };
      }
      if (!this.boss && Math.random() < 0.45 + (myAgi - theirAgi) / 60) {
        steps.push({ text: ['うまく にげきれた！'], fx: 'run' });
        return { steps, outcome: 'run' };
      }
      steps.push({ text: [this.boss ? 'ぬしの前からは にげられない！' : 'しかし まわりこまれてしまった！'], fx: 'none' });
    }
    if (typeof opening === 'object' && 'item' in opening) {
      const step = this.useItem(opening.item, opening.target);
      steps.push(step);
      if (step.fx === 'run') return { steps, outcome: 'run' };
    }
    if (typeof opening === 'object' && 'scout' in opening) {
      // (something to win it over may go with it, in the same turn)
      if (opening.gift) steps.push(this.useItem(opening.gift, opening.scout));
      const res = this.scout(opening.scout);
      steps.push(...res.steps);
      if (res.outcome !== 'none') return { steps, outcome: res.outcome };
    }

    if (this.turn === 1) {
      for (const b of [...this.allies, ...this.enemies]) {
        if (!b.traits.has('intimidate') || b.data.hp <= 0) continue;
        for (const f of this.alive(b.side === 'ally' ? 'enemy' : 'ally')) f.atkDown = 3;
        steps.push({ text: [`${this.label(b)}の 威圧！ ${b.side === 'ally' ? '敵' : 'こちら'}の 攻撃が さがった！`], actor: b, fx: 'none' });
      }
    }
    if (this.turn === 1) {
      for (const b of [...this.allies, ...this.enemies]) {
        if (!b.traits.has('ikou') || b.data.hp <= 0) continue;
        for (const f of this.alive(b.side === 'ally' ? 'enemy' : 'ally')) f.atkDown = f.defDown = 5;
        steps.push({ text: [`${this.label(b)}の 王の威光！ ${b.side === 'ally' ? '敵' : 'こちら'}の 攻撃と 守りが さがった！`], actor: b, fx: 'none' });
      }
    }
    if (this.turn === 1) {
      for (const b of [...this.allies, ...this.enemies]) {
        if (!b.traits.has('ryuuouKago') || b.data.hp <= 0) continue;
        for (const f of this.alive(b.side)) f.defUp = f.agiUp = 3;
        steps.push({ text: [`${this.label(b)}の 竜王の加護！ ${b.side === 'ally' ? 'こちら' : '敵'}の 守りと 素早さが あがった！`], actor: b, fx: 'none' });
      }
    }
    type Planned = { b: Battler; act: Action; speed: number };
    const plan: Planned[] = [];
    if (!opening || (typeof opening === 'object' && 'item' in opening)) {
      const own = this.alive('ally');
      const left = planAllies(this, own.filter((b) => !orders.has(b.data.uid)));
      for (const b of own) plan.push({ b, act: orders.get(b.data.uid) ?? left.get(b) ?? { kind: 'attack' }, speed: 0 });
    }
    for (const b of this.alive('enemy')) plan.push({ b, act: this.choose(b), speed: 0 });
    const early = (a: Action) => a.kind === 'defend' ? 999 : a.kind === 'skill' && SKILLS[a.skill].first ? 500 : 0;
    const quick = (b: Battler) => (b.traits.has('quick2') ? 300 : b.traits.has('quick') ? b.stats.agi * 0.5 + 20 : 0);
    for (const p of plan) p.speed = p.b.stats.agi * (p.b.agiUp > 0 ? 1.5 : 1) * (p.b.agiDown > 0 ? 0.6 : 1) * rnd(0.6, 1.2) + early(p.act) + quick(p.b);
    // しんがり: always after everyone else (by speed among themselves).
    plan.sort((x, y) => Number(x.b.traits.has('rearguard')) - Number(y.b.traits.has('rearguard')) || y.speed - x.speed);

    const defending = new Set<Battler>();
    for (const p of plan) {
      const b = p.b;
      if (b.data.hp <= 0) continue;
      // しんがり: it sees how the turn went before it picks (unless the player gave it an order).
      const act = b.traits.has('rearguard') && !orders.has(b.data.uid) ? this.choose(b) : p.act;
      if (b.sleep > 0) {
        b.sleep--;
        steps.push({ text: [b.sleep > 0 ? `${this.label(b)}は ねむっている…` : `${this.label(b)}は 目をさました！`], actor: b, fx: 'none' });
        continue;
      }
      if (b.paralyze > 0) {
        b.paralyze--;
        steps.push({ text: [b.paralyze > 0 ? `${this.label(b)}は からだが しびれて うごけない！` : `${this.label(b)}の しびれが とれた！`], actor: b, fx: 'none' });
        continue;
      }
      if (b.confuse > 0) {
        b.confuse--;
        if (b.confuse <= 0) steps.push({ text: [`${this.label(b)}は われに かえった！`], actor: b, fx: 'none' });
        else if (Math.random() < 0.5) {
          steps.push(this.confused(b, defending));
          this.risen(steps);
          const out = this.outcome();
          if (out !== 'none') return { steps, outcome: out };
          continue;
        }
      }
      if (act.kind === 'defend') {
        defending.add(b);
        steps.push({ text: [`${this.label(b)}は 身を守っている。`], actor: b, fx: 'defend' });
        continue;
      }
      steps.push(this.perform(b, act, defending));
      this.risen(steps);
      let out = this.outcome();
      if (out !== 'none') return { steps, outcome: out };
      // れんぞく行動: now and then it moves again.
      const again = b.traits.has('raisoku') ? 1 : b.traits.has('kageboushi') ? 0.7 : b.traits.has('double2') ? 0.4 : b.traits.has('double') ? 0.2 : 0;
      if (b.data.hp > 0 && b.sleep <= 0 && b.paralyze <= 0 && Math.random() < again) {
        const step = this.perform(b, this.choose(b), defending);
        step.text.unshift(`${this.label(b)}は もういちど うごいた！`);
        steps.push(step);
        this.risen(steps);
        out = this.outcome();
        if (out !== 'none') return { steps, outcome: out };
      }
    }

    // End of turn: poison, buffs wearing off.
    for (const b of [...this.alive('ally'), ...this.alive('enemy')]) {
      if (b.poison) {
        const dmg = Math.max(1, Math.floor(b.stats.hp / 12));
        b.data.hp = Math.max(0, b.data.hp - dmg);
        steps.push({ text: [`${this.label(b)}は 毒で ${dmg}の ダメージ！`, ...(b.data.hp <= 0 ? [`${this.label(b)}は たおれた！`] : [])], fx: 'status', hits: [{ target: b, amount: dmg, ko: b.data.hp <= 0 }] });
      }
      const regen = b.traits.has('fujimi') ? 6 : b.traits.has('regen2') || b.traits.has('tsukinuinochi') ? 8 : b.traits.has('regen') ? 16 : 0;
      if (regen && b.data.hp > 0 && b.data.hp < b.stats.hp) {
        const got = Math.min(b.stats.hp - b.data.hp, Math.max(1, Math.floor(b.stats.hp / regen)));
        b.data.hp += got;
        steps.push({ text: [`${this.label(b)}の HPが ${got} かいふくした。`], fx: 'none', hits: [{ target: b, amount: -got }] });
      }
      // 命の炎: it burns a little of itself away (never the last point).
      if (b.traits.has('lifeBurn') && b.data.hp > 1) {
        const lost = Math.min(b.data.hp - 1, Math.max(1, Math.floor(b.stats.hp / 16)));
        b.data.hp -= lost;
        steps.push({ text: [`${this.label(b)}の 命の炎が ${lost} もえた。`], fx: 'none', hits: [{ target: b, amount: lost }] });
      }
      const flow = b.traits.has('manaflow2') ? 10 : b.traits.has('manaflow') ? 20 : 0;
      if (flow && b.data.hp > 0) b.data.mp = Math.min(b.stats.mp, b.data.mp + Math.max(1, Math.floor(b.stats.mp / flow)));
      if (b.atkUp > 0) b.atkUp--;
      if (b.defUp > 0) b.defUp--;
      if (b.atkDown > 0) b.atkDown--;
      if (b.defDown > 0) b.defDown--;
      if (b.mdefUp > 0) b.mdefUp--;
      if (b.agiUp > 0) b.agiUp--;
      if (b.agiDown > 0) b.agiDown--;
      if (b.regenT > 0) {
        b.regenT--;
        const got = Math.min(b.stats.hp - b.data.hp, Math.max(1, Math.floor(b.stats.hp / 10)));
        if (got > 0) { b.data.hp += got; steps.push({ text: [`いのりの 力で ${this.label(b)}の HPが ${got} かいふくした。`], fx: 'none', hits: [{ target: b, amount: -got }] }); }
      }
      if (b.seal > 0 && --b.seal === 0) steps.push({ text: [`${this.label(b)}の ふうじが とけた！`], fx: 'none' });
      // 自浄: now and then it shakes off what ails it.
      if (b.traits.has('cleanse') && b.data.hp > 0 && this.ailing(b) && Math.random() < 0.3) {
        this.cureAll(b);
        steps.push({ text: [`${this.label(b)}の 状態異常が なおった！`], fx: 'none' });
      }
    }
    // いやしのオーラ: the whole side heals a little.
    for (const side of ['ally', 'enemy'] as Side[]) {
      const team = this.alive(side);
      const div = team.some((x) => x.traits.has('jibo')) ? 8 : team.some((x) => x.traits.has('healAura2')) ? 16 : team.some((x) => x.traits.has('healAura')) ? 32 : 0;
      if (!div) continue;
      const hits: Hit[] = [];
      for (const x of team) {
        const got = Math.min(x.stats.hp - x.data.hp, Math.max(1, Math.floor(x.stats.hp / div)));
        if (got > 0) { x.data.hp += got; hits.push({ target: x, amount: -got }); }
      }
      if (hits.length) steps.push({ text: [`いやしの オーラが ${side === 'ally' ? 'みかた' : '敵'}を つつむ。`], fx: 'none', hits });
    }
    // 天の宝玉: the whole side gets some MP back.
    for (const side of ['ally', 'enemy'] as Side[]) {
      const team = this.alive(side);
      if (team.some((x) => x.traits.has('houju'))) for (const x of team) x.data.mp = Math.max(x.data.mp, Math.min(x.stats.mp, x.data.mp + Math.max(1, Math.floor(x.stats.mp / 10))));
    }
    return { steps, outcome: this.outcome() };
  }

  // 不死鳥の魂: one brought down this action stands up again with half its HP.
  private risen(steps: Step[]): void {
    for (const b of [...this.allies, ...this.enemies]) {
      if (!b.rise) continue;
      b.rise = false;
      const got = Math.max(0, Math.floor(b.stats.hp / 2) - b.data.hp);
      b.data.hp += got;
      steps.push({ text: [`${this.label(b)}は 炎の中から よみがえった！`], fx: 'heal', element: 'fire', hits: [{ target: b, amount: -got }] });
    }
  }

  private outcome(): Outcome {
    // Both sides down at once (道連れ, じばく) counts as a loss.
    if (!this.alive('ally').length) return 'lose';
    if (!this.alive('enemy').length) return 'win';
    return 'none';
  }

  label(b: Battler): string {
    if (b.side === 'ally') return b.data.name;
    const same = this.enemies.filter((e) => e.data.species === b.data.species);
    return same.length > 1 ? `${b.data.name}${'ABCD'[same.indexOf(b)]}` : b.data.name;
  }

  attackPower(b: Battler, sk?: Skill): number {
    let base = sk?.useDef ? b.stats.def : b.stats.atk;
    if (b.traits.has('kishin')) base += 0.35 * (sk?.useDef ? b.stats.atk : b.stats.def);
    return base * (b.atkUp > 0 ? 1.4 : 1) * (b.atkDown > 0 ? 0.7 : 1) * (b.traits.has('bushin') ? 1.7 : b.traits.has('powerUp2') ? 1.4 : b.traits.has('powerUp') ? 1.2 : 1);
  }
  has(b: Battler, st: StatusId): boolean {
    return st === 'poison' ? b.poison : b[st] > 0;
  }
  private ailing(b: Battler): boolean {
    return b.poison || b.sleep > 0 || b.paralyze > 0 || b.confuse > 0 || b.seal > 0;
  }
  private cureAll(b: Battler): void {
    b.poison = false;
    b.sleep = b.paralyze = b.confuse = b.seal = 0;
  }
  // こんらん: it lashes out at someone, friend or foe.
  private confused(b: Battler, defending: Set<Battler>): Step {
    const all = [...this.alive('ally'), ...this.alive('enemy')].filter((x) => x !== b);
    const t = all[Math.floor(Math.random() * all.length)] ?? b;
    this.struck = [];
    const hit = this.blow(b, t, 1, defending);
    this.struck = [];
    return { text: [`${this.label(b)}は こんらんしている！`, `${this.label(b)}は ${t === b ? '自分' : this.label(t)}に おそいかかった！`, ...this.describe(hit)], actor: b, fx: 'blow', hits: [hit] };
  }
  // How a status takes on it: 0 never, 0.5 hardly, 1 as usual.
  statusTake(t: Battler, st: StatusId): number {
    const r = resistOf(speciesOf(t.data));
    if ((st === 'poison' && r.noPoison) || (st === 'sleep' && r.noSleep) || t.traits.has(`null_${st}`)) return 0;
    return (t.traits.has(`res_${st}`) ? 0.5 : 1) * (t.traits.has('allRes') ? 0.75 : 1);
  }
  // What the one hit takes of the damage: 先読み, 守りのオーラ, 属性の守り, 狂戦士.
  takeMult(t: Battler, magic: boolean, el?: Element): number {
    let k = this.turn === 1 && t.traits.has('foresight') ? 0.5 : 1;
    const team = this.alive(t.side);
    k *= team.some((x) => x.traits.has('ikou')) ? 0.75 : team.some((x) => x.traits.has('guardAura')) ? 0.9 : 1;
    if (magic && team.some((x) => x.traits.has('houju'))) k *= 0.7;
    if (t.traits.has('ougon')) k *= 0.5;
    if (el && el !== 'none' && t.traits.has('elemGuard')) k *= 0.85;
    if (!magic && t.traits.has('berserk')) k *= 1.2;
    if (t.traits.has('reckless')) k *= 1.35;
    if (this.covers.some((c) => c.by === t)) k *= 0.8;
    return k;
  }
  // What the attacker adds: 狂戦士 (blows), 大物食い.
  dealMult(b: Battler, t: Battler, magic: boolean): number {
    let k = !magic && b.traits.has('berserk') ? 1.3 : 1;
    if (b.traits.has('reckless')) k *= 1.35;
    if (b.traits.has('lifeBurn')) k *= 1.5;
    if (b.traits.has('haou')) k *= 2;
    if (b.traits.has('saint')) k *= 0.5;
    if (b.traits.has('coward')) k *= 0.8;
    if (b.traits.has('giantKiller')) k *= 1 + 0.15 * Math.max(0, speciesOf(t.data).rank - speciesOf(b.data).rank);
    return k;
  }
  // After an action: 勝利の雄たけび・魂喰らい for the one who felled, 道連れ for the fallen.
  private afterFalls(b: Battler, hits: Hit[], text: string[]): void {
    for (const h of hits) {
      if (!h.ko || h.target === b || h.target.side === b.side) continue;
      if (b.data.hp > 0 && b.traits.has('victory') && b.data.hp < b.stats.hp) {
        const got = Math.min(b.stats.hp - b.data.hp, Math.floor(b.stats.hp / 4));
        b.data.hp += got;
        text.push(`${this.label(b)}の 勝利の雄たけび！ HPが ${got} かいふくした！`);
      }
      if (b.data.hp > 0 && b.traits.has('soulEater')) b.data.mp = Math.min(b.stats.mp, b.data.mp + Math.floor(b.stats.mp / 4));
      if (h.target.traits.has('lastWill') && b.data.hp > 0) {
        const dmg = Math.floor(h.target.stats.hp / 3);
        b.data.hp = Math.max(0, b.data.hp - dmg);
        text.push(`${this.label(h.target)}の 道連れ！ ${this.label(b)}に ${dmg}の ダメージ！`, ...(b.data.hp <= 0 ? [`${this.label(b)}は たおれた！`] : []));
        hits.push({ target: b, amount: dmg, ko: b.data.hp <= 0 });
      }
    }
  }
  statusSkill(b: Battler): number {
    return b.traits.has('statusUp') ? 1.5 : 1;
  }
  // Puts a status on and says so.
  private inflictOn(t: Battler, st: StatusId): string {
    const n = this.label(t);
    if (st === 'poison') { t.poison = true; return `${n}は 毒に おかされた！`; }
    if (st === 'sleep') { t.sleep = 2 + Math.floor(Math.random() * 2); return `${n}は ねむってしまった！`; }
    if (st === 'paralyze') { t.paralyze = 2 + Math.floor(Math.random() * 2); return `${n}は からだが しびれた！`; }
    if (st === 'confuse') { t.confuse = 2 + Math.floor(Math.random() * 3); return `${n}は こんらんした！`; }
    t.seal = 3;
    return `${n}の とくぎが ふうじられた！`;
  }
  // 逆境: a worn-down one hits harder.
  pressed(b: Battler): number {
    return b.traits.has('adversity') && b.data.hp <= b.stats.hp / 3 ? 1.5 : 1;
  }
  cost(b: Battler, sk: Skill): number {
    if (b.traits.has('tsukinuinochi')) return 0;
    const mp = b.traits.has('overcast') ? Math.ceil(sk.mp * 1.5) : sk.mp;
    return b.traits.has('mpSave') ? Math.ceil(mp / 2) : mp;
  }
  // 魔力過剰: a skill that costs MP does more.
  overcast(b: Battler, sk?: Skill): number {
    return sk && sk.mp > 0 && b.traits.has('overcast') ? 1.35 : 1;
  }
  defense(b: Battler, defending: Set<Battler>): number {
    return b.stats.def * (b.defUp > 0 ? 1.5 : 1) * (b.defDown > 0 ? 0.65 : 1) * (defending.has(b) ? 2 : 1);
  }

  // How much of an element's damage gets through, in points added up:
  //   the species' own (弱点 +50, 耐性 -50, 無効 -100) + the 耐性 trait (耐性 -50, 無効 -100, 吸収 -150),
  //   kept within +50 … -150, then the attacker's 貫通 adds +50 / +100 (it can go past ±0),
  //   and the rate (100 + points)% is multiplied by 使い手 (×1.3). Below -100 it heals instead, and 使い手 makes that more too.
  private elementFactor(t: Battler, el: Element, by?: Battler): { k: number; note?: string } {
    if (el === 'none') return { k: 1 };
    const r = resistOf(speciesOf(t.data));
    const own = (r.weak === el ? 50 : 0) + (r.el[el] === 'null' ? -100 : r.el[el] === 'res' ? -50 : 0);
    const trait = t.traits.has(`absorb_${el}`) ? -150 : t.traits.has(`null_${el}`) ? -100 : t.traits.has(`res_${el}`) ? -50 : 0;
    let v = Math.max(-150, Math.min(50, own + trait - (t.traits.has('chaos') ? 50 : 0)));
    const pierce = !by ? 0 : (by.traits.has(`pierce2_${el}`) ? 100 : by.traits.has(`pierce_${el}`) ? 50 : 0) + (by.traits.has('chaos') ? 50 : 0);
    const resisted = v < 0;
    v += pierce;
    const master = by?.traits.has(`master_${el}`) ? 1.3 : 1;
    const k = ((100 + v) / 100) * master;
    const through = pierce > 0 && resisted ? `${ELEMENT_NAME[el]}の 守りを つらぬいた！` : undefined;
    if (v < -100) return { k, note: `${this.label(t)}は ${ELEMENT_NAME[el]}を すいこんだ！` };
    if (v === -100) return { k: 0, note: `${this.label(t)}には まったく きいていない！` };
    if (v > 0) return { k, note: through ?? 'こうかは ばつぐんだ！' };
    if (v === 0) return { k, note: through };
    return { k, note: through ?? 'あまり きいていない…' };
  }

  // A skill's element against this one: of several, the one that does the most.
  skillFactor(t: Battler, sk: Skill | undefined, by: Battler): { k: number; note?: string; el?: Element } {
    let best: { k: number; note?: string; el?: Element } | undefined;
    for (const el of sk ? elementsOf(sk) : []) {
      const f = this.elementFactor(t, el, by);
      if (!best || f.k > best.k) best = { ...f, el };
    }
    return best ?? { k: 1 };
  }

  private blow(b: Battler, t: Battler, mult: number, defending: Set<Battler>, sk?: Skill): Hit {
    const dodge = (t.traits.has('gensou') ? 0.35 : t.traits.has('evade2') ? 0.25 : t.traits.has('evade') ? 0.12 : 0) + (t.traits.has('coward') ? 0.2 : 0);
    if (!sk?.first && Math.random() < 0.04 + dodge + Math.max(0, (t.stats.agi - b.stats.agi) / 400)) return { target: t, amount: 0, miss: true };
    const critRate = b.traits.has('kanpa') ? 1 / 2 : b.traits.has('critUp2') ? 1 / 4 : b.traits.has('critUp') ? 1 / 8 : b.side === 'ally' ? 1 / 24 : 1 / 64;
    const crit = !t.traits.has('critGuard') && (!!sk?.crit || Math.random() < critRate);
    const def = sk?.pierce ? 0 : (this.defense(t, defending) / 4) * (b.traits.has('armorBreak') ? 0.5 : 1);
    const base = crit ? this.attackPower(b, sk) : this.attackPower(b, sk) / 2 - def;
    let note = crit ? 'かいしんの いちげき！' : undefined;
    const ef = this.skillFactor(t, sk, b);
    if (sk?.elements) this.shownEl = ef.el;
    if (ef.k === 0) return this.apply(t, 0, ef.note);
    if (ef.k < 0) return this.absorbed(t, Math.round(base * mult * rnd(0.85, 1.15)), ef.note!, -ef.k);
    const el = ef.k;
    if (ef.note) note = el >= 1 ? (note ?? ef.note) : ef.note;
    const sturdy = t.traits.has('jousai') ? 0.6 : t.traits.has('sturdy2') ? 0.7 : t.traits.has('sturdy') ? 0.85 : 1;
    const extra = this.takeMult(t, false, ef.el) * this.dealMult(b, t, false) * this.overcast(b, sk);
    let dmg = Math.max(Math.random() < 0.5 ? 1 : 0, Math.round(base * mult * el * sturdy * extra * this.pressed(b) * rnd(0.85, 1.15)));
    if (dmg <= 0) dmg = 0;
    const hit = this.apply(t, dmg, note);
    this.struck.push([b, hit]);
    return hit;
  }

  // What the ones struck by blows this action do back: とげの体, 毒の体, 反撃; and 吸血 for the striker.
  private struck: Array<[Battler, Hit]> = [];
  private shownEl?: Element; // the element a skill of several last hit with (for the picture)
  private aftermath(b: Battler, defending: Set<Battler>, text: string[], hits: Hit[]): void {
    const list = this.struck;
    this.struck = [];
    const me = this.label(b);
    let drank = 0;
    for (const [, h] of list) if (!h.miss && h.amount > 0) drank += h.amount;
    if (drank > 0 && b.traits.has('vampire') && b.data.hp > 0) {
      const got = Math.min(b.stats.hp - b.data.hp, Math.max(1, Math.floor(drank / (b.traits.has('ketsumei') ? 2 : 4))));
      if (got > 0) { b.data.hp += got; text.push(`${me}は ${got} HPを すいとった！`); hits.push({ target: b, amount: -got }); }
    }
    const done = new Set<Battler>();
    for (const [, h] of list) {
      const t = h.target;
      if (h.miss || done.has(t)) continue;
      done.add(t);
      if (b.data.hp <= 0) break;
      // The thorns hurt but never finish the striker off.
      const back = t.traits.has('thorns') && h.amount > 0 ? Math.min(b.data.hp - 1, Math.max(1, Math.floor(h.amount / 5))) : 0;
      if (back > 0) {
        b.data.hp -= back;
        text.push(`${this.label(t)}の とげが ささった！ ${me}に ${back}の ダメージ！`);
        hits.push({ target: b, amount: back });
      }
      if (t.traits.has('poisonBody') && !b.poison && Math.random() < 0.3 * this.statusTake(b, 'poison')) {
        b.poison = true;
        text.push(`${me}は ${this.label(t)}の 毒に ふれて 毒に おかされた！`);
      }
      // しびれの体・眠りの香り・まどわしの体
      for (const id of t.traits) {
        const body = TRAITS[id]?.body;
        if (body && b.data.hp > 0 && !this.has(b, body.status) && Math.random() < body.chance * this.statusTake(b, body.status)) text.push(`${this.label(t)}の ${TRAITS[id].name}！ ${this.inflictOn(b, body.status)}`);
      }
      // 毒の牙 など: the striker's blow adds a status.
      for (const id of b.traits) {
        const tr = TRAITS[id];
        for (const fang of tr?.fangs ?? (tr?.fang ? [tr.fang] : [])) if (h.amount > 0 && t.data.hp > 0 && !this.has(t, fang.status) && Math.random() < fang.chance * this.statusTake(t, fang.status)) text.push(`${me}の ${TRAITS[id].name}！ ${this.inflictOn(t, fang.status)}`);
      }
      const p = t.traits.has('kagami') ? 0.8 : t.traits.has('counter2') ? 0.6 : t.traits.has('counter') ? 0.33 : 0;
      if (t.data.hp > 0 && t.sleep <= 0 && t.paralyze <= 0 && Math.random() < p) {
        const back = this.blow(t, b, 1, defending);
        this.struck = [];
        text.push(`${this.label(t)}の はんげき！`, ...this.describe(back));
        hits.push(back);
        if (b.data.hp <= 0) break;
      }
    }
  }

  // 〇吸収: the damage heals instead (half of it at -150%).
  private absorbed(t: Battler, dmg: number, note: string, rate = 0.5): Hit {
    const got = Math.min(t.stats.hp - t.data.hp, Math.max(0, Math.floor(dmg * rate)));
    t.data.hp += got;
    return { target: t, amount: -got, note };
  }

  private apply(t: Battler, dmg: number, note?: string): Hit {
    if (dmg >= t.data.hp && t.data.hp > 0 && t.traits.has('fushi') && (t.rise || t.braced < 2)) {
      if (!t.rise) t.braced++;
      t.rise = true;
      dmg = t.data.hp - 1;
      note = `${this.label(t)}は ほのおに つつまれた…！`;
    }
    // くいしばり: once a battle it holds on with 1 HP.
    const holds = t.traits.has('fujimi') ? 3 : t.traits.has('tough2') ? 2 : t.traits.has('tough') ? 1 : 0;
    if (dmg >= t.data.hp && t.data.hp > 1 && t.braced < holds) {
      t.braced++;
      dmg = t.data.hp - 1;
      note = `${this.label(t)}は くいしばって たえた！`;
    }
    t.data.hp = Math.max(0, t.data.hp - dmg);
    if (dmg > 0 && t.sleep > 0 && Math.random() < 0.5) t.sleep = 0;
    return { target: t, amount: dmg, ko: t.data.hp <= 0, note };
  }

  // A healing skill used outside a battle: the same strength and MP as in one.
  castOutside(b: Battler, skill: string, target?: Battler): Step {
    return this.perform(b, { kind: 'skill', skill, target }, new Set());
  }

  // かばう: who is struck instead of `t` (itself when no one steps in). `wide`: by something that hits them all.
  private shield(b: Battler, t: Battler, wide = false): Battler {
    if (t.side === b.side) return t;
    return this.covers.find((c) => c.by.side === t.side && c.by !== t && (c.all || !wide) && c.by.data.hp > 0 && c.by.sleep <= 0 && c.by.paralyze <= 0 && !this.covers.some((x) => x.by === t))?.by ?? t;
  }

  private perform(b: Battler, act: Action, defending: Set<Battler>): Step {
    const name = this.label(b);
    const foes = this.alive(b.side === 'ally' ? 'enemy' : 'ally');
    const friends = this.alive(b.side);
    const retarget = (t: Battler | undefined, pool: Battler[]) => (t && t.data.hp > 0 ? t : pool[Math.floor(Math.random() * pool.length)]);
    const saved: string[] = [];
    const shield = (t: Battler, wide = false): Battler => {
      const by = this.shield(b, t, wide);
      const said = `${this.label(by)}が ${wide ? 'みんな' : this.label(t)}を かばった！`;
      if (by !== t && !saved.includes(said)) saved.push(said);
      return by;
    };

    this.struck = [];
    this.shownEl = undefined;
    if (act.kind === 'attack') {
      const t = shield(retarget(act.target, foes));
      const hit = this.blow(b, t, 1, defending);
      const text = [`${name}の こうげき！`, ...saved, ...this.describe(hit)];
      const hits = [hit];
      this.aftermath(b, defending, text, hits);
      this.afterFalls(b, hits, text);
      return { text, actor: b, fx: 'blow', hits };
    }

    if (act.kind !== 'skill') return { text: [], fx: 'none' };
    const sk: Skill = SKILLS[act.skill];
    if (b.seal > 0 || b.data.mp < this.cost(b, sk)) {
      if (b.seal > 0) {
        const t = shield(retarget(act.target && sk.target === 'enemy' ? act.target : undefined, foes));
        const hit = this.blow(b, t, 1, defending);
        const text = [`${name}は とくぎを ふうじられている！`, `${name}の こうげき！`, ...saved, ...this.describe(hit)];
        const hits = [hit];
        this.aftermath(b, defending, text, hits);
        return { text, actor: b, fx: 'blow', hits };
      }
      const t = shield(retarget(undefined, foes));
      const hit = this.blow(b, t, 1, defending);
      const text = [`${name}の こうげき！`, ...saved, ...this.describe(hit)];
      const hits = [hit];
      this.aftermath(b, defending, text, hits);
      return { text, actor: b, fx: 'blow', hits };
    }
    b.data.mp -= this.cost(b, sk);
    const text = [`${name}は ${sk.name}を つかった！`];
    const hits: Hit[] = [];
    if (sk.cover) {
      this.covers.push({ by: b, all: sk.cover === 'all' });
      return { text: [...text, `${name}は みんなの 前に 立ちはだかった！`], actor: b, fx: 'defend', skill: sk.id };
    }
    if (sk.kind === 'revive') {
      const side = b.side === 'ally' ? this.allies : this.enemies;
      const t = act.target && act.target.data.hp <= 0 ? act.target : side.find((f) => f.data.hp <= 0);
      if (!t) return { text: [...text, 'しかし なにも おこらなかった。'], actor: b, fx: 'heal', skill: sk.id, hits: [] };
      const hp = Math.max(1, Math.floor(t.stats.hp * sk.power));
      t.data.hp = hp;
      this.cureAll(t);
      return { text: [...text, `${this.label(t)}が 生きかえった！`], actor: b, fx: 'heal', element: 'heal', skill: sk.id, revived: t, hits: [{ target: t, amount: -hp }] };
    }
    if (sk.hits) {
      for (let i = 0; i < sk.hits; i++) {
        const pool = this.alive(b.side === 'ally' ? 'enemy' : 'ally');
        if (!pool.length) break;
        hits.push(this.blow(b, shield(pool[Math.floor(Math.random() * pool.length)]), sk.power, defending, sk));
      }
      text.push(...saved);
      for (const h of hits) text.push(...this.describe(h));
      this.aftermath(b, defending, text, hits);
      this.afterFalls(b, hits, text);
      return { text, actor: b, fx: 'blow', element: this.shownEl ?? sk.element, skill: sk.id, hits };
    }
    if (sk.selfDestruct) {
      const power = b.data.hp;
      b.data.hp = 0;
      for (const t of foes) hits.push(this.apply(t, Math.round(power * this.takeMult(t, false) * rnd(0.9, 1.1))));
      for (const h of hits) text.push(...this.describe(h));
      text.push(`${name}は たおれた！`);
      hits.push({ target: b, amount: power, ko: true });
      return { text, actor: b, fx: 'blow', skill: sk.id, hits };
    }
    const targets =
      sk.target === 'enemy' ? [retarget(act.target, foes)] :
      sk.target === 'enemies' ? foes :
      sk.target === 'ally' ? [retarget(act.target, friends)] :
      sk.target === 'allies' ? friends : [b];

    const wide = sk.target === 'enemies';
    for (const meant of targets) {
      // (of what hits them all, only the damage can be taken for a friend, and it is halved)
      const t = wide && sk.kind !== 'physical' && sk.kind !== 'magic' ? meant : shield(meant, wide);
      const part = wide && t !== meant ? 0.5 : 1;
      if (t.side !== b.side && t.data.hp <= 0) continue;
      if (sk.kind === 'physical') {
        hits.push(this.blow(b, t, sk.power * part, defending, sk));
      } else if (sk.kind === 'magic') {
        // A breath goes by the user's attack, and the spell traits do not touch it.
        let mult = sk.breath ? (1 + this.attackPower(b) / 60) * this.pressed(b) : (1 + b.stats.wis / 60) * (b.traits.has('madou') ? 1.8 : b.traits.has('magicUp2') ? 1.5 : b.traits.has('magicUp') ? 1.25 : 1) * this.pressed(b);
        mult *= part;
        const ef = this.skillFactor(t, sk, b);
        if (sk.elements) this.shownEl = ef.el;
        if (ef.k < 0) { hits.push(this.absorbed(t, Math.round(sk.power * mult), ef.note!, -ef.k)); continue; }
        mult *= ef.k * this.takeMult(t, true, ef.el) * this.dealMult(b, t, true) * this.overcast(b, sk);
        mult *= t.traits.has('jousai') ? 0.6 : t.traits.has('mguard2') ? 0.7 : t.traits.has('mguard') ? 0.85 : 1;
        if (t.mdefUp > 0) mult *= 0.6;
        const note = ef.note;
        if (defending.has(t)) mult *= 0.6;
        const hit = this.apply(t, Math.round(sk.power * mult * rnd(0.88, 1.12)), note);
        // 魔法返し
        if (t.traits.has('mreturn') && hit.amount > 0 && b.data.hp > 1) {
          const back = Math.min(b.data.hp - 1, Math.max(1, Math.floor(hit.amount / (t.traits.has('kagami') ? 2 : 4))));
          b.data.hp -= back;
          text.push(`${this.label(t)}の 魔法返し！ ${name}に ${back}の ダメージ！`);
        }
        if (sk.inflict && t.data.hp > 0 && Math.random() < sk.inflict.chance * this.statusTake(t, sk.inflict.status) * this.statusSkill(b) * (1 + (b.stats.wis - t.stats.wis) / 80)) {
          hit.after = sk.inflict.status === 'sleep' && sk.element === 'ice' ? (this.inflictOn(t, 'sleep'), `${this.label(t)}は こおりついて うごけない！`) : this.inflictOn(t, sk.inflict.status);
        }
        hits.push(hit);
      } else if (sk.kind === 'mpdrain') {
        const got = Math.min(t.data.mp, Math.round(sk.power * (1 + b.stats.wis / 40) * rnd(0.85, 1.15)));
        t.data.mp -= got;
        b.data.mp = Math.min(b.stats.mp, b.data.mp + got);
        hits.push({ target: t, amount: 0, note: got > 0 ? `${this.label(t)}の MPを ${got} すいとった！` : `${this.label(t)}には MPが ない！` });
      } else if (sk.kind === 'heal') {
        const amount = Math.min(t.stats.hp - t.data.hp, Math.round(sk.power * (1 + b.stats.wis / 50) * (b.traits.has('jibo') ? 1.8 : b.traits.has('healUp') ? 1.3 : 1) * (b.traits.has('saint') ? 1.6 : 1) * this.overcast(b, sk) * rnd(0.9, 1.1)));
        t.data.hp += amount;
        const cured = (sk.cures || sk.id === 'meisou') && this.ailing(t);
        if (cured) this.cureAll(t);
        hits.push({ target: t, amount: -amount, note: cured ? `${this.label(t)}の 状態異常が なおった！` : amount <= 0 ? `${this.label(t)}の HPは まんたんだ。` : undefined });
      } else if (sk.kind === 'cure') {
        const had = this.ailing(t);
        this.cureAll(t);
        hits.push({ target: t, amount: 0, note: had ? `${this.label(t)}の 状態異常が なおった！` : `${this.label(t)}は なんともない。` });
      } else if (sk.buffs) {
        const up = sk.kind === 'buff';
        for (const k of sk.buffs) t[`${k}${up ? 'Up' : 'Down'}`] = 3;
        hits.push({ target: t, amount: 0, note: `${this.label(t)}の 攻撃・守り・素早さが ${up ? 'あがった' : 'さがった'}！` });
      } else if (sk.kind === 'buff') {
        if (sk.buff === 'atk') t.atkUp = 3;
        else if (sk.buff === 'mdef') t.mdefUp = 3;
        else if (sk.buff === 'agi') t.agiUp = 3;
        else if (sk.buff === 'regen') t.regenT = 5;
        else t.defUp = 3;
        const said = sk.buff === 'mdef' ? `${this.label(t)}を 魔法の かべが つつんだ！` : sk.buff === 'regen' ? `${this.label(t)}を いのりの 光が つつんだ！` : `${this.label(t)}の ${sk.buff === 'atk' ? '攻撃力' : sk.buff === 'agi' ? '素早さ' : '守備力'}が あがった！`;
        hits.push({ target: t, amount: 0, note: said });
      } else if (sk.kind === 'debuff') {
        if (sk.buff === 'atk') t.atkDown = 3;
        else if (sk.buff === 'agi') t.agiDown = 3;
        else t.defDown = 3;
        hits.push({ target: t, amount: 0, note: `${this.label(t)}の ${sk.buff === 'atk' ? '攻撃力' : sk.buff === 'agi' ? '素早さ' : '守備力'}が さがった！` });
      } else if (sk.kind === 'status' && sk.sure) {
        const put = sk.sure.filter((st) => this.statusTake(t, st) > 0);
        hits.push({ target: t, amount: 0, note: put.length ? put.map((st) => this.inflictOn(t, st)).join('\n') : `${this.label(t)}には まったく きかない！` });
      } else if (sk.kind === 'status') {
        const st = sk.status!;
        const take = this.statusTake(t, st);
        const ok = take > 0 && Math.random() < sk.power * take * this.statusSkill(b) * (1 + (b.stats.wis - t.stats.wis) / 80);
        const shrug = `${this.label(t)}には ${STATUS_NAME[st]}が きかない！`;
        if (st === 'poison') {
          const hit = this.blow(b, t, 0.6, defending);
          if (ok && t.data.hp > 0 && !hit.miss) hit.note = this.inflictOn(t, 'poison');
          else if (take === 0 && !hit.miss) hit.note = shrug;
          hits.push(hit);
        } else {
          const note = ok ? this.inflictOn(t, st) : take === 0 ? shrug : undefined;
          hits.push({ target: t, amount: 0, miss: !ok && take > 0, note });
        }
      }
    }
    text.push(...saved);
    // A blow that also adds a status, or lowers the one hit.
    if ((sk.kind === 'physical' && sk.inflict) || sk.lower) {
      for (const h of hits) {
        const t = h.target;
        if (h.miss || h.amount <= 0 || t.data.hp <= 0) continue;
        if (sk.lower) { if (sk.lower === 'def') t.defDown = 3; else if (sk.lower === 'agi') t.agiDown = 3; else t.atkDown = 3; h.after = `${this.label(t)}の ${sk.lower === 'def' ? '守備力' : sk.lower === 'agi' ? '素早さ' : '攻撃力'}が さがった！`; }
        else if (sk.inflict && Math.random() < sk.inflict.chance * this.statusTake(t, sk.inflict.status) * this.statusSkill(b)) h.after = this.inflictOn(t, sk.inflict.status);
      }
    }
    if (sk.sure && sk.kind !== 'status') {
      for (const h of hits) {
        if (h.miss || h.amount <= 0 || h.target.data.hp <= 0) continue;
        h.after = sk.sure.map((st) => (this.statusTake(h.target, st) > 0 ? this.inflictOn(h.target, st) : `${this.label(h.target)}には ${STATUS_NAME[st]}が きかない！`)).join('\n');
      }
    }
    if (sk.drain) {
      const got = Math.min(b.stats.hp - b.data.hp, Math.floor(hits.reduce((n, h) => n + (h.miss ? 0 : h.amount), 0) / 2));
      if (got > 0) {
        b.data.hp += got;
        text.push(`${name}の HPが ${got} かいふくした！`);
      }
    }
    if (sk.recoil) {
      const recoil = Math.max(1, Math.floor(hits.reduce((n, h) => n + Math.max(0, h.amount), 0) * sk.recoil));
      b.data.hp = Math.max(1, b.data.hp - recoil);
      text.push(`${name}は 反動で ${recoil}の ダメージを うけた！`);
    }
    for (const h of hits) text.push(...this.describe(h));
    this.aftermath(b, defending, text, hits);
    this.afterFalls(b, hits, text);
    const fx: Step['fx'] = sk.kind === 'physical' ? 'blow' : sk.kind === 'magic' || sk.kind === 'mpdrain' ? 'magic' : sk.kind === 'heal' || sk.kind === 'cure' ? 'heal' : sk.kind === 'buff' ? 'buff' : 'status';
    return { text, actor: b, fx, element: this.shownEl ?? sk.element, skill: sk.id, hits };
  }

  private describe(h: Hit): string[] {
    const n = this.label(h.target);
    const out: string[] = [];
    if (h.note && h.amount !== 0) out.push(h.note);
    if (h.miss) out.push(`ミス！ ${n}は ひらりと かわした！`);
    else if (h.amount > 0) out.push(`${n}に ${h.amount}の ダメージ！`);
    else if (h.amount < 0) out.push(`${n}の HPが ${-h.amount} かいふくした！`);
    else if (!h.note) out.push(`${n}には ダメージを あたえられない！`);
    if (h.note && h.amount === 0) out.push(...h.note.split('\n'));
    if (h.after && !h.ko) out.push(...h.after.split('\n'));
    if (h.ko) out.push(h.target.side === 'enemy' ? `${n}を たおした！` : `${n}は 力つきた…`);
    return out;
  }

  // --- items (the tamer's own turn) ---------------------------------------------------
  useItem(id: string, target?: Battler): Step {
    const it = ITEMS[id];
    const text = [`テイマーは ${it.name}を つかった！`];
    const e = it.effect;
    if (e.kind === 'escape') {
      if (this.boss) return { text: [...text, 'しかし ぬしの前からは にげられない！'], fx: 'item' };
      return { text: [...text, 'けむりに まぎれて にげだした！'], fx: 'run' };
    }
    if (e.kind === 'lure') {
      this.lure = Math.max(this.lure, e.rate);
      // Thrown to the one being scouted, or to all of them when used by itself.
      if (target) return { text: [`テイマーは ${it.name}を なげた！`, `${this.label(target)}は おいしそうに たべている！`], fx: 'treat', color: e.color, hits: [{ target, amount: 0 }] };
      return { text: [...text, e.rate >= 5 ? 'ふしぎな かおりが あたりに みちる…' : e.rate >= 3 ? 'おいしそうな においが あたりに ひろがる…' : 'あまい かおりが あたりに ただよう…', 'まものたちが こちらを 気にしている！'], fx: 'treat', color: e.color, hits: this.alive('enemy').map((t) => ({ target: t, amount: 0 })) };
    }
    if (!target) return { text, fx: 'item' };
    const n = this.label(target);
    if (e.kind === 'revive') {
      if (target.data.hp > 0) return { text: [...text, 'しかし なにも おこらなかった。'], fx: 'item' };
      const hp = Math.max(1, Math.floor(target.stats.hp * e.ratio));
      target.data.hp = hp;
      this.cureAll(target);
      return { text: [...text, `${n}が 生きかえった！`], fx: 'heal', revived: target, hits: [{ target, amount: -hp }] };
    }
    if (target.data.hp <= 0) return { text: [...text, 'しかし なにも おこらなかった。'], fx: 'item' };
    if (e.kind === 'heal') {
      const amount = Math.min(target.stats.hp - target.data.hp, e.amount);
      target.data.hp += amount;
      return { text: [...text, `${n}の HPが ${amount} かいふくした！`], fx: 'heal', hits: [{ target, amount: -amount }] };
    }
    if (e.kind === 'mp') {
      const amount = Math.min(target.stats.mp - target.data.mp, e.amount);
      target.data.mp += amount;
      return { text: [...text, `${n}の MPが ${amount} かいふくした！`], fx: 'heal', hits: [{ target, amount: 0 }] };
    }
    if (e.kind === 'cure') {
      const had = e.status === 'all' ? this.ailing(target) : e.status === 'poison' ? target.poison : target[e.status] > 0;
      if (e.status === 'all') this.cureAll(target);
      else if (e.status === 'poison') target.poison = false;
      else target[e.status] = 0;
      const said = e.status === 'all' ? '状態異常が なおった' : e.status === 'poison' ? '毒が きえた' : e.status === 'sleep' ? '目が さめた' : `${STATUS_NAME[e.status]}が なおった`;
      return { text: [...text, had ? `${n}の ${said}！` : 'しかし なにも おこらなかった。'], fx: had ? 'heal' : 'item', hits: [{ target, amount: 0 }] };
    }
    return { text: [...text, 'しかし なにも おこらなかった。'], fx: 'item' };
  }

  // --- scouting -----------------------------------------------------------------------
  // Every ally shows its strength to the wild monster chosen; the harder they hit,
  // and the more the target is worn down, the likelier it is to join.
  // (`lure`: as if an item that good were in effect)
  private scoutChance(target: Battler, lure = 1): number {
    const power = this.alive('ally').reduce((n, b) => n + this.attackPower(b), 0);
    const rank = speciesOf(target.data).rank;
    const worn = 1 - target.data.hp / target.stats.hp;
    const charm = this.alive('ally').some((b) => b.traits.has('charisma')) ? 1.3 : 1;
    // (the HP a key's room adds does not make it harder to win over)
    const base = (power / ((target.stats.hp - (target.data.bonus?.hp ?? 0)) * 1.4)) * (0.5 + worn) / rank;
    const help = Math.max(this.lure, lure) * charm * this.boon.scout;
    // ★4 all but never come along, however strong the party: one in a hundred at best without something to help.
    if (rank >= 4) return Math.max(0.002, Math.min(0.08, Math.min(1, base) * 0.01 * help));
    return Math.max(0.03, Math.min(0.95, base * help));
  }
  // How it takes to the party: a rough idea of the chance.
  scoutMood(target: Battler, lure = 1): string {
    const p = this.scoutChance(target, lure);
    if (speciesOf(target.data).rank >= 4) return p >= 0.03 ? '気位が 高いが ほんの 少し 気にしている…' : 'とても 気位が 高く まるで 相手にしていない…';
    return p >= 0.6 ? 'こちらに 興味しんしんだ！' : p >= 0.3 ? 'こちらの 様子を うかがっている…' : p >= 0.12 ? 'まだ 警戒しているようだ…' : 'まるで 相手にしていない…';
  }
  scout(target: Battler): TurnResult {
    const steps: Step[] = [];
    if (this.boss || this.spar) {
      steps.push({ text: [this.boss ? 'ぬしは 仲間に ならない！' : 'ほかの人の まものは さそえない！'], fx: 'none' });
      return { steps, outcome: 'none' };
    }
    const p = this.scoutChance(target);
    // The chance is cut into three heartbeats, each passed with its cube root: all three passed is the same chance as
    // before, and where it falls short shows how near it came.
    const label = this.label(target);
    const q = Math.cbrt(p);
    let beats = 0;
    while (beats < 3 && Math.random() < q) beats++;
    const mood = this.scoutMood(target);
    steps.push({ text: [`${label}を スカウトした！`, 'なかまたちが 力を見せつける！'], fx: 'scoutShow', hits: [{ target, amount: 0 }] });
    steps.push({ text: [`${label}は ${mood}`], fx: 'scoutBeat', beats, hits: [{ target, amount: 0 }] });
    if (beats === 3) {
      this.scouted = target.data;
      target.data.hp = Math.max(1, target.data.hp);
      steps.push({ text: [`${target.data.name}は こころを ひらいた！`, 'うれしそうに こちらへ かけよってくる！'], fx: 'scoutJoin', hits: [{ target, amount: 0 }] });
      return { steps, outcome: 'scouted' };
    }
    const miss = beats === 2 ? `${label}は 少し まよったが…` : '';
    steps.push({ text: [miss || `${label}は ぷいっと 目を そらした…`, ...(miss ? ['ぷいっと 目を そらした…'] : [])], fx: 'scoutFail', hits: [{ target, amount: 0 }] });
    return { steps, outcome: 'none' };
  }

  // Experience and gold for a won battle.
  rewards(): { exp: number; gold: number } {
    let exp = 0;
    let gold = 0;
    for (const e of this.enemies) {
      const r = speciesOf(e.data).rank;
      // (what a level asks for climbs faster than this would: the deeper lands' monsters give more besides)
      const deep = 1 + Math.min(DEEP_EXP, Math.max(0, e.data.level - 3) / 8);
      const size = sizeOf(speciesOf(e.data)); // (a big one is worth as many as its places)
      exp += Math.floor(size * (6 + e.data.level * 5) * (0.6 + r * 0.4) * (this.boss ? 2 : this.spar ? deep * 1.5 : deep));
      gold += Math.floor(size * (3 + e.data.level * 2) * (0.5 + r * 0.5));
    }
    const any = (id: string) => this.allies.some((b) => b.traits.has(id));
    gold = Math.floor(gold * this.boon.gold * (any('houjou') ? 2 : any('greed2') ? 1.5 : any('greed') ? 1.2 : 1));
    exp = Math.floor(exp * this.boon.exp * (any('houjou') ? 2 : any('scholar2') ? 1.5 : any('scholar') ? 1.2 : 1));
    return { exp, gold };
  }
  // 宝さがし・宝の目: how much likelier a drop is.
  get dropRate(): number {
    return this.allies.some((b) => b.traits.has('houjou')) ? 2.5 : this.allies.some((b) => b.traits.has('treasure2')) ? 2 : this.allies.some((b) => b.traits.has('treasure')) ? 1.5 : 1;
  }
}
