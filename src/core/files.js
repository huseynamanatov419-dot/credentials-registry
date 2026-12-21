/* Admin-side file work, all in the browser: CSV in and out, QR codes in a ZIP,
   and splitting Canva's bulk PDF into one file per credential by reading the ID printed on each page. */
import QRCode from "qrcode";
import { verifyUrl } from "./brand.js";
import { normalize, validate, tierOf } from "./id.js";
import { CATALOGUE } from "../content/programs.js";
import { latinName } from "./names.js";
import { isValidCalendarDate } from "./dates.js";

export function parseTable(text) {
  const src = String(text || "").replace(/^\uFEFF/, "").trim();
  if (!src) return [];
  const first = src.split(/\r?\n/)[0];
  const d = (first.match(/\t/g) || []).length ? "\t" : (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ";" : ",";
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (q) { if (ch === '"' && src[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch; continue; }
    if (ch === '"') q = true;
    else if (ch === d) { row.push(cell.trim()); cell = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && src[i + 1] === "\n") i++; row.push(cell.trim()); rows.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  row.push(cell.trim()); rows.push(row);
  return rows.filter((r) => r.some((c) => c));
}

/* rows -> [{name,email,score}] with columns found by header words, or by what the cells look like */
export function toPeople(rows) {
  if (!rows.length) return [];
  const h = rows[0].map((c) => c.toLowerCase());
  const find = (re) => h.findIndex((c) => re.test(c));
  let ni = find(/name|ad|soyad|full|iştirakçı/), ei = find(/mail|e-?poçt/), si = find(/score|bal|nəticə|result|faiz|%|grade|point/);
  const hasHeader = ni >= 0 || si >= 0 || ei >= 0;
  const body = hasHeader ? rows.slice(1) : rows;
  if (!hasHeader || ni < 0 || si < 0) {
    const sample = body[0] || [];
    ei = sample.findIndex((c) => /@/.test(c));
    si = sample.findIndex((c, i) => i !== ei && /^\d{1,3}([.,]\d+)?\s*%?$/.test(c));
    ni = sample.findIndex((c, i) => i !== ei && i !== si && /\p{L}/u.test(c));
  }
  return body.map((r) => ({ name: r[ni] || "", email: ei >= 0 ? r[ei] || "" : "", score: parseFloat(String(r[si] || "").replace("%", "").replace(",", ".")) }))
    .filter((p) => p.name && Number.isFinite(p.score));
}

/* ───── bulk import: Full Name · Program · Grade · Issue Date (any order; az or en headers) ───── */
const squash = (s) => String(s || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");
/* a program cell -> a registry code: by code, by title, or by a title that contains it / it contains */
export function matchProgram(raw, extra = []) {
  const k = squash(raw); if (!k) return null;
  const all = [...CATALOGUE.filter((p) => p.cert !== false), ...extra.filter((p) => !CATALOGUE.some((c) => c.id === p.id))];
  const hit = all.find((p) => squash(p.id) === k || squash(p.title) === k)
    || all.find((p) => { const t = squash(p.title.split(":")[0]); return t.length > 3 && (k.includes(t) || t.includes(k)); });
  return hit ? hit.id : null;
}
/* 2026-12-14 · 14.12.2026 · 14/12/2026 · an Excel serial number -> YYYY-MM-DD, else "" */
/* any date a sheet may hold -> YYYY-MM-DD, or "" when it is not a real day (2026-02-30 is refused) */
export function toIsoDate(v) {
  const out = isoish(v);
  return isValidCalendarDate(out) ? out : "";
}
function isoish(v) {
  const s = String(v || "").trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/); if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  if (/^\d{5}(\.\d+)?$/.test(s)) return new Date(Date.UTC(1899, 11, 30) + Math.floor(+s) * 864e5).toISOString().slice(0, 10);
  return "";
}
export function toBulk(rows, extra = [], fallbackDate = "") {
  if (!rows.length) return [];
  const h = rows[0].map((c) => String(c).toLowerCase());
  const find = (re) => h.findIndex((c) => re.test(c));
  const ni = find(/^(full\s*name|name|ad|ad\s*(və\s*)?soyad|soyad|iştirakçı|participant|student|tələbə)\b/), pi = find(/program|proqram|kurs|course|təlim|training/),
    gi = find(/grade|score|^bal|nəticə|result|faiz|%/), di = find(/date|tarix/), ei = find(/mail|e-?poçt/);
  if (ni < 0 || gi < 0) return [];
  const seen = new Set();
  return rows.slice(1).map((r, i) => {
    const orig = String(r[ni] || "").trim(), name = latinName(orig), progRaw = pi >= 0 ? String(r[pi] || "").trim() : "";
    const grade = parseFloat(String(r[gi] ?? "").replace("%", "").replace(",", "."));
    const cell = di >= 0 ? String(r[di] ?? "").trim() : "";
    /* a date the sheet gives must be a real day; only an empty cell falls back to the chosen date */
    const date = cell ? toIsoDate(cell) : fallbackDate;
    const program = matchProgram(progRaw, extra);
    /* the same person twice in one training in one file: the second row is refused */
    const key = `${name.toLowerCase().replace(/\s+/g, " ")}|${program}`, dup = !!name && !!program && seen.has(key);
    if (name && program) seen.add(key);
    const why = !name ? "name" : !Number.isFinite(grade) || grade < 0 || grade > 100 ? "grade" : !program ? "program" : !date ? "date" : dup ? "dup" : "";
    return { line: i + 2, src: r, name, orig: orig !== name ? orig : "", email: ei >= 0 ? String(r[ei] || "").trim() : "", progRaw, program, grade, date,
      tier: Number.isFinite(grade) ? tierOf(grade) : null, ok: !why, why };
  }).filter((x) => x.name || x.progRaw);
}

/* the rows that were refused, as they were in the file, with the line number and the reason added:
   fix them and load this file again */
export function invalidCsv(rows, people, reason) {
  const bad = people.filter((p) => !p.ok);
  return toCsv([["Row", ...rows[0].map(String), "Error Reason"], ...bad.map((p) => [p.line, ...rows[0].map((_, k) => p.src[k] ?? ""), reason(p.why)])]);
}

/* a cell that starts with = + - @ is run as a formula by Excel and Sheets: prefix it with ' so it stays text */
const esc = (v) => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+([.,]\d+)?%?$/.test(s)) s = "'" + s; return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export const toCsv = (rows) => "\uFEFF" + rows.map((r) => r.map(esc).join(",")).join("\r\n");

export function save(name, data, type = "text/csv;charset=utf-8") {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/* the sheet Canva's Bulk Create reads: one row per certificate */
export function canvaCsv(creds, prog) {
  return toCsv([
    ["Name", "CredentialID", "CertificateType", "CertificateTitle", "Program", "Score", "IssueDate", "VerifyURL", "QRFile"],
    ...creds.map((c) => [c.name, c.id, c.tier === "excellence" ? "Excellence" : "Completion", c.tier === "excellence" ? "Certificate of Excellence" : "Certificate of Completion", prog?.title || c.program, `${c.score}%`, c.issued, verifyUrl(c.id), `${c.id}.png`]),
  ]);
}

/* the sheet the PR team takes into Canva: one row per certificate, with its link */
export function prCsv(creds, progs) {
  const title = (id) => progs.find((p) => p.id === id)?.title || CATALOGUE.find((p) => p.id === id)?.title || id;
  return toCsv([
    ["Full Name", "Program", "Certificate Type", "Grade", "Issue Date", "Credential ID", "Verification URL"],
    ...creds.map((c) => [c.name, title(c.program), c.tier === "excellence" ? "Certificate of Excellence" : "Certificate of Completion", `${c.score}%`, c.issued, c.id, verifyUrl(c.id)]),
  ]);
}

export async function qrZip(creds, onStep) {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  let i = 0;
  for (const c of creds) {
    const url = await QRCode.toDataURL(verifyUrl(c.id), { width: 900, margin: 2, errorCorrectionLevel: "M", color: { dark: "#141d26", light: "#ffffff" } });
    zip.file(`${c.id}.png`, url.split(",")[1], { base64: true });
    onStep?.(++i, creds.length);
  }
  return zip.generateAsync({ type: "blob" });
}

const ID_RE = /\b([A-Z0-9]{2,12})\s*-\s*([0-9A-Z]{4})\s*-\s*([0-9A-Z]{4})\b/g;

/* one PDF with many pages -> [{page, id|null, bytes}] : the ID printed on each page decides whose it is */
/* a multi-page PDF -> one single-page PDF per page, each with the text printed on it (for checks) */
/* hard limits for the bulk PDF: beyond these a browser tab can run out of memory while splitting */
export const PDF_LIMITS = { bytes: 100 * 1024 * 1024, pages: 300 };
export class LimitError extends Error {}

export async function splitPages(file, onStep, limits = PDF_LIMITS) {
  if (file.size > limits.bytes) throw new LimitError(`size:${Math.ceil(file.size / 1048576)}`);
  const pdfjs = await import("pdfjs-dist");
  const worker = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  pdfjs.GlobalWorkerOptions.workerSrc = worker;
  const { PDFDocument } = await import("pdf-lib");
  const buf = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({ data: buf.slice(), isEvalSupported: false }).promise;
  if (doc.numPages > limits.pages) { doc.destroy(); throw new LimitError(`pages:${doc.numPages}`); }
  const src = await PDFDocument.load(buf);
  const out = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const text = (await (await doc.getPage(n)).getTextContent()).items.map((x) => x.str).join(" ");
    const one = await PDFDocument.create();
    const [pg] = await one.copyPages(src, [n - 1]);
    one.addPage(pg);
    out.push({ page: n, text, bytes: await one.save() });
    onStep?.(n, doc.numPages);
  }
  return out;
}

/* the ID printed on a page, if any (a known one wins over any well-formed one) */
export function idOnPage(text, known) {
  let id = null;
  for (const m of String(text).toUpperCase().matchAll(ID_RE)) {
    const cand = normalize(`${m[1]}-${m[2]}-${m[3]}`);
    if (known.has(cand)) return cand;
    if (!id && validate(cand) === "ok") id = cand; /* new IDs only: a legacy one must be known */
  }
  return id;
}

/* does the page carry this person's name? letters only, any case, any order of spaces */
const letters = (s) => String(s || "").toLocaleLowerCase("az").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}]/gu, "");
export const nameOnPage = (text, name) => { const n = letters(name); return n.length > 2 && letters(text).includes(n); };

/* the Credential IDs of a PR / Canva CSV, in file order */
export function idsFromCsv(text) {
  const rows = parseTable(text);
  if (!rows.length) return [];
  const h = rows[0].map((c) => c.toLowerCase().replace(/[^a-z]/g, ""));
  let i = h.findIndex((c) => c === "credentialid" || c === "id");
  const body = i >= 0 ? rows.slice(1) : rows;
  if (i < 0) i = (body[0] || []).findIndex((c) => new RegExp(ID_RE.source).test(String(c).toUpperCase()));
  return i < 0 ? [] : body.map((r) => normalize(r[i] || "")).filter(Boolean);
}
