import test from "node:test";
import assert from "node:assert/strict";
import { createAnalyzer } from "../src/pitchTracker.ts";
import { hz } from "../src/pitch.ts";
import { songResult } from "../src/song.ts";
import { estimate } from "../src/analysis.ts";

function tone(n, rate = 48000, noise = 0) {
  let seed = 23;
  return Float32Array.from(
    { length: rate > 60000 ? 4096 : 2048 },
    (_, i) =>
      0.2 * Math.sin((i * 2 * Math.PI * hz(n)) / rate) +
      noise * ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2,
  );
}
for (const rate of [44100, 48000, 96000]) {
  test("First frame and small steps at " + rate, () => {
    const detect = createAnalyzer(rate > 60000 ? 4096 : 2048, rate);
    for (const n of [55, 57, 60, 55, 62, 61, 55]) {
      const result = detect(tone(n, rate));
      assert.ok(Math.abs(result.note - n) < 0.03);
      assert.equal(result.preview, undefined);
    }
  });
  test(
    "Vibrato remains visible without locking to a prior pitch at " + rate,
    () => {
      const detect = createAnalyzer(rate > 60000 ? 4096 : 2048, rate);
      const depth = 0.35,
        speed = 5,
        frequency = 220;
      const curve = [];
      for (let k = 0; k < 25; k++) {
        const input = Float32Array.from(
          { length: rate > 60000 ? 4096 : 2048 },
          (_, i) => {
            const t = k * 0.04 + i / rate;
            return (
              0.2 *
              Math.sin(
                2 * Math.PI * frequency * t -
                  ((frequency * depth * Math.log(2)) / (12 * speed)) *
                    Math.cos(2 * Math.PI * speed * t),
              )
            );
          },
        );
        const { note } = detect(input);
        assert.ok(Math.abs(note - 57) < 0.45);
        curve.push(note);
      }
      assert.ok(Math.max(...curve) - Math.min(...curve) > 0.5);
    },
  );
}
test("A transient octave error never masks the returning pitch", () => {
  const detect = createAnalyzer(2048, 48000);
  const pitch = (n) => detect(tone(n)).note;
  assert.equal(Math.round(pitch(55)), 55);
  assert.equal(pitch(67), undefined);
  assert.equal(Math.round(pitch(55)), 55);
  detect(new Float32Array(2048));
  assert.equal(pitch(67), undefined);
  assert.equal(Math.round(pitch(67)), 67);
  detect(null);
  assert.equal(Math.round(pitch(55)), 55);
});
test("A noisy estimate is visual only, never feedback, a start pitch or a scored syllable", () => {
  const detect = createAnalyzer(2048, 48000);
  const estimateOnly = detect(tone(57, 48000, 0.12));
  assert.ok(Number.isFinite(estimateOnly.preview));
  assert.equal(estimateOnly.note, undefined);
  const trace = Array.from({ length: 76 }, (_, i) => ({
    time: i * 40,
    ...estimateOnly,
  }));
  assert.equal(estimate(trace), undefined);
  assert.equal(
    songResult([{ start: 0, duration: 1200, note: 57, label: "Ma" }], trace)[0]
      .verdict,
    "Unklar",
  );
});
test("No held notes across silence, malformed buffers or a reset", () => {
  const detect = createAnalyzer(2048, 48000);
  detect(tone(55));
  for (const x of [
    null,
    new Float32Array(2048),
    new Float32Array(500),
    new Float32Array(2048).fill(NaN),
  ])
    assert.deepEqual(detect(x), {});
});

for (const rate of [44100, 48000, 96000]) {
  test("Quiet pitches require consecutive agreement at " + rate, () => {
    for (const n of [40, 57, 79]) {
      const detect = createAnalyzer(rate > 60000 ? 4096 : 2048, rate);
      const soft = tone(n, rate).map((x) => x * 0.03);
      assert.equal(detect(soft).note, undefined);
      assert.ok(Math.abs(detect(soft).note - n) < 0.05);
      detect(null);
      assert.equal(detect(soft).note, undefined);
      detect(tone(n, rate));
      for (let k = 0; k < 8; k++) assert.equal(detect(soft).note, undefined);
    }
  });
}
test("Low-level noise cannot start a note", () => {
  const detect = createAnalyzer(2048, 48000);
  let seed = 5;
  for (let k = 0; k < 100; k++) {
    const input = Float32Array.from(
      { length: 2048 },
      () => 0.014 * ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5),
    );
    assert.equal(detect(input).note, undefined);
  }
});

for (const rate of [44100, 48000, 96000]) {
  const size = rate === 96000 ? 4096 : 2048;
  // Instantaneous frequency at the end of the buffer is exactly hz(note).
  function voice(note, slope = 0, ms = 50) {
    return Float32Array.from({ length: size }, (_, i) => {
      const t = (i - size) / rate;
      if (t < -ms / 1000) return 0;
      const phase =
        2 * Math.PI * hz(note) * (slope ? Math.expm1(slope * t) / slope : t);
      return (
        0.15 *
        (Math.sin(phase) +
          0.4 * Math.sin(2 * phase) +
          0.25 * Math.sin(3 * phase))
      );
    });
  }
  test("Singing follows rapid upward and downward glides at " + rate, () => {
    for (const n of [42, 48, 57, 64, 76]) {
      for (const slope of [-2.1, 2.1]) {
        const { note } = createAnalyzer(size, rate)(voice(n, slope));
        assert.ok(Math.abs(note - n) <= 0.35, n + " got " + note);
      }
    }
  });
  test(
    "A low onset can register with just 16 ms of voiced audio at " + rate,
    () => {
      for (const n of [42, 48]) {
        const { note } = createAnalyzer(size, rate)(voice(n, 0, 16));
        assert.ok(Math.abs(note - n) < 0.1);
      }
    },
  );
  test(
    "A weak competing tone after singing stays unscored and reset clears the level history at " +
      rate,
    () => {
      const track = createAnalyzer(size, rate);
      const fading = Float32Array.from({ length: size }, (_, i) => {
        const t = (2 * Math.PI * (i - size)) / rate;
        return 0.015 * (Math.sin(hz(60) * t) + 0.12 * Math.sin(390 * t));
      });
      assert.ok(Math.abs(track(voice(55)).note - 55) < 0.1);
      assert.equal(track(fading).note, undefined);
      assert.equal(track(fading).note, undefined);
      track(null);
      assert.ok(Math.abs(track(fading).note - 60) < 0.35);
    },
  );
}
