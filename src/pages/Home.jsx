import { useEffect, useState } from "react";
import { ClipboardCheck, Percent, Award, Send, Plus } from "lucide-react";
import { useApp } from "../store.jsx";
import { programs as fetchPrograms } from "../core/api.js";
import { fmtDate } from "../content/i18n.js";
import { PASS } from "../core/id.js";
import { SITE_TITLE } from "../core/brand.js";
import { TopNav, Footer, Kicker, Reveal, CountUp, TierBadge } from "../ui.jsx";
import VerifyForm from "../components/VerifyForm.jsx";
import Trainings from "../components/Trainings.jsx";
import SectionRail from "../components/SectionRail.jsx";
import HeroCarousel from "../components/HeroCarousel.jsx";
import { CATALOGUE, ORG, SEASON_TOTALS } from "../content/programs.js";

/* the season's nine programs, with what the registry knows about each (dates, counts); any program the
   admin adds beyond the nine follows them */
function season(reg) {
  const live = reg?.programs || [];
  const hidden = new Set(reg?.hidden || []); /* season programs the admin deleted stay deleted */
  const byId = Object.fromEntries(live.map((p) => [p.id, p]));
  const nine = CATALOGUE.filter((c) => !hidden.has(c.id)).map((c) => ({ org: ORG, issued: 0, skills: [], ...c, ...(byId[c.id] || {}) }));
  return [...nine, ...live.filter((p) => !CATALOGUE.some((c) => c.id === p.id))];
}

export default function Home() {
  const [reg, setReg] = useState(null);
  useEffect(() => { fetchPrograms().then(setReg).catch(() => setReg({ programs: [], sample: true })); }, []);
  useEffect(() => { document.title = SITE_TITLE; }, []);
  return (
    <div className="grain">
      <TopNav />
      <SectionRail />
      <Hero reg={reg} />
      <Ticker reg={reg} />
      <How />
      <Tiers />
      <Programs reg={reg} />
      <Stats />
      <Faq />
      <Again reg={reg} />
      <Footer />
    </div>
  );
}

function Hero({ reg }) {
  const { t } = useApp();
  const tot = reg?.totals;
  return (
    <section id="verify" className="relative scroll-mt-16 overflow-hidden">
      <div className="relative mx-auto grid max-w-[1240px] grid-cols-12 gap-x-6 gap-y-12 px-5 pb-14 pt-10 sm:px-8 lg:pb-20 lg:pt-16">
        <div className="col-span-12 lg:col-span-6 xl:col-span-6">
          <Kicker className="rise">{t.heroKicker}</Kicker>
          <h1 className="display display-tight mt-6 text-[clamp(40px,5.8vw,78px)]">
            <span className="rise block" style={{ animationDelay: "80ms" }}>{t.h1a}</span>
            <span className="rise block" style={{ animationDelay: "160ms" }}>{t.h1b}</span>
            <span className="rise block italic" style={{ animationDelay: "240ms" }}><span className="mark">{t.h1c}</span></span>
          </h1>
          <p className="rise mt-7 max-w-[540px] text-[17px] leading-relaxed text-muted" style={{ animationDelay: "320ms" }}>{t.lead}</p>
          <div className="rise mt-8 max-w-[600px]" style={{ animationDelay: "400ms" }}>
            <VerifyForm samples={reg?.samples || []} />
          </div>
        </div>

        <div className="col-span-12 lg:col-span-6">
          <div className="rise lg:mt-6" style={{ animationDelay: "300ms" }}><HeroCarousel /></div>
        </div>

        <div className="col-span-12">
          <div className="grid grid-cols-2 border-y border-line md:grid-cols-4">
            {[
              [tot?.issued, (v) => Math.round(v), t.stats.issued],
              [reg?.programs?.length, (v) => Math.round(v), t.stats.programs],
              [tot?.issued ? (tot.excellence / tot.issued) * 100 : null, (v) => `${Math.round(v)}%`, t.stats.excellence],
              [PASS, (v) => `${Math.round(v)}%`, t.stats.threshold],
            ].map(([v, f, label], i) => (
              <div key={i} className={`py-6 pr-4 ${i % 2 ? "border-l border-line pl-5" : ""} ${i >= 2 ? "border-t border-line md:border-t-0" : ""} ${i === 2 ? "md:border-l md:pl-5" : ""}`}>
                <div className="display num text-[clamp(30px,4vw,48px)] leading-none">{v == null ? <span className="text-faint">—</span> : <CountUp value={v} format={f} />}</div>
                <div className="mt-2 text-[13px] text-muted">{label}</div>
              </div>
            ))}
          </div>
          {reg?.sample && <div className="mt-3 font-mono text-[11px] text-faint">{t.sampleNote}</div>}
        </div>
      </div>
    </section>
  );
}

