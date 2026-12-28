# Stimmbereich, Stimmprofil und Training

Nach der [Ersteinstufung](stimmanalyse.md) plant Stimmraum die nächste Stunde aus den bisherigen Messungen und der heutigen Rückmeldung.

## Drei getrennte Aussagen

- **Heute erreicht** bedeutet, dass eine Tonhöhe für kurze Zeit verlässlich hörbar war. Die tiefste und höchste Beobachtung begrenzen die bisher gemessene Spannweite. Dazwischen können ungeprüfte Töne liegen.
- **Heute angenehm** bedeutet, dass der Ton länger gehalten wurde und die Person ihn als leicht bewertet hat. Für den Komfortbereich zählen nur direkt benachbarte angenehme Halbtöne rund um den Startton.
- **Wiederholt angenehm** bedeutet, dass derselbe Ton an mindestens zwei verschiedenen Tagen leicht gelang. Eine spätere Meldung von Anstrengung nimmt ihn vorläufig aus den Empfehlungen. Zwei erneute angenehme Tage können ihn wieder bestätigen.

Zielgenauigkeit wird separat erfasst. Ein leicht gesungenes A3 bei vorgegebenem H3 ist ein Hinweis auf A3. H3 bleibt offen. Der Ton gilt weder als unerreichbar noch als unangenehm. Keine Zuordnung zu einem Stimmfach.

## Bereichsmessung

1. **Stimmbereich erkunden** beginnt beim Startton. Sing nach jedem Referenzton ein weiches „Maaa“ und schätze die Anstrengung ein. Nach bis zu vier tieferen Halbtönen geht es über die Mitte wieder aufwärts. In weiteren Runden am selben Tag kann man den bereits bestätigten Rand prüfen und bis zu vier neue Nachbartöne erkunden. An einem neuen Tag beginnt die Prüfung wieder bei den direkten Nachbarn.
2. **Nur kurz** beendet die jeweilige Richtung, **Anstrengend** die Runde. Über **Aufhören** kannst du ein Teilergebnis ansehen. Bei einem verfehlten Ziel bleibt dieses offen. Stattdessen zählt der tatsächlich gemessene Ton. Pro Ziel gibt es einen freiwilligen zweiten Versuch bei Unklarheit.
3. **Ergebnis übernehmen** speichert die gültigen Beobachtungen. **Verwerfen** lässt vorhandene Daten unverändert. Unter **Profil löschen** lassen sich Startton und Historie nach Bestätigung entfernen. Der separate Übungston bleibt erhalten.
4. Tippe auf die Tonfelder, um einzelne Töne zu hören. Unter **Heute üben** kannst du zur Einzeltonübung wechseln oder eine geführte Folge aus Startton, Nachbarton und Startton ausprobieren. Nach dem Stoppen des freien Trainings kannst du eine verwertbare Messung durch die Angabe des Wohlgefühls ins Profil übernehmen.

Die Schwellenwerte sind experimentell. `src/rangeAnalysis.ts` prüft den längsten zusammenhängenden Abschnitt nach Abzug von je 150 ms am Anfang und Ende. Mindestens 600 ms gelten als erreicht. Für Komfort sind mindestens 1.200 ms und „Leicht“ erforderlich. Größere Lücken, starke Streuung, unklare Notenzuordnungen und Abweichungen ab elf Halbtönen führen zu keiner Zuordnung. Der Test ermittelt kein physiologisches Maximum.

## Beispiel mit Startton G3

Abwärts gelingen F♯3, F3 und E3 leicht. D♯3 gelingt nur kurz. Aufwärts gelingen G♯3 und A3 leicht. Beim Ziel A♯3 erklingt zweimal A3. Damit bleibt A♯3 ungeklärt.

| Anzeige | Ergebnis |
|---|---|
| Heute angenehm | E3 bis A3, sechs benachbarte Töne |
| Heute erreicht | D♯3 bis A3, sieben beobachtete Töne |
| Noch offen | A♯3 und alle weiter außen liegenden Töne |
| Nächste Übung | G3 – G♯3 – G3, auf „Ma“ |

