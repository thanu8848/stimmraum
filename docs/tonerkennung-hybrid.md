# Phase 3B.2 · Tonerkennung in Stimmraum

**Entscheidung:** YIN liefert die Tonhöhe. Pitchy prüft unabhängig, ob ein grober Widerspruch vorliegt. Für die Gesangsübungen ist eine ausgelassene unsichere Messung meist weniger störend als ein falscher Hinweis, eine Oktave höher oder tiefer zu singen.

## Was passiert beim Singen?

Die App analysiert alle 40 ms den letzten Audiopuffer. Ein gewöhnlicher Tonwechsel braucht keine Bestätigung durch den vorigen Ton mehr. Bei einem Sprung von mindestens neun Halbtönen wartet die App auf einen zweiten, ähnlichen Wert. Ein einzelner Oktavfehler verdrängt den zuvor gesungenen Ton dadurch nicht. Kurze Lücken von bis zu vier Messpunkten überbrückt nur die Sprungprüfung. Sie erzeugt dabei keine erfundenen Tonwerte.

1. Schwache oder stark übersteuerte Signale bleiben offen. Die Schätzung verwendet ein rückwärts gerichtetes YIN-Fenster von rund 32 ms mit einer auf die Abtastrate abgestimmten Reduktion auf ungefähr 16 kHz. Die Interpolation erfolgt auf den unnormierten Differenzen.
2. Die Zuverlässigkeit kombiniert die Periodizität des gesamten Vergleichs (60 %) mit einer Prüfung der jüngsten 4 ms (40 %). Das hilft beim Loslassen und bei Konsonanten. Der Wert ist eine Heuristik und keine statistische Wahrscheinlichkeit.
3. Der Pitchy-Vergleich verwendet bei 48 kHz rund 43 ms. Ab Klarheit 0,88 und einer Differenz von mehr als neun Halbtönen verwirft die App den widersprüchlichen Messpunkt. Die beiden Frequenzen werden nicht gemittelt.
4. Ab 0,90 Zuverlässigkeit kann die App die Tonhöhe bewerten. Zwischen 0,82 und 0,90 erscheint bei laufender Anzeige ein grauer Punkt ohne Korrektur. Der Vorschauwert geht weder in die Starttonsuche noch in die Trefferzählung ein. Unter 0,82 entfällt die Anzeige.

Die Tonerkennung kennt den Zielton nicht. Diese Trennung verhindert, dass die App einen tatsächlich falsch gesungenen Ton zum Ziel verschiebt. Treffergrenze und Zeitfenster der Übungen blieben gleich.

## Ergebnisse auf echtem Gesang

