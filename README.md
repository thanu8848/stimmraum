# Stimmraum

Ein lokaler Gesangscoach für Menschen, die beim Nachsingen Orientierung brauchen.

## Einstieg und Instrument

Beim ersten Besuch steht **Stimmanalyse starten** im Mittelpunkt. Nach dem Speichern führt die Hauptaktion ins persönliche Training. Der **Song-Modus** ist direkt erreichbar. **Weitere Optionen** enthält den Mikrofontest und die Einzeltonübung. Training und Stimmanalyse sind in derselben Karte jederzeit direkt erreichbar.

Vor dem Vorlesen, beim Aufwärmen und im Song-Modus kannst du **Klavier** oder **Gitarre** wählen. Die App merkt sich die Auswahl in diesem Browser unter `stimmraum.instrument`. Beide Klänge entstehen lokal in Web Audio. Sie gelten für Hörbeispiele, Training, Lieder und Hörvergleich. Die letzten Millisekunden einer Note blenden weich aus. Die kurzen Begleittöne beim Mitsingen lassen bewusst Platz für deine Stimme. `tests/instrument-browser.mjs` prüft die Wahl, das erneute Laden und den Pegel gehaltener Töne vor der Geräteausgabe.

## Mikrofon am Laptop und Handy

Beim Vorlesen bleibst du zuerst 1,5 Sekunden still. Ab **Jetzt vorlesen** sprichst du in normaler Lautstärke. Die App startet nach drei zusammenpassenden Tonhöhenwerten im Abstand von je 10 ms. Im Verlauf zeigt Violett den Mikrofonpegel. Die blaue Linie zeigt nur die für die Sprechhöhe verwendeten Abschnitte. Bei stimmlosen Konsonanten und Pausen sind Lücken normal.

Die App zählt zusammenhängende Abschnitte ab 30 ms. **Genug Sprechzeit** bedeutet, dass mindestens 1,5 Sekunden auswertbare Tonhöhe vorliegen. In mindestens drei verschiedenen Sekunden müssen jeweils 120 ms oder mehr erkennbar sein. Fehlt nach acht Sekunden noch Sprechzeit oder ist sie zu wenig verteilt, bekommst du einmalig vier Sekunden für einen Zusatzsatz. Bei zu wenigen Messwerten, Übersteuerung oder zu viel Hintergrundgeräusch kannst du erneut vorlesen oder ohne Sprechwert zum Gleiten wechseln.

Für die Pegelanpassung beim Lesen zählen die stimmhaften Stellen. **Sprechhöhe klar erfasst** erscheint ab 2,5 Sekunden auswertbarer Stimme in mindestens vier Zeitabschnitten von je einer Sekunde und einer erkennbaren Tonhöhenvariation. Sonst bleibt ein verwertbares Ergebnis eine **erste Orientierung**. Das beschreibt die Messgrundlage. Wie gut du singst, spielt dabei keine Rolle. Im lokalen Profil landen nur zusammengefasste Messwerte. Die App speichert beim Vorlesen weder Audio noch den Verlauf.

