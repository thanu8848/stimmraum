/// <reference types="vite/client" />
import { pianoTrack } from "./piano";
import { createAnalyzer } from "./pitchTracker";
import { hz } from "./pitch.ts";
export class Studio {
    context;
    stream;
    input;
    capture;
    take;
    cancelTake;
    async prepareTake(ctx) {
        if (!this.input || !ctx.audioWorklet)
            return;
        await ctx.audioWorklet.addModule(import.meta.env.BASE_URL + "voice-capture.js");
        if (ctx !== this.context || !this.input)
            return;
        const node = new AudioWorkletNode(ctx, "voice-capture", {
            channelCount: 1,
            channelCountMode: "explicit",
            outputChannelCount: [1],
        });
        this.capture = node;
        this.take = new Promise((resolve) => {
            this.cancelTake = () => resolve(undefined);
            node.onprocessorerror = this.cancelTake;
            node.port.onmessage = ({ data }) => {
                const buffer = ctx.createBuffer(1, data.length, ctx.sampleRate);
                buffer.getChannelData(0).set(data);
                resolve(buffer);
            };
        });
        this.input.connect(node);
        node.connect(ctx.destination);
    }
    async finishTake() {
        if (!this.take)
            return;
        // Allow the last render block to reach the main thread.
        const timeout = window.setTimeout(() => this.cancelTake?.(), 600);
        const result = await this.take;
        window.clearTimeout(timeout);
        return result;
    }
    timer;
    mutedUntil = 0;
    request = 0;
    async ready() {
        const ctx = (this.context ??= new AudioContext());
        await ctx.resume();
        return ctx;
    }
    play(note) {
        return this.playSequence([{ note, start: 0, duration: 1400, label: "" }]);
    }
    async playSequence(cues, onStart) {
        const ctx = await this.ready();
        const base = ctx.currentTime;
        let end = 0;
        for (const cue of cues) {
            if (cue.note === undefined)
                continue;
            const t = base + cue.start / 1000;
            const stop = t + cue.duration / 1000;
            const tone = ctx.createOscillator(), gain = ctx.createGain();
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
    async song(cues, preview, guide, echo = false, record = false) {
        const ctx = await this.ready();
        if (ctx !== this.context)
            return;
        if (record && !preview) {
            try {
                await this.prepareTake(ctx);
            }
            catch {
                this.cancelTake?.();
            }
            if (ctx !== this.context)
                return;
        }
        return pianoTrack(ctx, cues, preview, guide, echo, (entry) => {
            const last = cues[cues.length - 1];
            this.capture?.port.postMessage({
                entry,
                seconds: (last.start + last.duration) / 1000,
            });
        });
    }
    async checkClock(ms, record) {
        const ctx = this.context;
        if (!ctx)
            return;
        if (record) {
            try {
                await this.prepareTake(ctx);
            }
            catch {
                this.cancelTake?.();
            }
        }
        if (ctx !== this.context)
            return;
        const entry = ctx.currentTime + 2;
        if (record)
            this.capture?.port.postMessage({ entry, seconds: ms / 1000 });
        return () => Math.round((ctx.currentTime - entry) * 1000);
    }
    async start(update, ended) {
        const id = ++this.request;
        if (!navigator.mediaDevices?.getUserMedia)
            throw new Error("insecure");
        const ctx = await this.ready();
        if (id !== this.request)
            return false;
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
        analyser.fftSize = Math.max(2048, 2 ** Math.ceil(Math.log2(ctx.sampleRate * 0.034)));
        const input = ctx.createMediaStreamSource(stream);
        this.input = input;
        input.connect(analyser);
        const samples = new Float32Array(analyser.fftSize);
        const track = createAnalyzer(samples.length, ctx.sampleRate);
        const mic = stream.getAudioTracks()[0];
        mic.onended = () => {
            if (id === this.request)
                ended();
        };
        this.timer = window.setInterval(() => {
            if (ctx.currentTime < this.mutedUntil ||
                ctx.state !== "running" ||
                mic.muted) {
                track(null);
                update();
                return;
            }
            analyser.getFloatTimeDomainData(samples);
            const { note, preview } = track(samples);
            update(note, preview, samples);
        }, 40);
        return true;
    }
    stop() {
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
        void this.context?.close();
        this.context = undefined;
    }
}
