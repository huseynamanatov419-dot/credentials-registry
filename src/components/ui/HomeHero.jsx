import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";

/* The home page's opening screen, in the same frame as the /events hero but with one still photograph: the
   Institution's headquarters at One Birdcage Walk, Westminster, seen from the street. The building sits on the
   right; the motto sits on the left over a dark scrim. The drawing marks over the photo are the chapter's own
   language: a callout on the tower and a dimension line under the facade, drawn in as the page opens, the way
   the camshaft drawing further down the page is dimensioned. The photo leans a few pixels with the pointer.
   Everything it shows comes in through props. */

const IMG = { w: 1920, h: 1082, pos: [0.72, 0.08] }; /* the photo's shape (marks are in this 1920-wide space; the file is 2560 wide) and its object-position */
/* marks in photo pixels */
const TOWER = [1408, 150], LABEL = [860, 380]; /* the tower's dormer, and where the callout's words begin */
const AIM = [1395, 470]; /* where the hand-drawn arrow from the place card lands: the body of the tower */

function useCover(ref) {
  const [box, setBox] = useState(null);
  useEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const f = () => {
      const W = el.clientWidth, H = el.clientHeight, s = Math.max(W / IMG.w, H / IMG.h);
      setBox({ W, H, s, ox: (W - IMG.w * s) * IMG.pos[0], oy: (H - IMG.h * s) * IMG.pos[1] });
    };
    f(); const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect();
  }, [ref]);
  return box;
}

