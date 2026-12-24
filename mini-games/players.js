export function shuffle(list, rng = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const taken = (players, name) => players.some((p) => p.toLowerCase() === name.toLowerCase());

// Lists saved by the old version could hold the same name twice.
export function uniqueNames(list) {
  const out = [];
  for (const raw of Array.isArray(list) ? list : []) {
    const name = String(raw ?? "").trim().slice(0, 18);
    if (!name) continue;
    let next = name;
    for (let n = 2; taken(out, next); n++) next = `${name.slice(0, 15)} ${n}`;
    out.push(next);
  }
  return out;
}

// Everyone keeps the same face or house from game to game, with no repeats in the first ten.
export function looks(names, count = 10) {
  const out = [];
  for (const name of names) {
    let look = [...name.toLowerCase()].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % count;
    if (out.length < count) while (out.includes(look)) look = (look + 1) % count;
    out.push(look);
  }
  return out;
}
