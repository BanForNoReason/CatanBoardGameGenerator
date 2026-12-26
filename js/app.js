import { PIPS, buildGeometry, generate, shuffle, LAYOUTS, cornerStats, rankCorners, bestSpots, resourceStats } from "./board.js";
import { COLORS, NAMES, icon } from "./art.js";
import { createView2D } from "./view2d.js";

const $ = (id) => document.getElementById(id);
const each = (selector, fn) => document.querySelectorAll(selector).forEach(fn);
const percent = (x) => `${Math.round(x * 100)}%`;
const RULES = ["hotApart", "numbersApart", "resourcesApart", "desertsApart", "shufflePorts"];
const STORE = "boardgen-v1";
const wide = matchMedia("(min-width: 1000px)");

const geometry = { standard: buildGeometry("standard"), expanded: buildGeometry("expanded") };
const state = {
  mode: "standard", view: "2d", panel: "", tab: "spots", map: "off", tapped: false, bare: false,
  selected: null, resource: null, number: null, // at most one of these is set
  motion: !matchMedia("(prefers-reduced-motion: reduce)").matches,
  rules: { hotApart: true, numbersApart: false, resourcesApart: false, desertsApart: true, shufflePorts: false },
  boards: { standard: null, expanded: null }, previous: { standard: null, expanded: null },
};

/* A saved board is only used if it still fits its layout. */
const fits = (mode, b) => b?.tiles?.length === geometry[mode].hexes.length && b.ports?.length === geometry[mode].ports.length &&
  b.tiles.every((t) => t.resource in COLORS && (t.number === null || t.number in PIPS)) && b.ports.every((p) => p in COLORS);
try {
  const saved = JSON.parse(localStorage.getItem(STORE)) || {};
  if (saved.mode in geometry) state.mode = saved.mode;
  if (saved.view === "3d") state.view = "3d";
  state.tapped = saved.tapped === true;
  if (["off", "best", "heat"].includes(saved.map)) state.map = saved.map;
  if (typeof saved.motion === "boolean") state.motion = saved.motion;
  RULES.forEach((k) => { if (typeof saved.rules?.[k] === "boolean") state.rules[k] = saved.rules[k]; });
  Object.keys(geometry).forEach((m) => { if (fits(m, saved.boards?.[m])) state.boards[m] = saved.boards[m]; });
} catch { /* private mode or old data: start fresh */ }
const save = () => {
  const { mode, view, motion, tapped, map, rules, boards } = state;
  try { localStorage.setItem(STORE, JSON.stringify({ mode, view, motion, tapped, map, rules, boards })); } catch { /* not essential */ }
};

const geo = () => geometry[state.mode];
const board = () => state.boards[state.mode];

/* Views */
const pick = (p) => {
  let best = null, near = 0.62;
  geo().corners.forEach((c, id) => {
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d < near) [near, best] = [d, id];
  });
  select(best);
  if (best !== null && state.panel === "stats") $("panel").scrollTop = 0;
};
const flat = createView2D($("view2d"), pick);
let solid = null;
const view = () => (state.view === "3d" && solid ? solid : flat);

async function showView() {
  let failed = false;
  each("[data-view]", (b) => b.setAttribute("aria-pressed", b.dataset.view === state.view));
  if (state.view === "3d" && !solid) {
    $("app").classList.add("loading");
    try {
      const [{ createView3D }] = await Promise.all([import("./view3d.js"), document.fonts.load("800 40px Gabarito", "3:1")]);
      solid ??= createView3D($("view3d"), $("stage"), pick);
    } catch (error) {
      console.error(error);
      state.view = "2d";
      each("[data-view]", (b) => b.setAttribute("aria-pressed", b.dataset.view === state.view));
      failed = true;
    }
    $("app").classList.remove("loading");
  }
  const three = state.view === "3d";
  flat.show(!three);
  solid?.show(three);
  solid?.setMotion(state.motion);
  $("app").classList.toggle("is3d", three);
  drawBoard(false);
  if (failed) say("3D could not start on this device, so here is the 2D board."); // after drawing, which hides the card
}

let ranked = [], spots = [];
function drawBoard(animate) {
  ranked = rankCorners(geo(), board());
  spots = bestSpots(geo(), ranked);
  view().setBoard(geo(), board(), animate);
  drawMarks();
}

