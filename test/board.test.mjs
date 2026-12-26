import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LAYOUTS, PIPS, buildGeometry, generate, rankCorners, bestSpots, resourceStats, cornerStats } from "../js/board.js";

const all = { hotApart: true, numbersApart: true, resourcesApart: true, desertsApart: true, shufflePorts: true };
const count = (list) => list.reduce((m, x) => ({ ...m, [x]: (m[x] || 0) + 1 }), {});

for (const [mode, hexes, corners, coast, ports] of [["standard", 19, 54, 30, 9], ["expanded", 30, 80, 38, 11]]) {
  const geo = buildGeometry(mode);

  test(`${mode}: shape`, () => {
    assert.equal(geo.hexes.length, hexes);
    assert.equal(LAYOUTS[mode].tiles.length, hexes);
    assert.equal(geo.corners.length, corners);
    assert.equal(geo.coast.length, coast);
    assert.equal(geo.ports.length, ports);
  });

  test(`${mode}: every port sits on the coast and none share a corner`, () => {
    geo.ports.forEach((p) => assert.equal(geo.across[p.hex][p.side], undefined));
    assert.equal(new Set(geo.ports.flatMap((p) => p.ends)).size, ports * 2);
    const at = geo.ports.map((p) => geo.coast.indexOf(p.ends[0])).sort((a, b) => a - b);
    at.forEach((x, i) => assert.ok(((at[(i + 1) % ports] - x + coast) % coast) >= 3));
  });

  test(`${mode}: 300 boards keep every rule and the right pieces`, () => {
    for (let n = 0; n < 300; n++) {
      const b = generate(geo, all);
      assert.ok(b);
      assert.deepEqual(count(b.tiles.map((t) => t.resource)), count(LAYOUTS[mode].tiles));
      assert.deepEqual(count(b.tiles.map((t) => t.number).filter(Boolean)), count(LAYOUTS[mode].numbers));
      assert.deepEqual(count(b.ports), count(LAYOUTS[mode].ports.map((p) => p[3])));
      b.tiles.forEach((t, i) => geo.neighbors[i].forEach((j) => {
        const o = b.tiles[j];
        assert.notEqual(t.resource, o.resource);
        if (t.number) assert.notEqual(t.number, o.number);
        assert.ok(!([6, 8].includes(t.number) && [6, 8].includes(o.number)));
      }));
    }
  });

  test(`${mode}: ports stay put unless shuffled`, () => {
    assert.deepEqual(generate(geo, {}).ports, LAYOUTS[mode].ports.map((p) => p[3]));
  });

  test(`${mode}: best spots obey the distance rule`, () => {
    const b = generate(geo, all);
    const best = bestSpots(geo, rankCorners(geo, b));
    assert.equal(best.length, 6);
    best.forEach((s) => best.forEach((o) => assert.ok(!geo.corners[s.id].next.has(o.id))));
  });
}

test("odds match two dice", () => {
  const rolls = {};
  for (let a = 1; a < 7; a++) for (let b = 1; b < 7; b++) rolls[a + b] = (rolls[a + b] || 0) + 1;
  Object.entries(PIPS).forEach(([n, p]) => assert.equal(rolls[n], p));
});

test("a repeated number pays more but is not rolled more often", () => {
  const geo = buildGeometry("standard");
  const b = generate(geo, {});
  const id = geo.corners.findIndex((c) => c.hexes.length === 3);
  geo.corners[id].hexes.forEach((h, i) => { b.tiles[h] = { resource: ["wood", "ore", "ore"][i], number: [6, 6, 9][i] }; });
  const s = cornerStats(geo, b, id);
  assert.equal(s.pips, 14);
  assert.equal(s.chance, 9 / 36);
  assert.equal(s.kinds, 2);
  assert.equal(resourceStats(b).length, 5);
});

test("the 3D library has no static blocks, which break Safari before 16.4", () => {
  assert.doesNotMatch(readFileSync(new URL("../vendor/three.min.js", import.meta.url), "utf8"), /static\s*\{/);
});
