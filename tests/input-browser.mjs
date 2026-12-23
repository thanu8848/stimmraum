import { chromium, devices } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [name, settings] of [
    [
      "mobile",
      { ...devices["iPhone 13"], viewport: { width: 320, height: 740 } },
    ],
    ["desktop", { viewport: { width: 1280, height: 840 } }],
  ]) {
    const page = await browser.newPage(settings);
    page.setDefaultTimeout(11000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => {
      window.calls = [];
      navigator.mediaDevices.enumerateDevices = async () =>
        ["Laptop", "Headset"].map((label) => ({
          label,
          kind: "audioinput",
          deviceId: label,
        }));
      navigator.mediaDevices.getUserMedia = async ({ audio }) => {
        const device = audio.deviceId?.exact ?? "Headset";
        window.calls.push(device);
        const ctx = new AudioContext(),
          out = ctx.createMediaStreamDestination(),
          osc = ctx.createOscillator(),
          gain = ctx.createGain();
        osc.frequency.value = 196;
        gain.gain.value = 0;
        gain.gain.setValueAtTime(
          0.0017,
          ctx.currentTime + (window.calls.length === 1 ? 1.9 : 0),
        );
        osc.connect(gain).connect(out);
        osc.start();
        await ctx.resume();
        window.track = out.stream.getAudioTracks()[0];
        window.track.getSettings = () => ({ deviceId: device });
        return out.stream;
      };
    });
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    await page.goto(process.env.APP_URL ?? "http://127.0.0.1:5187/");
    await page.getByText("Weitere Optionen", { exact: true }).click();
    await click("Direkt ins Training starten");
    await click("Mikrofon einstellen");
    await page.getByLabel("Mikrofon auswählen").selectOption("Laptop");
    await click("Pegel prüfen");
    await page.getByText("Kurz still bleiben …").waitFor();
    await page.getByText("Tonhöhe erkannt").waitFor();
    assert.ok(
      await page
        .locator("dialog[open]")
        .evaluate((d) => d.scrollWidth <= d.clientWidth),
    );
    await page.screenshot({ path: "/tmp/stimm-input-" + name + ".png" });
    await page
      .getByText(/Empfindlichkeit für leise Stimmen angepasst/)
      .waitFor();
    assert.equal(await page.evaluate(() => window.track.readyState), "ended");
    await click("Schließen");
    await click("Summen starten");
    await page.getByText(/Empfindlichkeit erhöht/).waitFor();
    await page.getByText("Dein Startton heute").waitFor();
    assert.deepEqual(await page.evaluate(() => window.calls), [
      "Laptop",
      "Laptop",
    ]);
    await click("Mikrofon einstellen");
    await page.getByLabel("Mikrofon auswählen").selectOption("Headset");
    await click("Schließen");
    await click("Noch einmal summen");
    await page.getByText("Signal kommt an").waitFor();
    assert.equal(await page.getByText(/Empfindlichkeit erhöht/).count(), 0);
    await click("Versuch stoppen");
    assert.equal(await page.evaluate(() => window.track.readyState), "ended");
    await click("Mikrofon einstellen");
    await click("Pegel prüfen");
    await page.getByText("Kurz still bleiben …").waitFor();
    await click("Schließen");
    await page.waitForFunction(() => window.track.readyState === "ended");
    assert.equal(await page.evaluate(() => localStorage.length), 0);
    assert.deepEqual(errors, []);
    console.log(name, "Input switching, weak pitch, cancel OK");
    await page.close();
  }
} finally {
  await browser.close();
}
