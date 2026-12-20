import { ClipboardCheck, Percent, Award, Send } from "lucide-react";
import { useApp } from "../../store.jsx";
import { Reveal, TierBadge } from "../../ui.jsx";
import SectionHead from "./SectionHead.jsx";

const ICONS = [ClipboardCheck, Percent, Award, Send];

export default function How() {
  const { t } = useApp();
  return (
    <section id="how" className="scroll-mt-16 border-b border-line">
      <div className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 lg:py-24">
        <SectionHead k={t.howKicker} title={t.howTitle} lead={t.howLead} />
        <ol className="mt-10 grid overflow-hidden rounded-[10px] border border-line bg-line sm:grid-cols-2 lg:grid-cols-4" style={{ gap: 1 }}>
          {t.steps.map(([h, d], i) => {
            const I = ICONS[i];
            return (
              <Reveal as="li" key={h} delay={i * 60} className="flex flex-col bg-white p-6">
                <h3 className="flex items-center gap-2 text-[17px] font-semibold tracking-[-0.01em]"><I size={18} strokeWidth={1.75} className="shrink-0 text-muted" aria-hidden />{h}</h3>
                <p className="mt-2 text-[15px] text-muted">{d}</p>
                {i === 2 && <div className="mt-4 flex flex-wrap gap-2"><TierBadge tier="excellence" t={t} /><TierBadge tier="completion" t={t} /></div>}
                {i === 3 && <div className="mt-4 w-fit rounded border border-line bg-sunk px-2 py-1 font-mono text-[13px]">ETAP26-0X96-QHAY</div>}
              </Reveal>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
