import test from "node:test";
import assert from "node:assert/strict";
import { songbook, notesFor, lyrics, recommend } from "../src/songbook.ts";
import { fitSong, melody, songResult, pianoLead } from "../src/song.ts";
import { today } from "../src/rangeAnalysis.ts";
import { suggest } from "../src/coach.ts";
import { evaluate } from "../src/assessment.ts";

const p = { history: [], start: 55 };
const profileWith = (priority) => ({
  ...p,
  lessons: [{ focus: "up", day: today(), priority }],
});
const lineFor = (r) => notesFor(r.piece, 0, r.line);
// Line starts in eighth notes at 60 bpm, including pickups and rests.
const eighths = new Map([
  ["Backe, backe Kuchen", [0, 7, 16, 24]],
  ["Der Mond ist aufgegangen", [0, 16, 32, 48, 64, 80]],
  ["Fuchs, du hast die Gans gestohlen", [0, 8, 16, 24, 32, 40, 52]],
  ["Kein schöner Land", [0, 12, 24, 30, 36, 42, 48, 54]],
  ["Froh zu sein bedarf es wenig", [0, 6, 16, 24]],
  ["Alle Vögel sind schon da", [0, 16, 32, 48, 64, 80]],
]);
test("New practice songs keep their phrasing and offer a suitable drill", () => {
  for (const [title, starts] of eighths) {
    const piece = songbook.find((p) => p.title === title);
    assert.ok(piece, title);
    assert.deepEqual(
      piece.score
        .filter((c, i, a) => !i || c.row !== a[i - 1].row)
        .map((c) => c.start / 500),
      starts,
      title,
    );
    const pick = recommend(profileWith("steady"), 55, piece);
    assert.equal(pick?.piece, piece, title);
    assert.ok(
      lineFor(pick).some((c, i, a) => i && c.note === a[i - 1].note),
      title,
    );
  }
});
test("The original song still matches the daily exercise score", () => {
  for (const line of [undefined, 0, 1, 2, 3])
    assert.deepEqual(notesFor(songbook[0], 53, line), melody(53, line));
});
for (const piece of songbook.slice(1)) {
  test(
    piece.title +
      " preserves intervals across voice ranges and aligns syllables",
    () => {
      for (const start of [36, 45, 55, 66, 79, 84]) {
        const fit = fitSong({ ...p, start }, 60, piece.score);
        const cues = notesFor(piece, fit.base);
        assert.ok(
          cues.every(
            (c, i) =>
              c.note >= 36 &&
              c.note <= 84 &&
              c.note - piece.score[i].note === fit.base,
          ),
        );
      }
      for (const [row, labels] of lyrics(piece).entries()) {
        const cues = notesFor(piece, 50, row);
        assert.equal(cues[0].start, 0);
        assert.deepEqual(
          labels,
          cues.map((c) => c.label),
        );
        assert.equal(
          pianoLead(cues),
          3 * (piece.title === "O Tannenbaum" ? 1200 : 1000) +
            cues.reduce((t, c) => t + c.duration, 0),
        );
        assert.ok(
          cues.every(
            (c, i) =>
              c.duration >=
                (piece.title === "O Tannenbaum"
                  ? 300
                  : eighths.has(piece.title)
                    ? 500
                    : 1000) &&
              (!i || c.start === cues[i - 1].start + cues[i - 1].duration),
          ),
        );
        const samples = cues.flatMap((c) =>
          Array.from({ length: c.duration / 40 }, (_, i) => ({
            time: c.start + i * 40,
            note: c.note,
          })),
        );
        assert.ok(
          songResult(cues, samples).every((c) => c.verdict === "Getroffen"),
        );
        assert.equal(suggest(evaluate(cues, []), []), undefined);
      }
    },
  );
}
test("Coach recommends a real transition, repeat or held ending for each priority", () => {
  for (const key of ["low", "high", "steady", "duration"]) {
    const r = recommend(profileWith(key), 60);
    const cues = lineFor(r);
    assert.notEqual(r.piece, songbook[0]);
    const changes = cues.slice(1).map((c, i) => c.note - cues[i].note);
    if (key === "duration") assert.ok(cues.at(-1).duration >= 2000);
    else
      assert.ok(
        changes.some(
          (d) => Math.sign(d) === { low: 1, high: -1, steady: 0 }[key],
        ),
      );
  }
  const jumps = recommend(
    { ...p, report: { date: today(), tips: [{ skill: "jumps" }] } },
    60,
  );
  const jumpLine = lineFor(jumps);
  assert.ok(
    jumpLine.some(
      (c, i) => i > 0 && Math.abs(c.note - jumpLine[i - 1].note) === 7,
    ),
  );
  assert.ok(jumps.distance <= 4);
});
test("A narrow measured range can fit a line even when a whole song would not fit", () => {
  const profile = {
    ...profileWith("duration"),
    history: [54, 55, 56].map((note) => ({
      note,
      day: today(),
      rating: "Leicht",
      duration: 1600,
    })),
  };
  const r = recommend(profile, 60);
  assert.ok(r.confirmed);
  const score = lineFor(r);
  const fit = fitSong(profile, 60, score);
  assert.ok(score.every((c) => fit.safe.includes(fit.base + c.note)));
  assert.ok(!r.piece.score.every((c) => fit.safe.includes(fit.base + c.note)));
});
test("No coach invitation when all nearby tones are strained", () => {
  const history = Array.from({ length: 13 }, (_, i) => ({
    note: 49 + i,
    rating: "Anstrengend",
    day: today(),
  }));
  assert.equal(recommend({ ...p, history }, 60), undefined);
});
test("Practice a missed syllable using only the actual notes of the selected line", () => {
  const cues = notesFor(songbook[1], 50, 0);
  const samples = cues.flatMap((c, j) =>
    Array.from({ length: 25 }, (_, i) => ({
      time: c.start + i * 40,
      note: c.note + (j === 2 ? 1 : 0),
    })),
  );
  const drill = suggest(evaluate(cues, samples), samples);
  assert.deepEqual(
    drill.cues.map((c) => c.note),
    [54, 55],
  );
  assert.match(drill.prompt, /tiefer/);
});

