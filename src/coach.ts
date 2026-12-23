import { changeHint, missedChange } from "./transition.ts";
import type { Result } from "./assessment.ts";
import type { Sample } from "./analysis.ts";
import type { Task } from "./exerciseLibrary.ts";
import { beat } from "./song.ts";

export type Drill = Task & { reason: string; prompt: string };

// Compare two sustained, well covered parts of a long vowel. Sparse samples,
// attacks and releases are poor evidence for a change in pitch.
function drift(c: Result[number], trace: Sample[]) {
  if (c.duration < 2000) return;
  function center(from: number) {
    const notes = trace
      .filter(
        (s) => s.time >= from && s.time < from + 480 && s.note !== undefined,
      )
      .map((s) => s.note!)
      .sort((a, b) => a - b);
    if (notes.length >= 9 && notes.at(-2)! - notes[1] < 0.75)
      return notes[Math.floor(notes.length / 2)] - c.note;
  }
  const a = center(c.start + 400),
    b = center(c.start + c.duration - 600);
  if (
    a === undefined ||
    b === undefined ||
    Math.abs(a) > 0.35 ||
    Math.abs(b) < 0.55 ||
    Math.abs(b - a) < 0.55
  )
    return;
  return b > 0 ? "höher" : "tiefer";
}

export function suggest(
  take: Result,
  trace: Sample[],
  la?: Result,
): Drill | undefined {
  const i = take.findIndex(
    (c) => c.verdict !== "Unklar" && c.verdict !== "Getroffen",
  );
  if (i < 0) return;
  const c = take[i],
    prev = take[i - 1];
  const where = "Ton " + (i + 1) + " („" + c.label + "“)";
  const single = {
    start: 0,
    duration: beat * 2,
    note: c.note,
    row: c.row,
    label: "Mu",
  };
  const base = { song: false, blind: false, cues: [single] };
  if (c.verdict === "Kurz")
    return {
      ...base,
      title: "Bis zum Ende halten",
      reason:
        "Bei " +
        where +
        " war nur kurz eine Tonhöhe erkennbar. Das kann auch am Mikrofon liegen.",
      prompt:
        "Sing „Mu“ und zieh das U bis zum Ende des Balkens. Er dauert 2,4 Sekunden.",
    };
  const move = drift(c, trace);
  if (move || c.verdict === "Schwankend" || c.steady === false)
    return {
      ...base,
      title: "Die Höhe halten",
      reason: move
        ? "Bei " +
          where +
          " hast du die Höhe zuerst getroffen. Zum Ende wurdest du " +
          move +
          "."
        : "Bei " + where + " wechselte die Tonhöhe deutlich.",
      prompt:
        "Sing ein ruhiges „Mu“ für 2,4 Sekunden. Behalte den Anfangston im Ohr und lass das U gleichmäßig ausklingen.",
    };
  const direction = c.verdict === "Zu tief" ? "höher" : "tiefer";
  const reason = where + " lag " + c.verdict.toLowerCase() + ". ";
  if (la?.[i]?.verdict === "Getroffen" && la[i].note === c.note) {
    return {
      ...base,
      title: "Vom La zum Wort",
      reason: reason + "Auf „La“ hast du dieselbe Stelle getroffen.",
      prompt:
        "Sing erst „La“, dann „" +
        c.label +
        "“ auf derselben Höhe. Halte jede Silbe 1,2 Sekunden.",
      cues: [
        { ...single, label: "La", duration: beat },
        { ...single, start: beat, duration: beat, label: c.label },
      ],
    };
  }
  if (
    prev?.verdict === "Getroffen" &&
    prev.note !== c.note &&
    c.start <= prev.start + prev.duration + 100
  ) {
    const change = missedChange(take, i);
    return {
      ...base,
      title: "Den Tonwechsel üben",
      reason: change
        ? changeHint(change)
        : reason + "Den Ton davor hast du getroffen.",
      prompt:
        "Sing zweimal „Ma“, je 1,2 Sekunden. Der zweite Ton liegt " +
        (c.note > prev.note ? "über" : "unter") +
        " dem ersten. Sing ihn etwas " +
        direction +
        " als eben.",
      cues: [prev, c].map((p, j) => ({
        ...single,
        note: p.note,
        start: j * beat,
        duration: beat,
        label: "Ma",
      })),
    };
  }
  return {
    ...base,
    title: "Den Zielton finden",
    reason: reason + "Setz beim nächsten Mal etwas " + direction + " an.",
    prompt:
      "Hör den Zielton an. Summe ihn auf „Mmm“ und öffne dann auf „Aa“, je 1,2 Sekunden auf derselben Höhe.",
    cues: ["Mmm", "Aa"].map((label, j) => ({
      ...single,
      start: j * beat,
      duration: beat,
      label,
    })),
  };
}

export const priorities = {
  steady:
    "Die Höhe wechselte in mehreren Aufgaben. Übe, einen Ton ruhig zu halten.",
  duration:
    "In mehreren Aufgaben waren Töne nur kurz erkennbar. Achte auf den Mikrofonabstand und sing bis zum Balkenende.",
  low: "In mehreren Aufgaben lagst du unter dem Zielton. Hör genau hin und setz etwas höher an.",
  high: "In mehreren Aufgaben lagst du über dem Zielton. Hör genau hin und setz etwas tiefer an.",
} as const;
export type Priority = keyof typeof priorities;
export function priority(takes: Result[]): Priority | undefined {
  const counts = { steady: 0, duration: 0, low: 0, high: 0 };
  for (const take of takes) {
    const seen = new Set<Priority>();
    for (const c of take) {
      if (c.verdict === "Unklar" || c.verdict === "Getroffen") continue;
      if (c.verdict === "Kurz") seen.add("duration");
      else if (c.steady === false || c.verdict === "Schwankend")
        seen.add("steady");
      else if (c.actual !== undefined)
        seen.add(c.verdict === "Zu tief" ? "low" : "high");
    }
    for (const key of seen) counts[key]++;
  }
  const [first, second] = (Object.keys(counts) as Priority[]).sort(
    (a, b) => counts[b] - counts[a],
  );
  if (counts[first] >= 2 && counts[first] > counts[second]) return first;
}
