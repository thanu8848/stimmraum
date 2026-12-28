import { areas } from "./learning";
import InstrumentChoice, { useInstrument } from "./InstrumentChoice";
import InputControl, { InputMeter } from "./InputControl";
import { comfort, profileReview } from "./voiceRange";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  AudioLines,
  Check,
  ChevronDown,
  Clock3,
  Headphones,
  Mic,
  MicVocal,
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
import { focusFor, focusTitle, phases, lessonPlan, withLesson } from "./lesson";
import { begin, current, accept, heard, type Session } from "./session";
import Ear from "./Ear";
import VoicePlan from "./VoicePlan";
import { recommend } from "./songbook";
import { lines } from "./song";
import ExercisePlayer from "./ExercisePlayer";
import { useSeries } from "./PracticeSeries";
import PitchLane from "./PitchLane";
import "./training.css";

function SoundWave() {
  return (
    <svg
      className="soundWave"
      viewBox="0 0 540 150"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ribbon">
          <stop stopColor="#777bff" />
          <stop offset=".33" stopColor="#80caff" />
          <stop offset=".68" stopColor="#5af4db" />
          <stop offset="1" stopColor="#d2ffd5" />
        </linearGradient>
      </defs>
      {Array.from({ length: 38 }, (_, i) => (
        <path
          key={i}
          fill="none"
          stroke="url(#ribbon)"
          opacity={0.28 + i / 90}
          d={`M-8 ${50 + i * 2.7} C95 ${185 - i * 4} 139 ${-54 + i * 5} 260 ${102 + i} S394 ${-12 + i * 4} 548 ${91 - i * 2.3}`}
        />
      ))}
      <g fill="#d3ffed">
        <path d="M398 13Q399 26 411 27Q399 28 398 41Q397 28 385 27Q397 26 398 13" />
        <circle cx="430" cy="14" r="2" />
        <circle cx="65" cy="50" r="2" />
      </g>
    </svg>
  );
}

