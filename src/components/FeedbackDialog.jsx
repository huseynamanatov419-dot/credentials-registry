import { useEffect, useId, useRef, useState } from "react";
import { CheckCircle2, Loader2, X } from "lucide-react";
import { useApp } from "../store.jsx";

/* "Feedback & Contact": a short form in a centred native <dialog>. Sends to /api/feedback; the admin reads
   it under Messages. A hidden "website" field catches simple bots. */
export default function FeedbackDialog({ open, onClose }) {
  const { t } = useApp();
  const f = t.fb;
  const ref = useRef(null);
  const pane = useRef(null);
  /* a very small tilt toward the pointer, as if the glass hung in the air */
  const tilt = (e) => {
    if (e.pointerType !== "mouse" || !pane.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = pane.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    pane.current.style.transform = `perspective(1200px) rotateX(${(-y * 3).toFixed(2)}deg) rotateY(${(x * 3.5).toFixed(2)}deg)`;
    pane.current.style.setProperty("--sx", `${((x + 0.5) * 100).toFixed(1)}%`); pane.current.style.setProperty("--sy", `${((y + 0.5) * 100).toFixed(1)}%`);
  };
  const untilt = () => { if (pane.current) pane.current.style.transform = ""; };
  const uid = useId();
  const blank = { name: "", contact: "", category: "training", message: "", website: "" };
  const [v, setV] = useState(blank);
  const [state, setState] = useState(""); // "" | sending | done
  const [err, setErr] = useState("");

  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (open && !d.open) { d.showModal(); setErr(""); }
    if (!open && d.open) d.close();
  }, [open]);

  const set = (k) => (e) => { setV({ ...v, [k]: e.target.value }); if (err) setErr(""); };
  const send = async (e) => {
    e.preventDefault(); setErr("");
    if (!v.contact.trim() || v.message.trim().length < 5) return setErr(f.errFields);
    setState("sending");
    try {
      const r = await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(v) });
      if (r.ok) { setState("done"); setV(blank); return; }
      setErr(r.status === 429 ? f.errBusy : r.status === 400 ? f.errFields : f.errServer);
    } catch { setErr(f.errServer); }
    setState("");
  };
  const close = () => { onClose(); setTimeout(() => setState(""), 300); };

  return (
    <dialog ref={ref} aria-labelledby={`${uid}-t`} onCancel={(e) => { e.preventDefault(); close(); }} onClick={(e) => e.target === ref.current && close()}
      className="fbdialog glass m-auto w-[min(560px,94vw)] overflow-visible rounded-[22px] p-0 text-ink">
      <div ref={pane} className="glass-pane relative rounded-[22px] p-6 sm:p-8" onPointerMove={tilt} onPointerLeave={untilt}>
        <span className="glass-sheen pointer-events-none absolute inset-0 rounded-[22px]" aria-hidden />
        <div className="flex items-start justify-between gap-4">
          <h2 id={`${uid}-t`} className="display text-[28px] leading-tight">{f.title}</h2>
          <button type="button" onClick={close} aria-label={f.close} className="-mr-2 -mt-1 grid h-10 w-10 place-items-center rounded-full text-muted hover:bg-sunk hover:text-ink"><X size={18} aria-hidden /></button>
        </div>
        {state === "done" ? (
          <div role="status" className="fadein py-6 text-center">
            <CheckCircle2 size={40} className="mx-auto text-ok" aria-hidden />
            <p className="mt-4 text-[17px] font-semibold">{f.done}</p>
            <p className="mt-2 text-[14px] text-muted">{f.doneLead}</p>
            <div className="mt-6 flex justify-center gap-3">
              <button type="button" onClick={() => setState("")} className="rounded-md border border-line px-4 py-2 text-[14px] font-medium hover:border-ink">{f.again}</button>
              <button type="button" onClick={close} className="rounded-md bg-seal px-4 py-2 text-[14px] font-medium text-white">{f.close}</button>
            </div>
          </div>
        ) : (
          <form onSubmit={send} noValidate className="mt-2">
            <p className="text-[14px] text-muted">{f.lead}</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="block"><span className="text-[13px] font-medium">{f.name} <span className="font-normal text-faint">({f.optional})</span></span>
                <input className="field mt-1.5" value={v.name} onChange={set("name")} autoComplete="name" maxLength={120} /></label>
              <label className="block"><span className="text-[13px] font-medium">{f.contact}</span>
                <input className="field mt-1.5" value={v.contact} onChange={set("contact")} autoComplete="email" maxLength={200} required aria-invalid={!!err && !v.contact.trim()} /></label>
            </div>
            <fieldset className="mt-4">
              <legend className="text-[13px] font-medium">{f.category}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {Object.entries(f.cats).map(([k, l]) => (
                  <label key={k} className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-[13.5px] transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-seal ${v.category === k ? "border-seal bg-seal text-white" : "border-line text-muted hover:border-ink hover:text-ink"}`}>
                    <input type="radio" name={`${uid}-cat`} value={k} checked={v.category === k} onChange={set("category")} className="sr-only" />{l}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="mt-4 block"><span className="text-[13px] font-medium">{f.message}</span>
              <textarea className="field mt-1.5 min-h-[130px] resize-y" value={v.message} onChange={set("message")} maxLength={4000} required aria-invalid={!!err && v.message.trim().length < 5} /></label>
            <label className="sr-only" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={v.website} onChange={set("website")} /></label>
            {err && <p role="alert" className="mt-3 text-[13.5px] text-bad">{err}</p>}
            <button type="submit" disabled={state === "sending"} className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-seal px-5 text-[15px] font-medium text-white transition-colors hover:bg-seal-2 disabled:opacity-60">
              {state === "sending" && <Loader2 size={16} className="spin" aria-hidden />}{state === "sending" ? f.sending : f.send}
            </button>
          </form>
        )}
      </div>
    </dialog>
  );
}
