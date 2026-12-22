/* Orbit hero: the headline over a gear train, with a tilted ring of curved panels turning round it and two cards
   floating at the sides. Adapted from the "orbit cards hero" layout to DESIGN.md: grey ground, white sheets,
   carbon text, IMechE red, Lora / Onest / JetBrains Mono, no photographs; a gear train in place of the portrait. The design is a fixed 1440 x 950
   stage scaled to the section's width; below md the page shows its own stacked version instead. */
import { useLayoutEffect, useRef } from "react";
import Mechanism from "./Mechanism.jsx";

const STAGE_W = 1440, STAGE_H = 950;

const CSS = `
.oh{position:relative;width:100%;height:calc(${STAGE_H}px * var(--oh-s,1));overflow:hidden}
.oh .oh-stage{position:absolute;left:0;top:0;width:${STAGE_W}px;height:${STAGE_H}px;transform:scale(var(--oh-s,1));transform-origin:0 0;color:#141413}
.oh .abs{position:absolute}
.oh a{color:inherit;text-decoration:none}

.oh .h1{left:0;right:0;top:34px;text-align:center;font-family:var(--font-display);color:#141413}
.oh .h1 .l1{display:block;font-weight:500;font-size:96px;line-height:92px;letter-spacing:-.035em}
.oh .h1 .l2{display:block;font-style:italic;font-weight:400;font-size:94px;line-height:92px;letter-spacing:-.035em}
.oh .sub{left:0;right:0;top:238px;margin:0 auto;width:560px;text-align:center;font-size:17px;line-height:26px;color:#4a4a48}
.oh .btn{top:310px;height:48px;border-radius:24px;display:flex;align-items:center;justify-content:center;gap:10px;font-size:15px;font-weight:600;cursor:pointer;transition:background-color .3s,border-color .3s}
.oh .btn svg{width:13px;height:13px;transition:transform .3s cubic-bezier(.3,1.4,.5,1)}
.oh .go{left:532px;width:196px;background:#141413;color:#fff;box-shadow:0 10px 24px -12px rgba(0,0,0,.5)}
.oh .go:hover{background:#2a2a28}.oh .go:hover svg{transform:translateX(3px)}
.oh .ver{left:740px;width:184px;background:#fff;box-shadow:inset 0 0 0 1px rgba(20,20,19,.15)}
.oh .ver:hover{box-shadow:inset 0 0 0 1px #141413}
.oh .ver i{width:20px;height:20px;border-radius:50%;background:#e30613;display:grid;place-items:center}
.oh .ver i svg{width:12px;height:12px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.oh :focus-visible{outline:2px solid #b8050f;outline-offset:3px}

/* centre: the gear train, with the figure cards travelling round it on a flat ellipse */
.oh .mech{left:359px;top:422px;width:720px;z-index:2}
.oh .orbit-line{left:0;top:0;width:${STAGE_W}px;height:${STAGE_H}px;pointer-events:none;z-index:1}
.oh .ocard{left:0;top:0;width:176px;height:64px;margin:-32px 0 0 -88px;border-radius:16px;background:#fff;box-shadow:0 0 0 1px rgba(20,20,19,.07),0 18px 34px -20px rgba(20,20,19,.45);will-change:transform}
.oh .ocard i{position:absolute;left:14px;top:50%;width:30px;height:30px;margin-top:-15px;border-radius:9px;display:grid;place-items:center}
.oh .ocard i svg{width:15px;height:15px;fill:none;stroke:#fff;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.oh .ocard i.r{background:#e30613}.oh .ocard i.k{background:#141413}
.oh .ocard b{position:absolute;left:54px;top:12px;font-family:var(--font-mono);font-size:17px;font-weight:500;letter-spacing:-.02em;color:#141413;line-height:20px;white-space:nowrap}
.oh .ocard small{position:absolute;left:54px;top:35px;font-size:11px;color:#4a4a48;white-space:nowrap}
.oh .lines{left:0;top:0;width:${STAGE_W}px;height:${STAGE_H}px;pointer-events:none;overflow:visible}
.oh .lines path{fill:none;stroke:#b3b3ae;stroke-width:1.1}
.oh .lines .pulse{stroke:#e30613;stroke-width:1.4;stroke-linecap:round;stroke-dasharray:26 600;animation:oh-pulse 5.5s cubic-bezier(.45,0,.3,1) 2.6s infinite both}
.oh .lines .pulse.r{animation-delay:4.4s}

/* floating cards */
.oh .card{position:absolute;border-radius:22px;background:#fff;box-shadow:0 0 0 1px rgba(20,20,19,.06),0 22px 40px -22px rgba(20,20,19,.35)}
.oh .cardL{left:110px;top:214px;width:206px;height:196px;transform:rotate(-6deg)}
.oh .cardR{left:1132px;top:318px;width:196px;height:188px;transform:rotate(8deg)}
.oh .card h4{position:absolute;left:28px;top:82px;margin:0;font-family:var(--font-display);font-size:19px;line-height:22px;font-weight:500;color:#141413}
.oh .card p{position:absolute;left:28px;top:132px;margin:0;font-size:13px;line-height:17px;color:#4a4a48}
.oh .gauge{position:absolute;left:28px;top:28px;width:34px;height:34px;border-radius:50%;background:#ecece9;display:flex;align-items:center;justify-content:center;gap:2.4px}
.oh .gauge b{width:2px;border-radius:2px;background:#e30613;animation:oh-eq 1.2s ease-in-out infinite}
.oh .gauge b:nth-child(1){height:5px;animation-delay:-.2s}.oh .gauge b:nth-child(2){height:11px;animation-delay:-.5s}.oh .gauge b:nth-child(3){height:16px;animation-delay:-.1s}.oh .gauge b:nth-child(4){height:11px;animation-delay:-.7s}.oh .gauge b:nth-child(5){height:5px;animation-delay:-.35s}
.oh .stack{position:absolute;left:28px;top:26px;display:flex}
.oh .stack i{width:32px;height:32px;border-radius:50%;background:#141413;display:grid;place-items:center;box-shadow:0 0 0 2px #fff;margin-right:-8px}
.oh .stack i:nth-child(2){background:#4a4a48}.oh .stack i:nth-child(3){background:#e30613}
.oh .stack i svg{width:15px;height:15px;fill:none;stroke:#fff;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.oh .stack i.more{background:#fff;color:#141413;font-style:normal;font-family:var(--font-mono);font-size:11px;box-shadow:0 4px 12px -4px rgba(0,0,0,.2),0 0 0 2px #fff}

/* corners */
.oh .tl-line{left:84px;top:842px;width:29px;height:2px;background:#e30613;border-radius:1px}
.oh .trusted{left:84px;top:858px;margin:0;width:300px;font-size:14.5px;line-height:20px;color:#4a4a48}
.oh .br-line{left:1004px;top:868px;width:28px;height:2px;background:#b3b3ae;border-radius:1px}
.oh .tagline{left:1046px;top:860px;margin:0;font-family:var(--font-mono);font-size:12px;letter-spacing:.16em;color:#5c5c59}

@keyframes oh-rise{from{opacity:0;translate:0 18px;filter:blur(12px)}to{opacity:1;translate:0 0;filter:blur(0)}}
@keyframes oh-gear{from{opacity:0;transform:translateY(70px) scale(.96);filter:blur(14px)}to{opacity:1;transform:none;filter:none}}
@keyframes oh-popL{from{opacity:0;transform:rotate(-16deg) translate(-30px,20px) scale(.86);filter:blur(8px)}to{opacity:1;transform:rotate(-6deg);filter:none}}
@keyframes oh-popR{from{opacity:0;transform:rotate(18deg) translate(30px,20px) scale(.86);filter:blur(8px)}to{opacity:1;transform:rotate(8deg);filter:none}}
@keyframes oh-floatA{0%,100%{translate:0 0;rotate:0deg}50%{translate:0 -9px;rotate:-1.2deg}}
@keyframes oh-floatB{0%,100%{translate:0 0;rotate:0deg}50%{translate:0 -8px;rotate:1.4deg}}
@keyframes oh-draw{from{stroke-dashoffset:var(--len)}to{stroke-dashoffset:0}}
@keyframes oh-pulse{0%{stroke-dashoffset:26;opacity:0}8%{opacity:1}55%{opacity:1}70%,100%{stroke-dashoffset:-330;opacity:0}}
@keyframes oh-spin{to{transform:rotate(360deg)}}
@keyframes oh-twinkle{0%,100%{transform:scale(1) rotate(0)}50%{transform:scale(.78) rotate(45deg)}}
@keyframes oh-eq{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.45)}}
@keyframes oh-pop{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}
@keyframes oh-facein{from{opacity:0}to{opacity:1}}

.oh .h1 .l1{animation:oh-rise 1s cubic-bezier(.2,.8,.2,1) .15s both}
.oh .h1 .l2{animation:oh-rise 1s cubic-bezier(.2,.8,.2,1) .32s both}
.oh .sub{animation:oh-rise .9s cubic-bezier(.2,.8,.2,1) .52s both}
.oh .go{animation:oh-rise .8s cubic-bezier(.2,.8,.2,1) .68s both}
.oh .ver{animation:oh-rise .8s cubic-bezier(.2,.8,.2,1) .76s both}
.oh .mech{animation:oh-gear 1.5s cubic-bezier(.2,.8,.2,1) .4s both}
.oh .orbit-line,.oh .ocards{animation:oh-facein 1.2s ease .9s both}
.oh .cardL{animation:oh-popL 1.1s cubic-bezier(.2,1.25,.35,1) 1.05s both}
.oh .cardR{animation:oh-popR 1.1s cubic-bezier(.2,1.25,.35,1) 1.2s both}
.oh .cardL .float{animation:oh-floatA 6s ease-in-out 2.2s infinite}
.oh .cardR .float{animation:oh-floatB 6.8s ease-in-out 2.6s infinite}
.oh .float{position:absolute;inset:0;border-radius:inherit}
.oh .lines .base{stroke-dasharray:var(--len);animation:oh-draw 1.3s cubic-bezier(.5,0,.2,1) 1.5s both}
.oh .corner{animation:oh-rise 1s cubic-bezier(.2,.8,.2,1) 1.25s both}

/* screenshots, reduced motion: the settled design */
.oh.still *,.oh.still *::before,.oh.still *::after{animation:none!important}
.oh.still .lines .pulse{display:none}
`;

