# Phase 3B.1 · Welche Tonerkennung passt zu Stimmraum?

**Empfehlung für die nächste Phase**  
Pitchy als Basis behalten. Zuerst die Bestätigung neuer Töne verbessern und YIN als unabhängigen Vergleich mitführen. Die Variante mit einem kurzen Pitchy-Fenster liefert fast dieselbe Trefferquote wie YIN. Beide melden häufiger Oktavfehler als die bestehende App. Einen falschen Oktavsprung sollten wir Anfängerinnen und Anfängern keinesfalls direkt als Aufforderung zum Höher- oder Tiefersingen zeigen. Für den Vergleich wurde die App unverändert gelassen.

## Messung mit echtem Gesang

Die 40 Ausschnitte aus [vocadito v3, Bittner et al.](https://zenodo.org/records/5578807) (CC BY 4.0) enthalten einstimmigen Gesang in sieben Sprachen. Die Messung verwendet die annotierte Grundfrequenz. Pro Aufnahme beginnt der Test mit leerem Zustand. FFmpeg dekodiert auf 48 kHz mono. Wie im früheren Stimmraum-Test werden ab Sample 4096 alle 40 ms die Frequenzen mit dem zeitlich nächsten Referenzwert verglichen.

Die 20 geraden IDs dienen der Schwellenwahl. Die 20 ungeraden IDs enthalten 7.469 stimmhafte und 3.487 stimmlose Messzeitpunkte. Wegen mehrfach vertretener Personen wurde auch eine Teilmenge von 13 ungeraden Aufnahmen ohne Überschneidung der Sänger-IDs mit der Kalibrierung betrachtet. Das Projekt kannte diesen Datensatz bereits. Für die spätere Freigabe empfiehlt sich eine weitere, unabhängige Stichprobe.

| Verfahren auf ungeraden IDs | ±35 Cent | ±50 Cent | Aussetzer | Fehlalarme | Oktavfehler | Medianfehler |
|---|---:|---:|---:|---:|---:|---:|
| Stimmraum heute | 72,50 % | 75,24 % | 22,47 % | 5,62 % | 0,07 % | 7,68 Cent |
| Pitchy mit kurzem Fenster | 81,23 % | 85,04 % | 11,17 % | 5,19 % | 0,58 % | 8,39 Cent |
| Stimmraum ohne vorherige Bestätigung | 81,68 % | 85,66 % | 10,08 % | 8,29 % | 0,44 % | 8,44 Cent |
| Pitchy mit früher Freigabe bei Übereinstimmung | 76,42 % | 79,38 % | 18,10 % | 5,74 % | 0,16 % | 7,79 Cent |
| YIN, eigene JavaScript-Variante | 81,44 % | 85,79 % | 10,32 % | 5,51 % | 0,40 % | 8,20 Cent |
| CREPE Tiny, Einzelbilder | 55,99 % | 63,49 % | 26,17 % | 4,73 % | 0,08 % | 16,59 Cent |
| pYIN, nachträglich | 84,83 % | 87,55 % | 10,90 % | 5,13 % | 0,15 % | 7,03 Cent |

Treffer, Aussetzer und Oktavfehler (1.200 ±50 Cent) beziehen sich auf alle stimmhaften Zeitpunkte. Fehlalarme beziehen sich auf Zeitpunkte ohne annotierten Grundton, einschließlich stimmloser Konsonanten. Der Median berücksichtigt nur erkannte stimmhafte Zeitpunkte. Die Werte beschreiben einzelne Messpunkte. Sie sagen weder aus, wie gut jemand singt, noch wie oft eine ganze Silbe richtig bewertet wird.

## Was die Entscheidung beeinflusst

- YIN und kurzes Pitchy verbesserten die Trefferquote bei ±35 Cent auf jeder der 20 Prüfaufnahmen gegenüber dem bestehenden Tracker. YIN lag bei 12 von 20 vorn gegenüber kurzem Pitchy. Auf den 13 Aufnahmen mit getrennten Personen lag kurzes Pitchy mit 77,31 % knapp vor YIN mit 77,22 %. Der kleine Abstand ist keine belastbare Überlegenheit.
- Bei einem strengeren Fehlalarmziel von höchstens 3 % auf den Kalibrierdaten liefert Pitchy mit Schwelle 0,96 auf den Prüfaufnahmen 75,65 % Treffer und 2,70 % Fehlalarme. YIN erreicht mit 0,96 entsprechend 74,29 % und 2,70 %. Die Aussetzer steigen auf 19,39 % bzw. 21,09 %. Keines der getesteten Live-Verfahren erreicht gleichzeitig die angestrebten 85 % Treffer bei ±35 Cent, 90 % bei ±50 Cent, unter 10 % Aussetzer und unter 3 % Fehlalarme.
- Für die Live-Messung gilt das Ende des verfügbaren Puffers. Die zweite Auswertung ordnet dieselben Schätzungen nachträglich ihrer nominalen Fenstermitte zu. Mit 10,7 ms Rückversatz erreicht kurzes Pitchy 88,44 %, YIN mit 16 ms 89,14 %, Tiny mit 32,6 ms 75,50 %. Diese reine Änderung der Zeitstempel bringt keine frühere Rückmeldung. Für die nachträgliche Auswertung von Silben sollten Zeitmarken und Mikrofonlatenz gesondert geprüft werden.
- Im lokalen Chrome 159 auf macOS ARM64 brauchte der bisherige Tracker rund 0,088 ms pro Messpunkt, kurzes Pitchy 0,031 ms und YIN 0,014 ms. Die beiden Kontrollvarianten lagen bei ca. 0,082–0,083 ms. Median der mittleren Laufzeiten aus sechs Ausschnitten mit drei Durchläufen nach Aufwärmen. Keine Mikrofon-, Anzeige- oder Geräteverzögerung enthalten. Bei 40 ms Messabstand ist keines der drei Verfahren auf diesem Rechner durch die Rechenzeit begrenzt. Auf Smartphones noch ungeprüft.
- pYIN erreichte im Python-Durchlauf ca. 1,32 ms pro Messpunkt, Tiny ca. 4,51 ms (CPU, bis zu 16 Frames gleichzeitig). Das sind Durchsatzwerte ohne Modellstart und keine Browserlaufzeiten. Tiny benötigt in dieser Version rund 1,9 MiB Gewichte. Der zusätzliche Lauf mit CREPE Full (ca. 85 MiB) wurde wegen der Laufzeit beendet und geht in keine Wertung ein.

## Verfahren und Vergleichbarkeit

Für alle Kandidaten gelten der bisherige Pegel- und Übersteuerungsfilter der letzten 1.024 Samples und der Frequenzbereich 65–1.100 Hz. Bei einstellbaren Verfahren maximiert eine Rastersuche über 0,01 bis 0,99 die Treffer bei ±35 Cent unter höchstens 6 % Fehlalarmen auf geraden IDs, bei Gleichstand mit weniger Fehlalarmen. 6 % liegt nahe am vorhandenen Wert von 5,80 % und dient dem Vergleich. Das strengere Ziel wird separat ausgewiesen. Die Werte sind je nach Verfahren unterschiedlich definiert.

- [Pitchy 4.1.0](https://github.com/ianprime0509/pitchy) implementiert die McLeod-Methode. Im Original prüft Stimmraum 1.024 und 2.048 Samples und verlangt einen vorherigen Messwert innerhalb von 1,5 Halbtönen. Dadurch können Einsätze und echte Sprünge verschwinden. NoPrior lässt nur die letzte Bedingung weg. Beide sind fest konfiguriert. Die Variante Pitchy nutzt nur 1.024 Samples und Klarheit ab 0,92. Consensus erlaubt die frühere Freigabe, wenn beide Fenster innerhalb von 35 Cent übereinstimmen und mindestens 0,95 Klarheit haben.
- [YIN](https://librosa.org/doc/0.10.2/generated/librosa.yin.html) sucht eine Periode über eine normalisierte Differenzfunktion. Getestet wurde eine eigene kausale JavaScript-Fassung mit 512 Samples nach Mittelung und Reduktion auf 16 kHz, erstem Minimum unter 0,1, sonst bestem Minimum, parabolischer Interpolation und Zuverlässigkeit ab 0,91. Die einfache Abtastratenwandlung ist vor dem Smartphone-Einsatz gesondert zu prüfen.
- [pYIN in librosa](https://librosa.org/doc/0.10.2/generated/librosa.pyin.html) nutzt probabilistische Kandidaten und Viterbi über die ganze Aufnahme. 2.048 Samples um den Bewertungszeitpunkt, Stimmhaftigkeit laut Decoder und Wahrscheinlichkeit ab 0,49. Geeignet als nachträgliche Vergleichsmessung. Die getestete Form benötigt zukünftiges Audio.
- [CREPE](https://arxiv.org/abs/1802.06182) ist ein neuronaler Ansatz. Hier lief [torchcrepe Tiny](https://github.com/maxrmorrison/torchcrepe) mit kausaler FIR-Filterung, 1.024 Samples bei 16 kHz und lokal gewichtetem Mittel der neun Frequenzklassen um das Maximum. Aktivierung ab 0,81, kein Viterbi. Ergebnisse gelten für diese Konfiguration.

## Nächster Schritt

In Phase 3B.2 zuerst zwei getrennte Entscheidungen testen. Wann ist die gesungene Linie sichtbar? Wann ist die App sicher genug, einen Korrekturhinweis zu geben? Bei unsicheren Sprüngen den Hinweis kurz zurückhalten. Den Nutzen mit absichtlichen Tonwechseln und bekannten Zielnoten auf Silbenebene überprüfen, zusätzlich mit echten Mobilmikrofonen und Lautsprecherübersprechen. Dazu den [Praxistest](praxistest.md) verwenden.

## Lokal nachstellen

Voraussetzungen sind die installierten Projektabhängigkeiten, Node 22, FFmpeg und der entpackte Datensatz mit Audio, Annotations und vocadito_metadata.csv. Für die optionalen Python-Modelle wurde Python 3.9.6 verwendet. Die Skripte und [aggregierten Messergebnisse](../tests/pitch-comparison/results.json) liegen in tests/pitch-comparison. Das Projekt lädt beim Start keine Modelle.

```sh
D=/pfad/zum/vocadito-ordner
B=tests/pitch-comparison
OUT=$(mktemp -d)
python3 -m venv "$OUT/env"
"$OUT/env/bin/python" -m pip install -r "$B/requirements.txt"
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 NUMBA_CACHE_DIR="$OUT/cache" PYTHONDONTWRITEBYTECODE=1
"$OUT/env/bin/python" "$B/models.py" "$D" "$OUT" pyin
"$OUT/env/bin/python" "$B/models.py" "$D" "$OUT" tiny
node --experimental-strip-types --test "$B/smoke.test.mjs"
node --experimental-strip-types "$B/compare.mjs" "$D" "$OUT" pyin tiny
```

Ohne Python sind die JavaScript-Vergleiche mit demselben letzten Befehl ohne die beiden Modellnamen möglich. Für die Laufzeitmessung bei laufendem Vite-Entwicklungsserver und installiertem Chrome genügt `APP_URL=http://127.0.0.1:5173/ node tests/pitch-comparison/browser.mjs "$D"`.
