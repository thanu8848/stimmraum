import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
import { pianoKey } from "./piano";
import { atTime } from "./timeline";
import { nameOf } from "./pitch";
export default function Compare({ take, cues, discard, }) {
    const player = useRef(undefined);
    const [section, setSection] = useState("all");
    const [play, setPlay] = useState();
    const [failed, setFailed] = useState(false);
    const selection = cues.filter((c, i) => section === "all" || section === "line" + c.row || section === "word" + i);
    const first = selection[0], last = selection.at(-1);
    const seconds = (last.start + last.duration - first.start) / 1000;
    function stop() {
        const p = player.current;
        player.current = undefined;
        if (p) {
            window.clearInterval(p.timer);
            void p.ctx.close();
        }
        setPlay(undefined);
    }
    useEffect(() => {
        function hide() {
            if (document.hidden)
                stop();
        }
        document.addEventListener("visibilitychange", hide);
        return () => {
            stop();
            document.removeEventListener("visibilitychange", hide);
        };
    }, []);
    async function start(mode) {
        stop();
        setFailed(false);
        try {
            const ctx = new AudioContext();
            const p = { ctx };
            player.current = p;
            await ctx.resume();
            if (player.current !== p)
                return;
            const base = ctx.currentTime + 0.05;
            const vocalStart = mode === "Vergleichen" ? seconds + 0.45 : 0;
            const duration = vocalStart + seconds;
            if (mode !== "Meine Stimme") {
                for (const cue of selection)
                    pianoKey(ctx, base + (cue.start - first.start) / 1000, cue.note, cue.duration / 1000, 0.2);
            }
            if (mode !== "Klavier") {
                const source = ctx.createBufferSource(), gain = ctx.createGain();
                source.buffer = take;
                const t = base + vocalStart;
                gain.gain
                    .setValueAtTime(0, t)
                    .linearRampToValueAtTime(1, t + 0.008)
                    .setValueAtTime(1, t + seconds - 0.02)
                    .linearRampToValueAtTime(0, t + seconds);
                source.connect(gain).connect(ctx.destination);
                source.start(t, first.start / 1000, seconds);
            }
            function update() {
                if (player.current !== p)
                    return;
                const elapsed = Math.max(0, ctx.currentTime - base);
                if (elapsed >= duration) {
                    stop();
                    return;
                }
                const vocal = mode !== "Klavier" && elapsed >= vocalStart;
                const time = first.start + (elapsed - (vocal ? vocalStart : 0)) * 1000;
                const cue = selection[atTime(selection, time)];
                const title = cue
                    ? (vocal ? "Meine Stimme" : "Klavier") +
                        " · " +
                        cue.label +
                        " · Ziel " +
                        nameOf(cue.note)
                    : "Pause";
                setPlay({ title, progress: elapsed / duration });
            }
            update();
            p.timer = window.setInterval(update, 50);
        }
        catch {
            stop();
            setFailed(true);
        }
    }
    return (_jsxs("div", { className: "compare", children: [_jsx("strong", { children: "H\u00F6rvergleich" }), _jsxs("select", { value: section, "aria-label": "Abschnitt anh\u00F6ren", onChange: (event) => {
                    stop();
                    setSection(event.target.value);
                }, children: [_jsx("option", { value: "all", children: cues.length === 4 ? "Ganze Zeile" : "Ganzes Lied" }), cues.length > 4 &&
                        Array.from(new Set(cues.map((c) => c.row))).map((r) => (_jsxs("option", { value: "line" + r, children: ["Zeile ", r + 1] }, r))), cues.map((c, i) => (_jsxs("option", { value: "word" + i, children: [i + 1, ". ", c.label, " \u00B7 ", nameOf(c.note)] }, i)))] }), _jsx("div", { className: "buttons", children: ["Klavier", "Meine Stimme", "Vergleichen"].map((mode) => (_jsx("button", { className: mode === "Vergleichen" ? "start" : "", onClick: () => start(mode), children: mode }, mode))) }), play ? (_jsxs(_Fragment, { children: [_jsx("progress", { max: "1", value: play.progress }), _jsxs("div", { className: "listenState", children: [_jsx("span", { children: play.title }), _jsx("button", { onClick: stop, children: "Stopp" })] })] })) : (_jsx("small", { children: "\u201EVergleichen\u201C spielt erst das Klavier, dann deinen Gesang." })), failed && (_jsx("p", { role: "alert", children: "Wiedergabe nicht m\u00F6glich. Pr\u00FCfe deine Audioausgabe." })), _jsx("button", { className: "link", onClick: () => {
                    stop();
                    discard();
                }, children: "Aufnahme l\u00F6schen" })] }));
}
