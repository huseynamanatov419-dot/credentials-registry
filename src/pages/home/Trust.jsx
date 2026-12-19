import { FileCheck2, Hash, Ban, ShieldCheck } from "lucide-react";
import { useApp } from "../../store.jsx";
import { Reveal } from "../../ui.jsx";

export default function Trust() {
  const { t } = useApp();
  const icons = [FileCheck2, Hash, Ban, ShieldCheck];
  return (
    <section className="relative overflow-hidden bg-seal text-white">
      <div className="guilloche-dark pointer-events-none absolute inset-0" />
      <div className="relative mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-28">
        <Reveal className="max-w-[640px]">
          <div className="kicker !text-white/55">{t.trustKicker}</div>
          <h2 className="display mt-4 text-[clamp(30px,3.8vw,50px)] leading-[1.04]">{t.trustTitle}</h2>
        </Reveal>
        <div className="mt-14 grid gap-x-10 gap-y-10 md:grid-cols-2">
          {t.trust.map(([h, d], i) => {
            const I = icons[i];
            return (
              <Reveal key={h} delay={i * 90} className="flex gap-5 border-t border-white/15 pt-6">
                <I size={22} className="mt-0.5 shrink-0 text-gold-bright" />
                <div>
                  <h3 className="text-[17px] font-semibold">{h}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-white/70">{d}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
