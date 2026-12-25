// The skill list page (tools/skills.html): every skill and trait, what learning it asks, and who learns it.
// Bundled by tools/build-dex.mjs into one inline script; not part of the game.
import { ELEMENT_NAME, FAMILY_NAME, KIT_MAX, STATUS_NAME, LEARN, SECRETS, SKILLS, SKILL_EVOLVE, SKILL_LOWER, SPECIES, SPECIES_BY_ID, STAT_NAME, TRAITS, TRAIT_EVOLVE, TRAIT_LOWER, VARIANTS, speciesSet, type Element, type Family, type Skill, type Species } from '../src/game/data';
import { getSprite } from '../src/engine/Sprite';

const esc = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const VAR = Object.fromEntries(VARIANTS.map((v) => [v.id, v]));
const no = new Map(SPECIES.map((sp, i) => [sp.id, i + 1]));

type Kind = Skill['kind'] | 'trait' | 'resist' | 'cost' | 'secret';
const KIND: Record<Kind, string> = { physical: '体技', magic: '呪文', heal: '回復', cure: '治療', buff: '補助', debuff: '弱体', status: '状態', revive: '蘇生', mpdrain: 'MP吸収', field: '探索', trait: '体質', resist: '耐性', cost: '代償', secret: '秘伝' };
const TARGET: Record<Skill['target'], string> = { enemy: '敵ひとり', enemies: '敵全体', ally: '味方ひとり', allies: '味方全員', self: '自分' };
const EL = ELEMENT_NAME;
const EL_CLS: Record<Element, string> = { none: '', fire: 'fire', ice: 'ice', bolt: 'bolt', wind: 'wind', earth: 'earth', dark: 'dark', heal: 'holy' };
const STATUS = STATUS_NAME;
const STARS = ['', '★', '★★', '★★★', '★★★★', '秘伝'];
// What element or status a trait is about (for the element filter).
const elOf = (e: Entry): string | undefined => e.s?.element ?? (e.t?.res?.el ?? e.t?.master ?? e.t?.absorb ?? e.t?.pierce?.el);

// Skills and traits in one list. A trait is shown like a skill with no MP and no target.
interface Entry { id: string; name: string; desc: string; kind: Kind; s?: Skill; t?: (typeof TRAITS)[string]; signature?: string; mp: number }
const list: Entry[] = [
  ...Object.values(SKILLS).map((s) => ({ id: s.id, name: s.name, desc: s.desc, kind: (s.secret ? 'secret' : s.kind) as Kind, s, signature: s.signature, mp: s.mp })),
  ...Object.values(TRAITS).map((t) => ({ id: t.id, name: t.name, desc: t.desc, kind: (t.secret ? 'secret' : t.res ? 'resist' : t.cost ? 'cost' : 'trait') as Kind, t, mp: 0 })),
];
const byId = new Map(list.map((e) => [e.id, e]));
const order = new Map(list.map((s, i) => [s.id, i]));
const EVO = (id: string) => SKILL_EVOLVE[id] ?? TRAIT_EVOLVE[id];
const LOWER = (id: string) => SKILL_LOWER[id] ?? TRAIT_LOWER[id];

// Who learns each one: its species learn it (or are born with it: lv 0), or grow it from a lower one.
const learners = new Map<string, [Species, number][]>(list.map((s) => [s.id, []]));
const addLearner = (id: string, sp: Species, lv: number) => {
  const l = learners.get(id);
  if (!l) return;
  const had = l.find(([x]) => x === sp);
  if (had) had[1] = Math.min(had[1], lv);
  else l.push([sp, lv]);
};
for (const sp of SPECIES) speciesSet(sp).forEach((id, i) => {
  const lv = i === 0 ? 0 : LEARN[id].lv;
  addLearner(id, sp, lv);
  for (let s = id, at = lv; EVO(s); s = EVO(s)[1]) { at = Math.max(at, EVO(s)[0]); addLearner(EVO(s)[1], sp, at); }
});
for (const v of learners.values()) v.sort((a, b) => a[1] - b[1] || no.get(a[0].id)! - no.get(b[0].id)!);
const nameOf = (id: string) => byId.get(id)!.name;
const learnLine = (e: Entry) => {
  const r = LEARN[e.id];
  const star = `<span class="star t${r.tier}">${STARS[r.tier]}</span>`;
  if (SECRETS[e.id]) return `<span class="lr">${star} ${SECRETS[e.id].only ? `<b>★5の ${esc(SPECIES_BY_ID[SECRETS[e.id].only!].name)} だけ</b><br>` : ''}<b>Lv${r.lv}</b> か <b>${STAT_NAME[r.stat]} ${r.need}</b> ＋ つぎの ものを もっている<br>${SECRETS[e.id].from.map((g) => `・${g.map((x) => esc(nameOf(x))).join(' / ')}`).join('<br>')}</span>`;
  return LOWER(e.id) ? `<span class="lr">${star} 習得: ${esc(nameOf(LOWER(e.id)))}から 進化（直接なら Lv${r.lv} か ${STAT_NAME[r.stat]} ${r.need}）</span>` : `<span class="lr">${star} 習得: <b>Lv${r.lv}</b> か <b>${STAT_NAME[r.stat]} ${r.need}</b></span>`;
};
const evoLine = (e: Entry) => {
  const out: string[] = [];
  const lo = LOWER(e.id), up = EVO(e.id);
  if (lo) out.push(`<span class="evo up">▲ ${esc(nameOf(lo))}が Lv${EVO(lo)[0]}で 進化</span>`);
  if (up) out.push(`<span class="evo">▶ Lv${up[0]}で ${esc(nameOf(up[1]))}に 進化</span>`);
  return out.join('');
};

