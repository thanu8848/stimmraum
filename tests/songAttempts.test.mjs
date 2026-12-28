import test from "node:test";
import assert from "node:assert/strict";
import {
  makeAttempt,
  appendAttempts,
  compareAttempts,
  atSpeed,
} from "../src/songAttempts.ts";
import { evaluate } from "../src/assessment.ts";
import { melody, songPulse } from "../src/song.ts";
import { learningPath } from "../src/learning.ts";
import { readProfile, writeProfile } from "../src/profileStorage.ts";
import { lessonPlan } from "../src/lesson.ts";
import { today } from "../src/rangeAnalysis.ts";
import { recommend } from "../src/songbook.ts";
const settings = {
  songId: "hell-wird-der-tag",
  base: 53,
  transpose: 0,
  speed: 100,
  mode: "guided",
  format: "single",
  scope: "passage",
  goal: "up",
  instrument: "Klavier",
  visual: true,
  audio: "example",
};
function sing(errors = [], speed = 100) {
  const cues = atSpeed(melody(53, 0), speed);
  const samples = cues.flatMap((c, i) =>
    Array.from({ length: Math.floor(c.duration / 40) }, (_, j) => ({
      time: c.start + j * 40,
      note: errors[i] === null ? undefined : c.note + (errors[i] ?? 0),
    })),
  );
  return evaluate(cues, samples);
}
const wrong = sing([0, -1, -1, -2]);
const correct = sing();
const profile = {
  start: 55,
  history: [53, 54, 55, 56, 57].map((note) => ({
    note,
    day: today(),
    duration: 1500,
    rating: "Leicht",
  })),
};
test("Tempo scales syllables, rests and count-in without accumulated drift", () => {
  for (const speed of [60, 75, 90, 100, 110, 125]) {
    const score = atSpeed(melody(53), speed);
    assert.equal(songPulse(score), Math.round(120000 / speed));
    assert.equal(score[4].start, Math.round(720000 / speed));
    assert.equal(score[1].start + score[1].duration, score[2].start);
    assert.ok(sing([], speed).every((n) => n.verdict === "Getroffen"));
  }
});
test("Sparse evidence stays open, never a miss", () => {
  assert.equal(makeAttempt(settings, sing([null, null, null])), undefined);
  const a = makeAttempt(settings, sing([null, 0, 0, 0]));
  assert.equal(a.planned, 4);
  assert.equal(a.hits, 3);
  assert.equal(a.recognized, 3);
  assert.deepEqual(a.difficulties, []);
  assert.equal(compareAttempts(a, makeAttempt(settings, correct)), undefined);
});
test("Names, tempo, key, voice support and passage must match before a comparison", () => {
  const a = makeAttempt(settings, wrong);
  const b = makeAttempt(settings, correct);
  assert.equal(a.notes[1].cents, -100);
  assert.ok(a.notes[1].heard > 0);
  assert.equal(compareAttempts(a, b), 3);
  for (const change of [
    { speed: 90 },
    { base: 55 },
    { transpose: 1 },
    { visual: false },
    { audio: "start" },
    { songId: "other" },
    { instrument: "Gitarre" },
    { format: "series" },
    { scope: "whole" },
    { notes: b.notes.map((n) => ({ ...n, row: 2 })) },
  ])
    assert.equal(compareAttempts(a, { ...b, ...change }), undefined);
});
test("Same-day retries and isolated drills cannot establish a recurring song difficulty", () => {
  const a = makeAttempt(settings, wrong);
  const b = makeAttempt({ ...settings, format: "series" }, wrong);
  const old = { ...a, day: "2024-01-01" };
  assert.equal(
    learningPath({ ...profile, songAttempts: [a, b] }).goal,
    undefined,
  );
  assert.equal(
    learningPath({ ...profile, songAttempts: [{ ...old, exercise: "Mu" }, b] })
      .goal,
    undefined,
  );
  const data = { ...profile, songAttempts: [old, b] };
  assert.equal(learningPath(data).goal, "up");
  assert.equal(lessonPlan(data, 55).focus, "up");
  assert.equal(recommend(data, 55).skill, "up");
  assert.deepEqual(
    lessonPlan(data, 55).placement,
    lessonPlan(profile, 55).placement,
  );
});
test("Confirmed corrections need a linked drill, original and matched retry on distinct days", () => {
  const group = (day) => {
    const a = makeAttempt(settings, wrong);
    const drill = makeAttempt(settings, correct, {
      beforeId: a.id,
      exercise: "Zielton",
    });
    const b = makeAttempt(settings, correct, {
      beforeId: a.id,
      drillId: drill.id,
    });
    return [a, drill, b].map((item) => ({ ...item, day }));
  };
  const songAttempts = [...group("2024-01-01"), ...group(today())];
  const p = { ...profile, songAttempts };
  assert.ok(learningPath(p).helpfulDrill);
  songAttempts.at(-1).speed = 90;
  assert.ok(!learningPath(p).helpfulDrill);
});
test("Song history can precede placement, survives reload and ignores corrupt or repeated attempts", () => {
  const a = makeAttempt(settings, wrong);
  const b = makeAttempt(settings, correct);
  assert.equal(appendAttempts([a], [a, b, b]).length, 2);
  const storage = new Map();
  globalThis.localStorage = {
    getItem: (k) => storage.get(k),
    setItem: (k, v) => storage.set(k, v),
    removeItem: (k) => storage.delete(k),
  };
  try {
    assert.ok(writeProfile({ history: [], songAttempts: [a, a, b] }));
    assert.equal(readProfile().start, undefined);
    assert.equal(readProfile().songAttempts.length, 2);
    writeProfile({
      ...profile,
      songAttempts: [a, { ...b, notes: [null] }, null],
    });
    assert.equal(readProfile().songAttempts.length, 1);
    assert.deepEqual(readProfile().history, profile.history);
    writeProfile(profile);
    assert.equal(readProfile().songAttempts, undefined);
    writeProfile({ history: [] });
    assert.equal(storage.size, 0);
  } finally {
    delete globalThis.localStorage;
  }
});
test("Matched support matters even when the heard notes are identical", () => {
  const a = makeAttempt({ ...settings, visual: false }, sing([-1, -1, -1, -1]));
  const b = { ...a, id: crypto.randomUUID(), day: "2020-01-01" };
  const p = { ...profile, songAttempts: [b, a] };
  assert.equal(learningPath(p).goal, "blind");
  assert.equal(lessonPlan(p, 55).tasks.at(-1).blind, false);
  assert.equal(recommend(p, 55).skill, "blind");
  assert.equal(
    learningPath({ ...profile, songAttempts: [{ ...b, visual: true }, a] })
      .goal,
    undefined,
  );
});
test("Repeated low upper notes guide practice without changing comfortable range", () => {
  const notes = sing([0, 0, -1, -1]);
  notes[2].note = 56;
  notes[2].actual = 55;
  const a = makeAttempt(settings, notes);
  const p = {
    ...profile,
    songAttempts: [{ ...a, id: crypto.randomUUID(), day: "2020-01-01" }, a],
  };
  assert.match(learningPath(p).reason, /Höhere Töne/);
  assert.equal(lessonPlan(p, 55).focus, "up");
  assert.deepEqual(
    lessonPlan(p, 55).placement,
    lessonPlan(profile, 55).placement,
  );
});
