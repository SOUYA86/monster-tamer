import { getSprite } from '../engine/Sprite';
import { sizeOf, type Area } from './data';
import { type FieldMap, TILE, drawFigure, drawGate, drawTall } from './Field';
import { type MonsterData, speciesOf } from './Monster';
import { menuSound } from './Sfx';
import { type UiKey, holdKeys } from './Ui';

// The town: one window with a tab for each place (dungeons, ranch, breeder, shop), a picture of the place over it.
// Keys: ←→ from tab to tab, ↑↓ along the list, 決定 to take the row, もどる for the menu. Tapping works too: a tap on
// a row shows it, another on the same row takes it.

export interface TownRow {
  label: string;
  sub?: string;
  head?: boolean; // a heading: not to be chosen
  disabled?: boolean;
  act?: () => Promise<unknown>;
  detail?: (box: HTMLElement) => void; // fills the window at the side
  key?: string; // to find the row again after the list has changed
  area?: Area; // (dungeons) what the picture shows
  known?: boolean; // (dungeons) whether its boss has been met
}

export interface TownTab {
  id: string;
  label: string;
  keeper: string;
  model: string;
  color: string;
  say: () => string;
  rows: () => TownRow[];
  start?: () => number; // the row it opens at
  news?: () => (() => Promise<void>) | null; // something its keeper has to tell (marked on the tab until heard)
}

export class TownView {
  private root = document.createElement('div');
  private tabBar = document.createElement('div');
  private sayLine = document.createElement('div');
  private list = document.createElement('div');
  private side = document.createElement('div');
  private gold = document.createElement('span');
  private tab = 0;
  private at = new Map<string, number>(); // where the cursor was on each tab
  private rows: TownRow[] = [];
  private els: HTMLElement[] = [];
  private acting = false;
  private release: () => void;

  constructor(private tabs: TownTab[], private money: () => number, private menu: () => Promise<void>) {
    this.root.className = 'win town';
    this.tabBar.className = 'town-tabs';
    tabs.forEach((t, i) => {
      const b = document.createElement('div');
      b.className = 'town-tab';
      b.textContent = t.label;
      b.onclick = () => this.show(i);
      this.tabBar.appendChild(b);
    });
    this.gold.className = 'town-gold';
    const m = document.createElement('div');
    m.className = 'town-menu';
    m.textContent = 'メニュー';
    m.onclick = () => void this.run(this.menu);
    this.tabBar.append(this.gold, m);
    this.sayLine.className = 'town-say';
    this.list.className = 'town-list';
    this.side.className = 'town-side';
    const body = document.createElement('div');
    body.className = 'town-body';
    body.append(this.list, this.side);
    this.root.append(this.tabBar, this.sayLine, body);
    document.getElementById('ui')!.appendChild(this.root);
    this.release = holdKeys((k) => this.key(k));
    this.root.addEventListener('contextmenu', (e) => { e.preventDefault(); this.key('back'); });
    this.show(0, true);
  }

  // Out of the way while a bout is fought.
  hide(on: boolean): void {
    this.root.hidden = on;
  }

  close(): void {
    this.release();
    this.root.remove();
  }

  private get cur(): TownTab { return this.tabs[this.tab]; }
  private get index(): number { return this.at.get(this.cur.id) ?? 0; }

  private key(k: UiKey): void {
    if (this.acting) return;
    if (k === 'left' || k === 'right') this.show((this.tab + (k === 'left' ? this.tabs.length - 1 : 1)) % this.tabs.length);
    else if (k === 'back') void this.run(this.menu);
    else if (k === 'ok') this.take();
    else {
      const step = k === 'up' ? -1 : 1;
      const n = this.rows.length;
      let i = this.index;
      for (let c = 0; c < n; c++) {
        i = (i + step + n) % n;
        if (!this.rows[i].head) break;
      }
      menuSound('move');
      this.point(i);
    }
  }

  private show(i: number, first = false): void {
    if (this.acting || (i === this.tab && !first)) return;
    if (!first) menuSound('move');
    this.tab = i;
    [...this.tabBar.querySelectorAll('.town-tab')].forEach((b, j) => b.classList.toggle('on', j === i));
    if (!this.at.has(this.cur.id) && this.cur.start) this.at.set(this.cur.id, this.cur.start());
    this.refresh();
    if (!first) this.greet();
  }

  // Whatever the keeper of this tab has to tell is told.
  greet(): void {
    const n = this.root.isConnected && !this.acting ? this.cur.news?.() : null;
    if (n) void this.run(n);
  }

