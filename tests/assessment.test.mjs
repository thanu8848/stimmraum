import test from "node:test";
import assert from "node:assert/strict";
import { questions, exercises, evaluate, report } from "../src/assessment.ts";
import { today } from "../src/rangeAnalysis.ts";
const { tasks, notes } = exercises({ history: [] }, 55);
const sample = (task, pitch = (n) => n) =>
  evaluate(
    task.cues,
    task.cues.flatMap(({ start, duration, note }, j) =>
      Array.from({ length: duration / 40 }, (_, i) => ({
        time: start + i * 40,
        note: pitch(note, i, j),
      })),
    ),
  );
const score = (takes, answers = []) =>
  report(55, notes, { hit: 0, total: 0 }, answers, takes);
test("Balanced hearing tasks with consistent answers", () => {
  for (let i = 0; i < 20; i++) {
    const quiz = questions();
    assert.equal(quiz.length, 10);
    for (const { a, b, answer } of quiz)
      assert.equal(
        answer,
        a.join() == b.join()
          ? "Gleich"
          : a.length > 1
            ? "Anders"
            : a[0] < b[0]
              ? "Höher"
              : "Tiefer",
      );
    for (const answer of ["Höher", "Tiefer", "Anders"])
      assert.equal(quiz.filter((q) => q.answer === answer).length, 2);
  }
});
test("Exercise transposition respects a narrow measured range", () => {
  const history = [54, 55, 56].map((note) => ({
    note,
    rating: "Leicht",
    day: today(),
    duration: 1500,
  }));
  const result = exercises({ history }, 55);
  assert.deepEqual(result.notes, [54, 55, 56]);
  assert.ok(result.verified);
  assert.ok(
    result.tasks.every((t) =>
      t.cues.every((c) => result.notes.includes(c.note)),
    ),
  );
  assert.ok(tasks[7].blind);
  for (const n of [36, 84])
    assert.ok(
      exercises({ history: [] }, n).notes.every((p) => p >= 36 && p <= 84),
    );
});
test("Perfect singing and imperfect hearing are scored separately", () => {
  const r = score(
    tasks.map((t) => sample(t)),
    Array(10).fill(false),
  );
  assert.deepEqual(
    r.tips.map((t) => t.skill),
    ["ear", "recognize"],
  );
  for (const k of ["melody", "song", "up", "down", "jumps", "steady"])
    assert.ok(r.strong.includes(k));
  assert.deepEqual(r.counts.blind, { hit: 4, total: 4 });
  assert.equal(r.counts.song.total, 12);
});
test("Silence, sparse samples and skipped questions give no penalties", () => {
  const r = score(
    tasks.map((t) => evaluate(t.cues, [{ note: 50, time: 600 }])),
    [undefined],
  );
  assert.ok(Object.values(r.counts).every((c) => !c.total));
  assert.equal(r.tips.length, 0);
});
test("Consistent transposition preserves intervals", () => {
  const r = score(tasks.slice(0, 4).map((t) => sample(t, (n) => n + 2)));
  assert.equal(r.shifted, 4);
  assert.equal(r.counts.melody.hit, 0);
  assert.deepEqual(
    r.tips.map((t) => t.skill),
    ["melody"],
  );
});
test("One poor line is insufficient. Repeated errors give a concrete word and correction", () => {
  const poor = tasks.map((t) => sample(t, (n) => n - 1));
  assert.equal(score([poor[0]]).tips.length, 0);
  const r = score(poor);
  const tip = r.tips.find((t) => t.skill === "song");
  assert.equal(tip.task, 4);
  assert.match(tip.text, /Hell.*höher/);
});
test("Unsteady sustained words are distinguished from stable flat singing", () => {
  const r = score(
    tasks.map((t) =>
      sample(t, (n, i, j) => (j === 3 ? n + (i % 2 ? 1 : -1) : n)),
    ),
  );
  assert.equal(r.counts.steady.hit, 0);
  assert.ok(r.tips.some((t) => t.skill === "steady"));
});
test("Single notes need evidence from both exercises", () => {
  for (const missedBoth of [true, false]) {
    const r = report(55, notes, { hit: 2, total: 4, missedBoth }, [], []);
    assert.equal(r.tips.length, missedBoth ? 1 : 0);
  }
});
test("Small steps are identified in both directions", () => {
  const r = score(tasks.map((t) => sample(t, () => 55)));
  for (const key of ["up", "down"])
    assert.match(r.tips.find((t) => t.skill === key).text, /zu klein/);
});
test("A strained start is blocked even if another key would fit", () => {
  assert.ok(
    exercises(
      { history: [{ note: 55, rating: "Anstrengend", day: today() }] },
      55,
    ).blocked,
  );
});
