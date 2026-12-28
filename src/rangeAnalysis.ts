import type { Sample } from "./analysis.ts";
import { tolerance, supported } from "./pitch.ts";

export type Rating = "Leicht" | "Nur kurz" | "Unsicher" | "Anstrengend";
export type Stage =
  | "Startton"
  | "Tiefer"
  | "Zurück zur Mitte"
  | "Höher"
  | "Training";
export type Reading = {
  note: number;
  pitch: number;
  duration: number;
  spread: number;
};
export type Observation = Reading & {
  day: string;
  target: number;
  rating: Rating;
  stage: Stage;
};
export type Profile = {
  songAttempts?: import("./songAttempts").SongAttempt[];
  exploration?: import("./voiceRange").Exploration;
  comparisons?: import("./voiceRange").Comparison[];
  assessmentLatest?: boolean;
  lessons?: import("./lesson").LessonResult[];
  report?: import("./assessment").Report;
  start?: number;
  history: Observation[];
};

export function today(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}

export function measure(
  samples: Sample[],
  target: number,
): Reading | undefined {
  // Gaps in the signal must never add up to a sustained note.
  let run: Sample[] = [],
    longest: Sample[] = [];
  const duration = (a: Sample[]) =>
    a.length ? a[a.length - 1].time - a[0].time : 0;
  for (const s of samples) {
    const last = run.at(-1);
    if (s.note === undefined || (last && s.time - last.time > 100)) run = [];
    if (s.note === undefined) continue;
    run.push(s);
    if (duration(run) > duration(longest)) longest = run;
  }
  if (duration(longest) < 900) return;
  const middle = longest.filter(
    (s) =>
      s.time >= longest[0].time + 150 &&
      s.time <= longest[longest.length - 1].time - 150,
  );
  if (duration(middle) < 600) return;
  const sorted = middle.map((s) => s.note!).sort((a, b) => a - b);
  const q = Math.floor(sorted.length / 4),
    mid = Math.floor(sorted.length / 2);
  const spread = sorted[sorted.length - 1 - q] - sorted[q];
  const pitch = (sorted[mid] + sorted[sorted.length - 1 - mid]) / 2;
  const note = Math.round(pitch);
  if (
    !Number.isFinite(pitch) ||
    spread > 1 ||
    !supported(sorted, note) ||
    Math.abs(note - pitch) > tolerance + 1e-8 ||
    note < 36 ||
    note > 84 ||
    Math.abs(target - note) >= 11
  )
    return;
  return { note, pitch, duration: Math.round(duration(middle)), spread };
}

export const easy = (o: Observation) =>
  o.rating === "Leicht" && o.duration >= 1200;
export function connected(start: number, notes: Set<number>) {
  if (!notes.has(start)) return [];
  let low = start,
    high = start;
  while (notes.has(low - 1)) low--;
  while (notes.has(high + 1)) high++;
  return Array.from({ length: high - low + 1 }, (_, i) => low + i);
}
export function summarize(
  history: Observation[],
  start: number,
  day = today(),
) {
  const days = new Map<number, Set<string>>(),
    reached = new Set<number>(),
    light = new Set<number>(),
    blocked = new Set<number>();
  for (const o of history) {
    const n = o.note;
    reached.add(n);
    if (!days.has(n)) days.set(n, new Set());
    if (o.rating === "Anstrengend") {
      days.get(n)!.clear();
      blocked.add(n);
    }
    if (easy(o)) days.get(n)!.add(o.day);
    if (o.day === day) {
      if (easy(o)) light.add(n);
      else light.delete(n);
    }
  }
  const repeated = new Set(
    [...days].filter(([, dates]) => dates.size >= 2).map(([n]) => n),
  );
  for (const n of repeated) blocked.delete(n);
  const safe = new Set([...light].filter((n) => !blocked.has(n)));
  return {
    reached,
    light,
    repeated,
    blocked,
    comfortable: connected(start, light),
    training: connected(start, safe),
  };
}

