import { Sound } from '../sound/Sound';
import type { GameEvent } from '../sound/GameEvent';

// The sound of the game: the roguelike's synth (src/sound, copied as it is) playing its pieces as this game's BGM and
// its effects for the battles, the menus and the jingles. A few small cues of our own (the encounter, the scout) are
// made here on the same idea, with plain Web Audio.

export const sound = new Sound();
let muted = false;
let unlocked = false;
let wanted: string | null = null;

// The Super Famicom take is the roguelike's standard sound.
sound.setSfcIdeal(true);

export function unlockAudio(): void {
  if (muted) return;
  sound.unlock();
  if (!unlocked) {
    unlocked = true;
    if (wanted) music(wanted);
  }
}

// --- music ------------------------------------------------------------------------------------
// Indices of the roguelike's new pieces (TracksNew.ts NEW_TRACKS).
const PIECES: Record<string, number> = {
  title: 8, // 水晶の聖域
  town: 16, // 地下酒場のジグ
  meadow: 0, // 地底の行軍
  forest: 5, // 古代樹の根
  cave: 6, // 溶岩の鍛冶場
  marsh: 9, // 地底湖の渡し守
  sky: 11, // 嵐の塔
  battle: 2, // 追う影
  'boss:meadow': 35, // 大海蛇の渦
  'boss:forest': 34, // 影法師の追走
  'boss:cave': 33, // 灼熱の巨人
  'boss:marsh': 7, // 亡霊の舞踏会
  glacier: 21, // 霧の地下街
  ruins: 19, // 地下大聖堂のトッカータ
  foundry: 12, // 魔導機械の心臓
  nest: 29, // 太鼓の谷
  abyss: 25, // 深淵の呼び声
  'boss:glacier': 22, // 鬼の棲む洞
  'boss:ruins': 30, // 首なし騎士の疾走
  'boss:foundry': 20, // 古代の電子回路
  'boss:nest': 13, // 竜の眠る谷
  'boss:abyss': 37, // 終焉の玉座
  'boss:sky': 36, // 雷霆の翼
  breed: 3, // 鍾乳洞の子守歌
};

export function music(what: string): void {
  wanted = what;
  const n = PIECES[what] ?? PIECES.town;
  sound.musicBack();
  sound.setTrial(n);
}

export function setMuted(m: boolean): void {
  muted = m;
  const ctx = (sound as unknown as { ctx: AudioContext | null }).ctx;
  if (!ctx) {
    if (!m) unlockAudio();
    return;
  }
  if (m) void ctx.suspend();
  else void ctx.resume();
}
export function isMuted(): boolean {
  return muted;
}

// --- the monsters' kinds, for their cries and the sound of their bodies ---------------------------
// Our models are the roguelike's sprites; its sounds go by its monster kinds.
const KIND_OF_MODEL: Record<string, string> = { blob: 'slime', brute: 'orc', bug: 'rustmite', plant: 'binder' };
export function kindOf(model: string): string {
  return KIND_OF_MODEL[model] ?? model;
}

const at = { x: 0, y: 0 };
export function play(e: Omit<GameEvent, 'pos'>): void {
  if (muted) return;
  sound.play({ pos: at, ...e } as GameEvent);
}

export function menuSound(kind: 'open' | 'close' | 'move' | 'choose' | 'back'): void {
  if (!muted) sound.menu(kind);
}

export function prepareCries(models: string[]): void {
  sound.prepareCries([...new Set(models.map(kindOf))]);
}

// --- small cues of our own ----------------------------------------------------------------------------

let ctx: AudioContext | null = null;
function ac(): AudioContext | null {
  if (muted) return null;
  if (!ctx) {
    try {
      ctx = new AudioContext();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq: number, dur: number, type: OscillatorType = 'square', vol = 0.05, slide = 0, delay = 0): void {
  const a = ac();
  if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export const sfx = {
  encounter: () => {
    for (let i = 0; i < 6; i++) tone(300 + i * 120, 0.07, 'square', 0.04, 1, i * 0.05);
  },
  scout: () => { [330, 392, 494].forEach((f, i) => tone(f, 0.1, 'square', 0.035, 1, i * 0.08)); },
  run: () => { for (let i = 0; i < 4; i++) tone(600 - i * 100, 0.06, 'square', 0.03, 1, i * 0.05); },
  // The roguelike's jingles.
  join: () => play({ type: 'title' }),
  levelup: () => play({ type: 'title' }),
  win: () => sound.jingle('title'),
  bossDown: () => sound.cleared(),
  lose: () => sound.heroDown(),
  warp: () => sound.jingle('stairs'),
  breed: () => sound.cleared(),
  heal: () => play({ type: 'heal' }),
};
