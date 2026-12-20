import './style.css';
import { AREAS, ELEMENT_NAME, FAMILY_NAME, KIT_MAX, LEARN, SKILLS, SKILL_EVOLVE, SPECIES, STAT_NAME, TRAITS, TRAIT_EVOLVE, VARIANT_BY_ID, evolveAny, floorLevels, resistOf, type Area, type Element, type Family, type Species } from './game/data';
import { ITEMS, ITEM_ORDER, rollDrop, shopStock } from './game/items';
import {
  BREED_LEVEL, type MonsterData, TACTIC_NAME, breed, breedPlan, breedPlus, breedResult,
  createMonster, expToNext, healFull, knownOf, learnNew, maxLevel, poolOf, settleLearn, skillsOf, speciesOf, statsOf, traitsOf,
} from './game/Monster';
import { PARTY_MAX, type GameState, addItem, addMonster, hasSave, load, newGame, save, takeItem } from './game/State';
import {
  type FieldMap, type FieldObj, TILE, VIEW_H, VIEW_W, type Walker, areaMap, drawFigure, drawGate, drawLoot, drawSpring, drawTall, drawTile, isSolid, objAt, openWayHome, scatterLoot,
  townMap, walkerPos,
} from './game/Field';
import { BattleScene, wait } from './game/BattleScene';
import { block, confirm, hideMessage, menu, panel, say, uiBusy, uiKey, type MenuItem } from './game/Ui';
import { isMuted, music, setMuted, sfx, sound, unlockAudio } from './game/Sfx';
import { getSprite, tickWarm, warm } from './engine/Sprite';

// The game: title, field, town services and battles, wired together.

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
canvas.width = VIEW_W * TILE;
canvas.height = VIEW_H * TILE;
const ctx = canvas.getContext('2d')!;
ctx.imageSmoothingEnabled = false;

// Sideways on a phone the picture fills the whole screen: the canvas keeps its height and grows as wide as the phone's
// shape asks, showing more of the land. Elsewhere it keeps its own shape. (--land is set by the style sheet.)
const screenEl = document.getElementById('screen')!;
const isLandscape = () => getComputedStyle(screenEl).getPropertyValue('--land').trim() === '1';
let hudX = 8;
function fitCanvas(): void {
  const r = screenEl.getBoundingClientRect();
  if (!r.height) return;
  const land = isLandscape();
  const w = land ? Math.max(VIEW_W * TILE, Math.min(1300, Math.round((VIEW_H * TILE * r.width) / r.height))) : VIEW_W * TILE;
  if (w !== canvas.width) {
    canvas.width = w;
    ctx.imageSmoothingEnabled = false;
  }
  // The place and gold go where the windows start, clear of a notch.
  hudX = land ? Math.round(((document.getElementById('ui')!.getBoundingClientRect().left - r.left) * w) / r.width) + 8 : 8;
}
new ResizeObserver(fitCanvas).observe(screenEl);
window.addEventListener('resize', fitCanvas);
fitCanvas();

type Scene = 'title' | 'field' | 'battle';
let scene: Scene = 'title';
let st: GameState;
let map: FieldMap;
let player: Walker;
let follower: Walker;
let battle: BattleScene | null = null;
let busy = false; // an event is playing on the field
let fade = 0; // 0..1 black over the screen
let stepsSinceFight = 0;

const PLAYER_MODEL = 'traveler';
const PLAYER_COLOR = '#3a6ab0';

// --- input ---------------------------------------------------------------------------------

const held = new Set<string>();
let tapped: string | null = null; // a short tap still takes one step
const KEYMAP: Record<string, 'up' | 'down' | 'left' | 'right' | 'ok' | 'back'> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  w: 'up', s: 'down', a: 'left', d: 'right',
  z: 'ok', Z: 'ok', Enter: 'ok', ' ': 'ok',
  x: 'back', X: 'back', Escape: 'back', Backspace: 'back',
};

function press(k: 'up' | 'down' | 'left' | 'right' | 'ok' | 'back'): void {
  if (uiKey(k)) return;
  if (scene === 'field' && !busy) {
    if (k === 'ok') void interact();
    if (k === 'back') void fieldMenu();
  }
}

// Browsers hold audio back until the player does something.
for (const type of ['keydown', 'pointerup', 'touchend', 'click']) window.addEventListener(type, () => unlockAudio(), true);

window.addEventListener('keydown', (e) => {
  const k = KEYMAP[e.key];
  if (!k) return;
  e.preventDefault();
  if (['up', 'down', 'left', 'right'].includes(k)) { held.add(k); if (!uiBusy() && !busy) tapped = k; }
  if (!e.repeat || ['up', 'down', 'left', 'right'].includes(k)) press(k);
});
window.addEventListener('keyup', (e) => {
  const k = KEYMAP[e.key];
  if (k) held.delete(k);
});
window.addEventListener('blur', () => held.clear());

// On-screen pad (shown on touch screens). The cross key is one round key: where the thumb is, from its centre, is the
// direction, and sliding round it turns without lifting.
type PadKey = 'up' | 'down' | 'left' | 'right' | 'ok' | 'back';
const dpad = document.querySelector<HTMLElement>('#pad .dpad')!;
let padDir: PadKey | null = null;
let padPointer: number | null = null;
function setPadDir(k: PadKey | null): void {
  if (k === padDir) return;
  if (padDir) held.delete(padDir);
  padDir = k;
  for (const el of dpad.querySelectorAll<HTMLElement>('[data-k]')) el.classList.toggle('on', el.dataset.k === k);
  if (!k) return;
  held.add(k);
  if (!uiBusy() && !busy) tapped = k;
  press(k);
}
function dirAt(e: PointerEvent): PadKey | null {
  const r = dpad.getBoundingClientRect();
  const dx = e.clientX - (r.left + r.width / 2);
  const dy = e.clientY - (r.top + r.height / 2);
  // (a small dead spot in the middle, so resting the thumb there does nothing)
  if (Math.hypot(dx, dy) < r.width * 0.12) return null;
  return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
}
dpad.addEventListener('pointerdown', (e) => {
  if (isLandscape()) return; // (flicks, below)
  e.preventDefault();
  padPointer = e.pointerId;
  try { dpad.setPointerCapture(e.pointerId); } catch { /* (a pointer already gone) */ }
  setPadDir(dirAt(e));
});
dpad.addEventListener('pointermove', (e) => {
  if (e.pointerId === padPointer && !flick) setPadDir(dirAt(e));
});
const padUp = (e: PointerEvent) => {
  if (e.pointerId !== padPointer || flick) return;
  padPointer = null;
  setPadDir(null);
};
dpad.addEventListener('pointerup', padUp);
dpad.addEventListener('pointercancel', padUp);
dpad.addEventListener('contextmenu', (e) => e.preventDefault());

