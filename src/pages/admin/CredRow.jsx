import { useRef, useState } from "react";
import { Ban, Check, ExternalLink, Loader2, Paperclip, Pencil, RotateCcw, Trash2, Upload, X } from "lucide-react";
import { useApp } from "../../store.jsx";
import { admin } from "../../core/api.js";
import { uploadCert } from "../../core/upload.js";
import { tierOf } from "../../core/id.js";
import { isValidCalendarDate } from "../../core/dates.js";
import { TierBadge } from "../../ui.jsx";
import { latinName } from "../../core/names.js";

const Icon = ({ label, tone = "", ...p }) => (
  <button type="button" aria-label={label} title={label} {...p}
    className={`inline-grid h-10 w-10 place-items-center rounded text-muted transition-colors ${tone || "hover:bg-sunk hover:text-ink"}`} />
);

/* ISO time -> 21.12.2026 · 12:18 (Baku) */
const stamp = (iso) => {
  if (!iso) return "—";
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Baku", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
    return `${p.day}.${p.month}.${p.year} · ${p.hour}:${p.minute}`;
  } catch { return iso; }
};

export default function CredRow({ a, c, prog, picked, onPick, files, run, guard, reload, ask }) {
  const { t } = useApp();
  const [ed, setEd] = useState(null);
  const [up, setUp] = useState(false);
  const inp = useRef(null);
  const attach = async (f) => {
    if (!f) return;
    setUp(true);
    try {
      const ext = (f.name.split(".").pop() || "pdf").toLowerCase().replace("jpeg", "jpg");
      const b = await uploadCert(c.program, c.id, f, ext);
      await admin("cred.update", { id: c.id, patch: { file: b.url } }); await reload();
    } catch (e) { guard(e); } finally { setUp(false); if (inp.current) inp.current.value = ""; }
  };
  const revoke = async () => {
    const r = await ask({ title: a.revokeTitle, lead: a.revokeLead, input: a.reason, check: a.reasonPublic, ok: a.revoke, cancel: a.cancel, danger: true });
    if (r?.text) run("cred.revoke", { id: c.id, reason: r.text, reasonPublic: r.checked }, a.saved);
  };
  const del = async () => {
    if (await ask({ title: a.delTitle(c.id), lead: a.delLead, ok: a.del, cancel: a.cancel, danger: true })) run("cred.delete", { id: c.id }, a.deleted);
  };

  if (ed) return (
    <tr className="bg-gold-soft/30">
      <td />
      <td className="font-mono text-[12.5px]">{c.id}</td>
      <td><input aria-label={a.th[1]} className="field !py-1.5" value={ed.name} onChange={(e) => setEd({ ...ed, name: e.target.value })} />
        {/* provenance: admin-only facts about where this record came from */}
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-2 gap-y-0.5 text-[11.5px] text-muted">
          <dt>{a.prov.source}</dt><dd className="m-0 text-ink">{a.prov.sources[c.source] || a.prov.unknown}</dd>
          <dt>{a.prov.created}</dt><dd className="m-0">{stamp(c.createdAt || (c.at && new Date(c.at).toISOString()))}</dd>
          <dt>{a.prov.updated}</dt><dd className="m-0">{stamp(c.updatedAt)}</dd>
          <dt>{a.prov.file}</dt><dd className="m-0">{c.file ? stamp(c.fileAttachedAt) : a.prov.noFile}</dd>
        </dl></td>
      <td><input aria-label={a.th[2]} className="field !w-24 !py-1.5 text-right" type="number" min="0" max="100" step="0.1" value={ed.score} onChange={(e) => setEd({ ...ed, score: e.target.value })} />
        <label className="mt-1.5 flex cursor-pointer items-center justify-end gap-1.5 text-[12px] text-muted"><input type="checkbox" className="h-4 w-4 accent-[var(--color-seal)]" checked={ed.showGrade} onChange={(e) => setEd({ ...ed, showGrade: e.target.checked })} />{a.showGrade}</label>
        {c.file && <label className="mt-1 flex cursor-pointer items-center justify-end gap-1.5 text-[12px] text-muted"><input type="checkbox" className="h-4 w-4 accent-[var(--color-seal)]" checked={ed.showFile} onChange={(e) => setEd({ ...ed, showFile: e.target.checked })} />{a.showFile}</label>}
        {c.file && !ed.showFile && <p className="mt-1 max-w-[260px] text-right text-[11.5px] leading-snug text-gold">{a.showFileNote}</p>}</td>
      <td><TierBadge tier={tierOf(ed.score)} t={t} /></td>
      <td><input aria-label={a.th[4]} className="field !py-1.5" type="date" value={ed.issued} onChange={(e) => setEd({ ...ed, issued: e.target.value })} /></td>
      <td colSpan={2}><input aria-label="E-mail" type="email" className="field !py-1.5" placeholder="e-mail" value={ed.email} onChange={(e) => setEd({ ...ed, email: e.target.value })} /></td>
      <td className="whitespace-nowrap text-right">
        <Icon label={a.save} tone="text-ok hover:bg-ok-tint" disabled={!isValidCalendarDate(ed.issued)} onClick={async () => { await run("cred.update", { id: c.id, patch: { ...ed, name: latinName(ed.name) } }, a.saved); setEd(null); }}><Check size={16} aria-hidden /></Icon>
        <Icon label={a.cancel} onClick={() => setEd(null)}><X size={16} aria-hidden /></Icon>
      </td>
    </tr>
  );
  return (
    <tr className={`${c.revoked ? "opacity-70" : ""} ${picked ? "bg-seal/5" : ""}`}>
      <td><input type="checkbox" aria-label={`${a.selOne}: ${c.name}`} className="h-4 w-4 accent-[var(--color-seal)]" checked={!!picked} onChange={onPick} /></td>
      <td className="whitespace-nowrap font-mono text-[12.5px]">{c.id}{c.revoked && <span className="ml-2 rounded bg-bad-tint px-1.5 py-0.5 font-sans text-[12px] text-bad">{a.revokedTag}</span>}</td>
      <td><div className="font-medium">{c.name}</div>{prog && <div className="text-[12.5px] text-seal">{prog}</div>}{c.email && <div className="text-[12.5px] text-muted">{c.email}</div>}</td>
      <td className="num text-right font-medium">{c.score}%{c.showGrade === false && <div className="font-sans text-[11.5px] font-normal text-muted">{a.gradeHidden}</div>}</td>
      <td><TierBadge tier={c.tier} t={t} /></td>
      <td className="whitespace-nowrap text-[13px] text-muted">{c.issued}</td>
      <td className="whitespace-nowrap">
        {c.file ? <a href={c.fileLink || "#"} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-1 text-[13px] text-ok hover:underline"><Paperclip size={13} aria-hidden />{a.file}{c.showFile === false && <span className="ml-1 text-muted">({a.fileHidden})</span>}</a>
          : files ? <>
              <input ref={inp} type="file" accept="application/pdf,image/png,image/jpeg" className="hidden" onChange={(e) => attach(e.target.files[0])} />
              <button type="button" onClick={() => inp.current.click()} className="inline-flex min-h-10 items-center gap-1 text-[13px] text-muted hover:text-seal">{up ? <Loader2 size={13} className="spin" aria-hidden /> : <Upload size={13} aria-hidden />}{a.attach}</button>
            </>
          : <span className="text-[13px] text-muted">—</span>}
      </td>
      <td className="num text-right text-[13px]">{c.views || 0}</td>
      <td className="whitespace-nowrap text-right">
        <a className="inline-grid h-10 w-10 place-items-center rounded text-muted hover:bg-sunk hover:text-ink" aria-label={a.open} title={a.open} href={`/c/${c.id}`} target="_blank" rel="noreferrer"><ExternalLink size={15} aria-hidden /></a>
        <Icon label={a.edit} onClick={() => setEd({ name: c.name, score: c.score, issued: c.issued, email: c.email || "", showGrade: c.showGrade !== false, showFile: c.showFile !== false })}><Pencil size={15} aria-hidden /></Icon>
        {c.revoked ? <Icon label={a.restore} tone="hover:bg-ok-tint hover:text-ok" onClick={() => run("cred.restore", { id: c.id }, a.saved)}><RotateCcw size={15} aria-hidden /></Icon>
          : <Icon label={a.revoke} tone="hover:bg-bad-tint hover:text-bad" onClick={revoke}><Ban size={15} aria-hidden /></Icon>}
        <Icon label={a.del} tone="hover:bg-bad-tint hover:text-bad" onClick={del}><Trash2 size={15} aria-hidden /></Icon>
      </td>
    </tr>
  );
}
