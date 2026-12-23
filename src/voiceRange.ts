import type { Sample } from "./analysis.ts";
import type { Result } from "./assessment.ts";
import {
  practiceRange,
  references,
  today,
  type Profile,
} from "./rangeAnalysis.ts";

export type Band = { low: number; middle: number; high: number };
export type Exploration = {
  speech?: Band;
  glide?: Band;
  hum?: number;
  day: string;
};
export type Feel = "Leicht" | "Unsicher" | "Anstrengend";
export type Passage = {
  center: number;
  step: number;
  feel: Feel;
  aligned: boolean;
  hits: number;
  total: number;
};
export type Comparison = { day: string; start: number; passages: Passage[] };

// Trim brief outliers and require contiguous voiced frames, not a few isolated peaks.
export function sampleBand(trace: Sample[], glide = false): Band | undefined {
  const notes: number[] = [];
  let ms = 0;
  let lastPair = -1;
  for (let i = 1; i < trace.length; i++) {
    const prev = trace[i - 1],
      s = trace[i],
      dt = s.time - prev.time;
    if (
      dt <= 0 ||
      dt > 100 ||
      s.note === undefined ||
      prev.note === undefined ||
      !Number.isFinite(prev.note) ||
      prev.note < 36 ||
      prev.note > 84 ||
      !Number.isFinite(s.note) ||
      s.note < 36 ||
      s.note > 84 ||
      Math.abs(s.note - prev.note) > 4
    )
      continue;
    // A short spoken vowel may only span two frames. Include the first
    // voiced buffer of each verified run once, never a gap or isolated peak.
    if (!glide && lastPair !== i - 1) {
      notes.push(prev.note);
      ms += Math.min(dt, 40);
    }
    lastPair = i;
    notes.push(s.note);
    ms += dt;
  }
  // Speech contains unvoiced consonants and natural breaks. Count only
  // adjacent voiced samples, with no interpolation through those gaps.
  if (ms < (glide ? 1500 : 1000) || notes.length < 25) return;
  notes.sort((a, b) => a - b);
  const q = (p: number) =>
    Math.round(notes[Math.floor((notes.length - 1) * p)]);
  const band = { low: q(0.1), middle: q(0.5), high: q(0.9) };
  if (glide && band.high - band.low < 2) return;
  return band;
}

// Keep the original melody when there is room to transpose it three times.
export function centers(notes: number[], start: number) {
  if (notes.length < 5 || !notes.includes(start)) return [];
  const step = notes.length >= 7 ? 2 : 1;
  const low = notes[0] + step,
    high = notes.at(-1)! - step;
  const mid = Math.min(high - 1, Math.max(low + 1, start));
  return [mid, low, high].map((center) => ({ center, step }));
}

export function passage(center: number, feel: Feel, take: Result): Passage {
  const valid = take.filter(
    (t) => t.verdict !== "Unklar" && t.verdict !== "Kurz",
  );
  // Verify that the singer actually explored this key on both syllables and words.
  // Missing a target by a few cents does not imply discomfort.
  const follows = (part: Result) =>
    part.filter(
      (c) => c.actual !== undefined && Math.abs(c.actual - c.note) < 0.9,
    ).length >= 3;
  const aligned =
    take.length === 8 && follows(take.slice(0, 4)) && follows(take.slice(4));
  const step = center - take[0].note;
  return {
    center,
    step,
    feel,
    aligned,
    hits: valid.filter((t) => t.verdict === "Getroffen").length,
    total: valid.length,
  };
}

export function addComparison(
  profile: Profile,
  start: number,
  passages: Passage[],
  day = today(),
) {
  const previous = profile.comparisons ?? [];
  if (!passages.length) return previous;
  return [
    ...previous.filter((p) => p.day !== day),
    { start, day, passages },
  ].slice(-14);
}

export function comfort(
  profile: Profile,
  start: number,
  known = practiceRange(profile.history, start).notes,
) {
  if (known.length < 3) return;
  const runs = [];
  for (const test of profile.comparisons ?? []) {
    if (Math.abs(test.start - start) > 2) continue;
    if (test.passages.some((p) => p.feel === "Anstrengend")) {
      runs.length = 0;
      continue;
    }
    const comparable = test.passages.filter(
      (p) =>
        p.aligned &&
        [p.center - p.step, p.center, p.center + p.step].every((n) =>
          known.includes(n),
        ),
    );
    if (new Set(comparable.map((p) => p.center)).size < 2) continue;
    const easy = comparable.filter((p) => p.feel === "Leicht");
    if (!easy.length) {
      runs.length = 0;
      continue;
    }
    runs.push({ day: test.day, easy });
  }
  if (!runs.length) return;
  const last = runs.at(-1)!;
  const mean = (values: number[]) =>
    values.reduce((sum, n) => sum + n, 0) / values.length;
  const averages = runs.map((r) => mean(r.easy.map((p) => p.center)));
  const prefer = mean(averages);
  // Only recommend a center still experienced as easy on the latest comparison.
  const pick = last.easy
    .slice()
    .sort(
      (a, b) =>
        Math.abs(a.center - prefer) - Math.abs(b.center - prefer) ||
        Math.abs(a.center - start) - Math.abs(b.center - start),
    )[0].center;
  const days = runs.filter((r) => r.easy.some((p) => p.center === pick)).length;
  const count = runs.reduce((n, r) => n + r.easy.length, 0);
  const matches =
    known.length >= 5 && count >= 2 && known[0] < start && known.at(-1)! > start
      ? references
          .filter((r) => known[0] >= r.low && known.at(-1)! <= r.high)
          .map((r) => ({
            name: r.name,
            distance: Math.abs((r.low + r.high) / 2 - pick),
          }))
          .sort((a, b) => a.distance - b.distance)
      : [];
  const names = matches
    .filter((r) => r.distance <= 3 && r.distance <= matches[0].distance + 1)
    .map((r) => r.name);
  return { center: pick, days, names, count };
}
