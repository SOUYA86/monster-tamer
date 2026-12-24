// The rare ones, born only of one pair of parents, and those born of two of them or of a long line (see NEED in data.ts).
// Same conventions as NewModels.ts (x right, front is -y, z up; units of 24 x 24 x 28).
import type { Voxels } from './Voxel';
import { TAU, sn, hump, windUp, strike, model, eyes, walk, hopAttack } from './NewModels';

const flap = (t: number, k = 0.3): Record<string, { ry: number }> => ({ 'wing.R': { ry: k * sn(t) }, 'wing.L': { ry: -k * sn(t) } });
const flyAttack = (t: number) => {
  const w = windUp(t);
  const h = strike(t);
  return { 'wing.R': { ry: 0.6 * w - 0.5 * h }, 'wing.L': { ry: -0.6 * w + 0.5 * h }, '*': { dy: -8 * h, dz: 3 * w - 2 * h, rx: 0.2 * h } };
};
const quad = (t: number, k = 0.2): Record<string, { rx: number }> => {
  const s = sn(t);
  return { 'leg.R': { rx: -k * s }, 'leg.L': { rx: k * s }, 'hind.R': { rx: k * s }, 'hind.L': { rx: -k * s } };
};
const pounce = (t: number) => {
  const w = windUp(t);
  const h = strike(t);
  return { 'leg.R': { rx: -0.8 * w }, 'leg.L': { rx: -0.8 * w }, '*': { dy: -9 * h, dz: 3 * hump(t, 0.2, 0.4, 0.7), rx: -0.2 * w } };
};

// オパルン: a milky jelly shot through with every color, a ring of little gems turning about it.
const OPAL = model((m) => {
  m.lathe(0, 0, [[0, 6], [1.6, 7.4], [5, 7], [9, 4.6], [12, 1.6], [13.4, 0.2]], 'b');
  for (const [x, y, z, r, c] of [[-4.6, -3.4, 5, 2.2, 'p'], [4.2, -3.6, 3.4, 2, 'q'], [2.6, -3, 8.4, 1.7, 'y'], [-3, 3.4, 7, 2.4, 'q'], [4.6, 2.6, 6.4, 2.2, 'p'], [-1.8, -2.4, 10.2, 1.3, 'g']] as const) m.ell(x, y, z, r, r, r, c);
  m.part('ring', [0, 0, 7], () => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      m.ell(Math.cos(a) * 10, Math.sin(a) * 9, 7, 0.8, 0.8, 1.2, i % 2 ? 'y' : 'p');
    }
  });
  eyes(m, 5, 2);
  m.paintFront(-1, 3.4, 'k', 2, 0.6);
  m.idle = (t) => ({ '*': { sz: 1 + 0.06 * sn(t), sx: 1 - 0.04 * sn(t) }, ring: { rz: (t * TAU) / 8, dz: 0.8 * sn(t) } });
  m.attack = hopAttack(7);
});

// ゲッコウジカ: a pale deer whose crystal antlers hold up a full moon.
const MOONDEER = model((m) => {
  m.hull(0, 1, [[7, 2, 4], [9, 2.4, 4.6], [11, 2, 4]], 'b');
  for (const [x, y] of [[-1.4, 0], [1.2, 2], [0, 3.6], [1.6, -1]]) m.ell(x, y, 10.8, 0.6, 0.6, 0.5, 'w');
  m.pair('leg', [1.4, -2, 8], () => { m.limb(1.4, -2, 8, 0.8, 1.4, -2.2, 0.8, 0.4, 'b'); m.cyl(1.4, -2.2, 0, 1, 0.55, 'd'); });
  m.pair('hind', [1.4, 4, 8], () => { m.limb(1.4, 4, 8, 0.9, 1.4, 4.4, 0.8, 0.4, 'b'); m.cyl(1.4, 4.4, 0, 1, 0.55, 'd'); });
  m.ell(0, 5.8, 10.6, 0.9, 1, 1.1, 'w');
  m.part('head', [0, -2.6, 11], () => {
    m.limb(0, -2.6, 10.6, 1.3, 0, -4.4, 14, 0.9, 'b');
    m.ell(0, -5, 15, 1.4, 1.7, 1.3, 'b');
    m.ell(0, -6.6, 14.5, 0.8, 0.9, 0.7, 'l');
    m.sym(() => {
      m.limb(1.2, -4.4, 15.8, 0.5, 3, -3.8, 16.4, 0.2, 'b');
      m.limb(0.7, -4.4, 16, 0.5, 4.6, -3.6, 19, 0.4, 'q');
      m.limb(4.6, -3.6, 19, 0.4, 3.8, -3.4, 24, 0.2, 'q');
      m.limb(2.6, -4, 17.6, 0.35, 5.8, -3.8, 17.4, 0.15, 'q');
      m.limb(4.6, -3.6, 20, 0.3, 6.4, -3.4, 22, 0.15, 'q');
    });
    m.part('moon', [0, -3.4, 21], () => m.ell(0, -3.4, 21, 2.8, 0.8, 2.8, 'p'));
  });
  m.sym(() => m.paintFront(0.8, 15.2, 'k', 0.5, 0.6));
  m.idle = (t) => ({ ...quad(t, 0.12), head: { rx: 0.05 * sn(t) }, moon: { dz: 0.5 * sn(t) } });
  m.attack = pounce;
});

