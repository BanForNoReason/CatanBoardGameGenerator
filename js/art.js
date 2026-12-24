// Original artwork for the tiles, resource icons and port signs.

export const COLORS = {
  wood: "#3b8550", brick: "#c9653d", wheat: "#f1c244", sheep: "#a9d35f",
  ore: "#8f9bb0", desert: "#e6cd90", any: "#ffffff",
};
export const NAMES = {
  wood: "Wood", brick: "Brick", wheat: "Wheat", sheep: "Sheep", ore: "Ore", desert: "Desert", any: "Any",
};

/* Icons on a 24 by 24 grid: [path, colour]. Used in the page and on 3D signs. */
export const GLYPHS = {
  wood: [["M12 1 5.5 10h3L4 17h16l-4.500-7h3z", "#1f6b3d"], ["M10.300 17h3.400v5.500h-3.400z", "#7a4a24"]],
  brick: [["M2 5h9v6H2zM13 5h9v6h-9zM2 13h4v6H2zM8 13h8v6H8zM18 13h4v6h-4z", "#b04420"]],
  wheat: [["M11 9h2v14h-2z", "#a8690a"], ["M12 0c2.500 2.500 2.500 5 0 7.500C9.500 5 9.500 2.500 12 0zM11.300 12C7.500 12 5.600 10.200 5.300 6.600c3.800 0 5.700 1.800 6 5.400zM12.700 12c3.800 0 5.700-1.800 6-5.400-3.800 0-5.700 1.800-6 5.400zM11.300 18c-3.800 0-5.700-1.800-6-5.400 3.800 0 5.700 1.800 6 5.400zM12.700 18c3.800 0 5.700-1.800 6-5.400-3.800 0-5.700 1.800-6 5.400z", "#d08a0c"]],
  sheep: [["M7 16h2.200v6H7zM14 16h2.200v6H14z", "#2b3440"], ["M6 7a4 4 0 0 1 6-2.500A4 4 0 0 1 18.500 7a4 4 0 0 1 .5 7.500A4 4 0 0 1 13 17a4 4 0 0 1-6.500-.5A4 4 0 0 1 3.500 10 4 4 0 0 1 6 7z", "#ffffff"], ["M17 7.500c3.500-1 6 .5 6 3 0 2.300-1.500 4-3.300 4S16.500 12 17 7.500z", "#2b3440"]],
  ore: [["M1 21 9 5l4.500 7L16 8.500 23 21z", "#5b6880"], ["M9 5l4.500 7-3 3.500L9 12l-3.500 1z", "#eef2f7"]],
  any: [["M8.200 8.500C8.200 5.600 10 4 12.300 4c2.400 0 4.100 1.500 4.100 3.800 0 3.600-3.700 3.700-3.700 6.700", "stroke"], ["M11 17.500h3.200v3.200H11z", "#0b2f3c"]],
};

export const icon = (name, size = 24) =>
  `<svg class="icon" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${glyph(name)}</svg>`;

export const glyph = (name) => GLYPHS[name].map(([d, c]) => c === "stroke"
  ? `<path d="${d}" fill="none" stroke="#0b2f3c" stroke-width="3" stroke-linecap="round"/>`
  : `<path d="${d}" fill="${c}"${c === "#ffffff" ? ' stroke="#2b3440" stroke-width="1"' : ""}/>`).join("");

export const hexPoints = (r) => Array.from({ length: 6 }, (_, i) => {
  const a = ((60 * i - 30) * Math.PI) / 180;
  return `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`;
}).join(" ");

/* Tile grounds on a hex of radius 100. Anything that moves is a sprite below. */
const poly = (points, fill) => `<polygon points="${points}" fill="${fill}"/>`;

const tuft = (x, y) => `<path d="M${x} ${y}l-3-8M${x} ${y}v-10M${x} ${y}l3-8" stroke="#6da034" stroke-width="2.200" stroke-linecap="round"/>`;
const flower = (x, y, c) => `<circle cx="${x}" cy="${y}" r="2.600" fill="${c}"/><circle cx="${x}" cy="${y}" r="1" fill="#e2a01b"/>`;

