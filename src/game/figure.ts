import { type Species, sizeOf } from './data';
import { standOf } from './stand';
import { type Look, bulk, extent } from '../engine/Sprite';
import { view } from '../engine/View';

// How a wild monster is drawn in battle: how large, how broad and with how many pixels (for the battle, the book and the list page).

// How big a wild monster of each rank looks (in painted pixels of its plain sprite), to even out the models' sizes:
// a rare one stands bigger than a common one, whatever size its model was made at.
const BULK_BY_RANK = [0, 520, 600, 700, 860, 1100];
function sizeFix(sp: { model: string; rank: number }): number {
  const a = bulk(sp.model);
  if (!a) return 1;
  return Math.max(0.72, Math.min(1.3, Math.pow(BULK_BY_RANK[Math.max(1, Math.min(5, sp.rank))] / a, 0.4)));
}

// How wide a 大 and a 特大 should be (two and three places of 220), between which lines the wild ones must fit (the window
// above and the one below), and how many times as broad as it is a big one may be drawn to get there, by the way it stands.
const BIG_WIDTH = [0, 0, 430, 650];
const MOST_PIXELS = 420000;
export const CEILING = 170;
export const SILL = 392;
export const FLOOR = [0, 0, 380, 387];
const BROADEST = { side: 1.6, half: 1.5, front: 1.45 };

// How large a big one is drawn (0: as a plain one), and how many times as broad.
export function buildOf(sp: Species): { scale: number; broad: number } {
  const z = sizeOf(sp);
  if (z < 2) return { scale: 0, broad: 1 };
  const at = standOf(sp);
  const { w, h, low } = extent(sp.model, at);
  // (one that hovers must not rise into the window above)
  const scale = Math.min(9, (FLOOR[z] - CEILING) / (h + Math.max(0, -low)), BIG_WIDTH[z] / w);
  const most = BROADEST[at.dy === 0 ? 'side' : at.dx ? 'half' : 'front'];
  return { scale, broad: Math.round(Math.max(1, Math.min(most, BIG_WIDTH[z] / (w * scale))) * 20) / 20 };
}
// (`lead`: the boss itself)
export function plainScale(sp: Species, lead: boolean): number {
  const { h, low } = extent(sp.model, standOf(sp));
  return Math.min((lead ? 3.2 : 2.2) * sizeFix(sp), (342 - CEILING) / (h - low));
}
// How a wild one is drawn: with as many pixels as the screen has for it (the largest a little fewer, for the memory's sake).
export function lookOf(sp: Species, lead: boolean): Look {
  const { scale, broad } = buildOf(sp);
  const facing = standOf(sp);
  const { w, h } = extent(sp.model, facing);
  const zoom = Math.max(1.3, Math.min((scale || plainScale(sp, lead)) * view.sharp, Math.sqrt(MOST_PIXELS / (w * broad * h))));
  return { name: sp.model, color: sp.color, facing, tints: sp.tints, fx: sp.variant, broad, zoom: Math.round(zoom * 100) / 100 };
}
// As it would stand in battle (for the book).
export const figureOf = (sp: Species): Look => lookOf(sp, false);
