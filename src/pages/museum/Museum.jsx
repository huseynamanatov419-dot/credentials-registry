import { useEffect, useMemo, useState } from "react";
import { useApp } from "../../store.jsx";
import { COURSES, EXHIBITS, ORGANIZER, SEASON } from "../../content/museum.js";
import { TopNav, Footer, Reveal } from "../../ui.jsx";
import Exhibit from "./Exhibit.jsx";
import ExhibitDialog from "./ExhibitDialog.jsx";

/* the hall: every certificate design of the season, filterable, each one opening up close.
   The open exhibit lives in the address (#agentic-ai-excellence) so it can be sent as a link. */
export default function Museum() {
  const { t } = useApp();
  const m = t.museum;
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState(() => (EXHIBITS.some((e) => e.key === location.hash.slice(1)) ? location.hash.slice(1) : null));
  const list = useMemo(() => EXHIBITS.filter((e) => filter === "all" || e.tier === filter), [filter]);
  const setK = (k) => { setOpen(k); history.replaceState(null, "", k ? `#${k}` : location.pathname); };
  useEffect(() => { document.title = `${m.kicker} · ${SEASON}`; }, [m.kicker]);
  useEffect(() => {
    const f = () => { const k = location.hash.slice(1); setOpen(EXHIBITS.some((e) => e.key === k) ? k : null); };
    addEventListener("hashchange", f); return () => removeEventListener("hashchange", f);
  }, []);
  const counts = { all: EXHIBITS.length, excellence: EXHIBITS.filter((e) => e.tier === "excellence").length, completion: EXHIBITS.filter((e) => e.tier === "completion").length };

  return (
    <>
      <TopNav sections={false} />
      <main id="main">
        <section className="relative overflow-hidden bg-ink text-white">
          <div className="absolute inset-0 opacity-60" style={{ backgroundImage: "radial-gradient(rgba(255,255,255,.09) 1px, transparent 1px)", backgroundSize: "22px 22px" }} aria-hidden />
          <div className="absolute inset-x-0 bottom-0 h-px bg-white/10" aria-hidden />
          <div className="relative mx-auto max-w-[1200px] px-5 pb-14 pt-14 sm:px-8 lg:pb-20 lg:pt-20">
            <div className="text-[13px] font-semibold text-slate-300">{m.kicker} · {ORGANIZER} · {SEASON}</div>
            <h1 className="display mt-3 max-w-[820px] text-[clamp(34px,4.4vw,56px)] leading-[1.05] tracking-[-0.035em]">{m.title}</h1>
            <p className="mt-4 max-w-[620px] text-[17px] text-slate-300">{m.lead}</p>
            <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-4">
              {[[COURSES.length, m.courses], [EXHIBITS.length, m.designs], [SEASON, ""]].map(([v, l]) => (
                <div key={String(v)} className="flex items-baseline gap-2"><dd className="font-mono text-[32px] font-medium leading-none">{v}</dd><dt className="text-[14px] text-slate-300">{l}</dt></div>
              ))}
            </dl>
          </div>
        </section>

        <section className="grid-dots border-b border-line">
          <div className="mx-auto max-w-[1200px] px-5 py-10 sm:px-8 lg:py-14">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div role="group" aria-label={m.tier} className="inline-flex rounded-md border border-line-strong bg-white p-0.5">
                {["all", "excellence", "completion"].map((f) => (
                  <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}
                    className={`min-h-10 rounded px-3.5 text-[14px] font-semibold transition-colors ${filter === f ? "bg-ink text-white" : "text-muted hover:text-ink"}`}>
                    {m[f]} <span className={`ml-1 font-mono text-[12.5px] ${filter === f ? "text-slate-300" : "text-faint"}`}>{counts[f]}</span>
                  </button>
                ))}
              </div>
              <p className="text-[13.5px] text-muted">{m.note}</p>
            </div>
            <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((ex, n) => (
                <Reveal key={ex.key} delay={(n % 3) * 70}>
                  <Exhibit ex={ex} m={m} onOpen={setK} eager={n < 3} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <ExhibitDialog m={m} list={list.length ? list : EXHIBITS} k={open} setK={setK} />
    </>
  );
}
