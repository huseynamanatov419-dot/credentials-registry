import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { AlertTriangle, CheckCircle2, FileSpreadsheet, FileStack, Loader2, RotateCw, X } from "lucide-react";
import { admin } from "../../core/api.js";
import { uploadCert } from "../../core/upload.js";
import { splitPages, idOnPage, nameOnPage, idsFromCsv, LimitError } from "../../core/files.js";
import { Button } from "../../ui.jsx";

/* Canva's bulk PDF -> one PDF per person, uploaded and attached to the right Credential ID.
   Two ways to pair pages with people:
   · in order: page 1 -> row 1 of the PR / Canva CSV (or of the list on screen), page 2 -> row 2 …
   · by ID: the Credential ID printed on each page.
   Before anything is uploaded every page is checked: in order mode the page must carry the person's name or
   ID, and the page count must equal the row count. Any doubt stops the upload, so no one gets another
   person's certificate. */
const POOL = 4;

/* a small picture of one page, drawn with pdf.js into a canvas (only for pages whose text can't be read) */
function PageThumb({ bytes, label }) {
  const ref = useRef(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    let task, dead = false;
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
        const doc = await pdfjs.getDocument({ data: bytes.slice(), isEvalSupported: false }).promise;
        const page = await doc.getPage(1), base = page.getViewport({ scale: 1 });
        const vp = page.getViewport({ scale: (240 * (window.devicePixelRatio || 1)) / base.width });
        const cv = ref.current; if (!cv || dead) return;
        cv.width = vp.width; cv.height = vp.height;
        task = page.render({ canvasContext: cv.getContext("2d"), viewport: vp });
        await task.promise; doc.destroy();
      } catch (e) { if (!dead && e?.name !== "RenderingCancelledException") setErr(true); }
    })();
    return () => { dead = true; task?.cancel?.(); };
  }, [bytes]);
  return err ? <div className="grid aspect-[1.414/1] w-[240px] place-items-center rounded border border-line bg-sunk text-[12px] text-muted">—</div>
    : <canvas ref={ref} role="img" aria-label={label} className="block h-auto w-[240px] rounded border border-line bg-white" />;
}

