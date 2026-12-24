// An in-memory stand-in for the Upstash Redis client, for tests only (synthetic data, nothing leaves the process).
// Values are stored as JSON copies, as Upstash does, so a test can't change a record by holding a reference.
const copy = (v) => (v === undefined ? null : JSON.parse(JSON.stringify(v)));

export function memoryRedis() {
  const kv = new Map();
  const hash = (k) => { if (!(kv.get(k) instanceof Map)) kv.set(k, new Map()); return kv.get(k); };
  const set_ = (k) => { if (!(kv.get(k) instanceof Set)) kv.set(k, new Set()); return kv.get(k); };
  const list = (k) => { if (!Array.isArray(kv.get(k))) kv.set(k, []); return kv.get(k); };
  return {
    kv,
    async get(k) { const v = kv.get(k); return v instanceof Map || v instanceof Set || Array.isArray(v) ? null : copy(v); },
    async set(k, v) { kv.set(k, copy(v)); return "OK"; },
    async del(...ks) { let n = 0; for (const k of ks) if (kv.delete(k)) n++; return n; },
    async incr(k) { const n = (Number(kv.get(k)) || 0) + 1; kv.set(k, n); return n; },
    async expire() { return 1; },
    async hget(k, f) { const h = kv.get(k); return h instanceof Map && h.has(f) ? copy(h.get(f)) : null; },
    async hset(k, o) { const h = hash(k); for (const [f, v] of Object.entries(o)) h.set(f, copy(v)); return Object.keys(o).length; },
    async hgetall(k) { const h = kv.get(k); return h instanceof Map && h.size ? Object.fromEntries([...h].map(([f, v]) => [f, copy(v)])) : null; },
    async hdel(k, ...fs) { const h = kv.get(k); let n = 0; if (h instanceof Map) for (const f of fs) if (h.delete(f)) n++; return n; },
    async hlen(k) { const h = kv.get(k); return h instanceof Map ? h.size : 0; },
    async hincrby(k, f, by) { const h = hash(k); const n = (Number(h.get(f)) || 0) + by; h.set(f, n); return n; },
    async sadd(k, ...m) { const s = set_(k); m.forEach((x) => s.add(String(x))); return m.length; },
    async srem(k, ...m) { const s = kv.get(k); let n = 0; if (s instanceof Set) m.forEach((x) => s.delete(String(x)) && n++); return n; },
    async smembers(k) { const s = kv.get(k); return s instanceof Set ? [...s] : []; },
    async lpush(k, ...v) { const l = list(k); v.forEach((x) => l.unshift(copy(x))); return l.length; },
    async rpush(k, ...v) { const l = list(k); v.forEach((x) => l.push(copy(x))); return l.length; },
    async ltrim(k, a, b) { const l = kv.get(k); if (Array.isArray(l)) kv.set(k, l.slice(a, b + 1)); return "OK"; },
    async lrange(k, a, b) { const l = kv.get(k); return Array.isArray(l) ? copy(l.slice(a, b === -1 ? undefined : b + 1)) : []; },
  };
}

/* a minimal Vercel-style request/response pair */
export async function call(handler, { method = "POST", body, query = {}, ip = "10.0.0.1", headers = {} } = {}) {
  const out = { status: 200, headers: {}, body: undefined };
  const res = {
    status(c) { out.status = c; return res; },
    setHeader(k, v) { out.headers[k.toLowerCase()] = v; return res; },
    json(j) { out.body = j; return res; },
    send(x) { out.body = x; return res; },
    end(x) { if (x !== undefined) out.body = x; return res; },
  };
  await handler({ method, body, query, headers: { "x-real-ip": ip, host: "localhost", "x-cv-csrf": "1", ...headers } }, res);
  return out;
}
