import { MODELS } from './Models';
import { FRAMES, battlePicture, type Look } from './Sprite';

// Draws the large ones of a battle, frame after frame, away from the game itself, so that it does not stop for them.
// The first frame of the idle motion comes first, then the ones halfway between, then the rest and the attack.
type Job = { key: string; look: Look };
const jobs: Array<{ job: Job; kind: 'idle' | 'attack'; frame: number }> = [];
const known: string[] = []; // the models made of fine cubes that are kept, the last used last
let busy = false;

function next(): void {
  const j = jobs.shift();
  busy = !!j;
  if (!j) return;
  const { name } = j.job.look;
  known.splice(0, known.length, ...known.filter((n) => n !== name), name);
  while (known.length > 2) MODELS[known.shift()!]?.forget();
  const pic = battlePicture(j.job.look, j.kind, j.frame);
  (self as unknown as Worker).postMessage({ key: j.job.key, kind: j.kind, frame: j.frame, pic }, [pic.data.buffer]);
  setTimeout(next, 0);
}

self.onmessage = (e: MessageEvent<Job>) => {
  const order = [0, 6, 3, 9, 1, 2, 4, 5, 7, 8, 10, 11].filter((f) => f < FRAMES.idle);
  for (const frame of order) jobs.push({ job: e.data, kind: 'idle', frame });
  for (let frame = 0; frame < FRAMES.attack; frame++) jobs.push({ job: e.data, kind: 'attack', frame });
  if (!busy) next();
};