Verglichen wurden dieselben 40 monophonen Aufnahmen aus [vocadito v3, Bittner et al.](https://zenodo.org/records/5578807) (CC BY 4.0). Die geraden IDs dienten zur Entwicklung, die ungeraden zum Vergleich mit der Vorversion. Die Prüfaufnahmen waren aus Phase 3B.1 bekannt. Es gab eine Zwischenmessung vor der endgültigen Sprungprüfung. Die Zahlen sind ein lokaler Vergleich und keine unabhängige Validierung an neuen Personen.

Die Tabelle zeigt die 20 ungeraden Aufnahmen bei 48 kHz. Messzeitpunkt ist das Ende des verfügbaren Puffers, ohne nachträgliche Zeitkorrektur. Die erste Spalte zählt Treffer innerhalb von ±35 Cent bezogen auf alle 7.469 stimmhaften Zeitpunkte. Aussetzer und Oktavfehler beziehen sich ebenfalls auf die stimmhaften Zeitpunkte. Die Fehlalarmquote bezieht sich auf 3.487 Zeitpunkte ohne annotierten Grundton. Vorschauwerte zählen als nicht erkannt.

| Variante | ±35 Cent | Aussetzer | Fehlalarme | Oktavfehler |
|---|---:|---:|---:|---:|
| Bisherige App | 72,50 % | 22,47 % | 5,62 % | 0,07 % |
| Pitchy allein, kurzes Fenster | 81,23 % | 11,17 % | 5,19 % | 0,58 % |
| YIN aus Phase 3B.1 | 81,44 % | 10,32 % | 5,51 % | 0,40 % |
| Neues YIN mit Sprungprüfung ohne Pitchy | 81,36 % | 10,91 % | 5,02 % | 0,11 % |
| **Neue App mit YIN und Pitchy** | **80,09 %** | **12,81 %** | **4,82 %** | **0,07 %** |

Der direkte Vergleich der letzten beiden Zeilen isoliert den Effekt der Pitchy-Prüfung. Sie reduziert Fehlalarme und Oktavfehler auf Kosten von 1,27 Prozentpunkten Trefferquote. Auf den 20 Prüfaufnahmen sind Oktavfehler selten (acht gegenüber fünf). Über alle 40 Aufnahmen sinken sie von 0,47 % ohne Pitchy auf 0,20 % mit Pitchy. Die bisherige App erreichte über alle 40 Aufnahmen 0,16 %. Hier bleibt eine leichte Verschlechterung gegenüber der alten App.

Auf allen 40 Aufnahmen steigen die Treffer von 70,36 % auf 78,33 %, die Aussetzer sinken von 24,26 % auf 14,26 % und die Fehlalarme von 5,71 % auf 4,98 %. Auf den 13 Prüfaufnahmen ohne Überschneidung der Sänger-IDs mit der Kalibrierung steigen die Treffer von 68,04 % auf 75,55 %. Die Ziele von mindestens 85 % Treffern, unter 10 % Aussetzern und unter 3 % Fehlalarmen bleiben offen.

## Kurze Töne und Störgeräusche

| Prüfbedingung auf ungeraden IDs | Treffer vorher | Treffer jetzt | Aussetzer vorher | Aussetzer jetzt |
|---|---:|---:|---:|---:|
| Erste 80 ms einer Note | 40,84 % | 64,25 % | 51,86 % | 21,45 % |
| Noten mit 100–300 ms Dauer | 64,89 % | 75,90 % | 28,17 % | 14,66 % |
| Rauschen, ca. 20 dB Signal-Rausch-Abstand | 70,32 % | 78,26 % | 25,04 % | 15,18 % |
| Einzelnes Echo nach 60 ms mit 30 % Amplitude | 66,70 % | 74,70 % | 27,02 % | 17,83 % |
| 44,1 kHz | 71,74 % | 80,04 % | 22,57 % | 12,83 % |
| 96 kHz | 72,39 % | 80,12 % | 22,56 % | 12,81 % |

Die Notenfenster folgen der ersten menschlichen Annotation (A1). Verglichen wird weiterhin die tatsächliche Referenzfrequenz pro stimmhaftem Zeitpunkt. Die Messung trifft keine Aussage darüber, ob eine komplette Silbe als richtig bewertet wird. Rauschen und Echo wurden separat künstlich hinzugefügt. Die Abtastratentests verwenden dieselben Aufnahmen, umgerechnet mit FFmpeg.

In Chrome 159 auf dem lokalen Rechner lag die reine Analysezeit bei rund 0,071 ms je Messpunkt, zuvor 0,088 ms. Sechs reale Ausschnitte wurden zusätzlich als virtueller Mikrofonstream mit der Einzeltonübung geprüft. Weder die Mikrofonlatenz noch das Verhalten in realen Räumen auf iOS und Android sind damit belegt. Für den nächsten Schritt siehe [Praxistest](praxistest.md).

## Reproduktion

Voraussetzungen sind installierte Projektabhängigkeiten, Node 22, FFmpeg und das entpackte vocadito-Archiv. Für die Browserläufe muss der lokale Vite-Entwicklungsserver laufen. Die archivierte Version in `baseline.ts` dient ausschließlich dem Vergleich. `Stimmraum` bezeichnet dort den alten Stand aus Phase 3B.1, `Hybrid` die aktive App und `YinRelease` das Verfahren ohne Pitchy-Gegenprüfung.

```sh
D=/pfad/zum/vocadito-ordner
B=tests/pitch-comparison
OUT=$(mktemp -d)
npm test
node --experimental-strip-types --test "$B/smoke.test.mjs"
node --experimental-strip-types "$B/compare.mjs" "$D" "$OUT"
node --experimental-strip-types "$B/robustness.mjs" "$D" "$OUT"
APP_URL=http://127.0.0.1:5173/ node tests/voices-browser.mjs "$D"
APP_URL=http://127.0.0.1:5173/ node "$B/browser.mjs" "$D"
```

[Vergleichsdaten](../tests/pitch-comparison/hybrid-results.json) und [Zusatzmessungen](../tests/pitch-comparison/robustness.json) enthalten keine Tonaufnahmen.

## Phase 3B.4 – Leise Signale und Aufnahmeprüfung

Im Bereich von 0,0025 bis unter 0,006 RMS prüft die App zusätzlich, ob Pitchy (Klarheit ab 0,93) und YIN (Zuverlässigkeit ab 0,94) höchstens einen halben Halbton auseinanderliegen. Erst der zweite aufeinanderfolgende plausible Messpunkt innerhalb von 1,5 Halbtönen kann zählen. Nach einem Pegel ab 0,012 RMS bleibt die höhere Schwelle für etwa 400 ms aktiv, damit ausklingender Hall seltener als neuer Einsatz zählt. Eine dauerhafte leise Tonquelle im Raum kann trotzdem wie eine Stimme wirken.

Lokaler Vergleich mit 3B.2 auf denselben 40 bekannten vocadito-Aufnahmen bei 48 kHz. Die Referenz umfasst 13.496 stimmhafte und 6.866 übrige Zeitpunkte. Treffer liegen innerhalb von ±35 Cent. Die Zeilen nennen jeweils die Anzahl vorher und nachher.

| Bedingung | Treffer | Fehlalarme | Oktavfehler |
|---|---:|---:|---:|
| Original | 10571 → 10587 | 342 → 343 | 27 → 27 |
| Auf 0,004 RMS skaliert | 2161 → 7073 | 2 → 40 | 5 → 8 |
| Mit Rauschen um 20 dB SNR | 10335 → 10335 | 209 → 209 | 31 → 31 |

Reproduktion mit FFmpeg und Node im Projektordner. Die Zeile „live“ entspricht dem Ende des Puffers.

```sh
for mode in original soft noise; do
  node --experimental-strip-types tests/vocadito.mjs "$VOCADITO" all 2048 "$mode"
done
```

Der leise Test verändert den Pegel der gesamten Datei. Er simuliert weder veränderte Klangfarben beim leisen Singen noch andere Mikrofone. Für die Originale blieben die Treffer ab 330 Hz unverändert, unter 165 Hz kamen drei dazu und dazwischen dreizehn. Es ist keine unabhängige Prüfung an neuen Personen.

Bei aktivierter Aufnahme sucht der Mikrofontest im Audiopuffer nach einem abrupten Pegelabfall fast auf null mit anschließender Erholung. Der erste deutliche Einbruch wird mit Zeitangabe angezeigt. Das kann auch eine natürliche Pause sein. Aus der Datei lässt sich die Ursache nicht bestimmen. Es werden keine Tonhöhen ergänzt. Ohne Aufnahme bleibt die normale Prüfung der Messpunkte aktiv.
