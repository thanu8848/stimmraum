import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 820 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(26000);
  await page.addInitScript(() => {
    localStorage.setItem(
      "stimmraum.profile.v1",
      JSON.stringify({
        start: 55,
        history: [],
        lessons: [
          {
            day: "2026-01-10",
            start: 55,
            focus: "up",
            priority: "duration",
            feedback: "Halte den Ton.",
            scores: [1, 2, 4, 4].map((total) => ({ total, hit: 1 })),
          },
        ],
      }),
    );
    navigator.mediaDevices.getUserMedia = async () => {
      const ctx = new AudioContext(),
        out = ctx.createMediaStreamDestination(),
        osc = ctx.createOscillator();
      osc.connect(out);
      osc.frequency.value = 196;
      osc.start();
      await ctx.resume();
      window.track = out.stream.getAudioTracks()[0];
      window.osc = osc;
      if (window.correct)
        osc.frequency.setValueAtTime(
          440 * 2 ** ((56 - 69) / 12),
          ctx.currentTime,
        );
      osc.frequency.setValueAtTime(
        440 * 2 ** ((54 - 69) / 12),
        ctx.currentTime + 15.1,
      );
      return out.stream;
    };
  });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const click = (name) => button(name).click();
  const width = async () =>
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  await page.goto(process.env.APP_URL ?? "http://127.0.0.1:5187/");
  await click("Alle meine Entchen · Zeile 2 üben");
  await page.getByText(/Halte den letzten Vokal/).waitFor();
  await page.screenshot({ path: "/tmp/stimm3d-ready.png", fullPage: true });
  await width();
  await click("Zeile starten");
  await page.getByText(/Hör zu · schwim/).waitFor();
  await page.getByText(/Sing · schwim/).waitFor();
  await page
    .getByRole("heading", { name: "1 von 5 messbaren Silben getroffen" })
    .waitFor();
  await width();
  assert.equal(await page.evaluate(() => window.track.readyState), "ended");
  const stored = () =>
    page.evaluate(
      () => JSON.parse(localStorage["stimmraum.profile.v1"]).songAttempts,
    );
  assert.equal((await stored()).length, 1);
  await click("Stelle gezielt üben");
  await page.getByRole("heading", { name: "Den Zielton finden" }).waitFor();
  await click("Zurück zum Versuch");
  await page.evaluate(() => (window.correct = true));
  await click("Zeile wiederholen");
  await page
    .getByRole("heading", { name: "5 von 5 messbaren Silben getroffen" })
    .waitFor();
  assert.equal((await stored()).length, 2);
  await click("Ganzes Lied üben");
  const select = page.getByLabel("Kostenlose Lieder");
  await select.selectOption("Twinkle, Twinkle, Little Star");
  assert.match(await page.locator(".lyrics").innerText(), /How I wonder/);
  await width();
  await click("Vorspielen");
  await page.getByText(/Hör zu · Twin/).waitFor();
  assert.equal(await page.locator(".cue").count(), 42);
  assert.equal(await page.locator(".currentWord").count(), 1);
  await click("Stoppen");
  for (const [title, opening] of [
    ["Backe, backe Kuchen", "Ba"],
    ["Der Mond ist aufgegangen", "Der"],
    ["Fuchs, du hast die Gans gestohlen", "Fuchs"],
    ["Kein schöner Land", "Kein"],
    ["Froh zu sein bedarf es wenig", "Froh"],
    ["Alle Vögel sind schon da", "Al"],
  ]) {
    await select.selectOption(title);
    await width();
    await click("Vorspielen");
    await page
      .locator(".currentWord")
      .filter({ hasText: new RegExp("^" + opening + "$") })
      .waitFor();
    await width();
    await click("Stoppen");
  }
  await select.selectOption("Ode an die Freude");
  await click("Zeile nachsingen");
  await click("Zeile 2");
  await width();
  await click("Vorspielen");
  await page.getByText(/Hör zu · Toch/).waitFor();
  await click("Stoppen");
  await click("Training");
  assert.deepEqual(errors, []);
  console.log("Songbook browser OK");
} finally {
  await browser.close();
}
