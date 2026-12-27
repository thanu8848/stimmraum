/// <reference types="vite/client" />
import { instrumentTone, pianoTrack } from "./piano";
import type { SongCue } from "./song";
import type { Cue } from "./timeline";
import { createSpeechReader, type SpeechSample } from "./speech";
import { createAnalyzer } from "./pitchTracker";
import { level } from "./micAnalysis";
import {
  standard,
  quietMs,
  roomLevel,
  type InputFrame,
  type Sensitivity,
} from "./inputLevel";

// Deliberately page-local. A different microphone must not inherit a headset's level.
let selectedInput = "";
const levels = new Map<string, Sensitivity>();
export function inputChoice() {
  return selectedInput;
}
export function chooseInput(id: string) {
  selectedInput = id;
}
export function resetInput() {
  levels.clear();
  selectedInput = "";
}

// Safari exposes this optional hint for routing Web Audio on mobile.
export function outputMode(type: "playback" | "play-and-record" | "auto") {
  const session = (navigator as Navigator & { audioSession?: { type: string } })
    .audioSession;
  try {
    if (session && session.type !== type) session.type = type;
  } catch {
    /* Older browsers use their default audio routing. */
  }
}

export class Studio {
  private inputKey = "";
  get microphoneKey() {
    return this.inputKey;
  }
  inputLabel = "";
  frame: InputFrame | undefined;
  quiet: number[] = [];
  speechFrames: SpeechSample[] = [];
  measuringRoom = false;
  sensitivity = standard;
  applySensitivity(setting: Sensitivity) {
    if (this.inputKey) levels.set(this.inputKey, setting);
    this.sensitivity = setting;
    return !!this.inputKey;
  }
  private context?: AudioContext;
  private stream?: MediaStream;
  private input?: MediaStreamAudioSourceNode;
  private capture?: AudioWorkletNode;
  private take?: Promise<AudioBuffer | undefined>;
  private cancelTake?: () => void;

  private async prepareTake(ctx: AudioContext) {
    if (!this.input || !ctx.audioWorklet) return;
    await ctx.audioWorklet.addModule(
      import.meta.env.BASE_URL + "voice-capture.js",
    );
    if (ctx !== this.context || !this.input) return;
    const node = new AudioWorkletNode(ctx, "voice-capture", {
      channelCount: 1,
      channelCountMode: "explicit",
      outputChannelCount: [1],
    });
    this.capture = node;
    this.take = new Promise<AudioBuffer | undefined>((resolve) => {
      this.cancelTake = () => resolve(undefined);
      node.onprocessorerror = this.cancelTake;
      node.port.onmessage = ({ data }: { data: Float32Array }) => {
        const buffer = ctx.createBuffer(1, data.length, ctx.sampleRate);
        buffer.getChannelData(0).set(data);
        resolve(buffer);
      };
    });
    this.input.connect(node);
    node.connect(ctx.destination);
  }

  async finishTake() {
    if (!this.take) return;
    // Allow the last render block to reach the main thread.
    const timeout = window.setTimeout(() => this.cancelTake?.(), 600);
    const result = await this.take;
    window.clearTimeout(timeout);
    return result;
  }
  private timer?: number;
  private mutedUntil = 0;
  private request = 0;

  private async ready() {
    const ctx = (this.context ??= new AudioContext());
    let timeout: number | undefined;
    try {
      await Promise.race([
        ctx.resume(),
        new Promise<never>((_, reject) => {
          timeout = window.setTimeout(
            () => reject(new Error("Audio timeout")),
            3500,
          );
        }),
      ]);
      if (ctx !== this.context || ctx.state !== "running")
        throw new Error("Audio interrupted");
    } finally {
      window.clearTimeout(timeout);
    }
    return ctx;
  }

  play(note: number) {
    return this.playSequence([{ note, start: 0, duration: 1400, label: "" }]);
  }

  async playSequence(cues: Cue[], onStart?: (at: number) => void) {
    if (!this.stream) outputMode("playback");
    const ctx = await this.ready();
    const base = ctx.currentTime + 0.06;
    let end = 0;
    for (const cue of cues) {
      if (cue.note === undefined) continue;
      const t = base + cue.start / 1000;
      instrumentTone(ctx, t, cue.note, cue.duration / 1000, 0.22);
      end = Math.max(end, cue.start + cue.duration);
    }
    this.mutedUntil = base + (end + 400) / 1000;
    onStart?.(performance.now());
    await new Promise((resolve) => window.setTimeout(resolve, end + 400));
    if (
      ctx === this.context &&
      (ctx.state !== "running" || ctx.currentTime < base + end / 1000)
    )
      throw new Error("Playback interrupted");
    if (ctx === this.context && !this.stream) outputMode("auto");
  }

