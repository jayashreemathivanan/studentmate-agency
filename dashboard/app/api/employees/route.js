import { getBoss } from "@/lib/auth";
import { unauthorized } from "@/lib/http";
import { allTasks } from "@/lib/tasks";
import { computeStats } from "@/lib/stats";


export async function GET() {
  if (!(await getBoss())) return unauthorized();
  try {
    const stats = computeStats(await allTasks());
    return Response.json({ employees: stats.perEmployee });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
