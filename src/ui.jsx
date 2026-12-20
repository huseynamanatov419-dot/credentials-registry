import { useEffect, useRef, useState } from "react";
import { useApp, go } from "./store.jsx";
import { BRAND } from "./core/brand.js";

export function Logo({ dark = false, className = "" }) {
  return (
    <a href="/" onClick={(e) => { e.preventDefault(); go("/"); }} className={`group flex items-center gap-3 ${className}`}>
      <svg viewBox="0 0 48 48" className="h-9 w-9 shrink-0 transition-transform duration-700 ease-out-expo group-hover:rotate-[-8deg]" aria-hidden>
        <rect x="2" y="2" width="44" height="44" rx="13" fill={dark ? "#fff" : "#10324A"} />
        <circle cx="24" cy="21" r="10" fill="none" stroke={dark ? "#10324A" : "#fff"} strokeWidth="3.4" />
        <path d="M19.5 21.2l3.2 3.2 6-6.4" fill="none" stroke="#D9A441" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M17.5 29.5 15 39l5-2.6 3 4.2 1-9M30.5 29.5 33 39l-5-2.6-3 4.2-1-9" fill={dark ? "#10324A" : "#fff"} />
      </svg>
      <span className="leading-tight" lang="en">
        <span className={`block text-[15px] font-semibold tracking-tight ${dark ? "text-white" : "text-ink"}`}>{BRAND.short || BRAND.unit}</span>
        <span className={`block font-mono text-[10.5px] uppercase tracking-[0.16em] ${dark ? "text-white/60" : "text-muted"}`}>{BRAND.short ? BRAND.unit : "Registry"}</span>
      </span>
    </a>
  );
}

export function LangSwitch({ dark = false }) {
  const { lang, setLang } = useApp();
  return (
    <div className={`flex rounded-full border p-0.5 font-mono text-[11px] ${dark ? "border-white/20" : "border-line"}`}>
      {["az", "en"].map((l) => (
        <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l}
          className={`rounded-full px-2.5 py-1 uppercase transition-colors ${lang === l ? (dark ? "bg-white text-seal" : "bg-seal text-white") : dark ? "text-white/70 hover:text-white" : "text-muted hover:text-ink"}`}>{l}</button>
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
      {ex ? t.excellence : t.completion}
    </span>
  );
}

export function Footer() {
  const { t } = useApp();
  return (
    <footer className="relative overflow-hidden bg-seal text-white">
      <div className="guilloche-dark pointer-events-none absolute inset-0" />
      <div className="relative mx-auto grid max-w-[1240px] gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo dark />
          <p className="mt-5 max-w-[340px] text-[14px] text-white/70">{t.footer}.{BRAND.issuer ? ` ${BRAND.issuer}, ${BRAND.city}.` : ""}</p>
        </div>
        <div>
          <div className="kicker !text-white/50">{t.contact}</div>
          {BRAND.email ? <a className="link-u mt-3 inline-block text-[14px] text-white/90" href={`mailto:${BRAND.email}`}>{BRAND.email}</a> : <span className="mt-3 inline-block text-[14px] text-white/50">—</span>}
        </div>
        <div>
          <div className="kicker !text-white/50" lang="en">Social</div>
          <div className="mt-3 flex flex-col gap-1.5 text-[14px] text-white/90">
            {Object.entries(BRAND.links).filter(([, u]) => u).map(([k, u]) => <a key={k} className="link-u w-fit capitalize" href={u} target="_blank" rel="noreferrer">{k === "linkedin" ? "LinkedIn" : k}</a>)}
          </div>
        </div>
      </div>
      <div className="relative border-t border-white/10">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3 px-5 py-5 font-mono text-[11px] text-white/45 sm:px-8">
          <span>© {new Date().getFullYear()} {BRAND.issuer || BRAND.unit}</span>
          <span className="flex gap-5"><a href="/museum" onClick={(e) => { e.preventDefault(); go("/museum"); }} className="hover:text-white/80">{t.museum.nav}</a><a href="/admin" onClick={(e) => { e.preventDefault(); go("/admin"); }} className="hover:text-white/80">{t.nav.admin}</a></span>
        </div>
      </div>
    </footer>
  );
}

export function TopNav({ sections = true }) {
  const { t } = useApp();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => { const f = () => setScrolled(scrollY > 8); f(); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f); }, []);
  const jump = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  return (
    <header className={`no-print sticky top-0 z-40 transition-all duration-500 ease-out-expo ${scrolled ? "border-b border-line bg-paper/85 backdrop-blur-md" : "border-b border-transparent"}`}>
      <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-4 px-5 sm:px-8">
        <Logo />
        <nav aria-label={t.nav.tabs} className="hidden items-center gap-7 text-[14px] text-muted md:flex">
          <PageTabs />
          {sections && (
            <span className="hidden items-center gap-6 xl:flex">
              {[["how", t.nav.how], ["tiers", t.nav.tiers], ["programs", t.nav.programs], ["faq", t.nav.faq]].map(([id, l]) => (
                <button key={id} onClick={() => jump(id)} className="link-u hover:text-ink">{l}</button>
              ))}
            </span>
          )}
        </nav>
        <div className="flex items-center gap-3">
          <LangSwitch />
          {sections ? <Button size="sm" onClick={() => { jump("verify"); setTimeout(() => document.getElementById("cid")?.focus(), 450); }}>{t.nav.verify}</Button>
            : <Button size="sm" variant="ghost" onClick={() => go("/")}>{t.nav.verify}</Button>}
        </div>
      </div>
      <div className="flex justify-center border-t border-line/70 px-5 pb-2 pt-2 md:hidden"><PageTabs /></div>
    </header>
  );
}

/* the two pages of the site, as tabs: the registry overview and the season's certificate museum */
export function PageTabs({ className = "" }) {
  const { t, path } = useApp();
  const tabs = [["/", t.nav.overview], ["/museum", t.museum.nav]];
  const on = (h) => (h === "/" ? path === "/" : path.startsWith(h));
  return (
    <span className={`inline-flex rounded-full border border-line bg-white/60 p-0.5 ${className}`}>
      {tabs.map(([h, l]) => (
        <a key={h} href={h} aria-current={on(h) ? "page" : undefined} onClick={(e) => { e.preventDefault(); go(h); scrollTo(0, 0); }}
          className={`inline-flex min-h-9 items-center rounded-full px-4 text-[13.5px] font-medium transition-colors duration-300 ${on(h) ? "bg-seal text-white" : "text-muted hover:text-ink"}`}>{l}</a>
      ))}
    </span>
  );
}
