import { Plus } from "lucide-react";
import { useApp } from "../../store.jsx";
import SectionHead from "./SectionHead.jsx";

export default function Faq() {
  const { t } = useApp();
  return (
    <section id="faq" className="scroll-mt-16 border-b border-line">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_1.5fr] lg:py-24">
        <SectionHead k={t.faqKicker} title={t.faqTitle} />
        <div className="card divide-y divide-line px-5">
          {t.faq.map(([q, a]) => (
            <details key={q} className="group py-1">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-4 text-[16px] font-semibold [&::-webkit-details-marker]:hidden">
                {q}<Plus size={18} aria-hidden className="shrink-0 text-muted transition-transform duration-200 group-open:rotate-45" />
              </summary>
              <p className="pb-5 pr-8 text-[15.5px] text-muted">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
