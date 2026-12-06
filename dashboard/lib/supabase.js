import { createClient } from "@supabase/supabase-js";

let client;
export function db() {
  if (!client) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY;
    if (!url || !key) throw new Error("Supabase settings are missing in .env.local");
    client = createClient(url, key, { auth: { persistSession: false } });
  }
  return client;
}
