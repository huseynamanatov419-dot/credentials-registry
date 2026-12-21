import { useMemo, useRef, useState } from "react";
import { Download, FileSpreadsheet, Loader2, Upload, X } from "lucide-react";
import { useApp } from "../../store.jsx";
import { admin } from "../../core/api.js";
import { parseTable, toBulk, invalidCsv, save } from "../../core/files.js";
import { readXlsx } from "../../core/xlsx.js";
import { CATALOGUE } from "../../content/programs.js";
import { Button, TierBadge } from "../../ui.jsx";

const bakuToday = () => new Date(Date.now() + 4 * 36e5).toISOString().slice(0, 10);

/* The big box at the top: drop an Excel or CSV file (or paste a sheet), see who was found, and give
   everyone an ID in one press. 90% and above becomes Excellence, the rest Completion. Programs the
   registry doesn't have yet are added from the season list first. */
export default function BulkImport({ a, progs, ensure, onDone, guard }) {
  const { t } = useApp();
  const [rows, setRows] = useState(null);
  const [fileName, setFileName] = useState("");
  const [paste, setPaste] = useState(false);
  const [date, setDate] = useState(bakuToday);
  const [showGrade, setShowGrade] = useState(false); /* private unless ticked */
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(""), [err, setErr] = useState("");
  const inp = useRef(null);
  const people = useMemo(() => (rows ? toBulk(rows, progs, date) : []), [rows, progs, date]);
  const ready = people.filter((p) => p.ok), ex = ready.filter((p) => p.tier === "excellence").length;
  const title = (id) => CATALOGUE.find((c) => c.id === id)?.title || progs.find((p) => p.id === id)?.title || id;

  const read = async (f) => {
    if (!f) return;
    setErr(""); setBusy("read"); setFileName(f.name);
    try {
      const r = /\.xlsx$/i.test(f.name) ? await readXlsx(f) : parseTable(await f.text());
      setRows(r);
      if (!toBulk(r, progs, date).length) setErr(a.noCols);
    } catch { setErr(a.bad); setRows(null); } finally { setBusy(""); if (inp.current) inp.current.value = ""; }
  };
  const reset = () => { setRows(null); setFileName(""); setErr(""); setPaste(false); };
  const write = async () => {
    setBusy("write");
    try {
      await ensure([...new Set(ready.map((p) => p.program))]);
      const groups = {};
      for (const p of ready) (groups[`${p.program}|${p.date}`] ||= []).push({ name: p.name, email: p.email, score: p.grade });
      let n = 0;
      for (const [k, list] of Object.entries(groups)) {
        const [program, issued] = k.split("|");
        const j = await admin("creds.import", { program, rows: list, issued, showGrade, source: "bulk-import" }); n += j.created.length;
      }
      reset(); onDone(n);
    } catch (e) { guard(e); } finally { setBusy(""); }
  };

  return (
    <section aria-labelledby="bulk-t" className="rounded-xl border border-line bg-raised p-5 sm:p-6">
      {!rows ? (
        <>
          <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); read(e.dataTransfer.files[0]); }}
            className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed px-5 py-10 text-center transition-colors ${over ? "border-seal bg-seal/5" : "border-line-strong bg-surface"}`}>
            {busy === "read" ? <Loader2 size={30} className="spin text-seal" aria-hidden /> : <FileSpreadsheet size={32} className="text-seal" aria-hidden />}
            <h2 id="bulk-t" className="mt-3 text-[18px] font-semibold">{busy === "read" ? a.reading : a.drop}</h2>
            <p className="mt-1.5 max-w-[520px] text-[13.5px] text-muted">{a.dropHint}</p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <Button size="sm" type="button" onClick={() => inp.current.click()}><Upload size={15} aria-hidden />{a.choose}</Button>
              <button type="button" onClick={() => setPaste(!paste)} className="text-[13.5px] text-seal underline-offset-4 hover:underline">{a.dropOr}</button>
            </div>
            <input ref={inp} type="file" accept=".xlsx,.csv,.tsv,.txt" className="sr-only" aria-label={a.choose} onChange={(e) => read(e.target.files[0])} />
          </div>
          {paste && (
            <textarea aria-label={a.dropOr} rows={6} className="field mt-4 font-mono !text-[13px]" autoFocus
              placeholder={"Full Name\tProgram\tGrade\tIssue Date\nLeyla Məmmədova\tWellOps\t96\t14.12.2026"}
              onChange={(e) => { const r = parseTable(e.target.value); setRows(r.length > 1 ? r : null); setFileName(""); }} />
          )}
          {err && <p role="alert" className="mt-3 text-[13.5px] text-bad">{err}</p>}
        </>
      ) : (
        <div className="fadein">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="bulk-t" className="text-[18px] font-semibold">{fileName || a.dropOr}</h2>
              <p className="mt-1 text-[14px] text-muted" aria-live="polite">{a.found(people.length, ready.length, ex)}</p>
              {people.length > ready.length && <p className="mt-1 max-w-[680px] text-[13px] text-bad">{a.skipped(people.length - ready.length)} {ready.length > 0 && a.badHint}</p>}
            </div>
            <button type="button" onClick={reset} aria-label={a.clear} className="grid h-10 w-10 place-items-center rounded text-muted hover:bg-sunk hover:text-ink"><X size={18} aria-hidden /></button>
          </div>
          {err && <p role="alert" className="mt-2 text-[13.5px] text-bad">{err}</p>}
          <div className="thin-scroll mt-4 max-h-[320px] overflow-auto rounded-lg border border-line-soft">
            <table className="tbl min-w-[640px]">
              <thead><tr>{a.th2.map((h, i) => <th key={i} scope="col" className={i === 2 ? "text-right" : ""}>{h}</th>)}</tr></thead>
              <tbody>{people.map((p, i) => (
                <tr key={i} className={p.ok ? "" : "bg-bad-tint/40"}>
                  <td><div className="font-medium">{p.name || "—"}</div>{p.orig && <div className="text-[12px] text-muted">{a.wasName(p.orig)}</div>}</td>
                  <td className="text-[13px]">{p.program ? title(p.program) : <span className="text-bad">{p.progRaw || "—"}</span>}</td>
                  <td className="num text-right">{Number.isFinite(p.grade) ? `${p.grade}%` : "—"}</td>
                  <td>{p.tier && <TierBadge tier={p.tier} t={t} />}</td>
                  <td className="whitespace-nowrap text-[13px] text-muted">{p.date || "—"}</td>
                  <td className="text-[12.5px] text-bad">{p.ok ? "" : a.why[p.why]}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <Button disabled={!ready.length || !!busy} onClick={write}>{busy === "write" && <Loader2 size={15} className="spin" aria-hidden />}
              {people.length > ready.length ? a.writeValid(ready.length) : a.writeAll(ready.length)}</Button>
            {people.length > ready.length && (
              <Button variant="ghost" disabled={!!busy} onClick={() => save(`${(fileName || "import").replace(/\.[^.]+$/, "")}-invalid-rows.csv`, invalidCsv(rows, people, (k) => a.why[k] || k))}>
                <Download size={15} aria-hidden />{a.badCsv}</Button>
            )}
            <label className="inline-flex items-center gap-2 text-[13px] text-muted">{a.fallbackDate}<input type="date" className="field !w-auto !py-1.5" value={date} onChange={(e) => setDate(e.target.value)} /></label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] text-muted"><input type="checkbox" className="h-4 w-4 accent-[var(--color-seal)]" checked={showGrade} onChange={(e) => setShowGrade(e.target.checked)} />{a.showGrade}</label>
          </div>
        </div>
      )}
    </section>
  );
}
