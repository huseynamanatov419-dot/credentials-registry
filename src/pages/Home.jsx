import { useEffect, useState } from "react";
import { ClipboardCheck, Percent, Award, Send, ShieldCheck, Hash, Ban, FileCheck2, Plus, Users, ArrowRight } from "lucide-react";
import { useApp } from "../store.jsx";
import { programs as fetchPrograms } from "../core/api.js";
import { fmtDate } from "../content/i18n.js";
import { PASS } from "../core/id.js";
import { TopNav, Footer, Kicker, Reveal, CountUp, TierBadge } from "../ui.jsx";
import VerifyForm from "../components/VerifyForm.jsx";
import EnvelopeHero from "../components/EnvelopeHero.jsx";
import { CATALOGUE, ORG, SEASON_TOTALS } from "../content/programs.js";
import { COURSES, EXHIBITS } from "../content/museum.js";

/* the season's nine programs, with what the registry knows about each (dates, counts); any program the
   admin adds beyond the nine follows them */
function season(reg) {
  const live = reg?.programs || [];
  const byId = Object.fromEntries(live.map((p) => [p.id, p]));
  const nine = CATALOGUE.map((c) => ({ org: ORG, issued: 0, skills: [], ...c, ...(byId[c.id] || {}) }));
  return [...nine, ...live.filter((p) => !CATALOGUE.some((c) => c.id === p.id))];
}

export default function Home() {
  const [reg, setReg] = useState(null);
  /* the overview draws in the dark palette; leaving the page gives the rest of the site back its own */
  useEffect(() => { document.documentElement.classList.add("theme-dark"); return () => document.documentElement.classList.remove("theme-dark"); }, []);
  useEffect(() => { fetchPrograms().then(setReg).catch(() => setReg({ programs: [], sample: true })); }, []);
  return (
    <div className="grain">
      <TopNav />
      <Hero reg={reg} />
      <Ticker reg={reg} />
      <How />
      <Tiers />
      <Programs reg={reg} />
      <Trust />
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
      <div className="guilloche fade-mask-b pointer-events-none absolute inset-0" />
      <div className="glow-gold pointer-events-none absolute inset-0" />
      <div className="relative mx-auto grid max-w-[1240px] grid-cols-12 gap-x-6 gap-y-12 px-5 pb-14 pt-10 sm:px-8 lg:pb-20 lg:pt-16">
        <div className="col-span-12 lg:col-span-6 xl:col-span-6">
          <Kicker className="rise flex items-center gap-2"><span className="pulse-ring inline-block h-2 w-2 rounded-full bg-ok" />{t.heroKicker}</Kicker>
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
          <div className="rise lg:mt-2" style={{ animationDelay: "300ms" }}><EnvelopeHero /></div>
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
    <div className="ticker overflow-hidden bg-seal py-3.5" aria-hidden>
      <div className="marquee flex w-max">{items}{items}</div>
    </div>
  );
}

