// A short way to write a tune in sixteenths (Track.melody), bar by bar:
//   bars(16, '4:6 3:1 4:1 0:8 | r:4 2:4 4:8')
// Bars are split by '|', notes by spaces. A note is a scale degree from the tonic (negative below it, 7 and up the next
// octave), '#' after it for the note a semitone above that degree (only where the scale has a whole step there), and
// ':' and its length in sixteenths (steps); 'r' is a rest. A length left out is the one before it (a quarter at first).
// An empty bar is a bar without the tune. A bar whose lengths do not add up to the bar throws, so a slip is found at once.

// A rest in a written tune: it ends the note before it.
export const REST = -1000;

export function bars(steps: number, text: string): (number | null)[][] {
  let len = 4;
  return text.split('|').map((bar, b) => {
    const out: (number | null)[] = [];
    for (const tok of bar.trim().split(/\s+/).filter(Boolean)) {
      const m = /^(r|-?\d+)(#?)(?::(\d+))?$/.exec(tok);
      if (!m) throw new Error(`tune: bar ${b + 1}: cannot read "${tok}"`);
      if (m[3]) len = Number(m[3]);
      out.push(m[1] === 'r' ? REST : Number(m[1]) + (m[2] ? 0.5 : 0));
      for (let i = 1; i < len; i++) out.push(null);
    }
    if (out.length && out.length !== steps) throw new Error(`tune: bar ${b + 1} "${bar.trim()}" is ${out.length} steps, not ${steps}`);
    return out;
  });
}