  async song(
    cues: SongCue[],
    preview: boolean,
    guide: boolean,
    echo = false,
    record = false,
  ) {
    if (!this.stream) outputMode("playback");
    const ctx = await this.ready();
    if (ctx !== this.context) return;
    if (record && !preview) {
      try {
        await this.prepareTake(ctx);
      } catch {
        this.cancelTake?.();
      }
      if (ctx !== this.context) return;
    }
    return pianoTrack(ctx, cues, preview, guide, echo, (entry) => {
      const last = cues[cues.length - 1];
      this.capture?.port.postMessage({
        entry,
        seconds: (last.start + last.duration) / 1000,
      });
    });
  }

  practice(cues: SongCue[], stage: number) {
    const ctx = this.context;
    if (!ctx || ctx.state !== "running") return;
    return pianoTrack(
      ctx,
      cues,
      false,
      false,
      stage <= 1,
      undefined,
      stage === 3,
    );
  }

  async checkClock(ms: number, record: boolean) {
    const ctx = this.context;
    if (!ctx) return;
    if (record) {
      try {
        await this.prepareTake(ctx);
      } catch {
        this.cancelTake?.();
      }
    }
    if (ctx !== this.context) return;
    const entry = ctx.currentTime + 2;
    if (record) this.capture?.port.postMessage({ entry, seconds: ms / 1000 });
    return () => Math.round((ctx.currentTime - entry) * 1000);
  }

  async start(
    update: (note?: number, preview?: number, samples?: Float32Array) => void,
    ended: () => void,
    mode: "sing" | "speech" | "check" = "sing",
  ) {
    const id = ++this.request;
    this.measuringRoom = mode !== "sing";
    this.quiet = [];
    this.inputLabel = "";
    this.frame = undefined;
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("insecure");
    outputMode("play-and-record");
    const ctx = await this.ready();
    if (id !== this.request) return false;
    const requested = selectedInput;
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        ...(requested ? { deviceId: { exact: requested } } : {}),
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
    const size = Math.max(
      2048,
      2 ** Math.ceil(Math.log2(ctx.sampleRate * 0.034)),
    );
    const readSpeech =
      mode === "speech" ? createSpeechReader(size, ctx.sampleRate) : undefined;
    analyser.fftSize = readSpeech ? Math.min(32768, size * 4) : size;
    const input = ctx.createMediaStreamSource(stream);
    this.input = input;
    input.connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    const latest = samples.subarray(-size);
    const track = readSpeech
      ? undefined
      : createAnalyzer(size, ctx.sampleRate, true, mode !== "sing");
    const mic = stream.getAudioTracks()[0];
    this.inputLabel = mic.label || "Standardmikrofon";
    const idFromBrowser = mic.getSettings?.().deviceId;
    this.inputKey =
      idFromBrowser && idFromBrowser !== "default"
        ? idFromBrowser
        : mic.label || requested;
    this.sensitivity =
      mode === "sing" ? (levels.get(this.inputKey) ?? standard) : standard;
    this.frame = undefined;
    mic.onended = () => {
      if (id === this.request) ended();
    };
    const readyAt = performance.now();
    this.timer = window.setInterval(() => {
      this.speechFrames = [];
      if (
        ctx.currentTime < this.mutedUntil ||
        ctx.state !== "running" ||
        mic.muted
      ) {
        this.frame = undefined;
        track?.(null);
        update();
        return;
      }
      analyser.getFloatTimeDomainData(samples);
      const raw = level(latest);
      if (this.measuringRoom) {
        const elapsed = performance.now() - readyAt;
        if (elapsed < quietMs) {
          if (elapsed >= 200) this.quiet.push(raw.rms);
          this.frame = { ...raw, voiced: false };
          update();
          return;
        }
        this.measuringRoom = false;
        this.sensitivity = { floor: roomLevel(this.quiet), gain: 1 };
      }
      if (readSpeech) {
        this.speechFrames = readSpeech(
          samples,
          ctx.currentTime * 1000,
          this.sensitivity,
        );
        const note = this.speechFrames.find((s) => s.note !== undefined)?.note;
        this.frame = { ...raw, voiced: note !== undefined };
        update(note);
        return;
      }
      const { note, preview } = track!(samples, this.sensitivity);
      this.frame = { ...raw, voiced: note !== undefined };
      update(note, preview, samples);
    }, 40);
    return true;
  }
  stop() {
    this.speechFrames = [];
    this.frame = undefined;
    ++this.request;
    window.clearInterval(this.timer);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = undefined;
    this.cancelTake?.();
    this.capture?.port.close();
    this.capture?.disconnect();
    this.capture = undefined;
    this.cancelTake = undefined;
    this.take = undefined;
    this.input = undefined;
    this.mutedUntil = 0;
    if (this.context) outputMode("auto");
    void this.context?.close();
    this.context = undefined;
  }
}