// Sideways: anywhere on the left half of the picture (windows aside) is the cross key. It comes to the thumb, and the way
// the thumb slides is the direction; the centre trails behind, so turning back takes only a short slide. Without a slide,
// a tap or a hold on one of the drawn arrows (or a little outside it) works as a button.
const FLICK = 12; // px of slide that makes a direction
const TRAIL = 22; // px the thumb may lead the centre by
let flick: { x: number; y: number; slid: boolean; spot: PadKey | null; hold: number } | null = null;
const moveRing = (dx: number, dy: number) => { dpad.style.transform = dx || dy ? `translate(${dx}px, ${dy}px)` : ''; };
let ringHome = { x: 0, y: 0 };
canvas.addEventListener('pointerdown', (e) => {
  if (!isLandscape() || flick || e.clientX > window.innerWidth / 2) return;
  e.preventDefault();
  const r = dpad.getBoundingClientRect();
  ringHome = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  const near = Math.hypot(e.clientX - ringHome.x, e.clientY - ringHome.y) < r.width * 0.85;
  const spot = near ? dirAt(e) : null;
  padPointer = e.pointerId;
  try { canvas.setPointerCapture(e.pointerId); } catch { /* (a pointer already gone) */ }
  flick = { x: e.clientX, y: e.clientY, slid: false, spot, hold: window.setTimeout(() => { if (flick && !flick.slid && spot) setPadDir(spot); }, 160) };
  dpad.classList.add('live');
  if (!spot) moveRing(e.clientX - ringHome.x, e.clientY - ringHome.y);
});
canvas.addEventListener('pointermove', (e) => {
  if (!flick || e.pointerId !== padPointer) return;
  const dx = e.clientX - flick.x;
  const dy = e.clientY - flick.y;
  const d = Math.hypot(dx, dy);
  if (d < FLICK) return;
  flick.slid = true;
  // (near a diagonal it keeps the way it was going)
  const wasAcross = padDir === 'left' || padDir === 'right';
  const lean = padDir ? (wasAcross ? 1.25 : 0.8) : 1;
  setPadDir(Math.abs(dx) * lean > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down');
  if (d > TRAIL) {
    flick.x = e.clientX - (dx / d) * TRAIL;
    flick.y = e.clientY - (dy / d) * TRAIL;
  }
  moveRing(flick.x - ringHome.x, flick.y - ringHome.y);
});
function endFlick(tap: boolean): void {
  if (!flick) return;
  clearTimeout(flick.hold);
  if (tap && !flick.slid && flick.spot) setPadDir(flick.spot);
  flick = null;
  padPointer = null;
  setPadDir(null);
  dpad.classList.remove('live');
  moveRing(0, 0);
}
canvas.addEventListener('pointerup', (e) => { if (e.pointerId === padPointer) endFlick(true); });
canvas.addEventListener('pointercancel', (e) => { if (e.pointerId === padPointer) endFlick(false); });
canvas.addEventListener('contextmenu', (e) => { if (isLandscape()) e.preventDefault(); });
window.addEventListener('blur', () => endFlick(false));
window.addEventListener('blur', () => { padPointer = null; setPadDir(null); });
for (const btn of document.querySelectorAll<HTMLButtonElement>('#pad .ab [data-k]')) {
  const k = btn.dataset.k as PadKey;
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try { btn.setPointerCapture(e.pointerId); } catch { /* (a pointer already gone) */ }
    btn.classList.add('down');
    press(k);
  });
  const up = () => btn.classList.remove('down');
  btn.addEventListener('pointerup', up);
  btn.addEventListener('pointercancel', up);
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
}
// Hides the browser's own bars, where the browser allows it (shown only sideways).
const full = document.getElementById('full')!;
full.hidden = !document.fullscreenEnabled;
full.addEventListener('click', () => {
  if (document.fullscreenElement) void document.exitFullscreen();
  else document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => { full.hidden = true; });
});
document.getElementById('mute')!.addEventListener('click', (e) => {
  setMuted(!isMuted());
  (e.target as HTMLButtonElement).textContent = isMuted() ? '音OFF' : '音ON';
});

// --- field --------------------------------------------------------------------------------

function walker(x: number, y: number, dy = 1): Walker {
  return { x, y, fromX: x, fromY: y, t: 1, facing: { dx: 0, dy } };
}

function enterMap(m: FieldMap, x: number, y: number): void {
  map = m;
  player = walker(x, y);
  follower = walker(x, Math.min(m.h - 2, y + 1));
  if (isSolid(map, follower.x, follower.y)) follower = walker(x, y);
  st.place = m.id;
  st.floor = m.floor;
  music(m.id);
  st.x = x;
  st.y = y;
  stepsSinceFight = 0;
  const lead = st.party[0];
  if (lead) {
    const sp = speciesOf(lead);
    for (const dy of [-1, 1]) warm(sp.model, sp.color, { dx: 0, dy }, sp.tints, sp.variant);
  }
}

function areaById(id: string): Area | undefined {
  return AREAS.find((a) => a.id === id);
}

function gateOpen(areaId: string): boolean {
  const i = AREAS.findIndex((a) => a.id === areaId);
  return i <= 0 || st.cleared.includes(AREAS[i - 1].id);
}

const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] } as const;
let lastDir: keyof typeof DIRS | null = null;

function updateField(dt: number): void {
  if (player.t < 1) {
    player.t = Math.min(1, player.t + dt / 170);
    follower.t = Math.min(1, follower.t + dt / 170);
    if (player.t >= 1) void arrive();
    return;
  }
  if (busy || uiBusy()) return;
  let dirs = (['up', 'down', 'left', 'right'] as const).filter((d) => held.has(d));
  if (!dirs.length && tapped) dirs = [tapped as 'up'];
  tapped = null;
  if (!dirs.length) return;
  const d = lastDir && dirs.includes(lastDir) && dirs.length > 1 ? dirs.find((x) => x !== lastDir)! : dirs[dirs.length - 1];
  lastDir = d;
  const [dx, dy] = DIRS[d];
  player.facing = { dx, dy };
  const nx = player.x + dx;
  const ny = player.y + dy;
  const there = objAt(map, nx, ny);
  if (isSolid(map, nx, ny) || (there && there.kind !== 'item')) {
    return;
  }
  follower.fromX = follower.x;
  follower.fromY = follower.y;
  if (follower.x !== player.x || follower.y !== player.y) {
    follower.facing = { dx: Math.sign(player.x - follower.x), dy: Math.sign(player.y - follower.y) };
  }
  follower.x = player.x;
  follower.y = player.y;
  follower.t = 0;
  player.fromX = player.x;
  player.fromY = player.y;
  player.x = nx;
  player.y = ny;
  player.t = 0;
}

