import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
  page.setDefaultTimeout(40000);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.stack);
  });
  await page.addInitScript(() => {
    const day = new Date().toLocaleDateString("sv-SE");
    localStorage["stimmraum.profile.v1"] ??= JSON.stringify({
      start: 54,
      history: [51, 52, 53, 54, 55, 56, 57].map((note) => ({
        note,
        target: note,
        pitch: note,
        day,
        rating: "Leicht",
        duration: 1600,
      })),
    });
    navigator.mediaDevices.getUserMedia = async () => {
      const ctx = new AudioContext(),
        out = ctx.createMediaStreamDestination(),
        osc = ctx.createOscillator();
      osc.connect(out);
      osc.start();
      await ctx.resume();
      const entry = ctx.currentTime + 16.9;
      for (const offset of [0, 7.2])
        for (const [i, n] of [-2, 0, 0, 2].entries())
          osc.frequency.setValueAtTime(
            440 * 2 ** ((window.center + n - 69) / 12),
            entry + offset + i * 1.2,
          );
      window.track = out.stream.getAudioTracks()[0];
      return out.stream;
    };
  });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const saved = () =>
    page.evaluate(() => JSON.parse(localStorage["stimmraum.profile.v1"]));
  await page.goto(process.env.APP_URL ?? "http://127.0.0.1:5187/");
  await click("Stimmprofil");
  await click("Drei Tonarten vergleichen");
  for (const center of [54, 53, 55]) {
    await page.evaluate((n) => (window.center = n), center);
    await click("Vorspielen und nachsingen");
    await page.getByText("Wie fühlte sich diese Lage an?").waitFor();
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.equal(await page.evaluate(() => track.readyState), "ended");
    await click(center === 55 ? "Unsicher" : "Leicht");
    console.log("Compared", center);
  }
  assert.equal((await saved()).comparisons, undefined);
  await click("Vergleich speichern");
  const trial = (await saved()).comparisons[0];
  assert.equal(trial.passages.length, 3);
  assert.ok(
    trial.passages.every((p) => p.aligned),
    JSON.stringify(trial),
  );
  await page.reload();
  await click("Stimmprofil");
  await page.getByText(/Vorläufige Tendenz · Bariton/).waitFor();
  await page.getByText("Vorläufige Liedlage", { exact: true }).waitFor();
  await page
    .getByText(/Vergleiche die Tonarten an einem weiteren Tag/)
    .waitFor();
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  assert.deepEqual(errors, []);
  console.log("Key comparison and profile reload OK");
} finally {
  await browser.close();
}
