// Certificate files: private storage, the quarantine-and-scan step every upload goes through, and short-lived
// signed download links. Nothing here trusts a file because of its name, its MIME type or its first bytes.
//
// Stores: BLOB_PRIVATE_READ_WRITE_TOKEN (a private Vercel Blob store: files need the token to be read) holds every
// new file; BLOB_READ_WRITE_TOKEN (the older public store) still serves files attached before, until the admin
// moves them with "files.privatize". Without the private store, new files fall back to the public store.
// Scanning: CLOUDMERSIVE_API_KEY (Cloudmersive Virus Scan API). Without it, or if the scan fails, times out or
// is inconclusive, the file stays in quarantine (deleted by Blob after 1 day) and is never attached.
import crypto from "node:crypto";
import { get, put, del } from "@vercel/blob";
import { storeOf, mac, macEq } from "./_lib.js";

const E = process.env;
export const privateStore = () => !!E.BLOB_PRIVATE_READ_WRITE_TOKEN;
const tokenFor = (kind) => (kind === "priv" ? E.BLOB_PRIVATE_READ_WRITE_TOKEN : E.BLOB_READ_WRITE_TOKEN);
export const MAX_FILE = 25 * 1024 * 1024;
export const TYPES = { pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg" };

/* ───── reading and deleting, whichever store a file is in ───── */
export async function readFile(url, deps = {}) {
  const kind = storeOf(url);
  if (!kind) throw new Error("not-ours");
  if (deps.read) return deps.read(url, kind); /* tests */
  if (kind === "priv") {
    const r = await get(url, { access: "private", token: tokenFor("priv"), useCache: false });
    if (!r || r.statusCode !== 200 || !r.stream) throw new Error("missing");
    return { bytes: Buffer.from(await new Response(r.stream).arrayBuffer()), type: r.blob?.contentType || "" };
  }
  const r = await fetch(url, { cache: "no-store" });
  if (!r.ok) throw new Error("missing");
  return { bytes: Buffer.from(await r.arrayBuffer()), type: r.headers.get("content-type") || "" };
}

export async function deleteFiles(urls, opts = {}) {
  const by = { pub: [], priv: [] };
  for (const u of urls) { const k = storeOf(u); if (k) by[k].push(u); }
  for (const k of ["pub", "priv"]) if (by[k].length) await (globalThis.__CV_BLOB_DEL || del)(by[k], { ...opts, token: tokenFor(k) });
}

/* ───── what the bytes really are ───── */
export function sniff(b) {
  if (b.length >= 5 && b.subarray(0, 5).toString("latin1") === "%PDF-") return "pdf";
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  return "";
}

/* structure checks before anything is sent to the scanner. These reject broken or active files; passing them
   does NOT mean a file is safe: only a clean antivirus result does. */
export function inspect(bytes, ext) {
  const kind = sniff(bytes);
  const want = ext === "jpeg" ? "jpg" : ext;
  if (!bytes.length) return "empty";
  if (bytes.length > MAX_FILE) return "too-big";
  if (!kind) return "unknown-type";
  if (kind !== want) return "type-mismatch";
  if (kind === "pdf") {
    const tail = bytes.subarray(Math.max(0, bytes.length - 2048)).toString("latin1");
    if (!tail.includes("%%EOF")) return "pdf-truncated";
    const text = bytes.toString("latin1");
    /* certificates are static documents: scripts, launch actions, embedded files and forms with scripts have no
       place in them (names may be hex-escaped in PDF, e.g. /J#61vaScript, so escapes are decoded first) */
    const names = text.replace(/#([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
    if (/\/(JavaScript|JS|Launch|EmbeddedFile|EmbeddedFiles|RichMedia|XFA|SubmitForm|ImportData)\b/.test(names)) return "pdf-active-content";
    if (/\/Encrypt\b/.test(names)) return "pdf-encrypted";
  }
  if (kind === "png" && !bytes.subarray(bytes.length - 12).toString("latin1").includes("IEND")) return "png-truncated";
  if (kind === "jpg" && !(bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9)) return "jpg-truncated";
  return "";
}

/* ───── antivirus: Cloudmersive Virus Scan (advanced) ─────
   Only CleanResult === true passes. No key, an HTTP error, a timeout or any other answer keeps the file out. */
export async function scan(bytes, name, deps = {}) {
  const key = deps.key ?? E.CLOUDMERSIVE_API_KEY;
  if (!key) return { ok: false, reason: "scan-unavailable" };
  const f = deps.fetch ?? fetch;
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), deps.timeout ?? 25000);
  try {
    const form = new FormData();
    form.append("inputFile", new Blob([bytes]), name);
    const r = await f("https://api.cloudmersive.com/virus/scan/file/advanced", {
      method: "POST", body: form, signal: ctl.signal,
      headers: {
        Apikey: key, allowExecutables: "false", allowInvalidFiles: "false", allowScripts: "false", allowPasswordProtectedFiles: "false",
        allowMacros: "false", allowXmlExternalEntities: "false", allowInsecureDeserialization: "false", allowHtml: "false",
        restrictFileTypes: ".pdf,.png,.jpg,.jpeg",
      },
    });
    if (!r.ok) return { ok: false, reason: `scan-http-${r.status}` };
    const j = await r.json().catch(() => null);
    if (!j || typeof j.CleanResult !== "boolean") return { ok: false, reason: "scan-inconclusive" };
    if (j.CleanResult !== true) {
      const found = (j.FoundViruses || []).map((v) => v?.VirusName).filter(Boolean).slice(0, 3).join(", ");
      return { ok: false, reason: "scan-infected", detail: found || ["ContainsExecutable", "ContainsInvalidFile", "ContainsScript", "ContainsMacros", "ContainsPasswordProtectedFile", "ContainsRestrictedFileFormat"].filter((k) => j[k]).join(", ") };
    }
    return { ok: true, engine: "cloudmersive" };
  } catch (e) {
    return { ok: false, reason: e?.name === "AbortError" ? "scan-timeout" : "scan-error" };
  } finally { clearTimeout(t); }
}

