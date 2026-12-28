import { instrument } from "./instrument";
import { useEffect, useRef, useState } from "react";
import { Studio } from "./audio";
import { direction, nameOf } from "./pitch";
import { atTime } from "./timeline";
import { songPulse, echoClock } from "./song";
import type { Sample } from "./analysis";
import type { Result } from "./assessment";
import {
  assessRound,
  initial,
  endOf,
  levels,
  limit,
  restSeconds,
  sequenceFor,
  type Block,
  type Progress,
} from "./series";
import PitchLane from "./PitchLane";
import "./series.css";

export type RoundObserver = (
  result: Result,
  stage: number,
  exercise?: string,
) => void;
type Series = {
  onRound?: RoundObserver;
  hidePitch: boolean;
  blocks: Block[];
  completed: Result[];
  latest?: Result;
  progress: Progress;
  phase: "connecting" | "playing" | "rest" | "paused" | "done" | "limit";
  message: string;
  finish?: (results: Result[]) => void;
  embedded: boolean;
  last?: Result;
};
type Frame = { time: number; trace: Sample[] };
const empty: Frame = { time: 0, trace: [] };

export function useSeries(embedded = false) {
  const [studio] = useState(() => new Studio());
  const [series, setSeries] = useState<Series>();
  const active = useRef<Series | undefined>(undefined);
  const [frame, setFrame] = useState(empty);
  const [remaining, setRemaining] = useState(restSeconds);
  const timer = useRef(0),
    token = useRef(0);
  function show(s?: Series) {
    active.current = s;
    setSeries(s);
  }
  function stop() {
    ++token.current;
    window.clearInterval(timer.current);
    studio.stop();
  }
  function pause(message = "Pausiert. Du kannst diese Runde neu beginnen.") {
    const s = active.current;
    if (!s || s.phase === "done" || s.phase === "limit" || s.phase === "paused")
      return;
    stop();
    setFrame(empty);
    show({ ...s, phase: "paused", message });
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden)
        pause("Die Serie wurde unterbrochen. Dein Mikrofon ist aus.");
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      stop();
    };
  }, []);
  function leave(includeLast: boolean) {
    const s = active.current;
    if (!s) return;
    stop();
    show();
    setFrame(empty);
    s.finish?.(
      includeLast && s.latest ? [...s.completed, s.latest] : s.completed,
    );
  }
  // The stream and audio context stay open across automatic rounds. During
  // rests and examples there is no receiver for microphone measurements.
  async function connect(state: Series) {
    stop();
    const id = token.current;
    let receive: ((n?: number, preview?: number) => void) | undefined;
    const fail = () => {
      if (id === token.current)
        pause("Prüfe Mikrofon und Audioausgabe und starte die Runde erneut.");
    };
    show({ ...state, phase: "connecting" });
    setFrame(empty);
    function play(s: Series) {
      if (id !== token.current) return;
      const block = s.blocks[s.completed.length];
      const cues = sequenceFor(block, s.progress);
      const stage = s.progress.drill ? 0 : s.progress.stage;
      const end = endOf(cues);
      const samples: Sample[] = [];
      const clock = studio.practice(cues, stage);
      if (!clock) {
        fail();
        return;
      }
      setFrame({ time: clock(), trace: [] });
      show({ ...s, phase: "playing", message: "" });
      receive = (note, preview) => {
        const time = clock();
        if (time >= 0 && time < end && atTime(cues, time) >= 0)
          samples.push({ note, preview, time });
      };
      const deadline = performance.now() + end - clock() + 4000;
      timer.current = window.setInterval(() => {
        if (id !== token.current) return;
        if (performance.now() > deadline) {
          fail();
          return;
        }
        const time = clock();
        if (time < end) {
          setFrame({ time, trace: samples.slice() });
          return;
        }
        window.clearInterval(timer.current);
        receive = undefined;
        const out = assessRound(block, s.progress, samples);
        s.onRound?.(out.review, stage, s.progress.drill?.title);
        const passed = out.status === "passed";
        const next: Series = {
          ...s,
          last: out.review,
          message: out.feedback,
          phase: "rest",
          progress: passed ? initial() : out.next,
          completed: passed ? [...s.completed, out.accepted!] : s.completed,
          latest: passed ? undefined : (out.accepted ?? s.latest),
        };
        if (
          next.completed.length === s.blocks.length ||
          out.status === "limit"
        ) {
          stop();
          show({ ...next, phase: passed ? "done" : "limit" });
          return;
        }
        if (out.status === "signal") {
          stop();
          show({
            ...next,
            progress: { ...next.progress, silent: 0 },
            phase: "paused",
          });
          return;
        }
        setRemaining(restSeconds);
        show(next);
        const until = performance.now() + restSeconds * 1000;
        timer.current = window.setInterval(() => {
          if (id !== token.current) return;
          const left = Math.ceil((until - performance.now()) / 1000);
          if (left > 0) {
            setRemaining(left);
            return;
          }
          window.clearInterval(timer.current);
          play(next);
        }, 100);
      }, 40);
    }
    timer.current = window.setTimeout(fail, 30000);
    try {
      const ready = await studio.start((n, p) => receive?.(n, p), fail);
      if (id !== token.current) return;
      window.clearTimeout(timer.current);
      if (ready) play(state);
      else fail();
    } catch {
      fail();
    }
  }
  function start(
    blocks: Block[],
    finish?: (results: Result[]) => void,
    onRound?: RoundObserver,
    hidePitch = false,
  ) {
    window.scrollTo(0, 0);
    void connect({
      blocks,
      onRound,
      hidePitch,
      embedded,
      completed: [],
      progress: initial(),
      phase: "connecting",
      message: "",
      finish,
    });
  }
  const screen = series && (
    <SeriesView
      s={series}
      frame={frame}
      remaining={remaining}
      pause={() => pause()}
      leave={leave}
      resume={() =>
        void connect({
          ...series,
          progress:
            series.phase === "limit"
              ? { ...initial(), stage: series.progress.stage }
              : series.progress,
        })
      }
    />
  );
  return { start, screen };
}

