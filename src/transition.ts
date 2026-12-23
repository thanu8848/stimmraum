import type { Result } from "./assessment.ts";
import { nameOf } from "./pitch.ts";

export type Transition = {
  from: number;
  to: number;
  issue: "small" | "large" | "reverse";
};

// Use the interval actually sung. A whole phrase transposed by the same
// amount is a start-note problem, not an interval mistake.
export function missedChange(
  take: Result,
  index: number,
): Transition | undefined {
  const a = take[index - 1],
    b = take[index];
  if (
    !a ||
    !b ||
    a.verdict !== "Getroffen" ||
    (b.verdict !== "Zu tief" && b.verdict !== "Zu hoch") ||
    a.actual === undefined ||
    b.actual === undefined ||
    a.note === b.note ||
    b.start > a.start + a.duration + 100 ||
    Math.abs(b.actual - b.note) >= 10.5
  )
    return;
  const target = b.note - a.note;
  const distance = (b.actual - a.actual) * Math.sign(target);
  const delta = distance - Math.abs(target);
  if (!Number.isFinite(delta) || Math.abs(delta) <= 0.5 + 1e-8) return;
  return {
    from: a.note,
    to: b.note,
    issue: distance < -0.5 ? "reverse" : delta < 0 ? "small" : "large",
  };
}

export function changeHint(change: Transition) {
  const up = change.to > change.from;
  const where = nameOf(change.from) + " → " + nameOf(change.to);
  const direction = up ? "oben" : "unten";
  return (
    where +
    " · " +
    (change.issue === "reverse"
      ? "Du bist in die andere Richtung gegangen. Geh beim zweiten Ton nach " +
        direction +
        "."
      : change.issue === "small"
        ? "Der Schritt war zu klein. Geh beim zweiten Ton etwas weiter nach " +
          direction +
          "."
        : "Der Schritt war zu groß. Geh beim zweiten Ton weniger weit nach " +
          direction +
          ".")
  );
}

// One vote per exercise for each exact pair. Require a consistent majority.
export function repeatedChange(
  takes: (Result | undefined)[],
): Transition | undefined {
  const pairs = new Map<
    string,
    {
      trials: Set<number>;
      mistakes: Map<Transition["issue"], Set<number>>;
      from: number;
      to: number;
    }
  >();
  takes.forEach((take, t) =>
    take?.forEach((b, i) => {
      const a = take[i - 1];
      if (
        !a ||
        a.verdict !== "Getroffen" ||
        a.actual === undefined ||
        b.actual === undefined ||
        a.note === b.note ||
        b.start > a.start + a.duration + 100
      )
        return;
      const key = a.note + ":" + b.note;
      const pair = pairs.get(key) ?? {
        trials: new Set<number>(),
        mistakes: new Map<Transition["issue"], Set<number>>(),
        from: a.note,
        to: b.note,
      };
      pairs.set(key, pair);
      pair.trials.add(t);
      const change = missedChange(take, i);
      if (!change) return;
      const votes = pair.mistakes.get(change.issue) ?? new Set<number>();
      votes.add(t);
      pair.mistakes.set(change.issue, votes);
    }),
  );
  let best: Transition | undefined,
    most = 1;
  for (const { trials, mistakes, from, to } of pairs.values())
    for (const [issue, votes] of mistakes) {
      if (votes.size > most && votes.size * 2 > trials.size) {
        best = { from, to, issue };
        most = votes.size;
      }
    }
  return best;
}
