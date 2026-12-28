# Praxistest, technische Prüfung und Bereitstellung

## Ziel

Prüfe getrennt, wie zuverlässig die App die Stimme hört, wie gut die Anweisungen funktionieren und ob der nächste Versuch leichter fällt. Ein verfehlter Zielton allein belegt keinen Messfehler.

## Ohne Vorkenntnisse starten

Öffne **Weitere Optionen → Mikrofon testen** und folge den sieben Schritten. Achte auf zwei Dinge. Bewegt sich der Pegel, wenn du singst? Folgt die blaue Linie deiner Stimme? Du brauchst keinen bestimmten Ton zu treffen. Über **Ansehen** kannst du auffällige Schritte einzeln wiederholen. Zum Vergleich mit einem vorgespielten Zielton kannst du danach zu **Ton treffen** wechseln.

## Ein kurzer Durchgang pro Gerät

1. Starte in einem ruhigen Raum mit kabelgebundenen Kopfhörern oder mit dem eingebauten Lautsprecher in moderater Lautstärke. Notiere Gerät, Browser und Audioausgabe. Behalte den Abstand zum Mikrofon möglichst bei.
2. Öffne **Weitere Optionen → Ton treffen**. Starte das Mikrofon und bleibe kurz still. Es sollte keine dauerhafte Tonanzeige erscheinen. Summe dann einen bequemen Ton und öffne langsam zu „Aa“. Notiere Aussetzer oder plötzliche Sprünge trotz gleichbleibendem Gesang.
3. Wähle **Training starten**. Summe frei und bestätige den Ton nur, wenn er sich angenehm anfühlt. Ist der vorgeschlagene Startton plausibel? Bei Anstrengung abbrechen.
4. Bleib beim ersten Klaviervorbild und beim Nachsingen einmal absichtlich still. Zeigt die App trotzdem Treffer? Wiederhole die Aufgabe mit deiner Stimme. Sind die drei Klicks, der Einsatz und die Haltedauer ohne Erklärung verständlich?
5. Sing die Tonfolge einmal wie vorgespielt. Verändere bei einem zweiten Versuch nur den letzten Ton bewusst nach oben oder unten, soweit bequem. Stimmt die Richtung der Rückmeldung am betreffenden Balken? Wenn die erste Abweichung früher liegt, prüfe die einzelnen Tonkarten.
6. Sing die Melodie auf „La“, dann mit Text. Notiere, welches Wort schwerfällt und ob die App dasselbe Wort benennt. Wiederhole die Stelle mit dem angezeigten Hinweis. Hat er geholfen?
7. Öffne nach Abschluss das Profil erneut. Prüfe, ob die Stunde genau einmal erscheint. Beim nächsten Training sollte die Übungsfolge variieren.

Wiederhole bei Auffälligkeiten denselben kurzen Abschnitt mit und ohne Kopfhörer. So lässt sich prüfen, ob der Lautsprecher in das Mikrofon einstreut. Für einen unabhängigen Vergleich auf einem zweiten Gerät dieselbe Stelle unter **Ton treffen** nutzen. Die automatische Stunde kann sich zwischen beiden Geräten unterscheiden.

## Protokoll ohne Sprachaufzeichnung

| Gerät und Browser | Kopfhörer | Aufgabe und Silbe | Erwartung | Anzeige | Hinweis geholfen? |
|---|---|---|---|---|---|
| | | | | | |

Für den ersten Test reichen eigene Beobachtungen. Danach können mehrere freiwillige Anfängerinnen und Anfänger mit unterschiedlichen Stimmlagen denselben Ablauf durchgehen. Namen und Aufnahmen sind dafür entbehrlich. Bei Unklarheit sind ein Screenshot der Tonkurve und die Geräteangaben hilfreich.

## Mikrofoneingang und Kalibrierung

**Mikrofon einstellen → Pegel prüfen** ist vor der Einstufung, vor dem Aufwärmen und im Mikrofontest verfügbar. Bleib kurz still und summe dann drei Sekunden auf „Mmm“. Die App zeigt den aktiven Eingang. Welche weiteren Mikrofone zur Wahl stehen, hängt von Browser und Freigabe ab. Nach einem Gerätewechsel erneut prüfen. **Zurücksetzen** entfernt die Auswahl und alle Pegelanpassungen. Neuladen hat die gleiche Wirkung.

