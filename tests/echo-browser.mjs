import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 844 } });
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    localStorage.target = "55";
    navigator.mediaDevices.getUserMedia = async () => {
      const ctx = new AudioContext(),
        out = ctx.createMediaStreamDestination(),
        osc = ctx.createOscillator();
      osc.frequency.value = 196;
      osc.connect(out);
      osc.start();
      await ctx.resume();
      window.track = out.stream.getAudioTracks()[0];
      const f = (n) => 440 * 2 ** ((n - 69) / 12);
      for (const [i, n] of (window.pass
        ? [53, 55, 55, 57]
        : [53, 53, 55, 57]
      ).entries()) {
        osc.frequency.setValueAtTime(f(n), ctx.currentTime + 9.7 + 1.2 * i);
      }
      return out.stream;
    };
  });
  await page.goto(process.env.APP_URL ?? "http://127.0.0.1:5187/");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Song-Modus");
  await click("Zeile nachsingen");
  await click("Zeile starten");
  await page.getByText(/Hör zu · Hell/).waitFor();
  await page.getByText(/Hör zu · Tag/).waitFor();
  assert.equal(await page.locator(".track path").count(), 0);
  await page.getByText(/3 · gleich/).waitFor();
  await page.getByText(/Sing · Hell/).waitFor();
  await page.getByText(/Sing „wird“ etwas höher/).waitFor();
  assert.equal(await page.locator(".correct").count(), 3);
  assert.equal(await page.getByText("Nächste Zeile").count(), 0);
  assert.equal(await page.evaluate(() => window.track.readyState), "ended");
  await page.screenshot({ path: "/tmp/echo-check.png", fullPage: true });
  await page.evaluate(() => (window.pass = true));
  await click("Zeile wiederholen");
  await page.getByText(/Versuch 2 · 1. Zuhören/).waitFor();
  await page.getByText("4 von 4 messbaren Wörtern getroffen").waitFor();
  await click("Nächste Zeile");
  await page.getByText(/Hör zu · Licht/).waitFor();
  await click("Stoppen");
  assert.equal(await page.evaluate(() => window.track.readyState), "ended");
  assert.deepEqual(errors, []);
  console.log("Echo OK");
} finally {
  await browser.close();
}
