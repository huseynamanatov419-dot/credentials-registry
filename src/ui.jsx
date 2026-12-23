import { CHAPTER } from "./data/chapterContent.js";
import { useEffect, useRef, useState } from "react";
import { Search, UserRound, Globe, ChevronDown } from "lucide-react";
import FeedbackDialog from "./components/FeedbackDialog.jsx";
import { useApp, go } from "./store.jsx";
import { BRAND } from "./core/brand.js";

/* the IMechE ASOIU Student Chapter mark (transparent PNG); on dark ground it sits on a small white plate */
/* the credential registry lives at /verify; the chapter's own site is / */
export const REG = "/verify";

export function Logo({ dark = false, className = "" }) {
  return (
    <a href="/" onClick={(e) => { e.preventDefault(); go("/"); scrollTo(0, 0); }} aria-label="IMechE ASOIU Student Chapter · Credentials" className={`group inline-flex items-center ${className}`}>
      <span className={dark ? "rounded-[3px] bg-white px-2 py-1.5" : ""}>
        <img src="/imeche-logo.png" alt="IMechE ASOIU Student Chapter" width="292" height="120" className="block h-9 w-auto sm:h-10" />
      </span>
    </a>
  );
}

/* AZ / EN as words: the active language in carbon with a thin rule under it, the other in grey */
export function LangSwitch({ dark = false }) {
  const { lang, setLang } = useApp();
  return (
    <div className={`flex items-center gap-1.5 text-[13px] tracking-[0.06em] ${dark ? "text-white/60" : "text-[#6e6e6b]"}`} role="group" aria-label="Language">
      {["az", "en"].map((l, i) => (
        <span key={l} className="flex items-center gap-1.5">
          {i > 0 && <span aria-hidden>/</span>}
          <button type="button" onClick={() => setLang(l)} aria-pressed={lang === l}
            className={`min-h-8 uppercase transition-colors ${lang === l ? `font-semibold underline decoration-[1.5px] underline-offset-[6px] ${dark ? "text-white" : "text-[#141413]"}` : dark ? "hover:text-white" : "hover:text-[#141413]"}`}>{l}</button>
        </span>
      ))}
    </div>
  );
}

export function Button({ variant = "primary", size = "md", className = "", ...p }) {
  const v = {
    primary: "bg-seal text-white hover:bg-seal-2 shadow-[0_10px_30px_-12px_rgba(16,50,74,.6)]",
    gold: "bg-gold-bright text-ink hover:bg-[#e4b355]",
    ghost: "border border-line bg-raised/70 text-ink hover:border-seal-2 hover:text-seal",
    dark: "border border-white/20 text-white hover:bg-white/10",
    danger: "border border-bad/30 text-bad hover:bg-bad-tint",
  }[variant];
  const s = { sm: "h-9 px-3.5 text-[13px]", md: "h-11 px-5 text-[14px]", lg: "h-[52px] px-6 text-[15px]" }[size];
  return <button {...p} className={`inline-flex items-center justify-center gap-2 rounded-md font-medium transition-all duration-300 ease-out-expo active:scale-[.98] disabled:opacity-50 disabled:pointer-events-none ${v} ${s} ${className}`} />;
}

export const Kicker = ({ children, className = "" }) => <div className={`kicker ${className}`}>{children}</div>;

export function Reveal({ children, className = "", delay = 0, as: As = "div" }) {
  const ref = useRef(null);
  const [inV, setIn] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setIn(true); io.disconnect(); } }, { rootMargin: "0px 0px -10% 0px" });
    io.observe(el); return () => io.disconnect();
  }, []);
  return <As ref={ref} className={`reveal ${inV ? "in" : ""} ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</As>;
}

export function CountUp({ value, format = (v) => Math.round(v).toLocaleString("en-US"), duration = 1400 }) {
  const [v, setV] = useState(0);
  const ref = useRef(null);
  useEffect(() => {
    let raf, start;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; io.disconnect();
      const step = (ts) => { start ??= ts; const k = Math.min(1, (ts - start) / duration); setV(value * (1 - Math.pow(1 - k, 4))); if (k < 1) raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
    });
    if (ref.current) io.observe(ref.current);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [value, duration]);
  return <span ref={ref}>{format(v)}</span>;
}

export function TierBadge({ tier, t, size = "md" }) {
  const ex = tier === "excellence";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${size === "lg" ? "px-3.5 py-1.5 text-[14px]" : "px-2.5 py-0.5 text-[12px]"} ${ex ? "border-gold/40 bg-gold-soft/70 text-[#7a5612]" : "border-steel/30 bg-steel-soft text-steel"}`}>
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden><path d="M8 1.5l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.3l-3.8 2 .7-4.3-3.1-3 4.3-.6z" fill="currentColor" opacity={ex ? 1 : 0.55} /></svg>
      {ex ? t.excellence : tier === "verified" ? t.verifiedCred : t.completion}
    </span>
  );
}

const LinkedInIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="currentColor"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4v11H3v-11Zm6.5 0h3.8v1.5h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1v5.45h-4v-4.83c0-1.15-.02-2.63-1.6-2.63-1.6 0-1.85 1.25-1.85 2.55v4.91h-4v-11Z" /></svg>
);
const InstagramIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4.2" /><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none" /></svg>
);

/* The footer, editorial and wide: four columns (mission, channels, where we are, a one-line message),
   then the chapter's name set across the full width in Lora, then the small print. */
export function Footer() {
  const ch = CHAPTER[useApp().lang] || CHAPTER.en;
  const { t } = useApp();
  const f = t.foot;
  const [fb, setFb] = useState(false);
  useEffect(() => { const h = () => setFb(true); addEventListener("cv:contact", h); return () => removeEventListener("cv:contact", h); }, []);
  const nav = (e, to, hash) => { e.preventDefault(); go(to); setTimeout(() => (hash ? document.getElementById(hash)?.scrollIntoView({ behavior: "smooth" }) : scrollTo(0, 0)), 120); };
  const label = "font-mono text-[11px] uppercase tracking-[0.12em] text-[#6e6e6b]";
  const big = "text-[11px] font-medium uppercase tracking-[0.12em] text-[#141413]";
  return (
    <footer id="contact" className="relative scroll-mt-20 border-t border-[#c6c6c2] text-[#141413]">
      <div className="mx-auto max-w-[1240px] px-5 pt-16 sm:px-8 lg:pt-20">
        <div className="grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className={label}>{f.colMission}</p>
            <p className="display mt-4 max-w-[260px] text-[22px] italic leading-[1.25]" lang="en">{f.motto}</p>
          </div>
          <div>
            <p className={label}>{f.colChannels}</p>
            {BRAND.email && <a href={`mailto:${BRAND.email}`} className="link-u mt-4 inline-block text-[15px]">{BRAND.email}</a>}
            <ul className={`${BRAND.email ? "mt-5" : "mt-4"} flex flex-col gap-3.5`}>
              {[["LinkedIn", BRAND.links.linkedin, LinkedInIcon], ["Instagram", BRAND.links.instagram, InstagramIcon]].filter(([, u]) => u).map(([n, u, Icon]) => (
                <li key={n}><a href={u} target="_blank" rel="noopener noreferrer" lang="en" className="group inline-flex items-center gap-3 text-[13.5px] font-medium uppercase tracking-[0.12em] text-[#141413] transition-colors hover:text-seal">
                  <span className="grid h-9 w-9 place-items-center rounded-[6px] border border-[#141413]/25 bg-white/50 transition-colors duration-300 group-hover:border-[#141413] group-hover:bg-[#141413] group-hover:text-white"><Icon /></span>{n} <span aria-hidden>↗</span></a></li>
              ))}
            </ul>
          </div>
          <div>
            <p className={label}>{f.colPlace}</p>
            <a href="https://www.google.com/maps/search/?api=1&query=40.376667%2C49.851667" target="_blank" rel="noopener noreferrer" aria-label={`${f.address} · ${f.mapsAria}`}
              className="group mt-4 block">
              <address className="text-[15px] not-italic leading-relaxed transition-colors group-hover:text-seal">{f.address}</address>
              <span className="display mt-3 block text-[17px] leading-snug text-[#3d3d3b]"><span className="block">40°22′36″ N</span><span className="block">49°51′06″ E</span></span>
              <span className={`${big} mt-3 inline-flex items-center gap-1.5 border-b border-[#141413]/40 pb-0.5 group-hover:border-seal group-hover:text-seal`}>Google Maps <span aria-hidden>↗</span></span>
            </a>
          </div>
          <div>
            <p className={label}>{f.colQuick}</p>
            <p className="mt-4 max-w-[260px] text-[14.5px] leading-relaxed text-[#4a4a48]">{f.quickLead}</p>
            <button type="button" onClick={() => setFb(true)}
              className="group mt-5 inline-flex h-12 items-center gap-3 rounded-full border border-[#141413] pl-6 pr-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-[#141413] transition-colors duration-300 hover:bg-[#141413] hover:text-white">
              {f.getInTouch}<span className="grid h-8 w-8 place-items-center rounded-full bg-[#141413] text-white transition-transform duration-500 ease-out-expo group-hover:rotate-45 group-hover:bg-white group-hover:text-[#141413]" aria-hidden>↗</span>
            </button>
          </div>
        </div>
      </div>

      <div className="pt-16 lg:pt-24" />

      {/* the chapter's pages, and what the museum samples are */}
      <div className="mx-auto mt-8 flex max-w-[1240px] flex-col gap-3 border-t border-[#c6c6c2] px-5 pt-6 text-[13px] text-[#4a4a48] sm:px-8 md:flex-row md:items-start md:justify-between">
        <nav aria-label={ch.title}>
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            <li><a href="/" onClick={(e) => nav(e, "/")} className="link-u hover:text-[#141413]">{ch.title}</a></li>
            <li><a href="/about" onClick={(e) => nav(e, "/about")} className="link-u hover:text-[#141413]">{ch.nav.about}</a></li>
            <li><a href="/events" onClick={(e) => nav(e, "/events")} className="link-u hover:text-[#141413]">{ch.nav.events}</a></li>
            <li><a href="/board" onClick={(e) => nav(e, "/board")} className="link-u hover:text-[#141413]">{ch.nav.board}</a></li>
            <li><a href={REG} onClick={(e) => nav(e, REG)} className="link-u hover:text-[#141413]">{ch.foot.registry}</a></li>
          </ul>
        </nav>
        <p className="max-w-[460px] text-[12px] leading-relaxed text-[#5c5c59]">{ch.foot.notice}</p>
      </div>
      <div className="mx-auto mt-4 flex max-w-[1240px] flex-col gap-4 border-t border-[#c6c6c2] px-5 py-6 text-[12.5px] text-[#4a4a48] sm:px-8 md:flex-row md:items-center md:justify-between">
        <span className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-5">
          <span className="font-mono tabular-nums">© 2026 Institution of Mechanical Engineers · 1 Birdcage Walk, Westminster, London SW1H 9JJ</span>
          {/* example address until the chapter's own mailbox is confirmed */}
          <a href="mailto:imeche.asoiu@example.com" className="link-u w-fit hover:text-[#141413]">imeche.asoiu@example.com</a>
        </span>
        <nav aria-label={f.links}>
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            <li><a href={REG} onClick={(e) => nav(e, REG)} className="link-u hover:text-[#141413]">{f.overview}</a></li>
            <li><a href="/museum" onClick={(e) => nav(e, "/museum")} className="link-u hover:text-[#141413]">{f.museum}</a></li>
            <li><a href={`${REG}#programs`} onClick={(e) => nav(e, REG, "programs")} className="link-u hover:text-[#141413]">{t.nav.programs}</a></li>
            <li><a href={`${REG}#faq`} onClick={(e) => nav(e, REG, "faq")} className="link-u hover:text-[#141413]">{t.nav.faq}</a></li>
            <li><a href="/admin" onClick={(e) => nav(e, "/admin")} className="link-u hover:text-[#141413]">{f.admin}</a></li>
          </ul>
        </nav>
      </div>
      {/* the chapter's name, set large at the very bottom and fading into the page */}
      <p aria-hidden className="display pointer-events-none -mb-[0.2em] select-none overflow-hidden whitespace-nowrap text-center text-transparent [-webkit-background-clip:text] [background-clip:text]"
        style={{ fontSize: "clamp(56px, 15.5vw, 260px)", letterSpacing: "-0.04em", lineHeight: 0.9, fontWeight: 400,
          backgroundImage: "linear-gradient(to bottom, rgba(20,20,19,.34), rgba(20,20,19,0) 85%)" }}>IMechE ASOIU</p>
      <FeedbackDialog open={fb} onClose={() => setFb(false)} />
    </footer>
  );
}

