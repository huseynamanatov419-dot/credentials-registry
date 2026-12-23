/* Event morph card: one card with two faces.
   At rest it is a dark, full-bleed picture: title and kind top left, four figures along the bottom.
   Hover it (or tab to it, or tap it) and the same card turns light: the picture insets into a rounded frame
   that becomes a carousel, the title moves under it and grows, a short text appears, three figures settle
   at the bottom and a "Know more" button fades in beside them (it is not on the dark face, so it never
   moves away from the pointer).
   Both faces are laid out for real as hidden "ghost" layouts and measured; every live layer is driven
   between its two boxes by one critically damped spring. Text carries two inks clipped at the frame's
   bottom edge, so it stays legible over the picture and over the card. Reduced motion switches instantly.
   Adapted from the "reading morph card" pattern to DESIGN.md: Lora titles, Onest text, JetBrains Mono
   figures, carbon / white / IMechE red. */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const lerp = (a, b, t) => a + (b - a) * t;
function seg(x, a, b) { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }
function springStep(x, v, target, omega, dt) {
  const d = x - target, c = v + omega * d, e = Math.exp(-omega * dt);
  return [target + (d + c * dt) * e, (c - omega * (d + c * dt)) * e];
}
function ringOffset(j, s, n) { const k = j + n * Math.round((s - j) / n); return k - s; }
const lead = (p, k) => 1 - Math.pow(1 - clamp01(p), k);
function inkCut(y, h, fb) { const cut = Math.min(Math.max(fb - y, 0), h); return [h - cut, cut]; }

const R_OUT = 18, INSET = 7, R_IN = R_OUT - INSET, OMEGA = 6;
const T_REST = 22, T_OPEN = 26; /* title size on each face */

