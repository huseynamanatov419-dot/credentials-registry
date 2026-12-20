import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ShieldCheck } from "lucide-react";
import { useApp } from "../store.jsx";
import { COURSES, imgUrl, SEASON } from "../content/museum.js";

/* The hero's certificate stand, after a phone's lock-screen wallpaper carousel: one certificate per
   program of the season, the next one peeking out behind it. Every 4.5 s the front sheet dims and slides
   left while the next one comes forward. Pauses under the pointer, on focus, in a hidden tab, and for
   reduced motion. Every sheet is stacked in one fixed box, so nothing around it moves. */
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const EVERY = 4500;
const SLIDES = COURSES.map((c) => {
  const tier = c.tiers.excellence ? "excellence" : c.tiers.completion ? "completion" : null;
  return { code: c.program, title: c.title, tier, img: tier ? c.tiers[tier].img : null };
});

export default function HeroCarousel() {
  const { t } = useApp();
  const m = t.museum;
  const n = SLIDES.length;
  const [i, setI] = useState(0);
  const [held, setHeld] = useState(false);
  const [calm] = useState(() => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const tick = useRef(0);

  useEffect(() => {
    if (held || calm) return;
    const run = () => { clearTimeout(tick.current); tick.current = setTimeout(() => { if (!document.hidden) setI((k) => (k + 1) % n); run(); }, EVERY); };
    run(); return () => clearTimeout(tick.current);
  }, [held, calm, i, n]);

  const go = (d) => setI((k) => (k + d + n) % n);
  const s = SLIDES[i];

  return (
    <div className="relative mx-auto max-w-[560px]" role="region" aria-roledescription="carousel" aria-label={t.heroShow}
      onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHeld(false)}>
      {/* the stand: fixed proportions, sheets stacked inside */}
      <div className="relative" style={{ aspectRatio: "640 / 452", marginRight: "7%" }}>
        {SLIDES.map((x, k) => {
          const o = (k - i + n) % n; // 0 front, 1 next (peeking), n-1 the one leaving
          const role = o === 0 ? "front" : o === 1 ? "next" : o === n - 1 ? "gone" : "rest";
          const tf = { front: "translateX(0) scale(1)", next: "translateX(8%) scale(.93)", gone: "translateX(-9%) scale(.97)", rest: "translateX(8%) scale(.9)" }[role];
          return (
            <figure key={x.code} aria-hidden={role !== "front"} className="hc-sheet absolute inset-0 m-0 overflow-hidden rounded-[6px] bg-white"
              style={{ transform: tf, opacity: role === "front" ? 1 : role === "next" ? 0.6 : 0, zIndex: { front: 3, next: 2, gone: 1, rest: 0 }[role],
                filter: role === "next" ? "brightness(.92) saturate(.85)" : "none",
                transition: `transform .95s ${EASE}, opacity .75s ${EASE}, filter .75s ${EASE}` }}>
              {x.img ? (
                <img src={imgUrl(x.img)} srcSet={`${imgUrl(x.img, true)} 640w, ${imgUrl(x.img)} 1400w`} sizes="(min-width: 1024px) 520px, 92vw"
                  width="1400" height="989" alt={role === "front" ? `${x.title} · ${x.tier === "excellence" ? m.excellence : m.completion}` : ""}
                  loading={k < 2 ? "eager" : "lazy"} decoding="async" className="block h-full w-full object-cover" />
              ) : (
                <div className="grid h-full w-full place-items-center bg-paper p-[8%] text-center">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-gold">{m.soon}</p>
                    <p className="display mt-3 text-[clamp(22px,3vw,34px)] leading-tight text-ink">{x.title}</p>
                    <p className="mx-auto mt-3 max-w-[36ch] text-[13.5px] text-muted">{m.soonLine}</p>
                  </div>
                </div>
              )}
            </figure>
          );
        })}
        <div className="stamp pointer-events-none absolute -right-3 -top-5 z-10 grid h-[72px] w-[72px] place-items-center rounded-full border-[3px] border-ok bg-white/85 text-center font-mono text-[8.5px] font-semibold uppercase leading-tight tracking-[0.12em] text-ok shadow-lg sm:h-[92px] sm:w-[92px] sm:text-[10px]">
          <span><ShieldCheck size={22} className="mx-auto mb-1" />{t.verified}</span>
        </div>
      </div>

      {/* label, dots and arrows: one fixed-height row */}
      <div className="mt-6 flex h-11 items-center justify-between gap-3">
        <div className="min-w-0" aria-live={held ? "polite" : "off"}>
          <div className="truncate text-[14.5px] font-medium text-ink">{s.title}</div>
          <div className="font-mono text-[11px] text-faint">{s.code} · {String(i + 1).padStart(2, "0")}/{String(n).padStart(2, "0")}</div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <div className="hidden items-center gap-1.5 sm:flex" role="tablist" aria-label={m.choose}>
            {SLIDES.map((x, k) => (
              <button key={x.code} type="button" role="tab" aria-selected={k === i} aria-label={x.title} onClick={() => setI(k)}
                className="grid h-6 place-items-center"><span className={`block h-1.5 rounded-full transition-all duration-500 ${k === i ? "w-5 bg-seal" : "w-1.5 bg-line hover:bg-muted"}`} /></button>
            ))}
          </div>
          <button type="button" onClick={() => go(-1)} aria-label={m.prev} className="grid h-10 w-10 place-items-center rounded-full border border-line text-muted transition-colors hover:border-ink hover:text-ink"><ChevronLeft size={18} aria-hidden /></button>
          <button type="button" onClick={() => go(1)} aria-label={m.next} className="grid h-10 w-10 place-items-center rounded-full border border-line text-muted transition-colors hover:border-ink hover:text-ink"><ChevronRight size={18} aria-hidden /></button>
        </div>
      </div>

      {/* progress for the current sheet, then the note on what these are */}
      <div className="mt-3 h-px w-full overflow-hidden bg-line">
        <div key={`${i}-${held}`} className="h-full origin-left bg-gold" style={{ animation: held || calm ? "none" : `hcBar ${EVERY}ms linear both`, transform: held || calm ? "scaleX(0)" : undefined }} />
      </div>
      <p className="mt-3 font-mono text-[11px] text-faint">{t.heroStrip(SEASON, n)}</p>
    </div>
  );
}