async function arrive(): Promise<void> {
  st.x = player.x;
  st.y = player.y;
  const tile = map.tiles[player.y][player.x];
  if (tile === 'E') {
    await travel('town');
    return;
  }
  if (tile === '>' || tile === '<') {
    await travel(map.id, map.floor + (tile === '>' ? 1 : -1), tile === '<');
    return;
  }
  const o = objAt(map, player.x, player.y);
  if (o?.kind === 'item') {
    await pickUp(o);
    return;
  }
  if (map.area && map.floor < map.area.floors) {
    stepsSinceFight++;
    const rate = tile === ',' ? 0.1 : 0.045;
    if (stepsSinceFight > 5 && Math.random() < rate) await wildBattle(map.area);
  }
}

async function pickUp(o: FieldObj): Promise<void> {
  const was = busy;
  busy = true;
  const l = o.loot!;
  map.objs = map.objs.filter((x) => x !== o);
  const left = st.loot?.floors[map.floor];
  if (left) st.loot!.floors[map.floor] = left.filter((x) => x.x !== l.x || x.y !== l.y);
  if (l.gold) st.gold += l.gold;
  if (l.item) addItem(st, l.item);
  save(st);
  sfx.sparkle();
  await say(l.item ? [`${ITEMS[l.item].name}を ひろった！`, `（${ITEMS[l.item].desc}）`] : `${l.gold}ゴールドを ひろった！`);
  hideMessage();
  busy = was;
}

function floorName(area: Area, floor: number): string {
  return floor >= area.floors ? '最深部' : `第${floor}層`;
}

// To town, or a floor of an area (`back`: coming back from the one after it).
async function travel(place: string, floor = 1, back = false): Promise<void> {
  busy = true;
  sfx.warp();
  await fadeTo(1);
  if (place === 'town') {
    const m = townMap(st);
    const from = map?.area ? m.objs.find((o) => (o.kind === 'gate' && o.area === map.area!.id) || (o.kind === 'portal' && !map.area!.gate)) : null;
    enterMap(m, from ? from.x : m.start.x, from ? from.y + 1 : m.start.y);
    save(st);
  } else {
    const area = areaById(place)!;
    if (!map?.area) st.loot = scatterLoot(area); // (setting out anew)
    const m = areaMap(area, st, floor);
    const at = back ? m.end : m.start;
    enterMap(m, at.x, at.y);
    if (floor >= area.floors && !st.springs?.includes(area.id)) st.springs = [...(st.springs ?? []), area.id];
    save(st);
  }
  await fadeTo(0);
  busy = false;
  if (map.area) void say(`― ${map.area.name} ${floorName(map.area, map.floor)} ―`, { auto: 1200 });
}

async function fadeTo(target: number): Promise<void> {
  const from = fade;
  const t0 = performance.now();
  for (;;) {
    const k = Math.min(1, (performance.now() - t0) / 350);
    fade = from + (target - from) * k;
    if (k >= 1) return;
    await new Promise(requestAnimationFrame);
  }
}

function facingObj(): FieldObj | undefined {
  return objAt(map, player.x + player.facing.dx, player.y + player.facing.dy);
}

async function interact(): Promise<void> {
  if (player.t < 1) return;
  const o = facingObj();
  if (!o) return;
  busy = true;
  try {
    if (o.kind === 'gate') await useGate(o);
    else if (o.kind === 'healer') await healer();
    else if (o.kind === 'ranch') await ranch();
    else if (o.kind === 'breeder') await breeder();
    else if (o.kind === 'boss') await bossBattle(o);
    else if (o.kind === 'shop') await shop();
    else if (o.kind === 'portal') await portal();
    else if (o.kind === 'item') await pickUp(o);
    else if (o.kind === 'spring') await spring();
  } finally {
    hideMessage();
    busy = false;
  }
}

async function useGate(o: FieldObj): Promise<void> {
  const area = areaById(o.area!)!;
  if (!gateOpen(area.id)) {
    await say([`「${area.name}」への 門は ふうじられている。`, `${AREAS[AREAS.indexOf(area) - 1].name}の ぬしを たおせば ひらくようだ。`]);
    return;
  }
  if (st.springs?.includes(area.id)) {
    const floor = await pickEntrance(area);
    if (!floor) return;
    busy = false;
    await travel(area.id, floor);
  } else if (await confirm(`「${area.name}」(Lv${area.levels[0]}〜${area.levels[1]}・ぜんぶで ${area.floors}層) へ 旅立ちますか？`)) {
    busy = false;
    await travel(area.id);
  }
}

// Once its spring has been reached, an area can be entered there too.
function pickEntrance(area: Area): Promise<number | null> {
  return menu([
    { label: '入口から', value: 1, sub: `Lv${area.levels[0]}〜` },
    { label: 'いやしの泉から', value: area.floors, sub: st.cleared.includes(area.id) ? '' : 'ぬしの前' },
  ], { title: `${area.name}へ 旅立つ` });
}

async function spring(): Promise<void> {
  for (const m of st.party) healFull(m);
  sfx.heal();
  save(st);
  await say(['いやしの泉の 水を のんだ。', 'なかまたちは すっかり 元気になった！']);
}

// The 旅の扉: a door to the far lands, each opened by the boss of the one before.
async function portal(): Promise<void> {
  const far = AREAS.filter((a) => !a.gate);
  if (!gateOpen(far[0].id)) {
    await say(['ふしぎな 扉だ。かたく とざされている。', `${AREAS[AREAS.indexOf(far[0]) - 1].name}の ぬしを たおせば ひらくようだ。`]);
    return;
  }
  const dest = await menu(far.map((a) => ({
    label: gateOpen(a.id) ? a.name : '？？？？',
    value: a,
    sub: gateOpen(a.id) ? `Lv${a.levels[0]}〜${st.cleared.includes(a.id) ? ' ★' : ''}` : '',
    disabled: !gateOpen(a.id),
    hint: gateOpen(a.id) ? `Lv${a.levels[0]}〜${a.levels[1]}  ${a.encounters.length}しゅるいの まものが すむ` : 'まだ ひらいていない',
  })), { title: '旅の扉 ― どこへ？' });
  if (!dest) return;
  const floor = st.springs?.includes(dest.id) ? await pickEntrance(dest) : 1;
  if (!floor) return;
  busy = false;
  await travel(dest.id, floor);
}

// --- town services ------------------------------------------------------------------------

