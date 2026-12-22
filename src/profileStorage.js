export const profileKey = "stimmraum.profile.v1";
export function readProfile() {
    try {
        const data = JSON.parse(localStorage.getItem(profileKey) ?? "null");
        if (data &&
            Array.isArray(data.history) &&
            Number.isInteger(data.start) &&
            data.start >= 36 &&
            data.start <= 84)
            return {
                ...data,
                lessons: Array.isArray(data.lessons)
                    ? data.lessons
                        .filter((l) => l &&
                        Number.isInteger(l.start) &&
                        l.start >= 36 &&
                        l.start <= 84 &&
                        typeof l.day === "string" &&
                        typeof l.feedback === "string" &&
                        (l.focus === "up" || l.focus === "down") &&
                        Array.isArray(l.scores) &&
                        (l.scores.length === 4 || l.scores.length === 5) &&
                        (l.rotation === undefined ||
                            (Number.isInteger(l.rotation) &&
                                l.rotation >= 0 &&
                                l.rotation < 4)) &&
                        (l.row === undefined ||
                            (Number.isInteger(l.row) && l.row >= 0 && l.row < 4)) &&
                        (l.listening === undefined ||
                            (Number.isInteger(l.listening?.hit) &&
                                Number.isInteger(l.listening?.total) &&
                                l.listening.hit >= 0 &&
                                l.listening.total >= l.listening.hit &&
                                l.listening.total <= 2)) &&
                        l.scores.every((s) => Number.isInteger(s?.hit) &&
                            Number.isInteger(s?.total) &&
                            s.hit >= 0 &&
                            s.total >= s.hit &&
                            s.total <= 4))
                        .slice(-60)
                    : undefined,
            };
    }
    catch { }
    return { history: [] };
}
export function writeProfile(value) {
    try {
        if (value.start)
            localStorage.setItem(profileKey, JSON.stringify(value));
        else
            localStorage.removeItem(profileKey);
        return true;
    }
    catch {
        return false;
    }
}
