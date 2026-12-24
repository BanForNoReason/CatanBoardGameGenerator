import test from "node:test";
import assert from "node:assert/strict";
import { uniqueNames, taken } from "../mini-games/players.js";
import * as imp from "../mini-games/imposter/game.js";
import * as maf from "../mini-games/mafia/game.js";

const names = (n) => Array.from({ length: n }, (_, i) => `P${i + 1}`);
const game = (roles, picks = {}, more = {}) => ({ players: roles.map((role, i) => ({ name: `P${i + 1}`, role, alive: true })), picks, step: 0, ...more });
const alive = (g) => g.players.filter((p) => p.alive).map((p) => p.name).join();

test("old lists with repeated names come back unique", () => {
  assert.deepEqual(uniqueNames(["Bob", " bob ", "Bob", "", null, "Ann"]), ["Bob", "bob 2", "Bob 3", "Ann"]);
  assert.ok(taken(["Bob"], "BOB"));
});

test("imposter deals the right count and never a word that is off", () => {
  const cats = Object.keys(imp.CATEGORIES);
  const off = ["netflix", "zeus"];
  assert.ok(!imp.pool(cats, off).some((w) => off.includes(w.toLowerCase())));
  for (let i = 0; i < 3000; i++) {
    const n = 3 + (i % 8), imposters = 1 + (i % 3);
    const r = imp.deal({ players: names(n), imposters, cats, off });
    assert.equal(r.cards.filter((c) => c.imposter).length, Math.min(imposters, n - 1));
    assert.ok(!off.includes(r.word.toLowerCase()));
  }
  assert.equal(imp.deal({ players: names(2), imposters: 1, cats, off }), null);
  assert.equal(imp.deal({ players: names(3), imposters: 1, cats: [], off }), null);
});

test("imposter uses every word once before repeating", () => {
  const cats = ["Mythology"];
  let used = [];
  const seen = new Set();
  for (let i = 0; i < 20; i++) { const r = imp.deal({ players: names(3), imposters: 1, cats, off: [], used }); used = r.used; seen.add(r.word); }
  assert.equal(seen.size, 20);
  const last = used.at(-1);
  assert.notEqual(imp.deal({ players: names(3), imposters: 1, cats, off: [], used }).word, last);
});

test("every mafia deal has a mafia team and one role per player", () => {
  for (let i = 0; i < 4000; i++) {
    const n = 4 + (i % 14);
    const extras = maf.EXTRAS.filter(() => Math.random() < 0.3);
    const mafia = 1 + (i % maf.maxMafia(n));
    const players = maf.deal(names(n), mafia, extras);
    if (!players) { assert.ok(maf.problem(n, mafia, extras)); continue; }
    assert.equal(players.length, n);
    assert.equal(players.filter(maf.isMafia).length, maf.mafiaNeeded(mafia, extras));
    for (const r of extras) assert.equal(players.filter((p) => p.role === r).length, 1);
    const ex = players.find((p) => p.role === "Executioner");
    if (ex) assert.ok(ex.target && ex.target !== ex.name);
    assert.equal(maf.winner({ players }), "");
  }
});

test("night outcomes", () => {
  const R = ["Mafia", "Doctor", "Bodyguard", "Villager", "Villager", "Vigilante"];
  assert.equal(alive(maf.endNight(game(R, { mafia: "P4" }))), "P1,P2,P3,P5,P6");
  assert.equal(maf.endNight(game(R, { mafia: "P4", Doctor: "P4" })).deaths.length, 0);
  assert.deepEqual(maf.endNight(game(R, { mafia: "P4", Bodyguard: "P4" })).deaths, ["P3"]);
  assert.deepEqual(maf.endNight(game(R, { mafia: "P4", Bodyguard: "P4", Doctor: "P3" })).deaths, []);
  const shot = maf.endNight(game(R, { Vigilante: "P1" }));
  assert.equal(shot.winner, "Town");
  assert.ok(shot.shotUsed);
});

test("detective, framer and tracker answers", () => {
  const g = game(["Mafia", "Framer", "Detective", "Tracker", "Doctor", "Villager"], { mafia: "P6", Framer: "P5", Detective: "P5", Doctor: "P6", Tracker: "P1" });
  assert.match(maf.answer(g, "Detective"), /up/);
  g.picks.Detective = "P6"; assert.match(maf.answer(g, "Detective"), /down/);
  g.picks.Detective = "P1"; assert.match(maf.answer(g, "Detective"), /up/);
  assert.equal(maf.answer(g, "Tracker"), "P1 visited P6");
  g.picks.Tracker = "P5"; assert.equal(maf.answer(g, "Tracker"), "P5 visited P6");
  g.picks.Tracker = "P6"; assert.equal(maf.answer(g, "Tracker"), "P6 stayed home");
});

test("a dead role is still called, with nothing to pick", () => {
  const g = game(["Mafia", "Doctor", "Villager", "Villager", "Villager"]);
  g.players[1].alive = false;
  const step = maf.nightSteps(g).find((s) => s.key === "Doctor");
  assert.equal(step.live, false);
  assert.deepEqual(step.choices, []);
  assert.ok(!maf.nightSteps(g)[0].choices.includes("P2"));
});

test("votes and wins", () => {
  const g = game(["Mafia", "Jester", "Executioner", "Villager", "Villager"]);
  g.players[2].target = "P4";
  assert.match(maf.voteOut(g, "P2").solo, /Jester/);
  assert.match(maf.voteOut(g, "P4").solo, /Executioner/);
  assert.equal(maf.voteOut(g, "P1").winner, "Town");
  assert.equal(maf.voteOut(g, "").voted, "");
  assert.equal(maf.winner(game(["Mafia", "Villager"])), "Mafia");
  assert.equal(maf.winner(game(["Mafia", "Villager", "Serial Killer"])), "");
  assert.equal(maf.winner(game(["Serial Killer"])), "Serial Killer");
  assert.equal(maf.winner(game([])), "Nobody");
});
