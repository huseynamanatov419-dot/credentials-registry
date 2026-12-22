import { useEffect } from "react";
import { ArrowRight } from "lucide-react";
import VerifyForm from "../../components/VerifyForm.jsx";
import { EVENTS, ORBIT } from "../../data/chapterContent.js";
import { ChapterNav, ChapterFooter, Head, More, Events, SW, useChapter, link } from "./parts.jsx";

/* ---------- the drawing in the middle: a spur gear with a turbine rotor inside, drawn as a technical sheet ---------- */
const TEETH = 36, RO = 150, RI = 138;
const gearPath = (() => {
  const w = (2 * Math.PI) / TEETH, p = (r, a) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
  let d = "";
  for (let i = 0; i < TEETH; i++) {
    const a = i * w;
    d += `${i ? "L" : "M"}${p(RI, a)} L${p(RO, a + w * 0.18)} L${p(RO, a + w * 0.44)} L${p(RI, a + w * 0.62)} `;
    d += `A${RI} ${RI} 0 0 1 ${p(RI, a + w)} `;
  }
  return d + "Z";
})();
/* curved rotor blades between the hub and the rim */
const BLADES = Array.from({ length: 14 }, (_, i) => {
  const a = (i * 2 * Math.PI) / 14, r1 = 40, r2 = 112, s = 0.55;
  const x1 = r1 * Math.cos(a), y1 = r1 * Math.sin(a), x2 = r2 * Math.cos(a + s), y2 = r2 * Math.sin(a + s);
  const cx = 86 * Math.cos(a + 0.05), cy = 86 * Math.sin(a + 0.05);
  return `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
});
const TICKS = Array.from({ length: 72 }, (_, i) => i * 5);

function Gear({ label, className = "" }) {
  return (
    <svg viewBox="-200 -200 400 400" role="img" aria-label={label} className={className}>
      {/* reference circle and angle ticks: fixed, like the frame of a drawing */}
      <circle r="186" fill="none" stroke="#b3b3ae" strokeWidth="0.8" strokeDasharray="2 5" />
      {TICKS.map((d) => {
        const major = d % 90 === 0, mid = d % 30 === 0, a = (d * Math.PI) / 180, r1 = 172, r2 = major ? 196 : mid ? 182 : 177;
        return <line key={d} x1={r1 * Math.cos(a)} y1={r1 * Math.sin(a)} x2={r2 * Math.cos(a)} y2={r2 * Math.sin(a)} stroke={major ? "#e30613" : "#8f8f8b"} strokeWidth={major ? 1.4 : 0.7} />;
      })}
      {/* the part itself turns slowly */}
      <g className="gear-spin">
        <path d={gearPath} fill="#ffffff" stroke="#141413" strokeWidth="1.3" strokeLinejoin="round" />
        <circle r="124" fill="none" stroke="#141413" strokeWidth="1" />
        <circle r="116" fill="none" stroke="#c6c6c2" strokeWidth="0.8" />
        {Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return <circle key={i} cx={130 * Math.cos(a)} cy={130 * Math.sin(a)} r="2.6" fill="none" stroke="#141413" strokeWidth="0.9" />; })}
        {BLADES.map((d, i) => <path key={i} d={d} fill="none" stroke="#141413" strokeWidth="1.1" strokeLinecap="round" />)}
        <circle r="40" fill="#ffffff" stroke="#141413" strokeWidth="1.2" />
        <circle r="26" fill="#141413" />
        <rect x="-4" y="-30" width="8" height="8" fill="#ffffff" />
        <circle r="9" fill="#dcdcd9" />
      </g>
      {/* red centre lines and crosshair, fixed */}
      <g stroke="#e30613" strokeWidth="1" fill="none">
        <line x1="-200" y1="0" x2="-150" y2="0" strokeDasharray="10 3 2 3" />
        <line x1="150" y1="0" x2="200" y2="0" strokeDasharray="10 3 2 3" />
        <line x1="0" y1="-200" x2="0" y2="-150" strokeDasharray="10 3 2 3" />
        <line x1="0" y1="150" x2="0" y2="200" strokeDasharray="10 3 2 3" />
        <circle r="5" />
        <line x1="-12" y1="0" x2="12" y2="0" /><line x1="0" y1="-12" x2="0" y2="12" />
      </g>
      {/* dimension call-outs */}
      <g fontFamily="JetBrains Mono, monospace" fontSize="9" letterSpacing="0.6">
        <line x1="-106" y1="-106" x2="-150" y2="-150" stroke="#e30613" strokeWidth="0.8" />
        <line x1="-150" y1="-150" x2="-196" y2="-150" stroke="#e30613" strokeWidth="0.8" />
        <text x="-196" y="-155" fill="#e30613">Ø 300</text>
        <text x="196" y="168" textAnchor="end" fill="#4a4a48">Z 36 · M 8.3</text>
      </g>
    </svg>
  );
}

/* ---------- the seal badge: chapter name running round a red mark ---------- */
function Seal({ text }) {
  const run = text.repeat(2);
  return (
    <div aria-hidden className="relative h-[112px] w-[112px]">
      <svg viewBox="0 0 120 120" className="seal-spin h-full w-full">
        <defs><path id="seal-ring" d="M60 60 m-46 0 a46 46 0 1 1 92 0 a46 46 0 1 1 -92 0" /></defs>
        <circle cx="60" cy="60" r="58" fill="#ffffff" stroke="rgba(20,20,19,.12)" />
        <text fontFamily="JetBrains Mono, monospace" fontSize="8.6" letterSpacing="1.4" fill="#141413">
          <textPath href="#seal-ring" textLength="289" lengthAdjust="spacing">{run}</textPath>
        </text>
      </svg>
      <svg viewBox="0 0 24 24" className="absolute left-1/2 top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2">
        <path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z" fill="#e30613" />
      </svg>
    </div>
  );
}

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
function OrbitHero() {
  const { c, lang } = useChapter();
  const h = c.home;
  return (
    <section aria-labelledby="hero-t" className="relative mx-auto max-w-[1240px] px-5 sm:px-8">
      <div className="absolute right-5 top-4 hidden sm:right-8 sm:block lg:top-8"><Seal text={h.seal} /></div>

      <div className="mx-auto max-w-[1040px] pt-10 text-center sm:pt-16">
        <h1 id="hero-t" className="display text-[clamp(38px,5.8vw,80px)] [text-wrap:balance] font-bold leading-[1.0] tracking-[-0.03em] text-ink">
          <span className="block">{h.line1}</span><span className="block">{h.line2}</span>
        </h1>
        <p className="mx-auto mt-6 max-w-[560px] text-[17px] leading-relaxed text-muted">{h.lead}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a href="/events" onClick={link("/events")} className="group inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 text-[14.5px] font-semibold text-white transition-colors hover:bg-[#2a2a28]">
            {h.events}<ArrowRight size={17} strokeWidth={SW} aria-hidden className="transition-transform group-hover:translate-x-0.5" /></a>
          <a href="/verify" onClick={link("/verify")} className="inline-flex h-12 items-center rounded-full border border-black/15 bg-white px-6 text-[14.5px] font-semibold text-ink transition-colors hover:border-ink">{h.verify}</a>
        </div>
      </div>

      {/* wide screens: the gear in the middle and six cards circling it; hovering stops the turn */}
      <div className="orbit-stage relative mx-auto mt-6 hidden aspect-square w-[min(640px,100%)] md:block" style={{ containerType: "inline-size" }}>
        <span aria-hidden className="absolute inset-[7%] rounded-full border border-dashed border-line-strong/70" />
        <Gear label={h.gear} className="absolute left-1/2 top-1/2 w-[54%] -translate-x-1/2 -translate-y-1/2" />
        <ul aria-label={h.figures} className="orbit-ring absolute inset-0">
          {ORBIT.map((item, i) => (
            <li key={item.value} className="absolute left-1/2 top-1/2" style={{ transform: `rotate(${i * 60 - 90}deg) translateX(43cqw) rotate(${90 - i * 60}deg)` }}>
              <div className="-translate-x-1/2 -translate-y-1/2"><div className="orbit-card"><StatCard item={item} lang={lang} /></div></div>
            </li>
          ))}
        </ul>
      </div>

      {/* narrow screens: the gear, then the same six figures in a grid */}
      <div className="mt-10 md:hidden">
        <Gear label={h.gear} className="mx-auto w-[78%] max-w-[340px]" />
        <ul aria-label={h.figures} className="mt-8 grid grid-cols-2 gap-3">
          {ORBIT.map((item) => <li key={item.value} className="[&>div]:w-full"><StatCard item={item} lang={lang} /></li>)}
        </ul>
      </div>

      <div className="mt-8 flex flex-col gap-2 border-t border-line py-5 text-[12.5px] text-muted sm:flex-row sm:items-center sm:justify-between">
        <span>{h.trust}</span>
        <span className="font-mono text-[11px] tracking-[0.16em] text-faint">{h.mark}</span>
      </div>
      <p className="-mt-2 pb-2 font-mono text-[10.5px] tracking-[0.06em] text-faint">{h.placeholderNote}</p>
    </section>
  );
}

/* one upcoming event first, then the two most recent trainings */
const FEATURED = [...EVENTS.filter((e) => e.when === "upcoming").slice(0, 1), ...EVENTS.filter((e) => e.when === "past").slice(0, 2)];

export default function ChapterHome() {
  const { c } = useChapter();
  const h = c.home;
  useEffect(() => { document.title = c.title; }, [c.title]);
  return (
    <>
      <ChapterNav />
      <main id="main">
        <OrbitHero />

        <section aria-labelledby="featured-t" className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-24">
          <Head kicker={h.featured.kicker} title={h.featured.title} id="featured-t" action={<More to="/events">{h.featured.all}</More>} />
          <div className="mt-8"><Events events={FEATURED} chips={false} /></div>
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
      <ChapterFooter />
    </>
  );
}
