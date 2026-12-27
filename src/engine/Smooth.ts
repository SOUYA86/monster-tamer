import { type Facing, type Rgb, mix, paletteFor, parseHex } from './Color';
import { AIM, BATTLE_PIC, LIGHT, LOW, METAL, NEARBY, type Picture, RIM, SHADE, SHINE, gridNow } from './Voxel';

// The wild ones of a battle, drawn as fine as the screen is. The cubes of the figure are not drawn as they are: they
// are taken as a cloud that is thicker or thinner from place to place (the grid, blurred a little), and what is seen
// is the smooth skin where it is half as thick as within. The light falls on it without steps, and its edges are
// drawn soft. The same camera as renderCells has with a view.
// `rimColor` is a variant's line around it, and `room` how much is left empty around for its signs.
// Only the part of the picture that holds the figure is made: `at` says where in the whole it lies.

const SKIN = 0.42; // how thick the cloud is at the skin (a little under a half, so that thin things stay whole)
const PAD = 4; // the empty cubes around the figure

export function renderSmooth(cells: Uint8Array, base: string, facing: Facing, tints: Record<string, string> | undefined, broad: number, zoom: number, rimColor?: string, room = 0): Picture {
  const { NX, NY, NZ, RES, LIFT } = gridNow();
  const W = Math.round((BATTLE_PIC.across * broad * zoom) / 2) * 2;
  const H = Math.round((BATTLE_PIC.above + BATTLE_PIC.below) * zoom);
  const F = RES / 2; // (cubes to a plain one)
  const yaw = Math.atan2(-Math.sign(facing.dy), Math.sign(facing.dx)) + Math.PI / 2;
  const cy = Math.cos(yaw), sy = Math.sin(yaw), ce = Math.cos(LOW), se = Math.sin(LOW);
  const D = NEARBY * RES, C = AIM * RES;

  // Where the figure is in the grid. (Four cubes are looked at in one go: most of it is empty.)
  let i0 = NX, i1 = -1, j0 = NY, j1 = -1, k0 = NZ, k1 = -1;
  const four = new Uint32Array(cells.buffer, cells.byteOffset, cells.length >> 2);
  const across4 = NX >> 2;
  for (let k = 0, n = 0; k < NZ; k++) for (let j = 0; j < NY; j++) for (let q = 0; q < across4; q++, n++) {
    if (!four[n]) continue;
    if (k < k0) k0 = k;
    k1 = k;
    if (j < j0) j0 = j;
    if (j > j1) j1 = j;
    for (let i = q * 4; i < q * 4 + 4; i++) if (cells[n * 4 + i - q * 4]) { if (i < i0) i0 = i; if (i > i1) i1 = i; }
  }
  if (i1 < 0) return { width: 1, height: 1, data: new Uint8ClampedArray(4), painted: { x0: 0, x1: 1, y0: 0, y1: 1 } };
  const ground = Math.min(LIFT, k0);

  // The figure's own box of the grid, a whole number of blocks each way.
  const B = 4;
  const X0 = i0 - PAD, Y0 = j0 - PAD, Z0 = k0 - PAD;
  const up4 = (n: number): number => Math.ceil(n / B) * B;
  const SX = up4(i1 - i0 + 1 + 2 * PAD), SY = up4(j1 - j0 + 1 + 2 * PAD), SZ = up4(k1 - k0 + 1 + 2 * PAD);
  const SXY = SX * SY;
  const mats = new Uint8Array(SXY * SZ);
  for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) {
    const from = (k * NY + j) * NX;
    mats.set(cells.subarray(from + i0, from + i1 + 1), ((k - Z0) * SY + j - Y0) * SX + PAD);
  }
  // The cloud: 1, 2, 1 along each axis.
  const blur = (): Uint8Array => {
    const cloud = new Uint8Array(mats.length);
    const a = new Uint8Array(mats.length);
    for (let n = 1; n < mats.length - 1; n++) a[n] = (mats[n - 1] ? 1 : 0) + (mats[n] ? 2 : 0) + (mats[n + 1] ? 1 : 0);
    const b = new Uint8Array(mats.length);
    for (let n = SX; n < mats.length - SX; n++) b[n] = a[n - SX] + 2 * a[n] + a[n + SX];
    for (let n = SXY; n < mats.length - SXY; n++) cloud[n] = Math.min(255, (b[n - SXY] + 2 * b[n] + b[n + SXY]) * 4);
    return cloud;
  };
  let cloud = blur();
  // What is no thicker than a cube (a thread, a whisker) would be blurred away: it is made thicker by a cube all round.
  // (even the corner of a block is thicker than that)
  const thin: number[] = [];
  for (let n = 0; n < mats.length; n++) if (mats[n] && cloud[n] < 0.4 * 255) thin.push(n);
  if (thin.length) {
    const of = thin.map((n) => mats[n]);
    thin.forEach((n, q) => { for (const d of [-1, 1, -SX, SX, -SXY, SXY]) if (!mats[n + d]) mats[n + d] = of[q]; });
    cloud = blur();
  }
  const skin = SKIN * 255;
  // Which blocks have any of it (looked up from a cube past their edge, as what is between two cubes asks both).
  const BX = SX / B, BY = SY / B, BZ = SZ / B;
  const some = new Uint8Array(BX * BY * BZ);
  for (let k = 0, n = 0; k < SZ; k++) for (let j = 0; j < SY; j++) for (let i = 0; i < SX; i++, n++) {
    if (!cloud[n]) continue;
    const a = i >> 2, b = j >> 2, c = k >> 2;
    const a1 = (i & 3) === 0 && a ? a - 1 : (i & 3) === 3 && a < BX - 1 ? a + 1 : a;
    const b1 = (j & 3) === 0 && b ? b - 1 : (j & 3) === 3 && b < BY - 1 ? b + 1 : b;
    const c1 = (k & 3) === 0 && c ? c - 1 : (k & 3) === 3 && c < BZ - 1 ? c + 1 : c;
    for (const cc of c === c1 ? [c] : [c, c1]) for (const bb of b === b1 ? [b] : [b, b1]) {
      some[(cc * BY + bb) * BX + a] = 1;
      some[(cc * BY + bb) * BX + a1] = 1;
    }
  }
  // Which blocks are all of one material, with those around them (0: not so).
  const only = new Uint8Array(some.length);
  {
    const own = new Uint8Array(some.length); // (255: more than one)
    for (let k = 0, n = 0; k < SZ; k++) for (let j = 0; j < SY; j++) {
      const row = ((k >> 2) * BY + (j >> 2)) * BX;
      for (let i = 0; i < SX; i++, n++) {
        const m = mats[n];
        if (!m || cloud[n] === 255) continue;
        const q = row + (i >> 2);
        if (!own[q]) own[q] = m;
        else if (own[q] !== m) own[q] = 255;
      }
    }
    for (let c = 1; c < BZ - 1; c++) for (let b = 1; b < BY - 1; b++) for (let a = 1; a < BX - 1; a++) {
      const n = (c * BY + b) * BX + a;
      if (!some[n]) continue;
      let m = 0;
      for (let z = -1; z <= 1 && m < 255; z++) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) {
        const o = own[n + (z * BY + y) * BX + x];
        if (o) m = !m || m === o ? o : 255;
      }
      only[n] = m === 255 ? 0 : m;
    }
  }
  // A wider and softer cloud, for the way the skin faces and for the creases: half as fine, 1 2 1 twice over.
  const HX = (SX >> 1) + 2, HY = (SY >> 1) + 2, HZ = (SZ >> 1) + 2, HXY = HX * HY;
  let wide = new Float32Array(HXY * HZ);
  for (let k = 0, n = 0; k < SZ; k++) for (let j = 0; j < SY; j++) {
    const row = (((k >> 1) + 1) * HY + (j >> 1) + 1) * HX + 1;
    for (let i = 0; i < SX; i++, n++) if (mats[n]) wide[row + (i >> 1)] += 0.125;
  }
  for (let r = 0; r < 2; r++) for (const step of [1, HX, HXY]) {
    const b = new Float32Array(wide.length);
    for (let n = step; n < wide.length - step; n++) b[n] = (wide[n - step] + 2 * wide[n] + wide[n + step]) * 0.25;
    wide = b;
  }
  const softly = (x: number, y: number, z: number): number => {
    x = Math.max(0, Math.min(HX - 1.001, x / 2 + 0.5));
    y = Math.max(0, Math.min(HY - 1.001, y / 2 + 0.5));
    z = Math.max(0, Math.min(HZ - 1.001, z / 2 + 0.5));
    const i = x | 0, j = y | 0, k = z | 0;
    x -= i; y -= j; z -= k;
    const n = (k * HY + j) * HX + i;
    const a = wide[n] + (wide[n + 1] - wide[n]) * x, b = wide[n + HX] + (wide[n + HX + 1] - wide[n + HX]) * x;
    const m = n + HXY;
    const c = wide[m] + (wide[m + 1] - wide[m]) * x, d = wide[m + HX] + (wide[m + HX + 1] - wide[m + HX]) * x;
    const e = a + (b - a) * y;
    return e + (c + (d - c) * y - e) * z;
  };

  // --- one ray ---
  const palette = { ...paletteFor(base), ...tints };
  const colors: Array<Rgb | undefined> = [];
  const paint = (m: number): Rgb => (colors[m] ??= parseHex(palette[String.fromCharCode(m)] ?? palette.b));
  const metal: boolean[] = [];
  // (the eye, in the box)
  const ox = sy * (-D * ce) + NX / 2 - X0, oy = cy * (-D * ce) + NY / 2 - Y0, oz = C + D * se + ground - Z0;
  const weight = new Float32Array(256);
  const out = [0, 0, 0]; // the colour of the last hit
  let far = 0; // and how far it was (Infinity: none)
  let shade = 0; // and how deep the shadow on the floor, where there was none
  const foot = new Float32Array(SXY);
  {
    const under = new Uint8Array(SXY);
    for (let n = 0; n < mats.length; n++) if (mats[n]) under[n % SXY] = 1;
    for (let j = 2; j < SY - 2; j++) for (let i = 2; i < SX - 2; i++) {
      let s = 0;
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) s += under[(j + b) * SX + i + a];
      foot[j * SX + i] = s / 25;
    }
  }
  const cast = (u: number, v: number): boolean => {
    const upw = v - C * ce;
    const wx = u / D, wy = ce + (upw * se) / D, wz = -se + (upw * ce) / D;
    let dx = cy * wx + sy * wy, dy = -sy * wx + cy * wy, dz = wz;
    const len = Math.hypot(dx, dy, dz);
    dx /= len; dy /= len; dz /= len;
    far = Infinity;
    let t0 = 0, t1 = Infinity;
    const slab = (o: number, d: number, size: number): void => {
      if (Math.abs(d) < 1e-9) { if (o < 1 || o > size - 1) t1 = -1; return; }
      const a = (1 - o) / d, b = (size - 1 - o) / d;
      t0 = Math.max(t0, Math.min(a, b));
      t1 = Math.min(t1, Math.max(a, b));
    };
    slab(ox, dx, SX); slab(oy, dy, SY); slab(oz, dz, SZ);
    const STEP = 0.6;
    let was = 0;
    for (let t = t0 + 0.001; t < t1;) {
      const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t;
      const a = x >> 2, b = y >> 2, c = z >> 2;
      if (!some[(c * BY + b) * BX + a]) {
        // (nothing in this block: on to where the ray leaves it)
        const tx = dx > 0 ? ((a + 1) * B - x) / dx : dx < 0 ? (a * B - x) / dx : Infinity;
        const ty = dy > 0 ? ((b + 1) * B - y) / dy : dy < 0 ? (b * B - y) / dy : Infinity;
        const tz = dz > 0 ? ((c + 1) * B - z) / dz : dz < 0 ? (c * B - z) / dz : Infinity;
        t += Math.max(0.01, Math.min(tx, ty, tz) + 0.001);
        was = 0;
        continue;
      }
      let gx = x - 0.5, gy = y - 0.5, gz = z - 0.5;
      const i = gx | 0, j = gy | 0, k = gz | 0;
      gx -= i; gy -= j; gz -= k;
      const n = (k * SY + j) * SX + i, m = n + SXY;
      const p = cloud[n] + (cloud[n + 1] - cloud[n]) * gx, q = cloud[n + SX] + (cloud[n + SX + 1] - cloud[n + SX]) * gx;
      const r = cloud[m] + (cloud[m + 1] - cloud[m]) * gx, s = cloud[m + SX] + (cloud[m + SX + 1] - cloud[m + SX]) * gx;
      const e = p + (q - p) * gy;
      const now = e + (r + (s - r) * gy - e) * gz;
      if (now >= skin) {
        far = t - (now > was ? (STEP * (now - skin)) / (now - was) : 0);
        light(ox + dx * far, oy + dy * far, oz + dz * far);
        return true;
      }
      was = now;
      t += STEP;
    }
    // Where this ray meets the floor.
    shade = 0;
    if (dz < 0) {
      const s = (ground - Z0 - oz) / dz;
      const x = Math.floor(ox + dx * s), y = Math.floor(oy + dy * s);
      if (x >= 0 && y >= 0 && x < SX && y < SY) shade = foot[y * SX + x];
    }
    return false;
  };
  const light = (x: number, y: number, z: number): void => {
    let nx = softly(x - 1, y, z) - softly(x + 1, y, z);
    let ny = softly(x, y - 1, z) - softly(x, y + 1, z);
    let nz = softly(x, y, z - 1) - softly(x, y, z + 1);
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    const deep = softly(x - 0.5 * nx, y - 0.5 * ny, z - 0.5 * nz);
    // What it is made of there: whatever most of the outer cubes around are, the nearer ones counting for more; along the line
    // between two, the one runs into the other.
    const ci = Math.floor(x - nx * 0.4), cj = Math.floor(y - ny * 0.4), ck = Math.floor(z - nz * 0.4);
    let best = only[((ck >> 2) * BY + (cj >> 2)) * BX + (ci >> 2)], next = 0;
    const seen: number[] = [];
    if (!best) for (let k = Math.max(0, ck - 2); k <= ck + 2 && k < SZ; k++) for (let j = Math.max(0, cj - 2); j <= cj + 2 && j < SY; j++) for (let i = Math.max(0, ci - 2); i <= ci + 2 && i < SX; i++) {
      const m = mats[(k * SY + j) * SX + i];
      if (!m || cloud[(k * SY + j) * SX + i] === 255) continue; // (what is painted is painted on the outside)
      const a = i + 0.5 - x, b = j + 0.5 - y, c = k + 0.5 - z;
      const w = 4.6 - (a * a + b * b + c * c);
      if (w <= 0) continue;
      if (!weight[m]) seen.push(m);
      weight[m] += w * w;
    }
    for (const m of seen) {
      if (!best || weight[m] > weight[best]) { next = best; best = m; } else if (!next || weight[m] > weight[next]) next = m;
    }
    const share = next ? weight[best] / (weight[best] + weight[next]) : 1;
    for (const m of seen) weight[m] = 0;
    let base = paint(best || 98);
    if (share < 0.62) base = mix(base, paint(next), 0.5 - (share - 0.5) / 0.24);

    const wx = cy * nx - sy * ny, wy = sy * nx + cy * ny;
    const lambert = Math.max(0, wx * LIGHT[0] + wy * LIGHT[1] + nz * LIGHT[2]);
    const rim = Math.max(0, wx * RIM[0] + wy * RIM[1] + nz * RIM[2]);
    const isMetal = (metal[best] ??= METAL.has(String.fromCharCode(best)));
    const sheen = isMetal ? 0.3 * Math.pow(lambert, 9) : 0.12 * Math.pow(lambert, 10);
    const intensity = 0.35 + 0.8 * lambert + sheen + 0.16 * rim * rim * (1 - lambert) - Math.max(0, deep - 0.54) * 1.1;
    const m = Math.max(0, Math.min(1.34, (intensity - 0.35) / 0.8)) * 2 - 1;
    const c = m < 0 ? mix(base, SHADE, -m * 0.5) : mix(base, SHINE, Math.min(0.75, m * 0.3));
    out[0] = c[0]; out[1] = c[1]; out[2] = c[2];
  };

  // --- the picture ---
  // Where the figure (and its shadow) can be in it: the corners of its box, seen by the camera.
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  for (const a of [i0 - 1, i1 + 2]) for (const b of [j0 - 1, j1 + 2]) for (const h of [k0 - 1, k1 + 2, ground]) {
    const x = a - NX / 2, y = b - NY / 2, z = h - ground - C;
    const f = sy * x + cy * y;
    const m = (D / (D + f * ce - z * se)) / F;
    const u = (cy * x - sy * y) * m * broad * zoom + W / 2;
    const v = BATTLE_PIC.above * zoom - ((f * se + z * ce) * m + (C / F) * ce) * zoom;
    left = Math.min(left, u); right = Math.max(right, u);
    top = Math.min(top, v); bottom = Math.max(bottom, v);
  }
  const line = Math.max(1.4, Math.min(3, zoom * 0.42)); // how thick the outline is
  const edge = Math.ceil(line + (rimColor ? line : 0) + room) + 2;
  const L = Math.floor(left) - edge, T = Math.floor(top) - edge;
  const w = Math.ceil(right) + edge - L, h = Math.ceil(bottom) + edge - T;
  const across = (px: number): number => ((px + L - W / 2) / (broad * zoom)) * F;
  const down = (py: number): number => ((BATTLE_PIC.above * zoom - py - T) / zoom) * F;
  const rgb = new Float32Array(w * h * 3);
  const cover = new Float32Array(w * h);
  const depth = new Float32Array(w * h).fill(Infinity);
  const floor = new Float32Array(w * h);
  for (let py = 0, n = 0; py < h; py++) for (let px = 0; px < w; px++, n++) {
    if (cast(across(px + 0.5), down(py + 0.5))) {
      cover[n] = 1;
      depth[n] = far;
      rgb[n * 3] = out[0]; rgb[n * 3 + 1] = out[1]; rgb[n * 3 + 2] = out[2];
    } else floor[n] = shade;
  }
  // The edges, looked at more closely: four rays to a pixel.
  const gap = 2.5 * RES;
  const rough: number[] = [];
  for (let py = 1; py < h - 1; py++) for (let px = 1; px < w - 1; px++) {
    const n = py * w + px, d = depth[n];
    const jump = (m: number): boolean => (d === Infinity) !== (depth[m] === Infinity) || Math.abs(d - depth[m]) > gap;
    if (jump(n - 1) || jump(n + 1) || jump(n - w) || jump(n + w)) rough.push(n);
  }
  for (const n of rough) {
    const px = n % w, py = (n - px) / w;
    let r = 0, g = 0, b = 0, hits = 0;
    for (let q = 0; q < 4; q++) {
      if (!cast(across(px + (q & 1 ? 0.75 : 0.25)), down(py + (q & 2 ? 0.75 : 0.25)))) continue;
      hits++;
      r += out[0]; g += out[1]; b += out[2];
      if (far < depth[n]) depth[n] = far;
    }
    cover[n] = hits / 4;
    if (hits) { rgb[n * 3] = r / hits; rgb[n * 3 + 1] = g / hits; rgb[n * 3 + 2] = b / hits; }
  }
  // A nearer part in front of another (an arm before the body): a dark seam beside it.
  const seam = new Float32Array(w * h);
  // Around the whole figure a dark line of its own colour (and around that, a variant's).
  const ink = new Float32Array(w * h);
  const inkOf = new Int32Array(w * h).fill(-1);
  const glow = rimColor ? new Float32Array(w * h) : null;
  const reach = Math.ceil(line) + 1;
  const wider = glow ? Math.ceil(line * 2) + 1 : reach;
  for (const n of rough) {
    const c = cover[n];
    if (!c) continue;
    const px = n % w, py = (n - px) / w;
    const d = depth[n];
    for (let b = -wider; b <= wider; b++) for (let a = -wider; a <= wider; a++) {
      const x = px + a, y = py + b;
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const m = y * w + x;
      const off = Math.hypot(a, b);
      if (cover[m] < 1) {
        const s = c * Math.max(0, Math.min(1, line + 0.5 - off));
        if (s > ink[m]) { ink[m] = s; inkOf[m] = n; }
        if (glow) glow[m] = Math.max(glow[m], c * Math.max(0, Math.min(1, line * 2 + 0.5 - off)));
      }
      if (depth[m] - d > gap && depth[m] < Infinity) seam[m] = Math.max(seam[m], Math.max(0, Math.min(1, line * 0.8 + 0.5 - off)));
    }
  }

  const data = new Uint8ClampedArray(w * h * 4);
  const rim = rimColor ? parseHex(rimColor) : null;
  let x0 = w, x1 = 0, y0 = h, y1 = 0;
  for (let n = 0; n < w * h; n++) {
    const c = cover[n];
    const any = Math.max(c, ink[n], glow ? glow[n] : 0);
    if (any > 0.5) {
      const x = n % w, y = (n - x) / w;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1);
    }
    // From the back to the front, each over the last: the shadow on the floor, the variant's rim, the line, the figure.
    let r = 0, g = 0, b = 0, al = 0.376 * floor[n];
    const over = (cr: number, cg: number, cb: number, a: number): void => {
      const na = a + al * (1 - a);
      if (na <= 0) return;
      r = (cr * a + r * al * (1 - a)) / na;
      g = (cg * a + g * al * (1 - a)) / na;
      b = (cb * a + b * al * (1 - a)) / na;
      al = na;
    };
    if (glow && glow[n]) over(rim![0], rim![1], rim![2], glow[n]);
    if (ink[n]) {
      const q = inkOf[n] * 3;
      const [cr, cg, cb] = mix([rgb[q], rgb[q + 1], rgb[q + 2]], SHADE, 0.72);
      over(cr, cg, cb, ink[n]);
    }
    if (c) {
      const s = seam[n] * 0.55;
      over(rgb[n * 3] + (SHADE[0] - rgb[n * 3]) * s, rgb[n * 3 + 1] + (SHADE[1] - rgb[n * 3 + 1]) * s, rgb[n * 3 + 2] + (SHADE[2] - rgb[n * 3 + 2]) * s, c);
    }
    data[n * 4] = r; data[n * 4 + 1] = g; data[n * 4 + 2] = b; data[n * 4 + 3] = al * 255;
  }
  return { width: w, height: h, data, painted: { x0: (x0 + L) / W, x1: (x1 + L) / W, y0: (y0 + T) / H, y1: (y1 + T) / H }, at: { x: L / W, y: T / H, w: w / W, h: h / H } };
}
