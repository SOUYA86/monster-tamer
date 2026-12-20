import { menuSound } from './Sfx';

// Windows drawn in HTML over the canvas: message boxes and menus, each awaited as a promise.
// Keys: arrows to move, Z / Enter / Space to choose, X / Esc / Backspace to go back. Tapping works too.

export interface MenuItem<T> {
  label: string;
  value: T;
  sub?: string; // shown at the right
  disabled?: boolean;
  hint?: string; // shown in the help line while the cursor is on it
}

export interface MenuOpts {
  title?: string;
  cols?: number;
  cancel?: boolean; // whether X closes it (resolving null); default true
  className?: string;
  start?: number;
  onMove?: (index: number) => void;
}

type KeyHandler = (key: 'up' | 'down' | 'left' | 'right' | 'ok' | 'back') => void;

const root = () => document.getElementById('ui')!;
const handlers: KeyHandler[] = [];

export function uiBusy(): boolean {
  return handlers.length > 0;
}

export function uiKey(key: 'up' | 'down' | 'left' | 'right' | 'ok' | 'back'): boolean {
  const h = handlers[handlers.length - 1];
  if (!h) return false;
  h(key);
  return true;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

// --- message box ------------------------------------------------------------------------

let msgBox: HTMLDivElement | null = null;

function ensureMsgBox(): HTMLDivElement {
  if (!msgBox) {
    msgBox = el('div', 'win msg');
    root().appendChild(msgBox);
  }
  msgBox.hidden = false;
  return msgBox;
}

export function hideMessage(): void {
  if (msgBox) msgBox.hidden = true;
}

// Shows lines with a typewriter effect; resolves after the player confirms (or at once with wait=false,
// leaving the text up). `auto` ms: goes on by itself after that long.
export function say(lines: string[] | string, opts: { wait?: boolean; auto?: number; keep?: boolean } = {}): Promise<void> {
  const box = ensureMsgBox();
  const all = Array.isArray(lines) ? lines : [lines];
  box.innerHTML = '';
  const body = el('div', 'msg-body');
  box.appendChild(body);
  const arrow = el('div', 'msg-arrow', '▼');
  arrow.hidden = true;
  box.appendChild(arrow);
  const text = all.join('\n');
  let shown = 0;
  let done = false;
  return new Promise<void>((resolve) => {
    let timer = 0;
    const finish = () => {
      if (!done) {
        done = true;
        shown = text.length;
        body.textContent = text;
        arrow.hidden = opts.wait === false || opts.auto !== undefined;
        if (opts.wait === false) resolve();
        if (opts.auto !== undefined) setTimeout(close, opts.auto);
        return;
      }
      close();
    };
    const close = () => {
      if (closed) return;
      closed = true;
      const i = handlers.indexOf(handler);
      if (i >= 0) handlers.splice(i, 1);
      box.onclick = null;
      if (!opts.keep) hideMessage();
      resolve();
    };
    let closed = false;
    const handler: KeyHandler = (k) => {
      if (k === 'ok' || k === 'back') {
        if (done && opts.auto === undefined) menuSound('choose');
        finish();
      }
    };
    if (opts.wait !== false) handlers.push(handler);
    box.onclick = () => handler('ok');
    const tick = () => {
      if (done) return;
      shown += 2;
      body.textContent = text.slice(0, shown);
      if (shown >= text.length) finish();
      else timer = window.setTimeout(tick, 16);
    };
    void timer;
    tick();
  });
}

// --- menus --------------------------------------------------------------------------------

export function menu<T>(items: MenuItem<T>[], opts: MenuOpts = {}): Promise<T | null> {
  const win = el('div', `win menu ${opts.className ?? ''}`);
  if (opts.title) win.appendChild(el('div', 'menu-title', opts.title));
  const list = el('div', 'menu-list');
  const cols = opts.cols ?? 1;
  list.style.gridTemplateColumns = `repeat(${cols}, auto)`;
  win.appendChild(list);
  const help = el('div', 'menu-help');
  if (items.some((it) => it.hint)) win.appendChild(help);
  root().appendChild(win);
  let index = Math.max(0, Math.min(items.length - 1, opts.start ?? 0));
  let handler: KeyHandler = () => {};
  const rows = items.map((it, i) => {
    const r = el('div', 'menu-item' + (it.disabled ? ' disabled' : ''));
    r.appendChild(el('span', 'cursor', '▶'));
    r.appendChild(el('span', 'label', it.label));
    if (it.sub !== undefined) r.appendChild(el('span', 'sub', it.sub));
    r.onmouseenter = () => { index = i; paint(); };
    r.onclick = (e) => { e.stopPropagation(); index = i; paint(); handler('ok'); };
    list.appendChild(r);
    return r;
  });
  const paint = () => {
    rows.forEach((r, i) => r.classList.toggle('sel', i === index));
    help.textContent = items[index]?.hint ?? '';
    opts.onMove?.(index);
    rows[index]?.scrollIntoView({ block: 'nearest' });
  };
  paint();
  return new Promise<T | null>((resolve) => {
    const close = (v: T | null) => {
      const i = handlers.indexOf(handler);
      if (i >= 0) handlers.splice(i, 1);
      win.remove();
      resolve(v);
    };
    handler = (k) => {
      const n = items.length;
      const row = cols >= n ? 1 : cols; // (in a single row, up and down go along it too)
      if (k === 'up') index = (index - row + n) % n;
      else if (k === 'down') index = (index + row) % n;
      else if (k === 'left' && cols > 1) index = (index - 1 + n) % n;
      else if (k === 'right' && cols > 1) index = (index + 1) % n;
      else if (k === 'ok') {
        const it = items[index];
        if (!it || it.disabled) { menuSound('back'); return; }
        menuSound('choose');
        close(it.value);
        return;
      } else if (k === 'back') {
        if (opts.cancel === false) return;
        menuSound('back');
        close(null);
        return;
      }
      menuSound('move');
      paint();
    };
    handlers.push(handler);
    win.addEventListener('contextmenu', (e) => { e.preventDefault(); handler('back'); });
  });
}

export async function confirm(question: string): Promise<boolean> {
  await say(question, { wait: false });
  const r = await menu([{ label: 'はい', value: true }, { label: 'いいえ', value: false }], { className: 'yesno' });
  hideMessage();
  return r === true;
}

// A plain panel that stays until removed (status windows, monster details).
export function panel(html: string, className = ''): HTMLDivElement {
  const p = el('div', `win panel ${className}`);
  p.innerHTML = html;
  root().appendChild(p);
  return p;
}

// Swallows input until the promise is done (so nothing reaches the field while something plays).
export async function block<T>(p: Promise<T>): Promise<T> {
  const h: KeyHandler = () => {};
  handlers.push(h);
  try {
    return await p;
  } finally {
    const i = handlers.indexOf(h);
    if (i >= 0) handlers.splice(i, 1);
  }
}
