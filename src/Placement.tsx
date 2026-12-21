import { useEffect, useRef, useState } from "react";
import { Studio } from "./audio";
import { nameOf, direction } from "./pitch";
import RangeGuide from "./RangeGuide";
import { Scale } from "./Scale";
import PitchLane from "./PitchLane";
import { atTime } from "./timeline";
import { echoClock, beat } from "./song";
import type { Sample } from "./analysis";
import type { Profile, Observation } from "./rangeAnalysis";
import {
  questions,
  exercises,
  evaluate,
  report,
  titles,
  span,
  type Report,
  type Task,
  type Skill,
  type Single,
  type Result,
} from "./assessment";
import "./assessment.css";

function Ear({
  practice,
  finish,
}: {
  practice?: number;
  finish: (a: (boolean | undefined)[]) => void;
}) {
  const [quiz] = useState(() =>
    questions().slice(practice === -2 ? 6 : 0, practice === -1 ? 6 : 10),
  );
  const [answers, setAnswers] = useState<(boolean | undefined)[]>([]);
  const [studio] = useState(() => new Studio());
  const [playing, setPlaying] = useState(false);
  const [heard, setHeard] = useState(false);
  const [choice, choose] = useState("");
  const [error, setError] = useState(false);
  const q = quiz[answers.length],
    pair = q.a.length === 1;
  const run = useRef(0);
  useEffect(() => {
    function cancel() {
      if (document.hidden) {
        run.current++;
        studio.stop();
        setPlaying(false);
      }
    }
    document.addEventListener("visibilitychange", cancel);
    return () => {
      run.current++;
      studio.stop();
      document.removeEventListener("visibilitychange", cancel);
    };
  }, [studio]);
  async function play() {
    const id = ++run.current;
    setError(false);
    setPlaying(true);
    const part = (notes: number[], offset: number) =>
      notes.map((note, i) => ({
        note,
        label: "",
        duration: 450,
        start: offset + i * 550,
      }));
    try {
      await studio.playSequence([
        ...part(q.a, 0),
        ...part(q.b, q.a.length * 550 + 450),
      ]);
      if (id === run.current) setHeard(true);
    } catch {
      if (id === run.current) setError(true);
    } finally {
      if (id === run.current) setPlaying(false);
    }
  }
  function next() {
    const all = [...answers, choice ? choice === q.answer : undefined];
    if (all.length === quiz.length) return finish(all);
    setAnswers(all);
    choose("");
    setHeard(false);
    setError(false);
  }
  return (
    <>
      <small className="counts">
        Höraufgabe {answers.length + 1} von {quiz.length} · Ohne Mikrofon
      </small>
      <h1>{pair ? "Wie klingt der zweite Ton?" : "Sind die Folgen gleich?"}</h1>
      <p>
        {pair
          ? "Vergleiche die Tonhöhe mit dem ersten Ton."
          : "Hör zwei Folgen aus je drei Tönen. Hat sich ein Ton verändert?"}
      </p>
      <button
        disabled={playing}
        className={heard ? "" : "start"}
        onClick={play}
      >
        {playing ? "Hör zu …" : heard ? "Noch einmal hören" : "Anhören"}
      </button>
      {error && <small role="alert">Prüfe deine Audioausgabe.</small>}
      <div className="buttons">
        {(pair ? ["Tiefer", "Gleich", "Höher"] : ["Gleich", "Anders"]).map(
          (a) => (
            <button
              key={a}
              aria-pressed={a === choice}
              disabled={!heard || playing || !!choice}
              onClick={() => choose(a)}
            >
              {a}
            </button>
          ),
        )}
      </div>
      {choice && (
        <p role="status">
          {choice === q.answer ? "Richtig." : "Diesmal daneben."}{" "}
          {pair
            ? "Der zweite Ton klingt " +
              (q.answer === "Gleich" ? "gleich hoch" : q.answer.toLowerCase())
            : q.answer === "Gleich"
              ? "Die Folgen sind gleich"
              : "Der mittlere Ton ist anders"}
          .
        </p>
      )}
      <button
        disabled={playing}
        className={choice ? "start" : "plain"}
        onClick={next}
      >
        {!choice
          ? "Aufgabe auslassen"
          : answers.length + 1 < quiz.length
            ? "Nächste Aufgabe"
            : practice
              ? "Zur Auswertung"
              : "Weiter zu den Melodien"}
      </button>
      {!practice && (
        <button
          className="plain"
          onClick={() =>
            finish(choice ? [...answers, choice === q.answer] : answers)
          }
        >
          Hörtest hier beenden
        </button>
      )}
    </>
  );
}

