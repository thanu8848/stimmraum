import test from "node:test";
import assert from "node:assert/strict";
import {
  signalDip,
  steps,
  inspect,
  conclusion,
  level,
  wav,
} from "../src/micAnalysis.ts";
const samples = (i, patch = () => ({})) =>
  Array.from({ length: steps[i].ms / 40 }, (_, j) => ({
    time: j * 40,
    rms: 0.1,
    clipped: false,
    note: 55,
    ...patch(j * 40),
  }));
const quiet = () => ({ note: undefined, rms: 0.001 });
test("Quiet baseline and sustained noise have different advice", () => {
  assert.equal(inspect(0, samples(0, quiet)).check, false);
  assert.match(inspect(0, samples(0)).status, /Hintergrund/);
  assert.match(
    inspect(
      0,
      samples(0, () => ({ note: undefined })),
    ).status,
    /Geräusche/,
  );
  assert.match(inspect(1, samples(1), 0.08).status, /Hintergrund/);
});
test("Input level is independent of pitch confidence", () => {
  assert.deepEqual(level(new Float32Array(100)), { rms: 0, clipped: false });
  assert.ok(level(new Float32Array(100).fill(-1)).clipped);
  assert.match(inspect(1, samples(1, quiet)).status, /Kaum Signal/);
  const x = inspect(
    1,
    samples(1, () => ({ preview: 55, note: undefined })),
  );
  assert.equal(x.clear, 0);
  assert.match(x.status, /selten/);
  assert.match(
    inspect(
      1,
      samples(1, () => ({ clipped: true })),
    ).status,
    /übersteuert/,
  );
});
test("A long dropout is flagged on a sustained vowel but not between Ma windows", () => {
  const gaps = (t) => (t % 1000 > 680 ? quiet() : {});
  assert.equal(inspect(2, samples(2, gaps)).check, true);
  assert.equal(inspect(3, samples(3, gaps)).check, false);
  assert.match(
    inspect(
      3,
      samples(3, (t) => (t >= 1000 && t < 2000 ? quiet() : {})),
    ).status,
    /2 von 3/,
  );
  assert.equal(inspect(1, samples(1)).check, false);
});
test("A glide tests relative motion independent of the starting pitch", () => {
  for (const n of [43, 69]) {
    const up = (t) => ({ note: n + t / 1000 });
    assert.equal(inspect(4, samples(4, up)).check, false);
    assert.equal(inspect(5, samples(5, up)).check, true);
    assert.equal(
      inspect(
        5,
        samples(5, (t) => ({ note: n - t / 1000 })),
      ).check,
      false,
    );
    assert.match(inspect(4, samples(4)).status, /fast gleich/);
    assert.match(
      inspect(
        4,
        samples(4, (t) => (t < 1300 ? quiet() : up(t))),
      ).status,
      /unklar/,
    );
  }
});
test("Repeated octave jumps and late timers are not reported as success", () => {
  assert.ok(
    inspect(
      1,
      samples(1, (t) => ({ note: t % 400 < 200 ? 55 : 67 })),
    ).jumps > 2,
  );
  assert.equal(inspect(1, samples(1).slice(0, 8)).check, true);
  assert.match(
    conclusion(steps.map((s, i) => inspect(i, samples(i, quiet)))),
    /Abstand/,
  );
});
test("WAV is mono PCM with the right sample rate and amplitude bounds", async () => {
  const data = await wav(
    new Float32Array([-1.5, 0, 0.5, 1.5]),
    44100,
  ).arrayBuffer();
  const view = new DataView(data);
  assert.equal(data.byteLength, 52);
  assert.equal(new TextDecoder().decode(data.slice(0, 4)), "RIFF");
  assert.equal(view.getUint16(22, true), 1);
  assert.equal(view.getUint32(24, true), 44100);
  assert.equal(view.getInt16(44, true), -32767);
  assert.equal(view.getInt16(50, true), 32767);
});

test("Confirmed soft singing is distinct from silence and background", () => {
  const soft = samples(1, () => ({ rms: 0.004 }));
  assert.equal(inspect(1, soft, 0.0005).check, false);
  assert.match(inspect(1, soft, 0.003).status, /Hintergrund/);
});
test("A brief signal reset is located independently of pitch or timing", () => {
  for (const rate of [44100, 48000, 96000]) {
    const x = Float32Array.from(
      { length: rate },
      (_, i) => 0.04 * Math.cos((2 * Math.PI * 180 * i) / rate),
    );
    assert.equal(signalDip(x, rate), undefined);
    const start = rate / 2;
    x.fill(0, start);
    assert.equal(signalDip(x, rate), undefined);
    for (let i = start + rate * 0.02; i < x.length; i++)
      x[i] = 0.04 * Math.cos((2 * Math.PI * 180 * i) / rate);
    assert.equal(signalDip(x, rate), 0.5);
  }
});
test("Digital gaps before a level jump are visible even on soft vowels", () => {
  for (const rate of [44100, 48000, 96000]) {
    const x = Float32Array.from(
      { length: rate },
      (_, i) =>
        (i < rate / 2 ? 0.003 : 0.04) *
        Math.sin((2 * Math.PI * 140 * i) / rate),
    );
    assert.equal(signalDip(x, rate), undefined);
    x.fill(0, rate / 2, rate * 0.53);
    assert.ok(Math.abs(signalDip(x, rate) - 0.5) < 0.001);
  }
});
