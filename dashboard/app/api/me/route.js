import { getBoss } from "@/lib/auth";
import { unauthorized } from "@/lib/http";


export async function GET() {
  const email = await getBoss();
  if (!email) return unauthorized();
  return Response.json({ email });
}
