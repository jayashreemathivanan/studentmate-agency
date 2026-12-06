import { checkLogin, setSession } from "@/lib/auth";

export async function POST(req) {
  const { email, password } = await req.json().catch(() => ({}));
  if (!checkLogin(email, password)) {
    return Response.json({ error: "Wrong email or password" }, { status: 401 });
  }
  await setSession(String(email).trim());
  return Response.json({ ok: true });
}
