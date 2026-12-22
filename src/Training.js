import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, AudioLines, Check, Clock3, Headphones, Mic, MicVocal, Music2, Piano, Sparkles, Wind, } from "lucide-react";
import { Studio } from "./audio";
import { estimate } from "./analysis";
import { nameOf } from "./pitch";
import { today } from "./rangeAnalysis";
import { focusFor, focusTitle, phases, lessonPlan, withLesson } from "./lesson";
import { begin, current, accept, heard } from "./session";
import Ear from "./Ear";
import { lines } from "./song";
import ExercisePlayer from "./ExercisePlayer";
import PitchLane from "./PitchLane";
import "./training.css";
const icons = [Wind, Piano, AudioLines, Music2, Sparkles];
export function Today({ profile, children, open, }) {
    const last = profile.lessons?.at(-1);
    const done = last?.day === today();
    const preview = lessonPlan(profile, profile.start ?? 60);
    const focus = preview?.focus ?? focusFor(profile);
    const short = preview?.notes.length === 1;
    const agenda = [...phases];
    if (preview?.listening)
        agenda[1] = "Hören und nachsingen";
    return (_jsxs("main", { className: "today", children: [_jsxs("div", { className: "dayTitle", children: [_jsx("label", { children: new Date()
                            .toLocaleDateString("de-DE", {
                            weekday: "long",
                            day: "numeric",
                            month: "long",
                        })
                            .toUpperCase() }), _jsx("h1", { children: done ? "Heute schon gesungen" : "Dein Training für heute" })] }), _jsxs("article", { className: "daily", children: [_jsxs("div", { className: "invitation", children: [_jsxs("div", { className: "duration", children: [_jsx(Clock3, { size: 17 }), preview?.listening || preview?.tasks.length === 5
                                        ? "Ca. 4–6 Minuten"
                                        : "Ca. 3–5 Minuten", " ", _jsx("span", { children: "\u00B7" }), " 5 Abschnitte"] }), _jsx("h2", { children: !profile.start
                                    ? "Von deinem ersten Ton zur Liedzeile"
                                    : short
                                        ? "Gleichmäßig singen"
                                        : focusTitle[focus] }), _jsx("p", { children: !profile.start
                                    ? "Wir finden beim Summen deine angenehme Tonhöhe. Danach singst du mit dem Klavier und probierst deine erste Liedzeile."
                                    : short
                                        ? "Halte deine Tonhöhe auf verschiedenen Silben und probiere die Liedzeile im Rhythmus."
                                        : "Wir beginnen in deiner Lage und üben kleine Schritte nach " +
                                            (focus === "up" ? "oben" : "unten") +
                                            ". Danach singst du die Melodie mit Text." }), _jsxs("button", { className: "start", onClick: () => open("lesson"), children: [done ? "Noch einmal trainieren" : "Training starten", " ", _jsx(ArrowRight, { size: 19 })] }), children] }), _jsxs("div", { className: "agenda", children: [_jsx("h3", { children: "Dein Ablauf" }), _jsx("ol", { children: agenda.map((p, i) => {
                                    const Icon = icons[i];
                                    return (_jsxs("li", { children: [_jsx("span", { children: _jsx(Icon, { size: 20 }) }), _jsxs("div", { children: [_jsx("strong", { children: p }), _jsx("small", { children: [
                                                            "Frei summen",
                                                            preview?.listening
                                                                ? "2 Höraufgaben und Klaviertöne"
                                                                : (preview?.tasks[1].title ?? "Deine Töne"),
                                                            "Ohne Liedtext",
                                                            "„" + lines[preview?.row ?? 0].join(" ") + "“",
                                                            "Was du weiter üben kannst",
                                                        ][i] })] })] }, p));
                                }) })] })] }), last && (_jsxs("article", { className: "recap", children: [_jsx(Check, {}), _jsxs("div", { children: [_jsxs("strong", { children: ["Letztes Training \u00B7 ", last.day.split("-").reverse().join(".")] }), _jsx("p", { children: last.feedback })] })] })), _jsxs("div", { className: "extras", children: [_jsx("h3", { children: "Frei \u00FCben" }), _jsxs("button", { onClick: () => open("song"), children: [_jsx(Music2, {}), "Song-Modus"] }), _jsxs("button", { onClick: () => open("tools"), children: [_jsx(Mic, {}), "Ton treffen"] }), _jsxs("button", { onClick: () => open("guide"), children: [_jsx(Headphones, {}), "Stimmanalyse starten"] }), _jsxs("button", { onClick: () => open("check"), children: [_jsx(MicVocal, {}), "Mikrofon testen"] })] })] }));
}
function Warmup({ profile, next, pause, }) {
    const [studio] = useState(() => new Studio());
    const run = useRef(0), timeout = useRef(0);
    const [busy, setBusy] = useState(false);
    const [trace, setTrace] = useState([]);
    const [error, setError] = useState("");
    const [note, setNote] = useState();
    const [ready, setReady] = useState(false);
    function stop() {
        run.current++;
        studio.stop();
        window.clearTimeout(timeout.current);
    }
    function fail(message) {
        stop();
        setError(message);
        setBusy(false);
        setTrace([]);
    }
    useEffect(() => {
        const hide = () => {
            if (document.hidden && busy)
                fail("Unterbrochen. Starte das Summen erneut.");
        };
        document.addEventListener("visibilitychange", hide);
        return () => document.removeEventListener("visibilitychange", hide);
    }, [busy]);
    useEffect(() => () => stop(), []);
    async function hum() {
        const id = ++run.current;
        setNote(undefined);
        setError("");
        setTrace([]);
        setBusy(true);
        setReady(false);
        const samples = [];
        let entry;
        const denied = () => {
            if (id === run.current)
                fail("Prüfe den Mikrofonzugriff. Erlaube das Mikrofon und starte erneut.");
        };
        timeout.current = window.setTimeout(denied, 30000);
        try {
            const ok = await studio.start((n, previewNote) => {
                if (id !== run.current)
                    return;
                if (entry === undefined && n === undefined)
                    return;
                const now = performance.now();
                entry ??= now;
                const time = now - entry;
                samples.push({ note: n, time, preview: previewNote });
                setTrace([...samples]);
                if (time < 3000)
                    return;
                stop();
                setBusy(false);
                const pitch = estimate(samples);
                if (pitch === undefined || pitch < 36 || pitch > 84) {
                    fail("Ich habe keinen gleichmäßigen Ton erkannt. Summe noch einmal drei Sekunden lang in einer ruhigen Umgebung.");
                    return;
                }
                const start = profile.start && Math.abs(profile.start - pitch) <= 1
                    ? profile.start
                    : Math.round(pitch);
                if (!lessonPlan(profile, start)) {
                    fail("Dieser Ton war zuvor anstrengend. Pausiere oder summe in einer anderen bequemen Lage.");
                    return;
                }
                setNote(start);
            }, denied);
            if (!ok || id !== run.current)
                return;
            setReady(true);
            window.clearTimeout(timeout.current);
            timeout.current = window.setTimeout(() => fail("Kein klares Signal. Prüfe dein Mikrofon und versuche es erneut."), 13000);
        }
        catch {
            denied();
        }
    }
    return (_jsxs(_Fragment, { children: [_jsx("h1", { children: note
                    ? "Dein Startton heute"
                    : busy
                        ? "Entspannt summen"
                        : "Wie fühlt sich deine Stimme an?" }), note ? (_jsxs(_Fragment, { children: [_jsx("strong", { className: "tone", children: nameOf(note) }), _jsxs("p", { children: ["Das ist der Ausgangston f\u00FCr heute.", " ", lessonPlan(profile, note)?.notes.length === 1
                                ? "Heute bleiben wir auf deinem bestätigten Ton. Du kannst im Stimmprofil weitere Töne erkunden."
                                : "Wir gehen nur in kleinen Schritten weiter.", " ", "Sing nur, solange es leicht bleibt."] })] })) : (_jsx("p", { children: busy
                    ? "Summe ein weiches „Mmm“. Die drei Sekunden beginnen mit deinem ersten Ton."
                    : "Wenn sich deine Stimme gut anfühlt, summe drei Sekunden auf einer angenehmen Höhe. Bei Heiserkeit, Schmerzen oder Müdigkeit pausiere heute." })), busy && (_jsx("strong", { role: "status", children: !ready
                    ? "Mikrofon wird vorbereitet …"
                    : trace.length
                        ? "Noch " +
                            Math.max(0, 3 - trace.at(-1).time / 1000)
                                .toFixed(1)
                                .replace(".", ",") +
                            " s"
                        : "Jetzt summen" })), (busy || note) && (_jsx(PitchLane, { live: busy, samples: trace, cues: [{ label: "Mmm", start: 0, duration: 3000 }] })), error && _jsx("p", { role: "alert", children: error }), busy ? (_jsx("button", { onClick: () => fail(""), children: "Versuch stoppen" })) : (_jsxs(_Fragment, { children: [note && (_jsxs("button", { className: "start", onClick: () => next(note), children: ["F\u00FChlt sich gut an ", _jsx(ArrowRight, { size: 17 })] })), _jsxs("button", { className: note ? "" : "start", onClick: hum, children: [_jsx(Mic, { size: 18 }), note ? "Noch einmal summen" : "Summen starten"] }), _jsx("button", { className: "plain", onClick: pause, children: "Heute pausieren" }), _jsx("small", { children: "Nur die Ergebnisse der abgeschlossenen Stunde werden lokal gespeichert. Audio wird nicht gespeichert." })] }))] }));
}
export function Training({ profile, exit, save, }) {
    const [session, setSession] = useState();
    const [saved, setSaved] = useState(false);
    const [paused, setPaused] = useState(false);
    const step = session && current(session);
    const plan = session?.plan;
    const summary = session?.summary;
    const phase = step?.phase ?? 0;
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [session, paused]);
    function finish(take) {
        if (!session || !take)
            return;
        const next = accept(session, take);
        setSession(next);
        if (next.summary)
            setSaved(save(withLesson(profile, next.summary)));
    }
    return (_jsxs("main", { className: "guide assessment lesson", children: [_jsxs("div", { className: "guideTop", children: [_jsx("label", { children: paused
                            ? "PAUSE"
                            : phase +
                                1 +
                                "/5 · " +
                                (phase === 1 && plan?.listening
                                    ? "HÖREN UND NACHSINGEN"
                                    : phases[phase].toUpperCase()) }), !summary && !paused && (_jsx("button", { onClick: () => setPaused(true), children: "Beenden" }))] }), !paused && (_jsx("div", { className: "steps", children: phases.map((p, i) => (_jsx("i", { className: i <= phase ? "filled" : "" }, p))) })), _jsx("article", { children: paused ? (_jsxs(_Fragment, { children: [_jsx("h1", { children: "Zeit f\u00FCr eine Pause" }), _jsx("p", { children: "Deine bisherigen Ergebnisse bleiben erhalten. Diese Runde wurde nicht gespeichert." }), _jsx("button", { className: "start", onClick: exit, children: "Zur Startseite" })] })) : summary ? (_jsxs(_Fragment, { children: [_jsx("h1", { children: "Deine Stunde ist geschafft" }), _jsx("p", { children: summary.feedback }), _jsxs("div", { className: "report", children: [summary.listening && (_jsxs("div", { className: "scoreLine", children: [_jsx("span", { children: "H\u00F6raufgaben" }), _jsx("b", { children: summary.listening.total
                                                ? summary.listening.hit + " / " + summary.listening.total
                                                : "Offen" })] })), summary.scores.map((s, i) => (_jsxs("div", { className: "scoreLine", children: [_jsx("span", { children: plan?.tasks[i].title }), _jsxs("b", { children: [s.hit, " / ", s.total] })] }, i)))] }), _jsx("small", { children: "Treffer von klar erkannten T\u00F6nen im letzten Versuch jeder Aufgabe. Unklare T\u00F6ne z\u00E4hlen nicht." }), saved ? (_jsx("small", { role: "status", children: "Im Stimmprofil auf diesem Ger\u00E4t gespeichert." })) : (_jsxs(_Fragment, { children: [_jsx("p", { role: "alert", children: "Das Ergebnis konnte nicht gespeichert werden. Pr\u00FCfe deinen Browserspeicher." }), _jsx("button", { onClick: () => setSaved(save(withLesson(profile, summary))), children: "Speichern wiederholen" })] })), _jsx("button", { className: "start", onClick: exit, children: "Zur Startseite" })] })) : step?.kind === "listen" && session ? (_jsx(Ear, { lesson: step.mode, finish: (answers) => setSession(heard(session, answers)) })) : step?.kind === "sing" && plan ? (_jsxs(_Fragment, { children: [_jsx(ExercisePlayer, { task: step.task, index: step.number - 1, lesson: {
                                prompt: step.task.prompt,
                                la: step.task.id === "text" ? session?.takes.at(-1) : undefined,
                                number: step.number,
                                total: step.total,
                            }, practice: false, finish: finish }, step.number), _jsxs("small", { children: [plan.verified
                                    ? "In deiner gemessenen Lage"
                                    : "Vorläufige Lage nach deinem Summen", " ", "\u00B7 Bei Anstrengung bitte aufh\u00F6ren."] })] })) : (_jsx(Warmup, { profile: profile, next: (n) => setSession(begin(profile, n)), pause: () => setPaused(true) })) })] }));
}
