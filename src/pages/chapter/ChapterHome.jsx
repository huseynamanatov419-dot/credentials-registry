import { useEffect } from "react";
import { ArrowRight } from "lucide-react";
import Mechanism from "../../components/ui/Mechanism.jsx";
import OrbitCardsHero from "../../components/ui/OrbitCardsHero.jsx";
import { Footer } from "../../ui.jsx";
import { ORBIT } from "../../data/chapterContent.js";
import { SEASON_TOTAL } from "../../data/seasonStats.js";
import HomeHero from "../../components/ui/HomeHero.jsx";
import { ChapterNav, SW, useChapter, link } from "./parts.jsx";
import { ToneShell, EventsMarquee, Statement, WhatWeDo, Stories, Teams, Reel, Outro, SectionRule } from "../../components/home/RngsHome.jsx";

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
      place={x.place} note={h.placeholderNote}
      clocks={[{ tz: "Europe/London", label: x.clocks[0] }, { tz: "Asia/Baku", label: x.clocks[1] }]} />
  );
}


export default function ChapterHome() {
  const { c } = useChapter();
  useEffect(() => { document.title = c.title; }, [c.title]);
  /* ?sec in the address shows a label on every home section (S1 … S10), to name a section when asking for a change */
  useEffect(() => {
    const on = new URLSearchParams(window.location.search).has("sec");
    document.documentElement.classList.toggle("show-sec", on);
    return () => document.documentElement.classList.remove("show-sec");
  }, []);
  return (
    <>
      <ToneShell>
        <div data-tone="gray" data-sec="S1 · Menyu">
          <ChapterNav overlay />
        </div>
        <main id="main">
          <div data-tone="gray" data-sec="S2 · Giriş ekranı"><PhotoHero /></div>
          <SectionRule n="03" en="Events & projects" az="Tədbirlər və layihələr" />
          <EventsMarquee />
          <Statement />
          <WhatWeDo />
          <SectionRule n="06" en="Who runs the chapter" az="Bölməni kim idarə edir" />
          <Teams />
          <Reel />
          <SectionRule n="08" en="In their own words" az="Öz sözləri ilə" />
          <Stories />
        </main>
        {/* the closing banner stays put at the end of the page, and the footer slides up over it */}
        <div className="relative">
          <Outro />
          <div data-sec="S10 · Footer" className="relative z-20 rounded-t-[28px] bg-paper shadow-[0_-30px_70px_-30px_rgba(20,20,19,.55)]">
            <Footer />
          </div>
        </div>
      </ToneShell>
    </>
  );
}
