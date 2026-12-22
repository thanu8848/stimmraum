import { createAnalyzer } from "./pitchTracker.ts";

export const hz = (note: number) => 440 * 2 ** ((note - 69) / 12);
export function nameOf(note: number) {
  const n = Math.round(note);
  return (
    ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "H"][n % 12] +
    (Math.floor(n / 12) - 1)
  );
}
export const tolerance = 0.35;
export function direction(delta: number) {
  if (Math.abs(delta) <= tolerance + 1e-8) return "Getroffen!";
  return delta > 0 ? "Zu hoch · tiefer singen" : "Zu tief · höher singen";
}

export function createTracker(size: number, rate: number) {
  const analyze = createAnalyzer(size, rate);
  return (samples: Float32Array | null) => analyze(samples).note;
}

export function cents(note: number, target: number) {
  const value = Math.round((note - target) * 100);
  return (value > 0 ? "+" : "") + value + " Cent";
}

// A median between two distinct notes is not evidence that the singer held it.
export function supported(notes: number[], center: number) {
  return (
    notes.filter((n) => Math.abs(n - center) <= tolerance + 1e-8).length >=
    0.6 * notes.length
  );
}