const css =
  ".emc-card{position:relative;flex:none;max-width:100%;overflow:hidden;border-radius:18px;contain:layout paint;isolation:isolate;background:#fff;font-family:var(--font-sans);-webkit-tap-highlight-color:transparent;outline:none;box-shadow:0 28px 60px -28px rgba(20,20,19,.5),0 0 0 1px rgba(20,20,19,.08)}" +
  ".emc-card *,.emc-card *::before,.emc-card *::after{box-sizing:border-box}" +
  ".emc-card img{max-width:none}" +
  ".emc-card:focus-visible{box-shadow:0 28px 60px -28px rgba(20,20,19,.5),0 0 0 2px #b8050f}" +
  ".emc-ghost{position:absolute;inset:0;visibility:hidden;pointer-events:none;display:flex;flex-direction:column}" +
  ".emc-ghost-a{padding:22px 22px 20px;container-type:inline-size}" +
  ".emc-ghost-a .emc-head{display:flex;align-items:flex-start;gap:12px}" +
  ".emc-ghost-a .emc-headtxt{flex:1;min-width:0}" +
  ".emc-ghost-a .emc-gstats{margin-top:auto;display:grid;grid-template-columns:repeat(4,auto);justify-content:space-between}" +
  ".emc-ghost-a .emc-gstat{padding:0 0 0 10px}.emc-ghost-a .emc-gstat:first-child{padding-left:0}" +
  ".emc-ghost-b{padding:7px;container-type:inline-size}" +
  /* the open picture keeps most of the card, so a room shot still shows its people, not just the ceiling */
  ".emc-ghost-b .emc-gframe{flex:1 1 auto;min-height:40%}" +
  ".emc-ghost-b .emc-body{flex:none;padding:14px 12px 10px}" +
  ".emc-ghost-b .emc-foot{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;margin-top:14px}" +
  ".emc-ghost-b .emc-gstats{display:flex;gap:16px}" +
  ".emc-ghost-b .emc-gbtn{margin-left:auto}" +
  ".emc-t{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font-family:var(--font-display);font-weight:500;letter-spacing:-.015em;line-height:1.18}" +
  ".emc-a{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-family:var(--font-mono);font-size:11.5px;letter-spacing:.08em;line-height:1.3;margin-top:5px}" +
  ".emc-syn{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;font-size:13.5px;line-height:1.5;margin:12px 0 0;color:#4a4a48}" +
  ".emc-gs{display:inline-block;vertical-align:top}" +
  ".emc-sv{display:block;font-family:var(--font-mono);font-size:15px;font-weight:500;line-height:1.2;letter-spacing:-.01em;white-space:nowrap}" +
  ".emc-sl{display:block;font-size:11.5px;line-height:1.3;margin-top:3px;white-space:nowrap}" +
  ".emc-gbtn{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;border-radius:999px;font-size:13px;font-weight:600;line-height:1;white-space:nowrap}" +
  ".emc-ghost-a .emc-gbtn{height:36px;padding:0 16px}.emc-ghost-b .emc-gbtn{height:42px;padding:0 18px}" +
  ".emc-live{position:absolute;left:0;top:0;will-change:transform}" +
  ".emc-ink>span{display:block}.emc-ink>.emc-inkd{position:absolute;left:0;top:0;width:100%}" +
  ".emc-inkl .emc-t,.emc-inkl .emc-sv{color:#f4f4f2}.emc-inkd .emc-t,.emc-inkd .emc-sv{color:#141413}" +
  ".emc-inkl .emc-a{color:rgba(244,244,242,.7)}.emc-inkd .emc-a{color:#e30613}" +
  ".emc-inkl .emc-sl{color:rgba(244,244,242,.64)}.emc-inkd .emc-sl{color:#4a4a48}" +
  ".emc-div{background:rgba(255,255,255,.26)}" +
  ".emc-frame{position:absolute;left:0;top:0;overflow:hidden;background:#141413;z-index:0}" +
  ".emc-slide{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 40%;display:block;user-select:none;-webkit-user-drag:none}" +
  ".emc-scrim{position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(14,14,13,.6) 0%,rgba(14,14,13,0) 32%,rgba(14,14,13,0) 56%,rgba(14,14,13,.78) 100%)}" +
  ".emc-ctl{position:absolute;inset:0;pointer-events:none}" +
  ".emc-arrow{position:absolute;top:50%;width:32px;height:32px;margin-top:-16px;border-radius:999px;border:1px solid rgba(255,255,255,.34);background:rgba(20,20,19,.32);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);color:#fff;display:grid;place-items:center;cursor:pointer;padding:0;transition:background-color .2s}" +
  ".emc-arrow:hover{background:rgba(20,20,19,.55)}.emc-arrow svg{width:14px;height:14px;display:block}" +
  ".emc-dots{position:absolute;left:50%;bottom:8px;transform:translateX(-50%);display:flex;gap:2px}" +
  ".emc-dot{width:18px;height:18px;padding:0;border:0;background:none;cursor:pointer;display:grid;place-items:center}" +
  ".emc-dot::before{content:'';width:6px;height:6px;border-radius:999px;background:rgba(255,255,255,.45);transition:background-color .3s,width .3s}" +
  ".emc-dot[aria-current=true]::before{background:#e30613;width:14px}" +
  ".emc-count{position:absolute;right:10px;top:10px;padding:4px 9px;border-radius:999px;background:rgba(20,20,19,.45);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);color:#fff;font-family:var(--font-mono);font-size:11px;letter-spacing:.06em}" +
  ".emc-play{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:999px;background:rgba(227,6,19,.92);display:grid;place-items:center;color:#fff;box-shadow:0 10px 24px -10px rgba(20,20,19,.6);transition:transform .2s}" +
  ".emc-play:hover{transform:scale(1.06)}.emc-play svg{width:20px;height:20px;margin-left:3px}" +
  ".emc-btn{position:absolute;left:0;top:0;border:0;padding:0;border-radius:999px;cursor:pointer;font:inherit;font-size:13px;font-weight:600;line-height:1;white-space:nowrap;display:grid;place-items:center;overflow:hidden;background:none;z-index:3;text-decoration:none}" +
  ".emc-btn>.emc-glass{position:absolute;inset:0;border-radius:inherit;background:rgba(255,255,255,.14);box-shadow:inset 0 0 0 1px rgba(255,255,255,.34),inset 0 1px 0 rgba(255,255,255,.3);-webkit-backdrop-filter:blur(12px) saturate(1.2);backdrop-filter:blur(12px) saturate(1.2)}" +
  ".emc-btn>.emc-solid{position:absolute;inset:0;border-radius:inherit;background:#141413;box-shadow:inset 0 1px 0 rgba(255,255,255,.12)}" +
  ".emc-btn>.emc-bl{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:6px}.emc-btn>.emc-bl-l{color:#fbfbfa}.emc-btn>.emc-bl-d{color:#fff}" +
  ".emc-btn:hover>.emc-solid{background:#e30613}" +
  ".emc-bl svg{width:12px;height:12px}" +
  ".emc-btn:focus-visible,.emc-arrow:focus-visible,.emc-dot:focus-visible{outline:2px solid #b8050f;outline-offset:2px}" +
  ".emc-btnshadow{position:absolute;left:0;top:0;border-radius:999px;pointer-events:none;box-shadow:0 10px 22px -8px rgba(20,20,19,.45);z-index:2}" +
    "@container (max-width:380px){.emc-ghost-b .emc-gbtn{flex:1 1 100%;margin-left:0}}";

