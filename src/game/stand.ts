import { type Species, sizeOf } from './data';

// A 大 or 特大 against you takes up the width of its places. A long one is seen from its side, one that is best known by
// its face half turned; the rest are broad enough (or spread their wings) seen from the front. By species (a variant stands as its original does).
const SIDEWAYS = new Set(['kirinbo', 'ushimoo', 'zoumaru', 'kabadon', 'yoroisai', 'manmon', 'tenrou', 'washijishi', 'sayamame', 'arinohaha', 'uparupa', 'azarashin', 'manbou',
  'shiirakan', 'ookujira', 'kimera', 'mitsunoryu', 'stegoryu', 'yoroiryu', 'kameryu', 'hokakeryu', 'umitokage', 'hyouryu', 'honeryu', 'haryuu', 'moriryu',
  'kodairyu', 'tirano', 'kazanryu', 'hoshiryu']);
const HALF_TURNED = new Set(['oomukade', 'taiyou', 'umihebi', 'shachiou', 'kubinagaryu', 'mitsukubi', 'yuureisen', 'sufin', 'ryuunoko']);

// Which way a wild one stands: toward you, or, a long and big one, sideways: looking to the
// right, as the window of commands lies on the left.
export function standOf(sp: Species): { dx: number; dy: number } {
  const kind = sp.parent ?? sp.id;
  if (sizeOf(sp) < 2 || !(SIDEWAYS.has(kind) || HALF_TURNED.has(kind))) return { dx: 0, dy: 1 };
  return { dx: 1, dy: SIDEWAYS.has(kind) ? 0 : 1 };
}
