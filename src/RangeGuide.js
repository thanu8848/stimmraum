import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
import { Mic } from "lucide-react";
import { Studio } from "./audio";
import { nameOf } from "./pitch";
import { assessSequence } from "./analysis";
import { advance, measure, easy, today, summarize, } from "./rangeAnalysis";
import { sequence } from "./timeline";
import PitchLane from "./PitchLane";
import { Scale } from "./Scale";
export default function RangeGuide({ start, history, finish, skip, neighbor, }) {
    const [studio] = useState(() => new Studio());
    const generation = useRef(0);
    const [pos, setPos] = useState({
        stage: "Startton",
        target: start,
        steps: 0,
    });
    const [together, setTogether] = useState(false);
    const [demoStart, setDemoStart] = useState();
    const [rows, setRows] = useState([]);
    const [mode, setMode] = useState(neighbor ? "ready" : "intro");
    const [retry, setRetry] = useState(false);
    const [message, setMessage] = useState("");
    const [trace, setTrace] = useState([]);
    const [number, setNumber] = useState(1);
    const known = summarize(history, start).training;
    const max = 2 +
        Math.min(4, start - 36) +
        Math.min(4, 84 - start) +
        Number(known.some((n) => n < start)) +
        Number(known.some((n) => n > start));
    const [reading, setReading] = useState();
    const [outcome, setOutcome] = useState("retry");
    const { stage, target } = pos;
    const melody = [start, neighbor ?? start, start];
    const cues = together
        ? sequence(melody, ["Ma", "Ma", "Ma"], 1500)
        : sequence([target], ["Maaa"], 2500);
    const results = together && mode === "review"
        ? assessSequence(trace, melody, 1500)
        : undefined;
    const busy = mode === "playing" || mode === "permission" || mode === "listen";
    const center = stage === "Startton" || stage === "Zurück zur Mitte";
    function stop() {
        generation.current++;
        setDemoStart(undefined);
        studio.stop();
    }
    function interrupt(text) {
        stop();
        setMessage(text);
        setMode("ready");
    }
    useEffect(() => {
        function hide() {
            if (document.hidden && busy)
                interrupt("Unterbrochen. Der Versuch wurde verworfen.");
        }
        document.addEventListener("visibilitychange", hide);
        return () => document.removeEventListener("visibilitychange", hide);
    }, [busy]);
    useEffect(() => () => {
        generation.current++;
        studio.stop();
    }, [studio]);
    function end(text) {
        stop();
        setMode("end");
        setMessage(text);
    }
    function next(pass) {
        if (neighbor) {
            if (!pass || pos.steps >= 2) {
                end("Die Tonfolge ist beendet.");
                return;
            }
            setPos({
                stage: "Startton",
                steps: pos.steps + 1,
                target: pos.steps === 0 ? neighbor : start,
            });
            setRetry(false);
            setMode("ready");
            setMessage("");
            return;
        }
        const nextPos = advance(start, pos, pass);
        if (!nextPos) {
            end(center
                ? "Dein Startton war heute nicht sicher bestätigt. Mach eine Pause."
                : "Deine Runde ist abgeschlossen.");
            return;
        }
        // On later rounds recheck the contiguous edge before exploring four new notes.
        if (center) {
            const known = summarize(history, start).training;
            const edge = nextPos.stage === "Tiefer" ? known[0] : known.at(-1);
            if (edge !== undefined && edge !== start) {
                nextPos.target = edge;
                nextPos.steps = 0;
            }
        }
        setNumber((n) => n + 1);
        setPos(nextPos);
        setRetry(false);
        setMode("ready");
        setMessage("");
    }
    function assess(rating) {
        if (!reading)
            return;
        const o = {
            ...reading,
            rating,
            stage: neighbor ? "Training" : stage,
            target,
            day: today(),
        };
        setRows((prev) => [...prev, o]);
        if (rating === "Anstrengend") {
            end("Mach eine Pause. Wir beenden die Runde hier.");
            return;
        }
        const hit = o.note === target;
        const brief = rating === "Nur kurz" || o.duration < 1200;
        setOutcome(brief ? "close" : hit && easy(o) ? "pass" : "retry");
        setMessage(!hit
            ? "Gehört wurde " +
                nameOf(o.note) +
                ". " +
                nameOf(target) +
                " bleibt offen."
            : brief
                ? "Ton erreicht. Für heute lassen wir es in dieser Lage dabei."
                : rating === "Unsicher"
                    ? "Ton erreicht. Ob er sich bequem anfühlt, bleibt offen."
                    : "Du hast " +
                        nameOf(target) +
                        " getroffen und als leicht bewertet.");
        setMode("review");
    }
    function unclear() {
        stop();
        setMode("review");
        setOutcome("retry");
        setMessage("Kein eindeutiger Ton. Prüfe den Abstand zum Mikrofon. Dieser Versuch bleibt offen.");
    }
    async function listen() {
        const id = ++generation.current;
        setMessage("");
        setTrace([]);
        setMode("playing");
        setReading(undefined);
        try {
            if (together)
                await studio.playSequence(cues, setDemoStart);
            else
                await studio.play(target);
            if (id !== generation.current)
                return;
            setDemoStart(undefined);
            setMode("permission");
            let first, waiting;
            const frames = [];
            const ok = await studio.start((note, preview) => {
                if (id !== generation.current)
                    return;
                const now = performance.now();
                waiting ??= now;
                if (first === undefined) {
                    if (note === undefined) {
                        if (now - waiting >= 5000)
                            unclear();
                        return;
                    }
                    first = now;
                }
                const time = now - first;
                frames.push({ time, note, preview });
                setTrace([...frames]);
                if (time < (together ? 4500 : 2500))
                    return;
                if (together) {
                    stop();
                    const scores = assessSequence(frames, melody, 1500);
                    const misses = scores.findIndex((s) => s?.verdict !== "Getroffen");
                    const message = misses < 0
                        ? "Alle drei Töne getroffen."
                        : !scores[misses]
                            ? "Ton " +
                                (misses + 1) +
                                " war nicht klar zu hören. Sing die Silbe etwas länger."
                            : scores[misses]?.verdict === "Schwankend"
                                ? "Halte Ton " + (misses + 1) + " gleichmäßiger."
                                : "Sing Ton " +
                                    (misses + 1) +
                                    " beim nächsten Mal etwas " +
                                    (scores[misses]?.verdict === "Zu tief"
                                        ? "höher."
                                        : "tiefer.");
                    setMessage(message);
                    setMode("review");
                    return;
                }
                const value = measure(frames, target);
                if (!value) {
                    unclear();
                    return;
                }
                stop();
                setReading(value);
                setMode("rate");
            }, () => {
                if (id === generation.current)
                    interrupt("Mikrofon getrennt. Bitte erneut versuchen.");
            });
            if (ok && id === generation.current)
                setMode("listen");
        }
        catch (e) {
            if (id === generation.current)
                interrupt(e instanceof Error && e.name === "NotAllowedError"
                    ? "Erlaube den Mikrofonzugriff in den Website-Einstellungen."
                    : "Prüfe Mikrofon und Audioausgabe.");
        }
    }
    const status = mode === "playing"
        ? "Hör zu …"
        : mode === "permission"
            ? "Mikrofon erlauben …"
            : mode === "listen"
                ? together
                    ? "Jetzt auf „Ma – Ma – Ma“ nachsingen"
                    : "Jetzt „Maaa“ singen"
                : message;
    return (_jsxs("main", { className: "guide profile", children: [_jsxs("div", { className: "guideTop", children: [_jsx("label", { children: skip ? "2/5 · STIMMBEREICH" : neighbor ? "TONFOLGE" : "STIMMBEREICH" }), _jsx("button", { onClick: () => finish(), children: rows.length ? "Verwerfen" : "Abbrechen" })] }), _jsx("article", { children: mode === "intro" ? (_jsxs(_Fragment, { children: [_jsxs("small", { className: "counts", children: ["4 Abschnitte \u00B7 bis zu ", max, " Durchg\u00E4nge plus freiwillige Wiederholungen"] }), _jsx("h1", { children: "Wo singst du bequem?" }), _jsxs("p", { children: ["Wir beginnen bei ", nameOf(start), ", gehen bis zu vier neue T\u00F6ne tiefer und nach einer Pause von der Mitte aus h\u00F6her."] }), _jsxs("div", { className: "journey", children: [_jsxs("div", { children: [_jsx("strong", { children: "\u2193" }), "Tiefer"] }), _jsxs("div", { children: [_jsx("strong", { children: nameOf(start) }), "Zur Mitte"] }), _jsxs("div", { children: [_jsx("strong", { children: "\u2191" }), "H\u00F6her"] })] }), _jsx("p", { children: "Sing nach jedem Ton ein weiches \u201EMaaa\u201C. Du entscheidest, wie weit du gehst. Bei Heiserkeit, Schmerzen oder M\u00FCdigkeit pausiere bitte." }), _jsx("button", { className: "start", onClick: () => setMode("ready"), children: "Runde beginnen" }), skip && (_jsx("button", { onClick: skip, children: "Ohne neue Messung zum Geh\u00F6rtest" })), _jsx("small", { children: "Erst am Ende entscheidest du, ob du die Messwerte lokal speicherst." })] })) : mode === "end" ? (_jsxs(_Fragment, { children: [_jsx("h1", { children: "Deine Auswertung" }), skip && !rows.length && (_jsx("button", { onClick: skip, children: "Ohne neue Messung zum Geh\u00F6rtest" })), _jsx("p", { role: "status", children: message }), rows.length > 0 && (_jsxs(_Fragment, { children: [_jsx("small", { children: "Vorschau mit deinen bisherigen Messungen" }), _jsx(Scale, { start: start, history: [...history, ...rows] }), _jsx("button", { className: "start", onClick: () => {
                                        if (!finish(rows))
                                            setMessage("Speichern fehlgeschlagen. Prüfe den freien Browserspeicher.");
                                    }, children: skip ? "Weiter zum Gehörtest" : "Ergebnis übernehmen" })] })), _jsx("button", { onClick: () => finish(), children: skip
                                ? "Einstufung abbrechen"
                                : rows.length
                                    ? "Ohne Speichern zurück"
                                    : "Zum Profil" })] })) : (_jsxs(_Fragment, { children: [!neighbor && (_jsxs("small", { className: "counts", children: ["Abschnitt", " ", ["Startton", "Tiefer", "Zurück zur Mitte", "Höher"].indexOf(stage) + 1, " ", "von 4 \u00B7 Durchgang ", number, " von h\u00F6chstens ", max] })), _jsxs("small", { children: [neighbor
                                    ? together
                                        ? "3 Töne am Stück · 4,5 Sekunden"
                                        : "Ton " + (pos.steps + 1) + " von 3"
                                    : center
                                        ? "Startton prüfen"
                                        : pos.steps === 0
                                            ? "Randton erneut prüfen"
                                            : `Halbton ${pos.steps} von 4`, retry ? " · Zweiter Versuch" : ""] }), _jsx("h1", { children: neighbor
                                ? [start, neighbor, start].map(nameOf).join(" – ")
                                : stage }), _jsx(PitchLane, { cues: cues, results: results, demoStart: demoStart, live: mode === "listen", samples: mode === "ready" ? [] : trace }), mode === "rate" ? (_jsxs(_Fragment, { children: [reading && (_jsxs("strong", { children: ["Gesungen \u00B7 ", nameOf(reading.note), " \u00B7", " ", target === reading.note
                                            ? "Getroffen"
                                            : target > reading.note
                                                ? "Zu tief"
                                                : "Zu hoch"] })), _jsx("p", { children: "K\u00F6nntest du diesen Ton mehrmals bequem singen?" }), _jsx("div", { className: "ratings", children: [
                                        "Leicht",
                                        "Nur kurz",
                                        "Unsicher",
                                        "Anstrengend",
                                    ].map((r) => (_jsx("button", { onClick: () => assess(r), children: r }, r))) })] })) : (_jsxs(_Fragment, { children: [_jsx("p", { role: "status", children: status ||
                                        (together
                                            ? "Hör erst zu. Sing dann alle drei Töne auf „Ma“ nach, jeweils 1,5 Sekunden. Dieser Durchlauf bleibt ohne Profileintrag."
                                            : stage === "Zurück zur Mitte"
                                                ? "Mach eine Pause. Fühlt sich dein Startton noch leicht an?"
                                                : "Hör zu und halte „Maaa“ für 2,5 Sekunden.") }), mode === "ready" &&
                                    pos.steps === 0 &&
                                    !center &&
                                    Math.abs(start - target) > 1 && (_jsx("button", { className: "plain", onClick: () => {
                                        setPos({
                                            ...pos,
                                            steps: 1,
                                            target: start + Math.sign(target - start),
                                        });
                                        setRetry(false);
                                    }, children: "N\u00E4her am Startton beginnen" })), mode === "ready" && (_jsxs("button", { className: "start", onClick: listen, children: [_jsx(Mic, { size: 18 }), "Anh\u00F6ren und singen"] })), neighbor &&
                                    pos.steps === 0 &&
                                    !rows.length &&
                                    mode === "ready" && (_jsx("button", { onClick: () => {
                                        setTogether(!together);
                                        setMessage("");
                                        setTrace([]);
                                    }, children: together ? "Einzeln üben" : "Am Stück singen" })), mode === "review" && together && (_jsxs("div", { className: "buttons", children: [_jsx("button", { className: "start", onClick: listen, children: "Folge wiederholen" }), _jsx("button", { onClick: () => {
                                                setTogether(false);
                                                setMessage("");
                                                setTrace([]);
                                                setMode("ready");
                                            }, children: "Einzeln \u00FCben" })] })), mode === "review" && !together && (_jsxs(_Fragment, { children: [outcome === "retry" && !retry && (_jsx("button", { onClick: () => {
                                                setRetry(true);
                                                setMode("ready");
                                                setMessage("");
                                            }, children: "Noch einmal" })), _jsx("button", { className: "start", onClick: () => next(outcome === "pass"), children: outcome === "pass"
                                                ? "Weiter"
                                                : stage === "Tiefer"
                                                    ? "Zur Mitte"
                                                    : "Runde abschließen" })] })), busy && (_jsx("button", { onClick: () => interrupt("Versuch gestoppt."), children: "Versuch stoppen" })), stage === "Tiefer" &&
                                    !busy &&
                                    (mode === "ready" || outcome === "pass") && (_jsx("button", { onClick: () => next(false), children: "Tiefe abschlie\u00DFen" }))] })), _jsx("button", { className: "plain", onClick: () => together
                                ? finish()
                                : end("Du hast die Runde beendet. Ungeprüfte Töne bleiben offen."), children: "Aufh\u00F6ren" })] })) })] }));
}
