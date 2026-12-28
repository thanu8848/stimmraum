import test from "node:test";
import assert from "node:assert/strict";
import {
  sampleBand,
  analyzeGlide,
  centers,
  passage,
  addComparison,
  comfort,
} from "../src/voiceRange.ts";
import { lessonPlan } from "../src/lesson.ts";
import { fitSong } from "../src/song.ts";
import { today } from "../src/rangeAnalysis.ts";
const frames = (f) =>
  Array.from({ length: 160 }, (_, i) => ({ time: i * 40, note: f(i) }));
const start = 54;
const base = {
  start,
  history: [51, 52, 53, 54, 55, 56, 57].map((note) => ({
    note,
    day: today(),
    duration: 1700,
    rating: "Leicht",
  })),
};
const take = (center, off = 0) =>
  [-1, 0, 0, 1, -1, 0, 0, 1].map((n) => ({
    note: center + n,
    actual: center + n + off,
    verdict: off ? "Zu hoch" : "Getroffen",
  }));
const rate = (center, feel = "Leicht", off = 0) =>
  passage(center, feel, take(center, off));
const profile = (passages, previous = base, day = today()) => ({
  ...previous,
  comparisons: addComparison(previous, start, passages, day),
});
test("Speech excludes gaps and isolated peaks. Glides need real motion.", () => {
  assert.deepEqual(
    sampleBand(frames((i) => (i % 12 === 0 ? undefined : i === 5 ? 74 : 55))),
    { low: 55, middle: 55, high: 55 },
  );
  assert.equal(
    sampleBand(frames((i) => (i % 3 === 0 ? 54 : undefined))),
    undefined,
  );
  assert.equal(sampleBand(frames(() => undefined)), undefined);
  assert.equal(
    sampleBand(
      frames(() => 55),
      true,
    ),
    undefined,
  );
  const glide = sampleBand(
    frames((i) => 50 + 8 * Math.sin((i / 160) * Math.PI)),
    true,
  );
  assert.ok(glide.high - glide.low >= 5);
});
test("Two short peaks separated by an unsupported block do not confirm a glide", () => {
  const trace = frames((i) => {
    if (i >= 25 && i < 30) return i === 27 ? 51 : undefined;
    return i >= 20 && i < 35 ? 54 : 51;
  }).slice(0, 60);
  assert.equal(analyzeGlide(trace).band, undefined);
});
test("Three distinct transpositions all fit the measured run, including at the edges", () => {
  assert.deepEqual(centers([53, 54, 55, 56], 54), []);
  for (const start of [36, 38, 40]) {
    const notes = [36, 37, 38, 39, 40];
    const keys = centers(notes, start);
    assert.deepEqual(
      keys.map((k) => k.center),
      [38, 37, 39],
    );
    assert.ok(
      keys.every(
        ({ center, step }) =>
          notes.includes(center - step) && notes.includes(center + step),
      ),
    );
  }
});
test("Speaking, humming or a single clear song key cannot trigger classification", () => {
  assert.equal(
    comfort({ ...base, exploration: { speech: { middle: 54 }, hum: 54 } }, 54),
    undefined,
  );
  assert.equal(
    comfort(
      profile([rate(54), rate(52, "Leicht", 2), rate(56, "Leicht", 12)]),
      54,
    ),
    undefined,
  );
  assert.equal(
    comfort(profile([rate(54, "Unsicher"), rate(52, "Unsicher")]), 54),
    undefined,
  );
  const half = take(54);
  for (const n of half.slice(4)) n.actual = undefined;
  assert.equal(passage(54, "Leicht", half).aligned, false);
});
test("Comfort and clarity can guide training even if accuracy is low", () => {
  const p = profile([
    rate(54, "Unsicher"),
    rate(52, "Leicht", 0.55),
    rate(56, "Unsicher"),
  ]);
  assert.equal(comfort(p, 54).center, 52);
  assert.deepEqual(comfort(p, 54).names, []);
  assert.equal(lessonPlan(p, 54).notes[0], 52);
  const score = [{ note: 0, duration: 1200 }];
  assert.equal(fitSong(base, 54, score).base, 54);
  assert.equal(fitSong(p, 54, score).base, 52);
  assert.equal(p.comparisons[0].passages[1].hits, 0);
});
test("A provisional tendency needs multiple easy trials, with one vote per day", () => {
  const days = [rate(54), rate(52), rate(56, "Unsicher")];
  const one = profile(days, base, "2025-01-02");
  assert.deepEqual(comfort(one, 54).names, ["Bariton"]);
  assert.equal(comfort(one, 54).days, 1);
  const repeat = profile(days, one, "2025-01-02");
  assert.equal(repeat.comparisons.length, 1);
  const two = profile(days, repeat, "2025-01-03");
  assert.equal(comfort(two, 54).days, 2);
  assert.equal(comfort(two, 60), undefined);
  assert.equal(comfort(two, 54, [53, 54, 55]), undefined);
  assert.equal(comfort(profile([rate(54, "Anstrengend")], two), 54), undefined);
});
test("Old suggestions respect newly blocked pitches and sample history is bounded", () => {
  let p = base;
  for (let d = 1; d < 25; d++)
    p = profile(
      [rate(54), rate(52), rate(56, "Unsicher")],
      p,
      "2025-01-" + String(d).padStart(2, "0"),
    );
  assert.equal(p.comparisons.length, 14);
  p = {
    ...p,
    history: [...p.history, { day: today(), rating: "Anstrengend", note: 53 }],
  };
  assert.equal(comfort(p, 54), undefined);
  assert.ok(!lessonPlan(p, 54).notes.includes(53));
});