  private take(): void {
    const r = this.rows[this.index];
    if (!r || r.head || r.disabled || !r.act) { menuSound('back'); return; }
    menuSound('choose');
    void this.run(r.act);
  }

  // Something chosen: the window waits until it is over, then is drawn afresh.
  private async run(what: () => Promise<unknown>): Promise<void> {
    if (this.acting) return;
    this.acting = true;
    try {
      await what();
    } finally {
      this.acting = false;
      if (this.root.isConnected) this.refresh();
    }
    this.greet();
  }

  refresh(): void {
    const before = this.rows[this.index]?.key;
    this.rows = this.cur.rows();
    this.tabBar.querySelectorAll('.town-tab').forEach((b, j) => b.classList.toggle('news', !!this.tabs[j].news?.()));
    this.gold.textContent = `${this.money()} G`;
    this.sayLine.textContent = `${this.cur.keeper}${this.cur.say()}`;
    this.list.replaceChildren();
    this.els = this.rows.map((r, i) => {
      const e = document.createElement('div');
      e.className = r.head ? 'town-head' : `menu-item${r.disabled ? ' disabled' : ''}`;
      if (r.head) e.textContent = r.label;
      else {
        for (const [c, t] of [['cursor', '▶'], ['label', r.label], ['sub', r.sub ?? '']]) {
          const s = document.createElement('span');
          s.className = c;
          s.textContent = t;
          e.appendChild(s);
        }
        e.onpointerenter = (ev) => { if (ev.pointerType === 'mouse' && !this.acting) this.point(i, false); };
        e.onclick = () => {
          if (this.acting) return;
          if (this.index === i) this.take();
          else { menuSound('move'); this.point(i); }
        };
      }
      this.list.appendChild(e);
      return e;
    });
    // The same row as before, if it is still there; else as near as can be.
    let i = before === undefined ? -1 : this.rows.findIndex((r) => r.key === before);
    if (i < 0) i = Math.max(0, Math.min(this.rows.length - 1, this.index));
    while (i < this.rows.length - 1 && this.rows[i]?.head) i++;
    this.point(i);
  }

  private point(i: number, scroll = true): void {
    this.at.set(this.cur.id, i);
    this.els.forEach((e, j) => e.classList.toggle('sel', j === i));
    // (the first row brings its heading along)
    if (scroll) this.els[i > 0 && this.rows[i - 1].head ? i - 1 : i]?.scrollIntoView({ block: 'nearest' });
    if (scroll) this.els[i]?.scrollIntoView({ block: 'nearest' });
    this.side.replaceChildren();
    this.side.scrollTop = 0;
    this.side.style.fontSize = '';
    this.rows[i]?.detail?.(this.side);
    // (small letters rather than anything out of sight)
    for (let k = 100; k > 72 && this.side.scrollHeight > this.side.clientHeight + 1; k -= 4) this.side.style.fontSize = `${k / 100}em`;
  }

  // --- the picture ------------------------------------------------------------------------------

  draw(ctx: CanvasRenderingContext2D, time: number, party: MonsterData[], ranch: MonsterData[]): void {
    const W = ctx.canvas.width;
    const row = this.rows[this.index];
    const area = this.cur.id === 'dungeon' ? row?.area : undefined;
    paintScene(ctx, W, area);
    const y = SCENE_H - TILE - 6;
    const mid = W / 2;
    if (this.cur.id === 'dungeon') {
      drawGate(ctx, mid + 150, y - 4, !!area, time, area?.ground ?? '#777777');
      if (area) {
        const sp = speciesOf({ species: area.boss.species });
        const spr = getSprite(sp.model, sp.color, { dx: -1, dy: 1 }, { kind: 'idle', time }, sp.tints, sp.variant);
        if (spr) ctx.drawImage(row!.known ? spr : shadowOf(spr), Math.round(mid + 236), Math.round(SCENE_H - spr.height * 1.35 + 2), spr.width * 1.35, spr.height * 1.35);
      }
    } else {
      if (this.cur.id === 'arena') paintArena(ctx, mid + 130, SCENE_H - 14, time);
      drawFigure(ctx, this.cur.model, this.cur.color, { dx: -1, dy: 1 }, mid + 90, y, time, false);
      if (this.cur.id === 'shop') paintStall(ctx, mid + 150, SCENE_H - 8);
      else if (this.cur.id === 'breed') paintAltar(ctx, mid + 190, SCENE_H - 6, time);
      else if (this.cur.id === 'ranch') {
        ranch.slice(0, 4).forEach((m, i) => {
          const sp = speciesOf(m);
          drawFigure(ctx, sp.model, sp.color, { dx: i % 2 ? 1 : -1, dy: 1 }, mid + 146 + i * 46, y - 6 + (i % 2) * 5, time + i * 430, false, sp.tints, sp.variant, 0, sizeOf(sp));
        });
        paintFence(ctx, mid + 142, SCENE_H - 4, 200);
      }
    }
    party.forEach((m, i) => {
      const sp = speciesOf(m);
      drawFigure(ctx, sp.model, sp.color, { dx: 1, dy: 1 }, mid - 130 - i * 62, y, time + 300 * (i + 1), false, sp.tints, sp.variant, 0, sizeOf(sp));
    });
    drawFigure(ctx, 'traveler', '#3a6ab0', { dx: 1, dy: 1 }, mid - 62, y, time, false);
  }
}

