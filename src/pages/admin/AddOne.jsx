import { useState } from "react";
import { Loader2, X } from "lucide-react";
import { useApp } from "../../store.jsx";
import { admin } from "../../core/api.js";
import { tierOf } from "../../core/id.js";
import { isValidCalendarDate } from "../../core/dates.js";
import { CATALOGUE } from "../../content/programs.js";
import { latinName, hasAzLetters } from "../../core/names.js";
import { Button, TierBadge } from "../../ui.jsx";

const bakuToday = () => new Date(Date.now() + 4 * 36e5).toISOString().slice(0, 10);

/* one person, one certificate: name, program from the season list, grade, date */
export default function AddOne({ a, progs, ensure, onDone, onClose, guard, initialProg }) {
  const { t } = useApp();
  const options = [...CATALOGUE.filter((c) => c.cert !== false), ...progs.filter((p) => !CATALOGUE.some((c) => c.id === p.id))];
  const [f, setF] = useState({ name: "", program: initialProg || options[0]?.id || "", grade: "", issued: bakuToday(), email: "", showGrade: false }); /* the grade is private unless ticked */
  const [busy, setBusy] = useState(false);
  const g = parseFloat(String(f.grade).replace(",", "."));
  const okGrade = Number.isFinite(g) && g >= 0 && g <= 100;
  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      await ensure([f.program]);
      const j = await admin("creds.import", { program: f.program, rows: [{ name: latinName(f.name), email: f.email, score: g, showGrade: f.showGrade }], issued: f.issued, source: "manual" });
      onDone(j.created[0]);
    } catch (er) { guard(er); } finally { setBusy(false); }
  };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <form onSubmit={submit} className="fadein rounded-xl border border-line bg-raised p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-[18px] font-semibold">{a.addOneTitle}</h2>
        <button type="button" onClick={onClose} aria-label={a.cancel} className="grid h-10 w-10 place-items-center rounded text-muted hover:bg-sunk hover:text-ink"><X size={18} aria-hidden /></button>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <label className="block"><span className="text-[13px] font-medium">{a.fullName}</span>
          <input className="field mt-1.5" required value={f.name} onChange={set("name")} autoFocus aria-describedby="one-latin" />
          <span id="one-latin" className="mt-1.5 block min-h-[18px] text-[12.5px] text-muted">{hasAzLetters(f.name) && a.willBe(latinName(f.name))}</span></label>
        <label className="block"><span className="text-[13px] font-medium">{a.progCol}</span>
          <select className="field mt-1.5" value={f.program} onChange={set("program")}>{options.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></label>
        <label className="block"><span className="text-[13px] font-medium">{a.grade}</span>
          <input className="field mt-1.5" required inputMode="decimal" value={f.grade} onChange={set("grade")} aria-describedby="one-tier" />
          <span id="one-tier" className="mt-1.5 flex items-center gap-2 text-[12.5px] text-muted">{okGrade && <>{a.autoTier("")}<TierBadge tier={tierOf(g)} t={t} /></>}</span></label>
        <label className="block"><span className="text-[13px] font-medium">{a.issueDate}</span>
          <input type="date" className="field mt-1.5" required value={f.issued} onChange={set("issued")} /></label>
        <label className="block md:col-span-2"><span className="text-[13px] font-medium">{a.email}</span>
          <input type="email" className="field mt-1.5" value={f.email} onChange={set("email")} /></label>
        <label className="flex cursor-pointer items-center gap-3 md:col-span-2">
          <input type="checkbox" className="h-5 w-5 shrink-0 accent-[var(--color-seal)]" checked={f.showGrade} onChange={(e) => setF({ ...f, showGrade: e.target.checked })} />
          <span className="text-[14px]">{a.showGrade}</span></label>
      </div>
      <Button className="mt-5" disabled={busy || !f.name.trim() || !okGrade || !f.program || !isValidCalendarDate(f.issued)}>{busy && <Loader2 size={15} className="spin" aria-hidden />}{a.createOne}</Button>
    </form>
  );
}
