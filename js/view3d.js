import * as T from "../vendor/three.min.js";
import { PIPS } from "./board.js";
import { COLORS, GLYPHS, STRIPES } from "./art.js";
import { noise, sheepPose } from "./life.js";
import { heatColor } from "./view2d.js";

const SEA = "#0f6079";
const TOP = 0.3; // height of the land surface
const INK = "#0b2f3c";
const FONT = "Gabarito, system-ui, sans-serif";
const MAP = 30; // world width covered by the shoreline map

/* Low poly parts, painted with vertex colours and merged into one mesh.
   sway is how far the wind bends a part, growing with height. */
function part(geometry, color, x = 0, y = 0, z = 0, { scale = [1, 1, 1], turn = 0, sway = 0 } = {}) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  g.deleteAttribute("uv");
  g.scale(...scale).rotateY(turn).translate(x, y, z);
  const c = new T.Color(color), n = g.attributes.position.count;
  g.setAttribute("color", new T.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
  g.setAttribute("sway", new T.Float32BufferAttribute(Array.from({ length: n }, (_, i) => sway * Math.max(0, g.attributes.position.getY(i)) ** 1.5), 1));
  return g;
}
const cyl = (a, b, h, n) => new T.CylinderGeometry(a, b, h, n);
const cone = (r, h, n) => new T.ConeGeometry(r, h, n);
const box = (x, y, z) => new T.BoxGeometry(x, y, z);
const ball = (r, detail = 1) => new T.IcosahedronGeometry(r, detail);
const merge = (parts) => T.mergeGeometries(parts);

const ring = (n, r, offset = 0) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2 + offset;
  return [Math.cos(a) * r, Math.sin(a) * r, i];
});

const MILL = [-0.45, -0.46], CHIMNEY = [0.36, 0.6, -0.5];

