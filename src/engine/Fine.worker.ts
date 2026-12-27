import { MODELS } from './Models';
import { FRAMES, battlePicture, type Look } from './Sprite';

// Draws the wild ones of a battle, frame after frame, away from the game itself, so that it does not stop for them.
// The first frame of the idle motion of each comes first, then the ones halfway between, then the rest and the attack.
// (`ahead`: for a battle yet to come, only the first two; the rest is asked for when it begins)
type Job = { key: string; look: Look; battle: number; ahead?: boolean; anew?: boolean };
const jobs: Array<{ job: Job; kind: 'idle' | 'attack'; frame: number; rank: number }> = [];
const known: string[] = []; // the models made of fine cubes that are kept, the last used last
const drawn = new Map<string, Set<string>>(); // by key, the frames sent already
let busy = false;

function next(): void {
  const j = jobs.shift();
  busy = !!j;
  if (!j) return;
  const { name } = j.job.look;
  known.splice(0, known.length, ...known.filter((n) => n !== name), name);
  while (known.length > 3) MODELS[known.shift()!]?.forget();
  drawn.get(j.job.key)?.add(`${j.kind}${j.frame}`);
  const pic = battlePicture(j.job.look, j.kind, j.frame);
  (self as unknown as Worker).postMessage({ key: j.job.key, kind: j.kind, frame: j.frame, pic }, [pic.data.buffer]);
  setTimeout(next, 0);
}

self.onmessage = (e: MessageEvent<Job>) => {
  const order = [0, 6, 3, 9, 1, 2, 4, 5, 7, 8, 10, 11].filter((f) => f < FRAMES.idle);
  const { key, ahead, anew } = e.data;
  if (anew || !drawn.has(key)) drawn.set(key, new Set());
  const has = drawn.get(key)!;
  for (let i = jobs.length - 1; i >= 0; i--) if (jobs[i].job.key === key) jobs.splice(i, 1);
  const add = (kind: 'idle' | 'attack', frame: number, rank: number): void => { if (!has.has(`${kind}${frame}`)) jobs.push({ job: e.data, kind, frame, rank }); };
  (ahead ? order.slice(0, 2) : order).forEach((frame, n) => add('idle', frame, n));
  // (every other one of the attack first, too)
  if (!ahead) for (let frame = 0; frame < FRAMES.attack; frame++) add('attack', frame, 4.5 + (frame % 2) * 20 + frame / 100);
  jobs.sort((a, b) => b.job.battle - a.job.battle || a.rank - b.rank);
  if (!busy) next();
};
