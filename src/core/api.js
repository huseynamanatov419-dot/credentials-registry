export async function verify(id) {
  const r = await fetch(`/api/verify?id=${encodeURIComponent(id)}`);
  const j = await r.json().catch(() => ({ error: "server" }));
  return { status: r.status, ...j };
}
export async function programs() {
  const r = await fetch(`/api/verify?programs=1`);
  return r.ok ? r.json() : { programs: [], sample: true };
}
export async function admin(action, data = {}) {
  let token = "";
  try { token = localStorage.getItem("cv-token") || ""; } catch {}
  const r = await fetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, token, ...data }) });
  const j = await r.json().catch(() => ({ error: "The server didn't answer." }));
  if (!r.ok) { const e = new Error(j.error || "Error"); e.status = r.status; throw e; }
  return j;
}