Die Anpassung nach erfolgreichem Vorlesen oder Pegelcheck gilt pro erkanntem Mikrofon während der geöffneten Seite. Für die Analyse dürfen ausreichend klare, leise Signale die Pegelschwelle leichter passieren. Der Faktor ist auf 16 begrenzt. Es gelten weiterhin eine Mindestlautstärke im Verhältnis zum gemessenen Hintergrund und die bisherigen Kriterien für die Tonhöhengenauigkeit beim Singen. Die Sprache wird getrennt ausgewertet. Das Gerät, die Wiedergabelautstärke und die Originalaufnahme bleiben unverändert. Der Pegelcheck speichert keine Audiodateien.

Nach jeweils zwei Sekunden Vorlauf misst die App Stille, Summen, ein langes A, drei Ma-Zeitfenster, einen steigenden und einen fallenden Ton sowie eine frei gesungene Zeile. Der grüne Pegel zeigt die Signalstärke. Blau zeigt erkannte Tonhöhen, Grau unsichere Schätzungen. Der Verlauf wird pro Aufgabe skaliert. Du kannst im Ergebnis auf **Ansehen** gehen und einzelne Schritte wiederholen.

Bei ruhiger Stillemessung und demselben erkennbaren Eingang nutzt der Mikrofontest das Summen zur automatischen Pegelprüfung. Bleib beim Summen und beim langen A im normalen Sitzabstand. Die Anpassung gilt nur für die geöffnete Seite und den jeweiligen Eingang. Steigt der Pegel nach einer stabilen leisen Anfangsphase dauerhaft auf mindestens das Vierfache, berücksichtigt die Kalibrierung auch die frühe Lautstärke. Das gilt ebenfalls beim Vorlesen und beim manuellen Pegelcheck.

Bei aktiviertem WAV-Export prüft die App auch kurze digitale Aussetzer mit anschließendem Pegelsprung. Deren Ursache bleibt offen. Die Tonerkennung verwirft betroffene Gesangsfenster, ohne fehlende Töne zu ergänzen.

Die Hinweise in `src/micAnalysis.ts` beruhen auf Signalpegel, übersteuerten Messpunkten, Anteil klarer Tonwerte, Lücken und Tonbewegung. Die App kann eine echte Pause nicht sicher von einem Erkennungsaussetzer unterscheiden. Bei „Ma“ prüft sie nur, ob in jedem Zeitfenster ein Ton erkennbar ist. Für die absolute Genauigkeit braucht es eine unabhängige Referenz.

Der Test schreibt nichts in den Browserspeicher oder ins Stimmprofil. Nur nach aktivierter Aufnahme hält er pro Schritt eine WAV-Datei im Arbeitsspeicher bereit, sofern AudioWorklet verfügbar ist. Der Download ist freiwillig. Beim Wiederholen ersetzt der abgeschlossene Versuch den bisherigen. Beim Verlassen verfallen die Testdaten. Bereits heruntergeladene Dateien bleiben auf dem Gerät.

## Reproduzierbarer Audiotest

Der Test mit vocadito prüft die Tonhöhenerkennung gegen Referenzen. Der zusätzliche Chrome-Test spielt sechs anhand stabiler Referenztonhöhen ausgewählte Ausschnitte in Schleife als virtuellen Mikrofoneingang ab. Er prüft, ob die App den jeweiligen Zielton mindestens einmal erkennt und den Stream anschließend beendet. Das ist ein Funktionstest. Er misst weder die Genauigkeit aller Noten noch das Verhalten echter Mikrofone im Raum.

