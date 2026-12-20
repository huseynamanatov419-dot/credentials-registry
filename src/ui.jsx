import { useEffect, useRef, useState } from "react";
import { useApp, go } from "./store.jsx";
import { BRAND } from "./core/brand.js";

/* the registry mark: an anthracite tile, a red corner notch, a check (DESIGN.md §2: red is rationed) */
export function Mark({ className = "h-8 w-8", dark = false }) {
  return (
    <svg viewBox="0 0 32 32" className={`shrink-0 ${className}`} aria-hidden>
      <rect width="32" height="32" rx="7" fill={dark ? "#ffffff" : "#0F172A"} />
      <path d="M22 0h3a7 7 0 0 1 7 7v3z" fill="#E30613" />
      <path d="M9.5 16.5l4.2 4.2 8.8-9.2" fill="none" stroke={dark ? "#0F172A" : "#ffffff"} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ dark = false, className = "" }) {
  return (
    <a href="/" onClick={(e) => { e.preventDefault(); go("/"); }} className={`flex items-center gap-2.5 ${className}`}>
      <Mark dark={dark} />
      <span className="leading-tight" lang="en">
        <span className={`block text-[15px] font-bold tracking-[-0.01em] ${dark ? "text-white" : "text-ink"}`}>{BRAND.short || BRAND.unit}</span>
        <span className={`block text-[12.5px] ${dark ? "text-slate-300" : "text-muted"}`}>{BRAND.short ? BRAND.unit : "Registry"}</span>
      </span>
    </a>
  );
}

export function LangSwitch({ dark = false }) {
  const { lang, setLang } = useApp();
  return (
    <div role="group" aria-label="Language" className={`flex rounded-md border p-0.5 text-[13px] font-semibold ${dark ? "border-white/20" : "border-line-strong bg-white"}`}>
      {["az", "en"].map((l) => (
        <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l}
          lang={l} className={`min-h-8 rounded px-2.5 uppercase transition-colors ${lang === l ? (dark ? "bg-white text-ink" : "bg-ink text-white") : dark ? "text-white/70 hover:text-white" : "text-muted hover:text-ink"}`}>{l}</button>
      ))}
    </div>
  );
}

export function Button({ variant = "primary", size = "md", className = "", ...p }) {
  const v = {
    primary: "bg-ink text-white hover:bg-ink-2",
    ghost: "border border-line-strong bg-white text-ink hover:border-faint",
    dark: "border border-white/25 text-white hover:bg-white/10",
    danger: "border border-bad/40 bg-white text-bad hover:bg-bad-tint",
    dangerSolid: "bg-bad text-white hover:bg-[#991b1b]",
  }[variant];
  const s = { sm: "h-9 px-3 text-[14px]", md: "h-11 px-4 text-[15px]", lg: "h-12 px-5 text-[15px]" }[size];
  return <button {...p} className={`inline-flex items-center justify-center gap-2 rounded-md font-semibold transition-colors duration-150 disabled:pointer-events-none disabled:opacity-45 ${v} ${s} ${className}`} />;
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

/* figures are shown as they are: no counting animation (DESIGN.md §7) */
export function CountUp({ value, format = (v) => Math.round(v).toLocaleString("en-US") }) {
  return <span>{format(value)}</span>;
}

/* status pills (DESIGN.md §6): Excellence red, Completion ink on slate */
export function TierBadge({ tier, t, size = "md" }) {
  const ex = tier === "excellence";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border font-semibold ${size === "lg" ? "px-3 py-1 text-[14px]" : "px-2.5 py-0.5 text-[13px]"} ${ex ? "border-accent/35 bg-accent-tint text-accent-ink" : "border-line-strong bg-sunk text-ink"}`}>
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden><path d="M8 1.5l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.3l-3.8 2 .7-4.3-3.1-3 4.3-.6z" fill={ex ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" /></svg>
      {ex ? t.excellence : t.completion}
    </span>
  );
}

export function Footer() {
  const { t } = useApp();
  return (
    <footer className="border-t border-line bg-white">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-5 py-12 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-[340px] text-[14px] text-muted">{t.footer}.{BRAND.issuer ? ` ${BRAND.issuer}, ${BRAND.city}.` : ""}</p>
        </div>
        {BRAND.email && (
          <div>
            <div className="kicker">{t.contact}</div>
            <a className="link-u mt-3 inline-block text-[14px] text-ink" href={`mailto:${BRAND.email}`}>{BRAND.email}</a>
          </div>
        )}
        {Object.values(BRAND.links).some(Boolean) && (
          <div>
            <div className="kicker" lang="en">Social</div>
            <div className="mt-3 flex flex-col gap-1.5 text-[14px] text-ink">
              {Object.entries(BRAND.links).filter(([, u]) => u).map(([k, u]) => <a key={k} className="link-u w-fit capitalize" href={u} target="_blank" rel="noreferrer">{k === "linkedin" ? "LinkedIn" : k}</a>)}
            </div>
          </div>
        )}
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-5 py-5 text-[13px] text-faint sm:px-8">
          <span>© {new Date().getFullYear()} {BRAND.issuer || BRAND.unit}</span>
          <span className="flex gap-5"><a href="/museum" onClick={(e) => { e.preventDefault(); go("/museum"); }} className="link-u hover:text-ink">{t.museum.nav}</a><a href="/admin" onClick={(e) => { e.preventDefault(); go("/admin"); }} className="link-u hover:text-ink">{t.nav.admin}</a></span>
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
    <header className={`no-print sticky top-0 z-40 border-b transition-colors duration-200 ${scrolled ? "border-line bg-paper/90 backdrop-blur" : "border-transparent bg-paper"}`}>
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-5 sm:px-8">
        <Logo />
        {sections && (
          <nav aria-label="Sections" className="hidden items-center gap-7 text-[14px] font-medium text-muted lg:flex">
            {[["how", t.nav.how], ["tiers", t.nav.tiers], ["museum", t.museum.nav], ["faq", t.nav.faq]].map(([id, l]) => (
              <button key={id} onClick={() => jump(id)} className="link-u hover:text-ink">{l}</button>
            ))}
          </nav>
        )}
        <div className="flex items-center gap-3">
          <LangSwitch />
          {sections ? <Button size="sm" onClick={() => { jump("verify"); setTimeout(() => document.getElementById("cid")?.focus(), 450); }}>{t.nav.verify}</Button>
            : <Button size="sm" variant="ghost" onClick={() => go("/")}>{t.nav.verify}</Button>}
        </div>
      </div>
    </header>
  );
}
