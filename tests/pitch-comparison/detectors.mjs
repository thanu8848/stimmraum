import { PitchDetector } from "pitchy";
import { createTracker } from "./baseline.ts";
import { createAnalyzer } from "../../src/pitchTracker.ts";
import { hz } from "../../src/pitch.ts";

export function audible(samples) {
  let sum = 0,
    clipped = 0;
  for (let i = 1024; i < 2048; i++) {
    const x = samples[i];
    sum += x * x;
    if (Math.abs(x) >= 0.999) clipped++;
  }
  return sum / 1024 >= 0.006 ** 2 && clipped <= 51;
}

// YIN difference function and cumulative mean normalization on a trailing
// 32 ms window. Compare the newest half against progressively older samples.
function yin() {
  const x = new Float64Array(512),
    d = new Float64Array(249);
  return (samples) => {
    if (!audible(samples)) return [0, 0];
    for (let i = 0; i < 512; i++) {
      const j = 512 + i * 3;
      x[i] = (samples[j] + samples[j + 1] + samples[j + 2]) / 3;
    }
    let sum = 0,
      best = 15;
    for (let tau = 1; tau <= 248; tau++) {
      let delta = 0;
      for (let j = 256; j < 512; j++) delta += (x[j] - x[j - tau]) ** 2;
      sum += delta;
      d[tau] = sum ? (delta * tau) / sum : 1;
      if (tau > 15 && d[tau - 1] <= d[tau] && d[tau - 1] < 0.1) {
        best = tau - 1;
        break;
      }
      if (tau >= 15 && tau < 248 && d[tau] < d[best]) best = tau;
    }
    const a = d[best - 1],
      b = d[best],
      c = d[best + 1];
    const shift = (a - c) / (2 * (a - 2 * b + c)) || 0;
    return [16000 / (best + Math.max(-0.5, Math.min(0.5, shift))), 1 - b];
  };
}
function mpm(fast) {
  const short = PitchDetector.forFloat32Array(1024),
    long = PitchDetector.forFloat32Array(2048);
  short.clarityThreshold = long.clarityThreshold = 0.97;
  let last;
  return (samples) => {
    const prev = last;
    last = undefined;
    if (!audible(samples)) return [0, 0];
    const [f, c] = short.findPitch(samples.subarray(1024), 48000);
    if (!fast) return [f, c];
    if (!(c >= 0.85 && f >= 65 && f <= 1100)) return [0, 0];
    const [g, k] = long.findPitch(samples, 48000);
    const gap = Math.abs(12 * Math.log2(f / g));
    if (k >= 0.88 && gap > 10) return [0, 0];
    if (fast === "noPrior") return [f, 1];
    last = f;
    // Keep the existing confirmation except when the short and long
    // estimates already agree within 35 cents on this same frame.
    if (prev && Math.abs(12 * Math.log2(f / prev)) <= 1.5) return [f, 1];
    return gap <= 0.35 ? [f, Math.min(c, k)] : [0, 0];
  };
}
function optimized(veto) {
  const analyze = createAnalyzer(2048, 48000, veto);
  return (samples) => {
    const { note } = analyze(samples);
    return note === undefined ? [0, 0] : [hz(note), 1];
  };
}
export const detectors = {
  YinRelease: () => optimized(false),
  Hybrid: () => optimized(true),
  Stimmraum: () => {
    const fn = createTracker(2048, 48000);
    return (samples) => {
      const n = fn(samples);
      return n === undefined ? [0, 0] : [hz(n), 1];
    };
  },
  Pitchy: () => mpm(false),
  NoPrior: () => mpm("noPrior"),
  Consensus: () => mpm(true),
  YIN: yin,
};
