import { useEffect, useRef } from "react";
import { ArrowLeft, ArrowRight, ShieldCheck, X } from "lucide-react";
import { go } from "../../store.jsx";
import { useTilt } from "../../hooks/useTilt.js";
import { EXHIBITS, ORGANIZER, imgUrl } from "../../content/museum.js";

/* the exhibit up close: the certificate large, its facts beside it, ← → to walk the hall, Esc to leave */
export default function ExhibitDialog({ m, list, k, setK }) {
  const ref = useRef(null);
  const tilt = useTilt(5);
  const i = list.findIndex((e) => e.key === k);
  const ex = list[i] || EXHIBITS.find((e) => e.key === k);
  const step = (d) => setK(list[(i + d + list.length) % list.length].key);
  useEffect(() => {
    const d = ref.current;
    if (k && d && !d.open) d.showModal();
    if (!k && d?.open) d.close();
  }, [k]);
  useEffect(() => {
    const f = (e) => { if (!k) return; if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); };
    addEventListener("keydown", f); return () => removeEventListener("keydown", f);
  });
  if (!ex) return <dialog ref={ref} />;
  const c = ex.course;
  const other = Object.keys(c.tiers).find((t) => t !== ex.tier);
  const facts = [
    [m.course, c.title],
    [m.tier, ex.tier === "excellence" ? m.excellence : m.completion],
    [m.organizer, ORGANIZER],
    c.partners.length ? [m.partners, c.partners.join(" · ")] : null,
    c.period ? [m.period, c.period] : null,
  ].filter(Boolean);
  return (
    <dialog ref={ref} onCancel={(e) => { e.preventDefault(); setK(null); }} onClick={(e) => { if (e.target === ref.current) setK(null); }}
      aria-labelledby="ex-title" className="m-auto max-h-[94vh] w-[min(1180px,96vw)] overflow-auto rounded-[12px] border border-line bg-white p-0 text-ink shadow-2xl backdrop:bg-ink/60 backdrop:backdrop-blur-sm">
      <div className="grid gap-0 lg:grid-cols-[1.55fr_1fr]">
        <div className="grid-dots flex items-center justify-center bg-sunk p-5 sm:p-8">
          <div {...tilt} className="tilt lift relative w-full overflow-hidden rounded-[6px] border border-line bg-white">
            <img key={ex.img} src={imgUrl(ex.img)} alt={`${c.title} · ${ex.tier === "excellence" ? m.excellence : m.completion}`} width="1400" height="990" className="fadein block aspect-[1.414/1] w-full" />
            <span className="glare" aria-hidden />
          </div>
        </div>
        <div className="flex min-w-0 flex-col p-6 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <span className={`rounded-full border px-2.5 py-0.5 text-[13px] font-semibold ${ex.tier === "excellence" ? "border-accent/35 bg-accent-tint text-accent-ink" : "border-line-strong bg-sunk text-ink"}`}>
              {ex.tier === "excellence" ? m.excellence : m.completion}
            </span>
            <button type="button" onClick={() => setK(null)} aria-label={m.close} className="grid h-10 w-10 place-items-center rounded-md text-muted hover:bg-sunk hover:text-ink"><X size={18} aria-hidden /></button>
          </div>
          <h2 id="ex-title" className="mt-3 text-[clamp(22px,2.2vw,28px)] font-bold leading-tight tracking-[-0.025em]">{c.title}</h2>
          <p className="mt-1 text-[14px] text-muted">{m.fields[c.field]}</p>

          {other && (
            <div className="mt-5">
              <div className="text-[13px] font-semibold text-muted">{m.both}</div>
              <div role="group" className="mt-2 inline-flex rounded-md border border-line-strong p-0.5">
                {["excellence", "completion"].filter((t) => c.tiers[t]).map((t) => (
                  <button key={t} type="button" aria-pressed={ex.tier === t} onClick={() => setK(`${c.id}-${t}`)}
                    className={`min-h-9 rounded px-3 text-[14px] font-semibold transition-colors ${ex.tier === t ? "bg-ink text-white" : "text-muted hover:text-ink"}`}>
                    {t === "excellence" ? m.excellence : m.completion}
                  </button>
                ))}
              </div>
            </div>
          )}

          <dl className="mt-6 divide-y divide-line border-y border-line text-[14.5px]">
            {facts.map(([a, b]) => (
              <div key={a} className="grid grid-cols-[7.5rem_1fr] gap-3 py-2.5"><dt className="text-muted">{a}</dt><dd className="min-w-0">{b}</dd></div>
            ))}
          </dl>

          <div className="mt-5">
            <div className="text-[13px] font-semibold text-muted">{m.signed}</div>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {c.signatories.map((s) => (
                <li key={s.name} className="rounded-md border border-line px-3 py-2">
                  <div className="text-[14.5px] font-semibold">{s.name}</div>
                  <div className="text-[13px] text-muted">{s.role}</div>
                </li>
              ))}
            </ul>
          </div>

          <figure className="mt-5">
            <figcaption className="text-[13px] font-semibold text-muted">{m.text}</figcaption>
            <blockquote lang="en" className="mt-2 border-l-2 border-accent pl-3 text-[14.5px] text-ink">{ex.line}</blockquote>
          </figure>

          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-6">
            <button type="button" onClick={() => { setK(null); go("/"); setTimeout(() => document.getElementById("cid")?.focus(), 300); }}
              className="inline-flex min-h-11 items-center gap-2 text-[14px] font-semibold text-ink link-u"><ShieldCheck size={16} aria-hidden />{m.verifyCta}</button>
            <div className="flex gap-1.5">
              <button type="button" onClick={() => step(-1)} aria-label={m.prev} className="grid h-11 w-11 place-items-center rounded-md border border-line-strong hover:border-faint"><ArrowLeft size={17} aria-hidden /></button>
              <button type="button" onClick={() => step(1)} aria-label={m.next} className="grid h-11 w-11 place-items-center rounded-md border border-line-strong hover:border-faint"><ArrowRight size={17} aria-hidden /></button>
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
}