const peak = (x, y, w, h) => `${poly(`${x},${y - h} ${x - w},${y} ${x + w * 0.15},${y}`, "#b9c2d0")}
  ${poly(`${x},${y - h} ${x + w},${y} ${x + w * 0.15},${y}`, "#566278")}
  ${poly(`${x - w * 0.5},${y - h * 0.5} ${x - w * 0.62},${y - h * 0.38} ${x - w * 0.2},${y} ${x - w * 0.05},${y}`, "#a3aec0")}
  ${poly(`${x},${y - h} ${x - w * 0.42},${y - h * 0.58} ${x - w * 0.2},${y - h * 0.66} ${x - w * 0.04},${y - h * 0.48} ${x + w * 0.1},${y - h * 0.66} ${x + w * 0.24},${y - h * 0.54} ${x + w * 0.42},${y - h * 0.58}`, "#fff")}
  ${poly(`${x},${y - h} ${x + w * 0.08},${y - h * 0.7} ${x + w * 0.24},${y - h * 0.54} ${x + w * 0.42},${y - h * 0.58}`, "#d3dce8")}`;

const mesa = (x, y, w, h) => `<ellipse cx="${x + 5}" cy="${y}" rx="${w * 1.05}" ry="6" fill="#8c3c1c" opacity=".45"/>
  ${poly(`${x - w * 0.62},${y - h} ${x + w * 0.1},${y - h} ${x + w * 0.2},${y} ${x - w},${y}`, "#e58a5b")}
  ${poly(`${x + w * 0.1},${y - h} ${x + w * 0.62},${y - h} ${x + w},${y} ${x + w * 0.2},${y}`, "#97421f")}
  ${poly(`${x - w * 0.74},${y - h * 0.66} ${x + w * 0.13},${y - h * 0.66} ${x + w * 0.16},${y - h * 0.44} ${x - w * 0.83},${y - h * 0.44}`, "#f6b287")}`;

const brickPile = (x, y) => [[0, 0], [15, 0], [7, -8]].map(([a, b]) =>
  `<path d="M${x + a} ${y + b}h13v7h-13z" fill="#f0a077" stroke="#8c3c1c" stroke-width="1.500"/>`).join("");

/** Chimney top of the kiln on brick tiles, where the smoke starts. */
export const KILN = { x: 47, y: -61 };
const kiln = `<ellipse cx="42" cy="-22" rx="27" ry="6" fill="#8c3c1c" opacity=".5"/><path d="M41-60h12v30h-12z" fill="#7c3215"/><path d="M39-62h16v5h-16z" fill="#f0a077"/>
  <path d="M18-22v-14a20 20 0 0 1 40 0v14z" fill="#d9774a"/><path d="M38-56a20 20 0 0 1 20 20v14h-14z" fill="#a94a25"/><path d="M30-22v-9a8 8 0 0 1 16 0v9z" fill="#3b1509"/><path d="M33-22v-6a5 5 0 0 1 10 0v6z" fill="#ffb13d"/>`;

const cactus = (x, y) => `<ellipse cx="${x + 4}" cy="${y + 1}" rx="14" ry="4" fill="#a98540" opacity=".5"/><path d="M${x} ${y}v-30M${x} ${y - 10}h-9v-10M${x} ${y - 15}h9v-9" fill="none" stroke="#3f7848" stroke-width="7.500" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M${x - 1} ${y - 1}v-28" stroke="#79b378" stroke-width="2" stroke-linecap="round"/>`;

