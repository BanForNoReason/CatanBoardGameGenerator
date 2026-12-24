// The 2D sea: depth, light on the water, waves rolling in and foam on the sand.
import { noise } from "./life.js";

const U = 100, RAYS = 200, STEP = 0.1, FAR = 3.8;
const DEPTHS = [[0, [160, 232, 222]], [0.32, [92, 203, 204]], [0.85, [44, 158, 178]], [1.7, [24, 122, 147]], [2.7, [17, 103, 128]], [FAR, [15, 96, 121]]];

function depthColor(d) {
  const i = Math.max(1, DEPTHS.findIndex(([at]) => at >= d));
  const [a, from] = DEPTHS[i - 1], [b, to] = DEPTHS[i], t = (d - a) / (b - a);
  return `rgb(${from.map((v, k) => Math.round(v + (to[k] - v) * t)).join(",")})`;
}

/** For each direction from the middle, how far out the water is d away from land. */
function survey(geo) {
  const shore = geo.coast.map((id) => geo.corners[id]);
  const toLand = (x, y) => Math.min(...shore.map((a, i) => {
    const b = shore[(i + 1) % shore.length], ux = b.x - a.x, uy = b.y - a.y;
    const k = Math.min(1, Math.max(0, ((x - a.x) * ux + (y - a.y) * uy) / (ux * ux + uy * uy)));
    return Math.hypot(x - a.x - ux * k, y - a.y - uy * k);
  }));
  const reach = Math.max(...shore.map((p) => Math.hypot(p.x, p.y)));
  const levels = Math.round(FAR / STEP) + 1;
  return Array.from({ length: RAYS }, (_, i) => {
    const a = (i / RAYS) * Math.PI * 2, cos = Math.cos(a), sin = Math.sin(a), at = Array(levels).fill(0);
    let level = levels - 1;
    for (let r = reach + FAR + 0.5; level >= 0 && r > 0; r -= 0.06) {
      const d = toLand(cos * r, sin * r);
      while (level >= 0 && (d <= level * STEP || (level === 0 && d < 0.05))) at[level--] = r;
    }
    return { cos, sin, at };
  });
}

/* A seamless net of light, like sun through shallow water. */
function lightNet() {
  const n = 256, c = document.createElement("canvas"), k = (Math.PI * 2) / n;
  c.width = c.height = n;
  const g = c.getContext("2d"), px = g.createImageData(n, n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = x * k + 0.9 * Math.sin(y * k * 2), v = y * k + 0.9 * Math.sin(x * k * 2 + 1);
      const w = Math.sin(u * 3 + Math.sin(v * 2)) + Math.sin(v * 4 + Math.sin(u * 3)) + 0.6 * Math.sin(u * 2 - v * 3);
      px.data.set([255, 255, 255, 255 * Math.max(0, 1 - Math.abs(w) * 2.6) ** 1.6], (y * n + x) * 4);
    }
  }
  g.putImageData(px, 0, 0);
  return c;
}

