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
