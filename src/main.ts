import './style.css';
import { AURA_NAME, CALL_SAND, GRAIN_SAND, SAND, boonAt, meetRate, stepSand, turnSand, walkSpeed } from './game/Outing';
import { RARES, needOf, rumorOf, AREAS, MAIN_AREAS, areaAt, areaById, tierOf, ELEMENT_NAME, FAMILY_NAME, SIZE_NAME, fitting, kitMax, sizeOf, LEARN, SKILLS, SKILL_EVOLVE, SPECIES, STAT_NAME, TRAITS, TRAIT_EVOLVE, VARIANT_BY_ID, evolveAny, floorLevels, resistOf, type Area, type Element, type Family, type Species } from './game/data';
import { ITEMS, ITEM_ORDER, peddlerStock, rollDrop, rollPrize, shopStock, type Ware } from './game/items';
import {
  BREED_LEVEL, type MonsterData, TACTIC_NAME, bossTeam, wildOne, breed, breedChoices, breedLater, breedPlus, breedResult,
  createMonster, expToNext, gainExp, healFull, knownOf, learnNew, maxLevel, poolOf, settleLearn, skillsOf, speciesOf, statsOf, traitsOf,
} from './game/Monster';
import { PARTY_MAX, type GameState, addItem, hasRoom, placesOf, trimParty, isOpen, addMonster, hasSave, load, newGame, save, takeItem } from './game/State';
import {
  type FieldMap, type FieldObj, TILE, VIEW_H, VIEW_W, type Walker, areaMap, drawAmbient, drawFigure, drawGround, drawLoot, drawSecret, drawSpring, bossThere, drawTall, drawTile, isSolid, objAt, openWayHome, scatterLoot, tamerName,
  walkerPos,
} from './game/Field';
import { bookPage, numberOf } from './game/Book';
import { drawFloorMap, lookAround, mapShown, toggleMap } from './game/FloorMap';
import { Battle, type Battler } from './game/Battle';
import { type TownRow, TownView } from './game/TownView';
import { BattleScene, foresee, ranchShare, wait } from './game/BattleScene';
import { arenaKinds, arenaTeam, boutLevel, isBigBout, restAfter } from './game/Arena';
import { view } from './engine/View';
import { block, confirm, fitPanel, hideMessage, menu, panel, say, uiBusy, uiKey, type MenuItem } from './game/Ui';
import { isMuted, music, setMuted, sfx, sound, unlockAudio } from './game/Sfx';
import { SPRITE_H, SPRITE_W, fitSprite, getSprite, putSprite, startWorkers, tickWarm, warm, warmLeft } from './engine/Sprite';

// The game: title, field, town services and battles, wired together.

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
canvas.width = VIEW_W * TILE;
canvas.height = VIEW_H * TILE;
const ctx = canvas.getContext('2d', { alpha: false })!;
ctx.imageSmoothingEnabled = false;

// Sideways on a phone the picture fills the whole screen: the canvas keeps its height and grows as wide as the phone's
// shape asks, showing more of the land. Elsewhere it keeps its own shape. (--land is set by the style sheet.)
const screenEl = document.getElementById('screen')!;
const isLandscape = () => getComputedStyle(screenEl).getPropertyValue('--land').trim() === '1';
let hudX = 8;
let fighting = false; // whether the battle is on the canvas
let landW = canvas.width; // the width of the land shown (the canvas has more pixels in a battle)
function fitCanvas(): void {
  const r = screenEl.getBoundingClientRect();
  if (!r.height) return;
  const land = isLandscape();
  const w = land ? Math.max(VIEW_W * TILE, Math.min(1300, Math.round((VIEW_H * TILE * r.width) / r.height))) : VIEW_W * TILE;
  landW = w;
  const shown = land ? r.height : (canvas.getBoundingClientRect().width * VIEW_H) / VIEW_W;
  view.sharp = Math.max(1, Math.min(2, (shown * (window.devicePixelRatio || 1)) / (VIEW_H * TILE)));
  sizeCanvas();
  // The place and gold go where the windows start, clear of a notch.
  hudX = land ? Math.round(((document.getElementById('ui')!.getBoundingClientRect().left - r.left) * w) / r.width) + 8 : 8;
}
// A battle is drawn with as many pixels as the screen has (its monsters are made for that); the rest is made of
// pixels of one size, and has just those.
function sizeCanvas(): void {
  const k = fighting ? view.sharp : 1;
  const w = Math.round(landW * k);
  const h = Math.round(VIEW_H * TILE * k);
  if (w === canvas.width && h === canvas.height) return;
  view.k = k;
  canvas.width = w;
  canvas.height = h;
  canvas.classList.toggle('fine', k > 1);
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.imageSmoothingEnabled = false;
}
new ResizeObserver(fitCanvas).observe(screenEl);
window.addEventListener('resize', fitCanvas);
fitCanvas();

type Scene = 'boot' | 'title' | 'town' | 'field' | 'battle';
let scene: Scene = 'boot';
let st: GameState;
let map: FieldMap;
let player: Walker;
let followers: Walker[] = []; // the party in a line behind the player, lead first
let battle: BattleScene | null = null;
let town: TownView | null = null; // its window, while the player is in town
let busy = false; // an event is playing on the field
let fade = 0; // 0..1 black over the screen
let stepsSinceFight = 0;
let nextWild: { at: string; foes: MonsterData[] } | null = null; // who comes out next (drawn while you walk)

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
  if ((e.key === 'm' || e.key === 'M') && !e.repeat && scene === 'field') { toggleMap(); wakeFrame(); }
  const k = KEYMAP[e.key];
  if (!k) return;
  e.preventDefault();
  wakeFrame();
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
  wakeFrame();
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
// A thumb held down is never the start of picking out text, nor of the browser's own menu or magnifying glass. (The keys
// go by pointer events, which come all the same; a mouse keeps its right button's menu.)
document.addEventListener('selectstart', (e) => e.preventDefault());
document.addEventListener('contextmenu', (e) => { if ((e as PointerEvent).pointerType !== 'mouse' && matchMedia('(pointer: coarse)').matches) e.preventDefault(); });
const noHold = (e: TouchEvent) => { if (e.cancelable) e.preventDefault(); };
document.getElementById('pad')!.addEventListener('touchstart', noHold, { passive: false });
canvas.addEventListener('touchstart', (e) => { if (isLandscape()) noHold(e); }, { passive: false });
// Hides the browser's own bars, where the browser allows it (shown only sideways).
const full = document.getElementById('full')!;
full.hidden = !document.fullscreenEnabled;
full.addEventListener('click', () => {
  if (document.fullscreenElement) void document.exitFullscreen();
  else document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => { full.hidden = true; });
});
// The floor's map on or off (FloorMap.ts); shown in a dungeon, and kept in step with the M key from frame().
const mapBtn = document.getElementById('map') as HTMLButtonElement;
mapBtn.addEventListener('click', () => {
  toggleMap();
  mapBtn.blur(); // (so that Enter goes on being the game's)
  wakeFrame();
});
let mapBtnIs = '';
function syncMapBtn(): void {
  const is = scene !== 'field' ? '' : mapShown() ? 'ON' : 'OFF';
  if (is === mapBtnIs) return;
  mapBtnIs = is;
  mapBtn.hidden = !is;
  mapBtn.textContent = `地図${is}`;
  mapBtn.classList.toggle('on', is === 'ON');
}
// How smoothly it moves (fps): a small window over whatever is on; the button again closes it.
const lookBtn = document.getElementById('look') as HTMLButtonElement;
let lookOpen: AbortController | null = null;
lookBtn.addEventListener('click', async () => {
  lookBtn.blur();
  if (lookOpen) { lookOpen.abort(); return; }
  if (scene === 'boot') return;
  lookOpen = new AbortController();
  held.clear();
  const all = Object.keys(FPS_NAME).map(Number);
  const n = await menu(all.map((v) => ({ label: FPS_NAME[v], value: v, sub: v === fps ? '●' : '', hint: '動きの なめらかさ（1秒に 描く 回数）。少ないほど 携帯が 熱くなりにくい' })),
    { title: '画面設定', className: 'lookmenu', start: all.indexOf(fps), signal: lookOpen.signal });
  lookOpen = null;
  if (n) setFps(n);
  wakeFrame();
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
  // Start the party in a line below the player where the ground is open; the rest wait on the last open
  // tile and spread out as the player walks.
  followers = [];
  let lx = x;
  let ly = y;
  for (let i = 0; i < Math.max(1, st.party.length); i++) {
    if (ly + 1 < m.h - 1 && !isSolid(m, lx, ly + 1)) ly++;
    followers.push(walker(lx, ly));
  }
  st.place = m.id;
  st.floor = m.floor;
  music(m.id);
  st.x = x;
  st.y = y;
  stepsSinceFight = 0;
  setTimeout(lookAhead, 600);
  for (const mon of st.party) {
    const sp = speciesOf(mon);
    for (const dy of [-1, 1]) warm(sp.model, sp.color, { dx: 0, dy }, sp.tints, sp.variant);
  }
}

// One walker per party monster (the party can grow in town), new ones waiting where the last one stands.
function syncFollowers(): void {
  while (followers.length < st.party.length) {
    const last = followers[followers.length - 1] ?? player;
    const w = walker(last.x, last.y);
    w.facing = { ...last.facing };
    followers.push(w);
  }
}

const partyLevel = () => Math.round(st.party.reduce((n, m) => n + m.level, 0) / Math.max(1, st.party.length));
// How many tiers of the main lands are beaten (the shop and the keys go by it).
const reached = () => Math.max(0, ...MAIN_AREAS.filter((a) => st.cleared.includes(a.id)).map((a) => tierOf(a) + 1));

// --- the sand of a key's room (Outing.ts) ---
const sandLeft = () => (map?.area?.kind === 'key' && !town ? st.loot?.sand : undefined);
function useSand(n: number): void {
  if (sandLeft() !== undefined) st.loot!.sand = Math.max(0, st.loot!.sand! - n);
}
// The sand run out: out of the room, with all that was won in it.
async function timeUp(): Promise<void> {
  if (scene !== 'field' || (sandLeft() ?? 1) > 0) return;
  busy = true;
  sfx.warp();
  await say(['砂時計の 砂が すべて おちた…！', '（てに入れた ものは そのまま 町へ もどされる）']);
  hideMessage();
  await travel('town');
}

// What the things for the road do; false: no use here.
async function road(does: 'call' | 'lure' | 'hush' | 'haste' | 'sand', steps: number): Promise<boolean> {
  if (town) { await say('ここでは つかえない。'); return false; }
  const wild = map.floor < map.area!.floors;
  if (does === 'sand') {
    if (sandLeft() === undefined) { await say('かぎの ダンジョンの 中でしか つかえない。'); return false; }
    if (st.loot!.grain) { await say('この たんさくでは もう つかった。'); return false; }
    st.loot!.grain = true;
    st.loot!.sand! += GRAIN_SAND;
  } else if (does === 'call') {
    if (!wild) { await say('ここには ぬしの ほかに まものの 気配が ない。'); return false; }
  } else {
    const a = (st.auras ??= {});
    if (does === 'lure') delete a.hush;
    if (does === 'hush') delete a.lure;
    a[does] = Math.max(a[does] ?? 0, steps);
  }
  return true;
}
const ROAD_SAID = {
  call: 'まものを よびよせた！', lure: 'まものが よってくる 気配がする…！', hush: 'パーティの 気配が うすくなった。',
  haste: '足どりが かるくなった！', sand: '砂時計の 砂が ふえた！',
};
// A monster called up on the spot.
async function callWild(): Promise<void> {
  useSand(CALL_SAND);
  hideMessage();
  stepsSinceFight = 0;
  await wildBattle(map.area!);
  await timeUp();
}

const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] } as const;
let lastDir: keyof typeof DIRS | null = null;

