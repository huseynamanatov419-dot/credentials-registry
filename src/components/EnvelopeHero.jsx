import { useEffect, useId, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, MailOpen } from "lucide-react";
import { useApp } from "../store.jsx";
import { COURSES, imgUrl, SEASON } from "../content/museum.js";

/* The hero's showpiece: a parchment envelope closed with an IMechE wax seal. Tapping the seal (or the
   envelope) breaks the seal, the top flap folds back in 3D, and a real certificate of the season slides
   up and comes forward. Arrows leaf through the programs; "Close the envelope" puts it back and reseals.
   One fixed-size box holds every state, so nothing around it moves. */
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const SLIDES = COURSES.map((c) => {
  const tier = c.tiers.excellence ? "excellence" : c.tiers.completion ? "completion" : null;
  return { code: c.program, title: c.title, tier, img: tier ? c.tiers[tier].img : null };
});
/* open: seal off → flap back → letter up → letter forward.  close: the same, backwards. */
const OPEN = [[0, { seal: false }], [260, { flap: true }], [760, { letter: "up" }], [1380, { front: true, letter: "out" }]];
const CLOSE = [[0, { letter: "up" }], [620, { front: false, letter: "in" }], [1260, { flap: false }], [1800, { seal: true }]];

export default function EnvelopeHero() {
  const { t } = useApp();
  const e = t.env, m = t.museum;
  const uid = useId();
  const [st, setSt] = useState({ seal: true, flap: false, letter: "in", front: false });
  const [busy, setBusy] = useState(false);
  const [i, setI] = useState(0);
  const timers = useRef([]);
  const [calm] = useState(() => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const open = st.letter === "out";
  const closed = st.seal && st.letter === "in";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const play = (steps) => {
    timers.current.forEach(clearTimeout); setBusy(true);
    if (calm) { setSt((s) => steps.reduce((a, [, p]) => ({ ...a, ...p }), s)); setBusy(false); return; }
    timers.current = steps.map(([ms, p]) => setTimeout(() => setSt((s) => ({ ...s, ...p })), ms));
    timers.current.push(setTimeout(() => setBusy(false), steps[steps.length - 1][0] + 650));
  };
  const unseal = () => { if (!busy && closed) play(OPEN); };
  const reseal = () => { if (!busy && open) play(CLOSE); };
  const step = (d) => setI((k) => (k + d + SLIDES.length) % SLIDES.length);
  const s = SLIDES[i];

  const letterTf = { in: "translateY(0) scale(1)", up: "translateY(-42%) scale(1)", out: "translateY(-27%) scale(1.07)" }[st.letter];

  return (
    <div className="relative mx-auto w-full max-w-[540px] select-none pt-[16%] lg:pt-0">
      {/* the stage: fixed proportions, with headroom above the envelope for the letter */}
      <div className="relative" style={{ aspectRatio: "540 / 520" }}>
        <div className="env-glow pointer-events-none absolute inset-x-[-10%] bottom-[-6%] top-[18%]" aria-hidden />

        <div className="absolute inset-x-0 bottom-[4%] cursor-pointer" style={{ aspectRatio: "3 / 2", perspective: 1400 }}
          onClick={() => (closed ? unseal() : null)} aria-hidden>
          {/* inside of the envelope */}
          <div className="absolute inset-0 rounded-[6px]" style={{ background: "linear-gradient(180deg,#d9cfbd,#e9e1d2 60%)", boxShadow: "0 40px 80px -30px rgba(0,0,0,.85), 0 14px 30px -14px rgba(0,0,0,.6)" }} />

          {/* the certificate */}
          <div className="absolute left-[5%] right-[5%] top-[3%] overflow-hidden rounded-[3px] bg-white"
            style={{ aspectRatio: "640 / 452", transform: letterTf, zIndex: st.front ? 6 : 1, transition: calm ? "none" : `transform .7s ${EASE}`,
              boxShadow: st.front ? "0 30px 70px -20px rgba(0,0,0,.85), 0 0 0 1px rgba(212,175,55,.35)" : "0 2px 6px rgba(0,0,0,.25)" }}>
            {SLIDES.map((x, k) => (
              <div key={x.code} className="absolute inset-0 transition-opacity duration-500" style={{ opacity: k === i ? 1 : 0 }} aria-hidden={k !== i}>
                {x.img ? (
                  <img src={imgUrl(x.img)} srcSet={`${imgUrl(x.img, true)} 640w, ${imgUrl(x.img)} 1400w`} sizes="(min-width: 1024px) 520px, 92vw"
                    width="1400" height="989" alt={k === i ? `${x.title} · ${x.tier === "excellence" ? m.excellence : m.completion}` : ""}
                    loading={k < 2 ? "eager" : "lazy"} decoding="async" draggable="false" className="block h-full w-full object-cover" />
                ) : (
                  <div className="grid h-full w-full place-items-center bg-[#f7f2e6] p-[8%] text-center">
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#8c6d32]">{m.soon}</p>
                      <p className="display mt-3 text-[clamp(20px,3vw,32px)] leading-tight text-[#1a1d24]">{x.title}</p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* front pocket: left, right and bottom folds */}
          <svg viewBox="0 0 300 200" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" style={{ zIndex: 3 }}>
            <defs>
              <linearGradient id={`${uid}-l`} x1="0" x2="1"><stop offset="0" stopColor="#efe8db" /><stop offset="1" stopColor="#e4dccc" /></linearGradient>
              <linearGradient id={`${uid}-r`} x1="1" x2="0"><stop offset="0" stopColor="#efe8db" /><stop offset="1" stopColor="#e2d9c8" /></linearGradient>
              <linearGradient id={`${uid}-b`} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#f6f1e8" /><stop offset="1" stopColor="#ebe3d4" /></linearGradient>
            </defs>
            <path d="M0 0 L150 112 L0 200 Z" fill={`url(#${uid}-l)`} />
            <path d="M300 0 L150 112 L300 200 Z" fill={`url(#${uid}-r)`} />
            <path d="M0 200 L150 96 L300 200 Z" fill={`url(#${uid}-b)`} />
            <path d="M0 200 L150 96 L300 200" fill="none" stroke="rgba(120,100,70,.22)" strokeWidth=".8" />
            <path d="M0 0 L150 112 M300 0 L150 112" fill="none" stroke="rgba(120,100,70,.14)" strokeWidth=".6" />
          </svg>

          {/* top flap: folds back on its top edge */}
          <div className="absolute inset-x-0 top-0" style={{ height: "60%", transformOrigin: "50% 0", transformStyle: "preserve-3d",
            transform: `rotateX(${st.flap ? 180 : 0}deg)`, zIndex: st.flap && st.letter !== "in" ? 0 : 4,
            transition: calm ? "none" : `transform .62s ${EASE}` }}>
            <svg viewBox="0 0 300 120" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" style={{ backfaceVisibility: "hidden", filter: "drop-shadow(0 3px 3px rgba(80,60,30,.25))" }}>
              <defs><linearGradient id={`${uid}-f`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ece4d5" /><stop offset="1" stopColor="#f6f0e6" /></linearGradient></defs>
              <path d="M0 0 L300 0 L150 112 Z" fill={`url(#${uid}-f)`} />
            </svg>
            <svg viewBox="0 0 300 120" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" style={{ backfaceVisibility: "hidden", transform: "rotateX(180deg)" }}>
              <path d="M0 0 L300 0 L150 112 Z" fill="#ddd3c1" />
            </svg>
          </div>
        </div>

        {/* the wax seal, on the tip of the flap */}
        <button type="button" onClick={unseal} disabled={!closed || busy} aria-label={e.unsealAria} aria-expanded={!closed}
          className="wax absolute left-1/2 z-10 w-[25%] rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f0d996]"
          style={{ bottom: "21.5%", transform: `translateX(-50%) ${st.seal ? "translateY(0) rotate(0) scale(1)" : "translateY(-55%) rotate(-18deg) scale(.55)"}`,
            opacity: st.seal ? 1 : 0, transition: calm ? "none" : `transform .55s ${EASE}, opacity .45s ${EASE}`, pointerEvents: closed ? "auto" : "none" }}>
          <WaxSeal id={uid} />
        </button>
      </div>

      {/* under the stage: the hint while sealed, the controls once open — one fixed-height row */}
      <div className="mt-4 flex h-12 items-center justify-center">
        {closed && !busy ? (
          <button type="button" onClick={unseal} className="fadein inline-flex items-center gap-2 font-mono text-[12px] uppercase tracking-[0.16em] text-gold-bright hover:text-ink">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-seal" />{e.hint}
          </button>
        ) : open ? (
          <div className="fadein flex w-full items-center justify-between gap-3">
            <div className="min-w-0" aria-live="polite">
              <div className="truncate text-[14.5px] font-medium text-ink">{s.title}</div>
              <div className="font-mono text-[11px] text-faint">{s.code} · {String(i + 1).padStart(2, "0")}/{String(SLIDES.length).padStart(2, "0")} · {SEASON}</div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button type="button" onClick={() => step(-1)} aria-label={m.prev} className="grid h-10 w-10 place-items-center rounded-full border border-line text-muted transition-colors hover:border-ink hover:text-ink"><ChevronLeft size={18} aria-hidden /></button>
              <button type="button" onClick={() => step(1)} aria-label={m.next} className="grid h-10 w-10 place-items-center rounded-full border border-line text-muted transition-colors hover:border-ink hover:text-ink"><ChevronRight size={18} aria-hidden /></button>
              <button type="button" onClick={reseal} className="inline-flex h-10 items-center gap-2 rounded-full border border-line px-3.5 text-[13px] text-muted transition-colors hover:border-ink hover:text-ink">
                <MailOpen size={15} aria-hidden /><span className="hidden sm:inline">{e.close}</span><span className="sr-only sm:hidden">{e.close}</span></button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* a wax seal: an uneven poured rim, a pressed ring with "ASOIU STUDENT CHAPTER" around, "IMechE" embossed */
function WaxSeal({ id }) {
  const rim = Array.from({ length: 36 }, (_, k) => {
    const a = (k / 36) * Math.PI * 2, r = 47 + (k % 3 === 0 ? 2.6 : k % 2 ? -1.2 : 1.1);
    return `${(50 + r * Math.cos(a)).toFixed(2)},${(50 + r * Math.sin(a)).toFixed(2)}`;
  }).join(" ");
  return (
    <svg viewBox="0 0 100 100" className="block h-auto w-full" style={{ filter: "drop-shadow(0 6px 8px rgba(40,0,0,.55)) drop-shadow(0 1px 1px rgba(0,0,0,.4))" }}>
      <defs>
        <radialGradient id={`${id}-w`} cx="38%" cy="32%" r="75%"><stop offset="0" stopColor="#ef4444" /><stop offset=".45" stopColor="#dc2626" /><stop offset=".8" stopColor="#991b1b" /><stop offset="1" stopColor="#6b0f0f" /></radialGradient>
        <radialGradient id={`${id}-p`} cx="50%" cy="45%" r="60%"><stop offset="0" stopColor="#b91c1c" /><stop offset="1" stopColor="#8a1414" /></radialGradient>
        <path id={`${id}-arc`} d="M50 50 m-31 0 a31 31 0 1 1 62 0 a31 31 0 1 1 -62 0" />
      </defs>
      <polygon points={rim} fill={`url(#${id}-w)`} />
      <circle cx="50" cy="50" r="38" fill={`url(#${id}-p)`} />
      <circle cx="50" cy="50" r="38" fill="none" stroke="#6b0f0f" strokeWidth="1.4" />
      <circle cx="50" cy="50.6" r="38" fill="none" stroke="rgba(255,190,180,.35)" strokeWidth=".7" />
      <circle cx="50" cy="50" r="24" fill="none" stroke="#6b0f0f" strokeWidth="1" />
      <circle cx="50" cy="50.5" r="24" fill="none" stroke="rgba(255,190,180,.3)" strokeWidth=".6" />
      <text fontFamily="ui-sans-serif, system-ui" fontSize="6.1" fontWeight="700" letterSpacing="1.15" fill="#5c0b0b">
        <textPath href={`#${id}-arc`} startOffset="2%">ASOIU · STUDENT CHAPTER · ASOIU · STUDENT CHAPTER ·</textPath>
      </text>
      <text fontFamily="ui-sans-serif, system-ui" fontSize="6.1" fontWeight="700" letterSpacing="1.15" fill="rgba(255,200,190,.28)" transform="translate(0 .5)">
        <textPath href={`#${id}-arc`} startOffset="2%">ASOIU · STUDENT CHAPTER · ASOIU · STUDENT CHAPTER ·</textPath>
      </text>
      <text x="50" y="54.6" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontSize="13" fontWeight="700" fill="rgba(255,200,190,.35)">IMechE</text>
      <text x="50" y="54" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontSize="13" fontWeight="700" fill="#5c0b0b">IMechE</text>
      <ellipse cx="38" cy="30" rx="12" ry="5" fill="rgba(255,255,255,.16)" transform="rotate(-28 38 30)" />
    </svg>
  );
}