export default function AttachPdf({ a, creds, onDone, onClose, guard }) {
  const [mode, setMode] = useState("order");
  const [pdf, setPdf] = useState(null);       // { name, pages: [{page, text, bytes}] }
  const [csv, setCsv] = useState(null);       // { name, ids: [] } — null means: the list on screen
  const [step, setStep] = useState("");
  const [busy, setBusy] = useState("");
  const [done, setDone] = useState(null);     // { n }  step 1: files attached
  const [cleanup, setCleanup] = useState(null); // { batchId, urls, state: "running" | "failed" | "ok" | "queued", n }  step 2: old PDFs
  const [prog, setProg] = useState(null);     // { n, all }
  const [peek, setPeek] = useState(null);     // page number picked in the table for a preview
  const [cur, setCur] = useState(0);          // which unreadable page the viewer shows
  const [okPages, setOkPages] = useState(() => new Set()); // unreadable pages the admin confirmed one by one
  const pdfIn = useRef(null), csvIn = useRef(null);
  const byId = useMemo(() => Object.fromEntries(creds.map((c) => [c.id, c])), [creds]);
  const known = useMemo(() => new Set(creds.map((c) => c.id)), [creds]);

  /* the order of people: the CSV the user gave, or the list on screen sorted as the PR export */
  const order = useMemo(() => (csv ? csv.ids : creds.map((c) => c.id)), [csv, creds]);

  const rows = useMemo(() => {
    if (!pdf) return [];
    if (mode === "id") return pdf.pages.map((p) => { const id = idOnPage(p.text, known); const c = byId[id]; return { page: p.page, bytes: p.bytes, c, id, ok: !!c, why: id ? (c ? "" : a.bp.unknownId) : a.bp.noId }; });
    return pdf.pages.map((p, i) => {
      const id = order[i], c = byId[id];
      if (!id) return { page: p.page, bytes: p.bytes, ok: false, why: a.bp.noRow };
      if (!c) return { page: p.page, bytes: p.bytes, id, ok: false, why: a.bp.unknownId };
      const printed = idOnPage(p.text, known);
      if (printed && printed !== id) return { page: p.page, bytes: p.bytes, id, c, ok: false, why: a.bp.otherId(printed) };
      const seen = printed === id || nameOnPage(p.text, c.name);
      /* a page whose text can't be read (an image-only export) can't be checked: it is allowed only by order */
      return { page: p.page, bytes: p.bytes, id, c, ok: true, check: seen ? "seen" : p.text.trim() ? "notseen" : "blind" };
    });
  }, [pdf, mode, order, byId, known, a]);

  /* one ID, one page: a list that names someone twice could give two pages to one person */
  const dups = useMemo(() => {
    const ids = mode === "id" ? rows.map((r) => r.id).filter(Boolean) : order;
    const seen = new Set(), twice = new Set();
    for (const id of ids) (seen.has(id) ? twice : seen).add(id);
    return [...twice];
  }, [mode, rows, order]);
  const blindRows = rows.filter((r) => r.check === "blind");
  const picked = peek ? rows.find((r) => r.page === peek) : null;
  const shown = blindRows[Math.min(cur, Math.max(0, blindRows.length - 1))];
  const allChecked = blindRows.every((r) => okPages.has(r.page));
  useEffect(() => { setOkPages(new Set()); setPeek(null); setCur(0); }, [pdf, csv, mode]);
  /* a row clicked in the table: an unreadable one opens in the viewer, a readable one shows below it */
  const pick = (page) => { const i = blindRows.findIndex((r) => r.page === page); if (i >= 0) { setCur(i); setPeek(null); } else setPeek(page); };
  const confirmShown = () => {
    if (!shown) return;
    setOkPages((s) => new Set(s).add(shown.page));
    const next = blindRows.findIndex((r, i) => i > cur && !okPages.has(r.page));
    if (next >= 0) setCur(next);
  };

  const countOff = mode === "order" && pdf && pdf.pages.length !== order.length;
  const notSeen = rows.filter((r) => r.check === "notseen").length;
  const ready = rows.filter((r) => r.ok);
  const blocked = !pdf || !ready.length || countOff || notSeen > 0 || dups.length > 0 || !allChecked || (mode === "order" && ready.length !== rows.length);

  const readPdf = async (f) => {
    if (!f) return;
    setBusy("read"); setPdf(null); setDone(null);
    try { setPdf({ name: f.name, pages: await splitPages(f, (n, all) => setStep(a.readingPage(n, all))) }); }
    catch (e) {
      if (e instanceof LimitError) { const [k, n] = e.message.split(":"); guard({ message: k === "size" ? a.bp.tooBig(n) : a.bp.tooManyPages(n) }); }
      else guard({ message: a.pdfBad + (e.message || "") });
    } finally { setBusy(""); setStep(""); if (pdfIn.current) pdfIn.current.value = ""; }
  };
  /* step 2: the server deletes the replaced PDFs (or queues them as orphans), then forgets the snapshot.
     A failure here never undoes step 1; it is shown with a button to try again. */
  const finish = async (job) => {
    setCleanup({ ...job, state: "running" });
    try {
      const j = await admin("files.finishBatch", { batchId: job.batchId, urls: job.urls });
      setCleanup({ ...job, state: j.done === false ? "queued" : "ok", n: j.queued || 0 });
    } catch (e) { setCleanup({ ...job, state: "failed", error: e.message || "" }); }
  };
  const readCsv = async (f) => {
    if (!f) return;
    const ids = idsFromCsv(await f.text());
    if (!ids.length) guard({ message: a.bp.csvBad }); else setCsv({ name: f.name, ids });
    if (csvIn.current) csvIn.current.value = "";
  };
  const send = async () => {
    setBusy("send"); setDone(null); setCleanup(null);
    const list = ready, pairs = [];
    /* one id for the whole upload: the server keeps the "before" snapshot under it for 15 minutes */
    const batchId = (crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) => x.toString(16).padStart(2, "0")).join("")).replace(/[^A-Za-z0-9-]/g, "");
    let n = 0; setProg({ n: 0, all: list.length });
    try {
      for (let i = 0; i < list.length; i += POOL) {
        /* allSettled: files of a batch that did upload are known even when another one fails */
        const got = await Promise.allSettled(list.slice(i, i + POOL).map(async (r) => {
          const b = await uploadCert(r.c.program, r.c.id, new Blob([r.bytes], { type: "application/pdf" }));
          pairs.push({ id: r.c.id, file: b.url }); setProg({ n: ++n, all: list.length });
        }));
        const fail = got.find((x) => x.status === "rejected");
        if (fail) throw fail.reason;
      }
      /* batches of 500; each answer carries the files the credentials had before (the snapshot).
         keepOld: replaced files are deleted only after every batch went through */
      let attached = 0;
      const replaced = [];
      for (let i = 0; i < pairs.length; i += 500) {
        const j = await admin("files.attach", { pairs: pairs.slice(i, i + 500), batchId });
        attached += j.attached; replaced.push(...(j.replaced || []));
      }
      /* step 1 is done: the certificates point to their new files. Step 2 (the old PDFs) is reported apart */
      setDone({ n: attached }); setPdf(null); onDone(attached);
      await finish({ batchId, urls: replaced });
    } catch (e) {
      /* roll back on the server from its own snapshot: credentials get their old file back and the new
         uploads nobody uses any more are deleted. Retried once, since the failure may be the network itself. */
      let r = null;
      for (let k = 0; k < 2 && !r; k++) { try { r = await admin("files.rollbackBatch", { batchId, urls: pairs.map((p) => p.file) }); } catch { await new Promise((ok) => setTimeout(ok, 1500)); } }
      guard(r && (r.deleted || r.reverted) ? { ...e, message: `${e.message || ""} ${a.bp.rolledBack(r.deleted, r.reverted)}`.trim() } : e);
    } finally { setBusy(""); }
  };

  return (
    <section aria-labelledby="pdf-t" className="fadein rounded-xl border border-line bg-raised p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="pdf-t" className="text-[18px] font-semibold">{a.bp.title}</h2>
          <p className="mt-1 max-w-[760px] text-[13.5px] text-muted">{a.bp.lead}</p>
          <p className="mt-2 max-w-[760px] text-[13px] text-gold">{a.bp.pdfNote}</p>
          <p className="mt-1 text-[12.5px] text-muted">{a.bp.limits}</p>
        </div>
        <button type="button" onClick={onClose} aria-label={a.cancel} className="grid h-10 w-10 shrink-0 place-items-center rounded text-muted hover:bg-sunk hover:text-ink"><X size={18} aria-hidden /></button>
      </div>

      <div role="radiogroup" aria-label={a.bp.how} className="mt-4 inline-flex rounded-md border border-line p-0.5">
        {[["order", a.bp.byOrder], ["id", a.bp.byId]].map(([k, l]) => (
          <button key={k} type="button" role="radio" aria-checked={mode === k} onClick={() => setMode(k)}
            className={`min-h-9 rounded px-3.5 text-[13.5px] font-medium transition-colors ${mode === k ? "bg-seal text-white" : "text-muted hover:text-ink"}`}>{l}</button>
        ))}
      </div>

      <div className={`mt-4 grid gap-3 ${mode === "order" ? "md:grid-cols-2" : ""}`}>
        <button type="button" disabled={!!busy} onClick={() => pdfIn.current.click()}
          className="flex items-center gap-3 rounded-lg border-2 border-dashed border-line-strong bg-surface px-4 py-4 text-left transition-colors hover:border-seal disabled:opacity-60">
          {busy === "read" ? <Loader2 size={22} className="spin text-seal" aria-hidden /> : <FileStack size={22} className="text-seal" aria-hidden />}
          <span><span className="block text-[14.5px] font-medium">{pdf ? pdf.name : a.bp.pickPdf}</span>
            <span className="block text-[12.5px] text-muted" aria-live="polite">{busy === "read" ? step : pdf ? a.bp.pagesN(pdf.pages.length) : a.anyPages}</span></span>
        </button>
        {mode === "order" && (
          <button type="button" disabled={!!busy} onClick={() => csvIn.current.click()}
            className="flex items-center gap-3 rounded-lg border-2 border-dashed border-line-strong bg-surface px-4 py-4 text-left transition-colors hover:border-seal disabled:opacity-60">
            <FileSpreadsheet size={22} className="text-seal" aria-hidden />
            <span><span className="block text-[14.5px] font-medium">{csv ? csv.name : a.bp.pickCsv}</span>
              <span className="block text-[12.5px] text-muted">{csv ? a.bp.rowsN(csv.ids.length) : a.bp.orScreen(creds.length)}</span></span>
          </button>
        )}
        <input ref={pdfIn} type="file" accept="application/pdf" className="sr-only" aria-label={a.bp.pickPdf} onChange={(e) => readPdf(e.target.files[0])} />
        <input ref={csvIn} type="file" accept=".csv,.tsv,.txt" className="sr-only" aria-label={a.bp.pickCsv} onChange={(e) => readCsv(e.target.files[0])} />
      </div>
      {mode === "order" && csv && <button type="button" onClick={() => setCsv(null)} className="mt-2 text-[12.5px] text-muted underline-offset-4 hover:underline">{a.bp.useScreen}</button>}

      {/* the checks, before anything leaves the browser */}
      {pdf && countOff && (
        <div role="alert" className="mt-4 flex gap-3 rounded-lg border border-bad/30 bg-bad-tint px-4 py-3 text-[14px] text-bad">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden /><span>{a.bp.countOff(pdf.pages.length, order.length)}</span>
        </div>
      )}
      {pdf && dups.length > 0 && (
        <div role="alert" className="mt-4 flex gap-3 rounded-lg border border-bad/30 bg-bad-tint px-4 py-3 text-[14px] text-bad">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden /><span>{a.bp.dupIds(dups.slice(0, 8))}</span>
        </div>
      )}
      {pdf && !countOff && notSeen > 0 && (
        <div role="alert" className="mt-4 flex gap-3 rounded-lg border border-bad/30 bg-bad-tint px-4 py-3 text-[14px] text-bad">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden /><span>{a.bp.notSeen(notSeen)}</span>
        </div>
      )}

      {pdf && rows.length > 0 && (
        <div className="thin-scroll mt-4 max-h-[300px] overflow-auto rounded-lg border border-line-soft">
          <table className="tbl min-w-[560px]">
            <thead><tr><th scope="col">{a.page}</th><th scope="col">Credential ID</th><th scope="col">{a.person}</th><th scope="col">{a.bp.check}</th></tr></thead>
            <tbody>{rows.map((r) => {
              const bad = !r.ok || r.check === "notseen";
              return (
                <tr key={r.page} onClick={() => pick(r.page)} className={`cursor-pointer ${bad ? "bg-bad-tint/40" : peek === r.page || shown?.page === r.page ? "bg-gold-soft/40" : "hover:bg-sunk/60"}`}>
                  <td className="num">{r.page}</td>
                  <td className="font-mono text-[12.5px]">{r.id || "—"}</td>
                  <td>{r.c?.name || "—"}</td>
                  <td className={`text-[12.5px] ${bad ? "text-bad" : r.check === "blind" ? "text-gold" : "text-ok"}`}>
                    {!r.ok ? r.why : r.check === "notseen" ? a.bp.nameMissing : r.check === "blind" ? a.bp.blind : "✓ " + a.bp.seen}</td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      )}

      {/* pages without readable text: every one is looked at and confirmed before anything is uploaded */}
      {pdf && blindRows.length > 0 && shown && (
        <div className="mt-4 rounded-lg border border-gold/40 bg-gold-soft/30 p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-[14.5px] font-semibold">{a.bp.preview}</h3>
            <span className="text-[13px] text-muted" aria-live="polite">{a.bp.reviewed(blindRows.filter((r) => okPages.has(r.page)).length, blindRows.length)}</span>
          </div>
          <p className="mt-1 max-w-[760px] text-[13px] text-muted">{a.bp.previewLead}</p>
          <div className="mt-3 flex flex-wrap items-start gap-5">
            <figure className="m-0">
              <PageThumb key={shown.page} bytes={shown.bytes} label={`${a.page} ${shown.page}`} />
              <figcaption className="mt-1.5 max-w-[240px] text-[12.5px]"><span className="text-muted">{a.page} {shown.page} →</span> <b className="font-medium">{shown.c?.name || "—"}</b><span className="block font-mono text-[11.5px] text-muted">{shown.id || ""}</span></figcaption>
            </figure>
            <div className="min-w-[220px] flex-1">
              <div className="flex items-center gap-2">
                <button type="button" aria-label={a.bp.prev} disabled={cur === 0} onClick={() => setCur((c) => c - 1)} className="grid h-11 w-11 place-items-center rounded-md border border-line bg-raised disabled:opacity-40"><ChevronLeft size={18} aria-hidden /></button>
                <span className="num min-w-[64px] text-center text-[15px] font-medium">{cur + 1} / {blindRows.length}</span>
                <button type="button" aria-label={a.bp.next} disabled={cur >= blindRows.length - 1} onClick={() => setCur((c) => c + 1)} className="grid h-11 w-11 place-items-center rounded-md border border-line bg-raised disabled:opacity-40"><ChevronRight size={18} aria-hidden /></button>
              </div>
              <Button className="mt-3" variant={okPages.has(shown.page) ? "ghost" : undefined} disabled={okPages.has(shown.page)} onClick={confirmShown}>
                <Check size={16} aria-hidden />{okPages.has(shown.page) ? a.bp.confirmed : a.bp.confirmPage}</Button>
              {/* one dot per unreadable page: filled once confirmed; click to jump */}
              <div className="mt-3 flex flex-wrap gap-1.5" role="list">
                {blindRows.map((r, i) => (
                  <button key={r.page} type="button" role="listitem" onClick={() => setCur(i)} aria-label={`${a.page} ${r.page}${okPages.has(r.page) ? ` · ${a.bp.confirmed}` : ""}`} aria-current={i === cur ? "true" : undefined}
                    className={`h-6 min-w-6 rounded px-1 text-[11px] font-medium ${okPages.has(r.page) ? "bg-ok text-white" : "bg-raised text-muted ring-1 ring-line"} ${i === cur ? "outline outline-2 outline-offset-1 outline-ink" : ""}`}>{r.page}</button>
                ))}
              </div>
              {!allChecked && <p className="mt-3 text-[13px] text-gold">{a.bp.needReview(blindRows.length)}</p>}
            </div>
          </div>
        </div>
      )}
      {pdf && picked && (
        <div className="mt-4 rounded-lg border border-line p-4">
          <h3 className="text-[14px] font-semibold">{a.bp.picked}</h3>
          <figure className="m-0 mt-2">
            <PageThumb key={picked.page} bytes={picked.bytes} label={`${a.page} ${picked.page}`} />
            <figcaption className="mt-1.5 text-[12.5px]"><span className="text-muted">{a.page} {picked.page} →</span> <b className="font-medium">{picked.c?.name || "—"}</b></figcaption>
          </figure>
        </div>
      )}

      {/* progress, then the green line */}
      {busy === "send" && prog && (
        <div className="mt-4" aria-live="polite">
          <div className="flex justify-between text-[13px] text-muted"><span>{a.bp.uploading(prog.n, prog.all)}</span><span className="num">{Math.round((prog.n / prog.all) * 100)}%</span></div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-sunk" role="progressbar" aria-valuemin={0} aria-valuemax={prog.all} aria-valuenow={prog.n}>
            <div className="h-full rounded-full bg-seal transition-[width] duration-300" style={{ width: `${(prog.n / prog.all) * 100}%` }} />
          </div>
        </div>
      )}
      {done && (
        <div role="status" className="mt-4 flex items-center gap-2 rounded-lg border border-ok/30 bg-ok-tint px-4 py-3 text-[14px] font-medium text-ok">
          <CheckCircle2 size={18} aria-hidden />{a.bp.done(done.n)}
        </div>
      )}
      {cleanup?.state === "failed" && (
        <div role="alert" className="mt-3 rounded-lg border border-gold/50 bg-gold-soft/50 px-4 py-3">
          <div className="flex items-center gap-2 text-[14px] font-semibold text-[#7a5612]"><AlertTriangle size={17} aria-hidden />{a.bp.cleanupFailed}</div>
          <p className="mt-1 text-[13px] text-muted">{a.bp.cleanupLead}{cleanup.error ? ` (${cleanup.error})` : ""}</p>
          <Button className="mt-3" variant="ghost" size="sm" onClick={() => finish(cleanup)}><RotateCw size={15} aria-hidden />{a.bp.cleanupRetry}</Button>
        </div>
      )}
      {cleanup?.state === "running" && <p className="mt-2 inline-flex items-center gap-2 text-[13px] text-muted" aria-live="polite"><Loader2 size={14} className="spin" aria-hidden />{a.bp.cleanupRunning}</p>}
      {cleanup?.state === "ok" && <p className="mt-2 text-[13px] text-ok" role="status">{a.bp.cleanupOk}</p>}
      {cleanup?.state === "queued" && <p className="mt-2 text-[13px] text-gold" role="status">{a.bp.cleanupQueued(cleanup.n)}</p>}

      {pdf && (
        <Button className="mt-4" disabled={blocked || !!busy} onClick={send}>
          {busy === "send" && <Loader2 size={15} className="spin" aria-hidden />}{a.bp.go(ready.length)}</Button>
      )}
    </section>
  );
}
