import InstrumentChoice, { useInstrument } from "./InstrumentChoice";
import { Fragment, useEffect, useRef, useState, useMemo } from "react";
import { ArrowLeft, Mic, Volume2, Square } from "lucide-react";
import { Studio } from "./audio";
import Compare from "./Compare";
import PitchLane from "./PitchLane";
import { nameOf, direction } from "./pitch";
import { type Profile, measure } from "./rangeAnalysis";
import {
  echoClock,
  lineAdvice,
  fitSong,
  songPulse,
  scoringWindow,
} from "./song";
import { atTime } from "./timeline";
import type { Sample } from "./analysis";
import { songbook, notesFor, lyrics, recommend, type Piece } from "./songbook";
import {
  appendAttempts,
  atSpeed,
  compareAttempts,
  makeAttempt,
  type SongAttempt,
  type SongSettings,
} from "./songAttempts";
import { evaluate, type Result } from "./assessment";
import { suggest, type Drill } from "./coach";
import ExercisePlayer from "./ExercisePlayer";
import "./song.css";
import { useSeries } from "./PracticeSeries";
import { songBlocks } from "./series";

type Phase = "ready" | "permission" | "warmup" | "preview" | "sing" | "result";
export default function Song({
  profile,
  target,
  save,
  coached = false,
  back,
}: {
  profile: Profile;
  target: number;
  save: (profile: Profile) => boolean;
  coached?: boolean;
  back: () => void;
}) {
  const soundName = useInstrument();
  const series = useSeries();
  const [studio] = useState(() => new Studio());
  const [phase, setPhase] = useState<Phase>("ready");
  const [now, setNow] = useState(0);
  const suggested = useMemo(
    () => recommend(profile, target),
    [profile, target],
  );
  const initial = coached ? suggested : undefined;
  const [piece, setPiece] = useState(initial?.piece ?? songbook[0]);
  const [solo, setSolo] = useState(!!initial);
  const [drill, setDrill] = useState<Drill>();
  const lines = useMemo(() => lyrics(piece), [piece]);
  const original = piece === songbook[0];
  const tip = useMemo(
    () =>
      original || piece === suggested?.piece
        ? suggested
        : (recommend(profile, target, piece) ?? suggested),
    [original, piece, suggested, profile, target],
  );
  const [echo, setEcho] = useState(!!initial);
  const [speed, setSpeed] = useState(100);
  const [visual, setVisual] = useState(true);
  const [review, setReview] = useState(false);
  const [finished, setFinished] = useState<SongAttempt>();
  const [feedback, setFeedback] = useState("");
  const [notice, setNotice] = useState<"saved" | "error">();
  const saveLabel =
    notice === "saved"
      ? "Im Lernpfad gespeichert."
      : "Speichern fehlgeschlagen.";
  const related = useRef<SongAttempt[]>([]);
  const previous = useRef<SongAttempt>(undefined);
  const correction = useRef<SongAttempt>(undefined);
  // A running series outlives the render that started it.
  const currentProfile = useRef(profile);
  const [tries, setTries] = useState(1);
  const [line, setLine] = useState<number | undefined>(initial?.line);
  const [trace, setTrace] = useState<Sample[]>([]);
  const [error, setError] = useState("");
  const [record, setRecord] = useState(true);
  const [take, setTake] = useState<AudioBuffer>();
  const [captureError, setCaptureError] = useState(false);
  const [guide, setGuide] = useState(true);
  const [warm, setWarm] = useState(false);
  const [anchor, setAnchor] = useState<number>();
  const [offset, setOffset] = useState(0);
  const token = useRef(0),
    timer = useRef<number>(undefined);
  const layout = useMemo(
    () => (solo ? notesFor(piece, 0, line) : piece.score),
    [piece, solo, line],
  );
  const fit = useMemo(
    () => fitSong(profile, anchor ?? target, layout),
    [profile, anchor, target, layout],
  );
  const base = fit.base + offset;
  const cues = useMemo(
    () => atSpeed(notesFor(piece, base, line), speed),
    [piece, base, line, speed],
  );
  const active = atTime(cues, now);
  const current = cues[active];
  const next = cues.find((c) => c.start > now);
  const singing = phase === "sing",
    preview = phase === "preview",
    done = phase === "result";
  const busy = phase !== "ready" && !done;
  const row = current?.row ?? next?.row ?? cues.at(-1)!.row;
  const first = cues[0];
  const summary = done ? evaluate(cues, trace) : [];
  const offer =
    done && line !== undefined ? suggest(summary, trace) : undefined;
  const attempt = summary.filter(
    (r) => r.verdict !== "Unklar" && r.verdict !== "Kurz",
  );
  const hits = attempt.filter((r) => r.verdict === "Getroffen").length;
  const passed = summary.length > 0 && hits === summary.length;
  const difficult = attempt.find((r) => r.verdict !== "Getroffen");
  const note = trace.at(-1)?.note;
  const blocked = cues.some((c) => fit.blocked.has(c.note));
  const outside = cues.some((c) => !fit.safe.includes(c.note));

  function settings(
    key: number,
    selected?: number,
    stage?: number,
  ): SongSettings {
    const automatic = stage !== undefined;
    return {
      songId: piece.id,
      base: key,
      transpose: offset,
      speed,
      goal:
        echo && tip?.piece === piece && tip.line === selected
          ? tip.skill
          : !visual || (automatic && stage > 0)
            ? "blind"
            : "song",
      scope: automatic || selected !== undefined ? "passage" : "whole",
      mode: echo || automatic ? "guided" : "free",
      format: automatic ? "series" : "single",
      instrument: soundName,
      visual: automatic ? stage === 0 && visual : visual,
      audio: automatic
        ? stage < 2
          ? "example"
          : stage === 2
            ? "start"
            : "clicks"
        : echo
          ? "example"
          : guide
            ? "guide"
            : "start",
    };
  }
  function persist(...extra: SongAttempt[]) {
    const data = currentProfile.current;
    const updated = {
      ...data,
      songAttempts: appendAttempts(data.songAttempts, extra),
    };
    if (save(updated)) {
      currentProfile.current = updated;
      setNotice("saved");
    } else setNotice("error");
  }
  function complete(take: Result, key: number, selected?: number) {
    const before = previous.current,
      drill = correction.current;
    related.current = before && drill ? [before, drill] : [];
    const options = settings(key, selected);
    if (before && drill) options.goal = before.goal;
    const item = makeAttempt(
      options,
      take,
      before && drill ? { beforeId: before.id, drillId: drill.id } : undefined,
    );
    setFinished(item);
    if (item && echo) persist(...related.current, item);
    if (item && before && drill) {
      const delta = compareAttempts(before, item);
      setFeedback(
        delta === undefined
          ? "Die beiden Versuche sind nicht sicher vergleichbar."
          : delta > 0
            ? "Nach der Zwischenübung hast du " +
              item.hits +
              " statt " +
              before.hits +
              " von " +
              item.planned +
              " Tönen getroffen."
            : "Noch keine klare Verbesserung. Lass die Stelle für heute ruhen oder sing sie später langsamer.",
      );
    }
    previous.current = item;
    correction.current = undefined;
  }
  function startSeries() {
    reset();
    let before: SongAttempt | undefined, drill: SongAttempt | undefined;
    series.start(
      songBlocks(piece.title, cues),
      undefined,
      (take, stage, exercise) => {
        const link =
          before && (exercise || drill)
            ? {
                beforeId: before.id,
                exercise,
                drillId: exercise ? undefined : drill?.id,
              }
            : undefined;
        const options = settings(base, take[0].row, stage);
        if (exercise) options.speed = 100;
        if (link && before) options.goal = before.goal;
        const item = makeAttempt(options, take, link);
        if (exercise) {
          drill = item;
          if (item && before) persist(before, item);
        } else {
          if (item) persist(...(before && drill ? [before, drill] : []), item);
          before = item;
          drill = undefined;
        }
      },
      !visual,
    );
  }
  function stop() {
    token.current++;
    window.clearInterval(timer.current);
    studio.stop();
    timer.current = undefined;
  }
  function reset(message = "", retry = false) {
    stop();
    setReview(false);
    setNotice(undefined);
    setFeedback("");
    setFinished(undefined);
    setTake(undefined);
    setCaptureError(false);
    setError(message);
    setTrace([]);
    setNow(0);
    if (!retry) previous.current = correction.current = undefined;
    setPhase("ready");
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden && timer.current !== undefined)
        reset("Unterbrochen. Starte erneut, wenn du bereit bist.");
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", hide);
    };
  }, [studio]);
  function choose(song: Piece, coach = false) {
    setPiece(song);
    setEcho(coach);
    setSolo(coach);
    setLine(coach ? tip?.line : undefined);
    setOffset(0);
    setTries(1);
    reset();
  }
  function pickLine(n?: number) {
    if (solo && n !== line) {
      setSolo(false);
      setOffset(0);
    }
    setLine(n);
    setTries(1);
    reset();
  }
  async function run(listenOnly: boolean, selected = line) {
    reset("", !listenOnly && selected === line);
    const id = token.current;
    window.scrollTo(0, 0);
    const samples: Sample[] = [];
    let clock: (() => number) | undefined;
    let starting = false;
    let playing = cues;
    const failure = () => {
      if (id === token.current)
        reset("Prüfe Mikrofon, Zugriffsrechte und Audioausgabe.");
    };
    async function begin(key: number) {
      if (starting || id !== token.current) return;
      starting = true;
      const score = atSpeed(notesFor(piece, key, selected), speed);
      if (
        !listenOnly &&
        score.some((c) => fit.blocked.has(c.note) || c.note < 36 || c.note > 84)
      ) {
        reset(
          "Diese Tonlage passt gerade nicht. Wähle die automatische Tonlage oder pausiere.",
        );
        return;
      }
      playing = score;
      const end = score.at(-1)!.start + score.at(-1)!.duration;
      clock = await studio.song(score, listenOnly, guide, echo, record);
      if (!clock || id !== token.current) return;
      window.clearInterval(timer.current);
      setPhase(listenOnly || echo ? "preview" : "sing");
      setNow(echo && !listenOnly ? 0 : clock());

      timer.current = window.setInterval(async () => {
        if (id !== token.current || !clock) return;
        const time = clock();
        const clockState =
          echo && !listenOnly
            ? echoClock(time, score)
            : { listening: false, display: time };
        setNow(clockState.display);
        if (echo && !listenOnly)
          setPhase(clockState.listening ? "preview" : "sing");
        if (time >= end) {
          window.clearInterval(timer.current);
          if (record && !listenOnly) {
            const audio = await studio.finishTake();
            if (id !== token.current) return;
            setTake(audio);
            setCaptureError(!audio);
          }
          if (!listenOnly) complete(evaluate(score, samples), key, selected);
          stop();
          setNow(0);
          setPhase(listenOnly ? "ready" : "result");
        }
      }, 32);
    }
    try {
      if (listenOnly) {
        setPhase("preview");
        await begin(base);
        return;
      }
      setPhase("permission");
      timer.current = window.setTimeout(() => {
        if (id === token.current)
          reset("Kein Zugriff. Erlaube das Mikrofon und versuche es erneut.");
      }, 30000);
      const tuning: Sample[] = [];
      const ok = await studio.start((n, previewNote) => {
        if (id !== token.current) return;
        if (!clock) {
          if (echo || !warm || starting) return;
          const time = performance.now();
          tuning.push({ time, note: n });
          while (tuning[0].time < time - 1500) tuning.shift();
          const heard = measure(
            tuning,
            n === undefined ? target : Math.round(n),
          );
          if (heard && heard.duration >= 800) {
            const key = profile.start
              ? base
              : fitSong(profile, heard.note, layout).base + offset;
            if (key < fit.minKey || key > fit.maxKey) {
              reset("Wähle die automatische Tonlage.");
              return;
            }
            setAnchor(heard.note);
            void begin(key).catch(failure);
          }
          return;
        }
        const time = clock();
        if (time < 0) return;
        const c = playing[atTime(playing, time)];
        const valid = c && (echo || !guide || time >= scoringWindow(c).from);
        samples.push({
          time,
          note: valid ? n : undefined,
          preview: valid ? previewNote : undefined,
        });
        setTrace([...samples]);
      }, failure);
      if (!ok || id !== token.current) return;
      window.clearTimeout(timer.current);
      if (warm && !echo) {
        setPhase("warmup");
        timer.current = window.setTimeout(
          () =>
            reset(
              "Kein stabiler Ton. Versuche ein gleichmäßiges „Ah“ oder starte direkt.",
            ),
          9000,
        );
      } else await begin(base);
    } catch {
      failure();
    }
  }

  if (series.screen) return series.screen;
  const launch = (
    <div className="seriesLaunch">
      <button className="start" disabled={blocked} onClick={startSeries}>
        Automatisch üben
      </button>
      <small>
        {line === undefined
          ? "Das Lied in Abschnitten von bis zu zwei Zeilen"
          : "Die gewählte Zeile"}{" "}
        · bis zu 6 Runden pro Abschnitt mit immer weniger Hilfe. 3 Sekunden
        Pause, ohne Aufnahme. Geführte Serie mit Speicherung im Lernpfad.
      </small>
    </div>
  );
  if (drill)
    return (
      <main className="guide assessment lesson">
        <article>
          <ExercisePlayer
            task={drill}
            onAttempt={(take, stage) => {
              if (!finished) return;
              const item = makeAttempt(
                {
                  ...settings(base, line, stage),
                  speed: 100,
                  visual: stage === undefined || stage === 0,
                  audio:
                    stage === undefined
                      ? "example"
                      : settings(base, line, stage).audio,
                },
                take,
                { beforeId: finished.id, exercise: drill.title },
              );
              correction.current = item;
              if (item && echo) persist(finished, item);
            }}
            practice={false}
            index={0}
            lesson={{ prompt: drill.prompt, number: 1, total: 1 }}
            finish={() => setDrill(undefined)}
            back={(retry) => {
              setDrill(undefined);
              if (retry) {
                setTries((t) => t + 1);
                void run(false);
              }
            }}
          />
        </article>
      </main>
    );
  const countInterval = songPulse(cues);
  const count = Math.ceil(-now / countInterval);
  const counting = singing && now < 0 && count <= 3;
  const headline =
    phase === "permission"
      ? "Mikrofon erlauben …"
      : phase === "warmup"
        ? "Sing ein ruhiges „Ah“ für zwei Sekunden"
        : now < 0 && !preview
          ? count > 3
            ? "Hör auf " + nameOf(first.note) + " · gleich geht’s los"
            : count + " · gleich „" + first.label + "“"
          : current
            ? (preview ? "Hör zu" : "Sing") +
              " · " +
              current.label +
              " · " +
              nameOf(current.note) +
              " · " +
              (Math.ceil((current.start + current.duration - now) / 100) / 10)
                .toFixed(1)
                .replace(".", ",") +
              " s"
            : "Atempause";
  const change =
    next && current
      ? next.note > current.note
        ? "höher"
        : next.note < current.note
          ? "tiefer"
          : "gleich hoch"
      : "";
  return (
    <main className="song">
      <div className="songTop">
        <button
          onClick={() => {
            stop();
            back();
          }}
        >
          <ArrowLeft size={17} />
          Training
        </button>
        <label>SONG-MODUS</label>
      </div>
      <article>
        {!busy && !done && (
          <div className="songLibrary">
            <label htmlFor="songChoice">Kostenlose Lieder</label>
            <select
              id="songChoice"
              value={piece.title}
              onChange={(e) =>
                choose(songbook.find((p) => p.title === e.target.value)!)
              }
            >
              {songbook.map((p) => (
                <option key={p.title}>{p.title}</option>
              ))}
            </select>
          </div>
        )}
        {(busy || done) && <h1>{piece.title}</h1>}
        {!busy && !done && (
          <>
            <small>
              {piece.credit} · {lines.length} Zeilen
            </small>
            {piece.title === "O Tannenbaum" && speed === 100 && (
              <small>
                „O“ 0,6 s · „Tan-“ 0,9 s · „nen-“ 0,3 s · „baum“ 1,8 s
              </small>
            )}
            {tip &&
              echo &&
              (!solo || (tip.piece === piece && tip.line === line)) && (
                <div className="songTip">
                  <strong>
                    {solo ? "Deine Übezeile" : "Dein Coach empfiehlt"} ·{" "}
                    {tip.piece !== piece ? tip.piece.title + " · " : ""}Zeile{" "}
                    {tip.line + 1}
                  </strong>
                  <span>
                    {tip.goal}{" "}
                    {tip.confirmed &&
                      "Die empfohlene Lage liegt in deinem angenehmen Bereich."}
                  </span>
                  {!solo && (
                    <button onClick={() => choose(tip.piece, true)}>
                      Empfehlung öffnen
                    </button>
                  )}
                </div>
              )}
          </>
        )}
        {!busy && !done && (
          <>
            <InstrumentChoice />
            <div className="practiceModes" role="group" aria-label="Singweise">
              <button
                aria-pressed={!echo}
                onClick={() => {
                  setEcho(false);
                  pickLine();
                }}
              >
                Frei singen
              </button>
              <button
                aria-pressed={echo}
                onClick={() => {
                  setEcho(true);
                  pickLine(line ?? 0);
                }}
              >
                Zeile nachsingen
              </button>
            </div>
            <small>
              {echo
                ? "Geführtes Liedtraining · Messbare Versuche werden lokal im Lernpfad gespeichert."
                : "Frei singen · Du entscheidest danach über die Auswertung."}
            </small>
            <div className="songOptions">
              <label>
                Tempo{" "}
                <select
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                >
                  {[60, 75, 90, 100, 110, 125].map((n) => (
                    <option key={n} value={n}>
                      {n} %
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={visual}
                  onChange={(e) => setVisual(e.target.checked)}
                />{" "}
                Tonbalken anzeigen
              </label>
            </div>
          </>
        )}
        {echo && (
          <small className="roundInfo">
            Zeile {(line ?? 0) + 1} von {lines.length} · Versuch {tries} ·{" "}
            {done
              ? "Auswertung"
              : preview
                ? "1. Zuhören"
                : singing && now < 0
                  ? "2. Einzählen"
                  : singing
                    ? "3. Nachsingen"
                    : "Hören und nachsingen"}
          </small>
        )}
        {done && !echo && !review ? (
          <>
            <h2>{line === undefined ? "Lied beendet" : "Zeile beendet"}</h2>
            <div className="buttons">
              <button className="start" onClick={() => run(false)}>
                Noch einmal
              </button>
              <button onClick={() => pickLine(line)}>Zur Auswahl</button>
              <button onClick={() => setReview(true)}>
                Auswertung ansehen
              </button>
              <button
                onClick={() => {
                  setEcho(true);
                  pickLine(line ?? 0);
                }}
              >
                Zeile nachsingen
              </button>
            </div>
            {captureError && <small>Die Aufnahme war nicht verfügbar.</small>}
            {take && (
              <Compare
                cues={cues}
                take={take}
                discard={() => setTake(undefined)}
              />
            )}
          </>
        ) : done ? (
          <>
            <h2>
              {attempt.length
                ? hits +
                  " von " +
                  attempt.length +
                  (original
                    ? " messbaren Wörtern getroffen"
                    : " messbaren Silben getroffen")
                : "Keine klaren Töne erkannt"}
            </h2>
            <p>
              {echo
                ? passed && solo
                  ? "Alle Töne der Übezeile getroffen. Probiere die ganze Melodie."
                  : passed && line === lines.length - 1
                    ? "Alle Töne der letzten Zeile getroffen. Probier die ganze Melodie aus."
                    : lineAdvice(summary)
                : !attempt.length
                  ? "Prüfe den Mikrofonabstand und sing eine Zeile nach."
                  : difficult
                    ? "Bei „" +
                      difficult.label +
                      "“ in Zeile " +
                      (difficult.row + 1) +
                      " " +
                      (
                        {
                          "Zu hoch": "etwas tiefer einsetzen.",
                          "Zu tief": "etwas höher einsetzen.",
                          Kurz: "den Ton länger halten.",
                          Schwankend: "den Ton ruhiger halten.",
                        } as Record<string, string>
                      )[difficult.verdict]
                    : attempt.length === summary.length
                      ? "Alle Töne getroffen. Probier es ohne Hörhilfe."
                      : "Einige Stellen blieben offen. Wiederhole die Zeile in Ruhe."}
            </p>
            {feedback && <strong role="status">{feedback}</strong>}
            {notice && <small role="status">{saveLabel}</small>}
            {!finished && <small>Zu wenig klare Töne für den Lernpfad.</small>}
            {!echo && finished && notice !== "saved" && (
              <button onClick={() => persist(...related.current, finished)}>
                {related.current.length
                  ? "Beide Versuche und Zwischenübung übernehmen"
                  : "In den Lernpfad übernehmen"}
              </button>
            )}

            {offer && finished && !finished.drillId && (
              <div className="songTip">
                <strong>{offer.title}</strong>
                <span>{offer.reason}</span>
                <button
                  onClick={() => {
                    correction.current = undefined;
                    setDrill(offer);
                    window.scrollTo(0, 0);
                  }}
                >
                  Stelle gezielt üben
                </button>
              </div>
            )}
            {line !== undefined && (
              <PitchLane cues={cues} samples={trace} live={false} songReview />
            )}
            <div className="wordResults">
              {summary.map((c) => (
                <div
                  key={c.start}
                  className={c.verdict === "Getroffen" ? "correct" : ""}
                >
                  <strong>{c.label}</strong>
                  {nameOf(c.note)} · {c.verdict}
                </div>
              ))}
            </div>
            {take && (
              <Compare
                cues={cues}
                take={take}
                discard={() => setTake(undefined)}
              />
            )}
            {captureError && (
              <small>
                Die Aufnahme war in diesem Browser nicht verfügbar. Deine
                Auswertung bleibt erhalten.
              </small>
            )}
            <small>
              Die Auswertung vergleicht die Tonhöhe pro Silbe. Unklare Stellen
              zählen nicht.
            </small>
            {launch}
            <div className="buttons">
              {echo && (
                <>
                  {passed &&
                    line !== undefined &&
                    line < lines.length - 1 &&
                    !solo &&
                    !notesFor(piece, base, line + 1).some((c) =>
                      fit.blocked.has(c.note),
                    ) && (
                      <button
                        className="start"
                        onClick={() => {
                          const n = line + 1;
                          setLine(n);
                          setTries(1);
                          void run(false, n);
                        }}
                      >
                        Nächste Zeile
                      </button>
                    )}
                  {passed && (solo || line === lines.length - 1) && (
                    <button
                      className="start"
                      onClick={() => {
                        setEcho(false);
                        pickLine();
                      }}
                    >
                      Ganzes Lied üben
                    </button>
                  )}
                  <button
                    className={passed ? "hear" : "start"}
                    onClick={() => {
                      setTries((t) => t + 1);
                      void run(false);
                    }}
                  >
                    Zeile wiederholen
                  </button>
                  <button onClick={() => pickLine(line)}>Zur Auswahl</button>
                </>
              )}
              {difficult && line === undefined && (
                <button
                  className="start"
                  onClick={() => {
                    setLine(difficult.row);
                    reset();
                  }}
                >
                  Zeile {difficult.row + 1} üben
                </button>
              )}
              {!echo && <button onClick={() => reset()}>Noch einmal</button>}
            </div>
          </>
        ) : (
          <>
            {!busy && (
              <>
                <div className="songKey">
                  <button
                    disabled={base <= fit.minKey}
                    aria-label="Lied tiefer"
                    onClick={() => setOffset(offset - 1)}
                  >
                    −
                  </button>
                  <div>
                    <strong>
                      {nameOf(Math.min(...cues.map((c) => c.note)))} –{" "}
                      {nameOf(Math.max(...cues.map((c) => c.note)))}
                    </strong>
                    <small>
                      {offset
                        ? "Manuell verschoben"
                        : anchor && !profile.start
                          ? "Dein Einsington"
                          : fit.source}
                    </small>
                  </div>
                  <button
                    disabled={base >= fit.maxKey}
                    aria-label="Lied höher"
                    onClick={() => setOffset(offset + 1)}
                  >
                    +
                  </button>
                </div>
                {solo && (
                  <small>
                    Die Tonlage ist für diese Zeile gewählt. Beim ganzen Lied
                    kann sie anders sein.
                  </small>
                )}
                {offset !== 0 && (
                  <button className="link" onClick={() => setOffset(0)}>
                    Zur automatischen Tonlage
                  </button>
                )}
                <small>
                  {blocked
                    ? "Ein Ton war zuletzt anstrengend. Verschiebe das Lied oder pausiere."
                    : outside
                      ? "Vorschlag zum Ausprobieren. Noch nicht alle Töne sind als angenehm bestätigt."
                      : "Die Töne liegen in deinem bestätigten Komfortbereich."}
                </small>
                <div className="linePick">
                  {!echo && (
                    <button
                      aria-pressed={line === undefined}
                      onClick={() => pickLine()}
                    >
                      Ganzes Lied
                    </button>
                  )}
                  {lines.map((_, i) => (
                    <button
                      key={i}
                      aria-label={"Zeile " + (i + 1)}
                      aria-pressed={line === i}
                      onClick={() => pickLine(i)}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
              </>
            )}
            <div className="lyrics">
              {lines.map(
                (words, r) =>
                  (busy ? row === r : line === undefined || line === r) && (
                    <div key={r} className={row === r ? "leadLine" : ""}>
                      {words.map((w, i) => (
                        <Fragment key={i}>
                          <span
                            key={i}
                            className={
                              (singing || preview) &&
                              current?.row === r &&
                              cues.filter((c) => c.row === r)[i] === current
                                ? "currentWord"
                                : ""
                            }
                          >
                            {w.replace(/-$/, "")}
                          </span>
                          {!w.endsWith("-") ? " " : null}
                        </Fragment>
                      ))}
                    </div>
                  ),
              )}
            </div>
            {busy ? (
              <>
                {record && singing && now >= 0 && (
                  <small className="rec">● Aufnahme läuft</small>
                )}
                <strong className="call" role="status">
                  {visual
                    ? headline
                    : current
                      ? (preview ? "Hör zu · " : "Sing · ") + current.label
                      : headline}
                </strong>
                {counting && (
                  <div className="countBar" aria-hidden="true">
                    <i
                      style={{
                        width:
                          Math.min(100, (-now * 100) / (3 * countInterval)) +
                          "%",
                      }}
                    />
                  </div>
                )}
                {visual && (
                  <>
                    {" "}
                    <PitchLane
                      cues={cues}
                      samples={trace}
                      live={singing}
                      songTime={now}
                    />
                    <div className="advice">
                      {singing && current
                        ? note !== undefined
                          ? nameOf(note) +
                            " · " +
                            direction(note - current.note)
                          : !echo && guide && now - current.start < 380
                            ? soundName + " · " + nameOf(current.note)
                            : trace.at(-1)?.preview !== undefined
                              ? "Ton noch unsicher"
                              : "Kein klarer Ton"
                        : preview
                          ? "Hör dir die Melodie an"
                          : now < 0
                            ? "Dein Einsatz nach drei Klicks"
                            : "Kurz Luft holen"}
                    </div>
                    {next && (
                      <small>
                        Danach „{next.label}“ · {nameOf(next.note)} {change}
                      </small>
                    )}
                  </>
                )}
                <button onClick={() => reset()}>
                  <Square size={15} />
                  Stoppen
                </button>
              </>
            ) : (
              <>
                {echo && launch}
                {echo && <strong>Einzelversuch</strong>}
                {echo ? (
                  <p>
                    Hör dir die Zeile an. Nach drei Klicks singst du sie allein
                    nach.{" "}
                    {visual &&
                      "Die Balken zeigen dir die Höhe und Dauer jedes Tons."}
                  </p>
                ) : (
                  <>
                    <div className="checks">
                      <label>
                        <input
                          type="checkbox"
                          checked={guide}
                          onChange={(e) => setGuide(e.target.checked)}
                        />
                        Kurzer Begleitton bei jeder Silbe
                      </label>
                      <label>
                        <input
                          type="checkbox"
                          checked={warm}
                          onChange={(e) => setWarm(e.target.checked)}
                        />
                        Mit einem gesungenen „Ah“ starten
                      </label>
                    </div>
                    <p>
                      {warm ? "Sing zuerst ein gleichmäßiges „Ah“. " : ""}Hör
                      auf den Startton. Nach dem Countdown singst du „
                      {first.label}“. Verwende am besten Kopfhörer.
                    </p>
                  </>
                )}
                <div className="checks takeOption">
                  <label>
                    <input
                      type="checkbox"
                      checked={record}
                      onChange={(e) => setRecord(e.target.checked)}
                    />
                    Gesang für den Hörvergleich aufnehmen
                  </label>
                  {record && (
                    <small>
                      Nur lokal bis zum nächsten Versuch oder Verlassen der
                      Auswertung. Kopfhörer reduzieren die Begleitung in deiner
                      Aufnahme.
                    </small>
                  )}
                </div>
                {error && <p role="alert">{error}</p>}
                <div className="buttons">
                  <button className="hear" onClick={() => run(true)}>
                    <Volume2 size={18} />
                    Vorspielen
                  </button>
                  <button
                    className="start"
                    disabled={blocked}
                    onClick={() => run(false)}
                  >
                    <Mic size={18} />
                    {echo ? "Zeile starten" : "Mitsingen"}
                  </button>
                </div>
                {!echo && launch}
                {notice && <small role="status">{saveLabel}</small>}
              </>
            )}
          </>
        )}
      </article>
    </main>
  );
}
