import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 844 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(22000);
  await page.addInitScript(() => {
    localStorage.target = "55";
    window.accesses = 0;
    navigator.mediaDevices.getUserMedia = async () => {
      window.accesses++;
      const ctx = new AudioContext(),
        out = ctx.createMediaStreamDestination(),
        osc = ctx.createOscillator();
      osc.frequency.value = 880;
      osc.connect(out);
      osc.start();
      await ctx.resume();
      window.track = out.stream.getAudioTracks()[0];
      const start = ctx.currentTime + 9.4;
      osc.frequency.setValueAtTime(175, start);
      osc.frequency.setValueAtTime(220, start + 1.5);
      osc.frequency.setValueAtTime(330, start + 3);
      return out.stream;
    };
    const play = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (when, offset, length) {
      const data = this.buffer.getChannelData(0),
        rate = this.buffer.sampleRate;
      function hz(t) {
        let n = 0;
        for (
          let i = Math.round(t * rate) + 1;
          i < Math.round((t + 0.3) * rate);
          i++
        )
          if (data[i - 1] < 0 && data[i] >= 0) n++;
        return Math.round(n / 0.3);
      }
      window.check = {
        length,
        offset,
        duration: this.buffer.duration,
        delay: when - this.context.currentTime,
        tones: [hz(0.2), hz(1.7), hz(5.4)],
      };
      return play.call(this, when, offset, length);
    };
  });
  await page.goto(process.env.APP_URL ?? "http://127.0.0.1:5187/");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Song-Modus");
  await click("Zeile nachsingen");
  await click("Zeile starten");
  await page.getByText("Aufnahme läuft", { exact: false }).waitFor();
  await page.locator(".compare").waitFor();
  assert.equal(await page.evaluate(() => window.track.readyState), "ended");
  await page.screenshot({ path: "/tmp/stimm-compare.png", fullPage: true });
  await click("Meine Stimme");
  await page.locator(".listenState").waitFor();
  const data = await page.evaluate(() => window.check);
  console.log(data);
  assert.equal(data.duration, 6);
  assert.equal(data.length, 6);
  for (const [i, t] of [175, 220, 330].entries())
    assert.ok(Math.abs(data.tones[i] - t) < 6);
  await click("Stopp");
  await click("Klavier");
  await page.getByText(/Klavier · Hell · Ziel/).waitFor();
  await page.getByLabel("Abschnitt anhören").selectOption("word1");
  await click("Vergleichen");
  await page.getByText(/Klavier · wird · Ziel/).waitFor();
  await page.getByText(/Meine Stimme · wird · Ziel/).waitFor();
  const part = await page.evaluate(() => window.check);
  assert.equal(part.offset, 1.2);
  assert.equal(part.length, 1.2);
  assert.ok(Math.abs(part.delay - 1.7) < 0.03);
  await page.locator(".listenState").waitFor({ state: "hidden" });
  assert.equal(await page.evaluate(() => window.accesses), 1);
  await click("Aufnahme löschen");
  assert.equal(await page.locator(".compare").count(), 0);
  await click("Zur Auswahl");
  await page.getByLabel(/Gesang für den Hörvergleich/).uncheck();
  await click("Zeile starten");
  await page.locator(".wordResults").waitFor();
  assert.equal(await page.locator(".compare").count(), 0);
  assert.deepEqual(errors, []);
  console.log("Compare OK");
} finally {
  await browser.close();
}
