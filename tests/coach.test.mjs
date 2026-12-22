import test from "node:test";
import assert from "node:assert/strict";
import { suggest, priority } from "../src/coach.ts";
import { evaluate } from "../src/assessment.ts";
import { lessonPlan, summarizeLesson, withLesson } from "../src/lesson.ts";

const profile = { history: [] };
const plan = lessonPlan(profile, 55);
function sing(task, offset) {
  const trace = task.cues.flatMap((c, i) =>
    Array.from({ length: c.duration / 40 }, (_, k) => {
      const d = offset(i, k * 40);
      return {
        time: c.start + k * 40,
        note: d === undefined ? undefined : c.note + d,
      };
    }),
  );
  const take = evaluate(task.cues, trace);
  return { trace, take, offer: suggest(take, trace) };
}
const [hold, step, la, text] = plan.tasks;
test("Isolate exactly the missed transition at its original pitches", () => {
  const { offer } = sing(step, (i) => (i ? -0.8 : 0));
  assert.match(offer.prompt, /höher/);
  assert.deepEqual(
    offer.cues.map((c) => c.note),
    [54, 55],
  );
  assert.deepEqual(
    offer.cues.map((c) => c.start),
    [0, 1200],
  );
});
test("A word missed after success on La gets the same pitch twice", () => {
  const { take, trace } = sing(text, (i) => (i === 3 ? 1 : 0));
  const offer = suggest(take, trace, sing(la, () => 0).take);
  assert.deepEqual(
    offer.cues.map((c) => [c.note, c.label]),
    [
      [56, "La"],
      [56, "Tag"],
    ],
  );
  assert.doesNotMatch(
    suggest(take, trace, sing(la, () => undefined).take).title,
    /Wort/,
  );
});
test("Missing and successful notes do not trigger a correction", () => {
  for (const delta of [0, undefined])
    assert.equal(sing(hold, () => delta).offer, undefined);
  assert.equal(sing(step, (i) => (i ? 0 : undefined)).offer, undefined);
});
test("Separate uncertain duration, drift in both directions and offset", () => {
  const short = sing(hold, (_, t) => (t < 1000 ? 0 : undefined));
  assert.match(short.offer.reason, /Mikrofon/);
  for (const d of [1, -1]) {
    const moving = sing(hold, (_, t) => (t < 1000 ? 0 : d));
    assert.match(
      moving.offer.reason,
      d > 0 ? /wurdest du höher/ : /wurdest du tiefer/,
    );
    assert.doesNotMatch(suggest(moving.take, []).reason, /wurdest/);
    const flat = sing(hold, () => d);
    assert.match(flat.offer.prompt, /Mmm/);
    assert.match(flat.offer.reason, d > 0 ? /tiefer an/ : /höher an/);
  }
});
test("Only repeated, unambiguous patterns adapt the next hour", () => {
  const low = sing(text, () => -1).take,
    high = sing(step, () => 1).take;
  assert.equal(priority([low]), undefined);
  assert.equal(priority([low, low, high, high]), undefined);
  assert.equal(priority([low, low, high]), "low");
  const takes = plan.tasks.map(
    (t) => sing(t, (_, time) => (time % 600 < 300 ? -1 : 1)).take,
  );
  const lesson = summarizeLesson(55, "up", takes);
  assert.equal(lesson.priority, "steady");
  assert.equal(
    lessonPlan(withLesson(profile, lesson), 55).tasks[0].id,
    "steady",
  );
});
