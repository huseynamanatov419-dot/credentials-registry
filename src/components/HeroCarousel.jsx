import { guard } from "../core/specimen.js";
import { useEffect, useRef, useState } from "react";
import { useApp } from "../store.jsx";
import { COURSES, imgUrl, SEASON } from "../content/museum.js";
import SealStamp from "./SealStamp.jsx";

/* The hero's certificate: one real IMechE ASOIU certificate at a time, on a hairline frame with a quiet paper
   shadow. Every 4.5 s it fades to the next program's design. It holds still under the pointer, on focus, in a
   hidden tab and for reduced motion; the small marks below choose one directly. Fixed proportions: nothing
   around it moves. */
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
    tick.current = setTimeout(() => { if (!document.hidden) setI((k) => (k + 1) % n); else setI((k) => k); }, EVERY);
    return () => clearTimeout(tick.current);
  }, [held, calm, i, n]);

  const s = SLIDES[i];
  return (
    <figure className="m-0 mx-auto max-w-[560px]" role="region" aria-roledescription="carousel" aria-label={t.heroShow}
      onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHeld(false)}>
      <div className="paper-sheet relative rounded-[4px] border border-line bg-raised p-2 sm:p-2.5">
        <div className="relative overflow-hidden rounded-[2px]" style={{ aspectRatio: "640 / 452" }}>
          {SLIDES.map((x, k) => (
            <div key={x.code} aria-hidden={k !== i} className="absolute inset-0 transition-opacity duration-[1200ms] ease-in-out" style={{ opacity: k === i ? 1 : 0 }}>
              {x.img ? (
                <img {...guard} src={imgUrl(x.img)} srcSet={`${imgUrl(x.img, true)} 640w, ${imgUrl(x.img)} 1400w`} sizes="(min-width: 1024px) 540px, 92vw"
                  width="1400" height="989" alt={k === i ? `${x.title} · ${x.tier === "excellence" ? m.excellence : m.completion}` : ""}
                  loading={k < 2 ? "eager" : "lazy"} decoding="async" className="specimen block h-full w-full object-cover" />
              ) : (
                <div className="grid h-full w-full place-items-center bg-surface p-[8%] text-center">
                  <div>
                    <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-muted">{m.soon}</p>
                    <p className="display mt-3 text-[clamp(24px,3vw,36px)] leading-tight text-ink">{x.title}</p>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
        <SealStamp turn={i} />
      </div>

      <figcaption className="mt-5 flex items-start justify-between gap-4">
        <div className="min-w-0" aria-live={held ? "polite" : "off"}>
          <div className="truncate text-[15px] font-medium text-ink">{s.title}</div>
          <div className="mt-0.5 text-[13px] text-muted">IMechE ASOIU · {SEASON} · {s.tier ? (s.tier === "excellence" ? m.excellence : m.completion) : m.soon}</div>
        </div>
        <div className="flex shrink-0 items-center gap-0.5 pt-1" role="tablist" aria-label={m.choose}>
          {SLIDES.map((x, k) => (
            <button key={x.code} type="button" role="tab" aria-selected={k === i} aria-label={x.title} onClick={() => setI(k)} className="grid h-8 w-5 place-items-center">
              <span className={`block h-[3px] rounded-full transition-all duration-500 ${k === i ? "w-4 bg-seal" : "w-2 bg-line-strong hover:bg-muted"}`} />
            </button>
          ))}
        </div>
      </figcaption>
    </figure>
  );
}
