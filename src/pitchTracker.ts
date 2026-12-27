import { standard, type Sensitivity } from "./inputLevel.ts";
import { PitchDetector } from "pitchy";

// A preview is for the live cursor only. Never feed it into a score.
export type Detection = { note?: number; preview?: number };
const silence: Detection = {};
const minHz = 65,
  maxHz = 1100;
const midi = (frequency: number) => 69 + 12 * Math.log2(frequency / 440);

// Right-aligned YIN. Shorten only the comparison, not the available lag:
// even a bass fundamental at 65 Hz needs more than 15 ms of history.
function createYin(rate: number, singing: boolean) {
  const stride = Math.max(1, Math.round(rate / 16000));
  const sr = rate / stride;
  const width = Math.ceil(0.016 * sr);
  const first = Math.max(2, Math.floor(sr / maxHz)),
    last = Math.ceil(sr / minHz);
  const x = new Float64Array(2 * width);
  const begin = singing ? x.length - Math.round(sr * 0.008) : width;
  const d = new Float64Array(last + 2),
    raw = new Float64Array(last + 2);
  const span = x.length * stride;
  return (samples: Float32Array) => {
    if (samples.length < span) return;
    for (let i = 0, offset = samples.length - span; i < x.length; i++) {
      let sum = 0;
      for (let j = 0; j < stride; j++) sum += samples[offset++];
      // Suppress high partials in the pitch search. The final periodicity
      // check below still uses the original waveform. Speech has its own filter.
      const v = sum / stride;
      x[i] = singing && i > 0 ? 0.4 * v + 0.6 * x[i - 1] : v;
    }
    let cumulative = 0,
      best = first;
    for (let lag = 1; lag <= last + 1; lag++) {
      let delta = 0;
      for (let i = begin; i < x.length; i++) delta += (x[i] - x[i - lag]) ** 2;
      raw[lag] = delta;
      cumulative += delta;
      d[lag] = cumulative ? (lag * delta) / cumulative : 1;
      if (lag > first && d[lag - 1] <= d[lag] && d[lag - 1] < 0.1) {
        best = lag - 1;
        break;
      }
      if (lag >= first && lag <= last && d[lag] < d[best]) best = lag;
    }
    // Interpolate the raw difference to avoid a high-frequency bias from normalization.
    const a = raw[best - 1],
      b = raw[best],
      c = raw[best + 1];
    const offset = (a - c) / (2 * (a - 2 * b + c)) || 0;
    const f = sr / (best + Math.max(-0.5, Math.min(0.5, offset)));
    if (!(f >= minHz && f <= maxHz) || d[best] > 0.32) return;
    // Recheck the latest 4 ms against the estimated period. This lowers
    // confidence at note releases and during unvoiced consonants.
    const period = rate / f;
    let energy = 0,
      error = 0;
    for (
      let i = samples.length - Math.round(0.004 * rate);
      i < samples.length;
      i++
    ) {
      const pos = i - period,
        k = Math.floor(pos);
      const delayed = samples[k] + (pos - k) * (samples[k + 1] - samples[k]);
      energy += delayed * delayed + samples[i] * samples[i];
      error += (samples[i] - delayed) ** 2;
    }
    const confidence =
      0.6 * (1 - d[best]) + 0.4 * (1 - error / (energy + 1e-10));
    return { pitch: midi(f), confidence };
  };
}

