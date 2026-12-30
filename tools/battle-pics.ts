// Draws every monster as it stands in battle, for the list page: raw pictures that tools/build-pics.py packs into sheets.
// PART="0/8" OUT="folder" (see build-pics.py)
import { writeFileSync } from 'node:fs';
import { SPECIES } from '../src/game/data';
import { figureOf } from '../src/game/figure';
import { battlePicture, extent } from '../src/engine/Sprite';
import { MODELS } from '../src/engine/Models';
import { view } from '../src/engine/View';

const [part, of] = process.env.PART!.split('/').map(Number);
view.sharp = 2;
// (those of one model after another, as a model is slow to make)
const models = [...new Set(SPECIES.map((s) => s.model))];
models.forEach((model, n) => {
  if (n % of !== part) return;
  SPECIES.forEach((sp, i) => {
    if (sp.model !== model) return;
    const look = figureOf(sp);
    const { w, h } = extent(sp.model, look.facing);
    const zoom = Math.max(1.3, Math.min(look.zoom, 420 / Math.max(w * look.broad, h)));
    const p = battlePicture({ ...look, zoom }, 'idle', 0);
    writeFileSync(`${process.env.OUT}/${i}_${p.width}_${p.height}.rgba`, p.data);
  });
  MODELS[model].forget();
});
