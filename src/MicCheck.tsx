import InputControl from "./InputControl";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Mic, RotateCcw } from "lucide-react";
import { Studio } from "./audio";
import {
  steps,
  inspect,
  conclusion,
  level,
  signalDip,
  wav,
  type Frame,
} from "./micAnalysis";
import { calibrate, roomLevel } from "./inputLevel";
import "./micCheck.css";

type Attempt = {
  input: string;
  adjusted?: boolean;
  frames: Frame[];
  dip?: number;
  clip?: Blob;
};
function Download({ clip, index }: { clip: Blob; index: number }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const u = URL.createObjectURL(clip);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [clip]);
  return (
    <a download={"Stimmraum-" + (index + 1) + ".wav"} href={url}>
      Aufnahme als WAV speichern
    </a>
  );
}

function Signal({
  frames,
  index,
  elapsed,
}: {
  frames: Frame[];
  index: number;
  elapsed: number;
}) {
  const ms = steps[index].ms;
  const last = frames.at(-1);
  const notes = frames.flatMap((f) => (f.note === undefined ? [] : [f.note]));
  const high = Math.max(...notes),
    low = Math.min(...notes);
  const center = notes.length ? (high + low) / 2 : 60;
  const y = (n: number) => 50 - ((n - center) * 80) / Math.max(8, high - low);
  const x = (t: number) => (t * 400) / ms;
  const loudness = (v: number) =>
    Math.max(0, Math.min(100, ((20 * Math.log10(v) + 65) * 100) / 65));
  const label = !last
    ? "Bereit"
    : last.clipped
      ? "Zu laut"
      : last.note !== undefined
        ? "Ton erkannt"
        : last.preview !== undefined
          ? "Ton noch unsicher"
          : last.rms < 0.006
            ? "Leise"
            : "Geräusch ohne klaren Ton";
  return (
    <div className="signal">
      <div className="micRead">
        <span>Mikrofonpegel</span>
        <strong>{label}</strong>
      </div>
      <div
        className="soundLevel"
        role="meter"
        aria-label="Mikrofonpegel"
        aria-valuenow={Math.round(loudness(last?.rms ?? 0))}
      >
        <div
          style={{
            width: loudness(last?.rms ?? 0) + "%",
            background: last?.clipped ? "#b84622" : undefined,
          }}
        />
      </div>
      <svg
        viewBox="0 0 400 112"
        role="img"
        aria-label="Tonverlauf von links nach rechts. Lücken bedeuten, dass kein klarer Ton erkennbar war."
      >
        {Array.from({ length: ms / 1000 - 1 }, (_, i) => (
          <path
            key={i}
            d={"M" + x(1000 * (i + 1)) + " 0v112"}
            stroke="#dbd6ef"
            strokeDasharray="3 4"
          />
        ))}
        {frames.map((f, i) => {
          const prev = frames[i - 1];
          const px = x(f.time);
          if (index === 0)
            return (
              <path
                key={i}
                d={"M" + px + " 104v-" + Math.max(1, loudness(f.rms) * 0.95)}
                stroke="#8560e7"
                strokeWidth="2"
              />
            );
          if (f.note === undefined)
            return f.preview === undefined ? null : (
              <circle key={i} cx={px} cy={y(f.preview)} r="2" fill="#948fa6" />
            );
          return (
            <line
              key={i}
              x1={
                prev?.note !== undefined && f.time - prev.time <= 100
                  ? x(prev.time)
                  : px
              }
              y1={
                prev?.note !== undefined && f.time - prev.time <= 100
                  ? y(prev.note)
                  : y(f.note)
              }
              x2={px}
              y2={y(f.note)}
              stroke="#336ac8"
              strokeWidth="3"
              strokeLinecap="round"
            />
          );
        })}
        <path
          d={"M" + x(elapsed) + " 0v112"}
          stroke="#6a40e5"
          strokeWidth="2"
        />
      </svg>
      <small>
        {index === 0
          ? "Die Balken zeigen Geräusche im Raum."
          : "Blau zeigt deine Tonhöhe. Grau bedeutet unsicher. Bei Pausen bleibt eine Lücke."}
      </small>
    </div>
  );
}