/* opens the Feedback & Contact form from anywhere (the footer owns it) */
export const openContact = () => dispatchEvent(new Event("cv:contact"));

/* The tabs of the header: a carbon pill slides (with a little spring) under the active one, a faint pill
   follows the pointer over the others. */
function PillNav({ links, active, to, small = false }) {
  const box = useRef(null);
  const items = useRef([]);
  const [pill, setPill] = useState(null);
  const [hov, setHov] = useState(null);
  const measure = (i) => { const el = items.current[i]; return el ? { x: el.offsetLeft, w: el.offsetWidth } : null; };
  useEffect(() => {
    const f = () => setPill(active >= 0 ? measure(active) : null);
    f(); addEventListener("resize", f);
    document.fonts?.ready?.then(f);
    return () => removeEventListener("resize", f);
  }, [active]);
  const hp = hov != null && hov !== active ? measure(hov) : null;
  return (
    <ul ref={box} onPointerLeave={() => setHov(null)}
      className={`relative flex w-max items-center rounded-full ${small ? "gap-0.5 p-0.5 text-[13px]" : "gap-1 border border-[#141413]/10 bg-white/45 p-1 text-[14px]"}`}>
      <span aria-hidden className="pointer-events-none absolute inset-y-1 rounded-full bg-[#141413]/[.07] transition-[transform,width,opacity] duration-300 ease-out"
        style={{ width: hp?.w || 0, transform: `translateX(${hp?.x || 0}px)`, opacity: hp ? 1 : 0, left: 0 }} />
      <span aria-hidden className={`pill-active pointer-events-none absolute rounded-full bg-[#141413] shadow-[0_6px_16px_-8px_rgba(20,20,19,.6)] ${small ? "inset-y-0.5" : "inset-y-1"}`}
        style={{ width: pill?.w || 0, transform: `translateX(${pill?.x || 0}px)`, opacity: pill ? 1 : 0, left: 0 }} />
      {links.map(([pg, h, l], i) => (
        <li key={l} ref={(el) => (items.current[i] = el)} onPointerEnter={() => setHov(i)}>
          <a href={h ? `${pg}#${h}` : pg} onClick={(e) => to(e, pg, h)} aria-current={i === active ? (h ? "location" : "page") : undefined}
            className={`relative z-10 inline-flex items-center whitespace-nowrap rounded-full transition-colors duration-300 ${small ? "h-8 px-3" : "h-9 px-4"} ${i === active ? "text-white" : "text-[#3d3d3b] hover:text-[#141413]"}`}>{l}</a>
        </li>
      ))}
    </ul>
  );
}

