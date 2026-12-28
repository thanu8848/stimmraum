import { measureLesson } from "./learning.ts";
import {
  lessonPlan,
  summarizeLesson,
  type Plan,
  type LessonResult,
} from "./lesson.ts";
import type { Profile } from "./rangeAnalysis.ts";
import type { Counts, Result } from "./assessment.ts";

// Freeze the plan at the end of the warm-up. Only accepted takes advance it.
export type Session = {
  plan: Plan;
  takes: Result[];
  listening?: Counts;
  summary?: LessonResult;
};
export function begin(profile: Profile, start: number): Session | undefined {
  const plan = lessonPlan(profile, start);
  if (plan) return { plan, takes: [] };
}
export function current(session: Session) {
  const { plan, takes, listening, summary } = session;
  if (summary) return { kind: "summary" as const, phase: 4, summary };
  if (plan.listening && !listening)
    return { kind: "listen" as const, phase: 1, mode: plan.listening };
  const task = plan.tasks[takes.length];
  return {
    kind: "sing" as const,
    phase: task.phase,
    task,
    number: takes.length + 1,
    total: plan.tasks.length,
  };
}
export function heard(
  session: Session,
  answers: (boolean | undefined)[],
): Session {
  if (current(session).kind !== "listen") return session;
  return {
    ...session,
    listening: {
      hit: answers.filter(Boolean).length,
      total: answers.filter((a) => a !== undefined).length,
    },
  };
}
export function accept(session: Session, result: Result): Session {
  const step = current(session);
  if (
    step.kind !== "sing" ||
    result.length !== step.task.cues.length ||
    result.every((c) => c.verdict === "Unklar")
  )
    return session;
  if (
    result.some(
      (c, i) =>
        c.note !== step.task.cues[i].note ||
        c.label !== step.task.cues[i].label ||
        c.start !== step.task.cues[i].start,
    )
  )
    return session;
  const { plan, listening } = session;
  const takes = [...session.takes, result];
  if (takes.length < plan.tasks.length) return { ...session, takes };
  const summary = {
    ...summarizeLesson(plan.start, plan.focus, takes),
    learning: measureLesson(takes, listening),
    rotation: plan.rotation,
    row: plan.row,
    exercises: plan.tasks.map((t) => t.id),
    listening,
  };
  return { ...session, takes, summary };
}
