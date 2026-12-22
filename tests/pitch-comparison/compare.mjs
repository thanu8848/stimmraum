import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { audible, detectors } from "./detectors.mjs";
const [root, output, ...names] = process.argv.slice(2);
const read = (file) => readFileSync(file, "utf8").trim();
const models = Object.fromEntries(
  names.map((name) => [name, JSON.parse(read(join(output, name + ".json")))]),
);
const singers = new Map(
  read(join(root, "vocadito_metadata.csv"))
    .split(/\r?\n/)
    .slice(1)
    .map((l) => {
      const [id, s] = l.split(",");
      return [+id, s];
    }),
);
const known = new Set(
  [...singers].filter(([i]) => i % 2 === 0).map(([, s]) => s),
);
const rows = [];
for (let i = 1; i <= 40; i++) {
  const key = "vocadito_" + i;
  const csv = read(join(root, "Annotations", "F0", key + "_f0.csv"))
    .split(/\r?\n/)
    .map((l) => l.split(",").map(Number));
  const buf = execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-i",
      join(root, "Audio", key + ".wav"),
      "-ar",
      "48000",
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
  const trackers = Object.entries(detectors).map(([k, init]) => [k, init()]);
  let j = 0;
  for (let end = 4096; end < audio.length; end += 1920, j++) {
    const x = audio.subarray(end - 2048, end);
    const pred = Object.fromEntries(trackers.map(([k, fn]) => [k, fn(x)]));
    for (const [k, m] of Object.entries(models))
      pred[k] = audible(x) ? [m[i].hz[j], m[i].confidence[j]] : [0, 0];
    const f = csv[Math.round(end / 48000 / csv[1][0])]?.[1];
    const center = (offset) =>
      csv[Math.round((end - offset) / 48000 / csv[1][0])]?.[1];
    if (f !== undefined)
      rows.push({
        i,
        f,
        pred,
        short: center(512),
        yin: center(768),
        crepe: center(1566),
      });
  }
  for (const m of Object.values(models))
    if (m[i].hz.length !== j) throw Error(key);
}
function metrics(data, key, t) {
  let v = 0,
    miss = 0,
    fp = 0;
  const errors = [];
  for (const { pred, f } of data) {
    const [p, c] = pred[key],
      detected = c >= t && p >= 65 && p <= 1100;
    if (f <= 0) {
      if (detected) fp++;
      continue;
    }
    v++;
    if (!detected) {
      miss++;
      continue;
    }
    errors.push(Math.abs(1200 * Math.log2(p / f)));
  }
  const pct = (n, total = v) => +((100 * n) / total).toFixed(2);
  errors.sort((a, b) => a - b);
  return {
    t,
    v,
    uv: data.length - v,
    hit35: pct(errors.filter((e) => e <= 35).length),
    hit50: pct(errors.filter((e) => e <= 50).length),
    miss: pct(miss),
    falseAlarm: pct(fp, data.length - v),
    octave: pct(errors.filter((e) => Math.abs(e - 1200) <= 50).length),
    median:
      errors.length === 0
        ? null
        : +errors[Math.floor(errors.length / 2)].toFixed(2),
  };
}
const even = rows.filter((r) => r.i % 2 === 0),
  odd = rows.filter((r) => r.i % 2 === 1);
const independent = odd.filter((r) => !known.has(singers.get(r.i)));
const groups = { even, odd, independent, all: rows };
const result = {};
for (const key of Object.keys(rows[0].pred)) {
  const grid = ["Stimmraum", "NoPrior", "Hybrid", "YinRelease"].includes(key)
    ? [0.5]
    : Array.from({ length: 99 }, (_, i) => (i + 1) / 100);
  const trials = grid.map((t) => metrics(even, key, t));
  function pick(budget) {
    return trials
      .filter((x) => x.falseAlarm <= budget)
      .sort((a, b) => b.hit35 - a.hit35 || a.falseAlarm - b.falseAlarm)[0];
  }
  const best = grid.length === 1 ? trials[0] : pick(6);
  if (!best) throw Error(key + ": no threshold meets 6%");
  const strict = pick(3);
  const r = (result[key] = Object.fromEntries(
    Object.entries(groups).map(([g, data]) => [g, metrics(data, key, best.t)]),
  ));
  r.strict = strict ? metrics(odd, key, strict.t) : null;
  // Apply the original threshold without refitting. Change reference time only.
  const shift =
    key === "pyin"
      ? "f"
      : ["YIN", "Hybrid", "YinRelease"].includes(key)
        ? "yin"
        : models[key]
          ? "crepe"
          : "short";
  r.center = metrics(
    odd.map((row) => ({ ...row, f: row[shift] })),
    key,
    best.t,
  );
  r.tracks = Array.from(
    { length: 20 },
    (_, i) =>
      metrics(
        odd.filter((r) => r.i === 2 * i + 1),
        key,
        best.t,
      ).hit35,
  );
  if (models[key])
    r.msPerFrame =
      (1000 *
        Object.values(models[key]).reduce((sum, m) => sum + m.seconds, 0)) /
      Object.values(models[key]).reduce((sum, m) => sum + m.hz.length, 0);
}
for (const g of Object.keys(groups))
  console.table(
    Object.fromEntries(Object.entries(result).map(([key, r]) => [key, r[g]])),
  );
writeFileSync(join(output, "results.json"), JSON.stringify(result, null, 2));