/* The header, after Halden Peaks: a small kicker over the mark on the left, plain words in the middle with
   the active one underlined, and search, admin, language and "Get in touch" on the right. It stays on top
   (sticky) and morphs: wide and fully transparent at the top of the page, compact frosted glass with a
   hairline once the page scrolls. */
export function TopNav() {
  const { t, lang, setLang, path } = useApp();
  const [compact, setCompact] = useState(false);
  const [here, setHere] = useState("");
  useEffect(() => { const f = () => setCompact(scrollY > 24); f(); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f); }, []);
  /* on the overview, the section in view decides which word is underlined */
  useEffect(() => {
    if (path !== REG) { setHere(""); return; }
    const ids = ["programs", "faq"];
    const f = () => {
      let cur = "";
      for (const id of ids) { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top < innerHeight * 0.4) cur = id; }
      const faq = document.getElementById("faq");
      if (cur === "faq" && faq && faq.getBoundingClientRect().bottom < 0) cur = "";
      setHere(cur);
    };
    f(); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f);
  }, [path]);
  const to = (e, page, hash) => {
    e.preventDefault();
    if (path !== page) go(page);
    setTimeout(() => (hash ? document.getElementById(hash)?.scrollIntoView({ behavior: "smooth" }) : scrollTo({ top: 0, behavior: "smooth" })), path !== page ? 140 : 0);
  };
  const search = () => {
    const focus = () => { document.getElementById("verify")?.scrollIntoView({ behavior: "smooth" }); setTimeout(() => document.getElementById("cid")?.focus(), 450); };
    if (path !== REG) { go(REG); setTimeout(focus, 200); } else focus();
  };
  const links = [[REG, "", t.nav.overview], ["/museum", "", t.museum.nav], [REG, "programs", t.nav.programs], [REG, "faq", t.nav.faq]];
  const on = (pg, h) => (h ? path === REG && here === h : pg === REG ? path === REG && !here : path.startsWith(pg));
  const active = links.findIndex(([pg, h]) => on(pg, h));
  const icon = "grid h-9 w-9 place-items-center rounded-full text-[#141413] transition-colors hover:bg-white/60";
  return (
    <header className={`no-print sticky top-0 z-40 transition-[background-color,box-shadow,border-color,backdrop-filter] duration-500 ease-out-expo ${compact ? "border-b border-[#c6c6c2] bg-[#dcdcd9]/70 backdrop-blur-[14px] backdrop-saturate-150" : "border-b border-transparent bg-transparent"}`}>
      <div className={`mx-auto grid max-w-[1240px] grid-cols-[auto_1fr_auto] items-center gap-4 px-5 transition-[height] duration-500 ease-out-expo sm:px-8 ${compact ? "h-14" : "h-[76px] sm:h-[92px]"}`}>
        <div className="flex flex-col justify-center">
          <span lang="en" className={`overflow-hidden font-mono text-[11px] uppercase tracking-[0.18em] text-[#4a4a48] transition-all duration-500 ease-out-expo ${compact ? "max-h-0 opacity-0" : "mb-1.5 max-h-4 opacity-100"}`}>Official verification registry</span>
          <Logo />
        </div>
        <nav aria-label={t.nav.tabs} className="hidden justify-center md:flex"><PillNav links={links} active={active} to={to} /></nav>
        <div className="col-start-3 flex items-center gap-1 sm:gap-2">
          <button type="button" onClick={search} aria-label={t.nav.search} title={t.nav.search} className={icon}><Search size={18} aria-hidden /></button>
          <a href="/admin" onClick={(e) => { e.preventDefault(); go("/admin"); }} aria-label={t.foot.admin} title={t.foot.admin} className={`${icon} hidden sm:grid`}><UserRound size={18} aria-hidden /></a>
          <button type="button" onClick={() => setLang(lang === "az" ? "en" : "az")} aria-label={t.nav.lang} className="hidden h-9 items-center gap-1.5 rounded-full px-2 text-[13px] font-semibold uppercase tracking-[0.06em] text-[#141413] transition-colors hover:bg-white/60 sm:inline-flex">
            <Globe size={17} aria-hidden />{lang}<ChevronDown size={14} aria-hidden className="text-[#6e6e6b]" /></button>
          <span className="sm:hidden"><LangSwitch /></span>
          <button type="button" onClick={openContact} className="ml-1 hidden h-10 items-center rounded-[3px] bg-[#141413] px-4 text-[12px] font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#2a2a28] sm:inline-flex">{t.foot.getInTouch}</button>
        </div>
      </div>
      <nav aria-label={t.nav.tabs} className={`overflow-x-auto px-4 md:hidden ${compact ? "pb-2" : "pb-3"}`}><PillNav links={links} active={active} to={to} small /></nav>
    </header>
  );
}

/* the two pages of the site, as tabs: the registry overview and the season's certificate museum */
export function PageTabs({ className = "" }) {
  const { t, path } = useApp();
  const tabs = [[REG, t.nav.overview], ["/museum", t.museum.nav]];
  const on = (h) => (h === REG ? path === REG : path.startsWith(h));
  return (
    <span className={`inline-flex rounded-full border border-line bg-white/60 p-0.5 ${className}`}>
      {tabs.map(([h, l]) => (
        <a key={h} href={h} aria-current={on(h) ? "page" : undefined} onClick={(e) => { e.preventDefault(); go(h); scrollTo(0, 0); }}
          className={`inline-flex min-h-9 items-center rounded-full px-4 text-[13.5px] font-medium transition-colors duration-300 ${on(h) ? "bg-seal text-white" : "text-muted hover:text-ink"}`}>{l}</a>
      ))}
    </span>
  );
}
