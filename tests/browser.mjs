import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
  });
  page.on("pageerror", console.error);
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      if (window.deny) throw new DOMException("Denied", "NotAllowedError");
      const ctx = new AudioContext(),
        out = ctx.createMediaStreamDestination();
      window.osc = ctx.createOscillator();
      osc.frequency.value = window.freq ?? 261.63;
      window.track = out.stream.getAudioTracks()[0];
      osc.connect(out);
      osc.start();
      await ctx.resume();
      return out.stream;
    };
  });
  await page.goto(process.env.APP_URL ?? "http://127.0.0.1:5173/");
  page.setDefaultTimeout(5000);
  const click = (text) => page.getByRole("button", { name: text }).click();
  const status = (text) =>
    page.getByRole("status").filter({ hasText: text }).waitFor();
  await page.getByText("Weitere Optionen", { exact: true }).click();
  await click("Ton treffen");
  await click("Ton anhören");
  await status("Hör gut zu");
  await click("Mikrofon starten");
  await status("Getroffen");
  await page.evaluate(() => (osc.frequency.value = 280));
  await status("Zu hoch");
  await page.evaluate(() => (osc.frequency.value = 245));
  await status("Zu tief");
  await page.evaluate(() => osc.stop());
  await status("Noch kein klarer Ton");
  await click("Mikrofon stoppen");
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 850 });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.screenshot({
      path: "/tmp/stimmraum" + width + ".png",
      fullPage: true,
    });
  }
  await page.evaluate(() => (window.deny = true));
  await click("Mikrofon starten");
  await status("Erlaube");
  await click("Stimmanalyse starten");
  await click("Los geht");
  await click("Mikrofon starten");
  await page.getByRole("alert").filter({ hasText: "Erlaube" }).waitFor();
  await click("Ton selbst wählen");
  await page.getByText(/Kein eindeutiger Vorschlag/).waitFor();
  await click("Abbrechen");
  await click("Stimmanalyse starten");
  await click("Los geht");
  await page.evaluate(() => {
    window.deny = false;
    window.freq = 196;
  });
  page.setDefaultTimeout(15000);
  const target = () => page.evaluate(() => localStorage.getItem("target"));
  for (let i = 0; i < 3; i++) {
    await click("Mikrofon starten");
    await click("Angenehm");
    assert.equal(await page.evaluate(() => window.track.readyState), "ended");
  }
  await page.getByText(/Übungston · G3/).waitFor();
  for (const next of ["Weiter zum Wort", "Zum Startton"]) {
    if (next === "Zum Startton")
      await page.evaluate(() => (window.freq = 174.61));
    await click("Anhören und nachsingen");
    await page.locator(".singNow").first().waitFor();
    await page.locator(".singNow span").filter({ hasText: "noch" }).waitFor();
    await page
      .locator(".laneLabels div")
      .nth(1)
      .filter({ hasText: "noch" })
      .waitFor();
    if (next === "Zum Startton") {
      await page.getByText(/Zu tief · höher singen/).waitFor();
      await page.screenshot({ path: "/tmp/mama-live.png", fullPage: true });
    }
    await status("ähnlich hoch");
    assert.equal(
      await page
        .locator(".partResults div")
        .filter({ hasText: next === "Zum Startton" ? "Zu tief" : "Getroffen" })
        .count(),
      2,
    );
    if (next === "Zum Startton")
      await page.screenshot({ path: "/tmp/mama-check.png", fullPage: true });
    await click(next);
  }
  await page.getByText(/2 von 4 messbaren/).waitFor();
  assert.equal(await target(), null);
  await click("Lieber höher");
  await click("Mit diesem Ton üben");
  assert.equal(await target(), "56");
  await page.reload();
  await click("Stimmanalyse starten");
  await click("Los geht");
  await click("Mikrofon starten");
  await status("Jetzt summen");
  await click("Abbrechen");
  assert.equal(await page.evaluate(() => window.track.readyState), "ended");
  assert.equal(await target(), "56");
  console.log("Browser OK");
} finally {
  await browser.close();
}
