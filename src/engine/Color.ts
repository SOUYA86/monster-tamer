// Color helpers taken over from the roguelike's Sprites.ts (what Voxel.ts needs).
export interface Facing { dx: number; dy: number; }
export type Rgb = [number, number, number];

export function parseHex(hex: string): Rgb {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
}

export function toHex([r, g, b]: Rgb): string {
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

export function mix(color: Rgb, target: Rgb, amount: number): Rgb {
  return [
    color[0] + (target[0] - color[0]) * amount,
    color[1] + (target[1] - color[1]) * amount,
    color[2] + (target[2] - color[2]) * amount,
  ];
}

export function paletteFor(base: string): Record<string, string> {
  const b = parseHex(base);
  return {
    b: base,
    l: toHex(mix(b, [255, 255, 255], 0.35)),
    d: toHex(mix(b, [0, 0, 0], 0.35)),
    o: toHex(mix(b, [0, 0, 0], 0.65)),
    w: '#f4f4f8',
    k: '#1a1a22',
    r: '#e04040',
    y: '#ffd35c',
    s: '#e8b890',
    n: '#8a5a30',
    t: '#b8c4d0',
    i: '#6c7484', // dark iron
    g: '#58b058',
    e: '#efe2bc', // horn, claw and fang
    m: '#8c2030', // the inside of a mouth
    f: '#ff8a28', // fire, glowing
    x: '#3a3440', // dark horn
    j: '#8ed070', // young leaves
  };
}