async function shop(): Promise<void> {
  await say('道具屋「いらっしゃい！ 旅の おともに どうぐは いかが？」');
  for (;;) {
    const c = await menu<string>([
      { label: 'かう', value: 'buy' },
      { label: 'うる', value: 'sell', disabled: !ITEM_ORDER.some((id) => st.items[id] && ITEMS[id].price > 0) },
      { label: 'やめる', value: 'quit' },
    ], { title: `${st.gold} G` });
    if (!c || c === 'quit') break;
    if (c === 'buy') {
      for (;;) {
        const stock = shopStock(st.cleared.length);
        const id = await menu(stock.map((i) => ({ label: ITEMS[i].name, value: i, sub: `${ITEMS[i].price}G`, disabled: ITEMS[i].price > st.gold, hint: `${ITEMS[i].desc}（もちもの ${st.items[i] ?? 0}）` })), { title: `かう  ${st.gold} G`, className: 'wide' });
        if (!id) break;
        const it = ITEMS[id];
        const most = Math.min(99 - (st.items[id] ?? 0), Math.floor(st.gold / it.price));
        if (most <= 0) { await say('道具屋「それ以上は もてないよ。」'); continue; }
        const counts = [1, 3, 5, 10, 99].filter((n) => n <= most);
        if (!counts.includes(most) && most < 99) counts.push(most);
        const n = await menu(counts.map((k) => ({ label: `${k}こ`, value: k, sub: `${k * it.price}G` })), { title: it.name });
        if (!n) continue;
        st.gold -= n * it.price;
        addItem(st, id, n);
        sfx.heal();
        await say(`道具屋「${it.name}を ${n}こだね。まいど！」`, { auto: 700 });
      }
    } else {
      for (;;) {
        const ids = ITEM_ORDER.filter((id) => st.items[id] && ITEMS[id].price > 0);
        if (!ids.length) break;
        const id = await menu(ids.map((i) => ({ label: ITEMS[i].name, value: i, sub: `${Math.floor(ITEMS[i].price / 2)}G ×${st.items[i]}` })), { title: `うる  ${st.gold} G`, className: 'wide' });
        if (!id) break;
        takeItem(st, id);
        st.gold += Math.floor(ITEMS[id].price / 2);
      }
    }
  }
  save(st);
}

// The bag on the field.
async function bag(): Promise<boolean> {
  for (;;) {
    const ids = ITEM_ORDER.filter((id) => st.items[id]);
    if (!ids.length) { await say('どうぐを なにも もっていない。'); return false; }
    const id = await menu(ids.map((i) => ({ label: ITEMS[i].name, value: i, sub: `${st.items[i]}`, disabled: !ITEMS[i].field, hint: ITEMS[i].desc + (ITEMS[i].field ? '' : '（たたかいで つかう）') })), { title: 'どうぐ', className: 'wide' });
    if (!id) return false;
    const it = ITEMS[id];
    const e = it.effect;
    if (e.kind === 'return') {
      if (!map.area) { await say('ここでは つかえない。'); continue; }
      takeItem(st, id);
      await say(`${it.name}を 空に なげた！`, { auto: 600 });
      busy = false;
      await travel('town');
      busy = true;
      return true;
    }
    const m = await pickMonster(st.party, `${it.name}を だれに？`, undefined, (x) => (e.kind === 'revive' ? x.hp > 0 : x.hp <= 0));
    if (!m) continue;
    const s = statsOf(m);
    let msg = '';
    if (e.kind === 'heal') {
      const a = Math.min(s.hp - m.hp, e.amount);
      if (a <= 0) { await say(`${m.name}の HPは まんたんだ。`); continue; }
      m.hp += a;
      msg = `${m.name}の HPが ${a} かいふくした！`;
    } else if (e.kind === 'mp') {
      const a = Math.min(s.mp - m.mp, e.amount);
      if (a <= 0) { await say(`${m.name}の MPは まんたんだ。`); continue; }
      m.mp += a;
      msg = `${m.name}の MPが ${a} かいふくした！`;
    } else if (e.kind === 'revive') {
      m.hp = Math.max(1, Math.floor(s.hp * e.ratio));
      msg = `${m.name}が 生きかえった！`;
    } else if (e.kind === 'fruit') {
      m.bonus = { ...m.bonus, [e.stat]: (m.bonus?.[e.stat] ?? 0) + e.amount };
      const names = { hp: 'さいだいHP', mp: 'さいだいMP', atk: 'こうげき', def: 'しゅび', agi: 'すばやさ', wis: 'かしこさ' };
      if (e.stat === 'hp') m.hp += e.amount;
      if (e.stat === 'mp') m.mp += e.amount;
      msg = `${m.name}の ${names[e.stat]}が ${e.amount} あがった！`;
    } else continue;
    takeItem(st, id);
    sfx.heal();
    await say([`${m.name}に ${it.name}を つかった！`, msg]);
    if (e.kind === 'fruit') {
      // A stat raised may be enough to learn something.
      knownOf(m);
      const lines = learnNew(m);
      if (lines.length) await say(lines);
      await settlePending(m);
    }
  }
}

async function healer(): Promise<void> {
  await say('いやしの神官「旅の疲れを いやしてあげましょう。」');
  for (const m of [...st.party, ...st.ranch]) healFull(m);
  sfx.heal();
  save(st);
  await say(['なかまたちの HPと MPが すっかり かいふくした！', '（冒険の記録を つけました）']);
}

function monsterLine(m: MonsterData): string {
  const s = statsOf(m);
  return `Lv${m.level} HP${m.hp}/${s.hp}`;
}

function detailHtml(m: MonsterData): string {
  const sp = speciesOf(m);
  const s = statsOf(m);
  const skills = skillsOf(m).map((id) => `<span class="sk${SKILLS[id].signature ? ' sig' : ''}">${SKILLS[id].name}</span>`).join('') || 'なし';
  const traits = traitsOf(m).map((id) => `<span class="sk tr">${TRAITS[id].name}</span>`).join('') || 'なし';
  const count = knownOf(m).length;
  // What comes next: what it learns soonest (by level, or sooner by a stat), and what it has that grows.
  const ahead: Array<[number, string]> = [];
  for (const id of poolOf(m)) {
    const r = LEARN[id];
    const nm = SKILLS[id] ? SKILLS[evolveAny(id, r.lv)].name : `「${TRAITS[evolveAny(id, r.lv)].name}」`;
    ahead.push([Math.max(r.lv, m.level + 1), `${nm}（${STAT_NAME[r.stat]}${r.need}でも）`]);
  }
  for (const id of skillsOf(m)) if (SKILL_EVOLVE[id]) ahead.push([SKILL_EVOLVE[id][0], `${SKILLS[id].name}→${SKILLS[SKILL_EVOLVE[id][1]].name}`]);
  for (const id of traitsOf(m)) if (TRAIT_EVOLVE[id]) ahead.push([TRAIT_EVOLVE[id][0], `「${TRAITS[id].name}」→「${TRAITS[TRAIT_EVOLVE[id][1]].name}」`]);
  ahead.sort((a, b) => a[0] - b[0]);
  const nexts = ahead.filter(([lv]) => lv > m.level).slice(0, 2).map(([lv, txt]) => `Lv${lv} ${txt}`).join(' / ');
  const left = poolOf(m).length;
  return `<div class="det-head"><b>${m.name}</b> <span>${FAMILY_NAME[sp.family]} ★${sp.rank}${sp.variant ? ` [${VARIANT_BY_ID[sp.variant].label}]` : ''}</span> <span class="plus">+${m.plus}</span></div>
    <div class="det-grid">
      <span>レベル</span><b>${m.level} / ${maxLevel(m)}</b><span>つぎまで</span><b>${m.level >= maxLevel(m) ? '-' : expToNext(m.level) - m.exp}</b>
      <span>HP</span><b>${m.hp}/${s.hp}</b><span>MP</span><b>${m.mp}/${s.mp}</b>
      <span>こうげき</span><b>${s.atk}</b><span>しゅび</span><b>${s.def}</b>
      <span>すばやさ</span><b>${s.agi}</b><span>かしこさ</span><b>${s.wis}</b>
      <span>さくせん</span><b>${TACTIC_NAME[m.tactic]}</b><span>世代</span><b>${m.generation}</b>
    </div>
    <div class="det-skills">とくぎ: ${skills}</div>
    <div class="det-skills">体質: ${traits}<span class="sk none">${count}/${KIT_MAX}</span></div>
    <div class="det-skills">耐性: ${resistText(sp)}</div>
    ${nexts ? `<div class="det-next">つぎ: ${nexts}${left > 1 ? `（おぼえられる のこり ${left}）` : ''}</div>` : ''}
    <div class="det-desc">${sp.desc}</div>`;
}

