# Phase 3L · Tonerkennung bei Einsätzen und Tonwechseln

Die größte Verbesserung zeigt sich, wenn sich die Tonhöhe schnell ändert. Bei den 356 zurückgestellten MIR-1K-Ausschnitten stieg der Anteil korrekt erkannter Messpunkte aufwärts um 16,95 und abwärts um 12,75 Prozentpunkte. Selbst damit ist erst etwa die Hälfte dieser schnellen Bewegungen innerhalb von ±35 Cent. Aus einem einzigen Punkt beim Wechsel lässt sich keine verlässliche Gesangskorrektur ableiten.

## Was die App jetzt anders macht

- Die [Tonerkennung](../src/pitchTracker.ts) vergleicht beim Singen die jüngsten 8 ms mit zeitlich verschobenen Abschnitten. Das bisherige 16-ms-Vergleichsfenster bleibt beim Sprechen erhalten. Die Suche reicht weiter als eine volle Periode bei 65 Hz zurück. Ein kurzer Tiefpass dämpft hohe Signalanteile bei der Suche. Die abschließende Prüfung der jüngsten 4 ms verwendet das unveränderte Signal.
- Pitchy prüft weiterhin den längeren Puffer. Weichen die Schätzungen um mehr als neun Halbtöne voneinander ab, reicht jetzt eine Klarheit von 0,72 für einen Ausschluss aus der Wertung. Bis unter 0,88 bleibt in diesem Fall eine graue Vorschau möglich.
- Bei sinkendem Pegel prüft die App strenger, ob tatsächlich ein neuer Ton beginnt. Sie vergleicht beide Pufferhälften sowie das aktuelle Signal mit einem abklingenden Spitzenwert. Ein bereits bestätigter Ton kann bei etwas geringerer Zuverlässigkeit weiterlaufen, wenn der neue Wert weniger als einen Halbton entfernt ist und Pitchy ihn unabhängig stützt. Jeder bestätigte Punkt braucht aktuelle Audiodaten. Die Erkennung kennt den Zielton nicht.
- Die Messung erfolgt weiterhin alle 40 ms. Das Mikrofon, die Kalibrierung, die gesonderte Prüfung sehr leiser Stimmen, die Bestätigung großer Sprünge, die Tonziele und die Übungsbewertung bleiben unverändert.

## Vergleich mit zurückgestellten Stimmen

Vor den Variantenversuchen wurden die Daten nach Gesangs-ID getrennt. Die Prüfgruppe enthält bei MIR-1K die letzten sieben IDs in der Sortierreihenfolge der Dateinamen, bei vocadito S20 bis S29 und bei Dagstuhl das komplette Quartett B. Das ergibt 375 Spuren mit 21 IDs. Die übrigen 673 Spuren mit 35 IDs bildeten die Entwicklungsgruppe. Die Datensätze waren bereits aus [Phase 3K](stimmanalyse-3k.md) bekannt. Nach der Schlussprüfung wurden keine Parameter mehr angepasst.

| Prüfgruppe | Treffer 3K → 3L | Aussetzer 3K → 3L | Fehlalarme 3K → 3L |
| --- | ---: | ---: | ---: |
| MIR-1K, 356 Spuren | 81,29 → 83,87 % | 12,30 → 11,55 % | 3,14 → 2,60 % |
| vocadito, 15 Spuren | 78,11 → 81,26 % | 14,34 → 13,27 % | 6,31 → 6,01 % |
| Dagstuhl, 4 Spuren | 92,44 → 93,40 % | 5,34 → 5,30 % | 6,81 → 5,67 % |

Bei 19 der 21 IDs stieg die Zahl korrekter Messpunkte, bei einer blieb sie gleich und bei einer sank sie um einen Punkt. Die Größe des Effekts variiert. Bei vocadito stieg der Anteil von Oktavfehlern in der Prüfgruppe von 0,52 auf 0,58 %. Bei MIR-1K blieben stabile Stellen fast gleich (97,69 auf 97,56 %). Eine Garantie für jede Stimme wäre daraus nicht abzuleiten.

## Alle 1.048 Spuren im Vergleich

Die folgenden Zahlen schließen die Entwicklungsgruppe ein. Sie dienen dem direkten Vergleich mit den bisherigen Messungen. Ein Treffer bezieht sich auf den tatsächlich gesungenen Referenzton. Die Quoten beziehen Aussetzer ein. Fehlalarme werden separat an Punkten ohne Referenzton gemessen.

| Material | Treffer 3K → 3L | Aussetzer 3K → 3L | Fehlalarme 3K → 3L |
| --- | ---: | ---: | ---: |
| MIR-1K | 82,93 → 85,31 % | 11,53 → 10,74 % | 2,74 → 2,31 % |
| vocadito | 78,98 → 82,43 % | 13,69 → 12,20 % | 5,20 → 4,68 % |
| Dagstuhl | 88,34 → 89,19 % | 8,65 → 8,61 % | 9,46 → 8,62 % |
| MIR-1K mit Begleitung bei −20 dB | 76,53 → 78,52 % | 18,46 → 17,30 % | 3,34 → 3,14 % |

