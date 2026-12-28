import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  AudioLines,
  ShieldCheck,
  CircleHelp,
  Minus,
  Plus,
  Volume2,
  Mic,
  Square,
  X,
  Music2,
  Activity,
  Headphones,
  Check,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { cents, direction, hz, nameOf, tolerance } from "./pitch";
import MicCheck from "./MicCheck";
import { Studio } from "./audio";
import "./style.css";
import PitchLane from "./PitchLane";
import { sequence } from "./timeline";
import Song from "./SongMode";
import Assessment from "./Placement";
import Guide from "./Guide";
import ProfilePage from "./Profile";
import { readProfile, writeProfile } from "./profileStorage";
import { Today, Training } from "./Training";
import {
  easy,
  measure,
  today,
  type Profile,
  type Reading,
  type Rating,
} from "./rangeAnalysis";

import "./studio.css";

function Artwork() {
  return (
    <svg className="art" viewBox="0 0 450 140" aria-hidden="true">
      <defs>
        <linearGradient id="wave">
          <stop stopColor="#b69aff" stopOpacity="0" />
          <stop offset=".38" stopColor="#8961fa" />
          <stop offset=".75" stopColor="#af82fa" />
          <stop offset="1" stopColor="#ff937a" stopOpacity=".1" />
        </linearGradient>
      </defs>
      {Array.from({ length: 22 }, (_, i) => (
        <path
          key={i}
          fill="none"
          stroke="url(#wave)"
          strokeWidth="1.2"
          opacity=".62"
          d={`M0 85 C100 ${130 - i * 4} 108 ${-30 + i * 6} 205 ${72 + i * 2} S310 ${145 - i * 7} 450 ${34 + i * 3}`}
        />
      ))}
      <g fill="#7549e8">
        <path
          transform="translate(254 16) rotate(12)"
          d="M0 0L45 -14V28a11 8 -20 1 1 -6 -6V0L6 10V42a11 8 -20 1 1 -6 -6Z"
        />
        <path d="M122 16 Q123 26 132 27 Q123 28 122 38 Q121 28 112 27 Q121 26 122 16M363 87l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" />
      </g>
      <Music2
        x="166"
        y="85"
        width="36"
        height="36"
        stroke="#fa906c"
        strokeWidth="3"
        transform="rotate(-16 184 103)"
      />
      <path fill="#ff996d" d="M352 12l3 10 10 3-10 3-3 10-3-10-10-3 10-3Z" />
      <circle cx="224" cy="40" r="3" fill="#b9a2ff" />
    </svg>
  );
}

type Point = import("./analysis").Sample;

