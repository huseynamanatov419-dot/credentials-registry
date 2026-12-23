import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/* The events on a turning stand, like the museum's season hall: the event in the middle stands forward as the
   full card (hover opens it, as on /events); the others turn toward it, smaller and dimmer. The stand turns by
   itself every few seconds; resting the pointer on the left or right side keeps it turning that way until the
   pointer leaves; ← / → , a click on a side card, the arrow keys or a swipe turn it by hand.
   It stops turning while the pointer or keyboard focus is on it, and for visitors who ask for less motion.
   items: [{ key, title, kicker, cover }]  ·  renderMiddle(i) returns the full card for the event in the middle */
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const HOLD = 5200;
const SPIN = 1100; /* one card per this many ms while the pointer rests on a side */

export default function EventsStand({ items, renderMiddle, labels }) {
  const n = items.length;
  const [idx, setIdx] = useState(0);
  const [w, setW] = useState(380);
  const [held, setHeld] = useState(false);
  const [reduced, setReduced] = useState(false);
  const swipe = useRef(null), timer = useRef(0);
  /* the full card appears only once the stand has stopped turning: it measures itself on mount, and a card
     measured mid-turn (still scaled) would open with the wrong shape */
  const [settled, setSettled] = useState(0);
  useEffect(() => { const t = setTimeout(() => setSettled(idx), reduced ? 0 : 860); return () => clearTimeout(t); }, [idx, reduced]);

  useEffect(() => {
    const f = () => setW(innerWidth < 640 ? Math.min(330, innerWidth - 48) : innerWidth < 1024 ? 340 : 390);
    f(); addEventListener("resize", f); return () => removeEventListener("resize", f);
  }, []);
  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)");
    const f = () => setReduced(m.matches); f(); m.addEventListener("change", f); return () => m.removeEventListener("change", f);
  }, []);
  const go = useCallback((k) => setIdx(((k % n) + n) % n), [n]);
  /* resting the pointer on the left or right side of the stand keeps it turning that way, one card at a time,
     for as long as the pointer stays there; over the middle card it holds still, so the card can be opened */
  const [side, setSide] = useState(0);
  const stage = useRef(null);
  const sideOf = (clientX) => {
    const el = stage.current; if (!el) return 0;
    const r = el.getBoundingClientRect(), dx = clientX - (r.left + r.width / 2);
    return Math.abs(dx) < w / 2 + 8 ? 0 : Math.sign(dx);
  };
  /* the side cards reach past the stage's box, so the pointer is watched on the window: anywhere in the stage's
     height band, left or right of the middle card, counts; leaving the band or the window stops the turning */
  useEffect(() => {
    let last = null;
    const check = () => {
      const el = stage.current; if (!el || !last) return setSide(0);
      const r = el.getBoundingClientRect();
      setSide(last[1] >= r.top && last[1] <= r.bottom ? sideOf(last[0]) : 0);
    };
    const move = (e) => { if (e.pointerType !== "mouse") return; last = [e.clientX, e.clientY]; check(); };
    const out = (e) => { if (!e.relatedTarget) { last = null; setSide(0); } };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("scroll", check, { passive: true });
    document.addEventListener("pointerout", out);
    window.addEventListener("blur", out);
    return () => {
      window.removeEventListener("pointermove", move); window.removeEventListener("scroll", check);
      document.removeEventListener("pointerout", out); window.removeEventListener("blur", out);
    };
  }, [w]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!side || n < 2) return undefined;
    const t = setTimeout(() => go(idx + side), SPIN);
    return () => clearTimeout(t);
  }, [side, idx, n, go]);
  useEffect(() => {
    if (n < 2 || held || reduced) return undefined;
    timer.current = setTimeout(() => go(idx + 1), HOLD);
    return () => clearTimeout(timer.current);
  }, [idx, held, reduced, n, go]);

  const h = 570;
  const reach = w < 340 ? 1 : 2;
  const near = w * 0.98 + 34, step = w * 0.66;
  const pad = (x) => String(x).padStart(2, "0");

  return (
    <div className="select-none" role="group" aria-roledescription="carousel" aria-label={labels.region}
      onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHeld(false); }}
      onKeyDown={(e) => { if (e.key === "ArrowRight") go(idx + 1); else if (e.key === "ArrowLeft") go(idx - 1); }}>
      <div ref={stage} className="relative mx-auto overflow-x-clip" style={{ height: h + 30, touchAction: "pan-y" }}
        onPointerDown={(e) => { if (e.pointerType !== "mouse") swipe.current = e.clientX; }}
        onPointerUp={(e) => { if (swipe.current == null) return; const dx = e.clientX - swipe.current; swipe.current = null; if (Math.abs(dx) > 40) go(idx + (dx < 0 ? 1 : -1)); }}
        onPointerCancel={() => { swipe.current = null; }}
