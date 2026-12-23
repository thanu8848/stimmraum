import InputControl, { InputMeter } from "./InputControl";
import { calibrate, percentile, type InputFrame } from "./inputLevel";
import { useEffect, useRef, useState } from "react";
import { Mic } from "lucide-react";
import { Studio } from "./audio";
import { nameOf } from "./pitch";
import type { Sample } from "./analysis";
import {
  analyzeGlide,
  glideMs,
  readingBand,
  speechDescription,
  type SpeechBand,
} from "./voiceRange";
import { sequence } from "./timeline";
import SpeechTrace from "./SpeechTrace";
import { speechMs, extraMs, Reading } from "./speech";
import PitchLane from "./PitchLane";

export default function Explore({
  glide,
  back,
  exit,
  finish,
}: {
  glide: boolean;
  back: () => void;
  exit: () => void;
  finish: (band?: SpeechBand) => void;
}) {
  const [studio] = useState(() => new Studio());
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [samples, setSamples] = useState<Sample[]>([]);
  const [prompt, setPrompt] = useState("");
  const [adjusted, setAdjusted] = useState(false);
  const [result, setResult] = useState<SpeechBand>();
  const speech = result && !glide ? speechDescription(result) : undefined;
  const run = useRef(0),
    timer = useRef(0);
  const [extended, setExtended] = useState(false);
  const duration = glide ? glideMs : speechMs + (extended ? extraMs : 0);
  const time = samples.at(-1)?.time ?? 0;
  function stop() {
    ++run.current;
    window.clearTimeout(timer.current);
    studio.stop();
  }
  function cancel(message = "") {
    stop();
    setBusy(false);
    setError(message);
    setSamples([]);
    setExtended(false);
  }
  useEffect(() => {
    window.scrollTo(0, 0);
    function hide() {
      if (document.hidden && busy)
        cancel("Unterbrochen. Versuche es noch einmal.");
    }
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, [busy]);
  useEffect(() => () => stop(), []);
  async function listen() {
    cancel();
    setResult(undefined);
    setBusy(true);
    setAdjusted(false);
    setPrompt("Mikrofon freigeben …");
    const levels: InputFrame[] = [];
    const id = run.current,
      trace: Sample[] = [];
    let first: number | undefined;
    const reading = new Reading();
    const fail = () => {
      if (run.current === id)
        cancel("Prüfe den Mikrofonzugriff oder überspringe diesen Schritt.");
    };
    timer.current = window.setTimeout(fail, 25000);
    try {
      const ok = await studio.start(
        (note, preview) => {
          if (run.current !== id || studio.measuringRoom) return;
          setPrompt(glide ? "Jetzt gleiten" : "Jetzt vorlesen");
          const now = performance.now();
          const done = !glide && reading.append(studio.speechFrames);
          if (first === undefined) {
            if (glide ? note === undefined : !reading.trace.length) {
              if (studio.frame) levels.push(studio.frame);
              return;
            }
            levels.length = 0;
            first = now;
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(
              fail,
              (glide ? glideMs : speechMs + extraMs) + 2500,
            );
          }
          if (studio.frame) levels.push(studio.frame);
          if (glide) trace.push({ time: now - first, note, preview });
          const current = glide ? trace : reading.trace;
          setSamples([...current]);
          setExtended(reading.duration > speechMs);
          if (glide ? now - first < glideMs : !done) return;
          stop();
          setBusy(false);
          if (glide) {
            const { band, up, down } = analyzeGlide(current);
            if (band) setResult(band);
            else
              setError(
                up && !down
                  ? "Aufwärts habe ich dich gehört. Gleite nach der Hälfte wieder locker nach unten."
                  : down && !up
                    ? "Abwärts habe ich dich gehört. Beginne etwas tiefer und gleite zuerst nach oben."
                    : "Der Bogen war noch nicht durchgehend erkennbar. Verbinde beide Richtungen auf einem lockeren „Uuu“ oder überspringe den Schritt.",
              );
            return;
          }
          const band = readingBand(current);
          const { setting, message } = calibrate(
            studio.quiet,
            levels,
            "speech",
          );
          if (!setting || !band) {
            setError(
              !setting
                ? message
                : "Ich habe nur einzelne Stellen klar gehört. Lies beide Sätze in deinem normalen Tempo oder überspringe das Vorlesen.",
            );
            return;
          }
          const applied = studio.applySensitivity(setting);
          setAdjusted(applied && setting.gain > 1.1);
          setResult(band);
        },
        fail,
        glide ? "sing" : "speech",
      );
      if (ok && run.current === id) {
        setPrompt(glide ? "Jetzt gleiten" : "Kurz still bleiben …");
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => {
          if (run.current === id) {
            const peak = percentile(
              levels.map((f) => f.rms),
              0.9,
            );
            cancel(
              peak < 0.00032
                ? "Fast kein Eingangssignal. Prüfe unter „Mikrofon einstellen“, welcher Eingang aktiv ist."
                : peak < studio.sensitivity.floor * 3
                  ? "Hintergrund zu laut. Bleib bis zum Startsignal still und versuche es erneut."
                  : "Das Mikrofon hört etwas, aber die Tonhöhe bleibt unklar. Prüfe den Pegel und den Eingang.",
            );
          }
        }, 8000);
      }
    } catch {
      fail();
    }
  }
  return (
    <main className="guide">
      <div className="guideTop">
        <label>1/5 · STIMME KENNENLERNEN</label>
        <button onClick={exit}>Abbrechen</button>
      </div>
      <button className="stepBack" onClick={back}>
        Zurück
      </button>
      <article>
        <small className="counts">
          Freie Stimme · {glide ? "2 von 2" : "1 von 2"} · {duration / 1000}{" "}
          Sekunden
        </small>
        <h1>{glide ? "Lass die Stimme gleiten" : "Lies ganz natürlich vor"}</h1>
        {!busy && !result && (
          <p>
            {glide
              ? "Gleite auf „Uuu“ erst 2,5 Sekunden nach oben und dann 2,5 Sekunden zurück. Bleib in deiner bequemen Lage."
              : "Bleib zuerst kurz still. Wenn „Jetzt vorlesen“ erscheint, sprich aus deinem normalen Abstand. Lies etwa acht Sekunden. Falls noch Sprechzeit fehlt, bekommst du einen kurzen Zusatzsatz."}
          </p>
        )}
        {!glide && !result && (
          <div className="basis">
            {extended
              ? "Am Morgen höre ich die Vögel vor meinem Fenster."
              : "Heute ist ein schöner Tag. Ich möchte meine Stimme kennenlernen und herausfinden, wie ich mit Freude singen kann."}
          </div>
        )}
        {busy && (
          <strong role="status">
            {samples.length
              ? glide
                ? time < glideMs / 2
                  ? "Jetzt nach oben ↗"
                  : "Jetzt zurück nach unten ↘"
                : (extended ? "Weiterlesen · noch " : "Noch ") +
                  Math.ceil((duration - time) / 1000) +
                  " s"
              : prompt}
          </strong>
        )}
        {busy && <InputMeter studio={studio} />}
        {adjusted && (
          <small>
            Die Empfindlichkeit wurde für die nächsten Übungen mit diesem
            Mikrofon erhöht.
          </small>
        )}
        {!glide && samples.length > 0 && (
          <SpeechTrace samples={samples} duration={duration} live={busy} />
        )}
        {glide && (busy || samples.length > 0) && (
          <PitchLane
            live={busy}
            samples={samples}
            cues={sequence(
              [undefined, undefined],
              ["Aufwärts", "Abwärts"],
              glideMs / 2,
            )}
          />
        )}
        {error && <p role="alert">{error}</p>}
        {result && (
          <div className="basis freeResult">
            <strong>
              {glide ? "Beide Richtungen erkannt" : speech?.quality}
            </strong>
            {speech && <span>{speech.variation}</span>}
            <small>
              {glide ? "Beim Gleiten" : "Beim Sprechen meist"} ·{" "}
              {nameOf(result.low)}
              {result.high !== result.low && " – " + nameOf(result.high)}
              {!glide && " · Mitte " + nameOf(result.middle)}
            </small>
          </div>
        )}
        <small>
          {glide
            ? "Das zeigt einen Ausschnitt deiner Stimme. Deine bequeme Lage prüfen wir anschließend beim Singen."
            : "Deine Sprechhöhe gibt uns einen ersten Vergleichswert. Sie legt deine Singstimme nicht fest."}
        </small>
        {busy ? (
          <button onClick={() => cancel()}>Versuch stoppen</button>
        ) : (
          <>
            {result && (
              <button className="start" onClick={() => finish(result)}>
                {glide ? "Weiter zum Summen" : "Weiter zum Gleiten"}
              </button>
            )}
            <button className={result ? "" : "start"} onClick={listen}>
              <Mic size={17} />
              {result || samples.length
                ? "Erneut versuchen"
                : glide
                  ? "Gleiten starten"
                  : "Vorlesen starten"}
            </button>
            <InputControl />
            <button className="plain" onClick={() => finish()}>
              {glide ? "Gleiten überspringen" : "Vorlesen überspringen"}
            </button>
          </>
        )}
      </article>
    </main>
  );
}