export function createWater(canvas) {
  const g = canvas.getContext("2d");
  const base = document.createElement("canvas");
  const net = g.createPattern(lightNet(), "repeat");
  let chart = null, k = 1, ox = 0, oy = 0, glints = [];

  function ring(c, d, wobble) {
    c.beginPath();
    for (let i = 0; i <= RAYS; i++) {
      const ray = chart[i % RAYS], away = Math.min(FAR - 0.01, Math.max(0, d + (wobble ? wobble((i / RAYS) * Math.PI * 2) : 0)));
      const at = away / STEP, j = Math.floor(at), r = ray.at[j] + (ray.at[j + 1] - ray.at[j]) * (at - j);
      c.lineTo(ray.cos * r * U, ray.sin * r * U);
    }
  }

  return {
    chart(geo) {
      chart = survey(geo);
      glints = Array.from({ length: 16 }, (_, i) => ({ ray: Math.floor(noise(i + 900) * RAYS), level: 5 + Math.floor(noise(i + 950) * 26) }));
    },
    /** scale: canvas pixels per board unit. x, y: canvas position of the board's middle. */
    size(width, height, scale, x, y) {
      canvas.width = width;
      canvas.height = height;
      [k, ox, oy] = [scale, x, y];
      base.width = Math.ceil(width / 2);
      base.height = Math.ceil(height / 2);
      const b = base.getContext("2d");
      b.fillStyle = depthColor(FAR);
      b.fillRect(0, 0, base.width, base.height);
      b.setTransform(k / 2, 0, 0, k / 2, ox / 2, oy / 2);
      for (let d = FAR - 0.05; d > 0; d -= 0.05) {
        b.fillStyle = depthColor(d);
        ring(b, d);
        b.fill();
      }
    },
    draw(t) {
      if (!chart) return;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = 1;
      g.drawImage(base, 0, 0, canvas.width, canvas.height);
      g.setTransform(k, 0, 0, k, ox, oy);
      g.lineCap = g.lineJoin = "round";

      // Two nets of light sliding past each other, brighter in the shallows
      const light = (alpha) => [[1.5, 9, 5], [2.1, -7, 6]].forEach(([size, vx, vy]) => {
        net.setTransform(new DOMMatrix([size, 0, 0, size, t * vx, t * vy]));
        g.fillStyle = net;
        g.globalAlpha = alpha;
        g.fillRect(-ox / k, -oy / k, canvas.width / k, canvas.height / k);
      });
      light(0.05);
      g.save();
      ring(g, 1.15);
      g.clip();
      light(0.17);
      g.restore();

      // Swells travel in from deep water, brighten, then fade at the beach
      for (let i = 0; i < 4; i++) {
        const p = (t * 0.055 + i / 4) % 1, d = 2.9 - 2.5 * p ** 0.85;
        const wobble = (a) => 0.07 * Math.sin(a * 7 + t * 0.7 + i * 2) + 0.04 * Math.sin(a * 15 - t + i);
        g.setLineDash([150 + i * 30, 85, 60, 120, 210, 95]);
        g.lineDashOffset = i * 170 + t * 5;
        const fade = Math.sin(p * Math.PI) ** 0.8;
        ring(g, d + 0.07, wobble);
        g.strokeStyle = "#0a4a5f"; g.globalAlpha = fade * 0.22; g.lineWidth = 9 + p * 6; g.stroke();
        ring(g, d, wobble);
        g.strokeStyle = "#e6fffb"; g.globalAlpha = fade * 0.6; g.lineWidth = 2.5 + p * 4; g.stroke();
      }
      g.setLineDash([]);

      // Foam washing up and back
      const wash = (a) => 0.05 * Math.sin(t * 1.1 + a * 2) + 0.025 * Math.sin(a * 23 + t * 0.8);
      g.strokeStyle = "#eafffb";
      ring(g, 0.4, wash); g.globalAlpha = 0.28; g.lineWidth = 26; g.stroke();
      ring(g, 0.3, wash); g.globalAlpha = 0.92; g.lineWidth = 13; g.stroke();

      g.fillStyle = "#ffffff";
      glints.forEach(({ ray, level }, i) => {
        const s = Math.max(0, Math.sin(t * 1.3 + i * 2.4)) ** 6 * 11;
        if (s < 0.5) return;
        const { cos, sin, at } = chart[ray], x = cos * at[level] * U, y = sin * at[level] * U;
        g.globalAlpha = 0.9;
        g.beginPath();
        [[0, -s], [s * 0.16, -s * 0.16], [s, 0], [s * 0.16, s * 0.16], [0, s], [-s * 0.16, s * 0.16], [-s, 0], [-s * 0.16, -s * 0.16]].forEach(([u, v]) => g.lineTo(x + u, y + v));
        g.fill();
      });
      g.globalAlpha = 1;
    },
  };
}