function Sing({
  task,
  index,
  practice,
  finish,
}: {
  task: Task;
  index: number;
  practice: boolean;
  finish: (take?: Result, final?: boolean) => void;
}) {
  const [studio] = useState(() => new Studio());
  const [trace, setTrace] = useState<Sample[]>([]);
  const [result, setResult] = useState<Result>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState<number>();
  const run = useRef(0),
    timer = useRef(0);
  const { cues, song, blind } = task;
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
      const ok = await studio.start((note) => {
        if (id !== run.current || !clock) return;
        const time = clock();
        if (time >= 0 && time < end) {
          samples.push({ note, time });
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
        setResult(evaluate(cues, samples));
      }, 32);
    } catch {
      fail();
    }
  }
  const { listening, display } = echoClock(now ?? 0, cues);
  const active = now === undefined ? -1 : atTime(cues, display);
  const current = cues[active];
  const liveNote = trace.at(-1)?.note;
  const unclear = result?.every((t) => t.verdict === "Unklar");
  return (
    <>
      <small className="counts">
        {practice
          ? "Übung"
          : song
            ? "Testlied · Zeile " + (index - 3) + " von 4"
            : "Melodie " + (index + 1) + " von 4"}
      </small>
      <h1>{task.title}</h1>
      {!busy && !result && (
        <p>
          Hör zuerst dem Klavier zu. Nach drei Klicks singst du allein.{" "}
          {song
            ? "Pro Wort 1,2 Sekunden, am Ende 2,4 Sekunden."
            : "Halte jedes „Ma“ 1,2 Sekunden."}{" "}
          {blind ? "Diesmal ohne Tonbalken. Die Auflösung folgt danach." : ""}
        </p>
      )}
      <div className="words">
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
                ? "Noch kein klarer Ton"
                : "Du " +
                  nameOf(liveNote) +
                  " · " +
                  direction(liveNote - current.note)}
            </>
          )}
        </small>
      )}
      {(!blind || result) && (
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
          {(!result || unclear || practice) && (
            <button className="start" onClick={start}>
              {result ? "Erneut versuchen" : "Vorspielen und nachsingen"}
            </button>
          )}
          <button
            className={result && !unclear ? "start" : "plain"}
            onClick={() => finish(result)}
          >
            {practice
              ? "Zur Auswertung"
              : !result || unclear
                ? "Aufgabe auslassen"
                : index === 7
                  ? "Zur Auswertung"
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
  );
}

export function ReportView({
  value,
  train,
}: {
  value: Report;
  train?: (task: number) => void;
}) {
  const { counts, tips, strong, shifted } = value;
  return (
    <div className="report">
      <small>
        Startton {nameOf(value.start)} · Aufgabenbereich {span(value.notes)}
      </small>
      {strong.length > 0 && (
        <p>
          <b>Das gelang dir gut</b>
          <br />
          {strong.map((k) => titles[k]).join(" · ")}
        </p>
      )}
      {shifted > 0 && (
        <p>
          Bei {shifted} {shifted === 1 ? "Melodie" : "Melodien"} auf „Ma“
          stimmten die Abstände trotz verschobenem Startton.
        </p>
      )}
      {counts.blind.total > 0 && counts.blind.hit < counts.blind.total && (
        <p>
          Ohne Tonbalken hast du {counts.blind.hit} von {counts.blind.total}{" "}
          Tönen getroffen. Sing „und sing mich frei“ zuerst mit Tonbalken und
          danach aus dem Gedächtnis.
        </p>
      )}
      <h2>Dein Übungsplan</h2>
      {!tips.length && (
        <p>
          Keine wiederholte Schwierigkeit sicher erkennbar.{" "}
          {counts.song.total >= 8
            ? "Sing das Lied im Song-Modus am Stück."
            : "Vervollständige zuerst die offenen Aufgaben."}
        </p>
      )}
      {tips.map(({ skill, text, task }, i) => (
        <div className="tip" key={skill}>
          <b>
            {i + 1}. {titles[skill]} · {counts[skill].hit}/{counts[skill].total}
          </b>
          <p>{text}</p>
          {train && <button onClick={() => train(task)}>Jetzt üben</button>}
        </div>
      ))}
      <h2>Deine Ergebnisse</h2>
      <small>
        Treffer von auswertbaren Versuchen. Unklare und ausgelassene Töne zählen
        nicht. Wechsel bewerten den gesungenen Abstand. Die letzte Zeile ist
        eine einzelne Stichprobe.
      </small>
      {(Object.keys(titles) as Skill[]).map((k) => (
        <div key={k} className="scoreLine">
          <span>{titles[k]}</span>
          <b>
            {counts[k].total
              ? counts[k].hit + " / " + counts[k].total
              : "Offen"}
          </b>
        </div>
      ))}
      <small>
        Eine Momentaufnahme. Für eine Übungsempfehlung brauchen wir mindestens
        drei Messwerte und mehrere Fehler. Für eine Empfehlung müssen die Fehler
        in verschiedenen Aufgaben auftreten und die Trefferquote unter 75 %
        liegen.
      </small>
    </div>
  );
}

export default function Assessment({
  profile,
  start,
  single,
  save,
  exit,
}: {
  profile: Profile;
  start: number;
  single: Single;
  save: (p: Profile) => boolean;
  exit: () => void;
}) {
  const [stage, setStage] = useState<"range" | "ear" | "sing" | "report">(
    "range",
  );
  const [rows, setRows] = useState<Observation[]>([]);
  const [answers, setAnswers] = useState<(boolean | undefined)[]>([]);
  const [takes, setTakes] = useState<(Result | undefined)[]>([]);
  const [practice, train] = useState<number>();
  const [error, setError] = useState(false);
  const history = [...profile.history, ...rows];
  const { tasks, notes, verified, blocked } = exercises(
    { history, start },
    start,
  );
  const rest = blocked || rows.some((r) => r.rating === "Anstrengend");
  const index = practice ?? takes.length;
  const value = report(start, notes, single, answers, takes);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [stage, index, practice]);
  if (stage === "range")
    return (
      <RangeGuide
        start={start}
        history={profile.history}
        skip={() => setStage("ear")}
        finish={(data) => {
          if (data) {
            setRows(data);
            setStage("ear");
          } else exit();
          return true;
        }}
      />
    );
  const practicing = practice !== undefined;
  const ear = stage === "ear" || practice === -1 || practice === -2;
  const done = stage === "report" && !practicing;
  const task =
    index === -3
      ? {
          ...tasks[0],
          title: "Startton halten",
          cues: tasks[0].cues.map((c) => ({ ...c, note: start })),
        }
      : tasks[index];
  return (
    <main className="guide assessment">
      <div className="guideTop">
        <label>
          {practicing
            ? "ÜBUNG"
            : done
              ? "AUSWERTUNG"
              : ear
                ? "3/5 · GEHÖR"
                : index < 4
                  ? "4/5 · MELODIEN"
                  : "5/5 · TESTLIED"}
        </label>
        <button onClick={practicing ? () => train(undefined) : exit}>
          {practicing
            ? "Zurück"
            : done
              ? "Ohne Speichern schließen"
              : "Abbrechen"}
        </button>
      </div>
      <article>
        {done ? (
          <>
            <h1>Deine Einstufung</h1>
            {rest && (
              <p>
                Bitte pausiere heute mit dem Singen. Die Gesangsaufgaben wurden
                ausgelassen.
              </p>
            )}
            <ReportView value={value} train={rest ? undefined : train} />
            {history.length > 0 && <Scale start={start} history={history} />}
            <small>
              Speichert Startton, Bereich und die letzte Auswertung lokal auf
              diesem Gerät. Audio wird nicht gespeichert.
            </small>
            {error && (
              <p role="alert">
                Speichern fehlgeschlagen. Prüfe den Browserspeicher.
              </p>
            )}
            <button
              className="start"
              onClick={() => setError(!save({ start, history, report: value }))}
            >
              Im Stimmprofil speichern
            </button>
          </>
        ) : ear ? (
          <Ear
            practice={practice}
            finish={(a) => {
              if (practicing) return train(undefined);
              setAnswers(a);
              setStage(rest ? "report" : "sing");
            }}
          />
        ) : (
          <>
            <Sing
              key={index}
              practice={practicing}
              task={task}
              index={index}
              finish={(r, final) => {
                if (practicing) return train(undefined);
                setTakes([...takes, r]);
                if (final || index === 7) setStage("report");
              }}
            />
            {!practicing && (
              <>
                <small>
                  {span(notes)} ·{" "}
                  {verified
                    ? "In deiner gemessenen Lage"
                    : "Vorläufige Lage nach Startton"}
                  . Sing nur, wenn es bequem ist.
                </small>
              </>
            )}
          </>
        )}
      </article>
    </main>
  );
}
