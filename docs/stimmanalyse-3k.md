# Phase 3K · Wie zuverlässig erkennt Stimmraum Gesang?

**Die erste Priorität für 3L sind Einsätze und schnelle Tonwechsel.** Bei ruhiger Tonhöhe trifft der Detektor die Referenz häufig sehr genau. Kurz nach dem Einsetzen der Stimme fehlen dagegen viele Werte. Ein einzelner fehlender oder abweichender Punkt an dieser Stelle ist ein schwacher Grund, jemanden höher oder tiefer singen zu lassen.

Für diese Bestandsaufnahme blieben Erkennung, Treffergrenzen und Trainingsablauf unverändert. Die Prozentwerte messen die App. Sie sind keine Bewertung der Sängerinnen und Sänger.

## Was wurde geprüft?

| Material | Spuren | Gesangs-IDs | Dauer | Referenz |
| --- | ---: | ---: | ---: | --- |
| [vocadito v3, Bittner et al.](https://zenodo.org/records/5578807) | 40 | 29 | 13 min 37 s | Soloausschnitte in sieben Sprachen, bekannte Vergleichsdaten aus Phase 3B |
| [MIR-1K, Hsu und Jang](https://zenodo.org/records/3532216) | 1.000 | 19 | 2 h 13 min 26 s | Überwiegend Amateure, Gesang auf dem rechten Kanal und manuell annotierte Tonhöhe in Halbtönen |
| [Dagstuhl ChoirSet 1.2.2, Rosenzweig et al.](https://zenodo.org/records/4608395) | 8 | 8 | 18 min 46 s | Je zwei Sopran-, Alt-, Tenor- und Bassspuren aus zwei Quartetten, jeweils „Locus Iste“, Take 04 |

Beim [Dagstuhl ChoirSet](https://mirdata.readthedocs.io/en/stable/_modules/mirdata/datasets/dagstuhl_choirset.html) hört die App das dynamische Mikrofon (DYN). Als Vergleich dient die manuell annotierte Grundfrequenz des gleichzeitig aufgenommenen Kehlkopfmikrofons (LRX). Die acht Spuren gehören zu zwei gemeinsamen Aufführungen. Die Gesamtdauer von rund 2 h 46 min zählt jede Einzelspur einmal. Die Mischung mit Begleitung zählt nicht zusätzlich.

### Erkennung im laufenden Betrieb

| Material | Mit / ohne Referenzton | ±35 Cent | Aussetzer | Oktavfehler | Fehlalarme |
| --- | ---: | ---: | ---: | ---: | ---: |
| vocadito | 13.486 / 6.879 | 78,98 % | 13,69 % | 0,24 % | 5,20 % |
| MIR-1K | 140.161 / 57.975 | 82,93 % | 11,53 % | 0,16 % | 2,74 % |
| Dagstuhl | 19.749 / 8.280 | 88,34 % | 8,65 % | 0,57 % | 9,46 % |

Ein Treffer liegt höchstens 35 Cent, also 0,35 Halbtöne, von der tatsächlich gesungenen Referenz entfernt. Treffer, Aussetzer und Abweichungen um eine Oktave (±50 Cent um 1.200 Cent) beziehen sich auf alle stimmhaften Messpunkte. Sonstige Abweichungen bilden den Rest. Ein Fehlalarm ist ein bestätigter Ton, wenn die Referenz der Zielstimme keinen Grundton enthält. Das kann auch bei hörbaren Konsonanten, Begleitung oder anderen Stimmen vorkommen. Graue Vorschaupunkte bleiben unbewertet.

Die mittlere Trefferquote mit gleichem Gewicht pro Gesangs-ID beträgt 76,86 % bei vocadito, 82,98 % bei MIR-1K und 88,42 % bei Dagstuhl. Bei MIR-1K reichen die Einzelwerte von 65,59 % bis 90,53 %. Aufnahmequalität, Repertoire und Stimme sind hier nicht unabhängig voneinander. Viele Ausschnitte derselben Person ersetzen keine größere Vielfalt an Stimmen.

## Wo gehen Messwerte verloren?

### Einsätze und Bewegung

Für die drei Einsatzspalten vergleichen wir jeweils dieselben Einsätze. Auf einen Messpunkt ohne Referenzton folgen mindestens drei mit Referenzton. Die Zeitangabe beginnt beim ersten dieser Messpunkte. Sie beschreibt keine gemessene Hardwarelatenz.

| Material | Einsätze | Erster Punkt | Nach 40 ms | Nach 80 ms | Stabile Punkte |
| --- | ---: | ---: | ---: | ---: | ---: |
| vocadito | 1.019 | 31,21 % | 79,29 % | 83,22 % | 94,94 % |
| MIR-1K | 8.816 | 23,30 % | 83,14 % | 89,44 % | 96,58 % |
| Dagstuhl | 593 | 34,74 % | 80,61 % | 89,04 % | 93,06 % |

Als stabil zählt ein stimmhafter Punkt, wenn die Referenztöne 40 ms davor und danach jeweils höchstens 35 Cent entfernt sind. Das ist eine eigene Teilmenge. Bei MIR-1K waren es 60.819 Punkte. An den 8.816 Einsätzen fehlte beim ersten Punkt zu 67,98 % eine bestätigte Tonhöhe. Der erste Wert allein sagt also wenig über die Fähigkeit aus, einen Ton zu treffen.

Bei mindestens einem Halbton Änderung in 40 ms erreichte MIR-1K aufwärts 33,34 % und abwärts 43,22 % (5.579 bzw. 6.309 Messpunkte). Das schließt Gleiten und instabile Ränder ein. Eine schnelle Änderung der Grundfrequenz ist kein Beweis für einen beabsichtigten Notenwechsel. Die App lässt beim Bewerten einer Liedsilbe bereits einen Teil des Einsatzes aus. Die Live-Werte dürfen daher nicht direkt als Fehlerquote der Rückmeldungen gelesen werden.

Für einen zweiten Vergleich haben wir die Referenz 16 ms früher abgelesen, ungefähr in der Mitte des YIN-Fensters. Damit steigen die Treffer auf 85,95 % bei vocadito, 83,63 % bei MIR-1K und 90,11 % bei Dagstuhl. Wegen des 20-ms-Rasters entspricht die Verschiebung bei MIR-1K dem vorigen Referenzwert. Der Unterschied variiert stark. Eine feste Zeitkorrektur für alle Geräte lässt sich daraus nicht ableiten.

### Tiefe und hohe Töne

| Referenzlage | vocadito | MIR-1K | Dagstuhl |
| --- | ---: | ---: | ---: |
| Unter C3 | 65,64 % | 69,89 % | 88,30 % |
| Unter C3, nur stabile Punkte | 93,76 % | 90,58 % | 95,26 % |
| Ab C3 bis unter C4 | 77,62 % | 80,91 % | 89,01 % |
| Ab C4 bis unter C5 | 87,22 % | 88,90 % | 88,06 % |
| Ab C5 | keine Daten | 89,91 % | 86,52 % |

Von 11.738 tiefen MIR-1K-Punkten waren 4.427 stabil. Besonders interessant für 3L sind deshalb tiefe Einsätze und bewegte Töne. Ab C5 gab es nur 347 Punkte bei MIR-1K und 1.224 bei Dagstuhl. Die Daten erlauben weder die Verallgemeinerung auf alle hohen Stimmen noch eine Aussage zur persönlichen Wohlfühllage. Die Stimmlage einer Passage ist kein Stimmfach.

### Begleitung und andere Stimmen

- Bei MIR-1K wurde der echte linke Begleitkanal mit einem Zehntel des Effektivwerts der Gesangsspur (−20 dB pro Clip) zum rechten Kanal addiert. Beide Fassungen liefen durch getrennte Detektoren. Die Treffer sanken von 82,93 auf 76,53 %, die Aussetzer stiegen von 11,53 auf 18,46 % und die Fehlalarme von 2,74 auf 3,34 %. Dieser kontrollierte Mix bildet weder das App-Klavier noch die Akustik eines Handylautsprechers direkt ab.
- In den Quartetten stimmten 534 der 783 Fehlalarme innerhalb von 35 Cent mit einer anderen gleichzeitig singenden Stimme überein. Das spricht für Übersprechen. Zufällige Übereinstimmungen sind möglich. Eine leise Stelle der Zielstimme muss im Mikrofon nicht leise sein.
- Würden alle Vorschaupunkte gewertet, stiegen die MIR-1K-Treffer auf 84,45 %, die Fehlalarme aber auf 4,33 %. Bei vocadito stiegen die Fehlalarme auf 8,10 %, bei Dagstuhl auf 13,42 %. Deshalb sollten die Vorschaupunkte vorerst nur der Orientierung dienen.

## Was bedeutet das für den Coach?

Wir teilen die echten Tonverläufe in gleich lange Abschnitte ab dem ersten Messpunkt. Für jede Länge beginnt eine eigene Folge. Pro Abschnitt mit Referenzton wählen wir den gerundeten mittleren Ton (oberer Median) sowie je einen Halbton darunter und darüber als drei Testziele. Diese Ziele simulieren Übungen. Der Detektor bekommt sie nie zu sehen. Für jedes Ziel läuft dieselbe Funktion `songResult` einmal mit der Referenzkurve und einmal mit den erkannten Tönen. Die Abschnitte sind keine manuell markierten Silben. Die drei Ziele sind statistisch voneinander abhängig.

| MIR-1K | Eindeutige Referenzurteile | Gleiches Urteil | Keine eindeutige Rückmeldung | Anderes eindeutiges Urteil |
| --- | ---: | ---: | ---: | ---: |
| 300 ms | 49.517 | 78,63 % | 17,09 % | 4,28 % |
| 600 ms | 22.401 | 76,33 % | 22,58 % | 1,09 % |
| 1.000 ms | 11.532 | 70,04 % | 29,50 % | 0,46 % |

Eindeutig bedeutet „Getroffen“, „Zu hoch“ oder „Zu tief“. Die anderen Antworten sind „Unklar“, „Kurz“ und „Schwankend“. Bei 600 ms gab die App außerdem in 1.758 von 12.729 Fällen ein eindeutiges Urteil, obwohl das Urteil mit Referenzdaten offen blieb. Solche Fälle sollte der Coach gesondert prüfen, bevor er eine Schwäche speichert. Längere Abschnitte enthalten häufiger mehrere Töne und Pausen. Die Tabelle bestimmt keine optimale Übungsdauer und prüft nicht, ob die Bewertungsregel pädagogisch richtig ist.

**Startton.** Bei 2,7 Sekunden langen Ausschnitten verwenden wir direkt `estimate`. Mit Referenzdaten fand diese Funktion in 217 Abschnitten einen stabilen Ton. Mit den Messwerten bestätigte sie 170 davon innerhalb von 35 Cent und ließ 47 offen. Bei 26 weiteren Abschnitten lieferte sie einen Ton, wo die Referenzauswertung keinen stabilen Ton fand. Es handelt sich um Liedausschnitte. Für den Einstieg mit absichtlich gehaltenem „Mmm“ brauchen wir zusätzlich eigene Vergleichsaufnahmen. Vorlesen, Gehörtest, Komfortangaben und Stimmfachzuordnung werden mit diesen Daten nicht validiert.

## Nächste Schritte für Phase 3L

1. **Einsatz und Wechsel getrennt bewerten.** Bei einem instabilen Übergang zunächst die Richtung anzeigen und erst aus ausreichend zusammenhängenden Messungen eine Korrektur ableiten. Vor allem bei 300-ms-Fenstern die Zahl falscher eindeutiger Urteile und die Zahl offener Bewertungen gemeinsam prüfen.
2. **Tiefe Töne gezielt untersuchen.** Bei tiefen unsicheren Schätzungen ein längeres Vergleichsfenster testen. Dabei auf zusätzliche Verzögerung, Fehlalarme und echte Oktavsprünge achten. Keine Schätzung zum Zielton hin verschieben.
3. **Begleitung prüfen.** Die gleiche Gesangsaufnahme mit und ohne Stimmraum-Klavier über Lautsprecher und Kopfhörer vergleichen. Im Zweifel zuerst vorspielen und danach ohne Begleitung nachsingen lassen.
4. **Unabhängig prüfen.** Vor dem Abstimmen der Parameter ganze Gesangs-IDs für die spätere Prüfung reservieren. Alle drei Bestände wurden hier bereits ausgewertet. Für eine unabhängige Bestätigung bleiben neue Aufnahmen wichtig. Bei der Auswahl auch mehr hohe Stimmen, leise Einsätze und gehaltenes Summen berücksichtigen.

## Lokal nachstellen

Node.js 22, FFmpeg und die separat entpackten Datensätze genügen. Beim lokalen Lauf kamen Node.js 22.21.1 und FFmpeg 7.1.1 zum Einsatz. Die MIR-1K-Dateien stammen aus dem [Archivspiegel bei Hugging Face](https://huggingface.co/datasets/AnhP/Mir-1k-use-DJCM-training/tree/main). Aus Dagstuhl werden nur die acht passenden CSV-Dateien aus `annotations_csv_F0_manual` und die gleichnamigen DYN-WAVs aus `audio_wav_22050_mono` benötigt. Die Programme laden nichts hoch oder herunter.

```sh
node --experimental-strip-types tests/pitch-comparison/corpora.mjs vocadito /pfad/zu/vocadito
node --experimental-strip-types tests/pitch-comparison/corpora.mjs mir1k /pfad/zu/MIR-1K
node --experimental-strip-types tests/pitch-comparison/corpora.mjs dagstuhl /pfad/zu/DagstuhlChoirSet_V1.2.2
npm test
npm run build
```

Der [lokale Testlauf](../tests/pitch-comparison/corpora.mjs) nutzt den Gesangsmodus von `createAnalyzer` mit Standardeinstellung, 48 kHz, 2.048 Samples und 40 ms Schrittweite. Er beginnt bei 80 ms mit einem vollständigen Audiopuffer. MIR-1K beginnt mit einer Annotation bei 20 ms, danach alle 20 ms. Für die anderen beiden Bestände gelten die CSV-Zeitstempel. Die [Auswertung](../tests/pitch-comparison/validation.mjs) greift jeweils auf den nächsten Referenzpunkt innerhalb einer halben Rasterweite zu. Identische doppelte CSV-Zeilen werden entfernt. Lücken bleiben offen. Die Zeitpunkte unterscheiden sich leicht von den früheren vocadito-Tests mit Start bei 4.096 Samples.

Die Rohzählungen für [vocadito](../tests/pitch-comparison/vocadito.json), [MIR-1K](../tests/pitch-comparison/mir1k.json) und [Dagstuhl](../tests/pitch-comparison/dagstuhl.json) enthalten keine Audios oder Liedtexte. Die regulären Tests prüfen die Auswertungslogik und die Konsistenz dieser Ergebnisse ohne lokale Audiodaten. Die drei Befehle oben erzeugen die Messwerte neu auf der Standardausgabe. Zusätzlich liefen die Chrome-Tests `voices-browser.mjs` und `mic-browser.mjs` mit virtuellem Mikrofon und vocadito-Ausschnitten. Ein echtes Handy- oder Laptopmikrofon wurde hier nicht gemessen.
