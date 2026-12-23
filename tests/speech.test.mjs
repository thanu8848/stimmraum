import test from "node:test";
import assert from "node:assert/strict";
import { createSpeechReader, Reading, speechEvidence } from "../src/speech.ts";
import {
  sampleBand,
  readingBand,
  speechDescription,
  compareHum,
} from "../src/voiceRange.ts";

const series = (length, note, start = 0) =>
  Array.from({ length }, (_, i) => ({
    time: start + i * 10,
    note: typeof note === "function" ? note(i) : note,
  }));
const sensitivity = { floor: 0.0001, gain: 1 };

test("Only supported speech counts, with the same duration in the chart and the band", () => {
  const fragments = series(800, (i) => (i % 4 < 2 ? 52 : undefined));
  const sparse = [...fragments, ...series(99, 55, 8000)];
  assert.equal(speechEvidence(sparse).ms, 990);
  assert.equal(sampleBand(sparse), undefined);
  sparse.push({ time: 8990, note: 55 });
  assert.equal(speechEvidence(sparse).enough, false);
  assert.equal(sampleBand(sparse), undefined);
  assert.equal(sampleBand(series(180, 55)), undefined);
  const distributed = series(800, (i) =>
    i < 50 || (i >= 200 && i < 250) || (i >= 500 && i < 550) ? 55 : undefined,
  );
  assert.equal(speechEvidence(distributed).enough, true);
  assert.deepEqual(sampleBand(distributed), { low: 55, middle: 55, high: 55 });
  distributed[549].note = undefined;
  assert.equal(sampleBand(distributed), undefined);
  assert.equal(speechEvidence(series(800, (i) => (i % 2 ? 55 : 68))).ms, 0);
});
test("Ignore stray pitches at startup, include the first syllable and finish after eight seconds", () => {
  const take = new Reading();
  take.append(series(100, (i) => (i % 3 === 1 ? 55 : undefined)));
  assert.equal(take.trace.length, 0);
  assert.equal(
    take.append(series(800, (i) => (i % 10 < 3 ? 52 : undefined), 1000)),
    false,
  );
  assert.equal(take.append([{ time: 9000 }]), true);
  assert.equal(take.trace[0].time, 0);
  assert.equal(speechEvidence(take.trace).ms, 2400);
  assert.equal(take.duration, 8000);
});
test("Keep the first sample during one extension, reject insufficient evidence at twelve seconds", () => {
  for (const extra of [true, false]) {
    const take = new Reading();
    take.append(series(800, (i) => (i < 60 ? 48 : undefined)));
    assert.equal(take.append([{ time: 8000 }]), false);
    assert.equal(take.duration, 12000);
    assert.equal(
      take.append(
        series(400, (i) => (extra && i < 130 ? 48 : undefined), 8010),
      ),
      true,
    );
    assert.equal(sampleBand(take.trace)?.middle, extra ? 48 : undefined);
  }
});
for (const rate of [44100, 48000, 96000]) {
  test("Quiet short syllables with irregular display timing at " + rate, () => {
    const size = rate > 60000 ? 4096 : 2048;
    const pcm = Float32Array.from({ length: rate * 5 }, (_, i) => {
      const t = i / rate,
        phase = 2 * Math.PI * 110 * t;
      return (
        (i % (rate / 5) < rate * 0.09
          ? 0.0016 * (Math.sin(phase) + 0.25 * Math.sin(2 * phase))
          : 0) +
        0.00013 * Math.sin(2 * Math.PI * 4000 * t)
      );
    });
    const read = createSpeechReader(size, rate);
    const trace = [];
    for (let ms = 200; ms < 5000; ms += ms % 2 ? 57 : 23) {
      const end = Math.round((rate * ms) / 1000);
      const ring = pcm.subarray(end - size * 4, end);
      trace.push(...read(ring, ms, sensitivity));
      assert.equal(read(ring, ms, sensitivity).length, 0);
    }
    const { runs, ms } = speechEvidence(trace);
    assert.ok(ms >= 1000 && ms < 2400);
    assert.ok(runs.length >= 22);
    assert.equal(sampleBand(trace).middle, 45);
    assert.ok(trace.every((s, i) => s.time === 200 + i * 10));
  });
}
test("No speech from clipped signals, room noise or missing audio", () => {
  let seed = 5;
  const read = createSpeechReader(2048, 48000);
  const traces = [];
  for (let i = 0; i < 80; i++) {
    const ring = Float32Array.from({ length: 8192 }, (_, j) =>
      i < 20
        ? Math.sign(Math.sin(0.03 * j))
        : 0.009 * ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5),
    );
    traces.push(...read(ring, i * 40, sensitivity));
  }
  assert.equal(speechEvidence(traces).ms, 0);
  const recovered = read(new Float32Array(8192), 5000, sensitivity);
  assert.equal(recovered[0].note, undefined);
  assert.ok(recovered.length < 16);
});

test("Sustained fragments at only two times need the additional sentence", () => {
  const reading = new Reading();
  reading.append(
    series(800, (i) => (i < 90 || (i >= 300 && i < 390) ? 52 : undefined)),
  );
  assert.equal(speechEvidence(reading.trace).covered, 2);
  assert.equal(reading.append(series(100, 56, 8000)), false);
  assert.equal(reading.duration, 12000);
  assert.equal(reading.append([{ time: 12000 }]), true);
  assert.equal(readingBand(reading.trace).support.covered, 3);
});

test("Speech describes the middle and spread without including isolated spikes", () => {
  const trace = series(800, (i) =>
    i % 100 === 75
      ? 80
      : i % 100 < 60
        ? 50 + 2 * Math.floor(i / 200)
        : undefined,
  );
  const band = readingBand(trace);
  assert.deepEqual(band, {
    low: 50,
    middle: 52,
    high: 56,
    support: { ms: 4800, covered: 8 },
  });
  assert.equal(speechDescription(band).quality, "Sprechhöhe klar erfasst");
  assert.match(speechDescription(band).variation, /6 Halbtöne/);
  assert.equal(
    speechDescription(readingBand(series(800, 50))).quality,
    "Erste Orientierung",
  );
  assert.equal(
    speechDescription({ low: 44, middle: 46, high: 48 }).quality,
    undefined,
  );
  assert.ok(!JSON.stringify(band).includes("samples"));
});

test("The comparison needs both measurements and never assigns a voice type", () => {
  const band = { low: 47, middle: 51, high: 54 };
  assert.equal(compareHum(undefined, 51), undefined);
  assert.equal(compareHum(band), undefined);
  assert.match(compareHum(band, 52), /beim Vorlesen/);
  assert.match(compareHum(band, 46), /tiefer/);
  assert.match(compareHum(band, 56), /höher/);
  assert.match(compareHum(band, 63), /deutlich höher/);
});
