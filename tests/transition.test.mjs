import test from "node:test";
import assert from "node:assert/strict";
import { changeHint, missedChange, repeatedChange } from "../src/transition.ts";
import { evaluate, report } from "../src/assessment.ts";
import { suggest } from "../src/coach.ts";
import { lessonPlan, summarizeLesson } from "../src/lesson.ts";
import { today } from "../src/rangeAnalysis.ts";

function phrase(from, to, actual, first = from) {
  const cues = [from, to].map((note, i) => ({
    note,
    label: "Ma",
    start: i * 1200,
    duration: 1200,
    row: 0,
  }));
  const samples = cues.flatMap((cue, i) =>
    Array.from({ length: 30 }, (_, j) => ({
      time: cue.start + j * 40,
      note: i ? actual : first,
    })),
  );
  return evaluate(cues, samples);
}
test("Coach gives the correct direction for undershooting, overshooting and a reversed interval", () => {
  for (const [a, b, x, issue] of [
    [55, 56, 55, "small"],
    [55, 54, 55, "small"],
    [55, 54, 53, "large"],
    [55, 56, 57, "large"],
    [55, 56, 54, "reverse"],
  ]) {
    const result = phrase(a, b, x);
    const change = missedChange(result, 1);
    assert.deepEqual(change, { from: a, to: b, issue });
    const drill = suggest(result, []);
    assert.equal(drill.reason, changeHint(change));
    assert.match(drill.reason, b > a ? /oben/ : /unten/);
    assert.deepEqual(
      drill.cues.map((c) => c.note),
      [a, b],
    );
  }
});
test("Do not diagnose silence, an octave error, a transposed phrase or a breath between lines", () => {
  for (const result of [
    phrase(54, 55, 56, 55),
    phrase(55, 54, undefined),
    phrase(55, 56, 68),
    phrase(55, 55, 54),
    phrase(55, 56, 56),
  ])
    assert.equal(missedChange(result, 1), undefined);
  const gap = phrase(55, 56, 55);
  gap[1].start += 900;
  assert.equal(missedChange(gap, 1), undefined);
});
test("A repeated missed interval is carried into training only while both targets are comfortable", () => {
  const miss = phrase(54, 56, 55),
    hit = phrase(54, 56, 56);
  assert.equal(repeatedChange([miss, undefined, hit]), undefined);
  assert.equal(repeatedChange([miss, hit, hit, miss]), undefined);
  const takes = [miss, hit, miss];
  const reportValue = report(55, [54, 55, 56], { hit: 1, total: 1 }, [], takes);
  const lesson = summarizeLesson(55, "down", takes);
  assert.deepEqual(lesson.transition, reportValue.transition);
  assert.deepEqual(lesson.transition, { from: 54, to: 56, issue: "small" });
  const p = {
    history: [54, 55, 56].map((note) => ({
      note,
      day: today(),
      rating: "Leicht",
      duration: 1600,
    })),
    start: 55,
    report: reportValue,
  };
  const plan = lessonPlan(p, 55);
  assert.equal(plan.tasks[1].title, "Dein Tonwechsel");
  assert.deepEqual(
    plan.tasks[1].cues.map((c) => c.note),
    [54, 56],
  );
  assert.equal(plan.focus, "up");
  p.history.push({ note: 56, day: today(), rating: "Anstrengend" });
  assert.equal(lessonPlan(p, 55).transition, undefined);
  assert.ok(
    lessonPlan(p, 55).tasks.every((t) => t.cues.every((c) => c.note !== 56)),
  );
});
