// The monster list page (tools/dex.html): built from the game's own data and voxel models.
// Bundled by tools/build-dex.mjs into one inline script; not part of the game.
import { AREAS, ELEMENT_NAME, FAMILY_NAME, FAMILY_RECIPES, SECRETS, SKILLS, SKILL_EVOLVE, SPECIES, SPECIES_BY_ID, SPECIES_RECIPES, needOf, TRAITS, TRAIT_EVOLVE, VARIANTS, SIZE_MULT, SIZE_NAME, kitMax, sizeOf, LEARN, STAT_NAME as LSTAT, resistOf, speciesSet, type Element, type Family, type Species } from '../src/game/data';
import { type Motion, battleSprite, fitSprite, getSprite, newBattle, workersFrom } from '../src/engine/Sprite';
import { figureOf } from '../src/game/figure';
import { view } from '../src/engine/View';

const EL: Record<Element, string> = ELEMENT_NAME;
const STAT_KEYS = ['hp', 'mp', 'atk', 'def', 'agi', 'wis'] as const;
const STAT_NAME = { hp: 'HP', mp: 'MP', atk: '攻撃', def: '守備', agi: '素早さ', wis: '賢さ' };
const VAR = Object.fromEntries(VARIANTS.map((v) => [v.id, v]));
const esc = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const no = new Map(SPECIES.map((sp, i) => [sp.id, i + 1]));
const stat = (sp: Species, k: (typeof STAT_KEYS)[number]) => Math.floor(sp.base[k] * (SIZE_MULT[sizeOf(sp)][k] ?? 1));
const max = Object.fromEntries(STAT_KEYS.map((k) => [k, Math.max(...SPECIES.map((s) => stat(s, k)))])) as Record<(typeof STAT_KEYS)[number], number>;

// Where each species is met.
const where = new Map<string, string[]>();
const addWhere = (id: string, t: string) => where.set(id, [...(where.get(id) ?? []), t]);
for (const a of AREAS) {
  for (const [id] of a.encounters) addWhere(id, `${a.name}${a.vets.includes(id) ? '（つわもの）' : ''}${a.kind === 'side' ? '（よりみち）' : a.kind === 'key' ? '（かぎの部屋）' : ''}`);
  addWhere(a.boss.species, `${a.name}のぬし${a.joins ? '（たおすと 必ず なかまになる）' : ''}`);
  for (const [id] of a.boss.minions) addWhere(id, `${a.name}（ぬしの おとも）`);
}
const wild = new Set(AREAS.flatMap((a) => a.encounters.map(([id]) => id)));
for (const [k, v] of where) where.set(k, [...new Set(v)]);

const famName = (f: Family) => FAMILY_NAME[f];
function howToBreed(sp: Species): string[] {
  const out: string[] = [];
  for (const [p, q, c] of SPECIES_RECIPES) if (c === sp.id) out.push(`${SPECIES_BY_ID[p].name} × ${SPECIES_BY_ID[q].name}`);
  for (const [p, q, c] of FAMILY_RECIPES) if (c === sp.id) out.push(`${famName(p)} × ${famName(q)}`);
  if (sp.variant && sp.parent) {
    const v = VAR[sp.variant];
    out.push(`${SPECIES_BY_ID[sp.parent].name}（血統）× ${v.label}の変種なら どれでも`);
    out.push(`${v.label}の変種（血統）の配合で 子が${SPECIES_BY_ID[sp.parent].name}になるとき`);
  }
  const n = needOf(sp);
  return n ? out.map((t) => `${t}（子の＋値が ${n} 以上）`) : out;
}
const RARE = { pair: 'レア', double: '超レア', line: '血統' } as const;

const elems = (sp: Species) => {
  const r = resistOf(sp);
  return [r.weak && r.weak !== 'none' ? `<span class="weak">弱 ${EL[r.weak]}</span>` : '', ...Object.entries(r.el).map(([e, l]) => `<span class="res">${l === 'null' ? '無' : '耐'} ${EL[e as Element]}</span>`), r.noPoison ? '<span class="res">毒無効</span>' : '', r.noSleep ? '<span class="res">眠り無効</span>' : ''].join('');
};
const stars = (r: number) => '★'.repeat(r) + '<i>' + '★'.repeat(5 - r) + '</i>';
const light = (hex: string) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) > 110; };
const sizeTag = (sp: Species) => (sizeOf(sp) > 1 ? ` <span class="vt" style="--vc:#a04a28;color:#fff">${SIZE_NAME[sizeOf(sp)]}</span>` : '');
const tag = (sp: Species) => (sp.variant ? `<span class="vt" style="--vc:${VAR[sp.variant].color};color:${light(VAR[sp.variant].color) ? '#000' : '#fff'}">${VAR[sp.variant].label}</span>` : '<span class="vt base">原種</span>');

