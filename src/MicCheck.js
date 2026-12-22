import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Mic, RotateCcw } from "lucide-react";
import { Studio } from "./audio";
import { steps, inspect, conclusion, level, signalDip, wav, } from "./micAnalysis";
import "./micCheck.css";
function Download({ clip, index }) {
    const [url, setUrl] = useState("");
    useEffect(() => {
        const u = URL.createObjectURL(clip);
        setUrl(u);
        return () => URL.revokeObjectURL(u);
    }, [clip]);
    return (_jsx("a", { download: "Stimmraum-" + (index + 1) + ".wav", href: url, children: "Aufnahme als WAV speichern" }));
}
function Signal({ frames, index, elapsed, }) {
    const ms = steps[index].ms;
    const last = frames.at(-1);
    const notes = frames.flatMap((f) => (f.note === undefined ? [] : [f.note]));
    const high = Math.max(...notes), low = Math.min(...notes);
    const center = notes.length ? (high + low) / 2 : 60;
    const y = (n) => 50 - ((n - center) * 80) / Math.max(8, high - low);
    const x = (t) => (t * 400) / ms;
    const loudness = (v) => Math.max(0, Math.min(100, ((20 * Math.log10(v) + 65) * 100) / 65));
    const label = !last
        ? "Bereit"
        : last.clipped
            ? "Zu laut"
            : last.note !== undefined
                ? "Ton erkannt"
                : last.preview !== undefined
                    ? "Ton noch unsicher"
                    : last.rms < 0.006
                        ? "Leise"
                        : "Geräusch ohne klaren Ton";
    return (_jsxs("div", { className: "signal", children: [_jsxs("div", { className: "micRead", children: [_jsx("span", { children: "Mikrofonpegel" }), _jsx("strong", { children: label })] }), _jsx("div", { className: "soundLevel", role: "meter", "aria-label": "Mikrofonpegel", "aria-valuenow": Math.round(loudness(last?.rms ?? 0)), children: _jsx("div", { style: {
                        width: loudness(last?.rms ?? 0) + "%",
                        background: last?.clipped ? "#b84622" : undefined,
                    } }) }), _jsxs("svg", { viewBox: "0 0 400 112", role: "img", "aria-label": "Tonverlauf von links nach rechts. L\u00FCcken bedeuten, dass kein klarer Ton erkennbar war.", children: [Array.from({ length: ms / 1000 - 1 }, (_, i) => (_jsx("path", { d: "M" + x(1000 * (i + 1)) + " 0v112", stroke: "#dbd6ef", strokeDasharray: "3 4" }, i))), frames.map((f, i) => {
                        const prev = frames[i - 1];
                        const px = x(f.time);
                        if (index === 0)
                            return (_jsx("path", { d: "M" + px + " 104v-" + Math.max(1, loudness(f.rms) * 0.95), stroke: "#8560e7", strokeWidth: "2" }, i));
                        if (f.note === undefined)
                            return f.preview === undefined ? null : (_jsx("circle", { cx: px, cy: y(f.preview), r: "2", fill: "#948fa6" }, i));
                        return (_jsx("line", { x1: prev?.note !== undefined && f.time - prev.time <= 100
                                ? x(prev.time)
                                : px, y1: prev?.note !== undefined && f.time - prev.time <= 100
                                ? y(prev.note)
                                : y(f.note), x2: px, y2: y(f.note), stroke: "#336ac8", strokeWidth: "3", strokeLinecap: "round" }, i));
                    }), _jsx("path", { d: "M" + x(elapsed) + " 0v112", stroke: "#6a40e5", strokeWidth: "2" })] }), _jsx("small", { children: index === 0
                    ? "Die Balken zeigen Geräusche im Raum."
                    : "Blau zeigt deine Tonhöhe. Grau bedeutet unsicher. Bei Pausen bleibt eine Lücke." })] }));
}
export default function MicCheck({ go, }) {
    const [studio] = useState(() => new Studio());
    const [index, setIndex] = useState(0);
    const [phase, setPhase] = useState("intro");
    const [results, setResults] = useState([]);
    const [record, setRecord] = useState(false);
    const [error, setError] = useState("");
    const [frames, setFrames] = useState([]);
    const [time, setTime] = useState(-2000);
    const token = useRef(0), timer = useRef(0);
    const busy = phase === "starting" || phase === "live";
    const step = steps[index];
    const findings = useMemo(() => {
        const floor = results.length ? inspect(0, results[0].frames).noise : 0;
        return results.map((r, i) => inspect(i, r.frames, floor));
    }, [results]);
    const result = findings[index];
    const complete = results.length === steps.length;
    function stop() {
        token.current++;
        window.clearTimeout(timer.current);
        timer.current = 0;
        studio.stop();
    }
    function cancel(message = "") {
        stop();
        setFrames([]);
        setError(message);
        setPhase("ready");
    }
    useEffect(() => {
        const hide = () => {
            if (document.hidden && timer.current)
                cancel("Der Test wurde unterbrochen. Starte diesen Schritt erneut.");
        };
        document.addEventListener("visibilitychange", hide);
        return () => {
            document.removeEventListener("visibilitychange", hide);
            stop();
        };
    }, [studio]);
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [index, phase === "summary"]);
    async function start() {
        const id = ++token.current;
        setFrames([]);
        setTime(-2000);
        setError("");
        setPhase("starting");
        function fail() {
            if (token.current === id)
                cancel("Kein Mikrofon verfügbar. Prüfe die Berechtigung und das Eingabegerät und starte erneut.");
        }
        timer.current = window.setTimeout(fail, 30000);
        const buffer = [];
        let clock;
        try {
            const active = await studio.start(async (note, preview, samples) => {
                if (!clock || id !== token.current)
                    return;
                if (!samples) {
                    fail();
                    return;
                }
                const t = clock();
                setTime(t);
                if (t < 0)
                    return;
                if (t < step.ms) {
                    buffer.push({ time: t, note, preview, ...level(samples) });
                    setFrames(buffer.slice());
                    return;
                }
                clock = undefined;
                const clip = record ? await studio.finishTake() : undefined;
                if (id !== token.current)
                    return;
                stop();
                const attempt = {
                    frames: buffer,
                    dip: clip
                        ? signalDip(clip.getChannelData(0), clip.sampleRate)
                        : undefined,
                    clip: clip ? wav(clip.getChannelData(0), clip.sampleRate) : undefined,
                };
                setResults((old) => {
                    const next = old.slice();
                    next[index] = attempt;
                    return next;
                });
                setPhase("review");
            }, fail);
            if (!active || id !== token.current)
                return;
            clock = await studio.checkClock(step.ms, record);
            if (id !== token.current)
                return;
            if (!clock) {
                fail();
                return;
            }
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(fail, step.ms + 6000);
            setPhase("live");
        }
        catch {
            fail();
        }
    }
    function ready(i) {
        setIndex(i);
        setPhase("ready");
        setFrames([]);
        setError("");
    }
    const intro = phase === "intro", summary = phase === "summary", review = phase === "review";
    return (_jsxs("main", { className: "guide micCheck", children: [_jsxs("div", { className: "guideTop", children: [_jsx("label", { children: "MIKROFONTEST" }), _jsx("button", { onClick: () => go("home"), children: busy ? "Abbrechen" : "Zur Startseite" })] }), !summary && !intro && (_jsx("div", { className: "steps", children: steps.map((s, i) => (_jsx("i", { className: index >= i ? "filled" : "" }, s.name))) })), _jsx("article", { children: intro ? (_jsxs(_Fragment, { children: [_jsx("div", { className: "micIcon", children: _jsx(Mic, { size: 30 }) }), _jsx("h1", { children: "H\u00F6rt dich Stimmraum?" }), _jsx("p", { children: "Sieh beim Summen und Singen, ob die App deiner Stimme folgen kann. Hier gibt es keinen Ton, den du treffen musst." }), _jsx("small", { className: "counts", children: "7 kurze Schritte \u00B7 ca. 2 Minuten" }), _jsxs("details", { className: "checkList", children: [_jsx("summary", { children: "Welche Schritte kommen vor?" }), steps.map((s, i) => (_jsxs("div", { children: [_jsxs("span", { children: [i + 1, ". ", s.name] }), _jsxs("small", { children: [s.ms / 1000, " s"] })] }, s.name)))] }), _jsx("small", { children: "W\u00E4hle einen ruhigen Ort und sing nur so hoch oder tief, wie es angenehm ist. Du kannst jeden Schritt wiederholen." }), _jsxs("label", { className: "recordOption", children: [_jsx("input", { type: "checkbox", checked: record, onChange: (e) => setRecord(e.target.checked) }), "Aufnahmen zum Herunterladen bereithalten"] }), _jsxs("small", { children: [record
                                    ? "Jeder Schritt wird lokal aufgenommen, auch die Stille. Nur selbst heruntergeladene Dateien bleiben nach dem Verlassen erhalten."
                                    : "Kein Audio wird gespeichert. Die Messwerte bleiben nur bis zum Verlassen des Tests erhalten.", " ", "Dein Stimmprofil bleibt unver\u00E4ndert."] }), _jsxs("button", { className: "start", onClick: () => ready(0), children: ["Test beginnen ", _jsx(ArrowRight, { size: 17 })] }), _jsx("button", { className: "plain", onClick: () => go("tools"), children: "Lieber einen Ton treffen" })] })) : summary ? (_jsxs(_Fragment, { children: [_jsx("h1", { children: "Dein Mikrofontest" }), _jsx("p", { children: conclusion(findings) }), _jsx("small", { children: "Das Ergebnis beschreibt die Erkennung in dieser Umgebung. Es sagt nichts dar\u00FCber aus, ob du richtig singst." }), _jsx("div", { className: "checkList", children: findings.map((r, i) => (_jsxs("div", { children: [_jsxs("div", { children: [_jsx("strong", { children: r.name }), _jsxs("small", { className: r.check ? "retry" : "", children: [r.check ? "Prüfen · " : "", r.status, results[i].dip !== undefined && " · kurzer Pegelabfall"] })] }), _jsx("button", { "aria-label": r.name + " ansehen", onClick: () => {
                                            setIndex(i);
                                            setFrames(results[i].frames);
                                            setPhase("review");
                                        }, children: "Ansehen" })] }, r.name))) }), _jsx("button", { className: "start", onClick: () => go("tools"), children: "Jetzt einen Ton treffen" }), _jsx("small", { children: "Dort h\u00F6rst du einen Zielton und siehst, ob du h\u00F6her oder tiefer singst. Beim Wechsel werden die Testdaten verworfen." }), _jsx("button", { onClick: () => go("lesson"), children: "Zum Tagestraining" })] })) : (_jsxs(_Fragment, { children: [_jsxs("small", { className: "counts", children: ["Schritt ", index + 1, " von ", steps.length, " \u00B7 ", step.ms / 1000, " Sekunden"] }), _jsx("h1", { children: step.name }), !review && _jsx("p", { children: step.prompt }), !busy && !review && index > 0 && (_jsx("small", { children: "Warte den Countdown ab. Sing erst ab \u201EJetzt\u201C und h\u00F6re bei \u201ELoslassen\u201C auf." })), busy && (_jsxs(_Fragment, { children: [_jsx("strong", { className: "micCue", role: "status", children: phase === "starting"
                                        ? "Mikrofon erlauben …"
                                        : time < 0
                                            ? "Start in " + Math.ceil(-time / 1000)
                                            : time >= step.ms
                                                ? "Stopp"
                                                : index > 0 && time >= step.ms - 300
                                                    ? "Loslassen"
                                                    : index === 3
                                                        ? "Jetzt · Ma · " +
                                                            (1 + Math.floor(time / 1000)) +
                                                            " von 3"
                                                        : index > 0
                                                            ? "Jetzt · " + step.action
                                                            : step.action }), time >= 0 && (_jsxs("strong", { children: ["Noch", " ", Math.max(0, (step.ms - time) / 1000)
                                            .toFixed(1)
                                            .replace(".", ","), " ", "s"] }))] })), (busy || review) && (_jsx(Signal, { index: index, frames: frames, elapsed: review ? step.ms : Math.max(0, time) })), review && result && (_jsxs(_Fragment, { children: [_jsx("strong", { role: "status", children: result.status }), _jsx("p", { children: result.tip }), results[index].dip !== undefined && (_jsxs("small", { children: ["Bei etwa ", results[index].dip?.toFixed(2).replace(".", ","), " ", "s wurde die Aufnahme pl\u00F6tzlich sehr leise. Wenn du ohne Pause gesungen hast, wiederhole den Schritt. Das ist kein Hinweis auf einen falschen Ton."] })), index > 0 && (_jsxs("details", { className: "checkList", children: [_jsx("summary", { children: "Was hat die App gemessen?" }), _jsxs("small", { children: ["Bei", " ", Math.round((result.clear * 100) / Math.max(1, result.frames)), " ", "% der Messpunkte war eine Tonh\u00F6he klar erkennbar. Das ist keine Trefferquote. Die App hat ", result.gaps, " l\u00E4ngere L\u00FCcken zwischen erkannten T\u00F6nen und ", result.jumps, " gro\u00DFe Spr\u00FCnge gez\u00E4hlt."] })] })), record &&
                                    (results[index].clip ? (_jsx(Download, { clip: results[index].clip, index: index })) : (_jsx("small", { children: "Audioexport nicht verf\u00FCgbar. Die Messung funktioniert trotzdem." }))), _jsxs("button", { className: "start", onClick: () => complete ? setPhase("summary") : ready(index + 1), children: [complete ? "Zur Auswertung" : "Weiter", " ", _jsx(ArrowRight, { size: 18 })] })] })), error && _jsx("p", { role: "alert", children: error }), busy ? (_jsx("button", { onClick: () => cancel(), children: "Messung stoppen" })) : (_jsxs(_Fragment, { children: [!review && (_jsx("small", { children: "Nach zwei Sekunden geht es los. Das Mikrofon stoppt automatisch." })), _jsx("button", { className: review ? "" : "start", onClick: start, children: review ? (_jsxs(_Fragment, { children: [_jsx(RotateCcw, { size: 17 }), "Wiederholen"] })) : (_jsxs(_Fragment, { children: [_jsx(Mic, { size: 18 }), "Messung starten"] })) }), phase === "ready" && results[index] && (_jsx("button", { className: "plain", onClick: () => {
                                        setFrames(results[index].frames);
                                        setPhase("review");
                                        setError("");
                                    }, children: "Zum letzten Versuch" }))] }))] })) })] }));
}
