import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  await page.goto(process.env.APP_URL ?? "http://127.0.0.1:5187/");
  await page.evaluate(async () => {
    const { detectors } = await import("/tests/pitch-comparison/detectors.mjs");
    window.detectors = detectors;
    window.times = Object.fromEntries(
      Object.keys(detectors).map((k) => [k, []]),
    );
  });
  for (const i of [1, 3, 5, 7, 9, 11]) {
    const audio = execFileSync(
      "ffmpeg",
      [
        "-v",
        "error",
        "-i",
        join(process.argv[2], "Audio", "vocadito_" + i + ".wav"),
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
    await page.evaluate((b64) => {
      const audio = new Float32Array(
        Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer,
      );
      for (const [key, init] of Object.entries(window.detectors)) {
        for (let repeat = 0; repeat < 4; repeat++) {
          const fn = init();
          let n = 0;
          const t = performance.now();
          for (let end = 4096; end < audio.length; end += 1920) {
            fn(audio.subarray(end - 2048, end));
            n++;
          }
          if (repeat > 0) window.times[key].push((performance.now() - t) / n);
        }
      }
    }, audio.toString("base64"));
  }
  console.log(
    browser.version(),
    await page.evaluate(() =>
      Object.fromEntries(
        Object.entries(window.times).map(([k, a]) => [
          k,
          a.sort((a, b) => a - b)[9],
        ]),
      ),
    ),
  );
} finally {
  await browser.close();
}
