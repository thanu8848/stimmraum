import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const full = process.env.FULL === "1";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      if (window.deny) throw new Error("Denied");
      const ctx = new AudioContext(),
        out = ctx.createMediaStreamDestination(),
        osc = ctx.createOscillator();
      osc.frequency.value = 440 * 2 ** (((window.note ?? 55) - 69) / 12);
      if (window.phrase) {
        const entry =
          ctx.currentTime + (window.phrase.length === 4 ? 9.7 : 7.3);
        window.phrase.forEach((note, i) =>
          osc.frequency.setValueAtTime(
            440 * 2 ** ((note - 69) / 12),
            entry + i * 1.2,
          ),
        );
      }
      if (window.glide) {
        osc.frequency.setValueAtTime(165, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(247, ctx.currentTime + 2.5);
        osc.frequency.exponentialRampToValueAtTime(165, ctx.currentTime + 5);
      }
      const gain = ctx.createGain();
      // Every subsequent take is below the uncalibrated singing gate.
      gain.gain.value = 0.002;
      if (!window.track) {
        gain.gain.value = 0;
        gain.gain.setValueAtTime(0.002, ctx.currentTime + 1.85);
      }
      osc.connect(gain).connect(out);
      osc.start();
      await ctx.resume();
      window.track = out.stream.getAudioTracks()[0];
      window.track.getSettings = () => ({ deviceId: "same-quiet-mic" });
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
  await width();
  await click("Deine fünf Schritte");
  assert.equal(await page.getByRole("listitem").count(), 5);
  await width();
  await click("Deine fünf Schritte");
  assert.equal(await page.getByRole("listitem").count(), 0);
  await click("Stimmanalyse starten");
  const start = await page
    .getByRole("button", { name: "Mit Vorlesen beginnen" })
    .boundingBox();
  assert.ok(start && start.y + start.height <= page.viewportSize().height);
  await page.getByText("Was üben wir danach?").click();
  await width();
  await click("Zur Startseite");
  assert.equal(await profile(), null);
  await click("Stimmanalyse starten");
  await click("Mit Vorlesen beginnen");
  await click("Vorlesen starten");
  await page.getByText("Deine Sprechhöhe blieb fast gleich.").waitFor();
  await width();
  await click("Weiter zum Gleiten");
  await page.evaluate(() => (window.glide = true));
  await click("Gleiten starten");
  await page.getByText(/Empfindlichkeit erhöht/).waitFor();
  await page.getByText(/Jetzt nach oben/).waitFor();
  await page.getByText(/Jetzt zurück nach unten/).waitFor();
  await page.getByText("Beide Richtungen erkannt").waitFor();
  await width();
  await click("Weiter zum Summen");
  console.log("Quiet speech and glide OK");
  await page.evaluate(() => (window.glide = false));
  assert.equal(await profile(), null);
  for (let n = 0; n < 3; n++) {
    await click("Mikrofon starten");
    await click("Angenehm");
  }
  for (const next of ["Weiter zum Wort", "Zum Startton"]) {
    await click("Anhören und nachsingen");
    await click(next);
  }
  await page.getByText(/Dein Summton liegt in dem Bereich/).waitFor();
  await click("Bestätigen und Stimmbereich prüfen");
  await click("Runde beginnen");
  const sing = async (note, next) => {
    await page.evaluate((n) => (window.note = n), note);
    await click("Anhören und singen");
    await click("Leicht");
    await click(next);
  };
  if (full) {
    await sing(55, "Weiter");
    await sing(54, "Tiefe abschließen");
    await sing(55, "Weiter");
  }
  await sing(full ? 56 : 55, "Aufhören");
  await click("Weiter zum Gehörtest");
  console.log("Quiet hum, syllables and range OK");
  if (full) {
    const exact = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    for (let i = 0; i < 10; i++) {
      await exact("Anhören");
      await exact("Gleich");
      await exact(i === 9 ? "Weiter zu den Melodien" : "Nächste Aufgabe");
    }
    const phrases = [
      [54, 55, 56],
      [56, 55, 54],
      [54, 56, 54],
      [56, 54, 56],
      [54, 55, 55, 56],
      [56, 55, 55, 54],
      [54, 55, 56, 55],
      [55, 56, 55, 54],
    ];
    for (const [i, phrase] of phrases.entries()) {
      await page.evaluate((notes) => (window.phrase = notes), phrase);
      await exact("Vorspielen und nachsingen");
      await page.locator(".marks").waitFor();
      console.log("Quiet phrase", i + 1);
      await exact(
        i === 7 ? "Zur Auswertung" : i === 3 ? "Weiter zum Testlied" : "Weiter",
      );
    }
    await page.getByText("Deine Einstufung", { exact: true }).waitFor();
    assert.equal(await page.getByText(/Teilergebnis/).count(), 0);
  } else {
    await click("Hörtest hier beenden");
    await click("Vorspielen und nachsingen");
    await page.locator(".marks").waitFor();
    await click("Hier beenden und auswerten");
    await page.getByText(/Teilergebnis/).waitFor();
  }
  await width();
  await click("Übungstöne anhören");
  await page.getByRole("button", { name: "Übungstöne anhören" }).waitFor();
  assert.equal(await profile(), null);
  await click("Speichern und Training starten");
  const saved = JSON.parse(await profile());
  assert.equal(saved.report.partial, !full);
  if (full) {
    console.log(saved.report.counts);
    const { melody, song, blind } = saved.report.counts;
    assert.deepEqual(melody, { hit: 12, total: 12 });
    assert.deepEqual(song, { hit: 12, total: 12 });
    assert.deepEqual(blind, { hit: 4, total: 4 });
  }
  assert.equal(saved.exploration.speech.middle, 55);
  assert.ok(saved.exploration.speech.support.covered >= 4);
  assert.ok(saved.exploration.speech.support.ms >= 2500);
  assert.ok(saved.exploration.glide.high - saved.exploration.glide.low >= 4);
  assert.equal(saved.exploration.hum, 55);
  assert.ok(!JSON.stringify(saved.exploration).includes("samples"));
  assert.equal(saved.start, 55);
  assert.equal(saved.history.length, full ? 4 : 1);
  assert.equal(saved.report.byNote[0].note, full ? 54 : 55);
  await page.getByText(/Deine Übungstöne · /).waitFor();
  await click("Fühlt sich gut an");
  if (full) {
    // All quiz responses were "Gleich", so the coach should add ear practice.
    assert.equal(saved.report.tips[0].skill, "ear");
    await page.getByText(/Höraufgabe 1 von 2/).waitFor();
    await click("Aufgabe auslassen");
    await click("Aufgabe auslassen");
  }
  await page.getByText("Nachsingen · 1 von 4").waitFor();
  await click("Beenden");
  await click("Zur Startseite");
  await page.reload();
  await click("Stimmprofil");
  await page.getByText("Messwerte und Tonarten", { exact: true }).click();
  await page.getByText(/Dein Summton liegt in dem Bereich/).waitFor();
  await page.getByText(/Beim Nachsingen · Einstufung/).waitFor();
  await width();
  assert.deepEqual(JSON.parse(await profile()), saved);
  if (full) {
    await click("Zur Startseite");
    await click("Stimmanalyse starten");
  } else {
    await click("Einstufung wiederholen");
  }
  await click("Mit gespeichertem Startton weiter");
  await click("Ohne neue Messung");
  await click("Hörtest hier beenden");
  await click("Abbrechen");
  assert.deepEqual(JSON.parse(await profile()), saved);
  assert.deepEqual(errors, []);
  console.log("First placement through daily warmup and profile reload OK");
} finally {
  await browser.close();
}
