import { $, esc, nameTag, read, write, side, go, setDock, openPanel, listen, draw, flipCard, cardHtml, bars, timerHtml, startTimer, pauseTimer, runTimer } from "../shared.js";
import { looks, taken, uniqueNames } from "../players.js";
import { EXTRAS, ROLES, answer, deal, endNight, isMafia, mafiaNeeded, maxMafia, nightSteps, problem, voteOut } from "./game.js";
import { hall, home, icon, medal } from "./art.js";

const PLAYERS = "mafia_players_v1", SETTINGS = "mafia_settings_v1", GAME = "mafia_game_v1";
const NOBODY = "External";
const saved = read(SETTINGS) || {};
const s = {
  players: uniqueNames(read(PLAYERS)),
  moderator: String(saved.moderator || NOBODY),
  mafia: Number(saved.mafiaCount) || 1,
  roles: Array.isArray(saved.roles) ? saved.roles.filter((r) => EXTRAS.includes(r)) : ["Doctor", "Detective"],
};
let g = read(GAME);
if (!g?.players?.length || !g.phase) g = null;
if (g?.phase === "pin") g.phase = "deal";
let past = Array.isArray(g?.past) ? g.past : [];
let message = "";

function save() {
  write(PLAYERS, s.players);
  write(SETTINGS, { moderator: s.moderator, mafiaCount: s.mafia, roles: s.roles });
  write(GAME, g && { ...g, past });
}
const active = () => s.players.filter((p) => p !== s.moderator);
const modName = () => (s.moderator === NOBODY ? "the moderator" : s.moderator);

function drawSetup(added) {
  if (s.moderator !== NOBODY && !s.players.includes(s.moderator)) s.moderator = NOBODY;
  const n = active().length;
  s.mafia = Math.min(Math.max(1, s.mafia), maxMafia(n));
  const need = problem(n, s.mafia, s.roles);
  const team = mafiaNeeded(s.mafia, s.roles);
  $("say").textContent = message || need || `${n} players, ${team} on the Mafia side.`;
  const look = looks(s.players);
  $("town").innerHTML = s.players.map((p, i) => `<li class="lot ${added && i === s.players.length - 1 ? "new" : ""}">${home(look[i])}${nameTag(p)}${p === s.moderator ? "<small>Moderator</small>" : ""}<button type="button" class="drop" data-act="remove" data-key="${i}" aria-label="Remove ${esc(p)}"></button></li>`).join("")
    + `<li class="lot blank" aria-hidden="true">${home(0)}</li>`.repeat(Math.max(0, 4 - n));
  $("wipe").hidden = s.players.length < 2;
  $("mafiaCount").textContent = s.mafia;
  $("less").disabled = s.mafia <= 1;
  $("more").disabled = s.mafia >= maxMafia(n);
  $("moderator").innerHTML = `<option value="${NOBODY}">Not listed</option>${s.players.map((p) => `<option ${p === s.moderator ? "selected" : ""}>${esc(p)}</option>`).join("")}`;
  setDock(side("roles", "Roles", 'data-panel="roles"'), go("Deal the roles", "start", Boolean(need)));
}

const GROUPS = { Town: "Town", Mafia: "Mafia side", Alone: "On their own" };
$("roleList").innerHTML = Object.entries(GROUPS).map(([team, title]) => `<h3 class="group">${title}</h3>${EXTRAS.filter((r) => ROLES[r].team === team).map((r) => `<label class="row">${medal(r)}<span>${r}<small>${ROLES[r].text}</small></span><input type="checkbox" role="switch" data-role="${r}" ${s.roles.includes(r) ? "checked" : ""}></label>`).join("")}`).join("");

