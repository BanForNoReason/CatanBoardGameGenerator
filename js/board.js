// Board rules, generation and odds. No DOM here, so it can be tested in Node.

export const RESOURCES = ["wood", "brick", "wheat", "sheep", "ore"];
export const PIPS = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1 };
export const ROOT3 = Math.sqrt(3);

const fill = (counts) => Object.entries(counts).flatMap(([k, n]) => Array(n).fill(k));

// Rows are [first q, last q], one per r. Ports are [q, r, side, type].
// Sides run clockwise from the right: 0 E, 1 SE, 2 SW, 3 W, 4 NW, 5 NE.
export const LAYOUTS = {
  standard: {
    firstRow: -2,
    rows: [[0, 2], [-1, 2], [-2, 2], [-2, 1], [-2, 0]],
    tiles: fill({ wood: 4, brick: 3, wheat: 4, sheep: 4, ore: 3, desert: 1 }),
    numbers: [2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12],
    ports: [
      [1, -2, 4, "any"], [2, -2, 5, "any"], [2, -1, 0, "brick"],
      [1, 1, 0, "wood"], [0, 2, 1, "any"], [-1, 2, 2, "wheat"],
      [-2, 1, 2, "ore"], [-2, 0, 3, "any"], [-1, -1, 4, "sheep"],
    ],
  },
  // Read from a photo of the assembled 5 to 6 player frame, turned a sixth of a
  // turn so the long side runs down a phone screen.
  expanded: {
    firstRow: 0,
    rows: [[-2, 0], [-3, 0], [-4, 0], [-5, 0], [-5, -1], [-5, -2], [-5, -3]],
    tiles: fill({ wood: 6, brick: 5, wheat: 6, sheep: 6, ore: 5, desert: 2 }),
    numbers: [2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6, 8, 8, 8, 9, 9, 9, 10, 10, 10, 11, 11, 11, 12, 12],
    ports: [
      [0, 0, 5, "any"], [0, 1, 0, "wheat"], [0, 3, 5, "any"], [-1, 4, 0, "ore"],
      [-3, 6, 1, "any"], [-4, 6, 2, "sheep"], [-5, 5, 2, "any"], [-5, 3, 3, "any"],
      [-4, 2, 4, "brick"], [-2, 0, 3, "sheep"], [-1, 0, 4, "wood"],
    ],
  },
};

export const center = (q, r) => ({ x: ROOT3 * (q + r / 2), y: 1.5 * r });

const corner = (c, i) => {
  const a = ((60 * i - 30) * Math.PI) / 180;
  return { x: c.x + Math.cos(a), y: c.y + Math.sin(a) };
};
const pointKey = (p) => `${Math.round(p.x * 100)},${Math.round(p.y * 100)}`;

/** Fixed shape of a board: hexes, neighbours, corners, coast and port edges. */
export function buildGeometry(mode) {
  const layout = LAYOUTS[mode];
  const hexes = layout.rows.flatMap(([a, b], i) =>
    Array.from({ length: b - a + 1 }, (_, k) => ({ q: a + k, r: layout.firstRow + i })));

  const raw = hexes.map((h) => center(h.q, h.r));
  const mid = (axis) => (Math.min(...raw.map((p) => p[axis])) + Math.max(...raw.map((p) => p[axis]))) / 2;
  const [mx, my] = [mid("x"), mid("y")];
  hexes.forEach((h, i) => { h.x = raw[i].x - mx; h.y = raw[i].y - my; });

  const index = new Map(hexes.map((h, i) => [`${h.q},${h.r}`, i]));
  // Same order as the sides above.
  const steps = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
  const across = hexes.map((h) => steps.map(([dq, dr]) => index.get(`${h.q + dq},${h.r + dr}`)));
  const neighbors = across.map((list) => list.filter((i) => i !== undefined));

  const corners = [];
  const cornerIndex = new Map();
  hexes.forEach((h, i) => {
    h.corners = Array.from({ length: 6 }, (_, k) => {
      const p = corner(h, k);
      const key = pointKey(p);
      if (!cornerIndex.has(key)) {
        cornerIndex.set(key, corners.length);
        corners.push({ x: p.x, y: p.y, hexes: [], next: new Set(), port: -1 });
      }
      const id = cornerIndex.get(key);
      corners[id].hexes.push(i);
      return id;
    });
    h.corners.forEach((id, k) => {
      const other = h.corners[(k + 1) % 6];
      corners[id].next.add(other);
      corners[other].next.add(id);
    });
  });

  const after = new Map();
  hexes.forEach((h, i) => across[i].forEach((n, side) => {
    if (n === undefined) after.set(h.corners[side], h.corners[(side + 1) % 6]);
  }));
  const coast = [];
  let at = after.keys().next().value;
  do { coast.push(at); at = after.get(at); } while (at !== coast[0]);

  const ports = layout.ports.map(([q, r, side], i) => {
    const hex = hexes[index.get(`${q},${r}`)];
    const ends = [hex.corners[side], hex.corners[(side + 1) % 6]];
    ends.forEach((id) => { corners[id].port = i; });
    const angle = (60 * side * Math.PI) / 180;
    return { hex: index.get(`${q},${r}`), side, ends, angle,
      x: hex.x + 1.72 * Math.cos(angle), y: hex.y + 1.72 * Math.sin(angle) };
  });

  return { mode, hexes, neighbors, across, corners, coast, ports };
}

