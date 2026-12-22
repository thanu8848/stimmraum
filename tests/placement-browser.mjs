import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
  page.setDefaultTimeout(11000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      if (window.deny) throw new Error("Denied");
      const ctx = new AudioContext(),
        out = ctx.createMediaStreamDestination(),
        osc = ctx.createOscillator();
      osc.frequency.value = 196;
      osc.connect(out);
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
  await click("Stimmanalyse starten");
  await click("Los geht");
  await page.evaluate(() => (window.deny = true));
  await click("Mikrofon starten");
  await click("Ton selbst wählen");
  await page.evaluate(() => (window.deny = false));
  await click("Bestätigen und Stimmbereich prüfen");
  await click("Runde beginnen");
  await click("Anhören und singen");
  await click("Anstrengend");
  await click("Weiter zum Gehörtest");
  await click("Hörtest hier beenden");
  await page.getByText(/Bitte pausiere/).waitFor();
  assert.equal(await profile(), null);
  await click("Ohne Speichern schließen");
  await click("Stimmanalyse starten");
  await click("Los geht");
  await page.evaluate(() => (window.deny = true));
  await click("Mikrofon starten");
  await click("Ton selbst wählen");
  await page.evaluate(() => (window.deny = false));
  await click("Bestätigen und Stimmbereich prüfen");
  await click("Ohne neue Messung");
  await click("Hörtest hier beenden");
  await click("Vorspielen und nachsingen");
  await page.getByText("Erst zuhören", { exact: true }).waitFor();
  await click("Abbrechen");
  await page.waitForFunction(() => window.track.readyState === "ended");
  assert.equal(await profile(), null);
  await click("Stimmanalyse starten");
  await click("Los geht");
  await page.evaluate(() => (window.deny = true));
  await click("Mikrofon starten");
  await click("Ton selbst wählen");
  await page.evaluate(() => (window.deny = false));
  await click("Bestätigen und Stimmbereich prüfen");
  await click("Ohne neue Messung");
  await click("Anhören");
  await click("Gleich");
  await click("Hörtest hier beenden");
  await click("Vorspielen und nachsingen");
  await page.getByText(/Ziel .* · Du /).waitFor();
  await page.locator(".marks").waitFor();
  await click("Hier beenden und auswerten");
  await click("Im Stimmprofil speichern");
  const { counts } = JSON.parse(await profile()).report;
  assert.equal(counts.ear.total, 1);
  assert.equal(counts.melody.total, 3);
  assert.equal(counts.song.total, 0);
  assert.deepEqual(errors, []);
  console.log("Placement transitions passed");
} finally {
  await browser.close();
}
