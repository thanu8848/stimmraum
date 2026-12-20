import { useEffect, useRef, useState } from "react";
import { Mic, Volume2, Check, ArrowRight, AudioLines } from "lucide-react";
import { Studio } from "./audio";
import {
  alternative,
  type Echo,
  estimate,
  suggest,
  compareParts,
  type Sample,
  type Attempt,
} from "./analysis";
import { hz, nameOf } from "./pitch";
import "./guide.css";

type Step = "intro" | "hum" | "open" | "word" | "result";
type Mode = "ready" | "playing" | "request" | "listen" | "rate" | "review";
const steps: Step[] = ["intro", "hum", "open", "word", "result"];
const titles = {
  intro: "Dein erster Ton",
  hum: "Deine Tonhöhe",
  open: "Vom Summen zum Singen",
  word: "Ein Wort, ein Ton",
  result: "Dein Startton",
};

export default function Guide({
  initial,
  finish,
}: {
  initial: number;
  finish: (note?: number) => void;
}) {
  const [step, setStep] = useState<Step>("intro");
  const [mode, setMode] = useState<Mode>("ready");
  const [studio] = useState(() => new Studio());
  const run = useRef(0);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [pitch, setPitch] = useState(0);
  const [sound, setSound] = useState("Mmm");
  const [word, setWord] = useState("Ma");
  const [choice, setChoice] = useState(initial);
  const [options, setOptions] = useState<number[]>([]);
  const [message, setMessage] = useState("");
  const [progress, setProgress] = useState(0);
  const [signal, setSignal] = useState(false);
  const previous = useRef<Echo | undefined>(undefined);
  const [other, setOther] = useState<number>();
  const [difference, setDifference] = useState<number>();
  const hum = step === "hum",
    open = step === "open",
    intro = step === "intro",
    result = step === "result";
  const busy = ["playing", "request", "listen"].includes(mode);
  const count = attempts.length + 1;
  const parts = hum ? [sound, sound] : open ? ["Mmm", "Aaa"] : [word, word];
  const prompt = hum
    ? (sound === "Mmm"
        ? "Summe ein zufriedenes „Mmm“."
        : "Sing ein langes „Maaa“.") +
      " Bleib etwa drei Sekunden auf einer angenehmen Höhe."
    : open
      ? "Hör zu, summe den Ton nach und öffne bei „Aaa“ langsam den Mund."
      : "Sing beide Silben gleich hoch. Folge dem Wechsel auf dem Bildschirm.";

  function reset(text = "") {
    run.current++;
    studio.stop();
    setProgress(0);
    setSignal(false);
    setMode("ready");
    setMessage(text);
  }
  useEffect(() => {
    function hide() {
      if (document.hidden && busy)
        reset("Unterbrochen. Starte diesen Versuch erneut.");
    }
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, [busy]);
  useEffect(
    () => () => {
      run.current++;
      studio.stop();
    },
    [studio],
  );

  function go(next: Step) {
    reset();
    setStep(next);
  }

  async function start() {
    const id = ++run.current;
    setMessage("");
    try {
      if (!hum) {
        setMode("playing");
        await studio.play(choice);
        if (id !== run.current) return;
        if (result) {
          reset();
          return;
        }
      }
      setMode("request");
      const samples: Sample[] = [];
      let first: number | undefined, waiting: number | undefined;
      const started = await studio.start(
        (note) => {
          if (id !== run.current) return;
          const now = performance.now();
          waiting ??= now;
          if (first === undefined) {
            if (note === undefined) {
              if (now - waiting >= 5000)
                reset(
                  "Kein klarer Ton. Geh etwas näher ans Mikrofon und versuche es erneut.",
                );
              return;
            }
            first = now;
          }
          const time = now - first;
          samples.push({ time, note });
          setProgress(Math.min(time / 3000, 1));
          setSignal(note !== undefined);
          if (time < 3000) return;
          reset();
          if (hum) {
            const value = estimate(samples);
            if (value === undefined) {
              setMessage(
                "Noch zu wenig gleichmäßiger Ton. Versuche es in Ruhe noch einmal.",
              );
              return;
            }
            setPitch(value);
            setMode("rate");
          } else {
            const diff = compareParts(samples);
            if (diff === undefined) {
              setMessage(
                "Ich konnte nicht beide Teile klar erkennen. Versuche es erneut oder geh weiter.",
              );
              return;
            }
            const echo = { target: choice, pitch: estimate(samples) };
            setOther(alternative(previous.current, echo));
            previous.current = echo;
            setDifference(diff);
            setMode("review");
          }
        },
        () => {
          if (id === run.current)
            reset("Mikrofon getrennt. Bitte erneut starten.");
        },
      );
      if (started && id === run.current) setMode("listen");
    } catch (e) {
      if (id === run.current)
        reset(
          e instanceof Error && e.name === "NotAllowedError"
            ? "Erlaube den Mikrofonzugriff in den Website-Einstellungen oder übe direkt."
            : "Prüfe Mikrofon und Audioausgabe. Öffne Stimmraum über HTTPS oder localhost.",
        );
    }
  }
  function rate(comfort: string) {
    const next = [...attempts, { pitch, comfortable: comfort === "Angenehm" }];
    setAttempts(next);
    const proposed = suggest(next);
    if (next.length >= 3 && (proposed.length || next.length === 4)) {
      setOptions(proposed);
      setChoice(proposed[0] ?? initial);
      go(proposed.length ? "open" : "result");
      if (comfort === "Anstrengend")
        setMessage(
          "Mach eine Pause. Der letzte Ton wurde nicht berücksichtigt.",
        );
    } else
      reset(
        comfort === "Anstrengend"
          ? "Mach eine Pause. Dieser Ton zählt nicht für den Vorschlag."
          : next.length === 3
            ? "Noch kein eindeutiger Startton. Ein weiterer Versuch ist möglich."
            : "",
      );
  }
  const listening = mode === "listen";
  const cue =
    mode === "playing"
      ? "Hör zu …"
      : mode === "request"
        ? "Mikrofon erlauben …"
        : listening
          ? hum
            ? "Jetzt " + (sound === "Mmm" ? "summen" : "singen")
            : progress < 0.5
              ? "Erster Teil"
              : "Zweiter Teil"
          : "";
  const feedback =
    difference === undefined
      ? ""
      : Math.abs(difference) <= 0.35
        ? "Beide Teile lagen ähnlich hoch."
        : difference > 0
          ? "Der zweite Teil lag diesmal höher."
          : "Der zweite Teil lag diesmal tiefer.";
  return (
    <main className="guide">
      <div className="guideTop">
        <label>STIMMANALYSE</label>
        <button onClick={() => finish()}>
          {intro ? "Direkt üben" : "Abbrechen"}
        </button>
      </div>
      <div
        className="steps"
        aria-label={`Schritt ${steps.indexOf(step) + 1} von 5`}
      >
        {steps.map((s, i) => (
          <i key={s} className={i <= steps.indexOf(step) ? "filled" : ""} />
        ))}
      </div>
      <article>
        <small>
          {intro
            ? "Etwa 1–2 Minuten"
            : hum
              ? count === 4
                ? "Zusatzversuch"
                : `Versuch ${count} von 3`
              : "Schritt " + (steps.indexOf(step) + 1) + " von 5"}
        </small>
        <h1>{titles[step]}</h1>
        {intro ? (
          <>
            <p>
              Finde einen Ton, der sich für dich leicht anfühlt. Es gibt kein
              Richtig oder Falsch.
            </p>
            <div className="journey">
              {[
                ["Mmm", "Frei summen"],
                ["Mmm–Aa", "Öffnen"],
                ["Ma–ma", "Wort singen"],
              ].map(([a, b]) => (
                <div key={a}>
                  <strong>{a}</strong>
                  {b}
                </div>
              ))}
            </div>
            <button className="start" onClick={() => go("hum")}>
              Los geht’s <ArrowRight />
            </button>
            <small>
              Deine Stimme bleibt auf diesem Gerät. Nur der bestätigte Zielton
              wird gespeichert.
            </small>
          </>
        ) : result ? (
          <>
            <p>
              {!options.length
                ? "Kein eindeutiger Vorschlag. Wähle selbst einen angenehmen Ton."
                : options.includes(choice)
                  ? "Dieser Ton liegt nahe an deiner freien Tonhöhe. Fühlt er sich auch beim Singen angenehm an?"
                  : "Du hast den Ton angepasst. Fühlt er sich angenehm an?"}
            </p>
            {other !== undefined && other !== choice && (
              <button disabled={busy} onClick={() => setChoice(other)}>
                Zweimal nahe {nameOf(other)} gesungen · Ausprobieren
              </button>
            )}
            <div className="chosen">
              {nameOf(choice)} <em>{Math.round(hz(choice))} Hz</em>
            </div>
            <div className="buttons">
              <button
                disabled={busy || choice === 36}
                onClick={() => setChoice(choice - 1)}
              >
                Lieber tiefer
              </button>
              <button disabled={busy} className="hear" onClick={start}>
                <Volume2 size={18} />
                {busy ? "Hör zu …" : "Anhören"}
              </button>
              <button
                disabled={busy || choice === 84}
                onClick={() => setChoice(choice + 1)}
              >
                Lieber höher
              </button>
            </div>
            <button
              className="start"
              disabled={busy}
              onClick={() => finish(choice)}
            >
              <Check size={18} />
              Mit diesem Ton üben
            </button>
            <button
              disabled={busy}
              className="plain"
              onClick={() => go("open")}
            >
              Erneut nachsingen
            </button>
          </>
        ) : mode === "rate" ? (
          <>
            <p>Wie hat sich dieser Ton angefühlt?</p>
            <div className="orb">
              <AudioLines size={46} />
            </div>
            <div className="buttons">
              {["Angenehm", "Unsicher", "Anstrengend"].map((c) => (
                <button
                  key={c}
                  className={c === "Angenehm" ? "start" : ""}
                  onClick={() => rate(c)}
                >
                  {c}
                </button>
              ))}
            </div>
            <small>Nur angenehme Töne fließen in deinen Vorschlag ein.</small>
          </>
        ) : (
          <>
            <p>{prompt}</p>
            {!hum && (
              <small>
                Übungston · {nameOf(choice)} · {Math.round(hz(choice))} Hz
              </small>
            )}
            {open && options.length === 2 && !busy && mode === "ready" && (
              <div className="buttons">
                {options.map((n) => (
                  <button
                    key={n}
                    aria-pressed={choice === n}
                    onClick={() => setChoice(n)}
                  >
                    {nameOf(n)}
                  </button>
                ))}
              </div>
            )}
            <div
              className={"orb " + (signal ? "detected" : "")}
              style={{
                background: `conic-gradient(#7650eb ${progress * 360}deg,#eee9fc 0deg)`,
              }}
            >
              {hum ? (
                sound
              ) : (
                <div>
                  {parts.map((part, i) => (
                    <span
                      key={i}
                      className={
                        listening && Number(progress >= 0.5) === i
                          ? "current"
                          : ""
                      }
                    >
                      {part}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <div role="status">{mode === "review" ? feedback : cue}</div>
            {busy ? (
              <button onClick={() => reset()}>Versuch stoppen</button>
            ) : (
              <>
                {mode !== "review" && (
                  <button className="start" onClick={start}>
                    <Mic size={19} />
                    {hum ? "Mikrofon starten" : "Anhören und nachsingen"}
                  </button>
                )}
                {hum ? (
                  <button
                    className="plain"
                    onClick={() => {
                      reset();
                      setAttempts([]);
                      setSound(sound === "Mmm" ? "Maaa" : "Mmm");
                    }}
                  >
                    {sound === "Mmm" ? "Lieber „Maaa“ singen" : "Lieber summen"}
                    {attempts.length ? " · neu beginnen" : ""}
                  </button>
                ) : (
                  <>
                    {mode === "review" && (
                      <button onClick={() => reset()}>Wiederholen</button>
                    )}
                    {!open && (
                      <button
                        className="plain"
                        onClick={() => {
                          reset();
                          setWord(word === "Ma" ? "Mi" : "Ma");
                        }}
                      >
                        {word === "Ma"
                          ? "„Mimi“ ausprobieren"
                          : "„Mama“ ausprobieren"}
                      </button>
                    )}
                    <button
                      className={mode === "review" ? "start" : "plain"}
                      onClick={() => go(open ? "word" : "result")}
                    >
                      {mode === "review"
                        ? open
                          ? "Weiter zum Wort"
                          : "Zum Startton"
                        : "Überspringen"}
                    </button>
                  </>
                )}
              </>
            )}
          </>
        )}
        {message && <p role="alert">{message}</p>}
        {hum && message && (
          <button onClick={() => go("result")}>Ton selbst wählen</button>
        )}
      </article>
    </main>
  );
}