export function shuffle(list, random = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Backtracking, because random retries almost never satisfy "no matching
// neighbours" on the 30 tile board.
function placeResources(geo, tiles, apart) {
  const left = {};
  tiles.forEach((t) => { left[t] = (left[t] || 0) + 1; });
  const placed = Array(tiles.length).fill(null);
  const place = (i) => {
    if (i === tiles.length) return true;
    for (const type of shuffle(Object.keys(left).filter((t) => left[t]).flatMap((t) => Array(left[t]).fill(t)))
      .filter((t, k, all) => all.indexOf(t) === k)) {
      const blocked = type === "desert" ? apart.desert : apart.resource;
      if (blocked && geo.neighbors[i].some((n) => n < i && placed[n] === type)) continue;
      placed[i] = type;
      left[type]--;
      if (place(i + 1)) return true;
      placed[i] = null;
      left[type]++;
    }
    return false;
  };
  return place(0) ? placed : null;
}

const isHot = (n) => n === 6 || n === 8;

function placeNumbers(geo, resources, numbers, options) {
  for (let attempt = 0; attempt < 100000; attempt++) {
    const bag = shuffle(numbers);
    const out = resources.map((r) => (r === "desert" ? null : bag.pop()));
    const clash = out.some((n, i) => n !== null && geo.neighbors[i].some((j) => j < i && (
      (options.hotApart && isHot(n) && isHot(out[j])) || (options.numbersApart && n === out[j]))));
    if (!clash) return out;
  }
  return null;
}

/** options: hotApart, numbersApart, resourcesApart, desertsApart, shufflePorts */
export function generate(geo, options = {}) {
  const layout = LAYOUTS[geo.mode];
  for (let attempt = 0; attempt < 20; attempt++) {
    const resources = placeResources(geo, layout.tiles,
      { resource: options.resourcesApart, desert: options.desertsApart });
    const numbers = resources && placeNumbers(geo, resources, layout.numbers, options);
    if (!numbers) continue;
    const ports = layout.ports.map((p) => p[3]);
    return {
      mode: geo.mode,
      tiles: resources.map((resource, i) => ({ resource, number: numbers[i] })),
      ports: options.shufflePorts ? shuffle(ports) : ports,
    };
  }
  return null;
}

const rollShare = (numbers) => [...new Set(numbers)].reduce((sum, n) => sum + PIPS[n], 0) / 36;

/** What one settlement on this corner would earn. */
export function cornerStats(geo, board, id) {
  const c = geo.corners[id];
  const tiles = c.hexes.map((i) => board.tiles[i]).filter((t) => t.number)
    .sort((a, b) => PIPS[b.number] - PIPS[a.number]);
  const pips = tiles.reduce((sum, t) => sum + PIPS[t.number], 0);
  const kinds = new Set(tiles.map((t) => t.resource)).size;
  const port = c.port < 0 ? null : board.ports[c.port];
  return { id, tiles, pips, kinds, port,
    chance: rollShare(tiles.map((t) => t.number)),
    perRoll: pips / 36,
    score: pips + kinds + (port ? 1 : 0) };
}

export const rankCorners = (geo, board) =>
  geo.corners.map((_, id) => cornerStats(geo, board, id))
    .sort((a, b) => b.score - a.score || b.pips - a.pips || b.chance - a.chance || a.id - b.id);

/** Top corners that can all be settled at once (no two next to each other). */
export function bestSpots(geo, ranked, count = 6) {
  const picked = [];
  for (const spot of ranked) {
    if (picked.length === count) break;
    if (!picked.some((p) => geo.corners[p.id].next.has(spot.id))) picked.push(spot);
  }
  return picked;
}

/** Per resource: its numbers, total pips and how often any of its tiles is rolled. */
export function resourceStats(board) {
  const live = board.tiles.filter((t) => t.number);
  return RESOURCES.map((resource) => {
    const numbers = live.filter((t) => t.resource === resource).map((t) => t.number).sort((a, b) => a - b);
    const pips = numbers.reduce((s, n) => s + PIPS[n], 0);
    return { resource, numbers, pips, chance: rollShare(numbers) };
  }).sort((a, b) => b.pips - a.pips);
}
