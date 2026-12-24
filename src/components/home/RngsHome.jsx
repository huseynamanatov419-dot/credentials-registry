/* The home page below the hero, in the manner of the RNGS reference: an auto-scrolling strip of event cards on
   white, a big statement with the season's figures and the sponsor strip on carbon, four stacked "what we do"
   cards, and a row of testimonials on white. The page background moves between the chapter's tones as each
   section reaches the middle of the screen (ToneShell). Everything it shows comes from chapterContent.js. */
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, ArrowRight } from "lucide-react";
import EventMorphCard from "../ui/EventMorphCard.jsx";
import VerifyForm from "../VerifyForm.jsx";
import { EVENTS, KINDS, SPONSORS, TESTIMONIALS, HOME_MEDIA } from "../../data/chapterContent.js";
import { openContact } from "../../ui.jsx";
import { PHOTO_PLAN } from "../../data/eventPhotos.js";
import { useEventMedia, mediaFor } from "../../lib/useEventMedia.js";
import { eventView, link, useChapter } from "../../pages/chapter/parts.jsx";

export const TONES = { gray: "#DCDCD9", white: "#FFFFFF", carbon: "#141413" };

function useReduced() {
  const [r, setR] = useState(false);
  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)");
    const f = () => setR(m.matches); f(); m.addEventListener("change", f); return () => m.removeEventListener("change", f);
  }, []);
  return r;
}

function useSeen(ref, margin = "0px 0px -15% 0px") {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { rootMargin: margin });
    io.observe(el); return () => io.disconnect();
  }, [ref, margin]);
  return seen;
}

/* the page background follows the section that crosses the middle of the screen */
export function ToneShell({ children, className = "" }) {
  const box = useRef(null);
  const [tone, setTone] = useState("gray");
  useEffect(() => {
    const root = box.current; if (!root) return undefined;
    /* the last marked section whose top is above the middle of the screen sets the tone, so a jump (a link, a
       keyboard End) lands on the right colour too */
    let raf = 0;
    const pick = () => {
      raf = 0;
      const mid = innerHeight / 2; let t = "gray";
      root.querySelectorAll("[data-tone]").forEach((el) => { if (el.getBoundingClientRect().top <= mid) t = el.getAttribute("data-tone"); });
      setTone(t);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(pick); };
    pick(); addEventListener("scroll", on, { passive: true }); addEventListener("resize", on);
    return () => { removeEventListener("scroll", on); removeEventListener("resize", on); cancelAnimationFrame(raf); };
  }, []);
  return (
    <div ref={box} data-page-tone={tone} className={`rh-shell ${className}`} style={{ backgroundColor: TONES[tone] || TONES.gray, "--tone": TONES[tone] || TONES.gray }}>
      {children}
    </div>
  );
}

/* a hand-drawn red underline under a word */
function Underline({ children, draw }) {
  return (
    <span className="relative inline-block whitespace-nowrap">
      {children}
      <svg aria-hidden className="pointer-events-none absolute -bottom-[0.12em] left-[-2%] h-[0.2em] w-[104%] overflow-visible" viewBox="0 0 200 14" preserveAspectRatio="none" fill="none">
        <path d="M3 9 C 40 3, 90 12, 130 6 S 185 4, 197 8" stroke="#E30613" strokeWidth="5" strokeLinecap="round" pathLength="1"
          className={`rh-line ${draw ? "is-on" : ""}`} vectorEffect="non-scaling-stroke" style={{ strokeWidth: "0.11em" }} />
      </svg>
    </span>
  );
}

/* a red brush stroke behind a word, the word set slanted on top */
function Brush({ children, tone = "white" }) {
  return (
    <span className="relative inline-block px-[0.12em]">
      <svg aria-hidden className="absolute inset-[-8%_-4%] h-[116%] w-[108%]" viewBox="0 0 300 110" preserveAspectRatio="none">
        <defs>
          <filter id="rh-brush" x="-5%" y="-10%" width="110%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.04 0.25" numOctaves="2" seed="3" />
            <feDisplacementMap in="SourceGraphic" scale="9" />
          </filter>
        </defs>
        <path filter="url(#rh-brush)" fill="#E30613" d="M10 30 C 70 14, 160 10, 292 18 L 286 86 C 200 98, 110 100, 6 92 Z" />
      </svg>
      <span className={`relative inline-block -skew-x-6 italic ${tone === "white" ? "text-white" : "text-[#141413]"}`}>{children}</span>
    </span>
  );
}

