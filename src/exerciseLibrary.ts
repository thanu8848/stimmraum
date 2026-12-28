import { beat, melody, type SongCue } from "./song.ts";

export type Task = {
  title: string;
  song: boolean;
  blind: boolean;
  cues: SongCue[];
};
export type Direction = "up" | "down";
export const patterns = {
  rise: [0, 1, 2],
  fall: [2, 1, 0],
  jumpUp: [0, 2, 0],
  jumpDown: [2, 0, 2],
  up: [0, 1],
  down: [2, 1],
  arch: [0, 1, 0],
  valley: [2, 1, 2],
  repeatUp: [0, 0, 1],
  repeatDown: [2, 2, 1],
};
export type Pattern = keyof typeof patterns;
export function phrase(
  notes: number[],
  pattern: Pattern,
  label: string,
  row = 0,
): SongCue[] {
  return patterns[pattern].map((n, j) => ({
    note: notes[n],
    label,
    start: j * beat,
    duration: beat,
    row,
  }));
}
export function line(notes: number[], row: number): SongCue[] {
  return melody(60, row).map((c) => ({ ...c, note: notes[(c.note - 60) / 2] }));
}
export const catalogue = {
  jumpUp: [
    "Ein Tonsprung nach oben",
    "Sing auf „Ma“ vom unteren zum oberen Ton und wieder zurück.",
  ],
  jumpDown: [
    "Ein Tonsprung nach unten",
    "Sing auf „Ma“ vom oberen zum unteren Ton und wieder zurück.",
  ],
  hold: [
    "Finde den Zielton",
    "Hör den Ton an. Sing dann ein weiches „Ma“ und halte es 2,4 Sekunden.",
  ],
  open: [
    "Vom Summen zum Vokal",
    "Summe „Mmm“ und öffne auf „Aa“. Bleib auf derselben Höhe, je 1,2 Sekunden.",
  ],
  repeat: [
    "Zweimal gleich einsetzen",
    "Sing zweimal ein lockeres „Nu“ auf derselben Höhe. Halte jede Silbe 1,2 Sekunden.",
  ],
  steady: [
    "Einen Ton halten",
    "Sing ein ruhiges „Mu“ für 2,4 Sekunden. Bleib bis zum Ende auf derselben Höhe.",
  ],
  up: [
    "Ein kleiner Schritt nach oben",
    "Sing zweimal „Ma“. Der zweite Ton liegt etwas höher.",
  ],
  down: [
    "Ein kleiner Schritt nach unten",
    "Sing zweimal „Ma“. Der zweite Ton liegt etwas tiefer.",
  ],
  rise: [
    "Drei Stufen aufwärts",
    "Sing „Na“ in drei kleinen Schritten nach oben.",
  ],
  fall: [
    "Drei Stufen abwärts",
    "Sing „Na“ in drei kleinen Schritten nach unten.",
  ],
  arch: [
    "Hinauf und zurück",
    "Sing den mittleren Ton höher. Kehre auf „Nu“ zum ersten Ton zurück.",
  ],
  valley: [
    "Hinunter und zurück",
    "Sing den mittleren Ton tiefer. Kehre auf „Nu“ zum ersten Ton zurück.",
  ],
  repeatUp: [
    "Erst halten, dann höher",
    "Sing zwei gleich hohe „Ma“. Geh erst beim dritten nach oben.",
  ],
  repeatDown: [
    "Erst halten, dann tiefer",
    "Sing zwei gleich hohe „Ma“. Geh erst beim dritten nach unten.",
  ],
  pulse: ["Im Puls bleiben", "Sing drei gleich hohe „Ma“ im Takt der Balken."],
  la: [
    "Erst die Melodie",
    "Sing die Liedzeile auf „La“. Halte das letzte „La“ doppelt so lange wie die anderen.",
  ],
  text: [
    "Hell wird der Tag",
    "Jetzt dieselbe Melodie mit Text. Sing jedes Wort 1,2 Sekunden und das letzte 2,4 Sekunden.",
  ],
} as const;
export type ExerciseId = keyof typeof catalogue;
export type Exercise = Task & { id: ExerciseId; phase: number; prompt: string };
export function exercise(
  id: ExerciseId,
  start: number,
  notes: number[],
  row: number,
): Exercise {
  const [title, instruction] = catalogue[id];
  const song = id === "la" || id === "text";
  let cues: SongCue[],
    prompt: string = instruction;
  if (song)
    cues = line(notes, row).map((c) =>
      id === "la" ? { ...c, label: "La" } : c,
    );
  else if (id in patterns) {
    const label =
      id === "valley" || id === "arch"
        ? "Nu"
        : id === "rise" || id === "fall"
          ? "Na"
          : "Ma";
    cues = phrase(notes, id as Pattern, label, row);
    prompt += " Pro Silbe 1,2 Sekunden.";
  } else {
    const labels =
      id === "open"
        ? ["Mmm", "Aa"]
        : id === "repeat"
          ? ["Nu", "Nu"]
          : id === "pulse"
            ? ["Ma", "Ma", "Ma"]
            : [id === "steady" ? "Mu" : "Ma"];
    cues = labels.map((label, j) => ({
      label,
      start: j * beat,
      duration: labels.length === 1 ? 2 * beat : beat,
      note: start,
      row,
    }));
  }
  return {
    id,
    title,
    prompt,
    cues,
    song,
    blind: false,
    phase: id === "la" ? 2 : id === "text" ? 3 : 1,
  };
}
