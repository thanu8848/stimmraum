import type { Counts, Result, Skill } from "./assessment.ts";
import type { Profile } from "./rangeAnalysis.ts";
import { latestLesson, today } from "./rangeAnalysis.ts";

export const areas = {
  ear: "Tonhöhen hören",
  single: "Einzelne Töne treffen",
  steady: "Stabil halten",
  rhythm: "Tonwechsel im Puls",
  duration: "Tonlänge",
  up: "Aufwärts wechseln",
  down: "Abwärts wechseln",
  jumps: "Intervalle",
  melody: "Melodien nachsingen",
  song: "Mit Text singen",
  blind: "Ohne Tonbalken singen",
};
export type Area = keyof typeof areas;
type Metrics = Partial<Record<Area, Counts>>;
export type Control = {
  note: number;
  mode: "manual" | "series";
  cents: number;
};
export type ProgressRecord = {
  version: 1;
  skills: Metrics;
  control?: Control;
  steadyNotes: number[];
};
export function validRecord(record: ProgressRecord) {
  const c = record?.control;
  return (
    record?.version === 1 &&
    !!record.skills &&
    typeof record.skills === "object" &&
    !Array.isArray(record.skills) &&
    Object.entries(record.skills).every(
      ([key, v]) =>
        Object.hasOwn(areas, key) &&
        v &&
        Number.isInteger(v.hit) &&
        Number.isInteger(v.total) &&
        v.hit >= 0 &&
        v.hit <= v.total &&
        v.total > 0 &&
        v.total <= 100,
    ) &&
    Array.isArray(record.steadyNotes) &&
    record.steadyNotes.every(
      (n) => Number.isInteger(n) && n >= 36 && n <= 84,
    ) &&
    (c === undefined ||
      (!!c &&
        Number.isInteger(c.note) &&
        c.note >= 36 &&
        c.note <= 84 &&
        ["manual", "series"].includes(c.mode) &&
        Number.isFinite(c.cents) &&
        c.cents >= 0 &&
        c.cents <= 4800))
  );
}

export function controlFor(
  take: Result,
  mode: Control["mode"],
): Control | undefined {
  const c = take[0];
  if (
    take.length === 1 &&
    c.label === "Ma" &&
    c.duration === 2400 &&
    c.steady &&
    c.actual !== undefined
  )
    return {
      note: c.note,
      mode,
      cents: Math.round(100 * Math.abs(c.actual - c.note)),
    };
}

export function measureLesson(
  takes: Result[],
  listening?: Counts,
): ProgressRecord {
  const skills: Metrics = {};
  const steadyNotes = new Set<number>();
  const add = (key: Area, hit: boolean) => {
    const row = (skills[key] ??= { hit: 0, total: 0 });
    row.total++;
    if (hit) row.hit++;
  };
  if (listening?.total) skills.ear = { ...listening };
  takes.forEach((take, i) => {
    const key = i === 0 ? "single" : i === takes.length - 1 ? "song" : "melody";
    take.forEach((c, j) => {
      if (c.verdict === "Unklar") return;
      if (c.duration >= 2000) add("duration", c.verdict !== "Kurz");
      if (c.onBeat !== undefined) add("rhythm", c.onBeat);
      if (c.verdict === "Kurz") return;
      const hit = c.verdict === "Getroffen";
      add(key, hit);
      if (c.independent) add("blind", hit);
      if (c.duration >= 2000 && c.steady !== undefined) {
        add("steady", c.steady);
        if (c.steady && hit) steadyNotes.add(c.note);
      }
      const prev = take[j - 1];
      if (
        c.actual === undefined ||
        prev?.actual === undefined ||
        c.note === prev.note
      )
        return;
      const step = c.note - prev.note;
      const accurate = Math.abs(c.actual - prev.actual - step) <= 0.50000001;
      add(step > 0 ? "up" : "down", accurate);
      if (Math.abs(step) >= 2) add("jumps", accurate);
    });
  });
  return {
    version: 1,
    skills,
    steadyNotes: [...steadyNotes],
    control: takes[0]?.[0]?.control,
  };
}

