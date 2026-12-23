import { hz } from "./pitch";
import { pianoLead, songPulse, type SongCue } from "./song";

import { instrument } from "./instrument";

// Separate the attack, resonant body and short release. The fundamental
// should remain audible until the end of the displayed bar.
export function instrumentTone(
  ctx: BaseAudioContext,
  at: number,
  note: number,
  length: number,
  level: number,
) {
  const f = hz(note);
  const guitar = instrument() === "Gitarre";
  const partials = guitar
    ? [1, 0.8, 0.5, 0.12, 0.06, 0.31, 0.38, 0.21, 0.07, 0.02, 0.12, 0.09]
    : [1, 0.61, 0.38, 0.23, 0.15, 0.12, 0.07, 0.045, 0.03];
  const attack = Math.min(guitar ? 0.003 : 0.007, length * 0.12);
  const release = Math.min(0.09, length * 0.2);
  const body = Math.min(0.12, length * 0.32);
  const gain = level * (guitar ? 1.24 : 1.32);
  for (const [i, weight] of partials.entries()) {
    const k = i + 1;
    const frequency =
      f * k * Math.sqrt(1 + (guitar ? 0.000024 : 0.000115) * (k * k - 1));
    if (frequency >= Math.min(11500, ctx.sampleRate * 0.45)) break;
    const osc = ctx.createOscillator(),
      env = ctx.createGain();
    if (guitar) {
      // The pluck starts slightly sharp and settles immediately.
      osc.frequency
        .setValueAtTime(frequency * 1.006, at)
        .exponentialRampToValueAtTime(
          frequency,
          at + Math.min(0.038, length * 0.4),
        );
    } else osc.frequency.value = frequency;
    // A soft unison string adds motion to sustained piano notes.
    const doubled = !guitar && i < 4 && note >= 45;
    const peak = gain * weight * (doubled ? 0.78 : 1);
    const held =
      peak * (guitar ? 0.68 : 0.81) * Math.exp(-i * (guitar ? 0.55 : 0.12));
    const tail =
      held *
      Math.exp(-Math.min(length, 2.4) * ((guitar ? 0.41 : 0.2) + 0.13 * i));
    env.gain
      .setValueAtTime(0, at)
      .linearRampToValueAtTime(peak, at + attack)
      .exponentialRampToValueAtTime(held, at + body)
      .exponentialRampToValueAtTime(tail, at + length - release)
      .linearRampToValueAtTime(0, at + length);
    osc.connect(env).connect(ctx.destination);
    if (doubled) {
      const second = ctx.createOscillator(),
        unison = ctx.createGain();
      second.frequency.value = frequency + 0.32 * k;
      unison.gain.value = 0.26;
      second.connect(unison).connect(env);
      second.start(at);
      second.stop(at + length);
    }
    osc.start(at);
    osc.stop(at + length);
  }
}
export function pianoTrack(
  ctx: AudioContext,
  cues: SongCue[],
  preview: boolean,
  guide: boolean,
  echo = false,
  onEntry?: (entry: number) => void,
  clicksOnly = false,
) {
  const base = ctx.currentTime + 0.06;
  const pulse = songPulse(cues);
  const example = echo && !preview;
  const entry =
    base +
    (preview
      ? 0
      : (example ? pianoLead(cues) : (clicksOnly ? 3 : 4) * pulse) / 1000);
  onEntry?.(entry);
  if (!preview) {
    if (!example && !clicksOnly)
      instrumentTone(ctx, base, cues[0].note, pulse / 1000 - 0.05, 0.22);
    for (let i = 3; i > 0; i--) click(ctx, entry - (i * pulse) / 1000);
  }
  if (preview || guide || example)
    for (const c of cues) {
      instrumentTone(
        ctx,
        (example ? base : entry) + c.start / 1000,
        c.note,
        preview || example
          ? c.duration / 1000
          : Math.min(0.24, c.duration / 5000),
        preview || example ? 0.22 : 0.12,
      );
    }
  return () => Math.round((ctx.currentTime - entry) * 1000);
}

// A short noise burst gives time without suggesting a pitch.
function click(ctx: AudioContext, at: number) {
  const sound = ctx.createBuffer(
    1,
    Math.ceil(ctx.sampleRate * 0.035),
    ctx.sampleRate,
  );
  const wave = sound.getChannelData(0);
  for (let i = 0; i < wave.length; i++)
    wave[i] = (Math.random() - 0.5) * 0.24 * Math.exp((-5 * i) / wave.length);
  const source = ctx.createBufferSource();
  source.buffer = sound;
  source.connect(ctx.destination);
  source.start(at);
}
