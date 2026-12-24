import { PIPS } from "./board.js";
import { COLORS, KILN, LIFE, NAMES, SPRITES, STRIPES, tileDefs } from "./art.js";
import { noise, sheepPose, wind } from "./life.js";
import { createWater } from "./water.js";

const U = 100; // one hex radius in SVG units
const at = (p) => `${(p.x * U).toFixed(1)} ${(p.y * U).toFixed(1)}`;

/** Colour for a corner, weak to strong. Shared with the 3D view. */
export function heatColor(t) {
  const a = [255, 244, 214], b = [200, 30, 20];
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`;
}

const snow = Array.from({ length: 34 }, (_, i) => ({ x: noise(i) * 150 - 75, y: noise(i + 50), r: 1.5 + noise(i + 90) * 1.7, v: 0.1 + noise(i + 130) * 0.1 }));

/* Layers: the sea, still ground, a canvas for everything that moves, then numbers and markers. */
export function createView2D(host, onPick) {
  host.innerHTML = `<canvas class="sea" aria-hidden="true"></canvas><svg class="board2d" aria-hidden="true"><defs>${tileDefs()}</defs><g></g></svg><canvas aria-hidden="true"></canvas>
    <svg class="board2d" role="img" aria-label="Board map"><g></g><g></g></svg>`;
  const [seaCanvas, under, canvas, over] = host.children;
  const water = createWater(seaCanvas), app = host.closest(".app");
  const ground = under.lastElementChild;
  const [labels, marks] = over.children;
  const g = canvas.getContext("2d");
  const pictures = {};
  let geo, board, ripples = [], frame = { s: 1, x: 0, y: 0, dpr: 1 };
  let dealt = -1e9, lit = null, motion = true, visible = true, ticking = false, last = 0, drawnAt = 0;

  over.addEventListener("click", (e) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(over.getScreenCTM().inverse());
    onPick({ x: p.x / U, y: p.y / U });
  });

  /* Sprites are SVG, drawn once to small bitmaps at the size they appear on screen. */
  function paintSprites() {
    const scale = frame.s * frame.dpr;
    Object.entries(SPRITES).forEach(([name, { box: [x, y, w, h], svg }]) => {
      const img = new Image();
      img.onload = () => {
        if (scale !== frame.s * frame.dpr) return; // resized again meanwhile
        const c = document.createElement("canvas");
        c.width = Math.ceil(w * scale * 1.15);
        c.height = Math.ceil(h * scale * 1.15);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        pictures[name] = c;
        if (!ticking) draw(drawnAt);
      };
      img.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * 4}" height="${h * 4}" viewBox="${x} ${y} ${w} ${h}">${svg}</svg>`)}`;
    });
  }

  function measure() {
    const m = over.getScreenCTM(), r = host.getBoundingClientRect();
    if (!m || !r.width || !geo) return;
    const dpr = Math.min(devicePixelRatio || 1, 2.5);
    const changed = m.a !== frame.s || dpr !== frame.dpr;
    frame = { s: m.a, x: m.e - r.left, y: m.f - r.top, dpr };
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    // The sea fills the whole screen behind the buttons
    const a = app.getBoundingClientRect(), sharp = Math.min(dpr, 1.5);
    Object.assign(seaCanvas.style, { left: `${a.left - r.left}px`, top: `${a.top - r.top}px`, width: `${a.width}px`, height: `${a.height}px` });
    water.size(Math.round(a.width * sharp), Math.round(a.height * sharp), m.a * sharp, (m.e - a.left) * sharp, (m.f - a.top) * sharp);
    if (changed) paintSprites();
    draw(drawnAt);
  }
  new ResizeObserver(measure).observe(host);

  const sprite = (name, x, y, { size = 1, sx = 1, lean = 0, spin = 0 } = {}) => {
    const pic = pictures[name];
    if (!pic) return;
    const [bx, by, w, h] = SPRITES[name].box;
    g.save();
    g.translate(x, y);
    if (spin) g.rotate(spin);
    g.transform(size * sx, 0, -lean * size, size, 0, 0);
    g.drawImage(pic, bx, by, w, h);
    g.restore();
  };
  const dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };

  /** Everything alive on one tile. n is the tile number, t the time, grow 0 to 1 as it appears. */
  function liven(hex, type, n, t, grow) {
    const X = hex.x * U, Y = hex.y * U;
    LIFE[type].forEach(([name, x, y, size = 1], i) => {
      if (name === "sheep") {
        const p = sheepPose(n * 4 + i, t), face = 1 - 2 * p.turn;
        const sx = -face, px = X + x + p.away * 20, py = Y + y - p.step * 1.8;
        sprite("sheep", px, py, { size: grow, sx });
        sprite("sheepHead", px + 11 * sx * grow, py + (-5 + p.head * 11) * grow, { size: grow, sx, spin: p.head * 0.55 * sx });
        return;
      }
      const gust = wind(hex.x + x / U, hex.y + y / U, t);
      if (name === "mill") {
        sprite("mill", X + x, Y + y, { size: grow });
        sprite("blades", X + x, Y + y - 30 * grow, { size: grow, spin: t * 0.9 + n });
      } else sprite(name, X + x, Y + y, { size: size * grow, lean: gust * (name === "stalks" ? 0.3 : 0.11) });
    });
    if (type === "ore") {
      g.fillStyle = "#fff";
      snow.forEach((f, i) => {
        const fall = (f.y + t * f.v + n * 0.13) % 1;
        const x = f.x + Math.sin(t * 0.9 + i) * 7 + fall * 12 - 6, y = -78 + fall * 152;
        if (Math.abs(x) > 74 || Math.abs(x) * 0.5 + Math.abs(y) * 0.87 > 76) return;
        g.globalAlpha *= Math.sin(fall * Math.PI) ** 0.5;
        dot(X + x, Y + y, f.r * grow);
        g.globalAlpha = dim(n);
      });
    } else if (type === "brick") {
      g.fillStyle = "#fff3ea";
      for (let i = 0; i < 5; i++) {
        const up = (t * 0.2 + i / 5 + n * 0.17) % 1;
        g.globalAlpha = dim(n) * 0.75 * (1 - up) * grow;
        dot(X + KILN.x + up * 16 + Math.sin(up * 7 + n) * 3, Y + KILN.y - up * 26, 2.5 + up * 7);
      }
      g.globalAlpha = dim(n);
    } else if (type === "desert") {
      const go = (t * 0.09 + n * 0.37) % 1;
      const size = Math.min(1, go * 9, (1 - go) * 9) * grow;
      sprite("weed", X - 60 + go * 120, Y + 66 - Math.abs(Math.sin(go * 22)) * 9, { size, spin: go * 17 });
    }
  }
  const dim = (n) => (lit && !lit.has(n) ? 0.25 : 1);

  function draw(now) {
    drawnAt = now;
    if (!geo) return;
    const t = now / 1000, k = frame.s * frame.dpr;
    water.draw(t);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.setTransform(k, 0, 0, k, frame.x * frame.dpr, frame.y * frame.dpr);

    g.fillStyle = "#e6fffb";
    ripples.forEach((r, i) => {
      const life = (t * 0.22 + noise(i)) % 1, w = 26 + noise(i + 60) * 34, x = r.x + life * 30, up = Math.sin(life * Math.PI);
      g.globalAlpha = up * 0.5; // a crest that swells, then sinks
      g.beginPath();
      g.moveTo(x - w, r.y);
      g.quadraticCurveTo(x, r.y - 17 * up, x + w, r.y);
      g.quadraticCurveTo(x, r.y - 8 * up, x - w, r.y);
      g.fill();
    });
    g.globalAlpha = 1;
    let any = 0;
    geo.ports.forEach((p, i) => {
      const type = board.ports[i], name = type === "any" ? `any${any++ % STRIPES.length}` : type;
      g.strokeStyle = "#e6fffb";
      for (let k = 0; k < 2; k++) {
        const out = (t * 0.3 + k / 2 + i * 0.23) % 1;
        g.globalAlpha = (1 - out) * 0.5;
        g.lineWidth = 3;
        g.beginPath();
        g.ellipse(p.x * U, p.y * U + 20, 46 + out * 34, 10 + out * 12, 0, 0, 7);
        g.stroke();
      }
      g.globalAlpha = 1;
      sprite(`ship-${name}`, p.x * U, p.y * U - 4 + Math.sin(t * 1.5 + i * 1.9) * 3, { size: 0.92, spin: Math.sin(t * 1.1 + i) * 0.045 });
    });
    geo.hexes.forEach((h, i) => {
      const age = motion ? Math.min(1, Math.max(0, (now - dealt - i * 18 - 230) / 460)) : 1;
      if (!age) return;
      const grow = 1 + 2.2 * (age - 1) ** 3 + 1.2 * (age - 1) ** 2; // pops up with a small overshoot
      const type = board.tiles[i].resource;
      g.globalAlpha = dim(i);
      liven(h, type, i, t, grow);
    });
    g.globalAlpha = 1;
  }

  function tick(now) {
    if (!motion || !visible) { ticking = false; return; }
    requestAnimationFrame(tick);
    if (now - last < 30) return; // about 30 frames a second is plenty and saves battery
    last = now;
    draw(now);
  }
  function wake() {
    if (ticking) return;
    if (!motion || !visible) return draw(drawnAt);
    ticking = true;
    requestAnimationFrame(tick);
  }

  function token(n) {
    if (!n) return "";
    const hot = n === 6 || n === 8;
    const pips = Array.from({ length: PIPS[n] }, (_, i) =>
      `<circle cx="${(i - (PIPS[n] - 1) / 2) * 10}" cy="27" r="4"/>`).join("");
    return `<g class="token${hot ? " hot" : ""}"><circle class="token-shade" cy="6" r="43"/><circle class="token-face" r="42"/>
      <text y="14">${n}</text>${pips}</g>`;
  }

  return {
    setBoard(nextGeo, nextBoard, animate) {
      [geo, board] = [nextGeo, nextBoard];
      const spots = [...geo.corners, ...geo.ports];
      const xs = spots.map((p) => p.x), ys = spots.map((p) => p.y);
      const [x0, x1, y0, y1] = [Math.min(...xs) - 0.62, Math.max(...xs) + 0.62, Math.min(...ys) - 0.72, Math.max(...ys) + 0.64];
      [under, over].forEach((s) => s.setAttribute("viewBox", [x0, y0, x1 - x0, y1 - y0].map((v) => (v * U).toFixed(0)).join(" ")));
      over.setAttribute("aria-label", `Board with ${geo.hexes.length} tiles: ` +
        board.tiles.map((t) => `${NAMES[t.resource]}${t.number ? ` ${t.number}` : ""}`).join(", "));

      const shore = `M${geo.coast.map((id) => at(geo.corners[id])).join("L")}Z`;
      const tile = (h, i, content) => `<g transform="translate(${at(h)})"><g class="tile${animate ? " deal" : ""}" data-i="${i}" style="--i:${i}">${content}</g></g>`;
      ground.innerHTML = `<path d="${shore}" class="land-shade" transform="translate(0 26)"/><path d="${shore}" class="cliff" transform="translate(0 13)"/><path d="${shore}" class="sand"/>
        ${geo.ports.map((p) => `<g class="pier">${p.ends.map((id) => {
          const c = geo.corners[id], d = `M${at(c)}L${at({ x: c.x + (p.x - c.x) * 0.62, y: c.y + (p.y - c.y) * 0.62 })}`;
          return `<path d="${d}"/><path class="planks" d="${d}"/>`;
        }).join("")}</g>`).join("")}
        ${geo.hexes.map((h, i) => tile(h, i, `<use href="#tile-${board.tiles[i].resource}"/>`)).join("")}`;
      labels.innerHTML = geo.ports.map((p, i) => {
        const type = board.ports[i];
        return `<g transform="translate(${at(p)})"><rect class="plaque" x="-33" y="20" width="66" height="37" rx="11" style="stroke:${type === "any" ? "#0b2f3c" : COLORS[type]}"/><text class="ratio" y="50">${type === "any" ? "3:1" : "2:1"}</text></g>`;
      }).join("") + geo.hexes.map((h, i) => tile(h, i, token(board.tiles[i].number))).join("");

      ripples = Array.from({ length: 260 }, (_, i) => ({ x: (noise(i + 300) - 0.5) * 1700, y: (noise(i + 700) - 0.5) * 2000 }))
        .filter((r) => geo.hexes.every((h) => Math.hypot(h.x * U - r.x - 28, h.y * U - r.y) > 210) &&
          geo.ports.every((p) => Math.hypot(p.x * U - r.x - 28, p.y * U - r.y) > 130)).slice(0, 26);
      water.chart(geo);
      dealt = animate ? performance.now() : -1e9;
      measure();
      wake();
    },

    /** spots: ranked corner ids. dots: show every corner. house: the picked corner. lit: tiles to keep bright. */
    setOverlay({ spots = [], dots = false, heat = null, house = null, lit: bright = null }) {
      lit = bright;
      host.querySelectorAll(".tile").forEach((t) => t.classList.toggle("dim", !!lit && !lit.has(Number(t.dataset.i))));
      const place = (id) => `transform="translate(${at(geo.corners[id])})"`;
      marks.innerHTML = (dots ? geo.corners.map((_, id) => `<circle class="dot" ${place(id)} r="10"/>`).join("") : "") +
        (heat ? heat.map(({ id, t }) => `<circle class="heat" ${place(id)} r="${11 + 17 * t}" fill="${heatColor(t)}"/>`).join("") : "") +
        spots.map((id, i) => (id === house ? "" : `<g class="pin" ${place(id)}><circle r="33"/><text y="15">${i + 1}</text></g>`)).join("") +
        (house === null ? "" : `<g ${place(house)}><circle class="ring" r="50"/><g class="house"><path d="M-33 27V-9L0-42 33-9V27z"/><text y="19">${spots.indexOf(house) + 1 || ""}</text></g></g>`);
      if (!ticking) draw(drawnAt);
    },
    setMotion(on) { motion = on; host.classList.toggle("still", !on); wake(); },
    show(on) { visible = on; host.hidden = !on; if (on) { measure(); wake(); } },
  };
}