Darstellung als horizontale Reihe von Tonfeldern mit getrennten Symbolen für angenehm, nur erreicht und offen. Der Startton erhält eine eigene Markierung. Ton antippen zum Anhören. Keine Prozentzahl für einen vermeintlich vollständigen Stimmumfang. Die Anzahl der Töne und der Abstand in Halbtönen sind unterschiedliche Maße.

## Lokales Profil und Datenmodell

`src/RangeGuide.tsx` führt durch die Runde. `src/Profile.tsx` und `src/Scale.tsx` zeigen die Ergebnisse. Der lokale Schlüssel `stimmraum.profile.v1` enthält den Startton und bestätigte Messungen mit Datum, Übungsabschnitt, Sollton, gemessenem Ton, Median, Streuung, Dauer und Einschätzung. Keine Synchronisation zwischen Geräten. Beim Löschen der Websitedaten geht das Profil verloren.

Heute sind Tonhöhen kontinuierliche MIDI-Werte (69 entspricht 440 Hz). Ein Messpunkt enthält Zeit und optional Tonhöhe. Eine Lücke bedeutet keine belastbare Messung. Die Differenz zum Ziel in Hundertsteln eines Halbtons heißt Cent.

`src/profileStorage.ts` speichert unter `stimmraum.profile.v1` optional die letzten 60 abgeschlossenen Stunden mit Datum, Tagesstartton, Richtung, Übungsfolge, Liedzeile, vier oder fünf Gesangsergebnissen, optionalem Hörergebnis und Hinweis. Ein Abbruch speichert keine Stunde. **Profil löschen** entfernt auch den Verlauf. Browserdaten sind geräte- und herkunftsgebunden. Lokale Entwicklung und GitHub Pages haben getrennte Profile.

Die lokale Einheit enthält optional `learning` mit `version: 1`, Zählern je Fähigkeit, stabilen Zielnoten und einem optionalen Kontrollwert aus Tonhöhe, Übungsart und absoluter Abweichung in Cent. Das ist ein eigenständig validierbarer Datensatz für eine spätere Übernahme. Aus älteren Stunden lassen sich für den Lernpfad vorhandene Hör-, Melodie- und Textresultate ableiten. Beschädigte Zusatzwerte werden beim Laden verworfen, die übrige Stunde bleibt erhalten. Es gibt keine Konten oder Datenbank.

## Auswahl der Übungstöne

**Dein nächster Schritt** führt zur passenden Messung oder zur nächsten Stunde. Unter fünf benachbarten leichten Tönen schlägt der Coach eine Bereichsrunde vor. Eine am selben Tag absolvierte Nachbarprüfung muss nicht sofort wiederholt werden. Ab fünf leichten Tönen folgt der Vergleich dreier Tonarten im regulären Ablauf der Einstufung. Wer ihn auslässt, kann ihn später nachholen. Nach bestätigter Liedlage und vier erfolgreichen Übungstagen seit der Bereichsrunde schlägt der Coach erneut eine Nachbarprüfung vor. Bei Anstrengung empfiehlt er eine Pause. Er erweitert den Bereich nur anhand neuer Messungen mit persönlicher Bewertung.

Das Profil trennt erreichte Tonhöhen, heute angenehme Nachbartöne, wiederholt ruhige Töne und Treffer beim Nachsingen. Eine Bereichsmessung zählt als besonders ruhig, wenn die mittlere Hälfte der Tonhöhenwerte innerhalb eines halben Halbtons liegt. Der Ton muss an mindestens zwei Tagen mindestens 1,2 Sekunden lang leicht gewesen sein und weiterhin zum Übungsbereich gehören. Die sechs klassischen Bezeichnungen bleiben eine grobe Orientierung. Die leichte Liedlage ist eine Annäherung an die Tessitur. Aus einzelnen Tonwechseln, Lücken oder Pegelsprüngen leiten wir keine Registerwechsel ab. Die App wertet keine Klangfarbe aus.