// What the species resists from birth (and what it is weak to).
function resistText(sp: Species): string {
  const r = resistOf(sp);
  const tags: string[] = [];
  for (const [el, lv] of Object.entries(r.el)) tags.push(`<span class="sk rs">${elementName(el)}${lv === 'null' ? '無効-100%' : '耐性-50%'}</span>`);
  if (r.noPoison) tags.push('<span class="sk rs">毒無効</span>');
  if (r.noSleep) tags.push('<span class="sk rs">眠り無効</span>');
  if (r.weak) tags.push(`<span class="sk wk">${elementName(r.weak)}弱点+50%</span>`);
  return tags.join('') || 'なし';
}

function elementName(e: string): string {
  return ELEMENT_NAME[e as Element] || e;
}

// A list of monsters with a detail window following the cursor.
async function pickMonster(list: MonsterData[], title: string, extra?: (m: MonsterData) => string | undefined, disabled?: (m: MonsterData) => boolean): Promise<MonsterData | null> {
  if (!list.length) return null;
  const det = panel('', 'detail');
  const port = document.createElement('canvas');
  port.className = 'portrait';
  const show = (i: number) => {
    const m = list[i];
    det.innerHTML = detailHtml(m);
    det.prepend(port);
    const sp = speciesOf(m);
    const spr = getSprite(sp.model, sp.color, { dx: 1, dy: 1 }, { kind: 'still' }, sp.tints, sp.variant);
    port.width = 96;
    port.height = 136;
    const c = port.getContext('2d')!;
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, 96, 136);
    if (spr) c.drawImage(spr, 0, 0, 96, 136);
  };
  const r = await menu(
    list.map((m) => ({ label: m.name, value: m, sub: extra?.(m) ?? monsterLine(m), disabled: disabled?.(m) })),
    { title, className: 'list', onMove: show },
  );
  det.remove();
  return r;
}

async function ranch(): Promise<void> {
  await say('牧場番「おう、なかまの 入れかえかい？ 牧場の まものは わしが あずかっとるぞ。」');
  for (;;) {
    const c = await menu<string>([
      { label: 'つれていく', value: 'take', disabled: !st.ranch.length || st.party.length >= PARTY_MAX, hint: '牧場から パーティに くわえる' },
      { label: 'あずける', value: 'leave', disabled: st.party.length <= 1, hint: 'パーティから 牧場へ' },
      { label: 'いれかえる', value: 'swap', disabled: !st.ranch.length, hint: 'パーティと 牧場の まものを 入れかえる' },
      { label: 'わかれる', value: 'release', disabled: !st.ranch.length, hint: '牧場の まものを 野に かえす' },
      { label: 'やめる', value: 'quit' },
    ], { title: `牧場 (${st.ranch.length}匹)` });
    if (!c || c === 'quit') break;
    if (c === 'take') {
      const m = await pickMonster(st.ranch, 'だれを つれていく？');
      if (m) { st.ranch.splice(st.ranch.indexOf(m), 1); st.party.push(m); }
    } else if (c === 'leave') {
      const m = await pickMonster(st.party, 'だれを あずける？');
      if (m) { st.party.splice(st.party.indexOf(m), 1); st.ranch.push(m); }
    } else if (c === 'swap') {
      const a = await pickMonster(st.party, 'パーティの だれと？');
      if (!a) continue;
      const b = await pickMonster(st.ranch, '牧場の だれを？');
      if (!b) continue;
      st.party[st.party.indexOf(a)] = b;
      st.ranch[st.ranch.indexOf(b)] = a;
    } else if (c === 'release') {
      const m = await pickMonster(st.ranch, 'だれと わかれる？');
      if (m && (await confirm(`${m.name}と 本当に わかれますか？`))) {
        st.ranch.splice(st.ranch.indexOf(m), 1);
        await say(`${m.name}は 野に かえっていった…`);
      }
    }
  }
  save(st);
}

async function breeder(): Promise<void> {
  await say([
    '配合師「ふたつの まものを かけあわせ 新たな いのちを 生みだすのじゃ。」',
    `「レベル${BREED_LEVEL}以上の まものが 2匹 ひつようじゃ。親は いなくなるが 子は 強さを うけつぐぞ。」`,
  ]);
  const all = [...st.party, ...st.ranch];
  const ready = (m: MonsterData) => m.level >= BREED_LEVEL;
  if (all.filter(ready).length < 2) {
    await say('配合師「…まだ 配合できる まものが おらんようじゃな。鍛えてから 来るがよい。」');
    return;
  }
  const pedigree = await pickMonster(all, '血統（親1）を えらぶ', undefined, (m) => !ready(m));
  if (!pedigree) return;
  const partner = await pickMonster(all.filter((m) => m !== pedigree), '相手（親2）を えらぶ', (m) => {
    if (!ready(m)) return `Lv${m.level}`;
    const r = breedResult(pedigree, m);
    return st.seen.includes(r.id) ? `→ ${r.name}` : '→ ？？？';
  }, (m) => !ready(m));
  if (!partner) return;
  const child = breedResult(pedigree, partner);
  const plus = breedPlus(pedigree, partner);
  const label = (id: string) => (SKILLS[id] ? SKILLS[id].name : `〈${TRAITS[id].name}〉`);
  const plan = breedPlan(pedigree, partner, child);
  await say([
    `生まれた ときから: ${plan.known.length ? plan.known.map(label).join('・') : 'なし'}`,
    `成長して おぼえられる: ${plan.pool.length}こ（${plan.pool.slice(0, 6).map(label).join('・')}${plan.pool.length > 6 ? ' ほか' : ''}）`,
  ]);
  if (!(await confirm(`${pedigree.name} と ${partner.name} から ${child.name}(+${plus}) が 生まれる。よいか？`))) return;
  const baby = breed(pedigree, partner);
  for (const list of [st.party, st.ranch]) {
    for (const p of [pedigree, partner]) {
      const i = list.indexOf(p);
      if (i >= 0) list.splice(i, 1);
    }
  }
  sfx.breed();
  await block(flashScreen());
  addMonster(st, baby);
  if (!st.party.length) st.party.push(st.ranch.pop()!);
  await say([`なんと！ ${baby.name}が 生まれた！`, `（+${baby.plus}  ${st.party.includes(baby) ? 'パーティに くわわった' : '牧場に あずけた'}）`]);
  save(st);
}

