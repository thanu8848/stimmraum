import type { Sample } from "./analysis.ts";
import type { Sensitivity } from "./inputLevel.ts";
import { createAnalyzer } from "./pitchTracker.ts";

export type SpeechSample = Sample & { rms?: number };

export const speechMs = 8000;
export const extraMs = 4000;
export const minimumMs = 1500;
export const minimumSections = 3;
const step = 10;

// Read overlapping windows from one analyser snapshot. The audio clock advances
// independently of the UI timer. Skip any audio that has fallen out of the ring.
export function createSpeechReader(size: number, rate: number) {
  const track = createAnalyzer(size, rate, true, true);
  const filtered = new Float32Array(size);
  const alpha = 1 - Math.exp((-2 * Math.PI * 1150) / rate);
  let next: number | undefined;
  return (ring: Float32Array, now: number, sensitivity: Sensitivity) => {
    const frames: SpeechSample[] = [];
    const earliest = now - ((ring.length - size) * 1000) / rate;
    next ??= Math.floor(now);
    if (next < earliest) {
      // Explicitly break a run if the UI was delayed past the buffered audio.
      frames.push({ time: next });
      next += Math.ceil((earliest - next) / step) * step;
    }
    while (next <= now) {
      const end = ring.length - Math.round(((now - next) * rate) / 1000);
      const frame = ring.subarray(end - size, end);
      // Attenuate high-frequency consonants before looking for periodicity.
      // Keep the raw meter, clipping guard and microphone calibration intact.
      let a = 0,
        b = 0,
        peaks = 0;
      for (let i = 0; i < size; i++) {
        if (Math.abs(frame[i]) >= 0.999) peaks++;
        a += alpha * (frame[i] - a);
        b += alpha * (a - b);
        filtered[i] = b;
      }
      const note =
        peaks > size * 0.025 ? undefined : track(filtered, sensitivity).note;
      // Show the actual input even when a consonant has no measurable pitch.
      let power = 0;
      const hop = Math.round((rate * step) / 1000);
      for (let i = size - hop; i < size; i++) power += frame[i] * frame[i];
      frames.push({ time: next, note, rms: Math.sqrt(power / hop) });
      next += step;
    }
    return frames;
  };
}

function sameSyllable(a: Sample, b: Sample) {
  return (
    b.time > a.time &&
    b.time - a.time <= 50 &&
    a.note !== undefined &&
    b.note !== undefined &&
    a.note >= 36 &&
    a.note <= 84 &&
    b.note >= 36 &&
    b.note <= 84 &&
    Math.abs(b.note - a.note) <= 4
  );
}

// Require at least 30 ms of mutually supporting measurements per run.
// Never fill gaps or convert an increased sample count into longer speech.
export function speechEvidence(trace: Sample[]) {
  const runs: Sample[][] = [];
  const sections = new Map<number, number>();
  let ms = 0;
  for (let i = 0; i < trace.length; ) {
    const start = i++;
    while (i < trace.length && sameSyllable(trace[i - 1], trace[i])) i++;
    if (i - start < 2) continue;
    const from = trace[start].time - trace[0].time;
    const span =
      trace[i - 1].time -
      trace[start].time +
      Math.min(40, trace[start + 1].time - trace[start].time);
    if (span < 30) continue;
    runs.push(trace.slice(start, i));
    ms += span;
    // Split a run at second boundaries. A single clear fragment in an
    // otherwise empty reading should not define the entire speaking range.
    for (let t = from; t < from + span; ) {
      const bin = Math.floor(t / 1000);
      const end = Math.min(from + span, (bin + 1) * 1000);
      sections.set(bin, (sections.get(bin) ?? 0) + end - t);
      t = end;
    }
  }
  const covered = [...sections.values()].filter((n) => n >= 120).length;
  return {
    runs,
    ms,
    covered,
    enough: ms >= minimumMs && covered >= minimumSections,
  };
}

// Wait for a short voiced run before starting the timer. Keep its onset.
export class Reading {
  private onset: number | undefined;
  private pending: SpeechSample[] = [];
  trace: SpeechSample[] = [];
  duration = speechMs;

  append(frames: SpeechSample[]) {
    for (const frame of frames) {
      if (this.onset === undefined) {
        const last = this.pending.at(-1);
        if (last && !sameSyllable(last, frame)) this.pending = [];
        if (frame.note === undefined) continue;
        this.pending.push(frame);
        if (this.pending.length < 3) continue;
        const start = this.pending[0].time;
        this.onset = start;
        this.trace = this.pending.map((s) => ({ ...s, time: s.time - start }));
        continue;
      }
      const time = frame.time - this.onset;
      if (time >= this.duration) {
        if (this.duration === speechMs && !speechEvidence(this.trace).enough)
          this.duration += extraMs;
        if (time >= this.duration) return true;
      }
      this.trace.push({ ...frame, time });
    }
    return false;
  }
}