test("The original song steps are preserved across the wider measured range", () => {
  const keys = centers([51, 52, 53, 54, 55, 56, 57], 54);
  assert.deepEqual(keys, [
    { center: 54, step: 2 },
    { center: 53, step: 2 },
    { center: 55, step: 2 },
  ]);
});
test("A damaged optional comparison does not hide a valid profile", async () => {
  const { readProfile } = await import("../src/profileStorage.ts");
  const record = profile([rate(54), rate(52)]);
  globalThis.localStorage = {
    getItem: () =>
      JSON.stringify({
        ...record,
        comparisons: [null, {}, ...record.comparisons],
        exploration: { speech: {} },
      }),
  };
  try {
    const loaded = readProfile();
    assert.equal(loaded.exploration, undefined);
    assert.deepEqual(loaded.comparisons, record.comparisons);
    assert.equal(loaded.start, 54);
  } finally {
    delete globalThis.localStorage;
  }
});

test("All six reference ranges support a provisional tendency with easy song evidence", () => {
  for (const [center, name] of [
    [50, "Bass"],
    [54, "Bariton"],
    [57, "Tenor"],
    [64, "Alt"],
    [67, "Mezzosopran"],
    [71, "Sopran"],
  ]) {
    const known = Array.from({ length: 7 }, (_, i) => center + i - 3);
    const p = {
      start: center,
      history: [],
      comparisons: [
        {
          day: today(),
          start: center,
          passages: [rate(center), rate(center - 1), rate(center + 1)],
        },
      ],
    };
    assert.ok(comfort(p, center, known).names.includes(name), name);
    assert.equal(comfort({ ...p, comparisons: [] }, center, known), undefined);
  }
});

test("A glide needs both directions on one connected arc", () => {
  assert.deepEqual(analyzeGlide(frames((i) => 52 + i / 20)), {
    up: true,
    down: false,
  });
  assert.deepEqual(analyzeGlide(frames((i) => 58 - i / 20)), {
    up: false,
    down: true,
  });
  assert.equal(
    analyzeGlide(frames((i) => 55 - 6 * Math.sin((i / 160) * Math.PI))).band,
    undefined,
  );
  assert.equal(
    analyzeGlide(frames((i) => (i === 80 ? 58 : 55))).band,
    undefined,
  );
  const arc = (i) => 50 + 8 * Math.sin((i / 160) * Math.PI);
  const gap = analyzeGlide(
    frames((i) => (i > 60 && i < 100 ? undefined : arc(i))),
  );
  assert.ok(gap.up && gap.down && !gap.band);
  const continuous = analyzeGlide(
    frames((i) => (i === 80 ? undefined : arc(i))),
  );
  assert.ok(continuous.band && continuous.up && continuous.down);
});

test("A damaged optional reading summary leaves the existing voice profile available", async () => {
  const { readProfile } = await import("../src/profileStorage.ts");
  const band = { low: 50, middle: 52, high: 54 };
  for (const support of [
    undefined,
    { ms: 500, covered: -4 },
    { ms: "x", covered: 8 },
    null,
  ]) {
    globalThis.localStorage = {
      getItem: () =>
        JSON.stringify({
          ...base,
          exploration: { day: today(), speech: { ...band, support }, hum: 52 },
        }),
    };
    try {
      assert.deepEqual(readProfile().exploration.speech, band);
      assert.equal(readProfile().exploration.hum, 52);
    } finally {
      delete globalThis.localStorage;
    }
  }
});

test("Singing guides the key while a matching hum can open the warm-up", () => {
  const exploration = {
    day: today(),
    hum: 54,
    speech: {
      low: 52,
      middle: 53,
      high: 55,
      support: { ms: 3000, covered: 5 },
    },
  };
  const natural = lessonPlan({ ...base, exploration }, 54);
  assert.ok(natural.placement.overlap);
  assert.equal(natural.tasks[0].id, "open");
  assert.equal(natural.warmup, 54);
  assert.equal(natural.placement.preference, undefined);
  const sparse = lessonPlan(
    {
      ...base,
      exploration: {
        ...exploration,
        speech: { ...exploration.speech, support: { ms: 1600, covered: 3 } },
      },
    },
    54,
  );
  assert.equal(sparse.placement.overlap, false);
  const far = lessonPlan(
    { ...base, exploration: { ...exploration, hum: 68 } },
    54,
  );
  assert.deepEqual(far.notes, natural.notes);
  assert.equal(far.tasks[0].id, "hold");
  const noRange = lessonPlan({ history: [], exploration }, 54);
  assert.equal(noRange.placement.nearHum, false);
  assert.equal(noRange.verified, false);
});

