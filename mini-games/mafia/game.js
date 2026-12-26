import { shuffle } from "../players.js";

export const ROLES = {
  Mafia: { team: "Mafia", text: "Each night you and your team pick someone to take out." },
  Framer: { team: "Mafia", text: "Each night, frame one player. If the Detective checks them, they look like Mafia." },
  Consigliere: { team: "Mafia", text: "Each night, point at one player. The moderator shows you their exact role." },
  Doctor: { team: "Town", text: "Each night, save one player. You can save yourself, and the same person twice." },
  Detective: { team: "Town", text: "Each night, check one player. Thumbs up means Mafia, thumbs down means not." },
  Bodyguard: { team: "Town", text: "Each night, guard one player. If they are attacked, you die in their place." },
  Vigilante: { team: "Town", text: "You have one shot for the whole game. Use it at night, on anyone." },
  Tracker: { team: "Town", text: "Each night, follow one player and learn who they visited." },
  Villager: { team: "Town", text: "No night power. Listen for slips, and use your vote." },
  Jester: { team: "Alone", text: "Get yourself voted out during the day and you win." },
  "Serial Killer": { team: "Alone", text: "Each night, take out one player. You win if you are the last one standing." },
  Executioner: { team: "Alone", text: "Get your target voted out during the day and you win." },
};
export const EXTRAS = ["Doctor", "Detective", "Bodyguard", "Vigilante", "Tracker", "Framer", "Consigliere", "Jester", "Serial Killer", "Executioner"];
export const MIN_PLAYERS = 4;
export const maxMafia = (active) => Math.max(1, Math.min(6, Math.floor((active - 1) / 2)));
export const isMafia = (p) => ROLES[p.role].team === "Mafia";

export function mafiaNeeded(mafia, extras) {
  return Math.max(1, mafia, extras.filter((r) => ROLES[r].team === "Mafia").length);
}

export function problem(active, mafia, extras) {
  if (active < MIN_PLAYERS) { const n = MIN_PLAYERS - active; return `Add ${n} more player${n === 1 ? "" : "s"} to start.`; }
  const team = mafiaNeeded(mafia, extras);
  const need = team + extras.filter((r) => ROLES[r].team !== "Mafia").length;
  if (need > active) return `That is ${need} special roles for ${active} players. Turn some off in Roles.`;
  if (team > maxMafia(active)) return `${team} Mafia is too many for ${active} players. Turn off a Mafia role or add players.`;
  return "";
}

export function deal(names, mafia, extras, rng = Math.random) {
  if (problem(names.length, mafia, extras)) return null;
  const roles = [...extras];
  const team = mafiaNeeded(mafia, extras) - extras.filter((r) => ROLES[r].team === "Mafia").length;
  for (let i = 0; i < team; i++) roles.push("Mafia");
  while (roles.length < names.length) roles.push("Villager");
  const mixed = shuffle(roles, rng);
  const players = names.map((name, i) => ({ name, role: mixed[i], alive: true }));
  const hunter = players.find((p) => p.role === "Executioner");
  if (hunter) {
    const town = players.filter((p) => ROLES[p.role].team === "Town");
    const from = town.length ? town : players.filter((p) => p !== hunter);
    hunter.target = from[Math.floor(rng() * from.length)].name;
  }
  return players;
}

const list = (names) => names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

const STEPS = [
  { key: "mafia", team: true, ask: "Mafia, open your eyes. Who do you want gone?", act: "They point. Tap that house." },
  { key: "Framer", ask: "Framer, who do you frame?", act: "Everyone else on the Mafia stays quiet. Tap the house." },
  { key: "Consigliere", ask: "Consigliere, who do you want to know about?", act: "Tap the house, then show them the role without saying it." },
  { key: "Doctor", ask: "Doctor, open your eyes. Who do you save?", act: "They can pick themselves. Tap the house." },
  { key: "Bodyguard", ask: "Bodyguard, open your eyes. Who do you guard?", act: "Anyone but themselves. Tap the house." },
  { key: "Vigilante", ask: "Vigilante, open your eyes. Do you shoot tonight?", act: "One shot for the whole game. Tap a house, or skip." },
  { key: "Serial Killer", ask: "Serial Killer, open your eyes. Who is next?", act: "Tap the house." },
  { key: "Detective", ask: "Detective, open your eyes. Who do you check?", act: "Tap the house, then answer with your thumb." },
  { key: "Tracker", ask: "Tracker, open your eyes. Who do you follow?", act: "Tap the house, then point at whoever they visited." },
];
const NOT_SELF = ["Bodyguard", "Vigilante", "Serial Killer", "Detective", "Tracker", "Consigliere"];

