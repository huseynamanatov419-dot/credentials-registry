import { guard } from "../../core/specimen.js";
import { useEffect, useRef, useState } from "react";
import { imgUrl } from "../../content/museum.js";

/* The turning stand: every exhibit on one circle. The exhibit in the middle stands forward, larger and
   lit; the rest turn toward it and dim. Hovering a card (after a short dwell), clicking it, focusing it
   or swiping brings it to the middle, and the big frame above follows. No scrollbar: cards are placed
   with transforms only. */
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

export default function Carousel({ items, active, onPick, onOpen, m }) {
  const n = items.length;
  const [target, setTarget] = useState(active);
  const [w, setW] = useState(220);
  const hover = useRef(0);
  const calm = useRef(0);
  const swipe = useRef(null);
  const still = useRef(null); // where the cursor was when the stand last turned
  const moved = useRef(true);

  useEffect(() => setTarget(active), [active]);
  useEffect(() => {
    const f = () => setW(innerWidth < 640 ? 150 : innerWidth < 1024 ? 190 : 220);
    f(); addEventListener("resize", f); return () => removeEventListener("resize", f);
  }, []);
  useEffect(() => () => clearTimeout(hover.current), []);

  const pick = (k) => {
    k = ((k % n) + n) % n;
    clearTimeout(hover.current);
    if (k === target) return;
    calm.current = performance.now() + 650;
    moved.current = false; // cards now slide under a still cursor: only a real move may pick again
    setTarget(k); onPick(k);
  };
  const dwell = (k) => {
    if (performance.now() < calm.current || !moved.current) return;
    clearTimeout(hover.current);
    hover.current = setTimeout(() => pick(k), 140);
  };

  const reach = w < 180 ? 2 : 3;
  const near = w * (1.22 / 2 + 0.88 / 2) + 18; // centre-to-centre, middle card to its neighbour
  const step = w * 0.88 * 0.92 + 16;
  const h = Math.round(w * (452 / 640));

  return (
    <div
      className="carousel relative mx-auto mt-10 select-none"
      style={{ height: Math.round(h * 1.22) + 70, perspective: 1200, touchAction: "pan-y" }}
      onPointerDown={(e) => { if (e.pointerType !== "mouse") swipe.current = e.clientX; }}
      onPointerUp={(e) => {
        if (swipe.current == null) return;
        const dx = e.clientX - swipe.current; swipe.current = null;
        if (Math.abs(dx) > 36) pick(target + (dx < 0 ? 1 : -1));
      }}
      onPointerCancel={() => { swipe.current = null; }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const p = still.current;
        if (!moved.current && p && Math.hypot(e.clientX - p[0], e.clientY - p[1]) > 6) moved.current = true;
        if (moved.current) still.current = [e.clientX, e.clientY];
      }}
      onPointerLeave={() => clearTimeout(hover.current)}
    >
      <ul aria-label={m.choose} className="absolute inset-0" style={{ transformStyle: "preserve-3d" }}>
        {items.map((e, k) => {
          let o = k - target;
          if (o > n / 2) o -= n; else if (o < -n / 2) o += n; // the shorter way round
          const a = Math.abs(o), mid = o === 0, shown = a <= reach;
          const x = mid ? 0 : Math.sign(o) * (near + (a - 1) * step);
          const tf = `translateX(calc(-50% + ${x}px)) translateY(-50%) rotateY(${mid ? 0 : o < 0 ? 18 : -18}deg) scale(${mid ? 1.22 : 0.88})`;
          const label = `${e.course.title} · ${!e.tier ? m.soon : e.tier === "excellence" ? m.excellence : m.completion}`;
          return (
            <li key={e.key} className="absolute left-1/2 top-1/2" style={{
              width: w, transform: tf, zIndex: 20 - a, opacity: shown ? (mid ? 1 : 0.65 - (a - 1) * 0.12) : 0,
              pointerEvents: shown ? "auto" : "none", transition: `transform .75s ${EASE}, opacity .5s ${EASE}`,
            }}>
              <button type="button" aria-label={label} aria-current={mid} tabIndex={shown ? 0 : -1}
                onPointerEnter={(ev) => ev.pointerType === "mouse" && dwell(k)}
                onClick={() => (k === target ? onOpen?.() : pick(k))} onFocus={(ev) => ev.target.matches(":focus-visible") && pick(k)}
                className={`ccard block w-full rounded-[3px] p-[5px] ${mid ? "is-mid" : ""}`}>
{e.img ? (
                  <img {...guard} src={imgUrl(e.img, true)} alt="" width="640" height="452" loading="lazy"
                    className="specimen block w-full rounded-[1px] object-cover" style={{ aspectRatio: "640 / 452" }} />
                ) : (
                  <span className="grid w-full place-items-center bg-[#f7f2e6] px-3 text-center" style={{ aspectRatio: "640 / 452" }}>
                    <span>
                      <span className="block font-mono text-[9px] uppercase tracking-[0.2em] text-[#8c6d32]">{m.soon}</span>
                      <span className="display mt-1 block text-[15px] leading-tight text-[#2a2418]">{e.course.title}</span>
                    </span>
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="pointer-events-none absolute inset-x-0 bottom-0 text-center font-mono text-[10.5px] uppercase tracking-[0.2em] text-[#6f6a5e] sm:hidden">{m.swipe}</p>
    </div>
  );
}
