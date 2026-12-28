# Stimmanalyse und Ersteinstufung

Die Einstufung verbindet freie Stimmproben, Nachsingen und Gehöraufgaben. Die Messregeln sind produktspezifische Richtwerte. [Stimmbereich und Lernpfad](stimmbereich.md) beschreiben die weitere Übungsauswahl.

## Sprechen und Gleiten

Beim Vorlesen bleibst du zuerst 1,5 Sekunden still. Ab **Jetzt vorlesen** sprichst du in normaler Lautstärke. Die App startet nach drei zusammenpassenden Tonhöhenwerten im Abstand von je 10 ms. Im Verlauf zeigt Violett den Mikrofonpegel. Die blaue Linie zeigt nur die für die Sprechhöhe verwendeten Abschnitte. Bei stimmlosen Konsonanten und Pausen sind Lücken normal.

Die App zählt zusammenhängende Abschnitte ab 30 ms. **Genug Sprechzeit** bedeutet, dass mindestens 1,5 Sekunden auswertbare Tonhöhe vorliegen. In mindestens drei verschiedenen Sekunden müssen jeweils 120 ms oder mehr erkennbar sein. Fehlt nach acht Sekunden noch Sprechzeit oder ist sie zu wenig verteilt, bekommst du einmalig vier Sekunden für einen Zusatzsatz. Bei zu wenigen Messwerten, Übersteuerung oder zu viel Hintergrundgeräusch kannst du erneut vorlesen oder ohne Sprechwert zum Gleiten wechseln.

Für die Pegelanpassung beim Lesen zählen die stimmhaften Stellen. **Sprechhöhe klar erfasst** erscheint ab 2,5 Sekunden auswertbarer Stimme in mindestens vier Zeitabschnitten von je einer Sekunde und einer erkennbaren Tonhöhenvariation. Sonst bleibt ein verwertbares Ergebnis eine **erste Orientierung**. Das beschreibt die Messgrundlage. Wie gut du singst, spielt dabei keine Rolle. Im lokalen Profil landen nur zusammengefasste Messwerte. Die App speichert beim Vorlesen weder Audio noch den Verlauf.

Lies wie im Gespräch vor. Gleite danach auf „Uuu“ locker 2,5 Sekunden nach oben und 2,5 Sekunden zurück. Die Anzeige gibt den Wechsel vor. Die App prüft beide Richtungen im selben Bogen und gibt Hinweise, wenn eine Richtung fehlt. Die Zeit läuft ab dem ersten erkannten Stimmabschnitt. Beide Schritte sind freiwillig. Die App zeigt den mittleren Bereich der erfassten Tonhöhen (10. bis 90. Perzentil) und beim Sprechen den Median. Sie misst keinen maximalen Stimmumfang. Sprechhöhe und Gleiten entscheiden weder über die Tonart noch über die Stimmlage.

## Startton finden

**Ziel** ist ein einzelner Startton, den die Person ohne Vorgabe wiederholt findet und nach dem Anhören als angenehm bestätigt. Wer lieber direkt übt, kann den Einstieg überspringen oder später wiederholen. Der bisherige Zielton bleibt bis zur Bestätigung erhalten.

Der Einstieg enthält drei Übungen mit fünf regulären Durchgängen und bei Bedarf einem Zusatzversuch.

