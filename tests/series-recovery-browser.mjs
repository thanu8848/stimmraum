import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 780 } });
  page.setDefaultTimeout(23000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      if (window.deny) throw Error();
      const ctx = new AudioContext(),
        out = ctx.createMediaStreamDestination(),
        osc = ctx.createOscillator();
      osc.frequency.value = 196;
      osc.connect(out);
      if (!window.silence) osc.start();
      await ctx.resume();
      window.track = out.stream.getAudioTracks()[0];
      window.osc = osc;
      return out.stream;
    };
  });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const ended = async () =>
    assert.equal(await page.evaluate(() => window.track.readyState), "ended");
  await page.goto(process.env.APP_URL ?? "http://127.0.0.1:5187/");
  await page.getByText("Weitere Optionen", { exact: true }).click();
  await click("Direkt ins Training starten");
  await click("Summen starten");
  await click("Fühlt sich gut an");
  await page.evaluate(() => (window.deny = true));
  await click("Automatisch üben");
  await page.getByText(/Prüfe Mikrofon und Audioausgabe/).waitFor();
  await page.evaluate(() => {
    window.deny = false;
    window.silence = true;
  });
  await click("Fortsetzen");
  await page.getByText(/Weiter in/).waitFor();
  await page.getByRole("button", { name: "Fortsetzen" }).waitFor();
  await ended();
  assert.equal(await page.getByText(/Letzten Versuch übernehmen/).count(), 0);
  await page.evaluate(() => (window.silence = false));
  await click("Fortsetzen");
  await page.getByText("Erst zuhören", { exact: true }).waitFor();
  await page.evaluate(() => (window.osc.frequency.value = 175));
  await page.getByText(/beim nächsten Mal etwas höher/).waitFor();
  await page.getByText(/Zwischenübung/).waitFor();
  await page.getByText("Erst zuhören", { exact: true }).waitFor();
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      value: true,
      configurable: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.getByText(/Die Serie wurde unterbrochen/).waitFor();
  await ended();
  await click("Letzten Versuch übernehmen");
  await page.getByText("Nachsingen · 2 von 4").waitFor();
  assert.deepEqual(errors, []);
  console.log("Recovery OK");
} finally {
  await browser.close();
}
