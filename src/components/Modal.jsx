import { useEffect, useId, useRef, useState } from "react";
import { Button } from "../ui.jsx";

/* A real <dialog>: focus moves in, Esc closes, the page behind is inert.
   ask = { title, lead, input?: label, check?: label, danger?, ok, cancel }
   -> resolves with true / the typed text / { text, checked } when check is given, or null */
export function useAsk() {
  const [q, setQ] = useState(null);
  const ask = (opts) => new Promise((resolve) => setQ({ ...opts, resolve }));
  const node = q && <Ask q={q} done={(v) => { q.resolve(v); setQ(null); }} />;
  return [ask, node];
}

function Ask({ q, done }) {
  const ref = useRef(null), field = useRef(null);
  const [v, setV] = useState("");
  const [checked, setChecked] = useState(false);
  const id = useId();
  useEffect(() => { const d = ref.current; d.showModal(); (field.current || d.querySelector("[data-ok]"))?.focus(); }, []);
  const submit = (e) => { e.preventDefault(); if (q.input && !v.trim()) return; done(q.check ? { text: v.trim(), checked } : q.input ? v.trim() : true); };
  return (
    <dialog ref={ref} aria-labelledby={`${id}-t`} aria-describedby={`${id}-d`} onCancel={(e) => { e.preventDefault(); done(null); }}
      className="m-auto w-[min(92vw,460px)] rounded-xl border border-line bg-raised p-0 text-ink shadow-2xl backdrop:bg-ink/40 backdrop:backdrop-blur-[2px]">
      <form onSubmit={submit} className="p-6">
        <h2 id={`${id}-t`} className="display text-[24px] leading-tight">{q.title}</h2>
        {q.lead && <p id={`${id}-d`} className="mt-2 text-[14.5px] text-muted">{q.lead}</p>}
        {q.input && (
          <label className="mt-5 block">
            <span className="text-[13px] font-medium">{q.input}</span>
            <input ref={field} className="field mt-1.5" value={v} onChange={(e) => setV(e.target.value)} maxLength={300} required />
          </label>
        )}
        {q.check && (
          <label className="mt-4 flex cursor-pointer items-start gap-3">
            <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-seal)]" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
            <span className="text-[14px]">{q.check}</span>
          </label>
        )}
        <div className="mt-6 flex justify-end gap-2.5">
          <Button type="button" variant="ghost" onClick={() => done(null)}>{q.cancel}</Button>
          <Button data-ok variant={q.danger ? "dangerSolid" : "primary"} disabled={q.input && !v.trim()}>{q.ok}</Button>
        </div>
      </form>
    </dialog>
  );
}
