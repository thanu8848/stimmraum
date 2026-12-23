import { useEffect, useState } from "react";
import { Volume2 } from "lucide-react";
import { Studio } from "./audio";
import { nameOf } from "./pitch";
import {
  orientation,
  references,
  connected,
  summarize,
  type Observation,
} from "./rangeAnalysis";
function span(notes: number[]) {
  if (!notes.length) return "Noch offen";
  return notes.length === 1
    ? nameOf(notes[0])
    : nameOf(Math.min(...notes)) + " – " + nameOf(Math.max(...notes));
}

export function Scale({
  history,
  start,
}: {
  history: Observation[];
  start: number;
}) {
  const { training, light, reached, repeated, comfortable, blocked } =
    summarize(history, start);
  const stable = connected(start, repeated);
  const confirmed = orientation(stable, start);
  const notes = confirmed ? stable : training;
  const matches = confirmed ?? orientation(notes, start);
  const [studio] = useState(() => new Studio());
  const [playing, setPlaying] = useState<number>();
  const [error, setError] = useState(false);
  useEffect(() => () => studio.stop(), [studio]);
  const low = Math.max(36, Math.min(start - 3, ...reached) - 1),
    high = Math.min(84, Math.max(start + 3, ...reached) + 1);
  return (
    <>
      <div className="metrics">
        <div>
          Startton<strong>{nameOf(start)}</strong>
        </div>
        <div>
          Heute angenehm<strong>{span(comfortable)}</strong>
        </div>
        <div>
          Bisher erreicht<strong>{span([...reached])}</strong>
        </div>
      </div>
      <div className="tones">
        {Array.from({ length: high - low + 1 }, (_, i) => {
          const n = low + i;
          const state = light.has(n)
            ? "easy"
            : reached.has(n)
              ? "seen"
              : "unknown";
          return (
            <button
              key={n}
              className={state}
              disabled={playing !== undefined}
              aria-label={nameOf(n) + " anhören"}
              onClick={async () => {
                setPlaying(n);
                setError(false);
                try {
                  await studio.play(n);
                } catch {
                  setError(true);
                } finally {
                  setPlaying(undefined);
                }
              }}
            >
              <span>
                {playing === n ? (
                  <Volume2 size={16} />
                ) : n === start ? (
                  "★"
                ) : state === "easy" ? (
                  "●"
                ) : state === "seen" ? (
                  "◆"
                ) : (
                  "○"
                )}
              </span>
              {nameOf(n)}
            </button>
          );
        })}
      </div>
      <small>★ Start · ● Heute leicht · ◆ Erreicht · ○ Offen</small>
      <small>
        Tippe auf einen Ton zum Anhören. Die Spannweite kann Lücken enthalten.
      </small>
      {error && <p role="alert">Wiedergabe nicht verfügbar.</p>}
      <div className="repeat">
        <strong>Vergleich der Stimmlagen</strong>
        {matches ? (
          <>
            <p>
              {confirmed ? "An mehreren Tagen leicht" : "Heute leicht"} ·{" "}
              {span(notes)}
            </p>
            <p>
              {matches.length
                ? "Ein Häkchen zeigt, wo alle diese Töne im Vergleichsbereich liegen."
                : "Dein gemessener Bereich reicht über die einzelnen Vergleichsbereiche hinaus."}
            </p>
            <p>
              Das zeigt Überschneidungen. Für ein Stimmfach zählen auch
              Klangfarbe, Registerwechsel und die Lage, in der du längere
              Passagen bequem singst.
            </p>
          </>
        ) : (
          <p>
            Noch offen. Für den Vergleich brauchen wir mindestens fünf
            benachbarte leichte Töne, darunter Töne unter und über deinem
            Startton. Sing nur so weit, wie es angenehm bleibt.
          </p>
        )}
        <div className="matches">
          {references.map((r) => (
            <span
              className={matches?.includes(r) ? "inRange" : ""}
              key={r.name}
            >
              {matches?.includes(r) ? "✓ " : ""}
              {r.name} · {nameOf(r.low)}–{nameOf(r.high)}
            </span>
          ))}
        </div>
        <a
          href="https://yalelibrary.atlassian.net/wiki/spaces/YMD/pages/202030334"
          target="_blank"
          rel="noreferrer"
        >
          Vergleichswerte der Yale Library
        </a>
      </div>
      <div className="repeat">
        <strong>Wiederholt angenehm</strong>
        <p>
          {repeated.size
            ? [...repeated]
                .sort((a, b) => a - b)
                .map(nameOf)
                .join(" · ")
            : "Hier erscheinen Töne, die du an mindestens zwei Tagen leicht gesungen hast."}
        </p>
      </div>
      {blocked.size > 0 && (
        <small>
          Nach Anstrengung bleiben {Array.from(blocked).map(nameOf).join(", ")}{" "}
          für Empfehlungen gesperrt, bis sie an zwei Tagen wieder leicht
          gelingen.
        </small>
      )}
    </>
  );
}
