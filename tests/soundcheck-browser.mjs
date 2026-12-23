import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "audioSession", {
      value: { type: "auto" },
    });
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (destination, ...args) {
      if (
        destination === this.context.destination &&
        this instanceof GainNode
      ) {
        if (!window.meter || window.meter.context !== this.context)
          window.meter = this.context.createAnalyser();
        connect.call(this, window.meter);
      }
      return connect.call(this, destination, ...args);
    };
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
  const width = async () =>
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );

  const preview = async (name) => {
    await click(name);
    await page.waitForFunction(
      () => {
        if (
          navigator.audioSession.type !== "playback" ||
          !window.meter ||
          meter.context.state !== "running"
        )
          return false;
        const samples = new Float32Array(meter.fftSize);
        meter.getFloatTimeDomainData(samples);
        return samples.some((v) => Math.abs(v) > 0.03);
      },
      null,
      { timeout: 3500 },
    );
    await page.getByRole("button", { name }).waitFor();
    assert.equal(
      await page.evaluate(() => navigator.audioSession.type),
      "auto",
    );
  };
  await click("Stimmanalyse starten");
  await preview("Klavierton testen");
  await width();
  await click("Los geht");
  await preview("Beispiel anhören");
  assert.equal(await page.evaluate(() => !!window.track), false);
  await click("Mikrofon starten");
  await click("Zurück");
  await page.waitForFunction(
    () => !window.track || window.track.readyState === "ended",
  );
  await click("Los geht");
  await click("Mikrofon starten");
  await preview("Meinen Ton am Klavier hören");
  await click("Angenehm");
  await click("Zurück");
  await page.getByText(/Summen 1 von 3/).waitFor();
  await click("Weiter ohne Summen");
  await click("Zurück");
  await click("Weiter ohne Summen");
  await click("Bestätigen und Stimmbereich prüfen");
  await click("Zurück zum Startton");
  await click("Bestätigen und Stimmbereich prüfen");
  await click("Ohne neue Messung");
  await click("Aufgabe auslassen");
  await click("Zurück zur vorigen Höraufgabe");
  await click("Zurück zum Stimmbereich");
  await click("Ohne neue Messung");
  await click("Hörtest hier beenden");
  await click("Aufgabe auslassen");
  await click("Zurück zur letzten Aufgabe");
  await click("Zurück zum Gehörtest");
  await width();
  await click("Abbrechen");
  assert.equal(await profile(), null);
  assert.deepEqual(errors, []);
  console.log("Piano signal, microphone and back navigation OK");
} finally {
  await browser.close();
}