function App() {
  const [guide, setGuide] = useState<boolean | "first">(false);
  const [freshStart, setFreshStart] = useState<number>();
  const [screen, setScreen] = useState<"home" | "lesson" | "check" | "tools">(
    "home",
  );
  function navigate(
    screen:
      | "home"
      | "lesson"
      | "check"
      | "tools"
      | "profile"
      | "first"
      | "guide"
      | "song"
      | "coachSong",
  ) {
    stop();
    setError("");
    setPending(undefined);
    setNotice("");
    setFreshStart(undefined);
    if (screen === "profile") setShowProfile(true);
    else if (screen === "first") setGuide("first");
    else if (screen === "guide") setGuide(true);
    else if (screen === "coachSong") {
      setScreen("home");
      setSong("coach");
    } else if (screen === "song") setSong(true);
    else setScreen(screen);
    window.scrollTo(0, 0);
  }
  const [song, setSong] = useState<boolean | "coach">(false);
  const [profile, setProfile] = useState(readProfile);
  const [assessment, setAssessment] = useState<{
    start: number;
    single: import("./assessment").Single;
    exploration?: import("./voiceRange").Exploration;
  }>();
  const [showProfile, setShowProfile] = useState(false);
  const [pending, setPending] = useState<Reading>();
  const [notice, setNotice] = useState("");
  function saveProfile(value: Profile) {
    if (!writeProfile(value)) return false;
    setProfile(value);
    return true;
  }
  function recordTraining(rating: Rating) {
    if (!pending) return;
    const saved = saveProfile({
      ...profile,
      history: [
        ...profile.history,
        { ...pending, day: today(), rating, target, stage: "Training" },
      ],
    });
    setPending(undefined);
    setNotice(
      !saved
        ? "Speichern fehlgeschlagen."
        : rating === "Anstrengend"
          ? "Gespeichert. Mach bitte eine Pause."
          : "Messung im Stimmprofil gespeichert.",
    );
  }
  const [studio] = useState(() => new Studio());
  const [target, setTarget] = useState(() => {
    try {
      const n = Number(localStorage.getItem("target"));
      if (Number.isInteger(n) && n >= 36 && n <= 84) return n;
    } catch {}
    return 60;
  });
  const [state, setState] = useState<"off" | "waiting" | "on">("off");
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState("");
  const epoch = useRef<number | undefined>(undefined);
  const [points, setPoints] = useState<Point[]>([]);
  const help = useRef<HTMLDialogElement>(null);
  const active = state === "on",
    waiting = state === "waiting";
  const current = playing ? undefined : points.at(-1)?.note;
  const delta = current === undefined ? undefined : current - target;
  const hit = delta !== undefined && Math.abs(delta) <= tolerance;
  const Icon = hit
    ? Check
    : delta === undefined
      ? Activity
      : delta > 0
        ? ArrowDown
        : ArrowUp;
  function stop() {
    studio.stop();
    setState("off");
    epoch.current = undefined;
    setPoints([]);
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden) stop();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      studio.stop();
    };
  }, [studio]);
  function change(n: number) {
    setPending(undefined);
    setNotice("");
    setTarget(n);
    epoch.current = undefined;
    setPoints([]);
    try {
      localStorage.setItem("target", String(n));
    } catch {}
  }
  async function listen() {
    setPending(undefined);
    setNotice("");
    setPlaying(true);
    setError("");
    epoch.current = undefined;
    setPoints([]);
    try {
      await studio.play(target);
    } catch {
      setError("Ton konnte nicht abgespielt werden. Prüfe deine Audioausgabe.");
    } finally {
      epoch.current = undefined;
      setPoints([]);
      setPlaying(false);
    }
  }
  async function toggle() {
    setError("");
    setNotice("");
    setPending(undefined);
    if (active || waiting) {
      if (active && profile.start) setPending(measure(points, target));
      stop();
      return;
    }
    setState("waiting");
    try {
      const started = await studio.start(
        (note, preview) => {
          const now = performance.now();
          epoch.current ??= now;
          const time = now - epoch.current;
          setPoints((old) => [
            ...old.filter((p) => time - p.time <= 6000),
            { time, note, preview },
          ]);
        },
        () => {
          stop();
          setError("Mikrofon getrennt. Bitte erneut starten.");
        },
      );
      if (started) setState("on");
    } catch (e) {
      stop();
      setError(
        e instanceof Error && e.name === "NotAllowedError"
          ? "Erlaube den Mikrofonzugriff in den Website-Einstellungen und starte erneut."
          : !navigator.mediaDevices
            ? "Öffne die App über HTTPS oder localhost."
            : "Kein Mikrofon verfügbar. Prüfe Anschluss und Zugriffsrechte.",
      );
    }
  }
  const status =
    error ||
    (playing
      ? "Hör gut zu …"
      : waiting
        ? "Zugriff im Browser erlauben"
        : !active
          ? "Mikrofon aus"
          : delta === undefined
            ? points.at(-1)?.preview !== undefined
              ? "Ton noch unsicher"
              : "Noch kein klarer Ton"
            : direction(delta));
  return (
    <>
      <header>
        <nav>
          <strong>
            <b>
              <AudioLines size={25} />
            </b>
            Stimmraum
          </strong>
          <small>
            <ShieldCheck size={17} />
            Audio bleibt lokal
          </small>
          {screen === "tools" &&
            !assessment &&
            !guide &&
            !showProfile &&
            !song && (
              <button
                className="homeLink"
                disabled={playing || waiting}
                onClick={() => navigate("home")}
              >
                Heute
              </button>
            )}
          {screen !== "lesson" &&
            screen !== "check" &&
            !assessment &&
            !guide &&
            !showProfile &&
            !song && (
              <button
                className="profileLink"
                disabled={playing || waiting}
                onClick={() => {
                  stop();
                  setError("");
                  setPending(undefined);
                  setNotice("");
                  setShowProfile(true);
                }}
              >
                Stimmprofil
              </button>
            )}
          {!song &&
            !assessment &&
            screen !== "lesson" &&
            screen !== "check" &&
            (screen !== "tools" || guide || showProfile) && (
              <button onClick={() => help.current?.showModal()}>
                <CircleHelp size={18} />
                Hilfe
              </button>
            )}
        </nav>
      </header>
      {assessment && (
        <Assessment
          {...assessment}
          profile={profile}
          back={() => {
            setAssessment(undefined);
            window.scrollTo(0, 0);
          }}
          exit={() => {
            setGuide(false);
            setAssessment(undefined);
          }}
          save={(value, train) => {
            if (!saveProfile(value)) return false;
            change(value.start!);
            setAssessment(undefined);
            setGuide(false);
            setShowProfile(!train);
            if (train) {
              navigate("lesson");
              const check = value.history
                .slice(profile.history.length)
                .reverse()
                .find((o) => o.note === value.start);
              if (check && easy(check) && check.day === today())
                setFreshStart(value.start);
            }
            window.scrollTo(0, 0);
            return true;
          }}
        />
      )}
      {guide ? (
        <div hidden={!!assessment}>
          <Guide
            direct={() => {
              setShowProfile(false);
              setGuide(false);
              navigate(guide === "first" ? "lesson" : "tools");
            }}
            onboarding={guide === "first"}
            existing={!!profile.start}
            initial={profile.start ?? target}
            finish={(note, single, exploration) => {
              if (note !== undefined && single) {
                setAssessment({ start: note, single, exploration });
                return;
              }
              if (note !== undefined) {
                setShowProfile(false);
                setScreen("tools");
                change(note);
                if (
                  !saveProfile({
                    ...profile,
                    start: note,
                    report:
                      profile.report?.start === note
                        ? profile.report
                        : undefined,
                  })
                )
                  setNotice(
                    "Startton konnte nicht dauerhaft gespeichert werden.",
                  );
              }

              setGuide(false);
            }}
          />
        </div>
      ) : song ? (
        <Song
          coached={song === "coach"}
          save={saveProfile}
          profile={profile}
          target={target}
          back={() => setSong(false)}
        />
      ) : showProfile ? (
        <ProfilePage
          home={screen === "home"}
          profile={profile}
          target={target}
          save={saveProfile}
          back={(n) => {
            if (n !== undefined) {
              setScreen("tools");
              change(n);
            }

            setShowProfile(false);
          }}
          train={() => {
            setShowProfile(false);
            navigate("lesson");
          }}
          redo={() => setGuide(true)}
        />
      ) : screen === "home" ? (
        <Today profile={profile} open={navigate} />
      ) : screen === "check" ? (
        <MicCheck go={navigate} />
      ) : screen === "lesson" ? (
        <Training
          freshStart={freshStart}
          openSong={() => navigate("coachSong")}
          profile={profile}
          save={saveProfile}
          exit={() => navigate("home")}
        />
      ) : (
        <main>
          <section>
            <Artwork />
            <button
              className="toolHelp"
              onClick={() => help.current?.showModal()}
            >
              <CircleHelp size={16} /> Hilfe
            </button>
            <label>GESANGSÜBUNG</label>
            <h1>Ton treffen</h1>
            <p>Hör dir den Zielton an und sing ihn nach.</p>
            <button
              className="songEntry"
              disabled={playing || waiting}
              onClick={() => {
                stop();
                setError("");
                setPending(undefined);
                setSong(true);
                window.scrollTo(0, 0);
              }}
            >
              <Music2 size={18} />
              Song-Modus
            </button>
          </section>
          <article>
            <div className="controls">
              <div className="select">
                <button
                  aria-label="Halbton tiefer"
                  disabled={playing || target <= 36}
                  onClick={() => change(target - 1)}
                >
                  <Minus />
                </button>
                <div>
                  <small>
                    {profile.start === target
                      ? "Startton"
                      : profile.start
                        ? "Übungston"
                        : "Frei gewählt"}
                  </small>
                  <strong>
                    {nameOf(target)} <em>{Math.round(hz(target))} Hz</em>
                  </strong>
                </div>
                <button
                  aria-label="Halbton höher"
                  disabled={playing || target >= 84}
                  onClick={() => change(target + 1)}
                >
                  <Plus />
                </button>
              </div>
              <button
                className="hear"
                onClick={listen}
                disabled={playing || waiting}
              >
                <Volume2 />
                {playing ? "Spielt …" : "Ton anhören"}
              </button>
              <button className="start" onClick={toggle} disabled={playing}>
                {active || waiting ? <Square size={17} /> : <Mic />}
                {active
                  ? "Mikrofon stoppen"
                  : waiting
                    ? "Abbrechen"
                    : "Mikrofon starten"}
              </button>
            </div>
            <div className="chart">
              <div className="legend">
                <span>Zielton</span>
                <span>Deine Stimme</span>
                <small className={active ? "live" : ""}>
                  {active ? "Live" : waiting ? "Verbinden …" : "Inaktiv"}
                </small>
              </div>
              <PitchLane
                live={active && !playing}
                loop
                samples={playing ? [] : points}
                cues={sequence([target], ["Ah"], 2500)}
              />
            </div>
            <footer>
              <div>
                <small>Dein Ton</small>
                <strong>
                  {current === undefined ? "–" : nameOf(current)}{" "}
                  <em>
                    {current !== undefined &&
                      Math.round(hz(current)) +
                        " Hz · " +
                        cents(current, target)}
                  </em>
                </strong>
              </div>
              <div className={hit ? "hit" : ""}>
                <small>Feedback</small>
                <strong role="status">
                  <Icon size={20} />
                  {status}
                </strong>
              </div>
            </footer>
          </article>
          {pending && (
            <div className="trainingSave">
              Wie fühlte sich {nameOf(pending.note)} an? Wähle eine Antwort zum
              Speichern im Profil.
              <div className="ratings">
                {(
                  ["Leicht", "Nur kurz", "Unsicher", "Anstrengend"] as Rating[]
                ).map((r) => (
                  <button key={r} onClick={() => recordTraining(r)}>
                    {r}
                  </button>
                ))}
              </div>
              <button className="restart" onClick={() => setPending(undefined)}>
                Nicht speichern
              </button>
            </div>
          )}
          {notice && <aside role="status">{notice}</aside>}
          <aside>
            <Headphones size={18} />
            Mit Kopfhörern erkennt die App deine Stimme besser.
          </aside>
          <button
            className="restart"
            disabled={playing || waiting}
            onClick={() => {
              stop();
              setError("");
              setPending(undefined);
              setNotice("");
              setGuide(true);
            }}
          >
            <AudioLines size={18} />
            Stimmanalyse starten
          </button>
        </main>
      )}
      <dialog ref={help}>
        <button aria-label="Schließen" onClick={() => help.current?.close()}>
          <X />
        </button>
        {guide ? (
          <>
            <h2>Deinen Ton finden</h2>
            <p>
              Starte das Mikrofon und summe, sobald „Jetzt summen“ erscheint.
              Die Linie beginnt mit deinem ersten erkannten Ton. Das Mikrofon
              stoppt nach jedem Versuch.
            </p>
            <p>
              Beim Nachsingen folgst du den violetten Balken. Ein grauer Punkt
              ist eine unsichere Schätzung und zählt nicht. Grün zeigt Treffer,
              Orange Abweichungen. Die Mitte jeder Silbe zählt als getroffen,
              wenn mindestens 60 % der klaren Messwerte im Zielband liegen. Die
              App kennt die Zeitfenster und erkennt keine Wörter.
            </p>
            <p>
              Wenn sich etwas anstrengend anfühlt, pausiere oder brich ab. Dein
              bisheriger Zielton bleibt erhalten.
            </p>
          </>
        ) : showProfile ? (
          <>
            <h2>Dein Stimmprofil</h2>
            <p>
              Bestätige deinen Startton oder summe neu. In der Bereichsanalyse
              hörst du jeweils einen Ton und singst ihn nach. Wähle danach, wie
              er sich angefühlt hat.
            </p>
            <p>
              Der heutige Komfortbereich verbindet benachbarte leichte Töne rund
              um den Startton. Die bisherige Spannweite zeigt den tiefsten und
              höchsten gemessenen Ton. Lücken bleiben offen.
            </p>
            <p>
              Bei Anstrengung bitte aufhören. Du entscheidest am Ende, ob die
              Ergebnisse gespeichert werden.
            </p>
          </>
        ) : screen === "home" ? (
          <>
            <h2>Dein tägliches Training</h2>
            <p>
              Beginne mit der Stimmanalyse. Aus deinen Ergebnissen entsteht dein
              Training. Hör dir die Töne an und sing nach drei Klicks allein.
              Unter „Weitere Optionen“ findest du den Mikrofontest und einzelne
              Töne.
            </p>
            <p>
              Die farbigen Balken zeigen Tonhöhe und Dauer. Grün bedeutet
              getroffen. Deine abgeschlossenen Stunden findest du im
              Stimmprofil. Sie bleiben in diesem Browser.
            </p>
          </>
        ) : (
          <>
            <h2>So übst du</h2>
            <p>
              Wähle mit − und + einen angenehmen Ton. Jeder Schritt ist ein
              Halbton. C4 ist das mittlere C, Hz gibt die Schwingungen pro
              Sekunde an.
            </p>
            <p>
              Hör den Ton an, starte das Mikrofon und sing ein ruhiges „Ah“.
              Beim Vorspielen pausiert die Bewertung.
            </p>
            <p>
              Die Balken wandern von rechts zur Zeitmarke. Sing im violetten
              Band. Grün zeigt Treffer, Orange zeigt Abweichungen. Die Balken
              wiederholen sich alle 2,5 Sekunden. Atme jederzeit durch. Am Rand
              liegen auch Töne außerhalb der sichtbaren Skala.
            </p>
            <p>
              Ein grauer Punkt zeigt einen noch unsicheren Ton. Dafür gibt es
              keine Wertung. Bei Lücken geh näher ans Mikrofon und reduziere
              Nebengeräusche. Es wird kein Ton gespeichert. Beim Tabwechsel
              endet die Messung.
            </p>
          </>
        )}{" "}
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