// ゴクラクドリ: a bird of paradise trailing long curling plumes of many colors.
const PARADISE = model((m) => {
  m.part('tail', [0, 2.4, 10], () => {
    for (const [s, c] of [[-1, 'p'], [-0.4, 'y'], [0.4, 'q'], [1, 'p']] as const) {
      for (let i = 0; i < 14; i++) {
        const u = i / 13;
        const a = u * Math.PI * 1.5;
        m.ell(s * (2 + 7 * Math.sin(a * 0.7)), 3 + 4 * u, 10 + 11 * Math.sin(a * 0.75) * (0.7 + 0.3 * Math.abs(s)) - 3 * u, 0.8 - 0.3 * u, 0.6, 0.8 - 0.3 * u, c);
      }
      m.ell(s * (2 + 7 * Math.sin(Math.PI * 1.05)), 7, 10 + 11 * Math.sin(Math.PI * 1.125) * (0.7 + 0.3 * Math.abs(s)) - 3, 1.2, 0.5, 1.2, 'y');
    }
  });
  m.ell(0, 0, 9, 2.8, 3.2, 3.2, 'b');
  m.ell(0, -1.8, 8.4, 2, 1.8, 2.4, 'y');
  m.pair('wing', [2.2, 0, 10.6], () => { m.beam(2.2, 0.2, 10.6, 8, 1.6, 13, 3.6, 0.5, 'b', 2.4); m.beam(2.6, 0.6, 10, 7, 2, 10.6, 2.8, 0.4, 'q', 2); });
  m.pair('leg', [1, 0, 6], () => m.rod(1, 0, 6, 1.2, -0.4, 0.4, 0.35, 'y'));
  m.part('head', [0, -1.4, 12], () => {
    m.ell(0, -1.6, 13.4, 1.9, 1.9, 1.9, 'b');
    m.limb(0, -3.2, 13.2, 0.6, 0, -5.2, 12.4, 0.15, 'y');
    for (const x of [-0.8, 0, 0.8]) { m.rod(x * 0.4, -1, 15, x * 2, 0, 18, 0.2, 'p'); m.ell(x * 2, 0, 18.2, 0.6, 0.6, 0.6, 'y'); }
  });
  m.sym(() => m.paintFront(0.7, 13.6, 'k', 0.6, 0.7));
  m.idle = (t) => ({ '*': { dz: 0.7 * sn(t) }, ...flap(t), tail: { rz: 0.08 * sn(t), rx: 0.05 * sn(t, 1, 0.2) } });
  m.attack = flyAttack;
});

// スイショウバナ: a flower cut from crystal, its petals ringing like glass.
const CRYSTALFLOWER = model((m) => {
  m.limb(0, 0, 0, 0.9, 0, 0, 10, 0.7, 'g');
  m.pair('leaf', [0.4, 0, 3], () => m.beam(0.4, 0, 2.4, 6.4, -1.4, 6, 3, 0.5, 'g', 2.8));
  for (const [x, y, h] of [[-4, 2.6, 4], [4.4, 2.4, 5], [-2.6, -3, 2.4], [3, -3.2, 2]]) m.cone(x, y, 0, h, 1, 'q');
  m.part('bloom', [0, 0, 11], () => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      m.beam(Math.cos(a) * 1.6, 0.6, 13.6 + Math.sin(a) * 1.6, Math.cos(a) * 7.6, 1.6, 13.6 + Math.sin(a) * 7.4, 3, 0.8, i % 2 ? 'b' : 'l', 2.6);
    }
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * TAU;
      m.beam(Math.cos(a) * 1.6, -0.4, 13.6 + Math.sin(a) * 1.6, Math.cos(a) * 5, -0.8, 13.6 + Math.sin(a) * 5, 2, 0.6, 'p', 1.8);
    }
    m.ell(0, -0.6, 13.6, 2.7, 1.7, 2.7, 'y');
  });
  eyes(m, 13.4, 0.8);
  m.paintFront(-0.7, 12.4, 'k', 1.4, 0.5);
  m.idle = (t) => ({ bloom: { rx: 0.05 * sn(t), dz: 0.4 * sn(t), ry: 0.08 * sn(t, 1, 0.2) }, 'leaf.R': { ry: -0.12 * sn(t) }, 'leaf.L': { ry: 0.12 * sn(t) } });
  m.attack = (t) => ({ bloom: { rx: -0.4 * windUp(t) + 0.5 * strike(t), dy: -3 * strike(t) }, '*': { dy: -4 * strike(t) } });
});

// ギンガチョウ: a butterfly with whole galaxies on its dark wings.
const GALAXYFLY = model((m) => {
  m.limb(0, 0.6, 5, 0.6, 0, 0, 12, 1.1, 'd');
  m.ell(0, -0.4, 13.8, 1.7, 1.6, 1.6, 'd');
  m.sym(() => { m.rod(0.5, -0.8, 15, 2.6, -1.4, 19, 0.2, 'd'); m.ell(2.7, -1.4, 19.2, 0.6, 0.6, 0.6, 'p'); });
  m.pair('wing', [0.8, 0.4, 11], () => {
    m.ell(6, 0.8, 15.4, 5.2, 0.6, 5, 'b');
    m.ell(5, 0.8, 7.4, 3.9, 0.6, 3.9, 'b');
    m.limb(5.6, 0.8, 4.4, 1, 7, 1, 0.8, 0.3, 'b');
    for (let i = 0; i < 11; i++) {
      const a = i * 0.62;
      const r = 0.35 * i;
      m.ell(6 + Math.cos(a) * r, 0.2, 15.4 + Math.sin(a) * r, 0.6, 0.5, 0.6, i % 3 === 0 ? 'w' : 'p');
      if (i < 8) m.ell(5 + Math.cos(-a) * r * 0.9, 0.2, 7.4 + Math.sin(-a) * r * 0.9, 0.5, 0.5, 0.5, i % 2 ? 'q' : 'w');
    }
    for (const [x, z] of [[9.6, 17.8], [9.4, 13], [3, 18.6], [7.6, 5.4], [8, 9]]) m.ell(x, 0.2, z, 0.35, 0.5, 0.35, 'y');
  });
  m.sym(() => m.paintFront(0.6, 13.6, 'y', 0.7, 0.8));
  m.idle = (t) => ({ '*': { dz: 1.2 * sn(t) }, 'wing.R': { rz: 0.45 * sn(t, 2) }, 'wing.L': { rz: -0.45 * sn(t, 2) } });
  m.attack = (t) => ({ '*': { dy: -8 * strike(t), dz: 3 * windUp(t) }, 'wing.R': { rz: 0.9 * windUp(t) - 0.5 * strike(t) }, 'wing.L': { rz: -0.9 * windUp(t) + 0.5 * strike(t) } });
});

