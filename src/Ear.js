import { jsxs as _jsxs, jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
import { Studio } from "./audio";
import { questions } from "./assessment";
export default function Ear({ lesson, practice, finish, }) {
    const [quiz] = useState(() => lesson
        ? questions().slice(lesson === "pairs" ? 0 : 6, lesson === "pairs" ? 2 : 8)
        : questions().slice(practice === -2 ? 6 : 0, practice === -1 ? 6 : 10));
    const [answers, setAnswers] = useState([]);
    const [studio] = useState(() => new Studio());
    const [playing, setPlaying] = useState(false);
    const [heard, setHeard] = useState(false);
    const [choice, choose] = useState("");
    const [error, setError] = useState(false);
    const q = quiz[answers.length], pair = q.a.length === 1;
    const run = useRef(0);
    useEffect(() => {
        function cancel() {
            if (document.hidden) {
                run.current++;
                studio.stop();
                setPlaying(false);
            }
        }
        document.addEventListener("visibilitychange", cancel);
        return () => {
            run.current++;
            studio.stop();
            document.removeEventListener("visibilitychange", cancel);
        };
    }, [studio]);
    async function play() {
        const id = ++run.current;
        setError(false);
        setPlaying(true);
        const part = (notes, offset) => notes.map((note, i) => ({
            note,
            label: "",
            duration: 450,
            start: offset + i * 550,
        }));
        try {
            await studio.playSequence([
                ...part(q.a, 0),
                ...part(q.b, q.a.length * 550 + 450),
            ]);
            if (id === run.current)
                setHeard(true);
        }
        catch {
            if (id === run.current)
                setError(true);
        }
        finally {
            if (id === run.current)
                setPlaying(false);
        }
    }
    function next() {
        const all = [...answers, choice ? choice === q.answer : undefined];
        if (all.length === quiz.length)
            return finish(all);
        setAnswers(all);
        choose("");
        setHeard(false);
        setError(false);
    }
    return (_jsxs(_Fragment, { children: [_jsxs("small", { className: "counts", children: ["H\u00F6raufgabe ", answers.length + 1, " von ", quiz.length, " \u00B7 Ohne Mikrofon"] }), _jsx("h1", { children: pair ? "Wie klingt der zweite Ton?" : "Sind die Folgen gleich?" }), _jsx("p", { children: pair
                    ? "Vergleiche die Tonhöhe mit dem ersten Ton."
                    : "Hör zwei Folgen aus je drei Tönen. Hat sich ein Ton verändert?" }), _jsx("button", { disabled: playing, className: heard ? "" : "start", onClick: play, children: playing ? "Hör zu …" : heard ? "Noch einmal hören" : "Anhören" }), error && _jsx("small", { role: "alert", children: "Pr\u00FCfe deine Audioausgabe." }), _jsx("div", { className: "buttons", children: (pair ? ["Tiefer", "Gleich", "Höher"] : ["Gleich", "Anders"]).map((a) => (_jsx("button", { "aria-pressed": a === choice, disabled: !heard || playing || !!choice, onClick: () => choose(a), children: a }, a))) }), choice && (_jsxs("p", { role: "status", children: [choice === q.answer ? "Richtig." : "Diesmal daneben.", " ", pair
                        ? "Der zweite Ton klingt " +
                            (q.answer === "Gleich" ? "gleich hoch" : q.answer.toLowerCase())
                        : q.answer === "Gleich"
                            ? "Die Folgen sind gleich"
                            : "Der mittlere Ton ist anders", "."] })), _jsx("button", { disabled: playing, className: choice ? "start" : "plain", onClick: next, children: !choice
                    ? "Aufgabe auslassen"
                    : answers.length + 1 < quiz.length
                        ? "Nächste Aufgabe"
                        : lesson
                            ? "Weiter zum Klavier"
                            : practice
                                ? "Zur Auswertung"
                                : "Weiter zu den Melodien" }), !practice && !lesson && (_jsx("button", { className: "plain", onClick: () => finish(choice ? [...answers, choice === q.answer] : answers), children: "H\u00F6rtest hier beenden" }))] }));
}