Mit Node.js und FFmpeg lässt sich der Sprachtest über `node --experimental-strip-types tests/reading-replay.mjs /pfad/zu/MIR-1K/LyricsWav` wiederholen. Von 110 gesprochenen Aufnahmen aus [MIR-1K](https://zenodo.org/records/3532216) lieferten 106 in acht Sekunden genug Daten. Bei einer weiteren reichten zwölf Sekunden der laufenden Aufnahme. Drei blieben lückenhaft. Der Test bei 48 kHz mit simuliertem stillem Hintergrund prüft die Verwertbarkeit. Für diese Sprachspuren fehlen Referenztonhöhen zur Prüfung der Genauigkeit.

**Mikrofon einstellen → Pegel prüfen** ist vor der Einstufung, vor dem Aufwärmen und im Mikrofontest verfügbar. Bleib kurz still und summe dann drei Sekunden auf „Mmm“. Die App zeigt den aktiven Eingang. Welche weiteren Mikrofone zur Wahl stehen, hängt von Browser und Freigabe ab. Nach einem Gerätewechsel erneut prüfen. **Zurücksetzen** entfernt die Auswahl und alle Pegelanpassungen. Neuladen hat die gleiche Wirkung.

Die Anpassung nach erfolgreichem Vorlesen oder Pegelcheck gilt pro erkanntem Mikrofon während der geöffneten Seite. Für die Analyse dürfen ausreichend klare, leise Signale die Pegelschwelle leichter passieren. Der Faktor ist auf 16 begrenzt. Es gelten weiterhin eine Mindestlautstärke im Verhältnis zum gemessenen Hintergrund und die bisherigen Kriterien für die Tonhöhengenauigkeit beim Singen. Die Sprache wird getrennt ausgewertet. Das Gerät, die Wiedergabelautstärke und die Originalaufnahme bleiben unverändert. Der Pegelcheck speichert keine Audiodateien.

`node --experimental-strip-types tests/quiet-input.mjs /pfad/zum/vocadito-ordner` vergleicht die ungeraden Aufnahmen bei 48 kHz mit abgeschwächten Kopien (Effektivwert 0,0015 plus simuliertes Rauschen 0,0001). Die ersten acht Sekunden jeder Aufnahme dienen der Kalibrierung, der Rest der Auswertung. Im Lauf mit Phase 3L lagen ohne Anpassung 256 und mit Anpassung 3.832 von 4.783 stimmhaften Messpunkten innerhalb von ±35 Cent. Im Original waren es 4.005. Bei 2.173 Messpunkten ohne annotierten Grundton gab es 0, 68 bzw. 101 Fehlmeldungen. Dieser Belastungstest simuliert geringe Pegel. Er misst weder Raumakustik noch Mikrofonhardware. `tests/input-browser.mjs` prüft die Bedienung und den Eingangswechsel mit simulierten Geräten.

## Stimme kennenlernen · Phasen 3G bis 3J und 3L.1 bis 3L.3

Wähle **Stimmanalyse starten → Mit Vorlesen beginnen**. Du kannst direkt mit dem Summen beginnen oder einen gespeicherten Startton übernehmen.

1. **Sprechen und Gleiten.** Lies wie im Gespräch vor. Gleite danach auf „Uuu“ locker 2,5 Sekunden nach oben und 2,5 Sekunden zurück. Die Anzeige gibt den Wechsel vor. Die App prüft beide Richtungen im selben Bogen und gibt Hinweise, wenn eine Richtung fehlt. Die Zeit läuft ab dem ersten erkannten Stimmabschnitt. Beide Schritte sind freiwillig. Die App zeigt den mittleren Bereich der erfassten Tonhöhen (10. bis 90. Perzentil) und beim Sprechen den Median. Sie misst keinen maximalen Stimmumfang. Sprechhöhe und Gleiten entscheiden weder über die Tonart noch über die Stimmlage.
2. **Summen und Nachsingen.** Drei freie Versuche liefern einen Vorschlag für den Startton. Wenn du vorgelesen und frei auf „Mmm“ gesummt hast, siehst du beim Ergebnis und im Stimmprofil unter **Messwerte und Tonarten**, wo der Summton im Vergleich zur Sprechhöhe liegt. Du musst beim Summen keine bestimmte Tonhöhe treffen. Teste den Startton auf Silben und prüfe dann schrittweise, welche benachbarten Töne sich leicht anfühlen. Der Gehörtest, die vier Melodien und das Testlied bleiben Teil der Einstufung.
3. **Tonarten vergleichen.** Bei mindestens fünf zusammenhängenden leichten Tönen kannst du im Stimmprofil oder zum Abschluss der Einstufung dieselbe kurze Übefassung von „Hell wird der Tag“ in drei Tonarten singen. Das Instrument spielt vor, dann folgen drei Klicks. Sing die Folge auf „La“, atme einen Schlag lang und sing mit Text. Bei fünf oder sechs Tönen hat die Übefassung kleinere Schritte. Ab sieben Tönen bleiben die ursprünglichen Tonabstände erhalten. Jede Runde dauert rund 30 Sekunden. Bewerte nur, wie es sich anfühlt. Bei „Anstrengend“ endet der Vergleich.
4. **Deine Wohlfühllage.** Drei von vier stabil gemessenen Tönen müssen in jeder Hälfte weniger als 0,9 Halbtöne vom jeweiligen Ziel abweichen. Das prüft, ob die Lage tatsächlich gesungen wurde. Für die strengere Trefferwertung gelten weiterhin ±35 Cent. Bei mindestens zwei erkennbaren Lagen und einer leichten Lage kann der Coach eine Empfehlung geben. Mehrere leichte Lagen eines Tages werden gemittelt. Jeder Vergleichstag zählt gleich. Der Coach wählt die dem Mittel nächste zuletzt leichte Lage. Er berücksichtigt nur weiterhin passende Durchgänge mit ähnlichem Startton. Eine Liedlage gilt als bestätigt, wenn dieselbe Mitte bei den letzten beiden auswertbaren Vergleichen an verschiedenen Tagen leicht war. Das beschreibt die Wiederholbarkeit der Übungslage. Wenn die beiden letzten auswertbaren Tage keine gemeinsame leichte Tonart haben, bleibt die Stimmlagenbezeichnung offen. Bei gleichem Abstand zur bevorzugten Mitte haben wiederholt leichte Töne Vorrang.
5. **Vorläufige Tendenz.** Ab zwei leichten, auswertbaren Durchgängen und mindestens fünf zusammenhängenden leichten Tönen, darunter Töne oberhalb und unterhalb des Starttons, vergleicht die App den Bereich mit den in `src/rangeAnalysis.ts` hinterlegten Repertoirebereichen. Es kommen nur Bereiche infrage, die alle aktuellen Übungstöne abdecken. Ihr Mittelpunkt darf höchstens drei Halbtöne von der empfohlenen Mitte entfernt sein. Bei höchstens einem Halbton Abstand zum besten Ergebnis können mehrere Bezeichnungen erscheinen. Die Regeln sind eine grobe Orientierung für die Übungsauswahl. Sie sind kein validiertes Verfahren zur Stimmfachbestimmung. Klangfarbe, Registerwechsel und Ausdauer in längeren Liedern werden hier nicht ausgewertet.
6. **Training und Lieder.** Auf der Startseite siehst du die geplante erste Übungshöhe. Nach dem freien Summen wird die Stunde für den heutigen Startton neu berechnet. Passt der freie Summton aus der Einstufung zum leichten Bereich nahe dem Startton, kann die erste Stunde mit „Mmm–Aa“ beginnen. Die App zeigt auch an, wenn der Ton im gut erfassten Sprechbereich liegt. Der Sprechwert allein verschiebt keine Übung.
7. **Vom Startton zur Liedlage.** Erste Übung, Tonfolge und Liedzeile bewegen sich bei Bedarf um einen Halbton in Richtung der leichten Liedlage, bei bestätigter Lage um bis zu zwei. Ohne Liedvergleich orientiert sich die App an der Mitte von mindestens drei zusammenhängenden, an mehreren Tagen leichten Tönen um den Startton. Auch die automatische Liedtonart nutzt diese Mitte und erhält die Abstände der Melodie. Aktuelle Messungen, gesperrte Töne und gezielt zu übende Schwierigkeiten haben Vorrang. Der gespeicherte Startton bleibt erhalten.

`APP_URL=http://127.0.0.1:5173/ node tests/voice-placement-browser.mjs` prüft mit einem Testprofil in Chrome, ob die angezeigte Lage nach dem Neuladen und dem freien Summen in die erste Übung übernommen wird.

**Stimmprofil → Drei Tonarten vergleichen** wiederholt nur den Liedvergleich. Speichern übernimmt höchstens 14 Vergleichstage, ein neuer Vergleich am gleichen Tag ersetzt den bisherigen. Die App speichert im Browser zusammengefasste Messwerte und Bewertungen. Sie speichert für diese Einstufung keine Tonkurven, Sprachaufnahmen oder Liedaufnahmen.

`npm test` prüft die Auswertungsregeln. `tests/onboarding-browser.mjs` und `tests/keytrial-browser.mjs` testen die Abläufe mit simuliertem Mikrofon. Setze `APP_URL` auf die lokale Vite-Adresse.

## Persönliche Ersteinstufung · Phase 3F

**Stimmanalyse starten** führt beim Einstieg durch Startton, Stimmbereich, Gehörtest, vier Tonfolgen und ein kurzes Testlied. Gib beim Summen und im Bereichstest an, wie sich das Singen anfühlt. Die App misst die Tonhöhe. **Direkt ins Training starten** steht direkt darunter. Ein vorhandenes Profil lässt sich über **Stimmanalyse starten** neu einstufen.

Mit **Klavierton testen** oder **Gitarrenton testen** prüfst du vor dem ersten Mikrofonzugriff die Wiedergabe. **Beispiel anhören** zeigt die Dauer beim freien Summen. Deine eigene bequeme Tonhöhe bestimmst du selbst. **Meinen Ton am Klavier hören** spielt anschließend die gemessene Tonhöhe nach. Für „Mmm–Aa“ und „Ma–ma“ hörst du zwei Anschläge im Abstand von 1,5 Sekunden. Unter **Kein Ton?** findest du Hinweise zur Audioausgabe.

**Zurück** ermöglicht das Wiederholen eines Schrittes. Beim Zurückgehen zur vorigen Aufgabe wird deren Versuch neu gewertet. **Abbrechen** verlässt die Einstufung ohne Speichern. Der Test `tests/soundcheck-browser.mjs` prüft das erzeugte Audiosignal vor dem Lautsprecherausgang und die Navigation mit simuliertem Mikrofon. Die hörbare Wiedergabe am iPhone ist zusätzlich am Gerät zu prüfen.

**Übungstöne anhören** spielt die vorgeschlagene Lage mit dem gewählten Instrument vor. **Speichern und Training starten** übernimmt die Einstufung lokal. Hast du deinen Startton gerade im Bereichstest als leicht bestätigt, kannst du ihn direkt übernehmen oder noch einmal summen. Die übrigen Tagesstunden beginnen mit einem kurzen Check. Bei Abbruch vor dem Speichern bleibt dein bisheriges Profil erhalten.

- Die Übungslage orientiert sich an benachbarten leichten Tönen rund um deinen Startton. Vorrang haben heutige Messungen. Danach zählen wiederholt leichte Töne oder die letzte zusammenhängende Messung. Ohne Bereich sind Vorschläge vorläufig. Bei einem bestätigten Ton übst du zunächst Rhythmus, bei zwei Tönen kleine Wechsel. Im Stimmprofil kannst du weitere Töne prüfen.
- Der Coach zeigt die Treffer pro Zielton aus der Einstufung oder der letzten Stunde. Für **wiederholt getroffen** braucht er mindestens drei verwertbare Beobachtungen, Treffer in zwei Aufgaben und mindestens 80 % Treffer. Zu kurze und unklare Signale bleiben in dieser Übersicht offen.
- Ein leichter Ton in höchstens zwei Halbtönen Abstand zum Startton wird gezielt geübt, wenn die Trefferquote bei mindestens drei Beobachtungen unter 75 % liegt und er in mindestens zwei Aufgaben verfehlt wurde. Die aktuellere Auswertung hat auch bei mehreren Durchgängen am selben Tag Vorrang. Die Schwellen dienen der Übungsauswahl. Ein Stimmfach lässt sich daraus nicht bestimmen.
- Das Profil speichert Ergebnisse und Zähler im lokalen Browserspeicher. Tonkurven und Audio werden dafür nicht gespeichert. Ältere Profile bleiben nutzbar. **Einstufung wiederholen** startet nach einem Teilergebnis einen neuen Durchlauf.

`npm test` prüft die Trainingsregeln. `APP_URL=http://127.0.0.1:5173/ node tests/onboarding-browser.mjs` prüft bei laufendem Entwicklungsserver in Chrome den Einstieg mit einem simulierten Mikrofon bis zur ersten Aufgabe und das erneute Öffnen des Profils. Mit `FULL=1 APP_URL=http://127.0.0.1:5173/ node tests/onboarding-browser.mjs` läuft die Einstufung einschließlich aller zehn Höraufgaben, vier Melodien und vier Liedzeilen. Das Testsignal bleibt nach dem Vorlesen so leise, dass die folgenden Aufgaben auf die Pegelanpassung angewiesen sind. Absichtlich falsche Antworten im Gehörtest prüfen, ob der Coach anschließend passende Höraufgaben einplant.

## Automatisch üben · Phase 3E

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

## Kostenlose Lieder · Phase 3D

Öffne **Song-Modus → Kostenlose Lieder** oder nimm die Empfehlung am Ende der Tagesstunde an. Der Coach sucht eine Zeile passend zum letzten Trainingsschwerpunkt oder zur Einstufung. Er bevorzugt Zeilen, die vollständig in die bestätigte Lage passen. Fehlen Messwerte, erscheint ein Hinweis. Bei einem zu großen Abstand zum Startton oder als anstrengend markierten Tönen kann die Empfehlung entfallen.

**Empfehlung öffnen** richtet die Tonart für diese einzelne Zeile ein. Beim Wechsel zum ganzen Stück kann die Tonart wechseln. Alle Noten einer Fassung werden um dieselbe Zahl von Halbtönen verschoben. So bleiben die Intervalle erhalten. Entscheidend ist deine Tonhöhe im Verhältnis zum Klavier. Die Klangfarbe wird weder bewertet noch mit einer fremden Stimme verglichen.

Bei einem Fehler in einer einzelnen Zeile führt **Stelle gezielt üben** zur passenden Zusatzübung. Danach kannst du die Zeile wiederholen. Die Songversuche ändern die gespeicherte Tagesstunde nicht.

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

`npm test` prüft unter anderem die Transposition, die Empfehlung und die Zuordnung der Silben. `APP_URL=http://127.0.0.1:5173/ node tests/songbook-browser.mjs` prüft die Lieder mit simuliertem Mikrofon in Chrome am laufenden Entwicklungsserver.

## Stimmprofil und Lernpfad

**Dein nächster Schritt** führt zur passenden Messung oder zur nächsten Stunde. Unter fünf benachbarten leichten Tönen schlägt der Coach eine Bereichsrunde vor. Eine am selben Tag absolvierte Nachbarprüfung muss nicht sofort wiederholt werden. Ab fünf leichten Tönen folgt der Vergleich dreier Tonarten im regulären Ablauf der Einstufung. Wer ihn auslässt, kann ihn später nachholen. Nach bestätigter Liedlage und vier erfolgreichen Übungstagen seit der Bereichsrunde schlägt der Coach erneut eine Nachbarprüfung vor. Bei Anstrengung empfiehlt er eine Pause. Er erweitert den Bereich nur anhand neuer Messungen mit persönlicher Bewertung.

Das Profil trennt erreichte Tonhöhen, heute angenehme Nachbartöne, wiederholt ruhige Töne und Treffer beim Nachsingen. Eine Bereichsmessung zählt als besonders ruhig, wenn die mittlere Hälfte der Tonhöhenwerte innerhalb eines halben Halbtons liegt. Der Ton muss an mindestens zwei Tagen mindestens 1,2 Sekunden lang leicht gewesen sein und weiterhin zum Übungsbereich gehören. Die sechs klassischen Bezeichnungen bleiben eine grobe Orientierung. Die leichte Liedlage ist eine Annäherung an die Tessitur. Aus einzelnen Tonwechseln, Lücken oder Pegelsprüngen leiten wir keine Registerwechsel ab. Die App wertet keine Klangfarbe aus.

### Wie der Coach auswählt

- `src/learning.ts` sammelt pro abgeschlossener Stunde Zähler für Gehör, Einzelton, Stabilität, Tonlänge, Tonwechsel im Puls, beide Richtungen, Intervalle ab zwei Halbtönen, Melodie, Text und Singen ohne Tonbalken. Eine gleichmäßig verschobene Melodie kann richtige Abstände haben. Unklare Stellen bleiben offen. Kurze Signale zählen im Lernpfad nur für die Tonlänge langer Aufgaben.
- Bei einem getroffenen Ton nach einem Tonwechsel wird geprüft, ob von 120 bis 400 ms nach dem Sollwechsel noch überwiegend der alte oder bereits der neue Ton erklingt. Mindestens fünf Beobachtungen und 70 % Übereinstimmung sind nötig. Die App beurteilt weder das allgemeine Rhythmusgefühl noch den genauen Silbeneinsatz.
- Für aktuelle Stärken und Schwierigkeiten zählen bis zu sechs Übungstage. Für Wiederholungen berücksichtigt der Coach auch ältere Erfolge im gespeicherten Verlauf. Pro Tag und Fähigkeit werden die Zähler zusammengefasst. Unter 70 % an mindestens zwei der letzten drei auswertbaren Tage ist ein Übungshinweis. Mindestens 80 % an den beiden jüngsten auswertbaren Tagen gelten als wiederholt sicher. Nach drei Übungstagen ohne einen sicheren Bereich kann eine Kontrollaufgabe dazu folgen. Dies sind anpassbare Trainingsregeln, keine normierten Leistungsstufen.
- Der Coach berücksichtigt konkrete Fehlwechsel, die aktuelle Einstufung und wiederkehrende Schwierigkeiten. Er kann Tonpaare, Halteübungen, Pulsübungen oder eine kleine Stufe vor einer Folge einplanen. Bei sicherem Text folgt ein Versuch ohne Balken. Die Hilfe lässt sich wieder einschalten. Die automatische Serie berücksichtigt die tatsächlich erreichte Hilfestufe bei der Wertung ohne Balken. Nach einer Zwischenübung vergleicht der Coach die Treffer im Original, sofern die Messungen vollständig sind.
- Jede vierte Stunde enthält einen Kontrollton auf „Ma“ über 2,4 Sekunden. Auch dieselbe reguläre Halteübung kann eine Vergleichsmessung liefern. Verglichen wird die absolute Abweichung des ersten stabilen Versuchs auf derselben Tonhöhe und in derselben Übungsart. Der Verlauf zeigt bis zu sechs vergleichbare Tage mit jeweils der letzten gültigen Messung. Der Lernverlauf zeigt heutige Zähler und bis zu fünf frühere Tage. Unterschiedliche Aufgaben und Hilfen begrenzen die Vergleichbarkeit.
- Nach einer neuen Stunde schlägt der Coach eine zusätzliche Zeile aus der Bibliothek vor, wenn sowohl auf „La“ als auch mit Text mindestens drei Töne auswertbar waren und jeweils mindestens 75 % getroffen wurden. Eine bekannte leichte Lage begrenzt die Auswahl. Fehlt sie, liegen die Töne höchstens zwei Halbtöne vom Startton entfernt. Der freie Song-Modus bleibt verfügbar.

## Persönliche Gesangsstunde · Phase 3C

Für einen Tonwechsel vergleicht der Coach den gesungenen Abstand mit dem vorgespielten. Wenn der Ausgangston getroffen wurde und der nächste Ton klar danebenlag, unterscheidet er bei mehr als einem halben Halbton Abweichung zu kleine, zu große und umgekehrte Schritte. Ein anders angesetzter, aber korrekt verschobener Verlauf, unklare Messwerte und Pausen führen zu keiner solchen Empfehlung. Wiederholt sich derselbe Fehler beim gleichen Tonpaar in mindestens zwei Aufgaben und in der Mehrheit der auswertbaren Aufgaben, merkt sich die App das Paar im Ergebnis der Einstufung oder Stunde. Sind beim nächsten Training beide Töne weiterhin bequem und der Startton gleich, folgt nach dem Aufwärmen die Übung **Dein Tonwechsel**. Der Test `tests/transition-browser.mjs` prüft den Weg vom gespeicherten Ergebnis zur direkten Zusatzübung.

Nach dem Nachsingen bietet **Stelle gezielt üben** bei einer erkannten Schwierigkeit eine kurze Zusatzübung an. Du kannst direkt weitergehen, zum letzten Versuch zurückkehren oder nach der Zusatzübung das Original erneut singen. Das Instrument spielt die Stelle in deiner bisherigen Lage vor. Für das Ergebnis zählt nur der bestätigte Versuch der Hauptaufgabe.

Der lokale Coach in `src/coach.ts` wählt die erste auswertbare verfehlte Stelle. Er vergleicht bei langen Tönen zwei Zeitfenster, prüft den Übergang vom vorherigen Ton und vergleicht die Textstelle mit derselben Stelle auf „La“. Ein kurzes Signal kann auch am Mikrofon liegen. Unklare Töne lösen keine Korrektur aus. Die Messung erlaubt keine Diagnose von Atemtechnik oder anderen körperlichen Ursachen.

Ein eindeutiger Schwerpunkt aus mindestens zwei verschiedenen Aufgaben wird in der abgeschlossenen Stunde gespeichert und beeinflusst die erste Klavierübung der Folgestunde. Bei Gleichstand bleibt die normale Rotation erhalten. Es werden keine Audiodaten für den Coach gespeichert.

Mit `COACH=1 APP_URL=http://127.0.0.1:5173/ node tests/training-browser.mjs` testest du bei laufendem Vite-Server einen absichtlich zu tiefen Ton, die Zusatzübung und die Rückkehr zur Hauptaufgabe.

**Training starten** führt durch fünf Abschnitte. Summe drei Sekunden frei und bestätige, dass sich der Ton angenehm anfühlt. Je nach Einheit folgen zwei kurze Höraufgaben, Klaviertöne und Tonfolgen. Anschließend singst du eine Melodie auf „La“ und dieselbe Passage aus „Hell wird der Tag“ mit Text. Nach jeder Klavierdemonstration zählen drei Klicks ein. Du kannst jeden Versuch wiederholen. Am Ende siehst du die Treffer der letzten Versuche und einen Übungshinweis. Die Einzeltonübung findest du unter **Weitere Optionen → Ton treffen**.

- `src/exerciseLibrary.ts` liefert die gemeinsamen Tonfolgen und Liedpassagen für Training und Einstufung. Vier Varianten wechseln zwischen Halten, Öffnen, erneutem Einsatz und gleichmäßigem Singen. Dazu kommen kleine Schritte, Rückkehr zum ersten Ton, Dreitonfolgen oder ein Wechsel nach zwei gleichen Tönen. Die vier Zeilen des Lieds wechseln passend zur Richtung. Bei nur einem bestätigten Ton liegt der Schwerpunkt auf dem Puls.
- `src/session.ts` hält den Ablauf nach dem Summen fest. Nur bestätigte Versuche führen weiter. Hörantworten werden getrennt gezählt. Der nächste Plan entsteht nach dem Abschluss. Die letzte Einstufung kann Tonpaare, Melodievergleich oder einen Halteton priorisieren.
- `src/lesson.ts` plant anhand von Startton, Bereich, Einstufung und Lernverlauf. Liegt der gespeicherte Startton höchstens einen Halbton neben dem heutigen Summen, bleibt er der Ausgangston. Ohne bestätigten Bereich werden höchstens die direkten Nachbartöne ausprobiert. Als anstrengend markierte Töne werden ausgespart. Ein einzelner bestätigter Ton ergibt zunächst eine einstimmige Rhythmusübung.
- Ohne gezielte Tonempfehlung wechselt nach mindestens drei Treffern bei vier auswertbaren Tönen sowohl auf „La“ als auch mit Text die Richtung der nächsten Einheit. Sonst bleibt der Schwerpunkt erhalten. Das ist eine erste Trainingsregel. Unklare Signale werden nicht als Fehler gezählt.
- `src/Training.tsx` führt durch die Stunde. `src/ExercisePlayer.tsx` teilt Klavier, Zeitsteuerung und Rückmeldung mit der Einstufung.
- `src/profileStorage.ts` speichert unter `stimmraum.profile.v1` optional die letzten 60 abgeschlossenen Stunden mit Datum, Tagesstartton, Richtung, Übungsfolge, Liedzeile, vier oder fünf Gesangsergebnissen, optionalem Hörergebnis und Hinweis. Ein Abbruch speichert keine Stunde. **Profil löschen** entfernt auch den Verlauf. Browserdaten sind geräte- und herkunftsgebunden. Lokale Entwicklung und GitHub Pages haben getrennte Profile.
- `APP_URL=http://127.0.0.1:5173/ node tests/training-browser.mjs` testet die Stunde in Chrome mit simuliertem Mikrofon bei laufendem Vite-Server. Mit `LESSON=second` prüft derselbe Test die längere Folgeeinheit.

## Persönlicher Mikrofontest · Phase 3B.3

**Weitere Optionen → Mikrofon testen** prüft in etwa zwei Minuten, ob ein Signal ankommt und die App einer freien Stimme folgen kann. Für einen Vergleich mit einem Klavierton wähle **Ton treffen**. Der Mikrofontest erfordert weder Notennamen noch die Einschätzung der eigenen Treffsicherheit.

Nach jeweils zwei Sekunden Vorlauf misst die App Stille, Summen, ein langes A, drei Ma-Zeitfenster, einen steigenden und einen fallenden Ton sowie eine frei gesungene Zeile. Der grüne Pegel zeigt die Signalstärke. Blau zeigt erkannte Tonhöhen, Grau unsichere Schätzungen. Der Verlauf wird pro Aufgabe skaliert. Du kannst im Ergebnis auf **Ansehen** gehen und einzelne Schritte wiederholen.

Bei ruhiger Stillemessung und demselben erkennbaren Eingang nutzt der Mikrofontest das Summen zur automatischen Pegelprüfung. Bleib beim Summen und beim langen A im normalen Sitzabstand. Die Anpassung gilt nur für die geöffnete Seite und den jeweiligen Eingang. Steigt der Pegel nach einer stabilen leisen Anfangsphase dauerhaft auf mindestens das Vierfache, berücksichtigt die Kalibrierung auch die frühe Lautstärke. Das gilt ebenfalls beim Vorlesen und beim manuellen Pegelcheck.

Bei aktiviertem WAV-Export prüft die App auch kurze digitale Aussetzer mit anschließendem Pegelsprung. Deren Ursache bleibt offen. Die Tonerkennung verwirft betroffene Gesangsfenster, ohne fehlende Töne zu ergänzen.

Die Hinweise in `src/micAnalysis.ts` beruhen auf Signalpegel, übersteuerten Messpunkten, Anteil klarer Tonwerte, Lücken und Tonbewegung. Die App kann eine echte Pause nicht sicher von einem Erkennungsaussetzer unterscheiden. Bei „Ma“ prüft sie nur, ob in jedem Zeitfenster ein Ton erkennbar ist. Für die absolute Genauigkeit braucht es eine unabhängige Referenz.

Der Test schreibt nichts in den Browserspeicher oder ins Stimmprofil. Nur nach aktivierter Aufnahme hält er pro Schritt eine WAV-Datei im Arbeitsspeicher bereit, sofern AudioWorklet verfügbar ist. Der Download ist freiwillig. Beim Wiederholen ersetzt der abgeschlossene Versuch den bisherigen. Beim Verlassen verfallen die Testdaten. Bereits heruntergeladene Dateien bleiben auf dem Gerät.

`APP_URL=http://127.0.0.1:5173/ node tests/mic-browser.mjs /pfad/zum/vocadito-ordner` prüft bei laufendem Vite-Server in Chrome alle sieben Schritte, den Abbruch, die Mikrofonfreigabe und den optionalen Export. Ohne Datensatzpfad verwendet der Test nur generierte Signale.

## Technik und Aufbau

- React und TypeScript mit Vite für die Oberfläche in src/main.tsx. SVG zeigt wenige hundert Messpunkte in skalierbaren Koordinaten. Canvas lohnt sich bei deutlich längeren Verläufen.
- src/audio.ts verwaltet Mikrofon, Analysefenster und den weich ein- und ausgeblendeten Web-Audio-Oszillator. Für einen Ton reicht das aus. Bei mehrstimmigen Begleitungen oder komplexen Zeitrastern Tone.js neu prüfen.
- src/pitchTracker.ts kombiniert YIN und Pitchy. src/pitch.ts enthält die musikalische Umrechnung. tests prüft diese Schicht mit erzeugten Signalen.
- Das bestätigte Stimmprofil, der Übungston und die Trainingsergebnisse bleiben im lokalen Browserspeicher. Messpunkte leben kurz im Arbeitsspeicher. Der optionale Hörvergleich hält nur die aktuelle Aufnahme im Arbeitsspeicher. Kein Backend und keine Synchronisierung.

## Datenmodell

Heute sind Tonhöhen kontinuierliche MIDI-Werte (69 entspricht 440 Hz). Ein Messpunkt enthält Zeit und optional Tonhöhe. Eine Lücke bedeutet keine belastbare Messung. Die Differenz zum Ziel in Hundertsteln eines Halbtons heißt Cent.

Die lokale Einheit enthält optional `learning` mit `version: 1`, Zählern je Fähigkeit, stabilen Zielnoten und einem optionalen Kontrollwert aus Tonhöhe, Übungsart und absoluter Abweichung in Cent. Das ist ein eigenständig validierbarer Datensatz für eine spätere Übernahme. Aus älteren Stunden lassen sich für den Lernpfad vorhandene Hör-, Melodie- und Textresultate ableiten. Beschädigte Zusatzwerte werden beim Laden verworfen, die übrige Stunde bleibt erhalten. Es gibt keine Konten oder Datenbank.

Für eine spätere Datenbank sind getrennte Datensätze mit stabilen IDs vorgesehen.

| Objekt | Inhalt |
|---|---|
| Übung | Typ, Schwierigkeitsgrad, Melodie-ID, Tempo, Verschiebung in Halbtönen |
| Melodie | Quelle, Lizenz, Rechte für Text und Musik, Originaltonart, Ereignisse mit Start und Dauer in Beats, MIDI-Ton und optionaler Silbe |
| Versuch | Übungs-ID, Zeitpunkt, gültiger Zeitanteil, mediane Abweichung, Streuung, Einsatz und Dauer je Note, getrennte Hörantworten |
| Profil | beobachteter und selbst bestätigter bequemer Bereich, Verlauf je Fertigkeit mit Stichprobengröße, Übungsempfehlung und Begründung |

Importe aus MIDI und MusicXML später in dieselben Ereignisse überführen. Eigene Referenzaufnahmen separat mit geprüfter Transkription verknüpfen. Originaldaten unverändert lassen. Für Vorschläge alle Noten um denselben ganzzahligen Betrag verschieben und die zeitgewichteten Abstände außerhalb des Komfortbereichs minimieren. Unpassende Extremtöne separat ausweisen. Bei der Auswertung konstanten Versatz und verbleibende Intervallfehler getrennt berichten.

## Etappen

1. Einzelton im Browser. Vor dem Ausbau reale Stimmen, Lautsprecher und Mobilgeräte prüfen.
2. Geführter Einstieg mit Summen, Komfortabfrage, Hörvergleich, Nachsingen und Halten. Wiederholbarkeit prüfen.
3. Lokales Profil und Verlauf. Erst nach wiederholten Beobachtungen Schwierigkeit anpassen. Tonwechsel, Rhythmus und eine in die eigene Lage versetzte feste Testmelodie ergänzen.
4. Eigene Übungsmelodien mit Passage, Tempo und Tonartwahl. Erst nach individueller Rechteprüfung weitere Werke aufnehmen.
5. Lokaler Hörvergleich im Song-Modus. Später Importe und bei Bedarf freiwillige Synchronisierung.

## Start und Stand

Node 22.21 und npm. Im Verzeichnis stimmraum ausführen.

```sh
npm ci
npm run dev
```

Die ausgegebene localhost-Adresse öffnen. Für Mikrofonzugriff auf einem separaten Smartphone ist HTTPS erforderlich. Der Entwicklungsserver ist für lokale Tests gedacht.

### Geführte Einstufung

Nach Startton und Stimmbereich folgen drei weitere Stationen. Mit einem gespeicherten Startton kannst du die erste Station überspringen.

- Beim Gehörtest vergleichst du sechs Tonpaare und vier Melodiepaare ohne Mikrofon. Erneutes Anhören ist möglich.
- Vier Tonfolgen prüfst du auf „Ma“ in deiner Lage. Nach drei Klicks singst du allein. Die Auswertung trennt das Treffen des Zieltons vom Abstand zwischen zwei stabilen Tönen. Eine über die ganze Folge verschobene Melodie kann also richtige Abstände haben.
- Das Testlied „Hell wird der Tag“ besteht aus vier Zeilen. Die letzte hörst du ohne Tonbalken und siehst deine Tonkurve erst danach. Die App bewertet die Tonhöhe in festen Zeitfenstern. Sie erkennt weder die Aussprache noch die Ursache einer Abweichung.

Bei weniger als drei bestätigten Tönen werden die Aufgaben auf den Rhythmus oder einen einzelnen Tonwechsel begrenzt, sofern ein Bereich gemessen wurde. Ohne ausreichende Messung bleibt die Lage vorläufig. Nach „Anstrengend“ in dieser Runde folgt nur noch der Hörtest.

Die Auswertung in `src/assessment.ts` lässt unklare Signale und ausgelassene Aufgaben offen. Empfehlungen erfordern mindestens drei verwertbare Beobachtungen, Fehler in mindestens zwei Aufgaben und eine Trefferquote unter 75 %. Ab 80 % mit mindestens drei Beobachtungen wird eine Stärke angezeigt. Diese Schwellen sind Übungshilfen. Die letzte Zeile ist eine einzelne Beobachtung. **Jetzt üben** verändert die Wertung nicht. **Im Stimmprofil speichern** übernimmt Startton, Bereichsmessungen und die letzte Auswertung lokal. Tonkurven und Audio der Einstufung werden nicht dauerhaft gespeichert.

Die Chrome-Tests `tests/assessment-browser.mjs` und `tests/placement-browser.mjs` verwenden simulierte Mikrofone. Setze `APP_URL` auf die lokale Vite-Adresse.

### Phase 2A · Persönlicher Startton

Die ausführliche Einstufung erreichst du unter **Stimmanalyse starten**. **Direkt üben** öffnet die Einzeltonübung. **Abbrechen** lässt den bisherigen Ton unverändert.

Der Einstieg enthält drei Übungen mit fünf regulären Durchgängen und bei Bedarf einem Zusatzversuch.

1. Dreimal frei summen oder alternativ „Maaa“ singen. Die blaue Linie zeigt ab dem ersten erkannten Ton drei Sekunden lang die freie Tonhöhe. Nach jedem Versuch stoppt das Mikrofon.
2. Das eigene Wohlgefühl bewerten. Nur angenehme Versuche zählen. Bei unklarer Auswahl gibt es einen vierten Versuch und eine manuelle Wahl.
3. Den Vorschlag anhören und bei „Mmm–Aaa“ sowie „Mama“ oder „Mimi“ ausprobieren. Die Markierung wechselt nach 1,5 Sekunden. Diese Schritte sind optional. Die violetten Balken zeigen das Ziel. Die gesungene Linie wird im Zielband grün. Pro Abschnitt werden die mittleren 900 ms gegen den vorgegebenen Ton geprüft. Bei weniger als 500 ms verwertbarem Signal bleibt die Bewertung offen. Ab 60 % der Messwerte im Band gilt der Abschnitt als getroffen. Zusätzlich vergleicht die App die mittleren Tonhöhen beider Abschnitte. Wortgrenzen und Aussprache werden nicht erkannt.
4. Bei Bedarf die Höhe ändern und mit **Mit diesem Ton üben** bestätigen oder direkt zur Bereichsanalyse wechseln. Die freie Tonwahl ergibt einen Startwert für die Übung. Stimmumfang und Stimmfach bleiben offen.

Die Ablaufsteuerung in `src/Guide.tsx` verwendet dieselbe Audioverarbeitung wie die Tonübung. `src/analysis.ts` prüft verwertbare Zeit, Streuung und Übereinstimmung der Versuche. Die Schwellen im [Konzept](docs/stimmanalyse.md) sind experimentell. Liegen zwei gleichmäßige Nachsingversuche zum selben Ziel auf einem anderen gemeinsamen Ton, steht dieser als zweite Option zur Wahl. Die Rohmesswerte und Antworten aus der Starttonsuche werden verworfen.

### Phase 2B · Bereich und Stimmprofil

Öffne **Stimmprofil** in der Kopfzeile. Wer aus einer älteren Version nur einen Übungston hat, kann ihn hier als Startton bestätigen oder den Einstieg wiederholen. Danach bleibt der Startton beim Ändern des Übungstons erhalten.

1. **Stimmbereich erkunden** beginnt beim Startton. Sing nach jedem Referenzton ein weiches „Maaa“ und schätze die Anstrengung ein. Nach bis zu vier tieferen Halbtönen geht es über die Mitte wieder aufwärts. In weiteren Runden am selben Tag kann man den bereits bestätigten Rand prüfen und bis zu vier neue Nachbartöne erkunden. An einem neuen Tag beginnt die Prüfung wieder bei den direkten Nachbarn.
2. **Nur kurz** beendet die jeweilige Richtung, **Anstrengend** die Runde. Über **Aufhören** kannst du ein Teilergebnis ansehen. Bei einem verfehlten Ziel bleibt dieses offen. Stattdessen zählt der tatsächlich gemessene Ton. Pro Ziel gibt es einen freiwilligen zweiten Versuch bei Unklarheit.
3. **Ergebnis übernehmen** speichert die gültigen Beobachtungen. **Verwerfen** lässt vorhandene Daten unverändert. Unter **Profil löschen** lassen sich Startton und Historie nach Bestätigung entfernen. Der separate Übungston bleibt erhalten.
4. **Heute angenehm** verbindet ausschließlich lückenlos bestätigte Töne rund um den Startton. **Bisher erreicht** zeigt die äußersten beobachteten Töne, einschließlich kurzer Versuche. Ungeprüfte Zwischenstufen bleiben sichtbar. **Wiederholt angenehm** erfordert zwei verschiedene lokale Kalendertage. Nach Anstrengung wird die Empfehlung für diesen Ton ausgesetzt, bis erneut zwei angenehme Tage vorliegen.
5. Tippe auf die Tonfelder, um einzelne Töne zu hören. Unter **Heute üben** kannst du zur Einzeltonübung wechseln oder eine geführte Folge aus Startton, Nachbarton und Startton ausprobieren. Nach dem Stoppen des freien Trainings kannst du eine verwertbare Messung durch die Angabe des Wohlgefühls ins Profil übernehmen.

Die [Konzeptwerte](docs/stimmbereich.md) sind experimentell. `src/rangeAnalysis.ts` prüft den längsten zusammenhängenden Abschnitt nach Abzug von je 150 ms am Anfang und Ende. Mindestens 600 ms gelten als erreicht. Für Komfort sind mindestens 1.200 ms und „Leicht“ erforderlich. Größere Lücken, starke Streuung, unklare Notenzuordnungen und Abweichungen ab elf Halbtönen führen zu keiner Zuordnung. Der Test ermittelt kein physiologisches Maximum.

`src/RangeGuide.tsx` führt durch die Runde. `src/Profile.tsx` und `src/Scale.tsx` zeigen die Ergebnisse. Der lokale Schlüssel `stimmraum.profile.v1` enthält den Startton und bestätigte Messungen mit Datum, Übungsabschnitt, Sollton, gemessenem Ton, Median, Streuung, Dauer und Einschätzung. Keine Synchronisation zwischen Geräten. Beim Löschen der Websitedaten geht das Profil verloren.

### Orientierung zum Stimmfach

Ab fünf zusammenhängenden leichten Tönen mit Messungen auf beiden Seiten des Starttons erscheint ein Vergleich mit [Referenzbereichen der Yale Library](https://yalelibrary.atlassian.net/wiki/spaces/YMD/pages/202030334). Alle Bereiche, die den geprüften Ausschnitt vollständig enthalten, werden gleichwertig angezeigt. Wiederholt angenehme Tonfolgen haben Vorrang. Die Mindestanzahl ist eine Produktentscheidung. Die Tabelle dient der Katalogisierung von Musik und erlaubt keine eindeutige Stimmfachbestimmung.

### Zeile nachsingen

Im **Song-Modus** unter **Zeile nachsingen** eine Zeile auswählen und **Zeile starten** drücken. Das Instrument spielt die komplette Zeile vor. Nach drei Klicks singst du allein. Vor dem Einsatz werden keine Tonhöhen für die Bewertung gesammelt. Anschließend zeigt die App die gesungene Linie und die Rückmeldung für jede Silbe. Unklare Stellen bleiben offen.

**Zeile wiederholen** startet mit demselben Instrumentalbeispiel. Wenn alle Silben getroffen sind, kannst du in der regulären Zeilenübung zur nächsten freigegebenen Zeile weitergehen. Über **Zur Auswahl** kannst du jederzeit die Zeile wechseln. Das Training verändert das Stimmprofil nicht. Der Test `node tests/echo-browser.mjs` prüft mit simuliertem Audio die Reihenfolge, einen zu tiefen Ton, Wiederholung, Fortschritt und Abbruch auf dem lokalen Server an Port 5187 oder unter `APP_URL`.

### Hörvergleich im Song-Modus

Vor dem Start kannst du **Gesang für den Hörvergleich aufnehmen** ausschalten. Bei aktivierter Option zeichnet die App während der Gesangsphase den Mikrofoneingang in Mono auf, einschließlich hörbarer Umgebungsgeräusche. Die Aufnahme beginnt am ersten Zielton nach dem Countdown und endet mit dem letzten Balken. Beim gemeinsamen Singen mit Klavier können Lautsprecher ins Mikrofon übersprechen. Für den direkten Vergleich am besten **Zeile nachsingen** mit Kopfhörern nutzen.

Nach dem Versuch kannst du **Meine Stimme**, das gewählte Instrument oder **Vergleichen** wählen. Der Vergleich spielt erst das Instrument, nach einer kurzen Pause deine Stimme. Über die Abschnittsauswahl lassen sich auch einzelne Zeilen und Wortzeitfenster anhören. Das ist keine Spracherkennung. Bei einem späten Einsatz kann ein Wort über die Zeitgrenze hinausragen.

Die Aufnahme bleibt im Arbeitsspeicher des Browsers. **Aufnahme löschen**, ein neuer Versuch oder das Verlassen der Auswertung verwirft sie. Keine Audiodaten im Stimmprofil, im Browserspeicher oder auf einem Server. Ohne AudioWorklet bleibt die Tonanalyse verfügbar. Die Zeitsteuerung folgt der AudioContext-Uhr. Die Latenz der realen Audiogeräte wird nicht automatisch kompensiert.

Der lokale Chrome-Test `node tests/compare-browser.mjs` prüft mit synthetischen Testfrequenzen den Aufnahmezeitraum, den Wechsel von Klavier zu Stimme, die Wiedergabe eines Wortes sowie Löschen und Deaktivieren der Aufnahme. Wie beim Zeilentest lässt sich `APP_URL` setzen.

### Gemeinsame Gesangsansicht

Die violetten Balken bewegen sich von rechts zur festen Zeitmarke. Ihre Höhe gibt den Zielton an, ihre Länge die Dauer. Die grüne Linie zeigt Treffer, Orange markiert Abweichungen. Bei fehlendem Signal bleibt eine Lücke. Die geführte Messung beginnt mit dem ersten klaren Ton. Nach dem Versuch zeigt die Ansicht die komplette Phrase. Das freie Summen hat keine Tonvorgabe.

Unter **Stimmprofil → Tonfolge üben** kannst du weiterhin jeden Ton einzeln bewerten. Wähle **Am Stück singen**, um alle drei Töne im Zusammenhang zu hören und dann mit je 1,5 Sekunden auf „Ma“ nachzusingen. Die drei Abschnitte werden getrennt ausgewertet. Das Feedback dieser Variante wird nicht im Profil gespeichert. Die Tonfolge wird angeboten, sobald der Startton und ein direkter Nachbar heute für Übungen freigegeben sind.

`src/timeline.ts` definiert die Zeitpositionen und `src/PitchLane.tsx` zeichnet Balken und Messwerte. Die Audiowiedergabe der Folge verwendet denselben Zeitplan. Der Beginn des Gesangs wird nicht als Rhythmustest bewertet.

### Song-Modus · Hell wird der Tag

Öffne **Song-Modus** auf der Startseite. Das eigene Übungslied besteht aus vier Zeilen mit je vier einsilbigen Wörtern und drei verschiedenen Tonhöhen. **Vorspielen** spielt die Melodie mit synthetischen Klaviertönen ohne Mikrofon. Zum Üben kannst du auch eine einzelne Zeile auswählen.

**Mitsingen** startet mit einem Klavierton und drei Klicks im Liedtempo. Beim Ablauf des sichtbaren Countdowns beginnt das erste Wort. Alternativ wartet die App zunächst auf ein gleichmäßiges „Ah“. Ohne Profil dient der gehörte Ton als Orientierung für die Tonlage. Mit Profil löst das „Ah“ nur den Start aus. Der Liedtakt läuft bei ausgelassenen Wörtern weiter. Jeder Schlag dauert 1,2 Sekunden. Das letzte Wort einer Zeile dauert zwei Schläge. Zwischen den Zeilen bleibt ein Schlag zum Atmen.

Die App verschiebt alle Noten um denselben Abstand. Sie berücksichtigt die Dauer der Töne, den Startton und den bestätigten Komfortbereich. Ohne ausreichende Messungen dient der Startton oder der aktuelle Übungston als Ausgangspunkt. Mit − und + lässt sich die Tonart um Halbtöne ändern. Der Song verändert das Stimmprofil nicht.

Klavierhilfe und Zeitmarke nutzen die Uhr des Audiokontexts. Bei Tönen ab einer Sekunde fließen die ersten 400 ms und die letzten 100 ms nicht in die Bewertung ein. Für kürzere Silben bewerten wir die Zeit zwischen 40 und 90 Prozent ihrer Dauer. Ein einzelner Messpunkt reicht nie aus. So mindert die App den Einfluss des kurzen Klaviertons und der Tonwechsel. Verwende Kopfhörer, da Nachhall und Lautsprecherton die Messung trotzdem beeinflussen können. Die App bewertet die Tonhöhe in Wortzeitfenstern. Sie erkennt weder Text noch Aussprache. Unklare Zeitfenster bleiben offen. Nach dem Durchlauf lässt sich eine schwierige Zeile gezielt wiederholen.

Der lokale Test `node tests/song-browser.mjs` läuft bei gestartetem Entwicklungsserver (Standard für diesen Test ist Port 5187, alternativ `APP_URL=http://127.0.0.1:5173/ node tests/song-browser.mjs`). Er prüft Vorspielen, das ganze Lied, den Start per Stimme, Abbruch, Zeilenwiederholung sowie Stille über einen simulierten Mikrofonstream.

### Einzeltontraining

Die Übung aus Phase 1 bleibt separat verfügbar. Zielton C2 bis C6, Referenzton 1,4 Sekunden, danach 400 ms Wartezeit. Das Diagramm zeigt fünf Sekunden mit einer festen Zeitmarke und ungefähr zweieinhalb Halbtönen in beide Richtungen. Der Startwert C4 ist frei änderbar und keine persönliche Empfehlung. Eine definierte Haltedauer wird noch nicht bewertet.

### Prüfungen

- `npm test` prüft synthetische Töne mit Obertönen bei 44,1 und 48 kHz, Stille, schwache Signale, Rauschen und Feedbackgrenzen sowie Tonvorschläge, Ausreißer, Lücken und Abschnittsvergleiche.
- `npm run build` prüft TypeScript und erstellt dist.
- `node tests/browser.mjs` benötigt installiertes Chrome und einen laufenden Vite-Server auf http://127.0.0.1:5173/. Der Test ersetzt getUserMedia durch einen synthetischen Web-Audio-Stream. Er prüft Abspielstatus, Treffer, beide Korrekturrichtungen, Stille, Stopp, verweigerten Zugriff und Seitenbreite. Außerdem durchläuft er die Stimmanalyse mit 196 Hz, prüft den Vorschlag G3, die Bestätigung, den Abbruch und die Freigabe des Mikrofons. Screenshots werden unter /tmp abgelegt.

- `node tests/range-browser.mjs` nutzt dieselbe Testumgebung. Geprüft werden die Beispielrunde, verweigerte Berechtigung, Wiederholung, Speicherung, Neuladen, drei Fensterbreiten, Tonfolge, Trainingseintrag, Verwerfen und Löschen. Für beide Tests lässt sich `APP_URL` auf die Produktionsvorschau setzen.

- `node tests/lane-browser.mjs` prüft die feste Zeitmarke, bewegte Balken, eine zusammenhängende Folge mit drei simulierten Tönen, die Auswertung sowie den Abbruch ohne Profileintrag.

### Grenzen und nächster Praxistest

Aufgezeichnete Stimmen wurden lokal getestet. Ein Praxistest mit physischem Mikrofon steht noch aus. Klangqualität der Wiedergabe und tatsächliche Latenz wurden nicht gemessen. Mit Kopfhörern und danach Lautsprechern prüfen, ob der Referenzton in die Messung gerät. Ruhiges Summen, verschiedene Lagen, Absätze, Vibrato, Hintergrundgeräusche und Gerätewechsel testen. Auf iOS und Android Berechtigungen und Unterbrechungen separat prüfen.

Alle 40 ms schätzt YIN die Tonhöhe zwischen 65 und 1100 Hz. Pitchy prüft mögliche Oktavfehler. Ab neun Halbtönen Sprung braucht es eine zweite Bestätigung. Ein grauer Punkt zeigt einen unsicheren Wert ohne Bewertung. Die Abweichung zum Ziel erscheint in Cent. Für den gehaltenen Ton müssen mindestens 60 % der verwerteten Werte den Ton stützen. ±35 Cent gelten als Treffer. Vibrato kann die Grenze überschreiten. Mehrere Stimmen, Musik und gleichmäßiges Brummen können falsche oder um eine Oktave verschobene Werte liefern. Die App erkennt keine Klangquelle und stellt keine Diagnosen.

### Tonerkennung mit annotiertem Gesang testen

[Phase 3L · Schnellere Tonwechsel und Einsätze](docs/tonerkennung-3l.md) beschreibt die aktuelle Tonerkennung, die getrennte Prüfung mit 21 Stimmen und den Vorher-Nachher-Vergleich auf allen drei Datensätzen. Das Gesangsfenster reagiert schneller auf Veränderungen. Der Sprechmodus, die Tonziele und die Toleranz von ±35 Cent blieben unverändert.

[Phase 3K · Stimmanalyse mit 1.048 Gesangsspuren](docs/stimmanalyse-3k.md) vergleicht Einsätze, Tonwechsel, unterschiedliche Tonhöhen, Begleitmusik und das Feedback der Übungen mit Referenzdaten. Die Anleitung zum lokalen Wiederholen und die drei Ergebnisdateien sind dort verlinkt.

[Phase 3B.2 · Erste Kombination mit YIN und Pitchy](docs/tonerkennung-hybrid.md) mit Messungen zu Einsätzen, kurzen Noten und Störgeräuschen.

[Phase 3B.1 · Vergleich von Pitchy, YIN, pYIN und CREPE Tiny](docs/tonerkennung-vergleich.md) mit Messergebnissen und Anleitung zur Reproduktion.

[Kurzanleitung zum Praxistest mit echten Stimmen](docs/praxistest.md)

Der optionale lokale Test verwendet [vocadito v3 von Bittner, Pasalo, Bosch, Meseguer Brocal und Rubinstein](https://zenodo.org/records/5578807) (CC BY 4.0). Das Archiv separat entpacken und FFmpeg bereitstellen. Die WAV-Dateien werden lokal für die Analyse in Mono bei 48 kHz gewandelt. Das Repository enthält keine Aufnahmen.

```sh
node --experimental-strip-types tests/vocadito.mjs /pfad/zum/entpackten/ordner odd
node --experimental-strip-types tests/vocadito.mjs /pfad/zum/entpackten/ordner all
APP_URL=http://127.0.0.1:5173/ node tests/voices-browser.mjs /pfad/zum/entpackten/ordner
```

Der Ordner muss Audio und Annotations enthalten. Die 20 geraden IDs dienten zum Einstellen der Parameter, die 20 ungeraden zur getrennten Prüfung. In Anlehnung an [mir_eval](https://mir-eval.readthedocs.io/latest/api/melody.html) werden korrekte Tonhöhe, ausgelassene Messpunkte und Fehlalarme getrennt ausgewertet. Für den Vorher-Nachher-Vergleich gilt jeweils der gleiche Zeitstempel am Ende des Audiopuffers ohne nachträgliche Latenzkorrektur. Die zusätzliche Ausgabe „center“ berücksichtigt die Mitte des kurzen Analysefensters. Die Angaben beziehen sich auf Zeitpunkte im Abstand von 40 ms, nicht auf vollständig gesungene Noten.

| Ungerade IDs, Ausgabe „live“ | Phase 3B.1 | Phase 3B.2 |
|---|---:|---:|
| Innerhalb ±35 Cent von 7.469 stimmhaften Zeitpunkten | 72,50 % | 80,09 % |
| Innerhalb ±50 Cent | 75,24 % | 84,00 % |
| Fehlende Erkennung bei vorhandener Stimme | 22,47 % | 12,81 % |
| Falsche Tonmeldung bei 3.487 Zeitpunkten ohne Grundton | 5,62 % | 4,82 % |
| Oktavfehler nahe ±1.200 Cent (±50) | 0,07 % | 0,07 % |
| Median des absoluten Fehlers bei erkannten stimmhaften Punkten | 7,68 Cent | 7,90 Cent |

Die kürzere Verzögerung beeinflusst besonders schnelle Wechsel. Die Gesamtwerte sind keine Genauigkeitsgarantie. Oktavfehler bleiben möglich. Der Test prüft die Grundfrequenzschätzung am aufgezeichneten Signal, keine Stimmfächer oder Mikrofonhardware. Zusätzlich auf echten Geräten mit einer bekannten Referenz bei 44,1 und 48 kHz, leisen und kräftigen Stimmen, Vibrato, Silbenwechseln und Raumgeräuschen überprüfen.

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
