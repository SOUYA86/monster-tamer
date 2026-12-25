import { SKILLS, type Skill, type StatusId } from './data';
import { type Tactic, skillsOf } from './Monster';
import type { Action, Battle, Battler } from './Battle';

// How the party fights when it is left to its tactics. What each could do is weighed by what it would bring about, all in one
// measure: 1 is about the worth of one foe's whole HP. They settle it together, so two do not go for a foe one would fell,
// or both heal the same friend. (The monsters they meet do not think this far: Battle.choose.)

interface Style { support: number; heal: number; thrift: number }
const STYLE: Record<Tactic, Style> = {
  free: { support: 1, heal: 1, thrift: 1 },
  attack: { support: 0.5, heal: 0.6, thrift: 0.3 },
  save: { support: 1, heal: 1, thrift: 1 },
  heal: { support: 0.8, heal: 3, thrift: 1 },
};
const NOBODY = new Set<Battler>();

const speed = (b: Battler): number =>
  b.stats.agi * (b.agiUp > 0 ? 1.5 : 1) * (b.agiDown > 0 ? 0.6 : 1) + (b.traits.has('quick2') ? 330 : b.traits.has('quick') ? b.stats.agi * 0.55 + 22 : 0) - (b.traits.has('rearguard') ? 1e6 : 0);
const moves = (b: Battler): number => 1 + (b.traits.has('raisoku') ? 1 : b.traits.has('kageboushi') ? 0.7 : b.traits.has('double2') ? 0.4 : b.traits.has('double') ? 0.2 : 0);
const helpless = (b: Battler): boolean => b.sleep > 0 || b.paralyze > 0;
// How many more times it would hold on when brought down.
const lives = (b: Battler): number =>
  Math.max(0, Math.max(b.traits.has('fushi') ? 2 : 0, b.data.hp > 1 ? (b.traits.has('fujimi') ? 3 : b.traits.has('tough2') ? 2 : b.traits.has('tough') ? 1 : 0) : 0) - b.braced);

// The damage to expect of one hit (below 0: it would heal the one hit).
function expected(bt: Battle, a: Battler, t: Battler, sk: Skill | null): number {
  if (sk?.selfDestruct) return a.data.hp * bt.takeMult(t, false);
  const f = bt.skillFactor(t, sk ?? undefined, a);
  const much = f.k * bt.takeMult(t, sk?.kind === 'magic', f.k ? f.el : undefined) * bt.dealMult(a, t, sk?.kind === 'magic') * bt.overcast(a, sk ?? undefined) * bt.pressed(a);
  const has = (id: string) => t.traits.has(id);
  if (sk?.kind === 'magic') {
    const mind = sk.breath ? 1 + bt.attackPower(a) / 60 : (1 + a.stats.wis / 60) * (a.traits.has('madou') ? 1.8 : a.traits.has('magicUp2') ? 1.5 : a.traits.has('magicUp') ? 1.25 : 1);
    return sk.power * mind * much * (has('jousai') ? 0.6 : has('mguard2') ? 0.7 : has('mguard') ? 0.85 : 1) * (t.mdefUp > 0 ? 0.6 : 1);
  }
  const p = bt.attackPower(a, sk ?? undefined);
  const crit = has('critGuard') ? 0 : sk?.crit ? 1 : a.traits.has('kanpa') ? 1 / 2 : a.traits.has('critUp2') ? 1 / 4 : a.traits.has('critUp') ? 1 / 8 : a.side === 'ally' ? 1 / 24 : 1 / 64;
  const plain = Math.max(0.5, p / 2 - (sk?.pierce ? 0 : (bt.defense(t, NOBODY) / 4) * (a.traits.has('armorBreak') ? 0.5 : 1)));
  const miss = sk?.first ? 0 : Math.min(0.9, 0.04 + (has('gensou') ? 0.35 : has('evade2') ? 0.25 : has('evade') ? 0.12 : 0) + (has('coward') ? 0.2 : 0) + Math.max(0, (t.stats.agi - a.stats.agi) / 400));
  return (crit * p + (1 - crit) * plain) * (sk?.kind === 'status' ? 0.6 : sk?.power ?? 1) * much * (has('jousai') ? 0.6 : has('sturdy2') ? 0.7 : has('sturdy') ? 0.85 : 1) * (1 - miss);
}
const strikes = (sk: Skill): boolean => sk.kind === 'physical' || sk.kind === 'magic';