// Something learned while it already has eight: the player picks one to forget (or gives up the new one).
async function settlePending(m: MonsterData): Promise<void> {
  const name = (id: string) => (SKILLS[id] ? SKILLS[id].name : `〈${TRAITS[id].name}〉`);
  const desc = (id: string) => `${SKILLS[id] ? '[とくぎ] ' + SKILLS[id].desc : '[体質] ' + TRAITS[id].desc}`;
  for (const id of [...(m.pending ?? [])]) {
    await say([`${m.name}は ${name(id)}を おぼえようと している。`, `しかし とくぎと体質は もう ${KIT_MAX}つ ある！`]);
    for (;;) {
      const drop = await menu<string>(
        [...knownOf(m).map((k) => ({ label: name(k), value: k, hint: desc(k) })), { label: `${name(id)}（おぼえない）`, value: id, sub: 'NEW', hint: desc(id) }],
        { title: `${m.name}: わすれるものを えらぶ` },
      );
      if (drop === null || drop === undefined) {
        if (await confirm(`${name(id)}を おぼえるのを あきらめますか？`)) { await say(settleLearn(m, id, id)); break; }
        continue;
      }
      if (drop !== id && !(await confirm(`${name(drop)}を わすれて ${name(id)}を おぼえますか？`))) continue;
      await say(settleLearn(m, id, drop));
      break;
    }
  }
}

let flashAt = -1e9;
async function flashScreen(): Promise<void> {
  flashAt = performance.now();
  await wait(900);
}

// --- field menu -----------------------------------------------------------------------------

async function fieldMenu(): Promise<void> {
  busy = true;
  try {
    // Anything left waiting to be learned (an old save, a battle closed early) is settled first.
    for (const m of [...st.party, ...st.ranch]) if (m.pending?.length) await settlePending(m);
    for (;;) {
      const c = await menu<string>([
        { label: 'つよさ', value: 'status' },
        { label: 'どうぐ', value: 'items' },
        { label: 'ならびかえ', value: 'order' },
        { label: 'さくせん', value: 'tactic' },
        { label: 'ずかん', value: 'book' },
        { label: 'きろく', value: 'save' },
      ], { title: `${st.gold} G`, className: 'fieldmenu' });
      if (!c) break;
      if (c === 'status') await pickMonster([...st.party, ...st.ranch], `なかま (パーティ${st.party.length} / 牧場${st.ranch.length})`, (m) => (st.party.includes(m) ? `★ Lv${m.level}` : `Lv${m.level}`));
      if (c === 'order') {
        const a = await pickMonster(st.party, 'だれを うごかす？');
        if (!a) continue;
        const b = await pickMonster(st.party, 'だれと 入れかえる？');
        if (!b) continue;
        const i = st.party.indexOf(a);
        const j = st.party.indexOf(b);
        [st.party[i], st.party[j]] = [st.party[j], st.party[i]];
        enterMap(map, player.x, player.y);
      }
      if (c === 'tactic') {
        const m = await pickMonster(st.party, 'だれの さくせん？', (x) => TACTIC_NAME[x.tactic]);
        if (!m) continue;
        const t = await menu((Object.keys(TACTIC_NAME) as Array<keyof typeof TACTIC_NAME>).map((k) => ({ label: TACTIC_NAME[k], value: k, sub: m.tactic === k ? '●' : '' })), { title: m.name });
        if (t) m.tactic = t;
      }
      if (c === 'book') await showBook();
      if (c === 'items' && (await bag())) break;
      if (c === 'save') {
        save(st);
        await say('冒険の記録を つけました。');
      }
    }
  } finally {
    busy = false;
  }
}

async function showBook(): Promise<void> {
  const families = Object.keys(FAMILY_NAME) as Family[];
  const number = new Map(SPECIES.map((sp, i) => [sp.id, i + 1]));
  let start = 0;
  for (;;) {
    const fam = await menu(families.map((f) => {
      const all = SPECIES.filter((sp) => sp.family === f);
      return { label: FAMILY_NAME[f], value: f, sub: `${all.filter((sp) => st.seen.includes(sp.id)).length}/${all.length}` };
    }), { title: `ずかん ${st.seen.length}/${SPECIES.length}  (もった ${st.owned.length})`, start, cols: 2 });
    if (!fam) return;
    start = families.indexOf(fam);
    const list = SPECIES.filter((sp) => sp.family === fam);
    const items: MenuItem<string>[] = list.map((sp) => {
      const seen = st.seen.includes(sp.id);
      const v = sp.variant ? VARIANT_BY_ID[sp.variant].label : '';
      return {
        label: seen ? sp.name : '？？？？',
        value: sp.id,
        sub: `${String(number.get(sp.id)).padStart(3, '0')} ${st.owned.includes(sp.id) ? '●' : seen ? '○' : ''}`,
        hint: seen ? `★${sp.rank}${v ? ` [${v}]` : ''}  ${sp.desc}${sp.weak ? `（${elementName(sp.weak)}に弱い）` : ''}` : 'まだ 出会っていない',
      };
    });
    await menu(items, { title: `${FAMILY_NAME[fam]} ${list.filter((sp) => st.seen.includes(sp.id)).length}/${list.length}`, className: 'list book', cols: 2 });
  }
}

// --- battles -----------------------------------------------------------------------------------

function pickWeighted<T>(list: Array<[T, number]>): T {
  const total = list.reduce((n, [, w]) => n + w, 0);
  let r = Math.random() * total;
  for (const [v, w] of list) if ((r -= w) <= 0) return v;
  return list[list.length - 1][0];
}

// Wild monsters are a little weaker than raised ones (their stats x0.55).
const WILD_PLUS = -18;

async function wildBattle(area: Area): Promise<void> {
  const r = Math.random();
  const n = Math.min(st.party.length + 1, r < 0.45 ? 1 : r < 0.85 ? 2 : 3);
  const foes: MonsterData[] = [];
  for (let i = 0; i < n; i++) {
    const id = pickWeighted(area.encounters);
    const [lo, hi] = floorLevels(area, map.floor);
    const lv = lo + Math.floor(Math.random() * (hi - lo + 1));
    foes.push(createMonster(id, lv, area.wildPlus ?? WILD_PLUS));
  }
  const names = [...new Set(foes.map((f) => f.name))];
  await fight(foes, area, false, `${names.join('と ')}${names.length === 1 && foes.length > 1 ? 'たち' : ''}が あらわれた！`);
}

