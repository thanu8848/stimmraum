import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 800 } });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    const day = new Date().toLocaleDateString("sv-SE");
    localStorage["stimmraum.profile.v1"] ??= JSON.stringify({
      start: 54,
      history: [52, 53, 54, 55, 56].map((note) => ({
        note,
        target: note,
        pitch: note,
        day,
        rating: "Leicht",
        duration: 1600,
      })),
    });
  });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto(process.env.APP_URL ?? "http://127.0.0.1:5187/");
  await click("Stimmanalyse starten");
  await click("Mit gespeichertem Startton weiter");
  await click("Ohne neue Messung zum Gehörtest");
  await click("Hörtest hier beenden");
  for (let i = 0; i < 8; i++) await click("Aufgabe auslassen");
  await page.getByText("Beginne in der Mitte").waitFor();
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await click("Vergleich überspringen");
  await click("Drei Tonarten vergleichen");
  await click("Vergleich überspringen");
  await click("Im Stimmprofil speichern");
  await page.reload();
  await click("Stimmprofil");
  await page.getByText("Deine Wohlfühllage ist noch offen").waitFor();
  assert.equal(await page.getByText(/Vorläufige Tendenz/).count(), 0);
  assert.deepEqual(errors, []);
  console.log("Integrated comparison, skip, storage and narrow display OK");
} finally {
  await browser.close();
}