- Die Übungslage orientiert sich an benachbarten leichten Tönen rund um deinen Startton. Vorrang haben heutige Messungen. Danach zählen wiederholt leichte Töne oder die letzte zusammenhängende Messung. Ohne Bereich sind Vorschläge vorläufig. Bei einem bestätigten Ton übst du zunächst Rhythmus, bei zwei Tönen kleine Wechsel. Im Stimmprofil kannst du weitere Töne prüfen.
- Der Coach zeigt die Treffer pro Zielton aus der Einstufung oder der letzten Stunde. Für **wiederholt getroffen** braucht er mindestens drei verwertbare Beobachtungen, Treffer in zwei Aufgaben und mindestens 80 % Treffer. Zu kurze und unklare Signale bleiben in dieser Übersicht offen.
- Ein leichter Ton in höchstens zwei Halbtönen Abstand zum Startton wird gezielt geübt, wenn die Trefferquote bei mindestens drei Beobachtungen unter 75 % liegt und er in mindestens zwei Aufgaben verfehlt wurde. Die aktuellere Auswertung hat auch bei mehreren Durchgängen am selben Tag Vorrang. Die Schwellen dienen der Übungsauswahl. Ein Stimmfach lässt sich daraus nicht bestimmen.

- **Training und Lieder.** Auf der Startseite siehst du die geplante erste Übungshöhe. Nach dem freien Summen wird die Stunde für den heutigen Startton neu berechnet. Passt der freie Summton aus der Einstufung zum leichten Bereich nahe dem Startton, kann die erste Stunde mit „Mmm–Aa“ beginnen. Die App zeigt auch an, wenn der Ton im gut erfassten Sprechbereich liegt. Der Sprechwert allein verschiebt keine Übung.
- **Vom Startton zur Liedlage.** Erste Übung, Tonfolge und Liedzeile bewegen sich bei Bedarf um einen Halbton in Richtung der leichten Liedlage, bei bestätigter Lage um bis zu zwei. Ohne Liedvergleich orientiert sich die App an der Mitte von mindestens drei zusammenhängenden, an mehreren Tagen leichten Tönen um den Startton. Auch die automatische Liedtonart nutzt diese Mitte und erhält die Abstände der Melodie. Aktuelle Messungen, gesperrte Töne und gezielt zu übende Schwierigkeiten haben Vorrang. Der gespeicherte Startton bleibt erhalten.

## Aufbau der Gesangsstunde

- `src/exerciseLibrary.ts` liefert die gemeinsamen Tonfolgen und Liedpassagen für Training und Einstufung. Vier Varianten wechseln zwischen Halten, Öffnen, erneutem Einsatz und gleichmäßigem Singen. Dazu kommen kleine Schritte, Rückkehr zum ersten Ton, Dreitonfolgen oder ein Wechsel nach zwei gleichen Tönen. Die vier Zeilen des Lieds wechseln passend zur Richtung. Bei nur einem bestätigten Ton liegt der Schwerpunkt auf dem Puls.
- `src/session.ts` hält den Ablauf nach dem Summen fest. Nur bestätigte Versuche führen weiter. Hörantworten werden getrennt gezählt. Der nächste Plan entsteht nach dem Abschluss. Die letzte Einstufung kann Tonpaare, Melodievergleich oder einen Halteton priorisieren.
- `src/lesson.ts` plant anhand von Startton, Bereich, Einstufung und Lernverlauf. Liegt der gespeicherte Startton höchstens einen Halbton neben dem heutigen Summen, bleibt er der Ausgangston. Ohne bestätigten Bereich werden höchstens die direkten Nachbartöne ausprobiert. Als anstrengend markierte Töne werden ausgespart. Ein einzelner bestätigter Ton ergibt zunächst eine einstimmige Rhythmusübung.
- Ohne gezielte Tonempfehlung wechselt nach mindestens drei Treffern bei vier auswertbaren Tönen sowohl auf „La“ als auch mit Text die Richtung der nächsten Einheit. Sonst bleibt der Schwerpunkt erhalten. Das ist eine erste Trainingsregel. Unklare Signale werden nicht als Fehler gezählt.
- `src/Training.tsx` führt durch die Stunde. `src/ExercisePlayer.tsx` teilt Klavier, Zeitsteuerung und Rückmeldung mit der Einstufung.