// What one foe is likely to do to each of ours in a turn (`wide`: the part of it that strikes them all at once).
function menace(bt: Battle, f: Battler, ours: Battler[]): { all: number[]; wide: number[] } {
  const n = ours.length;
  const plain = ours.map((a) => expected(bt, f, a, null) / n);
  let best: number[] | null = null;
  let top = 0;
  let wide = false;
  if (f.seal <= 0) for (const id of skillsOf(f.data)) {
    const sk = SKILLS[id];
    if (!strikes(sk) || sk.selfDestruct || bt.cost(f, sk) > f.data.mp) continue;
    const d = ours.map((a) => Math.max(0, expected(bt, f, a, sk)) * (sk.hits ? sk.hits / n : sk.target === 'enemies' ? 1 : 1 / n));
    const sum = d.reduce((x, y) => x + y, 0);
    if (sum > top) { top = sum; best = d; wide = !sk.hits && sk.target === 'enemies'; }
  }
  return { all: plain.map((x, i) => (best ? x * 0.55 + best[i] * 0.45 : x) * moves(f)), wide: plain.map((_, i) => (best && wide ? best[i] * 0.45 * moves(f) : 0)) };
}

interface Option { act: Action; worth: number; mp: number; deal: Array<[Battler, number]>; done?: string; next?: Map<Battler, number>; mend?: Array<[Battler, number]> }

