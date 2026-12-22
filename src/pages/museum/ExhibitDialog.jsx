import { guard } from "../../core/specimen.js";
import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, ShieldCheck, X } from "lucide-react";
import { go } from "../../store.jsx";
import { EXHIBITS, ORGANIZER, SEASON, imgUrl } from "../../content/museum.js";

/* The exhibit up close, in the middle of the screen: the certificate large on the left, everything we know
   about it on the right. ← → walk the hall, Esc or a click outside closes. A native <dialog>, so focus
   stays inside and the page behind can't be scrolled or tabbed to. */
export default function ExhibitDialog({ m, open, idx, onClose, onStep, onPick }) {
  const ref = useRef(null);
  const ex = EXHIBITS[idx];
  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => { document.documentElement.style.overflow = ""; };
  }, [open]);

  const c = ex.course;
  const tierName = !ex.tier ? m.soon : ex.tier === "excellence" ? m.excellence : m.completion;
  const earn = !ex.tier ? m.earnNone : /1st place/.test(ex.line) ? m.earnTop : ex.tier === "excellence" ? m.earnExc : m.earnDone;
  const tiers = ["excellence", "completion"].filter((t) => c.tiers[t]);
  const facts = [
    [m.code, <span key="c" className="font-mono text-[13px] tracking-wide text-[#e3c77f]">{c.program}</span>],
    [m.organizer, ORGANIZER],
    [m.season, SEASON],
    c.period ? [m.period, c.period] : null,
    c.partners.length ? [m.partners, c.partners.join(" · ")] : null,
    [m.earn, earn],
  ].filter(Boolean);

  return (
    <dialog ref={ref} aria-labelledby="ex-title" onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
      className="exdialog m-auto max-h-[92vh] w-[min(1160px,94vw)] overflow-auto rounded-[10px] p-0 text-[#efe7d6]">
      <div className="grid lg:grid-cols-[1.5fr_1fr]">
        {/* the certificate, lit */}
        <div className="relative flex items-center justify-center overflow-hidden p-5 sm:p-8" style={{ background: "radial-gradient(70% 70% at 50% 40%, rgba(255,214,150,.12), transparent 70%), #0b0f0d" }}>
          <div className="gframe w-full">
            <div className="mat">
              <div className="relative" style={{ aspectRatio: "640 / 452" }}>
                {ex.img ? (
                  <img {...guard} key={ex.img} src={imgUrl(ex.img)} width="1400" height="990" alt={`${c.title} · ${tierName}`} className="specimen ex-in absolute inset-0 h-full w-full bg-white object-cover" />
                ) : (
                  <div className="ex-in absolute inset-0 grid place-items-center bg-[#f7f2e6] p-[8%] text-center">
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#8c6d32]">{m.soon}</p>
                      <p className="display mt-3 text-[clamp(20px,2.6vw,32px)] leading-tight text-[#2a2418]">{c.title}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* what we know about it */}
        <div className="flex min-w-0 flex-col border-t border-[#b8964e]/25 bg-[#111512] p-6 sm:p-7 lg:border-l lg:border-t-0">
          <div className="flex items-start justify-between gap-4">
            <span className={`rounded-full border px-3 py-1 text-[12.5px] font-semibold ${ex.tier === "excellence" ? "border-[#e3c77f]/60 bg-[#b8964e]/15 text-[#f0d996]" : "border-white/15 bg-white/5 text-[#d9d2c2]"}`}>{tierName}</span>
            <button type="button" onClick={onClose} aria-label={m.close} className="grid h-10 w-10 place-items-center rounded-full text-[#b9b2a2] outline-none transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-[#e3c77f]"><X size={18} aria-hidden /></button>
          </div>
          <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.2em] text-[#c9ad6e]">{m.exhibit} {String(idx + 1).padStart(2, "0")} / {String(EXHIBITS.length).padStart(2, "0")} · {m.fields[c.field]}</p>
          <h2 id="ex-title" className="display mt-2 text-[clamp(24px,2.4vw,32px)] leading-tight text-[#f6eedc]">{c.title}</h2>

          {tiers.length > 1 && (
            <div className="mt-5">
              <p className="text-[12.5px] text-[#8f897b]">{m.both}</p>
              <div role="group" className="mt-2 inline-flex rounded-full border border-white/15 p-0.5">
                {tiers.map((t) => {
                  const k = EXHIBITS.findIndex((e) => e.key === `${c.id}-${t}`);
                  return (
                    <button key={t} type="button" aria-pressed={ex.tier === t} onClick={() => onPick(k)}
                      className={`min-h-9 rounded-full px-4 text-[13.5px] font-medium transition-colors ${ex.tier === t ? "bg-[#b8964e] text-[#17120a]" : "text-[#b9b2a2] hover:text-white"}`}>
                      {t === "excellence" ? m.excellence : m.completion}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2.5 text-[14px]">
            {facts.flatMap(([k, v]) => [<dt key={`t${k}`} className="text-[#8f897b]">{k}</dt>, <dd key={`d${k}`} className="text-[#e6dece]">{v}</dd>])}
          </dl>

          {c.signatories.length > 0 && (
            <div className="mt-6">
              <p className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-[#8c7a52]">{m.signed}</p>
              <ul className="mt-2 space-y-1.5 text-[14px]">
                {c.signatories.map((s) => <li key={s.name}><span className="text-[#f0e8d6]">{s.name}</span> <span className="text-[#8f897b]">· {s.role}</span></li>)}
              </ul>
            </div>
          )}

          {ex.line && (
            <figure className="mt-6 border-l-2 border-[#b8964e]/60 pl-4">
              <figcaption className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-[#8c7a52]">{m.text}</figcaption>
              <blockquote className="mt-2 text-[14px] italic leading-relaxed text-[#cfc7b6]">{ex.line}</blockquote>
            </figure>
          )}

          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-7">
            <a href="/verify" onClick={(e) => { e.preventDefault(); onClose(); go("/verify"); setTimeout(() => document.getElementById("cid")?.focus(), 300); }}
              className="inline-flex items-center gap-2 text-[13.5px] text-[#d9c189] hover:text-[#f0d996]"><ShieldCheck size={16} aria-hidden />{m.verifyCta}</a>
            <div className="flex gap-2">
              <button type="button" onClick={() => onStep(-1)} aria-label={m.prev} className="grid h-10 w-10 place-items-center rounded-full border border-[#b8964e]/50 text-[#e3c77f] hover:bg-[#b8964e]/10"><ChevronLeft size={18} aria-hidden /></button>
              <button type="button" onClick={() => onStep(1)} aria-label={m.next} className="grid h-10 w-10 place-items-center rounded-full border border-[#b8964e]/50 text-[#e3c77f] hover:bg-[#b8964e]/10"><ChevronRight size={18} aria-hidden /></button>
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
}