const PROPS = {
  wood: () => [...ring(11, 0.68, 0.2), ...ring(6, 0.47, 0.5)].flatMap(([x, z, i]) => {
    const s = 0.85 + noise(i + x) * 0.45, sway = 0.17;
    const trunk = part(cyl(0.022, 0.03, 0.14, 5), "#6b4323", x, 0.06, z);
    if (i % 4 === 1) return [trunk, part(ball(0.12 * s, 0), "#3f8f4a", x - 0.03, 0.2 * s, z, { sway, turn: i }), part(ball(0.1 * s, 0), "#69b35f", x + 0.03, 0.3 * s, z, { sway, turn: i + 1 })];
    return [trunk, part(cone(0.14 * s, 0.22 * s, 7), "#245f38", x, 0.18 * s, z, { sway, turn: i }),
      part(cone(0.115 * s, 0.2 * s, 7), "#33804b", x, 0.3 * s, z, { sway, turn: i + 1 }), part(cone(0.08 * s, 0.18 * s, 7), "#5cae69", x, 0.42 * s, z, { sway, turn: i + 2 })];
  }),
  sheep: () => [part(ball(0.2), "#97c64d", -0.32, -0.04, -0.55, { scale: [1.6, 0.5, 1] }), part(ball(0.2), "#97c64d", 0.5, -0.05, 0.42, { scale: [1.3, 0.4, 1.3] }),
    part(cyl(0.17, 0.17, 0.02, 9), "#5fb7cf", -0.62, 0.005, 0.1, { scale: [0.8, 1, 1.2] }),
    ...Array.from({ length: 34 }, (_, i) => {
      const a = noise(i) * 6.28, r = 0.44 + noise(i + 40) * 0.34, x = Math.cos(a) * r, z = Math.sin(a) * r;
      return i % 5 ? part(cone(0.02, 0.1, 3), "#7fb436", x, 0.05, z, { sway: 0.9, turn: i }) : part(ball(0.022, 0), i % 2 ? "#ffffff" : "#ffb7d8", x, 0.05, z);
    })],
  wheat: () => [...Array.from({ length: 13 }, (_, i) => (i - 6) * 0.125).flatMap((x, i) => {
    const half = 0.84 - Math.abs(x) * 0.5;
    return Array.from({ length: 15 }, (_, k) => (k - 7) * 0.115 + (i % 2) * 0.05)
      .filter((z) => Math.abs(x) < 0.66 && Math.abs(z) < half - 0.09 && Math.abs(x) * 0.5 + Math.abs(z) * 0.866 < 0.67 && Math.hypot(x, z) > 0.42 && Math.hypot(x - MILL[0], z - MILL[1]) > 0.19)
      .flatMap((z, k) => {
        const h = 0.17 + noise(i * 17 + k) * 0.07;
        return [part(cone(0.03, h, 3), "#d3981c", x, h / 2, z, { sway: 0.62, turn: k }),
          part(cone(0.036, 0.13, 4), k % 2 ? "#ffe07a" : "#f6c63f", x, h + 0.02, z, { sway: 0.62, turn: k })];
      });
  }), part(cyl(0.075, 0.13, 0.4, 7), "#fff6e2", MILL[0], 0.2, MILL[1]), part(cone(0.105, 0.14, 7), "#c8321f", MILL[0], 0.47, MILL[1]), part(box(0.07, 0.11, 0.03), "#6b4323", MILL[0], 0.05, MILL[1] + 0.115)],
  brick: () => [[-0.42, -0.44, 0.22, 0.46], [0.66, 0.06, 0.17, 0.32], [-0.64, 0.2, 0.16, 0.26]].flatMap(([x, z, r, h], i) => [
    part(cyl(r * 0.85, r * 1.15, h * 0.4, 7), "#a94a25", x, h * 0.2, z, { turn: i }),
    part(cyl(r * 0.74, r * 0.85, h * 0.25, 7), "#f0a077", x, h * 0.52, z, { turn: i }),
    part(cyl(r * 0.6, r * 0.74, h * 0.35, 7), "#cc6a40", x, h * 0.82, z, { turn: i }),
  ]).concat([part(ball(0.23), "#d9774a", 0.2, 0, -0.5, { scale: [1, 1.15, 1] }), part(cyl(0.05, 0.065, 0.56, 6), "#8c3c1c", CHIMNEY[0], 0.28, CHIMNEY[2]), part(cyl(0.07, 0.07, 0.05, 6), "#f0a077", CHIMNEY[0], 0.57, CHIMNEY[2]),
    part(cyl(0.085, 0.085, 0.05, 8).rotateX(Math.PI / 2), "#ffb13d", 0.2, 0.08, -0.285)],
  [[0.2, 0.6], [0.36, 0.6], [0.28, 0.6, 0.11], [-0.26, 0.62], [-0.1, 0.66], [-0.18, 0.64, 0.11], [0.5, 0.42]].map(([x, z, y = 0.04]) => part(box(0.14, 0.07, 0.09), "#f0a077", x, y, z))),
  ore: () => [[-0.05, -0.55, 0.32, 0.78], [-0.5, -0.3, 0.27, 0.54], [0.48, -0.36, 0.29, 0.64], [0.64, 0.2, 0.19, 0.34], [-0.62, 0.26, 0.2, 0.38], [0.02, 0.66, 0.17, 0.22]].flatMap(([x, z, r, h], i) => [
    part(cone(r, h, 6), i % 2 ? "#6d7a92" : "#7f8ba2", x, h / 2, z, { turn: i }),
    part(cone(r * 0.6, h * 0.42, 5), "#98a4b8", x + r * 0.45, h * 0.2, z + r * 0.35, { turn: i * 2 }),
    part(cone(r * 0.47, h * 0.46, 6), "#ffffff", x, h * 0.785, z, { turn: i })])
    .concat([[-0.25, 0.55, 0.2], [0.38, 0.52, 0.22], [0.7, -0.1, 0.14], [-0.72, 0, 0.13], [0.2, -0.3, 0.17]].map(([x, z, r]) => part(ball(r), "#f3f7fb", x, -0.02, z, { scale: [1.2, 0.3, 0.9] }))),
  desert: () => [part(ball(0.4), "#dcbd78", -0.3, -0.06, 0.3, { scale: [1.2, 0.4, 0.8] }), part(ball(0.4), "#d3b069", 0.32, -0.06, -0.3, { scale: [1.1, 0.45, 0.8] }),
    part(ball(0.11, 0), "#a88350", -0.1, 0.04, -0.62), part(ball(0.08, 0), "#8f6c36", 0.06, 0.03, -0.66),
    ...[[-0.45, -0.35], [0.5, 0.3]].flatMap(([x, z]) => [part(cyl(0.05, 0.055, 0.42, 7), "#4d8a55", x, 0.2, z), part(ball(0.05), "#69a86c", x, 0.41, z), part(ball(0.03, 0), "#ff8fb5", x, 0.47, z),
      part(box(0.2, 0.06, 0.06), "#4d8a55", x + 0.08, 0.2, z), part(cyl(0.035, 0.035, 0.16, 6), "#4d8a55", x + 0.17, 0.27, z)])],
};