const lots = (tap, off = () => false, picked, mark) => `<ul class="town">${g.players.map((p, i) => {
  const on = picked === p.name;
  const inside = `${home(p.look ?? i)}${on && mark ? medal(mark) : ""}${nameTag(p.name)}<small>${p.role}</small>`;
  const cls = `lot ${p.alive ? "" : "dead"} ${off(p) ? "off" : ""}`;
  return `<li>${tap && !off(p) && p.alive ? `<button type="button" class="${cls} pick" data-act="${tap}" data-key="${esc(p.name)}" aria-pressed="${on}">${inside}</button>` : `<div class="${cls}">${inside}${p.alive ? "" : '<span class="sr">Out</span>'}</div>`}</li>`;
}).join("")}</ul>`;

const quit = side("quit", "Quit", 'data-act="quit" data-sure="Sure?"');
const back = () => (past.length ? side("back", "Back", 'data-act="back"') : quit);
const people = side("people", "Everyone", 'data-panel="everyone"');

const screens = {
  deal() {
    const p = g.players[g.i], last = g.i === g.players.length - 1;
    draw(`<div class="pass">${bars(g.i + 1, g.players.length, "Card")}${cardHtml({ name: p.name, art: `<p>Pass the phone to</p>${home(p.look ?? g.i)}` })}</div>`, true);
    const dock = () => setDock(quit, go(!g.seen ? "Tap the card first" : last ? `Pass to ${esc(modName())}` : `Pass to ${esc(g.players[g.i + 1].name)}`, "next", !g.seen));
    dock();
    flipCard($("file"), {
      fill() {
        const mates = g.players.filter((x) => x !== p && isMafia(x)).map((x) => x.name);
        const extra = isMafia(p) ? (mates.length ? `Your team: ${esc(mates.join(", "))}` : "You are the only one on the Mafia side") : p.target ? `Your target: ${esc(p.target)}` : "";
        const team = { Town: "On the Town's side", Mafia: "On the Mafia side", Alone: "On your own side" }[ROLES[p.role].team];
        return `${medal(p.role)}<strong>${p.role}</strong><small>${team}</small><p>${ROLES[p.role].text}</p>${extra ? `<p class="team">${extra}</p>` : ""}`;
      },
      seen: () => g.seen,
      onSeen() { if (!g.seen) { g.seen = true; save(); dock(); } },
      next: actions.next,
    });
  },
  handoff() {
    let seen = false;
    const name = modName() === "the moderator" ? "The moderator" : modName();
    draw(`<div class="pass">${cardHtml({ name, art: `<p>Everyone has a role. Pass the phone to</p>${hall}` })}</div>`, true);
    const dock = () => setDock(quit, go(seen ? `Start night ${g.night}` : "Tap the card first", "open", !seen));
    dock();
    flipCard($("file"), {
      fill: () => "<strong>You run the game</strong><p>The next screens show every role, so keep the phone to yourself. Read each line out loud, then tap what people pick.</p><p class=\"team\">Tapped the wrong house? Back undoes it.</p>",
      seen: () => seen,
      onSeen() { if (!seen) { seen = true; dock(); } },
      next: actions.open,
    });
  },
  cover(fresh) {
    draw(`<div class="center">${hall}<h2 tabindex="-1">Roles are hidden</h2><p>The game is saved right where you left it.</p></div>`, fresh);
    setDock(quit, go("Show the roles", "open"));
  },
  night(fresh) {
    const steps = nightSteps(g), step = steps[g.step - 1], before = steps[g.step - 2];
    if (!step) {
      draw(`${bars(0, steps.length, "Step")}<div class="cue"><p>Night ${g.night}. Read this out loud:</p><h2 tabindex="-1">"Everyone, close your eyes."</h2></div>${lots()}`, fresh);
      return setDock(back(), go("Next", "step"), people);
    }
    const mafiaSide = (k) => k === "mafia" || ROLES[k].team === "Mafia";
    const closing = !before ? "" : !mafiaSide(before.key) ? `${before.key}, close your eyes.` : mafiaSide(step.key) ? "" : "Mafia, close your eyes.";
    const pick = g.picks[step.key], reply = answer(g, step.key);
    const face = step.key === "mafia" ? "Mafia" : step.key;
    draw(`${bars(g.step, steps.length, "Step")}<div class="cue">${closing ? `<p>"${closing}"</p>` : ""}<div class="ask">${medal(face)}<h2 tabindex="-1">"${step.ask}"</h2></div>
      <p>${step.who ? `<b>${esc(step.who)}:</b> ` : ""}${step.act}</p></div>
      <div aria-live="polite">${reply ? `<p class="reply">${esc(reply)}</p>` : ""}</div>
      ${lots(step.live ? "pick" : "", (p) => step.live && !step.choices.includes(p.name), pick, face)}`, fresh);
    const last = g.step === steps.length;
    setDock(back(), go(step.live && !pick ? "Skip, no pick" : last ? "Wake everyone" : "Next", "step"), people);
  },
  dawn(fresh) {
    const names = g.deaths.map(esc);
    draw(`<div class="cue"><p>Read this out loud:</p><h2 tabindex="-1">"Everyone, open your eyes. ${names.length ? `${names.join(" and ")} didn't make it through the night.` : "Nobody died last night."}"</h2></div>
      ${g.notes.length ? `<p class="private">Just for you: ${esc(g.notes.join(" "))}</p>` : ""}${lots()}`, fresh);
    setDock(back(), go(g.winner ? "See who won" : "Start the talk", g.winner ? "finish" : "day"), people);
  },
  day(fresh) {
    draw(`<div class="cue"><h2 tabindex="-1">Day ${g.night}: talk, then vote</h2><p>When the vote is in, tap the house that is out.</p></div>${timerHtml(g.timer)}${lots("vote", undefined, g.vote)}`, fresh);
    runTimer(() => g?.timer);
    setDock(back(), go(g.vote ? `Vote out ${esc(g.vote)}` : "Nobody is out", "out"), people);
  },
  verdict(fresh) {
    const p = g.players.find((x) => x.name === g.voted);
    draw(`<div class="cue"><p>Read this out loud:</p><h2 tabindex="-1">"${p ? `${esc(p.name)} is out.` : "Nobody is out today."}"</h2></div>
      ${g.solo ? `<p class="reply">${esc(g.solo)} and wins.</p>` : p ? `<p class="private">Just for you: ${esc(p.name)} was the ${p.role}. Say it only if your group plays that way.</p>` : ""}${lots()}`, fresh);
    if (g.winner) setDock(back(), go("See who won", "finish"), people);
    else if (g.solo) setDock(back(), go("End the game", "finish"), side("quit", "Play on", 'data-act="night"').replace(/<path.*?>/, '<path d="M8 5v14l11-7z"/>'));
    else setDock(back(), go(`Start night ${g.night + 1}`, "night"), people);
  },
  over(fresh) {
    const line = g.winner === "Town" || g.winner === "Mafia" || g.winner === "Serial Killer" ? `The ${g.winner} wins` : g.winner === "Nobody" ? "Everyone is gone, nobody wins" : "";
    const badge = g.solo ? (g.solo.endsWith("Jester") ? "Jester" : "Executioner") : { Town: "Villager" }[g.winner] || (ROLES[g.winner] ? g.winner : "");
    draw(`<div class="won">${badge ? medal(badge) : ""}<h2 tabindex="-1">${[esc(g.solo ? `${g.solo} and wins` : ""), line].filter(Boolean).join(". ") || "Game over"}</h2><p>Turn the phone around. Here is who everyone was.</p></div>${lots()}`, fresh);
    setDock(back(), go("Deal again", "start"), side("people", "Players", 'data-act="quit"'));
  },
};

function drawEveryone() {
  $("aliveList").innerHTML = g ? g.players.map((p) => `<label class="row">${medal(p.role)}<span>${esc(p.name)}<small>${p.role}${p.target ? `, target ${esc(p.target)}` : ""}</small></span><input type="checkbox" role="switch" data-alive="${esc(p.name)}" aria-label="${esc(p.name)} is alive" ${p.alive ? "checked" : ""}></label>`).join("") : "";
}

const OPEN = ["night", "dawn", "day", "verdict", "over"];
function render(fresh = true) {
  const phase = g?.phase || "setup";
  $("app").classList.toggle("playing", phase !== "setup");
  $("app").classList.toggle("day", ["dawn", "day", "verdict"].includes(phase));
  $("settings").hidden = $("setup").hidden = phase !== "setup";
  $("play").hidden = phase === "setup";
  if (fresh) openPanel("");
  if (phase === "setup") { $("play").textContent = ""; drawSetup(); } else screens[phase](fresh);
  if (OPEN.includes(phase)) drawEveryone(); else $("aliveList").textContent = "";
  save();
}

// Every moderator step can be taken back.
function move(next) {
  past = [...past, g].slice(-14);
  g = next;
  render();
}

const actions = {
  remove(i) { s.players.splice(Number(i), 1); message = ""; drawSetup(); save(); },
  wipe() { s.players = []; message = ""; $("wipe").classList.remove("sure"); $("wipe").textContent = "Remove everyone"; drawSetup(); save(); },
  less() { s.mafia--; drawSetup(); save(); },
  more() { s.mafia++; drawSetup(); save(); },
  start() {
    const names = active(), look = looks(s.players);
    const players = deal(names, s.mafia, s.roles)?.map((p) => ({ ...p, look: look[s.players.indexOf(p.name)] }));
    past = [];
    g = players ? { players, phase: "deal", i: 0, seen: false, night: 1, step: 0, picks: {}, shotUsed: false, timer: null } : null;
    render();
  },
  next() {
    if (!g?.seen) return;
    if (g.i === g.players.length - 1) { g.phase = "handoff"; } else { g.i++; g.seen = false; }
    render();
  },
  open() { g.phase = g.phase === "cover" ? g.resume : "night"; render(); },
  hide() { g.resume = g.phase; g.phase = "cover"; render(); },
  pick(name) { const key = nightSteps(g)[g.step - 1].key; g.picks = { ...g.picks, [key]: g.picks[key] === name ? "" : name }; render(false); },
  step() { move(g.step >= nightSteps(g).length ? endNight(g) : { ...g, step: g.step + 1 }); },
  day() { move({ ...g, phase: "day", vote: "", timer: null }); },
  vote(name) { g.vote = g.vote === name ? "" : name; render(false); },
  out() { move({ ...voteOut(g, g.vote), timer: null }); },
  night() { move({ ...g, phase: "night", night: g.night + 1, step: 0, picks: {}, solo: "" }); },
  finish() { move({ ...g, phase: "over" }); },
  back() { g = past[past.length - 1]; past = past.slice(0, -1); render(); },
  quit() { g = null; past = []; render(); },
  timer(m) { g.timer = startTimer(m); render(false); },
  timerPause() { g.timer = pauseTimer(g.timer); render(false); },
};
listen(actions);

$("add").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("name").value.trim();
  if (!name) return;
  if (taken(s.players, name)) message = `There is already a ${name}. Add a last initial.`;
  else if (name === NOBODY) message = "Pick another name.";
  else { s.players.push(name); message = ""; $("name").value = ""; }
  drawSetup(!message);
  if (!message) $("town").querySelector(".new").scrollIntoView({ block: "nearest" });
  $("name").focus();
  save();
});
$("moderator").addEventListener("change", (e) => { s.moderator = e.target.value; message = ""; drawSetup(); save(); });
$("roleList").addEventListener("change", (e) => {
  s.roles = EXTRAS.filter((r) => (r === e.target.dataset.role ? e.target.checked : s.roles.includes(r)));
  message = "";
  drawSetup();
  save();
});
$("aliveList").addEventListener("change", (e) => {
  const { alive } = e.target.dataset;
  past = [...past, g].slice(-14);
  g = { ...g, picks: {}, vote: "", players: g.players.map((p) => (p.name === alive ? { ...p, alive: e.target.checked } : p)) };
  screens[g.phase](false);
  save();
});

render();