1. Dreimal frei summen oder alternativ „Maaa“ singen. Die blaue Linie zeigt ab dem ersten erkannten Ton drei Sekunden lang die freie Tonhöhe. Nach jedem Versuch stoppt das Mikrofon.
2. Das eigene Wohlgefühl bewerten. Nur angenehme Versuche zählen. Bei unklarer Auswahl gibt es einen vierten Versuch und eine manuelle Wahl.
3. Den Vorschlag anhören und bei „Mmm–Aaa“ sowie „Mama“ oder „Mimi“ ausprobieren. Die Markierung wechselt nach 1,5 Sekunden. Diese Schritte sind optional. Die violetten Balken zeigen das Ziel. Die gesungene Linie wird im Zielband grün. Pro Abschnitt werden die mittleren 900 ms gegen den vorgegebenen Ton geprüft. Bei weniger als 500 ms verwertbarem Signal bleibt die Bewertung offen. Ab 60 % der Messwerte im Band gilt der Abschnitt als getroffen. Zusätzlich vergleicht die App die mittleren Tonhöhen beider Abschnitte. Wortgrenzen und Aussprache werden nicht erkannt.
4. Bei Bedarf die Höhe ändern und mit **Mit diesem Ton üben** bestätigen oder direkt zur Bereichsanalyse wechseln. Die freie Tonwahl ergibt einen Startwert für die Übung. Stimmumfang und Stimmfach bleiben offen.

### Vorschlag berechnen

Die folgenden Zahlen sind Startwerte für Tests. Sie sind keine Normwerte für Stimmen.

1. Ab dem ersten verlässlich erkannten Ton drei Sekunden mit Zeitstempeln erfassen. Bei fünf Sekunden ohne Ton Hilfe anbieten. Mikrofonunterbrechung oder Tabwechsel verwirft den laufenden Versuch.
2. Die ersten und letzten 300 ms auslassen. Im verbleibenden Fenster mindestens 1,5 Sekunden gültige Tonhöhe verlangen. Nur Zeit zwischen zwei gültigen Werten mit höchstens 100 ms Abstand zählen. Fehlende Werte nie als Fehler oder Tonhöhe null behandeln.
3. Pro Versuch den Median der kontinuierlichen MIDI-Werte aus dem vorhandenen Tracker bestimmen. Wenn die mittleren 50 Prozent der Messwerte mehr als einen Halbton überspannen, eine Wiederholung anbieten. Keine Aussage über die Ursache treffen.
4. Mindestens zwei angenehme Versuche verlangen, deren Mediane höchstens einen Halbton auseinanderliegen. Liegen alle drei innerhalb dieser Spanne, alle nutzen. Sonst das eindeutig engste passende Paar wählen. Bei Gleichstand unterschiedlicher Paare oder fehlender Übereinstimmung einmal wiederholen, dann manuelle Auswahl anbieten. Oktavsprünge nie automatisch umrechnen.
5. Den Median der ausgewählten Versuchswerte erst jetzt auf den nächsten Halbton runden. Bei genau halbem Abstand beide Nachbartöne zur Wahl anbieten. Außerhalb der aktuellen Auswahl C2 bis C6 keinen Grenzton als persönlichen Treffer ausgeben.
6. Den Vorschlag vorspielen und das Wohlgefühl erneut abfragen. Wenn jemand wiederholt auf einem anderen Ton landet, diesen als zweite hörbare Option anbieten. Ein verfehlter Referenzton allein ändert den Vorschlag nicht.

Beispiel mit drei als angenehm markierten Versuchen bei 194, 198 und 220 Hz. Die ersten beiden liegen dicht beieinander. Ihre Mitte auf der musikalischen Skala liegt bei rund 196 Hz. Die App schlägt G3 vor. Der dritte Versuch wird für diese Auswahl ausgelassen.

### Was Wörter zusätzlich zeigen können

Die App kennt die vorgesehenen Zeitfenster, erkennt aber weder Wörter noch exakte Lautgrenzen. Nur die mittleren Abschnitte der angezeigten Phasen vergleichen. Bei unklarer zeitlicher Zuordnung keine Aussage über den Lautwechsel treffen.

