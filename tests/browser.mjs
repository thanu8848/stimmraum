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
      osc.frequency.value = 261.63;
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
  console.log("Browser OK");
} finally {
  await browser.close();
}
