import { ShieldCheck } from "lucide-react";
import { useApp } from "../../store.jsx";
import { PASS } from "../../core/id.js";
import { Kicker, CountUp } from "../../ui.jsx";
import VerifyForm from "../../components/VerifyForm.jsx";
import Certificate from "../../components/Certificate.jsx";
import { useTilt } from "../../hooks/useTilt.js";

/* the sample record drawn beside the form (marked as a sample under the figures) */
const HERO_PROG = { title: "ETAP Power System Analysis & Simulation", org: "", instructor: "Hüseyn Amanatov" };
const HERO_A = { id: "ETAP26-0X96-QHAY", name: "Leyla Məmmədova", score: 96, tier: "excellence", issued: "2027-03-16" };

export default function Hero({ reg }) {
  const { t } = useApp();
  const tot = reg?.totals;
  const tilt = useTilt(7);
  const figures = [
    [tot?.issued, (v) => Math.round(v), t.stats.issued],
    [reg?.programs?.length, (v) => Math.round(v), t.stats.programs],
    [tot?.issued ? (tot.excellence / tot.issued) * 100 : null, (v) => `${Math.round(v)}%`, t.stats.excellence],
    [PASS, (v) => `${Math.round(v)}%`, t.stats.threshold],
  ];
  return (
    <section id="verify" className="scroll-mt-16 border-b border-line">
      <div className="mx-auto grid max-w-[1200px] gap-x-12 gap-y-12 px-5 pb-16 pt-12 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:pb-20 lg:pt-20">
        <div className="min-w-0">
          <Kicker className="rise flex items-center gap-2"><span className="inline-block h-1.5 w-1.5 rounded-full bg-ok" aria-hidden />{t.heroKicker}</Kicker>
          <h1 className="display rise mt-4 text-[clamp(36px,4.6vw,60px)] leading-[1.04] tracking-[-0.035em]" style={{ animationDelay: "60ms" }}>
            {t.h1a} {t.h1b} <span className="text-accent">{t.h1c}</span>
          </h1>
          <p className="rise mt-5 max-w-[540px] text-[17px] text-muted" style={{ animationDelay: "120ms" }}>{t.lead}</p>
          <div className="rise mt-8 max-w-[600px]" style={{ animationDelay: "180ms" }}>
            <VerifyForm samples={reg?.samples || []} />
          </div>
        </div>

        <div className="rise relative min-w-0 self-center" style={{ animationDelay: "160ms" }} aria-hidden>
          <div className="absolute inset-x-8 -bottom-4 top-6 rotate-[2.5deg] rounded-[2px] border border-line bg-white shadow-sm" />
          <div {...tilt} className="tilt lift relative overflow-hidden rounded-[2px] border border-line">
            <Certificate cred={HERO_A} program={HERO_PROG} t={t} />
            <span className="glare" />
          </div>
          <div className="absolute -top-3 right-4 z-10 inline-flex items-center gap-1.5 rounded-full border border-ok/30 bg-ok-tint px-3 py-1 text-[13px] font-semibold text-ok">
            <ShieldCheck size={15} />{t.verified}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1200px] px-5 pb-12 sm:px-8">
        <dl className="grid grid-cols-2 overflow-hidden rounded-[10px] border border-line bg-line md:grid-cols-4" style={{ gap: 1 }}>
          {figures.map(([v, f, label], i) => (
            <div key={i} className="flex flex-col-reverse justify-end bg-white px-5 py-5">
              <dt className="mt-1.5 text-[14px] text-muted">{label}</dt>
              <dd className="num font-mono text-[clamp(26px,3vw,36px)] font-medium leading-none tracking-[-0.02em]">{v == null ? <span className="text-faint">—</span> : <CountUp value={v} format={f} />}</dd>
            </div>
          ))}
        </dl>
        {reg?.sample && <p className="mt-3 text-[13px] text-faint">{t.sampleNote}</p>}
      </div>
    </section>
  );
}