function paint(c: HTMLCanvasElement, sp: Species): void {
  const s = getSprite(sp.model, sp.color, { dx: 1, dy: 1 }, { kind: 'still' }, sp.tints, sp.variant);
  if (!s) return;
  c.width = 48;
  c.height = 68;
  fitSprite(c, s);
  const k = [1, 1, 1.2, 1.35][sizeOf(sp)];
  c.style.setProperty('--k', String(k));
}

// As it stands in battle: its picture in the sheets made by tools/build-pics.py (16 to a sheet, in the order of the list).
function show(el: HTMLElement, sp: Species): void {
  const n = no.get(sp.id)! - 1, at = n % 16;
  el.style.backgroundImage = `url(pics/b${n >> 4}.webp)`;
  el.style.backgroundPosition = `${((at % 4) / 3) * 100}% ${((at >> 2) / 3) * 100}%`;
}
let inBattle = true;
try { inBattle = localStorage.getItem('dex-look') !== 'map'; } catch { /* as at first */ }

// Moving, as in battle: drawn here by the game's own hand, on the side (dex.worker.js).
workersFrom(() => new Worker('dex.worker.js'));
view.sharp = Math.max(1, Math.min(2, (window.devicePixelRatio || 1) * 0.9));
const still = matchMedia('(prefers-reduced-motion: reduce)');
let timer = 0, blowAt = -1e9;
function play(c: HTMLCanvasElement, wait: HTMLElement, sp: Species): void {
  clearTimeout(timer);
  blowAt = -1e9;
  newBattle();
  const look = figureOf(sp), since = performance.now(), ctx = c.getContext('2d')!;
  let box: { x: number; y: number; w: number; h: number } | null = null;
  const draw = (): void => {
    if (!c.isConnected || !dlg().open) return;
    const now = performance.now(), blow = (now - blowAt) / 520;
    timer = window.setTimeout(draw, blow < 1 ? 40 : 80);
    if (document.hidden || now - since < 160) return;
    const motion: Motion = blow < 1 ? { kind: 'attack', progress: Math.max(0, blow) } : { kind: 'idle', time: still.matches ? 0 : now - since };
    const pic = battleSprite(look, motion);
    if (!pic) return;
    if (!box) { box = boundsOf(pic); wait.hidden = true; }
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.round(c.clientWidth * dpr), H = Math.round(c.clientHeight * dpr);
    if (!W || !H) return;
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const k = Math.min((W * 0.8) / box.w, (H * 0.76) / box.h);
    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(pic, W / 2 - (box.x + box.w / 2) * k, H * 0.93 - (box.y + box.h) * k, pic.width * k, pic.height * k);
  };
  draw();
}
const dlg = () => $<HTMLDialogElement>('dlg');
function boundsOf(pic: HTMLCanvasElement): { x: number; y: number; w: number; h: number } {
  const { width: W, height: H } = pic;
  const d = pic.getContext('2d')!.getImageData(0, 0, W, H).data;
  let x0 = W, x1 = 0, y0 = H, y1 = 0;
  for (let y = 0, i = 3; y < H; y++) for (let x = 0; x < W; x++, i += 4) if (d[i] > 60) {
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = y;
  }
  return x1 < x0 ? { x: 0, y: 0, w: W, h: H } : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

// --- the list ------------------------------------------------------------------------------
{
  const fam = $<HTMLSelectElement>('fam');
  fam.innerHTML += (Object.keys(FAMILY_NAME) as Family[]).map((f) => `<option value="${f}">${famName(f)}</option>`).join('');
  const vsel = $<HTMLSelectElement>('var');
  vsel.innerHTML += `<option value="base">原種のみ</option>` + VARIANTS.map((v) => `<option value="${v.id}">${v.label}（${v.prefix}〜）</option>`).join('');
  $('total').textContent = String(SPECIES.length);
  $('nbase').textContent = String(SPECIES.filter((s) => !s.variant).length);
  $('nvar').textContent = String(SPECIES.filter((s) => s.variant).length);

  // The hero: a row of originals, one of each family and more.
  const hero = $('hero');
  const showcase = ['tenryu', 'washijishi', 'kabochan', 'shinigami', 'tsumiking', 'majorin', 'umibouzu', 'kibatora', 'nijiiron', 'kappappa', 'barahime', 'tsubasaryu', 'yumebaku', 'kuwagatan'].map((id) => SPECIES_BY_ID[id]);
  hero.innerHTML = showcase.map((sp) => `<figure><canvas data-id="${sp.id}"></canvas><figcaption>${esc(sp.name)}</figcaption></figure>`).join('');
  hero.querySelectorAll('canvas').forEach((c) => paint(c, SPECIES_BY_ID[c.dataset.id!]));

  const grid = $('grid');
  const io = new IntersectionObserver((ents) => {
    for (const e of ents) if (e.isIntersecting) {
      const c = e.target as HTMLElement, sp = SPECIES_BY_ID[c.dataset.id!];
      if (c instanceof HTMLCanvasElement) paint(c, sp);
      else show(c, sp);
      io.unobserve(c);
    }
  }, { rootMargin: '300px' });

  let list: Species[] = [];
  const render = () => {
    const q = $<HTMLInputElement>('q').value.trim();
    const f = fam.value, v = vsel.value, r = $<HTMLSelectElement>('rank').value, sort = $<HTMLSelectElement>('sort').value, z = $<HTMLSelectElement>('size').value;
    list = SPECIES.filter((sp) =>
      (!q || sp.name.includes(q) || (sp.parent && SPECIES_BY_ID[sp.parent].name.includes(q)) || sp.skills.some(([, id]) => SKILLS[id].name.includes(q))) &&
      (!f || sp.family === f) &&
      (!v || (v === 'base' ? !sp.variant : sp.variant === v)) &&
      (!z || sizeOf(sp) === +z) &&
      (!r || (r === 'rare' ? !!sp.rare : sp.rank === +r)));
    if (sort !== 'no') list = [...list].sort((a, b) => (sort === 'rank' ? b.rank - a.rank : stat(b, sort as 'hp') - stat(a, sort as 'hp')) || no.get(a.id)! - no.get(b.id)!);
    $('count').textContent = String(list.length);
    grid.innerHTML = list.length
      ? list.map((sp) => `<button class="card" data-id="${sp.id}"><span class="no">No.${no.get(sp.id)}</span>${inBattle ? `<span class="pic" data-id="${sp.id}"></span>` : `<canvas data-id="${sp.id}"></canvas>`}<b>${esc(sp.name)}</b><span class="st">${stars(sp.rank)}${sp.rare ? ` ${RARE[sp.rare]}` : ''}</span><span class="meta">${famName(sp.family)} ${tag(sp)}${sizeTag(sp)}</span></button>`).join('')
      : '<p class="empty">条件に あう モンスターは いません。</p>';
    io.disconnect();
    grid.querySelectorAll('canvas, .pic').forEach((c) => io.observe(c));
  };
  for (const id of ['q', 'fam', 'var', 'rank', 'size', 'sort']) $(id).addEventListener('input', render);
  $('reset').addEventListener('click', () => {
    $<HTMLInputElement>('q').value = '';
    for (const id of ['fam', 'var', 'rank', 'size']) $<HTMLSelectElement>(id).value = '';
    $<HTMLSelectElement>('sort').value = 'no';
    render();
  });
  const looks = document.querySelectorAll<HTMLButtonElement>('#look button');
  const mark = () => looks.forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.look === 'battle') === inBattle)));
  looks.forEach((b) => b.addEventListener('click', () => {
    inBattle = b.dataset.look === 'battle';
    try { localStorage.setItem('dex-look', inBattle ? 'battle' : 'map'); } catch { /* not kept, then */ }
    mark();
    render();
  }));
  mark();
  render();

  // --- the detail -------------------------------------------------------------------------
  const dlg = $<HTMLDialogElement>('dlg');
  let at = '';
  // (to the one before or after it in the list as it is now)
  const leaf = (d: number) => {
    const i = list.findIndex((s) => s.id === at);
    if (list.length) open(list[i < 0 ? 0 : (i + d + list.length) % list.length].id);
  };
  const open = (id: string) => {
    at = id;
    const sp = SPECIES_BY_ID[id];
    const forms = SPECIES.filter((s) => s.id !== sp.id && (s.parent === (sp.parent ?? sp.id) || s.id === sp.parent));
    $('dbody').innerHTML = `
      <div class="dtop">
        <canvas id="dspr"></canvas>
        <div>
          <span class="no">No.${no.get(sp.id)}</span>
          <h2>${esc(sp.name)}</h2>
          <p class="st">${stars(sp.rank)}${sp.rare ? ` ${RARE[sp.rare]}` : ''}</p>
          <p class="meta">${famName(sp.family)} ${tag(sp)}${sizeOf(sp) > 1 ? ` <span class="vt" style="--vc:#a04a28;color:#fff">${SIZE_NAME[sizeOf(sp)]}・${sizeOf(sp)}枠</span>` : ''} ${elems(sp)}</p>
        </div>
      </div>
      <div class="stage"><canvas id="fight" role="img" aria-label="${esc(sp.name)}の 戦闘中の すがた"></canvas><span id="wait">描いています…</span></div>
      <div class="keys"><button class="btn" type="button" data-leaf="-1">◀ まえ</button><button class="btn" type="button" data-blow>攻撃の うごき</button><button class="btn" type="button" data-leaf="1">つぎ ▶</button></div>
      <p class="desc">${esc(sp.desc)}</p>
      <h3>Lv1の 能力</h3>
      <div class="bars">${STAT_KEYS.map((k) => `<span>${STAT_NAME[k]}</span><div><i style="width:${(stat(sp, k) / max[k]) * 100}%"></i></div><b>${stat(sp, k)}</b>`).join('')}</div>
      <h3>おぼえる 特技・体質</h3>
      <p class="hint">レベルか 能力の値の どちらかが とどくと おぼえます（レベル2から）。持てるのは あわせて ${kitMax(sp)}つまで。</p>
      <ul class="sk">${speciesSet(sp).map((id, i) => {
        const r = LEARN[id];
        const when = i === 0 ? 'うまれつき' : `Lv${r.lv}`;
        const alt = i === 0 ? '' : `<br><span class="alt">${LSTAT[r.stat]} ${r.need}でも</span>`;
        if (TRAITS[id]) { const t = TRAITS[id]; const up = TRAIT_EVOLVE[id]; return `<li class="tr"><span>${when}</span><b>〈${esc(t.name)}〉</b><em>体質</em><small>${esc(t.desc)}${alt}${up ? `<br><span class="evo">Lv${up[0]}で ${esc(TRAITS[up[1]].name)}に 進化</span>` : ''}</small></li>`; }
        const s = SKILLS[id]; const up = SKILL_EVOLVE[id]; return `<li class="${s.signature ? 'sig' : ''}"><span>${when}</span><b>${esc(s.name)}</b><em>MP${s.mp}</em><small>${s.signature ? `【${s.signature}の変種 専用】 ` : ''}${esc(s.desc)}${alt}${up ? `<br><span class="evo">Lv${up[0]}で ${esc(SKILLS[up[1]].name)}に 進化</span>` : ''}</small></li>`;
      }).join('')}</ul>
      ${Object.values(SECRETS).some((x) => x.only === sp.id) ? '<p class="hint">★5の あかし：この 種族だけが ひらめく 秘伝が あります。</p>' : ''}
      <h3>耐性（生まれつき）</h3>
      <p>${elems(sp) || 'とくに なし'}</p>
      <h3>出会える 場所</h3>
      <p>${[...(wild.has(sp.id) ? [] : ['野生では 会えない（配合で 生まれる）']), ...(where.get(sp.id) ?? []).map(esc)].join('、')}</p>
      <h3>配合で 生まれる 組み合わせ</h3>
      ${howToBreed(sp).length ? `<ul class="br">${howToBreed(sp).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p>決まった 組み合わせは ない（同じ系統の 配合で 生まれることも）</p>'}
      ${forms.length ? `<h3>ほかの すがた</h3><div class="forms">${forms.map((f) => `<button data-id="${f.id}"><canvas data-id="${f.id}"></canvas>${esc(f.name)}</button>`).join('')}</div>` : ''}`;
    paint($('dspr') as HTMLCanvasElement, sp);
    $('dbody').querySelectorAll<HTMLCanvasElement>('.forms canvas').forEach((c) => paint(c, SPECIES_BY_ID[c.dataset.id!]));
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
    play($<HTMLCanvasElement>('fight'), $('wait'), sp);
  };
  grid.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('.card');
    if (b) open(b.dataset.id!);
  });
  hero.addEventListener('click', (e) => {
    const c = (e.target as HTMLElement).closest('figure')?.querySelector('canvas');
    if (c) open(c.dataset.id!);
  });
  $('dbody').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (b?.dataset.id) open(b.dataset.id);
    else if (b?.dataset.leaf) { const d = b.dataset.leaf; leaf(+d); $('dbody').querySelector<HTMLElement>(`[data-leaf="${d}"]`)?.focus({ preventScroll: true }); }
    else if (b) blowAt = performance.now();
  });
  $('close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
}
