// Replay the same held-out vocadito clips at a lower input level.
// This tests attenuation and a stationary noise floor, not device acoustics.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { createAnalyzer } from "../src/pitchTracker.ts";
import { level } from "../src/micAnalysis.ts";
import { calibrate } from "../src/inputLevel.ts";
const root = process.argv[2];
const rate = 48000;
const stats = {};
function measure(label, n, ref) {
  const row = (stats[label] ??= {
    pitched: 0,
    correct: 0,
    other: 0,
    falseAlarms: 0,
  });
  if (ref > 0) {
    row.pitched++;
    if (Math.abs(n - 69 - 12 * Math.log2(ref / 440)) <= 0.35) row.correct++;
  } else {
    row.other++;
    if (n !== undefined) row.falseAlarms++;
  }
}
for (let id = 1; id <= 39; id += 2) {
  const key = "vocadito_" + id;
  const f0 = readFileSync(
    join(root, "Annotations", "F0", key + "_f0.csv"),
    "utf8",
  )
    .trim()
    .split(/\r?\n/)
    .map((s) => s.split(",").map(Number));
  const buffer = execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-i",
      join(root, "Audio", key + ".wav"),
      "-ar",
      String(rate),
      "-ac",
      "1",
      "-f",
      "f32le",
      "-",
    ],
    { maxBuffer: 64 * 1024 * 1024 },
  );
  const raw = new Float32Array(
    buffer.buffer,
    buffer.byteOffset,
    buffer.byteLength / 4,
  );
  const scale = 0.0015 / level(raw).rms;
  let seed = id;
  const noise = () =>
    0.0001 *
    Math.sqrt(12) *
    ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5);
  const quiet = Array.from(
    { length: 28 },
    () => level(Float32Array.from({ length: 2048 }, noise)).rms,
  );
  const reduced = raw.map((x) => x * scale + noise());
  const base = createAnalyzer(2048, rate),
    normal = createAnalyzer(2048, rate),
    adapted = createAnalyzer(2048, rate);
  const probe = createAnalyzer(2048, rate, true, true);
  const frames = [];
  let setting;
  for (let j = 0; ; j++) {
    const end = 4096 + j * 0.04 * rate;
    if (end >= raw.length) break;
    const ref = f0[Math.round(end / rate / f0[1][0])]?.[1];
    const frame = reduced.subarray(end - 2048, end);
    if (j < 200) {
      frames.push({
        ...level(frame),
        voiced: probe(frame, { floor: 0.0001, gain: 1 }).note !== undefined,
      });
      continue;
    }
    if (j === 200) setting = calibrate(quiet, frames).setting;
    if (ref === undefined) continue;
    measure("original", normal(raw.subarray(end - 2048, end)).note, ref);
    measure("quiet", base(frame).note, ref);
    measure("adjusted", adapted(frame, setting).note, ref);
  }
}
console.table(stats);