function updateField(dt: number): void {
  if (player.t < 1) {
    const pace = (dt / 170) * walkSpeed(st.party, st.auras ?? {});
    player.t = Math.min(1, player.t + pace);
    for (const f of followers) f.t = Math.min(1, f.t + pace);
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
  // Each one steps to where the one ahead of it stood (one still on the same tile as the one ahead waits).
  syncFollowers();
  let aheadX = player.x;
  let aheadY = player.y;
  for (const f of followers) {
    const ox = f.x;
    const oy = f.y;
    f.fromX = ox;
    f.fromY = oy;
    if (ox !== aheadX || oy !== aheadY) {
      f.facing = { dx: Math.sign(aheadX - ox), dy: Math.sign(aheadY - oy) };
      f.x = aheadX;
      f.y = aheadY;
    }
    f.t = 0;
    aheadX = ox;
    aheadY = oy;
  }
  player.fromX = player.x;
  player.fromY = player.y;
  player.x = nx;
  player.y = ny;
  player.t = 0;
}

async function arrive(): Promise<void> {
  st.x = player.x;
  st.y = player.y;
  const auras = (st.auras ??= {});
  useSand(stepSand(st.party, auras));
  const over: string[] = [];
  const meet = meetRate(st.party, auras, map.tiles[player.y][player.x] === ',', stepsSinceFight + 1);
  for (const k of ['lure', 'hush', 'haste'] as const) if (auras[k] && --auras[k]! <= 0) { delete auras[k]; over.push(AURA_NAME[k]); }
  if (over.length) void say(`${over.join('と ')}の 効きめが きれた。`, { auto: 900 });
  if (sandLeft() === 0) return timeUp();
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
    if (Math.random() < meet) {
      stepsSinceFight = 0;
      await wildBattle(map.area);
      await timeUp();
    }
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
  let rested = false;
  if (place === 'town') {
    // Back in town, everyone is rested.
    rested = st.party.some((m) => m.hp < statsOf(m).hp || m.mp < statsOf(m).mp);
    for (const m of [...st.party, ...st.ranch]) healFull(m);
    delete st.auras;
    openTown();
  } else {
    let area = areaById(place)!;
    const anew = !!town || st.loot?.area !== area.id;
    // (a key's room is made for the party as it enters; each time costs one of the visits)
    if (area.kind === 'key' && anew) {
      st.keyLv = partyLevel();
      st.keys![area.id]--;
    }
    area = areaAt(area, st.keyLv);
    if (anew) {
      st.loot = scatterLoot(area); // (setting out anew)
      if (area.kind === 'key') st.loot.sand = SAND;
    }
    const m = areaMap(area, st, floor);
    const at = back ? m.end : m.start;
    leaveTown();
    enterMap(m, at.x, at.y);
    if (floor >= area.floors && area.kind !== 'key' && !st.springs?.includes(area.id)) st.springs = [...(st.springs ?? []), area.id];
    save(st);
  }
  await fadeTo(0);
  busy = false;
  if (!town && map.area) void say(`― ${map.area.name} ${floorName(map.area, map.floor)} ―`, { auto: 1200 });
  else {
    if (rested) await say('町に もどって HPと MPが すっかり かいふくした！', { auto: 1000 });
    town?.greet();
  }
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
    if (o.kind === 'boss') await bossBattle();
    else if (o.kind === 'item') await pickUp(o);
    else if (o.kind === 'spring') await spring();
    else if (o.kind === 'nurse') await nurse();
    else if (o.kind === 'peddler') await peddler(o);
    else if (o.kind === 'tamer') await tamer(o);
    else if (o.kind === 'talker') await say(map.area!.talk ?? ['旅の人「よい 旅を。」']);
    else if (o.kind === 'secret') await secretWay(o);
  } finally {
    hideMessage();
    busy = false;
  }
  await timeUp();
}

// The hidden way into another land: found by looking into the right tree or rock.
async function secretWay(o: FieldObj): Promise<void> {
  const a = areaById(o.area!)!;
  if (!st.known?.includes(a.id)) {
    sfx.sparkle();
    st.known = [...(st.known ?? []), a.id];
    o.label = a.name;
    save(st);
    await say(['…？ なにか ある。', a.found!, `「${a.name}」への 入口を 見つけた！（町の「ダンジョン」からも 行けるように なった）`]);
  }
  if (!(await confirm(`${a.name}へ 入りますか？（Lv${a.levels[0]}〜。いまの たんさくは ここまでに なる）`))) return;
  hideMessage();
  await travel(a.id);
}

async function spring(): Promise<void> {
  for (const m of st.party) healFull(m);
  sfx.heal();
  save(st);
  await say(['いやしの泉の 水を のんだ。', 'なかまたちは すっかり 元気になった！']);
}

// --- town ---------------------------------------------------------------------------------
// The town is one window with a tab for each place (TownView.ts); what each tab has is here.

function openTown(): void {
  st.place = 'town';
  st.floor = 0;
  scene = 'town';
  document.body.classList.add('in-town');
  music('town');
  for (const m of st.party) { const sp = speciesOf(m); warm(sp.model, sp.color, { dx: 1, dy: 1 }, sp.tints, sp.variant); }
  town = new TownView([
    { id: 'dungeon', label: 'ダンジョン', keeper: '門番', model: 'traveler', color: '#3a6ab0', say: () => '「どこへ 行くんだい？ しっかり じゅんびを してからな。」', rows: dungeonRows, start: dungeonStart, news: newsOf('dojo', () => st.deeds!.lost >= 3, ['門番「なんど やられても 立ちあがって くるとは… 見上げた 根性だ！」', '「おまえのような やつに ぴったりの 道場が ある。話は とおしておくぞ。」']) },
    { id: 'ranch', label: '牧場', keeper: '牧場番', model: 'smith', color: '#7a6040', say: () => '「おう、なかまの 入れかえかい？ 牧場の まものは わしが あずかっとるぞ。」', rows: ranchRows, news: newsOf('ranchback', () => st.party.length + st.ranch.length >= 20, ['牧場番「おう！ まものが 20匹とは にぎやかに なったなあ！」', '「じつは 町の うらに もうひとつ 放牧地が あってな。暴れんぼう ぞろいだが… 見てくるか？」']) },
    { id: 'breed', label: '配合', keeper: '配合師', model: 'seer', color: '#6a4aa0', say: breedSay, rows: breedRows, start: () => 2, news: () => breedNews1() ?? breedNews2() },
    { id: 'shop', label: 'お店', keeper: '道具屋', model: 'gambler', color: '#b05a30', say: () => '「いらっしゃい！ 旅の おともに 道具は いかが？」', rows: shopRows, news: newsOf('market', () => st.deeds!.bought >= 30, ['道具屋「いつも ごひいきに！ 30こも 買ってくれた お得意さまには とくべつだ。」', '「まよなかに だけ ひらく 市場が あるんだ。めずらしい まものも あつまってくるよ。」']) },
    { id: 'arena', label: 'コロシアム', keeper: '闘技場の主', model: 'rival', color: '#a04a4a', say: () => '「勝って 勝って 勝ちぬけ！ 負けたら そこまでだ！」', rows: arenaRows, news: () => (st.arena?.exp && !busy ? payArena : null) },
  ], () => st.gold, fieldMenu);
  save(st);
}

// A side land its keeper tells of once the player has done enough (`when`).
function newsOf(id: string, when: () => boolean, lines: string[]): () => (() => Promise<void>) | null {
  return () => (st.known?.includes(id) || !when() ? null : async () => {
    st.known = [...(st.known ?? []), id];
    save(st);
    sfx.sparkle();
    await say([...lines, `よりみちの ダンジョン「${areaById(id)!.name}」へ 行けるように なった！`]);
  });
}
const breedNews1 = newsOf('cradle', () => st.deeds!.bred >= 5, ['配合師「ほう… もう 5回も いのちを つないだか。よい うでじゃ。」', '「変種ばかりが 生まれる ふしぎな 泉が ある。おぬしになら 教えて よかろう。」']);
const breedNews2 = newsOf('summit', () => st.deeds!.star >= 4, ['配合師「なんと、★4の まものを 生みだすとは！」', '「星に いちばん 近い 丘が ある。そこの まものたちも きっと おぬしを 待っておる。」']);

function leaveTown(): void {
  town?.close();
  town = null;
  document.body.classList.remove('in-town');
  scene = 'field';
}

const bossMet = (a: Area) => st.cleared.includes(a.id) || !!st.met?.[a.id]?.includes(a.boss.species);
// The kinds living in an area that the player has fought there.
const metIn = (a: Area) => a.encounters.map(([id]) => id).filter((id) => st.met?.[a.id]?.includes(id));

function dungeonStart(): number {
  // The one last set out for, or the farthest that is open.
  const rows = dungeonRows();
  const at = rows.findIndex((r) => r.area && r.area.id === st.loot?.area);
  if (at >= 0) return at;
  for (let i = rows.length - 1; i > 0; i--) if (rows[i].area) return i;
  return 1;
}

function dungeonRows(): TownRow[] {
  const rows: TownRow[] = [];
  const parts: Array<[string, Area['part']]> = [
    ['近くの 土地', 'near'], ['遠くの 土地', 'far'], ['旅の扉の 先', 'door'], ['果ての その先（高難易度）', 'hard'], ['よりみち', 'side'], ['かぎの 部屋', 'key'],
  ];
  const add = (title: string, part: Area['part']) => {
    const list = AREAS.filter((a) => a.part === part);
    if (!list.some((a) => isOpen(st, a.id))) return;
    rows.push({ label: title, head: true });
    for (const a of list) if (isOpen(st, a.id)) {
      const left = st.keys?.[a.id] ?? 0;
      rows.push({
        label: a.name, key: a.id, area: a, known: bossMet(a), disabled: a.kind === 'key' && !left,
        sub: a.kind === 'key' ? `のこり${left}回` : `${st.cleared.includes(a.id) ? '★' : ''}Lv${a.levels[0]}〜`,
        act: () => setOut(a), detail: (box) => areaDetail(box, a),
      });
    }
  };
  for (const [title, part] of parts.slice(0, 4)) add(title, part);
  const next = MAIN_AREAS.find((a) => !isOpen(st, a.id));
  if (next) {
    rows.push({
      label: '？？？？', key: 'next', disabled: true,
      detail: (box) => { box.innerHTML = `<div class="det-head"><b>まだ ひらいていない 土地</b></div><div>${MAIN_AREAS[MAIN_AREAS.indexOf(next) - 1].name}の ぬしを たおすと 行けるように なる。</div>`; },
    });
  }
  for (const [title, part] of parts.slice(4)) add(title, part);
  return rows;
}