const GROUNDS = {
  wood: `<path d="M-90 28Q-30 4 30 26T90 20V90H-90z" fill="#34794a"/><path d="M-90 62Q0 40 90 66V90H-90z" fill="#2d6c41"/>`,
  sheep: `<path d="M-90 -18Q-40 -50 10 -26T90 -34V90H-90z" fill="#97c64d"/><path d="M-90 40Q-20 14 90 46V90H-90z" fill="#86b83f"/>
    <path d="M-70 8q12-9 25-1 9 6-3 10-22 5-22-9z" fill="#5fb7cf"/><path d="M-66 8q10-6 19-1" fill="none" stroke="#d6f3f6" stroke-width="2" stroke-linecap="round"/>` +
    [[-18, -62], [58, -22], [-64, 38], [34, 78], [68, 28], [-30, 62], [-40, -44]].map((p) => tuft(...p)).join("") +
    [[-6, -70, "#fff"], [48, -8, "#fff"], [-54, 48, "#ffd9ec"], [14, 72, "#fff"], [60, 38, "#ffd9ec"]].map((p) => flower(...p)).join(""),
  wheat: `<g stroke-width="7">${[-7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7].map((i) =>
    `<path d="M${i * 17 - 60} 95L${i * 17 + 50} -95" stroke="${i % 2 ? "#f3c549" : "#dfa526"}"/>`).join("")}</g>`,
  brick: `<path d="M-90 10Q-30 -14 20 8T90 0V90H-90z" fill="#b85430"/><path d="M-90 52Q0 34 90 58V90H-90z" fill="#a94a28"/>` +
    mesa(-34, -28, 28, 38) + kiln + mesa(62, 40, 18, 26) + brickPile(-66, 34) + brickPile(-14, 70) + brickPile(28, 62),
  ore: `<path d="M-90 20Q0 -6 90 20V90H-90z" fill="#7b879c"/><path d="M-90 34Q-40 22 -8 46T90 40V90H-90z" fill="#a9b5c6"/>
    <path d="M-60 72Q-20 52 20 70T80 64V90H-60z" fill="#e4ebf2"/>` +
    peak(-42, -8, 32, 50) + peak(40, -10, 34, 54) + peak(-2, -26, 36, 60) + peak(-56, 48, 22, 34) + peak(58, 48, 22, 32) + peak(4, 80, 26, 30),
  desert: `<path d="M-90 -10Q-40 -46 6 -14T90 -26V90H-90z" fill="#dcbd78"/><path d="M-90 34Q-30 2 24 30T90 22V90H-90z" fill="#d0ad64"/>
    <path d="M-90 66Q-10 38 90 68V90H-90z" fill="#c49e54"/><path d="M-60 -4q26-16 52 0M10 44q24-10 46 2M-50 52q20-8 40 0" fill="none" stroke="#f3e0ae" stroke-width="2.500" stroke-linecap="round"/>` +
    cactus(-36, 12) + cactus(42, 50) + cactus(36, -26) + `<path d="M-16-52q8-8 17-2l5 8h-24z" fill="#b08a4c"/><path d="M-8-56q6 0 9 4l5 6h-10z" fill="#8f6c36"/>`,
};

export const tileDefs = () => `<clipPath id="hexclip"><polygon points="${hexPoints(91)}"/></clipPath>
  <radialGradient id="glow" cx=".35" cy=".2" r=".95"><stop offset="0" stop-color="#fff" stop-opacity=".32"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#0b2f3c" stop-opacity=".24"/></radialGradient>` +
  Object.entries(GROUNDS).map(([k, ground]) => `<g id="tile-${k}"><polygon points="${hexPoints(99)}" transform="translate(0 6)" fill="#b8924c"/><polygon points="${hexPoints(99)}" fill="#f0dba6"/>
    <g clip-path="url(#hexclip)"><polygon points="${hexPoints(100)}" fill="${COLORS[k]}"/>${ground}</g>
    <polygon points="${hexPoints(91)}" fill="url(#glow)" stroke="#0b2f3c" stroke-opacity=".25" stroke-width="2"/></g>`).join("");