const icons = [Wind, Piano, AudioLines, Music2, Sparkles];
export function Today({
  profile,
  open,
}: {
  profile: Profile;
  open: (
    page:
      | "profile"
      | "first"
      | "coachSong"
      | "lesson"
      | "tools"
      | "song"
      | "guide"
      | "check",
  ) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const soundName = useInstrument();
  const last = profile.lessons?.at(-1);
  const review = profile.start
    ? profileReview(profile, profile.start)
    : undefined;
  const preferred = profile.start && comfort(profile, profile.start);
  const first = !profile.report && !last && !preferred;
  const songTip =
    last && review?.next !== "pause" && recommend(profile, last.start);
  const done = last?.day === today();
  const preview = lessonPlan(profile, profile.start ?? 60);
  const focus = preview?.focus ?? focusFor(profile);
  const short = preview?.notes.length === 1;
  const agenda = first
    ? [
        "Deinen Startton finden",
        "Stimmbereich erkunden",
        "Töne unterscheiden",
        "Melodien nachsingen",
        "Ein Testlied singen",
      ]
    : [...phases];
  if (!first) agenda[1] = soundName + " nachsingen";
  if (!first && preview?.listening) agenda[1] = "Hören und nachsingen";
  return (
    <main className="today">
      <div className="dayTitle">
        <h1>
          {first
            ? "Deine Stimmanalyse"
            : done
              ? "Heute schon gesungen"
              : "Dein Training für heute"}
        </h1>
      </div>
      <article className="daily">
        <div className="invitation">
          <div className="duration">
            <Clock3 size={17} />
            {first
              ? "Einstufung"
              : preview?.listening || preview?.tasks.length === 5
                ? "Ca. 4–6 Minuten"
                : "Ca. 3–5 Minuten"}{" "}
            <span>·</span> 5 Abschnitte
          </div>
          <h2>
            {first
              ? "Welche Töne liegen dir?"
              : !profile.start
                ? "Von deinem ersten Ton zur Liedzeile"
                : short
                  ? "Gleichmäßig singen"
                  : preview?.path.goal &&
                      !preview.transition &&
                      preview.challenge === undefined
                    ? areas[preview.path.goal]
                    : focusTitle[focus]}
          </h2>
          <p>
            {first
              ? "Lies kurz vor, summe und sing nach. Aus deinen Ergebnissen stelle ich dein erstes Training zusammen."
              : !profile.start
                ? "Wir finden beim Summen deine angenehme Tonhöhe. Danach singst du mit Begleitung und probierst deine erste Liedzeile."
                : short
                  ? "Halte deine Tonhöhe auf verschiedenen Silben und probiere die Liedzeile im Rhythmus."
                  : preview?.path.goal &&
                      !preview.transition &&
                      preview.challenge === undefined
                    ? preview.path.reason +
                      ". " +
                      (preview.listening
                        ? "Zuerst hören wir genau hin. "
                        : "") +
                      "Wir üben vor der Liedzeile „" +
                      preview.tasks[1].title +
                      "“."
                    : "Wir beginnen in deiner Lage und üben kleine Schritte nach " +
                      (focus === "up" ? "oben" : "unten") +
                      ". Danach singst du die Melodie mit Text."}
          </p>
          {!first && preview && profile.start && (
            <small className="dailyNotes">
              {preview.transition
                ? "Dein Tonwechsel"
                : preview.challenge !== undefined
                  ? "Gezielt nachsingen"
                  : preview.source}
              {" · "}Erste Übung auf {nameOf(preview.warmup)}
            </small>
          )}
          <div className="dailyActions">
            {first && (
              <button
                className="start"
                disabled={review?.next === "pause"}
                onClick={() => open("first")}
              >
                Stimmanalyse starten <ArrowRight size={19} aria-hidden="true" />
              </button>
            )}
            <button
              className={first ? "alternate" : "start"}
              disabled={review?.next === "pause" || review?.next === "reset"}
              onClick={() => open("lesson")}
            >
              {first
                ? "Direkt ins Training starten"
                : done
                  ? "Noch einmal trainieren"
                  : "Training starten"}
              <ArrowRight size={19} aria-hidden="true" />
            </button>
            {!first && (
              <button className="alternate" onClick={() => open("guide")}>
                <Headphones size={18} aria-hidden="true" /> Stimmanalyse starten
              </button>
            )}
          </div>
          <SoundWave />
        </div>
        <div className="agenda">
          <h3>{first ? "Deine fünf Schritte" : "Dein Ablauf"}</h3>
          <button
            className="showAgenda"
            aria-expanded={expanded}
            aria-controls="todaySteps"
            onClick={() => setExpanded(!expanded)}
          >
            {first ? "Deine fünf Schritte" : "Dein Ablauf"}{" "}
            <ChevronDown aria-hidden="true" size={18} />
          </button>
          <ol id="todaySteps">
            {agenda.map((p, i) => {
              const Icon = icons[i];
              return (
                <li key={p}>
                  <span>
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <strong>{p}</strong>
                    <small>
                      {
                        (first
                          ? [
                              "Vorlesen, gleiten und frei summen",
                              "Was fühlt sich leicht an?",
                              "10 kurze Höraufgaben",
                              "4 Folgen auf „Ma“",
                              "4 Zeilen und dein Stimmprofil",
                            ]
                          : [
                              "Frei summen",
                              preview?.listening
                                ? "2 Höraufgaben und Töne"
                                : (preview?.tasks[1].title ?? "Deine Töne"),
                              "Ohne Liedtext",
                              "„" + lines[preview?.row ?? 0].join(" ") + "“",
                              "Was du weiter üben kannst",
                            ])[i]
                      }
                    </small>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </article>
      {review &&
        (!first || review.next === "pause" || review.next === "reset") &&
        ["range", "compare", "reset", "pause"].includes(review.next) && (
          <aside className="recap nextReview">
            {review.next === "pause" ? (
              "Du hast heute Anstrengung gemeldet. Mach eine Pause."
            ) : (
              <>
                <div>
                  {review.next === "range"
                    ? review.refresh
                      ? "Vier Übungstage mit sicheren Liedzeilen. Prüfe, welche Nachbartöne heute leicht sind."
                      : "Für die nächste Stunde fehlen noch bestätigte Nachbartöne."
                    : review.next === "compare"
                      ? "Prüfe deine Wohlfühllage mit derselben Zeile in drei Tonarten."
                      : "Prüfe zuerst deinen Startton neu."}
                </div>
                <button onClick={() => open("profile")}>
                  Zum nächsten Schritt
                </button>
              </>
            )}
          </aside>
        )}
      {last && (
        <article className="recap">
          <Check />
          <div>
            <strong>Letztes Training</strong>
            <p>{last.feedback}</p>
            {songTip && (
              <button className="songFollow" onClick={() => open("coachSong")}>
                <Music2 /> {songTip.piece.title} · Zeile {songTip.line + 1} üben
              </button>
            )}
          </div>
        </article>
      )}
      <div className="extras">
        <button onClick={() => open("song")}>
          <Music2 /> Song-Modus
        </button>
        <details className="moreTools">
          <summary>Weitere Optionen</summary>
          <div>
            <button onClick={() => open("tools")}>
              <Mic /> Ton treffen
            </button>
            <button onClick={() => open("check")}>
              <MicVocal /> Mikrofon testen
            </button>
          </div>
        </details>
      </div>
    </main>
  );
}

function Warmup({
  freshStart,
  profile,
  next,
  pause,
}: {
  profile: Profile;
  freshStart?: number;
  next: (start: number) => void;
  pause: () => void;
}) {
  const [studio] = useState(() => new Studio());
  const run = useRef(0),
    timeout = useRef(0);
  const [busy, setBusy] = useState(false);
  const [trace, setTrace] = useState<Sample[]>([]);
  const [error, setError] = useState("");
  const [note, setNote] = useState<number | undefined>(freshStart);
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
      const ok = await studio.start((n, previewNote) => {
        if (id !== run.current) return;
        if (entry === undefined && n === undefined) return;
        const now = performance.now();
        entry ??= now;
        const time = now - entry;
        samples.push({ note: n, time, preview: previewNote });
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
          <VoicePlan profile={profile} start={note} />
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
      {busy && <InputMeter studio={studio} />}
      {(busy || (note && trace.length > 0)) && (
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
          <InstrumentChoice />
          <InputControl />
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
  freshStart,
  profile,
  exit,
  openSong,
  save,
}: {
  profile: Profile;
  freshStart?: number;
  exit: () => void;
  openSong: () => void;
  save: (p: Profile) => boolean;
}) {
  const soundName = useInstrument();
  const series = useSeries();
  const [session, setSession] = useState<Session>();
  const [saved, setSaved] = useState(false);
  const [paused, setPaused] = useState(false);
  const step = session && current(session);
  const plan = session?.plan;
  const summary = session?.summary;
  const songTip = summary && saved && recommend(profile, summary.start);
  const phase = step?.phase ?? 0;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [session, paused]);
  function finishMany(takes: Result[]) {
    if (!session || !takes.length) return;
    const next = takes.reduce(accept, session);
    setSession(next);
    if (next.summary) setSaved(save(withLesson(profile, next.summary)));
  }
  if (series.screen) return series.screen;
  return (
    <main className="guide assessment lesson">
      <div className="guideTop">
        <label>
          {paused
            ? "PAUSE"
            : phase +
              1 +
              "/5 · " +
              (phase === 1 && plan?.listening
                ? "HÖREN UND NACHSINGEN"
                : phase === 1
                  ? soundName.toUpperCase() + " NACHSINGEN"
                  : phases[phase].toUpperCase())}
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
            <VoicePlan
              profile={saved ? profile : withLesson(profile, summary)}
              start={summary.start}
              summary
            />
            <div className="report">
              {summary.listening && (
                <div className="scoreLine">
                  <span>Höraufgaben</span>
                  <b>
                    {summary.listening.total
                      ? summary.listening.hit + " / " + summary.listening.total
                      : "Offen"}
                  </b>
                </div>
              )}
              {summary.scores.map((s, i) => (
                <div className="scoreLine" key={i}>
                  <span>{plan?.tasks[i].title}</span>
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
            {songTip && (
              <div className="report">
                <div className="tip">
                  <strong>Zum Abschluss · {songTip.piece.title}</strong>
                  <p>{songTip.goal}</p>
                  <button onClick={openSong}>
                    Zeile {songTip.line + 1} mit {soundName} üben
                  </button>
                </div>
              </div>
            )}
            {saved && !songTip && (
              <small>
                Wir bleiben vorerst bei der kurzen Übezeile. Für eine
                zusätzliche Liedpassage brauchen wir sichere Treffer auf „La“
                und mit Text sowie eine passende Tonlage.
              </small>
            )}
            <button className="start" onClick={exit}>
              Zur Startseite
            </button>
          </>
        ) : step?.kind === "listen" && session ? (
          <Ear
            lesson={step.mode}
            finish={(answers) => setSession(heard(session, answers))}
          />
        ) : step?.kind === "sing" && plan ? (
          <>
            <ExercisePlayer
              key={step.number}
              task={step.task}
              index={step.number - 1}
              lesson={{
                prompt: step.task.prompt,
                la: step.task.id === "text" ? session?.takes.at(-1) : undefined,
                number: step.number,
                total: step.total,
              }}
              practice={false}
              finish={(take) => {
                if (take) finishMany([take]);
              }}
              automatic={() =>
                series.start(plan.tasks.slice(step.number - 1), finishMany)
              }
            />
            <small>{plan.source} · Bei Anstrengung bitte aufhören.</small>
          </>
        ) : (
          <Warmup
            freshStart={freshStart}
            profile={profile}
            next={(n) => setSession(begin(profile, n))}
            pause={() => setPaused(true)}
          />
        )}
      </article>
    </main>
  );
}