// The number that matters most for each kind, in words.
function power(e: Entry): string {
  const s = e.s;
  if (!s) return 'いつも 効いている（MPは つかわない）';
  switch (s.kind) {
    case 'physical': return s.selfDestruct ? 'のこりHPと 同じ ダメージを 敵全体に（自分は たおれる）' : `ふつうの攻撃の ${s.power}倍${s.hits ? ` ×${s.hits}回` : ''}${s.useDef ? '（守りの力で）' : ''}`;
    case 'cure': return '毒・眠り・まひ・こんらん・ふうじを なおす';
    case 'debuff': return s.buffs ? '攻撃・守り・素早さが さがる（3ターン）' : s.buff === 'atk' ? '攻撃が さがる（3ターン）' : s.buff === 'agi' ? '素早さが さがる（3ターン）' : '守りが さがる（3ターン）';
    case 'magic': return `威力 ${s.power}${s.breath ? '（こうげきの 力で ふえる）' : ''}`;
    case 'field': return 'たたかいの 外で「とくぎ」から つかう';
    case 'mpdrain': return `MPを ${s.power}ほど すいとる（賢さで ふえる）`;
    case 'heal': return s.power >= 9999 ? 'HPを ぜんぶ 回復' : `回復量 ${s.power}（賢さで ふえる）`;
    case 'status': return s.sure ? 'かならず きまる（無効の 相手は のぞく）' : `基本の成功率 ${Math.round(s.power * 100)}%（賢さの差で 変わる）`;
    case 'revive': return `HPの ${Math.round(s.power * 100)}%で 生きかえる`;
    case 'buff': return s.cover ? `このターン 味方への ${s.cover === 'all' ? '攻撃を すべて' : 'ねらいうちを'} かわりに うける` : s.buffs ? '攻撃・守り・素早さが 上がる（3ターン）' : s.buff === 'atk' ? '攻撃が上がる' : s.buff === 'mdef' ? 'うける 呪文が へる' : s.buff === 'agi' ? '素早さが上がる' : s.buff === 'regen' ? '5ターン HPが 1/10ずつ 回復' : '守りが上がる';
  }
}
function traits(e: Entry): string[] {
  const t: string[] = [];
  const s = e.s;
  if (!s) {
    const tr = e.t?.res;
    if (tr?.el) t.push(`<span class="el ${EL_CLS[tr.el]}">${EL[tr.el]}</span>`);
    if (tr?.status) t.push(`<span class="tr">${STATUS[tr.status]}</span>`);
    if (e.t?.master) t.push(`<span class="el ${EL_CLS[e.t.master]}">${EL[e.t.master]}</span>`);
    if (e.t?.absorb) t.push(`<span class="el ${EL_CLS[e.t.absorb]}">${EL[e.t.absorb]}</span>`);
    if (e.t?.pierce) t.push(`<span class="el ${EL_CLS[e.t.pierce.el]}">${EL[e.t.pierce.el]}</span>`, '<span class="tr">貫通</span>');
    const st = e.t?.fang ?? e.t?.body;
    if (st) t.push(`<span class="tr">${Math.round(st.chance * 100)}%で${STATUS[st.status]}</span>`);
    return t;
  }
  for (const el of s.elements ?? (s.element && s.element !== 'none' ? [s.element] : [])) t.push(`<span class="el ${EL_CLS[el]}">${EL[el]}</span>`);
  for (const st of s.sure ?? (s.status ? [s.status] : [])) t.push(`<span class="tr">${s.sure ? '必ず' : ''}${STATUS[st]}</span>`);
  if (s.inflict) t.push(`<span class="tr">${Math.round(s.inflict.chance * 100)}%で${STATUS[s.inflict.status]}</span>`);
  if (s.drain) t.push('<span class="tr">吸収</span>');
  if (s.hits) t.push(`<span class="tr">${s.hits}回攻撃</span>`);
  if (s.pierce) t.push('<span class="tr">守り無視</span>');
  if (s.first) t.push('<span class="tr">先制</span>');
  if (s.crit) t.push('<span class="tr">必ず会心</span>');
  if (s.lower) t.push(`<span class="tr">${s.lower === 'def' ? '守り' : s.lower === 'agi' ? '素早さ' : '攻撃'}ダウン</span>`);
  if (s.breath) t.push('<span class="tr">ブレス</span>');
  if (s.recoil) t.push('<span class="tr">反動</span>');
  return t;
}
const light = (hex: string) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) > 110; };
const sigVar = (s: Entry) => VARIANTS.find((v) => v.label === s.signature);
const sigTag = (s: Entry) => { const v = sigVar(s); return v ? `<span class="vt" style="--vc:${v.color};color:${light(v.color) ? '#000' : '#fff'}">${v.label}の変種 専用</span>` : ''; };

