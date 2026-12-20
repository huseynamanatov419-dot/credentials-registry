import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { admin } from "../../core/api.js";
import { Button } from "../../ui.jsx";

const BLANK = { id: "", title: "", org: "", team: "", instructor: "", start: "", end: "", sessions: "", hours: "", quiz: "", summary: "", skills: "" };
const FIELDS = [
  ["id", "text", "ETAP26"], ["title", "text", "ETAP Power System Analysis & Simulation"], ["org", "text", ""], ["team", "text", ""],
  ["instructor", "text", ""], ["quiz", "text", "40 questions · 60 minutes"], ["start", "date"], ["end", "date"],
  ["sessions", "number"], ["hours", "number"], ["summary", "area"], ["skills", "text", "Load flow, Short-circuit, Protection coordination"],
];

export default function Programs({ a, progs, reload, say, guard, ask }) {
  const [edit, setEdit] = useState(progs.length ? null : { ...BLANK });
  const [busy, setBusy] = useState(false);
  const exists = edit && progs.some((p) => p.id === edit.id);
  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await admin("program.save", { program: edit }); say(a.saved); setEdit(null); await reload(); } catch (er) { guard(er); } finally { setBusy(false); }
  };
  const del = async (id) => {
    if (!(await ask({ title: a.delProgQ(id), lead: a.delProgNote, ok: a.del, cancel: a.cancel, danger: true }))) return;
    try { await admin("program.delete", { id }); say(a.deleted); await reload(); } catch (er) { guard(er); }
  };
  return (
    <div className="mt-8">
      {!edit && <Button onClick={() => setEdit({ ...BLANK })}><Plus size={16} aria-hidden />{a.newProg}</Button>}
      {edit && (
        <form onSubmit={save} className="rounded-[10px] border border-line bg-raised p-6 lg:p-8">
          <h2 className="display text-[26px]">{exists ? a.editProg : a.newProg}</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {FIELDS.map(([k, type, ph]) => (
              <label key={k} className={`block ${k === "summary" || k === "skills" ? "md:col-span-2" : ""}`}>
                <span className="text-[13px] font-medium">{a.f[k]}</span>
                {type === "area"
                  ? <textarea rows={3} className="field mt-1.5" value={edit[k] ?? ""} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} />
                  : <input type={type} className="field mt-1.5" value={edit[k] ?? ""} placeholder={ph} required={k === "id" || k === "title"}
                      onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} {...(type === "number" ? { min: 0 } : {})} />}
              </label>
            ))}
          </div>
          <div className="mt-6 flex gap-3">
            <Button disabled={busy}>{a.saveProg}</Button>
            {progs.length > 0 && <Button type="button" variant="ghost" onClick={() => setEdit(null)}>{a.cancel}</Button>}
          </div>
        </form>
      )}
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {progs.map((p) => (
          <div key={p.id} className="rounded-[10px] border border-line bg-raised p-6">
            <div className="flex items-start justify-between gap-3">
              <span className="rounded bg-ink px-2 py-0.5 font-mono text-[12px] text-white">{p.id}</span>
              <div className="flex gap-1">
                <button className="grid h-10 w-10 place-items-center rounded text-muted hover:bg-sunk hover:text-ink" aria-label={`${a.edit} ${p.id}`} onClick={() => setEdit({ ...p, skills: (p.skills || []).join(", ") })}><Pencil size={15} aria-hidden /></button>
                <button className="grid h-10 w-10 place-items-center rounded text-muted hover:bg-bad-tint hover:text-bad" aria-label={`${a.del} ${p.id}`} onClick={() => del(p.id)}><Trash2 size={15} aria-hidden /></button>
              </div>
            </div>
            <div className="display mt-3 text-[22px] leading-tight">{p.title}</div>
            <div className="mt-2 text-[13px] text-muted">{[p.org, p.team].filter(Boolean).join(" · ")}{p.org || p.team ? " · " : ""}{p.start || "?"} → {p.end || "?"}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
