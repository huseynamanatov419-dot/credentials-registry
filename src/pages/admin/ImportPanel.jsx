import { useMemo, useState } from "react";
import { Loader2, Upload } from "lucide-react";
import { useApp } from "../../store.jsx";
import { admin } from "../../core/api.js";
import { tierOf, PASS } from "../../core/id.js";
import { parseTable, toPeople } from "../../core/files.js";
import { Button, TierBadge } from "../../ui.jsx";

const bakuToday = () => new Date(Date.now() + 4 * 36e5).toISOString().slice(0, 10);

export default function ImportPanel({ a, prog, onDone, guard }) {
  const { t } = useApp();
  const [text, setText] = useState("");
  const [issued, setIssued] = useState(bakuToday);
  const [busy, setBusy] = useState(false);
  const people = useMemo(() => toPeople(parseTable(text)), [text]);
  const ex = people.filter((p) => p.score >= PASS).length;
  const create = async () => {
    setBusy(true);
    try { const j = await admin("creds.import", { program: prog.id, rows: people, issued }); onDone(j.created.length); }
    catch (e) { guard(e); } finally { setBusy(false); }
  };
  return (
    <section aria-labelledby="imp-t" className="fadein mt-6 rounded-[10px] border border-line bg-raised p-6 lg:p-8">
      <h3 id="imp-t" className="display text-[24px]">{a.importTitle(prog.id)}</h3>
      <p className="mt-1.5 max-w-[720px] text-[14px] text-muted">{a.importLead(PASS)}</p>
      <div className="mt-5 grid gap-6 lg:grid-cols-2">
        <div>
          <textarea aria-label={a.importTitle(prog.id)} rows={10} className="field font-mono !text-[13px]" value={text} onChange={(e) => setText(e.target.value)}
            placeholder={"Name\tE-mail\tScore\nLeyla Məmmədova\tleyla@mail.az\t96"} />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-line px-3 text-[13px] focus-within:ring-2 focus-within:ring-ink-2 hover:border-ink-2">
              <Upload size={14} aria-hidden />{a.csvFile}
              <input type="file" accept=".csv,.tsv,.txt" className="sr-only" onChange={async (e) => { const f = e.target.files[0]; if (f) setText(await f.text()); }} />
            </label>
            <label className="inline-flex items-center gap-2 text-[13px]">{a.issueDate}<input type="date" className="field !w-auto !py-1.5" value={issued} onChange={(e) => setIssued(e.target.value)} /></label>
          </div>
        </div>
        <div>
          <div className="text-[13px] font-medium text-muted" aria-live="polite">{a.preview(people.length, ex)}</div>
          <div className="thin-scroll mt-2 max-h-[260px] overflow-auto rounded-lg border border-line-soft">
            {people.length ? (
              <table className="tbl"><tbody>{people.map((p, i) => (
                <tr key={i}><td>{p.name}</td><td className="text-[12.5px] text-muted">{p.email}</td><td className="num text-right">{p.score}%</td><td><TierBadge tier={tierOf(p.score)} t={t} /></td></tr>
              ))}</tbody></table>
            ) : <div className="p-6 text-center text-[13px] text-muted">{a.nothing}</div>}
          </div>
          <Button className="mt-4" disabled={!people.length || busy} onClick={create}>{busy && <Loader2 size={15} className="spin" aria-hidden />}{a.create(people.length)}</Button>
        </div>
      </div>
    </section>
  );
}
