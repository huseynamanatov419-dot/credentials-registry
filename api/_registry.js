// Reading the registry: shared by /api/verify and by the credential page's share card (/api/page, /api/og).
import crypto from "node:crypto";
import { redis, K, DEMO_PROGS, DEMO_CREDS, pub, ready } from "./_lib.js";
import { normalize, validate, lookupable, tierOf } from "../src/core/id.js";
import { signLink } from "./_files.js";

/* the registry is "live" once the admin has added anything; until then the sample records answer */
export async function isLive() {
  if (!redis) return false;
  await ready();
  const [p, c] = await Promise.all([redis.hlen(K.prog), redis.hlen(K.cred)]);
  return p > 0 || c > 0;
}

/* -> { status, error?, id, credential?, program?, views?, sample } ; count: add one view (once per address per day) */
export async function lookup(raw, { count = false, ip = "" } = {}) {
  const id = normalize(raw);
  const v = validate(id);
  if (!lookupable(v)) return { status: 400, error: v, id };
  const live = await isLive();
  let c, p, views = 0;
  if (live) {
    c = await redis.hget(K.cred, id);
    if (c) {
      p = await redis.hget(K.prog, c.program);
      const seen = count ? await redis.set(`cv:seen:${id}:${crypto.createHash("sha256").update(ip).digest("hex").slice(0, 16)}`, 1, { nx: true, ex: 86400 }) : null;
      views = seen ? await redis.hincrby(K.views, id, 1) : +((await redis.hget(K.views, id)) || 0);
    }
  } else {
    c = DEMO_CREDS[id]; p = c && DEMO_PROGS[c.program]; views = c ? 1 : 0;
  }
  /* the three sample IDs on the home page always answer, marked as samples, so a visitor can try the check */
  let sample = !live;
  if (!c && DEMO_CREDS[id]) { c = DEMO_CREDS[id]; p = DEMO_PROGS[c.program]; views = 1; sample = true; }
  /* an ID that passes only the old check is real only if the registry has it; otherwise it is a typo */
  if (!c) return v === "legacy" ? { status: 400, error: "typo", id } : { status: 404, error: "notfound", id, sample };
  const credential = pub(c);
  if (credential.hasFile && c.file) credential.file = await signLink(c);
  delete credential.hasFile;
  return { status: 200, id, sample, credential, program: p || null, views };
}

export async function programList() {
  const live = await isLive();
  const progs = live ? Object.values((await redis.hgetall(K.prog)) || {}) : Object.values(DEMO_PROGS);
  const list = live ? Object.values((await redis.hgetall(K.cred)) || {}) : Object.values(DEMO_CREDS);
  const counts = {}, totals = { issued: 0, excellence: 0 };
  for (const c of list) if (!c.revoked) { counts[c.program] = (counts[c.program] || 0) + 1; totals.issued++; if (tierOf(c.score) === "excellence") totals.excellence++; }
  return {
    sample: !live, samples: Object.keys(DEMO_CREDS), totals,
    hidden: redis ? ((await redis.smembers(K.hidden)) || []) : [],
    programs: progs.map((p) => ({ ...p, issued: counts[p.id] || 0 })).sort((a, b) => String(b.end).localeCompare(String(a.end))),
  };
}
