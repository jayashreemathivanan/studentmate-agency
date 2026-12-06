import { after } from "next/server";
import { getBoss } from "@/lib/auth";
import { unauthorized } from "@/lib/http";
import { allTasks, createTask, runTask } from "@/lib/tasks";

export const maxDuration = 60;

export async function GET() {
  if (!(await getBoss())) return unauthorized();
  try {
    return Response.json({ tasks: await allTasks() });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(req) {
  if (!(await getBoss())) return unauthorized();
  const body = await req.json().catch(() => ({}));
  try {
    const result = await createTask({
      title: body.title,
      description: body.description,
      agent: body.agent,
      priority: body.priority,
      deadline: body.deadline,
      assigned_by: "Boss",
    });
    // The assigned employee picks the task up right after the response is sent.
    after(async () => {
      try {
        await runTask(result.task.task_id);
      } catch (e) {
        console.error("Task run failed:", e.message);
      }
    });
    return Response.json(result);
  } catch (e) {
    return Response.json({ error: e.message }, { status: 400 });
  }
}
