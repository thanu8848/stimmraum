import test from "node:test";
import assert from "node:assert/strict";
import {
  measure,
  advance,
  summarize,
  easy,
  today,
} from "../src/rangeAnalysis.ts";
const samples = (n, count = 60) =>
  Array.from({ length: count }, (_, i) => ({ time: i * 40, note: n }));
const row = (note, day = "a", rating = "Leicht", duration = 1600) => ({
  note,
  day,
  rating,
  duration,
});
test("actual pitch instead of requested target, octave and ambiguous notes open", () => {
  assert.equal(measure(samples(57), 58).note, 57);
  for (const n of [undefined, 43, 67, 55.46, NaN])
    assert.equal(measure(samples(n), 55), undefined);
  assert.equal(measure(samples(55.35), 55).note, 55);
});
test("short, intermittent and unstable audio", () => {
  assert.equal(measure(samples(55, 20), 55), undefined);
  assert.equal(
    easy({ ...measure(samples(55, 28), 55), rating: "Leicht" }),
    false,
  );
  assert.equal(
    measure(
      samples(55).map((s, i) => (i % 20 ? s : { time: s.time })),
      55,
    ),
    undefined,
  );
  assert.equal(
    measure(
      samples(55).map((s, i) => ({ ...s, note: i % 2 ? 54 : 56 })),
      55,
    ),
    undefined,
  );
});
test("example session and unknown gaps", () => {
  const rows = [55, 54, 53, 52, 55, 56, 57].map((n) => row(n));
  rows.push(row(51, "a", "Nur kurz"), row(59));
  const s = summarize(rows, 55, "a");
  assert.deepEqual(s.comfortable, [52, 53, 54, 55, 56, 57]);
  assert.ok(s.reached.has(51) && !s.reached.has(58));
  assert.deepEqual(summarize(rows, 55, "b").comfortable, []);
});
test("two distinct days, strain and later recovery", () => {
  const history = [row(55), row(55)];
  assert.equal(summarize(history, 55, "a").repeated.size, 0);
  history.push(row(55, "b"));
  assert.ok(summarize(history, 55, "b").repeated.has(55));
  history.push(row(55, "b", "Anstrengend"), row(55, "c"));
  assert.deepEqual(summarize(history, 55, "c").training, []);
  history.push(row(55, "d"));
  assert.deepEqual(summarize(history, 55, "d").training, [55]);
  assert.equal(today(new Date(2026, 0, 2)), "2026-01-02");
});
test("round returns to center and respects both boundaries", () => {
  for (const start of [36, 55, 84]) {
    let pos = { stage: "Startton", target: start, steps: 0 };
    const path = [];
    while (pos) {
      path.push(pos.target);
      assert.ok(path.length <= 10);
      pos = advance(start, pos, true);
    }
    assert.ok(Math.min(...path) >= 36 && Math.max(...path) <= 84);
    if (start === 55)
      assert.deepEqual(path, [55, 54, 53, 52, 51, 55, 56, 57, 58, 59]);
  }
  assert.equal(
    advance(55, { stage: "Tiefer", target: 54, steps: 1 }, false).target,
    55,
  );
  assert.equal(
    advance(55, { stage: "Zurück zur Mitte", target: 55, steps: 0 }, false),
    undefined,
  );
});
import { orientation } from "../src/rangeAnalysis.ts";
test("Range comparison needs both sides and shows overlapping references", () => {
  assert.equal(orientation([55, 56, 57, 58, 59], 55), undefined);
  assert.equal(orientation([54, 55, 56], 55), undefined);
  assert.deepEqual(
    orientation([52, 53, 54, 55, 56, 57], 55).map((r) => r.name),
    ["Bass", "Bariton", "Tenor"],
  );
});
import { unclearRangeHint } from "../src/rangeAnalysis.ts";
import { difficultSides } from "../src/assessment.ts";
test("Unclear input is distinct from pitch direction, drift and register errors", () => {
  assert.match(unclearRangeHint(samples(undefined), 42), /Pegel|pegel/);
  assert.match(unclearRangeHint(samples(42.46), 42), /tiefer/);
  assert.match(unclearRangeHint(samples(71.54), 72), /höher/);
  assert.match(unclearRangeHint(samples(60), 72), /Abstand/);
  assert.match(unclearRangeHint(samples(72, 10), 72), /kurz/);
  const notes = [51, 52, 53, 54, 55, 56].map((note, i) => ({
    note,
    total: i === 0 ? 2 : 5,
    hit: i === 5 ? 4 : 1,
    missedTasks: i === 1 ? 1 : 2,
  }));
  assert.deepEqual(difficultSides(notes, 54), { lower: [53], upper: [55] });
});
