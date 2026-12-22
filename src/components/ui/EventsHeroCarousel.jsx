import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";

/* A full-bleed photo hero for a section page (prototype on /events): the event photos cross-fade every
   few seconds with a slow push-in, a dark scrim on the left keeps the headline crisp, a frosted pill on the
   right names the event in the current photo, and a strip along the bottom carries the season's figures.
   Reusable: everything it shows comes in through props.
   slides: [{ src, title, kind, date, place, href }]  ·  stats: [{ value, label }] */
const HOLD = 5600, FADE = 1100;

export default function EventsHeroCarousel({ slides = [], kicker, title, emphasis, after = "", lead, primary, secondary, stats = [], labels }) {
  const n = slides.length;
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const timer = useRef(0), start = useRef(0);
  const [tick, setTick] = useState(0); /* restarts the progress bar */

  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)");
    const f = () => setReduced(m.matches); f(); m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  const go = useCallback((k) => { if (n) { setIdx(((k % n) + n) % n); setTick((t) => t + 1); } }, [n]);
  useEffect(() => {
    if (n < 2 || paused || reduced) return undefined;
    start.current = performance.now();
    timer.current = setTimeout(() => go(idx + 1), HOLD);
    return () => clearTimeout(timer.current);
  }, [idx, n, paused, reduced, go, tick]);
  /* the next photo loads while this one is showing */
  useEffect(() => { if (n > 1) { const i = new Image(); i.referrerPolicy = "no-referrer"; i.src = slides[(idx + 1) % n].src; } }, [idx, n, slides]);

  const s = slides[idx];
  return (
    <section aria-roledescription="carousel" aria-label={labels.region}
      className="relative mx-3 mt-3 flex min-h-[82vh] flex-col overflow-hidden rounded-[22px] bg-[#141413] text-white sm:mx-5"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>

      {/* photos: every slide stays mounted, only the active one is visible, so the cross-fade has both ends */}
      <div className="absolute inset-0" aria-hidden>
        {slides.map((sl, i) => (
          <img key={sl.src} src={sl.src} alt="" referrerPolicy="no-referrer" decoding="async" loading={i === 0 ? "eager" : "lazy"}
            className={`ehc-img absolute inset-0 h-full w-full object-cover object-[50%_40%] ${i === idx ? "is-on" : ""} ${reduced ? "is-still" : ""}`}
            style={{ transitionDuration: `${FADE}ms` }} />
        ))}
        {!n && <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_70%_30%,#3a3a37_0%,#141413_70%)]" />}
        {/* left scrim for the words, a light top fade under the nav, and the bottom fade under the figures */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#141413]/90 via-[#141413]/55 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#141413]/75 to-transparent" />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-[1240px] flex-1 flex-col px-6 sm:px-10">
        <div className="grid flex-1 items-center gap-10 py-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <div className="max-w-[620px] rounded-[18px] lg:backdrop-blur-[2px]">
            {kicker && <p className="font-mono text-[11.5px] tracking-[0.14em] text-white/70">{kicker}</p>}
            <h1 className="display mt-4 text-[clamp(38px,5.4vw,72px)] leading-[1.03] tracking-[-0.015em] text-white [text-wrap:balance]">
              {title} <em className="italic">{emphasis}</em>{after}
            </h1>
            {lead && <p className="mt-6 max-w-[520px] text-[17px] leading-relaxed text-white/80">{lead}</p>}
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={primary.href} onClick={primary.onClick}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[14.5px] font-semibold text-[#141413] transition-colors hover:bg-[#dcdcd9]">
                {primary.label}<ArrowDown size={16} aria-hidden />
              </a>
              <a href={secondary.href} onClick={secondary.onClick}
                className="inline-flex h-12 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 text-[14.5px] font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20">
                {secondary.label}<ArrowUpRight size={16} aria-hidden />
              </a>
            </div>
          </div>

          {/* the event in the current photo */}
          {s && (
            <div className="hidden justify-end lg:flex">
              <a key={idx} href={s.href} onClick={s.onClick} aria-live="polite"
                className="ehc-pill group flex max-w-[340px] items-start gap-3 rounded-xl border border-white/20 bg-[#141413]/55 px-4 py-3 backdrop-blur-md transition-colors hover:bg-[#141413]/70">
                <span className="relative mt-1.5 flex h-2 w-2 shrink-0" aria-hidden>
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#e30613] opacity-60 motion-reduce:hidden" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#e30613]" />
                </span>
                <span className="min-w-0">
                  <span className="block font-mono text-[10.5px] tracking-[0.16em] text-white/70">{s.kind}</span>
                  <span className="mt-0.5 block truncate text-[15px] font-semibold text-white">{s.title}</span>
                  <span className="mt-0.5 block font-mono text-[11.5px] text-white/65">{s.date} · {s.place}</span>
                </span>
                <ArrowUpRight size={15} className="mt-1 shrink-0 text-white/60 transition-transform group-hover:-translate-y-px group-hover:translate-x-px" aria-hidden />
              </a>
            </div>
          )}
        </div>

        {/* controls: arrows and one thin bar per photo, the active one filling over its hold time */}
        {n > 1 && (
          <div className="flex items-center gap-3 pb-5">
            <button type="button" onClick={() => go(idx - 1)} aria-label={labels.prev}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/5 text-white backdrop-blur transition-colors hover:bg-white/15"><ChevronLeft size={17} aria-hidden /></button>
            <button type="button" onClick={() => go(idx + 1)} aria-label={labels.next}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/5 text-white backdrop-blur transition-colors hover:bg-white/15"><ChevronRight size={17} aria-hidden /></button>
            <div className="ml-2 flex flex-1 gap-1.5">
              {slides.map((sl, i) => (
                <button key={sl.src} type="button" onClick={() => go(i)} aria-label={labels.show(i + 1, n, sl.title)} aria-current={i === idx ? "true" : undefined}
                  className="group relative h-6 flex-1">
                  <span className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 overflow-hidden rounded-full bg-white/25 group-hover:bg-white/40">
                    <span key={i === idx ? tick + "-" + idx : "x"}
                      className={`block h-full rounded-full bg-white ${i < idx ? "w-full" : i === idx ? (paused || reduced ? "w-full" : "ehc-bar") : "w-0"}`}
                      style={i === idx && !paused && !reduced ? { animationDuration: `${HOLD}ms` } : undefined} />
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* the season in figures */}
        {stats.length > 0 && (
          <dl className="grid grid-cols-2 gap-y-5 border-t border-white/15 py-6 sm:grid-cols-4">
            {stats.map((x) => (
              <div key={x.label} className="flex flex-col items-start sm:items-center">
                <dt className="order-2 mt-1 text-[12.5px] text-white/65">{x.label}</dt>
                <dd className="m-0 font-mono text-[clamp(22px,2.4vw,30px)] font-medium tracking-[-0.01em] text-white">{x.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}
