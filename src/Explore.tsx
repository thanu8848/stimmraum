import InputControl, { InputMeter } from "./InputControl";
import { calibrate, percentile, type InputFrame } from "./inputLevel";
import { useEffect, useRef, useState } from "react";
import { Mic } from "lucide-react";
import { Studio } from "./audio";
import { nameOf } from "./pitch";
import type { Sample } from "./analysis";
import { sampleBand, type Band } from "./voiceRange";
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
  finish: (band?: Band) => void;
}) {
  const [studio] = useState(() => new Studio());
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [samples, setSamples] = useState<Sample[]>([]);
  const [prompt, setPrompt] = useState("");
  const [adjusted, setAdjusted] = useState(false);
  const [result, setResult] = useState<Band>();
  const run = useRef(0),
    timer = useRef(0);
  const [extended, setExtended] = useState(false);
  const duration = glide ? 5000 : speechMs + (extended ? extraMs : 0);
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
          if (studio.frame) levels.push(studio.frame);
          const now = performance.now();
          const done = !glide && reading.append(studio.speechFrames);
          if (first === undefined) {
            if (glide ? note === undefined : !reading.trace.length) return;
            first = now;
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(
              fail,
              (glide ? 5000 : speechMs + extraMs) + 2500,
            );
          }
          if (glide) trace.push({ time: now - first, note, preview });
          const current = glide ? trace : reading.trace;
          setSamples([...current]);
          setExtended(reading.duration > speechMs);
          if (glide ? now - first < 5000 : !done) return;
          stop();
          setBusy(false);
          const band = sampleBand(current, glide);
          if (band) {
            if (!glide) {
              const result = calibrate(studio.quiet, levels);
              if (result.setting) {
                const applied = studio.applySensitivity(result.setting);
                setAdjusted(applied && result.setting.gain > 1.1);
              }
            }
            setResult(band);
          } else
            setError(
              glide
                ? "Noch keine klare Gleitbewegung. Du kannst direkt mit dem Summen weitermachen."
                : "Für die Sprechhöhe fehlt noch etwas klare Stimme. Lies den Text etwas langsamer oder gehe direkt zum Gleiten weiter.",
            );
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
        {((!busy && !samples.length) || glide) && (
          <p>
            {glide
              ? "Gleite auf „Uuu“ locker von tief nach hoch und zurück. Du kannst auch „Mmm“, „Maa“ oder „Mii“ nehmen. Bleib dort, wo es leicht geht."
              : "Bleib zuerst kurz still. Wenn „Jetzt vorlesen“ erscheint, sprich aus deinem normalen Abstand. Lies etwa acht Sekunden. Falls noch Sprechzeit fehlt, bekommst du einen kurzen Zusatzsatz."}
          </p>
        )}
        {!glide && (busy || !samples.length) && (
          <div className="basis">
            {extended
              ? "Am Morgen höre ich die Vögel vor meinem Fenster."
              : "Heute ist ein schöner Tag. Ich möchte meine Stimme kennenlernen und herausfinden, wie ich mit Freude singen kann."}
          </div>
        )}
        {busy && (
          <strong role="status">
            {samples.length
              ? (extended ? "Weiterlesen · noch " : "Noch ") +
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
        {glide && (busy || result) && (
          <PitchLane
            live={busy}
            samples={samples}
            cues={sequence([undefined], ["Uuu"], duration)}
          />
        )}
        {error && <p role="alert">{error}</p>}
        {result && (
          <div className="basis">
            {glide ? "Beim Gleiten erreicht" : "Beim Sprechen meist"} ·{" "}
            {nameOf(result.low)} – {nameOf(result.high)}
            {!glide && " · Mitte " + nameOf(result.middle)}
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
