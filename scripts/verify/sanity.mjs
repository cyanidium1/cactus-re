// Independent read-only access to the published dataset (not the site's own code).
export async function groq(query, params = {}) {
  const u = new URL("https://e3a1f8cg.apicdn.sanity.io/v2024-01-08/data/query/production");
  u.searchParams.set("query", query);
  for (const [k, v] of Object.entries(params)) u.searchParams.set("$" + k, JSON.stringify(v));
  u.searchParams.set("perspective", "published");
  const res = await fetch(u);
  if (!res.ok) throw new Error("GROQ " + res.status + " " + (await res.text()).slice(0, 300));
  return (await res.json()).result;
}