// ハゴロモウオ: a fish robed in fins as long and light as a heavenly gown.
const VEILFISH = model((m) => {
  m.ell(0, -1, 11, 2.8, 4.4, 3.4, 'b');
  m.ell(0, -3, 9.8, 2, 2.6, 2, 'w');
  m.part('tail', [0, 3, 11], () => {
    for (let i = 0; i < 5; i++) {
      const k = i - 2;
      m.beam(0, 2.6, 11, k * 3.6, 9, 9 - Math.abs(k) * 2.4 + (i % 2) * 1.6, 3, 0.4, i % 2 ? 'p' : 'l', 1.6);
    }
  });
  m.part('crest', [0, 0, 14], () => { for (let i = 0; i < 5; i++) m.beam(0, -2 + i * 1.1, 13.4, 0, i * 1.8, 20 - i * 1.6, 1, 0.5, i % 2 ? 'l' : 'p', 1); });
  m.pair('fin', [2.4, -1, 10], () => {
    m.beam(2.2, -1.4, 10.6, 9.4, 1.6, 7, 3.4, 0.4, 'p', 2.4);
    m.beam(2, -0.8, 9.4, 6.6, 1.6, 1.6, 2.6, 0.4, 'l', 2);
  });
  m.ell(0, -5, 13.4, 0.8, 0.8, 0.8, 'y');
  eyes(m, 11.4, 1.1);
  m.paintFront(-0.5, 9.8, 'r', 1, 0.5);
  m.idle = (t) => ({ '*': { dz: 1 * sn(t), rz: 0.05 * sn(t) }, tail: { rz: 0.25 * sn(t) }, 'fin.R': { ry: 0.25 * sn(t) }, 'fin.L': { ry: -0.25 * sn(t) }, crest: { rx: 0.08 * sn(t) } });
  m.attack = (t) => ({ '*': { dy: -8 * strike(t), dz: 2 * windUp(t) }, tail: { rz: 0.6 * sn(t, 3) * strike(t) }, 'fin.R': { ry: 0.6 * windUp(t) }, 'fin.L': { ry: -0.6 * windUp(t) } });
});

// カグヤビ: a maiden of moonlight in layered robes, shining out of a cut of bamboo.
const KAGUYA = model((m) => {
  m.part('moon', [0, 4, 15], () => m.ell(0, 4.4, 15.6, 7.4, 0.6, 7.4, 'y'));
  m.lathe(0, 0, [[0, 4.4], [4, 4.4], [4.4, 4.9], [5, 4.9]], 'g');
  m.lathe(0, 0, [[4.6, 4.2], [8, 3], [12, 2]], 'b');
  m.lathe(0, -0.4, [[4.8, 3.9], [7, 3.2], [8.4, 2.6]], 'p');
  m.pair('arm', [1.8, -0.4, 11.4], () => { m.limb(1.6, -0.4, 11.4, 0.9, 3.6, -3, 9, 1.4, 'b'); m.ell(3.4, -3.8, 9, 0.6, 0.6, 0.6, 's'); m.box(2.8, -4, 5, 4.4, -2.2, 8.4, 'p'); });
  m.part('head', [0, 0, 12], () => {
    m.ell(0, 0.8, 14.6, 2.9, 2.3, 2.9, 'k');
    m.hull(0, 1.6, [[5.6, 2, 0.7, 0], [10, 2.2, 0.9, 0], [14, 2.6, 1.2, 0]], 'k');
    m.ell(0, -0.6, 14.4, 2.1, 1.8, 2.1, 's');
    m.ell(0, -0.8, 16.2, 2.2, 1.6, 1, 'k');
    m.sym(() => m.rod(0.4, -1, 17.2, 2.6, -1, 19, 0.25, 'y'));
    m.ell(0, -1, 18.4, 0.8, 0.5, 0.8, 'y');
  });
  m.sym(() => m.paintFront(0.6, 14.2, 'k', 0.6, 0.5));
  m.paintFront(-0.3, 13.1, 'r', 0.6, 0.4);
  m.idle = (t) => ({ '*': { dz: 0.5 * sn(t) }, moon: { sx: 1 + 0.03 * sn(t), sz: 1 + 0.03 * sn(t) }, head: { rz: 0.05 * sn(t) }, 'arm.R': { rx: 0.1 * sn(t) }, 'arm.L': { rx: 0.1 * sn(t, 1, 0.3) } });
  m.attack = (t) => ({ 'arm.R': { rx: -1.2 * windUp(t) - 0.4 * strike(t) }, 'arm.L': { rx: -1.2 * windUp(t) - 0.4 * strike(t) }, moon: { sx: 1 + 0.2 * strike(t), sz: 1 + 0.2 * strike(t) }, '*': { dy: -3 * strike(t), dz: windUp(t) } });
});

// テンキュウギ: a brass model of the heavens, planets wheeling on rings about a small sun with an eye.
const ORRERY = model((m) => {
  m.lathe(0, 0, [[0, 4.4], [1, 4.4], [1.6, 2], [4, 0.9], [7, 0.8]], 'd');
  m.ell(0, 0, 13, 3, 3, 3, 'y');
  const ring = (r: number, tilt: number, mat: string, ball: string, n: number) => {
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * TAU;
      m.ell(Math.cos(a) * r, Math.sin(a) * r * 0.9, 13 + Math.sin(a + tilt) * r * 0.35, 0.45, 0.45, 0.45, mat);
    }
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + tilt * 2 - 0.9;
      m.ell(Math.cos(a) * r, Math.sin(a) * r * 0.9, 13 + Math.sin(a + tilt) * r * 0.35, 1.4 - 0.2 * i, 1.4 - 0.2 * i, 1.4 - 0.2 * i, ball);
    }
  };
  m.part('ringA', [0, 0, 13], () => ring(6, 0.4, 'b', 'p', 2));
  m.part('ringB', [0, 0, 13], () => ring(9.4, 2.4, 'l', 'q', 3));
  m.rod(0, 0, 16, 0, 0, 20, 0.4, 'b');
  m.ell(0, 0, 21, 1.2, 1.2, 1.2, 'l');
  m.paintFront(-1.4, 12, 'w', 2.8, 2);
  m.paintFront(-0.6, 12, 'k', 1.2, 2);
  m.idle = (t) => ({ ringA: { rz: t * Math.PI, dz: 0.3 * sn(t) }, ringB: { rz: (-t * TAU) / 3 } });
  m.attack = (t) => ({ ringA: { rz: 3 * strike(t), rx: 0.6 * windUp(t) }, ringB: { rz: -3 * strike(t), rx: -0.4 * windUp(t) }, '*': { dy: -6 * strike(t) } });
});

