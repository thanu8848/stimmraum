import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
  });
  page.setDefaultTimeout(21000);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.stack);
  });
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      if (window.deny) throw Error();
      const ctx = new AudioContext(),
        out = ctx.createMediaStreamDestination(),
        osc = ctx.createOscillator();
      osc.frequency.value = 196;
      osc.connect(out);
      osc.start();
      await ctx.resume();
      window.track = out.stream.getAudioTracks()[0];
      if (window.notes) {
        for (const [i, n] of window.notes.entries())
          osc.frequency.setValueAtTime(
            440 * 2 ** ((n - 69) / 12),
            ctx.currentTime + (window.notes.length === 4 ? 9.7 : 6.1) + 1.2 * i,
          );
      }
      return out.stream;
    };
  });
  await page.goto(process.env.APP_URL ?? "http://127.0.0.1:5187/");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const width = async () =>
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  const profile = () =>
    page.evaluate(() =>
      JSON.parse(localStorage.getItem("stimmraum.profile.v1")),
    );
  await page.screenshot({ path: "/tmp/stimm-home.png", fullPage: true });
  await page.setViewportSize({ width: 360, height: 800 });
  await page.screenshot({ path: "/tmp/stimm-mobile.png", fullPage: true });
  await width();
  await click("Training starten");
  await click("Heute pausieren");

  await click("Zur Startseite");
  assert.equal(await profile(), null);
  await click("Training starten");
  await page.evaluate(() => (window.deny = true));
  await click("Summen starten");
  await page.getByRole("alert").waitFor();
  await page.evaluate(() => (window.deny = false));
  await click("Summen starten");
  await page.getByText("G3", { exact: true }).first().waitFor();
  await click("Fühlt sich gut an");
  await width();
  const phrase = [54, 55, 55, 56];
  for (const [i, notes] of [[55], [54, 55], phrase, phrase].entries()) {
    await page.evaluate((n) => (window.notes = n), notes);
    await click("Vorspielen und nachsingen");
    await page.getByText("Erst zuhören", { exact: true }).waitFor();
    await page.getByText("Jetzt singen", { exact: true }).waitFor();
    if (i === 2)
      await page.screenshot({ path: "/tmp/stimm-melody.png", fullPage: true });
    await width();
    await page.locator(".marks").waitFor();
    assert.equal(await page.evaluate(() => window.track.readyState), "ended");
    assert.equal(await profile(), null);
    await width();
    await click(i === 3 ? "Training abschließen" : "Weiter");
    console.log("Training step", i + 1);
  }
  await page.getByText(/Im Stimmprofil auf diesem Gerät/).waitFor();
  const record = await profile();
  assert.equal(record.start, 55);
  assert.equal(record.lessons.length, 1);
  assert.deepEqual(
    record.lessons[0].scores.map((s) => s.hit),
    [1, 2, 4, 4],
  );
  assert.ok(JSON.stringify(record).length < 1000);
  await page.reload();
  await page.getByText("Sicher nach unten singen").waitFor();
  await click("Stimmprofil");
  await page.getByText(/Trainingsverlauf/).click();
  await width();
  await click("Zur Startseite");
  await click("Noch einmal trainieren");
  await click("Summen starten");
  await page.waitForFunction(() => window.track.readyState === "live");
  await click("Beenden");
  await page.waitForFunction(() => window.track.readyState === "ended");
  assert.deepEqual(await profile(), record);
  await click("Zur Startseite");
  await click("Stimmprofil");
  await click("Profil löschen");
  await click("Endgültig löschen");
  assert.equal(await profile(), null);
  assert.deepEqual(errors, []);
  console.log("Training browser OK");
} finally {
  await browser.close();
}