Die letzte Zeile verwendet dieselben Ausschnitte mit beigemischtem Begleitkanal. Das ist ein kontrollierter Störtest. Er prüft keine akustische Trennung zwischen Stimme und Lautsprecher.

| Situation | MIR-1K | vocadito | Dagstuhl |
| --- | ---: | ---: | ---: |
| Erster Punkt eines Einsatzes mit mindestens drei stimmhaften Punkten | 23,30 → 29,06 % | 31,21 → 40,14 % | 34,74 → 38,28 % |
| 80 ms später | 89,44 → 91,65 % | 83,22 → 85,28 % | 89,04 → 89,71 % |
| Aufwärts, mindestens ein Halbton in 40 ms | 33,34 → 50,19 % | 31,03 → 45,55 % | 42,86 → 55,30 % |
| Abwärts, mindestens ein Halbton in 40 ms | 43,22 → 55,25 % | 25,31 → 41,08 % | 26,15 → 39,62 % |
| Unter C3 | 69,89 → 75,64 % | 65,64 → 70,88 % | 88,30 → 89,81 % |
| Ab C5 | 89,91 → 90,20 % | keine Daten | 86,52 → 86,52 % |
| Stabile Tonhöhe | 96,58 → 96,84 % | 94,94 → 95,10 % | 93,06 → 92,99 % |

### Welche Hinweise ändern sich?

Der [Vergleich der Rückmeldungen](stimmanalyse-3k.md#was-bedeutet-das-für-den-coach) nutzt feste Zeitfenster und drei künstliche Zielvorgaben pro Stelle. Er vergleicht die Bewertung mit gemessener und mit annotierter Tonhöhe. Er sagt nichts darüber aus, ob jemand die Melodie des tatsächlichen Liedes richtig gesungen hat.

Bei 49.517 eindeutigen MIR-1K-Referenzurteilen für 300 ms sank die Zahl abweichender eindeutiger Urteile von 2.121 auf 1.918. Identische Urteile stiegen von 38.933 auf 39.648. Bei 600 ms und 1.000 ms stieg die Zahl abweichender eindeutiger Urteile leicht von 244 auf 247 bzw. von 53 auf 54. Die Erkennungsverbesserung wirkt sich also je nach Abschnitt unterschiedlich aus.

Beim Starttontest mit 217 geeigneten Liedausschnitten bestätigte die App 166 statt zuvor 170 Referenztöne. Die übrigen Fälle blieben offen. In beiden Läufen lag keiner der bestätigten Werte mehr als 35 Cent daneben. Die Zahl zusätzlicher Schätzungen bei unklarer Referenz blieb bei 26. Für gehaltenes Summen sind separate Aufnahmen sinnvoll.

Im zusätzlichen [Leisetest](../tests/quiet-input.mjs) mit gedämpften vocadito-Kopien und Kalibrierung stiegen die Treffer von 3.663 auf 3.832 von 4.783. Gleichzeitig stiegen die Fehlalarme von 57 auf 68 von 2.173. Hier sind Aufnahmen mit eingebautem Mikrofon und normalem Abstand besonders hilfreich.

## Nachstellen

Datenquellen, Lizenzhinweise und Verzeichnisaufbau stehen in [Phase 3K](stimmanalyse-3k.md#was-wurde-geprüft). Die [Zählungen für 3L](../tests/pitch-comparison/phase3l.json) enthalten die Vorher- und Nachherwerte der Prüfgruppe sowie die neuen Gesamtergebnisse. Die alten Gesamtwerte bleiben in den drei [3K-Dateien](stimmanalyse-3k.md#lokal-nachstellen) erhalten. Der Vergleich nutzt denselben 48-kHz-Puffer, dasselbe Zeitraster und dieselben Referenzen. Die Spuren werden einzeln mit zurückgesetztem Detektor verarbeitet.

```sh
node --experimental-strip-types tests/pitch-comparison/corpora.mjs mir1k /pfad/zu/MIR-1K check
node --experimental-strip-types tests/pitch-comparison/corpora.mjs vocadito /pfad/zu/vocadito check
node --experimental-strip-types tests/pitch-comparison/corpora.mjs dagstuhl /pfad/zu/DagstuhlChoirSet_V1.2.2 check
node --experimental-strip-types tests/quiet-input.mjs /pfad/zu/vocadito
npm test
npm run build
```

Ohne das letzte Argument `check` wird der gesamte jeweilige Bestand ausgewertet, mit `dev` die Entwicklungsgruppe. Die regulären Tests verwenden keine externen Aufnahmen. Sie prüfen unter anderem schnelle Tonbewegungen, tiefe Einsätze und leise Folgetöne bei 44,1, 48 und 96 kHz sowie die Konsistenz der gespeicherten Zählungen.

Im lokalen Chrome-Test liefen `voices`, `mic`, `onboarding`, `speech`, `input` und `transition` aus den jeweiligen Dateien unter `tests/*-browser.mjs`. Der virtuelle Mikrofoneingang verwendete für `voices` und Teile von `mic` echte vocadito-Ausschnitte. Die übrigen Abläufe liefen mit erzeugten Signalen. Ein praktischer Test am Handymikrofon und am Laptop steht noch aus.
