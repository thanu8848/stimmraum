// Local benchmark for vocadito v3, Bittner et al., CC BY 4.0, doi:10.5281/zenodo.5578807
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createTracker, hz } from "../src/pitch.ts";
const [root, group = "even", sizeArg = "2048", mode = "original"] =
  process.argv.slice(2);
if (!root || !["odd", "even", "all"].includes(group))
  throw Error("Expected dataset folder and odd, even or all");
const rate = 48000,
  size = Number(sizeArg),
  hop = 1920;
const result = [0, 1].map(() => ({
  voiced: 0,
  unvoiced: 0,
  miss: 0,
  falsePositive: 0,
  errors: [],
}));
for (let i = 1; i <= 40; i++) {
  if (group !== "all" && i % 2 !== Number(group === "odd")) continue;
  const id = "vocadito_" + i;
  const csv = readFileSync(
    join(root, "Annotations", "F0", id + "_f0.csv"),
    "utf8",
  )
    .trim()
    .split(/\r?\n/)
    .map((line) => line.split(",").map(Number));
  const buf = execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-i",
      join(root, "Audio", id + ".wav"),
      "-ar",
      String(rate),
      "-ac",
      "1",
      "-f",
      "f32le",
      "-",
    ],
    { maxBuffer: 32 * 1024 * 1024 },
  );
  const audio = new Float32Array(
    buf.buffer,
    buf.byteOffset,
    buf.byteLength / 4,
  );
  if (mode === "soft" || mode === "noise") {
    const rms = Math.sqrt(audio.reduce((a, x) => a + x * x, 0) / audio.length);
    let seed = i;
    for (let j = 0; j < audio.length; j++) {
      if (mode === "soft") audio[j] = (audio[j] * 0.004) / rms;
      else
        audio[j] +=
          0.34641 *
          rms *
          ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5);
    }
  } else if (mode !== "original")
    throw Error("Expected original, soft or noise");
  const track = createTracker(size, rate);
  for (let end = 4096; end < audio.length; end += hop) {
    const n = track(audio.subarray(end - size, end));
    for (const [idx, r] of result.entries()) {
      const f =
        csv[
          Math.round((end - (idx ? rate * 0.016 : 0)) / rate / csv[1][0])
        ]?.[1];
      if (f === undefined) continue;
      if (f <= 0) {
        r.unvoiced++;
        if (n !== undefined) r.falsePositive++;
        continue;
      }
      r.voiced++;
      if (n === undefined) r.miss++;
      else r.errors.push(Math.abs(1200 * Math.log2(hz(n) / f)));
    }
  }
}
for (const [idx, r] of result.entries()) {
  const pct = (n, total = r.voiced) => +((100 * n) / total).toFixed(2);
  const e = r.errors.sort((a, b) => a - b);
  console.log(group, idx ? "center" : "live", {
    voiced: r.voiced,
    unvoiced: r.unvoiced,
    within35: pct(e.filter((x) => x <= 35).length),
    within50: pct(e.filter((x) => x <= 50).length),
    miss: pct(r.miss),
    falseAlarm: pct(r.falsePositive, r.unvoiced),
    octave: pct(e.filter((x) => Math.abs(x - 1200) <= 50).length),
    medianCents: +e[Math.floor(e.length / 2)].toFixed(2),
  });
}
