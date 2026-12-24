export const $ = (id) => document.getElementById(id);
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const nameTag = (s) => `<b class="${/\S{10}/.test(s) ? "long" : ""}">${esc(s)}</b>`;
export const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
export const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* the game still runs */ } };

document.documentElement.classList.toggle("installed", matchMedia("(display-mode: standalone)").matches || navigator.standalone === true);
if ("serviceWorker" in navigator) navigator.serviceWorker.register(new URL("../sw.js", import.meta.url)).catch(() => { /* still works online */ });

const SVG = {
  roles: '<rect x="3" y="6" width="11" height="15" rx="2"/><path d="M8 3h10a3 3 0 0 1 3 3v11"/>',
  list: '<path d="M4 7h3M11 7h9M4 12h3M11 12h9M4 17h3M11 17h9"/>',
  quit: '<path d="M6 6l12 12M18 6 6 18"/>',
  back: '<path d="M10 5 4 11l6 6M4 11h10a6 6 0 0 1 6 6v2"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-8 12-8 12 0M16 5a3.5 3.5 0 0 1 0 6.5M18 14c2 1 3 3 3 6"/>',
};
export const side = (icon, label, attr) => `<button type="button" class="piece side" ${attr}><svg viewBox="0 0 24 24" aria-hidden="true" stroke-linejoin="round">${SVG[icon]}</svg><span>${label}</span></button>`;
export const go = (label, act, off = false) => `<button type="button" class="piece go" data-act="${act}" ${off ? "disabled" : ""}>${label}</button>`;

export function setDock(...parts) {
  const dock = $("dock");
  const all = parts.filter(Boolean);
  dock.className = `dock ${["", "one", "two", ""][all.length]}`;
  dock.innerHTML = all.join("");
  markPanel();
}

const markPanel = () => document.querySelectorAll("[data-panel]").forEach((b) => b.setAttribute("aria-expanded", b.dataset.panel === $("panel").dataset.open));
export function openPanel(name) {
  const panel = $("panel");
  panel.dataset.open = name;
  for (const s of panel.children) s.hidden = s.id !== name;
  panel.scrollTop = 0;
  markPanel();
}

// Anything that throws work away needs a second tap.
let armed = 0;
function sure(button) {
  if (button.classList.contains("sure")) { clearTimeout(armed); return true; }
  const label = button.querySelector("span") || button;
  const was = label.textContent;
  button.classList.add("sure");
  label.textContent = button.dataset.sure;
  armed = setTimeout(() => { button.classList.remove("sure"); label.textContent = was; }, 2600);
  return false;
}

export function listen(actions) {
  document.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.panel) return openPanel($("panel").dataset.open === b.dataset.panel ? "" : b.dataset.panel);
    if ("close" in b.dataset) return openPanel("");
    if (!b.dataset.act || (b.dataset.sure && !sure(b))) return;
    actions[b.dataset.act](b.dataset.key, b);
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") openPanel(""); });
}

// Swaps the screen without losing keyboard focus.
export function draw(html, fresh) {
  const play = $("play");
  const key = play.contains(document.activeElement) && document.activeElement.dataset.key;
  play.innerHTML = html;
  if (fresh) { $("stage").scrollTop = 0; play.querySelector("h2")?.focus({ preventScroll: true }); }
  else if (key) [...play.querySelectorAll("[data-key]")].find((b) => b.dataset.key === key)?.focus({ preventScroll: true });
}

/* Tap to flip. The secret is only on the page while the card is face up. */
export function flipCard(el, { fill, seen, onSeen, next }) {
  const inside = $("inside");
  let up = false, wipe = 0, startX = 0, moved = false;
  const turn = (to) => {
    if (to === up) return;
    up = to;
    clearTimeout(wipe);
    if (up) { inside.innerHTML = fill(); onSeen(); }
    else wipe = setTimeout(() => { inside.textContent = ""; }, 260);
    el.classList.toggle("open", up);
    el.setAttribute("aria-expanded", up);
  };
  el.addEventListener("pointerdown", (e) => { startX = e.clientX; moved = false; });
  el.addEventListener("pointerup", (e) => {
    const dx = e.clientX - startX;
    moved = Math.abs(dx) > 24;
    if (Math.abs(dx) < 70 || !seen()) return;
    el.classList.add("away");
    el.style.setProperty("--go", `${Math.sign(dx) * 120}%`);
    setTimeout(next, 180);
  });
  el.addEventListener("click", () => { if (!moved) turn(!up); });
  el.addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); turn(!up); } });
  const away = () => { if (!el.isConnected) return document.removeEventListener("visibilitychange", away); if (document.hidden) turn(false); };
  document.addEventListener("visibilitychange", away);
}

const TAP = '<span class="tap"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9a8 8 0 0 1 14-3l2 2M20 3v5h-5M20 15a8 8 0 0 1-14 3l-2-2M4 21v-5h5"/></svg>Tap to flip</span>';
export const bars = (at, total, label) => `<div class="count" role="img" aria-label="${label} ${at} of ${total}">${Array.from({ length: total }, (_, n) => `<i class="${n < at ? "done" : ""}"></i>`).join("")}</div>`;
export const cardHtml = ({ name, art }) => `<div class="file" id="file" role="button" tabindex="0" aria-expanded="false" aria-label="${esc(name)}, tap to flip your card"><div class="turn"><div class="front">${art}<strong>${esc(name)}</strong>${TAP}</div><div class="inside"><div id="inside" aria-live="assertive"></div>${TAP.replace("Tap to flip", "Tap to hide")}</div></div></div>`;

/* Talk timer. The end time is saved, so a refresh keeps the right count. */
let lock = null;
const leftOf = (t) => (t.end ? Math.max(0, t.end - Date.now()) : t.left);
const clockText = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
export const timerHtml = (t) => (t
  ? `<div class="timer"><span class="clock" id="clock" role="timer"></span><div class="switch"><button type="button" data-act="timerPause" data-key="pause">${t.end ? "Pause" : "Resume"}</button><button type="button" data-act="timer" data-key="0">Clear</button></div></div>`
  : `<div class="timer"><span>Timer</span><div class="switch">${[2, 3, 5].map((m) => `<button type="button" data-act="timer" data-key="${m}">${m} min</button>`).join("")}</div></div>`);
export const startTimer = (minutes) => (Number(minutes) ? { end: Date.now() + minutes * 60000 } : null);
export const pauseTimer = (t) => (t.end ? { left: leftOf(t) } : { end: Date.now() + t.left });
export function runTimer(get) {
  const tick = () => {
    const t = get(), clock = $("clock");
    if (!t || !clock) { lock?.release?.(); lock = null; return; }
    const ms = leftOf(t);
    const up = ms === 0;
    if (up && !clock.classList.contains("up") && clock.textContent) navigator.vibrate?.([200, 100, 200]);
    clock.classList.toggle("up", up);
    clock.textContent = up ? "Time to vote" : clockText(ms);
    if (t.end && !up && !lock && !document.hidden) { lock = {}; navigator.wakeLock?.request("screen").then((l) => { lock = l; l.addEventListener("release", () => { lock = null; }); }).catch(() => { /* the screen may sleep */ }); }
  };
  tick();
  if (!runTimer.on) runTimer.on = setInterval(tick, 250);
  runTimer.tick = tick;
}
