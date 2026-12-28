import { controlFor, type Control } from "./learning";
import { changeHint, missedChange } from "./transition";
import type { Feel } from "./voiceRange";
import { useEffect, useRef, useState } from "react";
import { Studio } from "./audio";
import { nameOf, direction } from "./pitch";
import PitchLane from "./PitchLane";
import { atTime } from "./timeline";
import { echoClock, beat } from "./song";
import type { Sample } from "./analysis";
import { evaluate, type Task, type Result } from "./assessment";
import { suggest, type Drill } from "./coach";
import { advice } from "./lesson";
import "./assessment.css";
import { useSeries } from "./PracticeSeries";
export default function ExercisePlayer({
  lesson,
  onAttempt,
  automatic,
  comparison,
  moreKeys,
  back,
  task,
  index,
  practice,
  finish,
}: {
  moreKeys?: boolean;
  comparison?: boolean;
  onAttempt?: (result: Result, stage?: number) => void;
  automatic?: () => void;
  back?: (retry: boolean) => void;
  lesson?: { la?: Result; prompt: string; number: number; total: number };
  task: Task;
  index: number;
  practice: boolean;
  finish: (take?: Result, final?: boolean, feel?: Feel) => void;
}) {
  const series = useSeries(true);
  const [drill, setDrill] = useState<Drill>();
  const [studio] = useState(() => new Studio());
  const [trace, setTrace] = useState<Sample[]>([]);
  const [result, setResult] = useState<Result>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState<number>();
  const run = useRef(0),
    timer = useRef(0);
  const [help, setHelp] = useState(false);
  const control = useRef<Control | undefined>(undefined);
  const before = useRef<Result | undefined>(undefined);
  const { cues, song } = task;
  const blind = task.blind && !help;
  const end = cues.at(-1)!.start + cues.at(-1)!.duration;
  function stop() {
    run.current++;
    window.clearInterval(timer.current);
    timer.current = 0;
    studio.stop();
  }
  function reset(message = "") {
    stop();
    setError(message);
    setBusy(false);
    setNow(undefined);
    setTrace([]);
  }
  useEffect(() => {
    function hidden() {
      if (document.hidden && timer.current)
        reset("Unterbrochen. Starte die Aufgabe erneut.");
    }
    document.addEventListener("visibilitychange", hidden);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", hidden);
    };
  }, []);
  async function start() {
    const id = ++run.current;
    const samples: Sample[] = [];
    let clock: (() => number) | undefined;
    setResult(undefined);
    setTrace([]);
    setError("");
    setBusy(true);
    function fail() {
      if (run.current === id)
        reset("Prüfe den Mikrofonzugriff und versuche es erneut.");
    }
    timer.current = window.setTimeout(fail, 30000);
    try {
      const ok = await studio.start((note, preview) => {
        if (id !== run.current || !clock) return;
        const time = clock();
        if (time >= 0 && time < end) {
          samples.push({ note, time, preview });
          setTrace([...samples]);
        }
      }, fail);
      if (!ok || run.current !== id) return;
      clock = await studio.song(cues, false, false, true);
      if (!clock || run.current !== id) return;
      window.clearTimeout(timer.current);
      timer.current = window.setInterval(() => {
        if (!clock || id !== run.current) return;
        const t = clock();
        if (t < end) {
          setNow(t);
          return;
        }
        stop();
        timer.current = 0;
        setBusy(false);
        setNow(undefined);
        const take: Result = evaluate(cues, samples);
        if (lesson && !back) {
          control.current ??= controlFor(take, "manual");
          for (const c of take) {
            c.independent = blind;
            c.control = control.current;
          }
        }
        onAttempt?.(take);
        setResult(take);
      }, 32);
    } catch {
      fail();
    }
  }
  const change = result?.map((_, i) => missedChange(result, i)).find(Boolean);
  const offer =
    lesson && result && !back ? suggest(result, trace, lesson.la) : undefined;
  if (series.screen) return series.screen;
  if (drill && lesson)
    return (
      <ExercisePlayer
        task={drill}
        index={index}
        practice={false}
        finish={finish}
        lesson={{ ...lesson, prompt: drill.prompt }}
        back={(retry) => {
          setDrill(undefined);
          if (retry) void start();
          else before.current = undefined;
        }}
      />
    );
  const { listening, display } = echoClock(now ?? 0, cues);
  const active = now === undefined ? -1 : atTime(cues, display);
  const current = cues[active];
  const liveNote = trace.at(-1)?.note;
  const unclear = result?.every((t) => t.verdict === "Unklar");
  return (
    <>
      <small className="counts">
        {comparison
          ? "Tonart " + (index + 1) + " von 3 · rund 30 Sekunden"
          : lesson
            ? (back ? "Zusatzübung · " : "Nachsingen · ") +
              lesson.number +
              " von " +
              lesson.total
            : practice
              ? "Übung"
              : song
                ? "Testlied · Zeile " + (index - 3) + " von 4"
                : "Melodie " + (index + 1) + " von 4"}
      </small>
      <h1>{task.title}</h1>
      {!busy && !result && (
        <p>
          {comparison ? (
            "Hör erst zu. Sing nach drei Klicks die Melodie auf „La“, atme einen Schlag lang und sing sie mit Text. Halte die letzte Silbe jeweils zwei Schläge."
          ) : lesson ? (
            <>
              {help ? "Die Tonbalken begleiten dich wieder." : lesson.prompt}{" "}
              Nach drei Klicks bist du dran.
            </>
          ) : (
            <>
              Hör dir zuerst die Töne an. Nach drei Klicks singst du allein.{" "}
              {song
                ? "Pro Wort 1,2 Sekunden, am Ende 2,4 Sekunden."
                : "Halte jedes „Ma“ 1,2 Sekunden."}{" "}
              {blind
                ? "Diesmal ohne Tonbalken. Die Auflösung folgt danach."
                : ""}
            </>
          )}
        </p>
      )}
      <div className={comparison ? "words trialWords" : "words"}>
        {cues.map((c, i) => (
          <b key={i} aria-current={i === active}>
            {c.label}
          </b>
        ))}
      </div>
      {busy && (
        <strong role="status">
          {now === undefined
            ? "Mikrofon wird vorbereitet …"
            : listening
              ? "Erst zuhören"
              : now < 0
                ? "Einsatz in " + Math.ceil(-now / beat)
                : "Jetzt singen"}
        </strong>
      )}
      {current && !listening && now !== undefined && (
        <small>
          {current.label} · noch{" "}
          {(Math.ceil((current.start + current.duration - display) / 100) / 10)
            .toFixed(1)
            .replace(".", ",")}{" "}
          s
          {!blind && (
            <>
              <br />
              Ziel {nameOf(current.note)} ·{" "}
              {liveNote === undefined
                ? trace.at(-1)?.preview !== undefined
                  ? "Ton noch unsicher"
                  : "Noch kein klarer Ton"
                : "Du " +
                  nameOf(liveNote) +
                  " · " +
                  direction(liveNote - current.note)}
            </>
          )}
        </small>
      )}
      {(!blind || result) && (!result || trace.length > 0) && (
        <PitchLane
          cues={cues}
          samples={trace}
          live={now !== undefined}
          songReview={!!result}
          songTime={result ? undefined : display}
        />
      )}
      {error && <p role="alert">{error}</p>}
      {result && (
        <>
          <div className="marks">
            {result.map((r, i) => (
              <div key={i}>
                <b>
                  {r.label} · {nameOf(r.note)}
                </b>
                <small>{r.verdict}</small>
              </div>
            ))}
          </div>
          {!lesson && !comparison && change && (
            <p role="status">{changeHint(change)}</p>
          )}
          {before.current &&
            !unclear &&
            !result.some((c) => c.verdict === "Unklar") && (
              <p>
                Nach der Zwischenübung ·{" "}
                {result.filter((c) => c.verdict === "Getroffen").length} von{" "}
                {result.length} getroffen. Vorher waren es{" "}
                {before.current.filter((c) => c.verdict === "Getroffen").length}
                .
              </p>
            )}
          {offer ? (
            <div className="report">
              <div className="tip">
                <strong>Dein Coach · {offer.title}</strong>
                <p role="status">{offer.reason}</p>
                <button
                  className="start"
                  onClick={() => {
                    before.current = result.some((c) => c.verdict === "Unklar")
                      ? undefined
                      : result;
                    setDrill(offer);
                  }}
                >
                  Stelle gezielt üben
                </button>
                <small>
                  Kurze Zusatzübung mit Begleitung. Sie zählt nicht zum
                  Ergebnis.
                </small>
              </div>
            </div>
          ) : (
            lesson && !unclear && <p role="status">{advice(result)}</p>
          )}
          {unclear && (
            <p>
              Keine verlässliche Tonhöhe. Prüfe das Mikrofon oder sing etwas
              näher am Gerät.
            </p>
          )}
        </>
      )}
      {busy ? (
        <button onClick={() => reset()}>Versuch stoppen</button>
      ) : (
        <>
          {lesson && blind && (
            <button onClick={() => setHelp(true)}>Tonbalken einschalten</button>
          )}
          {(automatic || back) && (
            <div className="seriesLaunch">
              <button
                className="start"
                onClick={
                  automatic ??
                  (() =>
                    series.start(
                      [task],
                      (results) => {
                        if (results.length) {
                          setTrace([]);
                          setResult(results[0]);
                        }
                      },
                      (take, stage) => onAttempt?.(take, stage),
                    ))
                }
              >
                Automatisch üben
              </button>
              <small>
                {back ? "Diese Zusatzübung" : "Ab hier bis zum Ende der Stunde"}{" "}
                · bis zu 6 Runden je Aufgabe mit 3 Sekunden Pause. Bei sicheren
                Treffern bekommst du weniger Hilfe. Jederzeit pausierbar.
              </small>
            </div>
          )}
          {back && result && !unclear && (
            <button className="start" onClick={() => back(true)}>
              Original erneut singen
            </button>
          )}
          {back && (
            <button className="plain" onClick={() => back(false)}>
              Zurück zum Versuch
            </button>
          )}
          {lesson && !back && result && !unclear && (
            <button
              className={offer ? "" : "start"}
              onClick={() => finish(result)}
            >
              {lesson.number === lesson.total
                ? "Training abschließen"
                : "Weiter"}
            </button>
          )}
          {comparison && result && (
            <>
              <strong>Wie fühlte sich diese Lage an?</strong>
              <div className="buttons">
                {(["Leicht", "Unsicher", "Anstrengend"] as const).map((f) => (
                  <button key={f} onClick={() => finish(result, false, f)}>
                    {f}
                  </button>
                ))}
              </div>
            </>
          )}
          {(!result || unclear || practice || lesson || comparison) && (
            <button
              className={
                lesson && (automatic || back || (result && !unclear))
                  ? ""
                  : "start"
              }
              onClick={start}
            >
              {result ? "Erneut versuchen" : "Vorspielen und nachsingen"}
            </button>
          )}
          {!lesson && !comparison && (
            <>
              <button
                className={result && !unclear ? "start" : "plain"}
                onClick={() => finish(result)}
              >
                {practice
                  ? "Zur Auswertung"
                  : !result || unclear
                    ? "Aufgabe auslassen"
                    : index === 7
                      ? moreKeys
                        ? "Weiter zum Tonartenvergleich"
                        : "Zur Auswertung"
                      : index === 3
                        ? "Weiter zum Testlied"
                        : "Weiter"}
              </button>
              {!practice && !(index === 7 && result && !unclear) && (
                <button className="plain" onClick={() => finish(result, true)}>
                  Hier beenden und auswerten
                </button>
              )}
            </>
          )}
        </>
      )}
    </>
  );
}