### Wie der Coach auswählt

- `src/learning.ts` sammelt pro abgeschlossener Stunde Zähler für Gehör, Einzelton, Stabilität, Tonlänge, Tonwechsel im Puls, beide Richtungen, Intervalle ab zwei Halbtönen, Melodie, Text und Singen ohne Tonbalken. Eine gleichmäßig verschobene Melodie kann richtige Abstände haben. Unklare Stellen bleiben offen. Kurze Signale zählen im Lernpfad nur für die Tonlänge langer Aufgaben.
- Bei einem getroffenen Ton nach einem Tonwechsel wird geprüft, ob von 120 bis 400 ms nach dem Sollwechsel noch überwiegend der alte oder bereits der neue Ton erklingt. Mindestens fünf Beobachtungen und 70 % Übereinstimmung sind nötig. Die App beurteilt weder das allgemeine Rhythmusgefühl noch den genauen Silbeneinsatz.
- Für aktuelle Stärken und Schwierigkeiten zählen bis zu sechs Übungstage. Für Wiederholungen berücksichtigt der Coach auch ältere Erfolge im gespeicherten Verlauf. Pro Tag und Fähigkeit werden die Zähler zusammengefasst. Unter 70 % an mindestens zwei der letzten drei auswertbaren Tage ist ein Übungshinweis. Mindestens 80 % an den beiden jüngsten auswertbaren Tagen gelten als wiederholt sicher. Nach drei Übungstagen ohne einen sicheren Bereich kann eine Kontrollaufgabe dazu folgen. Dies sind anpassbare Trainingsregeln, keine normierten Leistungsstufen.
- Der Coach berücksichtigt konkrete Fehlwechsel, die aktuelle Einstufung und wiederkehrende Schwierigkeiten. Er kann Tonpaare, Halteübungen, Pulsübungen oder eine kleine Stufe vor einer Folge einplanen. Bei sicherem Text folgt ein Versuch ohne Balken. Die Hilfe lässt sich wieder einschalten. Die automatische Serie berücksichtigt die tatsächlich erreichte Hilfestufe bei der Wertung ohne Balken. Nach einer Zwischenübung vergleicht der Coach die Treffer im Original, sofern die Messungen vollständig sind.
- Jede vierte Stunde enthält einen Kontrollton auf „Ma“ über 2,4 Sekunden. Auch dieselbe reguläre Halteübung kann eine Vergleichsmessung liefern. Verglichen wird die absolute Abweichung des ersten stabilen Versuchs auf derselben Tonhöhe und in derselben Übungsart. Der Verlauf zeigt bis zu sechs vergleichbare Tage mit jeweils der letzten gültigen Messung. Der Lernverlauf zeigt heutige Zähler und bis zu fünf frühere Tage. Unterschiedliche Aufgaben und Hilfen begrenzen die Vergleichbarkeit.
- Nach einer neuen Stunde schlägt der Coach eine zusätzliche Zeile aus der Bibliothek vor, wenn sowohl auf „La“ als auch mit Text mindestens drei Töne auswertbar waren und jeweils mindestens 75 % getroffen wurden. Eine bekannte leichte Lage begrenzt die Auswahl. Fehlt sie, liegen die Töne höchstens zwei Halbtöne vom Startton entfernt. Der freie Song-Modus bleibt verfügbar.

### Tonwechsel und gezielte Folgeübungen

