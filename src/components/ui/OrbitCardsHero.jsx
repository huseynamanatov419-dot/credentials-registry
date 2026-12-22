/* Orbit hero: the headline over a gear train, with a tilted ring of curved panels turning round it and two cards
   floating at the sides. Adapted from the "orbit cards hero" layout to DESIGN.md: grey ground, white sheets,
   carbon text, IMechE red, Lora / Onest / JetBrains Mono, no photographs; a gear train in place of the portrait. The design is a fixed 1440 x 950
   stage zoomed to the section's width; below md the page shows its own stacked version instead. */
import { useLayoutEffect, useRef } from "react";
import Mechanism from "./Mechanism.jsx";

const STAGE_W = 1440, STAGE_H = 950;

const CSS = `
.oh{position:relative;width:100%;height:calc(${STAGE_H}px * var(--oh-s,1));overflow:hidden}
/* zoom, not transform: scale(): the stage is laid out again at its real size, so text, capsules and cards are
   drawn sharp at every width instead of a 1440-px bitmap being stretched */
.oh .oh-stage{position:absolute;left:0;top:0;width:${STAGE_W}px;height:${STAGE_H}px;zoom:var(--oh-s,1);color:#141413}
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

/* centre: the gear in its ring of panels */
.oh .scene{left:0;top:0;width:${STAGE_W}px;height:${STAGE_H}px;perspective:1980px;perspective-origin:907px 690px;pointer-events:none}
.oh .world{position:absolute;inset:0;transform-style:preserve-3d}
.oh .mech{position:absolute;left:359px;top:422px;width:720px;transform:translateZ(0)}
.oh .ringwrap{position:absolute;left:724px;top:632px;width:0;height:0;transform-style:preserve-3d}
.oh .orb{position:absolute;left:0;top:0;transform-style:preserve-3d;transform:rotateX(15.7deg) rotateZ(-2.8deg)}
.oh .oh-turn,.oh .pnl{position:absolute;left:0;top:0;transform-style:preserve-3d}
.oh .path{position:absolute;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(20,20,19,.18);clip-path:inset(0 0 50% 0)}
.oh .st{position:absolute;transform-style:preserve-3d}
.oh .pn{position:absolute;left:0;top:0;border-radius:14px;overflow:hidden}
.oh .pn.card,.oh .pn.glass{background:linear-gradient(100deg,#f4f4f2,#ffffff 42%,#ececea);box-shadow:inset 0 0 0 1px #fff,inset 0 -14px 24px rgba(0,0,0,.04)}
.oh .pn.grid{background-color:#fff;background-image:linear-gradient(rgba(20,20,19,.09) 1px,transparent 1px),linear-gradient(90deg,rgba(20,20,19,.09) 1px,transparent 1px);background-size:14px 14px;box-shadow:inset 0 0 0 1px rgba(20,20,19,.12)}
.oh .pn.grid::after{content:"";position:absolute;left:50%;top:50%;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;border:1.5px solid #e30613}
.oh .pn.carbon{background:linear-gradient(90deg,#141413,#4a4a48 65%,#8f8f8b)}
.oh .pn.carbon::after{content:"";position:absolute;left:14px;right:14px;top:50%;height:1px;background:repeating-linear-gradient(90deg,#e30613 0 10px,transparent 10px 14px,#e30613 14px 16px,transparent 16px 20px)}
.oh .pn .ct{position:absolute;inset:0;transition:opacity .35s}
/* panels on the far side show their content too, unmirrored, so every card stays readable all the way round */
.oh .fc,.oh .bc{position:absolute;inset:0;overflow:hidden}
.oh .bc{transform:scaleX(-1);display:none}
.oh .st.bk .fc{display:none}.oh .st.bk .bc{display:block}
.oh .mk{position:absolute;top:0;width:1px;height:1px;pointer-events:none}
.oh .pn i{position:absolute;left:18px;top:50%;width:28px;height:28px;margin-top:-14px;border-radius:8px;display:grid;place-items:center}
.oh .pn i svg{width:15px;height:15px;fill:none;stroke:#fff;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.oh .pn i.r{background:#e30613}.oh .pn i.k{background:#141413}
.oh .pn b{position:absolute;left:56px;font-family:var(--font-mono);font-size:18px;font-weight:500;letter-spacing:-.02em;color:#141413;line-height:20px;white-space:nowrap}
.oh .pn small{position:absolute;left:56px;font-size:10.6px;color:#4a4a48;white-space:nowrap}

.oh .lines{left:0;top:0;width:${STAGE_W}px;height:${STAGE_H}px;pointer-events:none;overflow:visible}
.oh .lines path{fill:none;stroke:#b3b3ae;stroke-width:1.1}
.oh .lines .pulse{stroke:#e30613;stroke-width:1.4;stroke-linecap:round;stroke-dasharray:26 600;animation:oh-pulse 5.5s cubic-bezier(.45,0,.3,1) 2.6s infinite both}
.oh .lines .pulse.r{animation-delay:4.4s}

/* floating cards */
.oh .card{position:absolute;border-radius:22px;background:#fff;box-shadow:0 0 0 1px rgba(20,20,19,.06),0 22px 40px -22px rgba(20,20,19,.35)}
.oh .cardL{left:100px;top:204px;width:226px;height:222px;transform:rotate(-6deg)}
.oh .cardR{left:1114px;top:304px;width:226px;height:222px;transform:rotate(8deg)}
.oh .card h4{margin:14px 0 0;font-family:var(--font-display);font-size:19px;line-height:22px;font-weight:500;color:#141413}
.oh .card p{margin:8px 0 0;font-size:12.5px;line-height:17px;color:#4a4a48}
.oh .gauge{flex:none;width:34px;height:34px;border-radius:50%;background:#ecece9;display:flex;align-items:center;justify-content:center;gap:2.4px}
.oh .gauge b{width:2px;border-radius:2px;background:#e30613;animation:oh-eq 1.2s ease-in-out infinite}
.oh .gauge b:nth-child(1){height:5px;animation-delay:-.2s}.oh .gauge b:nth-child(2){height:11px;animation-delay:-.5s}.oh .gauge b:nth-child(3){height:16px;animation-delay:-.1s}.oh .gauge b:nth-child(4){height:11px;animation-delay:-.7s}.oh .gauge b:nth-child(5){height:5px;animation-delay:-.35s}
.oh .stack{flex:none;display:flex;padding-right:8px}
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
@keyframes oh-ringin{from{transform:translateY(60px) scale(.72)}to{transform:none}}
@keyframes oh-facein{from{opacity:0}to{opacity:1}}

.oh .h1 .l1{animation:oh-rise 1s cubic-bezier(.2,.8,.2,1) .15s both}
.oh .h1 .l2{animation:oh-rise 1s cubic-bezier(.2,.8,.2,1) .32s both}
.oh .sub{animation:oh-rise .9s cubic-bezier(.2,.8,.2,1) .52s both}
.oh .go{animation:oh-rise .8s cubic-bezier(.2,.8,.2,1) .68s both}
.oh .ver{animation:oh-rise .8s cubic-bezier(.2,.8,.2,1) .76s both}
.oh .mech{animation:oh-gear 1.5s cubic-bezier(.2,.8,.2,1) .4s both}
.oh .ringwrap{animation:oh-ringin 1.8s cubic-bezier(.2,.8,.2,1) .7s both}
.oh .st,.oh .path{animation:oh-facein 1.2s ease .9s both}
.oh .cardL{animation:oh-popL 1.1s cubic-bezier(.2,1.25,.35,1) 1.05s both}
.oh .cardR{animation:oh-popR 1.1s cubic-bezier(.2,1.25,.35,1) 1.2s both}
.oh .cardL .float{animation:oh-floatA 6s ease-in-out 2.2s infinite}
.oh .cardR .float{animation:oh-floatB 6.8s ease-in-out 2.6s infinite}
.oh .float{position:absolute;inset:0;border-radius:inherit;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px 22px;text-align:center}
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
const svg = (body) => `<svg viewBox="0 0 24 24">${body}</svg>`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/* [angle, arc, y, height, kind, stat index] — the six figures sit on cards, the rest are drawing sheets */
/* places on the ring for up to fourteen figures (angle, arc, height on the ring, panel height). Only as many
   capsules are drawn as there are figures: add a figure to ORBIT in chapterContent.js and the next place
   fills, in this order; no capsule is ever left empty. */
const PANELS = [
  [-18, 34, -34, 84], [44, 36, 46, 76], [108, 32, -24, 80], [176, 34, 70, 80], [-112, 32, -28, 84], [-58, 34, 104, 76],
  [-150, 26, -30, 80], [140, 26, 120, 72], [75, 26, -40, 76], [-85, 24, 92, 72], [10, 26, 140, 70], [-130, 22, 140, 66],
  [-178, 22, -40, 72], [128, 22, -50, 70],
];
const STAT_LOOK = [["r", "users"], ["k", "wrench"], ["k", "factory"], ["r", "shield"], ["k", "globe"], ["r", "pin"]];
/* ring order of the first six figures, so the layout stays as it is today */
const SLOT_OF = [0, 2, 4, 1, 5, 3];

function panelHtml(kind, stat, W, H) {
  if (kind !== "card" || !stat) return `<div class="pn ${kind}" style="width:${W}px;height:${H}px"></div>`;
  return `<div class="pn card" style="width:${W}px;height:${H}px"><div class="ct"><i class="${stat.tone}">${svg(ICON[stat.icon])}</i>`
    + `<b style="top:${H / 2 - 21}px">${esc(stat.value)}</b><small style="top:${H / 2 + 4}px">${esc(stat.label)}</small></div></div>`;
}

const Arrow = ({ d }) => (
  <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const lucide = (body) => <svg viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: body }} />;

export default function OrbitCardsHero({
  line1, line2, lead, primary, secondary, onNavigate,
  stats = [], cardLeft, cardRight, trust, mark, gearLabel, ringSeconds = 45,
}) {
  const root = useRef(null);
  const spinRef = useRef(null);
  const statKey = stats.map((s) => s.value + s.label).join("|");

  // scale the stage to the section's width
  useLayoutEffect(() => {
    const el = root.current;
    const ro = new ResizeObserver(([e]) => el.style.setProperty("--oh-s", String(e.contentRect.width / STAGE_W)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // the ring: each panel is cut into thin vertical strips set on a cylinder of radius R, so it bends;
  // panels on the far side keep their content (flipped so it reads)
  useLayoutEffect(() => {
    const rootEl = root.current, spin = spinRef.current;
    const still = navigator.webdriver || /[?&]still/.test(location.search) || matchMedia("(prefers-reduced-motion: reduce)").matches;
    rootEl.classList.toggle("still", still);
    const R = 339, MAXSTEP = 3.4, SPEED = 360 / ringSeconds, rad = Math.PI / 180;
    spin.innerHTML = "";
    spin.parentNode.querySelector(".path")?.remove();
    const path = document.createElement("div");
    path.className = "path";
    path.style.cssText = `width:${2 * (R + 3)}px;height:${2 * (R + 3)}px;left:${-(R + 3)}px;top:${-(R + 3)}px;transform:translateY(-52px) rotateX(90deg)`;
    spin.parentNode.insertBefore(path, spin);
    const slotFor = (i) => (i < 6 ? SLOT_OF[i] : i);
    const strips = stats.slice(0, PANELS.length).flatMap((_, si) => {
      const [phi, arc, y, H] = PANELS[slotFor(si)], kind = "card";
      const n = Math.ceil(arc / MAXSTEP), d = arc / n, W = R * arc * rad, slice = W / n, chord = 2 * R * Math.sin((d * rad) / 2) + 1.2;
      const st = { ...stats[si], tone: STAT_LOOK[si % 6][0], icon: STAT_LOOK[si % 6][1] };
      const inner = panelHtml(kind, st, W.toFixed(1), H);
      const el = document.createElement("div");
      el.className = "pnl";
      let html = "";
      for (let i = 0; i < n; i++) {
        const a = phi - arc / 2 + d * (i + 0.5);
        html += `<div class="st" style="width:${chord.toFixed(2)}px;height:${H}px;left:${(-chord / 2).toFixed(2)}px;top:${y - H / 2}px;transform:rotateY(${a.toFixed(3)}deg) translateZ(${(R * Math.cos((d * rad) / 2)).toFixed(2)}px)">`
          + `<div class="fc"><div style="position:absolute;top:0;left:${(-(i * slice) - (chord - slice) / 2).toFixed(2)}px">${inner}</div></div>`
          /* the back of the strip: turned half a turn, carrying the slice that belongs there when the panel is
             seen from behind; the browser shows whichever face looks at the viewer, so every panel reads */
          + `<div class="bc"><div style="position:absolute;top:0;left:${(-((n - 1 - i) * slice) - (chord - slice) / 2).toFixed(2)}px">${inner}</div></div>`
          + `<i class="mk" style="left:0"></i><i class="mk" style="right:0"></i></div>`;
      }
      el.innerHTML = html;
      spin.appendChild(el);
      return Array.from(el.children).map((node) => ({ node, l: node.children[2], r: node.children[3], back: null }));
    });
    const place = (a) => {
      spin.style.transform = `rotateY(${a.toFixed(2)}deg)`;
      /* a strip shows its back when, on screen, its left edge has passed its right edge: measured, so the
         ring's tilt and the off-centre perspective are taken into account exactly. On its back a strip
         carries the mirrored slice, flipped, so every card reads the right way round all the way round. */
      const flip = strips.map((q) => q.l.getBoundingClientRect().left > q.r.getBoundingClientRect().left);
      strips.forEach((q, i) => { if (flip[i] !== q.back) { q.back = flip[i]; q.node.classList.toggle("bk", flip[i]); } });
    };
    place(0);
    if (still) return () => path.remove();
    /* the angle grows by each frame's time, capped at 1/30 s: a slow or dropped frame slows the ring for a
       moment instead of making it jump ahead */
    let raf = 0, angle = 0, last = performance.now();
    const f = (now) => { angle += Math.min((now - last) / 1000, 1 / 30) * SPEED; last = now; place(angle); raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f);
    return () => { cancelAnimationFrame(raf); path.remove(); };
  }, [ringSeconds, statKey]); // eslint-disable-line react-hooks/exhaustive-deps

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
        <div className="abs scene"><div className="world">
          <Mechanism label={gearLabel} className="mech" />
          <div className="ringwrap" aria-hidden="true"><div className="orb"><div className="oh-turn" ref={spinRef} /></div></div>
        </div></div>
        {/* the ring repeats these figures; screen readers get them once, here */}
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
