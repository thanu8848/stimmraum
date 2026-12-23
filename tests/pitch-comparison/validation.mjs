// Phase 3K. Only the scorer sees annotations. Neither targets nor future
// samples enter the detector. An absent reference is different from silence.
import { estimate } from "../../src/analysis.ts";
import { tolerance } from "../../src/pitch.ts";
import { songResult } from "../../src/song.ts";

export function reference(points, hopMs) {
  if (
    !points.length ||
    points.some(
      ([ms, n], i) =>
        !Number.isFinite(ms) ||
        !Number.isFinite(n) ||
        n < 0 ||
        (i && ms <= points[i - 1][0]),
    )
  )
    throw Error("Invalid F0 series");
  return (ms) => {
    let lo = 0,
      hi = points.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (points[mid][0] < ms) lo = mid + 1;
      else hi = mid;
    }
    const a = points[lo - 1],
      b = points[lo];
    const nearest = !b || (a && ms - a[0] <= b[0] - ms) ? a : b;
    if (Math.abs(nearest[0] - ms) <= hopMs / 2 + 1e-5) return nearest[1];
  };
}

export function count(group, key, ref, note) {
  if (ref === undefined) return;
  const s = (group[key] ??= {
    voiced: 0,
    hit: 0,
    missed: 0,
    octave: 0,
    unvoiced: 0,
    alarm: 0,
  });
  if (!ref) {
    s.unvoiced++;
    if (note !== undefined) s.alarm++;
    return;
  }
  s.voiced++;
  if (note === undefined) s.missed++;
  else {
    const error = Math.abs(note - ref);
    if (error <= tolerance + 1e-8) s.hit++;
    if (Math.abs(error - 12) <= 0.5) s.octave++;
  }
}

export function summarize(report, frames, singer) {
  const { metrics, singers } = report;
  for (const [i, f] of frames.entries()) {
    const { ref, note, preview, rms } = f;
    count(singers, singer, ref, note);
    count(metrics, "live", ref, note);
    if (f.mixed) count(metrics, "withBacking", ref, f.mixed.note);
    count(metrics, "earlier16ms", f.earlier, note);
    count(metrics, "withPreview", ref, note ?? preview);
    count(
      metrics,
      rms < 0.0025 ? "belowGate" : rms < 0.006 ? "soft" : "normal",
      ref,
      note,
    );
    const prev = frames[i - 1]?.ref,
      next = frames[i + 1]?.ref;
    if (!ref) {
      if (ref === 0 && prev === 0 && next === 0)
        count(metrics, "insideUnvoiced", ref, note);
      continue;
    }
    count(
      metrics,
      ref < 48 ? "belowC3" : ref < 60 ? "C3" : ref < 72 ? "C4" : "aboveOrAtC5",
      ref,
      note,
    );
    // Same population at 0, 40 and 80 ms, without counting brief interruptions.
    if (prev === 0 && next > 0 && frames[i + 2]?.ref > 0) {
      for (let j = 0; j < 3; j++) {
        const point = frames[i + j];
        count(metrics, "onset" + j * 40, point.ref, point.note);
      }
    }
    if (prev === 0) count(metrics, "onset", ref, note);
    else if (prev > 0) {
      const change = ref - prev;
      if (Math.abs(change) >= 1)
        count(metrics, change > 0 ? "rising" : "falling", ref, note);
      if (
        next > 0 &&
        Math.max(Math.abs(change), Math.abs(next - ref)) <= tolerance
      ) {
        count(metrics, "steady", ref, note);
        if (ref < 48) count(metrics, "steadyBelowC3", ref, note);
      }
    }
  }
}

// Compare the same app verdict on reference and measured traces. We use
// controlled targets, not a claim about what the musician intended to sing.
export function compareWindows(report, frames) {
  for (const ms of [300, 600, 1000, 2700]) {
    const tally = (report[ms] ??= {
      trials: 0,
      agree: 0,
      lost: 0,
      wrong: 0,
      inconclusive: 0,
      extra: 0,
    });
    for (
      let start = frames[0].time;
      start + ms <= frames.at(-1).time;
      start += ms
    ) {
      const slice = frames.slice(
        Math.ceil((start - frames[0].time) / 40),
        Math.floor((start + ms - frames[0].time) / 40) + 1,
      );
      if (slice.some((f) => f.ref === undefined)) continue;
      const trace = slice.map((f) => ({ time: f.time - start, note: f.note }));
      const truth = trace.map((f, i) => ({
        ...f,
        note: slice[i].ref || undefined,
      }));
      if (ms === 2700) {
        const expected = estimate(truth);
        const actual = estimate(trace);
        if (expected === undefined) {
          tally.inconclusive++;
          if (actual !== undefined) tally.extra++;
          continue;
        }
        tally.trials++;
        if (actual === undefined) tally.lost++;
        else if (Math.abs(actual - expected) <= tolerance) tally.agree++;
        else tally.wrong++;
        continue;
      }
      const notes = truth
        .map((f) => f.note)
        .filter((n) => n !== undefined)
        .sort((a, b) => a - b);
      if (!notes.length) continue;
      const target = Math.round(notes[Math.floor(notes.length / 2)]);
      const cues = [-1, 0, 1].map((delta) => ({
        start: 0,
        duration: ms,
        note: target + delta,
      }));
      const expected = songResult(cues, truth);
      const measured = songResult(cues, trace);
      for (const [i, { verdict }] of expected.entries()) {
        const clear = ["Getroffen", "Zu hoch", "Zu tief"];
        const result = measured[i].verdict;
        if (!clear.includes(verdict)) {
          tally.inconclusive++;
          if (clear.includes(result)) tally.extra++;
          continue;
        }
        tally.trials++;
        if (result === verdict) tally.agree++;
        else if (clear.includes(result)) tally.wrong++;
        else tally.lost++;
      }
    }
  }
}