| Aufgabe | Beobachtung | Mögliche nächste Übung |
|---|---|---|
| Mmm–aaa | Unterscheidet sich die mittlere Tonhöhe vor und nach dem Öffnen? | Ton erst summen, dann auf „Ah“ weiterführen. |
| Ma–ma | Wie nah liegen die beiden Silben am Ziel und aneinander? | Zwei gleich hohe Silben mit einer kurzen Pause wiederholen. |
| Mama und Mimi | Bei welchem Wort liegen die Messwerte wiederholt näher am selben Ziel? | Mit dem leichter empfundenen Wort starten, dann abwechseln. |

Eine einzelne Durchführung dient dem Ausprobieren. Für einen Hinweis in späteren Übungen mindestens drei auswertbare Wiederholungen pro Aufgabe bei gleichem Ziel sammeln. Reihenfolge der Wörter variieren. Nur wiederkehrende Unterschiede beschreiben. Beispiel bei drei Abwärtsbewegungen über 50 Cent: „Bei allen drei Versuchen war der zweite Teil etwas tiefer. Probier noch einmal Mmm–aaa und stell dir dabei einen durchgehenden Ton vor.“ Bei fehlenden Messwerten keine Rückschlüsse auf Atmung, Aussprache, Gehör oder Stimmtechnik ziehen.

Die Ablaufsteuerung in `src/Guide.tsx` verwendet dieselbe Audioverarbeitung wie die Tonübung. `src/analysis.ts` prüft verwertbare Zeit, Streuung und Übereinstimmung der Versuche. Die Schwellen für den Startton sind experimentell. Liegen zwei gleichmäßige Nachsingversuche zum selben Ziel auf einem anderen gemeinsamen Ton, steht dieser als zweite Option zur Wahl. Die Rohmesswerte und Antworten aus der Starttonsuche werden verworfen.

## Gehör, Melodien und Testlied

Nach Startton und Stimmbereich folgen drei weitere Stationen. Mit einem gespeicherten Startton kannst du die erste Station überspringen.

- Beim Gehörtest vergleichst du sechs Tonpaare und vier Melodiepaare ohne Mikrofon. Erneutes Anhören ist möglich.
- Vier Tonfolgen prüfst du auf „Ma“ in deiner Lage. Nach drei Klicks singst du allein. Die Auswertung trennt das Treffen des Zieltons vom Abstand zwischen zwei stabilen Tönen. Eine über die ganze Folge verschobene Melodie kann also richtige Abstände haben.
- Das Testlied „Hell wird der Tag“ besteht aus vier Zeilen. Die letzte hörst du ohne Tonbalken und siehst deine Tonkurve erst danach. Die App bewertet die Tonhöhe in festen Zeitfenstern. Sie erkennt weder die Aussprache noch die Ursache einer Abweichung.

Bei weniger als drei bestätigten Tönen werden die Aufgaben auf den Rhythmus oder einen einzelnen Tonwechsel begrenzt, sofern ein Bereich gemessen wurde. Ohne ausreichende Messung bleibt die Lage vorläufig. Nach „Anstrengend“ in dieser Runde folgt nur noch der Hörtest.

Die Auswertung in `src/assessment.ts` lässt unklare Signale und ausgelassene Aufgaben offen. Empfehlungen erfordern mindestens drei verwertbare Beobachtungen, Fehler in mindestens zwei Aufgaben und eine Trefferquote unter 75 %. Ab 80 % mit mindestens drei Beobachtungen wird eine Stärke angezeigt. Diese Schwellen sind Übungshilfen. Die letzte Zeile ist eine einzelne Beobachtung. **Jetzt üben** verändert die Wertung nicht. **Im Stimmprofil speichern** übernimmt Startton, Bereichsmessungen und die letzte Auswertung lokal. Tonkurven und Audio der Einstufung werden nicht dauerhaft gespeichert.

## Tonarten und vorläufige Einordnung

