import { useApp } from "../../store.jsx";
import { Reveal, TierBadge } from "../../ui.jsx";
import SectionHead from "./SectionHead.jsx";

export default function Tiers() {
  const { t } = useApp();
  return (
    <section id="tiers" className="scroll-mt-16 border-b border-line bg-surface">
      <div className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-28">
        <SectionHead k={t.tiersKicker} title={t.tiersTitle} lead={t.tiersLead} />
        {/* the threshold line */}
        <Reveal className="mt-14">
          <div className="relative h-14 overflow-hidden rounded-lg border border-line">
            <div className="absolute inset-y-0 left-0 flex w-[90%] items-center bg-steel-soft pl-4 font-mono text-[12px] text-steel">{t.completion} · {t.scoreRange.completion}</div>
            <div className="absolute inset-y-0 right-0 flex w-[10%] items-center justify-center bg-gold-soft font-mono text-[12px] text-[#7a5612]">90+</div>
            <div className="absolute inset-y-0 left-[90%] w-[3px] -translate-x-1/2 bg-gold" />
          </div>
          <div className="relative mt-2 h-5 font-mono text-[11px] text-muted">
            {[0, 25, 50, 75, 90, 100].map((n) => (
              <span key={n} className={`absolute -translate-x-1/2 ${n === 90 ? "font-semibold text-gold" : ""} ${n === 100 ? "-translate-x-full" : ""} ${n === 0 ? "translate-x-0" : ""}`} style={{ left: `${n}%` }}>{n}%</span>
            ))}
          </div>
        </Reveal>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {[["excellence", t.exDesc], ["completion", t.coDesc]].map(([tier, d], i) => (
            <Reveal key={tier} delay={i * 120} className={`relative overflow-hidden rounded-xl border p-7 lg:p-9 ${tier === "excellence" ? "border-gold/40 bg-[linear-gradient(160deg,#fff9ea,#fbf3dd)]" : "border-line bg-raised"}`}>
              <div className="flex items-start justify-between gap-4">
                <TierBadge tier={tier} t={t} size="lg" />
                <span className="display num text-[clamp(30px,3.4vw,44px)] leading-none" style={{ color: tier === "excellence" ? "#a97a22" : "#52606c" }}>{t.scoreRange[tier]}</span>
              </div>
              <div className="display mt-8 text-[clamp(24px,2.6vw,32px)] leading-tight">{t.certOf[tier]}</div>
              <p className="mt-3 max-w-[460px] text-[15px] leading-relaxed text-muted">{d}</p>
              <svg viewBox="0 0 100 100" className="pointer-events-none absolute -bottom-10 -right-10 h-44 w-44 opacity-[.13]" aria-hidden>
                <circle cx="50" cy="50" r="46" fill="none" stroke={tier === "excellence" ? "#a97a22" : "#52606c"} strokeWidth="3" />
                <circle cx="50" cy="50" r="34" fill="none" stroke={tier === "excellence" ? "#a97a22" : "#52606c"} strokeWidth="1.5" />
                <path d="M50 26l6.5 13.2 14.5 2.1-10.5 10.2 2.5 14.5L50 59.2 37 66l2.5-14.5L29 41.3l14.5-2.1z" fill={tier === "excellence" ? "#a97a22" : "#52606c"} />
              </svg>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
