import { useEffect } from "react";
import { ArrowRight } from "lucide-react";
import { openContact } from "../../ui.jsx";
import { EVENTS, BOARD, LEADS, ALUMNI, PARTNERS } from "../../data/chapterContent.js";
import { ChapterNav, ChapterFooter, Events, People, Partners, PageHead, Head, More, SW, useChapter } from "./parts.jsx";

const useTitle = (t, c) => useEffect(() => { document.title = `${t} · ${c.title}`; }, [t, c.title]);

export function About() {
  const { c } = useChapter();
  const a = c.pages.about;
  useTitle(a.title, c);
  const blocks = [a.history, a.mission, a.vision, a.network];
  return (
    <>
      <ChapterNav />
      <main id="main">
        <PageHead kicker={c.about.kicker} title={a.title} lead={c.about.body} />
        <div className="mx-auto max-w-[1240px] px-5 pb-24 sm:px-8">
          <dl className="divide-y divide-line border-y border-line">
            {blocks.map((b) => (
              <div key={b.h} className="grid gap-3 py-9 md:grid-cols-[260px_1fr] md:gap-10">
                <dt className="display text-[24px] leading-tight text-ink">{b.h}</dt>
                <dd className="m-0 max-w-[680px] text-[16.5px] leading-relaxed text-muted">{b.p}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3"><More to="/events">{c.events.seeAll}</More><More to="/board">{c.board.seeAll}</More><More to="/verify">{c.registry.open}</More></div>
          <section id="partners" aria-labelledby="partners-t" className="mt-24 scroll-mt-28">
            <Head kicker={c.partners.kicker} title={c.partners.title} id="partners-t"
              action={<button type="button" onClick={openContact} className="group inline-flex items-center gap-2 text-[14px] font-medium text-ink"><span className="link-u">{c.partners.become}</span><ArrowRight size={16} strokeWidth={SW} aria-hidden /></button>} />
            <p className="mt-3 text-[14px] text-faint">{c.partners.lead}</p>
            <div className="mt-8"><Partners partners={PARTNERS} /></div>
          </section>
        </div>
      </main>
      <ChapterFooter />
    </>
  );
}

export function EventsPage() {
  const { c } = useChapter();
  const e = c.pages.events;
  useTitle(e.title, c);
  return (
    <>
      <ChapterNav />
      <main id="main">
        <PageHead kicker={c.events.kicker} title={e.title} lead={e.lead} />
        <div className="mx-auto max-w-[1240px] px-5 pb-24 sm:px-8"><Events events={EVENTS} /></div>
      </main>
      <ChapterFooter />
    </>
  );
}

export function Board() {
  const { c, lang } = useChapter();
  const b = c.pages.board;
  useTitle(b.title, c);
  return (
    <>
      <ChapterNav />
      <main id="main">
        <PageHead kicker={c.board.kicker} title={b.title} lead={b.lead} />
        <div className="mx-auto max-w-[1240px] space-y-16 px-5 pb-24 sm:px-8">
          <People people={BOARD} />
          <section aria-labelledby="leads-t">
            <h2 id="leads-t" className="display text-[28px] text-ink">{c.board.leads}</h2>
            <div className="mt-6"><People people={LEADS} /></div>
          </section>
          <section aria-labelledby="alumni-t">
            <h2 id="alumni-t" className="display text-[28px] text-ink">{c.board.alumni}</h2>
            <ul className="mt-6 divide-y divide-line border-y border-line">
              {ALUMNI.map((p, i) => (
                <li key={i} className="grid gap-1 py-5 sm:grid-cols-[1fr_160px_1fr] sm:items-baseline sm:gap-6">
                  <span className="display text-[19px] text-ink">{p.name}</span>
                  <span className="font-mono text-[12px] tracking-[0.06em] text-faint">{p.years}</span>
                  <span className="text-[15px] text-muted">{p.now[lang] || p.now.en}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
      <ChapterFooter />
    </>
  );
}