Für einen Tonwechsel vergleicht der Coach den gesungenen Abstand mit dem vorgespielten. Wenn der Ausgangston getroffen wurde und der nächste Ton klar danebenlag, unterscheidet er bei mehr als einem halben Halbton Abweichung zu kleine, zu große und umgekehrte Schritte. Ein anders angesetzter, aber korrekt verschobener Verlauf, unklare Messwerte und Pausen führen zu keiner solchen Empfehlung. Wiederholt sich derselbe Fehler beim gleichen Tonpaar in mindestens zwei Aufgaben und in der Mehrheit der auswertbaren Aufgaben, merkt sich die App das Paar im Ergebnis der Einstufung oder Stunde. Sind beim nächsten Training beide Töne weiterhin bequem und der Startton gleich, folgt nach dem Aufwärmen die Übung **Dein Tonwechsel**. Der Test `tests/transition-browser.mjs` prüft den Weg vom gespeicherten Ergebnis zur direkten Zusatzübung.

Nach dem Nachsingen bietet **Stelle gezielt üben** bei einer erkannten Schwierigkeit eine kurze Zusatzübung an. Du kannst direkt weitergehen, zum letzten Versuch zurückkehren oder nach der Zusatzübung das Original erneut singen. Das Instrument spielt die Stelle in deiner bisherigen Lage vor. Für das Ergebnis zählt nur der bestätigte Versuch der Hauptaufgabe.

Der lokale Coach in `src/coach.ts` wählt die erste auswertbare verfehlte Stelle. Er vergleicht bei langen Tönen zwei Zeitfenster, prüft den Übergang vom vorherigen Ton und vergleicht die Textstelle mit derselben Stelle auf „La“. Ein kurzes Signal kann auch am Mikrofon liegen. Unklare Töne lösen keine Korrektur aus. Die Messung erlaubt keine Diagnose von Atemtechnik oder anderen körperlichen Ursachen.

Ein eindeutiger Schwerpunkt aus mindestens zwei verschiedenen Aufgaben wird in der abgeschlossenen Stunde gespeichert und beeinflusst die erste Klavierübung der Folgestunde. Bei Gleichstand bleibt die normale Rotation erhalten. Es werden keine Audiodaten für den Coach gespeichert.

## Automatische Übungsserien

Tippe nach dem Aufwärmen in der Tagesstunde auf **Automatisch üben**. Die Serie führt ab der gewählten Gesangsaufgabe durch die restliche Stunde. Einzelversuche und die Einstufung bleiben separat verfügbar. In einer Zusatzübung gilt die Serie nur für diese Aufgabe. Im Song-Modus kannst du eine Zeile oder das ganze Stück wählen. Ganze Stücke übst du in Abschnitten von bis zu zwei Zeilen. Die Tonart bleibt innerhalb der Serie gleich.

Kurze Folgen mit bis zu drei Tönen und höchstens vier Sekunden Dauer singst du zweimal am Stück, mit einem Schlag zum Atmen. Das Instrument spielt die Folge zuerst vor. Nach drei Klicks bist du dran. Zwischen den Runden hast du drei Sekunden für Feedback und eine Atempause.

| Stufe | Was du hörst und siehst |
|---|---|
| 1 | Instrumentalbeispiel, bewegliche Tonbalken und deine Live-Tonhöhe |
| 2 | Instrumentalbeispiel und zeitlich markierte Silben |
| 3 | Nur der Startton vor dem Einzählen, dazu markierte Silben |
| 4 | Drei Klicks ohne Referenzton, statischer Text und anschließende Auswertung |

Bei mindestens 90 % Treffern ohne unklare Messpunkte geht es eine Stufe weiter. Nach der vierten Stufe beginnt die nächste Aufgabe wieder mit voller Hilfe. Eine klar verfehlte Runde bringt Unterstützung zurück. Nach zwei Fehlversuchen kann der Coach eine kurze Zwischenübung einschieben, wenn danach noch Platz für die ursprüngliche Folge ist. Zwei komplett unklare Runden unterbrechen die Serie. Nach spätestens sechs Runden pro Aufgabe kannst du eine Pause machen oder auf der erreichten Stufe weiterüben. Die Schwellen sind Trainingsregeln, keine musikalische Einstufung.

