import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(15000);
  await page.addInitScript(() => {
    if (!localStorage.target) localStorage.target = "55";
    navigator.mediaDevices.getUserMedia = async () => {
      if (window.deny) throw new DOMException("Denied", "NotAllowedError");
      const ctx = (window.generator ??= new AudioContext());
      const out = ctx.createMediaStreamDestination(),
        osc = ctx.createOscillator();
      osc.frequency.value = 440 * 2 ** ((window.note - 69) / 12);
      osc.connect(out);
      osc.start();
      window.track = out.stream.getAudioTracks()[0];
      await ctx.resume();
      return out.stream;
    };
  });
  await page.goto(process.env.APP_URL ?? "http://127.0.0.1:5173/");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const profile = () =>
    page.evaluate(() =>
      JSON.parse(localStorage.getItem("stimmraum.profile.v1")),
    );
  const sing = async (note, rating = "Leicht") => {
    await page.evaluate((n) => (window.note = n), note);
    await click("Anhören und singen");
    await click(rating);
    assert.equal(await page.evaluate(() => window.track.readyState), "ended");
  };
  await click("Stimmprofil");
  await click("Als Startton bestätigen");
  await click("Stimmbereich erkunden");
  await click("Runde beginnen");
  await page.evaluate(() => (window.deny = true));
  await click("Anhören und singen");
  await page.getByText(/Erlaube den Mikrofonzugriff/).waitFor();
  await page.evaluate(() => (window.deny = false));
  for (const n of [55, 54, 53, 52]) {
    await sing(n);
    await click("Weiter");
  }
  await sing(51, "Nur kurz");
  await click("Zur Mitte");
  for (const n of [55, 56, 57]) {
    await sing(n);
    await click("Weiter");
  }
  await sing(57);
  await click("Noch einmal");
  await sing(57);
  await click("Runde abschließen");
  assert.deepEqual((await profile()).history, []);
  await click("Ergebnis übernehmen");
  await page.reload();
  await click("Stimmprofil");
  await page.getByText("E3 – A3", { exact: true }).waitFor();
  await page.getByText("D♯3 – A3", { exact: true }).waitFor();
  assert.equal((await profile()).history.length, 10);
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 860 });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.screenshot({
      path: "/tmp/profile" + width + ".png",
      fullPage: true,
    });
  }
  await click("Tonfolge üben · G3 – G♯3 – G3");
  for (const n of [55, 56, 55]) {
    await sing(n);
    await click("Weiter");
  }
  await click("Ohne Speichern zurück");
  assert.equal((await profile()).history.length, 10);
  await click("E3 üben");
  assert.equal(await page.evaluate(() => localStorage.target), "52");
  assert.equal((await profile()).start, 55);
  await page.evaluate(() => (window.note = 52));
  await click("Mikrofon starten");
  await page.getByText("Getroffen!", { exact: true }).waitFor();
  await page.waitForTimeout(2100);
  await click("Mikrofon stoppen");
  await click("Leicht");
  assert.equal((await profile()).history.at(-1).stage, "Training");
  await click("Stimmprofil");
  await click("Stimmbereich erkunden");
  await click("Runde beginnen");
  await sing(55, "Anstrengend");
  await click("Verwerfen");
  assert.equal((await profile()).history.length, 11);
  await click("Profil löschen");
  await click("Endgültig löschen");
  assert.equal(await profile(), null);
  assert.deepEqual(errors, []);
  console.log("Range browser OK");
} finally {
  await browser.close();
}
