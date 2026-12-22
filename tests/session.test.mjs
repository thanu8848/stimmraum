import test from "node:test";
import assert from "node:assert/strict";
import { begin, accept, heard, current } from "../src/session.ts";
import { today } from "../src/rangeAnalysis.ts";
import { withLesson, lessonPlan } from "../src/lesson.ts";
import { readProfile, writeProfile } from "../src/profileStorage.ts";
import { exercises } from "../src/assessment.ts";
const fresh = { history: [] };
const take = (task, verdict = "Getroffen") =>
  task.cues.map((c) => ({ ...c, verdict }));
function complete(profile, verdict) {
  let s = begin(profile, 55);
  if (current(s).kind === "listen") s = heard(s, [true, undefined]);
  for (const task of s.plan.tasks) {
    assert.equal(current(s).task, task);
    s = accept(s, take(task, verdict));
  }
  assert.equal(current(s).kind, "summary");
  return withLesson(profile, s.summary);
}
const second = complete(fresh);
test("The four arrangements cover all lyric lines and still rotate beyond 60 lessons", () => {
  let p = fresh;
  const rows = new Set();
  for (let i = 0; i < 65; i++) {
    const { tasks, rotation, row } = lessonPlan(p, 55);
    assert.equal(rotation, i % 4);
    rows.add(row);
    const [la, text] = tasks.slice(-2);
    assert.deepEqual(
      la.cues.map((c) => ({ ...c, label: "" })),
      text.cues.map((c) => ({ ...c, label: "" })),
    );
    assert.ok(
      tasks.every((t) => t.cues.every((c) => [54, 55, 56].includes(c.note))),
    );
    p = complete(p);
  }
  assert.equal(p.lessons.length, 60);
  assert.equal(rows.size, 4);
});
test("Hearing, singing, repeated clicks and absent signals are independent", () => {
  let s = begin(second, 55);
  assert.equal(current(s).kind, "listen");
  assert.equal(accept(s, take(s.plan.tasks[0])), s);
  s = heard(s, [false, undefined]);
  assert.deepEqual(s.listening, { hit: 0, total: 1 });
  assert.equal(current(s).total, 5);
  assert.equal(heard(s, [true, true]), s);
  const first = current(s).task;
  assert.equal(accept(s, take(first, "Unklar")), s);
  assert.equal(accept(s, take(s.plan.tasks[2])), s);
  s = accept(s, take(first));
  assert.equal(accept(s, take(first)), s);
  assert.equal(current(s).number, 2);
});
test("Prior errors preserve direction with a new exercise and lyric", () => {
  const p = complete(fresh, "Zu tief");
  const plan = lessonPlan(p, 55);
  assert.equal(plan.focus, "up");
  assert.equal(plan.row, 2);
  assert.deepEqual(
    plan.tasks.map((t) => t.id),
    ["open", "up", "arch", "la", "text"],
  );
});
test("One or two measured tones limit every exercise, including later rounds", () => {
  let p = fresh;
  for (let round = 0; round < 4; round++) {
    for (const notes of [[55], [54, 55], [55, 56]]) {
      const history = notes.map((note) => ({
        note,
        rating: "Leicht",
        day: today(),
        duration: 2000,
      }));
      const plan = lessonPlan({ ...p, history }, 55);
      assert.ok(
        plan.tasks.every((t) => t.cues.every((c) => notes.includes(c.note))),
      );
      if (notes.length === 1) assert.equal(plan.tasks[1].id, "pulse");
    }
    p = complete(p);
  }
});
test("Placement and training share song contours and step patterns", () => {
  const plan = lessonPlan(complete(second), 55);
  const placement = exercises(fresh, 55);
  const contour = (t) => t.cues.map((c) => Math.sign(c.note - t.cues[0].note));
  assert.deepEqual(contour(plan.tasks[2]), contour(placement.tasks[0]));
  assert.deepEqual(
    contour(plan.tasks.at(-1)),
    contour(placement.tasks[plan.row + 4]),
  );
});
test("Five tasks persist and the old four-task format remains readable", () => {
  const p = complete(second);
  let value;
  globalThis.localStorage = {
    getItem: () => value,
    setItem: (_, v) => (value = v),
  };
  try {
    writeProfile(p);
    assert.equal(readProfile().lessons.at(-1).scores.length, 5);
    assert.equal(readProfile().lessons.at(-1).listening.total, 1);
    const legacy = {
      ...second,
      lessons: second.lessons.map(({ rotation, exercises, row, ...l }) => l),
    };
    writeProfile(legacy);
    assert.equal(readProfile().lessons.length, 1);
    assert.equal(lessonPlan(readProfile(), 55).focus, "down");
  } finally {
    delete globalThis.localStorage;
  }
});
test("Placement can prioritize melodic recognition or sustained singing", () => {
  const planFor = (skill) =>
    lessonPlan({ history: [], report: { tips: [{ skill }] } }, 55);
  assert.equal(planFor("recognize").listening, "phrases");
  assert.equal(planFor("ear").listening, "pairs");
  assert.equal(planFor("steady").tasks[0].id, "steady");
});