function areaDetail(box: HTMLElement, land: Area): void {
  const a = areaAt(land, partyLevel());
  const met = metIn(a);
  const left = a.encounters.length - met.length;
  const state = a.kind === 'key' ? `あと ${st.keys?.[a.id] ?? 0}回 入れる` : st.cleared.includes(a.id) ? a.again ? '★ ぬしを たおした（何度でも いどめる）' : bossThere(a, st) ? '★ ぬしが もういちど 待っている' : '★ ぬしを たおした' : st.springs?.includes(a.id) ? 'いやしの泉まで 行った' : st.met?.[a.id] ? 'たんさく中' : 'まだ 行っていない';
  box.innerHTML = `<div class="det-head"><b>${a.name}</b><span>${state}</span></div>
    <div class="area-facts"><span>推奨レベル</span><b class="lv">Lv${a.levels[0]}〜${a.boss.level}</b>
    ${a.how ? `<span>${a.kind === 'key' ? 'ごほうび' : 'ばしょ'}</span><b>${a.how}</b>` : ''}
    ${a.kind === 'key' ? `<span>きまり</span><b>砂時計の 砂（${SAND}）が おちきるまで。1歩ごとと 戦いの 1ターンごとに へる</b>` : ''}
    ${a.advice ? `<span>そなえ</span><b>${a.advice}</b>` : ''}
    <span>いまの なかま</span><b>へいきん Lv${partyLevel()}</b>
    <span>ひろさ</span><b>${a.floors}層（${a.floors}層めに ぬし）</b>
    <span>ぬし</span><b>${bossMet(a) ? `${a.boss.name}（Lv${a.boss.level}）` : '？？？'}${a.joins && !st.joined?.includes(a.id) ? '　たおすと なかまに なる' : ''}</b>
    <span>まもの</span><b>${met.length} / ${a.encounters.length}しゅるいと たたかった</b></div><div class="area-foes"></div>`;
  const foes = box.querySelector('.area-foes')!;
  const todo: Array<() => void> = [];
  for (const id of met) {
    const c = document.createElement('canvas');
    c.width = 48;
    c.height = 68;
    c.title = speciesOf({ species: id }).name;
    foes.appendChild(c);
    todo.push(() => paintIcon(c, id));
  }
  if (left) {
    const i = document.createElement('i');
    i.textContent = `？ ×${left}`;
    foes.appendChild(i);
  }
  // (a few at a time: a monster drawn for the first time takes a moment)
  const some = () => {
    const t = performance.now();
    while (todo.length && performance.now() - t < 10) todo.shift()!();
    if (todo.length && foes.isConnected) setTimeout(some, 16);
  };
  some();
}

function paintIcon(c: HTMLCanvasElement, id: string): void {
  const sp = speciesOf({ species: id });
  const spr = getSprite(sp.model, sp.color, { dx: 1, dy: 1 }, { kind: 'still' }, sp.tints, sp.variant);
  if (spr) fitSprite(c, spr);
}

async function setOut(land: Area): Promise<void> {
  const a = areaAt(land, partyLevel());
  let start = 0;
  for (;;) {
    const met = metIn(a);
    const c = await menu<string>([
      { label: '入口から 出発', value: 'in', sub: a.kind === 'key' ? `のこり${st.keys![a.id]}回` : `Lv${a.levels[0]}〜` },
      ...(st.springs?.includes(a.id) ? [{ label: 'いやしの泉から 出発', value: 'spring', sub: bossThere(a, st) ? 'ぬしの前' : '' }] : []),
      { label: '出てくる まものを 見る', value: 'foes', sub: `${met.length}/${a.encounters.length}`, disabled: !met.length },
      { label: 'やめる', value: 'quit' },
    ], { title: a.name, className: 'setout', start });
    if (!c || c === 'quit') return;
    if (c === 'foes') {
      start = st.springs?.includes(a.id) ? 2 : 1;
      await showFoes(a);
      continue;
    }
    await travel(a.id, c === 'spring' ? a.floors : 1);
    return;
  }
}

async function showFoes(a: Area): Promise<void> {
  const met = metIn(a);
  const items: MenuItem<string>[] = met.map((id) => {
    const sp = speciesOf({ species: id });
    return { label: sp.name, value: id, sub: `★${sp.rank}${st.owned.includes(id) ? ' ●' : ''}`, hint: `${FAMILY_NAME[sp.family]}  ${sp.desc}${sp.weak ? `（${elementName(sp.weak)}に弱い）` : ''}` };
  });
  if (met.length < a.encounters.length) items.push({ label: `ほか ${a.encounters.length - met.length}しゅるい`, value: '', disabled: true, hint: 'まだ ここで たたかっていない' });
  await menu(items, { title: `${a.name}の まもの（●は なかまにした）`, className: 'list book', cols: 2 });
}

// --- the ranch ---

const monsterDetail = (m: MonsterData) => (box: HTMLElement) => {
  const port = document.createElement('canvas');
  port.className = 'portrait';
  box.innerHTML = detailHtml(m);
  box.prepend(port);
  paintPortrait(port, m);
};

function ranchRows(): TownRow[] {
  return [
    { label: `パーティ（${placesOf(st.party)}/${PARTY_MAX}枠）`, head: true },
    ...st.party.map((m) => ({ label: m.name, key: `m${m.uid}`, sub: monsterLine(m), detail: monsterDetail(m), act: () => ranchParty(m) })),
    { label: `牧場（${st.ranch.length}匹）`, head: true },
    ...st.ranch.map((m) => ({ label: m.name, key: `m${m.uid}`, sub: monsterLine(m), detail: monsterDetail(m), act: () => ranchHome(m) })),
  ];
}

// Takes one's place in the party; those there is no room for beside a bigger one go to the ranch (asked first).
async function swapWith(inParty: MonsterData, home: MonsterData): Promise<void> {
  const after = st.party.map((m) => (m === inParty ? home : m));
  const stay = fitting([home, ...after.filter((m) => m !== home)], PARTY_MAX, (m) => sizeOf(speciesOf(m)));
  const out = after.filter((m) => !stay.includes(m));
  if (out.length && !(await confirm(`${home.name}は ${sizeOf(speciesOf(home))}枠 つかう。${out.map((m) => m.name).join('と ')}も 牧場に あずけますか？`))) return;
  st.ranch[st.ranch.indexOf(home)] = inParty;
  st.party = after;
  trimParty(st, home);
}

async function ranchParty(m: MonsterData): Promise<void> {
  const at = st.party.indexOf(m);
  const c = await menu<string>([
    { label: '牧場の まものと いれかえる', value: 'swap', disabled: !st.ranch.length },
    { label: '牧場に あずける', value: 'leave', disabled: st.party.length <= 1 },
    { label: 'ひとつ 前へ', value: 'up', disabled: at === 0 },
    { label: '作戦', value: 'tactic', sub: TACTIC_NAME[m.tactic] },
    { label: 'やめる', value: 'quit' },
  ], { title: m.name, className: 'setout' });
  if (c === 'swap') {
    const b = await pickMonster(st.ranch, '牧場の だれを つれていく？');
    if (b) await swapWith(m, b);
  } else if (c === 'leave') {
    st.party.splice(at, 1);
    st.ranch.push(m);
  } else if (c === 'up') {
    [st.party[at - 1], st.party[at]] = [st.party[at], st.party[at - 1]];
  } else if (c === 'tactic') await pickTactic(m);
  save(st);
}

async function ranchHome(m: MonsterData): Promise<void> {
  const c = await menu<string>([
    { label: 'パーティに くわえる', value: 'take', disabled: !hasRoom(st, m), sub: `${sizeOf(speciesOf(m))}枠` },
    { label: 'パーティの だれかと いれかえる', value: 'swap' },
    { label: '別れる', value: 'release' },
    { label: 'やめる', value: 'quit' },
  ], { title: m.name, className: 'setout', start: hasRoom(st, m) ? 0 : 1 });
  if (c === 'take') {
    st.ranch.splice(st.ranch.indexOf(m), 1);
    st.party.push(m);
  } else if (c === 'swap') {
    const a = await pickMonster(st.party, 'パーティの だれと？');
    if (a) await swapWith(a, m);
  } else if (c === 'release' && (await confirm(`${m.name}と 本当に わかれますか？`))) {
    st.ranch.splice(st.ranch.indexOf(m), 1);
    await say(`${m.name}は 野に かえっていった…`);
  }
  save(st);
}

async function pickTactic(m: MonsterData): Promise<void> {
  const t = await menu((Object.keys(TACTIC_NAME) as Array<keyof typeof TACTIC_NAME>).map((k) => ({ label: TACTIC_NAME[k], value: k, sub: m.tactic === k ? '●' : '' })), { title: m.name });
  if (t) m.tactic = t;
}

// --- the breeder ---

const canBreed = (m: MonsterData) => m.level >= BREED_LEVEL;

function breedSay(): string {
  return [...st.party, ...st.ranch].filter(canBreed).length < 2
    ? `「Lv${BREED_LEVEL}以上の まものが 2匹 ひつようじゃ。鍛えてから 来るがよい。」`
    : '「まず 親1（血統）を えらぶのじゃ。親は いなくなるが 子は 強さを うけつぐぞ。」';
}

function breedRows(): TownRow[] {
  const all = [...st.party, ...st.ranch];
  const ready = all.filter(canBreed);
  const row = (m: MonsterData): TownRow => ({
    label: m.name, key: `m${m.uid}`, sub: `${st.party.includes(m) ? '★ ' : ''}${monsterLine(m)}`, detail: monsterDetail(m),
    disabled: !canBreed(m) || ready.length < 2, act: () => breeder(m),
  });
  const young = all.filter((m) => !canBreed(m));
  return [
    { label: 'レアな まものの うわさ', key: 'rumor', sub: `${RARES.filter((sp) => st.owned.includes(sp.id)).length}/${RARES.length}`, act: rumors, detail: (box) => {
      box.innerHTML = `<div class="det-head"><b>レアな まものの うわさ</b></div><div class="det-desc">きまった 組み合わせの 配合でしか 生まれない まものの 話を 聞く。<br><br>★4は 子の ＋が ${needOf({ rank: 4 } as Species)}から、★5は ${needOf({ rank: 5 } as Species)}からで ないと 生まれない。＋の 値は 親の ＋と レベルが 高いほど 大きくなる。</div>`;
    } },
    { label: '親1（血統）を えらぶ', head: true },
    ...ready.map(row),
    ...(young.length ? [{ label: `Lv${BREED_LEVEL}に なるまで 配合できない`, head: true }, ...young.map(row)] : []),
  ];
}

// What the breeder has heard of the rare ones: half of how each comes about.
async function rumors(): Promise<void> {
  const KIND = { pair: 'レア', double: '超レア', line: '血統' } as const;
  const list = [...RARES].sort((a, b) => Object.keys(KIND).indexOf(a.rare!) - Object.keys(KIND).indexOf(b.rare!) || needOf(a) - needOf(b));
  await menu(list.map((sp) => ({
    label: st.seen.includes(sp.id) ? sp.name : '？？？？', value: sp.id, sub: `${KIND[sp.rare!]} ★${sp.rank}${st.owned.includes(sp.id) ? ' ●' : ''}`, hint: `${FAMILY_NAME[sp.family]}　${rumorOf(sp)}`,
  })), { title: 'レアな まものの うわさ', className: 'list book', cols: 2 });
}

// --- the colosseum ---

const arenaOf = () => (st.arena ??= { far: 0, run: 0, exp: 0, v: 2 });

function arenaRows(): TownRow[] {
  const a = st.arena ?? { far: 0, run: 0, exp: 0 };
  return [
    { label: '挑みかた', head: true },
    { label: '1戦目から', key: 'run', sub: a.run ? `最高${a.run}戦` : '', act: () => enterArena(1), detail: (box) => arenaDetail(box, 1, true) },
    { label: '続きから', key: 'far', sub: a.far ? `第${a.far + 1}戦〜` : '', disabled: !a.far, act: () => enterArena(a.far + 1), detail: (box) => arenaDetail(box, a.far + 1, false) },
  ];
}

// The rules and the record of one of the two ways in, and who waits at its first bout.
function arenaDetail(box: HTMLElement, from: number, run: boolean): void {
  const a = st.arena ?? { far: 0, run: 0, exp: 0 };
  box.innerHTML = `<div class="det-head"><b>${run ? '1戦目から 何戦 勝ちぬけるか' : '最大 第何戦まで 行けるか'}</b></div>
    <div class="area-facts"><span>記録</span><b class="lv">${run ? (a.run ? `${a.run}戦 勝ちぬき` : 'まだ ない') : a.far ? `第${a.far}戦 とっぱ` : 'まず 1戦目から いどもう'}</b>
    <span>あいて</span><b>1戦に 3枠ぶん（通常なら 3体）。勝つたびに 強くなる（10戦ごとに 強敵）</b>
    <span>かいふく</span><b>${run ? '1戦ごとに HPと MPが 4分の1、10戦ごとに ぜんぶ もどる' : '1戦ごとに ぜんぶ もどる'}</b>
    <span>きまり</span><b>道具と スカウトは なし。負けたら おわり（ゴールドは へらない）</b>
    <span>ごほうび</span><b>ゴールドと 経験値。10戦ごとの はじめての とっぱで きのみ</b>
    <span>第${from}戦</span><b>Lv${boutLevel(from)}</b></div><div class="area-foes"></div>`;
  for (const sp of arenaKinds(from)) {
    const c = document.createElement('canvas');
    c.width = 48;
    c.height = 68;
    if (st.seen.includes(sp.id)) { c.title = sp.name; paintIcon(c, sp.id); } else {
      const g = c.getContext('2d')!;
      g.fillStyle = '#889';
      g.font = '26px "DotGothic16", monospace';
      g.textAlign = 'center';
      g.fillText('？', 24, 58);
    }
    box.querySelector('.area-foes')!.appendChild(c);
  }
}

