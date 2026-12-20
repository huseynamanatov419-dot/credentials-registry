import { useEffect, useRef, useState } from "react";
import FeedbackDialog from "./components/FeedbackDialog.jsx";
import { useApp, go } from "./store.jsx";
import { BRAND } from "./core/brand.js";

/* the IMechE ASOIU Student Chapter mark (transparent PNG); on dark ground it sits on a small white plate */
export function Logo({ dark = false, className = "" }) {
  return (
    <a href="/" onClick={(e) => { e.preventDefault(); go("/"); scrollTo(0, 0); }} aria-label="IMechE ASOIU Student Chapter · Credentials" className={`group inline-flex items-center ${className}`}>
      <span className={dark ? "rounded-[3px] bg-white px-2 py-1.5" : ""}>
        <img src="/imeche-logo.png" alt="IMechE ASOIU Student Chapter" width="292" height="120" className="block h-9 w-auto sm:h-10" />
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

const LinkedInIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4v11H3v-11Zm6.5 0h3.8v1.5h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1v5.45h-4v-4.83c0-1.15-.02-2.63-1.6-2.63-1.6 0-1.85 1.25-1.85 2.55v4.91h-4v-11Z" /></svg>
);
const InstagramIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4.2" /><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none" /></svg>
);

/* the footer: the Institution's motto and what this site is, quick links, the two channels, and the
   Feedback & Contact form */
export function Footer() {
  const { t } = useApp();
  const f = t.foot;
  const [fb, setFb] = useState(false);
  useEffect(() => { const f = () => setFb(true); addEventListener("cv:contact", f); return () => removeEventListener("cv:contact", f); }, []);
  const nav = (e, to, hash) => { e.preventDefault(); go(to); setTimeout(() => (hash ? document.getElementById(hash)?.scrollIntoView({ behavior: "smooth" }) : scrollTo(0, 0)), 80); };
  const social = [["LinkedIn", BRAND.links.linkedin, LinkedInIcon], ["Instagram", BRAND.links.instagram, InstagramIcon]].filter(([, u]) => u);
  return (
    <footer className="band relative overflow-hidden bg-seal text-white">
      <div className="relative mx-auto grid max-w-[1240px] gap-12 px-5 pb-12 pt-16 sm:px-8 lg:grid-cols-[1.6fr_1fr]">
        <div>
          <Logo dark />
          <p className="display mt-8 max-w-[560px] text-[clamp(26px,3vw,38px)] italic leading-[1.12] text-white" lang="en">{f.motto}</p>
          <p className="mt-4 max-w-[520px] text-[14px] leading-relaxed text-white/65">{f.about}</p>
          <nav aria-label={f.links} className="mt-8">
            <ul className="flex flex-wrap gap-x-7 gap-y-3 text-[14px]">
              <li><a href="/" onClick={(e) => nav(e, "/")} className="link-u text-white/85 hover:text-white">{f.overview}</a></li>
              <li><a href="/museum" onClick={(e) => nav(e, "/museum")} className="link-u text-white/85 hover:text-white">{f.museum}</a></li>
              <li><a href="/#trust" onClick={(e) => nav(e, "/", "trust")} className="link-u text-white/85 hover:text-white">{f.aboutUs}</a></li>
              <li><button type="button" onClick={() => setFb(true)} className="link-u text-white/85 hover:text-white">{f.feedback}</button></li>
            </ul>
          </nav>
        </div>
        <div className="lg:justify-self-end">
          <div className="kicker !text-white/50">{f.follow}</div>
          <ul className="mt-4 flex gap-3">
            {social.map(([name, url, Icon]) => (
              <li key={name}>
                <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`${name} · IMechE ASOIU`}
                  className="group inline-flex h-12 items-center gap-2.5 rounded-full border border-white/25 pl-3.5 pr-4 text-[14px] text-white/90 transition-all duration-300 ease-out-expo hover:-translate-y-0.5 hover:border-white hover:bg-white hover:text-seal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-white/10 transition-colors duration-300 group-hover:bg-seal group-hover:text-white"><Icon /></span>{name}
                </a>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => setFb(true)}
            className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-md bg-white px-5 text-[14px] font-medium text-seal transition-transform duration-300 hover:-translate-y-0.5">{f.feedback} →</button>
        </div>
      </div>
      <div className="relative border-t border-white/10">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3 px-5 py-5 font-mono text-[11px] text-white/45 sm:px-8">
          <span>© {new Date().getFullYear()} IMechE ASOIU Student Chapter</span>
          <a href="/admin" onClick={(e) => { e.preventDefault(); go("/admin"); }} className="hover:text-white/80">{f.admin}</a>
        </div>
      </div>
      <FeedbackDialog open={fb} onClose={() => setFb(false)} />
    </footer>
  );
}

/* opens the Feedback & Contact form from anywhere (the footer owns it) */
export const openContact = () => dispatchEvent(new Event("cv:contact"));

/* the header: the mark on the left, a few plain words in the middle, language and "Get in touch" on the right */
export function TopNav() {
  const { t, path } = useApp();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => { const f = () => setScrolled(scrollY > 8); f(); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f); }, []);
  const to = (e, page, hash) => {
    e.preventDefault();
    if (path !== page) go(page);
    setTimeout(() => (hash ? document.getElementById(hash)?.scrollIntoView({ behavior: "smooth" }) : scrollTo({ top: 0, behavior: "smooth" })), path !== page ? 120 : 0);
  };
  const links = [["/", "", t.nav.overview], ["/museum", "", t.museum.nav], ["/", "programs", t.nav.programs], ["/", "faq", t.nav.faq]];
  const on = (pg, h) => !h && (pg === "/" ? path === "/" : path.startsWith(pg));
  const Links = ({ className }) => (
    <ul className={className}>
      {links.map(([pg, h, l]) => (
        <li key={l}><a href={h ? `${pg}#${h}` : pg} onClick={(e) => to(e, pg, h)} aria-current={on(pg, h) ? "page" : undefined}
          className={`link-u whitespace-nowrap transition-colors ${on(pg, h) ? "text-ink" : "text-muted hover:text-ink"}`}>{l}</a></li>
      ))}
    </ul>
  );
  return (
    <header className={`no-print sticky top-0 z-40 transition-all duration-500 ease-out-expo ${scrolled ? "border-b border-line bg-paper/85 backdrop-blur-md" : "border-b border-transparent"}`}>
      <div className="mx-auto grid h-16 max-w-[1240px] grid-cols-[auto_1fr_auto] items-center gap-4 px-5 sm:h-[72px] sm:px-8">
        <Logo />
        <nav aria-label={t.nav.tabs} className="hidden justify-center md:flex"><Links className="flex items-center gap-7 text-[14.5px]" /></nav>
        <div className="col-start-3 flex items-center gap-4">
          <LangSwitch />
          <button type="button" onClick={openContact} className="whitespace-nowrap text-[14.5px] font-medium text-ink underline decoration-1 underline-offset-[5px] transition-colors hover:text-seal">{t.foot.contact}</button>
        </div>
      </div>
      <nav aria-label={t.nav.tabs} className="overflow-x-auto border-t border-line/70 px-5 py-2.5 md:hidden"><Links className="flex w-max items-center gap-5 text-[13.5px]" /></nav>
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
