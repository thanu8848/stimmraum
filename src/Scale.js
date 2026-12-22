import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { Volume2 } from "lucide-react";
import { Studio } from "./audio";
import { nameOf } from "./pitch";
import { orientation, connected, summarize, } from "./rangeAnalysis";
function span(notes) {
    if (!notes.length)
        return "Noch offen";
    return notes.length === 1
        ? nameOf(notes[0])
        : nameOf(Math.min(...notes)) + " – " + nameOf(Math.max(...notes));
}
export function Scale({ history, start, }) {
    const { training, light, reached, repeated, comfortable, blocked } = summarize(history, start);
    const stable = connected(start, repeated);
    const confirmed = orientation(stable, start);
    const notes = confirmed ? stable : training;
    const matches = confirmed ?? orientation(notes, start);
    const [studio] = useState(() => new Studio());
    const [playing, setPlaying] = useState();
    const [error, setError] = useState(false);
    useEffect(() => () => studio.stop(), [studio]);
    const low = Math.max(36, Math.min(start - 3, ...reached) - 1), high = Math.min(84, Math.max(start + 3, ...reached) + 1);
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "metrics", children: [_jsxs("div", { children: ["Startton", _jsx("strong", { children: nameOf(start) })] }), _jsxs("div", { children: ["Heute angenehm", _jsx("strong", { children: span(comfortable) })] }), _jsxs("div", { children: ["Bisher erreicht", _jsx("strong", { children: span([...reached]) })] })] }), _jsx("div", { className: "tones", children: Array.from({ length: high - low + 1 }, (_, i) => {
                    const n = low + i;
                    const state = light.has(n)
                        ? "easy"
                        : reached.has(n)
                            ? "seen"
                            : "unknown";
                    return (_jsxs("button", { className: state, disabled: playing !== undefined, "aria-label": nameOf(n) + " anhören", onClick: async () => {
                            setPlaying(n);
                            setError(false);
                            try {
                                await studio.play(n);
                            }
                            catch {
                                setError(true);
                            }
                            finally {
                                setPlaying(undefined);
                            }
                        }, children: [_jsx("span", { children: playing === n ? (_jsx(Volume2, { size: 16 })) : n === start ? ("★") : state === "easy" ? ("●") : state === "seen" ? ("◆") : ("○") }), nameOf(n)] }, n));
                }) }), _jsx("small", { children: "\u2605 Start \u00B7 \u25CF Heute leicht \u00B7 \u25C6 Erreicht \u00B7 \u25CB Offen" }), _jsx("small", { children: "Tippe auf einen Ton zum Anh\u00F6ren. Die Spannweite kann L\u00FCcken enthalten." }), error && _jsx("p", { role: "alert", children: "Wiedergabe nicht verf\u00FCgbar." }), _jsxs("div", { className: "repeat", children: [_jsx("strong", { children: "Orientierung zum Stimmfach" }), matches ? (_jsxs(_Fragment, { children: [_jsxs("p", { children: [confirmed ? "An mehreren Tagen leicht" : "Heute leicht", " \u00B7", " ", span(notes)] }), _jsx("p", { children: matches.length
                                    ? "Dieser Ausschnitt liegt vollständig in folgenden Vergleichsbereichen."
                                    : "Keiner der Vergleichsbereiche umfasst alle diese Töne." }), _jsx("div", { className: "matches", children: matches.map((r) => (_jsxs("span", { children: [r.name, " \u00B7 ", nameOf(r.low), "\u2013", nameOf(r.high)] }, r.name))) }), _jsx("p", { children: "Das zeigt \u00DCberschneidungen. F\u00FCr ein Stimmfach z\u00E4hlen auch Klangfarbe, Registerwechsel und die Lage, in der du l\u00E4ngere Passagen bequem singst." }), _jsx("a", { href: "https://yalelibrary.atlassian.net/wiki/spaces/YMD/pages/202030334", target: "_blank", rel: "noreferrer", children: "Vergleichswerte der Yale Library" })] })) : (_jsx("p", { children: "Noch offen. F\u00FCr den Vergleich brauchen wir mindestens f\u00FCnf benachbarte leichte T\u00F6ne, darunter T\u00F6ne unter und \u00FCber deinem Startton. Sing nur so weit, wie es angenehm bleibt." }))] }), _jsxs("div", { className: "repeat", children: [_jsx("strong", { children: "Wiederholt angenehm" }), _jsx("p", { children: repeated.size
                            ? [...repeated]
                                .sort((a, b) => a - b)
                                .map(nameOf)
                                .join(" · ")
                            : "Hier erscheinen Töne, die du an mindestens zwei Tagen leicht gesungen hast." })] }), blocked.size > 0 && (_jsxs("small", { children: ["Nach Anstrengung bleiben ", Array.from(blocked).map(nameOf).join(", "), " ", "f\u00FCr Empfehlungen gesperrt, bis sie an zwei Tagen wieder leicht gelingen."] }))] }));
}