async function enterArena(from: number): Promise<void> {
  const run = from === 1;
  if (!(await confirm(run ? '第1戦から いどみますか？' : `第${from}戦から いどみますか？`))) return;
  const a = arenaOf();
  const before = { ...a };
  busy = true;
  held.clear();
  sfx.warp();
  await fadeTo(1);
  document.body.classList.remove('in-town');
  town!.hide(true);
  for (const m of st.party) healFull(m);
  const prizes: string[] = [];
  let gold = 0;
  let wins = 0;
  let lost = false;
  let next = arenaTeam(from);
  for (let n = from; ; n++) {
    const foes = next;
    for (const f of foes) if (!st.seen.includes(f.species)) st.seen.push(f.species);
    await drawCurtain(false);
    battle?.close();
    battle = new BattleScene(st.party, foes, null, false, null, true, 1, n);
    await openCurtain(battle);
    const outcome = await battle.run(isBigBout(n) ? `第${n}戦！ 強敵 ${foes[0].name}${foes.length > 1 ? 'たち' : ''}が 立ちはだかる！` : `第${n}戦！ ${foes.map((f) => f.name).join('と ')}が あいてだ！`);
    if (outcome !== 'win') {
      lost = outcome === 'lose';
      break;
    }
    wins++;
    const got = battle.battle.rewards();
    a.exp += got.exp;
    gold += got.gold;
    st.gold += got.gold;
    if (isBigBout(n) && n > a.far) {
      const p = rollDrop(5, true)!;
      addItem(st, p);
      prizes.push(p);
    }
    a.far = Math.max(a.far, n);
    if (run) a.run = Math.max(a.run, n);
    battle.cheer();
    foresee((next = arenaTeam(n + 1)), false);
    await block(say(`第${n}戦 とっぱ！`, { auto: 700 }));
    restAfter(st.party, n, !run);
    battle.refresh();
    save(st);
    if (!(await nextBout(n, run))) break;
  }
  if (lost) sfx.lose();
  await say(lost ? 'なかまたちは 力つきた…' : wins ? 'ここで きりあげることに した。' : '第1歩を ふみだせずに おわった…');
  await fadeTo(1);
  battle!.close();
  battle = null;
  for (const m of st.party) healFull(m);
  document.body.classList.add('in-town');
  town!.hide(false);
  scene = 'town';
  music('town');
  save(st);
  await fadeTo(0);
  const best = run ? a.run > before.run : a.far > before.far;
  if (best) sfx.sparkle();
  await say([
    run ? `けっか: ${wins}戦 勝ちぬき！` : wins ? `けっか: 第${from + wins - 1}戦まで とっぱ！` : `けっか: 第${from}戦を とっぱ できなかった`,
    best ? `新記録！（これまで ${run ? `${before.run}戦` : `第${before.far}戦`}）` : run ? `（最高記録 ${a.run}戦）` : `（最高記録 第${a.far}戦）`,
    ...(gold ? [`賞金 ${gold}ゴールドを 手に入れた！`] : []),
  ]);
  if (prizes.length) await say(['10戦ごとの とっぱの ごほうびに', `${[...new Set(prizes)].map((p) => `${ITEMS[p].name}${prizes.filter((q) => q === p).length > 1 ? `×${prizes.filter((q) => q === p).length}` : ''}`).join('、')}を もらった！`]);
  if (a.exp) await payArena();
  busy = false;
}

// Between two bouts: on to the next, a change of tactics, or home.
async function nextBout(n: number, run: boolean): Promise<boolean> {
  let start = 0;
  for (;;) {
    const c = await menu<string>([
      { label: `第${n + 1}戦へ`, value: 'go', sub: isBigBout(n + 1) ? '強敵' : `Lv${boutLevel(n + 1)}` },
      { label: '作戦', value: 'tactic' },
      { label: 'ここで やめる', value: 'quit' },
    ], { title: isBigBout(n) || !run ? 'HPと MPが ぜんぶ もどった' : 'HPと MPが 少し もどった', className: 'setout', cancel: false, start });
    if (c === 'go') return true;
    if (c === 'quit') {
      if (await confirm(run ? 'ここで やめますか？ 続きは「続きから」で いどめます。' : 'ここで やめますか？ 次は この続きから いどめます。')) return false;
    } else {
      start = 1;
      const m = await pickMonster(st.party, 'だれの 作戦？', (x) => TACTIC_NAME[x.tactic]);
      if (m) await pickTactic(m);
    }
  }
}

// The experience of a run is handed out all at once, when it is over.
async function payArena(): Promise<void> {
  const a = arenaOf();
  const each = Math.max(1, Math.floor(a.exp / placesOf(st.party)) + Math.floor(a.exp * 0.15));
  a.exp = 0;
  await say(`コロシアムで たたかった なかまは それぞれ ${each}ポイントの 経験値を かくとく！`);
  for (const m of st.party) {
    const lines = gainExp(m, each);
    // (many levels at once: the first and last of them, then what was learned)
    const ups = lines.filter((l) => l.includes('に あがった！'));
    const rest = lines.filter((l) => !ups.includes(l));
    if (ups.length) { sfx.levelup(); await say(ups[ups.length - 1]); }
    for (let i = 0; i < rest.length; i += 3) await say(rest.slice(i, i + 3));
    if (m.pending?.length) await settlePending(m);
  }
  await ranchShare(st.ranch, each);
  for (const m of st.party) healFull(m);
  save(st);
}

// --- the shop ---

function shopRows(): TownRow[] {
  const facts = (id: string, price: number, sell: boolean) => (box: HTMLElement) => {
    box.innerHTML = `<div class="det-head"><b>${ITEMS[id].name}</b><span>${sell ? 'うる' : 'かう'}</span></div>
      <div class="area-facts"><span>ねだん</span><b class="lv">${price} G</b><span>もちもの</span><b>${st.items[id] ?? 0}こ</b></div><div class="det-desc">${ITEMS[id].desc}</div>`;
  };
  const mine = ITEM_ORDER.filter((id) => st.items[id] && ITEMS[id].price > 0);
  const keys = AREAS.filter((a) => a.kind === 'key' && reached() >= a.need!);
  return [
    { label: '買う', head: true },
    ...shopStock(reached()).map((id) => {
      const price = ITEMS[id].price;
      return { label: ITEMS[id].name, key: `b${id}`, sub: `${price}G`, disabled: price > st.gold || (st.items[id] ?? 0) >= 99, detail: facts(id, price, false), act: () => buy('道具屋', { id, price }) };
    }),
    ...(keys.length ? [{ label: 'かぎ（1本で 3回 入れる）', head: true }] : []),
    ...keys.map((a) => {
      const price = a.price! * reached();
      return {
        label: `${a.name}の かぎ`, key: `k${a.id}`, sub: `${price}G`, disabled: price > st.gold, act: () => buyKey(a, price),
        detail: (box: HTMLElement) => {
          box.innerHTML = `<div class="det-head"><b>${a.name}の かぎ</b></div><div class="area-facts"><span>ねだん</span><b class="lv">${price} G</b><span>いま</span><b>のこり ${st.keys?.[a.id] ?? 0}回</b><span>ごほうび</span><b>${a.how}</b></div>
            <div class="det-desc">1本で 3回 入れる 特別な ダンジョン。砂時計の 砂（${SAND}）が おちきるまで いられる。砂は 1歩ごとと 戦いの 1ターンごとに へり、メニューや 会話では へらない。下の 階ほど ごほうびが 多い。中の まものは パーティの レベルに 合わせて 強くなり、打撃に 強い「いわはだ」や 呪文に 強い「まよけ」が いる。</div>`;
        },
      };
    }),
    ...(mine.length ? [{ label: '売る', head: true }] : []),
    ...mine.map((id) => {
      const price = Math.floor(ITEMS[id].price / 2);
      return { label: ITEMS[id].name, key: `s${id}`, sub: `${price}G ×${st.items[id]}`, detail: facts(id, price, true), act: () => sell(id, price) };
    }),
  ];
}

const howMany = (most: number, price: number, title: string) => {
  const counts = [1, 3, 5, 10, 99].filter((n) => n <= most);
  if (!counts.includes(most) && most < 99) counts.push(most);
  return menu(counts.map((k) => ({ label: `${k}こ`, value: k, sub: `${k * price}G` })), { title, className: 'setout' });
};

async function buyKey(a: Area, price: number): Promise<void> {
  if (!(await confirm(`${a.name}の かぎを ${price}Gで 買いますか？（3回 入れる）`))) return;
  st.gold -= price;
  (st.keys ??= {})[a.id] = (st.keys[a.id] ?? 0) + 3;
  sfx.sparkle();
  save(st);
  await say(['道具屋「まいど！ こいつは とっておきだ。」', `「ダンジョン」の「${a.name}」に あと ${st.keys[a.id]}回 入れる！`]);
}

async function buy(who: string, w: Ware): Promise<boolean> {
  const it = ITEMS[w.id];
  const most = Math.min(w.rare ? 1 : 99, 99 - (st.items[w.id] ?? 0), Math.floor(st.gold / w.price));
  if (most <= 0) { await say(`${who}「それ以上は もてないよ。」`); return false; }
  const n = await howMany(most, w.price, it.name);
  if (!n) return false;
  st.gold -= n * w.price;
  addItem(st, w.id, n);
  st.deeds!.bought += n;
  sfx.heal();
  save(st);
  await say(`${who}「${it.name}を ${n}こだね。まいど！」`, { auto: 700 });
  return true;
}

async function sell(id: string, price: number): Promise<void> {
  const n = await howMany(st.items[id] ?? 0, price, `${ITEMS[id].name}を うる`);
  if (!n) return;
  for (let i = 0; i < n; i++) takeItem(st, id);
  st.gold += n * price;
  save(st);
}

