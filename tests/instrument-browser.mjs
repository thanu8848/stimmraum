import { chromium } from "playwright-core";
import { build } from "esbuild";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 780 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(7500);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const width = async () =>
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  await page.goto(process.env.APP_URL ?? "http://127.0.0.1:5187/");
  await width();
  await page.screenshot({ path: "/tmp/stimm-home6.png", fullPage: true });
  assert.equal(
    await page.getByRole("button", { name: "Ton treffen" }).count(),
    0,
  );
  await click("Stimmanalyse starten");
  await click("Gitarre");
  await click("Gitarrenton testen");
  await page.getByRole("button", { name: "Gitarrenton testen" }).waitFor();
  await width();
  await page.screenshot({ path: "/tmp/stimm-intro6.png", fullPage: true });
  await page.reload();
  await click("Song-Modus");
  assert.equal(
    await page
      .getByRole("button", { name: "Gitarre", exact: true })
      .getAttribute("aria-pressed"),
    "true",
  );
  await click("Frei singen");
  await page.getByLabel("Kostenlose Lieder").selectOption("O Tannenbaum");
  await width();
  assert.ok(
    await page
      .locator(".lyrics")
      .evaluate((e) => e.scrollWidth <= e.clientWidth),
  );
  await page.screenshot({ path: "/tmp/stimm-song6.png", fullPage: true });
  await click("Vorspielen");
  await page
    .getByText(/Hör zu · Tan-/)
    .first()
    .waitFor();
  await page
    .getByText(/Hör zu · baum/)
    .first()
    .waitFor();
  await width();
  await click("Stoppen");
  await click("Klavier");
  assert.equal(
    await page
      .getByRole("button", { name: "Klavier", exact: true })
      .getAttribute("aria-pressed"),
    "true",
  );
  await click("Frei singen");
  const bundle = await build({
    stdin: {
      contents:
        'export {instrumentTone} from "./src/piano"; export {chooseInstrument} from "./src/instrument";',
      resolveDir: process.cwd(),
    },
    write: false,
    bundle: true,
    format: "iife",
    globalName: "soundTest",
  });
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  const clips = [];
  for (const instrument of ["Klavier", "Gitarre"]) {
    const { stats, clip } = await page.evaluate(async (instrument) => {
      soundTest.chooseInstrument(instrument);
      const rate = 24000;
      const ctx = new OfflineAudioContext(1, rate * 9, rate);
      for (const [i, n] of [43, 60, 74].entries())
        soundTest.instrumentTone(ctx, i * 3, n, 2.4, 0.22);
      const wave = (await ctx.startRendering()).getChannelData(0);
      const rms = (at) =>
        Math.sqrt(
          wave
            .slice(at * rate, (at + 0.1) * rate)
            .reduce((a, v) => a + v * v, 0) /
            (0.1 * rate),
        );
      const stats = [0, 3, 6].map((t) => [
        rms(t + 0.15),
        rms(t + 2),
        rms(t + 2.6),
      ]);
      const peak = wave.reduce((v, s) => Math.max(v, Math.abs(s)), 0);
      const small = new OfflineAudioContext(1, rate * 4, rate);
      for (const [n, t, len] of [
        [48, 0, 0.6],
        [53, 0.6, 0.9],
        [53, 1.5, 0.3],
        [53, 1.8, 1.8],
      ])
        soundTest.instrumentTone(small, t, n, len, 0.22);
      const clip = Array.from(
        (await small.startRendering()).getChannelData(0),
        (x) => Math.round(x * 32767),
      );
      return { stats: { peak, levels: stats }, clip };
    }, instrument);
    console.log(instrument, stats);
    assert.ok(stats.peak < 0.95);
    for (const [start, held, rest] of stats.levels) {
      assert.ok(held > start * 0.3 && held > 0.045 && rest === 0);
    }
    clips.push(Int16Array.from(clip));
  }
  assert.notDeepEqual(clips[0], clips[1]);
  if (process.env.SAMPLE_PCM)
    writeFileSync(
      process.env.SAMPLE_PCM,
      Buffer.concat(clips.map((c) => Buffer.from(c.buffer))),
    );
  assert.deepEqual(errors, []);
  console.log(
    "Instrument choice, short syllables and sustained low/middle/high levels OK",
  );
} finally {
  await browser.close();
}
