import { connected, summarize } from "./rangeAnalysis.ts";
import { tolerance } from "./pitch.ts";
// Original lyrics and melody. Each word has one syllable.
// Last syllable lasts two beats, then one beat for breathing.
export const lines = [
    ["Hell", "wird", "der", "Tag"],
    ["Licht", "fällt", "ins", "Tal"],
    ["Ich", "hol", "tief", "Luft"],
    ["und", "sing", "mich", "frei"],
];
const offsets = [0, 2, 2, 4, 4, 2, 2, 0, 0, 2, 4, 2, 2, 4, 2, 0];
export const beat = 1200;
export const countInterval = beat;
export const lead = beat + countInterval * 3;
export function melody(base, line) {
    return offsets.flatMap((step, i) => {
        const row = Math.floor(i / 4);
        if (line !== undefined && line !== row)
            return [];
        return [
            {
                start: ((line === undefined ? row * 6 : 0) + (i % 4)) * beat,
                duration: (i % 4 === 3 ? 2 : 1) * beat,
                label: lines[row][i % 4],
                note: base + step,
                row,
            },
        ];
    });
}
export function fitSong(profile, fallback) {
    const start = profile.start ?? fallback;
    const { training, repeated, blocked } = summarize(profile.history, start);
    const stable = connected(start, repeated);
    const safe = training.length >= 2 ? training : stable.length >= 2 ? stable : training;
    let base = 36, best = Infinity;
    for (let candidate = 36; candidate <= 80; candidate++) {
        const cost = melody(candidate).reduce((sum, c) => {
            const distance = safe.length
                ? Math.min(...safe.map((n) => Math.abs(n - c.note)))
                : 0;
            return (sum +
                (c.duration / beat) *
                    (distance ** 2 * 100 +
                        (c.note - start) ** 2 +
                        (blocked.has(c.note) ? 100000 : 0)));
        }, 0);
        if (cost < best) {
            best = cost;
            base = candidate;
        }
    }
    return {
        base,
        safe,
        blocked,
        source: safe === stable
            ? "Wiederholt angenehm"
            : safe.length >= 2
                ? "Heute angenehm"
                : profile.start
                    ? "Persönlicher Startton"
                    : "Übungston",
    };
}
export function songResult(cues, samples) {
    return cues.map((c) => {
        // Exclude the piano cue, attack and release. Never score silence.
        const middle = samples.filter((p) => p.time >= c.start + 400 && p.time <= c.start + c.duration - 100);
        let heard = 0, hit = 0, high = 0, low = 0;
        for (let i = 1; i < middle.length; i++) {
            const a = middle[i - 1], b = middle[i], dt = b.time - a.time;
            if (a.note === undefined || b.note === undefined || dt > 100 || dt <= 0)
                continue;
            heard += dt;
            const diff = b.note - c.note;
            if (Math.abs(diff) <= tolerance + 1e-8)
                hit += dt;
            else if (diff > 0)
                high += dt;
            else
                low += dt;
        }
        const verdict = heard < 320
            ? "Unklar"
            : heard < (c.duration - 500) * 0.5
                ? "Kurz"
                : hit >= 0.6 * heard
                    ? "Getroffen"
                    : high >= 0.6 * heard
                        ? "Zu hoch"
                        : low >= 0.6 * heard
                            ? "Zu tief"
                            : "Schwankend";
        return { ...c, verdict };
    });
}
export function pianoLead(cues) {
    const last = cues[cues.length - 1];
    return last.start + last.duration + 3 * countInterval;
}
// The common audio clock reaches zero on the singer's downbeat.
export function echoClock(time, cues) {
    const listening = time < -3 * countInterval;
    return {
        listening,
        display: listening ? Math.max(0, time + pianoLead(cues)) : time,
    };
}
export function lineAdvice(summary) {
    const index = summary.findIndex((c) => c.verdict !== "Getroffen" && c.verdict !== "Unklar");
    if (index === -1) {
        const missing = summary.find((c) => c.verdict === "Unklar");
        return missing
            ? "Bei „" +
                missing.label +
                "“ war kein klarer Ton zu hören. Sing die Zeile noch einmal in Ruhe."
            : "Alle vier Töne getroffen. Du kannst zur nächsten Zeile gehen oder diese wiederholen.";
    }
    const c = summary[index];
    const word = "„" + c.label + "“";
    if (c.verdict === "Kurz")
        return ("Halte " +
            word +
            " bis zum Ende des Balkens (" +
            (c.duration / 1000).toFixed(1).replace(".", ",") +
            " Sekunden).");
    if (c.verdict === "Schwankend")
        return "Versuche, " + word + " gleichmäßig auf einer Höhe zu halten.";
    const direction = c.verdict === "Zu tief" ? "höher" : "tiefer";
    const prev = summary[index - 1];
    const hint = !prev || prev.verdict !== "Getroffen"
        ? ""
        : prev.note === c.note
            ? " Bleib auf derselben Höhe wie bei „" + prev.label + "“."
            : c.note > prev.note
                ? " Die Melodie steigt hier an."
                : " Die Melodie geht hier nach unten.";
    return "Sing " + word + " etwas " + direction + "." + hint;
}
