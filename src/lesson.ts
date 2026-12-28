import { learningPath, type ProgressRecord } from "./learning.ts";
import {
  changeHint,
  missedChange,
  repeatedChange,
  type Transition,
} from "./transition.ts";
import { voicePlacement } from "./voiceRange.ts";
import { priority, priorities, type Priority } from "./coach.ts";
import {
  practiceRange,
  latestLesson,
  today,
  type Profile,
} from "./rangeAnalysis.ts";
import {
  exercise,
  type ExerciseId,
  type Direction,
} from "./exerciseLibrary.ts";
import {
  noteEvidence,
  type NoteEvidence,
  type Result,
  type Counts,
} from "./assessment.ts";

export type Focus = Direction;
export type LessonResult = {
  learning?: ProgressRecord;
  transition?: Transition;
  day: string;
  start: number;
  focus: Focus;
  scores: Counts[];
  byNote?: NoteEvidence[];
  feedback: string;
  priority?: Priority;
  rotation?: number;
  row?: number;
  exercises?: ExerciseId[];
  listening?: Counts;
};
export const phases = [
  "Stimme aufwärmen",
  "Töne nachsingen",
  "Melodie auf „La“",
  "Mit Text singen",
  "Dein Feedback",
];
export const focusTitle = {
  up: "Sicher nach oben singen",
  down: "Sicher nach unten singen",
};

