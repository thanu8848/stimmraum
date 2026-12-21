import { alternative } from "../src/analysis.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { estimate, suggest, compareParts } from "../src/analysis.ts";
const samples = (fn) =>
  Array.from({ length: 76 }, (_, i) => ({ time: i * 40, note: fn(i * 40) }));
const attempt = (pitch, comfortable = true) => ({ pitch, comfortable });
const choices = (...ns) => suggest(ns.map((n) => attempt(n)));
test("Robust against onset, trailing noise and brief gaps", () => {
  assert.equal(
    estimate(
      samples((t) => (t < 300 || t > 2700 ? 75 : t === 920 ? undefined : 55)),
    ),
    55,
  );
});
test("Silence, short, unstable or interrupted signals", () => {
  for (const fn of [
    () => undefined,
    (t) => (t < 1500 ? 55 : undefined),
    (t) => (t < 1500 ? 55 : 59),
  ])
    assert.equal(estimate(samples(fn)), undefined);
  assert.equal(
    estimate(samples(() => 55).filter((_, i) => i % 4 === 0)),
    undefined,
  );
});
test("Comfort and agreement required", () => {
  assert.deepEqual(suggest([attempt(55), attempt(55, false), attempt(59)]), []);
  assert.deepEqual(choices(54.9, 55.2, 57), [55]);
  assert.deepEqual(choices(55, 56, 57), []);
  assert.deepEqual(choices(55, 56, 57, 57), [57]);
  assert.deepEqual(choices(55, 67, 79), []);
  assert.deepEqual(choices(35, 35), []);
  assert.deepEqual(choices(85, 85), []);
  assert.deepEqual(choices(55, 56), [55, 56]);
});
test("Compare only sufficiently voiced parts", () => {
  assert.equal(compareParts(samples((t) => (t < 1500 ? 55 : 54))), -1);
  assert.equal(
    compareParts(samples((t) => (t < 1500 ? 55 : undefined))),
    undefined,
  );
});
test("Alternative requires repeated consistent notes at the same target", () => {
  const echo = { target: 55, pitch: 56.2 };
  assert.equal(alternative(echo, { target: 55, pitch: 55.9 }), 56);
  assert.equal(alternative(echo, { target: 54, pitch: 56 }), undefined);
  assert.equal(alternative(echo, { target: 55, pitch: 58 }), undefined);
  assert.equal(alternative(undefined, echo), undefined);
});
import { assessParts, focus } from "../src/analysis.ts";
test("Two equally flat syllables do not count as a hit", () => {
  const low = assessParts(
    samples(() => 54),
    55,
  );
  assert.deepEqual(
    low.map((x) => x.verdict),
    ["Zu tief", "Zu tief"],
  );
  const split = assessParts(
    samples((t) => (t < 1500 ? 55 : 56)),
    55,
  );
  assert.deepEqual(
    split.map((x) => x.verdict),
    ["Getroffen", "Zu hoch"],
  );
  assert.match(focus([...split, ...split]), /halten/);
  assert.equal(
    assessParts(
      samples((t) => (t < 1500 ? 55 : undefined)),
      55,
    )[1],
    undefined,
  );
});
