# Mein erster Ton

Konzept für den geführten Einstieg · Entwurf zur Erprobung

**Ziel** ist ein einzelner Startton, den die Person ohne Vorgabe wiederholt findet und nach dem Anhören als angenehm bestätigt. Wer lieber direkt übt, kann den Einstieg überspringen oder später wiederholen. Der bisherige Zielton bleibt bis zur Bestätigung erhalten.

## Ablauf für die erste Minute

| Schritt | Text in der App | Verhalten |
|---|---|---|
| Ankommen | „Wir suchen einen Ton, der sich für dich leicht anfühlt. Hier gibt es kein Richtig oder Falsch.“ | „Mikrofon starten“ und „Direkt üben“. Audio bleibt lokal. Bei verweigertem Zugriff Hilfe und manuelle Tonwahl anbieten. |
| Frei summen | „Summe ein entspanntes Mmm, so als würdest du etwas Leckeres probieren. Bleib kurz auf einem Ton.“ | Drei Versuche von je etwa drei Sekunden mit Pausen. Ein ruhiger Kreis zeigt, wann die App einen Ton erkennt. Kein Referenzton, Notenname oder Trefferfeedback. |
| Wohlgefühl abfragen | „Wie hat sich das angefühlt?“ | Nach jedem Versuch „Angenehm“, „Anstrengend“ oder „Unsicher“. Nur angenehme Versuche für den Vorschlag verwenden. Bei Anstrengung pausieren oder beenden. |
| Vorschlag ausprobieren | „Hör dir deinen Startton an. Summe ihn nach und öffne dann den Mund zu einem langen Mmm–aaa.“ | Erst auf „Anhören“ vorspielen. Während der Wiedergabe und der Nachlaufzeit keine Messung. Den Wechsel mit einem visuellen Signal anleiten. |
| Mit einem Wort testen | „Sing jetzt Maaama auf derselben Höhe. Lass beide Silben gleich hoch klingen.“ | Optional. Zwei Silben nacheinander hervorheben. Zum Vergleich bei Bedarf „Miii–mi“ anbieten. Ein Wort genügt für den Einstieg. |
| Auswählen | „Wie fühlt sich dieser Ton beim Singen an?“ | „Passt“, „Lieber tiefer“, „Lieber höher“, „Noch einmal“. Änderungen in Halbtonschritten vorspielen und erneut ausprobieren. Erst „Mit diesem Ton üben“ übernimmt die Auswahl ins Training. |

Wenn Summen schwerfällt, vor dem ersten verwertbaren Versuch auf ein langes „Maaa“ wechseln. Für den Vorschlag dieselbe Aufgabe wiederholen. Beim Wechsel die Serie neu beginnen. Keine Tonvorgabe vor der freien Serie.

## Vorschlag berechnen

Die folgenden Zahlen sind Startwerte für Tests. Sie sind keine Normwerte für Stimmen.

1. Ab dem ersten verlässlich erkannten Ton drei Sekunden mit Zeitstempeln erfassen. Bei fünf Sekunden ohne Ton Hilfe anbieten. Mikrofonunterbrechung oder Tabwechsel verwirft den laufenden Versuch.
2. Die ersten und letzten 300 ms auslassen. Im verbleibenden Fenster mindestens 1,5 Sekunden gültige Tonhöhe verlangen. Nur Zeit zwischen zwei gültigen Werten mit höchstens 100 ms Abstand zählen. Fehlende Werte nie als Fehler oder Tonhöhe null behandeln.
3. Pro Versuch den Median der kontinuierlichen MIDI-Werte aus dem vorhandenen Tracker bestimmen. Wenn die mittleren 50 Prozent der Messwerte mehr als einen Halbton überspannen, eine Wiederholung anbieten. Keine Aussage über die Ursache treffen.
4. Mindestens zwei angenehme Versuche verlangen, deren Mediane höchstens einen Halbton auseinanderliegen. Liegen alle drei innerhalb dieser Spanne, alle nutzen. Sonst das eindeutig engste passende Paar wählen. Bei Gleichstand unterschiedlicher Paare oder fehlender Übereinstimmung einmal wiederholen, dann manuelle Auswahl anbieten. Oktavsprünge nie automatisch umrechnen.
5. Den Median der ausgewählten Versuchswerte erst jetzt auf den nächsten Halbton runden. Bei genau halbem Abstand beide Nachbartöne zur Wahl anbieten. Außerhalb der aktuellen Auswahl C2 bis C6 keinen Grenzton als persönlichen Treffer ausgeben.
6. Den Vorschlag vorspielen und das Wohlgefühl erneut abfragen. Wenn jemand wiederholt auf einem anderen Ton landet, diesen als zweite hörbare Option anbieten. Ein verfehlter Referenzton allein ändert den Vorschlag nicht.