// Buying and selling with someone.
async function trade(who: string, greeting: string, wares: () => Ware[], onRare?: () => void): Promise<void> {
  await say(`${who}${greeting}`);
  for (;;) {
    const c = await menu<string>([
      { label: '買う', value: 'buy' },
      { label: '売る', value: 'sell', disabled: !ITEM_ORDER.some((id) => st.items[id] && ITEMS[id].price > 0) },
      { label: 'やめる', value: 'quit' },
    ], { title: `${st.gold} G` });
    if (!c || c === 'quit') break;
    if (c === 'buy') {
      for (;;) {
        const w = await menu(wares().map((x) => ({ label: `${x.rare ? '★' : ''}${ITEMS[x.id].name}`, value: x, sub: `${x.price}G`, disabled: x.price > st.gold, hint: `${ITEMS[x.id].desc}（${x.rare ? '1こ かぎり・' : ''}もちもの ${st.items[x.id] ?? 0}）` })), { title: `かう  ${st.gold} G`, className: 'wide' });
        if (!w) break;
        if ((await buy(who, w)) && w.rare) onRare?.();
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

// Skills that are of use outside a battle: healing and reviving. (Statuses do not outlast a battle, so curing them is not.)
const fieldSkills = (m: MonsterData) => skillsOf(m).map((id) => SKILLS[id]).filter((s) => s.kind === 'heal' || s.kind === 'revive' || s.kind === 'field');

// (true: it called up a battle, so the menu closes)
async function fieldSkill(): Promise<boolean> {
  if (!st.party.some((m) => fieldSkills(m).length)) {
    await say('いま つかえる 特技を おぼえている なかまが いない。（HPの 回復・生きかえり・探索の 特技が つかえる）');
    return false;
  }
  for (;;) {
    const user = await pickMonster(st.party, 'だれの 特技？', (m) => (m.hp <= 0 ? 'たおれた' : `MP${m.mp}/${statsOf(m).mp}`), (m) => m.hp <= 0 || !fieldSkills(m).length);
    if (!user) return false;
    let start = 0;
    for (;;) {
      // (the battle's own rules, so a skill heals as much and costs as much as it does there)
      const b = new Battle(st.party, []);
      const me = b.allies.find((a) => a.data === user)!;
      const hurt = (a: Battler) => a.data.hp > 0 && a.data.hp < a.stats.hp;
      const fits = (id: string) => (SKILLS[id].kind === 'revive' ? b.allies.filter((a) => a.data.hp <= 0) : SKILLS[id].target === 'self' ? [me].filter(hurt) : b.allies.filter(hurt));
      const list = fieldSkills(user);
      const sk = await menu(list.map((s) => {
        const why = b.cost(me, s) > user.mp ? '（MPが たりない）' : s.kind === 'field' ? (town ? '（町では つかえない）' : '') : fits(s.id).length ? '' : s.kind === 'revive' ? '（たおれた なかまは いない）' : '（きずついた なかまは いない）';
        return { label: s.name, value: s, sub: `${b.cost(me, s)}`, disabled: !!why, hint: s.desc + why };
      }), { title: `${user.name}  MP${user.mp}/${statsOf(user).mp}`, className: 'wide', start });
      if (!sk) break;
      start = list.indexOf(sk);
      if (sk.kind === 'field') {
        if (!(await road(sk.field!, sk.power))) continue;
        user.mp -= b.cost(me, sk);
        sfx.sparkle();
        await say([`${user.name}は ${sk.name}を つかった！`, ROAD_SAID[sk.field!]]);
        if (sk.field !== 'call') continue;
        await callWild();
        return true;
      }
      let target: Battler | undefined;
      if (sk.target === 'ally') {
        const ok = fits(sk.id);
        const m = await pickMonster(st.party, `${sk.name}を だれに？`, (x) => (x.hp <= 0 ? 'たおれた' : monsterLine(x)), (x) => !ok.some((a) => a.data === x));
        if (!m) continue;
        target = ok.find((a) => a.data === m);
      }
      const step = b.castOutside(me, sk.id, target);
      sfx.heal();
      await say([
        `${user.name}は ${sk.name}を つかった！`,
        ...(step.hits ?? []).filter((h) => h.amount < 0).map((h) => (step.revived ? `${h.target.data.name}が 生きかえった！（HP ${h.target.data.hp}）` : `${h.target.data.name}の HPが ${-h.amount} かいふくした！`)),
      ]);
    }
  }
}

// The bag on the field.
async function bag(): Promise<boolean> {
  for (;;) {
    const ids = ITEM_ORDER.filter((id) => st.items[id]);
    if (!ids.length) { await say('道具を なにも もっていない。'); return false; }
    const id = await menu(ids.map((i) => ({ label: ITEMS[i].name, value: i, sub: `${st.items[i]}`, disabled: !ITEMS[i].field, hint: ITEMS[i].desc + (ITEMS[i].field ? '' : '（たたかいで つかう）') })), { title: '道具', className: 'wide' });
    if (!id) return false;
    const it = ITEMS[id];
    const e = it.effect;
    if (e.kind === 'return') {
      if (town) { await say('ここでは つかえない。'); continue; }
      takeItem(st, id);
      await say(`${it.name}を 空に なげた！`, { auto: 600 });
      busy = false;
      await travel('town');
      busy = true;
      return true;
    }
    if (e.kind === 'road') {
      if (!(await road(e.does, e.steps))) continue;
      takeItem(st, id);
      sfx.sparkle();
      await say([`${it.name}を つかった！`, ROAD_SAID[e.does]]);
      if (e.does !== 'call') continue;
      await callWild();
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

// --- people met in the areas ---------------------------------------------------------------

// A healer on the road: everything filled again, the fallen too, for gold.
async function nurse(): Promise<void> {
  const price = 6 + floorLevels(map.area!, map.floor)[1] * 3;
  const hurt = st.party.some((m) => m.hp < statsOf(m).hp || m.mp < statsOf(m).mp);
  if (!hurt) {
    await say('旅の神官「みなさん お元気そうですね。どうか お気をつけて。」');
    return;
  }
  await say(['旅の神官「おつかれの ようですね。」', `「${price}ゴールドの ご寄付で みなさんを いやしましょう。たおれた まものも 元気に なりますよ。」`]);
  if (st.gold < price) {
    await say(`旅の神官「…おや、ゴールドが たりないようです。」（いま ${st.gold}G）`);
    return;
  }
  if (!(await confirm(`${price}ゴールドを はらって かいふくしますか？（いま ${st.gold}G）`))) return;
  st.gold -= price;
  for (const m of st.party) healFull(m);
  sfx.heal();
  save(st);
  await say('なかまたちの HPと MPが すっかり かいふくした！');
}

async function peddler(o: FieldObj): Promise<void> {
  const f = o.folk!;
  const tier = tierOf(map.area!);
  await trade('行商人', '「やあ、こんな ところで お客さんとは！ めずらしい ものも あるよ。」', () => peddlerStock(tier, f.look, !!f.done), () => { f.done = true; });
  save(st);
}

// Another tamer: a friendly bout. Losing costs nothing but the fall (they come round with 1 HP); winning gives
// more experience than the wild ones do, and something good, once an outing.
async function tamer(o: FieldObj): Promise<void> {
  const f = o.folk!;
  const who = tamerName(f);
  if (f.done) {
    await say(`${who}「いい 手合わせだった！ この先も がんばれよ！」`);
    return;
  }
  if (!st.party.some((m) => m.hp > 0)) return;
  const places = ([id]: [string, number, number]) => sizeOf(speciesOf({ species: id }));
  let team = fitting(f.team!, placesOf(st.party), places);
  if (!team.length) team = [[...f.team!].sort((a, b) => places(a) - places(b))[0]];
  const foes = team.map(([id, lv, plus]) => createMonster(id, lv, plus));
  foresee(foes, false);
  await say([`${who}「きみも まもの使いか！ ひとつ 手合わせ しないか？」`, `（あいて: Lv${team[0][1]}くらいの まもの ${team.length}匹。負けても ぜんめつには ならない）`]);
  if (!(await confirm('手合わせを しますか？'))) return;
  hideMessage();
  const outcome = await fight(foes, map.area, false, `${who}が しょうぶを しかけてきた！`, true);
  busy = true;
  if (outcome === 'win') {
    f.done = true;
    const prize = rollPrize(tierOf(map.area!));
    addItem(st, prize);
    sfx.sparkle();
    await say([`${who}「まいった！ きみの まものは よく 育っているな。」`, `「これは お礼だ。うけとってくれ！」`, `${ITEMS[prize].name}を もらった！（${ITEMS[prize].desc}）`]);
  } else {
    await say(`${who}「いい しょうぶだった。また いつでも 相手に なるぞ！」`);
  }
  save(st);
}

const sizeTag = (m: MonsterData) => (sizeOf(speciesOf(m)) > 1 ? `[${SIZE_NAME[sizeOf(speciesOf(m))]}] ` : '');

function monsterLine(m: MonsterData): string {
  const s = statsOf(m);
  return `${sizeTag(m)}Lv${m.level} HP${m.hp}/${s.hp}`;
}

function detailHtml(m: MonsterData): string {
  const sp = speciesOf(m);
  const s = statsOf(m);
  const skills = skillsOf(m).map((id) => `<span class="sk${SKILLS[id].secret ? ' hi' : SKILLS[id].signature ? ' sig' : ''}">${SKILLS[id].name}</span>`).join('') || 'なし';
  const traits = traitsOf(m).map((id) => `<span class="sk ${TRAITS[id].secret ? 'hi' : 'tr'}">${TRAITS[id].name}</span>`).join('') || 'なし';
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
  return `<div class="det-head"><b>${m.name}</b> <span>${FAMILY_NAME[sp.family]} ★${sp.rank}${sp.variant ? ` [${VARIANT_BY_ID[sp.variant].label}]` : ''}</span>${sizeOf(sp) > 1 ? ` <span class="size">${SIZE_NAME[sizeOf(sp)]}・${sizeOf(sp)}枠</span>` : ''} <span class="plus">+${m.plus}</span></div>
    <div class="det-grid">
      <span>レベル</span><b>${m.level} / ${maxLevel(m)}</b><span>つぎまで</span><b>${m.level >= maxLevel(m) ? '-' : expToNext(m.level) - m.exp}</b>
      <span>HP</span><b>${m.hp}/${s.hp}</b><span>MP</span><b>${m.mp}/${s.mp}</b>
      <span>こうげき</span><b>${s.atk}</b><span>しゅび</span><b>${s.def}</b>
      <span>すばやさ</span><b>${s.agi}</b><span>かしこさ</span><b>${s.wis}</b>
      <span>作戦</span><b>${TACTIC_NAME[m.tactic]}</b><span>世代</span><b>${m.generation}</b>
    </div>
    <div class="det-skills">特技: ${skills}</div>
    <div class="det-skills">体質: ${traits}<span class="sk none">${count}/${kitMax(sp)}</span></div>
    <div class="det-skills">耐性: ${resistText(sp)}</div>
    ${nexts ? `<div class="det-next">つぎ: ${nexts}${left > 1 ? `（おぼえられる のこり ${left}）` : ''}</div>` : ''}
    <div class="det-desc">${sp.desc}</div>`;
}

// What the species resists from birth (and what it is weak to).
function resistText(sp: Species): string {
  const r = resistOf(sp);
  const tags: string[] = [];
  for (const [el, lv] of Object.entries(r.el)) tags.push(`<span class="sk rs">${elementName(el)}${lv === 'null' ? '無効' : '耐性'}</span>`);
  if (r.noPoison) tags.push('<span class="sk rs">毒無効</span>');
  if (r.noSleep) tags.push('<span class="sk rs">眠り無効</span>');
  if (r.weak) tags.push(`<span class="sk wk">${elementName(r.weak)}弱点</span>`);
  return tags.join('') || 'なし';
}

function elementName(e: string): string {
  return ELEMENT_NAME[e as Element] || e;
}

// A list of monsters with a detail window following the cursor.
async function pickMonster(list: MonsterData[], title: string, extra?: (m: MonsterData) => string | undefined, disabled?: (m: MonsterData) => boolean, hint?: (m: MonsterData) => string): Promise<MonsterData | null> {
  if (!list.length) return null;
  const det = panel('', 'detail');
  const port = document.createElement('canvas');
  port.className = 'portrait';
  // (as tall as the longest of them, so it keeps one size from one to the next)
  fitPanel(det, list.map(detailHtml), () => { const c = document.createElement('canvas'); c.className = 'portrait'; c.width = 96; c.height = 136; return c; });
  const show = (i: number) => {
    const m = list[i];
    det.innerHTML = detailHtml(m);
    det.prepend(port);
    paintPortrait(port, m);
  };
  const r = await menu(
    list.map((m) => ({ label: m.name, value: m, sub: extra?.(m) ?? monsterLine(m), disabled: disabled?.(m), hint: hint?.(m) })),
    { title, className: 'list', onMove: show },
  );
  det.remove();
  return r;
}

// `pedigree` is the first parent; the second, then the child, are chosen here.
async function breeder(pedigree: MonsterData): Promise<void> {
  const all = [...st.party, ...st.ranch];
  const partner = await pickMonster(all.filter((m) => m !== pedigree), '相手（親2）を えらぶ', (m) => `+${m.plus} Lv${m.level}`, (m) => !canBreed(m), (m) => {
    if (!canBreed(m)) return `Lv${BREED_LEVEL}から 配合できる`;
    // (the other way round may make something else: shown too)
    const name = (sp: Species) => (st.seen.includes(sp.id) ? sp.name : '？？？');
    const r = breedResult(pedigree, m);
    const s = breedResult(m, pedigree);
    const later = breedLater(pedigree, m).length ? '　★ ＋が もっと 高ければ ほかの 子も…' : '';
    return `子は ＋${breedPlus(pedigree, m)}　${r === s ? name(r) : `${name(r)} / ${name(s)}`}${later}`;
  });
  if (!partner) return;
  const baby = await chooseChild(pedigree, partner);
  if (!baby) return;
  for (const list of [st.party, st.ranch]) {
    for (const p of [pedigree, partner]) {
      const i = list.indexOf(p);
      if (i >= 0) list.splice(i, 1);
    }
  }
  sfx.breed();
  await block(flashScreen());
  addMonster(st, baby);
  st.deeds!.bred++;
  st.deeds!.star = Math.max(st.deeds!.star, speciesOf(baby).rank);
  if (!st.party.length) st.party.push(st.ranch.pop()!);
  await say([`なんと！ ${baby.name}が 生まれた！`, `（+${baby.plus}  ${st.party.includes(baby) ? 'パーティに くわわった' : '牧場に あずけた'}）`]);
  save(st);
}

// The two parents side by side, then which species the child is to be; null if the player thinks better of it.
async function chooseChild(pedigree: MonsterData, partner: MonsterData): Promise<MonsterData | null> {
  for (;;) {
    const both = panel(compareHtml(pedigree, partner), 'compare');
    [pedigree, partner].forEach((m, i) => paintPortrait(both.querySelectorAll('canvas')[i], m, i ? -1 : 1));
    // (small letters rather than anything out of sight)
    for (let k = 100; k > 60 && both.scrollHeight > both.clientHeight + 1; k -= 4) both.style.fontSize = `${k * 0.0086}em`;
    const go = await menu([{ label: '子の 種族を えらぶ', value: true }, { label: 'やめる', value: false }], { className: 'comparemenu', cols: 2 });
    both.remove();
    if (!go) return null;
    const choices = breedChoices(pedigree, partner);
    // (made the other way round, the child is bred with the parents swapped)
    const babies = choices.map((c) => (c.from === 'reverse' ? breed(partner, pedigree, c.species) : breed(pedigree, partner, c.species)));
    const KIND = { cross: '親1×親2', reverse: '親2×親1', pedigree: '親1と同じ', partner: '親2と同じ' } as const;
    const kind = (m: MonsterData) => KIND[choices[babies.indexOf(m)].from];
    for (;;) {
      // (what they would make were the line further on is told of too)
      const later = breedLater(pedigree, partner).map((sp) => `${st.seen.includes(sp.id) ? sp.name : `？？？（★${sp.rank}）`} ＋${needOf(sp)}〜`);
      const baby = await pickMonster(babies, `生まれる子 (+${babies[0].plus})`, kind, undefined, later.length ? () => `★ ${later.join('、')}` : undefined);
      if (!baby) break; // (back to the parents)
      if (await confirm(`${pedigree.name}と ${partner.name}から ${baby.name}(+${baby.plus})が 生まれる。親は いなくなるが よいか？`)) return baby;
    }
  }
}

function compareHtml(a: MonsterData, b: MonsterData): string {
  const [x, y] = [statsOf(a), statsOf(b)];
  const head = (m: MonsterData, tag: string) => {
    const sp = speciesOf(m);
    return `<div class="cmp-head"><canvas width="96" height="136"></canvas><div><small>${tag}</small><b>${m.name}</b><span>${FAMILY_NAME[sp.family]} ★${sp.rank} <i>+${m.plus}</i></span><span>${sizeTag(m)}Lv${m.level} / ${maxLevel(m)}</span></div></div>`;
  };
  const row = (k: keyof typeof STAT_NAME) => `<b class="${x[k] > y[k] ? 'up' : ''}">${x[k]}</b><span>${STAT_NAME[k]}</span><b class="${y[k] > x[k] ? 'up' : ''}">${y[k]}</b>`;
  const skills = (m: MonsterData) => `<div>${skillsOf(m).map((id) => `<span class="sk${SKILLS[id].secret ? ' hi' : SKILLS[id].signature ? ' sig' : ''}">${SKILLS[id].name}</span>`).join('') || 'なし'}</div>`;
  const traits = (m: MonsterData) => `<div>${traitsOf(m).map((id) => `<span class="sk ${TRAITS[id].secret ? 'hi' : 'tr'}">${TRAITS[id].name}</span>`).join('') || 'なし'}</div>`;
  const res = (m: MonsterData) => `<div>${resistText(speciesOf(m))}</div>`;
  return `<div class="cmp">${head(a, '親1（血統）')}<span></span>${head(b, '親2（相手）')}
    ${(Object.keys(STAT_NAME) as Array<keyof typeof STAT_NAME>).map(row).join('')}
    ${skills(a)}<span>特技</span>${skills(b)}${traits(a)}<span>体質</span>${traits(b)}${res(a)}<span>耐性</span>${res(b)}</div>`;
}

function paintPortrait(port: HTMLCanvasElement, m: MonsterData, dx = 1): void {
  const sp = speciesOf(m);
  const spr = getSprite(sp.model, sp.color, { dx, dy: 1 }, { kind: 'still' }, sp.tints, sp.variant);
  port.width = 96;
  port.height = 136;
  if (spr) fitSprite(port, spr);
}

// Something learned while it has no room: the player picks one to forget (or gives up the new one).
async function settlePending(m: MonsterData): Promise<void> {
  const name = (id: string) => (SKILLS[id] ? SKILLS[id].name : `〈${TRAITS[id].name}〉`);
  const desc = (id: string) => `${SKILLS[id] ? '[特技] ' + SKILLS[id].desc : '[体質] ' + TRAITS[id].desc}`;
  for (const id of [...(m.pending ?? [])]) {
    await say([`${m.name}は ${SKILLS[id]?.secret || TRAITS[id]?.secret ? '秘伝の ' : ''}${name(id)}を おぼえようと している。`, `しかし 特技と体質は もう ${kitMax(speciesOf(m))}つ ある！`]);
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

// 画面設定 (the button beside the map's): how many pictures a second while something moves (frameGap); fewer keep a phone cooler. Kept on this device.
const FPS_NAME: Record<number, string> = { 30: 'ふつう 30', 40: 'ややなめらか 40', 60: 'なめらか 60' };
const FPS_KEY = 'monster-tamer-fps';
let fps = 30;
try {
  const kept = Number(localStorage.getItem(FPS_KEY));
  if (FPS_NAME[kept]) fps = kept;
} catch { /* (no storage: the usual) */ }
function setFps(n: number): void {
  fps = n;
  try { localStorage.setItem(FPS_KEY, String(fps)); } catch { /* (only not remembered) */ }
}

async function fieldMenu(): Promise<void> {
  busy = true;
  let start = 0;
  try {
    // Anything left waiting to be learned (an old save, a battle closed early) is settled first.
    for (const m of [...st.party, ...st.ranch]) if (m.pending?.length) await settlePending(m);
    for (;;) {
      const c = await menu<string>([
        { label: '強さ', value: 'status' },
        { label: '特技', value: 'skill' },
        { label: '道具', value: 'items' },
        { label: '並びかえ', value: 'order' },
        { label: '作戦', value: 'tactic' },
        { label: '図鑑', value: 'book' },
        { label: '記録', value: 'save' },
      ], { title: `${st.gold} G`, className: 'fieldmenu', start });
      if (!c) break;
      start = ['status', 'skill', 'items', 'order', 'tactic', 'book', 'save'].indexOf(c);
      if (c === 'status') await pickMonster([...st.party, ...st.ranch], `なかま (パーティ${st.party.length} / 牧場${st.ranch.length})`, (m) => (st.party.includes(m) ? `★ Lv${m.level}` : `Lv${m.level}`));
      if (c === 'order') {
        const a = await pickMonster(st.party, 'だれを うごかす？');
        if (!a) continue;
        const b = await pickMonster(st.party, 'だれと 入れかえる？');
        if (!b) continue;
        const i = st.party.indexOf(a);
        const j = st.party.indexOf(b);
        [st.party[i], st.party[j]] = [st.party[j], st.party[i]];
        if (!town) enterMap(map, player.x, player.y);
      }
      if (c === 'tactic') {
        const m = await pickMonster(st.party, 'だれの 作戦？', (x) => TACTIC_NAME[x.tactic]);
        if (!m) continue;
        await pickTactic(m);
      }
      if (c === 'skill' && (await fieldSkill())) break;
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
  let start = 0;
  for (;;) {
    const fam = await menu(families.map((f) => {
      const all = SPECIES.filter((sp) => sp.family === f);
      return { label: FAMILY_NAME[f], value: f, sub: `${all.filter((sp) => st.seen.includes(sp.id)).length}/${all.length}` };
    }), { title: `図鑑 ${st.seen.length}/${SPECIES.length}  (もった ${st.owned.length})`, start, cols: 2 });
    if (!fam) return;
    start = families.indexOf(fam);
    const list = SPECIES.filter((sp) => sp.family === fam);
    const items: MenuItem<string>[] = list.map((sp) => {
      const seen = st.seen.includes(sp.id);
      const v = sp.variant ? VARIANT_BY_ID[sp.variant].label : '';
      return {
        label: seen ? sp.name : '？？？？',
        value: sp.id,
        sub: `${String(numberOf.get(sp.id)).padStart(3, '0')} ${st.owned.includes(sp.id) ? '●' : seen ? '○' : ''}`,
        hint: seen ? `★${sp.rank}${v ? ` [${v}]` : ''}  ${sp.desc}${sp.weak ? `（${elementName(sp.weak)}に弱い）` : ''}` : sp.rare ? `うわさ: ${rumorOf(sp)}` : 'まだ 出会っていない',
      };
    });
    const known = list.filter((sp) => st.seen.includes(sp.id));
    let on = 0;
    for (;;) {
      const id = await menu(items, { title: `${FAMILY_NAME[fam]} ${known.length}/${list.length}　（A: くわしく 見る）`, className: 'list book', cols: 2, start: on });
      if (!id) break;
      on = list.findIndex((sp) => sp.id === id);
      const at = known.findIndex((sp) => sp.id === id);
      if (at < 0) continue; // (not met yet)
      on = list.indexOf(known[await bookPage(known, at, st, resistText)]);
    }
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

function wildFoes(area: Area): MonsterData[] {
  const r = Math.random();
  // (in places: a big one stands for as many as it takes)
  const most = Math.min(3, placesOf(st.party) + 1);
  const n = Math.min(most, r < 0.45 ? 1 : r < 0.85 ? 2 : 3);
  const foes: MonsterData[] = [];
  for (let left = n; left > 0; left -= sizeOf(speciesOf(foes[foes.length - 1]))) {
    // (the first may be a big one even so; those after it are ones there is still room for)
    const room = foes.length ? left : most;
    const list = area.encounters.filter(([id]) => sizeOf(speciesOf({ species: id })) <= room);
    if (!list.length) break;
    const id = pickWeighted(list);
    const [lo, hi] = floorLevels(area, map.floor);
    const lv = lo + Math.floor(Math.random() * (hi - lo + 1));
    foes.push(wildOne(area, id, lv));
  }
  return foes;
}
// (the same place, and as much room in the party)
const wildAt = (area: Area): string => [area.id, map.floor, ...floorLevels(area, map.floor), placesOf(st.party)].join('|');
// Settles who will be met next on this floor, so that their pictures can be made before it comes to that.
function lookAhead(): void {
  const area = map?.area;
  if (scene !== 'field' || battle || !area) return;
  if (map.floor < area.floors) {
    if (nextWild?.at !== wildAt(area)) nextWild = { at: wildAt(area), foes: wildFoes(area) };
    foresee(nextWild.foes, false);
  } else if (map.objs.some((o) => o.kind === 'boss')) foresee(bossTeam(area), true);
}

async function wildBattle(area: Area): Promise<void> {
  const foes = nextWild?.at === wildAt(area) ? nextWild.foes : wildFoes(area);
  nextWild = null;
  const names = [...new Set(foes.map((f) => f.name))];
  await fight(foes, area, false, `${names.join('と ')}${names.length === 1 && foes.length > 1 ? 'たち' : ''}が あらわれた！`);
}

async function bossBattle(): Promise<void> {
  const area = map.area!;
  await say(area.boss.lines ?? [`${area.boss.name}「ここは わしの なわばりじゃ…」`, '「力を しめしてみよ！」']);
  // Order: boss in the middle slot 0, minions to its sides.
  await fight(bossTeam(area), area, true, `${area.boss.name}が おそいかかってきた！`);
}

// A boss of the nearer lands comes along, once beaten.
async function bossJoins(area: Area): Promise<void> {
  const m = createMonster(area.boss.species, area.boss.level, Math.max(0, area.boss.plus));
  st.joined = [...(st.joined ?? []), area.id];
  hideMessage();
  await block(battle!.bossRises());
  await say(`なんと！ ${area.boss.name}が 起きあがった！`);
  await say([`${area.boss.name}は あなたの 力を みとめたようだ。`, `「…おぬしに ついて ゆこう。」`]);
  const where = addMonster(st, m);
  battle!.bossJoins();
  sfx.join();
  await say(`${m.name}（Lv${m.level} +${m.plus}）が なかまに くわわった！${where === 'ranch' ? '（牧場へ おくられた）' : ''}`);
}

// A battle begins: diamonds close in on you from the edges; behind them the wild ones' pictures are got ready, and it opens.
let curtain: { at: number; ms: number; color: string } | null = null;
const CURTAIN_MS = 380, CURTAIN_BOSS_MS = 620;
const CURTAIN_CELL = 48;
async function drawCurtain(boss: boolean): Promise<void> {
  const ms = boss ? CURTAIN_BOSS_MS : CURTAIN_MS;
  sfx.encounter();
  curtain = { at: performance.now(), ms, color: boss ? '#2a0408' : '#000' };
  wakeFrame();
  await new Promise((r) => setTimeout(r, ms + 20));
}
async function openCurtain(b: BattleScene): Promise<void> {
  scene = 'battle';
  await b.open();
  curtain = null;
  fade = 0;
}
function paintCurtain(time: number): void {
  if (!curtain) return;
  const W = canvas.width / view.k, H = canvas.height / view.k;
  const p = (time - curtain.at) / curtain.ms;
  ctx.fillStyle = curtain.color;
  if (p >= 1) {
    ctx.fillRect(0, 0, W, H);
    // (only seen where the pictures take their time)
    const wait = time - curtain.at - curtain.ms - 500;
    ctx.fillStyle = '#c8c8d8';
    if (wait > 0) for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = 0.25 + 0.75 * Math.max(0, Math.sin(wait / 160 - i * 0.9));
      ctx.fillRect(W / 2 - 26 + i * 22, H / 2 - 4, 8, 8);
    }
    ctx.globalAlpha = 1;
    return;
  }
  const far = Math.hypot(W / 2, H / 2), c = CURTAIN_CELL;
  ctx.beginPath();
  for (let y = c / 2; y < H + c; y += c) {
    for (let x = c / 2; x < W + c; x += c) {
      // (the outermost first)
      const r = Math.max(0, Math.min(1, p * 2 - (1 - Math.min(1, Math.hypot(x - W / 2, y - H / 2) / far)))) * c * 1.02;
      if (r <= 0) continue;
      ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath();
    }
  }
  ctx.fill();
}

async function fight(foes: MonsterData[], area: Area | null, boss: boolean, intro: string, spar = false): Promise<string> {
  busy = true;
  held.clear();
  for (const f of foes) if (!st.seen.includes(f.species)) st.seen.push(f.species);
  if (area) {
    const met = ((st.met ??= {})[area.id] ??= []);
    for (const f of foes) if (!met.includes(f.species)) met.push(f.species);
  }
  const fighters = st.party.filter((m) => m.hp > 0);
  if (!fighters.length) {
    busy = false;
    return 'none';
  }
  await drawCurtain(boss);
  battle = new BattleScene(st.party, foes, area, boss, { items: st.items, take: (id) => takeItem(st, id) }, spar, map.floor);
  const sand = sandLeft();
  const each = turnSand(st.party);
  if (sand !== undefined) battle.sand = { left: sand, turn: each };
  await openCurtain(battle);
  const outcome = await battle.run(intro);
  useSand(battle.battle.turn * each);
  if (outcome === 'win') {
    await battle.rewards((g) => (st.gold += g), settlePending, st.ranch);
    const drops: string[] = [];
    for (const f of spar ? [] : foes) {
      const d = rollDrop(speciesOf(f).rank, boss && f === foes[0], battle.dropRate);
      if (d) drops.push(d);
    }
    // (some bosses leave more behind)
    if (boss) for (let i = 1; i < (area?.fruits ?? 1); i++) drops.push(rollDrop(5, true)!);
    for (const d of drops) {
      addItem(st, d);
      await say(`まものは ${ITEMS[d].name}を おとしていった！`);
    }
    if (boss && area) {
      const again = st.cleared.includes(area.id);
      const nextArea = area.kind ? undefined : MAIN_AREAS[MAIN_AREAS.indexOf(areaById(area.id)!) + 1];
      const wasOpen = !nextArea || isOpen(st, nextArea.id);
      if (!again) st.cleared.push(area.id);
      sfx.bossDown();
      if (st.loot) st.loot.beaten = true;
      map.objs = map.objs.filter((o) => o.kind !== 'boss');
      openWayHome(map.tiles);
      const next = nextArea;
      const opened = area.kind ? 'この地の まものたちが あなたを みとめた！'
        : !next ? 'もう あなたに かなう ものは いない。おめでとう！'
        : wasOpen ? 'この地の まものたちが あなたを みとめた！'
        : next.hard && !area.hard ? `果ての その先に「${next.name}」が 見える…！ 町の「ダンジョン」から 行けるように なった！`
          : `「${next.name}」へ 行けるように なった！`;
      await say([`${area.boss.name}を うちたおした！`, again ? 'まえよりも 強くなった 手ごたえが ある！' : opened]);
      if (area.joins && !st.joined?.includes(area.id)) await bossJoins(area);
    }
  } else if (outcome === 'scouted') {
    const m = battle.joinedMonster!;
    sfx.join();
    if (await confirm(`${m.name}を なかまに しますか？`)) {
      const fresh = createMonster(m.species, m.level, area?.vets.includes(m.species) && !spar ? 5 : area?.kind === 'key' ? 0 : Math.max(0, m.plus));
      const where = addMonster(st, fresh);
      await say(`${fresh.name}が なかまに くわわった！${where === 'ranch' ? '（牧場へ おくられた）' : ''}`);
    } else {
      await say(`${m.name}は さびしそうに 去っていった…`);
    }
  } else if (outcome === 'lose' && spar) {
    sfx.lose();
    await say(['手合わせに 負けてしまった…', 'なかまたちは HP1で 立ちあがった。']);
  } else if (outcome === 'lose') {
    sfx.lose();
    await say(['なかまたちは ぜんめつした…', '目の前が まっくらに なった。']);
    battle.close();
    battle = null;
    scene = 'field';
    await fadeTo(1);
    st.gold = Math.floor(st.gold / 2);
    st.deeds!.lost++;
    for (const m of [...st.party, ...st.ranch]) healFull(m);
    openTown();
    await fadeTo(0);
    await say(['町の人「おお、気がついたかい。」', '（ゴールドが 半分に なった）']);
    save(st);
    busy = false;
    town?.greet();
    return outcome;
  }
  // After a friendly bout, those who fell in it get up again.
  if (spar) for (const m of fighters) m.hp = Math.max(1, m.hp);
  battle.close();
  battle = null;
  scene = town ? 'town' : 'field';
  music(town ? 'town' : map.id);
  stepsSinceFight = 0;
  save(st);
  busy = false;
  setTimeout(lookAhead, 300);
  return outcome;
}

// --- title ---------------------------------------------------------------------------------------

// A save from before there were sizes: who no longer fitted in the party is told of once.
async function tellSizes(): Promise<void> {
  const sent = st.sentHome;
  if (!sent) return;
  delete st.sentHome;
  busy = true;
  await say(['まものに 大きさが できた！ 大は 2枠、特大は 3枠を つかう（パーティは 3枠まで）。', `入りきらなく なった ${sent.join('と ')}は 牧場に あずけられた。`]);
  hideMessage();
  save(st);
  busy = false;
}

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
      const land = areaById(st.place);
      const area = land && areaAt(land, st.keyLv);
      if (area && (st.loot?.area !== area.id || !st.loot.folk)) st.loot = scatterLoot(area); // (an older save)
      if (!area) {
        for (const m of [...st.party, ...st.ranch]) healFull(m); // (the game may have been closed in the middle of the colosseum)
        openTown();
        return tellSizes();
      }
      const m = areaMap(area, st, st.floor || 1);
      // (a save from before the areas had floors starts at the way in)
      const fits = !!st.floor && !isSolid(m, st.x, st.y) && !objAt(m, st.x, st.y);
      enterMap(m, fits ? st.x : m.start.x, fits ? st.y : m.start.y);
      scene = 'field';
      return tellSizes();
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
  openTown();
  await say(['牧場番「おう、新しい まもの使いか！」', '「『ダンジョン』から 外へ 出られるぞ。まずは はじまりの草原へ 行ってみな。」', '「どの 土地も いちばん 奥に ぬしが いる。なかまを ふやして じっくり 育てながら 進むんだぞ。」', '（←→で 町の 行き先を きりかえ、Zで 決定、Xで メニュー）']);
}

// --- drawing -----------------------------------------------------------------------------------------

// (drawField's picture of what lies behind the figures)
const BACK_MS = 150;
const back = (() => {
  const pic = document.createElement('canvas');
  return { pic, g: pic.getContext('2d', { alpha: false })!, map: null as FieldMap | null, key: '', at: 0 };
})();

function drawField(time: number): void {
  const W = canvas.width;
  const H = canvas.height;
  lookAround(map, st, player.x, player.y, W, H);
  const pp = walkerPos(player);
  let camX = pp.x * TILE + TILE / 2 - W / 2;
  let camY = pp.y * TILE + TILE / 2 - H / 2;
  // (a map narrower than the picture sits in its middle, with woods around)
  camX = map.w * TILE < W ? (map.w * TILE - W) / 2 : Math.max(0, Math.min(map.w * TILE - W, camX));
  camY = Math.max(0, Math.min(map.h * TILE - H, camY));
  const x0 = Math.floor(camX / TILE);
  const y0 = Math.floor(camY / TILE);
  const cols = Math.ceil(W / TILE);
  // Tall things and figures, back to front by row.
  type Thing = { y: number; draw: () => void };
  const things: Thing[] = [];
  for (const o of map.objs) {
    const px = Math.round(o.x * TILE - camX);
    const py = Math.round(o.y * TILE - camY);
    if (px < -TILE * 3 || px > W + TILE * 2 || py < -TILE * 2 || py > H + TILE * 4) continue; // (out of sight)
    if (o.kind === 'item') {
      things.push({ y: o.y - 0.1, draw: () => drawLoot(ctx, px, py, time) });
    } else if (o.kind === 'secret') {
      things.push({ y: o.y + 0.02, draw: () => drawSecret(ctx, px, py, time, !!o.label) });
    } else if (o.kind === 'spring') {
      things.push({ y: o.y, draw: () => drawSpring(ctx, px, py, time) });
    } else if (o.model && o.color) {
      const scale = o.kind === 'boss' ? [1.6, 1.6, 2.1, 2.6][o.size ?? 1] : 1;
      things.push({
        y: o.y,
        draw: () => {
          const spr = getSprite(o.model!, o.color!, { dx: 0, dy: 1 }, { kind: 'idle', time }, o.tints, o.fx);
          if (!spr) return;
          putSprite(ctx, spr, px + TILE / 2 - (SPRITE_W / 2) * scale, py + TILE - (SPRITE_H - 6) * scale, scale);
        },
      });
    }
  }
  const moving = player.t < 1;
  syncFollowers();
  st.party.forEach((mon, i) => {
    const f = followers[i];
    const fp = walkerPos(f);
    const sp = speciesOf(mon);
    // Ones further back are drawn under the ones ahead when they share a tile.
    const fMoving = moving && (f.x !== f.fromX || f.y !== f.fromY);
    things.push({ y: fp.y - (i + 1) * 0.001, draw: () => drawFigure(ctx, sp.model, sp.color, f.facing, Math.round(fp.x * TILE - camX), Math.round(fp.y * TILE - camY), time + 300 * (i + 1), fMoving, sp.tints, sp.variant, (fp.x + fp.y) / 2, sizeOf(sp)) });
  });
  things.push({ y: pp.y + 0.01, draw: () => drawFigure(ctx, PLAYER_MODEL, PLAYER_COLOR, player.facing, Math.round(pp.x * TILE - camX), Math.round(pp.y * TILE - camY), time, moving, undefined, undefined, (pp.x + pp.y) / 2) });
  // What lies behind every figure in sight: the ground, the grass and water, the trees of the rows above. While the view
  // stands still it is kept in a picture of its own for a moment (the grass takes its next sway only every 164 ms).
  const above = Math.min(...things.map((t) => t.y));
  const tree = (g: CanvasRenderingContext2D, tx: number, ty: number) => drawTall(g, map, tx, ty, Math.round(tx * TILE - camX), Math.round(ty * TILE - camY));
  const paintBack = (g: CanvasRenderingContext2D) => {
    drawGround(g, map, camX, camY, W, H);
    for (let ty = y0; ty <= y0 + VIEW_H + 1; ty++) {
      for (let tx = x0; tx <= x0 + cols + 1; tx++) drawTile(g, map, tx, ty, Math.round(tx * TILE - camX), Math.round(ty * TILE - camY), time);
    }
    for (let ty = y0 - 1; ty <= y0 + VIEW_H + 2 && ty < above; ty++) {
      for (let tx = x0 - 1; tx <= x0 + cols + 1; tx++) tree(g, tx, ty);
    }
  };
  if (moving) paintBack(ctx);
  else {
    const key = `${camX},${camY}|${W}|${above}|${st.floor}`;
    if (back.map !== map || back.key !== key || time - back.at > BACK_MS || time < back.at) {
      if (back.pic.width !== W || back.pic.height !== H) Object.assign(back.pic, { width: W, height: H });
      paintBack(back.g);
      Object.assign(back, { map, key, at: time });
    }
    ctx.drawImage(back.pic, 0, 0);
  }
  for (let ty = Math.max(y0 - 1, Math.ceil(above)); ty <= y0 + VIEW_H + 2; ty++) {
    for (let tx = x0 - 1; tx <= x0 + cols + 1; tx++) if ((map.tiles[ty]?.[tx] ?? 'T') === 'T') things.push({ y: ty, draw: () => tree(ctx, tx, ty) });
  }
  things.sort((a, b) => a.y - b.y);
  for (const t of things) t.draw();
  drawAmbient(ctx, map, camX, camY, W, H, time);
  drawFloorMap(ctx, map, st, pp, time);

  // Labels over people and things when next to them.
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
  const on = (['lure', 'hush', 'haste'] as const).filter((k) => st.auras?.[k]).map((k) => `${AURA_NAME[k]}${st.auras![k]}歩`).join(' ');
  const hud = `${map.area!.name} ${floorName(map.area!, map.floor)}  ${st.gold}G${on ? `  ${on}` : ''}`;
  ctx.fillRect(hudX, 8, Math.max(220, ctx.measureText(hud).width + 16), 28);
  ctx.fillStyle = '#fff';
  ctx.fillText(hud, hudX + 8, 28);
  const sand = sandLeft();
  if (sand !== undefined) {
    const low = sand < 100;
    const b = boonAt(map.area!, map.floor);
    const gain = b.exp > 1 ? `経験値${+b.exp.toFixed(1)}倍` : b.gold > 1 ? `ゴールド${+b.gold.toFixed(1)}倍` : `スカウト${+b.scout.toFixed(1)}倍`;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(hudX, 40, 290, 28);
    ctx.fillStyle = '#5a4a20';
    ctx.fillRect(hudX + 100, 50, 60, 8);
    ctx.fillStyle = low ? '#ff8060' : '#f0d890';
    ctx.fillRect(hudX + 100, 50, 60 * Math.min(1, sand / SAND), 8);
    ctx.fillText(`砂 ${Math.ceil(sand)}`, hudX + 8, 60);
    ctx.fillText(gain, hudX + 168, 60);
  }
}

const TITLE_CAST = [['blob', '#4f9be8'], ['goblin', '#6aa050'], ['ghost', '#c8d0e8'], ['mushroom', '#d06048'], ['bat', '#6e5a9a'], ['golem', '#8a8070']] as const;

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
  TITLE_CAST.forEach(([m, c], i) => {
    const spr = getSprite(m, c, { dx: i < 3 ? 1 : -1, dy: 1 }, { kind: 'idle', time: time + i * 200 });
    if (!spr) return;
    const x = W / 2 - 280 + i * 110;
    putSprite(ctx, spr, x - 48, 360, 2);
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

// How often the picture is drawn: while something moves, as often as 画面設定 says (30 times a second unless 60
// or 40 is picked); 20 while everything stands and only breathes, 12.5 once it has for a while (as often as the
// breathing changes its pose), 15 under a window that waits for the player. Between pictures a timer waits, not the
// screen's own beat (a 120 Hz phone's, asked for only to be skipped, keeps it awake all the same), so that a phone can
// rest, and stay cool; a key wakes it at once.
const REFRESH = 1000 / 60;
const GAP_REST = 50;
const GAP_LONG_REST = 80;
const REST_AFTER = 5000;
const GAP_WINDOW = 66;
let livelyAt = 0; // when something last moved
function frameGap(time: number): number {
  const lively = (): number => { livelyAt = time; return 1000 / fps; };
  const rest = (): number => (time - livelyAt > REST_AFTER ? GAP_LONG_REST : GAP_REST);
  if (fade > 0 || curtain || time - flashAt < 900) return lively();
  if (scene === 'battle' && battle) return battle.lively(time) || !uiBusy() ? lively() : rest();
  if (scene === 'field' && map) {
    if (player.t < 1) return lively();
    if (uiBusy()) return GAP_WINDOW;
    return held.size || tapped ? lively() : rest();
  }
  return GAP_WINDOW;
}
let waiting = 0; // the timer waiting for the next picture
let asked = false;
function askFrame(): void {
  clearTimeout(waiting);
  waiting = 0;
  if (asked) return;
  asked = true;
  requestAnimationFrame(frame);
}
function frameIn(ms: number): void {
  if (ms <= REFRESH + 2) return askFrame();
  clearTimeout(waiting);
  waiting = window.setTimeout(askFrame, ms - 8);
}
function wakeFrame(): void {
  if (waiting) askFrame();
}

const uiRoot = document.getElementById('ui')!;
let blinkOff = false;
let last = performance.now();
let due = 0; // when this picture was due: counted from there, 40 a second on a 60 Hz screen is 40, not 30
function frame(time: number): void {
  asked = false;
  const gap = frameGap(time);
  // (a few ms short of the gap still draws, so that a 60 Hz refresh a little early is not skipped)
  if (time - due < gap - 4 && time >= due) return frameIn(due + gap - time);
  due = time - due < gap * 2 && time >= due ? due + gap : time;
  const off = time % 800 > 500;
  if (off !== blinkOff) uiRoot.classList.toggle('blink', (blinkOff = off));
  syncMapBtn();
  fighting = scene === 'battle' && !!battle;
  sizeCanvas();
  const dt = Math.min(50, time - last);
  last = time;
  if (scene === 'field' && map) {
    updateField(dt);
    drawField(time);
  } else if (scene === 'town' && town) {
    town.draw(ctx, time, st.party, st.ranch);
  } else if (scene === 'battle' && battle) {
    if (!curtain) battle.draw(ctx, time);
  } else if (scene === 'title') {
    drawTitle(time);
  }
  paintCurtain(time);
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
  // (while there are pictures of monsters still to make, a little is made at a time, often enough)
  const now = performance.now();
  frameIn(due + (warmLeft() ? Math.min(33, frameGap(now)) : frameGap(now)) - now);
}

// Behind the loading screen (index.html): draw the title's monsters, so the title moves smoothly from its first frame.
// What the field needs first is drawn little by little while the title shows.
async function boot(): Promise<void> {
  const screen = (window as unknown as { __boot?: { to(p: number): void; done(): Promise<void> } }).__boot;
  TITLE_CAST.forEach(([m, c], i) => warm(m, c, { dx: i < 3 ? 1 : -1, dy: 1 }));
  const total = warmLeft();
  while (warmLeft()) {
    tickWarm(12);
    screen?.to(0.7 + 0.3 * (1 - warmLeft() / total));
    // Lets the bar be painted. (Not a timer: in a tab at the back those come only once a second.)
    await new Promise<void>((r) => {
      const ch = new MessageChannel();
      ch.port1.onmessage = () => { ch.port1.close(); r(); };
      ch.port2.postMessage(0);
    });
  }
  await screen?.done();
  for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) warm(PLAYER_MODEL, PLAYER_COLOR, { dx, dy });
  const lead = hasSave() ? load()?.party[0] : undefined;
  if (lead) {
    const sp = speciesOf(lead);
    for (const dy of [1, -1]) warm(sp.model, sp.color, { dx: 0, dy }, sp.tints, sp.variant);
  }
  askFrame();
  setTimeout(startWorkers, 1500);
  void title();
}
void boot();

// For checking the game from the console.
(window as unknown as { __dbg: () => unknown }).__dbg = () => ({ scene, busy, ui: uiBusy(), held: [...held], player, place: st?.place, floor: st?.floor, objs: map?.objs, tiles: map?.tiles.map((r) => r.join('')), start: map?.start, end: map?.end });
(window as unknown as { __sound: unknown }).__sound = sound;
(window as unknown as { __fight: () => unknown }).__fight = () => (!busy ? wildBattle(map?.area ?? AREAS[0]) : 'busy');
(window as unknown as { __vs: (ids: string[]) => unknown }).__vs = (ids: string[]) => (!busy ? fight(ids.map((id) => createMonster(id, 5)), map?.area ?? AREAS[0], false, 'テスト') : 'busy');
(window as unknown as { __breed: () => unknown }).__breed = () => (st && !busy ? breeder(st.party[0]) : 'busy');
(window as unknown as { __give: (id: string, lv: number) => unknown }).__give = (id: string, lv: number) => st && addMonster(st, createMonster(id, lv));
(window as unknown as { __go: (id: string, floor?: number) => unknown }).__go = (id: string, floor = 1) => (st && !busy ? travel(id, floor) : 'busy');
(window as unknown as { __st: () => unknown }).__st = () => st;
