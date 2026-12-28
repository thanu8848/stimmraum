import { voicePlacement } from "./voiceRange.ts";
import { practiceRange, type Profile } from "./rangeAnalysis.ts";
import { tolerance } from "./pitch.ts";
import type { Sample } from "./analysis.ts";

// Original lyrics and melody. Each word has one syllable.
// Last syllable lasts two beats, then one beat for breathing.
export const lines = [
  ["Hell", "wird", "der", "Tag"],
  ["Licht", "fällt", "ins", "Tal"],
  ["Ich", "hol", "tief", "Luft"],
  ["und", "sing", "mich", "frei"],
];
const offsets = [0, 2, 2, 4, 4, 2, 2, 0, 0, 2, 4, 2, 2, 4, 2, 0];
export const beat = 1200;
export const countInterval = beat;
export const lead = beat + countInterval * 3;
export function melody(base: number, line?: number) {
  return offsets.flatMap((step, i) => {
    const row = Math.floor(i / 4);
    if (line !== undefined && line !== row) return [];
    return [
      {
        start: ((line === undefined ? row * 6 : 0) + (i % 4)) * beat,
        duration: (i % 4 === 3 ? 2 : 1) * beat,
        label: lines[row][i % 4],
        note: base + step,
        row,
      },
    ];
  });
}
export type SongCue = ReturnType<typeof melody>[number] & { pulse?: number };
export function songPulse(cues: SongCue[]) {
  return cues[0]?.pulse ?? countInterval;
}

export function fitSong(
  profile: Profile,
  fallback: number,
  score: SongCue[] = melody(0),
) {
  const start = profile.start ?? fallback;
  const {
    notes: safe,
    source,
    blocked,
  } = practiceRange(profile.history, start);
  const { anchor, source: personalSource } = voicePlacement(
    profile,
    start,
    safe,
  );
  const minKey = 36 - Math.min(...score.map((c) => c.note)),
    maxKey = 84 - Math.max(...score.map((c) => c.note));
  let base = minKey,
    best = Infinity;
  for (let candidate = minKey; candidate <= maxKey; candidate++) {
    const cost = score.reduce((sum, c) => {
      const pitch = c.note + candidate;
      const distance = safe.length
        ? Math.min(...safe.map((n) => Math.abs(n - pitch)))
        : 0;
      return (
        sum +
        (c.duration / beat) *
          (distance ** 2 * 100 +
            (pitch - anchor) ** 2 +
            (blocked.has(pitch) ? 1e10 : 0))
      );
    }, 0);
    if (cost < best) {
      best = cost;
      base = candidate;
    }
  }
  return {
    base,
    minKey,
    maxKey,
    safe,
    blocked,
    source: personalSource
      ? personalSource
      : safe.length
        ? source
        : profile.start
          ? "Persönlicher Startton"
          : "Übungston",
  };
}

// Only shorten the scoring window for the short syllables in the songbook.
// Leave room for the guide tone to decay, even on a sixteenth note.
export function scoringWindow(c: SongCue) {
  const attack = Math.min(400, c.duration * 0.4);
  const release = Math.min(100, c.duration * 0.1);
  return { from: c.start + attack, to: c.start + c.duration - release };
}
export function songResult(cues: SongCue[], samples: Sample[]) {
  return cues.map((c) => {
    // Exclude the piano cue, attack and release. Never score silence.
    const { from, to } = scoringWindow(c);
    const middle = samples.filter((p) => p.time >= from && p.time <= to);
    let heard = 0,
      hit = 0,
      high = 0,
      low = 0;
    for (let i = 1; i < middle.length; i++) {
      const a = middle[i - 1],
        b = middle[i],
        dt = b.time - a.time;
      if (a.note === undefined || b.note === undefined || dt > 100 || dt <= 0)
        continue;
      heard += dt;
      const diff = b.note - c.note;
      if (Math.abs(diff) <= tolerance + 1e-8) hit += dt;
      else if (diff > 0) high += dt;
      else low += dt;
    }
    const verdict =
      heard < (c.duration >= 1000 ? 320 : Math.max(75, c.duration * 0.26))
        ? "Unklar"
        : heard < (to - from) * 0.5
          ? "Kurz"
          : hit >= 0.6 * heard
            ? "Getroffen"
            : high >= 0.6 * heard
              ? "Zu hoch"
              : low >= 0.6 * heard
                ? "Zu tief"
                : "Schwankend";
    return { ...c, verdict, heard: Math.round(heard) };
  });
}

export function pianoLead(cues: SongCue[]) {
  const last = cues[cues.length - 1];
  return last.start + last.duration + 3 * songPulse(cues);
}

// The common audio clock reaches zero on the singer's downbeat.
export function echoClock(time: number, cues: SongCue[]) {
  const listening = time < -3 * songPulse(cues);
  return {
    listening,
    display: listening ? Math.max(0, time + pianoLead(cues)) : time,
  };
}

export function lineAdvice(summary: ReturnType<typeof songResult>) {
  const index = summary.findIndex(
    (c) => c.verdict !== "Getroffen" && c.verdict !== "Unklar",
  );
  if (index === -1) {
    const missing = summary.find((c) => c.verdict === "Unklar");
    return missing
      ? "Bei „" +
          missing.label +
          "“ war kein klarer Ton zu hören. Sing die Zeile noch einmal in Ruhe."
      : "Alle Töne getroffen. Du kannst zur nächsten Zeile gehen oder diese wiederholen.";
  }
  const c = summary[index];
  const word = "„" + c.label + "“";
  if (c.verdict === "Kurz")
    return (
      "Halte " +
      word +
      " bis zum Ende des Balkens (" +
      (c.duration / 1000).toFixed(1).replace(".", ",") +
      " Sekunden)."
    );
  if (c.verdict === "Schwankend")
    return "Versuche, " + word + " gleichmäßig auf einer Höhe zu halten.";
  const direction = c.verdict === "Zu tief" ? "höher" : "tiefer";
  const prev = summary[index - 1];
  const hint =
    !prev || prev.verdict !== "Getroffen"
      ? ""
      : prev.note === c.note
        ? " Bleib auf derselben Höhe wie bei „" + prev.label + "“."
        : c.note > prev.note
          ? " Die Melodie steigt hier an."
          : " Die Melodie geht hier nach unten.";
  return "Sing " + word + " etwas " + direction + "." + hint;
}
