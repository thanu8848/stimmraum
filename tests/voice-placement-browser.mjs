import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 820 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(7500);
    await page.addInitScript(() => {
      const day = new Date().toLocaleDateString("sv-SE");
      const passages = [54, 53, 55].map((center) => ({
        center,
        step: 2,
        aligned: true,
        feel: center === 53 ? "Leicht" : "Unsicher",
        hits: 7,
        total: 8,
      }));
      localStorage["stimmraum.profile.v1"] ??= JSON.stringify({
        start: 54,
        history: [51, 52, 53, 54, 55, 56, 57].map((note) => ({
          note,
          target: note,
          pitch: note,
          rating: "Leicht",
          duration: 1600,
          day,
        })),
        comparisons: ["2020-01-01", day].map((day) => ({
          start: 54,
          passages,
          day,
        })),
        exploration: {
          day,
          hum: 54,
          speech: {
            low: 51,
            middle: 53,
            high: 55,
            support: { ms: 3500, covered: 5 },
          },
        },
      });
      navigator.mediaDevices.getUserMedia = async () => {
        const ctx = new AudioContext(),
          out = ctx.createMediaStreamDestination(),
          osc = ctx.createOscillator();
        osc.frequency.value = 185;
        osc.connect(out);
        osc.start();
        await ctx.resume();
        return out.stream;
      };
    });
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    const fits = async () =>
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    await page.goto(process.env.APP_URL ?? "http://127.0.0.1:5187/");
    await page.reload();
    await page.getByText(/Erste Übung auf F3/).waitFor();
    await click("Stimmprofil");
    await page.getByText("In Liedzeilen bestätigt").waitFor();
    await page.getByText(/Dein Summton liegt in deiner Sprechlage/).waitFor();
    await page.getByText(/Vorläufige Tendenz · Bariton/).waitFor();
    await fits();
    await click("Zur Startseite");
    await click("Training starten");
    await click("Summen starten");
    await page.getByText(/Wir beginnen einen Halbton tiefer/).waitFor();
    await click("Fühlt sich gut an");
    await page
      .getByText("Vom Summen zum Vokal", { exact: true })
      .first()
      .waitFor();
    assert.equal(await page.locator(".ruler .aim").textContent(), "F3");
    const bars = await page
      .locator(".cue")
      .evaluateAll((els) => els.map((el) => [el.textContent, el.style.top]));
    assert.deepEqual(bars, [
      ["Mmm", "50%"],
      ["Aa", "50%"],
    ]);
    await fits();
    await page.evaluate(() => {
      const k = "stimmraum.profile.v1";
      const p = JSON.parse(localStorage[k]);
      const good = { hit: 4, total: 4 };
      p.lessons = [
        "2020-01-02",
        "2020-01-03",
        new Date().toLocaleDateString("sv-SE"),
      ].map((day, i) => ({
        day,
        start: 54,
        focus: "down",
        feedback: "Test",
        rotation: i,
        scores: [good, good, good, good],
        learning: {
          version: 1,
          skills: { single: good, up: i === 2 ? good : { hit: 1, total: 4 } },
          steadyNotes: [54],
          control: { note: 54, mode: "manual", cents: 35 - i * 10 },
        },
      }));
      localStorage[k] = JSON.stringify(p);
    });
    await page.reload();
    await page.getByRole("heading", { name: "Aufwärts wechseln" }).waitFor();
    await click("Stimmprofil");
    await page.getByText(/Lernverlauf · 3 Übungstage/).click();
    await page.getByText(/zuvor 25 Cent, jetzt 15 Cent/).waitFor();
    await page.getByText(/Abweichung je Übungstag.*\(35\).*\(25\).*\(15\)/).waitFor();
    assert.deepEqual(
      await page
        .locator("tr")
        .filter({ hasText: "Aufwärts wechseln" })
        .locator("td")
        .allTextContents(),
      ["4/4", "2/8"],
    );
    await fits();
    assert.deepEqual(errors, []);
    console.log(width, "placement and adapted warm-up OK");
    await page.close();
  }
} finally {
  await browser.close();
}
