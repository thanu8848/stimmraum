// Runs on the audio thread. No sound is sent back to the speakers.
class VoiceCapture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.port.onmessage = ({ data }) => {
      this.first = Math.round(data.entry * sampleRate);
      this.take = new Float32Array(Math.round(data.seconds * sampleRate));
    };
  }
  process(inputs, outputs) {
    if (!this.take) return true;
    const blockSize = outputs[0][0].length;
    const offset = currentFrame - this.first;
    if (offset + blockSize <= 0) return true;
    const channel = inputs[0][0];
    const start = Math.max(0, -offset);
    const end = Math.min(blockSize, this.take.length - offset);
    if (channel && end > start) {
      this.take.set(channel.subarray(start, end), offset + start);
    }
    if (offset + blockSize >= this.take.length) {
      this.port.postMessage(this.take, [this.take.buffer]);
      this.take = null;
      return false;
    }
    return true;
  }
}
registerProcessor("voice-capture", VoiceCapture);
