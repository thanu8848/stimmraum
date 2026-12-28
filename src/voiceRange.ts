import { speechEvidence } from "./speech.ts";
import type { Sample } from "./analysis.ts";
import type { Result } from "./assessment.ts";
import {
  connected,
  summarize,
  practiceRange,
  references,
  today,
  type Profile,
} from "./rangeAnalysis.ts";

export type Band = { low: number; middle: number; high: number };
export type Exploration = {
  speech?: SpeechBand;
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

function bandOf(notes: number[]): Band {
  notes.sort((a, b) => a - b);
  const q = (p: number) =>
    Math.round(notes[Math.floor((notes.length - 1) * p)]);
  return { low: q(0.1), middle: q(0.5), high: q(0.9) };
}

// The support summary is optional so profiles from before 3L.1 still load.
export type SpeechBand = Band & { support?: { ms: number; covered: number } };

export function readingBand(trace: Sample[]): SpeechBand | undefined {
  const { runs, ms, covered, enough } = speechEvidence(trace);
  if (!enough) return;
  const notes = runs.flatMap((run) => run.map((s) => s.note!));
  return { ...bandOf(notes), support: { ms: Math.round(ms), covered } };
}

export function speechDescription(band: SpeechBand) {
  const span = band.high - band.low;
  const variation =
    span === 0
      ? "Deine Sprechhöhe blieb fast gleich."
      : "Deine Sprechhöhe bewegte sich meist über " +
        (span === 1 ? "einen Halbton." : span + " Halbtöne.");
  const support = band.support;
  if (!support) return { variation };
  const quality =
    span > 0 && support.ms >= 2500 && support.covered >= 4
      ? "Sprechhöhe klar erfasst"
      : "Erste Orientierung";
  return { variation, quality };
}

// Compare only the free hum with the reading, never the chosen exercise key.
export function compareHum(speech?: SpeechBand, hum?: number) {
  if (!speech || hum === undefined) return;
  if (hum >= speech.low && hum <= speech.high)
    return "Dein Summton liegt in dem Bereich, den wir beim Vorlesen gemessen haben.";
  const distance = hum - speech.middle;
  const where = distance > 0 ? "höher" : "tiefer";
  if (Math.abs(distance) >= 10)
    return (
      "Du hast deutlich " +
      where +
      " gesummt als gesprochen. Wenn sich das ungewohnt anfühlt, summe noch einmal locker. Du musst deine Sprechhöhe nicht treffen."
    );
  return (
    "Du hast " +
    where +
    " gesummt als gesprochen. Für den Start zählt, wo sich das Singen leicht anfühlt."
  );
}

export const glideMs = 5000;
type Glide = { band?: Band; up: boolean; down: boolean };

// Measure both directions in the same connected arc. Robust short blocks
// prevent one spurious high point from acting as a turning point.
export function analyzeGlide(trace: Sample[]): Glide {
  const runs: Sample[][] = [];
  let run: Sample[] = [];
  for (const s of trace) {
    if (
      s.note === undefined ||
      !Number.isFinite(s.note) ||
      s.note < 36 ||
      s.note > 84
    )
      continue;
    const prev = run.at(-1);
    if (
      !prev ||
      s.time <= prev.time ||
      s.time - prev.time > 160 ||
      Math.abs(s.note - prev.note!) > 4
    ) {
      run = [];
      runs.push(run);
    }
    run.push(s);
  }
  let up = false,
    down = false;
  for (const part of runs) {
    const first = part[0].time;
    const blocks = new Map<number, number[]>();
    let heard = 0;
    for (const [i, s] of part.entries()) {
      const bin = Math.floor((s.time - first) / 200);
      if (!blocks.has(bin)) blocks.set(bin, []);
      blocks.get(bin)!.push(s.note!);
      if (i && s.time - part[i - 1].time <= 100)
        heard += s.time - part[i - 1].time;
    }
    const contour = [...blocks]
      .filter(([, b]) => b.length >= 3)
      .map(([bin, b]) => ({
        bin,
        note: b.sort((a, b) => a - b)[Math.floor(b.length / 2)],
      }));
    if (contour.length < 5) continue;
    const start = (contour[0].note + contour[1].note) / 2;
    const end = (contour.at(-1)!.note + contour.at(-2)!.note) / 2;
    // The top must be supported by two successive blocks.
    let top = -Infinity;
    for (let i = 1; i < contour.length; i++) {
      const prev = contour[i - 1],
        current = contour[i];
      if (current.bin === prev.bin + 1)
        top = Math.max(top, Math.min(prev.note, current.note));
    }
    const rose = top - start >= 1.5,
      fell = top - end >= 1.5;
    up ||= rose;
    down ||= fell;
    if (!rose || !fell || heard < 1500 || part.length < 25) continue;
    const band = bandOf(part.map((s) => s.note!));
    if (band.high - band.low >= 2) return { up: true, down: true, band };
  }
  return { up, down };
}

export function sampleBand(trace: Sample[], glide = false): Band | undefined {
  if (glide) return analyzeGlide(trace).band;
  const band = readingBand(trace);
  if (band) return { low: band.low, middle: band.middle, high: band.high };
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
      (c) =>
        c.verdict !== "Kurz" &&
        c.verdict !== "Unklar" &&
        c.actual !== undefined &&
        Math.abs(c.actual - c.note) < 0.9,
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
  let incomplete = false;
  // Imported profiles can contain repeat attempts on the same day.
  const byDay = new Map((profile.comparisons ?? []).map((t) => [t.day, t]));
  for (const test of byDay.values()) {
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
    const byCenter = new Map(comparable.map((p) => [p.center, p]));
    if (byCenter.size < 2) {
      // Keep older evidence without treating an unclear attempt as confirmation.
      if (test.passages.length >= 2 && test.passages.some((p) => !p.aligned))
        incomplete = true;
      continue;
    }
    incomplete = false;
    const easy = [...byCenter.values()].filter((p) => p.feel === "Leicht");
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
  // Break a tie only between equally preferred, easy keys. Stability may
  // guide that choice, but missing pitches are not a comfort judgement.
  const repeated = summarize(profile.history, start).repeated;
  const pick = last.easy
    .slice()
    .sort(
      (a, b) =>
        Math.abs(a.center - prefer) - Math.abs(b.center - prefer) ||
        Number(repeated.has(b.center)) - Number(repeated.has(a.center)) ||
        Math.abs(a.center - start) - Math.abs(b.center - start),
    )[0].center;
  const days = runs.filter((r) => r.easy.some((p) => p.center === pick)).length;
  const count = runs.reduce((n, r) => n + r.easy.length, 0);
  // Two recent sessions with no easy key in common leave the label open.
  // Keep the latest comfortable pitch usable for today's short exercises.
  const prior = runs.at(-2);
  const conflicting =
    !!prior &&
    !last.easy.some((a) => prior.easy.some((b) => a.center === b.center));
  const matches =
    !incomplete &&
    !conflicting &&
    known.length >= 5 &&
    count >= 2 &&
    known[0] < start &&
    known.at(-1)! > start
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
  const confirmed =
    !incomplete &&
    days >= 2 &&
    runs.at(-2)?.easy.some((p) => p.center === pick) === true;
  return {
    center: pick,
    days,
    names,
    count,
    confirmed,
    conflicting,
    incomplete,
  };
}

// Keep repertoire labels separate from the pitches selected for practice.
export function voicePlacement(
  profile: Profile,
  start: number,
  known = practiceRange(profile.history, start).notes,
) {
  const preference = comfort(profile, start, known);
  const { repeated } = summarize(profile.history, start);
  const core = connected(start, new Set(known.filter((n) => repeated.has(n))));
  // A repeated easy region can guide a small step before a song comparison.
  const middle = core.length >= 3 ? (core[0] + core.at(-1)!) / 2 : start;
  const anchor =
    preference?.center ??
    start + Math.sign(middle - start) * Math.floor(Math.abs(middle - start));
  const source = preference?.incomplete
    ? "Früherer Liedvergleich"
    : preference
      ? "Deine Wohlfühllage"
      : core.length >= 3
        ? "Wiederholt leicht"
        : undefined;
  const confidence = preference?.incomplete
    ? "Erneuter Vergleich offen"
    : preference?.confirmed
      ? "In Liedzeilen bestätigt"
      : preference
        ? "Vorläufige Liedlage"
        : core.length >= 3
          ? "An mehreren Tagen leicht"
          : known.length
            ? "Erste Bereichsmessung"
            : "Nur Startton";
  const scan = profile.exploration;
  const hum = scan?.hum;
  const speech = scan?.speech;
  const nearHum =
    hum !== undefined && Math.abs(hum - start) <= 1 && known.includes(hum);
  const overlap =
    nearHum &&
    speech &&
    speech.support &&
    speech.support.ms >= 2500 &&
    speech.support.covered >= 4 &&
    speech.high > speech.low &&
    hum >= speech.low &&
    hum <= speech.high;
  return {
    preference,
    core,
    anchor,
    source,
    confidence,
    nearHum,
    overlap: !!overlap,
  };
}

// Decisions about more testing are separate from the range used for singing.
export function profileReview(profile: Profile, start: number, day = today()) {
  const { history } = profile;
  const { training, reached, blocked } = summarize(history, start, day);
  const known = practiceRange(history, start, day).notes;
  const preferred = comfort(profile, start, known);
  const stable = new Map<number, Set<string>>();
  for (const o of history) {
    if (o.rating === "Anstrengend") stable.delete(o.note);
    if (
      o.rating !== "Leicht" ||
      o.duration < 1200 ||
      !(o.spread >= 0 && o.spread <= 0.5) ||
      !known.includes(o.note)
    )
      continue;
    if (!stable.has(o.note)) stable.set(o.note, new Set());
    stable.get(o.note)!.add(o.day);
  }
  const steady = known.filter((n) => (stable.get(n)?.size ?? 0) >= 2);
  const rest =
    history.some((o) => o.day === day && o.rating === "Anstrengend") ||
    profile.comparisons?.some(
      (t) => t.day === day && t.passages.some((p) => p.feel === "Anstrengend"),
    );
  const compared = profile.comparisons?.some(
    (t) => t.day === day && Math.abs(t.start - start) <= 2,
  );
  const checked = history.some(
    (o) => o.day === day && o.stage !== "Training" && o.note !== start,
  );
  const lastRange = history
    .slice()
    .reverse()
    .find((o) => o.stage !== "Training" && o.note !== start);
  const successfulDays = new Set(
    profile.lessons
      ?.filter(
        (l) =>
          l.day > (lastRange?.day ?? "") &&
          l.scores.slice(-2).every((c) => c.total === 4 && c.hit >= 3),
      )
      .map((l) => l.day),
  );
  const refresh =
    !checked &&
    successfulDays.size >= 4 &&
    known.length >= 5 &&
    !!preferred?.confirmed;
  const next = rest
    ? "pause"
    : blocked.has(start)
      ? "reset"
      : (known.length < 5 && !checked) || refresh
        ? "range"
        : known.length >= 5 && !compared && !preferred?.confirmed
          ? "compare"
          : !profile.report && !profile.lessons?.length
            ? "assess"
            : "train";
  return {
    next,
    refresh,
    steady,
    training,
    reached: [...reached].sort((a, b) => a - b),
  };
}
