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
  const detector = PitchDetector.forFloat32Array(size);
  let recent: number[] = [];
  return (samples: Float32Array | null) => {
    if (samples) {
      let energy = 0;
      for (const x of samples) energy += x * x;
      if (energy / size >= 0.006 ** 2) {
        const [frequency, clarity] = detector.findPitch(samples, rate);
        if (clarity >= 0.9 && frequency >= 65 && frequency <= 1100) {
          recent.push(69 + 12 * Math.log2(frequency / 440));
          recent = recent.slice(-3);
          if (recent.length < 3) return;
          const sorted = [...recent].sort((a, b) => a - b);
          if (Math.min(sorted[1] - sorted[0], sorted[2] - sorted[1]) < 0.7)
            return sorted[1];
          return;
        }
      }
    }
    recent = [];
  };
}