function CountUp({ to, suffix = "", run }) {
  const reduced = useReduced();
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!run) return undefined;
    if (reduced) { setV(to); return undefined; }
    let raf = 0; const t0 = performance.now(), D = 1500;
    const step = (t) => { const k = Math.min(1, (t - t0) / D); setV(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf);
  }, [to, run, reduced]);
  return <>{v.toLocaleString("en-US")}{suffix}</>;
}

const big = "font-sans font-black uppercase leading-[0.95] tracking-[-0.035em]";
const label = "font-mono text-[11.5px] uppercase tracking-[0.18em]";

/* 2 ------- the events: kind pills and an endless, slowly moving strip of the event cards ------- */
export function EventsMarquee() {
  const { c, lang } = useChapter();
  const r = c.home.rngs;
  const media = useEventMedia();
  const reduced = useReduced();
  const [kind, setKind] = useState("all");
  const labels = { prev: c.events.prev, next: c.events.next, show: (i, n) => `${c.events.picture} ${i} / ${n}`, play: c.events.play };
  const all = useMemo(() => EVENTS.map((e) => ({ e, v: eventView(e, lang, c, media) })), [lang, c, media]);
  const withPhotos = all.filter((x) => x.v.real);
  const pool = withPhotos.length ? withPhotos : all;
  const kinds = [...new Set(pool.map((x) => x.e.kind))];
  const list = pool.filter((x) => kind === "all" || x.e.kind === kind);
  const moving = !reduced && list.length >= 4;
  const card = (x, key, inert) => (
    <div key={key} className="rh-mq-item w-[300px] shrink-0 sm:w-[340px]" {...(inert ? { inert: "", "aria-hidden": true } : null)}>
      <EventMorphCard title={x.v.title} kicker={x.v.kicker} synopsis={x.v.text} stats={x.v.stats.filter((s) => !s.detailOnly)} scenes={x.v.cardScenes} showCount={x.v.real}
        moreLabel={c.events.more} href={x.v.href} onMore={() => link(x.v.href)({ preventDefault() {} })} labels={labels} height="500px" />
    </div>
  );
  return (
    <section data-tone="white" aria-labelledby="rh-events" className="py-20 lg:py-28">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <p className={`${label} text-[#6e6e6b]`}>{r.eventsKicker}</p>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-6">
          <h2 id="rh-events" className={`${big} text-[clamp(38px,6vw,76px)] text-[#141413]`}>{r.eventsTitle}</h2>
          <a href="/events" onClick={link("/events")} className="group inline-flex h-10 items-center gap-2 rounded-full border border-[#141413] px-5 text-[12.5px] font-semibold uppercase tracking-[0.08em] text-[#141413] transition-colors hover:bg-[#141413] hover:text-white">
            {r.allEvents}<ArrowUpRight size={15} aria-hidden /></a>
        </div>
        {kinds.length > 1 && (
          <div role="group" aria-label={c.events.filter} className="mt-8 flex flex-wrap gap-2">
            {["all", ...kinds].map((k) => (
              <button key={k} type="button" onClick={() => setKind(k)} aria-pressed={kind === k}
                className={`h-9 rounded-full border px-4 font-mono text-[11.5px] uppercase tracking-[0.14em] transition-colors ${kind === k ? "border-[#141413] bg-[#141413] text-white" : "border-[#c6c6c2] text-[#141413] hover:border-[#141413]"}`}>
                {k === "all" ? r.all : (KINDS[k] || {})[lang] || k}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className={`rh-mq mt-10 ${moving ? "" : "is-still"}`} style={{ "--rh-dur": `${list.length * 7}s` }}>
        <div className="rh-mq-track" key={kind}>
          {list.map((x) => card(x, x.e.id))}
          {moving && list.map((x) => card(x, `${x.e.id}-2`, true))}
        </div>
      </div>
    </section>
  );
}

/* 3 ------- the statement, the figures and the sponsor strip, on carbon ------- */
export function Statement() {
  const { c } = useChapter();
  const r = c.home.rngs;
  const ref = useRef(null), seen = useSeen(ref);
  const st = useRef(null), stSeen = useSeen(st);
  const [a, w1, b, w2, rest] = r.statement;
  return (
    <section data-tone="carbon" aria-labelledby="rh-statement" className="py-24 text-white lg:py-36">
      <div ref={ref} className="mx-auto max-w-[1240px] px-5 text-center sm:px-8">
        <p className={`${label} text-white/55`}>IMechE · ASOIU · {new Date().getFullYear()}</p>
        <h2 id="rh-statement" className={`${big} mx-auto mt-6 max-w-[1100px] text-[clamp(36px,6.4vw,92px)] [text-wrap:balance]`}>
          {a} <Underline draw={seen}>{w1}</Underline> {b ? `${b} ` : ""}<Underline draw={seen}>{w2}</Underline> {rest}
        </h2>
        <p className="mx-auto mt-8 max-w-[560px] text-[13px] font-medium uppercase leading-relaxed tracking-[0.08em] text-white/70">{r.statementSub}</p>
        <a href="/about" onClick={link("/about")} className="group mt-8 inline-flex h-11 items-center gap-2 rounded-full bg-white px-6 text-[12.5px] font-bold uppercase tracking-[0.1em] text-[#141413] transition-colors hover:bg-[#E30613] hover:text-white">
          {r.about}<ArrowUpRight size={15} className="transition-transform group-hover:-translate-y-px group-hover:translate-x-px" aria-hidden /></a>
        <dl ref={st} className="mx-auto mt-16 grid max-w-[1000px] grid-cols-2 gap-y-10 sm:grid-cols-4">
          {r.stats.map((x) => (
            <div key={x.l} className="flex flex-col items-center">
              <dd className="m-0 font-sans text-[clamp(34px,4.4vw,56px)] font-black tracking-[-0.03em]"><CountUp to={x.v} suffix={x.s || ""} run={stSeen} /></dd>
              <dt className="order-2 mt-1 max-w-[160px] text-[12px] uppercase leading-snug tracking-[0.08em] text-white/55">{x.l}</dt>
            </div>
          ))}
        </dl>
      </div>
      <div className="mt-20 border-y border-white/10 py-7">
        <p className={`${label} mb-5 text-center text-white/45`}>{r.sponsorsLabel}</p>
        <div className="rh-mq rh-mq-logos" style={{ "--rh-dur": "38s" }}>
          <div className="rh-mq-track">
            {[0, 1].map((copy) => SPONSORS.map((s) => {
              const inner = s.logo ? <img src={s.logo} alt={copy ? "" : s.name} className="h-8 w-auto opacity-80 brightness-0 invert" /> : <span>{s.name}</span>;
              const cls = "rh-mq-item mx-8 inline-flex h-10 items-center font-mono text-[15px] tracking-[0.08em] text-white/60 transition-colors hover:text-white sm:mx-12";
              return s.url
                ? <a key={`${copy}-${s.name}`} href={s.url} target="_blank" rel="noopener noreferrer" className={cls} {...(copy ? { tabIndex: -1, "aria-hidden": true } : null)}>{inner}</a>
                : <span key={`${copy}-${s.name}`} className={cls} {...(copy ? { "aria-hidden": true } : null)}>{inner}</span>;
            }))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* 4 ------- what we do: headline and four stacked cards ------- */
const CARD_STYLE = [
  { bg: "#E30613", ink: "#FFFFFF", sub: "rgba(255,255,255,.82)", btn: "bg-white text-[#141413]", tone: "carbon" },
  { bg: "#FFFFFF", ink: "#141413", sub: "#4a4a48", btn: "bg-[#141413] text-white", tone: "carbon" },
  { bg: "#DCDCD9", ink: "#141413", sub: "#4a4a48", btn: "bg-[#141413] text-white", tone: "gray" },
  { bg: "#1E1E1C", ink: "#FFFFFF", sub: "rgba(255,255,255,.72)", btn: "bg-[#E30613] text-white", tone: "gray" },
];

function photoOf(media, id) {
  const plan = PHOTO_PLAN[id] || {}; const ev = EVENTS.find((e) => e.id === id);
  const m = ev ? mediaFor(media, ev).find((x) => x.id === plan.hero) : null;
  return m ? { src: m.thumbnailUrl, pos: plan.heroPos || "50% 45%" } : null;
}

export function WhatWeDo() {
  const { c } = useChapter();
  const r = c.home.rngs;
  const media = useEventMedia();
  const photos = [photoOf(media, "ansys"), null, photoOf(media, "wellops"), null];
  const [pre, word, post] = r.fuel;
  /* as the next card slides up over a stuck card, the stuck one sinks back a little and dims, so the stack never
     shows half-covered text, only the thin coloured edges of the cards behind */
  const cards = useRef([]);
  const reducedStack = useReduced();
  useEffect(() => {
    if (reducedStack) return undefined;
    const lg = matchMedia("(min-width: 1024px)");
    let raf = 0;
    const run = () => {
      raf = 0;
      const els = cards.current;
      els.forEach((el, i) => {
        if (!el) return;
        const next = els[i + 1];
        if (!lg.matches || !next) { el.style.transform = ""; el.style.filter = ""; return; }
        const a = el.getBoundingClientRect(), b = next.getBoundingClientRect();
        /* 0 when the next card is a card-height below, 1 when it has reached its stuck place */
        const k = Math.min(1, Math.max(0, 1 - (b.top - a.top - 14) / Math.max(1, a.height)));
        el.style.transform = `scale(${1 - 0.06 * k})`;
        el.style.filter = `brightness(${1 - 0.35 * k})`;
      });
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(run); };
    run(); addEventListener("scroll", on, { passive: true }); addEventListener("resize", on); lg.addEventListener("change", on);
    return () => { removeEventListener("scroll", on); removeEventListener("resize", on); lg.removeEventListener("change", on); cancelAnimationFrame(raf); };
  }, [reducedStack]);
  const visual = (i) => {
    if (i === 1) return (
      <div className="flex h-full flex-col justify-center gap-1 rounded-[20px] bg-[#141413] p-7 text-white">
        {r.visits.map((v, k) => (
          <div key={v} className="flex items-baseline gap-3 border-b border-white/10 py-2 last:border-0">
            <span className="font-mono text-[11px] text-[#E30613]">{String(k + 1).padStart(2, "0")}</span>
            <span className="font-sans text-[clamp(20px,2.2vw,30px)] font-black uppercase tracking-[-0.02em]">{v}</span>
          </div>
        ))}
      </div>
    );
    if (i === 3) return (
      <div className="flex h-full flex-col justify-center rounded-[20px] bg-white p-7 text-[#141413]">
        <p className={`${label} text-[#6e6e6b]`}>{r.verifyCaption}</p>
        <div className="mt-4 [&_form]:shadow-none"><VerifyForm big={false} fieldId="rh-cid" /></div>
        <p className="mt-5 font-mono text-[11.5px] tracking-[0.08em] text-[#6e6e6b]">GF(32) · DAMM · /verify</p>
      </div>
    );
    const p = photos[i];
    return (
      <div className="h-full overflow-hidden rounded-[20px] bg-[#141413]">
        {p && <img src={p.src} alt="" referrerPolicy="no-referrer" loading="lazy" className="h-full w-full object-cover" style={{ objectPosition: p.pos }} />}
      </div>
    );
  };
  return (
    <section aria-labelledby="rh-what" className="text-white">
      <div data-tone="carbon" className="mx-auto max-w-[1240px] px-5 pb-14 pt-24 text-center sm:px-8 lg:pt-32">
        <h2 id="rh-what" className={`${big} mx-auto max-w-[1000px] text-[clamp(36px,6.4vw,92px)] [text-wrap:balance]`}>
          {pre} <Brush>{word}</Brush> {post}
        </h2>
        <p className="mx-auto mt-8 max-w-[520px] text-[13px] font-medium uppercase leading-relaxed tracking-[0.08em] text-white/70">{r.fuelSub}</p>
        <p className={`${label} mt-12 text-white/55`}>{r.whatLabel}</p>
      </div>
      <ol className="mx-auto max-w-[1240px] px-3 pb-24 sm:px-6 lg:pb-32">
        {r.cards.map((card, i) => {
          const s = CARD_STYLE[i];
          return (
            <li key={card.n} data-tone={s.tone} className="rh-stack mb-6 lg:sticky" style={{ top: 96 + i * 14 }}>
              <article ref={(el) => { cards.current[i] = el; }} className="rh-card grid gap-6 rounded-[28px] p-6 shadow-[0_-24px_60px_-30px_rgba(0,0,0,.6)] sm:p-9 lg:h-[calc(100svh-150px)] lg:max-h-[620px] lg:min-h-[470px] lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:overflow-hidden"
                style={{ background: s.bg, color: s.ink }}>
                <div className="flex flex-col">
                  <h3 className={`${big} flex flex-wrap items-baseline gap-x-5 text-[clamp(28px,min(3.6vw,6.2svh),50px)]`}>
                    <span>{card.n}</span><span>{card.title}</span>
                  </h3>
                  <p className="mt-5 max-w-[440px] text-[16px] leading-relaxed" style={{ color: s.sub }}>{card.blurb}</p>
                  <ul className="mt-5 space-y-2">
                    {card.items.map((it) => (
                      <li key={it} className="flex items-center gap-3 text-[14.5px] font-medium">
                        <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: i === 0 ? "#FFFFFF" : "#E30613" }} />{it}
                      </li>
                    ))}
                  </ul>
                  <a href={card.to} onClick={link(card.to)} className={`group mt-8 inline-flex h-11 w-fit items-center gap-2 rounded-full px-6 text-[12.5px] font-bold uppercase tracking-[0.1em] lg:mt-auto ${s.btn}`}>
                    {card.cta}<ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" aria-hidden /></a>
                </div>
                <div className="min-h-[260px] lg:min-h-0">{visual(i)}</div>
              </article>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/* 5 ------- the real story: testimonials on white ------- */
export function Stories() {
  const { c, lang } = useChapter();
  const r = c.home.rngs;
  const [a, word, b, rest] = r.storyTitle;
  return (
    <section data-tone="white" aria-labelledby="rh-story" className="py-24 text-[#141413] lg:py-32">
      <div className="mx-auto max-w-[1240px] px-5 text-center sm:px-8">
        <h2 id="rh-story" className={`${big} mx-auto max-w-[1000px] text-[clamp(36px,6.4vw,92px)] [text-wrap:balance]`}>
          {a ? `${a} ` : ""}<Brush>{word}</Brush> {b}<br />{rest}
        </h2>
        <p className="mx-auto mt-8 max-w-[480px] text-[13px] font-medium uppercase leading-relaxed tracking-[0.08em] text-[#4a4a48]">{r.storySub}</p>
        <p className={`${label} mt-12 text-[#6e6e6b]`}>{r.storyLabel}</p>
      </div>
      <div className="rh-mq mt-10" style={{ "--rh-dur": `${TESTIMONIALS.length * 9}s` }}>
        <ul className="rh-mq-track">
          {[0, 1].map((copy) => TESTIMONIALS.map((t, i) => (
            <li key={`${copy}-${i}`} className="rh-mq-item flex w-[300px] shrink-0 flex-col rounded-[20px] border border-dashed border-[#c6c6c2] bg-[#f6f6f4] p-6 sm:w-[360px]" {...(copy ? { "aria-hidden": true } : null)}>
              <span aria-hidden className="font-sans text-[54px] font-black leading-[0.6] text-[#E30613]">“</span>
              <blockquote className="mt-4 flex-1 text-[15.5px] leading-relaxed text-[#6e6e6b]">{t.quote[lang] || t.quote.en}</blockquote>
              <div className="mt-6 border-t border-[#dcdcd9] pt-4">
                <div className="text-[14px] font-semibold text-[#6e6e6b]">{t.name}</div>
                <div className="font-mono text-[11.5px] tracking-[0.06em] text-[#9a9a96]">{t.role[lang] || t.role.en}</div>
              </div>
            </li>
          )))}
        </ul>
      </div>
    </section>
  );
}

/* the hero photo of an event, at a given size */
function eventPhoto(media, id, px = 1600) {
  const plan = PHOTO_PLAN[id] || {}; const ev = EVENTS.find((e) => e.id === id);
  const m = ev ? mediaFor(media, ev).find((x) => x.id === plan.hero) : null;
  return m ? { src: m.thumbnailUrl.replace(/=s\d+(-[a-z0-9-]+)?$/i, `=s${px}`), pos: plan.heroPos || "50% 45%", ev } : null;
}

/* 6 ------- what you gain: a framed preview on the left that follows the word chosen on the right ------- */
export function Gain() {
  const { c, lang } = useChapter();
  const g = c.home.gain;
  const media = useEventMedia();
  const [k, setK] = useState(0);
  const it = g.items[k];
  const preview = (item) => {
    if (item.k === "verify") return (
      <div className="flex h-full flex-col justify-center p-6 sm:p-8">
        <div className="mx-auto flex w-full max-w-[380px] flex-col items-center rounded-[16px] border border-[#141413]/10 bg-[#f6f6f4] p-6 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-[#141413] text-white" aria-hidden>
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3 4 6v6c0 4.5 3.4 7.9 8 9 4.6-1.1 8-4.5 8-9V6l-8-3Z" /><path d="m8.5 12 2.5 2.5 4.5-5" /></svg>
          </span>
          <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.16em] text-[#E30613]">{g.checked}</p>
          <p className="mt-2 text-[13px] text-[#4a4a48]">{g.verifyHint}</p>
          <div className="mt-4 w-full [&_form]:shadow-none"><VerifyForm big={false} fieldId="gain-cid" /></div>
        </div>
      </div>
    );
    const p = eventPhoto(media, item.event);
    const st = p && p.ev && p.ev.season;
    const v = p ? eventView(p.ev, lang, c, media) : null;
    return (
      <div className="relative h-full overflow-hidden">
        {p && <img key={p.src} src={p.src} alt="" referrerPolicy="no-referrer" className="gn-in absolute inset-0 h-full w-full object-cover" style={{ objectPosition: p.pos }} />}
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#141413]/80 to-transparent" />
        {v && (
          <div className="gn-in absolute inset-x-4 bottom-4 flex flex-wrap items-end justify-between gap-3 text-white">
            <div>
              <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-white/70">{v.kicker}</p>
              <p className="display mt-1 text-[20px] leading-tight">{v.title}</p>
            </div>
            {st && st.reg != null && (
              <div className="flex gap-2">
                <span className="rounded-full bg-white/90 px-3 py-1 font-mono text-[11.5px] text-[#141413]">{st.reg} {g.regs}</span>
                {st.acc != null && <span className="rounded-full bg-[#E30613] px-3 py-1 font-mono text-[11.5px] text-white">{st.acc} {g.acc}</span>}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };
  return (
    <section data-tone="white" aria-labelledby="gn-t" className="py-20 text-[#141413] lg:py-28">
      <div className="mx-auto grid max-w-[1240px] items-center gap-10 px-5 sm:px-8 lg:grid-cols-[1.08fr_1fr] lg:gap-16">
        <div className="rounded-[26px] bg-[#141413] p-5 text-white shadow-[0_40px_80px_-50px_rgba(20,20,19,.7)] sm:p-7">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#E30613]" aria-hidden />
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-white/60">{g.kicker}</p>
          </div>
          <h2 id="gn-t" className="display mt-4 text-[clamp(26px,3vw,38px)] leading-[1.12]">
            {g.title} <em className="italic text-[#ff6b6b]">{g.titleEm}</em> {g.titleEnd}
          </h2>
          <div className="mt-6 aspect-[4/3] overflow-hidden rounded-[18px] bg-white ring-1 ring-white/10">{preview(it)}</div>
        </div>
        <div>
          <ul className="flex flex-wrap items-baseline gap-x-6 gap-y-1" role="tablist" aria-label={g.kicker}>
            {g.items.map((x, i) => (
              <li key={x.k} role="presentation">
                <button type="button" role="tab" aria-selected={i === k} onClick={() => setK(i)} onMouseEnter={() => setK(i)} onFocus={() => setK(i)}
                  className={`display relative inline-flex items-baseline text-[clamp(34px,4.2vw,58px)] leading-[1.1] transition-colors ${i === k ? "italic text-[#141413]" : "text-[#b3b3ae] hover:text-[#6e6e6b]"}`}>
                  {i === k && <span aria-hidden className="absolute -left-4 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-[#E30613]" />}
                  {x.name}
                </button>
              </li>
            ))}
          </ul>
          <p key={it.k} className="gn-in mt-8 max-w-[460px] text-[16.5px] leading-relaxed text-[#4a4a48]" role="tabpanel">{it.text}</p>
          <a href={it.to} onClick={link(it.to)} className="group mt-7 inline-flex h-11 items-center gap-2 rounded-full border border-[#141413] px-6 text-[13px] font-semibold text-[#141413] transition-colors hover:bg-[#141413] hover:text-white">
            {it.cta}<ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" aria-hidden /></a>
        </div>
      </div>
    </section>
  );
}

/* 7 ------- the chapter reel: a muted looping video behind a floating card ------- */
export function Reel() {
  const { c } = useChapter();
  const r = c.home.reel;
  const media = useEventMedia();
  const poster = HOME_MEDIA.reel.poster ? { src: HOME_MEDIA.reel.poster, pos: "50% 50%" } : eventPhoto(media, HOME_MEDIA.reel.posterEvent, 1920);
  const [hasVideo, setHasVideo] = useState(true);
  const reduced = useReduced();
  const vid = useRef(null);
  const frame = useRef(null), card = useRef(null), shade = useRef(null), shadeC = useRef(null);
  /* as the reel scrolls up into view, the card glides from the centre to the left edge and stretches to the
     frame's full height, docking there as a side panel (the hero's text-on-the-left layout) */
  useEffect(() => {
    const f = frame.current, k = card.current, g = shade.current, gc = shadeC.current;
    if (!f || !k || !g || !gc) return;
    let raf = 0, h0 = 0;
    const clear = () => { k.style.cssText = ""; k.dataset.left = ""; g.style.opacity = "0"; gc.style.opacity = "1"; };
    const run = () => {
      raf = 0;
      if (window.innerWidth < 1024 || reduced) { clear(); return; }
      if (!h0) { clear(); h0 = k.offsetHeight; }
      const r = f.getBoundingClientRect(), vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, (vh * 0.9 - r.top) / (vh * 0.7)));
      const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      const W = r.width, H = r.height, w = k.offsetWidth, h = h0 + (H - h0) * e;
      Object.assign(k.style, {
        position: "absolute", margin: "0", left: `${((W - w) / 2) * (1 - e)}px`, top: `${(H - h) / 2}px`, height: `${h}px`,
        display: "flex", flexDirection: "column", justifyContent: "center",
        alignItems: e > 0.6 ? "flex-start" : "center",
      });
      k.dataset.left = e > 0.6 ? "1" : "";
      g.style.opacity = String(e);
      gc.style.opacity = String(1 - e);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(run); };
    const rs = () => { h0 = 0; on(); };
    run();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", rs);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", rs); cancelAnimationFrame(raf); };
  }, [reduced]);
  return (
    <section data-tone="gray" aria-labelledby="reel-t" className="px-3 py-3 sm:px-5">
      <div ref={frame} className="relative flex min-h-[78svh] items-center justify-center overflow-hidden rounded-[22px] bg-[#141413]">
        {poster && <img src={poster.src} alt="" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: poster.pos }} />}
        {hasVideo && !reduced && (
          <video ref={vid} className="absolute inset-0 h-full w-full object-cover" src={HOME_MEDIA.reel.src} autoPlay muted loop playsInline preload="metadata"
            poster={poster ? poster.src : undefined} onError={() => setHasVideo(false)} aria-hidden />
        )}
        <div className="absolute inset-0 bg-[#141413]/25" />
        <Viewfinder />
        <div ref={shadeC} aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse 42% 48% at 50% 50%, rgba(20,20,19,.62) 0%, rgba(20,20,19,.34) 45%, rgba(20,20,19,0) 100%)" }} />
        <div ref={shade} aria-hidden className="pointer-events-none absolute inset-0 opacity-0" style={{ background: "linear-gradient(90deg, rgba(20,20,19,.82) 0%, rgba(20,20,19,.62) 22%, rgba(20,20,19,.30) 36%, rgba(20,20,19,.08) 46%, rgba(20,20,19,0) 56%)" }} />
        <div ref={card} className="rl-card relative mx-4 w-full max-w-[560px] px-7 pb-8 pt-9 text-center text-white sm:px-10">
          <span aria-hidden className="rl-bar absolute inset-x-0 top-0 h-1 bg-[#E30613]" />
          <span className="rl-badge absolute right-4 top-4 font-mono text-[10px] uppercase tracking-[0.16em] text-[#6e6e6b]">{r.badge}</span>
          <h2 id="reel-t" className="display mt-4 text-[clamp(30px,3.6vw,46px)] leading-[1.1]">
            {r.title ? `${r.title} ` : ""}<em className="italic">{r.em}</em> {r.end}
          </h2>
          <p className="rl-sub mx-auto mt-4 max-w-[400px] text-[15px] leading-relaxed text-[#4a4a48]">{r.sub}</p>
          <a href="/events" onClick={link("/events")} className="rl-cta group mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#141413] px-6 text-[13px] font-semibold text-white transition-colors hover:bg-[#E30613]">
            {r.cta}<ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" aria-hidden /></a>
        </div>
      </div>
      <ReelCredit vid={vid} reduced={reduced} />
    </section>
  );
}

/* viewfinder corners around the reel, like a camera's frame guides */
function Viewfinder() {
  const k = "absolute h-6 w-6 border-white/70 sm:h-9 sm:w-9";
  return (
    <div aria-hidden className="pointer-events-none absolute inset-4 sm:inset-6">
      <span className={`${k} left-0 top-0 border-l-2 border-t-2`} /><span className={`${k} right-0 top-0 border-r-2 border-t-2`} />
      <span className={`${k} bottom-0 left-0 border-b-2 border-l-2`} /><span className={`${k} bottom-0 right-0 border-b-2 border-r-2`} />
    </div>
  );
}

const pad = (n) => String(n).padStart(2, "0");
const tc = (t) => `${pad(Math.floor(t / 3600))}:${pad(Math.floor(t / 60) % 60)}:${pad(Math.floor(t) % 60)}:${pad(Math.floor((t % 1) * 25))}`;

/* the videographer's credit, under the reel: a hand-drawn arrow (the hero's arrow, in ink) points up at the video */
function ReelCredit({ vid, reduced }) {
  const { c, lang } = useChapter();
  const cr = HOME_MEDIA.reel.credit;
  const r = c.home.reel;
  const [t, setT] = useState(0);
  const [seen, setSeen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (reduced) return;
    const t0 = performance.now();
    const id = setInterval(() => {
      const v = vid.current;
      setT(v && v.readyState > 0 && !v.error ? v.currentTime : (performance.now() - t0) / 1000);
    }, 40);
    return () => clearInterval(id);
  }, [vid, reduced]);
  if (!cr) return null;
  const name = cr.name[lang] || cr.name.en, role = cr.role[lang] || cr.role.en;
  return (
    <div ref={box} className="flex justify-end px-2 pb-4 sm:px-10">
      <a href={cr.href} onClick={link(cr.href)} aria-label={`${r.credit}: ${name}, ${role}`} className="group flex items-start gap-1 text-[#141413]">
        <svg width="136" height="84" viewBox="0 0 136 84" fill="none" aria-hidden className="-mt-1 shrink-0">
          <defs>
            <filter id="rc-hand" x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="3" />
              <feDisplacementMap in="SourceGraphic" scale="2.6" />
            </filter>
          </defs>
          {(seen || reduced) && (
            <g filter="url(#rc-hand)" stroke="#141413" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M130 62 C104 72 78 68 74 52 C70 36 94 32 90 48 C86 64 52 58 44 8" pathLength="1" className="hh-draw" style={{ "--len": 1, animationDuration: "1.1s" }} />
              <path d="M34 18 L44 6 L53 18" className="hh-fade" style={{ animationDelay: "1.2s" }} />
            </g>
          )}
        </svg>
        <span className="flex flex-col pt-9">
          <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#6e6e6b]">
            <span className={`h-2 w-2 rounded-full bg-[#E30613] ${reduced ? "" : "rc-blink"}`} />REC · {r.credit}
          </span>
          <span className="display mt-1 text-[26px] italic leading-tight transition-colors group-hover:text-[#E30613] sm:text-[30px]">{name}</span>
          <span className="mt-1 flex flex-wrap items-center gap-x-3 font-mono text-[11px] text-[#4a4a48]">
            <span>{role}</span>
            <span className="tabular-nums text-[#141413]">{tc(t)}</span>
            <ArrowUpRight size={13} className="text-[#6e6e6b] transition-transform group-hover:-translate-y-px group-hover:translate-x-px group-hover:text-[#E30613]" aria-hidden />
          </span>
        </span>
      </a>
    </div>
  );
}

/* 8 ------- the outro: a soft, sideways-blurred photo with one line and two buttons ------- */
export function Outro() {
  const { c } = useChapter();
  const o = c.home.outro;
  return (
    <section data-tone="gray" aria-labelledby="outro-t" className="sticky top-0 z-0 h-[100svh] px-3 py-3 sm:px-5">
      <div className="relative flex h-full items-center justify-center overflow-hidden rounded-[22px]" style={{ background: HOME_MEDIA.outro.fallback }}>
        {HOME_MEDIA.outro.image && (
          <>
            <svg className="absolute h-0 w-0" aria-hidden><filter id="ot-motion"><feGaussianBlur stdDeviation="26 2" /></filter></svg>
            <img src={HOME_MEDIA.outro.image} alt="" className="absolute inset-[-6%] h-[112%] w-[112%] max-w-none object-cover opacity-90" style={{ filter: "url(#ot-motion) saturate(1.1)" }} />
          </>
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-[#141413]/10 via-[#141413]/25 to-[#141413]/45" />
        <div className="relative mx-5 max-w-[760px] text-center text-white">
          <h2 id="outro-t" className="display text-[clamp(30px,4.4vw,58px)] leading-[1.12] [text-wrap:balance]">
            {o.title} <em className="italic">{o.em}</em>
          </h2>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={openContact} className="inline-flex h-11 items-center gap-2 rounded-full border border-white/40 bg-white/15 px-6 text-[13px] font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/30">
              {o.contact}<ArrowUpRight size={15} aria-hidden /></button>
            <a href="/verify" onClick={link("/verify")} className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-6 text-[13px] font-semibold text-[#141413] transition-colors hover:bg-[#dcdcd9]">
              {o.verify}<ArrowRight size={15} aria-hidden /></a>
          </div>
        </div>
      </div>
    </section>
  );
}
