import { connected, summarize, today, type Profile } from "./rangeAnalysis.ts";
import { beat, melody } from "./song.ts";
import type { Task, Result, Counts } from "./assessment.ts";

export type Focus = "up" | "down";
export type LessonResult = {
  day: string;
  start: number;
  focus: Focus;
  scores: Counts[];
  feedback: string;
};
export const phases = [
  "Stimme aufwärmen",
  "Klavier nachsingen",
  "Melodie auf „La“",
  "Mit Text singen",
  "Dein Feedback",
];
export const focusTitle = {
  up: "Sicher nach oben singen",
  down: "Sicher nach unten singen",
};

export function focusFor(profile: Profile): Focus {
  const last = profile.lessons?.at(-1);
  if (last && (!profile.report || last.day >= profile.report.date)) {
    const [, , la, text] = last.scores;
    if (la.total === 4 && text.total === 4 && la.hit >= 3 && text.hit >= 3)
      return last.focus === "up" ? "down" : "up";
    return last.focus;
  }
  return profile.report?.tips.find(
    (t) => t.skill === "up" || t.skill === "down",
  )?.skill === "down"
    ? "down"
    : "up";
}

export function lessonPlan(profile: Profile, start: number) {
  const focus = focusFor(profile);
  const { training, repeated, blocked } = summarize(profile.history, start);
  const stable = connected(start, repeated);
  const known = training.length ? training : stable;
  if (blocked.has(start)) return;
  // Prefer measured neighbours. Without a range, try one semitone on each side.
  const nearby = known.length
    ? known
    : [start - 1, start, start + 1].filter(
        (n) => n >= 36 && n <= 84 && !blocked.has(n),
      );
  const i = Math.max(0, Math.min(nearby.length - 3, nearby.indexOf(start) - 1));
  const notes = nearby.slice(i, i + 3);
  const low = notes[0],
    high = notes.at(-1)!;
  const mid = notes.length === 2 && focus === "down" ? low : (notes[1] ?? low);
  const row = focus === "up" ? 0 : 1;
  const song = melody(60, row).map((c) => ({
    ...c,
    note: [low, mid, high][(c.note - 60) / 2],
  }));
  const single = {
    start: 0,
    duration: beat * 2,
    label: "Ma",
    note: start,
    row,
  };
  const step = focus === "up" ? [low, mid] : [high, mid];
  const tasks: (Task & { phase: number; prompt: string })[] = [
    {
      phase: 1,
      title: "Finde den Klavierton",
      prompt:
        "Hör den Ton an. Sing dann ein weiches „Ma“ und halte es 2,4 Sekunden.",
      cues: [single],
      song: false,
      blind: false,
    },
    {
      phase: 1,
      title:
        notes.length === 1
          ? "Bleib auf einer Höhe"
          : focus === "up"
            ? "Ein kleiner Schritt nach oben"
            : "Ein kleiner Schritt nach unten",
      prompt:
        "Sing zweimal „Ma“, je 1,2 Sekunden. Lass den zweiten Ton so leicht klingen wie den ersten.",
      cues: step.map((note, j) => ({
        ...single,
        note,
        start: beat * j,
        duration: beat,
      })),
      song: false,
      blind: false,
    },
    {
      phase: 2,
      title: "Erst die Melodie",
      prompt:
        "Sing die Liedzeile auf „La“. Halte das letzte „La“ doppelt so lange wie die anderen.",
      song: true,
      blind: false,
      cues: song.map((c) => ({ ...c, label: "La" })),
    },
    {
      phase: 3,
      title: "Hell wird der Tag",
      prompt:
        "Jetzt dieselbe Melodie mit Text. Sing jedes Wort 1,2 Sekunden und das letzte 2,4 Sekunden.",
      song: true,
      blind: false,
      cues: song,
    },
  ];
  return { focus, tasks, verified: known.length > 0, notes };
}

export function score(result: Result): Counts {
  return {
    hit: result.filter((c) => c.verdict === "Getroffen").length,
    total: result.filter((c) => c.verdict !== "Unklar").length,
  };
}
export function advice(result: Result) {
  const miss = result.find(
    (c) => c.verdict !== "Getroffen" && c.verdict !== "Unklar",
  );
  if (!miss)
    return result.some((c) => c.verdict === "Unklar")
      ? "Ein Teil blieb unklar. Wiederhole die Folge in ruhiger Umgebung."
      : "Alle Zieltöne getroffen. Merk dir, wie sich das angefühlt hat.";
  const target =
    result.length === 1
      ? "den Ton"
      : "Ton " + (result.indexOf(miss) + 1) + " („" + miss.label + "“)";
  switch (miss.verdict) {
    case "Zu tief":
      return "Sing " + target + " beim nächsten Mal etwas höher.";
    case "Zu hoch":
      return "Sing " + target + " beim nächsten Mal etwas tiefer.";
    case "Kurz":
      return "Halte " + target + " bis der Balken endet.";
    default:
      return "Versuche, " + target + " gleichmäßiger zu halten.";
  }
}
export function summarizeLesson(
  start: number,
  focus: Focus,
  takes: Result[],
): LessonResult {
  const scores = takes.map(score);
  const [, , la, text] = scores;
  const feedback =
    text.total === 4 && text.hit === 4
      ? "Mit Text hast du alle vier Töne getroffen. Bei der nächsten Runde kannst du versuchen, weniger auf die Balken zu schauen."
      : la.total === 4 && text.total === 4 && la.hit > text.hit
        ? "Auf „La“ hast du mehr Töne getroffen als mit Text. Sing die Stelle erst auf „La“ und dann noch einmal mit Worten. " +
          advice(takes[3])
        : advice(takes[3]);
  return { day: today(), start, focus, scores, feedback };
}
export function withLesson(profile: Profile, lesson: LessonResult): Profile {
  return {
    ...profile,
    start: profile.start ?? lesson.start,
    lessons: [...(profile.lessons ?? []), lesson].slice(-60),
  };
}
