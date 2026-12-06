import crypto from "crypto";
import { cookies } from "next/headers";

const NAME = "sm_session";

function secret() {
  return process.env.SESSION_SECRET || process.env.BOSS_PASSWORD || "dev-only-secret";
}
function sign(value) {
  return crypto.createHmac("sha256", secret()).update(value).digest("hex");
}

export function makeToken(email) {
  const payload = `${email}|${Date.now() + 7 * 24 * 3600 * 1000}`;
  return Buffer.from(payload).toString("base64url") + "." + sign(payload);
}

export function verifyToken(token) {
  if (!token) return null;
  const [b64, sig] = token.split(".");
  if (!b64 || !sig) return null;
  let payload;
  try {
    payload = Buffer.from(b64, "base64url").toString();
  } catch {
    return null;
  }
  const a = Buffer.from(sig);
  const b = Buffer.from(sign(payload));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  const [email, exp] = payload.split("|");
  if (Number(exp) < Date.now()) return null;
  return email;
}

function same(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

export function checkLogin(email, password) {
  const e = process.env.BOSS_EMAIL;
  const p = process.env.BOSS_PASSWORD;
  if (!e || !p || !email || !password) return false;
  return same(String(email).trim().toLowerCase(), e.trim().toLowerCase()) && same(password, p);
}

export async function getBoss() {
  const jar = await cookies();
  return verifyToken(jar.get(NAME)?.value);
}

export async function setSession(email) {
  const jar = await cookies();
  jar.set(NAME, makeToken(email), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 7 * 24 * 3600,
  });
}

export async function clearSession() {
  const jar = await cookies();
  jar.delete(NAME);
}
