// Frozen Phase 3B.1 reference for regression measurements.
import { PitchDetector } from "pitchy";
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
