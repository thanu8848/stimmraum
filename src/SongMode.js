import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useRef, useState, useMemo } from "react";
import { ArrowLeft, Mic, Volume2, Square } from "lucide-react";
import { Studio } from "./audio";
import Compare from "./Compare";
import PitchLane from "./PitchLane";
import { nameOf, direction } from "./pitch";
import { measure } from "./rangeAnalysis";
import { echoClock, lineAdvice, fitSong, lines, melody, songResult, countInterval, } from "./song";
import { atTime } from "./timeline";
import "./song.css";
export default function Song({ profile, target, back, }) {
    const [studio] = useState(() => new Studio());
    const [phase, setPhase] = useState("ready");
    const [now, setNow] = useState(0);
    const [echo, setEcho] = useState(false);
    const [tries, setTries] = useState(1);
    const [line, setLine] = useState();
    const [trace, setTrace] = useState([]);
    const [error, setError] = useState("");
    const [record, setRecord] = useState(true);
    const [take, setTake] = useState();
    const [captureError, setCaptureError] = useState(false);
    const [guide, setGuide] = useState(true);
    const [warm, setWarm] = useState(false);
    const [anchor, setAnchor] = useState();
    const [offset, setOffset] = useState(0);
    const token = useRef(0), timer = useRef(undefined);
    const fit = useMemo(() => fitSong(profile, anchor ?? target), [profile, anchor, target]);
    const base = fit.base + offset;
    const cues = useMemo(() => melody(base, line), [base, line]);
    const active = atTime(cues, now);
    const current = cues[active];
    const next = cues.find((c) => c.start > now);
    const singing = phase === "sing", preview = phase === "preview", done = phase === "result";
    const busy = phase !== "ready" && !done;
    const row = current?.row ?? next?.row ?? cues.at(-1).row;
    const first = cues[0];
    const summary = done ? songResult(cues, trace) : [];
    const attempt = summary.filter((r) => r.verdict !== "Unklar");
    const hits = attempt.filter((r) => r.verdict === "Getroffen").length;
    const passed = summary.length === 4 && hits === 4;
    const difficult = attempt.find((r) => r.verdict !== "Getroffen");
    const note = trace.at(-1)?.note;
    const blocked = cues.some((c) => fit.blocked.has(c.note));
    const outside = cues.some((c) => !fit.safe.includes(c.note));
    function stop() {
        token.current++;
        window.clearInterval(timer.current);
        studio.stop();
        timer.current = undefined;
    }
    function reset(message = "") {
        stop();
        setTake(undefined);
        setCaptureError(false);
        setError(message);
        setTrace([]);
        setNow(0);
        setPhase("ready");
    }
    useEffect(() => {
        const hide = () => {
            if (document.hidden && timer.current !== undefined)
                reset("Unterbrochen. Starte erneut, wenn du bereit bist.");
        };
        document.addEventListener("visibilitychange", hide);
        return () => {
            stop();
            document.removeEventListener("visibilitychange", hide);
        };
    }, [studio]);
    function pickLine(n) {
        setLine(n);
        setTries(1);
        reset();
    }
    async function run(listenOnly, selected = line) {
        reset();
        const id = token.current;
        window.scrollTo(0, 0);
        const samples = [];
        let clock;
        let starting = false;
        const failure = () => {
            if (id === token.current)
                reset("Prüfe Mikrofon, Zugriffsrechte und Audioausgabe.");
        };
        async function begin(key) {
            if (starting || id !== token.current)
                return;
            starting = true;
            const score = melody(key, selected);
            const end = score.at(-1).start + score.at(-1).duration;
            clock = await studio.song(score, listenOnly, guide, echo, record);
            if (!clock || id !== token.current)
                return;
            window.clearInterval(timer.current);
            setPhase(listenOnly || echo ? "preview" : "sing");
            setNow(echo && !listenOnly ? 0 : clock());
            timer.current = window.setInterval(async () => {
                if (id !== token.current || !clock)
                    return;
                const time = clock();
                const clockState = echo && !listenOnly
                    ? echoClock(time, score)
                    : { listening: false, display: time };
                setNow(clockState.display);
                if (echo && !listenOnly)
                    setPhase(clockState.listening ? "preview" : "sing");
                if (time >= end) {
                    window.clearInterval(timer.current);
                    if (record && !listenOnly) {
                        const audio = await studio.finishTake();
                        if (id !== token.current)
                            return;
                        setTake(audio);
                        setCaptureError(!audio);
                    }
                    stop();
                    setNow(0);
                    setPhase(listenOnly ? "ready" : "result");
                }
            }, 32);
        }
        try {
            if (listenOnly) {
                setPhase("preview");
                await begin(base);
                return;
            }
            setPhase("permission");
            timer.current = window.setTimeout(() => {
                if (id === token.current)
                    reset("Kein Zugriff. Erlaube das Mikrofon und versuche es erneut.");
            }, 30000);
            const tuning = [];
            const ok = await studio.start((n, previewNote) => {
                if (id !== token.current)
                    return;
                if (!clock) {
                    if (echo || !warm || starting)
                        return;
                    const time = performance.now();
                    tuning.push({ time, note: n });
                    while (tuning[0].time < time - 1500)
                        tuning.shift();
                    const heard = measure(tuning, n === undefined ? target : Math.round(n));
                    if (heard && heard.duration >= 800) {
                        const key = profile.start
                            ? base
                            : fitSong(profile, heard.note).base + offset;
                        if (key < 36 || key > 80) {
                            reset("Wähle die automatische Tonlage.");
                            return;
                        }
                        setAnchor(heard.note);
                        void begin(key).catch(failure);
                    }
                    return;
                }
                const time = clock();
                if (time < 0)
                    return;
                const c = cues[atTime(cues, time)];
                const valid = c && (echo || !guide || time - c.start >= 380);
                samples.push({
                    time,
                    note: valid ? n : undefined,
                    preview: valid ? previewNote : undefined,
                });
                setTrace([...samples]);
            }, failure);
            if (!ok || id !== token.current)
                return;
            window.clearTimeout(timer.current);
            if (warm && !echo) {
                setPhase("warmup");
                timer.current = window.setTimeout(() => reset("Kein stabiler Ton. Versuche ein gleichmäßiges „Ah“ oder starte direkt."), 9000);
            }
            else
                await begin(base);
        }
        catch {
            failure();
        }
    }
    const count = Math.ceil(-now / countInterval);
    const counting = singing && now < 0 && count <= 3;
    const headline = phase === "permission"
        ? "Mikrofon erlauben …"
        : phase === "warmup"
            ? "Sing ein ruhiges „Ah“ für zwei Sekunden"
            : now < 0 && !preview
                ? count > 3
                    ? "Hör auf " + nameOf(first.note) + " · gleich geht’s los"
                    : count + " · gleich „" + first.label + "“"
                : current
                    ? (preview ? "Hör zu" : "Sing") +
                        " · " +
                        current.label +
                        " · " +
                        nameOf(current.note) +
                        " · " +
                        (Math.ceil((current.start + current.duration - now) / 100) / 10)
                            .toFixed(1)
                            .replace(".", ",") +
                        " s"
                    : "Atempause";
    const change = next && current
        ? next.note > current.note
            ? "höher"
            : next.note < current.note
                ? "tiefer"
                : "gleich hoch"
        : "";
    return (_jsxs("main", { className: "song", children: [_jsxs("div", { className: "songTop", children: [_jsxs("button", { onClick: () => {
                            stop();
                            back();
                        }, children: [_jsx(ArrowLeft, { size: 17 }), "Training"] }), _jsx("label", { children: "SONG-MODUS" })] }), _jsxs("article", { children: [_jsx("small", { children: "Eigenes \u00DCbungslied \u00B7 4 Zeilen \u00B7 3 Tonh\u00F6hen" }), _jsx("h1", { children: "Hell wird der Tag" }), !busy && !done && (_jsxs("div", { className: "practiceModes", children: [_jsx("button", { "aria-pressed": !echo, onClick: () => {
                                    setEcho(false);
                                    pickLine();
                                }, children: "Mit Klavier" }), _jsx("button", { "aria-pressed": echo, onClick: () => {
                                    setEcho(true);
                                    pickLine(line ?? 0);
                                }, children: "Zeile nachsingen" })] })), echo && (_jsxs("small", { className: "roundInfo", children: ["Zeile ", (line ?? 0) + 1, " von ", lines.length, " \u00B7 Versuch ", tries, " \u00B7", " ", done
                                ? "Auswertung"
                                : preview
                                    ? "1. Zuhören"
                                    : singing && now < 0
                                        ? "2. Einzählen"
                                        : singing
                                            ? "3. Nachsingen"
                                            : "Hören und nachsingen"] })), done ? (_jsxs(_Fragment, { children: [_jsx("h2", { children: attempt.length
                                    ? hits +
                                        " von " +
                                        attempt.length +
                                        " messbaren Wörtern getroffen"
                                    : "Keine klaren Töne erkannt" }), _jsx("p", { children: echo
                                    ? passed && line === lines.length - 1
                                        ? "Alle vier Töne der letzten Zeile getroffen. Probier das ganze Lied aus."
                                        : lineAdvice(summary)
                                    : !attempt.length
                                        ? "Prüfe den Mikrofonabstand und sing eine Zeile nach."
                                        : difficult
                                            ? "Bei „" +
                                                difficult.label +
                                                "“ in Zeile " +
                                                (difficult.row + 1) +
                                                " " +
                                                {
                                                    "Zu hoch": "etwas tiefer einsetzen.",
                                                    "Zu tief": "etwas höher einsetzen.",
                                                    Kurz: "den Ton länger halten.",
                                                    Schwankend: "den Ton ruhiger halten.",
                                                }[difficult.verdict]
                                            : attempt.length === summary.length
                                                ? "Alle Töne getroffen. Probier es ohne Klavierhilfe."
                                                : "Einige Wörter blieben offen. Wiederhole die Zeile in Ruhe." }), echo && (_jsx(PitchLane, { cues: cues, samples: trace, live: false, songReview: true })), _jsx("div", { className: "wordResults", children: summary.map((c) => (_jsxs("div", { className: c.verdict === "Getroffen" ? "correct" : "", children: [_jsx("strong", { children: c.label }), nameOf(c.note), " \u00B7 ", c.verdict] }, c.start))) }), take && (_jsx(Compare, { cues: cues, take: take, discard: () => setTake(undefined) })), captureError && (_jsx("small", { children: "Die Aufnahme war in diesem Browser nicht verf\u00FCgbar. Deine Auswertung bleibt erhalten." })), _jsx("small", { children: "Die Auswertung vergleicht die Tonh\u00F6he im Zeitfenster jedes Wortes. Unklare Stellen z\u00E4hlen nicht." }), _jsxs("div", { className: "buttons", children: [echo && (_jsxs(_Fragment, { children: [passed &&
                                                line !== undefined &&
                                                line < lines.length - 1 &&
                                                !melody(base, line + 1).some((c) => fit.blocked.has(c.note)) && (_jsx("button", { className: "start", onClick: () => {
                                                    const n = line + 1;
                                                    setLine(n);
                                                    setTries(1);
                                                    void run(false, n);
                                                }, children: "N\u00E4chste Zeile" })), passed && line === lines.length - 1 && (_jsx("button", { className: "start", onClick: () => {
                                                    setEcho(false);
                                                    pickLine();
                                                }, children: "Ganzes Lied \u00FCben" })), _jsx("button", { className: passed ? "hear" : "start", onClick: () => {
                                                    setTries((t) => t + 1);
                                                    void run(false);
                                                }, children: "Zeile wiederholen" }), _jsx("button", { onClick: () => pickLine(line), children: "Zur Auswahl" })] })), difficult && line === undefined && (_jsxs("button", { className: "start", onClick: () => {
                                            setLine(difficult.row);
                                            reset();
                                        }, children: ["Zeile ", difficult.row + 1, " \u00FCben"] })), !echo && _jsx("button", { onClick: () => reset(), children: "Noch einmal" })] })] })) : (_jsxs(_Fragment, { children: [!busy && (_jsxs(_Fragment, { children: [_jsxs("div", { className: "songKey", children: [_jsx("button", { disabled: base <= 36, "aria-label": "Lied tiefer", onClick: () => setOffset(offset - 1), children: "\u2212" }), _jsxs("div", { children: [_jsxs("strong", { children: [nameOf(base), " \u2013 ", nameOf(base + 4)] }), _jsx("small", { children: offset
                                                            ? "Manuell verschoben"
                                                            : anchor && !profile.start
                                                                ? "Dein Einsington"
                                                                : fit.source })] }), _jsx("button", { disabled: base >= 80, "aria-label": "Lied h\u00F6her", onClick: () => setOffset(offset + 1), children: "+" })] }), offset !== 0 && (_jsx("button", { className: "link", onClick: () => setOffset(0), children: "Zur automatischen Tonlage" })), _jsx("small", { children: blocked
                                            ? "Ein Ton war zuletzt anstrengend. Verschiebe das Lied oder pausiere."
                                            : outside
                                                ? "Vorschlag zum Ausprobieren. Noch nicht alle Töne sind als angenehm bestätigt."
                                                : "Die Töne liegen in deinem bestätigten Komfortbereich." }), _jsxs("div", { className: "linePick", children: [!echo && (_jsx("button", { "aria-pressed": line === undefined, onClick: () => setLine(undefined), children: "Ganzes Lied" })), lines.map((_, i) => (_jsx("button", { "aria-label": "Zeile " + (i + 1), "aria-pressed": line === i, onClick: () => pickLine(i), children: i + 1 }, i)))] })] })), _jsx("div", { className: "lyrics", children: lines.map((words, r) => (line === undefined || line === r) && (_jsx("div", { className: row === r ? "leadLine" : "", children: words.map((w, i) => (_jsx("span", { className: (singing || preview) &&
                                            current?.row === r &&
                                            current.label === w
                                            ? "currentWord"
                                            : "", children: w }, i))) }, r))) }), busy ? (_jsxs(_Fragment, { children: [record && singing && now >= 0 && (_jsx("small", { className: "rec", children: "\u25CF Aufnahme l\u00E4uft" })), _jsx("strong", { className: "call", role: "status", children: headline }), counting && (_jsx("div", { className: "countBar", "aria-hidden": "true", children: _jsx("i", { style: {
                                                width: Math.min(100, (-now * 100) / (3 * countInterval)) +
                                                    "%",
                                            } }) })), _jsx(PitchLane, { cues: cues, samples: trace, live: singing, songTime: now }), _jsx("div", { className: "advice", children: singing && current
                                            ? note !== undefined
                                                ? nameOf(note) + " · " + direction(note - current.note)
                                                : !echo && guide && now - current.start < 380
                                                    ? "Klavier · " + nameOf(current.note)
                                                    : trace.at(-1)?.preview !== undefined
                                                        ? "Ton noch unsicher"
                                                        : "Kein klarer Ton"
                                            : preview
                                                ? "Hör dir die Melodie an"
                                                : now < 0
                                                    ? "Dein Einsatz nach drei Klicks"
                                                    : "Kurz Luft holen" }), next && (_jsxs("small", { children: ["Danach \u201E", next.label, "\u201C \u00B7 ", nameOf(next.note), " ", change] })), _jsxs("button", { onClick: () => reset(), children: [_jsx(Square, { size: 15 }), "Stoppen"] })] })) : (_jsxs(_Fragment, { children: [echo ? (_jsx("p", { children: "H\u00F6r dir die Zeile auf dem Klavier an. Nach drei Klicks singst du sie allein nach. Die Balken zeigen dir die H\u00F6he und Dauer jedes Tons." })) : (_jsxs(_Fragment, { children: [_jsxs("div", { className: "checks", children: [_jsxs("label", { children: [_jsx("input", { type: "checkbox", checked: guide, onChange: (e) => setGuide(e.target.checked) }), "Kurzer Klavierton bei jedem Wort"] }), _jsxs("label", { children: [_jsx("input", { type: "checkbox", checked: warm, onChange: (e) => setWarm(e.target.checked) }), "Mit einem gesungenen \u201EAh\u201C starten"] })] }), _jsxs("p", { children: [warm ? "Sing zuerst ein gleichmäßiges „Ah“. " : "", "H\u00F6r auf den ersten Klavierton. Nach dem Countdown singst du \u201E", first.label, "\u201C. Verwende am besten Kopfh\u00F6rer."] })] })), _jsxs("div", { className: "checks takeOption", children: [_jsxs("label", { children: [_jsx("input", { type: "checkbox", checked: record, onChange: (e) => setRecord(e.target.checked) }), "Gesang f\u00FCr den H\u00F6rvergleich aufnehmen"] }), record && (_jsx("small", { children: "Nur lokal bis zum n\u00E4chsten Versuch oder Verlassen der Auswertung. Kopfh\u00F6rer vermeiden Klavierklang in deiner Aufnahme." }))] }), error && _jsx("p", { role: "alert", children: error }), _jsxs("div", { className: "buttons", children: [_jsxs("button", { className: "hear", onClick: () => run(true), children: [_jsx(Volume2, { size: 18 }), "Vorspielen"] }), _jsxs("button", { className: "start", disabled: blocked, onClick: () => run(false), children: [_jsx(Mic, { size: 18 }), echo ? "Zeile starten" : "Mitsingen"] })] })] }))] }))] })] }));
}