async function bossBattle(o: FieldObj): Promise<void> {
  const area = areaById(o.area!)!;
  await say([`${area.boss.name}「ここは わしの なわばりじゃ…」`, '「力を しめしてみよ！」']);
  const b = area.boss;
  const boss = createMonster(b.species, b.level, b.plus);
  boss.name = b.name;
  const foes = [boss, ...b.minions.map(([id, lv]) => createMonster(id, lv))];
  // Order: boss in the middle slot 0, minions to its sides.
  await fight(foes, area, true, `${b.name}が おそいかかってきた！`);
}

async function fight(foes: MonsterData[], area: Area | null, boss: boolean, intro: string): Promise<void> {
  busy = true;
  held.clear();
  for (const f of foes) if (!st.seen.includes(f.species)) st.seen.push(f.species);
  const fighters = st.party.filter((m) => m.hp > 0);
  if (!fighters.length) {
    busy = false;
    return;
  }
  battle = new BattleScene(st.party, foes, area, boss, { items: st.items, take: (id) => takeItem(st, id) });
  scene = 'battle';
  const outcome = await battle.run(intro);
  if (outcome === 'win') {
    await battle.rewards((g) => (st.gold += g), settlePending, st.ranch);
    const drops: string[] = [];
    for (const f of foes) {
      const d = rollDrop(speciesOf(f).rank, boss && f === foes[0], battle.dropRate);
      if (d) drops.push(d);
    }
    for (const d of drops) {
      addItem(st, d);
      await say(`まものは ${ITEMS[d].name}を おとしていった！`);
    }
    if (boss && area) {
      st.cleared.push(area.id);
      sfx.bossDown();
      map.objs = map.objs.filter((o) => o.kind !== 'boss');
      openWayHome(map.tiles);
      const next = AREAS[AREAS.indexOf(area) + 1];
      await say([`${area.boss.name}を うちたおした！`, next ? (next.gate ? `町の「${next.name}」への 門が ひらいた！` : `町の 旅の扉から「${next.name}」へ 行けるように なった！`) : 'すべての ぬしを たおした！ おめでとう！']);
    }
  } else if (outcome === 'scouted') {
    const m = battle.joinedMonster!;
    sfx.join();
    if (await confirm(`${m.name}を なかまに しますか？`)) {
      const fresh = createMonster(m.species, m.level, Math.max(0, m.plus));
      const where = addMonster(st, fresh);
      await say(`${fresh.name}が なかまに くわわった！${where === 'ranch' ? '（牧場へ おくられた）' : ''}`);
    } else {
      await say(`${m.name}は さびしそうに 去っていった…`);
    }
  } else if (outcome === 'lose') {
    sfx.lose();
    await say(['なかまたちは ぜんめつした…', '目の前が まっくらに なった。']);
    battle.close();
    battle = null;
    scene = 'field';
    await fadeTo(1);
    st.gold = Math.floor(st.gold / 2);
    for (const m of [...st.party, ...st.ranch]) healFull(m);
    const m = townMap(st);
    enterMap(m, m.start.x, m.start.y);
    await fadeTo(0);
    await say(['いやしの神官「おお、気がつきましたか。」', '（ゴールドが 半分に なった）']);
    save(st);
    busy = false;
    return;
  }
  battle.close();
  battle = null;
  scene = 'field';
  music(map.id);
  stepsSinceFight = 0;
  save(st);
  busy = false;
}

// --- title ---------------------------------------------------------------------------------------

async function title(): Promise<void> {
  scene = 'title';
  music('title');
  const items: MenuItem<string>[] = [{ label: 'はじめから', value: 'new' }];
  if (hasSave()) items.unshift({ label: 'つづきから', value: 'cont' });
  const c = await menu(items, { className: 'title-menu', cancel: false });
  if (c === 'cont') {
    const loaded = load();
    if (loaded) {
      st = loaded;
      const area = areaById(st.place);
      const m = area ? areaMap(area, st, st.floor || 1) : townMap(st);
      // (a save from before the areas had floors starts at the way in)
      const fits = (!area || st.floor) && !isSolid(m, st.x, st.y) && !objAt(m, st.x, st.y);
      enterMap(m, fits ? st.x : m.start.x, fits ? st.y : m.start.y);
      scene = 'field';
      return;
    }
  }
  if (hasSave() && !(await confirm('いまの 記録は きえてしまいます。はじめから あそびますか？'))) return title();
  await say(['ここは まものと 人が ともに くらす 町。', 'あなたは 今日から まもの使いとして 旅立つことに なった。', 'さいしょの あいぼうを えらんでください。']);
  const starters = ['purun', 'chutaro', 'kinokko'];
  for (const id of starters) {
    const sp = speciesOf({ species: id });
    warm(sp.model, sp.color, { dx: 1, dy: 1 }, sp.tints, sp.variant);
  }
  let pick: string | null = null;
  while (!pick) {
    const tmp = starters.map((id) => createMonster(id, 3));
    const m = await pickMonster(tmp, 'あいぼうを えらぶ');
    if (m && (await confirm(`${m.name}を あいぼうに しますか？`))) pick = m.species;
  }
  st = newGame(pick);
  const m = townMap(st);
  enterMap(m, m.start.x, m.start.y);
  scene = 'field';
  save(st);
  await say(['牧場番「おう、新しい まもの使いか！」', '「北の 門から 外へ 出られるぞ。まずは はじまりの草原へ 行ってみな。」', '「どの 土地も いちばん 奥に ぬしが いる。なかまを ふやして じっくり 育てながら 進むんだぞ。」', '（矢印キーで移動、Zで調べる、Xでメニュー）']);
}

// --- drawing -----------------------------------------------------------------------------------------

