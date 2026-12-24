// [backdrop, skin, hair, style, shirt, glasses]
const LOOKS = [
  ["#8fc1b5", "#f0c39b", "#5a3420", "short", "#c8321f", 0],
  ["#f0b95b", "#8d5a3b", "#241a1c", "curly", "#1f3f73", 0],
  ["#b9a5d6", "#f5d0b0", "#c9702c", "long", "#1f6b52", 1],
  ["#e58d78", "#c98e64", "#2c2226", "beard", "#f0e2c0", 0],
  ["#86b4dd", "#5f3b28", "#1d1517", "bun", "#ffd45e", 0],
  ["#d9d08a", "#f0c39b", "#8b8f98", "short", "#46506b", 1],
  ["#e7a6b8", "#e0ab80", "#3a2430", "bob", "#0f6079", 0],
  ["#a8c46d", "#a66f4a", "#2f4f86", "cap", "#7a3b32", 0],
  ["#9fb0bd", "#f5d0b0", "#e0b14e", "long", "#8a4a7c", 0],
  ["#eec48d", "#73472f", "#241a1c", "beard", "#2f7a6b", 1],
];
const FRINGE = "M23 35c-3-23 37-23 34 0-4-8-9-10-17-10s-13 2-17 10z";
const BEHIND = { long: "M20 36c0-27 40-27 40 0v25H20z", bob: "M21 35c0-26 38-26 38 0v14H21z" };
const FRONT = {
  short: `<path d="${FRINGE}"/>`, long: `<path d="${FRINGE}"/>`, bob: '<path d="M23 36c-3-24 37-24 34 0v-5H23z"/>',
  bun: `<circle cx="40" cy="12" r="7"/><path d="${FRINGE}"/>`,
  curly: '<circle cx="27" cy="27" r="7"/><circle cx="33" cy="20" r="7.5"/><circle cx="42" cy="18" r="8"/><circle cx="50" cy="22" r="7"/><circle cx="54" cy="29" r="6"/>',
  beard: `<path d="${FRINGE}"/><path d="M25 38c0 24 30 24 30 0-3 5-7 5-15 5s-12 0-15-5z"/>`,
  cap: '<path d="M24 31c-1-21 33-21 32 0z"/><path d="M38 28h26c2 0 2 5 0 5H38z"/>',
};
export function face(i) {
  const [back, skin, hair, style, shirt, glasses] = LOOKS[i % LOOKS.length];
  return `<svg viewBox="0 0 80 72" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M0 0h80v72H0z" fill="${back}"/><path d="M0 0h80L0 60z" fill="#fff" opacity=".16"/>${BEHIND[style] ? `<path d="${BEHIND[style]}" fill="${hair}"/>` : ""}<path d="M11 74c0-18 13-22 29-22s29 4 29 22z" fill="${shirt}"/><path d="M33 44h14v9a7 7 0 0 1-14 0z" fill="${skin}"/><path d="M33 48c4 4 10 4 14 0v3c-4 4-10 4-14 0z" opacity=".18"/><ellipse cx="40" cy="35" rx="15" ry="16.5" fill="${skin}"/><path d="M36 ${style === "beard" ? 44 : 42.5}c3 2.5 5 2.5 8 0" fill="none" stroke="${style === "beard" ? "#fff" : "#3a2430"}" stroke-width="2" stroke-linecap="round"/><g fill="${hair}">${FRONT[style]}</g><g fill="#2a1c22"><circle cx="34" cy="35" r="1.9"/><circle cx="46" cy="35" r="1.9"/></g>${glasses ? '<g fill="#fff" fill-opacity=".25" stroke="#2a1c22" stroke-width="1.8"><circle cx="34" cy="35" r="5.5"/><circle cx="46" cy="35" r="5.5"/></g>' : ""}</svg>`;
}
