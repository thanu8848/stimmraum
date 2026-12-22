export function sequence(notes, labels, duration) {
    return notes.map((note, i) => ({
        note,
        label: labels[i],
        start: i * duration,
        duration,
    }));
}
export function atTime(cues, time) {
    return cues.findIndex((c) => time >= c.start && time < c.start + c.duration);
}
export const playhead = 36;
export const windowMs = 5000;
export function position(time, now) {
    return playhead + ((time - now) * 100) / windowMs;
}
export function repeating(note, now) {
    const origin = (Math.floor(now / 2500) - 1) * 2500;
    return [0, 1, 2, 3].map((i) => ({
        note,
        label: "Ah",
        start: origin + i * 2500,
        duration: 2500,
    }));
}
