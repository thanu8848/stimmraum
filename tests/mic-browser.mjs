import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import assert from "node:assert/strict";
const root = process.argv[2];
const clip = root
  ? execFileSync("ffmpeg", [
      "-v",
      "error",
      "-ss",
      "19.226",
      "-i",
      join(root, "Audio", "vocadito_3.wav"),
      "-t",
      "0.8",
      "-ac",
      "1",
      "-ar",
      "48000",
      "-f",
      "wav",
      "-",
    ]).toString("base64")
  : null;
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
  page.setDefaultTimeout(12500);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript((audio) => {
    localStorage.setItem(
      "stimmraum.profile.v1",
      JSON.stringify({ start: 55, history: [] }),
    );
    window.step = 0;
    navigator.mediaDevices.getUserMedia = async () => {
      if (window.deny) throw Error();
      const ctx = new AudioContext(),
        out = ctx.createMediaStreamDestination(),
        gain = ctx.createGain();
      gain.connect(out);
      const i = window.step;
      gain.gain.value = i === 0 ? 0 : 0.22;
      if (audio && [1, 2, 6].includes(i)) {
        const src = ctx.createBufferSource();
        src.buffer = await ctx.decodeAudioData(
          Uint8Array.from(atob(audio), (c) => c.charCodeAt(0)).buffer,
        );
        src.loop = true;
        src.connect(gain);
        src.start();
        gain.gain.value = 1;
      } else {
        if (i === 1) gain.gain.value = 0.004;
        if (i === 2) gain.gain.value = 0.002;
        const osc = ctx.createOscillator();
        osc.frequency.value = i === 5 ? 300 : 196;
        if (i === 4 || i === 5)
          osc.frequency.exponentialRampToValueAtTime(
            i === 5 ? 196 : 300,
            ctx.currentTime + 5,
          );
        if (i === 3)
          for (let n = 0; n < 3; n++)
            gain.gain.setValueAtTime(0.22, 2 + n).setValueAtTime(0, 2.7 + n);
        osc.connect(gain);
        osc.start();
      }
      await ctx.resume();
      window.track = out.stream.getAudioTracks()[0];
      window.track.getSettings = () => ({ deviceId: "quiet-laptop" });
      return out.stream;
    };
  }, clip);
  await page.goto(process.env.APP_URL ?? "http://127.0.0.1:5187/");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const width = async () =>
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  const ended = async () =>
    assert.equal(await page.evaluate(() => window.track.readyState), "ended");
  const storage = () => page.evaluate(() => JSON.stringify(localStorage));
  const initial = await storage();
  await page.getByText("Weitere Optionen", { exact: true }).click();
  await click("Mikrofon testen");
  await width();
  await page.screenshot({ path: "/tmp/check-intro.png", fullPage: true });
  assert.equal(await page.getByRole("checkbox").isChecked(), false);
  await click("Test beginnen");
  await page.evaluate(() => (window.deny = true));
  await click("Messung starten");
  await page.getByRole("alert").waitFor();
  await page.evaluate(() => (window.deny = false));
  await click("Messung starten");
  await page.getByText("Start in 2").waitFor();
  await click("Messung stoppen");
  await ended();
  await click("Messung starten");
  await page.getByText("Ruhige Umgebung").waitFor();
  assert.equal(await page.getByRole("link").count(), 0);
  await click("Weiter");
  await click("Zur Startseite");
  await page.getByText("Weitere Optionen", { exact: true }).click();
  await click("Mikrofon testen");
  await page.getByRole("checkbox").check();
  await click("Test beginnen");
  for (let i = 0; i < 7; i++) {
    await page.evaluate((n) => (window.step = n), i);
    await click("Messung starten");
    if (i === 4) {
      await page.getByText("Ton erkannt").waitFor();
      await page.waitForTimeout(1700);
      await page.screenshot({ path: "/tmp/check-curve.png", fullPage: true });
    }
    await page.getByRole("link", { name: /WAV/ }).waitFor();
    await ended();
    await width();
    const result = await page.getByRole("status").innerText();
    console.log(i, result);
    if (i === 0) assert.match(result, /Ruhige/);
    if (!clip && i === 1)
      await page.getByText(/Empfindlichkeit für dieses Mikrofon/).waitFor();
    if (!clip && i === 2) assert.match(result, /Gut erkennbar/);
    if (i === 3) assert.match(result, /3 von 3/);
    if (i === 4) assert.match(result, /steigt/);
    if (i === 5) assert.match(result, /fällt/);
    if (i === 6) assert.match(result, /Tonhöhe beim Singen erkannt/);
    const len = await page.getByRole("link").evaluate(async (link) => {
      const buf = await (await fetch(link.href)).arrayBuffer();
      return (buf.byteLength - 44) / 2 / new DataView(buf).getUint32(24, true);
    });
    assert.equal(len, i === 0 || i === 6 ? 5 : 3);
    await click(i === 6 ? "Zur Auswertung" : "Weiter");
  }
  await width();
  await page.screenshot({ path: "/tmp/check-report.png", fullPage: true });
  await click("Summen ansehen");
  await click("Wiederholen");
  await page.getByText("Start in 2").waitFor();
  await click("Abbrechen");
  await ended();
  assert.equal(await storage(), initial);
  assert.deepEqual(errors, []);
  console.log("Mic browser OK");
} finally {
  await browser.close();
}
