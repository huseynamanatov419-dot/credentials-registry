/* Admin-side file work, all in the browser: CSV in and out, QR codes in a ZIP,
   and splitting Canva's bulk PDF into one file per credential by reading the ID printed on each page. */
import QRCode from "qrcode";
import { verifyUrl } from "./brand.js";
import { normalize, validate } from "./id.js";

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
export async function splitByIds(file, knownIds, onStep) {
  const pdfjs = await import("pdfjs-dist");
  const worker = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  pdfjs.GlobalWorkerOptions.workerSrc = worker;
  const { PDFDocument } = await import("pdf-lib");
  const buf = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({ data: buf.slice(), isEvalSupported: false }).promise;
  const src = await PDFDocument.load(buf);
  const known = new Set(knownIds);
  const out = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const text = (await page.getTextContent()).items.map((x) => x.str).join(" ").toUpperCase();
    let id = null;
    for (const m of text.matchAll(ID_RE)) {
      const cand = normalize(`${m[1]}-${m[2]}-${m[3]}`);
      if (known.has(cand) || (!id && validate(cand) === "ok")) { id = cand; if (known.has(cand)) break; }
    }
    const one = await PDFDocument.create();
    const [pg] = await one.copyPages(src, [n - 1]);
    one.addPage(pg);
    out.push({ page: n, id, bytes: await one.save() });
    onStep?.(n, doc.numPages);
  }
  return out;
}
