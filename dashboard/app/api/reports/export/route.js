import { getBoss } from "@/lib/auth";
import { unauthorized } from "@/lib/http";
import { allTasks } from "@/lib/tasks";
import { getEmployee } from "@/lib/team";
import { fmtDateTime, fmtDate } from "@/lib/format";


const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export async function GET() {
  if (!(await getBoss())) return unauthorized();
  const tasks = await allTasks();
  const head = ["Task ID", "Created", "Assigned By", "Employee", "Title", "Description", "Priority", "Status", "Deadline", "Started", "Completed", "Blocked reason"];
  const rows = tasks.map((t) => [
    t.task_id,
    fmtDateTime(t.created_at),
    t.assigned_by,
    getEmployee(t.agent)?.label || t.agent,
    t.title,
    t.description,
    t.priority,
    t.status,
    fmtDate(t.deadline),
    fmtDateTime(t.started_at),
    fmtDateTime(t.completed_at),
    t.blocked_reason,
  ]);
  const csv = "\uFEFF" + [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="studentmate-tasks.csv"',
    },
  });
}