export function planAllies(bt: Battle, who: Battler[]): Map<Battler, Action> {
  const plan = new Map<Battler, Action>();
  const foes = bt.alive('enemy');
  const ours = bt.alive('ally');
  if (!foes.length || !who.length) return plan;
  const fallen = bt.allies.filter((a) => a.data.hp <= 0);
  const left = new Map<Battler, number>();
  const hp = new Map<Battler, number>();
  const reset = () => { for (const f of foes) left.set(f, f.data.hp); for (const a of ours) hp.set(a, a.data.hp); };
  reset();

  // What is coming: from each foe, and at each of ours.
  const threat = foes.map((f) => menace(bt, f, ours));
  const harm = threat.map((t) => t.all);
  const now = (i: number) => (helpless(foes[i]) ? 0 : foes[i].confuse > 0 ? 0.6 : 1);
  const coming = new Map(ours.map((a, j) => [a, harm.reduce((s, h, i) => s + h[j] * now(i), 0)]));
  // (each foe's share of the danger: 1 is the average)
  const bite = harm.map((h) => h.reduce((s, x, j) => s + Math.min(1, x / ours[j].stats.hp), 0));
  const sum = bite.reduce((x, y) => x + y, 0);
  const weight = new Map(foes.map((f, i) => [f, 0.75 + 0.25 * (sum > 0 ? (bite[i] / sum) * foes.length : 1)]));

  const usable = (b: Battler): Skill[] =>
    b.seal > 0 ? [] : skillsOf(b.data).map((id) => SKILLS[id]).filter((sk) => sk.kind !== 'field' && (b.data.tactic === 'save' ? bt.cost(b, sk) === 0 : bt.cost(b, sk) <= b.data.mp));

  const blows = (a: Battler): Option[] => {
    const out: Option[] = [];
    const standing = foes.filter((f) => left.get(f)! > 0);
    const list = standing.length ? standing : foes;
    for (const sk of [null, ...usable(a).filter(strikes)]) {
      const d = list.map((f) => expected(bt, a, f, sk));
      let act: Action;
      const deal: Array<[Battler, number]> = [];
      const gain = (f: Battler, x: number) => {
        const rest = Math.max(1, left.get(f)!);
        // (the last sliver may be left standing by the dice: a kill counts in full only with some to spare)
        const kill = Math.max(0, Math.min(1, (x / rest - 0.9) / 0.2));
        return weight.get(f)! * (Math.max(-1, Math.min(1, x / rest)) * (0.35 + 0.65 * (rest / f.stats.hp)) + kill * (lives(f) ? 0.3 : 0.8));
      };
      if (sk && (sk.hits || sk.target === 'enemies')) {
        act = { kind: 'skill', skill: sk.id };
        list.forEach((f, i) => deal.push([f, sk.hits ? (d[i] * sk.hits) / list.length : d[i]]));
      } else {
        let k = 0;
        list.forEach((f, i) => { if (gain(f, d[i]) > gain(list[k], d[k])) k = i; });
        act = sk ? { kind: 'skill', skill: sk.id, target: list[k] } : { kind: 'attack', target: list[k] };
        deal.push([list[k], d[k]]);
      }
      let worth = deal.reduce((s, [f, x]) => s + gain(f, x), 0);
      if (sk) {
        if (sk.inflict || sk.sure) for (const [f, x] of deal) if (x < left.get(f)!) worth += 0.35 * (sk.inflict ? Math.min(1, sk.inflict.chance) : 1) * bt.statusTake(f, sk.inflict?.status ?? sk.sure![0]) / Math.max(1, sk.hits ?? 1);
        if (sk.lower) for (const [f, x] of deal) if (x < left.get(f)!) worth += 0.08;
        if (sk.drain) worth += 0.4 * Math.min(1 - a.data.hp / a.stats.hp, deal.reduce((s, [, x]) => s + x, 0) / 2 / a.stats.hp);
        if (sk.recoil) { const back = deal.reduce((s, [f, x]) => s + Math.min(x, left.get(f)!), 0) * sk.recoil; worth -= 0.5 * Math.min(1, back / Math.max(1, a.data.hp)); }
        // (itself for them: only when it is about to fall anyway, or it ends the fight with someone standing)
        if (sk.selfDestruct) worth -= ours.length > 1 && list.every((f) => expected(bt, a, f, sk) >= left.get(f)! * 1.12) ? 0.9 : 1.5 + 2 * (a.data.hp / a.stats.hp);
      }
      out.push({ act, worth, mp: sk ? bt.cost(a, sk) : 0, deal });
    }
    return out;
  };

  // First, as if everyone struck: would that be the end of it? And if not, about how many turns more?
  const order = who.filter((b) => !helpless(b)).sort((x, y) => speed(y) - speed(x));
  const total = foes.reduce((s, f) => s + f.data.hp / f.stats.hp, 0);
  const thrifty = (a: Battler, list: Option[], ease: number): Option => {
    const style = STYLE[a.data.tactic];
    const price = (o: Option) => (o.mp / Math.max(1, a.stats.mp)) * style.thrift * ((bt.boss ? 0.15 : 0.4) + 9 * ease) * (bt.boss ? 1 : a.data.mp < a.stats.mp * 0.35 ? 1.6 : 1);
    return list.reduce((b, o) => (o.worth - price(o) > b.worth - price(b) ? o : b));
  };
  const strikeAll = (ease: number) => {
    reset();
    const picks: Array<[Battler, Option]> = [];
    for (const a of order) {
      const o = thrifty(a, blows(a), ease);
      for (const [f, x] of o.deal) left.set(f, left.get(f)! - x);
      picks.push([a, o]);
    }
    return picks;
  };
  strikeAll(0);
  const after = foes.reduce((s, f) => s + Math.max(0, left.get(f)!) / f.stats.hp, 0);
  const share = Math.max(0.02, (total - after) * (ours.length / Math.max(1, order.length)));
  const turns = Math.min(12, Math.max(1, total / share));
  // How hard it is: the part of the party's HP it would cost to fight it out.
  const peril = Math.min(1, ([...coming.values()].reduce((x, y) => x + y, 0) / ours.reduce((s, a) => s + a.data.hp, 0)) * (turns * 0.6 + 0.4));
  const ease = bt.boss ? 0 : 1 - peril; // (nothing to save for once it is the boss)
  const all = strikeAll(ease);
  if (foes.every((f) => left.get(f)! <= -0.04 * f.data.hp && !lives(f))) {
    for (const [a, o] of all) plan.set(a, o.act);
    return plan;
  }
  reset();

  // Otherwise each weighs what else there is to do.
  const risk = (a: Battler, h: number) => { const c = coming.get(a)!; return Math.max(0, Math.min(1, 1.25 - h / Math.max(1, c * 1.3))) * (lives(a) ? 0.5 : 1); };
  const done = new Set<string>();
  const physical = (b: Battler) => { const s = skillsOf(b.data).map((id) => SKILLS[id]).filter(strikes); return s.some((k) => k.kind === 'magic' && !k.breath) && b.stats.wis > b.stats.atk ? 0.25 : 1; };
  const rest = Math.min(3, turns) - 1; // turns a change for the better would last
  // (one who may stand before the rest settles first: how the others heal goes by it)
  const covers = (b: Battler) => Number(usable(b).some((sk) => sk.cover));
  for (const a of [...order].sort((x, y) => covers(y) - covers(x))) {
    const style = STYLE[a.data.tactic];
    const list = blows(a);
    const add = (sk: Skill, worth: number, extra: Partial<Option> = {}, target?: Battler) => { if (worth > 0.05) list.push({ act: { kind: 'skill', skill: sk.id, target }, worth, mp: bt.cost(a, sk), deal: [], ...extra }); };
    const last = speed(a) < Math.max(...foes.map(speed));
    for (const sk of usable(a)) {
      const wide = sk.target === 'allies' || sk.target === 'enemies';
      if (sk.cover) {
        if (ours.length < 2 || bt.covers.length || done.has('cover')) continue;
        const { worth, next } = standBefore(a, sk.cover === 'all');
        add(sk, worth * Math.min(1.5, style.heal), { done: 'cover', next });
      } else if (sk.kind === 'revive') {
        const t = fallen.filter((x) => !done.has(`up${x.data.uid}`)).sort((x, y) => y.stats.atk + y.stats.wis - x.stats.atk - x.stats.wis)[0];
        if (t) add(sk, (1.5 + sk.power * 0.8) * Math.max(style.heal, 0.9), { done: `up${t.data.uid}` }, t);
      } else if (sk.kind === 'heal') {
        const much = sk.power * (1 + a.stats.wis / 50) * (a.traits.has('jibo') ? 1.8 : a.traits.has('healUp') ? 1.3 : 1) * (a.traits.has('saint') ? 1.6 : 1) * bt.overcast(a, sk);
        const good = (t: Battler) => {
          const h = hp.get(t)!;
          const got = Math.min(t.stats.hp - h, much);
          return got <= 0 ? 0 : 1.7 * (risk(t, h) - risk(t, h + got)) + 0.45 * peril * (got / t.stats.hp) + (sk.cures ? relief(t) : 0);
        };
        const pool = sk.target === 'self' ? [a] : ours;
        const to = wide ? pool : [pool.reduce((b, t) => (good(t) > good(b) ? t : b))];
        add(sk, to.reduce((s, t) => s + good(t), 0) * style.heal, { mend: to.map((t) => [t, much]) }, wide ? undefined : to[0]);
      } else if (sk.kind === 'cure') {
        const to = wide ? ours : [ours.reduce((b, t) => (relief(t) > relief(b) ? t : b))];
        add(sk, to.reduce((s, t) => s + (done.has(`cure${t.data.uid}`) ? 0 : relief(t)), 0) * Math.max(1, style.heal * 0.8), { done: `cure${to[0].data.uid}` }, wide ? undefined : to[0]);
      } else if (sk.kind === 'buff') {
        const kinds = sk.buffs ?? [sk.buff!];
        const to = wide ? ours : sk.target === 'self' ? [a] : ours;
        const good = (t: Battler) => kinds.reduce((s, k) => {
          if (done.has(`${k}+${t.data.uid}`)) return s;
          const under = Math.min(1, coming.get(t)! / t.stats.hp);
          if (k === 'atk') return s + (t.atkUp > 1 ? 0 : 0.4 * physical(t) * rest * (total / turns / ours.length));
          if (k === 'def') return s + (t.defUp > 1 ? 0 : 0.18 * under * (rest + 0.5));
          if (k === 'mdef') return s + (t.mdefUp > 1 ? 0 : 0.22 * under * (rest + 0.5));
          if (k === 'agi') return s + (t.agiUp > 1 ? 0 : 0.08 * rest * (last ? 1 : 0.3));
          return s + (t.regenT > 1 ? 0 : 0.1 * peril * Math.min(4, turns - 1) * 0.6);
        }, 0);
        const best = wide ? to : [to.reduce((b, t) => (good(t) > good(b) ? t : b))];
        add(sk, best.reduce((s, t) => s + good(t), 0) * style.support, { done: best.flatMap((t) => kinds.map((k) => `${k}+${t.data.uid}`)).join(' ') }, wide || sk.target === 'self' ? undefined : best[0]);
      } else if (sk.kind === 'debuff') {
        const kinds = sk.buffs ?? [sk.buff!];
        const good = (f: Battler) => kinds.reduce((s, k) => {
          const i = foes.indexOf(f);
          if (done.has(`${k}-${i}`) || left.get(f)! <= 0) return s;
          if (k === 'atk') return s + (f.atkDown > 1 ? 0 : 0.3 * bite[i] * (rest + 0.5));
          if (k === 'def') return s + (f.defDown > 1 ? 0 : 0.2 * rest * (total / turns / foes.length));
          return s + (f.agiDown > 1 ? 0 : 0.06 * rest * (last ? 1 : 0.3));
        }, 0);
        const best = wide ? foes : [foes.reduce((b, f) => (good(f) > good(b) ? f : b))];
        add(sk, best.reduce((s, f) => s + good(f), 0) * style.support, { done: best.flatMap((f) => kinds.map((k) => `${k}-${foes.indexOf(f)}`)).join(' ') }, wide ? undefined : best[0]);
      } else if (sk.kind === 'status') {
        const sts = sk.sure ?? [sk.status!];
        const good = (f: Battler) => {
          const i = foes.indexOf(f);
          if (left.get(f)! <= 0 || helpless(f)) return 0;
          return Math.max(...sts.map((st) => {
            if (bt.has(f, st) || done.has(`${st}${i}`)) return 0;
            const take = bt.statusTake(f, st);
            const luck = take <= 0 ? 0 : sk.sure ? 1 : Math.max(0, Math.min(1, sk.power * take * bt.statusSkill(a) * (1 + (a.stats.wis - f.stats.wis) / 80)));
            // (what it would have done in the meantime; one asleep is woken by a blow half the time)
            const stops: Record<StatusId, number> = { sleep: last ? 1 : 1.6, paralyze: last ? 1.3 : 2, confuse: 1, seal: 0.7, poison: 0 };
            return luck * (stops[st] * Math.min(1.2, bite[i]) * Math.min(1, 0.4 + rest * 0.4) + (st === 'poison' ? Math.min(6, turns) / 12 : 0));
          }));
        };
        const best = wide ? foes : [foes.reduce((b, f) => (good(f) > good(b) ? f : b))];
        const hit = sk.status === 'poison' && !sk.sure ? best.map((f): [Battler, number] => [f, expected(bt, a, f, sk)]) : [];
        add(sk, best.reduce((s, f) => s + good(f), 0) * style.support + hit.reduce((s, [f, x]) => s + Math.min(1, Math.max(0, x) / Math.max(1, left.get(f)!)), 0), { deal: hit, done: best.flatMap((f) => sts.map((st) => `${st}${foes.indexOf(f)}`)).join(' ') }, wide ? undefined : best[0]);
      } else if (sk.kind === 'mpdrain') {
        const t = foes.reduce((b, f) => (f.data.mp > b.data.mp ? f : b));
        const got = Math.min(t.data.mp, sk.power * (1 + a.stats.wis / 40), a.stats.mp - a.data.mp);
        add(sk, a.data.mp < a.stats.mp * 0.4 && got > bt.cost(a, sk) * 2 ? 0.25 + got / a.stats.mp : 0, {}, t);
      }
    }
    const o = thrifty(a, list, ease);
    for (const [f, x] of o.deal) left.set(f, left.get(f)! - x);
    for (const [t, x] of o.mend ?? []) hp.set(t, Math.min(t.stats.hp, hp.get(t)! + x));
    if (o.next) for (const [t, x] of o.next) coming.set(t, x);
    if (o.done) for (const k of o.done.split(' ')) done.add(k);
    plan.set(a, o.act);
  }
  return plan;

  // かばう: what the others are spared, against what it would take on itself (`next`: what is coming at each then).
  function standBefore(a: Battler, all: boolean): { worth: number; next: Map<Battler, number> } {
    const me = ours.indexOf(a);
    const next = new Map<Battler, number>();
    ours.forEach((t, j) => {
      let c = 0;
      threat.forEach((h, i) => {
        const wide = h.wide[j];
        const one = h.all[j] - wide;
        c += now(i) * (j === me ? 0.8 * (one * ours.length + wide * (all ? 1 + 0.5 * (ours.length - 1) : 1)) : all ? 0 : wide);
      });
      next.set(t, c);
    });
    const fear = (t: Battler, c: number) => Math.max(0, Math.min(1, 1.25 - hp.get(t)! / Math.max(1, c * 1.3))) * (lives(t) ? 0.5 : 1);
    const worth = ours.reduce((s, t) => s + 1.7 * (fear(t, coming.get(t)!) - fear(t, next.get(t)!)) + 0.45 * peril * ((coming.get(t)! - next.get(t)!) / t.stats.hp), 0);
    return { worth, next };
  }

  function relief(t: Battler): number {
    const worth = total / turns / ours.length; // (what one of ours brings about in a turn)
    return (t.sleep > 1 ? 1 : 0) * worth + (t.paralyze > 1 ? 1.2 : 0) * worth + (t.confuse > 1 ? 0.9 : 0) * worth + (t.seal > 1 ? 0.6 : 0) * worth + (t.poison ? 0.12 * Math.min(4, turns - 1) * (0.3 + peril) : 0);
  }
}
