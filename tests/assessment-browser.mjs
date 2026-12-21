import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 844 } });
  page.setDefaultTimeout(22000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    localStorage.target = "55";
    localStorage["stimmraum.profile.v1"] ??= JSON.stringify({
      start: 55,
      history: [],
    });
    window.requests = 0;
    navigator.mediaDevices.getUserMedia = async () => {
      window.requests++;
      if (window.deny) throw Error();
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
  const btn = (name) => page.getByRole("button", { name, exact: true });
  const click = (name) => btn(name).click();
  const width = async () =>
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  await click("Stimmanalyse starten");
  await click("Mit gespeichertem Startton weiter");
  await click("Ohne neue Messung zum Gehörtest");
  assert.ok(await btn("Gleich").isDisabled());
  for (let i = 0; i < 10; i++) {
    await click("Anhören");
    await click("Gleich");
    await click(i === 9 ? "Weiter zu den Melodien" : "Nächste Aufgabe");
  }
  assert.equal(await page.evaluate(() => window.requests), 0);
  console.log("Ear test passed");
  await page.evaluate(() => (window.deny = true));
  await click("Vorspielen und nachsingen");
  await page.getByRole("alert").waitFor();
  await page.evaluate(() => (window.deny = false));
  for (let i = 0; i < 8; i++) {
    await click("Vorspielen und nachsingen");
    await page.getByText("Erst zuhören", { exact: true }).waitFor();
    await width();
    if (i === 7) assert.equal(await page.locator(".lane").count(), 0);
    await page.getByText("Jetzt singen", { exact: true }).waitFor();
    await page.locator(".marks").waitFor();
    assert.equal(await page.evaluate(() => window.track.readyState), "ended");
    await width();
    await click(
      i === 7 ? "Zur Auswertung" : i === 3 ? "Weiter zum Testlied" : "Weiter",
    );
    console.log("Phrase passed", i + 1);
  }
  await width();
  await btn("Jetzt üben").first().click();
  await click("Zurück");
  await click("Im Stimmprofil speichern");
  const value = await page.evaluate(
    () => JSON.parse(localStorage["stimmraum.profile.v1"]).report,
  );
  assert.deepEqual(value.counts.ear, { hit: 2, total: 6 });
  assert.deepEqual(value.counts.recognize, { hit: 2, total: 4 });
  assert.equal(value.counts.melody.total, 12);
  assert.equal(value.counts.song.total, 12);
  assert.equal(value.counts.blind.total, 4);
  assert.ok(value.tips.some((t) => t.skill === "up"));
  await page.reload();
  await click("Stimmprofil");
  await page.locator(".pastReport summary").click();
  await page.getByText("Dein Übungsplan").waitFor();
  await width();
  assert.deepEqual(errors, []);
  console.log("Assessment passed");
} finally {
  await browser.close();
}
