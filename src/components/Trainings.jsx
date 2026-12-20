import { guard } from "../core/specimen.js";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { go } from "../store.jsx";
import { COURSES, EXHIBITS, imgUrl } from "../content/museum.js";

/* The season's trainings as an editorial list. With a mouse, the training's sample certificate floats beside
   the cursor (about 210 px wide) and tilts a few degrees with the cursor's sideways speed. A click opens the
   row; the floating certificate flies into the opened row and settles there, next to the figures. The
   certificate in the row is a link to that exhibit in the museum, opened up close. Touch: tap opens. */
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const W = 210;

const sampleOf = (id) => {
  const c = COURSES.find((x) => x.program === id);
  if (!c) return null;
  const tier = c.tiers.excellence ? "excellence" : c.tiers.completion ? "completion" : null;
  const ex = EXHIBITS.find((e) => e.course.program === id && (!tier || e.tier === tier));
  return { img: tier ? c.tiers[tier].img : null, key: ex?.key };
};

export default function Trainings({ list, t }) {
  const [open, setOpen] = useState(null);
  const [hover, setHover] = useState(null);
  const [fly, setFly] = useState(null); // { id, from: DOMRect }
  const float = useRef(null);
  const pos = useRef({ x: 0, y: 0, tx: 0, ty: 0, r: 0, vx: 0, on: false });
  const raf = useRef(0);
  const fine = useRef(false);

  useEffect(() => { fine.current = matchMedia("(hover: hover) and (pointer: fine)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches; }, []);

  /* the floating certificate eases toward the cursor; its tilt follows the sideways speed.
     The frame loop runs only while the pointer moves over the list: it stops once the sheet has caught up
     with the cursor, and at once when the pointer leaves (raf.current = 0 means stopped). */
  const stop = () => { cancelAnimationFrame(raf.current); raf.current = 0; };
  const loop = useCallback(() => {
    const p = pos.current, el = float.current;
    if (!el || !p.on) { raf.current = 0; return; }
    p.x += (p.tx - p.x) * 0.18; p.y += (p.ty - p.y) * 0.18;
    const target = Math.max(-3, Math.min(3, p.vx * 0.12));
    p.r += (target - p.r) * 0.12; p.vx *= 0.85;
    el.style.transform = `translate3d(${p.x + 24}px, ${p.y - W * 0.36}px, 0) rotate(${p.r.toFixed(2)}deg)`;
    const settled = Math.abs(p.tx - p.x) < 0.3 && Math.abs(p.ty - p.y) < 0.3 && Math.abs(p.r) < 0.02 && Math.abs(p.vx) < 0.05;
    raf.current = settled ? 0 : requestAnimationFrame(loop);
  }, []);
  useEffect(() => stop, []);

  const move = (e) => {
    if (!fine.current || e.pointerType !== "mouse") return;
    const p = pos.current;
    if (!p.on) { p.x = e.clientX; p.y = e.clientY; p.on = true; }
    p.vx = e.clientX - p.tx; p.tx = e.clientX; p.ty = e.clientY;
    if (!raf.current) raf.current = requestAnimationFrame(loop);
  };
  const leave = () => { pos.current.on = false; stop(); setHover(null); };

  const toggle = (id) => {
    if (open === id) { setOpen(null); return; }
    const el = float.current;
    if (el && hover === id && sampleOf(id)?.img) setFly({ id, from: el.getBoundingClientRect() });
    setHover(null); setOpen(id);
  };

  const shown = hover && hover !== open ? sampleOf(hover) : null;
  return (
    <div onPointerMove={move} onPointerLeave={leave} className="relative">
      <ul className="border-t border-line">
        {list.map((p, i) => (
          <Row key={p.id} p={p} n={i + 1} t={t} open={open === p.id} onToggle={() => toggle(p.id)}
            onEnter={() => fine.current && setHover(p.id)} fly={fly?.id === p.id ? fly : null} onLanded={() => setFly(null)} />
        ))}
      </ul>
      {/* the certificate that follows the cursor */}
      <div ref={float} className="tfloat" aria-hidden style={{ opacity: shown?.img && !fly ? 1 : 0 }}>
        {shown?.img && <img {...guard} src={imgUrl(shown.img, true)} alt="" width="640" height="452" className="specimen block w-full rounded-[2px]" style={{ aspectRatio: "640 / 452" }} />}
      </div>
    </div>
  );
}

function Row({ p, n, t, open, onToggle, onEnter, fly, onLanded }) {
  const g = t.pg;
  const s = sampleOf(p.id);
  const course = COURSES.find((c) => c.program === p.id);
  const tiers = course ? Object.keys(course.tiers) : [];
  const gradN = p.grads ? (p.grads.excellence || 0) + (p.grads.completion || 0) : null;
  const type = p.cert === false ? g.noCert : tiers.length ? tiers.map((x) => (x === "excellence" ? "Excellence" : "Participation")).join(" / ") : g.pending;
  const cards = [
    [g.apps, p.apps ?? "—", p.accepted ? g.accepted(p.accepted) : g.appsN],
    [g.grads, p.cert === false ? "—" : gradN ?? "—", p.cert === false ? g.noCert : gradN != null ? g.split(p.grads.excellence, p.grads.completion) : g.noData],
    [g.type, type, null],
  ];
  const id = `prog-${p.id}`;
  const target = useRef(null);
  const [landed, setLanded] = useState(!fly);
  const [ghost, setGhost] = useState(null);

  /* fly the cursor's certificate into its place in the opened row */
  useEffect(() => {
    if (!open) { setLanded(false); return; }
    if (!fly) { setLanded(true); return; }
    let t1, t2;
    t1 = setTimeout(() => {
      const to = target.current?.getBoundingClientRect();
      if (!to) { setLanded(true); onLanded(); return; }
      const f = fly.from;
      setGhost({ x: f.left, y: f.top, w: f.width, r: 2, go: false });
      requestAnimationFrame(() => requestAnimationFrame(() => setGhost({ x: to.left, y: to.top, w: to.width, r: 0, go: true })));
      t2 = setTimeout(() => { setLanded(true); setGhost(null); onLanded(); }, 620);
    }, 380); // let the row open first
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [open, fly]); // eslint-disable-line react-hooks/exhaustive-deps

  const toMuseum = (e) => { e.preventDefault(); go(`/museum?open=1#${s.key}`); scrollTo(0, 0); };
  return (
    <li className="trow border-b border-line" data-open={open} onPointerEnter={onEnter}>
      <h3>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={onToggle}
          className="grid w-full grid-cols-[2.5rem_1fr_auto] items-baseline gap-x-4 gap-y-2 px-2 py-6 text-left sm:px-4 md:grid-cols-[3rem_minmax(0,1.2fr)_minmax(0,1fr)_auto] md:py-7">
          <span className="font-mono text-[12px] text-faint">{String(n).padStart(2, "0")}</span>
          <span className="display text-[clamp(22px,2.6vw,34px)] leading-[1.1] text-ink">{p.title}</span>
          <span className="col-start-2 text-[14px] leading-relaxed text-muted md:col-start-3">{g.desc[p.id] || p.summary}</span>
          <span className="col-start-3 row-start-1 flex items-center gap-4 self-center md:col-start-4">
            <span className="hidden font-mono text-[11.5px] uppercase tracking-[0.12em] text-faint lg:inline">{p.apps != null ? `${p.apps} ${g.appsN}` : ""}</span>
            <ArrowUpRight size={20} aria-hidden className={`text-ink transition-transform duration-500 ease-out-expo ${open ? "rotate-90" : ""}`} />
          </span>
        </button>
      </h3>
      <div id={id} role="region" aria-label={p.title} className="grid transition-[grid-template-rows] duration-500 ease-out-expo" style={{ gridTemplateRows: open ? "1fr" : "0fr" }} inert={open ? undefined : ""}>
        <div className="overflow-hidden">
          <div className="grid gap-6 px-2 pb-8 pt-1 sm:px-4 md:grid-cols-[3rem_minmax(0,1.2fr)_minmax(0,1fr)] md:gap-x-4">
            <div className="md:col-start-2">
              {s?.img ? (
                <a href={`/museum?open=1#${s.key}`} onClick={toMuseum} aria-label={`${g.see}: ${p.title}`}
                  className="group block max-w-[460px] rounded-[3px] bg-white p-1.5 shadow-[0_20px_44px_-22px_rgba(20,20,19,.45)] transition-transform duration-500 ease-out-expo hover:-translate-y-1">
                  <img {...guard} ref={target} src={imgUrl(s.img, true)} srcSet={`${imgUrl(s.img, true)} 640w, ${imgUrl(s.img)} 1400w`} sizes="460px" alt="" width="640" height="452"
                    loading="lazy" className="specimen block w-full rounded-[2px]" style={{ aspectRatio: "640 / 452", opacity: landed ? 1 : 0, transition: "opacity .25s" }} />
                </a>
              ) : (
                <div className="grid max-w-[460px] place-items-center rounded-[3px] border border-dashed border-line-strong bg-white/50 p-6 text-center text-[14px] text-muted" style={{ aspectRatio: "640 / 452" }}>
                  {p.cert === false ? g.noCert : g.pending}
                </div>
              )}
            </div>
            <div className="flex flex-col gap-3 md:col-start-3">
              {cards.map(([k, v, sub]) => (
                <div key={k} className="flex items-baseline justify-between gap-4 border-b border-line pb-3">
                  <span className="text-[13.5px] text-muted">{k}</span>
                  <span className="text-right">
                    <span className={`block text-ink ${typeof v === "number" ? "font-mono text-[22px] font-semibold" : "text-[15px] font-semibold"}`}>{v}</span>
                    {sub && <span className="block text-[12.5px] text-muted">{sub}</span>}
                  </span>
                </div>
              ))}
              {s?.key && (
                <a href={`/museum?open=1#${s.key}`} onClick={toMuseum} className="link-u mt-2 inline-flex w-fit items-center gap-1.5 text-[14px] font-medium text-seal">{g.see} <ArrowRight size={15} aria-hidden /></a>
              )}
            </div>
          </div>
        </div>
      </div>
      {ghost && (
        <div aria-hidden className="pointer-events-none fixed left-0 top-0 z-30 rounded-[3px] bg-white p-1 shadow-[0_24px_50px_-18px_rgba(20,20,19,.45)]"
          style={{ width: ghost.w, transform: `translate3d(${ghost.x}px, ${ghost.y}px, 0) rotate(${ghost.r}deg)`, transition: ghost.go ? `transform .6s ${EASE}, width .6s ${EASE}` : "none" }}>
          <img {...guard} src={imgUrl(s.img, true)} alt="" className="specimen block w-full rounded-[2px]" style={{ aspectRatio: "640 / 452" }} />
        </div>
      )}
    </li>
  );
}