export function createAnalyzer(
  size: number,
  rate: number,
  checkOctave = true,
  speech = false,
) {
  const yin = createYin(rate, !speech);
  const long = checkOctave ? PitchDetector.forFloat32Array(size) : undefined;
  if (long) long.clarityThreshold = 0.97;
  // Keep the last accepted pitch through brief interruptions (up to 160 ms).
  let previous: number | undefined;
  let pending: number | undefined;
  let gap = 0;
  let clipped = false;
  let normalHold = 0;
  let recentPower = 0;
  let softCandidate: number | undefined;
  return (
    samples: Float32Array | null,
    sensitivity: Sensitivity = standard,
  ): Detection => {
    const softPrevious = softCandidate;
    softCandidate = undefined;
    const candidate = pending,
      recovering = clipped;
    pending = undefined;
    if (++gap > 5 || !samples || samples.length !== size) previous = undefined;
    clipped = false;
    if (!samples || samples.length !== size) {
      normalHold = 0;
      recentPower = 0;
      return silence;
    }
    let sum = 0,
      peaks = 0;
    for (let i = size / 2; i < size; i++) {
      const v = samples[i];
      sum += v * v;
      if (Math.abs(v) >= 0.999) peaks++;
    }
    clipped = peaks > size * 0.025;
    // Discard a singing window straddling a digital dropout. Do not let
    // the old peak suppress a quieter restart or invent an intermediate note.
    if (!speech && sum > 0) {
      let zeros = 0;
      let active = recentPower > 0;
      for (const v of samples) {
        if (v !== 0) active = true;
        zeros = active && v === 0 ? zeros + 1 : 0;
        if (zeros >= rate * 0.012) {
          normalHold = 0;
          recentPower = 0;
          return silence;
        }
      }
    }
    const rawPower = sum / (size / 2);
    const power = rawPower * sensitivity.gain ** 2;
    if (speech) {
      // Spoken syllables are short. Do not apply singing's hold-off after
      // loud vowels or require an identical pitch in two consecutive buffers.
      if (
        clipped ||
        !long ||
        !(rawPower >= Math.max(0.00032, 2.4 * sensitivity.floor) ** 2)
      )
        return silence;
      const estimate = yin(samples);
      if (!estimate || estimate.confidence < 0.74) return silence;
      const [f, clarity] = long.findPitch(samples, rate);
      const n = estimate.pitch;
      if (n < 36 || n > 84) return silence;
      if (clarity >= 0.78 && Math.abs(midi(f) - n) > 1.5) return silence;
      if (
        estimate.confidence >= 0.88 ||
        (clarity >= 0.73 && Math.abs(midi(f) - n) <= 1)
      )
        return { note: n };
      return { preview: n };
    }
    // Avoid reinterpreting a normal voice's quiet reverb tail as fresh singing.
    recentPower *= 0.94;
    normalHold = power >= 0.012 ** 2 ? 10 : Math.max(0, normalHold - 1);
    if (
      clipped ||
      rawPower < (2.4 * sensitivity.floor) ** 2 ||
      !(power >= 0.0025 ** 2)
    )
      return silence;
    const soft = power < 0.006 ** 2;
    if (soft && (normalHold || !long)) return silence;
    const estimate = yin(samples);
    if (!estimate || !(estimate.confidence >= 0.82)) return silence;
    const { pitch, confidence } = estimate;
    // At 40 ms per frame the peak power halves in about 450 ms. Let it
    // decay through silence and ignore clipping, which can be a single tap.
    recentPower = Math.max(power, recentPower);
    let early = 0;
    for (let i = 0; i < size / 2; i++) early += samples[i] ** 2;
    const fading = sum < 0.3 * early || power < 0.025 * recentPower;
    const continuing =
      gap === 1 && previous !== undefined && Math.abs(previous - pitch) < 1;
    let corroborated = false;
    if (long) {
      const [frequency, clarity] = long.findPitch(samples, rate);
      const difference = Math.abs(midi(frequency) - pitch);
      corroborated = clarity >= 0.8 && difference < 0.5;
      if (soft) {
        // Below the normal gate require independent agreement and continuity.
        if (!(clarity >= 0.93 && confidence >= 0.94 && difference <= 0.5))
          return silence;
        softCandidate = pitch;
        if (softPrevious === undefined || Math.abs(softPrevious - pitch) > 1.5)
          return { preview: pitch };
      }
      if (clarity >= 0.72 && difference > 9) {
        // A moderate disagreement is useful to the cursor only. Suppress
        // the cursor too if the longer estimate is particularly clear.
        return clarity >= 0.88 ? silence : { preview: pitch };
      }
    }
    // A quieter tail or backing track must not start a new note on weak
    // evidence. Only a fresh, matching Pitchy result can support a held tone.
    const supportedHold = continuing && corroborated;
    let threshold = 0.9;
    if (soft) threshold = 0.94;
    else if (fading) threshold = supportedHold ? 0.92 : 0.98;
    else if (supportedHold) threshold = 0.85;
    else if ((gap > 1 || previous === undefined) && sum < early)
      threshold = 0.92;
    if (confidence < threshold) return { preview: pitch };
    // Only confirm a large jump if the next frame supports the same new note.
    // An isolated octave error must not suppress the return to the real note.
    if (recovering) return silence;
    if (
      previous !== undefined &&
      Math.abs(pitch - previous) >= 9 &&
      (candidate === undefined || Math.abs(candidate - pitch) > 1.5)
    ) {
      pending = pitch;
      return silence;
    }
    previous = pitch;
    gap = 0;
    return { note: pitch };
  };
}