function litTiles() {
  if (state.selected !== null) return new Set(geo().corners[state.selected].hexes);
  const wanted = state.resource ? (t) => t.resource === state.resource : state.number ? (t) => t.number === state.number : null;
  return wanted && new Set(board().tiles.flatMap((t, i) => (wanted(t) ? [i] : [])));
}

function drawMarks() {
  // Best spots stay off the board unless someone turns them on, and only show with Stats open
  const map = state.panel === "stats" && state.tab === "spots" && !state.bare ? state.map : "off";
  const top = ranked[0].score;
  view().setOverlay({
    spots: map === "best" ? spots.map((s) => s.id) : [],
    dots: map === "best",
    heat: map === "heat" ? ranked.map((s) => ({ id: s.id, t: Math.max(0, s.score / top) ** 1.4 })) : null,
    house: state.selected, lit: litTiles(),
  });
  $("undo").hidden = !state.previous[state.mode] || state.bare || (state.panel !== "" && !wide.matches);
  $("hint").hidden = state.tapped || state.bare || (state.panel !== "" && !wide.matches);
  drawStats();
  drawCard();
}

/* Stats */
const isHot = (n) => n === 6 || n === 8;
const chips = (tiles) => tiles.map((t) => `<span class="chip" style="--c:${COLORS[t.resource]}">${icon(t.resource, 20)}<span class="sr">${NAMES[t.resource]}</span><b class="${isHot(t.number) ? "hot" : ""}">${t.number}</b></span>`).join("") || "Desert only";
const portName = (type) => (type === "any" ? "3:1 port" : `${NAMES[type]} port`);
const HOUSE = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M3 21V10l9-8 9 8v11z" fill="currentColor"/></svg>`;
const detail = (s) => `About <b>${(s.perRoll * 10).toFixed(1)} cards</b> every 10 rolls, from ${s.kinds} different resource${s.kinds === 1 ? "" : "s"}${s.port ? ` and a ${portName(s.port)}` : ""}.`;
const showLabel = (on) => `<span class="show">${on ? "Showing" : "Show"}</span>`;

function spotRow(s, rank) {
  const on = s.id === state.selected;
  return `<li><button type="button" data-id="${s.id}" aria-pressed="${on}"><span class="rank">${rank || HOUSE}</span>
    <span class="chips">${chips(s.tiles)}${s.port ? `<span class="port">${portName(s.port)}</span>` : ""}</span>
    <span class="score"><b>${s.score}</b><small>score</small></span>
    <span class="pays">${rank ? "" : "Your corner. "}Pays on <b>${percent(s.chance)}</b> of rolls</span>${showLabel(on)}
    ${on ? `<span class="more">${detail(s)}</span>` : ""}</button></li>`;
}

