import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { AudioLines, ShieldCheck, CircleHelp, Minus, Plus, Volume2, Mic, Square, X, Music2, Activity, Headphones, Check, ArrowUp, ArrowDown, } from "lucide-react";
import { cents, direction, hz, nameOf, tolerance } from "./pitch";
import MicCheck from "./MicCheck";
import { Studio } from "./audio";
import "./style.css";
import PitchLane from "./PitchLane";
import { sequence } from "./timeline";
import Song from "./SongMode";
import Assessment from "./Placement";
import Guide from "./Guide";
import ProfilePage from "./Profile";
import { readProfile, writeProfile } from "./profileStorage";
import { Today, Training } from "./Training";
import { measure, today, } from "./rangeAnalysis";
function Artwork() {
    return (_jsxs("svg", { className: "art", viewBox: "0 0 450 140", "aria-hidden": "true", children: [_jsx("defs", { children: _jsxs("linearGradient", { id: "wave", children: [_jsx("stop", { stopColor: "#b69aff", stopOpacity: "0" }), _jsx("stop", { offset: ".38", stopColor: "#8961fa" }), _jsx("stop", { offset: ".75", stopColor: "#af82fa" }), _jsx("stop", { offset: "1", stopColor: "#ff937a", stopOpacity: ".1" })] }) }), Array.from({ length: 22 }, (_, i) => (_jsx("path", { fill: "none", stroke: "url(#wave)", strokeWidth: "1.2", opacity: ".62", d: `M0 85 C100 ${130 - i * 4} 108 ${-30 + i * 6} 205 ${72 + i * 2} S310 ${145 - i * 7} 450 ${34 + i * 3}` }, i))), _jsxs("g", { fill: "#7549e8", children: [_jsx("path", { transform: "translate(254 16) rotate(12)", d: "M0 0L45 -14V28a11 8 -20 1 1 -6 -6V0L6 10V42a11 8 -20 1 1 -6 -6Z" }), _jsx("path", { d: "M122 16 Q123 26 132 27 Q123 28 122 38 Q121 28 112 27 Q121 26 122 16M363 87l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" })] }), _jsx(Music2, { x: "166", y: "85", width: "36", height: "36", stroke: "#fa906c", strokeWidth: "3", transform: "rotate(-16 184 103)" }), _jsx("path", { fill: "#ff996d", d: "M352 12l3 10 10 3-10 3-3 10-3-10-10-3 10-3Z" }), _jsx("circle", { cx: "224", cy: "40", r: "3", fill: "#b9a2ff" })] }));
}
function App() {
    const [guide, setGuide] = useState(false);
    const [screen, setScreen] = useState("home");
    function navigate(screen) {
        stop();
        setError("");
        setPending(undefined);
        setNotice("");
        if (screen === "guide")
            setGuide(true);
        else if (screen === "song")
            setSong(true);
        else
            setScreen(screen);
        window.scrollTo(0, 0);
    }
    const [song, setSong] = useState(false);
    const [profile, setProfile] = useState(readProfile);
    const [assessment, setAssessment] = useState();
    const [showProfile, setShowProfile] = useState(false);
    const [pending, setPending] = useState();
    const [notice, setNotice] = useState("");
    function saveProfile(value) {
        if (!writeProfile(value))
            return false;
        setProfile(value);
        return true;
    }
    function recordTraining(rating) {
        if (!pending)
            return;
        const saved = saveProfile({
            ...profile,
            history: [
                ...profile.history,
                { ...pending, day: today(), rating, target, stage: "Training" },
            ],
        });
        setPending(undefined);
        setNotice(!saved
            ? "Speichern fehlgeschlagen."
            : rating === "Anstrengend"
                ? "Gespeichert. Mach bitte eine Pause."
                : "Messung im Stimmprofil gespeichert.");
    }
    const [studio] = useState(() => new Studio());
    const [target, setTarget] = useState(() => {
        try {
            const n = Number(localStorage.getItem("target"));
            if (Number.isInteger(n) && n >= 36 && n <= 84)
                return n;
        }
        catch { }
        return 60;
    });
    const [state, setState] = useState("off");
    const [playing, setPlaying] = useState(false);
    const [error, setError] = useState("");
    const epoch = useRef(undefined);
    const [points, setPoints] = useState([]);
    const help = useRef(null);
    const active = state === "on", waiting = state === "waiting";
    const current = playing ? undefined : points.at(-1)?.note;
    const delta = current === undefined ? undefined : current - target;
    const hit = delta !== undefined && Math.abs(delta) <= tolerance;
    const Icon = hit
        ? Check
        : delta === undefined
            ? Activity
            : delta > 0
                ? ArrowDown
                : ArrowUp;
    function stop() {
        studio.stop();
        setState("off");
        epoch.current = undefined;
        setPoints([]);
    }
    useEffect(() => {
        const hide = () => {
            if (document.hidden)
                stop();
        };
        document.addEventListener("visibilitychange", hide);
        return () => {
            document.removeEventListener("visibilitychange", hide);
            studio.stop();
        };
    }, [studio]);
    function change(n) {
        setPending(undefined);
        setNotice("");
        setTarget(n);
        epoch.current = undefined;
        setPoints([]);
        try {
            localStorage.setItem("target", String(n));
        }
        catch { }
    }
    async function listen() {
        setPending(undefined);
        setNotice("");
        setPlaying(true);
        setError("");
        epoch.current = undefined;
        setPoints([]);
        try {
            await studio.play(target);
        }
        catch {
            setError("Ton konnte nicht abgespielt werden. Prüfe deine Audioausgabe.");
        }
        finally {
            epoch.current = undefined;
            setPoints([]);
            setPlaying(false);
        }
    }
    async function toggle() {
        setError("");
        setNotice("");
        setPending(undefined);
        if (active || waiting) {
            if (active && profile.start)
                setPending(measure(points, target));
            stop();
            return;
        }
        setState("waiting");
        try {
            const started = await studio.start((note, preview) => {
                const now = performance.now();
                epoch.current ??= now;
                const time = now - epoch.current;
                setPoints((old) => [
                    ...old.filter((p) => time - p.time <= 6000),
                    { time, note, preview },
                ]);
            }, () => {
                stop();
                setError("Mikrofon getrennt. Bitte erneut starten.");
            });
            if (started)
                setState("on");
        }
        catch (e) {
            stop();
            setError(e instanceof Error && e.name === "NotAllowedError"
                ? "Erlaube den Mikrofonzugriff in den Website-Einstellungen und starte erneut."
                : !navigator.mediaDevices
                    ? "Öffne die App über HTTPS oder localhost."
                    : "Kein Mikrofon verfügbar. Prüfe Anschluss und Zugriffsrechte.");
        }
    }
    const status = error ||
        (playing
            ? "Hör gut zu …"
            : waiting
                ? "Zugriff im Browser erlauben"
                : !active
                    ? "Mikrofon aus"
                    : delta === undefined
                        ? points.at(-1)?.preview !== undefined
                            ? "Ton noch unsicher"
                            : "Noch kein klarer Ton"
                        : direction(delta));
    return (_jsxs(_Fragment, { children: [_jsx("header", { children: _jsxs("nav", { children: [_jsxs("strong", { children: [_jsx("b", { children: _jsx(AudioLines, { size: 25 }) }), "Stimmraum"] }), _jsxs("small", { children: [_jsx(ShieldCheck, { size: 17 }), "Audio bleibt lokal"] }), screen === "tools" &&
                            !assessment &&
                            !guide &&
                            !showProfile &&
                            !song && (_jsx("button", { className: "homeLink", disabled: playing || waiting, onClick: () => navigate("home"), children: "Heute" })), screen !== "lesson" &&
                            screen !== "check" &&
                            !assessment &&
                            !guide &&
                            !showProfile &&
                            !song && (_jsx("button", { className: "profileLink", disabled: playing || waiting, onClick: () => {
                                stop();
                                setError("");
                                setPending(undefined);
                                setNotice("");
                                setShowProfile(true);
                            }, children: "Stimmprofil" })), !song &&
                            !assessment &&
                            screen !== "lesson" &&
                            screen !== "check" &&
                            (screen !== "tools" || guide || showProfile) && (_jsxs("button", { onClick: () => help.current?.showModal(), children: [_jsx(CircleHelp, { size: 18 }), "Hilfe"] }))] }) }), assessment ? (_jsx(Assessment, { ...assessment, profile: profile, exit: () => setAssessment(undefined), save: (value) => {
                    if (!saveProfile(value))
                        return false;
                    change(value.start);
                    setAssessment(undefined);
                    setShowProfile(true);
                    return true;
                } })) : song ? (_jsx(Song, { profile: profile, target: target, back: () => setSong(false) })) : guide ? (_jsx(Guide, { direct: () => {
                    setShowProfile(false);
                    setGuide(false);
                    navigate("tools");
                }, existing: !!profile.start, initial: profile.start ?? target, finish: (note, single) => {
                    if (note !== undefined && single) {
                        setAssessment({ start: note, single });
                        setGuide(false);
                        return;
                    }
                    if (note !== undefined) {
                        setScreen("tools");
                        change(note);
                        if (!saveProfile({ ...profile, start: note }))
                            setNotice("Startton konnte nicht dauerhaft gespeichert werden.");
                    }
                    setGuide(false);
                } })) : showProfile ? (_jsx(ProfilePage, { home: screen === "home", profile: profile, target: target, save: saveProfile, back: (n) => {
                    if (n !== undefined) {
                        setScreen("tools");
                        change(n);
                    }
                    setShowProfile(false);
                }, redo: () => setGuide(true) })) : screen === "home" ? (_jsx(Today, { profile: profile, open: navigate, children: _jsx(Artwork, {}) })) : screen === "check" ? (_jsx(MicCheck, { go: navigate })) : screen === "lesson" ? (_jsx(Training, { profile: profile, save: saveProfile, exit: () => navigate("home") })) : (_jsxs("main", { children: [_jsxs("section", { children: [_jsx(Artwork, {}), _jsxs("button", { className: "toolHelp", onClick: () => help.current?.showModal(), children: [_jsx(CircleHelp, { size: 16 }), " Hilfe"] }), _jsx("label", { children: "GESANGS\u00DCBUNG" }), _jsx("h1", { children: "Ton treffen" }), _jsx("p", { children: "H\u00F6r dir den Zielton an und sing ihn nach." }), _jsxs("button", { className: "songEntry", disabled: playing || waiting, onClick: () => {
                                    stop();
                                    setError("");
                                    setPending(undefined);
                                    setSong(true);
                                    window.scrollTo(0, 0);
                                }, children: [_jsx(Music2, { size: 18 }), "Song-Modus"] })] }), _jsxs("article", { children: [_jsxs("div", { className: "controls", children: [_jsxs("div", { className: "select", children: [_jsx("button", { "aria-label": "Halbton tiefer", disabled: playing || target <= 36, onClick: () => change(target - 1), children: _jsx(Minus, {}) }), _jsxs("div", { children: [_jsx("small", { children: profile.start === target
                                                            ? "Startton"
                                                            : profile.start
                                                                ? "Übungston"
                                                                : "Frei gewählt" }), _jsxs("strong", { children: [nameOf(target), " ", _jsxs("em", { children: [Math.round(hz(target)), " Hz"] })] })] }), _jsx("button", { "aria-label": "Halbton h\u00F6her", disabled: playing || target >= 84, onClick: () => change(target + 1), children: _jsx(Plus, {}) })] }), _jsxs("button", { className: "hear", onClick: listen, disabled: playing || waiting, children: [_jsx(Volume2, {}), playing ? "Spielt …" : "Ton anhören"] }), _jsxs("button", { className: "start", onClick: toggle, disabled: playing, children: [active || waiting ? _jsx(Square, { size: 17 }) : _jsx(Mic, {}), active
                                                ? "Mikrofon stoppen"
                                                : waiting
                                                    ? "Abbrechen"
                                                    : "Mikrofon starten"] })] }), _jsxs("div", { className: "chart", children: [_jsxs("div", { className: "legend", children: [_jsx("span", { children: "Zielton" }), _jsx("span", { children: "Deine Stimme" }), _jsx("small", { className: active ? "live" : "", children: active ? "Live" : waiting ? "Verbinden …" : "Inaktiv" })] }), _jsx(PitchLane, { live: active && !playing, loop: true, samples: playing ? [] : points, cues: sequence([target], ["Ah"], 2500) })] }), _jsxs("footer", { children: [_jsxs("div", { children: [_jsx("small", { children: "Dein Ton" }), _jsxs("strong", { children: [current === undefined ? "–" : nameOf(current), " ", _jsx("em", { children: current !== undefined &&
                                                            Math.round(hz(current)) +
                                                                " Hz · " +
                                                                cents(current, target) })] })] }), _jsxs("div", { className: hit ? "hit" : "", children: [_jsx("small", { children: "Feedback" }), _jsxs("strong", { role: "status", children: [_jsx(Icon, { size: 20 }), status] })] })] })] }), pending && (_jsxs("div", { className: "trainingSave", children: ["Wie f\u00FChlte sich ", nameOf(pending.note), " an? W\u00E4hle eine Antwort zum Speichern im Profil.", _jsx("div", { className: "ratings", children: ["Leicht", "Nur kurz", "Unsicher", "Anstrengend"].map((r) => (_jsx("button", { onClick: () => recordTraining(r), children: r }, r))) }), _jsx("button", { className: "restart", onClick: () => setPending(undefined), children: "Nicht speichern" })] })), notice && _jsx("aside", { role: "status", children: notice }), _jsxs("aside", { children: [_jsx(Headphones, { size: 18 }), "Mit Kopfh\u00F6rern erkennt die App deine Stimme besser."] }), _jsxs("button", { className: "restart", disabled: playing || waiting, onClick: () => {
                            stop();
                            setError("");
                            setPending(undefined);
                            setNotice("");
                            setGuide(true);
                        }, children: [_jsx(AudioLines, { size: 18 }), "Stimmanalyse starten"] })] })), _jsxs("dialog", { ref: help, children: [_jsx("button", { "aria-label": "Schlie\u00DFen", onClick: () => help.current?.close(), children: _jsx(X, {}) }), guide ? (_jsxs(_Fragment, { children: [_jsx("h2", { children: "Deinen Ton finden" }), _jsx("p", { children: "Starte das Mikrofon und summe, sobald \u201EJetzt summen\u201C erscheint. Die Linie beginnt mit deinem ersten erkannten Ton. Das Mikrofon stoppt nach jedem Versuch." }), _jsx("p", { children: "Beim Nachsingen folgst du den violetten Balken. Ein grauer Punkt ist eine unsichere Sch\u00E4tzung und z\u00E4hlt nicht. Gr\u00FCn zeigt Treffer, Orange Abweichungen. Die Mitte jeder Silbe z\u00E4hlt als getroffen, wenn mindestens 60 % der klaren Messwerte im Zielband liegen. Die App kennt die Zeitfenster und erkennt keine W\u00F6rter." }), _jsx("p", { children: "Wenn sich etwas anstrengend anf\u00FChlt, pausiere oder brich ab. Dein bisheriger Zielton bleibt erhalten." })] })) : showProfile ? (_jsxs(_Fragment, { children: [_jsx("h2", { children: "Dein Stimmprofil" }), _jsx("p", { children: "Best\u00E4tige deinen Startton oder summe neu. In der Bereichsanalyse h\u00F6rst du jeweils einen Ton und singst ihn nach. W\u00E4hle danach, wie er sich angef\u00FChlt hat." }), _jsx("p", { children: "Der heutige Komfortbereich verbindet benachbarte leichte T\u00F6ne rund um den Startton. Die bisherige Spannweite zeigt den tiefsten und h\u00F6chsten gemessenen Ton. L\u00FCcken bleiben offen." }), _jsx("p", { children: "Bei Anstrengung bitte aufh\u00F6ren. Du entscheidest am Ende, ob die Ergebnisse gespeichert werden." })] })) : screen === "home" ? (_jsxs(_Fragment, { children: [_jsx("h2", { children: "Dein t\u00E4gliches Training" }), _jsx("p", { children: "Beginne mit \u201ETraining starten\u201C. Summe frei und best\u00E4tige, dass sich der Ton gut anf\u00FChlt. Dann h\u00F6rst du zuerst dem Klavier zu und singst nach drei Klicks allein." }), _jsx("p", { children: "Die farbigen Balken zeigen Tonh\u00F6he und Dauer. Gr\u00FCn bedeutet getroffen. Deine abgeschlossenen Stunden findest du im Stimmprofil. Sie bleiben in diesem Browser." })] })) : (_jsxs(_Fragment, { children: [_jsx("h2", { children: "So \u00FCbst du" }), _jsx("p", { children: "W\u00E4hle mit \u2212 und + einen angenehmen Ton. Jeder Schritt ist ein Halbton. C4 ist das mittlere C, Hz gibt die Schwingungen pro Sekunde an." }), _jsx("p", { children: "H\u00F6r den Ton an, starte das Mikrofon und sing ein ruhiges \u201EAh\u201C. Beim Vorspielen pausiert die Bewertung." }), _jsx("p", { children: "Die Balken wandern von rechts zur Zeitmarke. Sing im violetten Band. Gr\u00FCn zeigt Treffer, Orange zeigt Abweichungen. Die Balken wiederholen sich alle 2,5 Sekunden. Atme jederzeit durch. Am Rand liegen auch T\u00F6ne au\u00DFerhalb der sichtbaren Skala." }), _jsx("p", { children: "Ein grauer Punkt zeigt einen noch unsicheren Ton. Daf\u00FCr gibt es keine Wertung. Bei L\u00FCcken geh n\u00E4her ans Mikrofon und reduziere Nebenger\u00E4usche. Es wird kein Ton gespeichert. Beim Tabwechsel endet die Messung." })] })), " "] })] }));
}
createRoot(document.getElementById("root")).render(_jsx(App, {}));
