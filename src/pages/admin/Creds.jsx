import { useMemo, useState } from "react";
import { Eraser, DatabaseBackup, FileDown, FileStack, Loader2, Plus, QrCode, Search, Trash2 } from "lucide-react";
import { useCredentials } from "../../hooks/useCredentials.js";
import { admin } from "../../core/api.js";
import { save, prCsv, qrZip } from "../../core/files.js";
import { CATALOGUE } from "../../content/programs.js";
import { Button } from "../../ui.jsx";
import { Spinner, ErrorBlock } from "../../components/StateBlock.jsx";
import CredRow from "./CredRow.jsx";
import BulkImport from "./BulkImport.jsx";
import AddOne from "./AddOne.jsx";
import AttachPdf from "./AttachPdf.jsx";

/* the main screen: the import box on top, then one row of plain actions, then the list */
export default function Creds({ a, progs, prog, setProg, ensure, files, say, guard, ask }) {
  const { creds, error, load, act } = useCredentials(prog, guard);
  const [q, setQ] = useState("");
  const [panel, setPanel] = useState("");
  const [busy, setBusy] = useState("");
  const [sel, setSel] = useState(() => new Set());
  const live = useMemo(() => (creds || []).filter((c) => !c.revoked), [creds]);
  const shown = useMemo(() => {
    const k = q.trim().toLowerCase();
    return (creds || []).filter((c) => !k || `${c.name} ${c.id} ${c.email}`.toLowerCase().includes(k));
  }, [creds, q]);
  const picked = shown.filter((c) => sel.has(c.id));
  const all = shown.length > 0 && picked.length === shown.length;
  const stats = [live.length, live.filter((c) => c.tier === "excellence").length, live.filter((c) => c.tier === "completion").length, live.filter((c) => c.file).length, (creds || []).reduce((s, c) => s + (c.views || 0), 0)];
  const run = async (action, data, msg) => { try { await act(action, data); say(msg); } catch (e) { guard(e); } };
  const name = prog || "all";
  const titleOf = (id) => progs.find((p) => p.id === id)?.title || CATALOGUE.find((p) => p.id === id)?.title || id;
  const toggle = (id) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const delSel = async () => {
    if (!(await ask({ title: a.delSelQ(picked.length), lead: a.delSelLead, ok: a.delSel(picked.length), cancel: a.cancel, danger: true }))) return;
    setBusy("del");
    try { const j = await admin("creds.delete", { ids: picked.map((c) => c.id) }); setSel(new Set()); await load(); say(`${a.deleted} (${j.deleted})`); }
    catch (e) { guard(e); } finally { setBusy(""); }
  };
  const after = (msg) => { say(msg); setPanel(""); load(); };

  return (
    <div className="mt-8 space-y-6">
      <BulkImport a={a} progs={progs} ensure={ensure} guard={guard} onDone={(n) => after(a.bulkDone(n))} />

      <div className="flex flex-wrap items-end gap-3">
        <Button aria-expanded={panel === "one"} onClick={() => setPanel(panel === "one" ? "" : "one")}><Plus size={16} aria-hidden />{a.addOne}</Button>
        <Button variant="ghost" disabled={!live.length} onClick={() => save(`${name}-pr-canva.csv`, prCsv(live, progs))}><FileDown size={16} aria-hidden />{a.pr}</Button>
        <Button variant="ghost" disabled={!live.length || !!busy} onClick={async () => { setBusy("qr"); try { save(`${name}-qr-codes.zip`, await qrZip(live)); } finally { setBusy(""); } }}>
          {busy === "qr" ? <Loader2 size={16} className="spin" aria-hidden /> : <QrCode size={16} aria-hidden />}{a.qrZip}</Button>
        <Button variant="ghost" aria-expanded={panel === "pdf"} disabled={!live.length || !files} title={!files ? a.noBlob : undefined} onClick={() => setPanel(panel === "pdf" ? "" : "pdf")}><FileStack size={16} aria-hidden />{a.attachPdf}</Button>
        <Button variant="ghost" disabled={!!busy} onClick={async () => {
          setBusy("backup");
          try { const { ok: _ok, status: _s, ...j } = await admin("backup"); save(`credentials-backup-${new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Baku" })}.json`, JSON.stringify(j, null, 2), "application/json"); say(a.backupDone); }
          catch (e) { guard(e); } finally { setBusy(""); }
        }}>{busy === "backup" ? <Loader2 size={16} className="spin" aria-hidden /> : <DatabaseBackup size={16} aria-hidden />}{a.backup}</Button>
        <Button variant="ghost" disabled={!!busy || !files} onClick={async () => {
          setBusy("cleanup");
          try { const j = await admin("blobs.cleanup"); say(a.cleanupDone(j.deleted, j.failed)); } catch (e) { guard(e); } finally { setBusy(""); }
        }}>{busy === "cleanup" ? <Loader2 size={16} className="spin" aria-hidden /> : <Eraser size={16} aria-hidden />}{a.cleanup}</Button>
      </div>

      {panel === "one" && <AddOne a={a} progs={progs} ensure={ensure} guard={guard} initialProg={prog} onClose={() => setPanel("")} onDone={(c) => after(a.oneDone(c.id))} />}
      {panel === "pdf" && <AttachPdf a={a} creds={live} onClose={() => setPanel("")} onDone={(n) => { say(a.attached(n)); load(); }} guard={guard} />}

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-5">
        {a.stats.map((k, i) => (
          <div key={k} className="bg-raised px-5 py-4"><dd className="display num text-[30px] leading-none">{creds ? stats[i] : "—"}</dd><dt className="mt-1.5 text-[13px] text-muted">{k}</dt></div>
        ))}
      </dl>

      <div className="flex flex-wrap items-center gap-3">
        <select aria-label={a.program} className="field !w-auto min-w-[min(260px,100%)]" value={prog} onChange={(e) => { setProg(e.target.value); setSel(new Set()); }}>
          <option value="">{a.allProgs}</option>
          {progs.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
        <div className="relative min-w-[220px] max-w-[360px] flex-1">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <input type="search" aria-label={a.search} className="field !pl-10" placeholder={a.search} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <span className="text-[13px] text-muted" aria-live="polite">{creds ? a.shown(shown.length) : ""}</span>
        {picked.length > 0 && (
          <Button size="sm" variant="danger" className="ml-auto" disabled={busy === "del"} onClick={delSel}>
            {busy === "del" ? <Loader2 size={15} className="spin" aria-hidden /> : <Trash2 size={15} aria-hidden />}{a.delSel(picked.length)}</Button>
        )}
      </div>

      <div className="thin-scroll overflow-x-auto rounded-xl border border-line bg-raised">
        {error && !creds ? <div className="p-5"><ErrorBlock text={`${a.loadErr} ${error}`} retry={load} retryLabel={a.retry} /></div>
          : !creds ? <Spinner />
          : creds.length === 0 ? <div className="p-10 text-center text-[15px] text-muted">{a.empty}</div>
          : shown.length === 0 ? <div className="p-10 text-center text-[15px] text-muted">{a.noMatch}</div>
          : (
            <table className="tbl min-w-[1000px]">
              <thead><tr>
                <th scope="col" className="w-10"><input type="checkbox" aria-label={a.selAll} className="h-4 w-4 accent-[var(--color-seal)]" checked={all}
                  onChange={() => setSel(all ? new Set() : new Set(shown.map((c) => c.id)))} /></th>
                {a.th.map((h, i) => <th key={h} scope="col" className={i === 2 || i === 6 ? "text-right" : i === 7 ? "sr-only" : ""}>{i === 1 && !prog ? `${h} · ${a.progCol}` : h}</th>)}
              </tr></thead>
              <tbody>{shown.map((c) => <CredRow key={c.id} a={a} c={c} prog={!prog ? titleOf(c.program) : ""} picked={sel.has(c.id)} onPick={() => toggle(c.id)} files={files} run={run} guard={guard} reload={load} ask={ask} />)}</tbody>
            </table>
          )}
      </div>
    </div>
  );
}
