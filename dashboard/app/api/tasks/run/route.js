import { getBoss } from "@/lib/auth";
import { unauthorized } from "@/lib/http";
import { runTask } from "@/lib/tasks";

export const maxDuration = 60;

// Used by the "Retry" button for blocked tasks.
export async function POST(req) {
  if (!(await getBoss())) return unauthorized();
  const { task_id } = await req.json().catch(() => ({}));
  if (!task_id) return Response.json({ error: "task_id is required" }, { status: 400 });
  const result = await runTask(task_id, { retry: true });
  return Response.json(result);
}