export function focusFor(profile: Profile): Focus {
  const last = latestLesson(profile);
  if (last) {
    const [la, text] = last.scores.slice(-2);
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
  const {
    notes: known,
    source,
    blocked,
  } = practiceRange(profile.history, start);
  const path = learningPath(profile);
  const goal = path.goal;
  const recent = latestLesson(profile);
  const latest = recent ?? profile.report;
  const candidate = latest?.start === start ? latest.transition : undefined;
  const transition =
    candidate &&
    candidate.from !== candidate.to &&
    known.includes(candidate.from) &&
    known.includes(candidate.to) &&
    ["small", "large", "reverse"].includes(candidate.issue)
      ? candidate
      : undefined;
  const challenge =
    !transition && latest?.start === start
      ? latest.byNote
          ?.filter(
            (r) =>
              r.total >= 3 &&
              r.missedTasks >= 2 &&
              r.hit / r.total < 0.75 &&
              known.includes(r.note) &&
              Math.abs(start - r.note) <= 2,
          )
          .sort((a, b) => a.hit / a.total - b.hit / b.total)[0]?.note
      : undefined;
  if (blocked.has(start)) return;
  const focus = transition
    ? transition.to > transition.from
      ? "up"
      : "down"
    : challenge !== undefined && challenge !== start
      ? challenge > start
        ? "up"
        : "down"
      : goal === "up" || goal === "down"
        ? goal
        : focusFor(profile);
  // Prefer measured neighbours. Without a range, try one semitone on each side.
  const nearby = known.length
    ? known
    : [start - 1, start, start + 1].filter(
        (n) => n >= 36 && n <= 84 && !blocked.has(n),
      );
  // A weak but comfortable target can be practised next to the start.
  const placement = voicePlacement(profile, start, known);
  const personal = !transition && challenge === undefined;
  const limit = placement.preference?.confirmed ? 2 : 1;
  const offset = Math.max(-limit, Math.min(limit, placement.anchor - start));
  const shift = transition
    ? Math.round((transition.from + transition.to) / 2) - start
    : challenge !== undefined && Math.abs(challenge - start) === 2
      ? Math.sign(challenge - start)
      : personal
        ? offset
        : 0;
  const i = Math.max(
    0,
    Math.min(nearby.length - 3, nearby.indexOf(start) - 1 + shift),
  );
  const notes = nearby.slice(i, i + 3);
  const low = notes[0],
    high = notes.at(-1)!;
  const mid = notes.length === 2 && focus === "down" ? low : (notes[1] ?? low);
  const last = profile.lessons?.at(-1);
  // Persist rotation independently of the 60-entry history limit.
  const rotation = last?.rotation === undefined ? 0 : (last.rotation + 1) % 4;
  const previousRow = profile.lessons
    ?.slice()
    .reverse()
    .find((l) => l.focus === focus && l.row !== undefined)?.row;
  const firstRow = focus === "up" ? 0 : 1;
  const row = previousRow === firstRow ? firstRow + 2 : firstRow;
  const scale = [low, mid, high];
  const up = focus === "up";
  const tip = recent ? undefined : profile.report?.tips[0]?.skill;
  const prep: ExerciseId[] = ["hold", "open", "repeat", "steady"];
  const emphasis = recent?.priority;
  const warm =
    emphasis === "steady"
      ? "steady"
      : emphasis === "duration"
        ? "hold"
        : emphasis === "high" || emphasis === "low"
          ? "open"
          : tip === "single"
            ? "repeat"
            : tip === "steady"
              ? "steady"
              : prep[rotation];
  // A familiar hum can lead directly into a vowel. Keep specific coaching
  // priorities and the subsequent rotation intact.
  const bridge = personal && !recent && placement.nearHum && warm === "hold";
  const control = rotation === 3;
  const prepId: ExerciseId = control
    ? "hold"
    : goal === "steady"
      ? "steady"
      : goal === "duration"
        ? "hold"
        : goal === "single" && !emphasis
          ? "repeat"
          : bridge
            ? "open"
            : warm;
  const ids: ExerciseId[] = [prepId];
  if (personal && path.helpfulDrill && !control && goal === "song")
    ids[0] = "open";
  if (notes.length === 1) ids.push("pulse");
  else if (transition) ids.push(focus);
  else if (
    personal &&
    path.helpfulDrill &&
    (goal === "song" || goal === "blind")
  )
    ids.push(focus);
  else if (personal && goal === "rhythm") ids.push("pulse", focus);
  else if (
    personal &&
    (goal === "up" ||
      goal === "down" ||
      goal === "jumps" ||
      goal === "melody") &&
    notes.length === 3
  ) {
    ids.push(focus);
    if (goal === "jumps") ids.push(up ? "jumpUp" : "jumpDown");
    else if (goal === "melody" || path.needs.includes(focus))
      ids.push(up ? "rise" : "fall");
  } else if (personal && goal === "duration" && path.needs.includes("duration"))
    ids.push("pulse");
  else if (
    personal &&
    path.strengths.includes(focus) &&
    notes.length === 3 &&
    known.length >= 3 &&
    !path.needs.length
  )
    ids.push(up ? "jumpUp" : "jumpDown");
  else {
    const sequence: ExerciseId[] = up
      ? ["up", "arch", "rise", "repeatUp"]
      : ["down", "valley", "fall", "repeatDown"];
    const movement =
      rotation === 2 && notes.length < 3 ? focus : sequence[rotation];
    // Isolate the first change before a three-note run or a return.
    if (challenge !== undefined && challenge !== start && notes.length === 3) {
      ids.push(challenge > start ? "rise" : "fall");
    } else {
      if (movement !== focus && rotation !== 3) ids.push(focus);
      ids.push(movement);
    }
  }
  ids.push("la", "text");
  const warmup =
    personal && notes.includes(start + offset) ? start + offset : start;
  const tasks = ids.map((id) => exercise(id, warmup, scale, row));
  if (control) {
    tasks[0].title = "Kontrollton";
    tasks[0].prompt =
      "Sing ein weiches „Ma“ für 2,4 Sekunden. Für den Vergleich zählt der erste stabile Versuch.";
  }
  const text = tasks.at(-1)!;

  if (personal && goal === "rhythm") {
    tasks[1].prompt =
      "Sing dreimal „Ma“ im gleichmäßigen Abstand der Klicks. Danach wechsle im selben Puls den Ton.";
    text.prompt = "Wechsle die Tonhöhe mit dem nächsten Wort. " + text.prompt;
  }
  if (personal && goal === "duration") {
    tasks[1].prompt = "Zähle im Puls der Klicks weiter. " + tasks[1].prompt;
    text.prompt = "Halte das letzte Wort über zwei Schläge. " + text.prompt;
  }
  if (personal && path.helpfulDrill)
    tasks[1].prompt =
      "Nach kurzen Zwischenübungen hast du im Lied mehrfach mehr Töne getroffen. " +
      tasks[1].prompt;
  if (personal && goal === "song")
    text.prompt = "Behalte den Rhythmus von „La“ bei. Setze darauf die Wörter.";
  if (
    personal &&
    goal === "blind" &&
    !path.retryBlind &&
    path.needs.includes("blind")
  )
    text.prompt =
      "Merke dir beim Zuhören den Anfang und das Ende. Nutze die Balken wieder als Hilfe.";
  if (
    personal &&
    (path.retryBlind ||
      (path.strengths.includes("song") &&
        !path.needs.length &&
        (!goal || goal === "blind")))
  ) {
    text.blind = true;
    text.prompt +=
      " Versuche es diesmal ohne Tonbalken. Du kannst sie wieder einschalten.";
  }
  if (transition) {
    const pair = [transition.from, transition.to];
    const task = tasks[1];
    task.title = "Dein Tonwechsel";
    task.prompt =
      changeHint(transition) + " Sing zweimal „Ma“, je 1,2 Sekunden.";
    task.cues = task.cues.map((cue, i) => ({ ...cue, note: pair[i] }));
  }
  const listening: "pairs" | "phrases" | undefined =
    tip === "recognize"
      ? "phrases"
      : tip === "ear"
        ? "pairs"
        : goal === "ear"
          ? "pairs"
          : rotation === 1
            ? "pairs"
            : rotation === 3
              ? "phrases"
              : undefined;
  return {
    start,
    focus,
    tasks,
    path,
    placement,
    warmup,
    verified: known.length > 0,
    source:
      personal && placement.source
        ? placement.source
        : known.length
          ? source
          : "Vorläufig nach Startton",
    challenge,
    transition,
    notes,
    rotation,
    row,
    listening,
  };
}
export type Plan = NonNullable<ReturnType<typeof lessonPlan>>;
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
  const change = missedChange(result, result.indexOf(miss));
  if (change) return changeHint(change);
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
  const [la, text] = scores.slice(-2);
  const feedback =
    text.total === 4 && text.hit === 4
      ? "Mit Text hast du alle vier Töne getroffen. Bei der nächsten Runde kannst du versuchen, weniger auf die Balken zu schauen."
      : la.total === 4 && text.total === 4 && la.hit > text.hit
        ? "Auf „La“ hast du mehr Töne getroffen als mit Text. Sing die Stelle erst auf „La“ und dann noch einmal mit Worten. " +
          advice(takes.at(-1)!)
        : advice(takes.at(-1)!);
  const transition = repeatedChange(takes);
  const key = priority(takes);
  return {
    day: today(),
    start,
    focus,
    scores,
    byNote: noteEvidence(takes),
    ...(transition ? { transition } : {}),
    feedback: transition
      ? "Mehrfach unsicher bei diesem Wechsel. " + changeHint(transition)
      : key
        ? priorities[key] + " " + feedback
        : feedback,
    ...(key ? { priority: key } : {}),
  };
}
export function withLesson(profile: Profile, lesson: LessonResult): Profile {
  return {
    ...profile,
    ...(profile.assessmentLatest ? { assessmentLatest: false } : {}),
    start: profile.start ?? lesson.start,
    lessons: [...(profile.lessons ?? []), lesson].slice(-60),
  };
}