function SeriesView({
  s,
  frame,
  remaining,
  pause,
  resume,
  leave,
}: {
  s: Series;
  frame: Frame;
  remaining: number;
  pause: () => void;
  resume: () => void;
  leave: (accept: boolean) => void;
}) {
  const { progress: p, phase } = s;
  const done = phase === "done",
    halted = phase === "paused" || phase === "limit";
  const index = Math.min(s.completed.length, s.blocks.length - 1);
  const block = s.blocks[index],
    cues = sequenceFor(block, p);
  const stage = p.drill ? 0 : p.stage;
  const { time, trace } = frame;
  const { listening, display } =
    stage <= 1 ? echoClock(time, cues) : { listening: false, display: time };
  const current = atTime(cues, display);
  const cue = cues[current];
  const latest = trace.at(-1);
  const live =
    latest && cue && latest.time >= cue.start ? latest.note : undefined;
  const count = Math.ceil(-time / songPulse(cues));
  const label = listening
    ? "Erst zuhören"
    : time < 0
      ? count > 3 && stage === 2
        ? "Hör den Startton"
        : "Einsatz in " + Math.min(3, count)
      : !cue
        ? "Atempause"
        : "Jetzt singen";
  const Wrapper = s.embedded ? "div" : "main";
  return (
    <Wrapper className="guide assessment series">
      <div className="guideTop">
        <label>
          ÜBUNGSSERIE · {index + 1} / {s.blocks.length}
        </label>
        {!done && <button onClick={() => leave(false)}>Serie beenden</button>}
      </div>
      <article>
        <h1>
          {done
            ? "Serie geschafft"
            : phase === "limit"
              ? "Zeit für eine Pause"
              : block.title}
        </h1>
        {!done && (
          <>
            <small className="counts">
              Runde {Math.min(limit, p.rounds + 1)} von max. {limit} ·{" "}
              {p.drill ? "Zwischenübung" : "Stufe " + (stage + 1) + " von 4"}
            </small>
            <div className="assist">
              {levels.map((name, i) => (
                <i key={name} className={i <= stage ? "filled" : ""} />
              ))}
              <strong>
                {levels[s.hidePitch && stage === 0 ? 1 : stage].replace(
                  "Klavier",
                  instrument(),
                )}
              </strong>
            </div>
          </>
        )}
        {phase === "connecting" && (
          <p role="status">Mikrofon wird vorbereitet …</p>
        )}
        {phase === "playing" && (
          <>
            <strong role="status">{label}</strong>
            <div className="seriesLines">
              {Array.from(new Set(cues.map((c) => c.row))).map((row) => (
                <div key={row} className="words">
                  {cues.map(
                    (c, i) =>
                      c.row === row && (
                        <b
                          key={c.start}
                          aria-current={stage < 3 && i === current}
                        >
                          {c.label}
                        </b>
                      ),
                  )}
                </div>
              ))}
            </div>
            {!s.hidePitch && stage === 0 && (
              <PitchLane
                live={true}
                songTime={display}
                samples={trace}
                cues={cues}
              />
            )}
            {stage < 3 && cue && (
              <small>
                „{cue.label}“ · noch{" "}
                {((cue.start + cue.duration - display) / 1000)
                  .toFixed(1)
                  .replace(".", ",")}{" "}
                s
                {!s.hidePitch &&
                  stage === 0 &&
                  time >= 0 &&
                  live !== undefined && (
                    <>
                      {" "}
                      · {nameOf(live)} · {direction(live - cue.note)}
                    </>
                  )}
              </small>
            )}
            {stage === 3 && (
              <small>
                Sing aus dem Gedächtnis. Die Rückmeldung kommt danach.
              </small>
            )}
            {p.drill ? (
              <p>{p.drill.prompt}</p>
            ) : (
              cues.length > block.cues.length && (
                <small>Zweimal dieselbe Folge mit einer Atempause.</small>
              )
            )}
          </>
        )}
        {s.message && <p role="status">{s.message}</p>}
        {s.last && phase !== "playing" && phase !== "connecting" && (
          <div className="roundReview" aria-label="Letzter Durchgang">
            {s.last.map((c, i) => (
              <span key={i} data-verdict={c.verdict}>
                {c.label}
                <small>{c.verdict}</small>
              </span>
            ))}
          </div>
        )}
        {phase === "rest" && (
          <>
            <strong>Weiter in {remaining} s</strong>
            <small>
              {p.drill?.prompt ??
                "Atme in Ruhe ein. Warte auf die drei Klicks."}
            </small>
          </>
        )}
        {done ? (
          <button className="start" onClick={() => leave(false)}>
            {s.embedded
              ? "Zurück zur Zusatzübung"
              : s.finish
                ? "Zur Auswertung"
                : "Zur Liedauswahl"}
          </button>
        ) : halted ? (
          <>
            <button className="start" onClick={resume}>
              {phase === "limit" ? "Auf dieser Stufe weiterüben" : "Fortsetzen"}
            </button>
            {s.finish && s.latest && (
              <button onClick={() => leave(true)}>
                Letzten Versuch übernehmen
              </button>
            )}
          </>
        ) : (
          <button onClick={pause}>Pausieren</button>
        )}
        <small>
          {done || halted
            ? "Mikrofon aus"
            : phase === "connecting"
              ? "Mikrofon wird angefragt"
              : "Mikrofon aktiv · keine Audioaufnahme"}{" "}
          · {s.completed.length} von {s.blocks.length} Aufgaben geschafft
        </small>
      </article>
    </Wrapper>
  );
}
