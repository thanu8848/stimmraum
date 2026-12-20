# Phase 2B – Wo singe ich bequem?

Konzeptentwurf für Stimmraum. Die App soll nach einer kurzen Runde passende Übungstöne anbieten und das Ergebnis über weitere Tage verfeinern. Alle Zeitangaben, Tonabstände und Schwellenwerte sind Vorschläge für den Praxistest.

## Drei getrennte Aussagen

- **Heute erreicht** bedeutet, dass eine Tonhöhe für kurze Zeit verlässlich hörbar war. Die tiefste und höchste Beobachtung begrenzen die bisher gemessene Spannweite. Dazwischen können ungeprüfte Töne liegen.
- **Heute angenehm** bedeutet, dass der Ton länger gehalten wurde und die Person ihn als leicht bewertet hat. Für den Komfortbereich zählen nur direkt benachbarte angenehme Halbtöne rund um den Startton.
- **Wiederholt angenehm** bedeutet, dass derselbe Ton an mindestens zwei verschiedenen Tagen leicht gelang. Eine spätere Meldung von Anstrengung nimmt ihn vorläufig aus den Empfehlungen. Zwei erneute angenehme Tage können ihn wieder bestätigen.

Zielgenauigkeit wird separat erfasst. Ein leicht gesungenes A3 bei vorgegebenem H3 ist ein Hinweis auf A3. H3 bleibt offen. Der Ton gilt weder als unerreichbar noch als unangenehm. Keine Zuordnung zu einem Stimmfach.

## Ablauf für die erste Runde

1. **Startton prüfen.** „Ist deine Stimme heute bereit? Wenn sie müde oder heiser ist, mach lieber eine Pause.“ Danach den persönlichen Startton vorspielen. „Sing ein weiches Maaa. Könntest du diesen Ton mehrmals bequem singen?“ Optionen „Ja, leicht“, „Nur kurz“, „Unsicher“ und „Anstrengend“. Bei Bedarf neu summen oder einen anderen Ton wählen. Erst nach einem passenden, leichten Versuch beginnt die Reihe.
2. **Nach unten gehen.** Jeweils einen Halbton tiefer vorspielen. Kurze Pause nach der Wiedergabe. Die Person singt etwa zwei Sekunden auf demselben Laut. Ein Kreis zeigt die Dauer. Danach endet die Messung. Die Selbsteinschätzung erscheint vor dem Trefferfeedback. Jeder nächste Ton startet erst auf Wunsch.
3. **Zur Mitte zurückkehren.** Nach spätestens vier verschiedenen tieferen Tönen eine Pause anbieten. Den Startton erneut vorspielen und prüfen, ob er noch leicht fällt. Falls nicht, Teilstand zeigen und beenden.
4. **Nach oben gehen.** Wieder vom Startton aus in einzelnen Halbtonschritten vorgehen. Die gleichen Regeln gelten in beiden Richtungen. Die erste Runde umfasst höchstens zehn reguläre Versuche einschließlich der beiden Starttonprüfungen. Wiederholungen sind freiwillig.
5. **Ergebnis ansehen.** „Mit diesen Tönen kannst du heute üben.“ Eine kurze Folge aus bestätigten Nachbartönen anbieten. Ist nur der Startton bestätigt, bei der bekannten Einzeltonübung bleiben. Bei fehlender Bestätigung keine automatische Zielauswahl. Teilstände sind zulässig.

Bei einer weiteren Runde zunächst den aktuellen Startton und den zuletzt angenehmen Randton der gewünschten Richtung prüfen. Erst danach höchstens vier neue Nachbartöne anbieten. Die Verbindung zum Startton im heutigen Ergebnis nur anzeigen, wenn alle Zwischentöne heute geprüft sind. Bei einem unsicheren Randton wieder näher am Startton einsteigen. Eine längere Pause oder ein neuer Tag erlaubt eine neue Einschätzung. Die App fordert nie dazu auf, ein früheres Maximum zu übertreffen.

## Entscheidungen pro Versuch

| Beobachtung | Reaktion |
|---|---|
| Ziel getroffen, ausreichend gehalten und leicht | Ton als angenehm markieren und nächsten Nachbarton anbieten. |
| Verlässlich, aber nur kurz gehalten oder „Nur kurz“ gewählt | Als erreicht markieren. Diese Richtung abschließen. |
| Klarer anderer Ton, angenehm | Tatsächlichen Ton vormerken. Ziel noch einmal anhören oder Richtung beenden. Nach einer zweiten Abweichung bleibt das Ziel offen. |
| „Unsicher“ | Keine Komfortfreigabe. Einmal freiwillig wiederholen oder Richtung abschließen. |
| Stille, unstete Messung, verdächtiger Oktavsprung | Messung offenlassen. Bei Bedarf Kopfhörer und ruhigere Umgebung vorschlagen. Höchstens eine Wiederholung pro Ziel. |
| „Anstrengend“ | Keine weitere Steigerung. Sitzung beenden, den Ton nicht zum Üben empfehlen. |
| Schmerzen, Heiserkeit oder Ermüdung | Jederzeit über „Aufhören“ beenden. Keine weiteren Töne abfragen. |
| App-Grenze C2 oder C6, Zeitbudget oder Abbruch | Grund getrennt speichern. Keine persönliche Stimmgrenze behaupten. |

