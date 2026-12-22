import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Scale } from "./Scale";
import { nameOf, hz } from "./pitch";
import { summarize, type Profile } from "./rangeAnalysis";
import { ReportView } from "./Placement";
import RangeGuide from "./RangeGuide";
import "./profile.css";

type Props = {
  profile: Profile;
  target: number;
  save: (p: Profile) => boolean;
  back: (note?: number) => void;
  redo: () => void;
  home: boolean;
};
export default function ProfilePage({
  profile,
  target,
  save,
  back,
  redo,
  home,
}: Props) {
  const [round, setRound] = useState<"range" | "phrase" | undefined>();
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");
  const { history, start } = profile;
  const [saved, setSaved] = useState(false);
  const training = start ? summarize(history, start).training : [];
  const neighbor =
    start && training.length > 1
      ? training.includes(start + 1)
        ? start + 1
        : start - 1
      : undefined;
  if (round && start)
    return (
      <RangeGuide
        neighbor={round === "phrase" ? neighbor : undefined}
        start={start}
        history={history}
        finish={(rows) => {
          if (
            rows &&
            !save({ ...profile, start, history: [...history, ...rows] })
          )
            return false;
          setRound(undefined);
          setSaved(!!rows);
          return true;
        }}
      />
    );
  return (
    <main className="guide profile">
      <div className="guideTop">
        <label>MEINE STIMME</label>
        <button onClick={() => back()}>
          {home ? "Zur Startseite" : "Zur Übung"}
        </button>
      </div>
      <article>
        <h1>Mein Stimmprofil</h1>
        {saved && (
          <small role="status">Ergebnis auf diesem Gerät gespeichert.</small>
        )}
        {!start ? (
          <>
            <p>
              Welcher Ton fühlt sich leicht an? Du kannst deinen aktuellen
              Übungston bestätigen oder durch Summen einen neuen finden.
            </p>
            <div className="chosen">
              {nameOf(target)} <em>{Math.round(hz(target))} Hz</em>
            </div>
            <button
              className="start"
              onClick={() => {
                if (!save({ start: target, history: [] }))
                  setError(
                    "Speichern nicht möglich. Prüfe deinen Browserspeicher.",
                  );
              }}
            >
              Als Startton bestätigen
            </button>
          </>
        ) : (
          <>
            <button
              className="start"
              onClick={() => {
                setRound("range");
                setSaved(false);
              }}
            >
              Stimmbereich erkunden <ArrowRight size={18} />
            </button>
            <Scale start={start} history={history} />
            {!!profile.lessons?.length && (
              <details className="pastReport">
                <summary>
                  Trainingsverlauf · {profile.lessons.length} Einheiten
                </summary>
                {profile.lessons
                  .slice()
                  .reverse()
                  .map((l, i) => (
                    <div className="historyLine" key={i}>
                      <strong>
                        {l.day.split("-").reverse().join(".")} ·{" "}
                        {nameOf(l.start)} ·{" "}
                        {l.focus === "up" ? "Aufwärts" : "Abwärts"}
                      </strong>
                      <p>{l.feedback}</p>
                    </div>
                  ))}
              </details>
            )}
            {profile.report && (
              <details className="pastReport">
                <summary>Letzte Einstufung · {profile.report.date}</summary>
                <ReportView value={profile.report} />
              </details>
            )}
            {training.length > 0 && (
              <div className="repeat">
                <strong>Heute üben</strong>
                {neighbor !== undefined && (
                  <button
                    className="hear phrase"
                    onClick={() => {
                      setRound("phrase");
                      setSaved(false);
                    }}
                  >
                    Tonfolge üben · {nameOf(start)} – {nameOf(neighbor)} –{" "}
                    {nameOf(start)}
                  </button>
                )}
                <p>
                  {training.length > 1
                    ? "Wähle einen angenehmen Ton für die Einzeltonübung."
                    : "Beginne mit deinem Startton."}
                </p>
                <div className="trainNotes">
                  {training.map((n) => (
                    <button key={n} onClick={() => back(n)}>
                      {nameOf(n)} üben
                    </button>
                  ))}
                </div>
              </div>
            )}
            {history.length > 0 && (
              <small>
                {history.length} Messungen · Zuletzt am{" "}
                {history.at(-1)?.day.split("-").reverse().join(".")}
              </small>
            )}
          </>
        )}
        <button onClick={redo}>Startton neu summen</button>
        {start &&
          (confirm ? (
            <>
              <p>
                Startton, Einstufung, Trainingsverlauf und alle
                Bereichsmessungen auf diesem Gerät löschen? Der Übungston bleibt
                erhalten.
              </p>
              <div className="buttons">
                <button onClick={() => setConfirm(false)}>Behalten</button>
                <button
                  onClick={() => {
                    if (!save({ history: [] }))
                      setError("Löschen nicht möglich.");
                    else {
                      setConfirm(false);
                      setSaved(false);
                    }
                  }}
                >
                  Endgültig löschen
                </button>
              </div>
            </>
          ) : (
            <button className="plain" onClick={() => setConfirm(true)}>
              Profil löschen
            </button>
          ))}
        {error && <p role="alert">{error}</p>}
      </article>
    </main>
  );
}
