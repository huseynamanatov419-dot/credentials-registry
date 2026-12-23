import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/* The events on a turning stand, like the museum's season hall: the event in the middle stands forward as the
   full card (hover opens it, as on /events); the others turn toward it, smaller and dimmer. The stand turns by
   itself every few seconds; resting the pointer on a side card brings that card to the middle (as in the museum
   hall), and ← / → , a click on a side card, the arrow keys or a swipe turn it by hand.
   It stops turning while the pointer or keyboard focus is on it, and for visitors who ask for less motion.
   items: [{ key, title, kicker, cover }]  ·  renderMiddle(i) returns the full card for the event in the middle */
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const HOLD = 5200;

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
  /* like the museum hall: resting the pointer on a side card (a short dwell) brings it to the middle. After a turn
     the cards slide under a still pointer, so only a real pointer move may pick again. */
  const dwellT = useRef(0), calm = useRef(0), still = useRef(null), moved = useRef(true);
  const pick = useCallback((k) => {
    clearTimeout(dwellT.current);
    calm.current = performance.now() + 700;
    moved.current = false;
    go(k);
  }, [go]);
  const dwell = (k) => {
    if (performance.now() < calm.current || !moved.current) return;
    clearTimeout(dwellT.current);
    dwellT.current = setTimeout(() => pick(k), 160);
  };
  useEffect(() => () => clearTimeout(dwellT.current), []);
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
      <div className="relative mx-auto overflow-x-clip" style={{ height: h + 30, touchAction: "pan-y" }}
        onPointerDown={(e) => { if (e.pointerType !== "mouse") swipe.current = e.clientX; }}
        onPointerUp={(e) => { if (swipe.current == null) return; const dx = e.clientX - swipe.current; swipe.current = null; if (Math.abs(dx) > 40) go(idx + (dx < 0 ? 1 : -1)); }}
        onPointerCancel={() => { swipe.current = null; }}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          const p = still.current;
          if (!moved.current && p && Math.hypot(e.clientX - p[0], e.clientY - p[1]) > 6) moved.current = true;
          if (moved.current) still.current = [e.clientX, e.clientY];
        }}
        onPointerLeave={() => clearTimeout(dwellT.current)}>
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
                  <button type="button" tabIndex={-1} onClick={() => pick(k)} aria-label={it.title} aria-hidden={mid ? true : undefined}
                    onPointerEnter={(ev) => { if (ev.pointerType === "mouse" && !mid) dwell(k); }}
                    onPointerLeave={() => clearTimeout(dwellT.current)}
                    className="relative block w-full overflow-hidden rounded-[18px] bg-[#141413] text-left text-white shadow-[0_30px_60px_-36px_rgba(20,20,19,.55)]" style={{ height: h }}>
                    {it.cover && <img src={it.cover} alt="" referrerPolicy="no-referrer" loading="lazy" className="absolute inset-0 h-full w-full object-cover object-[50%_40%]" />}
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