function paint(c: HTMLCanvasElement, sp: Species): void {
  const s = getSprite(sp.model, sp.color, { dx: 1, dy: 1 }, { kind: 'still' }, sp.tints, sp.variant);
  if (!s) return;
  c.width = s.width;
  c.height = s.height;
  c.getContext('2d')!.drawImage(s, 0, 0);
  c.style.setProperty('--k', String(Math.min(1.35, sp.scale ?? 1)));
}
const io = new IntersectionObserver((ents) => {
  for (const e of ents) if (e.isIntersecting) {
    const c = e.target as HTMLCanvasElement;
    paint(c, SPECIES_BY_ID[c.dataset.id!]);
    io.unobserve(c);
  }
}, { rootMargin: '300px' });

const open = list.filter((e) => e.kind !== 'secret');
$('total').textContent = String(open.length);
$('nsec').textContent = String(list.length - open.length);
$('nsig').textContent = String(list.filter((s) => s.signature).length);
$('nup').textContent = String(list.filter((s) => LOWER(s.id)).length);
$('ntr').textContent = String(open.filter((e) => e.t).length);
$('nsk').textContent = String(open.filter((e) => e.s).length);
$('kmax').textContent = String(KIT_MAX);

const kind = $<HTMLSelectElement>('kind');
kind.innerHTML += (Object.keys(KIND) as Kind[]).map((k) => `<option value="${k}">${KIND[k]}${k === 'secret' ? '（ネタバレ）' : ''}</option>`).join('');
const fam = $<HTMLSelectElement>('fam');
fam.innerHTML += (Object.keys(FAMILY_NAME) as Family[]).map((f) => `<option value="${f}">${FAMILY_NAME[f]}が おぼえる</option>`).join('');

const grid = $('grid');
const render = () => {
  const q = $<HTMLInputElement>('q').value.trim();
  const k = kind.value, tg = $<HTMLSelectElement>('tgt').value, el = $<HTMLSelectElement>('el').value, f = fam.value, sort = $<HTMLSelectElement>('sort').value;
  let shown = list.filter((s) =>
    (!q || s.name.includes(q) || s.desc.includes(q) || learners.get(s.id)!.some(([sp]) => sp.name.includes(q))) &&
    (k ? s.kind === k : s.kind !== 'secret') &&
    (!tg || (tg === 'sig' ? !!s.signature : tg === 'common' ? !s.signature : tg === 'up' ? !!LOWER(s.id) : s.s?.target === tg)) &&
    (!el || (el === 'none' ? !elOf(s) || elOf(s) === 'none' : el === 'st' ? !!(s.s?.status || s.s?.inflict || s.t?.res?.status || s.t?.fang || s.t?.body) : elOf(s) === el)) &&
    (!f || learners.get(s.id)!.some(([sp]) => sp.family === f)));
  const key = (s: Entry) => (sort === 'mp' ? s.mp : sort === 'lv' ? LEARN[s.id].lv : sort === 'tier' ? -LEARN[s.id].tier : sort === 'many' ? -learners.get(s.id)!.length : sort === 'few' ? learners.get(s.id)!.length : order.get(s.id)!);
  shown = [...shown].sort((a, b) => key(a) - key(b) || order.get(a.id)! - order.get(b.id)!);
  $('count').textContent = String(shown.length);
  grid.innerHTML = shown.length
    ? shown.map((s) => {
      const who = learners.get(s.id)!;
      const pics = who.filter(([sp]) => !f || sp.family === f).slice(0, 5);
      return `<button class="card ${s.signature ? 'sig' : ''}" data-id="${s.id}">
        <span class="top"><span class="kd k-${s.kind}">${KIND[s.kind]}</span><b>${esc(s.name)}</b>${s.s ? `<em>MP ${s.mp}</em>` : ''}</span>
        ${s.s ? `<span class="tg">${TARGET[s.s.target]} ${traits(s).join('')} ${sigTag(s)}</span>` : traits(s).length ? `<span class="tg">${traits(s).join('')}</span>` : ''}
        <span class="pw">${power(s)}</span>
        <span class="ds">${esc(s.desc)}</span>
        ${learnLine(s)}
        ${evoLine(s)}
        <span class="who"><span class="faces">${pics.map(([sp]) => `<canvas data-id="${sp.id}" title="${esc(sp.name)}"></canvas>`).join('')}</span><small>${SECRETS[s.id] ? (SECRETS[s.id].only ? `${esc(SPECIES_BY_ID[SECRETS[s.id].only!].name)}と その子` : 'だれでも ひらめく') : `${who.length}種が おぼえる ▶`}</small></span>
      </button>`;
    }).join('')
    : '<p class="empty">条件に あう とくぎ・体質は ありません。</p>';
  grid.querySelectorAll('canvas').forEach((c) => io.observe(c));
};
for (const id of ['q', 'kind', 'tgt', 'el', 'fam', 'sort']) $(id).addEventListener('input', render);
$('reset').addEventListener('click', () => {
  $<HTMLInputElement>('q').value = '';
  for (const id of ['kind', 'tgt', 'el', 'fam']) $<HTMLSelectElement>(id).value = '';
  $<HTMLSelectElement>('sort').value = 'no';
  render();
});
render();