/* Sprites: a picture whose foot is at 0,0. box is [left, top, width, height]. */
const sailIcon = (type, x, y, s = 1.45) => `<g transform="translate(${x - 12 * s} ${y - 12 * s}) scale(${s})">${glyph(type)}</g>`;
const hull = (fill, dark, d = "M-54 4H56L42 28H-40z") => `<path d="${d}" fill="${fill}"/><path d="M-49 13H51L42 28H-40z" fill="${dark}"/>`;
const mast = (x, top) => `<path d="M${x} 6V${top}" stroke="#5a3a1c" stroke-width="5" stroke-linecap="round"/>`;
const log = (x, y) => `<path d="M${x} ${y - 5}h24v10h-24z" fill="#7f5128"/><circle cx="${x + 24}" cy="${y}" r="5" fill="#e0b27a"/><circle cx="${x + 24}" cy="${y}" r="2" fill="#9a6a35"/><circle cx="${x}" cy="${y}" r="5" fill="#7f5128"/>`;
const crate = (x, y, c) => `<path d="M${x} ${y}h15v14h-15z" fill="${c}" stroke="#4a2c10" stroke-width="2"/>`;

const SHIPS = {
  wood: mast(-14, -62) + `<path d="M-42-56h56q6 22 0 42h-56q6-20 0-42z" fill="#fff"/><path d="M-42-56h56l2 8h-56zM-41-14h55l2-8h-55z" fill="#3b8550"/>${sailIcon("wood", -13, -35, 1.25)}` +
    log(18, -2) + log(28, -11) + `<path d="M-56 4h112a6 6 0 0 1 0 11h-112a6 6 0 0 1 0-11zM-48 15h98a6 6 0 0 1 0 11h-98a6 6 0 0 1 0-11z" fill="#8f5c2e" stroke="#54330f" stroke-width="2"/><path d="M-34 3v24M36 3v24" stroke="#e8cf9c" stroke-width="4"/>`,
  brick: mast(-20, -60) + `<path d="M-20-58h50v40h-50z" fill="#fff"/><path d="M-20-58h50v7h-50zM-20-25h50v7h-50z" fill="#c9653d"/>${sailIcon("brick", 5, -38, 1.15)}` +
    [[-50, -5], [-37, -5], [-44, -13], [8, -5], [21, -5], [34, -5], [15, -13], [28, -13]].map(([x, y]) => `<path d="M${x} ${y}h12v8h-12z" fill="#d9703f" stroke="#7c3215" stroke-width="1.500"/>`).join("") +
    hull("#6b4a3a", "#4a3026", "M-58 3H58V16L48 28H-48L-58 16z"),
  wheat: mast(0, -64) + `<path d="M4-62Q50-44 44-12H4z" fill="#f1c244"/><path d="M-4-56Q-40-38-38-12H-4z" fill="#ffe28a"/>${sailIcon("wheat", 20, -31, 1.15)}` +
    [-42, -24, 26].map((x) => `<rect x="${x}" y="-9" width="16" height="13" rx="5" fill="#e7b43a" stroke="#9a6a0c" stroke-width="1.500"/><path d="M${x + 8} -9v13" stroke="#9a6a0c" stroke-width="1.500"/>`).join("") +
    hull("#b9772c", "#8a531a", "M-58-4Q-50 4-40 4H40Q52 4 60-8L44 28H-40z"),
  sheep: mast(-28, -60) + `<path d="M-24-58L22-16H-24z" fill="#a9d35f"/><path d="M-32-50L-52-16H-32z" fill="#d9f0ab"/>` +
    `<g transform="translate(16 -3)"><path d="M-14-4a8 8 0 0 1 12-6 8 8 0 0 1 12 5 7 7 0 0 1-2 13H-8a7 7 0 0 1-6-12z" fill="#fff" stroke="#c5ced3"/><ellipse cx="17" cy="-7" rx="6" ry="7" fill="#2b3440"/><circle cx="18" cy="-9" r="1.300" fill="#fff"/></g>
    <path d="M-20-2h72M-12-7v12M2-7v12M16-7v12M30-7v12M44-7v12" stroke="#fff6df" stroke-width="3" stroke-linecap="round"/>` + hull("#5d8f3a", "#3f6a24"),
  ore: `<path d="M-30 4V-50L26-58" fill="none" stroke="#3a4557" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M-30-22L0-54" stroke="#3a4557" stroke-width="4"/><path d="M24-58v18" stroke="#26303d" stroke-width="2.500"/>
    <path d="M12-40h24l-5 13h-14z" fill="#c8d0dc" stroke="#26303d" stroke-width="2"/><path d="M-52 4v-20h16v20z" fill="#c8321f"/><path d="M-52-11h16v5h-16z" fill="#fff"/>
    ${poly("-20,4 -8,-14 4,-6 16,-18 30,-6 44,4", "#7f8ba2")}${poly("16,-18 30,-6 44,4 20,4", "#566278")}${poly("-8,-14 -13,-6 -4,-8", "#fff")}${poly("16,-18 9,-11 20,-10", "#fff")}` + hull("#4d5a70", "#333e50"),
  any: mast(-20, -64) + mast(22, -52) + `<path d="M-46-58h50q8 22 0 42h-50q8-20 0-42z" fill="#fff"/><path d="M-46-58h50l3 11h-50zM-42-36h51l-2 10h-50z" fill="STRIPE"/>
    <path d="M10-46h26q6 16 0 30h-26q5-15 0-30z" fill="#fff"/><path d="M10-46h26l2 9h-26zM12-28h26l-2 8h-25z" fill="STRIPE"/><path d="M-20-64l-18 5 18 5z" fill="STRIPE"/>` +
    crate(-52, -9, "#c9853f") + crate(36, -9, "#e0a45c") + hull("#8a5527", "#613a17", "M-60-8L-48 4H46L62-10 46 28H-42z"),
};
/** Each 3:1 port flies its own colour. */
export const STRIPES = ["#c8321f", "#1f6fb0", "#7a4bb0", "#e08a12", "#17806d"];

