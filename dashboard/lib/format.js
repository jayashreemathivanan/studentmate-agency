export const TZ = process.env.NEXT_PUBLIC_APP_TZ || "Europe/Riga";

export function dayKey(ts) {
  return new Date(ts).toLocaleDateString("sv-SE", { timeZone: TZ });
}
export function fmtDateTime(ts) {
  if (!ts) return "";
  return new Date(ts).toLocaleString("sv-SE", { timeZone: TZ });
}
export function fmtDate(ts) {
  if (!ts) return "";
  return dayKey(ts);
}
