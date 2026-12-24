/* Every call to the server goes through here: one place for time-outs, aborts and error shapes. */
const TIMEOUT = 15000;

async function call(url, init = {}, signal) {
  const ctl = new AbortController();
  const stop = () => ctl.abort();
  signal?.addEventListener("abort", stop, { once: true });
  const t = setTimeout(stop, TIMEOUT);
  try {
    const r = await fetch(url, { ...init, signal: ctl.signal });
    const j = await r.json().catch(() => ({}));
    return { status: r.status, ok: r.ok, ...j };
  } catch (e) {
    if (signal?.aborted) throw e;            /* the caller moved on: let it ignore this */
    return { status: 0, ok: false, error: "network" };
  } finally {
    clearTimeout(t);
    signal?.removeEventListener("abort", stop);
  }
}

export const verify = (id, signal) => call(`/api/verify?id=${encodeURIComponent(id)}`, {}, signal);
export const programs = (signal) => call(`/api/verify?programs=1`, {}, signal);

/* the admin session lives in an HttpOnly cookie the page cannot read; this only clears tokens that older
   versions kept in browser storage */
export function dropLegacyToken() {
  try { localStorage.removeItem("cv-token"); sessionStorage.removeItem("cv-token"); } catch { /* private mode */ }
}

export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

export async function admin(action, data = {}) {
  const j = await call("/api/admin", { method: "POST", headers: { "Content-Type": "application/json", "x-cv-csrf": "1" }, credentials: "same-origin", body: JSON.stringify({ action, ...data }) });
  if (!j.ok) throw new ApiError(j.error === "network" ? "No connection to the server. Check the internet and try again." : j.error || "Something went wrong.", j.status);
  return j;
}