// シロガネキシ: a knight in spotless silver, winged helm and long lance.
const SILVERKNIGHT = model((m) => {
  m.pair('leg', [1.4, 0, 6], () => { m.limb(1.4, 0, 6, 1.2, 1.6, 0, 1, 1, 'b'); m.ell(1.6, -0.8, 0.8, 1.1, 1.8, 0.8, 'l'); });
  m.beam(0, 1.8, 12, 0, 4.4, 2, 6.4, 0.6, 'p');
  m.hull(0, 0, [[5.6, 2.2, 1.6], [8, 2, 1.6], [11, 3, 2], [12.6, 2.2, 1.6]], 'b');
  m.box(-0.5, -2.4, 7, 0.5, -1.4, 11.6, 'q');
  m.box(-1.6, -2.4, 9.6, 1.6, -1.4, 10.4, 'q');
  m.pair('arm', [3, 0, 12], () => { m.ell(3.4, 0, 12, 1.7, 1.6, 1.4, 'l'); m.limb(3.6, 0, 11.6, 0.9, 4.2, -2, 8.4, 0.8, 'b'); });
  m.part('arm.R', [3, 0, 12], () => { m.limb(4.4, 2, 6, 0.5, 4.4, -4, 11, 0.5, 'n'); m.limb(4.4, -3, 10.2, 1.3, 4.4, -10, 16, 0.15, 'l'); });
  m.part('arm.L', [-3, 0, 12], () => { m.ell(-4.8, -2.8, 8.6, 2.8, 0.8, 3.6, 'l'); m.ell(-4.8, -3.2, 8.6, 1.4, 0.8, 1.8, 'q'); });
  m.part('head', [0, 0, 12.6], () => {
    m.ell(0, 0, 15, 2.1, 2.1, 2.4, 'b');
    m.beam(0, -1, 17, 0, 4.4, 20, 1, 1.4, 'p', 1);
    m.sym(() => { m.beam(1.8, 0.2, 15.4, 5.4, 1.4, 20, 2, 0.5, 'w', 1.4); m.beam(1.8, 0.4, 14.8, 5.4, 1.6, 17.4, 1.6, 0.5, 'w', 1.2); });
  });
  m.paintFront(-1.5, 14.8, 'k', 3, 0.7);
  m.sym(() => m.paintFront(0.5, 14.9, 'q', 0.6, 0.5));
  m.idle = (t) => ({ ...walk(t, { leg: 0.1, lift: 0.2, arm: 0.08, bob: 0.4 }) });
  m.attack = (t) => ({ 'arm.R': { dy: 3 * windUp(t) - 5 * strike(t), rx: 0.4 * strike(t) }, 'leg.R': { rx: -0.6 * strike(t) }, '*': { dy: -9 * strike(t) } });
});

// ホウギョクリュウ: a small proud dragon grown over with cut jewels, one great ruby at its breast.
const JEWELDRAGON = model((m) => {
  m.scale = 1.1;
  m.hull(0, 1, [[2, 3, 3.6], [5, 3.6, 4], [9, 2.6, 3], [11, 1.8, 2]], 'b');
  m.ell(0, -2.4, 6.4, 1.8, 1, 2.2, 'r');
  m.pair('leg', [2.4, -1.6, 3], () => { m.limb(2.6, -1, 3.6, 1.3, 3, -2.6, 0.8, 1, 'b'); });
  m.pair('hind', [2.6, 3, 3], () => m.limb(2.8, 3, 3.6, 1.6, 3.4, 2.4, 0.8, 1.1, 'b'));
  for (const [y, z, h, c] of [[-0.4, 12, 3, 'p'], [1.6, 10.6, 3.6, 'q'], [3.4, 8, 3.2, 'g'], [4.8, 5.4, 2.6, 'p']] as const) m.cone(0, y, z - 1, z + h, 1.1, c);
  m.pair('wing', [2, 1.4, 9.6], () => { m.beam(2, 1.4, 9.6, 8, 3, 14.6, 3.6, 0.5, 'q', 2.6); m.limb(2, 1.2, 9.8, 0.5, 8, 2.8, 15, 0.3, 'b'); });
  m.part('tail', [0, 4.6, 3], () => { m.limb(0, 4.6, 3, 1.5, 4, 8, 2, 0.8, 'b'); m.ell(5, 8.4, 3, 1.4, 1.4, 1.8, 'p'); });
  m.part('head', [0, -0.6, 11], () => {
    m.ell(0, -1.4, 13.4, 2, 2.2, 1.9, 'b');
    m.ell(0, -3.6, 12.8, 1.3, 1.3, 1, 'b');
    m.sym(() => { m.cone(1.4, -0.4, 14.4, 18, 0.7, 'q'); m.ell(1.8, -1.6, 13, 0.5, 0.5, 0.5, 'g'); });
    m.ell(0, -2.4, 15, 0.8, 0.8, 0.8, 'p');
  });
  m.sym(() => m.paintFront(0.8, 13.8, 'y', 0.6, 0.6));
  m.idle = (t) => ({ '*': { sz: 1 + 0.02 * sn(t) }, ...flap(t, 0.15), tail: { rz: 0.15 * sn(t) }, head: { rx: 0.05 * sn(t) } });
  m.attack = flyAttack;
});