function useClock(zones) {
  const fmt = (tz) => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: tz }).format(new Date());
  const [t, setT] = useState(() => zones.map(fmt));
  useEffect(() => { const id = setInterval(() => setT(zones.map(fmt)), 15000); return () => clearInterval(id); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return t;
}

function CountUp({ to, suffix = "", reduced }) {
  const [v, setV] = useState(reduced ? to : 0);
  useEffect(() => {
    if (reduced) { setV(to); return undefined; }
    let raf = 0; const t0 = performance.now(), D = 1600;
    const step = (t) => { const k = Math.min(1, (t - t0) / D); setV(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf);
  }, [to, reduced]);
  return <>{v.toLocaleString("en-US")}{suffix}</>;
}

export default function HomeHero({ kicker, line1, line2, lead, primary, secondary, stats = [], place, note, clocks }) {
  const stage = useRef(null), lean = useRef(null), pill = useRef(null);
  const box = useCover(stage);
  const [reduced, setReduced] = useState(false);
  const times = useClock(clocks.map((c) => c.tz));
  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)");
    const f = () => setReduced(m.matches); f(); m.addEventListener("change", f); return () => m.removeEventListener("change", f);
  }, []);
  /* the photo leans a little toward the pointer */
  useEffect(() => {
    const el = stage.current; if (!el || reduced) return undefined;
    const move = (e) => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      if (lean.current) lean.current.style.transform = `translate3d(${(-x * 14).toFixed(1)}px, ${(-y * 10).toFixed(1)}px, 0) scale(1.04)`;
    };
    const out = () => { if (lean.current) lean.current.style.transform = "translate3d(0,0,0) scale(1.04)"; };
    el.addEventListener("pointermove", move); el.addEventListener("pointerleave", out);
    return () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", out); };
  }, [reduced]);

  const P = (x, y) => box ? [box.ox + x * box.s, box.oy + y * box.s] : [0, 0];
  const [tx, ty] = P(...TOWER), [lx, ly] = P(...LABEL);
  /* the place card's top-left corner, measured against the hero, is where the arrow starts */
  const [card, setCard] = useState(null);
  useEffect(() => {
    const el = pill.current, sec = stage.current; if (!el || !sec) return undefined;
    const f = () => { const a = el.getBoundingClientRect(), b = sec.getBoundingClientRect(); setCard(a.width ? { x: a.left - b.left, y: a.top - b.top, w: a.width } : null); };
    f(); const ro = new ResizeObserver(f); ro.observe(el); ro.observe(sec); return () => ro.disconnect();
  }, []);
  const arrow = (() => {
    if (!card || !box) return null;
    const sx = card.x + 34, sy = card.y - 10;
    let [ex, ey] = P(...AIM);
    if (sy - ey < 80) return null;
    /* a loose loop: out to the left, round and up, then in to the tower; the head follows the last tangent */
    const c1 = [sx - 120, sy - 6], c2 = [ex - 150, ey + 70];
    const d = `M${sx} ${sy} C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${ex} ${ey}`;
    const ang = Math.atan2(ey - c2[1], ex - c2[0]), L = 13, sp = 0.5;
    const head = `M${ex - L * Math.cos(ang - sp)} ${ey - L * Math.sin(ang - sp)} L${ex} ${ey} L${ex - L * Math.cos(ang + sp)} ${ey - L * Math.sin(ang + sp)}`;
    return { d, head };
  })();
  const showMarks = box && box.W >= 900;

  return (
    <section aria-labelledby="home-hero-t"
      className="relative flex min-h-[calc(100svh+160px)] flex-col overflow-hidden bg-[#141413] pb-[160px] text-white lg:h-[calc(100svh+160px)] lg:min-h-[780px]">
      <div ref={stage} className="absolute inset-0" aria-hidden>
        <div ref={lean} className="hh-lean absolute inset-0" style={{ transform: "translate3d(0,0,0) scale(1.04)" }}>
          <picture>
            <source srcSet="/home/imeche-hq.webp" type="image/webp" />
            <img src="/home/imeche-hq.jpg" alt="" decoding="async" fetchPriority="high"
              className="hh-img absolute inset-0 h-full w-full object-cover" style={{ objectPosition: `${IMG.pos[0] * 100}% ${IMG.pos[1] * 100}%` }} />
          </picture>
          {/* the drawing marks ride with the photo */}
          {showMarks && (
            <svg className="hh-marks absolute inset-0 h-full w-full" width={box.W} height={box.H} fill="none">
              <circle cx={tx} cy={ty} r="9" stroke="#e30613" strokeWidth="1.5" className="hh-draw" style={{ "--len": 60 }} />
              <circle cx={tx} cy={ty} r="2.5" fill="#e30613" />
              <path d={`M${tx - 7} ${ty + 6} L${lx + 300} ${ly} L${lx} ${ly}`} stroke="white" strokeOpacity=".9" strokeWidth="2" className="hh-draw" style={{ "--len": 420, animationDelay: ".35s" }} />
            </svg>
          )}
        </div>
        {/* scrims: the left for the motto, a light top fade under the nav, the bottom under the figures */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#141413]/92 via-[#141413]/55 to-transparent lg:via-[#141413]/35" />
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#141413]/55 to-transparent" />
        <div className="absolute inset-x-0 bottom-[160px] h-2/5 bg-gradient-to-t from-[#141413]/85 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-[160px] bg-[#141413]/85" />
      </div>
      {/* the photo melts into the page below the figures */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 -bottom-[2px] z-[6] h-[222px]"
        style={{ background: "linear-gradient(to bottom, transparent, color-mix(in srgb, var(--tone, #DCDCD9) 70%, transparent), var(--tone, #DCDCD9))" }} />

      {/* the words on the marks, as real text so they stay sharp and translatable */}
      {showMarks && (
        <div className="pointer-events-none absolute inset-0 z-[5]" aria-hidden>
          <span className="hh-fade absolute -translate-y-full pb-1.5 font-mono text-[11px] tracking-[0.14em] text-white/85" style={{ left: lx, top: ly, animationDelay: "1.1s" }}>{place.callout}</span>
        </div>
      )}

      {/* a hand-drawn arrow from the place card to the building */}
      {showMarks && arrow && (
        <svg className="pointer-events-none absolute inset-0 z-[6] hidden h-full w-full lg:block" fill="none" aria-hidden>
          <defs>
            <filter id="hh-hand" x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" />
              <feDisplacementMap in="SourceGraphic" scale="3.5" />
            </filter>
          </defs>
          <g filter="url(#hh-hand)" stroke="white" strokeOpacity=".92" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d={arrow.d} pathLength="1" className="hh-draw" style={{ "--len": 1, animationDelay: "1.2s", animationDuration: "1.1s" }} />
            <path d={arrow.head} className="hh-fade" style={{ animationDelay: "2.2s" }} />
          </g>
        </svg>
      )}

      <div className="relative z-10 mx-auto flex w-full max-w-[1240px] flex-1 flex-col px-6 sm:px-10">
        <div className="grid min-h-0 flex-1 items-center gap-10 pb-8 pt-24 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <div className="max-w-[640px]">
            <p className="hh-rise font-mono text-[11.5px] tracking-[0.14em] text-white/70">{kicker}</p>
            <h1 id="home-hero-t" className="display mt-4 text-[clamp(40px,min(6vw,8.4svh),84px)] leading-[1.0] tracking-[-0.02em] text-white [text-wrap:balance]">
              <span className="hh-rise block" style={{ animationDelay: ".08s" }}>{line1}</span>
              <em className="hh-rise block italic" style={{ animationDelay: ".18s" }}>{line2}</em>
            </h1>
            <p className="hh-rise mt-6 max-w-[520px] text-[clamp(15px,2svh,17.5px)] leading-relaxed text-white/80" style={{ animationDelay: ".28s" }}>{lead}</p>
            <div className="hh-rise mt-8 flex flex-wrap gap-3" style={{ animationDelay: ".38s" }}>
              <a href={primary.href} onClick={primary.onClick}
                className="group inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[14.5px] font-semibold text-[#141413] transition-colors hover:bg-[#dcdcd9]">
                {primary.label}<ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" aria-hidden />
              </a>
              <a href={secondary.href} onClick={secondary.onClick}
                className="inline-flex h-12 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 text-[14.5px] font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20">
                {secondary.label}<ArrowUpRight size={16} aria-hidden />
              </a>
            </div>
          </div>

          {/* where the photo was taken, with the time there and here */}
          <div className="hidden items-end justify-end self-end lg:flex">
            <a ref={pill} href={place.maps} target="_blank" rel="noopener noreferrer" aria-label={`${place.title} · Google Maps`}
              className="hh-rise group flex max-w-[380px] items-start gap-3 rounded-xl border border-white/20 bg-[#141413]/55 px-4 py-3 backdrop-blur-md transition-colors hover:border-white/45 hover:bg-[#141413]/70" style={{ animationDelay: ".5s" }}>
              <span className="relative mt-1.5 flex h-2 w-2 shrink-0" aria-hidden>
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#e30613] opacity-60 motion-reduce:hidden" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#e30613]" />
              </span>
              <span className="min-w-0">
                <span className="block font-mono text-[10.5px] tracking-[0.16em] text-white/70">{place.kind}</span>
                <span className="mt-0.5 block text-[15px] font-semibold text-white">{place.title}</span>
                <span className="mt-1.5 flex gap-4 font-mono text-[11.5px] text-white/70">
                  {clocks.map((c, i) => <span key={c.tz}>{c.label} <span className="text-white">{times[i]}</span></span>)}
                </span>
              </span>
              <ArrowUpRight size={15} className="mt-1 shrink-0 text-white/60 transition-transform group-hover:-translate-y-px group-hover:translate-x-px group-hover:text-white" aria-hidden />
            </a>
          </div>
        </div>

        {stats.length > 0 && (
          <dl className="grid grid-cols-2 gap-y-5 border-t border-white/15 py-5 sm:grid-cols-4">
            {stats.map((x) => (
              <div key={x.label} className="flex flex-col items-start sm:items-center">
                <dt className="order-2 mt-1 text-[12.5px] text-white/65">{x.label}</dt>
                <dd className="m-0 font-mono text-[clamp(22px,2.4vw,30px)] font-medium tracking-[-0.01em] text-white"><CountUp to={x.value} suffix={x.suffix} reduced={reduced} /></dd>
              </div>
            ))}
          </dl>
        )}
        {note && <p className="-mt-1 pb-4 font-mono text-[10.5px] tracking-[0.06em] text-white/45">{note}</p>}
      </div>
    </section>
  );
}
