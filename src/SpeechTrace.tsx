import { meterPercent } from "./inputLevel";
import {
  minimumMs,
  minimumSections,
  speechEvidence,
  type SpeechSample,
} from "./speech";

const seconds = (ms: number) =>
  (Math.floor(ms / 100) / 10).toFixed(1).replace(".", ",");

export default function SpeechTrace({
  samples,
  duration,
  live,
}: {
  samples: SpeechSample[];
  duration: number;
  live: boolean;
}) {
  const { runs, ms, covered, enough } = speechEvidence(samples);
  const x = (time: number) => Math.round((time * 600) / duration);
  const notes = runs.flat().map((s) => s.note!);
  const low = Math.min(...notes),
    high = Math.max(...notes);
  const center = notes.length ? (low + high) / 2 : 55;
  const scale = 68 / Math.max(12, high - low);
  const curve = runs
    .map((run) =>
      run
        .map(
          ({ time, note }, i) =>
            (i ? "L" : "M") +
            x(time) +
            " " +
            Math.round(44 - (note! - center) * scale),
        )
        .join(""),
    )
    .join("");
  const levels = new Uint8Array(200);
  for (const sample of samples) {
    const bin = Math.min(199, Math.floor((sample.time * 200) / duration));
    levels[bin] = Math.max(levels[bin], meterPercent(sample.rms ?? 0));
  }
  const meter = Array.from(levels, (value, i) =>
    value ? "M" + (3 * i + 1) + " 118v-" + Math.ceil(value * 0.32) : "",
  ).join("");
  const cursor = x(samples.at(-1)?.time ?? 0);
  return (
    <div className="speechTrace">
      <div>
        <b>{enough ? "Genug Sprechzeit" : "Erkannte Sprechzeit"}</b>
        <span>
          {seconds(ms)} s{ms < minimumMs && " / " + seconds(minimumMs) + " s"}
        </span>
      </div>
      <svg
        viewBox="0 0 600 124"
        preserveAspectRatio="none"
        role="img"
        aria-label="Sprechhöhe und Mikrofonpegel im Zeitverlauf"
      >
        {live && <rect width={cursor} height="124" fill="#ebe7fc" />}
        <path d={meter} stroke="#8765ce" strokeWidth="2" />
        <path d="M0 44H600" stroke="#d7d1ef" strokeDasharray="6 6" />
        <path
          d={curve}
          stroke="#286bbe"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="3"
          vectorEffect="non-scaling-stroke"
        />
        {live && (
          <path d={"M" + cursor + " 0v124"} stroke="#6543be" strokeWidth="3" />
        )}
      </svg>
      <small>
        {live && !enough && covered < minimumSections && "Lies ruhig weiter. "}
        {live
          ? "Blau zeigt die Sprechhöhe, Violett den Pegel. Bei „s“ und in Pausen sind Lücken normal."
          : "Klare Stimme in " +
            covered +
            " von " +
            duration / 1000 +
            " Sekundenabschnitten. Sprechpausen sind normal."}
      </small>
    </div>
  );
}