const ArrowUR = () => <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 9L9 3M4 3h5v5" /></svg>;

export default function EventMorphCard({
  title, kicker, synopsis, stats = [], scenes = [], moreLabel, href, onMore,
  labels = { prev: "Previous picture", next: "Next picture", show: (i, n) => `Picture ${i} of ${n}` },
  open, width = "100%", height = "500px", className, showCount = false, external = false, noButton = false,
}) {
  const cardRef = useRef(null), ghostA = useRef(null), ghostB = useRef(null);
  const live = useRef({ frame: null, scrim: null, ctl: null, title: null, author: null, btn: null, btnShadow: null, glass: null, solid: null, labelL: null, labelD: null, syn: null, slides: [], stats: [], dividers: [] });
  const geo = useRef(null);
  const anim = useRef({ m: 0, mv: 0, s: 0, sv: 0, raf: 0, last: 0, reduced: false });
  const target = useRef({ m: 0, s: 0 });

  const [hovered, setHovered] = useState(false);
  const [focusOpen, setFocusOpen] = useState(false);
  const [tapped, setTapped] = useState(false);
  const [index, setIndex] = useState(0);
  const isOpen = open ?? (hovered || focusOpen || tapped);
  const n = Math.max(scenes.length, 1);
  const shownStats = stats.filter((s) => !s.restOnly);

  const draw = useCallback(() => {
    const g = geo.current, L = live.current;
    if (!g || !cardRef.current) return;
    const { s } = anim.current;
    const m = seg(anim.current.m, 0, 1), mf = lead(m, 1.5), mt = lead(m, 2.4), mb = lead(m, 3);
    const at = (p, k) => ({ x: lerp(p[0].x, p[1].x, k), y: lerp(p[0].y, p[1].y, k), w: lerp(p[0].w, p[1].w, k), h: lerp(p[0].h, p[1].h, k) });
    const place = (el, b) => { el.style.transform = `translate3d(${b.x}px,${b.y}px,0)`; };
    const ink = (el, b, fb) => {
      const c = inkCut(b.y, b.h, fb), l = el.children[0], d = el.children[1];
      if (l) l.style.clipPath = `inset(0 -40px ${c[0]}px -40px)`;
      if (d) d.style.clipPath = `inset(${c[1]}px -40px 0 -40px)`;
    };
    const f = at(g.frame, mf), fb = f.y + f.h;
    if (L.frame) { place(L.frame, f); L.frame.style.width = f.w + "px"; L.frame.style.height = f.h + "px"; L.frame.style.borderRadius = lerp(R_OUT + 1, R_IN, mf) + "px"; }
    if (L.scrim) L.scrim.style.opacity = String(1 - seg(m, 0, 0.5));
    const ctl = seg(m, 0.9, 1);
    if (L.ctl) { L.ctl.style.opacity = String(ctl); L.ctl.style.pointerEvents = ctl > 0.6 ? "auto" : "none"; }
    L.slides.forEach((img, j) => {
      if (!img) return;
      const o = ringOffset(j, s, n), near = Math.abs(o) < 0.999;
      img.style.transform = `translate3d(${near ? o * f.w : 2 * f.w}px,0,0)`;
      img.style.visibility = near ? "visible" : "hidden";
    });
    const t = at(g.title, mt);
    if (L.title) { place(L.title, t); L.title.style.width = t.w + 1 + "px"; L.title.style.fontSize = lerp(T_REST, T_OPEN, mt) + "px"; ink(L.title, t, fb); }
    const a = at(g.author, mt);
    if (L.author) { place(L.author, a); L.author.style.width = a.w + 1 + "px"; ink(L.author, a, fb); }
    const b = at(g.btn, mb), cut = inkCut(b.y, b.h, fb);
    const bo = seg(m, 0.62, 1); /* the button fades in where it stays, once the card has opened */
    if (L.btn) {
      place(L.btn, b); L.btn.style.width = b.w + "px"; L.btn.style.height = b.h + "px";
      L.btn.style.opacity = String(bo); L.btn.style.pointerEvents = bo > 0.5 ? "auto" : "none";
      L.btn.tabIndex = bo > 0.5 ? 0 : -1;
    }
    if (L.btnShadow) { place(L.btnShadow, b); L.btnShadow.style.width = b.w + "px"; L.btnShadow.style.height = b.h + "px"; L.btnShadow.style.opacity = String(bo); }
    const top = `inset(0 0 ${cut[0]}px 0)`, bottom = `inset(${cut[1]}px 0 0 0)`;
    if (L.glass) L.glass.style.clipPath = top;
    if (L.labelL) L.labelL.style.clipPath = top;
    if (L.solid) L.solid.style.clipPath = bottom;
    if (L.labelD) L.labelD.style.clipPath = bottom;
    g.stats.forEach((p, i) => {
      const el = L.stats[i];
      if (!el) return;
      const r = at(p, m);
      place(el, r);
      el.style.opacity = String(stats[i] && stats[i].restOnly ? 1 - seg(m, 0, 0.25) : 1);
      ink(el, r, fb);
    });
    g.dividers.forEach((d, i) => {
      const el = L.dividers[i];
      if (!el) return;
      place(el, d); el.style.height = d.h + "px"; el.style.opacity = String(1 - seg(m, 0, 0.2));
    });
    const syn = seg(m, 0.84, 1);
    if (L.syn) { L.syn.style.transform = `translate3d(${g.synopsis.x}px,${g.synopsis.y + (1 - syn) * 8}px,0)`; L.syn.style.width = g.synopsis.w + "px"; L.syn.style.opacity = String(syn); }
  }, [n, stats]);

  const measure = useCallback(() => {
    const card = cardRef.current, A = ghostA.current, B = ghostB.current;
    if (!card || !A || !B) return;
    const cr = card.getBoundingClientRect();
    /* a card can sit inside a scaled parent (the home page's turning stand): screen rects are divided by that
       scale, so the shapes are measured in the card's own pixels whatever transform is around it */
    const k = cr.width ? card.offsetWidth / cr.width : 1, kh = cr.height ? card.offsetHeight / cr.height : 1;
    const box = { width: card.offsetWidth, height: card.offsetHeight };
    const r = (el) => { if (!el) return { x: 0, y: 0, w: 0, h: 0 }; const q = el.getBoundingClientRect(); return { x: (q.left - cr.left) * k, y: (q.top - cr.top) * kh, w: q.width * k, h: q.height * kh }; };
    const q = (root, sel) => root.querySelector(sel);
    const qa = (root, sel) => Array.prototype.slice.call(root.querySelectorAll(sel));
    const statsA = qa(A, ".emc-gs").map(r), statsB = qa(B, ".emc-gs").map(r);
    let bi = 0;
    const pairs = statsA.map((sa, i) => {
      if (stats[i] && stats[i].restOnly) {
        const prev = statsB[Math.max(bi - 1, 0)] || sa, prevA = statsA[Math.max(i - 1, 0)];
        return [sa, { x: prev.x + (sa.x - prevA.x), y: prev.y, w: sa.w, h: sa.h }];
      }
      return [sa, statsB[bi++] || sa];
    });
    geo.current = {
      frame: [{ x: -1, y: -1, w: box.width + 2, h: box.height + 2 }, r(q(B, ".emc-gframe"))],
      title: [r(q(A, ".emc-t")), r(q(B, ".emc-t"))],
      author: [r(q(A, ".emc-a")), r(q(B, ".emc-a"))],
      btn: [r(q(B, ".emc-gbtn")), r(q(B, ".emc-gbtn"))], /* the button lives on the light face only */
      stats: pairs,
      dividers: qa(A, ".emc-gdiv").map(r),
      synopsis: r(q(B, ".emc-syn")),
    };
    draw();
  }, [draw, stats]);

  const kick = useCallback(() => {
    const st = anim.current;
    if (st.raf) return;
    st.last = 0;
    const step = (now) => {
      const dt = st.last ? Math.min((now - st.last) / 1000, 1 / 30) : 1 / 60;
      st.last = now;
      const tg = target.current;
      if (st.reduced) { st.m = tg.m; st.mv = 0; st.s = tg.s; st.sv = 0; }
      else {
        const mm = springStep(st.m, st.mv, tg.m, OMEGA, dt); st.m = mm[0]; st.mv = mm[1];
        const ss = springStep(st.s, st.sv, tg.s, 7.5, dt); st.s = ss[0]; st.sv = ss[1];
      }
      const settled = Math.abs(st.m - tg.m) < 5e-4 && Math.abs(st.mv) < 5e-3 && Math.abs(st.s - tg.s) < 5e-4 && Math.abs(st.sv) < 5e-3;
      if (settled) { st.m = tg.m; st.mv = 0; st.s = tg.s; st.sv = 0; }
      draw();
      st.raf = settled ? 0 : requestAnimationFrame(step);
    };
    st.raf = requestAnimationFrame(step);
  }, [draw]);

  useEffect(() => { target.current.m = isOpen ? 1 : 0; kick(); }, [isOpen, kick]);
  useEffect(() => { target.current.s = index; kick(); }, [index, kick]);

  useLayoutEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const onMq = () => { anim.current.reduced = mq.matches; };
    onMq();
    mq.addEventListener("change", onMq);
    if (open) { anim.current.m = 1; target.current.m = 1; }
    measure();
    const ro = new ResizeObserver(() => measure());
    if (cardRef.current) ro.observe(cardRef.current);
    for (const gh of [ghostA.current, ghostB.current]) if (gh) gh.querySelectorAll(".emc-t,.emc-a,.emc-gbtn,.emc-gs,.emc-syn,.emc-gframe").forEach((el) => ro.observe(el));
    let alive = true;
    const onFonts = () => { if (alive) measure(); };
    document.fonts?.ready.then(onFonts);
    document.fonts?.addEventListener("loadingdone", onFonts);
    const st = anim.current;
    return () => {
      alive = false; ro.disconnect();
      document.fonts?.removeEventListener("loadingdone", onFonts);
      mq.removeEventListener("change", onMq);
      if (st.raf) cancelAnimationFrame(st.raf);
      st.raf = 0;
    };
  }, [measure]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!tapped) return;
    const onDown = (e) => { if (cardRef.current && !cardRef.current.contains(e.target)) setTapped(false); };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [tapped]);

  const go = (d) => setIndex((i) => i + d);
  const goTo = (j) => setIndex((i) => { const cur = ((i % n) + n) % n; let d = j - cur; if (d > n / 2) d -= n; if (d < -n / 2) d += n; return i + d; });
  const current = ((index % n) + n) % n;
  const stop = (e) => e.stopPropagation();
  const L = live.current;
  const statBlock = (s) => (<><span className="emc-sv">{s.value}</span><span className="emc-sl">{s.label}</span></>);

  return (
    <div ref={cardRef} className={"emc-card" + (className ? " " + className : "")} style={{ width, height }} tabIndex={0}
      role="group" aria-roledescription="event card" aria-label={`${title}, ${kicker}`} data-open={isOpen ? "true" : "false"}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") setHovered(true); }}
      onPointerLeave={(e) => { if (e.pointerType === "mouse") setHovered(false); }}
      onPointerUp={(e) => { if (e.pointerType === "mouse") return; if (e.target.closest("button,a")) return; setTapped((v) => !v); }}
      onFocus={(e) => { let visible = false; try { visible = e.target.matches(":focus-visible"); } catch { visible = true; } if (visible) setFocusOpen(true); }}
      onBlur={(e) => { if (!cardRef.current || !cardRef.current.contains(e.relatedTarget)) setFocusOpen(false); }}
      onKeyDown={(e) => {
        if (e.key === "Escape") { setFocusOpen(false); setTapped(false); return; }
        if (!isOpen) return;
        if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
        if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
      }}>
      <style>{css}</style>

      {/* ghost faces: laid out for real, never shown, measured for the morph */}
      <div ref={ghostA} className="emc-ghost emc-ghost-a" aria-hidden="true">
        <div className="emc-head">
          <div className="emc-headtxt"><span className="emc-t" style={{ fontSize: T_REST }}>{title}</span><span className="emc-a">{kicker}</span></div>
        </div>
        <div className="emc-gstats">
          {stats.map((s, i) => (
            <div key={i} style={{ position: "relative" }}>
              {i > 0 ? <span className="emc-gdiv" style={{ position: "absolute", left: 0, top: 2, bottom: 2, width: 1 }} /> : null}
              <div className="emc-gstat"><span className="emc-gs">{statBlock(s)}</span></div>
            </div>
          ))}
        </div>
      </div>
      <div ref={ghostB} className="emc-ghost emc-ghost-b" aria-hidden="true">
        <div className="emc-gframe" />
        <div className="emc-body">
          <span className="emc-t" style={{ fontSize: T_OPEN }}>{title}</span>
          <span className="emc-a">{kicker}</span>
          <p className="emc-syn">{synopsis}</p>
          <div className="emc-foot">
            <div className="emc-gstats">{shownStats.map((s, i) => <div key={i} className="emc-gstat"><span className="emc-gs">{statBlock(s)}</span></div>)}</div>
            <span className="emc-gbtn">{moreLabel}<ArrowUR /></span>
          </div>
        </div>
      </div>

      {/* live layers */}
      <div className="emc-frame" ref={(el) => { L.frame = el; }}>
        {scenes.map((sc, j) => (
          <img key={j} ref={(el) => { L.slides[j] = el; }} className="emc-slide" src={sc.src} alt={j === current ? sc.alt : ""} referrerPolicy={sc.remote ? "no-referrer" : undefined}
            aria-hidden={j === current ? undefined : true} width={1536} height={1024} loading="lazy" decoding="async" draggable={false}
            style={{ maxWidth: "none", width: "100%", height: "100%", ...(sc.viewBox ? { objectViewBox: sc.viewBox, objectPosition: "50% 50%" } : null), ...(sc.pos ? { objectPosition: sc.pos } : null) }} />
        ))}
        <div className="emc-scrim" ref={(el) => { L.scrim = el; }} />
        <div className="emc-ctl" ref={(el) => { L.ctl = el; }} style={{ opacity: 0 }}>
          {n > 1 && <>
          <button type="button" className="emc-arrow" style={{ left: 10 }} aria-label={labels.prev} onClick={() => go(-1)} onPointerUp={stop}>
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M10 3.5 5.5 8l4.5 4.5" /></svg>
          </button>
          <button type="button" className="emc-arrow" style={{ right: 10 }} aria-label={labels.next} onClick={() => go(1)} onPointerUp={stop}>
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3.5 10.5 8 6 12.5" /></svg>
          </button>
          </>}
          {showCount && n > 1 ? <span className="emc-count" aria-hidden="true">{current + 1} / {n}</span> : null}
          {scenes[current] && scenes[current].video && scenes[current].view ? (
            <a className="emc-play" href={scenes[current].view} target="_blank" rel="noopener noreferrer" aria-label={labels.play || "Play video"} onPointerUp={stop}>
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" /></svg>
            </a>
          ) : null}
          {n <= 10 && <div className="emc-dots">
            {scenes.map((_, j) => <button key={j} type="button" className="emc-dot" aria-label={labels.show(j + 1, n)} aria-current={j === current ? "true" : "false"} onClick={() => goTo(j)} onPointerUp={stop} />)}
          </div>}
        </div>
      </div>

      <div className="emc-live emc-ink" ref={(el) => { L.title = el; }} style={{ zIndex: 2 }}>
        <span className="emc-inkl"><span className="emc-t" style={{ fontSize: "inherit" }}>{title}</span></span>
        <span className="emc-inkd" aria-hidden="true"><span className="emc-t" style={{ fontSize: "inherit" }}>{title}</span></span>
      </div>
      <div className="emc-live emc-ink" ref={(el) => { L.author = el; }} style={{ zIndex: 2 }}>
        <span className="emc-inkl"><span className="emc-a" style={{ marginTop: 0 }}>{kicker}</span></span>
        <span className="emc-inkd" aria-hidden="true"><span className="emc-a" style={{ marginTop: 0 }}>{kicker}</span></span>
      </div>
      <p className="emc-live emc-syn" ref={(el) => { L.syn = el; }} style={{ margin: 0, opacity: 0, zIndex: 1 }}>{synopsis}</p>
      {stats.map((s, i) => (
        <div key={i} className="emc-live emc-ink" ref={(el) => { L.stats[i] = el; }} style={{ zIndex: 2 }}>
          <span className="emc-inkl">{statBlock(s)}</span>
          <span className="emc-inkd" aria-hidden="true">{statBlock(s)}</span>
        </div>
      ))}
      {stats.slice(1).map((_, i) => <div key={i} className="emc-live emc-div" ref={(el) => { L.dividers[i] = el; }} style={{ width: 1, zIndex: 2 }} aria-hidden="true" />)}
      <div className="emc-btnshadow" ref={(el) => { L.btnShadow = el; }} aria-hidden="true" style={noButton ? { visibility: "hidden" } : undefined} />
      <a className="emc-btn" href={href} ref={(el) => { L.btn = el; }} onClick={(e) => { if (onMore) { e.preventDefault(); onMore(); } }} onPointerUp={stop} aria-label={`${moreLabel}: ${title}`}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : null)} style={noButton ? { visibility: "hidden" } : undefined} tabIndex={noButton ? -1 : undefined} aria-hidden={noButton ? true : undefined}>
        <span className="emc-glass" ref={(el) => { L.glass = el; }} />
        <span className="emc-solid" ref={(el) => { L.solid = el; }} />
        <span className="emc-bl emc-bl-l" ref={(el) => { L.labelL = el; }}>{moreLabel}<ArrowUR /></span>
        <span className="emc-bl emc-bl-d" ref={(el) => { L.labelD = el; }} aria-hidden="true">{moreLabel}<ArrowUR /></span>
      </a>
    </div>
  );
}
