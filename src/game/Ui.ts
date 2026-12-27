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
  signal?: AbortSignal; // closes it from outside (resolving null)
}

export type UiKey = 'up' | 'down' | 'left' | 'right' | 'ok' | 'back';
type KeyHandler = (key: UiKey) => void;

const root = () => document.getElementById('ui')!;
const handlers: KeyHandler[] = [];

// Gives the keys to `h` whenever no window over it wants them; returns how to let go.
export function holdKeys(h: KeyHandler): () => void {
  handlers.push(h);
  return () => {
    const i = handlers.indexOf(h);
    if (i >= 0) handlers.splice(i, 1);
  };
}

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
  fitHelp(win, list, help, items.map((it) => it.hint ?? ''));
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
    opts.signal?.addEventListener('abort', () => close(null), { once: true });
    win.addEventListener('contextmenu', (e) => { e.preventDefault(); handler('back'); });
  });
}

// The help line is made as wide and as tall as the longest of the hints needs, so the window keeps one size
// as the cursor moves. (Measured on a hidden copy, so the window itself is laid out only once.)
function fitHelp(win: HTMLElement, list: HTMLElement, help: HTMLElement, hints: string[]): void {
  const texts = [...new Set(hints.filter(Boolean))];
  if (!texts.length || !help.isConnected) return;
  const probe = el('div', 'menu-help');
  probe.style.cssText = 'position: absolute; visibility: hidden; left: 0; top: 0; width: max-content;';
  win.appendChild(probe);
  let wide = 0;
  for (const t of texts) {
    probe.textContent = t;
    wide = Math.max(wide, probe.getBoundingClientRect().width);
  }
  // As wide as the longest hint (up to its limit), or the list if that is wider.
  const width = Math.max(wide, Math.min(list.getBoundingClientRect().width, parseFloat(getComputedStyle(probe).maxWidth) || Infinity));
  probe.style.width = `${width}px`;
  let tall = 0;
  for (const t of texts) {
    probe.textContent = t;
    tall = Math.max(tall, probe.getBoundingClientRect().height);
  }
  probe.remove();
  const em = parseFloat(getComputedStyle(help).fontSize) || 16;
  help.style.width = `${width / em}em`;
  help.style.minHeight = `${tall / em}em`;
  help.style.flex = 'none';
}

// A panel whose contents change with the cursor: made as tall as the tallest of them, so it keeps one size. Where that
// is more than there is room for, its letters are made smaller, so that it never reaches over the keys under the screen
// (the style sheet's max-height is the last resort: then it can be scrolled).
export function fitPanel(p: HTMLElement, htmls: string[], extra?: () => HTMLElement): void {
  const probe = p.cloneNode(false) as HTMLElement;
  probe.style.visibility = 'hidden';
  probe.style.minHeight = '';
  root().appendChild(probe);
  probe.style.fontSize = p.style.fontSize = '';
  const room = parseFloat(getComputedStyle(probe).maxHeight) / 100;
  const most = room > 0 ? root().clientHeight * room : Infinity;
  probe.style.maxHeight = 'none';
  const full = parseFloat(getComputedStyle(probe).fontSize) || 16;
  let em = full;
  let tall = 0;
  for (let k = 100; k >= 68; k -= 4) {
    em = (full * k) / 100;
    probe.style.fontSize = `${em}px`;
    tall = 0;
    for (const h of new Set(htmls)) {
      probe.innerHTML = h;
      if (extra) probe.prepend(extra());
      tall = Math.max(tall, probe.getBoundingClientRect().height);
      if (tall > most && k > 68) break;
    }
    if (tall <= most) break;
  }
  probe.remove();
  p.style.fontSize = em === full ? '' : `${(em / (parseFloat(getComputedStyle(root()).fontSize) || 16)).toFixed(3)}em`;
  p.style.minHeight = `min(${tall / em}em, ${getComputedStyle(p).maxHeight})`; // (also once the phone is turned round)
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
