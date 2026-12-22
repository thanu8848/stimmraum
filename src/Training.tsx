import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowRight,
  AudioLines,
  Check,
  Clock3,
  Headphones,
  Mic,
  Music2,
  Piano,
  Sparkles,
  Wind,
} from "lucide-react";
import { Studio } from "./audio";
import { estimate, type Sample } from "./analysis";
import { nameOf } from "./pitch";
import { today, type Profile } from "./rangeAnalysis";
import { type Result } from "./assessment";
import {
  focusFor,
  focusTitle,
  phases,
  lessonPlan,
  summarizeLesson,
  withLesson,
  type LessonResult,
} from "./lesson";
import ExercisePlayer from "./ExercisePlayer";
import PitchLane from "./PitchLane";
import "./training.css";

const icons = [Wind, Piano, AudioLines, Music2, Sparkles];
export function Today({
  profile,
  children,
  open,
}: {
  profile: Profile;
  children: ReactNode;
  open: (page: "lesson" | "tools" | "song" | "guide") => void;
}) {
  const last = profile.lessons?.at(-1);
  const done = last?.day === today();
  const focus = focusFor(profile);
  return (
    <main className="today">
      <div className="dayTitle">
        <label>
          {new Date()
            .toLocaleDateString("de-DE", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })
            .toUpperCase()}
        </label>
        <h1>{done ? "Heute schon gesungen" : "Dein Training für heute"}</h1>
      </div>
      <article className="daily">
        <div className="invitation">
          <div className="duration">
            <Clock3 size={17} />
            Ca. 3–5 Minuten <span>·</span> 5 Abschnitte
          </div>
          <h2>
            {!profile.start
              ? "Von deinem ersten Ton zur Liedzeile"
              : focusTitle[focus]}
          </h2>
          <p>
            {!profile.start
              ? "Wir finden beim Summen deine angenehme Tonhöhe. Danach singst du mit dem Klavier und probierst deine erste Liedzeile."
              : "Wir beginnen in deiner Lage und üben kleine Schritte nach " +
                (focus === "up" ? "oben" : "unten") +
                ". Danach singst du die Melodie mit Text."}
          </p>
          <button className="start" onClick={() => open("lesson")}>
            {done ? "Noch einmal trainieren" : "Training starten"}{" "}
            <ArrowRight size={19} />
          </button>
          {children}
        </div>
        <div className="agenda">
          <h3>Dein Ablauf</h3>
          <ol>
            {phases.map((p, i) => {
              const Icon = icons[i];
              return (
                <li key={p}>
                  <span>
                    <Icon size={20} />
                  </span>
                  <div>
                    <strong>{p}</strong>
                    <small>
                      {
                        [
                          "Frei summen",
                          "Ein Ton und ein Tonwechsel",
                          "Ohne Liedtext",
                          "„Hell wird der Tag“",
                          "Was du weiter üben kannst",
                        ][i]
                      }
                    </small>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </article>
      {last && (
        <article className="recap">
          <Check />
          <div>
            <strong>
              Letztes Training · {last.day.split("-").reverse().join(".")}
            </strong>
            <p>{last.feedback}</p>
          </div>
        </article>
      )}
      <div className="extras">
        <h3>Frei üben</h3>
        <button onClick={() => open("song")}>
          <Music2 />
          Song-Modus
        </button>
        <button onClick={() => open("tools")}>
          <Mic />
          Ton treffen
        </button>
        <button onClick={() => open("guide")}>
          <Headphones />
          Stimmanalyse starten
        </button>
      </div>
    </main>
  );
}

function Warmup({
  profile,
  next,
  pause,
}: {
  profile: Profile;
  next: (start: number) => void;
  pause: () => void;
}) {
  const [studio] = useState(() => new Studio());
  const run = useRef(0),
    timeout = useRef(0);
  const [busy, setBusy] = useState(false);
  const [trace, setTrace] = useState<Sample[]>([]);
  const [error, setError] = useState("");
  const [note, setNote] = useState<number>();
  const [ready, setReady] = useState(false);
  function stop() {
    run.current++;
    studio.stop();
    window.clearTimeout(timeout.current);
  }
  function fail(message: string) {
    stop();
    setError(message);
    setBusy(false);
    setTrace([]);
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden && busy)
        fail("Unterbrochen. Starte das Summen erneut.");
    };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, [busy]);
  useEffect(() => () => stop(), []);
  async function hum() {
    const id = ++run.current;
    setNote(undefined);
    setError("");
    setTrace([]);
    setBusy(true);
    setReady(false);
    const samples: Sample[] = [];
    let entry: number | undefined;
    const denied = () => {
      if (id === run.current)
        fail(
          "Prüfe den Mikrofonzugriff. Erlaube das Mikrofon und starte erneut.",
        );
    };
    timeout.current = window.setTimeout(denied, 30000);
    try {
      const ok = await studio.start((n) => {
        if (id !== run.current) return;
        if (entry === undefined && n === undefined) return;
        const now = performance.now();
        entry ??= now;
        const time = now - entry;
        samples.push({ note: n, time });
        setTrace([...samples]);
        if (time < 3000) return;
        stop();
        setBusy(false);
        const pitch = estimate(samples);
        if (pitch === undefined || pitch < 36 || pitch > 84) {
          fail(
            "Ich habe keinen gleichmäßigen Ton erkannt. Summe noch einmal drei Sekunden lang in einer ruhigen Umgebung.",
          );
          return;
        }
        const start =
          profile.start && Math.abs(profile.start - pitch) <= 1
            ? profile.start
            : Math.round(pitch);
        if (!lessonPlan(profile, start)) {
          fail(
            "Dieser Ton war zuvor anstrengend. Pausiere oder summe in einer anderen bequemen Lage.",
          );
          return;
        }
        setNote(start);
      }, denied);
      if (!ok || id !== run.current) return;
      setReady(true);
      window.clearTimeout(timeout.current);
      timeout.current = window.setTimeout(
        () =>
          fail(
            "Kein klares Signal. Prüfe dein Mikrofon und versuche es erneut.",
          ),
        13000,
      );
    } catch {
      denied();
    }
  }
  return (
    <>
      <h1>
        {note
          ? "Dein Startton heute"
          : busy
            ? "Entspannt summen"
            : "Wie fühlt sich deine Stimme an?"}
      </h1>
      {note ? (
        <>
          <strong className="tone">{nameOf(note)}</strong>
          <p>
            Das ist der Ausgangston für heute.{" "}
            {lessonPlan(profile, note)?.notes.length === 1
              ? "Heute bleiben wir auf deinem bestätigten Ton. Du kannst im Stimmprofil weitere Töne erkunden."
              : "Wir gehen nur in kleinen Schritten weiter."}{" "}
            Sing nur, solange es leicht bleibt.
          </p>
        </>
      ) : (
        <p>
          {busy
            ? "Summe ein weiches „Mmm“. Die drei Sekunden beginnen mit deinem ersten Ton."
            : "Wenn sich deine Stimme gut anfühlt, summe drei Sekunden auf einer angenehmen Höhe. Bei Heiserkeit, Schmerzen oder Müdigkeit pausiere heute."}
        </p>
      )}
      {busy && (
        <strong role="status">
          {!ready
            ? "Mikrofon wird vorbereitet …"
            : trace.length
              ? "Noch " +
                Math.max(0, 3 - trace.at(-1)!.time / 1000)
                  .toFixed(1)
                  .replace(".", ",") +
                " s"
              : "Jetzt summen"}
        </strong>
      )}
      {(busy || note) && (
        <PitchLane
          live={busy}
          samples={trace}
          cues={[{ label: "Mmm", start: 0, duration: 3000 }]}
        />
      )}
      {error && <p role="alert">{error}</p>}
      {busy ? (
        <button onClick={() => fail("")}>Versuch stoppen</button>
      ) : (
        <>
          {note && (
            <button className="start" onClick={() => next(note)}>
              Fühlt sich gut an <ArrowRight size={17} />
            </button>
          )}
          <button className={note ? "" : "start"} onClick={hum}>
            <Mic size={18} />
            {note ? "Noch einmal summen" : "Summen starten"}
          </button>
          <button className="plain" onClick={pause}>
            Heute pausieren
          </button>
          <small>
            Nur die Ergebnisse der abgeschlossenen Stunde werden lokal
            gespeichert. Audio wird nicht gespeichert.
          </small>
        </>
      )}
    </>
  );
}

export function Training({
  profile,
  exit,
  save,
}: {
  profile: Profile;
  exit: () => void;
  save: (p: Profile) => boolean;
}) {
  const [start, setStart] = useState<number>();
  const [takes, setTakes] = useState<Result[]>([]);
  const [summary, setSummary] = useState<LessonResult>();
  const [saved, setSaved] = useState(false);
  const [paused, setPaused] = useState(false);
  const plan = start ? lessonPlan(profile, start) : undefined;
  const task = plan?.tasks[takes.length];
  const phase = summary ? 4 : (task?.phase ?? 0);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [takes.length, start, paused]);
  function finish(take?: Result) {
    if (!take || !plan || !start) return;
    const all = [...takes, take];
    setTakes(all);
    if (all.length === plan.tasks.length) {
      const value = summarizeLesson(start, plan.focus, all);
      setSummary(value);
      setSaved(save(withLesson(profile, value)));
    }
  }
  return (
    <main className="guide assessment lesson">
      <div className="guideTop">
        <label>
          {paused ? "PAUSE" : phase + 1 + "/5 · " + phases[phase].toUpperCase()}
        </label>
        {!summary && !paused && (
          <button onClick={() => setPaused(true)}>Beenden</button>
        )}
      </div>
      {!paused && (
        <div className="steps">
          {phases.map((p, i) => (
            <i key={p} className={i <= phase ? "filled" : ""} />
          ))}
        </div>
      )}
      <article>
        {paused ? (
          <>
            <h1>Zeit für eine Pause</h1>
            <p>
              Deine bisherigen Ergebnisse bleiben erhalten. Diese Runde wurde
              nicht gespeichert.
            </p>
            <button className="start" onClick={exit}>
              Zur Startseite
            </button>
          </>
        ) : summary ? (
          <>
            <h1>Deine Stunde ist geschafft</h1>
            <p>{summary.feedback}</p>
            <div className="report">
              {summary.scores.map((s, i) => (
                <div className="scoreLine" key={i}>
                  <span>
                    {
                      [
                        "Startton",
                        "Tonwechsel",
                        "Melodie auf „La“",
                        "Mit Text",
                      ][i]
                    }
                  </span>
                  <b>
                    {s.hit} / {s.total}
                  </b>
                </div>
              ))}
            </div>
            <small>
              Treffer von klar erkannten Tönen im letzten Versuch jeder Aufgabe.
              Unklare Töne zählen nicht.
            </small>
            {saved ? (
              <small role="status">
                Im Stimmprofil auf diesem Gerät gespeichert.
              </small>
            ) : (
              <>
                <p role="alert">
                  Das Ergebnis konnte nicht gespeichert werden. Prüfe deinen
                  Browserspeicher.
                </p>
                <button
                  onClick={() => setSaved(save(withLesson(profile, summary)))}
                >
                  Speichern wiederholen
                </button>
              </>
            )}
            <button className="start" onClick={exit}>
              Zur Startseite
            </button>
          </>
        ) : task && plan ? (
          <>
            <ExercisePlayer
              key={takes.length}
              task={task}
              index={takes.length}
              lesson={{ prompt: task.prompt, number: takes.length + 1 }}
              practice={false}
              finish={finish}
            />
            <small>
              {plan.verified
                ? "In deiner gemessenen Lage"
                : "Vorläufige Lage nach deinem Summen"}{" "}
              · Bei Anstrengung bitte aufhören.
            </small>
          </>
        ) : (
          <Warmup
            profile={profile}
            next={setStart}
            pause={() => setPaused(true)}
          />
        )}
      </article>
    </main>
  );
}