/* Ships. Bow points along +x, waterline at y 0. */
function hull(length, width, height, color, deck, square = false) {
  const outline = square ? [[-0.5, -0.5], [-0.5, 0.5], [0.5, 0.5], [0.5, -0.5]] : [[-0.5, -0.32], [-0.5, 0.32], [-0.1, 0.5], [0.22, 0.42], [0.55, 0], [0.22, -0.42], [-0.1, -0.5]];
  const p = outline.map(([x, z]) => [x * length, z * width]);
  const side = [], top = [];
  p.forEach(([x, z], i) => {
    const [u, v] = p[(i + 1) % p.length], k = 0.72;
    side.push(x * k, -0.08, z * k, u * k, -0.08, v * k, u, height, v, x * k, -0.08, z * k, u, height, v, x, height, z);
    top.push(0, height - 0.03, 0, x, height - 0.03, z, u, height - 0.03, v);
  });
  const geometry = (list) => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(list, 3)); g.computeVertexNormals(); return g; };
  return [part(geometry(side), color), part(geometry(top), deck)];
}
const pole = (x, h) => part(cyl(0.02, 0.026, h, 5), "#5a3a1c", x, h / 2, 0);
function sail(x, y, w, h, colors) { // a belly of wind, in horizontal bands
  return colors.map((c, i) => {
    const band = h / colors.length, g = new T.PlaneGeometry(w, band, 5, 1), a = g.attributes.position;
    for (let k = 0; k < a.count; k++) a.setZ(k, 0.13 * Math.cos((a.getX(k) / w) * Math.PI));
    return part(g, c, x, y + h / 2 - band * (i + 0.5), 0, { turn: Math.PI / 2 });
  });
}
const jib = (x0, x1, y0, y1, color) => {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute([x0, y0, 0, x1, y0, 0, x0, y1, 0], 3));
  g.computeVertexNormals();
  return part(g, color);
};
const SHIPS = {
  wood: () => [-0.2, -0.1, 0, 0.1, 0.2].map((z) => part(cyl(0.055, 0.055, 1.15, 7).rotateZ(Math.PI / 2), "#94602f", 0, 0.03, z))
    .concat([[0.28, 0.14, -0.1], [0.28, 0.14, 0.02], [0.28, 0.14, 0.14], [0.28, 0.24, -0.04], [0.28, 0.24, 0.08]].map(([x, y, z]) => part(cyl(0.058, 0.058, 0.44, 7).rotateZ(Math.PI / 2), "#b8834a", x, y, z)),
      pole(-0.2, 0.72), sail(-0.17, 0.46, 0.5, 0.4, ["#3b8550", "#ffffff", "#3b8550"])),
  brick: () => [...hull(1.05, 0.5, 0.15, "#6b4a3a", "#a07a5a", true), pole(-0.3, 0.72), ...sail(-0.27, 0.48, 0.46, 0.36, ["#c9653d", "#ffffff", "#c9653d"]),
    ...[[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0.5, 0, 1], [1.5, 0, 1], [0.5, 1, 1], [1.5, 1, 1], [1, 0.5, 2]].map(([a, b, c = 0]) => part(box(0.17, 0.08, 0.15), c % 2 ? "#e8875a" : "#c9582f", 0.02 + a * 0.18, 0.17 + c * 0.085, -0.09 + b * 0.17))],
  wheat: () => [...hull(1.15, 0.46, 0.16, "#b9772c", "#e2b06a"), pole(0, 0.82), jib(0.03, 0.46, 0.24, 0.8, "#f1c244"), jib(-0.03, -0.44, 0.24, 0.72, "#ffe28a"),
    ...[[-0.38, 0], [-0.2, 0.1], [-0.2, -0.1], [0.24, 0.08], [0.24, -0.1]].map(([x, z]) => part(cyl(0.075, 0.075, 0.13, 8).rotateX(Math.PI / 2), "#eebf45", x, 0.21, z))],
  sheep: () => [...hull(1.15, 0.5, 0.15, "#5d8f3a", "#b9dd7a"), pole(-0.34, 0.76), jib(-0.31, 0.12, 0.36, 0.74, "#a9d35f"),
    ...[-0.18, 0.18].flatMap((z) => [part(box(0.62, 0.025, 0.02), "#fff6df", 0.02, 0.26, z), ...[-0.26, -0.08, 0.1, 0.3].map((x) => part(box(0.025, 0.15, 0.025), "#fff6df", x, 0.2, z))]),
    ...[[-0.12, 0.04], [0.14, -0.04]].flatMap(([x, z]) => [part(ball(0.095), "#ffffff", x, 0.25, z, { scale: [1.25, 0.9, 1] }), part(ball(0.045), "#2b3440", x + 0.13, 0.28, z)])],
  ore: () => [...hull(1.2, 0.48, 0.17, "#4d5a70", "#8c97a8"), part(cyl(0.075, 0.085, 0.34, 8), "#c8321f", -0.38, 0.32, 0), part(cyl(0.079, 0.079, 0.07, 8), "#ffffff", -0.38, 0.4, 0), part(box(0.2, 0.16, 0.26), "#e8edf3", -0.18, 0.23, 0),
    ...[[0.1, 0.07, 0.13], [0.26, -0.06, 0.12], [0.2, 0.05, 0.1, 0.32], [0.38, 0.04, 0.08]].map(([x, z, r, y = 0.2]) => part(ball(r, 0), y > 0.3 ? "#b9c2d0" : "#7f8ba2", x, y, z)),
    part(box(0.03, 0.5, 0.03), "#333e50", 0.02, 0.38, -0.12), part(box(0.42, 0.03, 0.03), "#333e50", 0.2, 0.62, -0.12)],
  any: (color) => [...hull(1.25, 0.5, 0.18, "#8a5527", "#c08a50"), part(box(0.24, 0.14, 0.36), "#724318", -0.48, 0.24, 0), pole(-0.16, 0.95), pole(0.26, 0.74),
    ...sail(-0.13, 0.6, 0.56, 0.5, [color, "#ffffff", color, "#ffffff"]), ...sail(0.29, 0.5, 0.4, 0.34, [color, "#ffffff", color]), jib(-0.16, -0.36, 0.88, 0.96, color),
    ...[[0.06, 0.12, "#e0a45c"], [0.08, -0.12, "#c9853f"], [0.42, 0, "#e0a45c"]].map(([x, z, c]) => part(box(0.12, 0.11, 0.12), c, x, 0.21, z))],
};

