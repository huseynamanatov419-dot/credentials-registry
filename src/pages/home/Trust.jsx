import { FileCheck2, Hash, Ban, ShieldCheck } from "lucide-react";
import { useApp } from "../../store.jsx";
import { Reveal } from "../../ui.jsx";

export default function Trust() {
  const { t } = useApp();
  const icons = [FileCheck2, Hash, Ban, ShieldCheck];
  return (
    <section className="bg-ink text-white">
      <div className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 lg:py-24">
        <Reveal className="max-w-[640px]">
          <div className="text-[13px] font-semibold text-slate-300">{t.trustKicker}</div>
          <h2 className="display mt-3 text-[clamp(28px,3.2vw,40px)] leading-[1.1]">{t.trustTitle}</h2>
        </Reveal>
        <div className="mt-10 grid gap-px overflow-hidden rounded-[10px] border border-white/10 bg-white/10 md:grid-cols-2">
          {t.trust.map(([h, d], i) => {
            const I = icons[i];
            return (
              <Reveal key={h} delay={i * 60} className="flex gap-4 bg-ink p-6">
                <I size={20} strokeWidth={1.75} className="mt-0.5 shrink-0 text-slate-300" aria-hidden />
                <div>
                  <h3 className="text-[17px] font-semibold">{h}</h3>
                  <p className="mt-1.5 text-[15px] text-slate-300">{d}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
