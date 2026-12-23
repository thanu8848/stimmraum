import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  compareWindows,
  reference,
  summarize,
} from "./pitch-comparison/validation.mjs";

test("Manual pitch contours keep silence and annotation gaps separate", () => {
  const ref = reference(
    [
      [20, 0],
      [40, 60.15],
      [80, 61],
    ],
    20,
  );
  assert.equal(ref(0), undefined);
  assert.equal(ref(20), 0);
  assert.equal(ref(37), 60.15);
  assert.equal(ref(60), undefined);
  assert.equal(ref(91), undefined);
  assert.throws(() =>
    reference(
      [
        [20, 0],
        [20, 42],
      ],
      20,
    ),
  );
});

test("An onset follows the same voice for 80 ms and previews never count as confirmed", () => {
  const report = { metrics: {}, singers: {} };
  summarize(
    report,
    [
      { ref: 0, note: 60 },
      { ref: 60, preview: 60 },
      { ref: 60, note: 48 },
      { ref: 60, note: 60.35 },
      { ref: undefined, note: 55 },
    ],
    "A",
  );
  const { live, onset0, onset40, onset80, withPreview } = report.metrics;
  assert.deepEqual(live, {
    voiced: 3,
    hit: 1,
    missed: 1,
    octave: 1,
    unvoiced: 1,
    alarm: 1,
  });
  assert.equal(onset0.missed, 1);
  assert.equal(onset40.octave, 1);
  assert.equal(onset80.hit, 1);
  assert.equal(withPreview.hit, 2);
  assert.deepEqual(report.singers.A, live);
});

test("Real scoring logic distinguishes abstention from a wrong correction", () => {
  for (const [note, kind] of [
    [60, "agree"],
    [undefined, "lost"],
    [62, "wrong"],
  ]) {
    const results = {};
    compareWindows(
      results,
      Array.from({ length: 76 }, (_, i) => ({ time: i * 40, note, ref: 60 })),
    );
    for (const ms of [300, 600, 1000, 2700]) {
      assert.ok(results[ms][kind] > 0);
      if (kind !== "lost") assert.equal(results[ms].lost, 0);
    }
    assert.equal(results[2700].trials, 1);
    assert.equal(results[600].trials, 15);
  }
});

test("Phase 3K results reconcile by singer, pitch band and decision", () => {
  for (const [name, tracks, voices] of [
    ["vocadito", 40, 29],
    ["mir1k", 1000, 19],
    ["dagstuhl", 8, 8],
  ]) {
    const data = JSON.parse(
      readFileSync(
        new URL("./pitch-comparison/" + name + ".json", import.meta.url),
        "utf8",
      ),
    );
    assert.equal(data.tracks, tracks);
    assert.equal(data.singers.length, voices);
    const { metrics: m } = data;
    for (const k of Object.keys(m.live)) {
      assert.equal(
        data.singers.reduce((n, s) => n + s[k], 0),
        m.live[k],
      );
    }
    for (const k of ["voiced", "hit", "missed", "octave"]) {
      assert.equal(
        ["belowC3", "C3", "C4", "aboveOrAtC5"].reduce(
          (n, b) => n + (m[b]?.[k] ?? 0),
          0,
        ),
        m.live[k],
      );
    }
    for (const w of Object.values(data.windows))
      assert.equal(w.agree + w.lost + w.wrong, w.trials);
  }
});

test("Phase 3L compares identical reference frames and singer groups with Phase 3K", () => {
  const results = JSON.parse(
    readFileSync(
      new URL("./pitch-comparison/phase3l.json", import.meta.url),
      "utf8",
    ),
  );
  for (const [ds, n] of [
    ["mir1k", 7],
    ["vocadito", 10],
    ["dagstuhl", 4],
  ]) {
    const { checkBefore, checkAfter, allAfter, checkBySinger } = results[ds];
    const allBefore = JSON.parse(
      readFileSync(
        new URL("./pitch-comparison/" + ds + ".json", import.meta.url),
        "utf8",
      ),
    );
    for (const [before, after] of [
      [checkBefore, checkAfter],
      [allBefore, allAfter],
    ]) {
      assert.equal(before.tracks, after.tracks);
      assert.equal(before.seconds, after.seconds);
      for (const [key, metric] of Object.entries(before.metrics)) {
        assert.equal(metric.voiced, after.metrics[key].voiced);
        assert.equal(metric.unvoiced, after.metrics[key].unvoiced);
      }
      for (const [ms, w] of Object.entries(after.windows)) {
        assert.equal(w.trials, before.windows[ms].trials);
        assert.equal(w.inconclusive, before.windows[ms].inconclusive);
        assert.equal(w.agree + w.lost + w.wrong, w.trials);
      }
    }
    assert.equal(checkBySinger.length, n);
    for (const [key, run] of [
      ["hitBefore", checkBefore],
      ["hitAfter", checkAfter],
    ]) {
      assert.equal(run.voices, n);
      assert.equal(
        checkBySinger.reduce((sum, s) => sum + s.voiced, 0),
        run.metrics.live.voiced,
      );
      assert.equal(
        checkBySinger.reduce((sum, s) => sum + s[key], 0),
        run.metrics.live.hit,
      );
    }
  }
});
