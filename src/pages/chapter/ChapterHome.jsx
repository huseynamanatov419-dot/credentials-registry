import { useEffect } from "react";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { Footer } from "../../ui.jsx";
import VerifyForm from "../../components/VerifyForm.jsx";
import { METRICS, EVENTS, BOARD, PARTNERS } from "../../data/chapterContent.js";
import { ChapterNav, Head, More, Events, People, Partners, PILLAR_ICONS, SW, useChapter, link } from "./parts.jsx";

/* the chapter's home: hero, figures, about, events, the registry, board, partners */
export default function ChapterHome() {
  const { c, lang } = useChapter();
  useEffect(() => { document.title = c.title; }, [c.title]);
  return (
    <>
      <ChapterNav />
      <main id="main">
        {/* hero: the words on the left, a drawing-sheet frame for the chapter photograph on the right */}
        <section className="mx-auto grid max-w-[1240px] items-center gap-10 px-5 pb-14 pt-8 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:pb-20 lg:pt-14">
          <div>
            <p lang="en" className="font-mono text-[11.5px] tracking-[0.16em] text-faint">{c.hero.tag}</p>
            <h1 className="display mt-5 text-[clamp(40px,5.6vw,76px)] leading-[1.02] tracking-[-0.022em] text-ink">{c.hero.title}</h1>
            <p className="mt-6 max-w-[560px] text-[17px] leading-relaxed text-muted">{c.hero.lead}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="/events" onClick={link("/events")} className="inline-flex h-12 items-center rounded-[3px] bg-ink px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#2a2a28]">{c.hero.events}</a>
              <a href="/verify" onClick={link("/verify")} className="group inline-flex h-12 items-center gap-2 rounded-[3px] border border-ink px-5 text-[14px] font-semibold text-ink transition-colors hover:bg-white/70">
                {c.hero.verify}<ArrowRight size={16} strokeWidth={SW} aria-hidden className="transition-transform group-hover:translate-x-0.5" /></a>
            </div>
          </div>
          <figure className="relative m-0">
            <div className="sheet-frame relative aspect-[16/11] rounded-[4px] border border-line-strong bg-raised">
              <span aria-hidden className="absolute inset-4 rounded-[2px] border border-line" />
              <span aria-hidden className="absolute left-1/2 top-4 bottom-4 w-px bg-line-soft" />
              <span aria-hidden className="absolute left-4 right-4 top-1/2 h-px bg-line-soft" />
              <span aria-hidden className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full border border-line-strong" />
            </div>
            {/* dimension line, as on an engineering drawing */}
            <div aria-hidden className="mt-3 flex items-center gap-3 font-mono text-[11px] tracking-[0.1em] text-faint">
              <span className="h-px flex-1 bg-line-strong" /><span>1600 × 1100</span><span className="h-px flex-1 bg-line-strong" />
            </div>
            <figcaption className="mt-1 text-center font-mono text-[11px] tracking-[0.08em] text-faint">{c.hero.photo}</figcaption>
          </figure>
        </section>

        {/* figures */}
        <section aria-label={c.metricsNote} className="border-y border-line bg-raised/60">
          <dl className="mx-auto grid max-w-[1240px] grid-cols-2 lg:grid-cols-4">
            {METRICS.map((m, i) => (
              <div key={m.en} className={`flex flex-col px-5 py-8 sm:px-8 ${i % 2 ? "border-l border-line" : ""} ${i > 1 ? "border-t border-line lg:border-t-0" : ""} ${i === 2 ? "lg:border-l" : ""}`}>
                <dt className="order-2 mt-2 text-[14px] text-muted">{m[lang] || m.en}</dt>
                <dd className="m-0 font-mono text-[clamp(30px,3.4vw,44px)] font-medium tracking-[-0.02em] text-ink">{m.value}</dd>
              </div>
            ))}
          </dl>
          <p className="mx-auto max-w-[1240px] px-5 pb-4 font-mono text-[10.5px] tracking-[0.06em] text-faint sm:px-8">{c.metricsNote}</p>
        </section>

        {/* about */}
        <section aria-labelledby="about-t" className="mx-auto grid max-w-[1240px] gap-12 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:gap-16 lg:py-28">
          <div>
            <Head kicker={c.about.kicker} title={c.about.title} id="about-t" />
            <p className="mt-6 max-w-[560px] text-[16.5px] leading-relaxed text-muted">{c.about.body}</p>
            <div className="mt-7"><More to="/about">{c.about.more}</More></div>
          </div>
          <ul className="divide-y divide-line border-y border-line">
            {c.about.pillars.map((p) => {
              const Icon = PILLAR_ICONS[p.icon];
              return (
                <li key={p.title} className="grid grid-cols-[auto_1fr] gap-5 py-7">
                  <span className="grid h-12 w-12 place-items-center rounded-full border border-line bg-raised text-seal"><Icon size={22} strokeWidth={SW} aria-hidden /></span>
                  <div>
                    <h3 className="display text-[22px] leading-tight text-ink">{p.title}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-muted">{p.text}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {/* events */}
        <section aria-labelledby="events-t" className="border-t border-line bg-surface/50">
          <div className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-24">
            <Head kicker={c.events.kicker} title={c.events.title} id="events-t" action={<More to="/events">{c.events.seeAll}</More>} />
            <div className="mt-8"><Events events={EVENTS} limit={6} /></div>
          </div>
        </section>

        {/* the registry: type an ID here, land on its page */}
        <section id="registry" aria-labelledby="registry-t" className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-24">
          <div className="grid gap-10 rounded-[18px] border border-line bg-raised p-6 sm:p-10 lg:grid-cols-[1fr_1.1fr] lg:gap-14 lg:p-14">
            <div>
              <p className="inline-flex items-center gap-2 font-mono text-[11.5px] tracking-[0.14em] text-seal"><ShieldCheck size={16} strokeWidth={SW} aria-hidden />{c.registry.kicker}</p>
              <h2 id="registry-t" className="display mt-4 text-[clamp(28px,3.2vw,42px)] leading-[1.08] text-ink">{c.registry.title}</h2>
              <p className="mt-5 max-w-[480px] text-[16px] leading-relaxed text-muted">{c.registry.lead}</p>
              <div className="mt-7 flex flex-wrap gap-x-6 gap-y-3"><More to="/verify">{c.registry.open}</More><More to="/museum">{c.registry.museum}</More></div>
            </div>
            <div className="self-center"><VerifyForm big={false} fieldId="chapter-cid" /></div>
          </div>
        </section>

        {/* board */}
        <section aria-labelledby="board-t" className="border-t border-line">
          <div className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-24">
            <Head kicker={c.board.kicker} title={c.board.title} id="board-t" action={<More to="/board">{c.board.seeAll}</More>} />
            <div className="mt-10"><People people={BOARD} /></div>
          </div>
        </section>

        {/* partners */}
        <section id="partners" aria-labelledby="partners-t" className="border-t border-line bg-surface/50">
          <div className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-24">
            <Head kicker={c.partners.kicker} title={c.partners.title} id="partners-t"
              action={<a href="#contact" onClick={(e) => { e.preventDefault(); window.dispatchEvent(new Event("cv:contact")); }} className="group inline-flex items-center gap-2 text-[14px] font-medium text-ink"><span className="link-u">{c.partners.become}</span><ArrowRight size={16} strokeWidth={SW} aria-hidden /></a>} />
            <p className="mt-3 text-[14px] text-faint">{c.partners.lead}</p>
            <div className="mt-8"><Partners partners={PARTNERS} /></div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
