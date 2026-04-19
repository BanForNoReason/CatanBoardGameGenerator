"use strict";

/*  Config  */
const TILE_RADIUS = 52;
const NUMBER_FONT_FAMILY =
  "system-ui, -apple-system, Segoe UI, Roboto, sans-serif";

// Measured from normalBackground.png (1800×1581):
//   inner transparent opening = 73.5% of image width, 77.7% of image height.
// Background is drawn scaled so its inner opening aligns with the tile layout.
const BG_INNER_RATIO_X = 0.735;   // horizontal inner-opening fraction
const BG_INNER_RATIO_Y = 0.777;   // vertical   inner-opening fraction

const IMG_SRC = {
  wood:             "images/wood.webp",
  brick:            "images/brick.webp",
  wheat:            "images/wheat.webp",
  sheep:            "images/sheep.webp",
  ore:              "images/ore.webp",
  desert:           "images/desert.webp",
  normalBackground: "images/normalBackground.png",
};

// Board configurations
const BOARD_CONFIG = {
  standard: {
    resources: [
      "wood","wood","wood","wood",
      "brick","brick","brick",
      "sheep","sheep","sheep","sheep",
      "wheat","wheat","wheat","wheat",
      "ore","ore","ore",
      "desert",
    ],
    chits: [2,3,3,4,4,5,5,6,6,8,8,9,9,10,10,11,11,12],
  },
  expanded: {
    resources: [
      ...Array(6).fill("wood"),
      ...Array(5).fill("brick"),
      ...Array(6).fill("sheep"),
      ...Array(6).fill("wheat"),
      ...Array(5).fill("ore"),
      ...Array(2).fill("desert"),
    ],
    chits: [
      2,2,3,3,3,4,4,4,5,5,5,6,6,6,
      8,8,8,9,9,9,10,10,10,11,11,11,12,12,
    ],
  },
};

/*  DOM  */
const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const elements = {
  selectBoard:      document.getElementById("boardType"),
  btnRegen:         document.getElementById("regen"),
  chk68:            document.getElementById("block68"),
  chkSame:          document.getElementById("blockSame"),
  chkResource:      document.getElementById("blockResource"),
  chkDesert:        document.getElementById("blockDesert"),
  blockDesertLabel: document.getElementById("blockDesertLabel"),
};

/*  Math / Utils  */
const SQ3 = Math.sqrt(3);
const DIRS = [
  [1,  0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1,  1],
  [0,  1],
];

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const key = (q, r) => `${q},${r}`;
const axialNeighbors = (q, r) =>
  DIRS.map(([dq, dr]) => ({ q: q + dq, r: r + dr }));

function axialDisk(radius) {
  const out = [];
  for (let q = -radius; q <= radius; q++) {
    const rmin = Math.max(-radius, -q - radius);
    const rmax = Math.min(radius, -q + radius);
    for (let r = rmin; r <= rmax; r++) out.push({ q, r });
  }
  return out;
}

function axialCatan56() {
  // 5-6 player board: elongated hexagon 4-5-6-6-5-4 = 30 tiles
  return [
    {q:2,r:-2},{q:3,r:-2},{q:4,r:-2},{q:5,r:-2},
    {q:1,r:-1},{q:2,r:-1},{q:3,r:-1},{q:4,r:-1},{q:5,r:-1},
    {q:0,r:0 },{q:1,r:0 },{q:2,r:0 },{q:3,r:0 },{q:4,r:0 },{q:5,r:0 },
    {q:-1,r:1},{q:0,r:1 },{q:1,r:1 },{q:2,r:1 },{q:3,r:1 },{q:4,r:1 },
    {q:-1,r:2},{q:0,r:2 },{q:1,r:2 },{q:2,r:2 },{q:3,r:2 },
    {q:-1,r:3},{q:0,r:3 },{q:1,r:3 },{q:2,r:3 },
  ];
}

const axialToPixel = (q, r, S) => ({
  x: S * SQ3 * (q + r / 2),
  y: S * 1.5 * r,
});