const SCENE_H = 142; // how much of the canvas shows over the window

const shadows = new WeakMap<CanvasImageSource & object, HTMLCanvasElement>();
function shadowOf(spr: HTMLCanvasElement): HTMLCanvasElement {
  let c = shadows.get(spr);
  if (!c) {
    c = document.createElement('canvas');
    c.width = spr.width;
    c.height = spr.height;
    const g = c.getContext('2d')!;
    g.drawImage(spr, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#0c0a18';
    g.fillRect(0, 0, c.width, c.height);
    shadows.set(spr, c);
  }
  return c;
}

let sceneKey = '';
let sceneCanvas: HTMLCanvasElement | null = null;
// The town's street, or (`area`) the land beyond the gate: painted once and kept until it changes.
function paintScene(ctx: CanvasRenderingContext2D, W: number, area?: Area): void {
  const key = `${W}|${area?.id ?? 'town'}`;
  if (key !== sceneKey || !sceneCanvas) {
    sceneKey = key;
    sceneCanvas = document.createElement('canvas');
    sceneCanvas.width = W;
    sceneCanvas.height = SCENE_H + 40;
    const g = sceneCanvas.getContext('2d')!;
    const horizon = SCENE_H - 44;
    const sky = g.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, area?.sky[0] ?? '#6fb4ea');
    sky.addColorStop(1, area?.sky[1] ?? '#dff0fa');
    g.fillStyle = sky;
    g.fillRect(0, 0, W, horizon);
    // Far hills.
    for (const [k, h, a] of [[90, 34, 0.22], [57, 20, 0.36]]) {
      g.fillStyle = `rgba(20,30,50,${a})`;
      g.beginPath();
      g.moveTo(0, horizon);
      for (let x = 0; x <= W; x += 6) g.lineTo(x, horizon - h * (0.55 + 0.45 * Math.sin(x / k + k)) - 6 * Math.sin(x / 19 + k));
      g.lineTo(W, horizon);
      g.fill();
    }
    g.fillStyle = area?.ground ?? '#6aa850';
    g.fillRect(0, horizon, W, SCENE_H + 40 - horizon);
    g.fillStyle = 'rgba(0,0,0,0.14)';
    for (let i = 0; i < W / 5; i++) g.fillRect((i * 97) % W, horizon + 4 + ((i * 53) % 60), 4, 2);
    if (area) {
      const map = { area, tiles: [], w: 0, h: 0 } as unknown as FieldMap;
      for (let i = -1; i * TILE < W; i++) drawTall(g, map, i, 0, i * TILE + ((i * 29) % 14), horizon - TILE + 8);
    } else {
      const roofs = ['#b05040', '#4a70a8', '#8a6a3a', '#5a8a58', '#a06088'];
      for (let i = 0; i * 118 < W + 60; i++) house(g, i * 118 - 30 + ((i * 37) % 22), horizon + 8, 78 + ((i * 23) % 20), 34 + ((i * 17) % 12), roofs[i % roofs.length]);
      g.fillStyle = '#cdb88a';
      g.fillRect(0, horizon + 20, W, 60);
      g.fillStyle = 'rgba(90,70,40,0.25)';
      for (let i = 0; i < W / 9; i++) g.fillRect((i * 71) % W, horizon + 23 + ((i * 31) % 50), 6, 2);
    }
  }
  ctx.fillStyle = '#0c0e1c';
  ctx.fillRect(0, 0, W, ctx.canvas.height);
  ctx.drawImage(sceneCanvas, 0, 0);
}

