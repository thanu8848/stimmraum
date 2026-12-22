import test from "node:test";
import assert from "node:assert/strict";
import {
  lessonPlan,
  focusFor,
  score,
  summarizeLesson,
  withLesson,
  advice,
} from "../src/lesson.ts";
import { today } from "../src/rangeAnalysis.ts";
import {
  writeProfile,
  readProfile,
  profileKey,
} from "../src/profileStorage.ts";
const fresh = { history: [] };
const plan = lessonPlan(fresh, 55);
const good = plan.tasks.map((t) =>
  t.cues.map((c) => ({ ...c, verdict: "Getroffen" })),
);
const result = summarizeLesson(55, "up", good);
test("Daily lesson mirrors the melody and duration of the text", () => {
  assert.deepEqual(plan.notes, [54, 55, 56]);
  const [, step, la, song] = plan.tasks;
  assert.deepEqual(
    la.cues.map((c) => c.label),
    Array(4).fill("La"),
  );
  assert.equal(song.cues.map((c) => c.label).join(" "), "Hell wird der Tag");
  assert.deepEqual(
    la.cues.map((c) => ({ ...c, label: "" })),
    song.cues.map((c) => ({ ...c, label: "" })),
  );
  assert.deepEqual(
    step.cues.map((c) => c.note),
    [54, 55],
  );
});
test("Comfort zone, blocked notes and bounds constrain tasks", () => {
  for (const start of [36, 84])
    assert.ok(lessonPlan(fresh, start).notes.every((n) => n >= 36 && n <= 84));
  const history = [54, 55, 56].map((note) => ({
    note,
    day: today(),
    rating: "Leicht",
    duration: 2000,
  }));
  history[0].rating = "Anstrengend";
  assert.ok(
    lessonPlan({ history }, 55).tasks.every((t) =>
      t.cues.every((c) => [55, 56].includes(c.note)),
    ),
  );
  history[1].rating = "Anstrengend";
  assert.equal(lessonPlan({ history }, 55), undefined);
});
test("Choose a direction from placement and progress independently of manual pitch", () => {
  assert.equal(
    focusFor({ history: [], report: { tips: [{ skill: "down" }] } }),
    "down",
  );
  const profile = withLesson({ start: 60, history: [] }, result);
  assert.equal(profile.start, 60);
  assert.equal(focusFor(profile), "down");
  assert.deepEqual(
    lessonPlan(profile, 55).tasks[1].cues.map((c) => c.note),
    [56, 55],
  );
});
test("Unknown tones, shorter samples and low notes produce distinct feedback", () => {
  assert.deepEqual(score([{ verdict: "Unklar" }, { verdict: "Getroffen" }]), {
    hit: 1,
    total: 1,
  });
  assert.match(advice([{ verdict: "Kurz" }]), /Halte/);
  const miss = structuredClone(good);
  miss[3][0].verdict = "Zu tief";
  miss[3][1].verdict = "Zu tief";
  const outcome = summarizeLesson(55, "up", miss);
  assert.match(outcome.feedback, /La.*höher/);
  assert.equal(focusFor(withLesson(fresh, outcome)), "up");
});
test("Only compact records are retained, latest 60, preserving the original profile", () => {
  let p = fresh;
  for (let i = 0; i < 64; i++) p = withLesson(p, result);
  assert.equal(p.lessons.length, 60);
  assert.equal(fresh.lessons, undefined);
  assert.equal(p.start, 55);
  assert.ok(!JSON.stringify(p).includes("cues"));
});
test("Storage round trip, legacy profiles, failure and removal", () => {
  const data = new Map();
  globalThis.localStorage = {
    getItem: (k) => data.get(k),
    setItem: (k, v) => data.set(k, v),
    removeItem: (k) => data.delete(k),
  };
  try {
    data.set(profileKey, JSON.stringify({ start: 55, history: [] }));
    assert.equal(readProfile().start, 55);
    const p = withLesson(fresh, result);
    assert.ok(writeProfile(p));
    assert.deepEqual(readProfile(), p);
    assert.ok(writeProfile(fresh));
    assert.equal(data.size, 0);
    globalThis.localStorage.setItem = () => {
      throw Error();
    };
    assert.equal(writeProfile(p), false);
  } finally {
    delete globalThis.localStorage;
  }
});
test("Two measured tones support a real downward step and the corresponding lyric", () => {
  const history = [54, 55].map((note) => ({
    note,
    day: today(),
    rating: "Leicht",
    duration: 2000,
  }));
  const down = lessonPlan(
    { history, report: { tips: [{ skill: "down" }] } },
    55,
  );
  assert.deepEqual(
    down.tasks[1].cues.map((c) => c.note),
    [55, 54],
  );
  assert.deepEqual(
    down.tasks[3].cues.map((c) => c.note),
    [55, 54, 54, 54],
  );
});
