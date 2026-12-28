import { controlFor, type Control } from "./learning.ts";
import { evaluate, type Counts, type Result } from "./assessment.ts";
import { suggest, type Drill } from "./coach.ts";
import type { Sample } from "./analysis.ts";
import { advice } from "./lesson.ts";
import { songPulse, type SongCue } from "./song.ts";

export type Block = { title: string; cues: SongCue[] };
export const levels = [
  "Klavier und Live-Anzeige",
  "Klavier vorab, dann nur Text",
  "Nur Startton und Text",
  "Frei nach drei Klicks",
];
export const limit = 6;
export const restSeconds = 3;
export type Progress = {
  stage: number;
  rounds: number;
  misses: number;
  silent: number;
  drill?: Drill;
  control?: Control;
  beforeDrill?: Counts & { stage: number };
};
export function initial(): Progress {
  return { stage: 0, rounds: 0, misses: 0, silent: 0 };
}
export function endOf(cues: SongCue[]) {
  const last = cues.at(-1)!;
  return last.start + last.duration;
}
// Keep the original rhythm within a pair. A selected line stays in its own key.
export function songBlocks(title: string, cues: SongCue[]): Block[] {
  const blocks: Block[] = [];
  const first = cues[0].row;
  for (let r = first; r <= cues.at(-1)!.row; r += 2) {
    const part = cues.filter((c) => c.row === r || c.row === r + 1);
    blocks.push({
      title:
        title +
        " · " +
        (part.at(-1)!.row === r
          ? "Zeile " + (r + 1)
          : "Zeilen " + (r + 1) + "–" + (r + 2)),
      cues: part.map((c) => ({ ...c, start: c.start - part[0].start })),
    });
  }
  return blocks;
}

export function sequenceFor(block: Block, p: Progress) {
  if (p.drill) return p.drill.cues;
  const cues = block.cues;
  if (cues.length > 3 || endOf(cues) > 4000) return cues;
  const offset = endOf(cues) + songPulse(cues);
  return [...cues, ...cues.map((c) => ({ ...c, start: c.start + offset }))];
}

export type Outcome = {
  review: Result;
  next: Progress;
  feedback: string;
  accepted?: Result;
  status: "repeat" | "passed" | "signal" | "limit";
};
export function assessRound(
  block: Block,
  p: Progress,
  trace: Sample[],
): Outcome {
  const cues = sequenceFor(block, p);
  const results = evaluate(cues, trace);
  const hits = results.filter((c) => c.verdict === "Getroffen").length;
  const unknown = results.filter(
    (c) => c.verdict === "Unklar" || c.verdict === "Kurz",
  ).length;
  const silent = unknown === results.length ? p.silent + 1 : 0;
  const passed = unknown === 0 && hits >= Math.ceil(results.length * 0.9);
  const rounds = p.rounds + 1;
  const misses = passed || p.drill ? 0 : unknown ? p.misses : p.misses + 1;
  const stage =
    passed && !p.drill
      ? Math.min(3, p.stage + 1)
      : unknown
        ? p.stage
        : Math.max(0, p.stage - 1);
  const drill =
    misses >= 2 && !unknown && rounds < limit - 1
      ? suggest(results, trace)
      : undefined;
  const control =
    p.control ??
    (!p.drill && p.stage === 0
      ? controlFor(results.slice(0, block.cues.length), "series")
      : undefined);
  const beforeDrill = drill
    ? { hit: hits, total: results.length, stage: p.stage }
    : p.drill && !unknown
      ? p.beforeDrill
      : undefined;
  const next = {
    rounds,
    stage,
    misses: drill ? 0 : misses,
    silent,
    drill,
    control,
    beforeDrill,
  };
  const status =
    passed && !p.drill && p.stage === 3
      ? "passed"
      : rounds >= limit
        ? "limit"
        : silent >= 2
          ? "signal"
          : "repeat";
  // Only the last original phrase belongs to the lesson. Rebase the timestamps
  // for the session's cue identity check. Never submit the remedial drill.
  const tail = results.slice(-block.cues.length);
  const accepted =
    !p.drill && tail.some((c) => c.verdict !== "Unklar")
      ? tail.map((c, i) => ({
          ...c,
          start: block.cues[i].start,
          independent: p.stage > 0,
          control,
        }))
      : undefined;
  const feedback = silent
    ? "Kein klarer Ton. Prüfe dein Mikrofon."
    : passed
      ? p.drill
        ? "Gut gemacht. Zurück zur ganzen Folge."
        : hits + " von " + results.length + " Tönen getroffen."
      : advice(results);
  const comparison =
    !p.drill &&
    p.beforeDrill &&
    !unknown &&
    p.stage === p.beforeDrill.stage &&
    p.beforeDrill.total === results.length
      ? "Nach der Zwischenübung " +
        hits +
        " statt zuvor " +
        p.beforeDrill.hit +
        " von " +
        results.length +
        " getroffen. "
      : "";
  return {
    next,
    status,
    feedback: comparison + feedback,
    accepted,
    review: results,
  };
}
