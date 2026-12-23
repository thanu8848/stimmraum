import InputControl, { InputMeter } from "./InputControl";
import { calibrate, percentile, type InputFrame } from "./inputLevel";
import { useEffect, useRef, useState } from "react";
import { Mic } from "lucide-react";
import { Studio } from "./audio";
import { nameOf } from "./pitch";
import type { Sample } from "./analysis";
import { sampleBand, type Band } from "./voiceRange";
import { sequence } from "./timeline";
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
  const duration = glide ? 5000 : 8000;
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
    let candidate: number | undefined;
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
          if (first === undefined) {
            if (note === undefined) {
              candidate = undefined;
              return;
            }
            if (!glide && (candidate === undefined || now - candidate > 100)) {
              candidate = now;
              return;
            }
            first = now;
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(fail, duration + 2500);
          }
          const time = now - first;
          trace.push({ time, note, preview });
          setSamples([...trace]);
          if (time < duration) return;
          stop();
          setBusy(false);
          const band = sampleBand(trace, glide);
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
                : "Signal hörbar, aber zu wenig klare Tonhöhe. Sprich in normalem Tempo und prüfe das gewählte Mikrofon.",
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
        {(!busy || glide) && (
          <p>
            {glide
              ? "Gleite auf „Uuu“ locker von tief nach hoch und zurück. Du kannst auch „Mmm“, „Maa“ oder „Mii“ nehmen. Bleib dort, wo es leicht geht."
              : "Bleib zuerst kurz still. Wenn „Jetzt vorlesen“ erscheint, sprich aus deinem normalen Abstand. Die acht Sekunden beginnen mit deiner Stimme."}
          </p>
        )}
        {!glide && (
          <div className="basis">
            Heute ist ein schöner Tag. Ich möchte meine Stimme kennenlernen und
            herausfinden, wie ich mit Freude singen kann.
          </div>
        )}
        {busy && (
          <strong role="status">
            {samples.length
              ? "Noch " + Math.ceil((duration - time) / 1000) + " Sekunden"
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
        {(busy || result) && (
          <PitchLane
            live={busy}
            samples={samples}
            cues={sequence([undefined], [glide ? "Uuu" : "Sprechen"], duration)}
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
              {result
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