export default function MicCheck({
  go,
}: {
  go: (page: "home" | "tools" | "lesson") => void;
}) {
  const [studio] = useState(() => new Studio());
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<
    "intro" | "ready" | "starting" | "live" | "review" | "summary"
  >("intro");
  const [results, setResults] = useState<Attempt[]>([]);
  const [record, setRecord] = useState(false);
  const [error, setError] = useState("");
  const [frames, setFrames] = useState<Frame[]>([]);
  const [time, setTime] = useState(-2000);
  const token = useRef(0),
    timer = useRef(0);
  const busy = phase === "starting" || phase === "live";
  const step = steps[index];
  const findings = useMemo(() => {
    const floor = results.length ? inspect(0, results[0].frames).noise : 0;
    return results.map((r, i) =>
      inspect(i, r.frames, r.input === results[0].input ? floor : 0),
    );
  }, [results]);
  const result = findings[index];
  const complete = results.length === steps.length;
  function stop() {
    token.current++;
    window.clearTimeout(timer.current);
    timer.current = 0;
    studio.stop();
  }
  function cancel(message = "") {
    stop();
    setFrames([]);
    setError(message);
    setPhase("ready");
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden && timer.current)
        cancel("Der Test wurde unterbrochen. Starte diesen Schritt erneut.");
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      stop();
    };
  }, [studio]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [index, phase === "summary"]);
  async function start() {
    const id = ++token.current;
    setFrames([]);
    setTime(-2000);
    setError("");
    setPhase("starting");
    function fail() {
      if (token.current === id)
        cancel(
          "Kein Mikrofon verfügbar. Prüfe die Berechtigung und das Eingabegerät und starte erneut.",
        );
    }
    timer.current = window.setTimeout(fail, 30000);
    const buffer: Frame[] = [];
    let quiet: number[] | undefined;
    let clock: (() => number) | undefined;
    try {
      const active = await studio.start(async (note, preview, samples) => {
        if (!clock || id !== token.current) return;
        if (!samples) {
          fail();
          return;
        }
        const t = clock();
        setTime(t);
        if (t < 0) return;
        if (t < step.ms) {
          buffer.push({ time: t, note, preview, ...level(samples) });
          setFrames(buffer.slice());
          return;
        }
        clock = undefined;
        const clip = record ? await studio.finishTake() : undefined;
        if (id !== token.current) return;
        const setting =
          quiet &&
          calibrate(
            quiet,
            buffer.map((f) => ({ ...f, voiced: f.note !== undefined })),
          ).setting;
        const adjusted =
          setting && studio.applySensitivity(setting) && setting.gain > 1.1;
        stop();
        const attempt = {
          input: studio.microphoneKey,
          adjusted,
          frames: buffer,
          dip: clip
            ? signalDip(clip.getChannelData(0), clip.sampleRate)
            : undefined,
          clip: clip ? wav(clip.getChannelData(0), clip.sampleRate) : undefined,
        };
        setResults((old) => {
          const next = old.slice();
          next[index] = attempt;
          return next;
        });
        setPhase("review");
      }, fail);
      if (!active || id !== token.current) return;
      // Use the test’s own quiet room and hum. Probe only this take,
      // and commit a setting only after a successful calibration.
      if (
        index === 1 &&
        studio.microphoneKey &&
        results[0]?.input === studio.microphoneKey &&
        !findings[0].check
      ) {
        quiet = results[0].frames.map((f) => f.rms);
        studio.sensitivity = {
          floor: roomLevel(quiet),
          gain: Math.max(4, studio.sensitivity.gain),
        };
      }
      clock = await studio.checkClock(step.ms, record);
      if (id !== token.current) return;
      if (!clock) {
        fail();
        return;
      }
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(fail, step.ms + 6000);
      setPhase("live");
    } catch {
      fail();
    }
  }
  function ready(i: number) {
    setIndex(i);
    setPhase("ready");
    setFrames([]);
    setError("");
  }
  const intro = phase === "intro",
    summary = phase === "summary",
    review = phase === "review";
  return (
    <main className="guide micCheck">
      <div className="guideTop">
        <label>MIKROFONTEST</label>
        <button onClick={() => go("home")}>
          {busy ? "Abbrechen" : "Zur Startseite"}
        </button>
      </div>
      {!summary && !intro && (
        <div className="steps">
          {steps.map((s, i) => (
            <i key={s.name} className={index >= i ? "filled" : ""} />
          ))}
        </div>
      )}
      <article>
        {intro ? (
          <>
            <div className="micIcon">
              <Mic size={30} />
            </div>
            <h1>Hört dich Stimmraum?</h1>
            <p>
              Sieh beim Summen und Singen, ob die App deiner Stimme folgen kann.
              Hier gibt es keinen Ton, den du treffen musst.
            </p>
            <InputControl />
            <small className="counts">7 kurze Schritte · ca. 2 Minuten</small>
            <details className="checkList">
              <summary>Welche Schritte kommen vor?</summary>
              {steps.map((s, i) => (
                <div key={s.name}>
                  <span>
                    {i + 1}. {s.name}
                  </span>
                  <small>{s.ms / 1000} s</small>
                </div>
              ))}
            </details>
            <small>
              Wähle einen ruhigen Ort und sing nur so hoch oder tief, wie es
              angenehm ist. Du kannst jeden Schritt wiederholen.
            </small>
            <label className="recordOption">
              <input
                type="checkbox"
                checked={record}
                onChange={(e) => setRecord(e.target.checked)}
              />
              Aufnahmen zum Herunterladen bereithalten
            </label>
            <small>
              {record
                ? "Jeder Schritt wird lokal aufgenommen, auch die Stille. Nur selbst heruntergeladene Dateien bleiben nach dem Verlassen erhalten."
                : "Kein Audio wird gespeichert. Die Messwerte bleiben nur bis zum Verlassen des Tests erhalten."}{" "}
              Dein Stimmprofil bleibt unverändert.
            </small>
            <button className="start" onClick={() => ready(0)}>
              Test beginnen <ArrowRight size={17} />
            </button>
            <button className="plain" onClick={() => go("tools")}>
              Lieber einen Ton treffen
            </button>
          </>
        ) : summary ? (
          <>
            <h1>Dein Mikrofontest</h1>
            <p>{conclusion(findings)}</p>
            <small>
              Das Ergebnis beschreibt die Erkennung in dieser Umgebung. Es sagt
              nichts darüber aus, ob du richtig singst.
            </small>
            <div className="checkList">
              {findings.map((r, i) => (
                <div key={r.name}>
                  <div>
                    <strong>{r.name}</strong>
                    <small className={r.check ? "retry" : ""}>
                      {r.check ? "Prüfen · " : ""}
                      {r.status}
                      {results[i].dip !== undefined && " · kurzer Pegelabfall"}
                    </small>
                  </div>
                  <button
                    aria-label={r.name + " ansehen"}
                    onClick={() => {
                      setIndex(i);
                      setFrames(results[i].frames);
                      setPhase("review");
                    }}
                  >
                    Ansehen
                  </button>
                </div>
              ))}
            </div>
            <button className="start" onClick={() => go("tools")}>
              Jetzt einen Ton treffen
            </button>
            <small>
              Dort hörst du einen Zielton und siehst, ob du höher oder tiefer
              singst. Beim Wechsel werden die Testdaten verworfen.
            </small>
            <button onClick={() => go("lesson")}>Zum Tagestraining</button>
          </>
        ) : (
          <>
            <small className="counts">
              Schritt {index + 1} von {steps.length} · {step.ms / 1000} Sekunden
            </small>
            <h1>{step.name}</h1>
            {!review && <p>{step.prompt}</p>}
            {!busy && !review && index > 0 && (
              <small>
                Warte den Countdown ab. Sing erst ab „Jetzt“ und höre bei
                „Loslassen“ auf.
              </small>
            )}
            {busy && (
              <>
                <strong className="micCue" role="status">
                  {phase === "starting"
                    ? "Mikrofon erlauben …"
                    : time < 0
                      ? "Start in " + Math.ceil(-time / 1000)
                      : time >= step.ms
                        ? "Stopp"
                        : index > 0 && time >= step.ms - 300
                          ? "Loslassen"
                          : index === 3
                            ? "Jetzt · Ma · " +
                              (1 + Math.floor(time / 1000)) +
                              " von 3"
                            : index > 0
                              ? "Jetzt · " + step.action
                              : step.action}
                </strong>
                {time >= 0 && (
                  <strong>
                    Noch{" "}
                    {Math.max(0, (step.ms - time) / 1000)
                      .toFixed(1)
                      .replace(".", ",")}{" "}
                    s
                  </strong>
                )}
              </>
            )}
            {(busy || review) && (
              <Signal
                index={index}
                frames={frames}
                elapsed={review ? step.ms : Math.max(0, time)}
              />
            )}
            {review && result && (
              <>
                <strong role="status">{result.status}</strong>
                <p>{result.tip}</p>
                {results[index].adjusted && (
                  <small>
                    Empfindlichkeit für dieses Mikrofon angepasst. Bleib beim
                    langen A im gleichen Abstand.
                  </small>
                )}
                {results[index].dip !== undefined && (
                  <small>
                    Bei etwa {results[index].dip?.toFixed(2).replace(".", ",")}{" "}
                    s wurde die Aufnahme plötzlich sehr leise. Wenn du ohne
                    Pause gesungen hast, wiederhole den Schritt. Das ist kein
                    Hinweis auf einen falschen Ton.
                  </small>
                )}
                {index > 0 && (
                  <details className="checkList">
                    <summary>Was hat die App gemessen?</summary>
                    <small>
                      Bei{" "}
                      {Math.round(
                        (result.clear * 100) / Math.max(1, result.frames),
                      )}{" "}
                      % der Messpunkte war eine Tonhöhe klar erkennbar. Das ist
                      keine Trefferquote. Die App hat {result.gaps} längere
                      Lücken zwischen erkannten Tönen und {result.jumps} große
                      Sprünge gezählt.
                    </small>
                  </details>
                )}
                {record &&
                  (results[index].clip ? (
                    <Download clip={results[index].clip} index={index} />
                  ) : (
                    <small>
                      Audioexport nicht verfügbar. Die Messung funktioniert
                      trotzdem.
                    </small>
                  ))}
                <button
                  className="start"
                  onClick={() =>
                    complete ? setPhase("summary") : ready(index + 1)
                  }
                >
                  {complete ? "Zur Auswertung" : "Weiter"}{" "}
                  <ArrowRight size={18} />
                </button>
              </>
            )}
            {error && <p role="alert">{error}</p>}
            {busy ? (
              <button onClick={() => cancel()}>Messung stoppen</button>
            ) : (
              <>
                {!review && (
                  <small>
                    Nach zwei Sekunden geht es los. Das Mikrofon stoppt
                    automatisch.
                  </small>
                )}
                <button className={review ? "" : "start"} onClick={start}>
                  {review ? (
                    <>
                      <RotateCcw size={17} />
                      Wiederholen
                    </>
                  ) : (
                    <>
                      <Mic size={18} />
                      Messung starten
                    </>
                  )}
                </button>
                {phase === "ready" && results[index] && (
                  <button
                    className="plain"
                    onClick={() => {
                      setFrames(results[index].frames);
                      setPhase("review");
                      setError("");
                    }}
                  >
                    Zum letzten Versuch
                  </button>
                )}
              </>
            )}
          </>
        )}
      </article>
    </main>
  );
}
