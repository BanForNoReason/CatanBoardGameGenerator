const HOMES = [
  ["#d9694a", "#b94f35", "#5d3a4f", "M8 36 50 8l42 28z"],
  ["#e0b15c", "#c39240", "#3f5f7d", "M10 36V24L50 6l40 18v12z"],
  ["#7fb0a4", "#619487", "#7a3b32", "M8 36 28 12h44l20 24z"],
  ["#c9d3dc", "#a5b3bf", "#46506b", "M8 36 50 10l42 26z"],
  ["#c98aa0", "#a96b82", "#4c4468", "M8 36V28L62 8l30 20v8z"],
];

export function home(i) {
  const [wall, shade, roof, top] = HOMES[i % HOMES.length];
  const chimney = i % 2 ? '<path d="M70 6h10v20H70z" fill="#6b4a45"/><path d="M68 4h14v5H68z" fill="#53383a"/>' : "";
  const yard = i % 3 ? '<circle cx="24" cy="82" r="7" fill="#3f8a63"/><circle cx="32" cy="84" r="5" fill="#4f9c72"/>' : '<circle cx="78" cy="82" r="7" fill="#3f8a63"/><circle cx="70" cy="84" r="5" fill="#4f9c72"/>';
  return `<svg viewBox="0 0 100 98" aria-hidden="true"><ellipse cx="50" cy="86" rx="48" ry="10" fill="#1d5545"/><path d="M44 84h13l5 11H40z" fill="#c9b48a"/>${chimney}<path d="M14 34h72v50H14z" fill="${wall}"/><path d="M68 34h18v50H68z" fill="${shade}"/><path d="${top}" fill="${roof}"/><path d="M8 34h84v5H8z" fill="#0b1b30" opacity=".28"/><path d="M39 84V61a11 11 0 0 1 22 0v23z" fill="#f3e6cd"/><path d="M42 84V61a8 8 0 0 1 16 0v23z" fill="#3a2430"/><circle cx="54" cy="70" r="1.8" fill="#ffd45e"/><g class="lit"><path d="M20 45h16v18H20zM65 45h16v18H65z"/></g><g fill="none" stroke="#f3e6cd" stroke-width="2.5"><path d="M20 45h16v18H20zM65 45h16v18H65z"/></g><path d="M28 45v18M20 54h16M73 45v18M65 54h16" stroke="#3a2430" stroke-width="1.8"/>${yard}</svg>`;
}
export const hall = '<svg viewBox="0 0 100 98" aria-hidden="true"><ellipse cx="50" cy="86" rx="48" ry="10" fill="#1d5545"/><path d="M14 48h72v36H14z" fill="#e8dcc2"/><path d="M10 44h80v6H10z" fill="#46506b"/><path d="M35 22h30v62H35z" fill="#f6eeda"/><path d="M31 24 50 2l19 22z" fill="#46506b"/><circle cx="50" cy="38" r="9" fill="#fff" stroke="#3a2430" stroke-width="2.5"/><path d="M50 32v6l4 3" fill="none" stroke="#3a2430" stroke-width="2.2" stroke-linecap="round"/><path d="M43 84V65a7 7 0 0 1 14 0v19z" fill="#3a2430"/><g fill="#ffd45e" stroke="#3a2430" stroke-width="1.5"><path d="M20 58h9v13h-9zM71 58h9v13h-9z"/></g></svg>';

const ICON = {
  Mafia: '<path d="M6 40c8 7 44 7 52 0-3-4-8-5-12-5l-4-19c-1-4-5-4-10-1-5-3-9-3-10 1l-4 19c-4 0-9 1-12 5z"/><path class="cut" d="M19 31c8 3 18 3 26 0"/>',
  Framer: '<path fill-rule="evenodd" d="M8 10h48v44H8zm8 8v28h32V18z"/><circle cx="32" cy="28" r="5.5"/><path d="M21 46c0-14 22-14 22 0z"/>',
  Consigliere: '<path fill-rule="evenodd" d="M4 32c12-22 44-22 56 0-12 22-44 22-56 0zm28-11a11 11 0 1 0 0 22 11 11 0 0 0 0-22z"/><circle cx="32" cy="32" r="6"/>',
  Doctor: '<path fill-rule="evenodd" d="M22 16v-6h20v6h14v38H8V16zm5 0h10v-1H27zm1 10v6h-6v8h6v6h8v-6h6v-8h-6v-6z"/>',
  Detective: '<path fill-rule="evenodd" d="M26 6a20 20 0 1 0 11 36.7L52 58l7-7-15.3-15A20 20 0 0 0 26 6zm0 8a12 12 0 1 1 0 24 12 12 0 0 1 0-24z"/>',
  Bodyguard: '<path d="M32 5 54 13v17c0 14-9 23-22 29C19 53 10 44 10 30V13z"/><path class="cut" d="m22 31 8 8 13-15"/>',
  Vigilante: '<path fill-rule="evenodd" d="M29 4h6v7a21 21 0 0 1 18 18h7v6h-7a21 21 0 0 1-18 18v7h-6v-7a21 21 0 0 1-18-18H4v-6h7a21 21 0 0 1 18-18zm3 13a15 15 0 1 0 0 30 15 15 0 0 0 0-30z"/><circle cx="32" cy="32" r="6"/>',
  Tracker: '<ellipse cx="21" cy="21" rx="9" ry="13"/><ellipse cx="20" cy="42" rx="6" ry="6.5"/><ellipse cx="44" cy="31" rx="9" ry="13"/><ellipse cx="45" cy="52" rx="6" ry="6.5"/>',
  Villager: '<path d="M32 7 4 32h8v25h15V40h10v17h15V32h8z"/>',
  Jester: '<path d="M12 46C10 32 4 28 3 20c8-4 16 0 20 8 1-10 4-16 9-22 5 6 8 12 9 22 4-8 12-12 20-8-1 8-7 12-9 26z"/><path d="M12 50h40v7H12z"/><circle cx="4" cy="17" r="4"/><circle cx="60" cy="17" r="4"/><circle cx="32" cy="5" r="4"/>',
  "Serial Killer": '<path d="M58 5C40 8 22 22 14 36l11 9C40 34 55 22 58 5z"/><path d="m11 39 11 9-9 11c-4 1-9-3-9-8z"/>',
  Executioner: '<path d="M29 6h6v50h-6z"/><path d="M20 54h24v5H20zM8 13h48v5H8z"/><path d="M3 36 11 17l8 19c-3 6-13 6-16 0zm42 0 8-19 8 19c-3 6-13 6-16 0z"/>',
};
export const icon = (role) => `<svg class="icon-role" viewBox="0 0 64 64" aria-hidden="true">${ICON[role]}</svg>`;
export const medal = (role) => `<span class="medal">${icon(role)}</span>`;
