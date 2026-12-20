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

/* "remember me on this device" keeps the token in localStorage (until it expires in 7 days);
   otherwise it lives in sessionStorage and goes when the tab closes */
export const tokenStore = {
  get() { try { return localStorage.getItem("cv-token") || sessionStorage.getItem("cv-token") || ""; } catch { return ""; } },
  remembered() { try { return !!localStorage.getItem("cv-token"); } catch { return false; } },
  set(v, remember = true) {
    try {
      localStorage.removeItem("cv-token"); sessionStorage.removeItem("cv-token");
      if (v) (remember ? localStorage : sessionStorage).setItem("cv-token", v);
    } catch { /* private mode */ }
  },
};

export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

export async function admin(action, data = {}) {
  const j = await call("/api/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, token: tokenStore.get(), ...data }) });
  if (!j.ok) throw new ApiError(j.error === "network" ? "No connection to the server. Check the internet and try again." : j.error || "Something went wrong.", j.status);
  return j;
}
