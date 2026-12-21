import { test } from "node:test";
import assert from "node:assert/strict";
import {
  sequence,
  position,
  playhead,
  atTime,
  repeating,
} from "../src/timeline.ts";
import { assessSequence } from "../src/analysis.ts";
test("bar boundaries and the playhead follow one clock", () => {
  const cues = sequence([55, 56, 55], ["Ma", "Ma", "Ma"], 1500);
  assert.deepEqual(
    [-1, 0, 1499, 1500, 3000, 4500].map((t) => atTime(cues, t)),
    [-1, 0, 0, 1, 2, -1],
  );
  for (const c of cues) {
    assert.equal(position(c.start, c.start), playhead);
    assert.ok(position(c.start, c.start + 400) < playhead);
  }
  for (const now of [0, 2499, 2500, 1000111])
    assert.equal(atTime(repeating(55, now), now), 1);
});
test("evaluate notes independently without filling silence", () => {
  const trace = Array.from({ length: 113 }, (_, i) => ({
    time: i * 40,
    note: i < 38 ? 55 : i < 75 ? 55 : undefined,
  }));
  assert.deepEqual(
    assessSequence(trace, [55, 56, 55], 1500).map((r) => r?.verdict),
    ["Getroffen", "Zu tief", undefined],
  );
});
