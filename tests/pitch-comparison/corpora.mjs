// Local, optional benchmark. Supply an extracted dataset. No network access.
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { createAnalyzer } from "../../src/pitchTracker.ts";
import { tolerance } from "../../src/pitch.ts";
import { compareWindows, reference, summarize } from "./validation.mjs";

const [dataset, root, split = "all"] = process.argv.slice(2);
if (
  !root ||
  !["mir1k", "vocadito", "dagstuhl"].includes(dataset) ||
  !["all", "dev", "check"].includes(split)
)
  throw Error(
    "Usage: corpora.mjs mir1k|vocadito|dagstuhl <directory> [all|dev|check]",
  );

// Phase 3L: never split a singer or the four simultaneous quartet tracks.
function partition(singer, file) {
  const check =
    dataset === "vocadito"
      ? Number(singer.slice(1)) >= 20
      : dataset === "dagstuhl"
        ? file.includes("_QuartetB_")
        : singer >= "jmzen";
  return check ? "check" : "dev";
}
const rate = 48000,
  size = 2048;
const read = (...path) =>
  readFileSync(join(root, ...path), "utf8")
    .trim()
    .split(/\r?\n/);
function hzSeries(...path) {
  return reference(
    read(...path)
      .filter((line, i, lines) => !i || line !== lines[i - 1])
      .map((line) => {
        const [sec, hz] = line.split(",").map(Number);
        return [sec * 1000, hz === 0 ? 0 : 69 + 12 * Math.log2(hz / 440)];
      }),
    256000 / 44100,
  );
}

function* sources() {
  if (dataset === "vocadito") {
    for (const row of read("vocadito_metadata.csv").slice(1)) {
      const [id, singer] = row.split(",");
      const name = "vocadito_" + id;
      yield {
        singer,
        file: join(root, "Audio", name + ".wav"),
        ref: hzSeries("Annotations", "F0", name + "_f0.csv"),
      };
    }
  } else if (dataset === "mir1k") {
    const dir = "PitchLabel";
    for (const file of readdirSync(join(root, dir))
      .filter((x) => x.endsWith(".pv"))
      .sort()) {
      const name = file.slice(0, -3);
      const points = read(dir, file).map((s, i) => [20 * (i + 1), Number(s)]);
      yield {
        singer: name.split("_")[0],
        file: join(root, "Wavfile", name + ".wav"),
        ref: reference(points, 20),
        expectedMs: points.at(-1)[0] + 20,
      };
    }
  } else {
    const dir = "annotations_csv_F0_manual";
    const quartet = readdirSync(join(root, dir))
      .filter((x) => /^DCS_LI_Quartet[AB]_Take04_[ABST][12]_LRX\.csv$/.test(x))
      .sort()
      .map((file) => ({
        file,
        group: file.split("_")[2],
        ref: hzSeries(dir, file),
      }));
    for (const { file, group, ref } of quartet) {
      yield {
        singer: file.split("_")[4],
        file: join(
          root,
          "audio_wav_22050_mono",
          file.replace("_LRX.csv", "_DYN.wav"),
        ),
        ref,
        peers: quartet
          .filter((q) => q.group === group && q.file !== file)
          .map((q) => q.ref),
      };
    }
  }
}

const report = {
  dataset,
  split,
  tracks: 0,
  seconds: 0,
  metrics: {},
  singers: {},
  windows: {},
};
for (const { singer, file, ref, expectedMs, peers } of sources()) {
  if (split !== "all" && split !== partition(singer, file)) continue;
  // MIR-1K stores the backing track on the left and the singer on the right.
  const stereo = dataset === "mir1k";
  const buf = execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-nostdin",
      "-i",
      file,
      "-ac",
      stereo ? "2" : "1",
      "-ar",
      String(rate),
      "-f",
      "f32le",
      "-",
    ],
    { maxBuffer: 40 * 1024 * 1024 },
  );
  const pcm = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
  const audio = stereo ? new Float32Array(pcm.length / 2) : pcm;
  const mix = stereo ? new Float32Array(audio.length) : undefined;
  if (mix) {
    let voice = 0,
      backing = 0;
    for (let i = 0; i < audio.length; i++) {
      audio[i] = pcm[2 * i + 1];
      voice += audio[i] ** 2;
      backing += pcm[2 * i] ** 2;
    }
    if (!(voice && backing)) throw Error("Empty MIR-1K channel");
    const gain = 0.1 * Math.sqrt(voice / backing);
    for (let i = 0; i < audio.length; i++)
      mix[i] = audio[i] + gain * pcm[2 * i];
  }
  const duration = audio.length / rate;
  if (expectedMs && Math.abs(1000 * duration - expectedMs) > 20)
    throw Error("Label duration mismatch " + file);
  report.tracks++;
  report.seconds += duration;
  const analyze = createAnalyzer(size, rate);
  const analyzeMix = mix && createAnalyzer(size, rate);
  const frames = [];
  for (let time = 80; time <= duration * 1000; time += 40) {
    const end = (time * rate) / 1000;
    const buffer = audio.subarray(end - size, end);
    let sum = 0;
    for (let k = size / 2; k < size; k++) sum += buffer[k] ** 2;
    const detection = analyze(buffer);
    if (peers && ref(time) === 0 && detection.note !== undefined) {
      if (
        peers.some((get) => Math.abs(get(time) - detection.note) <= tolerance)
      )
        report.matchingPeer = (report.matchingPeer ?? 0) + 1;
    }
    frames.push({
      time,
      ...detection,
      mixed: mix && analyzeMix(mix.subarray(end - size, end)),
      ref: ref(time),
      earlier: ref(time - 16),
      rms: Math.sqrt(sum / (size / 2)),
    });
  }
  summarize(report, frames, singer);
  compareWindows(report.windows, frames);
}
const expected = {
  vocadito: { all: 40, dev: 25, check: 15 },
  dagstuhl: { all: 8, dev: 4, check: 4 },
  mir1k: { all: 1000, dev: 644, check: 356 },
};
if (report.tracks !== expected[dataset][split])
  throw Error("Incomplete dataset");
report.seconds = +report.seconds.toFixed(3);
report.singers = Object.values(report.singers);
console.log(JSON.stringify(report, null, 2));
