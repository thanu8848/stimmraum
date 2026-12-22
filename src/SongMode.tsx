import { useEffect, useRef, useState, useMemo } from "react";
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
  lines,
  melody,
  songResult,
  countInterval,
} from "./song";
import { atTime } from "./timeline";
import type { Sample } from "./analysis";
import "./song.css";

type Phase = "ready" | "permission" | "warmup" | "preview" | "sing" | "result";
export default function Song({
  profile,
  target,
  back,
}: {
  profile: Profile;
  target: number;
  back: () => void;
}) {
  const [studio] = useState(() => new Studio());
  const [phase, setPhase] = useState<Phase>("ready");
  const [now, setNow] = useState(0);
  const [echo, setEcho] = useState(false);
  const [tries, setTries] = useState(1);
  const [line, setLine] = useState<number>();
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
  const fit = useMemo(
    () => fitSong(profile, anchor ?? target),
    [profile, anchor, target],
  );
  const base = fit.base + offset;
  const cues = useMemo(() => melody(base, line), [base, line]);
  const active = atTime(cues, now);
  const current = cues[active];
  const next = cues.find((c) => c.start > now);
  const singing = phase === "sing",
    preview = phase === "preview",
    done = phase === "result";
  const busy = phase !== "ready" && !done;
  const row = current?.row ?? next?.row ?? cues.at(-1)!.row;
  const first = cues[0];
  const summary = done ? songResult(cues, trace) : [];
  const attempt = summary.filter((r) => r.verdict !== "Unklar");
  const hits = attempt.filter((r) => r.verdict === "Getroffen").length;
  const passed = summary.length === 4 && hits === 4;
  const difficult = attempt.find((r) => r.verdict !== "Getroffen");
  const note = trace.at(-1)?.note;
  const blocked = cues.some((c) => fit.blocked.has(c.note));
  const outside = cues.some((c) => !fit.safe.includes(c.note));

  function stop() {
    token.current++;
    window.clearInterval(timer.current);
    studio.stop();
    timer.current = undefined;
  }
  function reset(message = "") {
    stop();
    setTake(undefined);
    setCaptureError(false);
    setError(message);
    setTrace([]);
    setNow(0);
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
  function pickLine(n?: number) {
    setLine(n);
    setTries(1);
    reset();
  }
  async function run(listenOnly: boolean, selected = line) {
    reset();
    const id = token.current;
    window.scrollTo(0, 0);
    const samples: Sample[] = [];
    let clock: (() => number) | undefined;
    let starting = false;
    const failure = () => {
      if (id === token.current)
        reset("Prüfe Mikrofon, Zugriffsrechte und Audioausgabe.");
    };
    async function begin(key: number) {
      if (starting || id !== token.current) return;
      starting = true;
      const score = melody(key, selected);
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
              : fitSong(profile, heard.note).base + offset;
            if (key < 36 || key > 80) {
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
        const c = cues[atTime(cues, time)];
        const valid = c && (echo || !guide || time - c.start >= 380);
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
        <small>Eigenes Übungslied · 4 Zeilen · 3 Tonhöhen</small>
        <h1>Hell wird der Tag</h1>
        {!busy && !done && (
          <div className="practiceModes">
            <button
              aria-pressed={!echo}
              onClick={() => {
                setEcho(false);
                pickLine();
              }}
            >
              Mit Klavier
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
        {done ? (
          <>
            <h2>
              {attempt.length
                ? hits +
                  " von " +
                  attempt.length +
                  " messbaren Wörtern getroffen"
                : "Keine klaren Töne erkannt"}
            </h2>
            <p>
              {echo
                ? passed && line === lines.length - 1
                  ? "Alle vier Töne der letzten Zeile getroffen. Probier das ganze Lied aus."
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
                      ? "Alle Töne getroffen. Probier es ohne Klavierhilfe."
                      : "Einige Wörter blieben offen. Wiederhole die Zeile in Ruhe."}
            </p>
            {echo && (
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
              Die Auswertung vergleicht die Tonhöhe im Zeitfenster jedes Wortes.
              Unklare Stellen zählen nicht.
            </small>
            <div className="buttons">
              {echo && (
                <>
                  {passed &&
                    line !== undefined &&
                    line < lines.length - 1 &&
                    !melody(base, line + 1).some((c) =>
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
                  {passed && line === lines.length - 1 && (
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
                    disabled={base <= 36}
                    aria-label="Lied tiefer"
                    onClick={() => setOffset(offset - 1)}
                  >
                    −
                  </button>
                  <div>
                    <strong>
                      {nameOf(base)} – {nameOf(base + 4)}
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
                    disabled={base >= 80}
                    aria-label="Lied höher"
                    onClick={() => setOffset(offset + 1)}
                  >
                    +
                  </button>
                </div>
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
                      onClick={() => setLine(undefined)}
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
                  (line === undefined || line === r) && (
                    <div key={r} className={row === r ? "leadLine" : ""}>
                      {words.map((w, i) => (
                        <span
                          key={i}
                          className={
                            (singing || preview) &&
                            current?.row === r &&
                            current.label === w
                              ? "currentWord"
                              : ""
                          }
                        >
                          {w}
                        </span>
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
                  {headline}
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
                <PitchLane
                  cues={cues}
                  samples={trace}
                  live={singing}
                  songTime={now}
                />
                <div className="advice">
                  {singing && current
                    ? note !== undefined
                      ? nameOf(note) + " · " + direction(note - current.note)
                      : !echo && guide && now - current.start < 380
                        ? "Klavier · " + nameOf(current.note)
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
                <button onClick={() => reset()}>
                  <Square size={15} />
                  Stoppen
                </button>
              </>
            ) : (
              <>
                {echo ? (
                  <p>
                    Hör dir die Zeile auf dem Klavier an. Nach drei Klicks
                    singst du sie allein nach. Die Balken zeigen dir die Höhe
                    und Dauer jedes Tons.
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
                        Kurzer Klavierton bei jedem Wort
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
                      auf den ersten Klavierton. Nach dem Countdown singst du „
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
                      Auswertung. Kopfhörer vermeiden Klavierklang in deiner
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
              </>
            )}
          </>
        )}
      </article>
    </main>
  );
}
