import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(16000);
  await page.addInitScript(() => {
    localStorage.target = "55";
    localStorage.setItem(
      "stimmraum.profile.v1",
      JSON.stringify({ start: 55, history: [] }),
    );
    navigator.mediaDevices.getUserMedia = async () => {
      const ctx = new AudioContext(),
        out = ctx.createMediaStreamDestination(),
        osc = ctx.createOscillator();
      osc.frequency.value = 440 * 2 ** ((53 - 69) / 12);
      osc.connect(out);
      osc.start();
      await ctx.resume();
      window.track = out.stream.getAudioTracks()[0];
      window.osc = osc;
      if (window.silent) osc.stop();
      return out.stream;
    };
  });
  await page.goto(process.env.APP_URL ?? "http://127.0.0.1:5187/");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Song-Modus");
  for (const width of [1280, 320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.screenshot({
      path: "/tmp/song" + width + ".png",
      fullPage: true,
    });
  }
  await click("Vorspielen");
  await page.getByText("Hör dir die Melodie an").waitFor();
  assert.equal(await page.evaluate(() => !!window.track), false);
  await click("Stoppen");
  await click("Mitsingen");
  await page.getByText(/3 · gleich/).waitFor();
  await page.getByText(/Sing · Hell/).waitFor();
  await page.waitForTimeout(700);
  await page.screenshot({ path: "/tmp/song-sing.png", fullPage: true });
  await page.getByText("Atempause").waitFor();
  await page.getByText(/Sing · Licht/).waitFor();
  await page.getByText(/Sing · Ich/).waitFor();
  await page.getByText(/Sing · und/).waitFor();
  await page.getByText("Lied beendet").waitFor();
  const saved = () =>
    page.evaluate(
      () => JSON.parse(localStorage["stimmraum.profile.v1"]).songAttempts ?? [],
    );
  assert.equal((await saved()).length, 0);
  assert.equal(await page.locator(".wordResults").count(), 0);
  await click("Auswertung ansehen");
  await page.locator(".wordResults").waitFor();
  await click("In den Lernpfad übernehmen");
  assert.equal((await saved()).length, 1);
  assert.equal((await saved())[0].scope, "whole");
  assert.equal(await page.locator(".wordResults>div").count(), 16);
  assert.ok((await page.locator(".correct").count()) > 0);
  assert.equal(await page.evaluate(() => window.track.readyState), "ended");
  await page.screenshot({ path: "/tmp/song-done.png", fullPage: true });
  await click("Zeile 1 üben");
  await page.getByLabel(/Mit einem gesungenen/).check();
  await click("Mitsingen");
  await page.getByText(/Sing ein ruhiges/).waitFor();
  await page.getByText(/3 · gleich/).waitFor();
  await click("Stoppen");
  await page.getByLabel(/Mit einem gesungenen/).uncheck();
  await page.evaluate(() => (window.silent = true));
  await click("Mitsingen");
  await click("Auswertung ansehen");
  await page.getByText("Keine klaren Töne erkannt").waitFor();
  assert.equal((await saved()).length, 1);
  await click("Training");
  assert.equal(await page.evaluate(() => localStorage.target), "55");
  assert.deepEqual(errors, []);
  console.log("Song browser OK");
} finally {
  await browser.close();
}
