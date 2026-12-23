import { useEffect, useRef, useState } from "react";
import { Mic } from "lucide-react";
import { Studio } from "./audio";
import { nameOf } from "./pitch";
import { assessSequence, type Sample } from "./analysis";
import {
  advance,
  unclearRangeHint,
  measure,
  easy,
  today,
  summarize,
  type Position,
  type Observation,
  type Rating,
  type Reading,
} from "./rangeAnalysis";
import { sequence } from "./timeline";
import PitchLane from "./PitchLane";
import { Scale } from "./Scale";

type Mode =
  | "intro"
  | "ready"
  | "playing"
  | "permission"
  | "listen"
  | "rate"
  | "review"
  | "end";
export default function RangeGuide({
  start,
  history,
  finish,
  skip,
  back,
  previous,
  neighbor,
}: {
  back?: () => void;
  previous?: Observation[];
  skip?: () => void;
  neighbor?: number;
  start: number;
  history: Observation[];
  finish: (rows?: Observation[]) => boolean;
}) {
  const [studio] = useState(() => new Studio());
  const generation = useRef(0);
  const [pos, setPos] = useState<Position>({
    stage: "Startton",
    target: start,
    steps: 0,
  });
  const [together, setTogether] = useState(false);
  const [demoStart, setDemoStart] = useState<number>();
  const [rows, setRows] = useState<Observation[]>(previous ?? []);
  const [mode, setMode] = useState<Mode>(
    previous?.length ? "end" : neighbor ? "ready" : "intro",
  );
  const [retry, setRetry] = useState(false);
  const [message, setMessage] = useState("");
  const [trace, setTrace] = useState<Sample[]>([]);
  const [number, setNumber] = useState(1);
  const known = summarize(history, start).training;
  const max =
    2 +
    Math.min(4, start - 36) +
    Math.min(4, 84 - start) +
    Number(known.some((n) => n < start)) +
    Number(known.some((n) => n > start));
  const [reading, setReading] = useState<Reading>();
  const [outcome, setOutcome] = useState<"pass" | "retry" | "close">("retry");
  const { stage, target } = pos;
  const melody = [start, neighbor ?? start, start];
  const cues = together
    ? sequence(melody, ["Ma", "Ma", "Ma"], 1500)
    : sequence([target], ["Maaa"], 2500);
  const results =
    together && mode === "review"
      ? assessSequence(trace, melody, 1500)
      : undefined;
  const busy = mode === "playing" || mode === "permission" || mode === "listen";
  const center = stage === "Startton" || stage === "Zurück zur Mitte";
  function stop() {
    generation.current++;
    setDemoStart(undefined);
    studio.stop();
  }
  function interrupt(text: string) {
    stop();
    setMessage(text);
    setMode("ready");
  }
  useEffect(() => {
    function hide() {
      if (document.hidden && busy)
        interrupt("Unterbrochen. Der Versuch wurde verworfen.");
    }
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, [busy]);
  useEffect(
    () => () => {
      generation.current++;
      studio.stop();
    },
    [studio],
  );
  function end(text: string) {
    stop();
    setMode("end");
    setMessage(text);
  }
  function next(pass: boolean) {
    if (neighbor) {
      if (!pass || pos.steps >= 2) {
        end("Die Tonfolge ist beendet.");
        return;
      }
      setPos({
        stage: "Startton",
        steps: pos.steps + 1,
        target: pos.steps === 0 ? neighbor : start,
      });
      setRetry(false);
      setMode("ready");
      setMessage("");
      return;
    }
    const nextPos = advance(start, pos, pass);
    if (!nextPos) {
      end(
        center
          ? "Dein Startton war heute nicht sicher bestätigt. Mach eine Pause."
          : "Deine Runde ist abgeschlossen.",
      );
      return;
    }
    // On later rounds recheck the contiguous edge before exploring four new notes.
    if (center) {
      const known = summarize(history, start).training;
      const edge = nextPos.stage === "Tiefer" ? known[0] : known.at(-1);
      if (edge !== undefined && edge !== start) {
        nextPos.target = edge;
        nextPos.steps = 0;
      }
    }
    setNumber((n) => n + 1);
    setPos(nextPos);
    setRetry(false);
    setMode("ready");
    setMessage("");
  }
  function assess(rating: Rating) {
    if (!reading) return;
    const o: Observation = {
      ...reading,
      rating,
      stage: neighbor ? "Training" : stage,
      target,
      day: today(),
    };
    setRows((prev) => [...prev, o]);
    if (rating === "Anstrengend") {
      end("Mach eine Pause. Wir beenden die Runde hier.");
      return;
    }
    const hit = o.note === target;
    const brief = rating === "Nur kurz" || o.duration < 1200;
    setOutcome(brief ? "close" : hit && easy(o) ? "pass" : "retry");
    setMessage(
      !hit
        ? "Gehört wurde " +
            nameOf(o.note) +
            ". " +
            nameOf(target) +
            " bleibt offen. " +
            (o.note < target
              ? "Setz etwas höher an."
              : "Setz etwas tiefer an.") +
            " Bleib dabei in deiner bequemen Lage."
        : brief
          ? "Ton erreicht. Für heute lassen wir es in dieser Lage dabei."
          : rating === "Unsicher"
            ? "Ton erreicht. Ob er sich bequem anfühlt, bleibt offen."
            : "Du hast " +
              nameOf(target) +
              " getroffen und als leicht bewertet.",
    );
    setMode("review");
  }
  function unclear(samples: Sample[] = []) {
    stop();
    setMode("review");
    setOutcome("retry");
    setMessage(unclearRangeHint(samples, target));
  }
  async function listen() {
    const id = ++generation.current;
    setMessage("");
    setTrace([]);
    setMode("playing");
    setReading(undefined);
    try {
      if (together) await studio.playSequence(cues, setDemoStart);
      else await studio.play(target);
      if (id !== generation.current) return;
      setDemoStart(undefined);
      setMode("permission");
      let first: number | undefined, waiting: number | undefined;
      const frames: Sample[] = [];
      const ok = await studio.start(
        (note, preview) => {
          if (id !== generation.current) return;
          const now = performance.now();
          waiting ??= now;
          if (first === undefined) {
            if (note === undefined) {
              if (now - waiting >= 5000) unclear();
              return;
            }
            first = now;
          }
          const time = now - first;
          frames.push({ time, note, preview });
          setTrace([...frames]);
          if (time < (together ? 4500 : 2500)) return;
          if (together) {
            stop();
            const scores = assessSequence(frames, melody, 1500);
            const misses = scores.findIndex((s) => s?.verdict !== "Getroffen");
            const message =
              misses < 0
                ? "Alle drei Töne getroffen."
                : !scores[misses]
                  ? "Ton " +
                    (misses + 1) +
                    " war nicht klar zu hören. Sing die Silbe etwas länger."
                  : scores[misses]?.verdict === "Schwankend"
                    ? "Halte Ton " + (misses + 1) + " gleichmäßiger."
                    : "Sing Ton " +
                      (misses + 1) +
                      " beim nächsten Mal etwas " +
                      (scores[misses]?.verdict === "Zu tief"
                        ? "höher."
                        : "tiefer.");
            setMessage(message);
            setMode("review");
            return;
          }
          const value = measure(frames, target);
          if (!value) {
            unclear(frames);
            return;
          }
          stop();
          setReading(value);
          setMode("rate");
        },
        () => {
          if (id === generation.current)
            interrupt("Mikrofon getrennt. Bitte erneut versuchen.");
        },
      );
      if (ok && id === generation.current) setMode("listen");
    } catch (e) {
      if (id === generation.current)
        interrupt(
          e instanceof Error && e.name === "NotAllowedError"
            ? "Erlaube den Mikrofonzugriff in den Website-Einstellungen."
            : "Prüfe Mikrofon und Audioausgabe.",
        );
    }
  }
  const status =
    mode === "playing"
      ? "Hör zu …"
      : mode === "permission"
        ? "Mikrofon erlauben …"
        : mode === "listen"
          ? together
            ? "Jetzt auf „Ma – Ma – Ma“ nachsingen"
            : "Jetzt „Maaa“ singen"
          : message;
  return (
    <main className="guide profile">
      <div className="guideTop">
        <label>
          {skip ? "2/5 · STIMMBEREICH" : neighbor ? "TONFOLGE" : "STIMMBEREICH"}
        </label>
        <button onClick={() => finish()}>
          {rows.length ? "Verwerfen" : "Abbrechen"}
        </button>
      </div>
      {back && (
        <button className="stepBack" onClick={back}>
          {rows.length
            ? "Zurück zum Startton · Runde verwerfen"
            : "Zurück zum Startton"}
        </button>
      )}
      <article>
        {mode === "intro" ? (
          <>
            <small className="counts">
              4 Abschnitte · bis zu {max} Durchgänge plus freiwillige
              Wiederholungen
            </small>
            <h1>Wo singst du bequem?</h1>
            <p>
              Wir beginnen bei {nameOf(start)}, gehen bis zu vier neue Töne
              tiefer und nach einer Pause von der Mitte aus höher.
            </p>
            <div className="journey">
              <div>
                <strong>↓</strong>Tiefer
              </div>
              <div>
                <strong>{nameOf(start)}</strong>Zur Mitte
              </div>
              <div>
                <strong>↑</strong>Höher
              </div>
            </div>
            <p>
              Sing nach jedem Ton ein weiches „Maaa“. Du entscheidest, wie weit
              du gehst. Bei Heiserkeit, Schmerzen oder Müdigkeit pausiere bitte.
            </p>
            <button className="start" onClick={() => setMode("ready")}>
              Runde beginnen
            </button>
            {skip && (
              <button onClick={skip}>Ohne neue Messung zum Gehörtest</button>
            )}
            <small>
              Erst am Ende entscheidest du, ob du die Messwerte lokal
              speicherst.
            </small>
          </>
        ) : mode === "end" ? (
          <>
            <h1>Deine Auswertung</h1>
            {skip && !rows.length && (
              <button onClick={skip}>Ohne neue Messung zum Gehörtest</button>
            )}
            <p role="status">{message}</p>
            {rows.length > 0 && (
              <>
                <small>Vorschau mit deinen bisherigen Messungen</small>
                {previous === rows &&
                  !rows.some((o) => o.rating === "Anstrengend") && (
                    <button
                      onClick={() => {
                        setRows([]);
                        setMode("intro");
                      }}
                    >
                      Bereich neu messen
                    </button>
                  )}
                <Scale start={start} history={[...history, ...rows]} />
                <button
                  className="start"
                  onClick={() => {
                    if (!finish(rows))
                      setMessage(
                        "Speichern fehlgeschlagen. Prüfe den freien Browserspeicher.",
                      );
                  }}
                >
                  {skip ? "Weiter zum Gehörtest" : "Ergebnis übernehmen"}
                </button>
              </>
            )}
            <button onClick={() => finish()}>
              {skip
                ? "Einstufung abbrechen"
                : rows.length
                  ? "Ohne Speichern zurück"
                  : "Zum Profil"}
            </button>
          </>
        ) : (
          <>
            {!neighbor && (
              <small className="counts">
                Abschnitt{" "}
                {["Startton", "Tiefer", "Zurück zur Mitte", "Höher"].indexOf(
                  stage,
                ) + 1}{" "}
                von 4 · Durchgang {number} von höchstens {max}
              </small>
            )}
            <small>
              {neighbor
                ? together
                  ? "3 Töne am Stück · 4,5 Sekunden"
                  : "Ton " + (pos.steps + 1) + " von 3"
                : center
                  ? "Startton prüfen"
                  : pos.steps === 0
                    ? "Randton erneut prüfen"
                    : `Halbton ${pos.steps} von 4`}
              {retry ? " · Zweiter Versuch" : ""}
            </small>
            <h1>
              {neighbor
                ? [start, neighbor, start].map(nameOf).join(" – ")
                : stage}
            </h1>
            <PitchLane
              cues={cues}
              results={results}
              demoStart={demoStart}
              live={mode === "listen"}
              samples={mode === "ready" ? [] : trace}
            />
            {mode === "rate" ? (
              <>
                {reading && (
                  <strong>
                    Gesungen · {nameOf(reading.note)} ·{" "}
                    {target === reading.note
                      ? "Getroffen"
                      : target > reading.note
                        ? "Zu tief"
                        : "Zu hoch"}
                  </strong>
                )}
                <p>Könntest du diesen Ton mehrmals bequem singen?</p>
                <div className="ratings">
                  {(
                    [
                      "Leicht",
                      "Nur kurz",
                      "Unsicher",
                      "Anstrengend",
                    ] as Rating[]
                  ).map((r) => (
                    <button key={r} onClick={() => assess(r)}>
                      {r}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <p role="status">
                  {status ||
                    (together
                      ? "Hör erst zu. Sing dann alle drei Töne auf „Ma“ nach, jeweils 1,5 Sekunden. Dieser Durchlauf bleibt ohne Profileintrag."
                      : stage === "Zurück zur Mitte"
                        ? "Mach eine Pause. Fühlt sich dein Startton noch leicht an?"
                        : "Hör zu und halte „Maaa“ für 2,5 Sekunden.")}
                </p>
                {mode === "ready" &&
                  pos.steps === 0 &&
                  !center &&
                  Math.abs(start - target) > 1 && (
                    <button
                      className="plain"
                      onClick={() => {
                        setPos({
                          ...pos,
                          steps: 1,
                          target: start + Math.sign(target - start),
                        });
                        setRetry(false);
                      }}
                    >
                      Näher am Startton beginnen
                    </button>
                  )}
                {mode === "ready" && (
                  <button className="start" onClick={listen}>
                    <Mic size={18} />
                    Anhören und singen
                  </button>
                )}
                {neighbor &&
                  pos.steps === 0 &&
                  !rows.length &&
                  mode === "ready" && (
                    <button
                      onClick={() => {
                        setTogether(!together);
                        setMessage("");
                        setTrace([]);
                      }}
                    >
                      {together ? "Einzeln üben" : "Am Stück singen"}
                    </button>
                  )}
                {mode === "review" && together && (
                  <div className="buttons">
                    <button className="start" onClick={listen}>
                      Folge wiederholen
                    </button>
                    <button
                      onClick={() => {
                        setTogether(false);
                        setMessage("");
                        setTrace([]);
                        setMode("ready");
                      }}
                    >
                      Einzeln üben
                    </button>
                  </div>
                )}
                {mode === "review" && !together && (
                  <>
                    {outcome === "retry" && !retry && (
                      <button
                        onClick={() => {
                          setRetry(true);
                          setMode("ready");
                          setMessage("");
                        }}
                      >
                        Noch einmal
                      </button>
                    )}
                    <button
                      className="start"
                      onClick={() => next(outcome === "pass")}
                    >
                      {outcome === "pass"
                        ? "Weiter"
                        : stage === "Tiefer"
                          ? "Zur Mitte"
                          : "Runde abschließen"}
                    </button>
                  </>
                )}
                {busy && (
                  <button onClick={() => interrupt("Versuch gestoppt.")}>
                    Versuch stoppen
                  </button>
                )}
                {stage === "Tiefer" &&
                  !busy &&
                  (mode === "ready" || outcome === "pass") && (
                    <button onClick={() => next(false)}>
                      Tiefe abschließen
                    </button>
                  )}
              </>
            )}
            <button
              className="plain"
              onClick={() =>
                together
                  ? finish()
                  : end(
                      "Du hast die Runde beendet. Ungeprüfte Töne bleiben offen.",
                    )
              }
            >
              Aufhören
            </button>
          </>
        )}
      </article>
    </main>
  );
}