**Pausieren** und ein Wechsel in den Hintergrund schalten das Mikrofon aus. **Fortsetzen** startet die aktuelle Runde neu. Innerhalb der Serie bleibt das Mikrofon zwischen Durchgängen aktiv. Die App wertet nur die Gesangsfenster aus und erstellt keine Audioaufnahme. Für den Hörvergleich nutze im Song-Modus einen Einzelversuch.

**Serie beenden** übernimmt in der Stunde nur abgeschlossene Aufgaben. In der Pause kannst du den letzten auswertbaren Originalversuch ausdrücklich übernehmen. Bei einer doppelten Folge zählt dafür die zweite Hälfte. Zwischenübungen zählen nie als erledigte Hauptaufgabe. Das Speichern im Stimmprofil erfolgt weiterhin erst nach der letzten Aufgabe der Tagesstunde.

Die Regeln stehen in `src/series.ts`, die gemeinsame Ansicht und Audiosteuerung in `src/PracticeSeries.tsx`. Die Tests `node tests/series-browser.mjs` und `node tests/series-recovery-browser.mjs` verwenden Chrome mit simuliertem Mikrofon und einen lokalen Server unter `APP_URL` (Standard `http://127.0.0.1:5187/`).

## Gesangsansicht und Song-Modus

Unter **Weitere Optionen → Ton treffen** lässt sich ein Einzelton üben. Zielton C2 bis C6, Referenzton 1,4 Sekunden, danach 400 ms Wartezeit. Das Diagramm zeigt fünf Sekunden mit einer festen Zeitmarke und ungefähr zweieinhalb Halbtönen in beide Richtungen. Der Startwert C4 ist frei änderbar und keine persönliche Empfehlung. Eine definierte Haltedauer wird noch nicht bewertet.

Die violetten Balken bewegen sich von rechts zur festen Zeitmarke. Ihre Höhe gibt den Zielton an, ihre Länge die Dauer. Die grüne Linie zeigt Treffer, Orange markiert Abweichungen. Bei fehlendem Signal bleibt eine Lücke. Die geführte Messung beginnt mit dem ersten klaren Ton. Nach dem Versuch zeigt die Ansicht die komplette Phrase. Das freie Summen hat keine Tonvorgabe.

`src/timeline.ts` definiert die Zeitpositionen und `src/PitchLane.tsx` zeichnet Balken und Messwerte. Die Audiowiedergabe der Folge verwendet denselben Zeitplan. Der Beginn des Gesangs wird nicht als Rhythmustest bewertet.

Öffne **Song-Modus → Kostenlose Lieder** oder nimm die Empfehlung am Ende der Tagesstunde an. Der Coach sucht eine Zeile passend zum letzten Trainingsschwerpunkt oder zur Einstufung. Er bevorzugt Zeilen, die vollständig in die bestätigte Lage passen. Fehlen Messwerte, erscheint ein Hinweis. Bei einem zu großen Abstand zum Startton oder als anstrengend markierten Tönen kann die Empfehlung entfallen.

**Empfehlung öffnen** richtet die Tonart für diese einzelne Zeile ein. Beim Wechsel zum ganzen Stück kann die Tonart wechseln. Alle Noten einer Fassung werden um dieselbe Zahl von Halbtönen verschoben. So bleiben die Intervalle erhalten. Entscheidend ist deine Tonhöhe im Verhältnis zum Klavier. Die Klangfarbe wird weder bewertet noch mit einer fremden Stimme verglichen.

Bei einem Fehler in einer einzelnen Zeile führt **Stelle gezielt üben** zur passenden Zusatzübung. Danach kannst du die Zeile wiederholen. Die Songversuche ändern die gespeicherte Tagesstunde nicht.

