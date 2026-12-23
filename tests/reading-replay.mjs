// Optional local smoke test for the spoken MIR-1K LyricsWav tracks.
// No reference F0 is provided for these tracks. Measure coverage only.
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { createSpeechReader, Reading, speechMs } from "../src/speech.ts";
import { readingBand } from "../src/voiceRange.ts";
import { level } from "../src/micAnalysis.ts";
import { calibrate, standard } from "../src/inputLevel.ts";

const root = process.argv[2];
if (!root) throw Error("Pass the MIR-1K/LyricsWav directory");
const files = readdirSync(root)
  .filter((name) => /_lyrics?\.wav$/.test(name))
  .sort();
if (!files.length) throw Error("No spoken tracks found");
const rate = 48000,
  size = 2048,
  hop = 1920;
function replay(audio) {
  const read = createSpeechReader(size, rate);
  const reading = new Reading();
  const levels = [];
  for (let end = 4 * size; end <= audio.length; end += hop) {
    const ring = audio.subarray(end - 4 * size, end);
    const time = (1000 * end) / rate;
    const frames = read(ring, time, standard);
    const done = reading.append(frames);
    if (reading.trace.length)
      levels.push({
        ...level(ring.subarray(-size)),
        voiced: frames.some((f) => f.note !== undefined),
      });
    if (done) {
      const result = readingBand(reading.trace);
      if (!result) return "sparse";
      if (!calibrate(Array(32).fill(0), levels, "speech").setting)
        return "level";
      return reading.duration > speechMs ? "extended" : "regular";
    }
    if (!reading.trace.length && time >= 6500) return "noOnset";
  }
  return "incomplete";
}
const totals = {};
for (const name of files) {
  const bytes = execFileSync(
    "ffmpeg",
    [
      "-nostdin",
      "-v",
      "error",
      "-i",
      join(root, name),
      "-t",
      "19",
      "-ac",
      "1",
      "-ar",
      String(rate),
      "-f",
      "f32le",
      "-",
    ],
    { maxBuffer: 5 * 1024 * 1024 },
  );
  const audio = new Float32Array(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength / 4,
  );
  const outcome = replay(audio);
  totals[outcome] = (totals[outcome] ?? 0) + 1;
}
console.log(files.length, totals);
