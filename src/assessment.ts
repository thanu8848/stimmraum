import { repeatedChange, type Transition } from "./transition.ts";
import { phrase, line, type Task } from "./exerciseLibrary.ts";
export type { Task } from "./exerciseLibrary.ts";
import { fitSong, songResult, scoringWindow, type SongCue } from "./song.ts";
import { today, type Profile } from "./rangeAnalysis.ts";
import type { Sample } from "./analysis.ts";
import { nameOf, tolerance } from "./pitch.ts";

export type Question = { a: number[]; b: number[]; answer: string };
function shuffle<T>(values: T[]) {
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}
export function questions(): Question[] {
  const pairs = shuffle([3, -3, 0, 1, -1, 0]).map((d, i) => ({
    a: [60 + i],
    b: [60 + i + d],
    answer: d === 0 ? "Gleich" : d > 0 ? "Höher" : "Tiefer",
  }));
  const phrases = shuffle([0, 2, 0, -2]).map((d, i) => {
    const a = [60 + i, 64 - i, 62 + i];
    return { a, b: [a[0], a[1] + d, a[2]], answer: d ? "Anders" : "Gleich" };
  });
  return [...pairs, ...phrases];
}

export function exercises(profile: Profile, start: number) {
  const { base, safe, blocked } = fitSong({ ...profile, start }, start);
  // Preserve the song intervals whenever possible. A narrow, known range gets
  // a smaller three-note pattern rather than asking for unconfirmed extremes.
  const notes = [base, base + 2, base + 4];
  if (safe.length === 1) notes.fill(start);
  else if (safe.length === 2) notes.splice(0, 3, safe[0], start, safe[1]);
  else if (safe.length >= 3 && !notes.every((n) => safe.includes(n))) {
    const i = Math.max(0, Math.min(safe.length - 3, safe.indexOf(start) - 1));
    notes.splice(0, 3, ...safe.slice(i, i + 3));
  }
  const tasks: Task[] = (["rise", "fall", "jumpUp", "jumpDown"] as const).map(
    (pattern, i) => ({
      title:
        safe.length === 1
          ? "Auf einer Höhe bleiben"
          : safe.length === 2
            ? "Zwischen zwei Tönen wechseln"
            : ["Aufwärts", "Abwärts", "Sprung nach oben", "Sprung nach unten"][
                i
              ],
      song: false,
      blind: false,
      cues: phrase(notes, pattern, "Ma", i),
    }),
  );
  for (let i = 0; i < 4; i++)
    tasks.push({
      title: "Hell wird der Tag",
      song: true,
      blind: i === 3,
      cues: line(notes, i),
    });
  return {
    tasks,
    notes: [...new Set(notes)],
    blocked: blocked.has(start) || notes.some((n) => blocked.has(n)),
    verified: notes.every((n) => safe.includes(n)),
  };
}

export function evaluate(cues: SongCue[], trace: Sample[]) {
  return songResult(cues, trace).map((c, i) => {
    const { from, to } = scoringWindow(c);
    const samples = trace
      .filter((p) => p.time >= from && p.time <= to && p.note !== undefined)
      .map((p) => p.note!)
      .sort((a, b) => a - b);
    const middle = samples[Math.floor(samples.length / 2)];
    const stable =
      samples.length > 0 &&
      samples[Math.floor(samples.length * 0.75)] -
        samples[Math.floor(samples.length * 0.25)] <=
        0.8;
    const usable = c.verdict !== "Unklar" && c.verdict !== "Kurz";
    // Only judge a clearly delayed change between two different pitches.
    // Consonants, rests and gaps give no evidence of a late onset.
    const prev = cues[i - 1];
    let onBeat: boolean | undefined;
    if (
      prev &&
      prev.note !== c.note &&
      prev.start + prev.duration === c.start &&
      c.duration >= 1000 &&
      c.verdict === "Getroffen"
    ) {
      const window = trace.filter(
        (p) => p.time >= c.start + 120 && p.time < c.start + 400,
      );
      const near = (n: number) =>
        window.filter(
          (p) => p.note !== undefined && Math.abs(p.note - n) <= tolerance,
        ).length;
      if (window.length >= 5) {
        if (near(c.note) >= window.length * 0.7) onBeat = true;
        else if (near(prev.note) >= window.length * 0.7) onBeat = false;
      }
    }
    return {
      ...c,
      actual: usable && stable ? middle : undefined,
      steady: usable ? stable : undefined,
      onBeat,
    };
  });
}
export type Result = (ReturnType<typeof evaluate>[number] & {
  independent?: boolean;
  control?: import("./learning").Control;
})[];
export type Counts = { hit: number; total: number };
export type Single = Counts & { missedBoth?: boolean };
export type Skill =
  | "ear"
  | "recognize"
  | "single"
  | "melody"
  | "up"
  | "down"
  | "jumps"
  | "steady"
  | "song"
  | "blind";
