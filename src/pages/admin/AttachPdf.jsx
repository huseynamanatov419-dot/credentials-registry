import { useMemo, useState } from "react";
import { FileStack, Loader2 } from "lucide-react";
import { admin } from "../../core/api.js";
import { uploadCert } from "../../core/upload.js";
import { splitByIds } from "../../core/files.js";
import { Button } from "../../ui.jsx";

/* Canva's bulk PDF -> one PDF per person, matched by the Credential ID printed on each page */
export default function AttachPdf({ a, prog, creds, onDone, guard }) {
  const [rows, setRows] = useState(null);
  const [step, setStep] = useState("");
  const [busy, setBusy] = useState(false);
  const byId = useMemo(() => Object.fromEntries(creds.map((c) => [c.id, c])), [creds]);
  const matched = (rows || []).filter((r) => r.id && byId[r.id]);
  const read = async (f) => {
    if (!f) return;
    setBusy(true); setRows(null);
    try { setRows(await splitByIds(f, creds.map((c) => c.id), (n, all) => setStep(a.reading(n, all)))); }
    catch (e) { guard({ message: a.pdfBad + e.message }); } finally { setBusy(false); setStep(""); }
  };
  const send = async () => {
    setBusy(true);
    try {
      const pairs = [];
      for (const [i, r] of matched.entries()) {
        setStep(a.uploading(i + 1, matched.length));
        const b = await uploadCert(prog.id, r.id, new Blob([r.bytes], { type: "application/pdf" }));
        pairs.push({ id: r.id, file: b.url });
      }
      const j = await admin("files.attach", { pairs }); onDone(j.attached);
    } catch (e) { guard(e); } finally { setBusy(false); setStep(""); }
  };
  return (
    <section aria-labelledby="pdf-t" className="fadein mt-6 rounded-[10px] border border-line bg-raised p-6 lg:p-8">
      <h3 id="pdf-t" className="display text-[24px]">{a.pdfTitle}</h3>
      <p className="mt-1.5 max-w-[760px] text-[14px] text-muted">{a.pdfLead}</p>
      <label className={`mt-5 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[10px] border-2 border-dashed border-line bg-surface px-6 py-10 text-center transition-colors focus-within:border-ink-2 hover:border-ink-2 ${busy ? "pointer-events-none opacity-60" : ""}`}>
        <FileStack className="text-ink" aria-hidden /><span className="text-[15px] font-medium">{a.choosePdf}</span>
        <span className="text-[13px] text-muted" aria-live="polite">{step || a.anyPages}</span>
        <input type="file" accept="application/pdf" className="sr-only" onChange={(e) => read(e.target.files[0])} />
      </label>
      {rows && (
        <div className="mt-5">
          <div className="text-[13px] font-medium text-muted">{a.pages(rows.length, matched.length)}</div>
          <div className="thin-scroll mt-2 max-h-[280px] overflow-auto rounded-lg border border-line-soft">
            <table className="tbl"><thead><tr><th scope="col">{a.page}</th><th scope="col">{a.idFound}</th><th scope="col">{a.person}</th></tr></thead>
              <tbody>{rows.map((r) => (
                <tr key={r.page}><td className="num">{r.page}</td><td className="font-mono text-[12.5px]">{r.id || "—"}</td><td>{r.id && byId[r.id] ? byId[r.id].name : <span className="text-bad">{a.noMatchRow}</span>}</td></tr>
              ))}</tbody></table>
          </div>
          <Button className="mt-4" disabled={!matched.length || busy} onClick={send}>{busy && <Loader2 size={15} className="spin" aria-hidden />}{step || a.attachN(matched.length)}</Button>
        </div>
      )}
    </section>
  );
}