1. **Tonarten vergleichen.** Bei mindestens fünf zusammenhängenden leichten Tönen kannst du im Stimmprofil oder zum Abschluss der Einstufung dieselbe kurze Übefassung von „Hell wird der Tag“ in drei Tonarten singen. Das Instrument spielt vor, dann folgen drei Klicks. Sing die Folge auf „La“, atme einen Schlag lang und sing mit Text. Bei fünf oder sechs Tönen hat die Übefassung kleinere Schritte. Ab sieben Tönen bleiben die ursprünglichen Tonabstände erhalten. Jede Runde dauert rund 30 Sekunden. Bewerte nur, wie es sich anfühlt. Bei „Anstrengend“ endet der Vergleich.
2. **Deine Wohlfühllage.** Drei von vier stabil gemessenen Tönen müssen in jeder Hälfte weniger als 0,9 Halbtöne vom jeweiligen Ziel abweichen. Das prüft, ob die Lage tatsächlich gesungen wurde. Für die strengere Trefferwertung gelten weiterhin ±35 Cent. Bei mindestens zwei erkennbaren Lagen und einer leichten Lage kann der Coach eine Empfehlung geben. Mehrere leichte Lagen eines Tages werden gemittelt. Jeder Vergleichstag zählt gleich. Der Coach wählt die dem Mittel nächste zuletzt leichte Lage. Er berücksichtigt nur weiterhin passende Durchgänge mit ähnlichem Startton. Eine Liedlage gilt als bestätigt, wenn dieselbe Mitte bei den letzten beiden auswertbaren Vergleichen an verschiedenen Tagen leicht war. Das beschreibt die Wiederholbarkeit der Übungslage. Wenn die beiden letzten auswertbaren Tage keine gemeinsame leichte Tonart haben, bleibt die Stimmlagenbezeichnung offen. Bei gleichem Abstand zur bevorzugten Mitte haben wiederholt leichte Töne Vorrang.
3. **Vorläufige Tendenz.** Ab zwei leichten, auswertbaren Durchgängen und mindestens fünf zusammenhängenden leichten Tönen, darunter Töne oberhalb und unterhalb des Starttons, vergleicht die App den Bereich mit den in `src/rangeAnalysis.ts` hinterlegten Repertoirebereichen. Es kommen nur Bereiche infrage, die alle aktuellen Übungstöne abdecken. Ihr Mittelpunkt darf höchstens drei Halbtöne von der empfohlenen Mitte entfernt sein. Bei höchstens einem Halbton Abstand zum besten Ergebnis können mehrere Bezeichnungen erscheinen. Die Regeln sind eine grobe Orientierung zur Stimmlage. Sie sind kein validiertes Verfahren zur Stimmfachbestimmung. Klangfarbe, Registerwechsel und Ausdauer in längeren Liedern werden hier nicht ausgewertet.

Bei einem unklaren neuen Vergleich kann eine früher leichte Lage als Anhaltspunkt bleiben. Die App kennzeichnet sie dann als früheren Wert und lässt die Stimmlage offen. Die Auswahl der Übungstöne richtet sich nach den gemessenen Tönen und dem persönlichen Wohlbefinden.

**Stimmprofil → Drei Tonarten vergleichen** wiederholt nur den Liedvergleich. Speichern übernimmt höchstens 14 Vergleichstage, ein neuer Vergleich am gleichen Tag ersetzt den bisherigen. Die App speichert im Browser zusammengefasste Messwerte und Bewertungen. Sie speichert für diese Einstufung keine Tonkurven, Sprachaufnahmen oder Liedaufnahmen.

## Fachlicher Bezug

Das [ASHA-Expertenprotokoll zur Stimmmessung](https://pubs.asha.org/doi/full/10.1044/2018_AJSLP-17-0009) beschreibt unter anderem wiederholte gehaltene Vokale und die Ergänzung akustischer Messungen durch Selbstauskünfte. Die Auswahl der Wörter, die Entscheidungsregeln und die Zeitfenster hier sind eigene Produktvorschläge für Stimmraum. Die Starttonsuche allein bestimmt weder Stimmfach noch Stimmumfang.
