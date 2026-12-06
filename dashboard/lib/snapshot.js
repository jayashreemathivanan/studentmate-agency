import { computeStats } from "./stats";
import { fmtDateTime, fmtDate, TZ } from "./format";

const short = (t, withOutput) => ({
  id: t.task_id,
  title: t.title,
  employee: t.agent,
  priority: t.priority,
  status: t.status,
  created: fmtDateTime(t.created_at),
  completed: t.completed_at ? fmtDateTime(t.completed_at) : null,
  deadline: t.deadline ? fmtDate(t.deadline) : null,
  blocked_reason: t.blocked_reason || null,
  ...(withOutput ? { output_preview: (t.output || "").slice(0, 300) } : {}),
});

// The live data the chat answers from. It comes from the same database that is mirrored to the Google Sheet.
export function buildSnapshot(tasks, slug) {
  const stats = computeStats(tasks);
  const now = fmtDateTime(new Date());
  const people = stats.perEmployee.map((e) => ({
    slug: e.slug,
    employee: e.name,
    role: e.title,
    status: e.status,
    current_task: e.currentTask,
    assigned: e.assigned,
    completed: e.completed,
    in_progress: e.inProgress,
    queued: e.queued,
    blocked: e.blocked,
    completed_today: e.completedToday,
    completed_last_7_days: e.completedWeek,
    avg_completion_minutes: e.avgMinutes,
  }));

  if (slug === "project-manager") {
    return {
      now_local: now,
      timezone: TZ,
      totals: stats.totals,
      today: stats.today,
      last_7_days: stats.week,
      employees: people,
      triage_tickets: stats.triage,
      tasks_newest_first: tasks.slice(0, 80).map((t) => short(t, false)),
    };
  }
  return {
    now_local: now,
    timezone: TZ,
    you: people.find((p) => p.slug === slug),
    your_tasks_newest_first: tasks.filter((t) => t.agent === slug).slice(0, 40).map((t) => short(t, true)),
  };
}
