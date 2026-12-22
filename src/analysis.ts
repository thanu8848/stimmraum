import { tolerance, supported } from "./pitch.ts";
export type Sample = { time: number; note?: number; preview?: number };
export type Attempt = { pitch: number; comfortable: boolean };

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

// Time is relative to the first voiced frame, in milliseconds.
function windowNotes(
  samples: Sample[],
  start: number,
  end: number,
  minDuration: number,
) {
  const notes: number[] = [];
  let duration = 0,
    previous: number | undefined;
  for (const { time, note } of samples) {
    if (time < start || time > end) continue;
    if (note === undefined) {
      previous = undefined;
      continue;
    }
    if (previous !== undefined && time - previous <= 100)
      duration += time - previous;
    previous = time;
    notes.push(note);
  }
  return duration >= minDuration ? notes.sort((a, b) => a - b) : undefined;
}

export function estimate(samples: Sample[]) {
  const notes = windowNotes(samples, 300, 2700, 1500);
  if (!notes) return;
  const q = Math.floor(notes.length / 4);
  if (notes[notes.length - 1 - q] - notes[q] > 1) return;
  const pitch = median(notes);
  return supported(notes, pitch) ? pitch : undefined;
}

export function compareParts(samples: Sample[]) {
  const first = windowNotes(samples, 300, 1200, 500);
  const last = windowNotes(samples, 1800, 2700, 500);
  if (first && last) return median(last) - median(first);
}

export function suggest(attempts: Attempt[]) {
  const notes = attempts
    .filter((a) => a.comfortable)
    .map((a) => a.pitch)
    .sort((a, b) => a - b);
  if (notes.length < 2) return [];
  let center: number;
  if (notes[notes.length - 1] - notes[0] <= 1) center = median(notes);
  else {
    const pairs = notes
      .slice(1)
      .map((n, i) => ({ gap: n - notes[i], mid: (n + notes[i]) / 2 }))
      .sort((a, b) => a.gap - b.gap);
    if (
      pairs[0].gap > 1 ||
      pairs.some(
        (p) => Math.abs(p.gap - pairs[0].gap) < 1e-8 && p.mid !== pairs[0].mid,
      )
    )
      return [];
    center = pairs[0].mid;
  }
  if (center < 36 || center > 84) return [];
  return Math.abs((center % 1) - 0.5) < 1e-8
    ? [Math.floor(center), Math.ceil(center)]
    : [Math.round(center)];
}

export type Echo = { target: number; pitch?: number };

export function alternative(previous: Echo | undefined, current: Echo) {
  if (
    !previous ||
    previous.target !== current.target ||
    previous.pitch === undefined ||
    current.pitch === undefined
  )
    return;
  const note = Math.round(current.pitch);
  if (
    note !== current.target &&
    note >= 36 &&
    note <= 84 &&
    Math.round(previous.pitch) === note
  )
    return note;
}

export function assessParts(samples: Sample[], target: number) {
  return assessSequence(samples, [target, target], 1500);
}
export function assessSequence(
  samples: Sample[],
  targets: number[],
  duration: number,
) {
  return targets.map((target, i) => {
    const offset = i * duration;
    const notes = windowNotes(
      samples,
      offset + 300,
      offset + duration - 300,
      500,
    );
    if (!notes) return;
    const pitch = median(notes);
    const share =
      notes.filter((n) => Math.abs(n - target) <= tolerance + 1e-8).length /
      notes.length;
    const verdict =
      share >= 0.6
        ? "Getroffen"
        : notes.filter((n) => n > target + tolerance + 1e-8).length /
              notes.length >=
            0.6
          ? "Zu hoch"
          : notes.filter((n) => n < target - tolerance - 1e-8).length /
                notes.length >=
              0.6
            ? "Zu tief"
            : "Schwankend";
    return { pitch, verdict };
  });
}
export type Parts = ReturnType<typeof assessParts>;
export function focus(parts: Parts) {
  const valid = parts.filter((p) => p !== undefined);
  if (valid.length < 4)
    return "Noch offen – sing beide Übungen vollständig vor.";
  const hits = valid.filter((p) => p.verdict === "Getroffen").length;
  if (hits === 4)
    return "Tonwechsel üben – du hast alle vier Abschnitte getroffen.";
  if (
    valid[0].verdict === "Getroffen" &&
    valid[2].verdict === "Getroffen" &&
    hits === 2
  )
    return "Ton halten – beide ersten Teile saßen. Halte die Höhe beim Wechsel.";
  if (valid.some((p) => p.verdict === "Schwankend"))
    return "Ton stabilisieren – halte ein ruhiges „Ma“ im Balken.";
  return "Ton treffen – höre den Zielton erneut und sing ein einzelnes „Ma“ nach.";
}