export const titles: Record<Skill, string> = {
  ear: "Tonhöhen unterscheiden",
  recognize: "Melodien unterscheiden",
  single: "Einzelne Töne treffen",
  melody: "Zieltöne auf „Ma“",
  up: "Aufwärts wechseln",
  down: "Abwärts wechseln",
  jumps: "Größere Sprünge",
  steady: "Lange Töne stabil halten",
  song: "Testlied mit Tonbalken",
  blind: "Letzte Zeile ohne Tonbalken",
};
export type NoteEvidence = Counts & {
  note: number;
  missedTasks: number;
  successfulTasks: number;
};
export function noteEvidence(takes: (Result | undefined)[]): NoteEvidence[] {
  const rows = new Map<number, NoteEvidence>();
  for (const take of takes) {
    const missed = new Set<number>(),
      successful = new Set<number>();
    for (const c of take ?? []) {
      if (c.verdict === "Unklar" || c.verdict === "Kurz") continue;
      const row = rows.get(c.note) ?? {
        note: c.note,
        hit: 0,
        total: 0,
        missedTasks: 0,
        successfulTasks: 0,
      };
      row.total++;
      if (c.verdict === "Getroffen") {
        row.hit++;
        if (!successful.has(c.note)) row.successfulTasks++;
        successful.add(c.note);
      } else if (!missed.has(c.note)) {
        row.missedTasks++;
        missed.add(c.note);
      }
      rows.set(c.note, row);
    }
  }
  return [...rows.values()].sort((a, b) => a.note - b.note);
}
export function difficultSides(evidence: NoteEvidence[], start: number) {
  const repeated = evidence.filter(
    (r) => r.total >= 3 && r.missedTasks >= 2 && r.hit / r.total < 0.75,
  );
  return {
    lower: repeated.filter((r) => r.note < start).map((r) => r.note),
    upper: repeated.filter((r) => r.note > start).map((r) => r.note),
  };
}
export function reliable(row: NoteEvidence) {
  return (
    row.total >= 3 && row.successfulTasks >= 2 && row.hit / row.total >= 0.8
  );
}
export type Report = {
  transition?: Transition;
  partial?: boolean;
  byNote?: NoteEvidence[];
  date: string;
  start: number;
  counts: Record<Skill, Counts>;
  tips: { skill: Skill; text: string; task: number }[];
  strong: Skill[];
  shifted: number;
  notes: number[];
};
export function report(
  start: number,
  notes: number[],
  single: Single,
  answers: (boolean | undefined)[],
  takes: (Result | undefined)[],
): Report {
  const counts = Object.fromEntries(
    Object.keys(titles).map((k) => [k, { hit: 0, total: 0 }]),
  ) as Record<Skill, Counts>;
  counts.single = { hit: single.hit, total: single.total };
  const evidence = new Map<Skill, Set<number>>();
  function add(k: Skill, ok: boolean, trial: number) {
    counts[k].total++;
    if (ok) counts[k].hit++;
    else {
      if (!evidence.has(k)) evidence.set(k, new Set());
      evidence.get(k)!.add(trial);
    }
  }
  answers.forEach((v, i) => {
    if (v !== undefined) add(i < 6 ? "ear" : "recognize", v, i);
  });
  let shifted = 0;
  const misses = { up: [] as number[], down: [] as number[] };
  function correction(k: "up" | "down") {
    const errors = misses[k];
    const small = errors.filter((e) => e < 0).length;
    const large = errors.length - small;
    if (small >= 2 && small > large)
      return "Deine Schritte waren meist zu klein. ";
    if (large >= 2 && large > small)
      return "Deine Schritte waren meist zu groß. ";
    return "Deine Tonabstände wechselten in der Größe. ";
  }
  const failedWords: { index: number; label: string; verdict: string }[] = [];
  takes.forEach((take, i) => {
    if (!take) return;
    const offsets = take.flatMap((t) =>
      t.actual === undefined ? [] : [t.actual - t.note],
    );
    if (
      notes.length > 1 &&
      i < 4 &&
      offsets.length === take.length &&
      offsets.length >= 3 &&
      Math.max(...offsets) - Math.min(...offsets) <= 0.5 &&
      offsets.every((x) => Math.abs(x) > tolerance + 1e-8)
    )
      shifted++;
    take.forEach((t, j) => {
      if (t.verdict === "Unklar") return;
      const ok = t.verdict === "Getroffen";
      add(i < 4 ? "melody" : i === 7 ? "blind" : "song", ok, i);
      if (i >= 4 && !ok)
        failedWords.push({ index: i, label: t.label, verdict: t.verdict });
      if (t.duration >= 2000 && t.steady !== undefined)
        add("steady", t.steady, i);
      const prev = take[j - 1];
      if (
        prev?.actual === undefined ||
        t.actual === undefined ||
        t.note === prev.note
      )
        return;
      const delta = t.note - prev.note;
      const accurate = Math.abs(t.actual - prev.actual - delta) <= 0.5 + 1e-8;
      const key = delta > 0 ? "up" : "down";
      if (!accurate)
        misses[key].push((t.actual - prev.actual - delta) * Math.sign(delta));
      add(key, accurate, i);
      if (Math.abs(delta) >= 3) add("jumps", accurate, i);
    });
  });
  const tips: Report["tips"] = [];
  function suggest(skill: Skill, text: string, task: number) {
    const { hit, total } = counts[skill];
    if (
      total >= 3 &&
      total - hit >= 2 &&
      hit / total < 0.75 &&
      ((skill === "single" && single.missedBoth) ||
        (evidence.get(skill)?.size ?? 0) >= 2)
    )
      tips.push({ skill, text, task });
  }
  suggest(
    "ear",
    "Hör zwei Töne mehrmals an. Entscheide zuerst nur, ob der zweite höher, tiefer oder gleich klingt.",
    -1,
  );
  suggest(
    "recognize",
    "Vergleiche zwei kurze Folgen. Achte beim zweiten Hören besonders auf den mittleren Ton.",
    -2,
  );
  suggest(
    "single",
    "Hör deinen Startton an und antworte dreimal auf „Ma“. Prüfe jedes Mal den Anfang des Tons.",
    -3,
  );
  suggest(
    "up",
    correction("up") +
      "Sing drei Töne auf „Ma“ aufwärts. Halte den ersten kurz fest und höre auf den Abstand zum nächsten.",
    0,
  );
  suggest(
    "down",
    correction("down") +
      "Sing die fallende Folge auf „Ma“. Geh bewusst von Stufe zu Stufe und halte den letzten Ton.",
    1,
  );
  suggest(
    "jumps",
    "Übe den Sprung vom tiefsten zum höchsten Übungston und wieder zurück. Wiederhole die Folge zweimal.",
    2,
  );
  suggest(
    "steady",
    "Halte das letzte Wort der Zeile für zwei Schläge auf derselben Höhe. Beobachte die Linie.",
    4,
  );
  suggest(
    "melody",
    shifted >= 2
      ? "Die Abstände passen mehrfach, der Anfangston ist verschoben. Hör zuerst nur auf den Einstieg und sing die Folge dann nach."
      : "Sing die Folge langsam auf „Ma“. Vergleiche nach jedem Versuch deine Linie mit den Balken.",
    0,
  );
  const word = failedWords.find((w) => w.index !== 7);
  if (word)
    suggest(
      "song",
      "Übe Zeile " +
        (word.index - 3) +
        " noch einmal. " +
        (
          {
            "Zu hoch": "Sing „" + word.label + "“ etwas tiefer.",
            "Zu tief": "Sing „" + word.label + "“ etwas höher.",
            Kurz: "Halte „" + word.label + "“ bis zum Ende.",
            Schwankend: "Halte „" + word.label + "“ ruhig auf einer Höhe.",
          } as Record<string, string>
        )[word.verdict],
      word.index,
    );
  tips.sort(
    (a, b) =>
      counts[a.skill].hit / counts[a.skill].total -
      counts[b.skill].hit / counts[b.skill].total,
  );
  const transition = repeatedChange(takes);
  const strong = (Object.keys(counts) as Skill[]).filter(
    (k) =>
      k !== "blind" &&
      counts[k].total >= 3 &&
      counts[k].hit / counts[k].total >= 0.8,
  );
  return {
    date: today(),
    start,
    counts,
    tips,
    strong,
    shifted,
    notes,
    byNote: noteEvidence(takes),
    ...(transition ? { transition } : {}),
  };
}
export function span(notes: number[]) {
  if (notes.length === 1) return nameOf(notes[0]);
  return notes.length
    ? nameOf(notes[0]) + " – " + nameOf(notes.at(-1)!)
    : "Offen";
}
