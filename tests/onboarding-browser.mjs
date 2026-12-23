import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      if (window.deny) throw new Error("Denied");
      const ctx = new AudioContext(),
        out = ctx.createMediaStreamDestination(),
        osc = ctx.createOscillator();
      osc.frequency.value = 196;
      if (window.glide) {
        osc.frequency.setValueAtTime(165, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(247, ctx.currentTime + 2.5);
        osc.frequency.exponentialRampToValueAtTime(165, ctx.currentTime + 5);
      }
      const gain = ctx.createGain();
      if (!window.track) {
        gain.gain.value = 0;
        gain.gain.setValueAtTime(0.002, ctx.currentTime + 1.85);
      }
      osc.connect(gain).connect(out);
      osc.start();
      await ctx.resume();
      window.track = out.stream.getAudioTracks()[0];
      return out.stream;
    };
  });
  await page.goto(process.env.APP_URL ?? "http://127.0.0.1:5187/");
  const click = (name) => page.getByRole("button", { name }).click();
  const profile = () =>
    page.evaluate(() => localStorage.getItem("stimmraum.profile.v1"));
  const width = async () =>
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  await width();
  await click("Stimme kennenlernen");
  await click("Zur Startseite");
  assert.equal(await profile(), null);
  await click("Stimme kennenlernen");
  await click("Mit Vorlesen beginnen");
  await click("Vorlesen starten");
  await click("Weiter zum Gleiten");
  await page.evaluate(() => (window.glide = true));
  await click("Gleiten starten");
  await click("Weiter zum Summen");
  await page.evaluate(() => (window.glide = false));
  assert.equal(await profile(), null);
  for (let n = 0; n < 3; n++) {
    await click("Mikrofon starten");
    await click("Angenehm");
  }
  for (const next of ["Weiter zum Wort", "Zum Startton"]) {
    await click("Anhören und nachsingen");
    await click(next);
  }
  await click("Bestätigen und Stimmbereich prüfen");
  await click("Runde beginnen");
  await click("Anhören und singen");
  await click("Leicht");
  await click("Aufhören");
  await click("Weiter zum Gehörtest");
  await click("Hörtest hier beenden");
  await click("Vorspielen und nachsingen");
  await page.locator(".marks").waitFor();
  await click("Hier beenden und auswerten");
  await page.getByText(/Teilergebnis/).waitFor();
  await width();
  await click("Übungstöne anhören");
  await page.getByRole("button", { name: "Übungstöne anhören" }).waitFor();
  assert.equal(await profile(), null);
  await click("Speichern und Training starten");
  const saved = JSON.parse(await profile());
  assert.equal(saved.report.partial, true);
  assert.equal(saved.exploration.speech.middle, 55);
  assert.ok(saved.exploration.glide.high - saved.exploration.glide.low >= 4);
  assert.equal(saved.exploration.hum, 55);
  assert.ok(!JSON.stringify(saved.exploration).includes("samples"));
  assert.equal(saved.start, 55);
  assert.equal(saved.history.length, 1);
  assert.equal(saved.report.byNote[0].note, 55);
  await page.getByText("Deine Übungstöne · G3", { exact: true }).waitFor();
  await click("Fühlt sich gut an");
  await page.getByText("Nachsingen · 1 von 4").waitFor();
  await click("Beenden");
  await click("Zur Startseite");
  await page.reload();
  await click("Stimmprofil");
  await page.getByText(/Beim Nachsingen · Einstufung/).waitFor();
  await width();
  assert.deepEqual(JSON.parse(await profile()), saved);
  await click("Einstufung wiederholen");
  await click("Mit gespeichertem Startton weiter");
  await click("Ohne neue Messung");
  await click("Hörtest hier beenden");
  await click("Abbrechen");
  assert.deepEqual(JSON.parse(await profile()), saved);
  assert.deepEqual(errors, []);
  console.log("First placement through daily warmup and profile reload OK");
} finally {
  await browser.close();
}
