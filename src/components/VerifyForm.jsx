import { useState } from "react";
import { ArrowRight, ScanLine } from "lucide-react";
import { useApp, go } from "../store.jsx";
import { normalize, validate, lookupable } from "../core/id.js";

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
    if (!lookupable(r)) { setErr(r === "typo" ? t.errTypo : t.errFormat); setShake((s) => s + 1); return; }
    setErr(""); go(`/c/${id}`);
  };
  return (
    <div>
      <form onSubmit={submit} key={shake} className={`${shake ? "shake" : ""} flex flex-col gap-2 rounded-[28px] border border-white bg-white p-1.5 shadow-[0_18px_44px_-24px_rgba(20,20,19,.35)] sm:flex-row`}>
        <label htmlFor={fieldId} className="sr-only">Credential ID</label>
        <div className="relative flex-1">
          <ScanLine size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-faint" />
          <input id={fieldId} value={v} autoFocus={autoFocus} spellCheck={false} autoComplete="off" autoCapitalize="characters"
            onChange={(e) => { setV(e.target.value); setErr(""); }}
            placeholder={t.placeholder}
            className={`w-full rounded-full bg-transparent pl-11 pr-3 font-mono uppercase tracking-[0.06em] outline-none placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-faint ${big ? "h-14 text-[17px]" : "h-12 text-[16px]"}`} />
        </div>
        <button className={`inline-flex items-center justify-center gap-2 rounded-full bg-seal px-7 font-medium text-white transition-colors duration-300 hover:bg-seal-2 ${big ? "h-14 text-[15px]" : "h-12"}`}>
          {t.verify}<ArrowRight size={17} />
        </button>
      </form>
      <div className="mt-3 min-h-[22px] text-[13px]" aria-live="polite">
        {err ? <span className="text-bad">{err}</span> : <span className="text-muted">{t.hint}</span>}
      </div>
      {samples.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[12.5px]">
          <span className="text-muted">{t.trySample}:</span>
          {samples.map((s) => (
            <button key={s} type="button" onClick={() => { setV(s); submit(null, s); }} className="rounded-full border border-white bg-white px-3 py-1 font-mono text-[12px] text-ink shadow-[0_1px_2px_rgba(20,20,19,.08)] transition-colors hover:border-seal hover:text-seal">{s}</button>
          ))}
        </div>
      )}
    </div>
  );
}
