import { cents, direction, nameOf, tolerance } from "./pitch";
import type { Sample, Parts } from "./analysis";
import "./lane.css";

export default function PitchLane({
  samples,
  target,
  labels,
  live,
  results,
}: {
  samples: Sample[];
  target: number;
  labels: string[];
  live: boolean;
  results?: Parts;
}) {
  const duration = labels.length === 1 ? 2500 : 3000;
  const last = samples.at(-1),
    now = last?.time ?? 0;
  const x = (t: number) => Math.min(t / duration, 1) * 600;
  const y = (n: number) => Math.max(4, Math.min(156, 80 - (n - target) * 32));
  const note = last?.note;
  const active = live
    ? Math.min(labels.length - 1, Math.floor((now * labels.length) / duration))
    : -1;
  const width = 600 / labels.length;
  const length = duration / labels.length;
  const seconds = (ms: number) =>
    (Math.ceil(ms / 100) / 10).toFixed(1).replace(".", ",") + " s";
  const remaining = Math.max(0, (active + 1) * length - now);
  const hit = note !== undefined && Math.abs(note - target) <= tolerance;
  return (
    <div className="lane">
      <div className="laneLabels">
        {labels.map((label, i) => (
          <div key={i} className={i === active ? "singNow" : ""}>
            {i + 1} · {label}
            <span>
              {active === i && samples.length > 0
                ? "noch " + seconds(remaining)
                : seconds(length)}
            </span>
          </div>
        ))}
      </div>
      {live && (
        <div className="hold">
          {!samples.length
            ? "Jetzt einsetzen – die Zeit startet mit deiner Stimme"
            : active === 0 && labels.length === 2
              ? "Halten bis zum Wechsel →"
              : "Halten bis zum Ende"}
        </div>
      )}
      <div className="score">
        <svg
          viewBox="0 0 600 160"
          preserveAspectRatio="none"
          role="img"
          aria-label={
            "Ziel " +
            nameOf(target) +
            " in Violett, gesungene Tonhöhe als Linie"
          }
        >
          {[16, 48, 112, 144].map((v) => (
            <path key={v} d={"M0 " + v + "h600"} stroke="#ebe7f3" />
          ))}
          {labels.map((_, i) => (
            <g key={i}>
              <rect
                x={i * width + 4}
                y={80 - tolerance * 32}
                width={width - 8}
                height={64 * tolerance}
                rx="7"
                fill={i === active ? "#ba9aff" : "#dfd2ff"}
              />
              <path
                d={"M" + (i * width + 4) + " 80h" + (width - 8)}
                stroke="#7642dc"
                strokeDasharray="8 5"
                strokeWidth="2"
              />
            </g>
          ))}
          {samples.map((p, i) => {
            const prev = samples[i - 1];
            if (
              p.note === undefined ||
              prev?.note === undefined ||
              p.time - prev.time > 100
            )
              return null;
            return (
              <line
                key={i}
                x1={x(prev.time)}
                x2={x(p.time)}
                y1={y(prev.note)}
                y2={y(p.note)}
                vectorEffect="non-scaling-stroke"
                strokeWidth="3"
                strokeLinecap="round"
                stroke={
                  Math.abs(p.note - target) <= tolerance ? "#078262" : "#d36231"
                }
              />
            );
          })}
          {live && (
            <line
              x1={x(now)}
              x2={x(now)}
              y2={160}
              stroke="#3b285e"
              strokeWidth="2"
            />
          )}
        </svg>
        {live && note !== undefined && (
          <i
            style={{
              left: x(now) / 6 + "%",
              top: y(note) / 1.6 + "%",
              background: hit ? "#078262" : "#d36231",
            }}
          />
        )}
        <span>höher</span>
        <strong>{nameOf(target)}</strong>
        <span>tiefer</span>
      </div>
      {results ? (
        <div className="partResults">
          {results.map((r, i) => (
            <div key={i}>
              {r ? (
                <>
                  <bdi>{nameOf(r.pitch)}</bdi> · {r.verdict}
                  <div className="precision">{cents(r.pitch, target)}</div>
                </>
              ) : (
                "Unklar"
              )}
            </div>
          ))}
        </div>
      ) : live ? (
        <div className={hit ? "matched" : ""}>
          {note === undefined
            ? "Warte auf einen klaren Ton …"
            : nameOf(note) + " · " + direction(note - target)}
        </div>
      ) : (
        <small>
          Violett zeigt das Ziel. Deine Linie wird bei Treffern grün.
        </small>
      )}
    </div>
  );
}