// テンロウ: a wolf as big as a hill with the night's stars burning in its mane.
const SKYWOLF = model((m) => {
  m.scale = 1.1;
  m.hull(0, 1.6, [[5.4, 2.6, 5], [8.4, 3.4, 5.6], [11.4, 2.6, 4.6]], 'b');
  m.pair('leg', [2, -2.4, 7], () => { m.limb(2, -2.4, 7.4, 1.3, 2.2, -2.8, 1, 0.9, 'b'); m.ell(2.2, -3.4, 0.7, 1, 1.5, 0.7, 'l'); });
  m.pair('hind', [2, 5, 7], () => { m.limb(2, 5, 7.4, 1.6, 2.2, 5.6, 1, 0.9, 'b'); m.ell(2.2, 5, 0.7, 1, 1.5, 0.7, 'l'); });
  m.part('tail', [0, 6.4, 9], () => { for (let i = 0; i < 5; i++) m.beam(0, 6.4, 9, (i - 2) * 1.8, 11, 14 - Math.abs(i - 2) * 1.6, 1.6, 0.8, i % 2 ? 'p' : 'q', 1.6); });
  m.part('mane', [0, -2, 11], () => {
    for (let i = 0; i < 11; i++) {
      const a = (i / 10) * Math.PI * 1.3 - Math.PI * 0.15;
      m.beam(Math.cos(a) * 2, -2, 12 + Math.sin(a) * 2, Math.cos(a) * 6, 0.6, 12.4 + Math.sin(a) * 6.8, 2, 1, i % 2 ? 'p' : 'q', 1.8);
    }
    for (const [x, z] of [[-3.4, 16], [3.6, 15], [0, 17.8], [-4.4, 12.4], [4.6, 11.6]]) m.ell(x, -1, z, 0.5, 0.5, 0.5, 'w');
  });
  m.part('head', [0, -3, 12], () => {
    m.ell(0, -4, 13, 2.4, 2.4, 2.2, 'b');
    m.limb(0, -5.4, 12.4, 1.4, 0, -8, 11.8, 0.8, 'l');
    m.ell(0, -8.6, 12.2, 0.5, 0.4, 0.4, 'k');
    m.sym(() => m.cone(1.6, -3.4, 14, 18, 1, 'b'));
    m.sym(() => m.cone(0.6, -7.8, 11.4, 9.8, 0.3, 'w'));
    m.ell(0, -5.6, 14.8, 0.6, 0.5, 0.6, 'y');
  });
  m.sym(() => m.paintFront(0.9, 13.2, 'y', 0.8, 0.5));
  m.idle = (t) => ({ ...quad(t, 0.1), mane: { sx: 1 + 0.05 * sn(t, 2), sz: 1 + 0.05 * sn(t, 2, 0.3) }, tail: { rz: 0.2 * sn(t) }, head: { rx: 0.05 * sn(t) } });
  m.attack = pounce;
});

// センネンジュ: a tree a thousand years old, wise-faced, with lights for fruit.
const ELDERTREE = model((m) => {
  m.lathe(0, 0, [[0, 6], [1.4, 4.4], [4, 3.4], [9, 3], [12, 3.4]], 'n');
  for (const [x, y] of [[6, -3], [-6.4, -2], [5, 4], [-4.6, 4.6], [1, -6]]) m.limb(x * 0.4, y * 0.4, 1.6, 1.4, x, y, 0.4, 0.6, 'n');
  m.pair('arm', [2.8, 0, 9], () => { m.limb(2.8, 0, 9, 1, 7, -2, 11.6, 0.7, 'n'); m.ell(7.6, -2.2, 12.6, 2, 1.8, 1.6, 'b'); });
  m.part('crown', [0, 0, 13], () => {
    for (const [x, y, z, r] of [[0, 1, 18, 6], [-5, 0, 15.6, 3.8], [5.2, 0.6, 16, 3.8], [0, -2.4, 15.4, 3.4], [-2.4, 0, 21.4, 3.4], [2.8, 0.4, 21, 3.6]]) m.ell(x, y, z, r, r * 0.9, r * 0.75, z > 17 ? 'l' : 'b');
    for (const [x, y, z] of [[-6.4, -3, 13.6], [-2.4, -5.4, 15], [2.6, -5, 17], [6.6, -2.6, 14], [-3.6, -3.6, 19.6], [1.4, -3.4, 22]]) m.ell(x, y, z, 0.9, 0.9, 1.1, 'y');
  });
  m.sym(() => { m.paintFront(0.8, 8.4, 'k', 1.2, 0.7); m.paintFront(1, 8.5, 'y', 0.6, 0.5); m.paintFront(0.7, 9.5, 'd', 1.6, 0.4); });
  m.hull(0, -3.2, [[2.4, 0.5, 0.6], [5, 1.4, 0.8], [7, 1.6, 0.7]], 'g');
  m.paintFront(-0.4, 7, 'n', 0.8, 1);
  m.idle = (t) => ({ crown: { rz: 0.04 * sn(t), dx: 0.4 * sn(t), sz: 1 + 0.02 * sn(t) }, 'arm.R': { rx: 0.06 * sn(t) }, 'arm.L': { rx: -0.06 * sn(t) } });
  m.attack = (t) => ({ crown: { rx: -0.15 * windUp(t) + 0.2 * strike(t) }, 'arm.R': { rx: -1 * windUp(t) + 0.9 * strike(t) }, 'arm.L': { rx: -1 * windUp(t) + 0.9 * strike(t) }, '*': { dy: -5 * strike(t) } });
});

