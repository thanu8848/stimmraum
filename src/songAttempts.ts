import type { Result } from "./assessment.ts";
import type { Area } from "./learning.ts";
import type { Instrument } from "./instrument";
import { today } from "./rangeAnalysis.ts";
import { songPulse, type SongCue } from "./song.ts";

export function atSpeed(score: SongCue[], percent: number) {
  const scale = (ms: number) => Math.round((ms * 100) / percent);
  return score.map((c) => ({
    ...c,
    start: scale(c.start),
    duration: scale(c.start + c.duration) - scale(c.start),
    pulse: scale(songPulse(score)),
  }));
}
export type SongSettings = {
  songId: string;
  base: number;
  // Base is the MIDI reference for the relative score. Transpose is the manual offset.
  transpose: number;
  speed: number;
  mode: "free" | "guided";
  format: "single" | "series";
  scope: "whole" | "passage";
  goal: Area;
  instrument: Instrument;
  visual: boolean;
  audio: "example" | "guide" | "start" | "clicks";
};
type Link = { beforeId: string; drillId?: string; exercise?: string };
export function makeAttempt(
  settings: SongSettings,
  result: Result,
  link?: Link,
) {
  const notes = result.map((c) => ({
    row: c.row,
    note: c.note,
    start: c.start,
    duration: c.duration,
    verdict: c.verdict,
    cents:
      c.actual === undefined
        ? undefined
        : Math.round((c.actual - c.note) * 100),
    steady: c.steady,
    onBeat: c.onBeat,
    // Voiced milliseconds inside the evaluation window, not the full syllable length.
    heard: c.heard,
  }));
  const recognized = notes.filter(
    (n) => n.verdict !== "Unklar" && n.verdict !== "Kurz",
  );
  if (!recognized.length || recognized.length * 2 < notes.length) return;
  return {
    ...settings,
    ...link,
    version: 1 as const,
    id: crypto.randomUUID(),
    day: today(),
    notes,
    planned: notes.length,
    recognized: recognized.length,
    hits: recognized.filter((n) => n.verdict === "Getroffen").length,
    difficulties: [
      ...new Set(
        recognized
          .filter((n) => n.verdict !== "Getroffen")
          .map((n) => n.verdict),
      ),
    ],
  };
}
export type SongAttempt = NonNullable<ReturnType<typeof makeAttempt>>;
export function validAttempt(a: SongAttempt) {
  return (
    a?.version === 1 &&
    typeof a.id === "string" &&
    !!a.id &&
    typeof a.day === "string" &&
    /^\d{4}-\d\d-\d\d$/.test(a.day) &&
    typeof a.goal === "string" &&
    Array.isArray(a.difficulties) &&
    typeof a.songId === "string" &&
    !!a.songId &&
    Number.isInteger(a.base) &&
    Number.isInteger(a.transpose) &&
    Number.isInteger(a.speed) &&
    a.speed >= 50 &&
    a.speed <= 150 &&
    ["single", "series"].includes(a.format) &&
    ["free", "guided"].includes(a.mode) &&
    ["whole", "passage"].includes(a.scope) &&
    typeof a.visual === "boolean" &&
    ["Klavier", "Gitarre"].includes(a.instrument) &&
    ["guide", "start", "clicks", "example"].includes(a.audio) &&
    [a.beforeId, a.drillId, a.exercise].every(
      (v) => v === undefined || typeof v === "string",
    ) &&
    Array.isArray(a.notes) &&
    a.notes.length > 0 &&
    a.notes.length <= 300 &&
    a.planned === a.notes.length &&
    a.notes.every(
      (n) =>
        n &&
        Number.isInteger(n.row) &&
        n.row >= 0 &&
        Number.isInteger(n.note) &&
        n.note >= 36 &&
        n.note <= 84 &&
        Number.isFinite(n.start) &&
        n.start >= 0 &&
        Number.isFinite(n.duration) &&
        n.duration > 0 &&
        Number.isFinite(n.heard) &&
        n.heard >= 0 &&
        n.heard <= n.duration &&
        [
          "Zu hoch",
          "Zu tief",
          "Getroffen",
          "Schwankend",
          "Unklar",
          "Kurz",
        ].includes(n.verdict) &&
        (n.cents === undefined || Number.isFinite(n.cents)) &&
        [n.steady, n.onBeat].every(
          (v) => v === undefined || typeof v === "boolean",
        ),
    ) &&
    a.hits === a.notes.filter((n) => n.verdict === "Getroffen").length &&
    a.recognized ===
      a.notes.filter((n) => n.verdict !== "Unklar" && n.verdict !== "Kurz")
        .length &&
    a.recognized * 2 >= a.planned
  );
}
export function appendAttempts(old: SongAttempt[] = [], extra: SongAttempt[]) {
  const byId = new Map(old.map((a) => [a.id, a]));
  for (const a of extra) if (!byId.has(a.id)) byId.set(a.id, a);
  return [...byId.values()].slice(-120);
}
export function compareAttempts(a: SongAttempt, b: SongAttempt) {
  if (
    a.exercise ||
    b.exercise ||
    a.id === b.id ||
    a.songId !== b.songId ||
    a.base !== b.base ||
    a.transpose !== b.transpose ||
    a.mode !== b.mode ||
    a.speed !== b.speed ||
    a.visual !== b.visual ||
    a.audio !== b.audio ||
    a.instrument !== b.instrument ||
    a.scope !== b.scope ||
    a.format !== b.format ||
    a.planned !== b.planned ||
    a.recognized !== a.planned ||
    b.recognized !== b.planned ||
    !a.notes.every((n, i) => {
      const m = b.notes[i];
      return (
        n.row === m.row &&
        n.note === m.note &&
        n.start === m.start &&
        n.duration === m.duration
      );
    })
  )
    return;
  return b.hits - a.hits;
}
