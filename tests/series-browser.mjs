import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(26000);
  await page.addInitScript(() => {
    window.requests = 0;
    navigator.mediaDevices.getUserMedia = async () => {
      window.requests++;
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
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const text = (name) => page.getByText(name, { exact: true }).waitFor();
  const width = async () =>
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  const ended = async () =>
    assert.equal(await page.evaluate(() => window.track.readyState), "ended");
  await page.goto(process.env.APP_URL ?? "http://127.0.0.1:5187/");
  await page.getByText("Weitere Optionen", { exact: true }).click();
  await click("Direkt ins Training starten");
  await click("Summen starten");
  await click("Fühlt sich gut an");
  await click("Automatisch üben");
  await text("Erst zuhören");
  await width();
  await page.screenshot({ path: "/tmp/stimm3e-series.png", fullPage: true });
  assert.equal(await page.locator(".cue").count(), 2);
  await text("Jetzt singen");
  await page.getByText(/Weiter in/).waitFor();
  await click("Pausieren");
  await ended();
  await page.waitForTimeout(3300);
  assert.equal(await page.evaluate(() => window.requests), 2);
  await click("Fortsetzen");
  await text("Erst zuhören");
  assert.equal(await page.locator(".cue").count(), 0);
  for (const label of [
    "Klavier vorab, dann nur Text",
    "Nur Startton und Text",
    "Frei nach drei Klicks",
  ]) {
    await text(label);
    await text("Jetzt singen");
    await width();
    assert.equal(await page.locator(".lane").count(), 0);
    console.log(label);
  }
  await text("Ein kleiner Schritt nach oben");
  await text("Erst zuhören");
  assert.equal(await page.evaluate(() => window.requests), 3);
  await click("Serie beenden");
  await ended();
  await text("Nachsingen · 2 von 4");
  await click("Beenden");
  await click("Zur Startseite");
  await click("Song-Modus");
  for (const name of [
    "Frère Jacques",
    "O Tannenbaum",
    "Auld Lang Syne",
    "Hänschen klein",
    "Mary Had a Little Lamb",
    "Jingle Bells",
    "Backe, backe Kuchen",
    "Der Mond ist aufgegangen",
    "Fuchs, du hast die Gans gestohlen",
    "Kein schöner Land",
    "Froh zu sein bedarf es wenig",
    "Alle Vögel sind schon da",
  ]) {
    await page.getByLabel("Kostenlose Lieder").selectOption(name);
    await width();
    await click("Automatisch üben");
    await text("Erst zuhören");
    await page.getByText(/Zeilen 1–2/).waitFor();
    await width();
    await click("Serie beenden");
    await ended();
  }
  assert.deepEqual(errors, []);
  console.log("Series browser OK");
} finally {
  await browser.close();
}