export type Position = {
  stage: Exclude<Stage, "Training">;
  target: number;
  steps: number;
};
export function advance(
  start: number,
  pos: Position,
  continueSide: boolean,
): Position | undefined {
  const { stage, target, steps } = pos;
  const middle: Position = {
    stage: "Zurück zur Mitte",
    target: start,
    steps: 0,
  };
  if (stage === "Startton" || stage === "Zurück zur Mitte") {
    if (!continueSide) return;
    if (stage === "Startton" && start > 36)
      return { stage: "Tiefer", target: start - 1, steps: 1 };
    if (start < 84) return { stage: "Höher", target: start + 1, steps: 1 };
    return;
  }
  const next = target + (stage === "Tiefer" ? -1 : 1);
  if (!continueSide || next < 36 || next > 84 || steps >= 4)
    return stage === "Tiefer" ? middle : undefined;
  return { stage, target: next, steps: steps + 1 };
}

// Reference spans for repertoire, not a predictor of voice type.
// https://yalelibrary.atlassian.net/wiki/spaces/YMD/pages/202030334
export const references = [
  { name: "Bass", low: 40, high: 60 },
  { name: "Bariton", low: 43, high: 64 },
  { name: "Tenor", low: 47, high: 67 },
  { name: "Alt", low: 53, high: 74 },
  { name: "Mezzosopran", low: 57, high: 77 },
  { name: "Sopran", low: 60, high: 81 },
];
export function orientation(notes: number[], start: number) {
  if (
    notes.length < 5 ||
    Math.min(...notes) >= start ||
    Math.max(...notes) <= start
  )
    return;
  return references.filter((r) =>
    notes.every((n) => n >= r.low && n <= r.high),
  );
}

// A previous comfortable run is a starting point, never a measurement for today.
// Do not fill gaps by pooling isolated observations across dates.
export function practiceRange(
  history: Observation[],
  start: number,
  day = today(),
) {
  const { training, repeated, blocked } = summarize(history, start, day);
  const lastDay = history
    .slice()
    .reverse()
    .find((o) => o.note === start)?.day;
  const previous = new Set<number>();
  for (const o of history) {
    if (o.day === lastDay && easy(o) && !blocked.has(o.note))
      previous.add(o.note);
    if (!easy(o) && lastDay && o.day >= lastDay) previous.delete(o.note);
    if (o.day === day && !easy(o)) repeated.delete(o.note);
  }
  if (training.length)
    return { notes: training, source: "Heute leicht", blocked };
  const known = connected(start, repeated);
  if (known.length)
    return { notes: known, source: "Wiederholt leicht", blocked };
  return {
    notes: connected(start, previous),
    source: "Zuletzt leicht",
    blocked,
  };
}

export function latestLesson(profile: Profile) {
  const last = profile.lessons?.at(-1);
  if (
    last &&
    !profile.assessmentLatest &&
    (!profile.report || last.day >= profile.report.date)
  )
    return last;
}

// Give feedback for a rejected sustained tone without converting it into a hit.
export function unclearRangeHint(samples: Sample[], target: number) {
  const values = samples.flatMap((s) =>
    s.note !== undefined && Number.isFinite(s.note) ? [s.note] : [],
  );
  if (values.length < 8)
    return "Zu wenig klare Stimme. Prüfe den Mikrofonpegel und summe oder sing ein ruhiges „Maaa“.";
  if (values.length < samples.length * 0.55)
    return "Die Tonhöhe setzt oft aus. Prüfe den Mikrofonpegel. Dieser Ton bleibt offen.";
  values.sort((a, b) => a - b);
  const mid = values[Math.floor(values.length / 2)];
  const spread =
    values[Math.floor(values.length * 0.75)] -
    values[Math.floor(values.length * 0.25)];
  if (spread > 0.8)
    return "Die Tonhöhe wechselt noch. Hör den Ton erneut und halte das „a“ ruhig bis zum Ende.";
  if (Math.abs(mid - target) >= 10.5)
    return "Der Abstand ist sehr groß. Hör noch einmal hin oder kehre zu deiner bequemen Lage zurück.";
  if (values.length < 30)
    return "Der Ton war nur kurz erkennbar. Zieh das „a“ bis zum Ende des Balkens.";
  if (Math.abs(mid - target) > 0.35)
    return (
      "Dein Ton lag meist etwas " +
      (mid > target ? "über" : "unter") +
      " dem Ziel. Setz beim nächsten Mal etwas " +
      (mid > target ? "tiefer" : "höher") +
      " an, wenn es sich leicht anfühlt."
    );
  return "Der Ton war nur stellenweise stabil. Versuche ein gleichmäßiges „Maaa“ oder lass diesen Ton offen.";
}
