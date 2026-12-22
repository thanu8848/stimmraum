import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useLayoutEffect, useRef, useState, useEffect } from "react";
import { cents, direction, nameOf, tolerance } from "./pitch";
import { atTime, playhead, position, windowMs, repeating, } from "./timeline";
import "./lane.css";
const seconds = (ms) => (Math.ceil(ms / 100) / 10).toFixed(1).replace(".", ",") + " s";
const match = (n, t) => Math.abs(n - t) <= tolerance + 1e-8;
// The cursor stays fixed. Interpolate only up to the next expected mic frame.
// Measured timestamps remain the source of truth after any scheduling delay.
function useScroll(now, running) {
    const ref = useRef(null);
    useLayoutEffect(() => {
        const layer = ref.current;
        if (!layer)
            return;
        layer.style.transform = "none";
        if (!running ||
            window.matchMedia("(prefers-reduced-motion: reduce)").matches)
            return;
        const start = performance.now();
        let id;
        function tick() {
            const delta = Math.min(40, performance.now() - start);
            layer.style.transform = "translateX(" + (-delta * 100) / windowMs + "%)";
            if (delta < 40)
                id = requestAnimationFrame(tick);
        }
        id = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(id);
    }, [now, running]);
    return ref;
}
export default function PitchLane({ samples, cues, live, results, loop = false, demoStart, songTime, songReview = false, }) {
    const [demoTime, setDemoTime] = useState(0);
    useEffect(() => {
        if (demoStart === undefined) {
            setDemoTime(0);
            return;
        }
        const id = setInterval(() => setDemoTime(performance.now() - demoStart), 40);
        return () => clearInterval(id);
    }, [demoStart]);
    const song = songReview || songTime !== undefined;
    const demo = demoStart !== undefined;
    const last = samples.at(-1), now = songTime ?? (demo ? demoTime : (last?.time ?? 0));
    const review = songReview || (!song && !live && !!last && !loop);
    const moving = demo || (live && (!!last || song));
    const ref = useScroll(now, moving);
    const first = cues[0], end = cues.at(-1);
    const duration = end.start + end.duration;
    const bars = loop ? repeating(first.note, now) : cues;
    const active = live || demo ? atTime(bars, now) : -1;
    const current = bars[active];
    const target = current?.note ?? first.note;
    const free = first.note === undefined;
    const center = (song ? Math.min(...cues.map((c) => c.note)) + 2 : first.note) ??
        Math.round(samples.find((p) => p.note !== undefined)?.note ?? 60);
    const x = (t) => review ? Math.min(100, (t / duration) * 100) : position(t, now);
    const y = (n) => Math.max(3, Math.min(97, 50 - (n - center) * 19));
    const color = (note, goal) => goal === undefined ? "#3373cd" : match(note, goal) ? "#078262" : "#d36231";
    const note = last?.note;
    const cursor = note ?? last?.preview;
    const segments = [];
    const colors = [];
    let previous;
    for (const p of samples) {
        const prev = previous;
        previous = p;
        if (p.note === undefined ||
            prev?.note === undefined ||
            p.time - prev.time > 100 ||
            x(p.time) < -1)
            continue;
        const goal = loop
            ? first.note
            : (cues[atTime(cues, p.time)]?.note ?? end.note);
        const stroke = color(p.note, goal);
        const start = x(prev.time) * 6 + " " + y(prev.note) * 2;
        if (colors.at(-1) !== stroke || !segments.at(-1)?.endsWith("L" + start)) {
            colors.push(stroke);
            segments.push("M" + start);
        }
        segments[segments.length - 1] += "L" + x(p.time) * 6 + " " + y(p.note) * 2;
    }
    return (_jsxs("div", { className: "lane" + (loop ? " looping" : "") + (review ? " recap" : ""), children: [!loop && !song && (_jsx("div", { className: "laneLabels", children: cues.map((c, i) => (_jsxs("div", { className: i === active ? "singNow" : "", children: [i + 1, " \u00B7 ", c.label, cues.length === 3 && c.note !== undefined
                            ? " " + nameOf(c.note)
                            : "", _jsx("span", { children: active === i && moving
                                ? "noch " + seconds(Math.max(0, c.start + c.duration - now))
                                : seconds(c.duration) })] }, i))) })), _jsxs("div", { className: "roll", children: [_jsx("div", { className: "ruler", children: [2, 1, 0, -1, -2].map((d) => (_jsx("span", { className: !free && center + d === target ? "aim" : "", children: free && !last
                                ? d === 2
                                    ? "hoch"
                                    : d === -2
                                        ? "tief"
                                        : ""
                                : nameOf(center + d) }, d))) }), _jsxs("div", { className: "track", children: [!review && (_jsx("div", { className: "past", style: { width: playhead + "%" } })), _jsxs("div", { className: "scroll", ref: ref, children: [Array.from({ length: review ? 0 : 12 }, (_, i) => Math.floor(now / 500) * 500 + (i - 4) * 500).map((t) => (_jsx("i", { className: "beat", style: { left: x(t) + "%" } }, t))), bars.map((c, i) => (_jsx("div", { className: "cue" +
                                            (active === i ? " sounding" : "") +
                                            (free ? " neutral" : "") +
                                            (song && c.note === center + 2 ? " topNote" : ""), style: {
                                            left: x(c.start) + "%",
                                            width: x(c.start + c.duration) - x(c.start) + "%",
                                            top: y(c.note ?? center) + "%",
                                        }, children: _jsxs("span", { children: [c.label, !song && c.note !== undefined ? " · " + nameOf(c.note) : ""] }) }, c.start))), _jsx("svg", { viewBox: "0 0 600 200", preserveAspectRatio: "none", role: "img", "aria-label": "Gesungene Tonh\u00F6he im Zeitverlauf", children: segments.map((d, i) => (_jsx("path", { d: d, stroke: colors[i], strokeWidth: "3.5", fill: "none", strokeLinecap: "round", strokeLinejoin: "round", vectorEffect: "non-scaling-stroke" }, i))) })] }), !review && (_jsx("div", { className: "cursor", style: { left: playhead + "%" }, children: live && cursor !== undefined && (_jsx("i", { style: {
                                        top: y(cursor) + "%",
                                        background: note === undefined ? "#8b879e" : color(note, target),
                                    } })) }))] })] }), song ? null : results ? (_jsx("div", { className: "partResults", children: results.map((r, i) => (_jsx("div", { children: r ? (_jsxs(_Fragment, { children: [_jsx("bdi", { children: nameOf(r.pitch) }), " \u00B7 ", r.verdict, _jsx("div", { className: "precision", children: cents(r.pitch, cues[i].note) })] })) : ("Unklar") }, i))) })) : loop ? (_jsxs("div", { className: "timelineKey", children: [_jsx("span", { children: "Gesungen" }), _jsx("strong", { children: "Jetzt" }), _jsx("span", { children: "Als N\u00E4chstes" })] })) : live ? (_jsx("div", { className: note !== undefined && target !== undefined && match(note, target)
                    ? "matched"
                    : "", children: !last
                    ? "Jetzt einsetzen · Die Zeit startet mit deiner Stimme"
                    : note === undefined
                        ? last.preview !== undefined
                            ? "Ton noch unsicher"
                            : "Kein klarer Ton"
                        : nameOf(note) +
                            (target === undefined
                                ? " · Frei singen"
                                : " · " + direction(note - target)) })) : (_jsx("small", { children: demo
                    ? "Zuerst nur zuhören"
                    : review
                        ? "Dein Verlauf · von Anfang bis Ende"
                        : free
                            ? "Die blaue Linie zeigt deine Stimme ohne Bewertung."
                            : "Sing, wenn der Balken die Zeitmarke erreicht. Grün zeigt Treffer, Orange Abweichungen." }))] }));
}