function drawField(time: number): void {
  const W = canvas.width;
  const H = canvas.height;
  const pp = walkerPos(player);
  let camX = pp.x * TILE + TILE / 2 - W / 2;
  let camY = pp.y * TILE + TILE / 2 - H / 2;
  // (a map narrower than the picture sits in its middle, with woods around)
  camX = map.w * TILE < W ? (map.w * TILE - W) / 2 : Math.max(0, Math.min(map.w * TILE - W, camX));
  camY = Math.max(0, Math.min(map.h * TILE - H, camY));
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  const x0 = Math.floor(camX / TILE);
  const y0 = Math.floor(camY / TILE);
  const cols = Math.ceil(W / TILE);
  for (let ty = y0; ty <= y0 + VIEW_H + 1; ty++) {
    for (let tx = x0; tx <= x0 + cols + 1; tx++) {
      drawTile(ctx, map, tx, ty, Math.round(tx * TILE - camX), Math.round(ty * TILE - camY), time);
    }
  }
  // Tall things and figures, back to front by row.
  type Thing = { y: number; draw: () => void };
  const things: Thing[] = [];
  for (let ty = y0 - 1; ty <= y0 + VIEW_H + 2; ty++) {
    for (let tx = x0 - 1; tx <= x0 + cols + 1; tx++) {
      if ((map.tiles[ty]?.[tx] ?? 'T') === 'T') things.push({ y: ty, draw: () => drawTall(ctx, map, tx, ty, Math.round(tx * TILE - camX), Math.round(ty * TILE - camY)) });
    }
  }
  for (const o of map.objs) {
    const px = Math.round(o.x * TILE - camX);
    const py = Math.round(o.y * TILE - camY);
    if (o.kind === 'gate') {
      const area = areaById(o.area!)!;
      things.push({ y: o.y, draw: () => drawGate(ctx, px, py, gateOpen(area.id), time, area.ground) });
    } else if (o.kind === 'portal') {
      const first = AREAS.find((a) => !a.gate)!;
      things.push({ y: o.y, draw: () => drawGate(ctx, px, py, gateOpen(first.id), time, '#a060f0') });
    } else if (o.kind === 'item') {
      things.push({ y: o.y - 0.1, draw: () => drawLoot(ctx, px, py, time) });
    } else if (o.kind === 'spring') {
      things.push({ y: o.y, draw: () => drawSpring(ctx, px, py, time) });
    } else if (o.model && o.color) {
      const scale = o.kind === 'boss' ? 1.6 : 1;
      things.push({
        y: o.y,
        draw: () => {
          const spr = getSprite(o.model!, o.color!, { dx: 0, dy: 1 }, { kind: 'idle', time }, o.tints, o.fx);
          if (!spr) return;
          const w = spr.width * scale;
          const h = spr.height * scale;
          ctx.drawImage(spr, px + TILE / 2 - w / 2, py + TILE - h + 6 * scale, w, h);
        },
      });
    }
  }
  const moving = player.t < 1;
  const lead = st.party[0];
  if (lead) {
    const fp = walkerPos(follower);
    const sp = speciesOf(lead);
    things.push({ y: fp.y, draw: () => drawFigure(ctx, sp.model, sp.color, follower.facing, Math.round(fp.x * TILE - camX), Math.round(fp.y * TILE - camY), time + 300, moving, sp.tints, sp.variant) });
  }
  things.push({ y: pp.y + 0.01, draw: () => drawFigure(ctx, PLAYER_MODEL, PLAYER_COLOR, player.facing, Math.round(pp.x * TILE - camX), Math.round(pp.y * TILE - camY), time, moving) });
  things.sort((a, b) => a.y - b.y);
  for (const t of things) t.draw();

  // Labels over the town's people and gates when next to them.
  const near = facingObj();
  if (near?.label && !busy) {
    const px = near.x * TILE - camX + TILE / 2;
    const py = near.y * TILE - camY - 46;
    ctx.font = '16px "DotGothic16", monospace';
    ctx.textAlign = 'center';
    const w = ctx.measureText(near.label).width + 16;
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(px - w / 2, py - 18, w, 26);
    ctx.fillStyle = '#fff';
    ctx.fillText(near.label, px, py);
  }
  // HUD: place and gold.
  ctx.font = '16px "DotGothic16", monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  const hud = `${map.area ? `${map.area.name} ${floorName(map.area, map.floor)}` : 'まものの町'}  ${st.gold}G`;
  ctx.fillRect(hudX, 8, Math.max(220, ctx.measureText(hud).width + 16), 28);
  ctx.fillStyle = '#fff';
  ctx.fillText(hud, hudX + 8, 28);
}

function drawTitle(time: number): void {
  const W = canvas.width;
  const H = canvas.height;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1a2050');
  g.addColorStop(0.6, '#5a70b0');
  g.addColorStop(0.61, '#4a7a40');
  g.addColorStop(1, '#203020');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.3 + 0.5 * Math.abs(Math.sin(time / 700 + i))})`;
    ctx.fillRect((i * 173) % W, (i * 71) % 260, 2, 2);
  }
  const cast = [['blob', '#4f9be8'], ['goblin', '#6aa050'], ['ghost', '#c8d0e8'], ['mushroom', '#d06048'], ['bat', '#6e5a9a'], ['golem', '#8a8070']] as const;
  cast.forEach(([m, c], i) => {
    const spr = getSprite(m, c, { dx: i < 3 ? 1 : -1, dy: 1 }, { kind: 'idle', time: time + i * 200 });
    if (!spr) return;
    const x = W / 2 - 280 + i * 110;
    ctx.drawImage(spr, x - 48, 360, 96, 136);
  });
  ctx.textAlign = 'center';
  ctx.font = 'bold 54px "DotGothic16", monospace';
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#101030';
  ctx.strokeText('まもの使いの旅', W / 2, 130);
  ctx.fillStyle = '#ffe070';
  ctx.fillText('まもの使いの旅', W / 2, 130);
  ctx.font = '18px "DotGothic16", monospace';
  ctx.fillStyle = '#dde';
  ctx.fillText('― モンスター育成RPG 試作 ―', W / 2, 170);
}

let last = performance.now();
function frame(time: number): void {
  const dt = Math.min(50, time - last);
  last = time;
  if (scene === 'field' && map) {
    updateField(dt);
    drawField(time);
  } else if (scene === 'battle' && battle) {
    battle.draw(ctx, time);
  } else if (scene === 'title') {
    drawTitle(time);
  }
  const fa = 1 - (time - flashAt) / 900;
  if (fa > 0) {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(1, fa * 1.5)})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  if (fade > 0) {
    ctx.fillStyle = `rgba(0,0,0,${fade})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  tickWarm(4);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
void title();

// For checking the game from the console.
(window as unknown as { __dbg: () => unknown }).__dbg = () => ({ scene, busy, ui: uiBusy(), held: [...held], player, place: st?.place, floor: st?.floor, objs: map?.objs, tiles: map?.tiles.map((r) => r.join('')), start: map?.start, end: map?.end });
(window as unknown as { __sound: unknown }).__sound = sound;
(window as unknown as { __fight: () => unknown }).__fight = () => (!busy ? wildBattle(map?.area ?? AREAS[0]) : 'busy');
(window as unknown as { __breed: () => unknown }).__breed = () => (st && !busy ? breeder() : 'busy');
(window as unknown as { __give: (id: string, lv: number) => unknown }).__give = (id: string, lv: number) => st && addMonster(st, createMonster(id, lv));
(window as unknown as { __go: (id: string, floor?: number) => unknown }).__go = (id: string, floor = 1) => (st && !busy ? travel(id, floor) : 'busy');
