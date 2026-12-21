import { pianoTrack } from "./piano";
import type { SongCue } from "./song";
import type { Cue } from "./timeline";
import { createTracker, hz } from "./pitch.ts";

export class Studio {
  private context?: AudioContext;
  private stream?: MediaStream;
  private timer?: number;
  private mutedUntil = 0;
  private request = 0;

  private async ready() {
    const ctx = (this.context ??= new AudioContext());
    await ctx.resume();
    return ctx;
  }

  play(note: number) {
    return this.playSequence([{ note, start: 0, duration: 1400, label: "" }]);
  }

  async playSequence(cues: Cue[], onStart?: (at: number) => void) {
    const ctx = await this.ready();
    const base = ctx.currentTime;
    let end = 0;
    for (const cue of cues) {
      if (cue.note === undefined) continue;
      const t = base + cue.start / 1000;
      const stop = t + cue.duration / 1000;
      const tone = ctx.createOscillator(),
        gain = ctx.createGain();
      tone.frequency.value = hz(cue.note);
      gain.gain
        .setValueAtTime(0, t)
        .linearRampToValueAtTime(0.14, t + 0.04)
        .setValueAtTime(0.14, stop - (cues.length === 1 ? 0.3 : 0.12))
        .linearRampToValueAtTime(0, stop);
      tone.connect(gain).connect(ctx.destination);
      tone.start(t);
      tone.stop(stop);
      end = Math.max(end, cue.start + cue.duration);
    }
    this.mutedUntil = base + (end + 400) / 1000;
    onStart?.(performance.now());
    await new Promise((resolve) => window.setTimeout(resolve, end + 400));
  }

  async song(cues: SongCue[], preview: boolean, guide: boolean, echo = false) {
    const ctx = await this.ready();
    if (ctx !== this.context) return;
    return pianoTrack(ctx, cues, preview, guide, echo);
  }

  async start(update: (note?: number) => void, ended: () => void) {
    const id = ++this.request;
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("insecure");
    const ctx = await this.ready();
    if (id !== this.request) return false;
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });
    if (id !== this.request) {
      stream.getTracks().forEach((t) => t.stop());
      return false;
    }
    this.stream = stream;
    const analyser = ctx.createAnalyser();
    analyser.fftSize = ctx.sampleRate > 60000 ? 4096 : 2048;
    const input = ctx.createMediaStreamSource(stream);
    input.connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    const track = createTracker(samples.length, ctx.sampleRate);
    const mic = stream.getAudioTracks()[0];
    mic.onended = () => {
      if (id === this.request) ended();
    };
    this.timer = window.setInterval(() => {
      if (
        ctx.currentTime < this.mutedUntil ||
        ctx.state !== "running" ||
        mic.muted
      ) {
        track(null);
        update();
        return;
      }
      analyser.getFloatTimeDomainData(samples);
      update(track(samples));
    }, 40);
    return true;
  }
  stop() {
    ++this.request;
    window.clearInterval(this.timer);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = undefined;
    this.mutedUntil = 0;
    void this.context?.close();
    this.context = undefined;
  }
}