function drawStats() {
  const active = document.activeElement?.closest?.("#stats [data-id], #stats [data-resource], #stats [data-number]")?.dataset;
  each("[data-tab]", (b) => b.setAttribute("aria-selected", b.dataset.tab === state.tab));
  each("[data-page]", (p) => { p.hidden = p.dataset.page !== state.tab; });
  each("[data-map]", (b) => b.setAttribute("aria-pressed", b.dataset.map === state.map));
  $("scale").hidden = state.map !== "heat";
  $("scoreHelp").hidden = state.map === "off" && state.selected === null;
  $("spotsHelp").textContent = {
    off: "Best spots are hidden. Tap any corner on the board to check it yourself, or turn on Best 6.",
    best: "Tap a row, or any white dot on the board.",
    heat: "Tap a row, or any circle on the board.",
  }[state.map];

  const listed = state.map === "off" ? [] : spots;
  const own = state.selected !== null && !listed.some((s) => s.id === state.selected);
  $("spots").innerHTML = (own ? spotRow(cornerStats(geo(), board(), state.selected)) : "") + listed.map((s, i) => spotRow(s, i + 1)).join("");

  const rows = resourceStats(board()).sort((a, b) => b.chance - a.chance || b.pips - a.pips);
  $("supplySummary").innerHTML = `<b>${NAMES[rows[0].resource]}</b> comes up the most on this board. <b>${NAMES[rows[4].resource]}</b> is the hardest to get.`;
  $("supply").innerHTML = rows.map((r) => {
    const on = r.resource === state.resource;
    return `<button type="button" data-resource="${r.resource}" aria-pressed="${on}">${icon(r.resource, 34)}
    <span class="name">${NAMES[r.resource]}</span><span class="score"><b>${percent(r.chance)}</b></span>
    <span class="meter"><i style="width:${r.chance * 100}%"></i></span>
    <span class="tokens">${r.numbers.map((n) => `<b class="${isHot(n) ? "hot" : ""}">${n}</b>`).join("")}</span>${showLabel(on)}</button>`;
  }).join("");

  $("dice").innerHTML = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => {
    const ways = PIPS[n] || 6;
    return `<button type="button" data-number="${n}" class="${isHot(n) ? "hot" : n === 7 ? "seven" : ""}" aria-pressed="${n === state.number}" aria-label="${n}, ${percent(ways / 36)} of rolls"><small>${percent(ways / 36)}</small><i style="height:${ways * 13}px"></i><b>${n}</b></button>`;
  }).join("");
  const n = state.number, paid = n ? board().tiles.filter((t) => t.number === n) : [];
  const pays = [...new Set(paid.map((t) => t.resource))].map((r) => `${paid.filter((t) => t.resource === r).length} ${NAMES[r].toLowerCase()}`).join(", ");
  $("diceInfo").innerHTML = !n ? "Tap a number to light up its tiles."
    : n === 7 ? "<b>7</b> pays nobody. It moves the robber, and it is the most common roll."
      : `<b>${n}</b> comes up ${PIPS[n]} time${PIPS[n] === 1 ? "" : "s"} in 36 rolls on average. Tiles it pays: ${pays}.`;

  if (active) { // keep keyboard focus after redrawing
    const [k, v] = Object.entries(active)[0];
    document.querySelector(`#stats [data-${k}="${v}"]`)?.focus({ preventScroll: true });
  }
}

function drawCard() {
  const card = $("card");
  card.hidden = state.selected === null || state.panel === "stats" || (state.panel !== "" && !wide.matches);
  if (card.hidden) return;
  const s = cornerStats(geo(), board(), state.selected);
  card.innerHTML = `<div class="chips">${chips(s.tiles)}${s.port ? `<span class="port">${portName(s.port)}</span>` : ""}</div>
    <p>Pays on <b>${percent(s.chance)}</b> of rolls. ${detail(s)}</p><p>Score <b>${s.score}</b>. The best corner here scores ${ranked[0].score}.</p>
    <button type="button" class="close" aria-label="Close">×</button>`;
}
let quiet;
function say(text) {
  const card = $("card");
  card.textContent = text;
  card.hidden = false;
  clearTimeout(quiet);
  quiet = setTimeout(drawCard, 4000);
}

/* Actions */
/** Highlight one thing at a time: a corner, a resource or a number. The same tap again clears it. */
function focusOn(kind, value) {
  const next = state[kind] === value ? null : value;
  state.selected = state.resource = state.number = null;
  if (kind) state[kind] = next;
  drawMarks();
}
function select(id) {
  focusOn(id === null ? "" : "selected", id);
  if (id === null) return;
  if (state.tab !== "spots") setTab("spots");
  if (!state.tapped) { state.tapped = true; $("hint").hidden = true; save(); }
}
function setTab(tab) {
  state.tab = tab;
  if (tab !== "spots") state.selected = null;
  if (tab !== "resources") state.resource = null;
  if (tab !== "dice") state.number = null;
  drawMarks();
}

function deal() {
  const next = generate(geo(), state.rules);
  if (!next) return say("No board fits all those rules. Turn one off and try again.");
  state.previous[state.mode] = board();
  state.boards[state.mode] = next;
  state.selected = state.resource = state.number = null;
  drawBoard(true);
  save();
}

function setMode(mode) {
  state.mode = mode;
  state.selected = state.resource = state.number = null;
  each("[data-mode]", (b) => b.setAttribute("aria-pressed", b.dataset.mode === mode));
  $("desertRow").hidden = mode !== "expanded";
  const fresh = !board();
  state.boards[mode] ??= generate(geo(), state.rules);
  drawBoard(fresh);
  save();
}

function setPanel(name) {
  state.panel = name;
  $("panel").dataset.open = name;
  $("panel").scrollTop = 0;
  each("[data-panel]", (b) => b.setAttribute("aria-expanded", b.dataset.panel === name));
  drawMarks();
}

