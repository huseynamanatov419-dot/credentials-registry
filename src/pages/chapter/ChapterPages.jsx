import { useEffect } from "react";
import EventSlider from "../../components/ui/EventSlider.jsx";
import EventsHeroCarousel from "../../components/ui/EventsHeroCarousel.jsx";
import { PHOTO_PLAN } from "../../data/eventPhotos.js";
import { SEASON_TOTAL } from "../../data/seasonStats.js";
import Lost from "../Lost.jsx";
import { useEventMedia, mediaFor } from "../../lib/useEventMedia.js";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Footer, openContact } from "../../ui.jsx";
import { EVENTS, BOARD, LEADS, ALUMNI, PARTNERS } from "../../data/chapterContent.js";
import { ChapterNav, Events, eventView, link, People, Partners, PageHead, Head, More, SW, useChapter } from "./parts.jsx";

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
      <Footer />
    </>
  );
}

/* the hero photos: for each event, a wide shot of the speaker explaining a slide, chosen from its whole Drive folder
   (eventPhotos.json "hero"); DrillNova first, the shot the others were chosen to match */
const HERO_ORDER = ["drillnova", "mecareers", "geostrike", "polymer", "w2r", "ansys", "wellops", "robotics", "shape", "geostrike-day-5"];
/* Agentic AI is left out: its folder has no wide shot of the speaker with the slide that reads well behind the headline */

export function EventsPage() {
  const { c, lang } = useChapter();
  const e = c.pages.events, h = e.hero;
  const media = useEventMedia();
  useTitle(e.title, c);
  const slides = HERO_ORDER.map((id) => EVENTS.find((x) => x.id === id)).filter(Boolean).map((ev) => {
    const plan = PHOTO_PLAN[ev.id] || {};
    const pic = mediaFor(media, ev).find((m) => m.id === plan.hero && m.type === "image");
    if (!pic) return null;
    const v = eventView(ev, lang, c, media);
    return { src: pic.thumbnailUrl.replace(/=s\d+$/, "=s1920"), pos: plan.heroPos || undefined, title: v.title, kind: v.kind.toUpperCase(), date: v.month, place: h.place, href: v.href, onClick: link(v.href) };
  }).filter(Boolean);
  const stats = [
    { value: String(EVENTS.length), label: h.stats.events },
    { value: String(SEASON_TOTAL.reg), label: h.stats.reg },
    { value: String(SEASON_TOTAL.acc), label: h.stats.acc },
    { value: "100%", label: h.stats.verified },
  ];
  const browse = (ev) => { ev.preventDefault(); document.getElementById("all-events")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); };
  return (
    <>
      <ChapterNav overlay />
      <main id="main">
        <EventsHeroCarousel slides={slides} kicker={h.kicker} title={h.title} emphasis={h.emphasis} after={h.after} lead={h.lead}
          primary={{ label: h.browse, href: "#all-events", onClick: browse }}
          secondary={{ label: h.verify, href: "/verify", onClick: link("/verify") }}
          stats={stats} labels={{ region: h.region, prev: h.prev, next: h.next, show: h.show }} />
        <div id="all-events" className="mx-auto max-w-[1240px] scroll-mt-24 px-5 pb-24 pt-14 sm:px-8">
          <h2 className="display mb-8 text-[clamp(28px,3.4vw,42px)] leading-tight text-ink">{e.title}</h2>
          <Events events={EVENTS} />
        </div>
      </main>
      <Footer />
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
      <Footer />
    </>
  );
}

/* one event: its words, figures, pictures and, for a training, the way to its certificates */
export function EventDetail({ id }) {
  const { c, lang } = useChapter();
  const e = EVENTS.find((x) => x.id === id);
  const media = useEventMedia();
  const v = e ? eventView(e, lang, c, media) : null;
  useEffect(() => { if (v) document.title = `${v.title} · ${c.title}`; }, [v?.title, c.title]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!e) return <Lost />;
  const d = c.events.detail;
  return (
    <>
      <ChapterNav />
      <main id="main" className="mx-auto max-w-[1240px] px-5 pb-24 pt-8 sm:px-8 sm:pt-12">
        <a href="/events" onClick={link("/events")} className="group inline-flex items-center gap-2 text-[14px] text-muted hover:text-ink">
          <ArrowLeft size={16} strokeWidth={SW} aria-hidden className="transition-transform group-hover:-translate-x-0.5" /><span className="link-u">{d.back}</span></a>
        <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-14">
          <div>
            <p className="font-mono text-[11.5px] tracking-[0.14em] text-seal">{v.kicker}</p>
            <h1 className="display mt-4 text-[clamp(34px,4.4vw,56px)] leading-[1.04] text-ink [text-wrap:balance]">{v.title}</h1>
            <p className="mt-5 max-w-[560px] text-[17px] leading-relaxed text-muted">{v.text}</p>
            <h2 className="mt-10 font-mono text-[11.5px] tracking-[0.12em] text-faint">{d.figures}</h2>
            <dl className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-[14px] border border-line bg-line">
              {v.stats.map((s) => (
                <div key={s.label} className="flex flex-col bg-raised px-5 py-4">
                  <dt className="order-2 mt-1 text-[13px] text-muted">{s.label}</dt>
                  <dd className="m-0 font-mono text-[22px] font-medium text-ink">{s.value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-8">
              {e.registry ? <a href="/verify" onClick={link("/verify")} className="inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 text-[14.5px] font-semibold text-white transition-colors hover:bg-seal">
                  {d.registry}<ArrowRight size={17} strokeWidth={SW} aria-hidden /></a>
                : e.kind === "training" ? <p className="text-[15px] text-muted">{d.noCert}</p> : null}
            </div>
          </div>
          <div>
            <h2 className="sr-only">{d.gallery}</h2>
            <EventSlider scenes={v.scenes} showCount={v.real} playLabel={c.events.play}
              labels={{ gallery: d.gallery, prev: c.events.prev, next: c.events.next }} />
            {!v.real && <p className="mt-3 text-[12.5px] text-faint">{d.drawn}</p>}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
