import { useEffect, useState } from "react";
import { Volume2 } from "lucide-react";
import { Studio } from "./audio";
import { nameOf } from "./pitch";
import { reliable, titles } from "./assessment";
import { lessonPlan } from "./lesson";
import { latestLesson, type Profile } from "./rangeAnalysis";
import "./profile.css";

export default function VoicePlan({
  profile,
  start = profile.start,
  detail = false,
  summary = false,
}: {
  profile: Profile;
  start?: number;
  detail?: boolean;
  summary?: boolean;
}) {
  const [studio] = useState(() => new Studio());
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => () => studio.stop(), [studio]);
  if (!start) return null;
  const plan = lessonPlan(profile, start);
  const report = profile.report;
  const recent = latestLesson(profile);
  const evidence = (recent ?? report)?.byNote ?? [];
  const clear = evidence.filter(reliable);
  const focus = report?.tips[0]?.skill;
  async function listen() {
    if (!plan) return;
    setPlaying(true);
    setFailed(false);
    try {
      await studio.playSequence(
        plan.notes.map((note, i) => ({
          note,
          label: "",
          start: 900 * i,
          duration: 740,
        })),
      );
    } catch {
      setFailed(true);
    } finally {
      setPlaying(false);
    }
  }
  return (
    <section className="voicePlan" aria-label="Persönliche Übungslage">
      {plan ? (
        <>
          <strong>
            Deine Übungstöne · {plan.notes.map(nameOf).join(" · ")}
          </strong>
          <small>
            {plan.source} · Start auf {nameOf(start)}
          </small>
          <p>
            {!plan.verified
              ? "Die Lage ist ein Vorschlag. Erkunde deinen Stimmbereich, um zu prüfen, welche Töne leicht gehen."
              : plan.challenge !== undefined
                ? "Du hast " +
                  nameOf(plan.challenge) +
                  " als leicht erlebt. Beim Nachsingen war dieser Ton noch unsicher. Wir üben ihn in kleinen Schritten."
                : plan.notes.length === 1
                  ? "Bleib zuerst auf diesem Ton und übe den Rhythmus."
                  : "Beginne in dieser Lage und sing die Folge zuerst auf einer Silbe."}
          </p>
          <button className="hear" disabled={playing} onClick={listen}>
            <Volume2 size={17} />
            {playing ? "Hör zu …" : "Übungstöne anhören"}
          </button>
          {failed && (
            <small role="alert">
              Die Töne konnten nicht abgespielt werden.
            </small>
          )}
        </>
      ) : (
        <p>
          Der Startton war anstrengend. Pausiere und prüfe deinen Startton
          später erneut.
        </p>
      )}
      {detail && report?.partial && recent && (
        <small>Deine bisherige Einstufung ist ein Teilergebnis.</small>
      )}
      {(detail || summary) && (recent || report) && (
        <>
          {report?.partial && !recent && (
            <small>
              Einige Aufgaben sind noch offen. Du kannst die Einstufung im
              Stimmprofil wiederholen.
            </small>
          )}
          <strong>
            Beim Nachsingen · {recent ? "Letzte Stunde" : "Einstufung"}
          </strong>
          <p>
            {clear.length
              ? "Wiederholt getroffen · " +
                clear.map((r) => nameOf(r.note)).join(", ")
              : "Noch zu wenig sichere Treffer für eine Einordnung pro Ton."}
          </p>
          {evidence.length > 0 && (
            <>
              <div className="toneScores">
                {evidence.map((r) => (
                  <span key={r.note}>
                    <b>{nameOf(r.note)}</b> {r.hit} von {r.total}
                  </span>
                ))}
              </div>
              <small>
                Zu kurze oder unklare Signale zählen hier nicht. Für „wiederholt
                getroffen“ brauchst du mindestens drei Messungen, Treffer in
                zwei Aufgaben und mindestens 80 % Treffer.
              </small>
            </>
          )}
          {detail && !recent && focus && (
            <p>Schwerpunkt aus der Einstufung · {titles[focus]}</p>
          )}
        </>
      )}
    </section>
  );
}