$("generate").addEventListener("click", deal);
$("undo").addEventListener("click", () => {
  const { previous, boards, mode } = state;
  [previous[mode], boards[mode]] = [boards[mode], previous[mode]];
  state.selected = state.resource = state.number = null;
  drawBoard(true);
  save();
});
each("[data-mode]", (b) => b.addEventListener("click", () => b.dataset.mode !== state.mode && setMode(b.dataset.mode)));
each("[data-view]", (b) => b.addEventListener("click", () => {
  if (b.dataset.view === state.view) return;
  state.view = b.dataset.view;
  showView().then(save);
}));
each("[data-panel]", (b) => b.addEventListener("click", () => setPanel(state.panel === b.dataset.panel ? "" : b.dataset.panel)));
// The 3D camera grabs every press on the board, which would swallow taps on buttons above it
each("#stage > button, #card", (el) => el.addEventListener("pointerdown", (e) => e.stopPropagation()));
each("[data-close]", (b) => b.addEventListener("click", () => {
  const from = state.panel;
  setPanel("");
  document.querySelector(`[data-panel="${from}"]`).focus({ preventScroll: true });
}));
/** Hide every control and leave just the board. */
function setBare(on) {
  state.bare = on;
  $("app").classList.toggle("bare", on);
  $("showMenus").hidden = !on;
  setPanel("");
  $(on ? "showMenus" : "hideMenus").focus({ preventScroll: true });
}
$("hideMenus").addEventListener("click", () => setBare(true));
$("showMenus").addEventListener("click", () => setBare(false));
RULES.forEach((key) => {
  $(key).checked = state.rules[key];
  $(key).addEventListener("change", (e) => {
    state.rules[key] = e.target.checked;
    if (key === "shufflePorts") { // keep the tiles, change only the ports
      const printed = LAYOUTS[state.mode].ports.map((p) => p[3]);
      state.boards[state.mode] = { ...board(), ports: e.target.checked ? shuffle(printed) : printed };
      drawBoard(false);
      save();
    } else if (e.target.checked) deal();
    else save();
  });
});
$("motion").checked = state.motion;
$("motion").addEventListener("change", (e) => {
  state.motion = e.target.checked;
  flat.setMotion(state.motion);
  solid?.setMotion(state.motion);
  save();
});
each("[data-map]", (b) => b.addEventListener("click", () => { state.map = b.dataset.map; drawMarks(); save(); }));
each("[data-tab]", (b) => b.addEventListener("click", () => setTab(b.dataset.tab)));
document.querySelector(".tabs").addEventListener("keydown", (e) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!step) return;
  const tabs = [...document.querySelectorAll("[data-tab]")], next = tabs[(tabs.indexOf(e.target) + step + tabs.length) % tabs.length];
  setTab(next.dataset.tab);
  next.focus();
});
$("stats").addEventListener("click", (e) => {
  const { id, resource, number } = e.target.closest("button")?.dataset ?? {};
  if (id) focusOn("selected", Number(id));
  if (resource) focusOn("resource", resource);
  if (number) focusOn("number", Number(number));
});
$("card").addEventListener("click", (e) => { if (e.target.closest(".close")) select(null); });
addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (state.selected !== null) select(null);
  else if (state.bare) setBare(false);
  else setPanel("");
});
wide.addEventListener("change", drawMarks);

/* Install and offline */
const installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
document.documentElement.classList.toggle("installed", installed);
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
$("install").hidden = installed;
$("installHelp").textContent = ios
  ? "Tap the Share button in your browser, then Add to Home Screen. It opens full screen and works offline."
  : "Use Install app or Add to Home Screen in your browser menu. It opens full screen and works offline.";
let prompt = null;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); prompt = e; $("installBtn").hidden = false; });
$("installBtn").addEventListener("click", () => { prompt?.prompt(); $("installBtn").hidden = true; });
addEventListener("appinstalled", () => { $("install").hidden = true; });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => { /* still works online */ });

$("year").textContent = new Date().getFullYear();
setPanelButtons();
flat.setMotion(state.motion);
setMode(state.mode);
if (state.view === "3d") showView(); else each("[data-view]", (b) => b.setAttribute("aria-pressed", b.dataset.view === "2d"));

function setPanelButtons() { each("[data-panel]", (b) => b.setAttribute("aria-expanded", "false")); }
