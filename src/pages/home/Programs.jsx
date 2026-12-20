import { Award, CalendarDays, Clock3, Layers, Plus } from "lucide-react";
import { useApp } from "../../store.jsx";
import { fmtDate } from "../../content/i18n.js";
import { Kicker, Reveal } from "../../ui.jsx";
import { ErrorBlock } from "../../components/StateBlock.jsx";
import SectionHead from "./SectionHead.jsx";

export default function Programs({ reg, phase, retry }) {
  const { t, lang } = useApp();
  const list = reg?.programs || [];
  return (
    <section id="programs" className="scroll-mt-16 border-b border-line">
      <div className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 lg:py-24">
        <SectionHead k={t.progKicker} title={t.progTitle} />
        <div className="mt-10 flex flex-col gap-3">
          {phase === "loading" && !reg && <div className="h-28 animate-pulse rounded-[10px] bg-sunk" aria-hidden />}
          {phase === "error" && <ErrorBlock text={t.progError} retry={retry} retryLabel={t.retry} />}
          {phase === "ready" && list.length === 0 && <p className="text-[15px] text-muted">{t.progEmpty}</p>}
          {list.map((p, i) => (
            <Reveal key={p.id} delay={i * 80}>
              <details className="group card transition-colors open:border-line-strong">
                <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-6 gap-y-3 min-h-11 p-5 lg:p-6 [&::-webkit-details-marker]:hidden">
                  <span className="rounded border border-line bg-sunk px-2 py-0.5 font-mono text-[13px] text-ink">{p.id}</span>
                  <span className="min-w-[220px] flex-1 text-[clamp(18px,1.8vw,21px)] font-semibold leading-snug tracking-[-0.015em]">{p.title}</span>
                  <span className="flex flex-wrap gap-x-5 gap-y-1 text-[14px] text-muted">
                    <span className="inline-flex items-center gap-1.5"><CalendarDays size={14} aria-hidden />{fmtDate(p.start, lang)} – {fmtDate(p.end, lang)}</span>
                    {!!p.sessions && <span className="inline-flex items-center gap-1.5"><Layers size={14} aria-hidden />{p.sessions} {t.sessions}</span>}
                    {!!p.hours && <span className="inline-flex items-center gap-1.5"><Clock3 size={14} aria-hidden />{p.hours} {t.hours}</span>}
                    <span className="inline-flex items-center gap-1.5 font-medium text-ink"><Award size={14} aria-hidden />{p.issued} {t.issuedN}</span>
                  </span>
                  <Plus size={20} aria-hidden className="text-muted transition-transform duration-200 group-open:rotate-45" />
                </summary>
                <div className="grid gap-6 border-t border-line px-5 pb-6 pt-5 md:grid-cols-[1.3fr_1fr] lg:px-6">
                  <div>
                    <p className="text-[15.5px] text-muted">{p.summary}</p>
                    <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-[15px]">
                      <dt className="text-muted">{t.issuer}</dt><dd>{p.org}{p.team ? ` · ${p.team}` : ""}</dd>
                      <dt className="text-muted">{t.instructor}</dt><dd>{p.instructor || "—"}</dd>
                      {p.quiz && <><dt className="text-muted">Quiz</dt><dd>{p.quiz}</dd></>}
                    </dl>
                  </div>
                  {p.skills?.length > 0 && (
                    <div>
                      <Kicker>{t.skills}</Kicker>
                      <div className="mt-3 flex flex-wrap gap-2">{p.skills.map((s) => <span key={s} className="rounded-md border border-line bg-sunk px-2.5 py-1 text-[13.5px]">{s}</span>)}</div>
                    </div>
                  )}
                </div>
              </details>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
