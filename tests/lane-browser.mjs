import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(15500);
  await page.addInitScript(() => {
    const d = new Date();
    const day = [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, "0"),
      String(d.getDate()).padStart(2, "0"),
    ].join("-");
    localStorage.target = "55";
    localStorage.setItem(
      "stimmraum.profile.v1",
      JSON.stringify({
        start: 55,
        history: [55, 56].map((note) => ({
          note,
          target: note,
          pitch: note,
          rating: "Leicht",
          day,
          stage: "Training",
          duration: 1800,
          spread: 0,
        })),
      }),
    );
    navigator.mediaDevices.getUserMedia = async () => {
      const ctx = new AudioContext(),
        out = ctx.createMediaStreamDestination(),
        osc = ctx.createOscillator();
      osc.frequency.value = 196;
      osc.connect(out);
      osc.start();
      await ctx.resume();
      if (window.phrase) {
        osc.frequency.setValueAtTime(207.65, ctx.currentTime + 1.55);
        osc.frequency.setValueAtTime(196, ctx.currentTime + 3.05);
      }
      window.track = out.stream.getAudioTracks()[0];
      return out.stream;
    };
  });
  await page.goto(process.env.APP_URL ?? "http://127.0.0.1:5173/");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.getByText("Weitere Optionen", { exact: true }).click();
  await click("Ton treffen");
  await click("Mikrofon starten");
  await page.locator(".track path").first().waitFor();
  const cursor = page.locator(".cursor");
  const fixed = (await cursor.boundingBox()).x;
  const measure = () =>
    page
      .locator(".beat")
      .evaluateAll((nodes) => nodes.map((n) => n.getBoundingClientRect().x));
  const before = await measure();
  await page.waitForTimeout(210);
  assert.equal((await cursor.boundingBox()).x, fixed);
  assert.notDeepEqual(await measure(), before);
  await page.screenshot({ path: "/tmp/training-live.png", fullPage: true });
  await click("Mikrofon stoppen");
  await click("Stimmprofil");
  await click("Tonfolge üben · G3 – G♯3 – G3");
  await click("Am Stück singen");
  await page.evaluate(() => (window.phrase = true));
  await click("Anhören und singen");
  await page.getByText("Zuerst nur zuhören").waitFor();
  await page.locator(".cursor i").waitFor();
  await page.waitForTimeout(980);
  await page.screenshot({ path: "/tmp/folge-live.png", fullPage: true });
  await page.getByText("Alle drei Töne getroffen.").waitFor();
  assert.equal(
    await page
      .locator(".partResults > div")
      .filter({ hasText: "Getroffen" })
      .count(),
    3,
  );
  assert.equal(await page.evaluate(() => window.track.readyState), "ended");
  await page.screenshot({ path: "/tmp/folge-result.png", fullPage: true });
  await click("Folge wiederholen");
  await page.getByText("Zuerst nur zuhören").waitFor();
  await click("Versuch stoppen");
  await click("Aufhören");
  assert.equal(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("stimmraum.profile.v1")).history.length,
    ),
    2,
  );
  assert.deepEqual(errors, []);
  console.log("Lane browser OK");
} finally {
  await browser.close();
}