test("O Tannenbaum keeps its dotted rhythm and short syllables can be evaluated", () => {
  const tree = songbook.find((p) => p.title === "O Tannenbaum");
  const cues = notesFor(tree, 55);
  assert.deepEqual(
    cues.slice(0, 8).map((c) => c.duration),
    [600, 900, 300, 1800, 600, 900, 300, 1800],
  );
  assert.deepEqual(
    cues
      .filter((c, i) => !i || c.row !== cues[i - 1].row)
      .map((c) => c.start / 600),
    [0, 12, 24, 36, 48, 60, 72, 84],
  );
  assert.deepEqual(
    notesFor(tree, 55, 4).map((c) => c.note),
    [62, 62, 59, 64, 62, 62, 60, 60],
  );
  for (let offset = 0; offset < 40; offset += 5) {
    const trace = [];
    for (let time = offset; time < 7200; time += 40) {
      const c = cues.find(
        (c) => time >= c.start && time < c.start + c.duration,
      );
      trace.push({ time, note: c.note + (c.label === "nen-" ? 1 : 0) });
    }
    const results = evaluate(cues.slice(0, 8), trace);
    assert.deepEqual(
      results.map((r) => r.verdict),
      cues
        .slice(0, 8)
        .map((c) => (c.label === "nen-" ? "Zu hoch" : "Getroffen")),
    );
    assert.equal(results[2].actual, 56);
  }
  assert.equal(
    songResult([cues[2]], [{ time: cues[2].start + 120, note: 55 }])[0].verdict,
    "Unklar",
  );
});
