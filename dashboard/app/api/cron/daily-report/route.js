import { getBoss } from "@/lib/auth";
import { unauthorized } from "@/lib/http";
import { sendDailyReport } from "@/lib/email";

export const maxDuration = 60;

// GET is called every day by the Vercel cron job (see vercel.json).
export async function GET(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Not allowed" }, { status: 401 });
  }
  try {
    return Response.json(await sendDailyReport());
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}

// POST is the "Send report now" button for the signed-in Boss.
export async function POST() {
  if (!(await getBoss())) return unauthorized();
  try {
    return Response.json(await sendDailyReport());
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
