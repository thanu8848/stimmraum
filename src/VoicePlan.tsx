import { areas, pathTitle } from "./learning";
import { changeHint } from "./transition";
import { profileReview, compareHum, speechDescription } from "./voiceRange";
import { practiceRange } from "./rangeAnalysis";
import { useEffect, useState } from "react";
import { Volume2 } from "lucide-react";
import { Studio } from "./audio";
import { nameOf } from "./pitch";
import { span, difficultSides, reliable, titles } from "./assessment";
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
  const known = practiceRange(profile.history, start).notes;
  const review = detail ? profileReview(profile, start) : undefined;
  const placement = plan?.placement;
  const preference = placement?.preference;
  const latest = profile.comparisons?.at(-1);
  const scan = profile.exploration;
  const reading = scan?.speech && speechDescription(scan.speech);
  const comparison = compareHum(scan?.speech, scan?.hum);
  const position = preference ? preference.center - start : 0;
  const path = plan?.path;
  const report = profile.report;
  const recent = latestLesson(profile);
  const evidence = (recent ?? report)?.byNote ?? [];
  const clear = evidence.filter(reliable);
  const { lower, upper } = difficultSides(
    evidence,
    (recent ?? report)?.start ?? start,
  );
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
      {detail && placement && (
        <div className="voiceHint">
          <strong>
            {preference
              ? "Deine Wohlfühllage"
              : "Deine Wohlfühllage ist noch offen"}
          </strong>
          <small>{placement.confidence}</small>
          {review && (
            <>
              <p>
                Heute angenehm ·{" "}
                {review.training.length ? span(review.training) : "noch offen"}
                <br />
                Bisher erreicht ·{" "}
                {review.reached.length ? span(review.reached) : "noch offen"}
              </p>
              {review.steady.length > 0 && (
                <small>
                  An mehreren Tagen ruhig gehalten ·{" "}
                  {review.steady.map(nameOf).join(" · ")}
                </small>
              )}
            </>
          )}
          {known.length > 0 && !review?.training.length && (
            <p>
              {known.length === 1
                ? "Leicht gesungen auf " + nameOf(known[0])
                : "Leicht gesungen von " +
                  nameOf(known[0]) +
                  " bis " +
                  nameOf(known.at(-1)!)}
              .
            </p>
          )}
          {placement.overlap ? (
            <p>
              Dein Summton liegt in deiner Sprechlage und gehört zu deinen
              leichten Gesangstönen.
            </p>
          ) : placement.nearHum ? (
            <p>Dein freier Summton gehört zu deinen leichten Gesangstönen.</p>
          ) : scan?.hum !== undefined &&
            known.length > 0 &&
            !known.includes(scan.hum) ? (
            <p>
              Dein Summton liegt außerhalb der bisher leichten Gesangstöne. Für
              die Übungen nehmen wir die Töne, die du bequem singen konntest.
            </p>
          ) : null}
          {preference ? (
            <>
              <p>
                {preference.incomplete
                  ? "Früher fiel dir die Liedzeile um"
                  : "Die Liedzeile fiel dir um"}{" "}
                {nameOf(preference.center)} leicht,{" "}
                {position < 0
                  ? "unter deinem Startton"
                  : position > 0
                    ? "über deinem Startton"
                    : "direkt an deinem Startton"}
                .{" "}
                {preference.confirmed
                  ? "Diese Lage war an " +
                    preference.days +
                    " Tagen leicht, auch bei den letzten beiden auswertbaren Vergleichen."
                  : "Vergleiche die Tonarten an einem weiteren Tag, um diese Lage zu prüfen."}
              </p>
              <strong>
                {preference.names.length
                  ? "Vorläufige Tendenz · " + preference.names.join(" oder ")
                  : "Stimmlage noch offen"}
              </strong>
              <small>
                {preference.names.length
                  ? "Deine bequeme Tonhöhe liegt nahe der Mitte " +
                    (preference.names.length > 1
                      ? "mehrerer Vergleichsbereiche. Sie überschneiden sich."
                      : "dieses Vergleichsbereichs.") +
                    " Für ein festes Stimmfach fehlen unter anderem Klangfarbe und Registerwechsel."
                  : preference.incomplete
                    ? "Beim letzten Versuch waren weniger als zwei Tonarten eindeutig zu erkennen. Deine frühere Lage bleibt ein Anhaltspunkt."
                    : preference.conflicting
                      ? "An den letzten beiden Vergleichstagen fielen dir unterschiedliche Tonarten leicht. Wir lassen die Einordnung vorerst offen."
                      : preference.count < 2
                        ? "Für eine Tendenz fehlt ein weiterer leichter Lieddurchgang."
                        : "Deine leichte Lage lässt sich den Vergleichsbereichen noch nicht eindeutig zuordnen."}
              </small>
            </>
          ) : (
            <>
              {placement.core.length >= 3 && (
                <p>
                  An mehreren Tagen leicht gesungen von{" "}
                  {nameOf(placement.core[0])} bis{" "}
                  {nameOf(placement.core.at(-1)!)}. Daran orientieren wir uns
                  zunächst.
                </p>
              )}
              <small>
                {known.length < 5
                  ? "Erkunde zuerst fünf benachbarte leichte Töne. Dann kannst du drei Tonarten vergleichen."
                  : "Vergleiche dieselbe Zeile in drei Tonarten. Mindestens zwei Lagen müssen klar erkennbar sein und eine davon leicht."}
              </small>
            </>
          )}
        </div>
      )}
      {(detail || summary) && plan && path && (
        <div className="learningReview">
          <strong>
            <span className="focusCaption">Nächster Schwerpunkt</span>
            {plan.transition
              ? "Dein Tonwechsel"
              : plan.challenge !== undefined
                ? "Zielton " + nameOf(plan.challenge)
                : plan.notes.length === 1
                  ? "Auf einem Ton im Puls bleiben"
                  : pathTitle(path.goal, plan.focus)}
          </strong>
          <p>
            {plan.notes.length > 1 &&
            !plan.transition &&
            plan.challenge === undefined &&
            path.goal
              ? path.reason + ". "
              : ""}
            {plan.listening ? "Zuerst zwei Höraufgaben. " : ""}Vor der Liedzeile
            übst du „{plan.tasks[0].title}“ und „{plan.tasks[1].title}“.
          </p>
          {path.strengths.length > 0 ? (
            <p>
              <b>Wiederholt sicher</b> ·{" "}
              {path.strengths.map((k) => areas[k]).join(" · ")}
            </p>
          ) : report?.strong?.length ? (
            <p>
              <b>Stärken der Einstufung</b> ·{" "}
              {report.strong.map((k) => titles[k]).join(" · ")}
            </p>
          ) : null}
          {path.needs.length > 0 && (
            <p>
              <b>Mehrfach schwierig</b> ·{" "}
              {path.needs.map((k) => areas[k]).join(" · ")}
            </p>
          )}
          {path.stable.length > 0 && (
            <p>
              In mehreren Stunden stabil getroffen ·{" "}
              {path.stable.map(nameOf).join(" · ")}
            </p>
          )}
          {path.days > 0 && (
            <details className="voiceDetails">
              <summary>
                Lernverlauf · {path.days}{" "}
                {path.days === 1 ? "Übungstag" : "Übungstage"}
              </summary>
              <table className="progressTable">
                <caption>Erfolgreiche von ausgewerteten Aufgaben</caption>
                <thead>
                  <tr>
                    <th>Aufgabe</th>
                    <th>Heute</th>
                    <th>Zuvor</th>
                  </tr>
                </thead>
                <tbody>
                  {path.history.map(({ key, current, past }) => (
                    <tr key={key}>
                      <th scope="row">{areas[key]}</th>
                      <td>
                        {current ? current.hit + "/" + current.total : "–"}
                      </td>
                      <td>{past ? past.hit + "/" + past.total : "–"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <small>
                „Zuvor“ fasst bis zu fünf frühere Übungstage zusammen. Ein
                Strich bedeutet, dass Messwerte fehlen. Aufgaben und Hilfen
                können sich unterscheiden.
              </small>
              {path.check && (
                <p>
                  Kontrollton {nameOf(path.check.note)} · Abweichung{" "}
                  {path.prior && "zuvor " + path.prior.cents + " Cent, jetzt "}
                  {path.check.cents} Cent. Je kleiner, desto näher am Ziel.
                  Verglichen wird nur derselbe Ton mit derselben Hilfe.
                </p>
              )}
              {path.checkpoints.length >= 3 && (
                <small>
                  Abweichung je Übungstag in Cent ·{" "}
                  {path.checkpoints
                    .map(
                      (c) =>
                        c.day.split("-").reverse().join(".") +
                        " (" +
                        c.cents +
                        ")",
                    )
                    .join(" · ")}
                </small>
              )}
            </details>
          )}
        </div>
      )}
      {detail && (scan || latest) && (
        <details className="voiceDetails">
          <summary>Messwerte und Tonarten</summary>
          {scan && (
            <>
              <small>
                Freie Stimme · {scan.day.split("-").reverse().join(".")}
              </small>
              {scan.speech && (
                <p>
                  Beim Vorlesen meist {nameOf(scan.speech.low)}
                  {scan.speech.low !== scan.speech.high &&
                    " – " + nameOf(scan.speech.high)}{" "}
                  · Mitte {nameOf(scan.speech.middle)}
                </p>
              )}
              {reading && (
                <small>
                  {reading.quality && reading.quality + " · "}
                  {reading.variation}
                </small>
              )}
              {scan.glide && (
                <p>
                  Beim Gleiten {nameOf(scan.glide.low)} –{" "}
                  {nameOf(scan.glide.high)}
                </p>
              )}
              {scan.hum && <p>Beim Summen um {nameOf(scan.hum)}</p>}
              {comparison && <p>{comparison}</p>}
              <small>
                Die freie Stimme gibt Orientierung. Ein unsicherer Tonwechsel
                kann viele Ursachen haben. Klangfarbe und Registerwechsel werden
                nicht bestimmt.
              </small>
            </>
          )}
          {latest && (
            <>
              <small>
                Liedvergleich · {latest.day.split("-").reverse().join(".")}
              </small>
              {latest.passages.map((p) => (
                <p key={p.center}>
                  {nameOf(p.center - p.step)} – {nameOf(p.center + p.step)} ·{" "}
                  {p.feel} ·{" "}
                  {p.aligned
                    ? p.hits + " von " + p.total + " getroffen"
                    : "Lage unklar"}
                </p>
              ))}
            </>
          )}
        </details>
      )}
      {plan ? (
        <>
          <strong>
            Deine Übungstöne · {plan.notes.map(nameOf).join(" · ")}
          </strong>
          <small>
            {plan.source} · Erste Übung auf {nameOf(plan.warmup)}
          </small>
          <p>
            {!plan.verified
              ? "Die Lage ist ein Vorschlag. Erkunde deinen Stimmbereich, um zu prüfen, welche Töne leicht gehen."
              : plan.transition
                ? "Diesen Wechsel üben wir gezielt. " +
                  changeHint(plan.transition)
                : plan.challenge !== undefined
                  ? "Du hast " +
                    nameOf(plan.challenge) +
                    " als leicht erlebt. Beim Nachsingen war dieser Ton noch unsicher. Wir üben ihn in kleinen Schritten."
                  : plan.warmup !== start
                    ? "Wir beginnen " +
                      (Math.abs(plan.warmup - start) === 1
                        ? "einen Halbton"
                        : "zwei Halbtöne") +
                      (plan.warmup < start ? " tiefer" : " höher") +
                      (preference
                        ? ", in Richtung deiner leichten Liedlage."
                        : ", in Richtung deiner wiederholt leichten Töne.")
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
              {(lower.length > 0 || upper.length > 0) && (
                <div className="voiceHint">
                  <strong>Hier warst du mehrfach unsicher</strong>
                  {lower.length > 0 && (
                    <p>
                      Unter dem Startton · {lower.map(nameOf).join(", ")}. Geh
                      auf „Mu“ einen kleinen Schritt nach unten und zurück.
                    </p>
                  )}
                  {upper.length > 0 && (
                    <p>
                      Über dem Startton · {upper.map(nameOf).join(", ")}. Sing
                      „Ma“ von der Mitte aus einen kleinen Schritt nach oben und
                      zurück.
                    </p>
                  )}
                  <small>
                    Bleib bei leichten Tönen. Die Treffer zeigen, wie genau du
                    das Ziel erreicht hast. Deine Stimmgrenzen bleiben offen.
                  </small>
                </div>
              )}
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
