// The Super Famicom takes' arithmetic (SfcCode.ts), off the game's own thread: a job in, its take's samples out.
import { runTakeJob, type TakeJob } from './SfcCode';

const scope = self as unknown as { onmessage: ((e: MessageEvent<{ id: number; job: TakeJob }>) => void) | null; postMessage: (m: unknown, transfer: Transferable[]) => void };
scope.onmessage = (e) => {
  const { id, job } = e.data;
  try {
    const done = runTakeJob(job);
    scope.postMessage({ id, done }, [done.data.buffer]);
  } catch (err) {
    scope.postMessage({ id, error: String(err) }, []);
  }
};
