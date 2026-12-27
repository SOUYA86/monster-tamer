// Measures the models for src/engine/sizes.ts (see build-sizes.mjs). Prints what one part of them comes to.
import { SPECIES } from '../src/game/data';
import { standOf } from '../src/game/stand';
import { MODELS } from '../src/engine/Models';
import { measureBulk, measureExtent } from '../src/engine/Sprite';

declare const process: { env: Record<string, string | undefined>; stdout: { write(s: string): void } };
const [part, of] = process.env.PART!.split('/').map(Number);
const looks = new Map<string, Set<string>>();
for (const sp of SPECIES) {
  const at = standOf(sp);
  (looks.get(sp.model) ?? looks.set(sp.model, new Set()).get(sp.model)!).add(`${at.dx},${at.dy}`);
}
const round = (v: number): number => Math.round(v * 1000) / 1000;
const bulks: Record<string, number> = {};
const extents: Record<string, number[]> = {};
[...looks.keys()].sort().forEach((name, i) => {
  if (i % of !== part || !MODELS[name]) return;
  bulks[name] = measureBulk(name);
  for (const at of looks.get(name)!) {
    const [dx, dy] = at.split(',').map(Number);
    const { w, h, off, low } = measureExtent(name, { dx, dy });
    extents[`${name}|${at}`] = [w, h, off, low].map(round);
  }
  MODELS[name].forget();
});
process.stdout.write(JSON.stringify({ bulks, extents }));
