import { hz } from "./pitch";
import { pianoLead, songPulse, type SongCue } from "./song";

// A struck, decaying sound with slightly stretched partials.
export function pianoKey(
  ctx: AudioContext,
  at: number,
  note: number,
  length: number,
  level: number,
) {
  const f = hz(note);
  for (const [i, power] of [1, 0.47, 0.23, 0.1, 0.06, 0.025].entries()) {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      k = i + 1;
    osc.frequency.value = f * k * Math.sqrt(1 + 0.00012 * (k * k - 1));
    gain.gain
      .setValueAtTime(0, at)
      .linearRampToValueAtTime(level * power, at + 0.008)
      .exponentialRampToValueAtTime(0.00005, at + length / (1 + 0.24 * i));
    osc.connect(gain).connect(ctx.destination);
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
      pianoKey(ctx, base, cues[0].note, pulse / 1000 - 0.05, 0.22);
    for (let i = 3; i > 0; i--)
      if (clicksOnly) click(ctx, entry - (i * pulse) / 1000);
      else pianoKey(ctx, entry - (i * pulse) / 1000, 79, 0.115, 0.09);
  }
  if (preview || guide || example)
    for (const c of cues) {
      pianoKey(
        ctx,
        (example ? base : entry) + c.start / 1000,
        c.note,
        preview || example ? c.duration / 1000 : 0.24,
        preview || example ? 0.2 : 0.12,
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
