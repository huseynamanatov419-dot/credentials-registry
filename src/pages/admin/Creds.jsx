import { useMemo, useState } from "react";
import { FileDown, FileStack, Loader2, Plus, QrCode, Search } from "lucide-react";
import { useCredentials } from "../../hooks/useCredentials.js";
import { toCsv, save, canvaCsv, qrZip } from "../../core/files.js";
import { verifyUrl } from "../../core/brand.js";
import { Button } from "../../ui.jsx";
import { Spinner, ErrorBlock } from "../../components/StateBlock.jsx";
import CredRow from "./CredRow.jsx";
import ImportPanel from "./ImportPanel.jsx";
import AttachPdf from "./AttachPdf.jsx";

export default function Creds({ a, progs, prog, setProg, files, say, guard, ask }) {
  const P = progs.find((p) => p.id === prog);
  const { creds, error, load, act } = useCredentials(prog, guard);
  const [q, setQ] = useState("");
  const [panel, setPanel] = useState("");
  const [busy, setBusy] = useState(false);
  const live = useMemo(() => (creds || []).filter((c) => !c.revoked), [creds]);
  const shown = useMemo(() => {
    const k = q.trim().toLowerCase();
    return (creds || []).filter((c) => !k || `${c.name} ${c.id} ${c.email}`.toLowerCase().includes(k));
  }, [creds, q]);
  const stats = [live.length, live.filter((c) => c.tier === "excellence").length, live.filter((c) => c.tier === "completion").length, live.filter((c) => c.file).length, (creds || []).reduce((s, c) => s + (c.views || 0), 0)];
  const run = async (action, data, msg) => { try { await act(action, data); say(msg); } catch (e) { guard(e); } };
  const exportAll = () => save(`${prog}-registry.csv`, toCsv([["CredentialID", "Name", "Email", "Score", "Type", "Issued", "Revoked", "Reason", "File", "Verifications", "VerifyURL"],
    ...creds.map((c) => [c.id, c.name, c.email, c.score, c.tier, c.issued, c.revoked ? "yes" : "", c.reason || "", c.file || "", c.views || 0, verifyUrl(c.id)])]));

  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-end gap-4">
        <label className="block">
          <span className="text-[13px] font-medium text-muted">{a.program}</span>
          <select className="field mt-1.5 min-w-[min(280px,100%)]" value={prog} onChange={(e) => setProg(e.target.value)}>
            {progs.map((p) => <option key={p.id} value={p.id}>{p.id} · {p.title}</option>)}
          </select>
        </label>
        <div className="ml-auto flex flex-wrap gap-2">
          <Button size="sm" aria-expanded={panel === "import"} onClick={() => setPanel(panel === "import" ? "" : "import")}><Plus size={15} aria-hidden />{a.addPeople}</Button>
          <Button size="sm" variant="ghost" disabled={!live.length} onClick={() => save(`${prog}-canva.csv`, canvaCsv(live, P))}><FileDown size={15} aria-hidden />{a.canva}</Button>
          <Button size="sm" variant="ghost" disabled={!live.length || busy} onClick={async () => { setBusy(true); try { save(`${prog}-qr-codes.zip`, await qrZip(live)); } finally { setBusy(false); } }}>
            {busy ? <Loader2 size={15} className="spin" aria-hidden /> : <QrCode size={15} aria-hidden />}{a.qr}</Button>
          <Button size="sm" variant="ghost" aria-expanded={panel === "pdf"} disabled={!live.length || !files} onClick={() => setPanel(panel === "pdf" ? "" : "pdf")}><FileStack size={15} aria-hidden />{a.attachPdf}</Button>
          <Button size="sm" variant="ghost" disabled={!creds?.length} onClick={exportAll}><FileDown size={15} aria-hidden />{a.registry}</Button>
        </div>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-[10px] border border-line bg-line sm:grid-cols-5">
        {a.stats.map((k, i) => (
          <div key={k} className="bg-raised px-5 py-4"><dd className="display num text-[30px] leading-none">{creds ? stats[i] : "—"}</dd><dt className="mt-1.5 text-[13px] text-muted">{k}</dt></div>
        ))}
      </dl>

      {panel === "import" && P && <ImportPanel a={a} prog={P} onDone={(n) => { say(a.created(n)); setPanel(""); load(); }} guard={guard} />}
      {panel === "pdf" && P && <AttachPdf a={a} prog={P} creds={live} onDone={(n) => { say(a.attached(n)); setPanel(""); load(); }} guard={guard} />}

      <div className="mt-6 flex items-center gap-3">
        <div className="relative max-w-[380px] flex-1">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <input type="search" aria-label={a.search} className="field !pl-10" placeholder={a.search} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <span className="text-[13px] text-muted" aria-live="polite">{creds ? a.shown(shown.length) : ""}</span>
      </div>

      <div className="thin-scroll mt-4 overflow-x-auto rounded-[10px] border border-line bg-raised">
        {error && !creds ? <div className="p-5"><ErrorBlock text={`${a.loadErr} ${error}`} retry={load} retryLabel={a.retry} /></div>
          : !creds ? <Spinner />
          : creds.length === 0 ? <div className="p-10 text-center text-[15px] text-muted">{a.empty}</div>
          : shown.length === 0 ? <div className="p-10 text-center text-[15px] text-muted">{a.noMatch}</div>
          : (
            <table className="tbl min-w-[900px]">
              <thead><tr>{a.th.map((h, i) => <th key={h} scope="col" className={i === 2 || i === 6 ? "text-right" : i === 7 ? "sr-only" : ""}>{h}</th>)}</tr></thead>
              <tbody>{shown.map((c) => <CredRow key={c.id} a={a} c={c} files={files} run={run} guard={guard} reload={load} ask={ask} />)}</tbody>
            </table>
          )}
      </div>
    </div>
  );
}
