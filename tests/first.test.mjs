import test from "node:test";
import assert from "node:assert/strict";
import { noteEvidence, reliable, exercises } from "../src/assessment.ts";
import { lessonPlan, summarizeLesson, withLesson } from "../src/lesson.ts";
import { practiceRange, today, latestLesson } from "../src/rangeAnalysis.ts";
import { fitSong } from "../src/song.ts";

const day = today();
const easy = (note, date = day) => ({
  day: date,
  note,
  rating: "Leicht",
  duration: 1600,
});
const profile = {
  start: 55,
  history: [53, 54, 55, 56, 57].map((n) => easy(n)),
};
const cue = (note, verdict = "Getroffen") => ({ note, verdict });
const hit = cue(55);
const miss = cue(55, "Zu tief");

test("Per-note confidence needs clear observations and hits in separate tasks", () => {
  assert.deepEqual(
    noteEvidence([undefined, [cue(56, "Unklar"), cue(55, "Kurz")]]),
    [],
  );
  assert.equal(reliable(noteEvidence([[hit, hit, hit]])[0]), false);
  assert.equal(reliable(noteEvidence([[hit], [hit]])[0]), false);
  assert.equal(
    reliable(
      noteEvidence([
        [hit, hit],
        [hit, miss],
      ])[0],
    ),
    false,
  );
  const [record] = noteEvidence([
    [hit, hit],
    [hit, hit, miss],
  ]);
  assert.deepEqual(record, {
    note: 55,
    total: 5,
    hit: 4,
    successfulTasks: 2,
    missedTasks: 1,
  });
  assert.equal(reliable(record), true);
});

test("Even narrow measured ranges constrain placement, song fitting and the lesson", () => {
  for (const notes of [[55], [54, 55], [55, 56]]) {
    const p = { start: 55, history: notes.map((n) => easy(n)) };
    const placement = exercises(p, 55);
    const plan = lessonPlan(p, 55);
    assert.deepEqual(placement.notes, notes);
    assert.deepEqual(fitSong(p, 60).safe, notes);
    assert.deepEqual(plan.notes, notes);
    for (const task of [...placement.tasks, ...plan.tasks])
      assert.ok(task.cues.every((c) => notes.includes(c.note)));
    assert.equal(plan.tasks[1].id === "pulse", notes.length === 1);
  }
});

test("The last comfortable run is reused without filling gaps across dates", () => {
  const history = [
    easy(53, "2025-01-01"),
    easy(54, "2025-01-02"),
    easy(55, "2025-01-02"),
    easy(57, "2025-01-02"),
  ];
  const p = { history, start: 55 };
  assert.deepEqual(fitSong(p, 60).safe, [54, 55]);
  assert.equal(lessonPlan(p, 55).source, "Zuletzt leicht");
  history.push(easy(55), easy(56));
  assert.deepEqual(practiceRange(history, 55).notes, [55, 56]);
  history.push({ ...easy(55), rating: "Anstrengend" });
  assert.equal(lessonPlan(p, 55), undefined);
  assert.equal(exercises(p, 55).blocked, true);
});

const weak = (note) =>
  noteEvidence([[cue(note, "Zu tief"), cue(note)], [cue(note, "Zu tief")]]);
const assessed = (note) => ({
  ...profile,
  history: [...profile.history],
  report: { date: day, start: 55, tips: [], byNote: weak(note) },
});
test("Use only a comfortable target missed across multiple tasks and include it in the piano pattern", () => {
  for (const n of [53, 54, 56, 57]) {
    const plan = lessonPlan(assessed(n), 55);
    assert.equal(plan.challenge, n);
    assert.equal(plan.focus, n < 55 ? "down" : "up");
    assert.ok(plan.tasks[1].cues.some((c) => c.note === n));
    assert.ok(plan.notes.includes(55));
  }
  const p = assessed(54);
  p.history.push({ ...easy(54), rating: "Anstrengend" });
  assert.equal(lessonPlan(p, 55).challenge, undefined);
  p.report.byNote = noteEvidence([[miss, miss], [hit]]);
  assert.equal(lessonPlan(p, 55).challenge, undefined);
});

test("On the same day a new placement supersedes an earlier lesson until the next completed lesson", () => {
  const takes = lessonPlan(profile, 55).tasks.map((t) =>
    t.cues.map((c) => ({
      ...c,
      verdict: c.note === 56 ? "Zu tief" : "Getroffen",
    })),
  );
  const lesson = summarizeLesson(55, "up", takes);
  assert.equal(lesson.byNote.find((r) => r.note === 56).missedTasks, 2);
  const p = { ...assessed(53), lessons: [lesson], assessmentLatest: true };
  assert.equal(latestLesson(p), undefined);
  assert.equal(lessonPlan(p, 55).challenge, 53);
  const next = withLesson(p, lesson);
  assert.equal(latestLesson(next), lesson);
  assert.equal(lessonPlan(next, 55).challenge, undefined);
  assert.equal(p.assessmentLatest, true);
  assert.equal(next.report, p.report);
});