function house(g: CanvasRenderingContext2D, x: number, base: number, w: number, h: number, roof: string): void {
  g.fillStyle = '#efe2c4';
  g.fillRect(x, base - h, w, h);
  g.fillStyle = '#7a5a3a';
  for (const bx of [x, x + w - 4]) g.fillRect(bx, base - h, 4, h);
  g.fillRect(x + w / 2 - 7, base - 20, 14, 20);
  g.fillStyle = '#ffe9a0';
  for (const wx of [x + 11, x + w - 23]) g.fillRect(wx, base - h + 9, 12, 10);
  g.fillStyle = roof;
  g.beginPath();
  g.moveTo(x - 8, base - h);
  g.lineTo(x + 14, base - h - 22);
  g.lineTo(x + w - 14, base - h - 22);
  g.lineTo(x + w + 8, base - h);
  g.fill();
  g.fillStyle = 'rgba(0,0,0,0.18)';
  g.fillRect(x - 6, base - h - 4, w + 12, 4);
}

function paintStall(g: CanvasRenderingContext2D, x: number, base: number): void {
  g.fillStyle = '#6a4a2a';
  g.fillRect(x, base - 26, 150, 26);
  g.fillStyle = '#8a6238';
  g.fillRect(x - 4, base - 30, 158, 7);
  for (const px of [x, x + 145]) g.fillRect(px, base - 82, 5, 56);
  for (let i = 0; i < 10; i++) {
    g.fillStyle = i % 2 ? '#f4ecd8' : '#c84a40';
    g.fillRect(x - 6 + i * 16.2, base - 96, 16.2, 18);
  }
  // Bottles, herbs and sweets on the board.
  ['#5ab860', '#4a90e0', '#e06090', '#5ab860', '#e0b040', '#b080ff'].forEach((c, i) => {
    g.fillStyle = c;
    g.fillRect(x + 12 + i * 23, base - 40, 10, 10);
    g.fillStyle = '#fff8';
    g.fillRect(x + 14 + i * 23, base - 38, 2, 4);
  });
}

function paintAltar(g: CanvasRenderingContext2D, x: number, base: number, time: number): void {
  const k = 0.5 + 0.5 * Math.sin(time / 500);
  const glow = g.createRadialGradient(x + 40, base - 42, 4, x + 40, base - 42, 52);
  glow.addColorStop(0, `rgba(255,232,150,${0.55 + 0.3 * k})`);
  glow.addColorStop(1, 'rgba(255,232,150,0)');
  g.fillStyle = glow;
  g.fillRect(x - 14, base - 96, 108, 100);
  g.fillStyle = '#6a6480';
  g.fillRect(x, base - 18, 80, 18);
  g.fillStyle = '#8a84a4';
  g.fillRect(x + 8, base - 25, 64, 8);
  g.fillStyle = '#fff0cc';
  g.beginPath();
  g.ellipse(x + 40, base - 43, 15, 19, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#58b8a0';
  for (const [dx, dy, r] of [[-6, -6, 4], [5, 2, 3.4], [-3, 9, 3]]) { g.beginPath(); g.arc(x + 40 + dx, base - 43 + dy, r, 0, 7); g.fill(); }
}

// The colosseum seen from the street: two rows of arches, and flags on the wall.
function paintArena(g: CanvasRenderingContext2D, x: number, base: number, time: number): void {
  g.fillStyle = '#c8b088';
  g.fillRect(x, base - 92, 214, 92);
  g.fillStyle = '#dcc8a0';
  for (const y of [92, 50]) g.fillRect(x - 5, base - y - 5, 224, 7);
  g.fillStyle = '#4a3828';
  for (const [y, h] of [[52, 26], [2, 34]]) {
    for (let i = 0; i < 6; i++) {
      const ax = x + 11 + i * 34;
      g.fillRect(ax, base - y - h + 10, 22, h - 10);
      g.beginPath();
      g.arc(ax + 11, base - y - h + 10, 11, Math.PI, 0);
      g.fill();
    }
  }
  [['#c84a40', 20], ['#4a70b0', 107], ['#c84a40', 194]].forEach(([c, dx], i) => {
    const fx = x + (dx as number);
    g.fillStyle = '#5a4630';
    g.fillRect(fx, base - 124, 3, 28);
    g.fillStyle = c as string;
    g.beginPath();
    g.moveTo(fx + 3, base - 124);
    g.lineTo(fx + 25, base - 117 + Math.sin(time / 260 + i) * 3);
    g.lineTo(fx + 3, base - 109);
    g.fill();
  });
}

function paintFence(g: CanvasRenderingContext2D, x: number, base: number, w: number): void {
  g.fillStyle = '#a07848';
  for (let i = 0; i <= w; i += 25) g.fillRect(x + i, base - 26, 5, 26);
  g.fillStyle = '#b88a56';
  for (const dy of [21, 11]) g.fillRect(x - 4, base - dy, w + 12, 4);
}
