import InstrumentChoice, { useInstrument } from "./InstrumentChoice";
import InputControl, { InputMeter } from "./InputControl";
import Explore from "./Explore";
import {
  compareHum,
  type Band,
  type SpeechBand,
  type Exploration,
} from "./voiceRange";
import { today } from "./rangeAnalysis";
import { useEffect, useRef, useState } from "react";
import { Mic, Volume2, Check, ArrowRight } from "lucide-react";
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
import { sequence } from "./timeline";
import PitchLane from "./PitchLane";
import { assessParts, focus, type Parts } from "./analysis";

type Step = "intro" | "hum" | "open" | "word" | "result";
type Mode = "ready" | "playing" | "request" | "listen" | "rate" | "review";

const titles = {
  intro: "Deine Einstufung",
  hum: "Deine Tonhöhe",
  open: "Vom Summen zum Singen",
  word: "Ein Wort, ein Ton",
  result: "Dein Startton",
};

export default function Guide({
  initial,
  onboarding,
  existing,
  direct,
  finish,
}: {
  initial: number;
  onboarding?: boolean;
  existing?: boolean;
  direct: () => void;
  finish: (
    note?: number,
    single?: import("./assessment").Single,
    exploration?: Exploration,
  ) => void;
}) {
  const [explore, setExplore] = useState<"speech" | "glide">();
  const [speech, setSpeech] = useState<SpeechBand>(),
    [glide, setGlide] = useState<Band>();
  const soundName = useInstrument();
  const [step, setStep] = useState<Step>("intro");
  const [mode, setMode] = useState<Mode>("ready");
  const [studio] = useState(() => new Studio());
  const run = useRef(0);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [trace, setTrace] = useState<Sample[]>([]);
  const [scores, setScores] = useState<{ open?: Parts; word?: Parts }>({});
  const [pitch, setPitch] = useState(0);
  const [sound, setSound] = useState("Mmm");
  const [word, setWord] = useState("Ma");
  const [choice, setChoice] = useState(initial);
  const [options, setOptions] = useState<number[]>([]);
  const humNote = sound === "Mmm" ? options[0] : undefined;
  const comparison = compareHum(speech, humNote);
  const [message, setMessage] = useState("");
  const [progress, setProgress] = useState(0);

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
      " Bleib drei Sekunden auf einer angenehmen Höhe. Hier gibt es noch keinen Zielton."
    : open
      ? "Summe 1,5 Sekunden. Öffne bei Balken 2 den Mund und sing 1,5 Sekunden „Aaa“."
      : "Halte jede Silbe 1,5 Sekunden auf derselben Höhe. Wechsle, wenn Balken 2 aufleuchtet.";

  const scored = [...(scores.open ?? []), ...(scores.word ?? [])];
  const valid = scored.filter(Boolean);
  const hitCount = valid.filter((r) => r?.verdict === "Getroffen").length;
  const basis = attempts
    .filter((a) => a.comfortable)
    .map((a) => Math.round(hz(a.pitch)) + " Hz")
    .join(" · ");
  function reset(text = "") {
    setTrace([]);
    run.current++;
    studio.stop();
    setProgress(0);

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

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);
  function back() {
    if (result) return go(options.length ? "word" : "hum");
    if (step === "word") {
      setScores((old) => ({ open: old.open }));
      setOther(undefined);
      previous.current = undefined;
      return go("open");
    }
    if (mode === "rate") return go("hum");
    if (attempts.length) {
      setAttempts((old) => old.slice(0, -1));
      setScores({});
      setOther(undefined);
      previous.current = undefined;
      setOptions([]);
      return go("hum");
    }
    go("intro");
  }

  function go(next: Step) {
    reset();
    setStep(next);
  }

  async function start() {
    setTrace([]);
    if (open || step === "word")
      setScores((old) => ({ ...old, [step]: undefined }));
    const id = ++run.current;
    setMessage("");
    try {
      if (!hum) {
        setMode("playing");
        if (result) await studio.play(choice);
        else await studio.playSequence(sequence([choice, choice], parts, 1500));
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
        (note, preview) => {
          if (id !== run.current) return;
          const now = performance.now();
          waiting ??= now;
          if (first === undefined) {
            if (note === undefined) {
              if (now - waiting >= 5000)
                reset(
                  "Kein klarer Ton. Prüfe den Eingang und den Pegel unter „Mikrofon einstellen“.",
                );
              return;
            }
            first = now;
          }
          const time = now - first;
          samples.push({ time, note, preview });
          setTrace([...samples]);
          setProgress(Math.min(time / 3000, 1));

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
            setTrace(samples);
            setPitch(value);
            setMode("rate");
          } else {
            const diff = compareParts(samples);
            setTrace(samples);
            setScores((old) => ({
              ...old,
              [step]: assessParts(samples, choice),
            }));
            if (diff === undefined) {
              setDifference(undefined);
              setMode("review");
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
              ? "Jetzt " + parts[0] + " · 1 von 2"
              : "Jetzt " + parts[1] + " · 2 von 2"
          : "";
  const feedback =
    difference === undefined
      ? ""
      : Math.abs(difference) <= 0.35
        ? "Beide Teile lagen ähnlich hoch."
        : difference > 0
          ? "Der zweite Teil lag diesmal höher."
          : "Der zweite Teil lag diesmal tiefer.";
  if (explore)
    return (
      <Explore
        key={explore}
        glide={explore === "glide"}
        back={() => setExplore(explore === "glide" ? "speech" : undefined)}
        exit={() => finish()}
        finish={(band) => {
          if (explore === "speech") {
            setSpeech(band);
            setExplore("glide");
          } else {
            setGlide(band);
            setExplore(undefined);
            go("hum");
          }
        }}
      />
    );
  return (
    <main className="guide">
      <div className="guideTop">
        <label>1/5 · STARTTON</label>
        <button onClick={() => (intro ? direct() : finish())}>
          {intro
            ? onboarding
              ? "Direkt zum Training"
              : "Direkt üben"
            : "Abbrechen"}
        </button>
      </div>
      {!intro && (
        <button className="stepBack" onClick={back}>
          Zurück
        </button>
      )}
      <div className="steps" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((i) => (
          <i
            key={i}
            className={
              i <=
              (intro
                ? 0
                : hum
                  ? Math.min(count, 3)
                  : open
                    ? 4
                    : step === "word"
                      ? 5
                      : 5)
                ? "filled"
                : ""
            }
          />
        ))}
      </div>
      <article className={intro ? "introCard" : undefined}>
        <small className="counts">
          {intro
            ? "Startton · 5 Durchgänge · ca. 2 Minuten"
            : hum
              ? "Übung 1 von 3 · " +
                (count === 4 ? "Zusatzversuch" : "Summen " + count + " von 3")
              : open
                ? "Übung 2 von 3 · Durchgang 4 von 5"
                : result
                  ? "Auswertung · " +
                    valid.length +
                    " von 4 Abschnitten messbar"
                  : "Übung 3 von 3 · Durchgang 5 von 5"}
        </small>
        <h1>{titles[step]}</h1>
        {intro ? (
          <>
            <p>
              Lies kurz vor und lass deine Stimme gleiten. Beim Summen und
              Nachsingen finden wir den Ton, der dir leichtfällt.
            </p>
            <button
              className="start"
              onClick={() => {
                setSpeech(undefined);
                setGlide(undefined);
                setExplore("speech");
              }}
            >
              Mit Vorlesen beginnen <ArrowRight />
            </button>
            <button
              onClick={() => {
                setSpeech(undefined);
                setGlide(undefined);
                go("hum");
              }}
            >
              Los geht’s · direkt summen
            </button>
            <div className="soundSetup">
              <InputControl />
              <Preview
                key="intro"
                note={initial}
                label={
                  soundName === "Klavier"
                    ? "Klavierton testen"
                    : "Gitarrenton testen"
                }
                choose
              />
            </div>
            <details className="introPlan">
              <summary>Was üben wir danach?</summary>
              {onboarding && (
                <small>
                  Für dein Training prüfen wir getrennt, welche Töne dir
                  leichtfallen und wie genau du sie nach Gehör triffst.
                </small>
              )}
              <div className="journey">
                {[
                  ["3 × Mmm", "Frei summen"],
                  ["1 × Mmm–Aa", "Öffnen"],
                  ["1 × Ma–ma", "Wort singen"],
                ].map(([a, b]) => (
                  <div key={a}>
                    <strong>{a}</strong>
                    {b}
                  </div>
                ))}
              </div>
              <small>
                Danach folgen Stimmbereich, 10 Höraufgaben, 4 Melodien und ein
                Testlied mit 4 Zeilen. Bei genügend leichten Tönen vergleichen
                wir zusätzlich drei Tonarten.
              </small>
            </details>
            {onboarding && (
              <button className="plain" onClick={() => finish()}>
                Zur Startseite
              </button>
            )}
            {existing && (
              <button
                onClick={() => {
                  go("result");
                  finish(initial, { hit: 0, total: 0 });
                }}
              >
                Mit gespeichertem Startton weiter
              </button>
            )}
            <small>
              Deine Stimme bleibt auf diesem Gerät. Du entscheidest, ob du das
              Ergebnis lokal speicherst.
            </small>
          </>
        ) : result ? (
          <>
            <p>
              {!options.length
                ? "Kein eindeutiger Vorschlag. Der angezeigte Ton ist eine manuelle Auswahl."
                : options.includes(choice)
                  ? "Dieser Ton liegt nahe an deiner freien Tonhöhe. Fühlt er sich auch beim Singen angenehm an?"
                  : "Du hast den Ton angepasst. Fühlt er sich angenehm an?"}
            </p>
            {options.length > 0 && (
              <div className="basis">
                Angenehm gesungen · {basis}
                <br />
                Aus nah beieinanderliegenden Versuchen abgeleitet ·{" "}
                {options.map(nameOf).join(" oder ")}
              </div>
            )}
            {comparison && <small>{comparison}</small>}
            {valid.length > 0 && (
              <div>
                <strong>
                  {hitCount} von {valid.length} messbaren Abschnitten getroffen
                </strong>
                <p>{focus(scored)}</p>
              </div>
            )}
            {valid.length === 0 && (
              <small>Ohne Nachsingen ist die Treffsicherheit noch offen.</small>
            )}
            <small>
              Für die Orientierung zum Stimmfach prüfen wir anschließend tiefere
              und höhere Töne. Ein Startton allein reicht dafür nicht.
            </small>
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
              onClick={() =>
                finish(
                  choice,
                  {
                    hit: hitCount,
                    total: valid.length,
                    missedBoth: [scores.open, scores.word].every((parts) =>
                      parts?.some((p) => p && p.verdict !== "Getroffen"),
                    ),
                  },
                  {
                    day: today(),
                    speech,
                    glide,
                    hum: humNote,
                  },
                )
              }
            >
              Bestätigen und Stimmbereich prüfen
            </button>
            <button disabled={busy} onClick={() => finish(choice)}>
              <Check size={18} />
              Mit diesem Ton üben
            </button>
            <button
              disabled={busy}
              className="plain"
              onClick={() => {
                setScores({});
                setOther(undefined);
                previous.current = undefined;
                go("open");
              }}
            >
              Erneut nachsingen
            </button>
          </>
        ) : mode === "rate" ? (
          <>
            <p>Wie hat sich dieser Ton angefühlt?</p>
            <Preview
              note={pitch}
              label={
                soundName === "Klavier"
                  ? "Meinen Ton am Klavier hören"
                  : "Meinen Ton auf der Gitarre hören"
              }
            />
            <strong>
              {nameOf(pitch)} · {Math.round(hz(pitch))} Hz
            </strong>
            <PitchLane
              cues={sequence([undefined], [sound], 3000)}
              samples={trace}
              live={false}
            />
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
            {open && mode === "ready" && options.length > 0 && (
              <div className="basis">
                Angenehm gesungen · {basis}
                <br />
                Die nahen Messwerte ergeben {options.map(nameOf).join(" oder ")}
                . Teste den Vorschlag, bevor du ihn bestätigst.
              </div>
            )}
            {mode !== "review" && <p>{prompt}</p>}
            {!busy && (
              <Preview
                key={step + choice}
                duration={hum ? 3000 : 1500}
                note={hum ? initial : choice}
                label={hum ? "Beispiel anhören" : "Zielton anhören"}
              />
            )}
            {hum && !busy && (
              <small>
                Das Beispiel zeigt nur die Dauer. Wähle selbst eine bequeme
                Tonhöhe.
              </small>
            )}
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
                    onClick={() => {
                      setChoice(n);
                      setScores({});
                    }}
                  >
                    {nameOf(n)}
                  </button>
                ))}
              </div>
            )}
            <PitchLane
              cues={
                hum
                  ? sequence([undefined], [sound], 3000)
                  : sequence([choice, choice], parts, 1500)
              }
              samples={trace}
              live={listening}
              results={
                mode === "review"
                  ? open
                    ? scores.open
                    : scores.word
                  : undefined
              }
            />
            {listening && <InputMeter studio={studio} />}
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
                      <button
                        onClick={() => {
                          setScores((old) => ({ ...old, [step]: undefined }));
                          reset();
                        }}
                      >
                        Wiederholen
                      </button>
                    )}
                    {!open && (
                      <button
                        className="plain"
                        onClick={() => {
                          reset();
                          setScores((old) => ({ ...old, word: undefined }));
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
        {!busy && !intro && !result && mode === "ready" && <InputControl />}
        {hum && !busy && mode !== "rate" && (
          <button onClick={() => go("result")}>
            {message
              ? "Ton selbst wählen"
              : "Weiter ohne Summen · Ton selbst wählen"}
          </button>
        )}
      </article>
    </main>
  );
}

function Preview({
  note,
  label,
  choose,
  duration = 1600,
}: {
  note: number;
  label: string;
  choose?: boolean;
  duration?: number;
}) {
  const [studio] = useState(() => new Studio());
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => () => studio.stop(), [studio]);
  async function play() {
    setPlaying(true);
    setFailed(false);
    try {
      await studio.playSequence([{ note, start: 0, duration, label: "" }]);
    } catch {
      setFailed(true);
    } finally {
      studio.stop();
      setPlaying(false);
    }
  }
  return (
    <div className="soundCheck">
      {choose && <InstrumentChoice disabled={playing} />}
      <button className="hear" onClick={play} disabled={playing}>
        <Volume2 size={17} />
        {playing ? "Hör zu …" : label}
      </button>
      {failed && (
        <small role="alert">
          Wiedergabe unterbrochen. Tippe erneut auf den Ton.
        </small>
      )}
      <details>
        <summary>Kein Ton?</summary>
        <small>
          Erhöhe während der Tonprobe die Medienlautstärke. Prüfe den Stummmodus
          und ob Bluetooth-Kopfhörer verbunden sind. Tippe dann erneut auf die
          Tonprobe.
        </small>
      </details>
    </div>
  );
}
