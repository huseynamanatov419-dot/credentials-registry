import { useEffect, useState } from "react";
import { ClipboardCheck, Percent, Award, Send, ShieldCheck, Hash, Ban, FileCheck2, Plus, CalendarDays, Clock3, Layers } from "lucide-react";
import { useApp } from "../store.jsx";
import { programs as fetchPrograms } from "../core/api.js";
import { fmtDate } from "../content/i18n.js";
import { PASS } from "../core/id.js";
import { TopNav, Footer, Kicker, Reveal, CountUp, TierBadge } from "../ui.jsx";
import VerifyForm from "../components/VerifyForm.jsx";
import Certificate from "../components/Certificate.jsx";
import { CATALOGUE, ORG } from "../content/programs.js";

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

/* sample records drawn in the hero: two certificates on a desk */
const HERO_PROG = { title: "WellOps: Subsurface to Surface", org: ORG, instructor: "Madina Jafarova", role: "Chairperson" };
const HERO_A = { id: "WELLOPS-0X96-QHA7", name: "Leyla Məmmədova", score: 96, tier: "excellence", issued: "2026-12-14" };
const HERO_B = { id: "WELLOPS-RRHN-MT7V", name: "Murad Əliyev", score: 84, tier: "completion", issued: "2026-12-14" };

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
          <div className="rise relative mx-auto max-w-[560px] lg:mt-6" style={{ animationDelay: "300ms" }}>
            <div className="absolute inset-x-6 top-10 rotate-[4deg] opacity-90 transition-transform duration-700 ease-out-expo">
              <Certificate cred={HERO_B} program={HERO_PROG} t={t} compact />
            </div>
            <div className="relative rotate-[-2.4deg] transition-transform duration-700 ease-out-expo hover:rotate-0">
              <Certificate cred={HERO_A} program={HERO_PROG} t={t} />
              <div className="stamp absolute -right-3 -top-5 grid h-[72px] w-[72px] place-items-center rounded-full border-[3px] border-ok bg-white/85 text-center font-mono text-[8.5px] sm:h-[92px] sm:w-[92px] sm:text-[10px] font-semibold uppercase leading-tight tracking-[0.12em] text-ok shadow-lg">
                <span><ShieldCheck size={22} className="mx-auto mb-1" />{t.verified}</span>
              </div>
            </div>
            <div className="mt-14 text-center font-mono text-[11px] text-faint">{t.sampleNote.split(":")[0]}</div>
          </div>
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
      <span className="font-mono text-[12px] text-white/55">{p.issued} {t.issuedN}</span>
      <span className="text-white/25">/</span>
    </span>
  ));
  return (
    <div className="overflow-hidden bg-seal py-3.5" aria-hidden>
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
  const { t, lang } = useApp();
  const list = reg ? season(reg) : [];
  return (
    <section id="programs" className="scroll-mt-16 border-b border-line">
      <div className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-28">
        <SectionHead k={t.progKicker} title={t.progTitle} />
        <div className="mt-12 flex flex-col gap-4">
          {!reg && <div className="h-40 animate-pulse rounded-xl bg-sunk" />}
          {list.map((p, i) => (
            <Reveal key={p.id} delay={i * 80}>
              <details className="group rounded-xl border border-line bg-raised transition-shadow duration-500 open:shadow-[0_30px_60px_-40px_rgba(16,50,74,.5)]">
                <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-6 gap-y-3 p-6 lg:p-7 [&::-webkit-details-marker]:hidden">
                  <span className="rounded-md bg-seal px-2.5 py-1 font-mono text-[12px] text-white">{p.id}</span>
                  <span className="display min-w-[240px] flex-1 text-[clamp(20px,2.2vw,27px)] leading-tight">{p.title}</span>
                  <span className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
                    {(p.start || p.end) && <span className="inline-flex items-center gap-1.5"><CalendarDays size={14} />{fmtDate(p.start, lang)} – {fmtDate(p.end, lang)}</span>}
                    {!!p.sessions && <span className="inline-flex items-center gap-1.5"><Layers size={14} />{p.sessions} {t.sessions}</span>}
                    {!!p.hours && <span className="inline-flex items-center gap-1.5"><Clock3 size={14} />{p.hours} {t.hours}</span>}
                    <span className="inline-flex items-center gap-1.5 font-medium text-ink"><Award size={14} />{p.issued} {t.issuedN}</span>
                  </span>
                  <Plus size={20} className="text-muted transition-transform duration-500 ease-out-expo group-open:rotate-45" />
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

function Trust() {
  const { t } = useApp();
  const icons = [FileCheck2, Hash, Ban, ShieldCheck];
  return (
    <section className="relative overflow-hidden bg-seal text-white">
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
