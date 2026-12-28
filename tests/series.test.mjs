import test from "node:test";
import assert from "node:assert/strict";
import {
  initial,
  sequenceFor,
  assessRound,
  songBlocks,
  limit,
} from "../src/series.ts";
import { begin, current, accept } from "../src/session.ts";
import { songbook, notesFor } from "../src/songbook.ts";
import { songPulse } from "../src/song.ts";

const lesson = begin({ history: [] }, 55);
const first = current(lesson).task;
function play(block, p, delta = () => 0) {
  const trace = sequenceFor(block, p).flatMap((c, i) => {
    const d = delta(i);
    return Array.from({ length: Math.floor(c.duration / 40) }, (_, j) => ({
      time: c.start + j * 40,
      note: d === undefined ? undefined : c.note + d,
    }));
  });
  return assessRound(block, p, trace);
}
test("Each short pattern repeats after a breath and only its last rendition enters the lesson", () => {
  const cues = sequenceFor(first, initial());
  assert.equal(cues.length, 2);
  assert.equal(cues[1].start, cues[0].duration + songPulse(cues));
  const mixed = play(first, initial(), (i) => (i === 0 ? 1 : 0));
  assert.equal(mixed.next.stage, 0);
  assert.equal(mixed.accepted.length, 1);
  assert.equal(mixed.accepted[0].verdict, "Getroffen");
  assert.equal(mixed.accepted[0].start, 0);
  assert.equal(current(accept(lesson, mixed.accepted)).number, 2);
});
test("Four accurate stages per task finish a normal session without extra scores", () => {
  let session = lesson;
  for (const block of lesson.plan.tasks) {
    let p = initial();
    for (let stage = 0; stage < 4; stage++) {
      assert.equal(p.stage, stage);
      const out = play(block, p);
      assert.equal(out.status, stage === 3 ? "passed" : "repeat");
      if (stage === 3) session = accept(session, out.accepted);
      p = out.next;
    }
  }
  assert.equal(current(session).kind, "summary");
  assert.deepEqual(
    session.summary.scores.map((s) => s.hit),
    [1, 2, 4, 4],
  );
});
test("Errors bring help back, then isolate the transition and return to the original", () => {
  const block = lesson.plan.tasks[1];
  const wrong = (i) => (i === 1 ? -1 : 0);
  const a = play(block, { ...initial(), stage: 2 }, wrong);
  assert.equal(a.next.stage, 1);
  const b = play(block, a.next, wrong);
  assert.ok(b.next.drill);
  assert.deepEqual(
    sequenceFor(block, b.next).map((c) => c.note),
    block.cues.map((c) => c.note),
  );
  const d = play(block, b.next);
  assert.equal(d.accepted, undefined);
  assert.equal(d.next.stage, 0);
  assert.equal(d.next.drill, undefined);
  assert.equal(sequenceFor(block, d.next).length, 4);
});
test("Unconfirmed sound never advances or triggers a drill, two silent rounds pause", () => {
  const partial = play(first, { ...initial(), stage: 1 }, (i) =>
    i === 0 ? 0 : undefined,
  );
  assert.equal(partial.next.stage, 1);
  assert.equal(partial.next.misses, 0);
  assert.equal(partial.accepted, undefined);
  const a = play(first, partial.next, () => undefined);
  assert.equal(a.next.drill, undefined);
  assert.equal(play(first, a.next, () => undefined).status, "signal");
});
test("Bound retries, including remedial attempts, and allow success on the final round", () => {
  let p = initial();
  for (let i = 1; i <= limit; i++) {
    const out = play(first, p, () => -1);
    assert.equal(out.status, i === limit ? "limit" : "repeat");
    p = out.next;
  }
  assert.equal(
    play(first, { ...initial(), stage: 3, rounds: limit - 1 }).status,
    "passed",
  );
});
test("Song pairs preserve all notes, gaps, syllables and key, including a final singleton", () => {
  for (const piece of songbook) {
    const full = notesFor(piece, 56);
    const blocks = songBlocks(piece.title, full);
    assert.deepEqual(
      blocks.flatMap((b) => b.cues.map((c) => c.note)),
      full.map((c) => c.note),
    );
    for (const b of blocks) {
      assert.equal(b.cues[0].start, 0);
      assert.ok(new Set(b.cues.map((c) => c.row)).size <= 2);
      const start = full.find((c) => c.row === b.cues[0].row).start;
      assert.deepEqual(
        b.cues.map((c) => ({ ...c, start: c.start + start })),
        full.filter((c) => b.cues.some((v) => c.row === v.row)),
      );
    }
    const solo = notesFor(piece, 56, 1);
    assert.deepEqual(songBlocks(piece.title, solo)[0].cues, solo);
  }
});
test("Series preserve the first supported control and compare original takes across a drill", () => {
  const a = play(first, initial(), () => -1);
  const b = play(first, a.next, () => -1);
  const drill = play(first, b.next);
  const again = play(first, drill.next);
  assert.match(again.feedback, /2 statt zuvor 0/);
  assert.equal(again.accepted[0].control.mode, "series");
  assert.ok(again.accepted[0].control.cents > 90);
  assert.equal(again.accepted[0].independent, false);
  assert.equal(play(first, again.next).accepted[0].independent, true);
});
