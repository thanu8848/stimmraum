import KeyTrial from "./KeyTrial";
import {
  centers,
  addComparison,
  type Passage,
  type Exploration,
} from "./voiceRange";
import { practiceRange } from "./rangeAnalysis";
import { useEffect, useState } from "react";
import Ear from "./Ear";
import { nameOf } from "./pitch";
import RangeGuide from "./RangeGuide";
import VoicePlan from "./VoicePlan";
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
  exploration,
  save,
  exit,
  back,
}: {
  profile: Profile;
  start: number;
  single: Single;
  exploration?: Exploration;
  save: (p: Profile, train?: boolean) => boolean;
  exit: () => void;
  back: () => void;
}) {
  const [stage, setStage] = useState<"range" | "ear" | "sing" | "report">(
    "range",
  );
  const [compare, setCompare] = useState(false);
  const [passages, setPassages] = useState<Passage[]>([]);
  const [rows, setRows] = useState<Observation[]>([]);
  const [quiz] = useState(questions);
  const [answers, setAnswers] = useState<(boolean | undefined)[]>([]);
  const [takes, setTakes] = useState<(Result | undefined)[]>([]);
  const [practice, train] = useState<number>();
  const [error, setError] = useState(false);
  const history = [...profile.history, ...rows];
  const { tasks, notes, verified, blocked } = exercises(
    { history, start },
    start,
  );
  const keys = centers(practiceRange(history, start).notes, start);
  const rest =
    passages.some((p) => p.feel === "Anstrengend") ||
    blocked ||
    rows.some((r) => r.rating === "Anstrengend");
  const index = practice ?? takes.length;
  const value = report(start, notes, single, answers, takes);
  const partial =
    !verified ||
    notes.length < 3 ||
    !single.total ||
    answers.filter((a) => a !== undefined).length < 10 ||
    takes.filter((t) => t?.some((c) => c.verdict !== "Unklar")).length < 8 ||
    !value.counts.melody.total ||
    !(value.counts.song.total + value.counts.blind.total);
  const updated = {
    ...profile,
    start,
    history,
    comparisons: addComparison(profile, start, passages),
    exploration:
      exploration?.speech || exploration?.hum || exploration?.glide
        ? exploration
        : profile.exploration,
    report: { ...value, partial },
    assessmentLatest: true,
  };
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [stage, index, practice, compare]);
  if (compare)
    return (
      <KeyTrial
        keys={keys}
        finish={(results) => {
          setPassages(results);
          setCompare(false);
          return true;
        }}
      />
    );
  if (stage === "range")
    return (
      <RangeGuide
        start={start}
        previous={rows}
        back={back}
        history={profile.history}
        skip={() => {
          setRows([]);
          setStage("ear");
        }}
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
      {!rest && !practicing && !ear && (
        <button
          className="stepBack"
          onClick={() => {
            setPassages([]);
            if (takes.length) {
              setTakes(takes.slice(0, -1));
              setStage("sing");
            } else setStage("ear");
          }}
        >
          {takes.length ? "Zurück zur letzten Aufgabe" : "Zurück zum Gehörtest"}
        </button>
      )}
      <article>
        {done ? (
          <>
            <h1>Deine Einstufung</h1>
            {rest && <p>Bitte pausiere heute mit dem Singen.</p>}
            {partial && (
              <small>
                Teilergebnis · Offene Bereiche zählen nicht als Fehler. Du
                kannst die Einstufung später erneut machen.
              </small>
            )}
            {!rest && keys.length > 0 && !passages.length && (
              <button onClick={() => setCompare(true)}>
                Drei Tonarten vergleichen
              </button>
            )}
            {!rest && <VoicePlan profile={updated} detail />}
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
            {!rest && (
              <button
                className="start"
                onClick={() => setError(!save(updated, true))}
              >
                Speichern und Training starten
              </button>
            )}
            <button
              className={rest ? "start" : ""}
              onClick={() => setError(!save(updated))}
            >
              Im Stimmprofil speichern
            </button>
          </>
        ) : ear ? (
          <Ear
            resume={practicing ? undefined : { quiz, answers }}
            back={
              practicing
                ? undefined
                : () => {
                    setAnswers([]);
                    setStage("range");
                  }
            }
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
              moreKeys={keys.length > 0 && !rest}
              practice={practicing}
              task={task}
              index={index}
              finish={(r, final) => {
                if (practicing) return train(undefined);
                setTakes([...takes, r]);
                if (final || index === 7) {
                  setStage("report");
                  if (index === 7 && !final && !rest && keys.length)
                    setCompare(true);
                }
              }}
            />
            {!practicing && (
              <>
                <small>
                  {notes.length === 1 ? "Wir bleiben auf einem Ton. " : ""}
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