function sign(size, draw) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  draw(c.getContext("2d"), size);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const disc = (g, s, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(s / 2, s / 2, r, 0, 7); g.fill(); };
const word = (g, text, x, y, px, color) => {
  g.fillStyle = color; g.font = `800 ${px}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillText(text, x, y);
};
const numberSign = (n) => sign(256, (g, s) => {
  const hot = n === 6 || n === 8, color = hot ? "#fff" : INK;
  disc(g, s, s / 2, hot ? "#fff" : INK);
  disc(g, s, s / 2 - 9, hot ? "#c8321f" : "#fff");
  word(g, n, s / 2, s * 0.655, s * 0.63, color);
  for (let i = 0; i < PIPS[n]; i++) { g.beginPath(); g.arc(s / 2 + (i - (PIPS[n] - 1) / 2) * 30, s * 0.81, 12, 0, 7); g.fill(); }
});
const portSign = (type) => sign(256, (g, s) => {
  disc(g, s, s / 2 - 2, INK);
  disc(g, s, s / 2 - 10, type === "any" ? "#fff" : COLORS[type]);
  disc(g, s, s / 2 - 28, "#fff");
  g.save(); g.translate(s * 0.325, s * 0.13); g.scale(3.7, 3.7);
  GLYPHS[type].forEach(([d, color]) => {
    const p = new Path2D(d);
    if (color === "stroke") { g.strokeStyle = INK; g.lineWidth = 3; g.lineCap = "round"; g.stroke(p); } else {
      g.fillStyle = color; g.fill(p);
      if (color === "#ffffff") { g.strokeStyle = "#2b3440"; g.lineWidth = 1; g.stroke(p); }
    }
  });
  g.restore();
  word(g, type === "any" ? "3:1" : "2:1", s / 2, s * 0.8, s * 0.31, INK);
});
const pinSign = (n) => sign(128, (g, s) => { disc(g, s, 62, INK); disc(g, s, 52, "#ffd45e"); word(g, n, s / 2, s * 0.7, 78, INK); });

export function createView3D(host, stage, onPick) {
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  host.append(renderer.domElement);

  const scene = new T.Scene();
  scene.background = new T.Color(SEA);
  scene.fog = new T.Fog(SEA, 26, 60);
  const camera = new T.PerspectiveCamera(32, 1, 0.1, 200);
  scene.add(new T.HemisphereLight("#eaf8ff", "#6d8a80", 1.75));
  const sun = new T.DirectionalLight("#ffe9c4", 2.8);
  sun.position.set(-8, 11, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 });
  sun.shadow.normalBias = 0.03;
  scene.add(sun);

  /* Materials. The wind here matches wind() in life.js. */
  const time = { value: 0 };
  const shoreMap = { value: null };
  const paint = (extra = {}) => new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, ...extra });
  const land = paint();
  land.onBeforeCompile = (s) => {
    s.uniforms.time = time;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float sway;\nuniform float time;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vec2 spot = (modelMatrix * vec4(position, 1.0)).xz;
        float gust = 0.3 + 0.55 * sin(spot.x * 0.9 + spot.y * 0.35 - time * 1.5) + 0.22 * sin(spot.x * 2.3 - spot.y - time * 2.9);
        transformed.x += sway * gust;
        transformed.z += sway * gust * 0.25;
        transformed.y -= sway * gust * gust * 0.2;`);
  };
  const boatPaint = paint({ side: T.DoubleSide });
  const tokenSide = new T.MeshStandardMaterial({ color: "#d9c9a4", roughness: 0.8 });
  const wood = new T.MeshStandardMaterial({ color: "#8a5c36", flatShading: true });
  const sandMaterial = new T.MeshStandardMaterial({ color: "#eed59c", flatShading: true });
  const puffMaterial = new T.MeshStandardMaterial({ color: "#fff6ee", flatShading: true, transparent: true, opacity: 0.85 });
  const shade = new T.MeshBasicMaterial({ color: "#2f5512", transparent: true, opacity: 0.32, depthWrite: false });
  const gullMaterial = new T.MeshBasicMaterial({ color: "#ffffff", side: T.DoubleSide });

  /* Shared shapes */
  const props = Object.fromEntries(Object.entries(PROPS).map(([k, make]) => [k, merge([
    part(cyl(0.97, 0.99, 0.1, 6), "#f0dba6", 0, -0.09, 0), part(cyl(0.88, 0.92, 0.08, 6), COLORS[k], 0, -0.04, 0), ...make()])]));
  const ships = Object.fromEntries(Object.keys(SHIPS).filter((k) => k !== "any").map((k) => [k, merge(SHIPS[k]())]));
  STRIPES.forEach((c, i) => { ships[`any${i}`] = merge(SHIPS.any(c)); });
  const wool = merge([part(ball(0.095), "#ffffff", 0, 0.13, 0, { scale: [1.35, 0.95, 1] }), part(ball(0.05), "#ffffff", -0.1, 0.17, 0), part(ball(0.055), "#f1f5f6", 0.05, 0.19, 0),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([u, v]) => part(box(0.022, 0.09, 0.022), "#2b3440", u * 0.065, 0.045, v * 0.04))]);
  const face = merge([part(ball(0.047), "#2b3440", 0.045, 0, 0, { scale: [1.25, 1, 0.9] }), part(ball(0.035), "#ffffff", 0.01, 0.04, 0), ...[-1, 1].map((v) => part(box(0.02, 0.015, 0.05), "#2b3440", 0.02, 0.02, v * 0.05))]);
  const blades = merge([0, 1, 2, 3].flatMap((i) => [part(box(0.018, 0.27, 0.015).translate(0, 0.135, 0).rotateZ((i * Math.PI) / 2), "#6b4323"), part(box(0.07, 0.19, 0.008).translate(0.045, 0.165, 0).rotateZ((i * Math.PI) / 2), "#fffaf0")]));
  const weed = merge([part(ball(0.07, 0), "#a37a3a"), part(ball(0.066, 0), "#7d5826", 0, 0, 0, { turn: 0.6 })]);
  const puff = ball(0.07, 1);
  const patch = new T.CircleGeometry(0.12, 12).rotateX(-Math.PI / 2);
  const tokenGeo = cyl(0.43, 0.43, 0.07, 32).rotateY(Math.PI / 2); // turns the number upright
  const signGeo = new T.CircleGeometry(0.5, 32);
  const numbers = {}, signs = {};

  const flakes = new T.BufferGeometry();
  flakes.setAttribute("position", new T.Float32BufferAttribute(Array.from({ length: 70 }, (_, i) => {
    const a = noise(i) * 6.28, r = Math.sqrt(noise(i + 200)) * 0.78;
    return [Math.cos(a) * r, noise(i + 400) * 1.25, Math.sin(a) * r];
  }).flat(), 3));
  const flakeMaterial = new T.PointsMaterial({ color: "#ffffff", size: 0.05, transparent: true, depthWrite: false });
  flakeMaterial.map = sign(32, (g, s) => disc(g, s, 15, "#fff"));
  flakeMaterial.onBeforeCompile = (s) => {
    s.uniforms.time = time;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float time;").replace("#include <begin_vertex>", `#include <begin_vertex>
      transformed.y = mod(position.y - time * (0.16 + fract(position.x * 7.0) * 0.1), 1.25);
      transformed.x += sin(time * 0.9 + position.z * 9.0) * 0.07;
      transformed.z += cos(time * 0.7 + position.x * 9.0) * 0.05;`);
  };

  const sea = new T.Mesh(new T.PlaneGeometry(90, 90, 110, 110).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: "#ffffff", flatShading: true, roughness: 0.5 }));
  sea.material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { time, shore: shoreMap });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float time;\nvarying vec2 vSea;").replace("#include <begin_vertex>", `#include <begin_vertex>
      vSea = position.xz;
      transformed.y += sin(position.x * 0.9 + time) * 0.045 + sin(position.z * 1.3 - time * 0.8 + position.x) * 0.045 - 0.05;`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float time;\nuniform sampler2D shore;\nvarying vec2 vSea;").replace("#include <color_fragment>", `
      float away = texture2D(shore, vSea / ${MAP.toFixed(1)} + 0.5).r * 4.0;
      float wobble = sin(vSea.x * 3.1 + time) * 0.05 + sin(vSea.y * 3.7 - time * 0.8) * 0.05;
      vec3 water = mix(vec3(0.075, 0.45, 0.47), vec3(0.012, 0.21, 0.29), smoothstep(0.35, 1.5, away + wobble));
      water = mix(water, vec3(0.005, 0.125, 0.19), smoothstep(1.3, 3.6, away + wobble * 2.0));
      float roll = fract(time * 0.13);
      float foam = smoothstep(0.13, 0.03, abs(away - 0.44 - wobble - 0.04 * sin(time * 1.2)));
      foam = max(foam, smoothstep(0.045, 0.0, abs(away - mix(1.35, 0.5, roll) - wobble)) * sin(roll * 3.1416) * 0.65);
      diffuseColor.rgb = mix(water, vec3(0.8, 0.95, 0.94), foam);`);
  };
  sea.receiveShadow = true;
  scene.add(sea);

  /** Distance from the coast, baked once per board shape. */
  function bakeShore() {
    const n = 256, data = new Uint8Array(n * n * 4);
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) / n - 0.5) * MAP, z = ((j + 0.5) / n - 0.5) * MAP;
        let d = 9;
        for (const h of geo.hexes) {
          const u = x - h.x, v = z - h.y;
          d = Math.min(d, Math.max(Math.abs(u), Math.abs(u * 0.5 + v * 0.866), Math.abs(v * 0.866 - u * 0.5)) - 0.866);
        }
        data[(j * n + i) * 4] = Math.min(255, Math.max(0, d) * 63.75);
      }
    }
    shoreMap.value?.dispose();
    shoreMap.value = new T.DataTexture(data, n, n);
    Object.assign(shoreMap.value, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, needsUpdate: true });
  }

  const wing = new T.BufferGeometry();
  wing.setAttribute("position", new T.Float32BufferAttribute([0, 0, -0.045, 0, 0, 0.05, 0.13, 0.035, -0.055, 0, 0, 0.05, 0.13, 0.035, 0.015, 0.13, 0.035, -0.055, 0.13, 0.035, -0.055, 0.13, 0.035, 0.015, 0.29, 0, 0.05], 3));
  const bodyGeo = merge([part(ball(0.035), "#ffffff", 0, 0, 0, { scale: [0.9, 0.8, 2.4] }), part(cone(0.012, 0.04, 4).rotateX(-Math.PI / 2), "#f0a01e", 0, 0, -0.1)]);
  const gulls = [0, 1, 2].map((i) => {
    const bird = new T.Group(), wings = [1, -1].map((side) => { const w = new T.Mesh(wing, gullMaterial); w.scale.x = side; bird.add(w); return w; });
    bird.add(new T.Mesh(bodyGeo, new T.MeshBasicMaterial({ vertexColors: true })));
    scene.add(bird);
    return { bird, wings, i };
  });

  const controls = new T.OrbitControls(camera, stage);
  Object.assign(controls, { enablePan: false, enableDamping: true, dampingFactor: 0.09, minPolarAngle: 0.05, maxPolarAngle: 1.25, enabled: false });

  const world = new T.Group(), marks = new T.Group(), dummy = new T.Object3D();
  scene.add(world, marks);
  let reach = 5;
  let geo, tiles = [], tokens = [], facing = [], boats = [], movers = [];
  let dealt = 0, running = 0, loops = 0, motion = true, fitted = "", lastMove = 0, lastFrame = 0, clock = 0;

  /* Slow phones step down to a lighter picture. 45 ms leaves room for Low Power Mode, which caps at 30 fps. */
  const LIGHTER = [[1.5, 1024], [1, 512]];
  let lastTick = 0, ticks = 0, spent = 0;
  function watchSpeed(now) {
    const gap = now - lastTick;
    lastTick = now;
    if (!LIGHTER.length || gap > 1000) { ticks = spent = 0; return; }
    spent += Math.min(gap, 100); // one long hitch is not a slow phone
    if (++ticks < 40) return;
    const slow = spent / ticks > 45;
    ticks = spent = 0;
    if (!slow) return;
    const [ratio, shadow] = LIGHTER.shift();
    renderer.setPixelRatio(Math.min(devicePixelRatio, ratio));
    sun.shadow.mapSize.set(shadow, shadow);
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
    lastMove = now;
  }
  controls.addEventListener("change", () => { lastMove = performance.now(); });

  const mesh = (g, m, shadow = true) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = shadow; return o; };
  const shared = new Set([...Object.values(props), ...Object.values(ships), wool, face, blades, weed, puff, patch, flakes, tokenGeo, signGeo]);
  const clear = (group) => {
    group.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !shared.has(o.geometry)) o.geometry.dispose(); });
    group.clear();
  };

  function fit(reset) {
    const W = host.clientWidth, H = host.clientHeight;
    if (!W || !H || !geo) return;
    const a = host.getBoundingClientRect(), b = stage.getBoundingClientRect();
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.setViewOffset(W, H, a.left + W / 2 - (b.left + b.width / 2), a.top + H / 2 - (b.top + b.height / 2), W, H);
    const wide = Math.max(...geo.ports.map((p) => Math.abs(p.x))) + 0.7, deep = Math.max(...geo.ports.map((p) => Math.abs(p.y))) + 0.75;
    const tan = Math.tan((camera.fov * Math.PI) / 360) / (H / 2); // world units per pixel at distance 1
    const distance = Math.max(wide / (tan * b.width / 2) + deep * 0.4, (deep * 0.9) / (tan * b.height / 2) + deep * 0.3);
    Object.assign(scene.fog, { near: distance * 1.15, far: distance * 2.4 });
    controls.minDistance = distance * 0.25;
    controls.maxDistance = distance * 1.5;
    const direction = reset ? new T.Vector3(0, 1, 0.82) : camera.position.clone().sub(controls.target);
    camera.position.copy(controls.target).add(direction.setLength(distance));
    camera.updateProjectionMatrix();
    controls.update();
  }

  /* Each mover is a function of time, called every frame. */
  function flock(group, n) {
    const homes = ring(5, 0.61, 0.45);
    const [bodies, heads, shades] = [[wool, land], [face, land], [patch, shade]].map(([g, m]) => { const o = new T.InstancedMesh(g, m, homes.length); o.frustumCulled = false; o.receiveShadow = m === land; group.add(o); return o; });
    movers.push((t) => {
      homes.forEach(([x, z, i]) => {
        const p = sheepPose(n * 5 + i, t), way = -Math.atan2(z, x) - Math.PI / 2, yaw = way + (1 - p.turn) * Math.PI;
        const px = x + Math.cos(way) * p.away * 0.2, pz = z - Math.sin(way) * p.away * 0.2;
        dummy.scale.setScalar(1.15);
        dummy.rotation.set(0, yaw, 0, "YXZ");
        dummy.position.set(px, p.step * 0.02, pz);
        dummy.updateMatrix();
        bodies.setMatrixAt(i, dummy.matrix);
        dummy.position.set(px + Math.cos(yaw) * 0.13, 0.21 - p.head * 0.125, pz - Math.sin(yaw) * 0.13);
        dummy.rotation.set(0, yaw, -0.1 - p.head * 0.8, "YXZ");
        dummy.updateMatrix();
        heads.setMatrixAt(i, dummy.matrix);
        dummy.position.set(px, 0.012, pz);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        shades.setMatrixAt(i, dummy.matrix);
      });
      [bodies, heads, shades].forEach((o) => { o.instanceMatrix.needsUpdate = true; });
    });
  }
  function smoke(group, [x, y, z], n, size = 1) {
    const puffs = new T.InstancedMesh(puff, puffMaterial, 5);
    puffs.frustumCulled = false;
    group.add(puffs);
    movers.push((t) => {
      for (let i = 0; i < 5; i++) {
        const up = (t * 0.17 + i / 5 + n * 0.13) % 1;
        dummy.position.set(x + up * 0.24 * size, y + up * 0.55 * size, z + Math.sin(up * 6 + n) * 0.04);
        dummy.rotation.set(up * 2, i, 0);
        dummy.scale.setScalar(Math.max(0.001, Math.sin(Math.min(1, up * 1.15) * Math.PI) ** 0.7 * (0.6 + up * 0.8) * size));
        dummy.updateMatrix();
        puffs.setMatrixAt(i, dummy.matrix);
      }
      puffs.instanceMatrix.needsUpdate = true;
    });
  }
  function liven(group, type, n) {
    if (type === "sheep") flock(group, n);
    if (type === "brick") smoke(group, CHIMNEY, n);
    if (type === "ore") { const s = new T.Points(flakes, flakeMaterial); s.rotation.y = n; s.frustumCulled = false; group.add(s); }
    if (type === "wheat") {
      const wheel = mesh(blades, land);
      wheel.position.set(MILL[0], 0.41, MILL[1] + 0.12);
      group.add(wheel);
      movers.push((t) => { wheel.rotation.z = -t * 0.9 - n; });
    }
    if (type === "desert") {
      const roller = mesh(weed, land, false);
      group.add(roller);
      movers.push((t) => {
        const go = (t * 0.09 + n * 0.37) % 1;
        roller.position.set(-0.58 + go * 1.16, 0.08 + Math.abs(Math.sin(go * 22)) * 0.09, 0.56);
        roller.rotation.z = -go * 17;
        roller.scale.setScalar(Math.max(0.001, Math.min(1, go * 9, (1 - go) * 9)));
      });
    }
  }

  function setBoard(nextGeo, board, animate) {
    const newShape = geo !== nextGeo;
    geo = nextGeo;
    clear(world);
    [tokens, facing, boats, movers] = [[], [], [], []];
    if (newShape) { bakeShore(); reach = Math.max(...geo.ports.map((p) => Math.hypot(p.x, p.y))); }

    geo.hexes.forEach((h) => {
      const beach = mesh(cyl(1.13, 1.32, 0.2, 6), sandMaterial);
      beach.position.set(h.x, 0.06, h.y);
      world.add(beach);
    });
    tiles = geo.hexes.map((h, i) => {
      const t = board.tiles[i], group = new T.Group();
      group.position.set(h.x, TOP, h.y);
      group.userData = { resource: t.resource, lift: 0, delay: i * 28 };
      group.add(mesh(props[t.resource], land));
      liven(group, t.resource, i);
      if (t.number) {
        numbers[t.number] ??= new T.MeshBasicMaterial({ map: numberSign(t.number) });
        const token = mesh(tokenGeo, [tokenSide, numbers[t.number], tokenSide]);
        token.position.y = 0.34;
        token.rotation.order = "YXZ";
        group.add(token);
        tokens.push(token);
      }
      world.add(group);
      return group;
    });
    let any = 0;
    geo.ports.forEach((p, i) => {
      const type = board.ports[i], boat = new T.Group();
      boat.position.set(p.x, 0, p.y);
      boat.rotation.y = -p.angle + Math.PI / 2 + (Math.sin(p.angle) > 0.1 ? Math.PI : 0);
      boat.add(mesh(ships[type === "any" ? `any${any++ % STRIPES.length}` : type], boatPaint));
      if (type === "ore") smoke(boat, [-0.38, 0.52, 0], i, 0.7);
      signs[type] ??= new T.MeshBasicMaterial({ map: portSign(type), side: T.DoubleSide, transparent: true });
      const label = mesh(signGeo, signs[type], false);
      label.scale.setScalar(0.68);
      label.position.set(p.x, type === "any" ? 1.62 : 1.42, p.y);
      facing.push(label);
      boats.push(boat);
      world.add(boat, label);
      p.ends.forEach((id) => {
        const c = geo.corners[id], dx = (p.x - c.x) * 0.55, dz = (p.y - c.y) * 0.55, long = Math.hypot(dx, dz);
        const pier = new T.Group();
        for (let k = 0; k < 6; k++) { const plank = mesh(box(0.2, 0.035, long / 6 - 0.025), wood); plank.position.set(0, 0.2, (k + 0.5) * (long / 6)); pier.add(plank); }
        [-0.08, 0.08].forEach((x) => { const post = mesh(cyl(0.022, 0.022, 0.36, 5), wood); post.position.set(x, 0.13, long); pier.add(post); });
        pier.position.set(c.x, 0, c.y);
        pier.rotation.y = Math.atan2(dx, dz);
        world.add(pier);
      });
    });
    dealt = animate && motion ? performance.now() : -1e6;
    lastMove = performance.now();
    if (newShape) fit(true);
  }

  function setOverlay({ spots = [], dots = false, heat = null, house = null, lit = null }) {
    const lift = house === null ? 0.45 : 0.16;
    tiles.forEach((g, i) => { g.userData.lift = lit?.has(i) ? lift : 0; });
    marks.traverse((o) => { if (o.isMesh) { o.material.map?.dispose(); o.material.dispose(); } });
    clear(marks);
    facing = facing.filter((f) => f.parent === world);
    const mark = (id, y, geometry, material, order = 0) => {
      const m = new T.Mesh(geometry, new T.MeshBasicMaterial(material));
      m.position.set(geo.corners[id].x, TOP + y, geo.corners[id].y);
      m.renderOrder = order;
      marks.add(m);
      return m;
    };
    if (dots) geo.corners.forEach((_, id) => mark(id, 0.06, ball(0.075), { color: "#ffffff" }));
    heat?.forEach(({ id, t }) => mark(id, 0.12, ball(0.09 + 0.14 * t), { color: heatColor(t) }));
    spots.forEach((id, i) => {
      if (id === house) return;
      const pin = mark(id, 0.4, signGeo, { map: pinSign(i + 1), transparent: true, depthTest: false }, 5);
      pin.scale.setScalar(0.66);
      facing.push(pin);
    });
    if (house !== null) {
      mark(house, 0.28, new T.TorusGeometry(0.44, 0.05, 8, 32).rotateX(Math.PI / 2), { color: "#ffd45e", depthTest: false }, 4);
      const home = new T.Mesh(merge([part(box(0.38, 0.28, 0.32), "#ffd45e", 0, 0.14, 0), part(new T.CylinderGeometry(0.02, 0.33, 0.24, 4), "#c8321f", 0, 0.4, 0, { turn: Math.PI / 4 }), part(box(0.1, 0.16, 0.02), INK, 0, 0.08, 0.165)]), paint());
      home.position.set(geo.corners[house].x, TOP + 0.18, geo.corners[house].y);
      home.castShadow = true;
      marks.add(home);
    }
    lastMove = performance.now();
  }

  function draw(now) {
    let moving = false;
    tiles.forEach((g) => {
      const t = Math.min(1, Math.max(0, (now - dealt - g.userData.delay) / 480));
      const goal = TOP + g.userData.lift;
      const y = t < 1 ? TOP + (1 - t) ** 4 * 5 : motion ? g.position.y + (goal - g.position.y) * 0.16 : goal;
      if (Math.abs(y - g.position.y) > 0.0008 || t < 1) moving = true;
      g.visible = t > 0;
      g.position.y = y;
    });
    const turn = controls.getAzimuthalAngle(), tilt = Math.min(0.55, controls.getPolarAngle() * 0.6);
    const rise = 0.42 + Math.max(0, controls.getPolarAngle() - 0.72) * 0.75; // clears the treetops at low angles
    tokens.forEach((t) => { t.rotation.set(tilt, turn, 0); t.position.y = rise; });
    facing.forEach((f) => {
      f.quaternion.copy(camera.quaternion);
      if (f.parent === world) f.scale.setScalar(0.68 * Math.min(1, camera.position.distanceTo(f.position) / (controls.maxDistance * 0.45)));
    });
    if (motion) clock = now / 1000;
    time.value = clock;
    movers.forEach((move) => move(clock));
    boats.forEach((b, i) => { b.position.y = Math.sin(clock * 1.5 + i * 1.9) * 0.035; b.rotation.z = Math.sin(clock * 1.1 + i) * 0.05; b.rotation.x = Math.sin(clock * 0.9 + i * 2) * 0.04; });
    gulls.forEach(({ bird, wings, i }) => {
      const a = clock * (0.16 + i * 0.03) + i * 2.1, r = reach + 0.5 + i * 0.45;
      bird.visible = motion;
      bird.position.set(Math.cos(a) * r, 2.3 + i * 0.35 + Math.sin(clock + i) * 0.15, Math.sin(a) * r);
      bird.rotation.y = -a + Math.PI;
      bird.rotation.z = 0.25;
      const flap = Math.sin(clock * 6 + i) * 0.5 * Math.max(0, Math.sin(clock * 0.7 + i * 2)) + 0.15;
      wings[0].rotation.z = flap;
      wings[1].rotation.z = -flap;
    });
    if (moving || now - lastMove < 400) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
    return moving;
  }

  function loop(now, id) {
    if (running !== id) return;
    requestAnimationFrame((t) => loop(t, id));
    watchSpeed(now);
    controls.update();
    const busy = now - lastMove < 600 || now - dealt < 2200;
    if (!busy && (!motion || now - lastFrame < 30)) return; // 30 fps when idle saves battery
    lastFrame = now;
    if (draw(now)) lastMove = now;
  }

  // A tap picks a corner, a drag turns the board.
  let down = null;
  stage.addEventListener("pointerdown", (e) => { down = running && e.isPrimary ? [e.clientX, e.clientY] : null; });
  stage.addEventListener("pointerup", (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8 || e.target.closest("button, a, .card")) return;
    const r = host.getBoundingClientRect(), ray = new T.Raycaster(), hit = new T.Vector3();
    ray.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
    if (ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -TOP), hit)) onPick({ x: hit.x, y: hit.z });
  });
  new ResizeObserver(() => {
    const size = `${host.clientWidth},${host.clientHeight},${stage.clientWidth},${stage.clientHeight}`;
    if (running && size !== fitted) { fitted = size; fit(false); lastMove = performance.now(); }
  }).observe(stage);

  return {
    setBoard, setOverlay,
    setMotion(on) { motion = on; controls.enableDamping = on; lastMove = performance.now(); },
    show(on) {
      host.hidden = !on;
      controls.enabled = on;
      stage.style.touchAction = on ? "none" : "";
      if (!on) running = 0;
      else if (!running) {
        const id = running = ++loops;
        fit(!fitted);
        fitted ||= "shown";
        lastTick = 0;
        requestAnimationFrame((t) => loop(t, id));
      }
    },
  };
}