test("Repeated easy neighbours personalize the first exercise and song without classifying the voice", () => {
  const earlier = base.history
    .filter((o) => o.note >= 54)
    .map((o) => ({ ...o, day: "2020-01-01" }));
  const history = [...earlier, ...base.history];
  const p = { ...base, history };
  const plan = lessonPlan(p, 54);
  assert.deepEqual(plan.placement.core, [54, 55, 56, 57]);
  assert.equal(plan.warmup, 55);
  assert.equal(plan.placement.preference, undefined);
  assert.equal(plan.tasks[0].cues[0].note, 55);
  assert.equal(fitSong(p, 54, [{ note: 0, duration: 1200 }]).base, 55);
  const blocked = lessonPlan(
    {
      ...p,
      history: [...history, { day: today(), note: 55, rating: "Anstrengend" }],
    },
    54,
  );
  assert.equal(blocked.warmup, 54);
  assert.ok(blocked.tasks.every((t) => t.cues.every((c) => c.note < 55)));
});

test("Only recent agreement on distinct days allows a two-semitone shift", () => {
  const low = [rate(52), rate(54, "Unsicher"), rate(56, "Unsicher")];
  const one = profile(low, base, "2020-01-01");
  const two = profile(low, one, "2020-01-02");
  const dup = { ...one, comparisons: [...one.comparisons, ...one.comparisons] };
  assert.equal(comfort(dup, 54).confirmed, false);
  assert.equal(lessonPlan(dup, 54).warmup, 53);
  const plan = lessonPlan(two, 54);
  assert.ok(plan.placement.preference.confirmed);
  assert.equal(plan.start, 54);
  assert.equal(plan.warmup, 52);
  assert.deepEqual(plan.notes, [51, 52, 53]);
  assert.ok(
    plan.tasks.every((t) => t.cues.every((c) => plan.notes.includes(c.note))),
  );
  const changed = profile([rate(56), rate(54, "Unsicher")], two, "2020-01-03");
  const back = profile(low, changed, "2020-01-04");
  assert.equal(comfort(back, 54).confirmed, false);
  assert.ok(comfort(back, 54).conflicting);
  assert.deepEqual(comfort(back, 54).names, []);
  assert.equal(lessonPlan(back, 54).warmup, 53);
  const targeted = lessonPlan(
    {
      ...two,
      report: {
        start: 54,
        tips: [],
        transition: { from: 54, to: 55, issue: "small" },
      },
    },
    54,
  );
  assert.equal(targeted.warmup, 54);
  assert.deepEqual(
    targeted.tasks[1].cues.map((c) => c.note),
    [54, 55],
  );
});

test("All six repertoire labels and overlapping ranges remain provisional", () => {
  for (const [mid, expected] of [
    [50, ["Bass"]],
    [54, ["Bariton"]],
    [57, ["Tenor"]],
    [64, ["Alt"]],
    [67, ["Mezzosopran"]],
    [71, ["Sopran"]],
    [52, ["Bariton", "Bass"]],
  ]) {
    const p = profile([rate(mid), rate(mid + 1)], {
      history: base.history.map((o) => ({ ...o, note: o.note + mid - 54 })),
    });
    p.comparisons[0].start = mid;
    const result = comfort(p, mid);
    assert.deepEqual(result.names, expected);
    assert.equal(result.confirmed, false);
  }
});

test("Unclear comparisons preserve historical comfort without confirming a voice type", () => {
  const keys = [rate(54), rate(52), rate(56, "Unsicher")];
  const old = profile(keys, profile(keys, base, "2025-01-01"), "2025-01-02");
  assert.ok(comfort(old, 54).confirmed);
  const short = take(52);
  short[0].verdict = "Kurz";
  short[1].verdict = "Unklar";
  const unclear = passage(52, "Leicht", short);
  assert.equal(unclear.aligned, false);
  const current = profile([rate(54), unclear, rate(56, "Leicht", 2)], old);
  const result = comfort(current, 54);
  assert.equal(result.center, comfort(old, 54).center);
  assert.equal(result.confirmed, false);
  assert.deepEqual(result.names, []);
  assert.equal(
    lessonPlan(current, 54).placement.source,
    "Früherer Liedvergleich",
  );
  assert.ok(comfort(profile(keys, current), 54).confirmed);
});
