import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { today } from "../src/rangeAnalysis.ts";
import { report, evaluate } from "../src/assessment.ts";

const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
  page.setDefaultTimeout(15500);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const cues = [54, 56].map((note, i) => ({
    note,
    label: "Ma",
    start: i * 1200,
    duration: 1200,
    row: 0,
  }));
  const missed = evaluate(
    cues,
    Array.from({ length: 60 }, (_, i) => ({
      time: i * 40,
      note: i < 30 ? 54 : 55,
    })),
  );
  const profile = {
    start: 55,
    history: [54, 55, 56].map((note) => ({
      note,
      target: note,
      rating: "Leicht",
      duration: 1600,
      day: today(),
    })),
    report: report(
      55,
      [54, 55, 56],
      { hit: 4, total: 4 },
      [],
      [missed, missed],
    ),
  };
  await page.addInitScript((p) => {
    localStorage["stimmraum.profile.v1"] = JSON.stringify(p);
    localStorage["stimmraum.instrument"] = "Gitarre";
    navigator.mediaDevices.getUserMedia = async () => {
      const ctx = new AudioContext(),
        out = ctx.createMediaStreamDestination(),
        osc = ctx.createOscillator(),
        gain = ctx.createGain();
      gain.gain.value = 0.05;
      osc.frequency.value = 196;
      if (window.change) {
        osc.frequency.value = 185;
        osc.frequency.setValueAtTime(196, ctx.currentTime + 7.3);
      }
      osc.connect(gain).connect(out);
      osc.start();
      await ctx.resume();
      return out.stream;
    };
  }, profile);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto(process.env.APP_URL ?? "http://127.0.0.1:5187/");
  await click("Training starten");
  await click("Summen starten");
  await page.getByText(/Diesen Wechsel üben wir gezielt/).waitFor();
  await click("Fühlt sich gut an");
  await click("Vorspielen und nachsingen");
  await click("Weiter");
  await page.getByText("Dein Tonwechsel", { exact: true }).waitFor();
  await page.evaluate(() => (window.change = true));
  await click("Vorspielen und nachsingen");
  await page
    .getByRole("status")
    .filter({ hasText: /Der Schritt war zu klein/ })
    .waitFor();
  await click("Stelle gezielt üben");
  await page.getByText("Den Tonwechsel üben", { exact: true }).waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Repeated change from profile, personalized second task and immediate correction OK",
  );
} finally {
  await browser.close();
}
