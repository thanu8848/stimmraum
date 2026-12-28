import test from "node:test";
import assert from "node:assert/strict";
import {
  learningPath,
  measureLesson,
  controlFor,
  validRecord,
} from "../src/learning.ts";
import { profileReview } from "../src/voiceRange.ts";
import { today } from "../src/rangeAnalysis.ts";
import { lessonPlan } from "../src/lesson.ts";
import { evaluate } from "../src/assessment.ts";
import { readProfile } from "../src/profileStorage.ts";
import { recommend, notesFor } from "../src/songbook.ts";
import { fitSong } from "../src/song.ts";

const good = { hit: 4, total: 4 },
  miss = { hit: 1, total: 4 };
const date = (i) => "2020-01-" + String(i).padStart(2, "0");
const rows = (day) =>
  [53, 54, 55, 56, 57].map((note) => ({
    note,
    target: note,
    day,
    rating: "Leicht",
    duration: 1400,
    spread: 0.25,
    stage: "Höher",
  }));
const base = { start: 55, history: rows(today()) };
const lesson = (day, skills, control) => ({
  day,
  start: 55,
  focus: "down",
  feedback: "",
  scores: [good, good, good, good],
  learning: {
    version: 1,
    skills,
    steadyNotes: [55],
    ...(control ? { control } : {}),
  },
});
const profile = (...skills) => ({
  ...base,
  lessons: skills.map((s, i) => ({
    ...lesson(date(i + 1), s),
    rotation: i % 4,
  })),
});
test("Coach proposes range, key trial, confirmation on another day and rest", () => {
  assert.equal(profileReview({ history: [] }, 55).next, "range");
  assert.equal(profileReview(base, 55).next, "compare");
  const checked = {
    ...base,
    comparisons: [
      { day: today(), start: 55, passages: [{ feel: "Anstrengend" }] },
    ],
  };
  assert.equal(profileReview(checked, 55).next, "pause");
  const previous = { history: [...rows(date(1)), ...rows(date(2))] };
  const review = profileReview(previous, 55);
  assert.deepEqual(review.training, []);
  assert.deepEqual(review.steady, [53, 54, 55, 56, 57]);
  assert.deepEqual(profileReview(base, 55).steady, []);
  assert.equal(
    profileReview({ ...base, history: base.history.slice(0, 3) }, 55).next,
    "assess",
  );
});
test("One day cannot create a trend, repeated misses beat a single good day, two successes release it", () => {
  const poor = { up: miss, single: good };
  const one = profile(poor, poor);
  one.lessons[1].day = date(1);
  assert.deepEqual(learningPath(one).needs, []);
  const p = profile(poor, poor, { up: good, single: good });
  const path = learningPath(p);
  assert.deepEqual(path.needs, ["up"]);
  assert.ok(path.strengths.includes("single"));
  assert.deepEqual(path.stable, [55]);
  const plan = lessonPlan(p, 55);
  assert.equal(plan.focus, "up");
  assert.deepEqual(
    plan.tasks.slice(1, 3).map((t) => t.id),
    ["up", "rise"],
  );
  assert.deepEqual(
    plan.tasks[1].cues.map((c) => c.note),
    [54, 55],
  );
  const song = recommend(p, 55);
  assert.ok(song.confirmed);
  const score = notesFor(song.piece, 0, song.line);
  const fit = fitSong(p, 55, score);
  assert.ok(score.every((c) => fit.safe.includes(c.note + fit.base)));
  assert.ok(score.some((c, i) => i && c.note > score[i - 1].note));
  const recovered = profile(poor, poor, { up: good }, { up: good });
  assert.ok(!learningPath(recovered).needs.includes("up"));
  assert.equal(lessonPlan(p, 55).tasks[0].title, "Kontrollton");
});
test("Supported areas select tasks, listening and independent singing, then restore guidance", () => {
  const plan = (k) => lessonPlan(profile({ [k]: miss }, { [k]: miss }), 55);
  assert.equal(plan("ear").listening, "pairs");
  assert.equal(plan("steady").tasks[0].id, "steady");
  assert.equal(plan("single").tasks[0].id, "repeat");
  assert.equal(plan("rhythm").tasks[1].id, "pulse");
  assert.match(plan("jumps").tasks[2].id, /jump/);
  assert.equal(
    lessonPlan(profile({ song: good }, { song: good }), 55).tasks.at(-1).blind,
    true,
  );
  assert.equal(
    lessonPlan(
      profile({ song: good, blind: miss }, { song: good, blind: miss }),
      55,
    ).tasks.at(-1).blind,
    false,
  );
  const due = profile({ ear: good }, { ear: good }, {}, {}, {});
  assert.equal(learningPath(due).goal, "ear");
  assert.equal(lessonPlan(due, 55).listening, "pairs");
});
test("A late transition requires a clear previous pitch and eventual hit. A gap stays open", () => {
  const cues = lessonPlan(base, 55).tasks[1].cues;
  const take = (offset) =>
    evaluate(
      cues,
      Array.from({ length: 60 }, (_, i) => ({
        time: i * 40,
        note: i < 30 ? 54 : i < 40 ? offset : 55,
      })),
    );
  assert.equal(take(54)[1].onBeat, false);
  assert.equal(take(55)[1].onBeat, true);
  assert.equal(take(undefined)[1].onBeat, undefined);
  assert.deepEqual(
    measureLesson([[{ verdict: "Unklar", duration: 2400 }]]).skills,
    {},
  );
  assert.deepEqual(
    measureLesson([[{ verdict: "Kurz", duration: 2400 }]]).skills,
    { duration: { hit: 0, total: 1 } },
  );
  assert.equal(measureLesson([take(54)]).skills.rhythm.hit, 0);
});
test("Control comparisons require the same pitch, separate days and the same support", () => {
  const cue = {
    duration: 2400,
    label: "Ma",
    steady: true,
    actual: 55.17,
    note: 55,
  };
  const c = controlFor([cue], "manual");
  assert.equal(c.cents, 17);
  assert.equal(controlFor([{ ...cue, steady: false }], "manual"), undefined);
  const p = {
    ...base,
    lessons: [
      lesson(date(1), {}, { ...c, cents: 38 }),
      lesson(date(2), {}, { ...c, mode: "series" }),
      lesson(date(3), {}, { ...c, note: 56 }),
      lesson(date(4), {}, { ...c, cents: 25 }),
      lesson(date(4), {}, c),
    ],
  };
  assert.equal(learningPath(p).prior.cents, 38);
  assert.equal(learningPath(p).check.cents, 17);
});
test("Malformed optional progress cannot discard history or create successes", () => {
  const p = profile({ up: miss }, { up: good });
  p.lessons[1].learning.skills.up = { hit: 99, total: 4 };
  assert.ok(!validRecord(p.lessons[1].learning));
  globalThis.localStorage = { getItem: () => JSON.stringify(p) };
  try {
    const saved = readProfile();
    assert.equal(saved.lessons.length, 2);
    assert.deepEqual(saved.lessons[0], p.lessons[0]);
    assert.equal(saved.lessons[1].learning, undefined);
    assert.deepEqual(saved.history, base.history);
  } finally {
    delete globalThis.localStorage;
  }
});
test("Recheck a previously confirmed range only after four successful practice days", () => {
  const p = profile({}, {}, {}, {});
  p.history = rows("2019-12-01");
  const passages = [54, 55, 56].map((center) => ({
    center,
    step: 1,
    feel: "Leicht",
    aligned: true,
  }));
  p.comparisons = [
    { day: date(1), start: 55, passages },
    { day: date(2), start: 55, passages },
  ];
  assert.equal(profileReview(p, 55).refresh, true);
  assert.equal(profileReview(p, 55).next, "range");
  p.history.push(...rows(today()));
  assert.equal(profileReview(p, 55).refresh, false);
});
test("Recheck independent singing after a guided success day and delay repertoire on weak results", () => {
  const p = profile(
    { song: good, blind: miss },
    { song: good, blind: miss },
    { song: good },
  );
  assert.equal(lessonPlan(p, 55).tasks.at(-1).blind, true);
  p.lessons.at(-1).scores[3] = miss;
  assert.equal(recommend(p, 55), undefined);
});

test("Older successes prompt review without counting as current mastery", () => {
  const past = [
    { ear: good },
    { ear: good },
    ...Array(7).fill({ single: good }),
  ];
  const p = profile(...past);
  assert.equal(learningPath(p).goal, "ear");
  assert.ok(!learningPath(p).strengths.includes("ear"));
  assert.equal(lessonPlan(p, 55).listening, "pairs");
  assert.notEqual(learningPath(profile(...past, { ear: good })).goal, "ear");
  assert.equal(
    learningPath(profile(...past, { up: miss }, { up: miss })).goal,
    "up",
  );
});

test("Control history keeps the last comparable result per day", () => {
  const sample = (day, cents, note = 55, mode = "manual") =>
    lesson(date(day), {}, { note, mode, cents });
  const p = {
    ...base,
    lessons: [
      sample(1, 38),
      sample(1, 33),
      sample(2, 26),
      sample(3, 14, 54),
      sample(4, 18, 55, "series"),
      sample(5, 20),
    ],
  };
  assert.deepEqual(
    learningPath(p).checkpoints.map((c) => c.cents),
    [33, 26, 20],
  );
});