/* Lucide icon bodies (24-unit grid), drawn into the ring panels as markup */
const ICON = {
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  factory: '<path d="M2 20a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8l-7 5V8l-7 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
};
/* the six figures: which colour and icon each one gets */
const STAT_LOOK = [["r", "users"], ["k", "wrench"], ["k", "factory"], ["r", "shield"], ["k", "globe"], ["r", "pin"]];
/* the ellipse the cards travel on, in stage pixels */
const OX = 724, OY = 604, RX = 400, RY = 132;

const Arrow = ({ d }) => (
  <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const lucide = (body) => <svg viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: body }} />;

export default function OrbitCardsHero({
  line1, line2, lead, primary, secondary, onNavigate,
  stats = [], cardLeft, cardRight, trust, mark, gearLabel, ringSeconds = 90,
}) {
  const root = useRef(null);
  const cardRefs = useRef([]);

  // scale the stage to the section's width
  useLayoutEffect(() => {
    const el = root.current;
    const ro = new ResizeObserver(([e]) => el.style.setProperty("--oh-s", String(e.contentRect.width / STAGE_W)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // the cards travel slowly round the gear train; every card stays upright and readable, the far side of the
  // ellipse goes a little smaller and lighter, but never under the drawing; pointing at a card stops the turn
  useLayoutEffect(() => {
    const rootEl = root.current;
    const still = navigator.webdriver || /[?&]still/.test(location.search) || matchMedia("(prefers-reduced-motion: reduce)").matches;
    rootEl.classList.toggle("still", still);
    const cards = cardRefs.current.filter(Boolean), n = cards.length, speed = 360 / ringSeconds;
    const place = (deg) => cards.forEach((el, i) => {
      const a = ((deg + (i * 360) / n + 90) * Math.PI) / 180, depth = Math.sin(a); /* 1 = nearest */
      const k = (depth + 1) / 2, sc = 0.84 + 0.16 * k;
      el.style.transform = `translate(${(OX + RX * Math.cos(a)).toFixed(1)}px,${(OY + RY * depth).toFixed(1)}px) scale(${sc.toFixed(3)})`;
      el.style.zIndex = String(depth > 0 ? 4 : 3); /* always above the drawing, nearer ones on top */
      el.style.opacity = (0.82 + 0.18 * k).toFixed(3);
    });
    place(0);
    if (still) return undefined;
    let raf = 0, angle = 0, last = performance.now(), paused = false;
    const over = () => { paused = true; }, out = () => { paused = false; };
    cards.forEach((el) => { el.addEventListener("pointerenter", over); el.addEventListener("pointerleave", out); });
    const f = (now) => { const dt = Math.min((now - last) / 1000, 0.1); last = now; if (!paused) { angle += dt * speed; place(angle); } raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f);
    return () => { cancelAnimationFrame(raf); cards.forEach((el) => { el.removeEventListener("pointerenter", over); el.removeEventListener("pointerleave", out); }); };
  }, [ringSeconds, stats.length]);

  const nav = (to) => (e) => { e.preventDefault(); onNavigate?.(to); };
  return (
    <section ref={root} className="oh" aria-labelledby="oh-title">
      <style>{CSS}</style>
      <div className="oh-stage">
        <h1 id="oh-title" className="abs h1"><span className="l1">{line1}</span><span className="l2">{line2}</span></h1>
        <p className="abs sub">{lead}</p>
        <a className="abs btn go" href={primary.to} onClick={nav(primary.to)}>{primary.label} <Arrow d="M1.5 6h9M7 2.5L10.5 6 7 9.5" /></a>
        <a className="abs btn ver" href={secondary.to} onClick={nav(secondary.to)}><i>{lucide(ICON.shield)}</i>{secondary.label}</a>

        <svg className="abs lines" viewBox={`0 0 ${STAGE_W} ${STAGE_H}`} aria-hidden="true">
          <path className="base" style={{ "--len": "240" }} d="M219 400C219 474 262 552 420 566" />
          <path className="base" style={{ "--len": "230" }} d="M1216 498C1214 554 1176 596 1016 612" />
          <path className="pulse" d="M219 400C219 474 262 552 420 566" />
          <path className="pulse r" d="M1216 498C1214 554 1176 596 1016 612" />
        </svg>
        <svg className="abs orbit-line" viewBox={`0 0 ${STAGE_W} ${STAGE_H}`} aria-hidden="true">
          <ellipse cx={OX} cy={OY} rx={RX} ry={RY} fill="none" stroke="rgba(20,20,19,.18)" strokeWidth="1" strokeDasharray="3 6" />
        </svg>
        <Mechanism label={gearLabel} className="abs mech" />
        <div className="ocards" aria-hidden="true">
          {stats.map((st, i) => (
            <div key={st.value} ref={(el) => { cardRefs.current[i] = el; }} className="abs ocard">
              <i className={STAT_LOOK[i % 6][0]}>{lucide(ICON[STAT_LOOK[i % 6][1]])}</i><b>{st.value}</b><small>{st.label}</small>
            </div>
          ))}
        </div>
        {/* the moving cards are hidden from screen readers; they get the figures once, here */}
        <ul className="sr-only">{stats.map((s) => <li key={s.value}>{s.value} {s.label}</li>)}</ul>

        <div className="card cardL"><div className="float">
          <span className="gauge" aria-hidden="true"><b /><b /><b /><b /><b /></span>
          <h4>{cardLeft.title}</h4><p>{cardLeft.text}</p>
        </div></div>
        <div className="card cardR"><div className="float">
          <span className="stack" aria-hidden="true"><i>{lucide(ICON.factory)}</i><i>{lucide(ICON.wrench)}</i><i>{lucide(ICON.shield)}</i><i className="more">+</i></span>
          <h4>{cardRight.title}</h4><p>{cardRight.text}</p>
        </div></div>

        <span className="abs tl-line corner" aria-hidden="true" />
        <p className="abs trusted corner">{trust}</p>
        <span className="abs br-line corner" aria-hidden="true" />
        <p className="abs tagline corner">{mark}</p>
      </div>
    </section>
  );
}
