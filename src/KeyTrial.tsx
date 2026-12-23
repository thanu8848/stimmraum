import { useState, useEffect } from "react";
import ExercisePlayer from "./ExercisePlayer";
import { line } from "./exerciseLibrary";
import { beat } from "./song";
import { nameOf } from "./pitch";
import { passage, type Passage } from "./voiceRange";

export default function KeyTrial({
  keys,
  finish,
  standalone = false,
}: {
  keys: { center: number; step: number }[];
  finish: (results: Passage[]) => boolean;
  standalone?: boolean;
}) {
  const [takes, setTakes] = useState<Passage[]>([]);
  const [failed, setFailed] = useState(false);
  const index = takes.length;
  const last = takes.at(-1);
  const strain = last?.feel === "Anstrengend";
  const done = strain || index === keys.length;
  const { center, step } = keys[index] ?? keys[0];
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [index]);
  const phrase = done ? [] : line([center - step, center, center + step], 0);
  const task = {
    title: ["Beginne in der Mitte", "Etwas tiefer", "Etwas höher"][index],
    song: true,
    blind: false,
    cues: [
      ...phrase.map((c) => ({ ...c, label: "La" })),
      ...phrase.map((c) => ({ ...c, start: c.start + 6 * beat })),
    ],
  };
  return (
    <main className="guide assessment">
      <div className="guideTop">
        <label>DEINE WOHLFÜHLLAGE</label>
        {!strain && (
          <button onClick={() => finish([])}>
            {standalone ? "Abbrechen" : "Vergleich überspringen"}
          </button>
        )}
      </div>
      {index > 0 && !strain && (
        <button
          className="stepBack"
          onClick={() => setTakes(takes.slice(0, -1))}
        >
          Zurück zur vorigen Lage
        </button>
      )}
      <article>
        {done ? (
          <>
            <h1>Dein Vergleich</h1>
            {strain ? (
              <p>Mach heute eine Pause. Wir beenden den Vergleich hier.</p>
            ) : (
              <p>
                Du hast dieselbe Zeile in drei Tonarten ausprobiert. Gefühl und
                Treffer zählen getrennt.
              </p>
            )}
            <div className="report">
              {takes.map((t) => (
                <div className="tip" key={t.center}>
                  <b>
                    {nameOf(t.center - t.step)} – {nameOf(t.center + t.step)} ·{" "}
                    {t.feel}
                  </b>
                  <p>
                    {t.hits} von {t.total} Tönen getroffen
                  </p>
                  {!t.aligned && (
                    <small>
                      Die gesungene Lage war nicht eindeutig genug für den
                      Vergleich.
                    </small>
                  )}
                </div>
              ))}
            </div>
            {failed && (
              <p role="alert">
                Speichern fehlgeschlagen. Prüfe deinen Browserspeicher.
              </p>
            )}
            <button className="start" onClick={() => setFailed(!finish(takes))}>
              {standalone ? "Vergleich speichern" : "Weiter zur Einstufung"}
            </button>
            {strain && standalone && (
              <button onClick={() => finish([])}>
                Ohne Vergleich schließen
              </button>
            )}
          </>
        ) : (
          <>
            {last && !last.aligned && (
              <small>
                Die vorige Lage bleibt offen. Du kannst sie über „Zurück“
                wiederholen.
              </small>
            )}
            <ExercisePlayer
              key={index}
              practice={false}
              task={task}
              index={index}
              comparison
              finish={(take, _, feel) => {
                if (take && feel)
                  setTakes([...takes, passage(center, feel, take)]);
              }}
            />
          </>
        )}
      </article>
    </main>
  );
}
