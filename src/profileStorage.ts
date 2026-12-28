import { appendAttempts, validAttempt } from "./songAttempts.ts";
import { areas, validRecord } from "./learning.ts";
import type { Comparison, Band } from "./voiceRange";
import type { LessonResult } from "./lesson";
import type { Profile } from "./rangeAnalysis";
function note(n: number) {
  return Number.isInteger(n) && n >= 36 && n <= 84;
}
function validBand(b?: Band) {
  return (
    b === undefined ||
    (!!b &&
      note(b.low) &&
      note(b.high) &&
      note(b.middle) &&
      b.low <= b.middle &&
      b.middle <= b.high)
  );
}
function validComparison(t: Comparison) {
  return (
    t &&
    typeof t.day === "string" &&
    note(t.start) &&
    Array.isArray(t.passages) &&
    t.passages.length <= 3 &&
    t.passages.every(
      (p) =>
        p &&
        note(p.center) &&
        [1, 2].includes(p.step) &&
        ["Leicht", "Unsicher", "Anstrengend"].includes(p.feel) &&
        typeof p.aligned === "boolean" &&
        Number.isInteger(p.total) &&
        Number.isInteger(p.hits) &&
        p.total <= 8 &&
        p.hits >= 0 &&
        p.hits <= p.total,
    )
  );
}
export const profileKey = "stimmraum.profile.v1";
export function readProfile(): Profile {
  try {
    const data = JSON.parse(localStorage.getItem(profileKey) ?? "null");
    const songAttempts = Array.isArray(data?.songAttempts)
      ? appendAttempts(
          [],
          data.songAttempts.filter(
            (a: import("./songAttempts").SongAttempt) =>
              validAttempt(a) && Object.hasOwn(areas, a.goal),
          ),
        )
      : [];
    if (data?.start === undefined && songAttempts.length)
      return { history: [], songAttempts };
    if (
      data &&
      Array.isArray(data.history) &&
      Number.isInteger(data.start) &&
      data.start >= 36 &&
      data.start <= 84
    ) {
      if (songAttempts.length) data.songAttempts = songAttempts;
      else delete data.songAttempts;
      const scan = data.exploration;
      if (
        !scan ||
        typeof scan.day !== "string" ||
        !validBand(scan.speech) ||
        !validBand(scan.glide) ||
        (scan.hum !== undefined && !note(scan.hum))
      )
        delete data.exploration;
      const support = data.exploration?.speech?.support;
      if (
        support !== undefined &&
        (!support ||
          !Number.isInteger(support.ms) ||
          support.ms < 0 ||
          support.ms > 12000 ||
          !Number.isInteger(support.covered) ||
          support.covered < 0 ||
          support.covered > 12)
      )
        delete data.exploration.speech.support;
      if (Array.isArray(data.comparisons))
        data.comparisons = data.comparisons.filter(validComparison).slice(-14);
      else delete data.comparisons;
      return {
        ...data,
        lessons: Array.isArray(data.lessons)
          ? data.lessons
              .filter(
                (l: LessonResult) =>
                  l &&
                  Number.isInteger(l.start) &&
                  l.start >= 36 &&
                  l.start <= 84 &&
                  typeof l.day === "string" &&
                  typeof l.feedback === "string" &&
                  (l.focus === "up" || l.focus === "down") &&
                  Array.isArray(l.scores) &&
                  (l.scores.length === 4 || l.scores.length === 5) &&
                  (l.rotation === undefined ||
                    (Number.isInteger(l.rotation) &&
                      l.rotation >= 0 &&
                      l.rotation < 4)) &&
                  (l.row === undefined ||
                    (Number.isInteger(l.row) && l.row >= 0 && l.row < 4)) &&
                  (l.listening === undefined ||
                    (Number.isInteger(l.listening?.hit) &&
                      Number.isInteger(l.listening?.total) &&
                      l.listening.hit >= 0 &&
                      l.listening.total >= l.listening.hit &&
                      l.listening.total <= 2)) &&
                  l.scores.every(
                    (s) =>
                      Number.isInteger(s?.hit) &&
                      Number.isInteger(s?.total) &&
                      s.hit >= 0 &&
                      s.total >= s.hit &&
                      s.total <= 4,
                  ),
              )
              .slice(-60)
              .map((l: LessonResult) => {
                if (l.learning !== undefined && !validRecord(l.learning))
                  delete l.learning;
                return l;
              })
          : undefined,
      };
    }
  } catch {}
  return { history: [] };
}

export function writeProfile(value: Profile) {
  try {
    if (value.start || value.songAttempts?.length)
      localStorage.setItem(profileKey, JSON.stringify(value));
    else localStorage.removeItem(profileKey);
    return true;
  } catch {
    return false;
  }
}