// タイヨウカブト: a golden beetle bearing the sun itself on its horn.
const SUNBEETLE = model((m) => {
  m.scale = 1.1;
  m.ell(0, 2, 5.6, 5, 6, 3.8, 'b');
  m.box(-0.2, -2, 8.6, 0.2, 7.6, 9.6, 'd');
  m.sym(() => { m.ell(2.4, 0.8, 8, 0.9, 1.2, 0.8, 'r'); m.ell(2.8, 4, 7.4, 0.8, 1.1, 0.8, 'r'); });
  m.pair('leg', [4, -1.6, 4], () => m.limb(3.8, -1.6, 4, 0.7, 7, -3.4, 0.4, 0.4, 'd'));
  m.pair('mid', [4.4, 2, 4], () => m.limb(4.2, 2, 4, 0.7, 8, 2, 0.4, 0.4, 'd'));
  m.pair('hind', [4, 5, 4], () => m.limb(3.8, 5, 4, 0.7, 7, 7.4, 0.4, 0.4, 'd'));
  m.part('head', [0, -3, 5.6], () => {
    m.ell(0, -3.8, 5.8, 3, 2.4, 2.4, 'd');
    m.limb(0, -4.8, 7, 0.9, 0, -6.4, 13, 0.6, 'd');
    m.sym(() => m.limb(0, -6, 12, 0.6, 3, -6.4, 15, 0.4, 'd'));
    m.sym(() => m.limb(1.4, -5.4, 4.6, 0.5, 2.4, -7.6, 4.4, 0.25, 'd'));
    m.part('sun', [0, -6, 18.4], () => {
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; m.beam(Math.cos(a) * 2, -6, 18 + Math.sin(a) * 2, Math.cos(a) * 5.4, -6, 18 + Math.sin(a) * 5.4, 1.2, 0.8, i % 2 ? 'r' : 'p', 1.6); }
      m.ell(0, -6, 18, 3, 2.4, 3, 'y');
    });
  });
  m.sym(() => m.paintFront(1.2, 6.2, 'y', 0.9, 0.8));
  m.idle = (t) => ({ '*': { dz: 0.4 * Math.abs(sn(t)) }, sun: { ry: (t * TAU) / 12, sx: 1 + 0.04 * sn(t), sz: 1 + 0.04 * sn(t) } });
  m.attack = (t) => ({ head: { rx: 0.4 * windUp(t) - 0.4 * strike(t) }, sun: { sx: 1 + 0.3 * strike(t), sz: 1 + 0.3 * strike(t) }, '*': { dy: -8 * strike(t) } });
});

// ワダツミ: the lord of the sea, crowned with coral, rising on its own coils, trident in hand.
const SEALORD = model((m) => {
  for (let i = 0; i < 22; i++) {
    const a = (i / 21) * TAU * 1.35;
    const r = 6.4 - i * 0.16;
    m.ell(Math.cos(a) * r, 1 + Math.sin(a) * r * 0.8, 1.6 + i * 0.16, 1.9, 1.9, 1.7, i % 4 === 3 ? 'l' : 'b');
  }
  m.hull(0, 0.6, [[3, 3, 2.4], [7, 2.4, 1.9], [11, 3.4, 2.2], [13.4, 2.4, 1.7]], 'b');
  m.tint(-2, -2.4, 4, 2, -0.6, 12.6, 'l');
  m.pair('arm', [3.2, 0.4, 12.4], () => { m.ell(3.6, 0.4, 12.4, 1.5, 1.4, 1.3, 'b'); m.limb(3.8, 0.4, 12, 1, 6.4, -2.6, 9.6, 0.8, 'b'); m.beam(4.6, 0, 11, 7, 2.6, 13.4, 2, 0.4, 'p', 1.6); });
  m.part('arm.R', [3.2, 0.4, 12.4], () => {
    m.rod(6.6, -3, 1, 6.6, -3, 20, 0.4, 'y');
    m.box(4.6, -3.4, 19.4, 8.6, -2.6, 20.2, 'y');
    for (const x of [4.9, 6.6, 8.3]) m.cone(x, -3, 20, x === 6.6 ? 25.4 : 24, 0.6, 'y');
  });
  m.part('head', [0, 0.2, 13.4], () => {
    m.ell(0, -0.2, 16, 2.4, 2.4, 2.5, 'b');
    m.hull(0, -2, [[9.6, 0.4, 0.6], [12, 1.7, 1], [14.8, 2, 1.1]], 'w');
    m.sym(() => { m.beam(2, 0.6, 16, 5.6, 2, 17.8, 2.6, 0.4, 'p', 2); m.limb(1.2, 0, 18, 0.5, 2.6, 0.4, 21.6, 0.3, 'r'); m.limb(1.9, 0.2, 19.6, 0.4, 3.8, 0.2, 20.8, 0.2, 'r'); });
    m.limb(0, -0.6, 18, 0.6, 0, -0.4, 22.6, 0.3, 'r');
    m.ell(0, -2.2, 18, 0.7, 0.6, 0.7, 'q');
  });
  m.sym(() => m.paintFront(0.8, 16, 'y', 0.8, 0.6));
  m.idle = (t) => ({ '*': { dz: 0.5 * sn(t) }, head: { rz: 0.05 * sn(t) }, 'arm.L': { rx: 0.12 * sn(t) }, 'arm.R': { dz: 0.4 * sn(t, 1, 0.2) } });
  m.attack = (t) => ({ 'arm.R': { rx: -0.4 * windUp(t) + 0.7 * strike(t), dy: -4 * strike(t) }, 'arm.L': { rx: -0.8 * windUp(t) }, '*': { dy: -6 * strike(t), dz: windUp(t) } });
});

