import { PitchDetector } from "pitchy";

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
  // Use the newest half for low latency. The longer window only vetoes octave conflicts.
  const detector = PitchDetector.forFloat32Array(size / 2);
  const long = PitchDetector.forFloat32Array(size);
  long.clarityThreshold = 0.97;
  detector.clarityThreshold = 0.97;
  let prior: number | undefined;
  return (samples: Float32Array | null) => {
    const previous = prior;
    prior = undefined;
    if (!samples) return;
    let energy = 0,
      clipped = 0;
    const tail = samples.subarray(size / 2);
    for (const x of tail) {
      energy += x * x;
      if (Math.abs(x) >= 0.999) clipped++;
    }
    if (energy / tail.length < 0.006 ** 2 || clipped > tail.length * 0.05)
      return;
    const [frequency, clarity] = detector.findPitch(tail, rate);
    if (clarity >= 0.85) {
      const [f, c] = long.findPitch(samples, rate);
      if (c >= 0.88 && Math.abs(12 * Math.log2(f / frequency)) > 10) return;
    }
    if (!(clarity >= 0.85 && frequency >= 65 && frequency <= 1100)) return;
    const pitch = 69 + 12 * Math.log2(frequency / 440);
    prior = pitch;
    if (previous === undefined || Math.abs(pitch - previous) > 1.5) return;
    return pitch;
  };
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
