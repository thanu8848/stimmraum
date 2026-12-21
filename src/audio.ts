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

  async play(note: number) {
    const ctx = await this.ready();
    const tone = ctx.createOscillator(),
      gain = ctx.createGain(),
      t = ctx.currentTime;
    tone.frequency.value = hz(note);
    gain.gain
      .setValueAtTime(0, t)
      .linearRampToValueAtTime(0.14, t + 0.04)
      .setValueAtTime(0.14, t + 1.1)
      .linearRampToValueAtTime(0, t + 1.4);
    tone.connect(gain).connect(ctx.destination);
    this.mutedUntil = t + 1.8;
    tone.start(t);
    tone.stop(t + 1.4);
    await new Promise((resolve) => window.setTimeout(resolve, 1800));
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
    void this.context?.close();
    this.context = undefined;
  }
}
