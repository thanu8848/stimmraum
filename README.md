# Stimmraum

Stimmraum ist ein Gesangscoach für den Browser. Die App hilft Einsteigerinnen und Einsteigern, ihre angenehme Stimmlage zu finden, Tonwechsel zu hören und Melodien zunehmend selbstständig zu singen. Aus den bisherigen Übungen entsteht eine persönliche Gesangsstunde.

**[Stimmraum im Browser ausprobieren](https://thanu8848.github.io/stimmraum/)**

## So funktioniert das Training

- **Stimme kennenlernen.** Vorlesen, Summen, Gehöraufgaben und kurze Melodien liefern erste Anhaltspunkte. Beim Vergleich mehrerer Tonarten gibst du an, welche Lage sich leicht anfühlt.
- **Hören und nachsingen.** Klavier oder Gitarre spielen eine Tonfolge vor. Bewegliche Balken zeigen Einsatz und Haltedauer. Eine Live-Linie zeigt, wie nah deine Stimme am Zielton liegt.
- **Gezielt üben.** Fällt etwa ein Aufwärtssprung schwer, lässt sich der Wechsel einzeln üben und danach in der Melodie wiederholen. In automatischen Übungsserien werden die Hilfen schrittweise reduziert.
- **Mit Liedern üben.** Der Song-Modus passt Liedpassagen an deinen Übungsbereich an. Du kannst mit Text singen und deine Aufnahme mit dem Instrument vergleichen.
- **Fortschritt verfolgen.** Das Stimmprofil zeigt erreichte und angenehme Töne, wiederkehrende Schwierigkeiten und die Ergebnisse vergleichbarer Kontrollübungen.

## Technologien

React und TypeScript bilden die Oberfläche, Vite übernimmt Entwicklung und Build. Die Web Audio API verarbeitet das Mikrofonsignal. Ein AudioWorklet erfasst die Aufnahme für den Hörvergleich. Für die Tonhöhenerkennung kombiniert Stimmraum YIN und Pitchy. GitHub Actions veröffentlicht die App auf GitHub Pages.

## Lokal starten

Mit Node.js 22.21.1 und npm im Projektverzeichnis ausführen.

```sh
npm ci
npm run dev
```

Öffne die von Vite angezeigte Adresse im Browser. Für den Mikrofonzugriff brauchst du HTTPS oder `localhost` und die Freigabe im Browser.

## Daten und Grenzen

Stimmraum analysiert deine Stimme im Browser. Das Stimmprofil und die Trainingsergebnisse bleiben im lokalen Browserspeicher. Es gibt kein Konto und keine Synchronisierung. Wenn du die Websitedaten löschst, geht das Profil verloren.

Aufnahmen für den Hörvergleich bleiben vorübergehend im Arbeitsspeicher. Beim Mikrofontest kannst du Aufnahmen auf Wunsch selbst als WAV-Dateien speichern.

Die Tonerkennung ist für eine einzelne Stimme ausgelegt. Begleitmusik, Raumgeräusche und weitere Stimmen können die Messung verfälschen. Die Stimmlage ist eine vorläufige Orientierung. Klangfarbe und Registerwechsel werden nicht bestimmt.

## Technische Dokumentation

- [Stimmanalyse und Ersteinstufung](docs/stimmanalyse.md)
- [Stimmprofil, Trainingsplanung und Liedquellen](docs/stimmbereich.md)
- [Tonerkennung mit YIN und Pitchy](docs/tonerkennung-hybrid.md)
- [Praxistests, Messverfahren und Deployment](docs/praxistest.md)
