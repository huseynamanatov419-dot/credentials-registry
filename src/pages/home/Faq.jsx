import { Plus } from "lucide-react";
import { useApp } from "../../store.jsx";
import SectionHead from "./SectionHead.jsx";

export default function Faq() {
  const { t } = useApp();
  return (
    <section id="faq" className="scroll-mt-16 border-b border-line">
      <div className="mx-auto grid max-w-[1240px] gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.4fr] lg:py-28">
        <SectionHead k={t.faqKicker} title={t.faqTitle} />
        <div className="divide-y divide-line border-y border-line">
          {t.faq.map(([q, a]) => (
            <details key={q} className="group py-1">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[16px] font-medium [&::-webkit-details-marker]:hidden">
                {q}<Plus size={18} className="shrink-0 text-muted transition-transform duration-500 ease-out-expo group-open:rotate-45" />
              </summary>
              <p className="pb-5 pr-8 text-[15px] leading-relaxed text-muted">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
