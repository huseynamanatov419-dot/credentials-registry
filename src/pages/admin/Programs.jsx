import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { admin } from "../../core/api.js";
import { Button } from "../../ui.jsx";
import { CATALOGUE, ORG } from "../../content/programs.js";

const BLANK = { id: "", title: "", org: "", team: "", instructor: "", start: "", end: "", sessions: "", hours: "", quiz: "", summary: "", skills: "" };
const FIELDS = [
  ["id", "text", "WELLOPS"], ["title", "text", "WellOps: Subsurface to Surface"], ["org", "text", ORG], ["team", "text", ""],
  ["instructor", "text", ""], ["quiz", "text", "40 questions · 60 minutes"], ["start", "date"], ["end", "date"],
  ["sessions", "number"], ["hours", "number"], ["summary", "area"], ["skills", "text", "Well control, Completions, Production"],
];

export default function Programs({ a, progs, reload, say, guard, ask }) {
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false);
  const exists = edit && progs.some((p) => p.id === edit.id);
  const missing = CATALOGUE.filter((c) => !progs.some((p) => p.id === c.id));
  /* the season's nine programs come ready: one click adds those not yet in the registry */
  const addSeason = async () => {
    setBusy(true);
    try {
      for (const c of missing) await admin("program.save", { program: { ...BLANK, id: c.id, title: c.title, org: ORG, summary: c.summary } });
      say(a.seasonDone(missing.length)); await reload();
    } catch (er) { guard(er); } finally { setBusy(false); }
  };
  /* picking a known title (or code) fills the rest of the program from the season list */
  const fill = (k, v) => {
    const c = CATALOGUE.find((x) => (k === "title" ? x.title : x.id) === v);
    setEdit((e) => (c ? { ...e, id: e.id || c.id, title: c.title, org: e.org || ORG, summary: e.summary || c.summary, [k]: v } : { ...e, [k]: v }));
  };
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
      {!edit && (
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => setEdit({ ...BLANK, org: ORG })}><Plus size={16} aria-hidden />{a.newProg}</Button>
          {missing.length > 0 && <Button variant="ghost" disabled={busy} onClick={addSeason}><Plus size={16} aria-hidden />{a.addSeason(missing.length)}</Button>}
        </div>
      )}
      {edit && (
        <form onSubmit={save} className="rounded-xl border border-line bg-raised p-6 lg:p-8">
          <h2 className="display text-[26px]">{exists ? a.editProg : a.newProg}</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {FIELDS.map(([k, type, ph]) => (
              <label key={k} className={`block ${k === "summary" || k === "skills" ? "md:col-span-2" : ""}`}>
                <span className="text-[13px] font-medium">{a.f[k]}</span>
                {type === "area"
                  ? <textarea rows={3} className="field mt-1.5" value={edit[k] ?? ""} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} />
                  : <input type={type} className="field mt-1.5" value={edit[k] ?? ""} placeholder={ph} required={k === "id" || k === "title"}
                      list={k === "title" ? "season-titles" : k === "id" ? "season-ids" : undefined}
                      onChange={(e) => (k === "title" || k === "id" ? fill(k, e.target.value) : setEdit({ ...edit, [k]: e.target.value }))} {...(type === "number" ? { min: 0 } : {})} />}
                {k === "title" && <span className="mt-1 block text-[12px] text-muted">{a.pickHint}</span>}
              </label>
            ))}
          </div>
          <datalist id="season-titles">{CATALOGUE.map((c) => <option key={c.id} value={c.title} />)}</datalist>
          <datalist id="season-ids">{CATALOGUE.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</datalist>
          <div className="mt-6 flex gap-3">
            <Button disabled={busy}>{a.saveProg}</Button>
            {progs.length > 0 && <Button type="button" variant="ghost" onClick={() => setEdit(null)}>{a.cancel}</Button>}
          </div>
        </form>
      )}
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {progs.map((p) => (
          <div key={p.id} className="rounded-xl border border-line bg-raised p-6">
            <div className="flex items-start justify-between gap-3">
              <span className="rounded bg-seal px-2 py-0.5 font-mono text-[12px] text-white">{p.id}</span>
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
