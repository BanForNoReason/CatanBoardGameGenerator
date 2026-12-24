import { $, esc, nameTag, read, write, side, go, setDock, openPanel, listen, draw, flipCard, cardHtml, bars, timerHtml, startTimer, pauseTimer, runTimer } from "../shared.js";
import { face } from "../faces.js";
import { looks, taken, uniqueNames } from "../players.js";
import { CATEGORIES, deal, isOff, maxImposters, pool } from "./game.js";

const STORE = "miniGames.imposter.v4";
const ALL = Object.keys(CATEGORIES);
const saved = read(STORE) || {};
const g = {
  players: uniqueNames(saved.players),
  cats: Array.isArray(saved.selectedCats) ? saved.selectedCats.filter((c) => ALL.includes(c)) : ALL,
  off: [...new Set((Array.isArray(saved.disabledKeys) ? saved.disabledKeys : []).map((k) => String(k).split("::").pop().toLowerCase()))],
  imposters: Number(saved.imposterCount) || 1,
  used: Array.isArray(saved.used) ? saved.used : [],
  round: saved.round?.cards?.length ? saved.round : null,
};
const save = () => write(STORE, { players: g.players, selectedCats: g.cats, disabledKeys: g.off, imposterCount: g.imposters, used: g.used, round: g.round });

let message = "";
const photo = (name, look, more = "", cls = "") => `<li class="photo ${cls}">${face(look)}${nameTag(name)}${more}</li>`;

function drawSetup(added) {
  const n = g.players.length;
  g.imposters = Math.min(Math.max(1, g.imposters), maxImposters(Math.max(n, 3)));
  const words = pool(g.cats, g.off).length;
  const need = n < 3 ? `Add ${3 - n} more player${n === 2 ? "" : "s"} to start.` : !words ? "Turn on a category in Words." : "";
  $("say").textContent = message || need || `${n} players, ${words} words in the mix.`;
  const look = looks(g.players);
  $("tags").innerHTML = g.players.map((p, i) => photo(p, look[i], `<button type="button" class="drop" data-act="remove" data-key="${i}" aria-label="Remove ${esc(p)}"></button>`, added && i === n - 1 ? "new" : "")).join("")
    + '<li class="photo blank" aria-hidden="true"><i></i></li>'.repeat(Math.max(0, 3 - n));
  $("wipe").hidden = n < 2;
  document.querySelectorAll("[data-act=imposters]").forEach((b) => {
    b.setAttribute("aria-pressed", Number(b.dataset.key) === g.imposters);
    b.disabled = Number(b.dataset.key) > maxImposters(Math.max(n, 3));
  });
  setDock(side("list", "Words", 'data-panel="words"'), go("Deal the cards", "deal", Boolean(need)));
}

function drawWords() {
  const open = new Set([...document.querySelectorAll("#cats details[open]")].map((d) => d.dataset.cat));
  $("cats").innerHTML = ALL.map((cat) => {
    const on = CATEGORIES[cat].filter((w) => !isOff(g.off, w)).length;
    return `<div class="cat"><label class="row"><span>${esc(cat)}<small>${on} of ${CATEGORIES[cat].length} words on</small></span><input type="checkbox" role="switch" data-cat="${esc(cat)}" ${g.cats.includes(cat) ? "checked" : ""}></label>
      <details data-cat="${esc(cat)}" ${open.has(cat) ? "open" : ""}><summary>Choose words</summary><div class="words">${CATEGORIES[cat].map((w) => `<button type="button" data-act="word" data-key="${esc(w)}" aria-pressed="${!isOff(g.off, w)}">${esc(w)}</button>`).join("")}</div></details></div>`;
  }).join("");
}

function drawDeal() {
  const r = g.round, card = r.cards[r.i], last = r.i === r.cards.length - 1;
  draw(`<div class="pass">${bars(r.i + 1, r.cards.length, "Card")}${cardHtml({ name: card.name, art: `<p>Pass the phone to</p><span class="clip">${face(card.look ?? r.i)}</span>` })}</div>`, true);
  const dock = () => setDock(side("quit", "Quit", 'data-act="quit" data-sure="Sure?"'), go(!r.seen ? "Tap the card first" : last ? "Everyone has looked" : `Pass to ${esc(r.cards[r.i + 1].name)}`, "next", !r.seen));
  dock();
  flipCard($("file"), {
    fill: () => (card.imposter
      ? "<p>You are the</p><strong>Imposter</strong><p>You don't get the word. Listen, blend in, and give a clue that could fit.</p>"
      : `<p>The word is</p><strong>${esc(r.word)}</strong><p>Give a clue that proves you know it, without giving it away.</p>`),
    seen: () => r.seen,
    onSeen() { if (!r.seen) { r.seen = true; save(); dock(); } },
    next: actions.next,
  });
}