// Dead roles stay in the script so the town can't work out who died.
export function nightSteps(g) {
  const out = [];
  for (const s of STEPS) {
    const owners = g.players.filter((p) => (s.team ? isMafia(p) : p.role === s.key));
    if (!owners.length) continue;
    const awake = owners.filter((p) => p.alive);
    const spent = s.key === "Vigilante" && g.shotUsed;
    const live = awake.length > 0 && !spent;
    const banned = s.team || s.key === "Framer" ? g.players.filter(isMafia) : NOT_SELF.includes(s.key) ? owners : [];
    out.push({
      key: s.key,
      ask: s.ask,
      act: live ? s.act : `${spent && awake.length ? "The shot is used" : `${s.team ? "The Mafia" : `The ${s.key}`} is out`}. Say it anyway, wait a few seconds, then move on.`,
      who: list(awake.map((p) => p.name)),
      live,
      choices: live ? g.players.filter((p) => p.alive && !banned.includes(p)).map((p) => p.name) : [],
    });
  }
  return out;
}

const find = (g, name) => g.players.find((p) => p.name === name);

export function visits(g, name) {
  const p = find(g, name);
  const seen = new Set();
  if (g.picks[p.role]) seen.add(g.picks[p.role]);
  if (g.picks.mafia && isMafia(p)) {
    const plain = g.players.some((x) => x.alive && x.role === "Mafia");
    if (p.role === "Mafia" || !plain) seen.add(g.picks.mafia);
  }
  return [...seen];
}

export function answer(g, key) {
  const pick = g.picks[key];
  if (!pick) return "";
  if (key === "Detective") return isMafia(find(g, pick)) || g.picks.Framer === pick ? "Thumbs up: Mafia" : "Thumbs down: not Mafia";
  if (key === "Consigliere") return `${pick} is the ${find(g, pick).role}`;
  if (key === "Tracker") { const v = visits(g, pick); return v.length ? `${pick} visited ${list(v)}` : `${pick} stayed home`; }
  return "";
}

export function endNight(g) {
  const { picks } = g;
  const dead = new Set();
  const notes = [];
  const guard = g.players.find((p) => p.role === "Bodyguard" && p.alive);
  const hits = [["mafia", "the Mafia"], ["Serial Killer", "the Serial Killer"], ["Vigilante", "the Vigilante"]];
  for (const [key, by] of hits) {
    const target = picks[key];
    if (!target) continue;
    if (picks.Doctor === target) notes.push(`The Doctor saved ${target} from ${by}.`);
    else if (guard && picks.Bodyguard === target) {
      if (picks.Doctor === guard.name) notes.push(`${guard.name} guarded ${target}, and the Doctor saved ${guard.name}.`);
      else { dead.add(guard.name); notes.push(`${guard.name} died guarding ${target} from ${by}.`); }
    } else { dead.add(target); notes.push(`${target} was hit by ${by}.`); }
  }
  const deaths = g.players.filter((p) => dead.has(p.name)).map((p) => p.name);
  const next = {
    ...g,
    players: g.players.map((p) => (dead.has(p.name) ? { ...p, alive: false } : p)),
    shotUsed: g.shotUsed || Boolean(picks.Vigilante),
    picks: {}, step: 0, deaths, notes, phase: "dawn",
  };
  return { ...next, winner: winner(next) };
}

export function voteOut(g, name) {
  const gone = name && find(g, name);
  const players = g.players.map((p) => (p === gone ? { ...p, alive: false } : p));
  const hunter = players.find((p) => p.role === "Executioner" && p.alive && p.target === name);
  let solo = "";
  if (gone?.role === "Jester") solo = `${name} was the Jester`;
  else if (gone && hunter) solo = `${hunter.name} was the Executioner`;
  const next = { ...g, players, voted: name || "", phase: "verdict" };
  return { ...next, solo, winner: winner(next) };
}

export function winner({ players }) {
  const alive = players.filter((p) => p.alive);
  const mafia = alive.filter(isMafia).length;
  const killer = alive.some((p) => p.role === "Serial Killer");
  if (!alive.length) return "Nobody";
  if (killer) return alive.length === 1 ? "Serial Killer" : "";
  if (!mafia) return "Town";
  return mafia >= alive.length - mafia ? "Mafia" : "";
}
