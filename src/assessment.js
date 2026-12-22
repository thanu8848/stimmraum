import { phrase, line } from "./exerciseLibrary.ts";
import { fitSong, songResult } from "./song.ts";
import { today } from "./rangeAnalysis.ts";
import { nameOf, tolerance } from "./pitch.ts";
function shuffle(values) {
    for (let i = values.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [values[i], values[j]] = [values[j], values[i]];
    }
    return values;
}
export function questions() {
    const pairs = shuffle([3, -3, 0, 1, -1, 0]).map((d, i) => ({
        a: [60 + i],
        b: [60 + i + d],
        answer: d === 0 ? "Gleich" : d > 0 ? "Höher" : "Tiefer",
    }));
    const phrases = shuffle([0, 2, 0, -2]).map((d, i) => {
        const a = [60 + i, 64 - i, 62 + i];
        return { a, b: [a[0], a[1] + d, a[2]], answer: d ? "Anders" : "Gleich" };
    });
    return [...pairs, ...phrases];
}
export function exercises(profile, start) {
    const { base, safe, blocked } = fitSong({ ...profile, start }, start);
    // Preserve the song intervals whenever possible. A narrow, known range gets
    // a smaller three-note pattern rather than asking for unconfirmed extremes.
    const notes = [base, base + 2, base + 4];
    if (safe.length >= 3 && !notes.every((n) => safe.includes(n))) {
        const i = Math.max(0, Math.min(safe.length - 3, safe.indexOf(start) - 1));
        notes.splice(0, 3, ...safe.slice(i, i + 3));
    }
    const tasks = ["rise", "fall", "jumpUp", "jumpDown"].map((pattern, i) => ({
        title: ["Aufwärts", "Abwärts", "Sprung nach oben", "Sprung nach unten"][i],
        song: false,
        blind: false,
        cues: phrase(notes, pattern, "Ma", i),
    }));
    for (let i = 0; i < 4; i++)
        tasks.push({
            title: "Hell wird der Tag",
            song: true,
            blind: i === 3,
            cues: line(notes, i),
        });
    return {
        tasks,
        notes,
        blocked: blocked.has(start) || notes.some((n) => blocked.has(n)),
        verified: notes.every((n) => safe.includes(n)),
    };
}
export function evaluate(cues, trace) {
    return songResult(cues, trace).map((c) => {
        const samples = trace
            .filter((p) => p.time >= c.start + 400 &&
            p.time <= c.start + c.duration - 100 &&
            p.note !== undefined)
            .map((p) => p.note)
            .sort((a, b) => a - b);
        const middle = samples[Math.floor(samples.length / 2)];
        const stable = samples.length > 0 &&
            samples[Math.floor(samples.length * 0.75)] -
                samples[Math.floor(samples.length * 0.25)] <=
                0.8;
        const usable = c.verdict !== "Unklar" && c.verdict !== "Kurz";
        return {
            ...c,
            actual: usable && stable ? middle : undefined,
            steady: usable ? stable : undefined,
        };
    });
}
export const titles = {
    ear: "Tonhöhen unterscheiden",
    recognize: "Melodien unterscheiden",
    single: "Einzelne Töne treffen",
    melody: "Zieltöne auf „Ma“",
    up: "Aufwärts wechseln",
    down: "Abwärts wechseln",
    jumps: "Größere Sprünge",
    steady: "Lange Töne stabil halten",
    song: "Testlied mit Tonbalken",
    blind: "Letzte Zeile ohne Tonbalken",
};
export function report(start, notes, single, answers, takes) {
    const counts = Object.fromEntries(Object.keys(titles).map((k) => [k, { hit: 0, total: 0 }]));
    counts.single = { hit: single.hit, total: single.total };
    const evidence = new Map();
    function add(k, ok, trial) {
        counts[k].total++;
        if (ok)
            counts[k].hit++;
        else {
            if (!evidence.has(k))
                evidence.set(k, new Set());
            evidence.get(k).add(trial);
        }
    }
    answers.forEach((v, i) => {
        if (v !== undefined)
            add(i < 6 ? "ear" : "recognize", v, i);
    });
    let shifted = 0;
    const misses = { up: [], down: [] };
    function correction(k) {
        const errors = misses[k];
        const small = errors.filter((e) => e < 0).length;
        const large = errors.length - small;
        if (small >= 2 && small > large)
            return "Deine Schritte waren meist zu klein. ";
        if (large >= 2 && large > small)
            return "Deine Schritte waren meist zu groß. ";
        return "Deine Tonabstände wechselten in der Größe. ";
    }
    const failedWords = [];
    takes.forEach((take, i) => {
        if (!take)
            return;
        const offsets = take.flatMap((t) => t.actual === undefined ? [] : [t.actual - t.note]);
        if (i < 4 &&
            offsets.length === take.length &&
            offsets.length >= 3 &&
            Math.max(...offsets) - Math.min(...offsets) <= 0.5 &&
            offsets.every((x) => Math.abs(x) > tolerance + 1e-8))
            shifted++;
        take.forEach((t, j) => {
            if (t.verdict === "Unklar")
                return;
            const ok = t.verdict === "Getroffen";
            add(i < 4 ? "melody" : i === 7 ? "blind" : "song", ok, i);
            if (i >= 4 && !ok)
                failedWords.push({ index: i, label: t.label, verdict: t.verdict });
            if (t.duration >= 2000 && t.steady !== undefined)
                add("steady", t.steady, i);
            const prev = take[j - 1];
            if (prev?.actual === undefined ||
                t.actual === undefined ||
                t.note === prev.note)
                return;
            const delta = t.note - prev.note;
            const accurate = Math.abs(t.actual - prev.actual - delta) <= 0.5 + 1e-8;
            const key = delta > 0 ? "up" : "down";
            if (!accurate)
                misses[key].push((t.actual - prev.actual - delta) * Math.sign(delta));
            add(key, accurate, i);
            if (Math.abs(delta) >= 3)
                add("jumps", accurate, i);
        });
    });
    const tips = [];
    function suggest(skill, text, task) {
        const { hit, total } = counts[skill];
        if (total >= 3 &&
            total - hit >= 2 &&
            hit / total < 0.75 &&
            ((skill === "single" && single.missedBoth) ||
                (evidence.get(skill)?.size ?? 0) >= 2))
            tips.push({ skill, text, task });
    }
    suggest("ear", "Hör zwei Töne mehrmals an. Entscheide zuerst nur, ob der zweite höher, tiefer oder gleich klingt.", -1);
    suggest("recognize", "Vergleiche zwei kurze Folgen. Achte beim zweiten Hören besonders auf den mittleren Ton.", -2);
    suggest("single", "Hör deinen Startton an und antworte dreimal auf „Ma“. Prüfe jedes Mal den Anfang des Tons.", -3);
    suggest("up", correction("up") +
        "Sing drei Töne auf „Ma“ aufwärts. Halte den ersten kurz fest und höre auf den Abstand zum nächsten.", 0);
    suggest("down", correction("down") +
        "Sing die fallende Folge auf „Ma“. Geh bewusst von Stufe zu Stufe und halte den letzten Ton.", 1);
    suggest("jumps", "Übe den Sprung vom tiefsten zum höchsten Übungston und wieder zurück. Wiederhole die Folge zweimal.", 2);
    suggest("steady", "Halte das letzte Wort der Zeile für zwei Schläge auf derselben Höhe. Beobachte die Linie.", 4);
    suggest("melody", shifted >= 2
        ? "Die Abstände passen mehrfach, der Anfangston ist verschoben. Hör zuerst nur auf den Einstieg und sing die Folge dann nach."
        : "Übe die drei Zieltöne langsam auf „Ma“. Vergleiche nach jedem Versuch deine Linie mit den Balken.", 0);
    const word = failedWords.find((w) => w.index !== 7);
    if (word)
        suggest("song", "Übe Zeile " +
            (word.index - 3) +
            " noch einmal. " +
            {
                "Zu hoch": "Sing „" + word.label + "“ etwas tiefer.",
                "Zu tief": "Sing „" + word.label + "“ etwas höher.",
                Kurz: "Halte „" + word.label + "“ bis zum Ende.",
                Schwankend: "Halte „" + word.label + "“ ruhig auf einer Höhe.",
            }[word.verdict], word.index);
    tips.sort((a, b) => counts[a.skill].hit / counts[a.skill].total -
        counts[b.skill].hit / counts[b.skill].total);
    const strong = Object.keys(counts).filter((k) => k !== "blind" &&
        counts[k].total >= 3 &&
        counts[k].hit / counts[k].total >= 0.8);
    return { date: today(), start, counts, tips, strong, shifted, notes };
}
export function span(notes) {
    return notes.length
        ? nameOf(notes[0]) + " – " + nameOf(notes.at(-1))
        : "Offen";
}
