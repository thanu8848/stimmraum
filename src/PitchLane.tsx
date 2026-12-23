import { useLayoutEffect, useRef, useState, useEffect } from "react";
import { cents, direction, nameOf, tolerance } from "./pitch";
import type { Sample, Parts } from "./analysis";
import {
  atTime,
  playhead,
  position,
  windowMs,
  repeating,
  type Cue,
} from "./timeline";
import "./lane.css";

const seconds = (ms: number) =>
  (Math.ceil(ms / 100) / 10).toFixed(1).replace(".", ",") + " s";
const match = (n: number, t: number) => Math.abs(n - t) <= tolerance + 1e-8;

// The cursor stays fixed. Interpolate only up to the next expected mic frame.
// Measured timestamps remain the source of truth after any scheduling delay.
function useScroll(now: number, running: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const layer = ref.current;
    if (!layer) return;
    layer.style.transform = "none";
    if (
      !running ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const start = performance.now();
    let id: number;
    function tick() {
      const delta = Math.min(40, performance.now() - start);
      layer!.style.transform = "translateX(" + (-delta * 100) / windowMs + "%)";
      if (delta < 40) id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [now, running]);
  return ref;
}

export default function PitchLane({
  samples,
  cues,
  live,
  results,
  loop = false,
  demoStart,
  songTime,
  songReview = false,
}: {
  samples: Sample[];
  cues: Cue[];
  live: boolean;
  results?: Parts;
  loop?: boolean;
  demoStart?: number;
  songTime?: number;
  songReview?: boolean;
}) {
  const [demoTime, setDemoTime] = useState(0);
  useEffect(() => {
    if (demoStart === undefined) {
      setDemoTime(0);
      return;
    }
    const id = setInterval(
      () => setDemoTime(performance.now() - demoStart),
      40,
    );
    return () => clearInterval(id);
  }, [demoStart]);
  const song = songReview || songTime !== undefined;
  const demo = demoStart !== undefined;
  const last = samples.at(-1),
    now = songTime ?? (demo ? demoTime : (last?.time ?? 0));
  const review = songReview || (!song && !live && !!last && !loop);
  const moving = demo || (live && (!!last || song));
  const ref = useScroll(now, moving);
  const first = cues[0],
    end = cues.at(-1)!;
  const duration = end.start + end.duration;
  const bars = loop ? repeating(first.note!, now) : cues;
  const active = live || demo ? atTime(bars, now) : -1;
  const current = bars[active];
  const target = current?.note ?? first.note;
  const free = first.note === undefined;
  const low = Math.min(...cues.map((c) => c.note ?? 60));
  const high = Math.max(...cues.map((c) => c.note ?? 60));
  const radius = song
    ? Math.max(2, 2 * Math.ceil((high - low) / 4))
    : free && duration >= 5000
      ? 12
      : 2;
  const center =
    (song ? Math.round((low + high) / 2) : first.note) ??
    Math.round(samples.find((p) => p.note !== undefined)?.note ?? 60);
  const ticks = Array.from({ length: 5 }, (_, i) =>
    Math.round((radius * (2 - i)) / 2),
  );
  const x = (t: number) =>
    review ? Math.min(100, (t / duration) * 100) : position(t, now);
  const y = (n: number) =>
    Math.max(3, Math.min(97, 50 - (n - center) * (38 / radius)));
  const color = (note: number, goal?: number) =>
    goal === undefined ? "#3373cd" : match(note, goal) ? "#078262" : "#d36231";
  const note = last?.note;
  const cursor = note ?? last?.preview;
  const segments: string[] = [];
  const colors: string[] = [];
  let previous: Sample | undefined;
  for (const p of samples) {
    const prev = previous;
    previous = p;
    if (
      p.note === undefined ||
      prev?.note === undefined ||
      p.time - prev.time > 100 ||
      x(p.time) < -1
    )
      continue;
    const goal = loop
      ? first.note
      : (cues[atTime(cues, p.time)]?.note ?? end.note);
    const stroke = color(p.note, goal);
    const start = x(prev.time) * 6 + " " + y(prev.note) * 2;
    if (colors.at(-1) !== stroke || !segments.at(-1)?.endsWith("L" + start)) {
      colors.push(stroke);
      segments.push("M" + start);
    }
    segments[segments.length - 1] += "L" + x(p.time) * 6 + " " + y(p.note) * 2;
  }
  return (
    <div
      className={"lane" + (loop ? " looping" : "") + (review ? " recap" : "")}
    >
      {!loop && !song && (
        <div className="laneLabels">
          {cues.map((c, i) => (
            <div key={i} className={i === active ? "singNow" : ""}>
              {i + 1} · {c.label}
              {cues.length === 3 && c.note !== undefined
                ? " " + nameOf(c.note)
                : ""}
              <span>
                {active === i && moving
                  ? "noch " + seconds(Math.max(0, c.start + c.duration - now))
                  : seconds(c.duration)}
              </span>
            </div>
          ))}
        </div>
      )}
      <div className="roll">
        <div className="ruler">
          {ticks.map((d) => (
            <span
              key={d}
              className={!free && center + d === target ? "aim" : ""}
            >
              {free && !last
                ? d === 2
                  ? "hoch"
                  : d === -2
                    ? "tief"
                    : ""
                : nameOf(center + d)}
            </span>
          ))}
        </div>
        <div className="track">
          {!review && (
            <div className="past" style={{ width: playhead + "%" }} />
          )}
          <div className="scroll" ref={ref}>
            {Array.from(
              { length: review ? 0 : 12 },
              (_, i) => Math.floor(now / 500) * 500 + (i - 4) * 500,
            ).map((t) => (
              <i key={t} className="beat" style={{ left: x(t) + "%" }} />
            ))}
            {bars.map((c, i) => (
              <div
                key={c.start}
                className={
                  "cue" +
                  (active === i ? " sounding" : "") +
                  (free ? " neutral" : "") +
                  (song && y(c.note ?? center) < 22 ? " topNote" : "")
                }
                style={{
                  left: x(c.start) + "%",
                  width: x(c.start + c.duration) - x(c.start) + "%",
                  top: y(c.note ?? center) + "%",
                }}
              >
                <span>
                  {c.label}
                  {!song && c.note !== undefined ? " · " + nameOf(c.note) : ""}
                </span>
              </div>
            ))}
            <svg
              viewBox="0 0 600 200"
              preserveAspectRatio="none"
              role="img"
              aria-label="Gesungene Tonhöhe im Zeitverlauf"
            >
              {segments.map((d, i) => (
                <path
                  key={i}
                  d={d}
                  stroke={colors[i]}
                  strokeWidth="3.5"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </svg>
          </div>
          {!review && (
            <div className="cursor" style={{ left: playhead + "%" }}>
              {live && cursor !== undefined && (
                <i
                  style={{
                    top: y(cursor) + "%",
                    background:
                      note === undefined ? "#8b879e" : color(note, target),
                  }}
                />
              )}
            </div>
          )}
        </div>
      </div>
      {song ? null : results ? (
        <div className="partResults">
          {results.map((r, i) => (
            <div key={i}>
              {r ? (
                <>
                  <bdi>{nameOf(r.pitch)}</bdi> · {r.verdict}
                  <div className="precision">
                    {cents(r.pitch, cues[i].note!)}
                  </div>
                </>
              ) : (
                "Unklar"
              )}
            </div>
          ))}
        </div>
      ) : loop ? (
        <div className="timelineKey">
          <span>Gesungen</span>
          <strong>Jetzt</strong>
          <span>Als Nächstes</span>
        </div>
      ) : live ? (
        <div
          className={
            note !== undefined && target !== undefined && match(note, target)
              ? "matched"
              : ""
          }
        >
          {!last
            ? "Jetzt einsetzen · Die Zeit startet mit deiner Stimme"
            : note === undefined
              ? last.preview !== undefined
                ? "Ton noch unsicher"
                : "Kein klarer Ton"
              : nameOf(note) +
                (target === undefined
                  ? " · Frei singen"
                  : " · " + direction(note - target))}
        </div>
      ) : (
        <small>
          {demo
            ? "Zuerst nur zuhören"
            : review
              ? "Dein Verlauf · von Anfang bis Ende"
              : free
                ? "Die blaue Linie zeigt deine Stimme ohne Bewertung."
                : "Sing, wenn der Balken die Zeitmarke erreicht. Grün zeigt Treffer, Orange Abweichungen."}
        </small>
      )}
    </div>
  );
}
