import { ShieldCheck } from "lucide-react";
import { useApp } from "../../store.jsx";
import { PASS } from "../../core/id.js";
import { Kicker, CountUp } from "../../ui.jsx";
import VerifyForm from "../../components/VerifyForm.jsx";
import Certificate from "../../components/Certificate.jsx";
import { useTilt } from "../../hooks/useTilt.js";

/* sample records drawn in the hero: two certificates on a desk (marked as samples under the stats) */
const HERO_PROG = { title: "ETAP Power System Analysis & Simulation", org: "", instructor: "Hüseyn Amanatov" };
const HERO_A = { id: "ETAP26-0X96-QHAY", name: "Leyla Məmmədova", score: 96, tier: "excellence", issued: "2027-03-16" };

export default function Hero({ reg }) {
  const { t } = useApp();
  const tot = reg?.totals;
  const tilt = useTilt(8);
  return (
    <section id="verify" className="relative scroll-mt-16 overflow-hidden">
      <div className="guilloche fade-mask-b pointer-events-none absolute inset-0" />
      <div className="glow-gold pointer-events-none absolute inset-0" />
      <div className="relative mx-auto grid max-w-[1240px] grid-cols-12 gap-x-6 gap-y-12 px-5 pb-14 pt-10 sm:px-8 lg:pb-20 lg:pt-16">
        <div className="col-span-12 lg:col-span-6 xl:col-span-6">
          <Kicker className="rise flex items-center gap-2"><span className="pulse-ring inline-block h-2 w-2 rounded-full bg-ok" aria-hidden />{t.heroKicker}</Kicker>
          <h1 className="display display-tight mt-6 text-[clamp(38px,5vw,64px)]">
            <span className="rise block" style={{ animationDelay: "80ms" }}>{t.h1a}</span>
            <span className="rise block" style={{ animationDelay: "160ms" }}>{t.h1b}</span>
            <span className="rise block" style={{ animationDelay: "240ms" }}><span className="mark">{t.h1c}</span></span>
          </h1>
          <p className="rise mt-7 max-w-[540px] text-[17px] leading-relaxed text-muted" style={{ animationDelay: "320ms" }}>{t.lead}</p>
          <div className="rise mt-8 max-w-[600px]" style={{ animationDelay: "400ms" }}>
            <VerifyForm samples={reg?.samples || []} />
          </div>
        </div>

        <div className="col-span-12 lg:col-span-6" aria-hidden>
          <div className="rise relative mx-auto max-w-[560px] lg:mt-6" style={{ animationDelay: "300ms" }}>
            {/* the sheet underneath is blank paper: a stack, without text hidden under text */}
            <div className="cert-paper absolute inset-x-6 top-10 aspect-[1.414/1] rotate-[4deg] rounded-[3px] shadow-[0_30px_60px_-40px_rgba(27,37,64,.45)]">
              <div className="cert-frame steel absolute inset-[2.2cqw] rounded-[2px]" />
            </div>
            <div className="relative rotate-[-2.4deg]">
              <div {...tilt} className="tilt relative rounded-[3px]"><Certificate cred={HERO_A} program={HERO_PROG} t={t} /><span className="glare" /></div>
              <div className="stamp absolute -right-3 -top-5 grid h-20 w-20 place-items-center rounded-full border-[3px] border-ok bg-white/90 text-center text-[11px] font-semibold leading-tight text-ok shadow-lg sm:h-[96px] sm:w-[96px] sm:text-[12.5px]">
                <span><ShieldCheck size={22} className="mx-auto mb-0.5" />{t.verified}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="col-span-12">
          <dl className="grid grid-cols-2 border-y border-line md:grid-cols-4">
            {[
              [tot?.issued, (v) => Math.round(v), t.stats.issued],
              [reg?.programs?.length, (v) => Math.round(v), t.stats.programs],
              [tot?.issued ? (tot.excellence / tot.issued) * 100 : null, (v) => `${Math.round(v)}%`, t.stats.excellence],
              [PASS, (v) => `${Math.round(v)}%`, t.stats.threshold],
            ].map(([v, f, label], i) => (
              <div key={i} className={`flex flex-col-reverse justify-end py-6 pr-4 ${i % 2 ? "border-l border-line pl-5" : ""} ${i >= 2 ? "border-t border-line md:border-t-0" : ""} ${i === 2 ? "md:border-l md:pl-5" : ""}`}>
                <dt className="mt-2 text-[13.5px] text-muted">{label}</dt>
                <dd className="display num text-[clamp(30px,4vw,48px)] leading-none">{v == null ? <span className="text-faint">—</span> : <CountUp value={v} format={f} />}</dd>
              </div>
            ))}
          </dl>
          {reg?.sample && <p className="mt-3 text-[13px] text-muted">{t.sampleNote}</p>}
        </div>
      </div>
    </section>
  );
}
