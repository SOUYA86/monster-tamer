import { AREAS, FAMILY_NAME, FAMILY_RECIPES, LEARN, SIZE_NAME, SKILLS, SKILL_EVOLVE, SPECIES, SPECIES_BY_ID, SPECIES_RECIPES, STAT_NAME, TRAITS, TRAIT_EVOLVE, VARIANT_BY_ID, kitMax, needOf, rumorOf, sizeOf, speciesSet, type Species, type StatKey } from './data';
import { statsOf } from './Monster';
import { type GameState, isOpen } from './State';
import { figureOf } from './BattleScene';
import { type Motion, battleSprite, newBattle } from '../engine/Sprite';
import { holdKeys, panel } from './Ui';
import { menuSound } from './Sfx';

// 図鑑: the page of one species: how it looks (as in battle, moving), what it learns, where it is met and how it is bred.

export const numberOf = new Map(SPECIES.map((sp, i) => [sp.id, i + 1]));

// The lands where it can be scouted, and those where it is only a boss or its follower. Those not found yet are only counted.
function landsHtml(sp: Species, st: GameState): string {
  const scout: string[] = [];
  const boss: string[] = [];
  let unknown = 0;
  for (const a of AREAS) {
    const wild = a.encounters.some(([id]) => id === sp.id);
    const lead = a.boss.species === sp.id;
    const minion = a.boss.minions.some(([id]) => id === sp.id);
    if (!wild && !lead && !minion) continue;
    if (!isOpen(st, a.id)) { unknown++; continue; }
    const kind = a.kind === 'side' ? 'よりみち' : a.kind === 'key' ? 'かぎの部屋' : '';
    if (wild) scout.push(`<li><b>${a.name}</b><span>${a.kind === 'key' ? kind : `Lv${a.levels[0]}〜${a.levels[1]}${kind ? `・${kind}` : ''}`}</span></li>`);
    if (lead) boss.push(`<li><b>${a.name}</b><span>ぬし${a.joins ? '（たおすと なかまになる）' : '（スカウトは できない）'}</span></li>`);
    else if (minion) boss.push(`<li><b>${a.name}</b><span>ぬしの おとも（スカウトは できない）</span></li>`);
  }
  const wildAnywhere = AREAS.some((a) => a.encounters.some(([id]) => id === sp.id));
  return `<h4>スカウトできる ダンジョン</h4>
    ${scout.length ? `<ul class="lands">${scout.join('')}</ul>` : `<p>${wildAnywhere ? 'まだ 見つけていない 場所に いる。' : '野生では 会えない。'}</p>`}
    ${boss.length ? `<h4>ぬしの 戦いに 出る ダンジョン</h4><ul class="lands">${boss.join('')}</ul>` : ''}
    ${unknown && (scout.length || boss.length) ? `<p class="dim">まだ 行けない 場所が ほかに ${unknown}か所</p>` : ''}`;
}

// How it is bred: parents not met yet stay unnamed, and of a rare one there is only the rumor until it has been had.
function breedHtml(sp: Species, st: GameState): string {
  const nm = (id: string) => (st.seen.includes(id) ? SPECIES_BY_ID[id].name : '？？？');
  const out: string[] = [];
  if (sp.rare && !st.owned.includes(sp.id)) out.push(`うわさ: ${rumorOf(sp)}`);
  else {
    for (const [p, q, c] of SPECIES_RECIPES) if (c === sp.id) out.push(`${nm(p)} × ${nm(q)}`);
    for (const [p, q, c] of FAMILY_RECIPES) if (c === sp.id) out.push(`${FAMILY_NAME[p]} × ${FAMILY_NAME[q]}`);
    if (sp.variant && sp.parent) out.push(`${nm(sp.parent)}（血統）× ${VARIANT_BY_ID[sp.variant].label}の変種`);
    const n = needOf(sp);
    if (n && out.length) out.push(`子の ＋値が ${n} 以上のとき`);
  }
  return `<h4>配合（親1 × 親2）</h4>${out.length ? `<ul>${out.map((t) => `<li>${t}</li>`).join('')}</ul>` : '<p>決まった 組み合わせは ない</p>'}`;
}

function learnHtml(sp: Species): string {
  const rows = speciesSet(sp).map((id, i) => {
    const r = LEARN[id];
    const s = SKILLS[id];
    const up = s ? SKILL_EVOLVE[id] : TRAIT_EVOLVE[id];
    const notes = [i ? `${STAT_NAME[r.stat]} ${r.need}でも おぼえる` : '', up ? `Lv${up[0]}で ${(SKILLS[up[1]] ?? TRAITS[up[1]]).name}に 進化` : ''].filter(Boolean).join('／');
    return `<li><span class="when">${i ? `Lv${r.lv}` : 'はじめ'}</span><div><b class="sk ${s ? (s.signature ? 'sig' : '') : 'tr'}">${(s ?? TRAITS[id]).name}</b>${s ? ` <i>MP${s.mp}</i>` : ' <i>体質</i>'}<br>${(s ?? TRAITS[id]).desc}${notes ? `<br><em>${notes}</em>` : ''}</div></li>`;
  });
  return `<h4>おぼえる 特技・体質 <small>あわせて ${kitMax(sp)}つまで</small></h4><ul class="learn">${rows.join('')}</ul>`;
}