// --- the detail: everyone who learns it ---------------------------------------------------
const dlg = $<HTMLDialogElement>('dlg');
grid.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('.card');
  if (!b) return;
  const s = byId.get(b.dataset.id!)!;
  const who = learners.get(s.id)!;
  const fams = (Object.keys(FAMILY_NAME) as Family[]).map((f) => [f, who.filter(([sp]) => sp.family === f).length] as const).filter(([, n]) => n);
  $('dbody').innerHTML = `
    <p class="top"><span class="kd k-${s.kind}">${KIND[s.kind]}</span>${s.s ? `<em>MP ${s.mp}</em>` : ''}</p>
    <h2>${esc(s.name)}</h2>
    ${s.s ? `<p class="tg">${TARGET[s.s.target]} ${traits(s).join('')} ${sigTag(s)}</p>` : ''}
    <p class="pw">${power(s)}</p>
    <p>${esc(s.desc)}</p>
    <p>${learnLine(s)}</p>
    <p>${evoLine(s)}</p>
    <p class="note">${SECRETS[s.id] ? '材料の 技・体質を ぜんぶ もった 状態で、レベルか 能力値の 条件を みたすと ひらめきます（進化したものでも よい）。親が もっていれば、子は 材料が なくても レベルか 能力値の 条件だけで おぼえます。両親とも もっていれば、生まれた ときから もっています。' : s.signature ? `${s.signature}の変種だけが おぼえます。配合で 受けつげるのも 子が ${s.signature}の変種の ときだけです。` : `レベル${LEARN[s.id].lv}に なるか、${STAT_NAME[LEARN[s.id].stat]}が ${LEARN[s.id].need}に とどくと おぼえます（どちらも レベル2から）。配合では、親が おぼえていた もの・親の種族が おぼえる ものを 子が 成長して おぼえます。両親とも おぼえていれば 子は 生まれた ときから 持っています。`}${LOWER(s.id) ? ` 片方の親だけが 持っていた ときは もとの ${esc(nameOf(LOWER(s.id)))}から おぼえなおします。` : ''}</p>
    <h3>おぼえる モンスター${SECRETS[s.id] ? (SECRETS[s.id].only ? `：${esc(SPECIES_BY_ID[SECRETS[s.id].only!].name)}（子には 種族を とわず 受けつがれる）` : '：材料を そろえた モンスターなら だれでも') : `（${who.length}種）`}</h3>
    <p class="fams">${fams.map(([f, n]) => `${FAMILY_NAME[f]} ${n}`).join('　')}</p>
    <ul class="lw">${who.map(([sp, lv]) => `<li><canvas data-id="${sp.id}"></canvas><b>${esc(sp.name)}</b><span>${FAMILY_NAME[sp.family]} ${'★'.repeat(sp.rank)}${sp.variant ? ` ・${VAR[sp.variant].label}` : ''}</span><em>${lv ? `Lv${lv}` : 'うまれつき'}</em></li>`).join('')}</ul>`;
  $('dbody').querySelectorAll<HTMLCanvasElement>('canvas').forEach((c) => io.observe(c));
  if (!dlg.open) dlg.showModal();
  $('dbody').scrollTop = 0;
});
$('close').addEventListener('click', () => dlg.close());
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

