import { useState } from "react";
import { ArrowRight, ScanLine } from "lucide-react";
import { useApp, go } from "../store.jsx";
import { normalize, validate } from "../core/id.js";

/* the one input of the site: checks format and the check character before asking the server */
export default function VerifyForm({ initial = "", big = true, autoFocus = false, samples = [], fieldId = "cid" }) {
  const { t } = useApp();
  const [v, setV] = useState(initial);
  const [err, setErr] = useState("");
  const [shake, setShake] = useState(0);
  const submit = (e, raw = v) => {
    e?.preventDefault();
    const id = normalize(raw);
    const r = validate(id);
    if (r !== "ok") { setErr(r === "typo" ? t.errTypo : t.errFormat); setShake((s) => s + 1); return; }
    setErr(""); go(`/c/${id}`);
  };
  return (
    <div>
      <form onSubmit={submit} key={shake} className={`${shake ? "shake" : ""} flex flex-col gap-2 rounded-xl border border-line bg-raised p-2 shadow-[0_24px_60px_-30px_rgba(16,50,74,.45)] sm:flex-row`}>
        <label htmlFor={fieldId} className="sr-only">Credential ID</label>
        <div className="relative flex-1">
          <ScanLine size={18} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-faint" />
          <input id={fieldId} value={v} autoFocus={autoFocus} spellCheck={false} autoComplete="off" autoCapitalize="characters"
            onChange={(e) => { setV(e.target.value); setErr(""); }}
            aria-invalid={!!err} aria-describedby={`${fieldId}-msg`} maxLength={40}
            placeholder={t.placeholder}
            className={`w-full rounded-lg bg-transparent pl-11 pr-3 font-mono uppercase tracking-[0.06em] outline-none placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-faint ${big ? "h-14 text-[17px]" : "h-12 text-[16px]"}`} />
        </div>
        <button className={`inline-flex items-center justify-center gap-2 rounded-lg bg-seal px-6 font-medium text-white transition-colors duration-300 hover:bg-seal-2 ${big ? "h-14 text-[15px]" : "h-12"}`}>
          {t.verify}<ArrowRight size={17} aria-hidden />
        </button>
      </form>
      <div id={`${fieldId}-msg`} className="mt-3 min-h-[22px] text-[13.5px]" aria-live="polite">
        {err ? <span className="text-bad">{err}</span> : <span className="text-muted">{t.hint}</span>}
      </div>
      {samples.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[12.5px]">
          <span className="text-[13px] text-muted">{t.trySample}:</span>
          {samples.map((s) => (
            <button key={s} type="button" onClick={() => { setV(s); submit(null, s); }} className="min-h-9 rounded-full border border-dashed border-line bg-surface px-3 font-mono text-[12.5px] text-seal transition-colors hover:border-seal-2">{s}</button>
          ))}
        </div>
      )}
    </div>
  );
}