Beispiel mit drei als angenehm markierten Versuchen bei 194, 198 und 220 Hz. Die ersten beiden liegen dicht beieinander. Ihre Mitte auf der musikalischen Skala liegt bei rund 196 Hz. Die App schlägt G3 vor. Der dritte Versuch wird für diese Auswahl ausgelassen.

## Was Wörter zusätzlich zeigen können

Die App kennt die vorgesehenen Zeitfenster, erkennt aber weder Wörter noch exakte Lautgrenzen. Nur die mittleren Abschnitte der angezeigten Phasen vergleichen. Bei unklarer zeitlicher Zuordnung keine Aussage über den Lautwechsel treffen.

| Aufgabe | Beobachtung | Mögliche nächste Übung |
|---|---|---|
| Mmm–aaa | Unterscheidet sich die mittlere Tonhöhe vor und nach dem Öffnen? | Ton erst summen, dann auf „Ah“ weiterführen. |
| Ma–ma | Wie nah liegen die beiden Silben am Ziel und aneinander? | Zwei gleich hohe Silben mit einer kurzen Pause wiederholen. |
| Mama und Mimi | Bei welchem Wort liegen die Messwerte wiederholt näher am selben Ziel? | Mit dem leichter empfundenen Wort starten, dann abwechseln. |

Eine einzelne Durchführung dient dem Ausprobieren. Für einen Hinweis in späteren Übungen mindestens drei auswertbare Wiederholungen pro Aufgabe bei gleichem Ziel sammeln. Reihenfolge der Wörter variieren. Nur wiederkehrende Unterschiede beschreiben. Beispiel bei drei Abwärtsbewegungen über 50 Cent: „Bei allen drei Versuchen war der zweite Teil etwas tiefer. Probier noch einmal Mmm–aaa und stell dir dabei einen durchgehenden Ton vor.“ Bei fehlenden Messwerten keine Rückschlüsse auf Atmung, Aussprache, Gehör oder Stimmtechnik ziehen.

## Umsetzung und Prüffälle

- Eine eigene Ablaufsteuerung nutzt Studio für Wiedergabe und Messung. Eine reine Auswertungsfunktion erhält zeitgestempelte Tonhöhen und Selbstauskünfte. Die vorhandene Trefferanzeige wird erst im regulären Training aktiv.
- Für die erste Version nur den bestätigten Ton über den vorhandenen lokalen Schlüssel `target` speichern. Rohdaten, Wortvergleiche und Antworten nach Abschluss oder Abbruch verwerfen. Ein Profilverlauf braucht später ein separates Datenmodell.
- Automatisiert prüfen: Ein Ausreißer ändert das passende Paar nicht. Unangenehme Versuche zählen nicht. Stille, weit auseinanderliegende Töne, Wiedergabe und Abbruch erzeugen keinen gespeicherten Vorschlag. Bei manueller Änderung zählt die letzte Bestätigung.
- Mit Menschen prüfen: Verstehen sie die Aufgabe ohne Notenkenntnisse? Ist der vorgeschlagene Ton beim Öffnen und bei beiden Silben angenehm? Wie oft ändern sie ihn? Auf Smartphone und Desktop auch Raumgeräusche, Lautsprecher und verzögertes Einsetzen testen.

## Fachlicher Bezug

Das [ASHA-Expertenprotokoll zur Stimmmessung](https://pubs.asha.org/doi/full/10.1044/2018_AJSLP-17-0009) beschreibt unter anderem wiederholte gehaltene Vokale und die Ergänzung akustischer Messungen durch Selbstauskünfte. Die Auswahl der Wörter, die Entscheidungsregeln und die Zeitfenster hier sind eigene Produktvorschläge für Stimmraum. Der Einstieg bestimmt weder Stimmfach noch Stimmumfang.
