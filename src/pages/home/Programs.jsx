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
      <div className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-28">
        <SectionHead k={t.progKicker} title={t.progTitle} />
        <div className="mt-12 flex flex-col gap-4">
          {phase === "loading" && !reg && <div className="h-28 animate-pulse rounded-xl bg-sunk" aria-hidden />}
          {phase === "error" && <ErrorBlock text={t.progError} retry={retry} retryLabel={t.retry} />}
          {phase === "ready" && list.length === 0 && <p className="text-[15px] text-muted">{t.progEmpty}</p>}
          {list.map((p, i) => (
            <Reveal key={p.id} delay={i * 80}>
              <details className="group rounded-xl border border-line bg-raised transition-shadow duration-500 open:shadow-[0_30px_60px_-40px_rgba(16,50,74,.5)]">
                <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-6 gap-y-3 p-6 lg:p-7 [&::-webkit-details-marker]:hidden">
                  <span className="rounded-md bg-seal px-2.5 py-1 font-mono text-[12px] text-white">{p.id}</span>
                  <span className="display min-w-[240px] flex-1 text-[clamp(20px,2.2vw,27px)] leading-tight">{p.title}</span>
                  <span className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
                    <span className="inline-flex items-center gap-1.5"><CalendarDays size={14} aria-hidden />{fmtDate(p.start, lang)} – {fmtDate(p.end, lang)}</span>
                    {!!p.sessions && <span className="inline-flex items-center gap-1.5"><Layers size={14} aria-hidden />{p.sessions} {t.sessions}</span>}
                    {!!p.hours && <span className="inline-flex items-center gap-1.5"><Clock3 size={14} aria-hidden />{p.hours} {t.hours}</span>}
                    <span className="inline-flex items-center gap-1.5 font-medium text-ink"><Award size={14} aria-hidden />{p.issued} {t.issuedN}</span>
                  </span>
                  <Plus size={20} aria-hidden className="text-muted transition-transform duration-500 ease-out-expo group-open:rotate-45" />
                </summary>
                <div className="grid gap-6 border-t border-line-soft px-6 pb-7 pt-6 md:grid-cols-[1.3fr_1fr] lg:px-7">
                  <div>
                    <p className="text-[15px] leading-relaxed text-muted">{p.summary}</p>
                    <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-[14px]">
                      <dt className="text-muted">{t.issuer}</dt><dd>{p.org}{p.team ? ` · ${p.team}` : ""}</dd>
                      <dt className="text-muted">{t.instructor}</dt><dd>{p.instructor || "—"}</dd>
                      {p.quiz && <><dt className="text-muted">Quiz</dt><dd>{p.quiz}</dd></>}
                    </dl>
                  </div>
                  {p.skills?.length > 0 && (
                    <div>
                      <Kicker>{t.skills}</Kicker>
                      <div className="mt-3 flex flex-wrap gap-2">{p.skills.map((s) => <span key={s} className="rounded-full border border-line bg-surface px-3 py-1 text-[13px]">{s}</span>)}</div>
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