Bei der Wahl der Tonart berücksichtigt die App die Dauer der Töne, den Startton und den bestätigten Komfortbereich. Ohne ausreichende Messungen dient der Startton oder der aktuelle Übungston als Ausgangspunkt. Mit − und + lässt sich die Tonart um Halbtöne ändern. Der Song verändert das Stimmprofil nicht.

Klavierhilfe und Zeitmarke nutzen die Uhr des Audiokontexts. Bei Tönen ab einer Sekunde fließen die ersten 400 ms und die letzten 100 ms nicht in die Bewertung ein. Für kürzere Silben bewerten wir die Zeit zwischen 40 und 90 Prozent ihrer Dauer. Ein einzelner Messpunkt reicht nie aus. So mindert die App den Einfluss des kurzen Klaviertons und der Tonwechsel. Verwende Kopfhörer, da Nachhall und Lautsprecherton die Messung trotzdem beeinflussen können. Die App bewertet die Tonhöhe in Wortzeitfenstern. Sie erkennt weder Text noch Aussprache. Unklare Zeitfenster bleiben offen. Nach dem Durchlauf lässt sich eine schwierige Zeile gezielt wiederholen.

### Hörvergleich im Song-Modus

Vor dem Start kannst du **Gesang für den Hörvergleich aufnehmen** ausschalten. Bei aktivierter Option zeichnet die App während der Gesangsphase den Mikrofoneingang in Mono auf, einschließlich hörbarer Umgebungsgeräusche. Die Aufnahme beginnt am ersten Zielton nach dem Countdown und endet mit dem letzten Balken. Beim gemeinsamen Singen mit Klavier können Lautsprecher ins Mikrofon übersprechen. Für den direkten Vergleich am besten **Zeile nachsingen** mit Kopfhörern nutzen.

Nach dem Versuch kannst du **Meine Stimme**, das gewählte Instrument oder **Vergleichen** wählen. Der Vergleich spielt erst das Instrument, nach einer kurzen Pause deine Stimme. Über die Abschnittsauswahl lassen sich auch einzelne Zeilen und Wortzeitfenster anhören. Das ist keine Spracherkennung. Bei einem späten Einsatz kann ein Wort über die Zeitgrenze hinausragen.

Die Aufnahme bleibt im Arbeitsspeicher des Browsers. **Aufnahme löschen**, ein neuer Versuch oder das Verlassen der Auswertung verwirft sie. Keine Audiodaten im Stimmprofil, im Browserspeicher oder auf einem Server. Ohne AudioWorklet bleibt die Tonanalyse verfügbar. Die Zeitsteuerung folgt der AudioContext-Uhr. Die Latenz der realen Audiogeräte wird nicht automatisch kompensiert.

### Repertoire und Herkunft

Im Song-Modus stehen das Stimmraum-Übungslied und 15 einstimmige Übefassungen nach gemeinfreien Vorlagen zur Auswahl. Die Zeilen grenzen einzelne Übeabschnitte ab. Im ganzen Lied gehen sie je nach Rhythmus direkt ineinander über oder lassen eine Atempause. Alle Klänge entstehen in der App.

Für den Einstieg mit einem kleinen Tonumfang eignet sich **Backe, backe Kuchen**. Wenn dir Tonwechsel schwerfallen, probiere **Fuchs, du hast die Gans gestohlen**. In Zeile 1 steigst du schrittweise auf und wiederholst den oberen Ton. In Zeile 2 folgt ein größerer Sprung. Mit **Froh zu sein bedarf es wenig** kannst du später den Oktavsprung zwischen Zeile 3 und 4 üben.

