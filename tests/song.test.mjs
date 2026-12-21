import test from "node:test";
import assert from "node:assert/strict";
import { fitSong, melody, songResult } from "../src/song.ts";
import { today } from "../src/rangeAnalysis.ts";
const start = 55;
const profile = {
  start,
  history: [54, 55, 56, 57, 58].map((note) => ({
    note,
    day: today(),
    rating: "Leicht",
    duration: 1500,
  })),
};
test("Fit every word to the measured range and preserve intervals", () => {
  const { base } = fitSong(profile, 60);
  assert.equal(base, 54);
  const cues = melody(base);
  assert.equal(cues.length, 16);
  assert.ok(cues.every((c, i) => melody(60)[i].note - c.note === 6));
  assert.deepEqual(
    melody(base, 2).map((c) => c.start),
    [0, 1200, 2400, 3600],
  );
  assert.ok(fitSong({ history: [] }, 36).base >= 36);
  assert.ok(fitSong({ history: [] }, 84).base <= 80);
});
test("Avoid strained pitches", () => {
  const p = {
    ...profile,
    history: [
      ...profile.history,
      { note: 56, day: today(), rating: "Anstrengend" },
    ],
  };
  assert.ok(melody(fitSong(p, 60).base).every((c) => c.note !== 56));
});
test("Exclude the piano onset, gaps and missing words", () => {
  const cues = melody(55, 0);
  const samples = cues.flatMap((c, i) =>
    Array.from({ length: Math.floor(c.duration / 40) }, (_, k) => ({
      time: c.start + k * 40,
      note: k < 10 ? c.note : i === 3 ? undefined : c.note + [0, 1, -1][i],
    })),
  );
  assert.deepEqual(
    songResult(cues, samples).map((c) => c.verdict),
    ["Getroffen", "Zu hoch", "Zu tief", "Unklar"],
  );
  assert.ok(
    songResult(
      cues,
      samples.filter((_, i) => i % 4 === 0),
    ).every((c) => c.verdict === "Unklar"),
  );
});
import { pianoLead, echoClock, lineAdvice } from "../src/song.ts";
test("Piano phrase ends before count and vocal downbeat", () => {
  const cues = melody(53, 0);
  assert.equal(pianoLead(cues), 9600);
  assert.deepEqual(echoClock(-9600, cues), { listening: true, display: 0 });
  assert.deepEqual(echoClock(-3600, cues), {
    listening: false,
    display: -3600,
  });
  assert.deepEqual(echoClock(0, cues), { listening: false, display: 0 });
});
test("Coach gives the correct direction and does not blame missing audio", () => {
  const score = songResult(melody(53, 0), []);
  assert.match(lineAdvice(score), /kein klarer Ton/);
  score[0].verdict = "Getroffen";
  score[1].verdict = "Zu tief";
  assert.match(lineAdvice(score), /wird.*höher/);
  score[1].verdict = "Zu hoch";
  assert.match(lineAdvice(score), /wird.*tiefer/);
});