Mit Node.js und FFmpeg lässt sich der Sprachtest über `node --experimental-strip-types tests/reading-replay.mjs /pfad/zu/MIR-1K/LyricsWav` wiederholen. Von 110 gesprochenen Aufnahmen aus [MIR-1K](https://zenodo.org/records/3532216) lieferten 106 in acht Sekunden genug Daten. Bei einer weiteren reichten zwölf Sekunden der laufenden Aufnahme. Drei blieben lückenhaft. Der Test bei 48 kHz mit simuliertem stillem Hintergrund prüft die Verwertbarkeit. Für diese Sprachspuren fehlen Referenztonhöhen zur Prüfung der Genauigkeit.

`node --experimental-strip-types tests/quiet-input.mjs /pfad/zum/vocadito-ordner` vergleicht die ungeraden Aufnahmen bei 48 kHz mit abgeschwächten Kopien (Effektivwert 0,0015 plus simuliertes Rauschen 0,0001). Die ersten acht Sekunden jeder Aufnahme dienen der Kalibrierung, der Rest der Auswertung. Im Lauf mit Phase 3L lagen ohne Anpassung 256 und mit Anpassung 3.832 von 4.783 stimmhaften Messpunkten innerhalb von ±35 Cent. Im Original waren es 4.005. Bei 2.173 Messpunkten ohne annotierten Grundton gab es 0, 68 bzw. 101 Fehlmeldungen. Dieser Belastungstest simuliert geringe Pegel. Er misst weder Raumakustik noch Mikrofonhardware. `tests/input-browser.mjs` prüft die Bedienung und den Eingangswechsel mit simulierten Geräten.

### Referenzmessungen

[Phase 3L · Schnellere Tonwechsel und Einsätze](tonerkennung-3l.md) beschreibt die aktuelle Tonerkennung, die getrennte Prüfung mit 21 Stimmen und den Vorher-Nachher-Vergleich auf allen drei Datensätzen. Das Gesangsfenster reagiert schneller auf Veränderungen. Der Sprechmodus, die Tonziele und die Toleranz von ±35 Cent blieben unverändert.

[Phase 3K · Stimmanalyse mit 1.048 Gesangsspuren](stimmanalyse-3k.md) vergleicht Einsätze, Tonwechsel, unterschiedliche Tonhöhen, Begleitmusik und das Feedback der Übungen mit Referenzdaten. Die Anleitung zum lokalen Wiederholen und die drei Ergebnisdateien sind dort verlinkt.

[Phase 3B.2 · Erste Kombination mit YIN und Pitchy](tonerkennung-hybrid.md) mit Messungen zu Einsätzen, kurzen Noten und Störgeräuschen.

[Phase 3B.1 · Vergleich von Pitchy, YIN, pYIN und CREPE Tiny](tonerkennung-vergleich.md) mit Messergebnissen und Anleitung zur Reproduktion.

```sh
node --experimental-strip-types tests/vocadito.mjs /pfad/zum/entpackten/ordner odd
node --experimental-strip-types tests/vocadito.mjs /pfad/zum/entpackten/ordner all
APP_URL=http://127.0.0.1:5173/ node tests/voices-browser.mjs /pfad/zum/entpackten/ordner
```

## Lokale Funktionsprüfungen

Die [Installation](../README.md) richtet die Abhängigkeiten ein. Für die Browsertests werden Chrome und ein laufender Server benötigt. Mit `APP_URL` lässt sich die Adresse für die Skripte festlegen.

- `npm test` prüft synthetische Töne mit Obertönen bei 44,1 und 48 kHz, Stille, schwache Signale, Rauschen und Feedbackgrenzen sowie Tonvorschläge, Ausreißer, Lücken und Abschnittsvergleiche.
- `npm run build` prüft TypeScript und erstellt dist.
- `node tests/browser.mjs` benötigt installiertes Chrome und einen laufenden Vite-Server auf http://127.0.0.1:5173/. Der Test ersetzt getUserMedia durch einen synthetischen Web-Audio-Stream. Er prüft Abspielstatus, Treffer, beide Korrekturrichtungen, Stille, Stopp, verweigerten Zugriff und Seitenbreite. Außerdem durchläuft er die Stimmanalyse mit 196 Hz, prüft den Vorschlag G3, die Bestätigung, den Abbruch und die Freigabe des Mikrofons. Screenshots werden unter /tmp abgelegt.

- `node tests/range-browser.mjs` nutzt dieselbe Testumgebung. Geprüft werden die Beispielrunde, verweigerte Berechtigung, Wiederholung, Speicherung, Neuladen, drei Fensterbreiten, Tonfolge, Trainingseintrag, Verwerfen und Löschen. Für beide Tests lässt sich `APP_URL` auf die Produktionsvorschau setzen.

- `node tests/lane-browser.mjs` prüft die feste Zeitmarke, bewegte Balken, eine zusammenhängende Folge mit drei simulierten Tönen, die Auswertung sowie den Abbruch ohne Profileintrag.

`APP_URL=http://127.0.0.1:5173/ node tests/voice-placement-browser.mjs` prüft mit einem Testprofil in Chrome, ob die angezeigte Lage nach dem Neuladen und dem freien Summen in die erste Übung übernommen wird.

`npm test` prüft die Auswertungsregeln. `tests/onboarding-browser.mjs` und `tests/keytrial-browser.mjs` testen die Abläufe mit simuliertem Mikrofon. Setze `APP_URL` auf die lokale Vite-Adresse.

Mit `COACH=1 APP_URL=http://127.0.0.1:5173/ node tests/training-browser.mjs` testest du bei laufendem Vite-Server einen absichtlich zu tiefen Ton, die Zusatzübung und die Rückkehr zur Hauptaufgabe.

`APP_URL=http://127.0.0.1:5173/ node tests/mic-browser.mjs /pfad/zum/vocadito-ordner` prüft bei laufendem Vite-Server in Chrome alle sieben Schritte, den Abbruch, die Mikrofonfreigabe und den optionalen Export. Ohne Datensatzpfad verwendet der Test nur generierte Signale.

Die Chrome-Tests `tests/assessment-browser.mjs` und `tests/placement-browser.mjs` verwenden simulierte Mikrofone. Setze `APP_URL` auf die lokale Vite-Adresse.

Der lokale Chrome-Test `node tests/compare-browser.mjs` prüft mit synthetischen Testfrequenzen den Aufnahmezeitraum, den Wechsel von Klavier zu Stimme, die Wiedergabe eines Wortes sowie Löschen und Deaktivieren der Aufnahme. Wie beim Zeilentest lässt sich `APP_URL` setzen.

Der lokale Test `node tests/song-browser.mjs` läuft bei gestartetem Entwicklungsserver (Standard für diesen Test ist Port 5187, alternativ `APP_URL=http://127.0.0.1:5173/ node tests/song-browser.mjs`). Er prüft Vorspielen, das ganze Lied, den Start per Stimme, Abbruch, Zeilenwiederholung sowie Stille über einen simulierten Mikrofonstream.

## Deployment auf GitHub Pages

[Stimmraum öffnen](https://thanu8848.github.io/stimmraum/) · [Workflow und Protokolle](https://github.com/thanu8848/stimmraum/actions/workflows/pages.yml)

Unter [Settings → Pages](https://github.com/thanu8848/stimmraum/settings/pages) ist **GitHub Actions** als Quelle vorgesehen. **Enforce HTTPS** aktiviert lassen. Der Workflow benötigt keine eigenen Secrets und keinen gh-pages-Branch.

Jeder Push auf `main` startet `.github/workflows/pages.yml`. Über **Actions → GitHub Pages → Run workflow** lässt sich der Lauf für `main` wiederholen. Node.js 22.21.1 installiert die Abhängigkeiten über `npm ci`. Nach `npm test` und `npm run build` prüft Chrome die gebaute App mit simuliertem Mikrofon. Nur wenn alle Schritte erfolgreich sind, veröffentlicht der Deployment-Job den Inhalt von `dist/`. Bei Testfehlern bleibt die zuletzt veröffentlichte Version online.

### Lokal prüfen

`npm run dev` verwendet weiterhin `/`. Für die Produktionsvorschau nach `npm ci` ausführen:

```sh
npm test
npm run build
npm run preview -- --host 127.0.0.1 --strictPort
```

[Produktionsvorschau](http://127.0.0.1:4173/stimmraum/) öffnen oder in einem zweiten Terminal mit installiertem Chrome testen:

```sh
APP_URL=http://127.0.0.1:4173/stimmraum/ node tests/browser.mjs
```

Der Pfad `/stimmraum/` in der Vite-Konfiguration und in der Test-URL des Workflows entspricht dem Repository-Namen. Bei einer Umbenennung beide Stellen und die Links aktualisieren.

### Mikrofon auf Desktop und Smartphone

Öffne die HTTPS-Seite direkt im Browser. Tippe auf **Ton anhören** und anschließend auf **Mikrofon starten**. Diese Nutzeraktionen aktivieren den Audiokontext. Erlaube den Mikrofonzugriff im Browser und gegebenenfalls in den Systemeinstellungen. Die Berechtigung für localhost gilt nicht automatisch für GitHub Pages. Eine unverschlüsselte LAN-Adresse wie http://192.168.1.10:5173 ist für Mikrofontests auf dem Handy ungeeignet.

Halte die Seite im Vordergrund. Nach einem Tabwechsel musst du die Messung erneut starten. Prüfe auf echten Geräten mit Kopfhörern, ob der Referenzton hörbar ist, die Anzeige auf die Stimme reagiert und die Mikrofonanzeige nach dem Stoppen erlischt. GitHub Pages liefert nur statische Dateien aus. Die Analyse läuft weiterhin auf dem Gerät.
