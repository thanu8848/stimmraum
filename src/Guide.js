import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
import { Mic, Volume2, Check, ArrowRight } from "lucide-react";
import { Studio } from "./audio";
import { alternative, estimate, suggest, compareParts, } from "./analysis";
import { hz, nameOf } from "./pitch";
import "./guide.css";
import { sequence } from "./timeline";
import PitchLane from "./PitchLane";
import { assessParts, focus } from "./analysis";
const titles = {
    intro: "Deine Einstufung",
    hum: "Deine Tonhöhe",
    open: "Vom Summen zum Singen",
    word: "Ein Wort, ein Ton",
    result: "Dein Startton",
};
export default function Guide({ initial, existing, direct, finish, }) {
    const [step, setStep] = useState("intro");
    const [mode, setMode] = useState("ready");
    const [studio] = useState(() => new Studio());
    const run = useRef(0);
    const [attempts, setAttempts] = useState([]);
    const [trace, setTrace] = useState([]);
    const [scores, setScores] = useState({});
    const [pitch, setPitch] = useState(0);
    const [sound, setSound] = useState("Mmm");
    const [word, setWord] = useState("Ma");
    const [choice, setChoice] = useState(initial);
    const [options, setOptions] = useState([]);
    const [message, setMessage] = useState("");
    const [progress, setProgress] = useState(0);
    const previous = useRef(undefined);
    const [other, setOther] = useState();
    const [difference, setDifference] = useState();
    const hum = step === "hum", open = step === "open", intro = step === "intro", result = step === "result";
    const busy = ["playing", "request", "listen"].includes(mode);
    const count = attempts.length + 1;
    const parts = hum ? [sound, sound] : open ? ["Mmm", "Aaa"] : [word, word];
    const prompt = hum
        ? (sound === "Mmm"
            ? "Summe ein zufriedenes „Mmm“."
            : "Sing ein langes „Maaa“.") +
            " Bleib drei Sekunden auf einer angenehmen Höhe. Hier gibt es noch keinen Zielton."
        : open
            ? "Summe 1,5 Sekunden. Öffne bei Balken 2 den Mund und sing 1,5 Sekunden „Aaa“."
            : "Halte jede Silbe 1,5 Sekunden auf derselben Höhe. Wechsle, wenn Balken 2 aufleuchtet.";
    const scored = [...(scores.open ?? []), ...(scores.word ?? [])];
    const valid = scored.filter(Boolean);
    const hitCount = valid.filter((r) => r?.verdict === "Getroffen").length;
    const basis = attempts
        .filter((a) => a.comfortable)
        .map((a) => Math.round(hz(a.pitch)) + " Hz")
        .join(" · ");
    function reset(text = "") {
        setTrace([]);
        run.current++;
        studio.stop();
        setProgress(0);
        setMode("ready");
        setMessage(text);
    }
    useEffect(() => {
        function hide() {
            if (document.hidden && busy)
                reset("Unterbrochen. Starte diesen Versuch erneut.");
        }
        document.addEventListener("visibilitychange", hide);
        return () => document.removeEventListener("visibilitychange", hide);
    }, [busy]);
    useEffect(() => () => {
        run.current++;
        studio.stop();
    }, [studio]);
    function go(next) {
        reset();
        setStep(next);
    }
    async function start() {
        setTrace([]);
        if (open || step === "word")
            setScores((old) => ({ ...old, [step]: undefined }));
        const id = ++run.current;
        setMessage("");
        try {
            if (!hum) {
                setMode("playing");
                await studio.play(choice);
                if (id !== run.current)
                    return;
                if (result) {
                    reset();
                    return;
                }
            }
            setMode("request");
            const samples = [];
            let first, waiting;
            const started = await studio.start((note, preview) => {
                if (id !== run.current)
                    return;
                const now = performance.now();
                waiting ??= now;
                if (first === undefined) {
                    if (note === undefined) {
                        if (now - waiting >= 5000)
                            reset("Kein klarer Ton. Geh etwas näher ans Mikrofon und versuche es erneut.");
                        return;
                    }
                    first = now;
                }
                const time = now - first;
                samples.push({ time, note, preview });
                setTrace([...samples]);
                setProgress(Math.min(time / 3000, 1));
                if (time < 3000)
                    return;
                reset();
                if (hum) {
                    const value = estimate(samples);
                    if (value === undefined) {
                        setMessage("Noch zu wenig gleichmäßiger Ton. Versuche es in Ruhe noch einmal.");
                        return;
                    }
                    setTrace(samples);
                    setPitch(value);
                    setMode("rate");
                }
                else {
                    const diff = compareParts(samples);
                    setTrace(samples);
                    setScores((old) => ({
                        ...old,
                        [step]: assessParts(samples, choice),
                    }));
                    if (diff === undefined) {
                        setDifference(undefined);
                        setMode("review");
                        setMessage("Ich konnte nicht beide Teile klar erkennen. Versuche es erneut oder geh weiter.");
                        return;
                    }
                    const echo = { target: choice, pitch: estimate(samples) };
                    setOther(alternative(previous.current, echo));
                    previous.current = echo;
                    setDifference(diff);
                    setMode("review");
                }
            }, () => {
                if (id === run.current)
                    reset("Mikrofon getrennt. Bitte erneut starten.");
            });
            if (started && id === run.current)
                setMode("listen");
        }
        catch (e) {
            if (id === run.current)
                reset(e instanceof Error && e.name === "NotAllowedError"
                    ? "Erlaube den Mikrofonzugriff in den Website-Einstellungen oder übe direkt."
                    : "Prüfe Mikrofon und Audioausgabe. Öffne Stimmraum über HTTPS oder localhost.");
        }
    }
    function rate(comfort) {
        const next = [...attempts, { pitch, comfortable: comfort === "Angenehm" }];
        setAttempts(next);
        const proposed = suggest(next);
        if (next.length >= 3 && (proposed.length || next.length === 4)) {
            setOptions(proposed);
            setChoice(proposed[0] ?? initial);
            go(proposed.length ? "open" : "result");
            if (comfort === "Anstrengend")
                setMessage("Mach eine Pause. Der letzte Ton wurde nicht berücksichtigt.");
        }
        else
            reset(comfort === "Anstrengend"
                ? "Mach eine Pause. Dieser Ton zählt nicht für den Vorschlag."
                : next.length === 3
                    ? "Noch kein eindeutiger Startton. Ein weiterer Versuch ist möglich."
                    : "");
    }
    const listening = mode === "listen";
    const cue = mode === "playing"
        ? "Hör zu …"
        : mode === "request"
            ? "Mikrofon erlauben …"
            : listening
                ? hum
                    ? "Jetzt " + (sound === "Mmm" ? "summen" : "singen")
                    : progress < 0.5
                        ? "Jetzt " + parts[0] + " · 1 von 2"
                        : "Jetzt " + parts[1] + " · 2 von 2"
                : "";
    const feedback = difference === undefined
        ? ""
        : Math.abs(difference) <= 0.35
            ? "Beide Teile lagen ähnlich hoch."
            : difference > 0
                ? "Der zweite Teil lag diesmal höher."
                : "Der zweite Teil lag diesmal tiefer.";
    return (_jsxs("main", { className: "guide", children: [_jsxs("div", { className: "guideTop", children: [_jsx("label", { children: "1/5 \u00B7 STARTTON" }), _jsx("button", { onClick: () => (intro ? direct() : finish()), children: intro ? "Direkt üben" : "Abbrechen" })] }), _jsx("div", { className: "steps", "aria-hidden": "true", children: [1, 2, 3, 4, 5].map((i) => (_jsx("i", { className: i <=
                        (intro
                            ? 0
                            : hum
                                ? Math.min(count, 3)
                                : open
                                    ? 4
                                    : step === "word"
                                        ? 5
                                        : 5)
                        ? "filled"
                        : "" }, i))) }), _jsxs("article", { children: [_jsx("small", { className: "counts", children: intro
                            ? "Startton · 3 Übungen · 5 Durchgänge · etwa 2 Minuten"
                            : hum
                                ? "Übung 1 von 3 · " +
                                    (count === 4 ? "Zusatzversuch" : "Summen " + count + " von 3")
                                : open
                                    ? "Übung 2 von 3 · Durchgang 4 von 5"
                                    : result
                                        ? "Auswertung · " +
                                            valid.length +
                                            " von 4 Abschnitten messbar"
                                        : "Übung 3 von 3 · Durchgang 5 von 5" }), _jsx("h1", { children: titles[step] }), intro ? (_jsxs(_Fragment, { children: [_jsx("p", { children: "Du singst zuerst frei vor. Danach testen wir, wie gut du deinen vorgeschlagenen Ton beim Singen triffst." }), _jsx("div", { className: "journey", children: [
                                    ["3 × Mmm", "Frei summen"],
                                    ["1 × Mmm–Aa", "Öffnen"],
                                    ["1 × Ma–ma", "Wort singen"],
                                ].map(([a, b]) => (_jsxs("div", { children: [_jsx("strong", { children: a }), b] }, a))) }), _jsx("small", { children: "Danach folgen Stimmbereich, 10 H\u00F6raufgaben, 4 Melodien und ein Testlied mit 4 Zeilen. Zum Schluss bekommst du deinen \u00DCbungsplan." }), _jsxs("button", { className: "start", onClick: () => go("hum"), children: ["Los geht\u2019s ", _jsx(ArrowRight, {})] }), existing && (_jsx("button", { onClick: () => finish(initial, { hit: 0, total: 0 }), children: "Mit gespeichertem Startton weiter" })), _jsx("small", { children: "Deine Stimme bleibt auf diesem Ger\u00E4t. Du entscheidest, ob du das Ergebnis lokal speicherst." })] })) : result ? (_jsxs(_Fragment, { children: [_jsx("p", { children: !options.length
                                    ? "Kein eindeutiger Vorschlag. Der angezeigte Ton ist eine manuelle Auswahl."
                                    : options.includes(choice)
                                        ? "Dieser Ton liegt nahe an deiner freien Tonhöhe. Fühlt er sich auch beim Singen angenehm an?"
                                        : "Du hast den Ton angepasst. Fühlt er sich angenehm an?" }), options.length > 0 && (_jsxs("div", { className: "basis", children: ["Angenehm gesungen \u00B7 ", basis, _jsx("br", {}), "Aus nah beieinanderliegenden Versuchen abgeleitet \u00B7", " ", options.map(nameOf).join(" oder ")] })), valid.length > 0 && (_jsxs("div", { children: [_jsxs("strong", { children: [hitCount, " von ", valid.length, " messbaren Abschnitten getroffen"] }), _jsx("p", { children: focus(scored) })] })), valid.length === 0 && (_jsx("small", { children: "Ohne Nachsingen ist die Treffsicherheit noch offen." })), _jsx("small", { children: "F\u00FCr die Orientierung zum Stimmfach pr\u00FCfen wir anschlie\u00DFend tiefere und h\u00F6here T\u00F6ne. Ein Startton allein reicht daf\u00FCr nicht." }), other !== undefined && other !== choice && (_jsxs("button", { disabled: busy, onClick: () => setChoice(other), children: ["Zweimal nahe ", nameOf(other), " gesungen \u00B7 Ausprobieren"] })), _jsxs("div", { className: "chosen", children: [nameOf(choice), " ", _jsxs("em", { children: [Math.round(hz(choice)), " Hz"] })] }), _jsxs("div", { className: "buttons", children: [_jsx("button", { disabled: busy || choice === 36, onClick: () => setChoice(choice - 1), children: "Lieber tiefer" }), _jsxs("button", { disabled: busy, className: "hear", onClick: start, children: [_jsx(Volume2, { size: 18 }), busy ? "Hör zu …" : "Anhören"] }), _jsx("button", { disabled: busy || choice === 84, onClick: () => setChoice(choice + 1), children: "Lieber h\u00F6her" })] }), _jsx("button", { className: "start", disabled: busy, onClick: () => finish(choice, {
                                    hit: hitCount,
                                    total: valid.length,
                                    missedBoth: [scores.open, scores.word].every((parts) => parts?.some((p) => p && p.verdict !== "Getroffen")),
                                }), children: "Best\u00E4tigen und Stimmbereich pr\u00FCfen" }), _jsxs("button", { disabled: busy, onClick: () => finish(choice), children: [_jsx(Check, { size: 18 }), "Mit diesem Ton \u00FCben"] }), _jsx("button", { disabled: busy, className: "plain", onClick: () => {
                                    setScores({});
                                    setOther(undefined);
                                    previous.current = undefined;
                                    go("open");
                                }, children: "Erneut nachsingen" })] })) : mode === "rate" ? (_jsxs(_Fragment, { children: [_jsx("p", { children: "Wie hat sich dieser Ton angef\u00FChlt?" }), _jsxs("strong", { children: [nameOf(pitch), " \u00B7 ", Math.round(hz(pitch)), " Hz"] }), _jsx(PitchLane, { cues: sequence([undefined], [sound], 3000), samples: trace, live: false }), _jsx("div", { className: "buttons", children: ["Angenehm", "Unsicher", "Anstrengend"].map((c) => (_jsx("button", { className: c === "Angenehm" ? "start" : "", onClick: () => rate(c), children: c }, c))) }), _jsx("small", { children: "Nur angenehme T\u00F6ne flie\u00DFen in deinen Vorschlag ein." })] })) : (_jsxs(_Fragment, { children: [open && mode === "ready" && options.length > 0 && (_jsxs("div", { className: "basis", children: ["Angenehm gesungen \u00B7 ", basis, _jsx("br", {}), "Die nahen Messwerte ergeben ", options.map(nameOf).join(" oder "), ". Teste den Vorschlag, bevor du ihn best\u00E4tigst."] })), mode !== "review" && _jsx("p", { children: prompt }), !hum && (_jsxs("small", { children: ["\u00DCbungston \u00B7 ", nameOf(choice), " \u00B7 ", Math.round(hz(choice)), " Hz"] })), open && options.length === 2 && !busy && mode === "ready" && (_jsx("div", { className: "buttons", children: options.map((n) => (_jsx("button", { "aria-pressed": choice === n, onClick: () => {
                                        setChoice(n);
                                        setScores({});
                                    }, children: nameOf(n) }, n))) })), _jsx(PitchLane, { cues: hum
                                    ? sequence([undefined], [sound], 3000)
                                    : sequence([choice, choice], parts, 1500), samples: trace, live: listening, results: mode === "review"
                                    ? open
                                        ? scores.open
                                        : scores.word
                                    : undefined }), _jsx("div", { role: "status", children: mode === "review" ? feedback : cue }), busy ? (_jsx("button", { onClick: () => reset(), children: "Versuch stoppen" })) : (_jsxs(_Fragment, { children: [mode !== "review" && (_jsxs("button", { className: "start", onClick: start, children: [_jsx(Mic, { size: 19 }), hum ? "Mikrofon starten" : "Anhören und nachsingen"] })), hum ? (_jsxs("button", { className: "plain", onClick: () => {
                                            reset();
                                            setAttempts([]);
                                            setSound(sound === "Mmm" ? "Maaa" : "Mmm");
                                        }, children: [sound === "Mmm" ? "Lieber „Maaa“ singen" : "Lieber summen", attempts.length ? " · neu beginnen" : ""] })) : (_jsxs(_Fragment, { children: [mode === "review" && (_jsx("button", { onClick: () => {
                                                    setScores((old) => ({ ...old, [step]: undefined }));
                                                    reset();
                                                }, children: "Wiederholen" })), !open && (_jsx("button", { className: "plain", onClick: () => {
                                                    reset();
                                                    setScores((old) => ({ ...old, word: undefined }));
                                                    setWord(word === "Ma" ? "Mi" : "Ma");
                                                }, children: word === "Ma"
                                                    ? "„Mimi“ ausprobieren"
                                                    : "„Mama“ ausprobieren" })), _jsx("button", { className: mode === "review" ? "start" : "plain", onClick: () => go(open ? "word" : "result"), children: mode === "review"
                                                    ? open
                                                        ? "Weiter zum Wort"
                                                        : "Zum Startton"
                                                    : "Überspringen" })] }))] }))] })), message && _jsx("p", { role: "alert", children: message }), hum && message && (_jsx("button", { onClick: () => go("result"), children: "Ton selbst w\u00E4hlen" }))] })] }));
}
