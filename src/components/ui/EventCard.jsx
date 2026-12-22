import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";

/* An event card that never moves its photo: a fixed 4:3 frame on top, the words and figures below it.
   Hovering only brings up the ← / → arrows; the photo keeps its size and framing in every state.
   Framing: wide room shots are framed around the middle (focal, default 50% 40%) so the people stay in and
   the ceiling stays out; tall photos are framed higher (50% 28%) so heads are never cut. */
export default function EventCard({ title, kicker, synopsis, stats = [], scenes = [], showCount = false, focal, href, onMore, moreLabel, labels }) {
  const n = scenes.length;
  const [idx, setIdx] = useState(0);
  const [fading, setFading] = useState(false);
  const [shown, setShown] = useState(0);
  const [tall, setTall] = useState({});
  const timer = useRef(0), touch = useRef(null);
  const step = useCallback((d) => {
    if (n < 2) return;
    const t = (((idx + d) % n) + n) % n;
    setIdx(t); setFading(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { setShown(t); requestAnimationFrame(() => setFading(false)); }, 160);
  }, [idx, n]);
  useEffect(() => () => clearTimeout(timer.current), []);
  /* the next picture loads before it is asked for */
  useEffect(() => { if (n > 1) { const s = scenes[(idx + 1) % n]; if (s) { const i = new Image(); i.referrerPolicy = "no-referrer"; i.src = s.src; } } }, [idx, n, scenes]);

  const s = scenes[Math.min(shown, n - 1)];
  const pos = tall[shown] ? "50% 28%" : focal || "50% 40%";
  const card = stats.filter((x) => !x.restOnly).slice(0, 3);
  const open = (e) => { if (onMore) { e.preventDefault(); onMore(); } };

  return (
    <article className="group/card relative flex h-full flex-col overflow-hidden rounded-[18px] border border-line bg-white shadow-[0_18px_40px_-30px_rgba(20,20,19,.45)] transition-shadow duration-300 hover:shadow-[0_26px_50px_-28px_rgba(20,20,19,.55)]">
      <div className="relative aspect-[4/3] shrink-0 overflow-hidden bg-[#141413]"
        onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - (touch.current ?? 0); touch.current = null; if (Math.abs(d) > 40) step(d < 0 ? 1 : -1); }}>
        {s && (
          <img key={shown} src={s.src} alt={s.alt} width="1600" height="1200" loading="lazy" decoding="async" draggable={false}
            referrerPolicy={s.remote ? "no-referrer" : undefined}
            onLoad={(e) => { const im = e.currentTarget; if (im.naturalHeight > im.naturalWidth * 1.02) setTall((m) => (m[shown] ? m : { ...m, [shown]: true })); }}
            style={{ objectPosition: pos }}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-150 ease-out ${fading ? "opacity-0" : "opacity-100"}`} />
        )}
        {showCount && n > 1 && (
          <span className="absolute right-2.5 top-2.5 rounded-full bg-[#141413]/55 px-2 py-0.5 font-mono text-[11px] tracking-[0.1em] text-white backdrop-blur" aria-hidden>
            {String(idx + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
          </span>
        )}
        {n > 1 && (
          <>
            <Arrow dir={-1} label={labels.prev} onClick={() => step(-1)} className="left-2.5" />
            <Arrow dir={1} label={labels.next} onClick={() => step(1)} className="right-2.5" />
          </>
        )}
      </div>

      <div className="flex flex-1 flex-col px-5 pb-5 pt-4">
        <p className="font-mono text-[11px] tracking-[0.1em] text-seal">{kicker}</p>
        <h3 className="display mt-1.5 text-[21px] leading-[1.15] text-ink [text-wrap:balance]">
          <a href={href} onClick={open} className="outline-none after:absolute after:inset-0 focus-visible:underline">{title}</a>
        </h3>
        {synopsis && <p className="mt-2 line-clamp-2 text-[14px] leading-snug text-muted">{synopsis}</p>}
        {card.length > 0 && (
          <dl className="mt-4 grid grid-cols-3 gap-px overflow-hidden rounded-[10px] border border-line bg-line">
            {card.map((x) => (
              <div key={x.label} className="flex min-w-0 flex-col bg-raised px-2.5 py-2">
                <dt className="order-2 truncate text-[11px] text-muted">{x.label}</dt>
                <dd className="m-0 truncate font-mono text-[15px] font-medium text-ink">{x.value}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className="mt-auto pt-4">
          <a href={href} onClick={open}
            className="relative z-10 inline-flex h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-[13.5px] font-semibold text-white transition-colors hover:bg-seal">
            {moreLabel}<ArrowRight size={15} aria-hidden />
          </a>
        </div>
      </div>
    </article>
  );
}

function Arrow({ dir, label, onClick, className }) {
  const I = dir < 0 ? ChevronLeft : ChevronRight;
  return (
    <button type="button" onClick={onClick} aria-label={label}
      className={`absolute top-1/2 z-10 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-[#141413]/45 text-white opacity-0 backdrop-blur transition-opacity duration-200 hover:bg-[#141413]/70 focus-visible:opacity-100 group-hover/card:opacity-100 [@media(hover:none)]:opacity-100 ${className}`}>
      <I className="h-4 w-4" aria-hidden />
    </button>
  );
}
