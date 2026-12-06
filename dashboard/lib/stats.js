import { EMPLOYEES } from "./team";
import { dayKey } from "./format";

const minutes = (a, b) => (new Date(b) - new Date(a)) / 60000;

export function computeStats(tasks, now = new Date()) {
  const today = dayKey(now);
  const days = [];
  for (let i = 6; i >= 0; i--) days.push(dayKey(new Date(now.getTime() - i * 86400000)));
  const week = new Set(days);
  const doneDay = (t) => (t.completed_at ? dayKey(t.completed_at) : null);
  const count = (s) => tasks.filter((t) => t.status === s).length;

  const perEmployee = EMPLOYEES.map((e) => {
    const mine = tasks.filter((t) => t.agent === e.slug);
    const done = mine.filter((t) => t.status === "Completed");
    const times = done.filter((t) => t.completed_at).map((t) => minutes(t.created_at, t.completed_at));
    const current = mine.find((t) => t.status === "In Progress") || null;
    return {
      slug: e.slug,
      name: e.name,
      title: e.title,
      summary: e.summary,
      assigned: mine.length,
      completed: done.length,
      queued: mine.filter((t) => t.status === "Queued").length,
      inProgress: mine.filter((t) => t.status === "In Progress").length,
      blocked: mine.filter((t) => t.status === "Blocked").length,
      pending: mine.filter((t) => t.status === "Queued" || t.status === "In Progress").length,
      avgMinutes: times.length ? Math.round((times.reduce((a, b) => a + b, 0) / times.length) * 10) / 10 : null,
      completedToday: done.filter((t) => doneDay(t) === today).length,
      completedWeek: done.filter((t) => week.has(doneDay(t))).length,
      currentTask: current ? { task_id: current.task_id, title: current.title } : null,
      status: current ? "active" : "idle",
    };
  });

  const range = (set) => ({
    created: tasks.filter((t) => set.has(dayKey(t.created_at))).length,
    completed: tasks.filter((t) => t.completed_at && set.has(dayKey(t.completed_at))).length,
  });

  const triage = tasks.filter((t) => t.agent === "triage-agent");

  return {
    generatedAt: now.toISOString(),
    today: { date: today, ...range(new Set([today])) },
    week: { from: days[0], to: today, ...range(week) },
    totals: {
      all: tasks.length,
      queued: count("Queued"),
      inProgress: count("In Progress"),
      blocked: count("Blocked"),
      completed: count("Completed"),
    },
    perEmployee,
    triage: {
      received: triage.length,
      resolved: triage.filter((t) => t.status === "Completed").length,
      escalated: triage.filter((t) => t.priority === "Urgent").length,
    },
    daily: days.map((d) => ({
      date: d,
      created: tasks.filter((t) => dayKey(t.created_at) === d).length,
      completed: tasks.filter((t) => doneDay(t) === d).length,
    })),
  };
}