// テンクウジョウ: a castle afloat on its own rock, its gate a mouth and its keep a pair of watchful windows.
const SKYCASTLE = model((m) => {
  m.lathe(0, 0, [[1, 0.6], [3, 2.6], [5.4, 5], [7.6, 7.6], [8.6, 7.8]], 'n');
  m.cyl(0, 0, 8.4, 9.2, 7.8, 'g');
  m.rbox(-3.6, -2.4, 9, 3.6, 4, 16, 0.4, 'b');
  for (const x of [-3.2, -1.1, 1.1, 3.2]) m.box(x - 0.7, -2.6, 16, x + 0.7, -1.2, 17.2, 'b');
  m.box(-1.6, -1, 16, 1.6, 2.4, 20, 'l');
  m.cone(0, 0.7, 20, 25, 2.8, 'p');
  m.sym(() => {
    m.cyl(5.2, -0.6, 8.8, 17, 1.7, 'l');
    m.cone(5.2, -0.6, 17, 21.6, 2.3, 'p');
    m.cyl(4, 4.6, 8.8, 14.6, 1.4, 'l');
    m.cone(4, 4.6, 14.6, 18.4, 2, 'p');
  });
  m.sym(() => { m.paintFront(1, 13, 'y', 1.3, 1.6); m.paintFront(1.4, 13, 'k', 0.5, 1.2); m.paintFront(4.8, 13.6, 'k', 0.8, 1.2); });
  m.paintFront(-1.4, 9.2, 'k', 2.8, 2.6);
  for (const x of [-1, 0, 1]) m.paintFront(x - 0.15, 9.2, 'y', 0.3, 2.6);
  m.part('flag', [0, 0.7, 25], () => { m.rod(0, 0.7, 24.6, 0, 0.7, 27.4, 0.2, 'd'); m.box(0, 0.6, 25.8, 2.4, 0.9, 27.2, 'q'); });
  m.part('clouds', [0, 0, 4], () => { for (const [x, y, z, r] of [[-7, -2, 4, 2], [-5, -3.6, 3.4, 1.6], [7.4, 0, 3.4, 2.1], [5.2, -3, 2.8, 1.5], [0, 5, 3, 2]]) m.ell(x, y, z, r * 1.3, r, r * 0.7, 'w'); });
  m.idle = (t) => ({ '*': { dz: 0.9 * sn(t) }, clouds: { dx: 0.8 * sn(t), dz: -0.5 * sn(t) }, flag: { rz: 0.25 * sn(t, 2) } });
  m.attack = (t) => ({ '*': { dz: 4 * windUp(t) - 1 * strike(t), dy: -8 * strike(t), rx: 0.15 * strike(t) }, clouds: { sx: 1 + 0.2 * strike(t) } });
});

// ヨコヅナピヨ: a chick fed for generations until it became a grand champion, rope belt and all.
const SUMOCHICK = model((m) => {
  m.scale = 1.1;
  m.ell(0, 0, 8, 6.4, 5.6, 6, 'b');
  m.pair('leg', [2.4, 0, 2], () => { m.limb(2.4, 0, 2.4, 0.9, 2.8, -0.4, 0.8, 0.7, 'o'); for (const d of [-1, 0, 1]) m.limb(2.8, -0.6, 0.5, 0.45, 2.8 + d, -3, 0.4, 0.3, 'q'); });
  for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU; m.ell(Math.cos(a) * 6.4, Math.sin(a) * 5.8, 6, 1.1, 1.1, 1.2, i % 2 ? 'w' : 'l'); }
  for (const x of [-2.4, 0, 2.4]) m.beam(x, -6.8, 5.6, x, -7, 2.2, 1.4, 0.5, 'w', 0.8);
  m.pair('wing', [5.4, 0, 9], () => { m.ell(6.4, -0.6, 8, 1.4, 2.4, 3, 'd'); });
  m.part('head', [0, 0, 12], () => {
    m.ell(0, -0.4, 14, 3.8, 3.4, 3.3, 'b');
    m.cone(0, 0, 16.6, 19, 1, 'k');
    m.ell(0, 0.2, 17, 1.8, 1.6, 0.7, 'k');
    m.ell(0, -4, 13.4, 1.2, 1.2, 0.7, 'q');
    m.sym(() => m.ell(2.4, -3, 13, 0.8, 0.4, 0.6, 'p'));
  });
  m.sym(() => { m.paintFront(1.1, 14.2, 'k', 0.8, 0.9); m.paintFront(0.9, 15.4, 'k', 1.4, 0.4); });
  m.idle = (t) => ({ '*': { sz: 1 + 0.03 * sn(t) }, 'wing.R': { ry: 0.1 * sn(t) }, 'wing.L': { ry: -0.1 * sn(t) } });
  m.attack = (t) => ({ 'leg.R': { rx: -0.8 * windUp(t), dz: 3 * windUp(t) }, 'wing.R': { rx: -1.2 * strike(t) }, 'wing.L': { rx: -1.2 * strike(t) }, '*': { ry: -0.2 * windUp(t), dy: -8 * strike(t) } });
});

// ゴブテイオウ: the little goblin's line, come at last to an emperor's crown and cape.
const GOBEMPEROR = model((m) => {
  m.scale = 1.05;
  m.pair('leg', [1.8, 0, 5], () => { m.limb(1.8, 0, 5.4, 1.4, 2, 0, 1.2, 1.1, 'n'); m.ell(2, -0.8, 0.8, 1.3, 2, 0.8, 'y'); });
  m.beam(0, 2.2, 13, 0, 5, 1, 9, 0.7, 'p');
  m.hull(0, 0, [[4.6, 2.8, 2.2], [8, 3, 2.4], [11, 3.8, 2.4], [13, 2.4, 1.8]], 'q');
  m.box(-3, -2.8, 6.2, 3, -1.4, 7.2, 'y');
  m.ell(0, 0.6, 13, 4.4, 2.6, 1.2, 'w');
  m.pair('arm', [3.6, 0, 12], () => { m.ell(4.2, 0, 12, 1.8, 1.7, 1.5, 'y'); m.limb(4.4, 0, 11.4, 1.1, 5.6, -2.4, 7.6, 0.9, 'b'); m.ell(5.6, -2.8, 7.2, 1.1, 1.1, 1.1, 'b'); });
  m.part('arm.R', [3.6, 0, 12], () => { m.rod(5.8, -3, 0.6, 5.8, -3, 16, 0.5, 'y'); m.ell(5.8, -3, 17.4, 1.7, 1.7, 1.7, 'r'); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; m.cone(5.8 + Math.cos(a) * 1.5, -3 + Math.sin(a) * 1.5, 16, 19.4, 0.4, 'y'); } });
  m.part('head', [0, 0, 13.4], () => {
    m.ell(0, -0.6, 16, 2.9, 2.6, 2.6, 'b');
    m.sym(() => m.beam(2.4, -0.2, 16, 7, 0.8, 18, 2, 0.6, 'b', 2));
    m.limb(0, -3, 15.6, 0.6, 0, -4.4, 14.8, 0.7, 'b');
    m.lathe(0, -0.4, [[17.6, 2.4], [18.8, 2.6]], 'y');
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU - Math.PI / 2; m.cone(Math.cos(a) * 2.2, -0.4 + Math.sin(a) * 2.2, 18.6, 21.4, 0.7, 'y'); }
    m.hull(0, -2.6, [[11.4, 0.4, 0.5], [13.4, 1.8, 0.8], [14.4, 1.6, 0.6]], 'w');
  });
  m.sym(() => m.paintFront(0.9, 16.2, 'y', 0.9, 0.7));
  m.sym(() => m.paintFront(1.1, 16.2, 'k', 0.4, 0.6));
  m.idle = (t) => ({ ...walk(t, { leg: 0.05, lift: 0.1, arm: 0.06, bob: 0.4 }), head: { rz: 0.05 * sn(t) } });
  m.attack = (t) => ({ 'arm.R': { rx: -0.6 * windUp(t) + 0.8 * strike(t) }, 'arm.L': { rx: -1.2 * strike(t) }, '*': { dy: -7 * strike(t), dz: windUp(t) } });
});

