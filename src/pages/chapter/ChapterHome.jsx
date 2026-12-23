import { useEffect } from "react";
import { ArrowRight } from "lucide-react";
import Mechanism from "../../components/ui/Mechanism.jsx";
import OrbitCardsHero from "../../components/ui/OrbitCardsHero.jsx";
import { Footer } from "../../ui.jsx";
import VerifyForm from "../../components/VerifyForm.jsx";
import { EVENTS, FEATURED_IDS, ORBIT } from "../../data/chapterContent.js";
import { SEASON_TOTAL } from "../../data/seasonStats.js";
import HomeHero from "../../components/ui/HomeHero.jsx";
import { ChapterNav, Head, More, EventsCarousel, SW, useChapter, link } from "./parts.jsx";

function StatCard({ item, lang }) {
  return (
    <div className="w-[152px] rounded-[16px] border border-black/[0.07] bg-white px-4 py-3 shadow-[0_16px_36px_-22px_rgba(20,20,19,.45)]">
      <div className="flex items-center gap-2">
        <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-seal" />
        <span className="font-mono text-[17px] font-medium tracking-[-0.01em] text-ink">{item.value}</span>
      </div>
      <div className="mt-1 text-[12.5px] leading-snug text-muted">{item[lang] || item.en}</div>
    </div>
  );
}

/* ---------- the hero ---------- */
/* the earlier orbit hero, kept for a quick way back */
export function OrbitHero() {
  const { c, lang } = useChapter();
  const h = c.home;
  return (
    <>
      {/* md and up: the full orbit stage */}
      <div className="hidden md:block">
        <OrbitCardsHero
          line1={h.line1} line2={h.line2} lead={h.lead}
          primary={{ label: h.events, to: "/events" }} secondary={{ label: h.verify, to: "/verify" }}
          onNavigate={(to) => link(to)({ preventDefault() {} })}
          stats={ORBIT.map((o) => ({ value: o.value, label: o[lang] || o.en }))}
          cardLeft={h.cardLeft} cardRight={h.cardRight} trust={h.trust} mark={h.mark} gearLabel={h.gear} ringSeconds={45} />
        <p className="mx-auto max-w-[1240px] px-8 pb-2 font-mono text-[10.5px] tracking-[0.06em] text-faint">{h.placeholderNote}</p>
      </div>

      {/* phones: the same content, stacked */}
      <section aria-labelledby="hero-t" className="mx-auto max-w-[1240px] px-5 md:hidden">
        <div className="pt-10 text-center">
          <h1 id="hero-t" className="display text-[clamp(38px,10vw,56px)] leading-[1.02] tracking-[-0.03em] text-ink [text-wrap:balance]">
            <span className="block font-medium">{h.line1}</span><span className="block italic">{h.line2}</span>
          </h1>
          <p className="mx-auto mt-6 max-w-[560px] text-[17px] leading-relaxed text-muted">{h.lead}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a href="/events" onClick={link("/events")} className="group inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 text-[14.5px] font-semibold text-white">
              {h.events}<ArrowRight size={17} strokeWidth={SW} aria-hidden /></a>
            <a href="/verify" onClick={link("/verify")} className="inline-flex h-12 items-center rounded-full border border-black/15 bg-white px-6 text-[14.5px] font-semibold text-ink">{h.verify}</a>
          </div>
        </div>
        <Mechanism label={h.gear} className="mx-auto mt-8 w-full max-w-[460px]" />
        <ul aria-label={h.figures} className="mt-8 grid grid-cols-2 gap-3">
          {ORBIT.map((item) => <li key={item.value} className="[&>div]:w-full"><StatCard item={item} lang={lang} /></li>)}
        </ul>
        <div className="mt-8 flex flex-col gap-2 border-t border-line py-5 text-[12.5px] text-muted">
          <span>{h.trust}</span>
          <span className="font-mono text-[11px] tracking-[0.16em] text-faint">{h.mark}</span>
        </div>
        <p className="-mt-2 pb-2 font-mono text-[10.5px] tracking-[0.06em] text-faint">{h.placeholderNote}</p>
      </section>
    </>
  );
}

/* the opening screen: the Institution's London headquarters, the motto, and the season in figures */
function PhotoHero() {
  const { c } = useChapter();
  const h = c.home, x = h.hero;
  const values = [[SEASON_TOTAL.reg], [SEASON_TOTAL.acc], [SEASON_TOTAL.projects], [Math.round(SEASON_TOTAL.rate), "%"]];
  return (
    <HomeHero kicker={x.kicker} line1={h.line1} line2={h.line2} lead={h.lead}
      primary={{ label: h.events, href: "/events", onClick: link("/events") }}
      secondary={{ label: h.verify, href: "/verify", onClick: link("/verify") }}
      stats={values.map(([v, suf], i) => ({ value: v, suffix: suf || "", label: x.stats[i] }))}
      place={x.place} dim={x.dim} note={h.placeholderNote}
      clocks={[{ tz: "Europe/London", label: x.clocks[0] }, { tz: "Asia/Baku", label: x.clocks[1] }]} />
  );
}

/* six cards in a 3 x 2 grid: the next two events, then the four most recent trainings */
const FEATURED = FEATURED_IDS.map((id) => EVENTS.find((e) => e.id === id)).filter(Boolean);

export default function ChapterHome() {
  const { c } = useChapter();
  const h = c.home;
  useEffect(() => { document.title = c.title; }, [c.title]);
  return (
    <>
      <ChapterNav overlay />
      <main id="main">
        <PhotoHero />

        <section aria-labelledby="featured-t" className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-24">
          <Head kicker={h.featured.kicker} title={h.featured.title} id="featured-t" action={<More to="/events">{h.featured.all}</More>} />
          <div className="mt-10"><EventsCarousel events={FEATURED} /></div>
        </section>

        {/* the registry as one horizontal box: type an ID and land on its page */}
        <section aria-labelledby="bar-t" className="mx-auto max-w-[1240px] px-5 pb-24 sm:px-8">
          <div className="grid items-center gap-6 rounded-[18px] border border-line bg-raised p-6 sm:p-8 lg:grid-cols-[1fr_1.5fr_auto] lg:gap-10">
            <div>
              <p className="font-mono text-[11.5px] tracking-[0.14em] text-seal">{h.bar.kicker}</p>
              <h2 id="bar-t" className="display mt-2 text-[26px] leading-tight text-ink">{h.bar.title}</h2>
            </div>
            <div className="[&_form]:border-line [&_form]:shadow-none"><VerifyForm big={false} fieldId="home-cid" /></div>
            <More to="/verify">{h.bar.open}</More>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
