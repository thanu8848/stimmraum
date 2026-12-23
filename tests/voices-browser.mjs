// Short, steady excerpts selected by reference F0, without pitch shifting.
// vocadito v3, Bittner et al., CC BY 4.0, doi:10.5281/zenodo.5578807.
import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import assert from "node:assert/strict";
const root = process.argv[2];
if (!root) throw Error("Pass the local vocadito folder as the first argument");
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [id, offset, note] of [
    [4, 1.115, 46],
    [3, 19.226, 54],
    [12, 13.862, 59],
    [37, 16.579, 66],
    [2, 3.065, 67],
    [22, 6.583, 63],
  ]) {
    const audio = execFileSync("ffmpeg", [
      "-v",
      "error",
      "-ss",
      String(offset),
      "-i",
      join(root, "Audio", "vocadito_" + id + ".wav"),
      "-t",
      "0.8",
      "-ac",
      "1",
      "-ar",
      "48000",
      "-f",
      "wav",
      "-",
    ]).toString("base64");
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    await page.addInitScript(
      ({ note, audio }) => {
        localStorage.target = String(note);
        navigator.mediaDevices.getUserMedia = async () => {
          const context = new AudioContext();
          const bytes = Uint8Array.from(atob(audio), (c) => c.charCodeAt(0));
          const src = context.createBufferSource();
          src.buffer = await context.decodeAudioData(bytes.buffer);
          src.loop = true;
          const out = context.createMediaStreamDestination();
          src.connect(out);
          src.start();
          await context.resume();
          window.track = out.stream.getAudioTracks()[0];
          return out.stream;
        };
      },
      { note, audio },
    );
    await page.goto(process.env.APP_URL ?? "http://127.0.0.1:5187/");
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    await page.getByText("Weitere Optionen", { exact: true }).click();
    await click("Ton treffen");
    await click("Mikrofon starten");
    await page.getByText("Getroffen!", { exact: true }).waitFor();
    await click("Mikrofon stoppen");
    assert.equal(await page.evaluate(() => window.track.readyState), "ended");
    console.log("Matched vocadito", id);
    await page.close();
  }
} finally {
  await browser.close();
}