function pageHtml(sp: Species, st: GameState, resist: string): string {
  const s = statsOf({ species: sp.id, level: 1, plus: 0 });
  return `<p>${sp.desc}</p>
    ${landsHtml(sp, st)}
    ${learnHtml(sp)}
    <h4>耐性</h4><p>${resist}</p>
    <h4>Lv1の 能力</h4><div class="stats">${(Object.keys(STAT_NAME) as StatKey[]).map((k) => `<span>${STAT_NAME[k]}</span><b>${s[k]}</b>`).join('')}</div>
    ${breedHtml(sp, st)}`;
}

const FRAME = 80; // ms: as often as the breathing changes its pose
const BLOW = 520;
const SETTLE = 160; // ms on a page before its pictures are asked for, so that leafing through costs nothing

// Leafs through `list` from `at`; resolves with where it was closed.
export function bookPage(list: Species[], at: number, st: GameState, resist: (sp: Species) => string): Promise<number> {
  const p = panel(`<div class="bk-look"><div class="bk-name"></div><canvas></canvas>
      <div class="bk-keys"><button type="button" data-k="left">◀ まえ</button><button type="button" data-k="ok">うごき</button><button type="button" data-k="right">つぎ ▶</button></div></div>
    <div class="bk-text" ></div><button type="button" class="bk-close" data-k="back" aria-label="とじる">×</button>`, 'bookpage');
  const text = p.querySelector<HTMLElement>('.bk-text')!;
  const c = p.querySelector('canvas')!;
  const ctx = c.getContext('2d')!;
  let since = 0, blowAt = -1e9, timer = 0;
  let box: { x: number; y: number; w: number; h: number } | null = null; // where the figure stands in its picture

  const show = (): void => {
    const sp = list[at];
    since = performance.now();
    blowAt = -1e9;
    box = null;
    ctx.clearRect(0, 0, c.width, c.height);
    p.querySelector('.bk-name')!.innerHTML = `<small>No.${String(numberOf.get(sp.id)).padStart(3, '0')}　${st.owned.includes(sp.id) ? '● なかまにした' : '○ 見つけた'}</small><b>${sp.name}</b><span>${FAMILY_NAME[sp.family]} ★${sp.rank}${sp.variant ? ` [${VARIANT_BY_ID[sp.variant].label}]` : ''}${sizeOf(sp) > 1 ? ` <i>${SIZE_NAME[sizeOf(sp)]}・${sizeOf(sp)}枠</i>` : ''}</span>`;
    text.innerHTML = pageHtml(sp, st, resist(sp));
    text.scrollTop = 0;
    newBattle(); // (its pictures go before those of the pages gone by)
  };
  const draw = (): void => {
    const now = performance.now();
    const blow = (now - blowAt) / BLOW;
    timer = window.setTimeout(draw, blow < 1 ? 40 : FRAME);
    if (now - since < SETTLE || document.hidden) return;
    const motion: Motion = blow < 1 ? { kind: 'attack', progress: blow } : { kind: 'idle', time: now - since };
    const look = figureOf(list[at]);
    const pic = battleSprite(look, motion);
    if (!pic) return;
    box ??= boundsOf(battleSprite(look, { kind: 'idle', time: 0 }) ?? pic);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.round(c.clientWidth * dpr), H = Math.round(c.clientHeight * dpr);
    if (!W || !H) return;
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const k = Math.min((W * 0.84) / box.w, (H * 0.8) / box.h);
    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(pic, W / 2 - (box.x + box.w / 2) * k, H * 0.93 - (box.y + box.h) * k, pic.width * k, pic.height * k);
  };

  return new Promise((resolve) => {
    const key = (k: string): void => {
      if (k === 'up' || k === 'down') { text.scrollTop += (k === 'up' ? -1 : 1) * text.clientHeight * 0.3; return; }
      if (k === 'ok') { menuSound('choose'); blowAt = performance.now(); clearTimeout(timer); draw(); return; }
      if (k === 'back') {
        menuSound('back');
        clearTimeout(timer);
        release();
        p.remove();
        resolve(at);
        return;
      }
      if (list.length < 2) return;
      at = (at + (k === 'left' ? -1 : 1) + list.length) % list.length;
      menuSound('move');
      show();
    };
    const release = holdKeys(key);
    p.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-k]');
      if (b) { b.blur(); key(b.dataset.k!); }
    });
    p.addEventListener('contextmenu', (e) => { e.preventDefault(); key('back'); });
    show();
    draw();
  });
}

function boundsOf(pic: HTMLCanvasElement): { x: number; y: number; w: number; h: number } {
  const { width: W, height: H } = pic;
  const d = pic.getContext('2d')!.getImageData(0, 0, W, H).data;
  let x0 = W, x1 = 0, y0 = H, y1 = 0;
  for (let y = 0, i = 3; y < H; y++) for (let x = 0; x < W; x++, i += 4) if (d[i] > 60) {
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    y1 = y;
  }
  return x1 < x0 ? { x: 0, y: 0, w: W, h: H } : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