- **Ode an die Freude** · Anfang des Themas aus Beethovens 9. Sinfonie, vier Zeilen nach Friedrich Schiller. [Zur Textfassung bei Ö1](https://oe1.orf.at/artikel/667301/An-die-Freude)
- **Alle meine Entchen** · erste Strophe mit Wiederholung, Volksweise. [Herkunft beim Liederprojekt](https://www.liederprojekt.org/lied30250-Alle_meine_Entchen.html)
- **Twinkle, Twinkle, Little Star** · erste Strophe mit Wiederholung der ersten beiden Zeilen, französische Melodie „Ah ! vous dirai-je, maman“ und Text von Jane Taylor. [Jane Taylor bei der Poetry Foundation](https://www.poetryfoundation.org/poets/jane-taylor)
- **Frère Jacques** · einstimmige Fassung des französischen Kanons. [Herkunft beim Liederprojekt](https://liederprojekt.org/lied30297-Bruder_Jakob.html)
- **O Tannenbaum** · erste Strophe der Volksweise in der Fassung mit „treu“. Die [Notenwerte bei Kinder wollen singen](https://www.kinder-wollen-singen.de/lieder/oh-tannenbaum/) ergeben beim gewählten Übetempo von 50 Vierteln pro Minute 0,6 s für „O“, 0,9 s für „Tan-“, 0,3 s für „nen-“ und 1,8 s für „baum“. Der Text folgt der bisherigen Fassung. Die Zeilen haben nur an den notierten Pausen eine Unterbrechung. [Herkunft beim Liederprojekt](https://liederprojekt.org/lied31670-O_Tannenbaum.html)
- **Auld Lang Syne** · schottische Melodie, erste Strophe nach Robert Burns. [Zur Überlieferung bei der Library of Congress](https://blogs.loc.gov/folklife/2013/12/auld-acquaintance-for-the-new-year-burnss-auld-lang-syne/)
- **Hänschen klein** · Anfang der Volksweise mit Text von Franz Wiedemann. [Herkunft beim Liederprojekt](https://www.liederprojekt.org/lied30300-Haenschen_klein_ging_allein.html)
- **Mary Had a Little Lamb** · erste Strophe mit traditioneller Melodie und Text von Sarah Josepha Hale. [Schulliederbuch von 1834 bei der Library of Congress](https://wwws.loc.gov/rr/rarebook/digitalcoll/digitalcoll-children.html)
- **Jingle Bells** · Schluss des Refrains nach James Pierpont. [Zur Geschichte bei der Library of Congress](https://blogs.loc.gov/music/2010/12/jingle-bells/)
- [Backe, backe Kuchen](https://www.kinder-wollen-singen.de/lieder/backe-backe-kuchen/) · Anfang der Volksweise bis zum Aufzählen der Zutaten.
- [Der Mond ist aufgegangen](https://www.kinder-wollen-singen.de/lieder/der-mond-ist-aufgegangen/) · erste Strophe von Matthias Claudius nach der Melodie von Johann Abraham Peter Schulz.
- [Fuchs, du hast die Gans gestohlen](https://www.kinder-wollen-singen.de/lieder/fuchs-du-hast-die-gans-gestohlen/) · erste Strophe nach Ernst Anschütz mit gedehnter Wiederholung.
- [Kein schöner Land](https://www.kinder-wollen-singen.de/lieder/kein-schoener-land/) · erste Strophe nach Anton Wilhelm von Zuccalmaglio. Auf „fin-“ und „Lin-“ hältst du jeweils einen Ton über beide Achtel.
- [Froh zu sein bedarf es wenig](https://www.kinder-wollen-singen.de/lieder/froh-zu-sein-bedarf-es-wenig/) · eine Stimme des Kanons von August Mühling.
- [Alle Vögel sind schon da](https://www.kinder-wollen-singen.de/lieder/alle-voegel-sind-schon-da/) · erste Strophe nach Hoffmann von Fallersleben. Die kurzen Verzierungen sind zu einem Ton pro Silbe vereinfacht.

Bei neuen Liedern sind Melodie, Text und gegebenenfalls Bearbeitung und Aufnahme getrennt zu prüfen. Eigenes Nachspielen allein genügt bei geschützten Vorlagen nicht für eine Veröffentlichung. Siehe [§ 19a UrhG](https://www.gesetze-im-internet.de/urhg/__19a.html) und [§ 64 UrhG](https://www.gesetze-im-internet.de/urhg/__64.html).
