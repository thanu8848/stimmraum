import { lessonPlan } from "../src/lesson.ts";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const second = process.env.LESSON === "second";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
  });
  page.setDefaultTimeout(21000);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.stack);
  });
  await page.addInitScript((second) => {
    if (second && !localStorage.getItem("stimmraum.profile.v1"))
      localStorage.setItem(
        "stimmraum.profile.v1",
        JSON.stringify({
          start: 55,
          history: [],
          lessons: [
            {
              start: 55,
              day: "2020-01-01",
              focus: "up",
              feedback: "Übung",
              rotation: 0,
              row: 0,
              scores: [1, 2, 4, 4].map((total) => ({ total, hit: total })),
            },
          ],
        }),
      );
    window.requests = 0;
    navigator.mediaDevices.getUserMedia = async () => {
      window.requests++;
      if (window.deny) throw Error();
      const ctx = new AudioContext(),
        out = ctx.createMediaStreamDestination(),
        osc = ctx.createOscillator();
      osc.frequency.value = 196;
      osc.connect(out);
      osc.start();
      await ctx.resume();
      window.track = out.stream.getAudioTracks()[0];
      if (window.notes) {
        for (const [i, n] of window.notes.entries())
          osc.frequency.setValueAtTime(
            440 * 2 ** ((n - 69) / 12),
            ctx.currentTime +
              (window.notes.length === 4
                ? 9.7
                : window.notes.length === 3
                  ? 7.3
                  : 6.1) +
              1.2 * i,
          );
      }
      return out.stream;
    };
  }, second);
  await page.goto(process.env.APP_URL ?? "http://127.0.0.1:5187/");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const width = async () =>
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  const profile = () =>
    page.evaluate(() =>
      JSON.parse(localStorage.getItem("stimmraum.profile.v1")),
    );
  const initial = await profile();
  await page.screenshot({ path: "/tmp/stimm-home.png", fullPage: true });
  await page.setViewportSize({ width: 360, height: 800 });
  await page.screenshot({ path: "/tmp/stimm-mobile.png", fullPage: true });
  await width();
  if (second) await click("Training starten");
  else {
    await page.getByText("Weitere Optionen", { exact: true }).click();
    await click("Direkt ins Training starten");
  }
  await click("Heute pausieren");

  await click("Zur Startseite");
  assert.deepEqual(await profile(), initial);
  if (second) await click("Training starten");
  else {
    await page.getByText("Weitere Optionen", { exact: true }).click();
    await click("Direkt ins Training starten");
  }
  await page.evaluate(() => (window.deny = true));
  await click("Summen starten");
  await page.getByRole("alert").waitFor();
  await page.evaluate(() => (window.deny = false));
  await click("Summen starten");
  await page.getByText("G3", { exact: true }).first().waitFor();
  await click("Fühlt sich gut an");
  await width();
  if (second) {
    const before = await page.evaluate(() => window.requests);
    await click("Anhören");
    await click("Gleich");
    await click("Nächste Aufgabe");
    await click("Aufgabe auslassen");
    assert.equal(await page.evaluate(() => window.requests), before);
  }
  const phrase = second ? [56, 55, 55, 54] : [54, 55, 55, 56];
  const tasks = second
    ? [[55, 55], [56, 55], [56, 55, 56], phrase, phrase]
    : [[55], [54, 55], phrase, phrase];
  for (const [i, notes] of tasks.entries()) {
    await page
      .getByText("Nachsingen · " + (i + 1) + " von " + tasks.length)
      .waitFor();
    if (i === 0 && process.env.COACH === "1" && !second) {
      await page.evaluate(() => (window.notes = [54]));
      await click("Vorspielen und nachsingen");
      await page.getByText(/Setz beim nächsten Mal etwas höher/).waitFor();
      await width();
      await click("Stelle gezielt üben");
      await page.getByText("Den Zielton finden", { exact: true }).waitFor();
      await click("Zurück zum Versuch");
      await click("Stelle gezielt üben");
      await page.evaluate(() => (window.notes = [55, 55]));
      await click("Vorspielen und nachsingen");
      await page.getByText(/Alle Zieltöne getroffen/).waitFor();
      assert.deepEqual(await profile(), initial);
      await width();
      await page.evaluate(() => (window.notes = [55]));
      await click("Original erneut singen");
    } else {
      await page.evaluate((n) => (window.notes = n), notes);
      await click("Vorspielen und nachsingen");
    }
    await page.getByText("Erst zuhören", { exact: true }).waitFor();
    await page.getByText("Jetzt singen", { exact: true }).waitFor();
    if (i === 2)
      await page.screenshot({ path: "/tmp/stimm-melody.png", fullPage: true });
    await width();
    await page.locator(".marks").waitFor();
    if (i === 0 && process.env.COACH === "1" && !second)
      await page
        .getByText(/Nach der Zwischenübung · 1 von 1 getroffen/)
        .waitFor();
    assert.equal(await page.evaluate(() => window.track.readyState), "ended");
    assert.deepEqual(await profile(), initial);
    await width();
    await click(i === tasks.length - 1 ? "Training abschließen" : "Weiter");
    console.log("Training step", i + 1);
  }
  await page.getByText(/Im Stimmprofil auf diesem Gerät/).waitFor();
  const record = await profile();
  assert.equal(record.start, 55);
  assert.equal(record.lessons.length, second ? 2 : 1);
  if (second) assert.equal(record.lessons.at(-1).listening.total, 1);
  assert.deepEqual(
    record.lessons.at(-1).scores.map((s) => s.hit),
    second ? [2, 2, 3, 4, 4] : [1, 2, 4, 4],
  );
  const learning = record.lessons.at(-1).learning;
  assert.equal(learning.version, 1);
  assert.equal(learning.skills.song.hit, 4);
  assert.ok(JSON.stringify(learning).length < 600);
  assert.ok(
    JSON.stringify(record, (k, v) => (k === "learning" ? undefined : v))
      .length < 1000,
  );
  assert.ok(!JSON.stringify(record).includes("samples"));
  assert.equal(record.lessons.at(-1).byNote.length, 3);
  await page.getByText("Beim Nachsingen · Letzte Stunde").waitFor();
  await page
    .getByRole("button", { name: /Zeile [0-9]+ mit Klavier üben/ })
    .click();
  await page.getByText(/Deine Übezeile/).waitFor();
  await width();
  await click("Training");
  await page.reload();
  const next = lessonPlan(record, 55);
  assert.equal(next.focus, second ? "up" : "down");
  assert.equal(next.tasks.at(-1).blind, second);
  await page
    .getByRole("heading", {
      name: second ? "Ohne Tonbalken singen" : "Sicher nach unten singen",
    })
    .waitFor();
  await click("Stimmprofil");
  await page.getByText(/Trainingsverlauf/).click();
  await width();
  await click("Zur Startseite");
  await click("Noch einmal trainieren");
  await click("Summen starten");
  await page.waitForFunction(() => window.track.readyState === "live");
  await click("Beenden");
  await page.waitForFunction(() => window.track.readyState === "ended");
  assert.deepEqual(await profile(), record);
  await click("Zur Startseite");
  await click("Stimmprofil");
  await click("Profil löschen");
  await click("Endgültig löschen");
  assert.equal(await profile(), null);
  assert.deepEqual(errors, []);
  console.log("Training browser OK");
} finally {
  await browser.close();
}
