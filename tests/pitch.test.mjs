import test from "node:test";
import assert from "node:assert/strict";
import { createTracker, hz, direction, nameOf } from "../src/pitch.ts";
for (const rate of [44100, 48000]) {
  for (const f of [82.41, 130.81, 220, 261.63, 440, 880]) {
    test(rate + " Hz / " + f, () => {
      const detect = createTracker(4096, rate);
      let n;
      for (let frame = 0; frame < 4; frame++) {
        n = detect(
          Float32Array.from({ length: 4096 }, (_, i) => {
            const x = (2 * Math.PI * f * (i + frame * rate * 0.04)) / rate;
            return (
              0.25 * Math.sin(x) +
              0.15 * Math.sin(2 * x) +
              0.08 * Math.sin(3 * x)
            );
          }),
        );
      }
      assert.ok(Math.abs(hz(n) / f - 1) < 0.003);
      assert.equal(detect(new Float32Array(4096)), undefined);
    });
  }
}
test("noise and weak tones", () => {
  const detect = createTracker(4096, 48000);
  let seed = 23;
  for (const fn of [
    () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5,
    (_, i) => 0.002 * Math.sin(i * 0.05),
  ]) {
    for (let i = 0; i < 5; i++)
      assert.equal(detect(Float32Array.from({ length: 4096 }, fn)), undefined);
  }
});
test("guidance", () => {
  assert.equal(nameOf(60), "C4");
  assert.match(direction(-0.36), /höher/);
  assert.match(direction(0.36), /tiefer/);
  assert.equal(direction(0.35), "Getroffen!");
});

import { supported, cents } from "../src/pitch.ts";
for (const rate of [44100, 48000, 96000]) {
  test("detuning and dominant second harmonic at " + rate, () => {
    const length = rate > 60000 ? 4096 : 2048;
    const track = createTracker(length, rate);
    for (const n of [36, 41.28, 55.37, 60.09, 68.79, 76.45, 84]) {
      track(null);
      for (let k = 0; k < 5; k++) {
        const actual = track(
          Float32Array.from({ length }, (_, i) => {
            const x = 2 * Math.PI * hz(n) * (k * 0.04 + i / rate);
            return (
              0.1 * Math.sin(x) +
              0.32 * Math.sin(2 * x) +
              0.02 * Math.sin(3 * x) +
              0.003 * Math.cos(23 * i)
            );
          }),
        );
        if (k > 0) assert.ok(Math.abs(actual - n) < 0.03, n + " got " + actual);
      }
    }
  });
}
test("reject clipping, reset between notes, verify cent direction", () => {
  const track = createTracker(2048, 48000);
  const frame = (n, gain) =>
    Float32Array.from({ length: 2048 }, (_, i) =>
      Math.min(
        1,
        Math.max(-1, gain * Math.sin((2 * Math.PI * hz(n) * i) / 48000)),
      ),
    );
  for (let i = 0; i < 5; i++) assert.equal(track(frame(60, 2)), undefined);
  assert.equal(track(frame(60, 0.2)), undefined);
  assert.equal(Math.round(track(frame(60, 0.2))), 60);
  assert.equal(track(frame(72, 0.2)), undefined);
  assert.equal(Math.round(track(frame(72, 0.2))), 72);
  assert.equal(cents(55.2, 55), "+20 Cent");
  assert.equal(cents(54.64, 55), "-36 Cent");
  assert.equal(supported([54.5, 54.5, 55.5, 55.5], 55), false);
});