function Ticker({ reg }) {
  const { lang, t } = useApp();
  const list = season(reg);
  const items = [...list, ...list, ...list].map((p, i) => (
    <span key={i} className="mx-8 inline-flex items-center gap-3 whitespace-nowrap">
      <span className="font-mono text-[12px] text-gold-bright">{p.id}</span>
      <span className="text-[14px] text-white/90">{p.title}</span>
      {p.end && <span className="font-mono text-[12px] text-white/55">{fmtDate(p.end, lang)}</span>}
      {p.apps != null && <span className="font-mono text-[12px] text-white/55">{p.apps} {t.pg.appsN}</span>}
      <span className="text-white/25">/</span>
    </span>
  ));
  return (
    <div className="band overflow-hidden border-y border-white/10 bg-seal py-3.5" aria-hidden>
      <div className="marquee flex w-max">{items}{items}</div>
    </div>
  );
}

function SectionHead({ k, title, lead }) {
  return (
    <Reveal className="max-w-[640px]">
      <h2 className="display text-[clamp(30px,3.8vw,50px)] leading-[1.04]">{title}</h2>
      {lead && <p className="mt-4 text-[16.5px] leading-relaxed text-muted">{lead}</p>}
    </Reveal>
  );
}

function How() {
  const { t } = useApp();
  const icons = [ClipboardCheck, Percent, Award, Send];
  return (
    <section id="how" className="scroll-mt-16 border-b border-line">
      <div className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-28">
        <SectionHead k={t.howKicker} title={t.howTitle} lead={t.howLead} />
        <ol className="relative mt-14 grid gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-4">
          {t.steps.map(([h, d], i) => {
            const I = icons[i];
            return (
              <Reveal as="li" key={h} delay={i * 90} className="group relative bg-surface p-6 transition-colors duration-500 hover:bg-raised lg:p-7">
                <div className="flex items-center justify-between">
                  <span className="grid h-11 w-11 place-items-center rounded-lg bg-seal text-white transition-transform duration-500 ease-out-expo group-hover:-rotate-6"><I size={20} /></span>
                  <span className="display text-[44px] leading-none text-[#6e6e6b]">{i + 1}</span>
                </div>
                <h3 className="mt-6 text-[17px] font-semibold tracking-tight">{h}</h3>
                <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{d}</p>
                {i === 2 && (
                  <div className="mt-5 flex gap-2"><TierBadge tier="excellence" t={t} /><TierBadge tier="completion" t={t} /></div>
                )}
                {i === 3 && <div className="mt-5 inline-block rounded border border-dashed border-line px-2 py-1 font-mono text-[12px] text-seal">WELLOPS-0X96-QHAW</div>}
              </Reveal>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

function Tiers() {
  const { t } = useApp();
  return (
    <section id="tiers" className="scroll-mt-16 border-b border-line bg-surface">
      <div className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-28">
        <SectionHead k={t.tiersKicker} title={t.tiersTitle} lead={t.tiersLead} />
        {/* the threshold line */}
        <Reveal className="mt-14">
          <div className="relative h-14 overflow-hidden rounded-lg border border-line">
            <div className="absolute inset-y-0 left-0 flex w-[90%] items-center bg-steel-soft pl-4 font-mono text-[12px] text-steel">{t.completion} · {t.scoreRange.completion}</div>
            <div className="absolute inset-y-0 right-0 flex w-[10%] items-center justify-center bg-gold-soft font-mono text-[12px] text-[#7a5612]">90+</div>
            <div className="absolute inset-y-0 left-[90%] w-[3px] -translate-x-1/2 bg-gold" />
          </div>
          <div className="relative mt-2 h-5 font-mono text-[11px] text-muted">
            {[0, 25, 50, 75, 90, 100].map((n) => (
              <span key={n} className={`absolute -translate-x-1/2 ${n === 90 ? "font-semibold text-gold" : ""} ${n === 100 ? "-translate-x-full" : ""} ${n === 0 ? "translate-x-0" : ""}`} style={{ left: `${n}%` }}>{n}%</span>
            ))}
          </div>
        </Reveal>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {[["excellence", t.exDesc], ["completion", t.coDesc]].map(([tier, d], i) => (
            <Reveal key={tier} delay={i * 120} className={`relative overflow-hidden rounded-xl border p-7 lg:p-9 ${tier === "excellence" ? "border-gold/40 bg-[linear-gradient(160deg,#fff9ea,#fbf3dd)]" : "border-line bg-raised"}`}>
              <div className="flex items-start justify-between gap-4">
                <TierBadge tier={tier} t={t} size="lg" />
                <span className="display num text-[clamp(30px,3.4vw,44px)] leading-none" style={{ color: tier === "excellence" ? "#a97a22" : "#52606c" }}>{t.scoreRange[tier]}</span>
              </div>
              <div className="display mt-8 text-[clamp(24px,2.6vw,32px)] leading-tight">{t.certOf[tier]}</div>
              <p className="mt-3 max-w-[460px] text-[15px] leading-relaxed text-muted">{d}</p>
              <svg viewBox="0 0 100 100" className="pointer-events-none absolute -bottom-10 -right-10 h-44 w-44 opacity-[.13]" aria-hidden>
                <circle cx="50" cy="50" r="46" fill="none" stroke={tier === "excellence" ? "#a97a22" : "#52606c"} strokeWidth="3" />
                <circle cx="50" cy="50" r="34" fill="none" stroke={tier === "excellence" ? "#a97a22" : "#52606c"} strokeWidth="1.5" />
                <path d="M50 26l6.5 13.2 14.5 2.1-10.5 10.2 2.5 14.5L50 59.2 37 66l2.5-14.5L29 41.3l14.5-2.1z" fill={tier === "excellence" ? "#a97a22" : "#52606c"} />
              </svg>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Programs({ reg }) {
  const { t } = useApp();
  const list = reg ? season(reg) : [];
  return (
    <section id="programs" className="scroll-mt-16 border-b border-line">
      <div className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-28">
        <SectionHead k={t.progKicker} title={t.progTitle} />

        <div className="mt-12">
          {!reg ? <div className="h-40 animate-pulse rounded-xl bg-sunk" /> : <Trainings list={list} t={t} />}
        </div>
      </div>
    </section>
  );
}

/* the season in four numbers, after the list of trainings: one tactile card each, with a thin bar that says
   how much of the whole it is */
function Stats() {
  const { t } = useApp();
  const S = SEASON_TOTALS;
  const cards = [
    [S.programs, (v) => Math.round(v), t.season.programs, 1, "#141413"],
    [S.apps, (v) => Math.round(v), t.season.apps, 1, "#e30613"],
    [S.grads, (v) => Math.round(v), t.season.grads, S.grads / S.apps, "#141413"],
    [S.rate, (v) => `${v.toFixed(1)}%`, t.season.rate, S.rate / 100, "#e30613"],
  ];
  return (
    <section id="stats" className="scroll-mt-24 border-b border-line">
      <div className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8 lg:py-20">
        <Reveal>
          <p className="font-mono text-[11.5px] uppercase tracking-[0.18em] text-faint">{t.season.lead}</p>
          <h2 className="display mt-3 max-w-[760px] text-[clamp(24px,2.6vw,32px)] leading-tight text-ink">{t.season.title}</h2>
        </Reveal>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {cards.map(([v, f, l, share, color], i) => (
            <Reveal key={l} delay={i * 80}>
              <div className="capsule h-full p-5 sm:p-6">
                <p className="display num text-[clamp(32px,3.6vw,48px)] leading-none text-ink"><CountUp value={v} format={f} /></p>
                <p className="mt-2 text-[13.5px] text-muted">{l}</p>
                <div className="mt-5 h-[3px] overflow-hidden rounded-full bg-[#141413]/10" aria-hidden>
                  <div className="capsule-bar h-full rounded-full" style={{ "--w": `${Math.round(share * 100)}%`, background: color }} />
                </div>
              </div>
            </Reveal>
          ))}
        </div>
        <p className="mt-5 max-w-[760px] text-[12.5px] leading-relaxed text-faint">{t.season.note}</p>
      </div>
    </section>
  );
}



function Faq() {
  const { t } = useApp();
  const [open, setOpen] = useState(null);
  return (
    <section id="faq" className="scroll-mt-16 border-b border-line">
      <div className="mx-auto grid max-w-[1240px] gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.4fr] lg:py-28">
        <SectionHead k={t.faqKicker} title={t.faqTitle} />
        <ul className="flex flex-col gap-3">
          {t.faq.map(([q, a], i) => {
            const on = open === i, id = `faq-a-${i}`;
            return (
              <li key={q} className={`capsule ${on ? "is-open" : ""}`}>
                <h3>
                  <button type="button" aria-expanded={on} aria-controls={id} onClick={() => setOpen(on ? null : i)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-[16px] font-medium text-ink sm:px-6 sm:py-5">
                    {q}
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full transition-colors duration-300 ${on ? "bg-[#141413] text-white" : "bg-[#141413]/5 text-ink"}`}>
                      <Plus size={16} aria-hidden className={`transition-transform duration-500 ease-out-expo ${on ? "rotate-45" : ""}`} /></span>
                  </button>
                </h3>
                <div id={id} role="region" aria-label={q} className="grid transition-[grid-template-rows] duration-500 ease-out-expo" style={{ gridTemplateRows: on ? "1fr" : "0fr" }} inert={on ? undefined : ""}>
                  <div className="overflow-hidden"><p className="px-5 pb-5 pr-14 text-[15px] leading-relaxed text-muted sm:px-6">{a}</p></div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

function Again({ reg }) {
  const { t } = useApp();
  return (
    <section className="relative overflow-hidden">
      <div className="relative mx-auto max-w-[820px] px-5 py-20 text-center sm:px-8 lg:py-24">
        <h2 className="display text-[clamp(30px,4vw,52px)] leading-[1.05]">{t.againTitle}</h2>
        <div className="mx-auto mt-8 max-w-[620px] text-left"><VerifyForm big={false} fieldId="cid2" samples={reg?.samples || []} /></div>
      </div>
    </section>
  );
}
