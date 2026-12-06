import { getBoss } from "@/lib/auth";
import { unauthorized } from "@/lib/http";
import { allTasks } from "@/lib/tasks";
import { computeStats } from "@/lib/stats";
import { db } from "@/lib/supabase";


export async function GET() {
  if (!(await getBoss())) return unauthorized();
  try {
    const stats = computeStats(await allTasks());
    const { data: emails } = await db().from("email_log").select("*").order("sent_at", { ascending: false }).limit(15);
    return Response.json({ stats, emails: emails || [] });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