const keys = Object.keys(areas) as Area[];
const rate = (c: Counts) => c.hit / c.total;
export function learningPath(profile: Profile, day = today()) {
  const days = new Map<string, Metrics>();
  const controls: (Control & { day: string })[] = [];
  const held = new Map<number, Set<string>>();
  const lessons = profile.lessons ?? [];
  for (const l of lessons) {
    const row = days.get(l.day) ?? {};
    const record = l.learning;
    // Older summaries distinguish only listening and the final two tasks.
    const metrics: Metrics = record?.skills ?? {
      ear: l.listening,
      melody: l.scores?.at(-2),
      song: l.scores?.at(-1),
    };
    for (const k of keys) {
      const c = metrics[k];
      if (!c?.total) continue;
      const sum = (row[k] ??= { hit: 0, total: 0 });
      sum.hit += c.hit;
      sum.total += c.total;
    }
    days.set(l.day, row);
    if (record?.control) controls.push({ ...record.control, day: l.day });
    for (const n of record?.steadyNotes ?? []) {
      if (!held.has(n)) held.set(n, new Set());
      held.get(n)!.add(l.day);
    }
  }
  const allDays = [...days.values()];
  const previous = [...days.entries()]
    .filter(([date]) => date !== day)
    .slice(-5);
  const history = keys.flatMap((key) => {
    const past = previous.flatMap(([, m]) => (m[key] ? [m[key]!] : []));
    const current = days.get(day)?.[key];
    if (!past.length && !current) return [];
    return [
      {
        key,
        current,
        past: past.length
          ? past.reduce((a, b) => ({
              hit: a.hit + b.hit,
              total: a.total + b.total,
            }))
          : undefined,
      },
    ];
  });
  const stats = keys.map((key) => {
    const observations = allDays.flatMap((m, i) =>
      m[key]?.total ? [{ ...m[key]!, index: i }] : [],
    );
    const rows = observations.filter((r) => r.index >= allDays.length - 6);
    const last = observations.at(-1);
    const age = last ? allDays.length - 1 - last.index : Infinity;
    const good =
      rows.length >= 2 && rows.slice(-2).every((r) => rate(r) >= 0.8);
    const weak = rows.slice(-3).filter((r) => rate(r) < 0.7);
    return {
      key,
      age,
      due:
        age >= 3 &&
        observations.length >= 2 &&
        observations.slice(-2).every((r) => rate(r) >= 0.8),
      good,
      weak: weak.length,
      misses: weak.reduce((s, r) => s + r.total - r.hit, 0),
      last,
    };
  });
  const strengths = stats.filter((r) => r.good).map((r) => r.key);
  const needs = stats
    .filter((r) => !r.good && r.weak >= 2 && r.misses >= 2)
    .sort(
      (a, b) =>
        b.weak - a.weak || a.age - b.age || rate(a.last!) - rate(b.last!),
    );
  const review = stats
    .filter((r) => r.due && (r.key !== "blind" || strengths.includes("song")))
    .sort((a, b) => b.age - a.age)[0];
  const retryBlind =
    needs[0]?.key === "blind" &&
    needs[0].age >= 1 &&
    strengths.includes("song");
  const tip: Skill | undefined = profile.report?.tips?.[0]?.skill;
  const entry = tip === "recognize" ? "ear" : tip;
  const last = latestLesson(profile);
  const current = last?.priority;
  const direct =
    current === "duration" || current === "steady"
      ? current
      : current
        ? "single"
        : undefined;
  const independence =
    strengths.includes("song") && !needs.length && !strengths.includes("blind");
  const goal: Area | undefined = last?.transition
    ? last.transition.to > last.transition.from
      ? "up"
      : "down"
    : !last && entry
      ? entry
      : (needs[0]?.key ??
        direct ??
        review?.key ??
        (independence ? "blind" : undefined));
  const reason =
    goal && needs.some((r) => r.key === goal)
      ? "An mehreren Tagen unsicher"
      : goal === "blind" && independence
        ? "Mit Text wiederholt sicher"
        : goal && goal === review?.key
          ? "Zeit für eine Wiederholung"
          : !last && entry
            ? "Aus deiner Einstufung"
            : "Aus der letzten Stunde";
  const check = controls.at(-1);
  // One latest result per practice day, always with the same note and support.
  const comparable = new Map(
    controls
      .filter((c) => c.note === check?.note && c.mode === check?.mode)
      .map((c) => [c.day, c]),
  );
  const checkpoints = [...comparable.values()].slice(-6);
  const prior = checkpoints.at(-2);
  const stable = [...held]
    .filter(([, dates]) => dates.size >= 2)
    .map(([n]) => n)
    .sort((a, b) => a - b);
  return {
    retryBlind,
    stable,
    goal,
    reason,
    strengths,
    needs: needs.map((r) => r.key),
    check,
    prior,
    checkpoints,
    history,
    days: days.size,
  };
}

export function pathTitle(goal: Area | undefined, focus: "up" | "down") {
  return areas[goal ?? focus];
}