export const SPRITES = {
  pine: { box: [-20, -52, 46, 62], svg: `<ellipse cx="6" cy="1" rx="17" ry="5" fill="#163f28" opacity=".45"/><path d="M-2.500-7h5v8h-5z" fill="#6b4323"/>
    ${poly("0,-26 -16,-5 0,-5", "#3f9352")}${poly("0,-26 16,-5 0,-5", "#1b5a34")}${poly("0,-38 -13,-17 0,-17", "#4fa45f")}${poly("0,-38 13,-17 0,-17", "#22693d")}${poly("0,-49 -9,-29 0,-29", "#6bbd75")}${poly("0,-49 9,-29 0,-29", "#2b7a48")}` },
  oak: { box: [-20, -44, 44, 54], svg: `<ellipse cx="5" cy="1" rx="16" ry="5" fill="#163f28" opacity=".45"/><path d="M-3-16h6v17h-6z" fill="#7a4d28"/>
    <circle cx="-7" cy="-20" r="10" fill="#4c9a4d"/><circle cx="8" cy="-19" r="10" fill="#2f7a3f"/><circle cx="0" cy="-29" r="11" fill="#6ab75f"/><circle cx="-4" cy="-32" r="5" fill="#93d07d"/>` },
  stalks: { box: [-15, -36, 30, 40], svg: `<path d="M-7 1Q-7-14-9-22M0 1V-27M7 1Q7-14 9-22" fill="none" stroke="#b57f14" stroke-width="2.200" stroke-linecap="round"/>
    <path d="M-9-31q5 6 0 12-5-6 0-12zM0-35q6 7 0 14-6-7 0-14zM9-31q5 6 0 12-5-6 0-12z" fill="#ffe58e" stroke="#c98f12" stroke-width="1"/>` },
  mill: { box: [-20, -44, 40, 50], svg: `<ellipse cx="4" cy="1" rx="17" ry="4" fill="#8a5d0c" opacity=".5"/>${poly("-8,-32 0,-32 0,1 -13,1", "#fffaf0")}${poly("0,-32 8,-32 13,1 0,1", "#d9c7a3")}<path d="M-10-31L0-43 10-31z" fill="#c8321f"/><path d="M-3.500 1v-9h7v9z" fill="#6b4323"/>` },
  blades: { box: [-24, -24, 48, 48], svg: `<g stroke="#6b4323" stroke-width="2">${[0, 90, 180, 270].map((a) => `<g transform="rotate(${a})"><path d="M0 0V-22"/><path d="M1-22h7v15h-7z" fill="#fff6df" stroke-width="1.200"/></g>`).join("")}</g><circle r="3" fill="#6b4323"/>` },
  sheep: { box: [-20, -16, 40, 34], svg: `<ellipse cx="0" cy="12" rx="16" ry="3.500" fill="#4f7f20" opacity=".55"/><path d="M-8 4h3.500v8h-3.500zM4 4h3.500v8H4z" fill="#2b3440"/>
    <path d="M-10-5a7 7 0 0 1 10-5 7 7 0 0 1 10 5 6 6 0 0 1-1 11H-9A6 6 0 0 1-10-5z" fill="#fff"/><path d="M-13 1a6 6 0 0 0 4 5H9a6 6 0 0 0 4-4Q0 8-13 1z" fill="#d5dee2"/>` },
  sheepHead: { box: [-5, -8, 18, 18], svg: `<ellipse cx="4" cy="1" rx="5.500" ry="6.500" fill="#2b3440"/><path d="M-1-3l-4 2 4 2z" fill="#2b3440"/><path d="M0-6q4-3 8 0-4 3-8 0z" fill="#fff"/><circle cx="6" cy="0" r="1.200" fill="#fff"/>` },
  weed: { box: [-11, -11, 22, 22], svg: `<g fill="none" stroke="#8f6428" stroke-width="1.800"><circle r="8.500"/><ellipse rx="8.500" ry="4"/><ellipse rx="4" ry="8.500"/><path d="M-6-6L6 6M6-6L-6 6"/></g>` },
  ...Object.fromEntries(Object.entries(SHIPS).filter(([k]) => k !== "any").map(([k, svg]) => [`ship-${k}`, { box: [-66, -72, 132, 104], svg }])),
  ...Object.fromEntries(STRIPES.map((c, i) => [`ship-any${i}`, { box: [-66, -72, 132, 104], svg: SHIPS.any.replaceAll("STRIPE", c) }])),
};

