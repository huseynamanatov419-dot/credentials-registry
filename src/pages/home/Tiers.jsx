import { useApp } from "../../store.jsx";
import { PASS } from "../../core/id.js";
import { Reveal, TierBadge } from "../../ui.jsx";
import SectionHead from "./SectionHead.jsx";

/* the threshold drawn as a ruler: 0–89 Completion, 90–100 Excellence */
export default function Tiers() {
  const { t } = useApp();
  return (
    <section id="tiers" className="scroll-mt-16 border-b border-line bg-white">
      <div className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 lg:py-24">
        <SectionHead k={t.tiersKicker} title={t.tiersTitle} lead={t.tiersLead} />
        <Reveal className="mt-10">
          <div className="relative h-10 overflow-hidden rounded-md border border-line">
            <div className="absolute inset-y-0 left-0 flex items-center bg-sunk pl-3 text-[13px] font-semibold text-ink" style={{ width: `${PASS}%` }}>{t.completion}</div>
            <div className="absolute inset-y-0 right-0 flex items-center justify-center bg-accent text-[13px] font-semibold text-white" style={{ width: `${100 - PASS}%` }}>{PASS}+</div>
          </div>
          <div className="relative mt-2 h-5 font-mono text-[13px] text-muted" aria-hidden>
            {[0, 25, 50, 75, PASS, 100].map((n) => (
              <span key={n} className={`absolute ${n === 0 ? "" : n === 100 ? "-translate-x-full" : "-translate-x-1/2"} ${n === PASS ? "font-semibold text-accent-ink" : ""}`} style={{ left: `${n}%` }}>{n}</span>
            ))}
          </div>
        </Reveal>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {[["excellence", t.exDesc], ["completion", t.coDesc]].map(([tier, d], i) => (
            <Reveal key={tier} delay={i * 80} className="card relative p-6 lg:p-8">
              <div className="flex items-start justify-between gap-4">
                <TierBadge tier={tier} t={t} size="lg" />
                <span className="num font-mono text-[clamp(22px,2.4vw,28px)] font-medium text-ink">{t.scoreRange[tier]}</span>
              </div>
              <h3 className="mt-6 text-[clamp(20px,2vw,24px)] font-bold tracking-[-0.02em]">{t.certOf[tier]}</h3>
              <p className="mt-2 max-w-[460px] text-[15.5px] text-muted">{d}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
