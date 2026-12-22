import { useEffect, useRef, useState } from "react";
import { Studio } from "./audio";
import { nameOf } from "./pitch";
import RangeGuide from "./RangeGuide";
import { Scale } from "./Scale";
import ExercisePlayer from "./ExercisePlayer";
import type { Profile, Observation } from "./rangeAnalysis";
import {
  questions,
  exercises,
  report,
  titles,
  span,
  type Report,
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
              onClick={() =>
                setError(!save({ ...profile, start, history, report: value }))
              }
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
            <ExercisePlayer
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
