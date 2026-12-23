import { chromium, devices } from "playwright-core";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
const file = process.env.SPEECH_FILE;
const audio = file
  ? execFileSync("ffmpeg", [
      "-v",
      "error",
      "-i",
      file,
      "-t",
      "8",
      "-ac",
      "1",
      "-ar",
      "24000",
      "-f",
      "wav",
      "-",
    ]).toString("base64")
  : null;
try {
  const page = await browser.newPage({
    ...devices["iPhone 13"],
    viewport: { width: 320, height: 740 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(17500);
  await page.addInitScript((audio) => {
    let count = 0;
    navigator.mediaDevices.getUserMedia = async () => {
      const ctx = new AudioContext(),
        out = ctx.createMediaStreamDestination();
      const extend = count++ > 0;
      if (window.rise) {
        const osc = ctx.createOscillator();
        osc.frequency.setValueAtTime(165, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(247, ctx.currentTime + 5);
        osc.connect(out);
        osc.start();
      } else if (audio && !extend) {
        const src = ctx.createBufferSource();
        src.buffer = await ctx.decodeAudioData(
          Uint8Array.from(atob(audio), (c) => c.charCodeAt(0)).buffer,
        );
        src.connect(out);
        src.start(ctx.currentTime + 1.9);
      } else {
        const osc = ctx.createOscillator(),
          gain = ctx.createGain();
        osc.frequency.value = 110;
        gain.gain.value = 0;
        const start = ctx.currentTime + 1.9;
        for (let i = 0; i < (extend ? 4 : 30); i++) {
          gain.gain.setValueAtTime(0.002, start + i * 0.2);
          gain.gain.setValueAtTime(0, start + i * 0.2 + 0.1);
        }
        if (extend) gain.gain.setValueAtTime(0.002, start + 8.6);
        osc.connect(gain).connect(out);
        osc.start();
      }
      await ctx.resume();
      window.track = out.stream.getAudioTracks()[0];
      return out.stream;
    };
  }, audio);
  await page.goto(process.env.APP_URL ?? "http://127.0.0.1:5187/");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Stimmanalyse starten");
  await click("Mit Vorlesen beginnen");
  await click("Vorlesen starten");
  await page.getByText("Genug Sprechzeit").waitFor();
  await page.screenshot({ path: "/tmp/stimm-vorlesen.png" });
  const check = async () => {
    await page.getByRole("button", { name: "Weiter zum Gleiten" }).waitFor();
    assert.equal(await page.evaluate(() => window.track.readyState), "ended");
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    console.log(
      await page.locator(".speechTrace > div").innerText(),
      await page.locator(".basis").innerText(),
    );
  };
  await check();
  await page.screenshot({ path: "/tmp/stimm-3l1-reading.png", fullPage: true });
  const meter = await page
    .locator(".speechTrace path")
    .first()
    .getAttribute("d");
  assert.ok(meter.split("M").length > 20);
  const path = await page.locator(".speechTrace path").last().getAttribute("d");
  assert.ok(path.split("M").length >= 10);
  await click("Erneut versuchen");
  await page.getByText(/Am Morgen höre ich/).waitFor();
  await check();
  await click("Erneut versuchen");
  await page.getByText("Erkannte Sprechzeit").waitFor();
  await click("Versuch stoppen");
  assert.equal(await page.locator(".speechTrace").count(), 0);
  assert.equal(await page.evaluate(() => window.track.readyState), "ended");
  await click("Vorlesen überspringen");
  await page.evaluate(() => (window.rise = true));
  await click("Gleiten starten");
  await page.getByText(/Aufwärts habe ich dich gehört/).waitFor();
  assert.equal(
    await page.getByRole("button", { name: "Weiter zum Summen" }).count(),
    0,
  );
  assert.equal(await page.evaluate(() => window.track.readyState), "ended");
  await page.screenshot({ path: "/tmp/stimm-3l1-glide.png", fullPage: true });
  await click("Gleiten überspringen");
  await page.getByText("Deine Tonhöhe", { exact: true }).waitFor();
  assert.deepEqual(errors, []);
  console.log("Mobile speech, breaks, extension and cancel OK");
} finally {
  await browser.close();
}