function SectionHead({ k, title, lead }) {
  return (
    <Reveal className="max-w-[640px]">
      <Kicker>{k}</Kicker>
      <h2 className="display mt-4 text-[clamp(30px,3.8vw,50px)] leading-[1.04]">{title}</h2>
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
                  <span className="display text-[44px] leading-none text-line">{i + 1}</span>
                </div>
                <h3 className="mt-6 text-[17px] font-semibold tracking-tight">{h}</h3>
                <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{d}</p>
                {i === 2 && (
                  <div className="mt-5 flex gap-2"><TierBadge tier="excellence" t={t} /><TierBadge tier="completion" t={t} /></div>
                )}
                {i === 3 && <div className="mt-5 inline-block rounded border border-dashed border-line px-2 py-1 font-mono text-[12px] text-seal">WELLOPS-0X96-QHA7</div>}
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
            <div className="absolute inset-y-0 right-0 flex w-[10%] items-center justify-center bg-gold-soft font-mono text-[12px] text-gold">90+</div>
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
            <Reveal key={tier} delay={i * 120} className={`relative overflow-hidden rounded-xl border p-7 lg:p-9 ${tier === "excellence" ? "border-gold/40 bg-[linear-gradient(160deg,var(--color-gold-soft),var(--color-raised))]" : "border-line bg-raised"}`}>
              <div className="flex items-start justify-between gap-4">
                <TierBadge tier={tier} t={t} size="lg" />
                <span className="display num text-[clamp(30px,3.4vw,44px)] leading-none" style={{ color: tier === "excellence" ? "var(--color-gold)" : "var(--color-steel)" }}>{t.scoreRange[tier]}</span>
              </div>
              <div className="display mt-8 text-[clamp(24px,2.6vw,32px)] leading-tight">{t.certOf[tier]}</div>
              <p className="mt-3 max-w-[460px] text-[15px] leading-relaxed text-muted">{d}</p>
              <svg viewBox="0 0 100 100" className="pointer-events-none absolute -bottom-10 -right-10 h-44 w-44 opacity-[.13]" aria-hidden>
                <circle cx="50" cy="50" r="46" fill="none" stroke={tier === "excellence" ? "var(--color-gold)" : "var(--color-steel)"} strokeWidth="3" />
                <circle cx="50" cy="50" r="34" fill="none" stroke={tier === "excellence" ? "var(--color-gold)" : "var(--color-steel)"} strokeWidth="1.5" />
                <path d="M50 26l6.5 13.2 14.5 2.1-10.5 10.2 2.5 14.5L50 59.2 37 66l2.5-14.5L29 41.3l14.5-2.1z" fill={tier === "excellence" ? "var(--color-gold)" : "var(--color-steel)"} />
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
  const [open, setOpen] = useState(null);
  const S = SEASON_TOTALS;
  return (
    <section id="programs" className="scroll-mt-16 border-b border-line">
      <div className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-28">
        <SectionHead k={t.progKicker} title={t.progTitle} />

        {/* the season in four numbers */}
        <Reveal className="mt-10">
          <p className="font-mono text-[11.5px] uppercase tracking-[0.18em] text-faint">{t.season.lead}</p>
          <dl className="mt-4 grid grid-cols-2 border-y border-line md:grid-cols-4">
            {[[S.programs, (v) => Math.round(v), t.season.programs], [S.apps, (v) => Math.round(v), t.season.apps], [S.grads, (v) => Math.round(v), t.season.grads], [S.rate, (v) => `${v.toFixed(1)}%`, t.season.rate]].map(([v, f, l], i) => (
              <div key={l} className={`py-5 pr-4 ${i % 2 ? "border-l border-line pl-5" : ""} ${i >= 2 ? "border-t border-line md:border-t-0" : ""} ${i === 2 ? "md:border-l md:pl-5" : ""}`}>
                <dd className="display num text-[clamp(28px,3.4vw,42px)] leading-none"><CountUp value={v} format={f} /></dd>
                <dt className="mt-2 text-[13px] text-muted">{l}</dt>
              </div>
            ))}
          </dl>
        </Reveal>

        <div className="mt-10 flex flex-col gap-3">
          {!reg && <div className="h-40 animate-pulse rounded-xl bg-sunk" />}
          {list.map((p, i) => (
            <Reveal key={p.id} delay={Math.min(i, 5) * 60}>
              <ProgramRow p={p} t={t} open={open === p.id} toggle={() => setOpen(open === p.id ? null : p.id)} />
            </Reveal>
          ))}
        </div>
        <p className="mt-5 text-[12.5px] text-faint">{t.pg.note}</p>
      </div>
    </section>
  );
}

/* one program: a row that opens, smoothly, onto its description, three figures and its sample certificate */
function ProgramRow({ p, t, open, toggle }) {
  const g = t.pg;
  const course = COURSES.find((c) => c.program === p.id);
  const first = EXHIBITS.find((e) => e.course.program === p.id);
  const tiers = course ? Object.keys(course.tiers) : [];
  const gradN = p.grads ? (p.grads.excellence || 0) + (p.grads.completion || 0) : null;
  const type = p.cert === false ? g.noCert : tiers.length ? tiers.map((x) => (x === "excellence" ? "Excellence" : "Participation")).join(" / ") : g.pending;
  const id = `prog-${p.id}`;
  const cards = [
    [g.apps, p.apps ?? "—", p.accepted ? g.accepted(p.accepted) : g.appsN],
    [g.grads, p.cert === false ? "—" : gradN ?? "—", p.cert === false ? g.noCert : gradN != null ? g.split(p.grads.excellence, p.grads.completion) : g.noData],
    [g.type, type, null],
  ];
  return (
    <div className={`rounded-xl border bg-raised transition-[box-shadow,border-color] duration-500 ${open ? "border-line-strong shadow-[0_30px_60px_-40px_rgba(16,50,74,.5)]" : "border-line"}`}>
      <h3>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={toggle}
          className="flex w-full flex-wrap items-center gap-x-6 gap-y-3 p-5 text-left lg:px-7 lg:py-6">
          <span className="w-[104px] shrink-0 rounded-md bg-seal px-2.5 py-1 text-center font-mono text-[12px] text-white">{p.id}</span>
          <span className="display min-w-[220px] flex-1 text-[clamp(19px,2vw,25px)] leading-tight">{p.title}</span>
          <span className="flex items-center gap-5 text-[13px] text-muted">
            {p.apps != null && <span className="inline-flex items-center gap-1.5"><Users size={14} aria-hidden /><b className="num font-semibold text-ink">{p.apps}</b> {g.appsN}</span>}
            <Plus size={20} aria-hidden className={`transition-transform duration-500 ease-out-expo ${open ? "rotate-45" : ""}`} />
          </span>
        </button>
      </h3>
      <div id={id} role="region" aria-label={p.title} className="grid transition-[grid-template-rows] duration-500 ease-out-expo" style={{ gridTemplateRows: open ? "1fr" : "0fr" }} inert={open ? undefined : ""}>
        <div className="overflow-hidden">
          <div className="border-t border-line-soft px-5 pb-6 pt-5 lg:px-7">
            <p className="max-w-[720px] text-[15px] leading-relaxed text-muted">{g.desc[p.id] || p.summary}</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {cards.map(([k, v, sub]) => (
                <div key={k} className="rounded-lg border border-line bg-surface p-4">
                  <div className="text-[12.5px] text-muted">{k}</div>
                  <div className={`mt-1.5 leading-tight text-ink ${typeof v === "number" ? "display num text-[30px]" : "text-[16px] font-semibold"}`}>{v}</div>
                  {sub && <div className="mt-1 text-[12.5px] text-muted">{sub}</div>}
                </div>
              ))}
            </div>
            {first && (
              <a href={`/museum#${first.key}`} onClick={(e) => { e.preventDefault(); history.pushState(null, "", `/museum#${first.key}`); dispatchEvent(new PopStateEvent("popstate")); scrollTo(0, 0); }}
                className="link-u mt-5 inline-flex items-center gap-1.5 text-[14px] font-medium text-seal">{g.see} <ArrowRight size={15} aria-hidden /></a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Trust() {
  const { t } = useApp();
  const icons = [FileCheck2, Hash, Ban, ShieldCheck];
  return (
    <section id="trust" className="band relative scroll-mt-16 overflow-hidden bg-seal text-white">
      <div className="guilloche-dark pointer-events-none absolute inset-0" />
      <div className="relative mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-28">
        <Reveal className="max-w-[640px]">
          <div className="kicker !text-white/55">{t.trustKicker}</div>
          <h2 className="display mt-4 text-[clamp(30px,3.8vw,50px)] leading-[1.04]">{t.trustTitle}</h2>
        </Reveal>
        <div className="mt-14 grid gap-x-10 gap-y-10 md:grid-cols-2">
          {t.trust.map(([h, d], i) => {
            const I = icons[i];
            return (
              <Reveal key={h} delay={i * 90} className="flex gap-5 border-t border-white/15 pt-6">
                <I size={22} className="mt-0.5 shrink-0 text-gold-bright" />
                <div>
                  <h3 className="text-[17px] font-semibold">{h}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-white/70">{d}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Faq() {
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

function Again({ reg }) {
  const { t } = useApp();
  return (
    <section className="relative overflow-hidden">
      <div className="glow-gold pointer-events-none absolute inset-0" />
      <div className="relative mx-auto max-w-[820px] px-5 py-20 text-center sm:px-8 lg:py-24">
        <h2 className="display text-[clamp(30px,4vw,52px)] leading-[1.05]">{t.againTitle}</h2>
        <div className="mx-auto mt-8 max-w-[620px] text-left"><VerifyForm big={false} fieldId="cid2" samples={reg?.samples || []} /></div>
      </div>
    </section>
  );
}