>
        <ul className="absolute inset-0">
          {items.map((it, k) => {
            let o = k - idx;
            if (o > n / 2) o -= n; else if (o < -n / 2) o += n; /* the shorter way round */
            const a = Math.abs(o), mid = o === 0, shown = a <= reach;
            const x = mid ? 0 : Math.sign(o) * (near + (a - 1) * step);
            /* the middle card has no scale or turn, so the full card inside measures itself true; each side card carries
               its own perspective, so the stacking order (z-index) keeps the middle card in front */
            const tf = mid ? "translateX(-50%)" : `translateX(calc(-50% + ${x}px)) perspective(1400px) translateZ(${-140 * a}px) rotateY(${o < 0 ? 18 : -18}deg) scale(${a === 1 ? 0.9 : 0.8})`;
            return (
              <li key={it.key} className="absolute left-1/2 top-0" aria-hidden={mid ? undefined : true} style={{
                width: w, transform: tf, zIndex: 20 - a, opacity: shown ? (mid ? 1 : a === 1 ? 0.62 : 0.32) : 0,
                pointerEvents: shown ? "auto" : "none", transformOrigin: "50% 50%",
                transition: reduced ? "none" : `transform .8s ${EASE}, opacity .55s ${EASE}`,
              }}>
                {mid && settled === idx ? renderMiddle(k) : (
                  <button type="button" tabIndex={-1} onClick={() => go(k)} aria-label={it.title} aria-hidden={mid ? true : undefined}

                    className="relative block w-full overflow-hidden rounded-[18px] bg-[#141413] text-left text-white shadow-[0_30px_60px_-36px_rgba(20,20,19,.55)]" style={{ height: h }}>
                    {it.cover && <img src={it.cover} alt="" referrerPolicy="no-referrer" loading="lazy" className="absolute inset-0 h-full w-full object-cover object-[50%_40%]"
                      style={it.coverFit === "contain" ? { objectFit: "contain", objectPosition: "50% 55%", background: `linear-gradient(rgba(20,20,19,.5),rgba(20,20,19,.5)), center / cover no-repeat url("${it.backdrop || it.cover}")` } : undefined} />}
                    <span className="absolute inset-0 bg-gradient-to-b from-[#141413]/80 via-[#141413]/10 to-[#141413]/55" />
                    <span className="absolute inset-x-0 top-0 p-6">
                      <span className="display block text-[24px] leading-[1.15]">{it.title}</span>
                      <span className="mt-2 block font-mono text-[11px] tracking-[0.1em] text-white/70">{it.kicker}</span>
                    </span>
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      {n > 1 && (
        <div className="mt-6 flex items-center justify-center gap-4">
          <Arrow dir={-1} label={labels.prev} onClick={() => go(idx - 1)} />
          <span className="min-w-[64px] text-center font-mono text-[12px] tracking-[0.18em] text-muted" aria-live="polite">{pad(idx + 1)} / {pad(n)}</span>
          <Arrow dir={1} label={labels.next} onClick={() => go(idx + 1)} />
        </div>
      )}
    </div>
  );
}

function Arrow({ dir, label, onClick }) {
  const I = dir < 0 ? ChevronLeft : ChevronRight;
  return (
    <button type="button" onClick={onClick} aria-label={label}
      className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white text-ink transition-colors duration-200 hover:border-ink hover:bg-ink hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
      <I className="h-5 w-5" aria-hidden />
    </button>
  );
}