function drawTalk(fresh) {
  const r = g.round, many = r.cards.filter((c) => c.imposter).length > 1;
  const at = r.cards.findIndex((c) => c.name === r.first), order = [...r.cards.slice(at), ...r.cards.slice(0, at)];
  const lead = order[0];
  draw(`<div class="lead"><span class="clip">${face(lead.look ?? at)}</span><div><p>First clue goes to</p><strong>${esc(lead.name)}</strong></div></div>
    <p>Go around the table with one clue each. Then talk it over and vote for who you think ${many ? "the imposters are" : "the imposter is"}.</p>
    ${timerHtml(r.timer)}
    <ol class="photos small">${order.map((c, i) => photo(c.name, c.look ?? i, `<span class="turn-no">${i + 1}</span>`)).join("")}</ol>`, fresh);
  runTimer(() => g.round?.timer);
  setDock(side("quit", "Quit", 'data-act="quit" data-sure="Sure?"'), go("We voted, show us", "reveal").replace("data-act", 'data-sure="Tap again to show" data-act'));
}

function drawReveal() {
  const r = g.round, bad = r.cards.filter((c) => c.imposter);
  draw(`<div class="lead"><div><p>The word was</p><strong>${esc(r.word)}</strong></div></div>
    <h2 tabindex="-1">${bad.length > 1 ? "The imposters were" : "The imposter was"} ${esc(bad.map((c) => c.name).join(" and "))}</h2>
    <ul class="photos">${r.cards.map((c, i) => photo(c.name, c.look ?? i, c.imposter ? '<span class="stamp">Imposter</span>' : "", c.imposter ? "guilty" : "")).join("")}</ul>`, true);
  setDock(side("people", "Players", 'data-act="quit"'), go("Deal again", "deal"));
}

function render(fresh = true) {
  const phase = g.round?.phase || "setup";
  $("app").classList.toggle("playing", phase !== "setup");
  $("settings").hidden = $("setup").hidden = phase !== "setup";
  $("play").hidden = phase === "setup";
  if (fresh) openPanel("");
  if (phase === "setup") { $("play").textContent = ""; drawSetup(); }
  if (phase === "deal") drawDeal();
  if (phase === "talk") drawTalk(fresh);
  if (phase === "reveal") drawReveal();
  save();
}

const actions = {
  remove(i) { g.players.splice(Number(i), 1); message = ""; drawSetup(); save(); },
  wipe() { g.players = []; message = ""; $("wipe").classList.remove("sure"); $("wipe").textContent = "Remove everyone"; drawSetup(); save(); },
  imposters(n) { g.imposters = Number(n); drawSetup(); save(); },
  word(w) { const k = w.toLowerCase(); g.off = isOff(g.off, w) ? g.off.filter((x) => x !== k) : [...g.off, k]; drawWords(); [...document.querySelectorAll("#cats details[open] [data-act=word]")].find((b) => b.dataset.key === w)?.focus({ preventScroll: true }); drawSetup(); save(); },
  deal() {
    const r = deal(g);
    if (!r) { g.round = null; return render(); }
    g.used = r.used;
    g.round = { word: r.word, cards: r.cards.map((c, i) => ({ ...c, look: looks(g.players)[i] })), first: r.first, phase: "deal", i: 0, seen: false, timer: null };
    message = "";
    render();
  },
  next() {
    const r = g.round;
    if (!r?.seen) return;
    if (r.i === r.cards.length - 1) r.phase = "talk";
    else { r.i++; r.seen = false; }
    render();
  },
  reveal() { g.round.phase = "reveal"; g.round.timer = null; render(); },
  quit() { g.round = null; render(); },
  timer(m) { g.round.timer = startTimer(m); render(false); },
  timerPause() { g.round.timer = pauseTimer(g.round.timer); render(false); },
};
listen(actions);

$("add").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("name").value.trim();
  if (!name) return;
  if (taken(g.players, name)) message = `There is already a ${name}. Add a last initial.`;
  else { g.players.push(name); message = ""; $("name").value = ""; }
  drawSetup(!message);
  if (!message) $("tags").querySelector(".new").scrollIntoView({ block: "nearest" });
  $("name").focus();
  save();
});
$("cats").addEventListener("change", (e) => {
  const cat = e.target.dataset.cat;
  g.cats = ALL.filter((c) => (c === cat ? e.target.checked : g.cats.includes(c)));
  drawSetup();
  save();
});

drawWords();
render();