// ハジマリプルン: the first drop of all, clear as water, with a little universe turning inside.
const FIRSTDROP = model((m) => {
  m.lathe(0, 0, [[0, 6.4], [1.6, 8], [5, 8.2], [9, 6.6], [12.6, 3.6], [15, 1.4], [17, 0.2]], 'b');
  m.part('halo', [0, 0, 20], () => { for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; m.ell(Math.cos(a) * 4.6, Math.sin(a) * 4, 20, 0.6, 0.6, 0.5, 'y'); } });
  for (let i = 0; i < 26; i++) {
    const a = i * 0.5;
    const r = 0.27 * i;
    m.paintFront(Math.cos(a) * r - 0.4, 8.4 + Math.sin(a) * r * 0.75, i % 4 === 0 ? 'w' : i % 2 ? 'p' : 'q', 1, 0.9);
  }
  for (const [x, z] of [[-6, 9], [5.6, 10], [-5.6, 3], [6.4, 4], [-1, 13.4], [2.2, 12.6]]) m.paintFront(x, z, 'w', 0.6, 0.6);
  m.sym(() => { m.paintFront(2.2, 5, 'w', 2, 2.4); m.paintFront(2.2, 5, 'k', 1.2, 2.2); });
  m.paintFront(-1.2, 3.4, 'k', 2.4, 0.6);
  m.part('orbs', [0, 0, 9], () => { for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; m.ell(Math.cos(a) * 10.4, Math.sin(a) * 9.6, 9 + i * 2 - 2, 1.2, 1.2, 1.2, ['p', 'q', 'y'][i]); } });
  m.idle = (t) => ({ '*': { sz: 1 + 0.06 * sn(t), sx: 1 - 0.04 * sn(t), dz: 0.5 + 0.5 * sn(t) }, orbs: { rz: (t * TAU) / 3 }, halo: { dz: 0.6 * sn(t, 1, 0.2) } });
  m.attack = (t) => ({ ...hopAttack(8)(t), orbs: { rz: 3 * strike(t) }, halo: { dz: 2 * strike(t) } });
});

// ムゲンリュウ: a dragon without end, looped through itself in a figure of eight.
const ENDLESS = model((m) => {
  m.part('loop', [0, 0, 11], () => {
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * TAU;
      const x = 8.4 * Math.cos(a);
      const z = 11.6 + 6.4 * Math.sin(2 * a);
      const y = 1.8 * Math.sin(a) + 1;
      m.ell(x, y, z, 1.7, 1.6, 1.7, i % 6 < 3 ? 'b' : 'd');
      if (i % 6 === 0) m.ell(x, y - 1.5, z, 0.7, 0.5, 0.7, 'p');
      if (i % 6 === 3) m.cone(x, y + 0.6, z + 1.2, z + 3.4, 0.7, 'q');
    }
  });
  m.pair('wing', [1.4, 2.6, 13], () => { m.beam(1.4, 2.8, 13, 9.6, 4.6, 21.6, 4, 0.5, 'l', 2.8); m.limb(1.4, 2.6, 13.2, 0.5, 9.6, 4.4, 22.2, 0.3, 'q'); });
  m.part('head', [0, -1.6, 12], () => {
    m.ell(0, -3.4, 13, 3.3, 3, 2.9, 'l');
    m.ell(0, -6.4, 11.8, 2, 2.2, 1.5, 'l');
    m.sym(() => { m.limb(1.5, -1.6, 14.2, 0.6, 3.4, 0.6, 19, 0.25, 'q'); m.limb(2.2, -2, 13.4, 0.5, 5, -0.4, 15.4, 0.2, 'q'); m.limb(1, -6.4, 11.8, 0.2, 4, -7.6, 9.6, 0.15, 'p'); });
    m.ell(0, -4.2, 14.4, 0.8, 0.7, 0.9, 'p');
  });
  m.sym(() => m.paintFront(1.2, 13.4, 'p', 1.1, 0.9));
  m.idle = (t) => ({ '*': { dz: 0.8 * sn(t) }, loop: { ry: 0.05 * sn(t) }, ...flap(t, 0.2), head: { rx: 0.06 * sn(t, 1, 0.2) } });
  m.attack = flyAttack;
});

export const NEW_MODELS_13: Record<string, Voxels> = {
  opal: OPAL, moondeer: MOONDEER, paradise: PARADISE, crystalflower: CRYSTALFLOWER, galaxyfly: GALAXYFLY, veilfish: VEILFISH,
  kaguya: KAGUYA, orrery: ORRERY, silverknight: SILVERKNIGHT, jeweldragon: JEWELDRAGON,
  skywolf: SKYWOLF, eldertree: ELDERTREE, sunbeetle: SUNBEETLE, sealord: SEALORD, skycastle: SKYCASTLE,
  sumochick: SUMOCHICK, gobemperor: GOBEMPEROR, firstdrop: FIRSTDROP, endless: ENDLESS,
};
