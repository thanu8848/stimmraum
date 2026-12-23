import { useEffect, useRef, useState } from "react";
import { Studio } from "./audio";
import { questions } from "./assessment";
export default function Ear({
  lesson,
  practice,
  finish,
  back,
  resume,
}: {
  back?: () => void;
  resume?: {
    quiz: ReturnType<typeof questions>;
    answers: (boolean | undefined)[];
  };
  lesson?: "pairs" | "phrases";
  practice?: number;
  finish: (a: (boolean | undefined)[]) => void;
}) {
  const [quiz] = useState(() =>
    resume
      ? resume.quiz
      : lesson
        ? questions().slice(
            lesson === "pairs" ? 0 : 6,
            lesson === "pairs" ? 2 : 8,
          )
        : questions().slice(practice === -2 ? 6 : 0, practice === -1 ? 6 : 10),
  );
  const [answers, setAnswers] = useState<(boolean | undefined)[]>(
    () => resume?.answers.slice(0, -1) ?? [],
  );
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
      {back && (
        <button
          className="stepBack"
          onClick={() => {
            if (!answers.length) return back();
            run.current++;
            studio.stop();
            setPlaying(false);
            setAnswers(answers.slice(0, -1));
            choose("");
            setHeard(false);
            setError(false);
          }}
        >
          {answers.length
            ? "Zurück zur vorigen Höraufgabe"
            : "Zurück zum Stimmbereich"}
        </button>
      )}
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
            : lesson
              ? "Weiter zum Nachsingen"
              : practice
                ? "Zur Auswertung"
                : "Weiter zu den Melodien"}
      </button>
      {!practice && !lesson && (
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
