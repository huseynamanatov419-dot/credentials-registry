/* Reads the first sheet of an Excel .xlsx file into rows of text, in the browser, with JSZip only
   (no spreadsheet library: an .xlsx is a ZIP of XML). Dates stored as Excel serial numbers come out
   as YYYY-MM-DD when the column header says "date" / "tarix"; the caller decides that. */
import JSZip from "jszip";

const colIndex = (ref) => { let n = 0; for (const ch of ref.replace(/\d+/g, "")) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; };
const text = (el) => [...el.getElementsByTagName("t")].map((t) => t.textContent).join("");

export async function readXlsx(file) {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const xml = async (p) => { const f = zip.file(p); return f ? new DOMParser().parseFromString(await f.async("string"), "application/xml") : null; };
  const shared = await xml("xl/sharedStrings.xml");
  const strings = shared ? [...shared.getElementsByTagName("si")].map(text) : [];
  /* the first sheet in workbook order */
  const wb = await xml("xl/workbook.xml"), rels = await xml("xl/_rels/workbook.xml.rels");
  let path = "xl/worksheets/sheet1.xml";
  const first = wb?.getElementsByTagName("sheet")[0];
  const rid = first?.getAttribute("r:id") || first?.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id");
  const rel = rid && rels && [...rels.getElementsByTagName("Relationship")].find((r) => r.getAttribute("Id") === rid);
  if (rel) path = "xl/" + rel.getAttribute("Target").replace(/^\/?xl\//, "").replace(/^\//, "");
  const sheet = await xml(path);
  if (!sheet) throw new Error("sheet");
  const rows = [];
  for (const r of sheet.getElementsByTagName("row")) {
    const row = [];
    for (const c of r.getElementsByTagName("c")) {
      const t = c.getAttribute("t"), v = c.getElementsByTagName("v")[0]?.textContent ?? "";
      const val = t === "s" ? strings[+v] ?? "" : t === "inlineStr" ? text(c) : v;
      row[colIndex(c.getAttribute("r") || "A")] = String(val).trim();
    }
    rows.push(Array.from(row, (x) => x ?? ""));
  }
  return rows.filter((r) => r.some((x) => x));
}
