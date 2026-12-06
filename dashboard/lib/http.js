export function unauthorized() {
  return Response.json({ error: "Not signed in" }, { status: 401 });
}
