import test from "node:test";
import assert from "node:assert/strict";
import { detectors } from "./detectors.mjs";
for (const [name, init] of Object.entries(detectors)) {
  test(
    name + " returns finite frequencies for clean singing-range tones",
    () => {
      for (const frequency of [110, 196, 440, 880]) {
        const frame = Float32Array.from(
          { length: 2048 },
          (_, i) => 0.3 * Math.sin((2 * Math.PI * frequency * i) / 48000),
        );
        const detect = init();
        detect(frame);
        const [hz, c] = detect(frame);
        assert.ok(
          Math.abs(1200 * Math.log2(hz / frequency)) < 10,
          name + " " + frequency + " measured " + hz,
        );
        assert.ok(c > 0.8);
        assert.equal(detect(new Float32Array(2048))[0], 0);
      }
    },
  );
}