/* ───── quarantine → clean store ───── */
export async function release(qurl, deps = {}) {
  const path = new URL(qurl).pathname.replace(/^\/quarantine\//, "");     /* certs/PROG/ID(-rand).ext */
  const ext = path.split(".").pop().toLowerCase();
  const { bytes } = await readFile(qurl, deps);
  const bad = inspect(bytes, ext);
  if (bad) return { ok: false, reason: bad };
  const s = await scan(bytes, path.split("/").pop(), deps);
  if (!s.ok) return s;
  const kind = privateStore() ? "priv" : "pub";
  const target = path.replace(/-[A-Za-z0-9]+(\.[a-z]+)$/i, "$1"); /* the random suffix comes back fresh */
  const out = deps.put
    ? await deps.put(target, bytes, kind)
    : await put(target, bytes, { access: kind === "priv" ? "private" : "public", token: tokenFor(kind), contentType: TYPES[ext], addRandomSuffix: true });
  return { ok: true, url: out.url, sha256: crypto.createHash("sha256").update(bytes).digest("hex"), size: bytes.length, engine: s.engine };
}

/* ───── signed download links: /f/<ID>.<ext>?e=<expiry>&s=<signature> ─────
   The signature covers the credential id, the record's version and the expiry, so a link dies after its time,
   and also as soon as the admin edits, hides or revokes the record. */
export const LINK_TTL = 15 * 60;
export async function signLink(c, ttl = LINK_TTL) {
  const ext = (/\.([a-z]+)$/i.exec(new URL(c.file).pathname) || [])[1]?.toLowerCase() || "pdf";
  const e = Math.floor(Date.now() / 1000) + ttl;
  return `/f/${encodeURIComponent(c.id)}.${ext === "jpeg" ? "jpg" : ext}?e=${e}&s=${await mac(`file|${c.id}|${c.v || 1}|${e}`)}`;
}
export async function linkOk(c, e, s) {
  const exp = Number(e);
  if (!Number.isInteger(exp) || exp < Math.floor(Date.now() / 1000) || exp > Math.floor(Date.now() / 1000) + 86400) return false;
  return macEq(s, await mac(`file|${c.id}|${c.v || 1}|${exp}`));
}