/* Where the moving things stand: [sprite, x, y, size]. Back to front. */
const field = [];
for (let row = 0; row < 8; row++) {
  for (let k = 0; k < 9; k++) {
    const x = (k - 4) * 19 + (row % 2 ? 9 : 0), y = -56 + row * 19;
    // The foot, and the tip at full lean, both have to stay on the tile
    const inside = [[x - 9, y], [x + 9, y], [x - 12, y - 35], [x + 21, y - 33]].every(([u, v]) => Math.abs(u) < 77 && Math.abs(u) * 0.5 + Math.abs(v) * 0.866 < 77);
    if (inside && Math.hypot(x, y - 14) > 44 && !(x < -14 && y < -20)) field.push(["stalks", x, y, 1]);
  }
}
const byDepth = (list) => list.sort((a, b) => a[2] - b[2]);
export const LIFE = {
  wood: byDepth([["pine", -22, -48, 0.95], ["oak", 6, -56, 1], ["pine", 34, -44, 1], ["pine", -46, -32, 1], ["oak", -64, -8, 1], ["pine", 60, -18, 1.05], ["pine", -60, 24, 1.05], ["oak", 64, 18, 1.05], ["pine", -44, 54, 1.1], ["pine", 45, 56, 1.1], ["oak", -16, 72, 1.05], ["pine", 15, 78, 1.05], ["oak", -30, -22, 0.8], ["oak", 52, 38, 0.8], ["pine", 20, -34, 0.8]]),
  sheep: [["sheep", 14, -58], ["sheep", -56, -26], ["sheep", -20, 60], ["sheep", 44, 48]],
  wheat: byDepth([["mill", -42, -28, 1], ...field]),
  brick: [], ore: [], desert: [],
};