Abbruch und Belastungsmeldungen haben Vorrang vor allen Messwerten. Es gibt keinen gesonderten Extremtest. Auch später dienen nur bewusst bestätigte Übungsversuche zur Erweiterung des Profils. Die Hinweise zur Schonung orientieren sich an den [Empfehlungen des NIDCD](https://www.nidcd.nih.gov/health/taking-care-your-voice). Sie begründen keine bestimmten Messschwellen.

## Beispiel mit Startton G3

Abwärts gelingen F♯3, F3 und E3 leicht. D♯3 gelingt nur kurz. Aufwärts gelingen G♯3 und A3 leicht. Beim Ziel A♯3 erklingt zweimal A3. Damit bleibt A♯3 ungeklärt.

| Anzeige | Ergebnis |
|---|---|
| Heute angenehm | E3 bis A3, sechs benachbarte Töne |
| Heute erreicht | D♯3 bis A3, sieben beobachtete Töne |
| Noch offen | A♯3 und alle weiter außen liegenden Töne |
| Nächste Übung | G3 – G♯3 – G3, auf „Ma“ |

Darstellung als horizontale Reihe von Tonfeldern mit getrennten Symbolen für angenehm, nur erreicht und offen. Der Startton erhält eine eigene Markierung. Ton antippen zum Anhören. Keine Prozentzahl für einen vermeintlich vollständigen Stimmumfang. Die Anzahl der Töne und der Abstand in Halbtönen sind unterschiedliche Maße.

## Messung und Datenmodell

- Den in Phase 2A bestätigten Startton künftig separat als `startNote` ablegen. Bisher enthält `target` auch manuell verstellte Übungstöne. Bestandsnutzer bestätigen diesen Wert einmal oder summen neu. Eine Änderung am Übungston verschiebt das Profil nicht.
- Vorhandene Studio-Wiedergabe und Pitchy-Messung nutzen. Referenz und Nachlauf ausschließen. Nach dem ersten klaren Signal maximal 2,5 Sekunden erfassen. Ohne Signal nach fünf Sekunden Hilfe anbieten. An- und Ausklang von je 150 ms aus dem erkannten stimmhaften Abschnitt ausklammern.
- Einen zusammenhängenden Abschnitt mit mindestens 600 ms gültigem Signal und höchstens 100 ms Abstand zwischen Messpunkten verlangen. Der Median bestimmt die tatsächliche Tonhöhe. Bei mehr als einem Halbton Streuung zwischen dem ersten und dritten Quartil keine Zuordnung. Für „angenehm“ mindestens 1,2 Sekunden und eine positive Antwort verlangen. Einzelne Spitzen zählen nie als Randtöne.
- Für Zieltreffer zunächst die vorhandenen ±35 Cent verwenden. Bei klarer Abweichung nur dann eine andere Note zuordnen, wenn deren Mitte ebenfalls innerhalb dieser Toleranz liegt. Sonst offenlassen. Sprünge von ungefähr einer Oktave gegenüber dem Ziel gesondert überprüfen. Nie automatisch oktavieren. Grenzwerte der Erkennung sind technische Einschränkungen.
- Lokal pro Versuch Sitzungs-ID, lokales Datum, Richtung, Aufgabe, Ziel, gemessenen Median, gültige Dauer, Streuung, Selbsteinschätzung und Abschlussgrund speichern. Weder Audio noch Rohverlauf aufbewahren. Speicherung erst nach „Ergebnis übernehmen“. „Verwerfen“ erhält das bisherige Profil. Lokale Löschfunktion vorsehen.
- Aus den Versuchen Tagesansicht und wiederholte Beobachtungen berechnen. Lücken sichtbar halten. Für Übungen anfangs den heutigen Komfortbereich verwenden. Bei späterer Songauswahl wiederholt angenehme Töne bevorzugen. Einzelne Extremwerte geben keine Tonart vor.

## Abnahme vor Veröffentlichung

1. Automatisierte Tests für Starttonwechsel, beide Richtungen, Grenzwerte, Pausen, unklare Signale, nur kurz gehaltene Töne und unterbrochene Reihen.
2. Im Browser die Beispielrunde mit synthetischen Tönen reproduzieren. Auch falsche Oktave, verweigertes Mikrofon, Tabwechsel, Abbruch, Übernahme, erneutes Laden und Löschen prüfen.
3. Mit echten Stimmen und Mobilgeräten prüfen, ob kleine Schritte gut hörbar sind, das Tempo passt und die vorgeschlagenen Töne in kurzen Folgen weiterhin bequem bleiben. Wenn die Folge anstrengend ist, die Empfehlung einschränken.
