import { ClipboardCheck, Percent, Award, Send } from "lucide-react";
import { useApp } from "../../store.jsx";
import { Reveal, TierBadge } from "../../ui.jsx";
import SectionHead from "./SectionHead.jsx";

export default function How() {
  const { t } = useApp();
  const icons = [ClipboardCheck, Percent, Award, Send];
  return (
    <section id="how" className="scroll-mt-16 border-b border-line">
      <div className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-28">
        <SectionHead k={t.howKicker} title={t.howTitle} lead={t.howLead} />
        <ol className="relative mt-14 grid gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-4">
          {t.steps.map(([h, d], i) => {
            const I = icons[i];
            return (
              <Reveal as="li" key={h} delay={i * 90} className="group relative bg-surface p-6 transition-colors duration-500 hover:bg-raised lg:p-7">
                <div className="flex items-center justify-between">
                  <span className="grid h-11 w-11 place-items-center rounded-lg bg-seal text-white transition-transform duration-500 ease-out-expo group-hover:-rotate-6"><I size={20} /></span>
                  <span className="display text-[44px] leading-none text-line">{i + 1}</span>
                </div>
                <h3 className="mt-6 text-[17px] font-semibold tracking-tight">{h}</h3>
                <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{d}</p>
                {i === 2 && (
                  <div className="mt-5 flex gap-2"><TierBadge tier="excellence" t={t} /><TierBadge tier="completion" t={t} /></div>
                )}
                {i === 3 && <div className="mt-5 inline-block rounded border border-dashed border-line px-2 py-1 font-mono text-[12px] text-seal">ETAP26-0X96-QHAY</div>}
              </Reveal>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
