import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
import { Studio } from "./audio";
import { nameOf, direction } from "./pitch";
import PitchLane from "./PitchLane";
import { atTime } from "./timeline";
import { echoClock, beat } from "./song";
import { evaluate } from "./assessment";
import { suggest } from "./coach";
import { advice } from "./lesson";
import "./assessment.css";
export default function ExercisePlayer({ lesson, back, task, index, practice, finish, }) {
    const [drill, setDrill] = useState();
    const [studio] = useState(() => new Studio());
    const [trace, setTrace] = useState([]);
    const [result, setResult] = useState();
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [now, setNow] = useState();
    const run = useRef(0), timer = useRef(0);
    const { cues, song, blind } = task;
    const end = cues.at(-1).start + cues.at(-1).duration;
    function stop() {
        run.current++;
        window.clearInterval(timer.current);
        timer.current = 0;
        studio.stop();
    }
    function reset(message = "") {
        stop();
        setError(message);
        setBusy(false);
        setNow(undefined);
        setTrace([]);
    }
    useEffect(() => {
        function hidden() {
            if (document.hidden && timer.current)
                reset("Unterbrochen. Starte die Aufgabe erneut.");
        }
        document.addEventListener("visibilitychange", hidden);
        return () => {
            stop();
            document.removeEventListener("visibilitychange", hidden);
        };
    }, []);
    async function start() {
        const id = ++run.current;
        const samples = [];
        let clock;
        setResult(undefined);
        setTrace([]);
        setError("");
        setBusy(true);
        function fail() {
            if (run.current === id)
                reset("Prüfe den Mikrofonzugriff und versuche es erneut.");
        }
        timer.current = window.setTimeout(fail, 30000);
        try {
            const ok = await studio.start((note, preview) => {
                if (id !== run.current || !clock)
                    return;
                const time = clock();
                if (time >= 0 && time < end) {
                    samples.push({ note, time, preview });
                    setTrace([...samples]);
                }
            }, fail);
            if (!ok || run.current !== id)
                return;
            clock = await studio.song(cues, false, false, true);
            if (!clock || run.current !== id)
                return;
            window.clearTimeout(timer.current);
            timer.current = window.setInterval(() => {
                if (!clock || id !== run.current)
                    return;
                const t = clock();
                if (t < end) {
                    setNow(t);
                    return;
                }
                stop();
                timer.current = 0;
                setBusy(false);
                setNow(undefined);
                setResult(evaluate(cues, samples));
            }, 32);
        }
        catch {
            fail();
        }
    }
    const offer = lesson && result && !back ? suggest(result, trace, lesson.la) : undefined;
    if (drill && lesson)
        return (_jsx(ExercisePlayer, { task: drill, index: index, practice: false, finish: finish, lesson: { ...lesson, prompt: drill.prompt }, back: (retry) => {
                setDrill(undefined);
                if (retry)
                    void start();
            } }));
    const { listening, display } = echoClock(now ?? 0, cues);
    const active = now === undefined ? -1 : atTime(cues, display);
    const current = cues[active];
    const liveNote = trace.at(-1)?.note;
    const unclear = result?.every((t) => t.verdict === "Unklar");
    return (_jsxs(_Fragment, { children: [_jsx("small", { className: "counts", children: lesson
                    ? (back ? "Zusatzübung · " : "Nachsingen · ") +
                        lesson.number +
                        " von " +
                        lesson.total
                    : practice
                        ? "Übung"
                        : song
                            ? "Testlied · Zeile " + (index - 3) + " von 4"
                            : "Melodie " + (index + 1) + " von 4" }), _jsx("h1", { children: task.title }), !busy && !result && (_jsx("p", { children: lesson ? (_jsxs(_Fragment, { children: [lesson.prompt, " Nach drei Klicks bist du dran."] })) : (_jsxs(_Fragment, { children: ["H\u00F6r zuerst dem Klavier zu. Nach drei Klicks singst du allein.", " ", song
                            ? "Pro Wort 1,2 Sekunden, am Ende 2,4 Sekunden."
                            : "Halte jedes „Ma“ 1,2 Sekunden.", " ", blind
                            ? "Diesmal ohne Tonbalken. Die Auflösung folgt danach."
                            : ""] })) })), _jsx("div", { className: "words", children: cues.map((c, i) => (_jsx("b", { "aria-current": i === active, children: c.label }, i))) }), busy && (_jsx("strong", { role: "status", children: now === undefined
                    ? "Mikrofon wird vorbereitet …"
                    : listening
                        ? "Erst zuhören"
                        : now < 0
                            ? "Einsatz in " + Math.ceil(-now / beat)
                            : "Jetzt singen" })), current && !listening && now !== undefined && (_jsxs("small", { children: [current.label, " \u00B7 noch", " ", (Math.ceil((current.start + current.duration - display) / 100) / 10)
                        .toFixed(1)
                        .replace(".", ","), " ", "s", !blind && (_jsxs(_Fragment, { children: [_jsx("br", {}), "Ziel ", nameOf(current.note), " \u00B7", " ", liveNote === undefined
                                ? trace.at(-1)?.preview !== undefined
                                    ? "Ton noch unsicher"
                                    : "Noch kein klarer Ton"
                                : "Du " +
                                    nameOf(liveNote) +
                                    " · " +
                                    direction(liveNote - current.note)] }))] })), (!blind || result) && (_jsx(PitchLane, { cues: cues, samples: trace, live: now !== undefined, songReview: !!result, songTime: result ? undefined : display })), error && _jsx("p", { role: "alert", children: error }), result && (_jsxs(_Fragment, { children: [_jsx("div", { className: "marks", children: result.map((r, i) => (_jsxs("div", { children: [_jsxs("b", { children: [r.label, " \u00B7 ", nameOf(r.note)] }), _jsx("small", { children: r.verdict })] }, i))) }), offer ? (_jsx("div", { className: "report", children: _jsxs("div", { className: "tip", children: [_jsxs("strong", { children: ["Dein Coach \u00B7 ", offer.title] }), _jsx("p", { role: "status", children: offer.reason }), _jsx("button", { className: "start", onClick: () => setDrill(offer), children: "Stelle gezielt \u00FCben" }), _jsx("small", { children: "Kurze Zusatz\u00FCbung mit Klavier. Sie z\u00E4hlt nicht zum Ergebnis." })] }) })) : (lesson && !unclear && _jsx("p", { role: "status", children: advice(result) })), unclear && (_jsx("p", { children: "Keine verl\u00E4ssliche Tonh\u00F6he. Pr\u00FCfe das Mikrofon oder sing etwas n\u00E4her am Ger\u00E4t." }))] })), busy ? (_jsx("button", { onClick: () => reset(), children: "Versuch stoppen" })) : (_jsxs(_Fragment, { children: [back && result && !unclear && (_jsx("button", { className: "start", onClick: () => back(true), children: "Original erneut singen" })), back && (_jsx("button", { className: "plain", onClick: () => back(false), children: "Zur\u00FCck zum Versuch" })), lesson && !back && result && !unclear && (_jsx("button", { className: offer ? "" : "start", onClick: () => finish(result), children: lesson.number === lesson.total
                            ? "Training abschließen"
                            : "Weiter" })), (!result || unclear || practice || lesson) && (_jsx("button", { className: lesson && result && !unclear ? "" : "start", onClick: start, children: result ? "Erneut versuchen" : "Vorspielen und nachsingen" })), !lesson && (_jsxs(_Fragment, { children: [_jsx("button", { className: result && !unclear ? "start" : "plain", onClick: () => finish(result), children: practice
                                    ? "Zur Auswertung"
                                    : !result || unclear
                                        ? "Aufgabe auslassen"
                                        : index === 7
                                            ? "Zur Auswertung"
                                            : index === 3
                                                ? "Weiter zum Testlied"
                                                : "Weiter" }), !practice && !(index === 7 && result && !unclear) && (_jsx("button", { className: "plain", onClick: () => finish(result, true), children: "Hier beenden und auswerten" }))] }))] }))] }));
}
