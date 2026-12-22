// Fixed stress tests on the odd vocadito tracks. The same clean annotation
// timestamps are used after adding deterministic noise or a single echo.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { createTracker as old } from "./baseline.ts";
import { createTracker } from "../../src/pitch.ts";
const [root, output] = process.argv.slice(2);
const csv = (...p) =>
  readFileSync(join(root, ...p), "utf8")
    .trim()
    .split(/\r?\n/)
    .map((s) => s.split(",").map(Number));
const summary = {};
function record(key, ref, note) {
  const s = (summary[key] ??= {
    voiced: 0,
    unvoiced: 0,
    hits: 0,
    misses: 0,
    falseAlarms: 0,
  });
  if (ref > 0) {
    s.voiced++;
    if (note === undefined) s.misses++;
    else if (Math.abs(note - 69 - 12 * Math.log2(ref / 440)) <= 0.35) s.hits++;
  } else {
    s.unvoiced++;
    if (note !== undefined) s.falseAlarms++;
  }
}
for (let id = 1; id <= 39; id += 2) {
  const key = "vocadito_" + id;
  const f0 = csv("Annotations", "F0", key + "_f0.csv");
  const notes = csv("Annotations", "Notes", key + "_notesA1.csv");
  for (const rate of [44100, 48000, 96000]) {
    const size = rate === 96000 ? 4096 : 2048;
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
    const audio = new Float32Array(
      buffer.buffer,
      buffer.byteOffset,
      buffer.byteLength / 4,
    );
    const versions = { clean: audio };
    if (rate === 48000) {
      const rms = Math.sqrt(
        audio.reduce((a, x) => a + x * x, 0) / audio.length,
      );
      let seed = id;
      versions.noise = audio.map(
        (x) =>
          x +
          Math.sqrt(12) *
            rms *
            0.1 *
            ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5),
      );
      versions.echo = audio.map((x, j) => x + 0.3 * (audio[j - 2880] ?? 0));
    }
    for (const [condition, data] of Object.entries(versions)) {
      const trackers = {
        old: old(size, rate),
        hybrid: createTracker(size, rate),
      };
      for (let j = 0; ; j++) {
        const end = Math.round((4096 / 48000 + j * 0.04) * rate);
        if (end >= data.length) break;
        const t = end / rate;
        const ref = f0[Math.round(t / f0[1][0])]?.[1];
        const frame = data.subarray(end - size, end);
        const note =
          condition === "clean" && rate === 48000
            ? notes.find(
                ([start, , duration]) => start <= t && t < start + duration,
              )
            : undefined;
        for (const [name, fn] of Object.entries(trackers)) {
          const n = fn(frame);
          if (ref === undefined) continue;
          record(condition + rate + "-" + name, ref, n);
          if (note && ref > 0) {
            if (t - note[0] < 0.08) record("onset-" + name, ref, n);
            if (note[2] >= 0.1 && note[2] <= 0.3)
              record("short-" + name, ref, n);
          }
        }
      }
    }
  }
}
for (const s of Object.values(summary)) {
  s.within35 = +((100 * s.hits) / s.voiced).toFixed(2);
  s.miss = +((100 * s.misses) / s.voiced).toFixed(2);
  if (s.unvoiced)
    s.falseAlarm = +((100 * s.falseAlarms) / s.unvoiced).toFixed(2);
}
console.table(summary);
writeFileSync(
  join(output, "robustness.json"),
  JSON.stringify(summary, null, 2),
);
