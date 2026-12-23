import test from "node:test";
import assert from "node:assert/strict";
import { createAnalyzer } from "../src/pitchTracker.ts";
import { sampleBand } from "../src/voiceRange.ts";
import { calibrate, meterPercent, roomLevel } from "../src/inputLevel.ts";

const quiet = Array(28).fill(0.00008);
const clear = (rms) =>
  Array.from({ length: 72 }, () => ({ rms, voiced: true, clipped: false }));
const adjusted = calibrate(quiet, clear(0.0011)).setting;
function sine(amplitude, rate = 48000, hz = 196) {
  return Float32Array.from(
    { length: rate > 60000 ? 4096 : 2048 },
    (_, i) => amplitude * Math.sin((i * 2 * Math.PI * hz) / rate),
  );
}
test("No calibration for background, clipped or insufficiently voiced input", () => {
  assert.equal(roomLevel([...quiet, 0.9, 0.8]), 0.00008);
  assert.equal(calibrate(quiet, []).setting, undefined);
  assert.equal(calibrate(quiet, clear(0.00007)).setting, undefined);
  assert.equal(
    calibrate(Array(28).fill(0.001), clear(0.002)).setting,
    undefined,
  );
  assert.equal(
    calibrate(
      quiet,
      clear(0.5).map((f) => ({ ...f, clipped: true })),
    ).setting,
    undefined,
  );
  assert.equal(
    calibrate(
      quiet,
      clear(0.04).map((f) => ({ ...f, voiced: false })),
    ).setting,
    undefined,
  );
  assert.equal(calibrate(quiet, clear(0.05)).setting.gain, 1);
  assert.equal(adjusted.gain, 16);
  assert.equal(meterPercent(0), 0);
  assert.ok(meterPercent(0.001) > 0);
  assert.equal(meterPercent(1), 100);
});
for (const rate of [44100, 48000, 96000]) {
  test(
    "Reading uses quiet, brief voiced segments separately from singing at " +
      rate,
    () => {
      const tone = sine(0.0015, rate);
      const sing = createAnalyzer(tone.length, rate);
      const speech = createAnalyzer(tone.length, rate, true, true);
      const before = tone.slice();
      assert.equal(sing(tone).note, undefined);
      assert.ok(Math.abs(speech(tone).note - 55) < 0.03);
      assert.equal(speech(tone, { floor: 0.001, gain: 1 }).note, undefined);
      assert.ok(Math.abs(sing(tone, adjusted).note - 55) < 0.03);
      assert.deepEqual(tone, before);
      assert.equal(
        sing(new Float32Array(tone.length).fill(1), adjusted).note,
        undefined,
      );
    },
  );
}
test("A steady fan at the measured noise level and broadband noise do not trigger either mode", () => {
  const fan = sine(0.001, 48000, 100);
  let seed = 3;
  for (const speech of [true, false]) {
    const check = createAnalyzer(2048, 48000, true, speech);
    for (let n = 0; n < 60; n++) {
      assert.equal(check(fan, { gain: 10, floor: 0.00065 }).note, undefined);
      const noise = fan.map(
        () => 0.002 * ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5),
      );
      assert.equal(check(noise, adjusted).note, undefined);
    }
  }
});
test("Short vowels separated by consonants contribute once per frame without counting gaps", () => {
  const trace = Array.from({ length: 144 }, (_, i) => ({
    time: i * 40,
    note: i % 10 < 2 ? 54 : undefined,
  }));
  assert.equal(sampleBand(trace).middle, 54);
  assert.equal(sampleBand(trace, true), undefined);
  assert.equal(sampleBand(trace.slice(0, 100)), undefined);
  assert.equal(
    sampleBand(trace.map((s) => ({ ...s, time: s.time * 4 }))),
    undefined,
  );
});