/*  Canvas Utilities  */
function resizeCanvasToDisplaySize(canvas, cssW, cssH) {
  const dpr = window.devicePixelRatio || 1;
  canvas.style.width  = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
  canvas.width  = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function hexPath(ctx, cx, cy, S) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const ang = ((60 * i - 30) * Math.PI) / 180;
    const x = cx + S * Math.cos(ang);
    const y = cy + S * Math.sin(ang);
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawHexImage(ctx, img, cx, cy, S) {
  ctx.save();
  hexPath(ctx, cx, cy, S * 0.98);
  ctx.clip();
  const size = 2 * S;
  ctx.drawImage(img, cx - size / 2, cy - size / 2, size, size);
  ctx.restore();

  ctx.lineWidth   = 3;
  ctx.strokeStyle = "#2c2416";
  hexPath(ctx, cx, cy, S);
  ctx.stroke();
}

function drawToken(ctx, num, cx, cy, S) {
  if (num == null) return;

  const r   = S * 0.42;
  const hot = num === 6 || num === 8;

  ctx.fillStyle   = "#fff";
  ctx.strokeStyle = "#222";
  ctx.lineWidth   = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle    = hot ? "#c0392b" : "#222";
  ctx.font         = `${Math.round(S * 0.7)}px ${NUMBER_FONT_FAMILY}`;
  ctx.textAlign    = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(num), cx, cy);

  const pips = { 2:1,3:2,4:3,5:4,6:5,8:5,9:4,10:3,11:2,12:1 }[num];
  if (pips) {
    ctx.fillStyle = hot ? "#c0392b" : "#666";
    const y       = cy + r * 0.78;
    const spacing = S * 0.09;
    const startX  = cx - (spacing * (pips - 1)) / 2;
    const pr      = S * 0.038;
    for (let i = 0; i < pips; i++) {
      ctx.beginPath();
      ctx.arc(startX + i * spacing, y, pr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/*  Data Generation  */
function buildNeighborsIndex(axials) {
  const idxByKey = new Map(axials.map((t, i) => [key(t.q, t.r), i]));
  return axials.map((t) =>
    axialNeighbors(t.q, t.r)
      .map((n) => idxByKey.get(key(n.q, n.r)))
      .filter((i) => i !== undefined)
  );
}

// ── Backtracking resource assignment ─────────────────────────────────────────
// Returns an array of resource strings (one per tile in neighborsIdx order),
// or null when no valid assignment exists.
//
// Why backtracking?  Pure random restarts need up to 10⁶ tries on the 5-6
// player board with blockResource enabled because valid arrangements are rare.
// Backtracking prunes incompatible branches immediately – typically resolves in
// under 1 ms with any constraint combination.
function assignResourcesBacktrack(neighborsIdx, resources, blockResource, blockDesert) {
  const n      = resources.length;
  const assign = new Array(n).fill(null);

  const counts = {};
  for (const r of resources) counts[r] = (counts[r] || 0) + 1;
  const types = Object.keys(counts);

  function bt(pos) {
    if (pos === n) return true;

    // Collect resources already placed at lower-index neighbours of this tile
    const usedByNeighbours = new Set(
      neighborsIdx[pos]
        .filter((j) => j < pos)
        .map((j) => assign[j])
        .filter(Boolean)
    );

    // Shuffle so we get a different random valid layout each time
    const available = shuffle(types.filter((r) => counts[r] > 0));

    for (const r of available) {
      if (blockResource && r !== "desert" && usedByNeighbours.has(r)) continue;
      if (blockDesert && r === "desert") {
        if (
          neighborsIdx[pos]
            .filter((j) => j < pos)
            .some((j) => assign[j] === "desert")
        ) continue;
      }

      assign[pos] = r;
      counts[r]--;
      if (bt(pos + 1)) return true;
      assign[pos] = null;
      counts[r]++;
    }
    return false;
  }

  return bt(0) ? assign : null;
}

function isValid(tiles, neighborsIdx, opts) {
  for (let i = 0; i < tiles.length; i++) {
    const tile      = tiles[i];
    const neighbors = neighborsIdx[i].map((j) => tiles[j]);

    if (opts.block68 && (tile.chit === 6 || tile.chit === 8)) {
      if (neighbors.some((n) => n.chit === 6 || n.chit === 8)) return false;
    }
    if (opts.blockSame && tile.chit != null) {
      if (neighbors.some((n) => n.chit === tile.chit)) return false;
    }
    if (opts.blockResource && tile.resource !== "desert") {
      if (neighbors.some((n) => n.resource === tile.resource)) return false;
    }
    if (opts.blockDesert && tile.resource === "desert") {
      if (neighbors.some((n) => n.resource === "desert")) return false;
    }
  }
  return true;
}

function generateTiles(neighborsIdx, mode, options) {
  const config = BOARD_CONFIG[mode];

  // ── Phase 1: resource assignment ─────────────────────────────────────────
  // Use backtracking when any resource-level constraint is active; it is orders
  // of magnitude faster than random restarts on the larger board.
  let resourceAssign = null;

  if (options.blockResource || options.blockDesert) {
    resourceAssign = assignResourcesBacktrack(
      neighborsIdx, config.resources, options.blockResource, options.blockDesert
    );
    if (!resourceAssign && options.blockResource) {
      console.warn(
        "Resource constraint unsatisfiable; retrying without blockResource."
      );
      resourceAssign = assignResourcesBacktrack(
        neighborsIdx, config.resources, false, options.blockDesert
      );
    }
  }

  if (!resourceAssign) {
    // No resource constraints → just shuffle
    resourceAssign = shuffle(config.resources);
  }

  // ── Phase 2: chit assignment ──────────────────────────────────────────────
  // With resources already fixed, random chit shuffles converge quickly even
  // with block68 + blockSame enabled.
  const chitOpts = {
    block68: options.block68, blockSame: options.blockSame,
    blockResource: false, blockDesert: false,
  };
  const maxChitTries = 100_000;

  for (let t = 0; t < maxChitTries; t++) {
    const ch    = shuffle(config.chits);
    const tiles = [];
    let k = 0;
    for (const r of resourceAssign) {
      tiles.push({ resource: r, chit: r === "desert" ? null : ch[k++] });
    }
    if (isValid(tiles, neighborsIdx, chitOpts)) return tiles;
  }

  throw new Error("No valid layout found. Try disabling some constraints.");
}

/*  Layout / Render  */
function computeLayout(axials, S) {
  const pts  = axials.map((t) => axialToPixel(t.q, t.r, S));
  const xs   = pts.map((p) => p.x);
  const ys   = pts.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const width  = maxX - minX;
  const height = maxY - minY;
  const centers = pts.map((p) => ({
    x: p.x - (minX + width / 2),
    y: p.y - (minY + height / 2),
  }));
  return { centers, width, height };
}

function fitBoardSize(container, boardW, boardH, padding = 24) {
  const cssW        = container.clientWidth - padding * 2;
  const aspectRatio = boardH / boardW;
  const cssH        = cssW * aspectRatio;
  const scale       = cssW / boardW;
  return { cssW: Math.max(320, cssW), cssH, scale };
}

function renderBoard(state) {
  const wrap = document.querySelector(".wrap");

  let boardWidth, boardHeight, bgDrawW, bgDrawH;

  if (state.mode === "standard" && state.images.normalBackground) {
    const bg = state.images.normalBackground;
    const bgAspect = bg.naturalWidth / bg.naturalHeight; // 1800/1581 ≈ 1.138

    // Actual outer vertex extent of a pointy-top hex layout:
    //   horizontal: tile centre-span + TILE_RADIUS × √3   (not × 2 — that was wrong)
    //   vertical:   tile centre-span + TILE_RADIUS × 2    (top vertex is exactly S above centre)
    const tileActualW = state.base.width  + TILE_RADIUS * SQ3;
    const tileActualH = state.base.height + TILE_RADIUS * 2;

    // Scale the background so its measured inner opening (73.5% wide) aligns
    // with the real tile vertex extent.  A small over-factor (0.97) lets the
    // tile edges just kiss the frame boundary with no visible gap.
    bgDrawW = (tileActualW / BG_INNER_RATIO_X) * 0.97;
    bgDrawH = bgDrawW / bgAspect;   // maintain the image's natural aspect ratio

    // Canvas = full background (tiles + surrounding ocean frame all visible)
    boardWidth  = bgDrawW;
    boardHeight = bgDrawH;
  } else {
    // Expanded board: plain canvas with an ocean gradient
    boardWidth  = state.base.width  + TILE_RADIUS * 4;
    boardHeight = state.base.height + TILE_RADIUS * 4;
    bgDrawW = bgDrawH = 0;
  }

  const isMobile = window.innerWidth <= 768;
  const padding  = isMobile ? 16 : 24;

  const { cssW, cssH, scale } = fitBoardSize(wrap, boardWidth, boardHeight, padding);
  const finalW = isMobile ? boardWidth  * scale : cssW;
  const finalH = isMobile ? boardHeight * scale : cssH;

  resizeCanvasToDisplaySize(canvas, finalW, finalH);

  ctx.save();
  ctx.translate(finalW / 2, finalH / 2);

  const S = TILE_RADIUS * scale;

  // ── Background ────────────────────────────────────────────────────────────
  if (state.mode === "standard" && state.images.normalBackground) {
    const bg = state.images.normalBackground;
    ctx.drawImage(bg, -(bgDrawW * scale) / 2, -(bgDrawH * scale) / 2,
                  bgDrawW * scale, bgDrawH * scale);
  } else {
    // Ocean colour gradient for expanded board
    const grad = ctx.createRadialGradient(
      0, 0, 0, 0, 0, Math.max(finalW, finalH) * 0.7
    );
    grad.addColorStop(0, "#2e8bbf");
    grad.addColorStop(1, "#1a5a8a");
    ctx.fillStyle = grad;
    ctx.fillRect(-finalW / 2, -finalH / 2, finalW, finalH);
  }

  // ── Land tiles ────────────────────────────────────────────────────────────
  for (let i = 0; i < state.tiles.length; i++) {
    const { x, y } = state.centers[i];
    const t        = state.tiles[i];
    drawHexImage(ctx, state.images[t.resource], x * scale, y * scale, S);
    if (t.resource !== "desert") {
      drawToken(ctx, t.chit, x * scale, y * scale, S);
    }
  }

  ctx.restore();
}

/*  Controller  */
const state = {
  mode:         "standard",
  axials:       null,
  neighborsIdx: null,
  base:         null,
  centers:      null,
  images:       null,
  tiles:        null,
};

function getOptions() {
  return {
    block68:       elements.chk68?.checked      || false,
    blockSame:     elements.chkSame?.checked     || false,
    blockResource: elements.chkResource?.checked || false,
    blockDesert:   elements.chkDesert?.checked   || false,
  };
}

function toggleDesertOption() {
  const mode = elements.selectBoard?.value || "standard";
  if (mode === "expanded") {
    elements.blockDesertLabel.style.display = "";
  } else {
    elements.blockDesertLabel.style.display = "none";
    elements.chkDesert.checked = false;
  }
}

async function regenerate() {
  const mode = elements.selectBoard?.value === "expanded" ? "expanded" : "standard";
  if (mode !== state.mode) setBoardMode(mode);

  const options = getOptions();
  state.tiles   = generateTiles(state.neighborsIdx, state.mode, options);
  renderBoard(state);
}

function setBoardMode(mode) {
  state.mode         = mode;
  state.axials       = mode === "expanded" ? axialCatan56() : axialDisk(2);
  state.neighborsIdx = buildNeighborsIndex(state.axials);
  state.base         = computeLayout(state.axials, TILE_RADIUS);
  state.centers      = state.base.centers;
  toggleDesertOption();
}

/* Image Loader */
async function loadImages(map) {
  const entries  = Object.entries(map);
  const promises = entries.map(
    ([k, src]) =>
      new Promise((resolve) => {
        const img   = new Image();
        img.onload  = () => resolve([k, img]);
        img.onerror = () => resolve([k, null]); // non-fatal
        img.src     = src;
      })
  );
  const results = await Promise.all(promises);
  return Object.fromEntries(results);
}

/*  Initialization  */
(async function init() {
  state.images = await loadImages(IMG_SRC);
  setBoardMode("standard");
  await regenerate();

  elements.btnRegen.addEventListener("click", regenerate);
  elements.selectBoard.addEventListener("change", () => {
    toggleDesertOption();
    regenerate();
  });
  window.addEventListener("resize", () => renderBoard(state));

  document.querySelectorAll(".navbar a[href='#']").forEach((a) => {
    a.addEventListener("click", (e) => e.preventDefault());
  });
})().catch(console.error);
