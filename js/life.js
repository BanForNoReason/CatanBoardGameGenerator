// Movement shared by the 2D and 3D boards. Time is in seconds.

const smooth = (v) => { const x = Math.min(1, Math.max(0, v)); return x * x * (3 - 2 * x); };

/** Wind strength at a spot. Gusts roll across the board from left to right. */
export const wind = (x, y, t) =>
  0.3 + 0.55 * Math.sin(x * 0.9 + y * 0.35 - t * 1.5) + 0.22 * Math.sin(x * 2.3 - y - t * 2.9);

/** Sheep wander a few steps, graze, look up, then wander back. */
export function sheepPose(i, t) {
  const length = 15 + (i % 5) * 2.3;
  const u = ((t + i * 5.7) % length) / length;
  const graze = (from, to) => {
    const v = (u - from) / (to - from);
    if (v < 0 || v > 1) return 0;
    const lookUp = smooth((v - 0.5) / 0.05) * smooth((0.68 - v) / 0.05);
    return Math.min(smooth(v / 0.12), smooth((1 - v) / 0.12)) * (1 - lookUp) * (0.9 + 0.1 * Math.sin(t * 8 + i));
  };
  const out = u < 0.5;
  const walking = u < 0.16 || (out ? false : u < 0.66);
  return {
    away: out ? smooth(u / 0.16) : 1 - smooth((u - 0.5) / 0.16),
    turn: out ? smooth(u / 0.04) : 1 - smooth((u - 0.5) / 0.04),
    head: Math.max(graze(0.16, 0.5), graze(0.66, 1)),
    step: walking ? Math.abs(Math.sin(t * 9 + i)) : 0,
  };
}

/** A repeatable random number for a seed, so scenery is stable between frames. */
export const noise = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
