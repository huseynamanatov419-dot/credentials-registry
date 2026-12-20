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
      {ex ? t.excellence : t.completion}
    </span>
  );
}

/* The footer, editorial and wide: four columns (mission, channels, where we are, a one-line message),
   then the chapter's name set across the full width in Lora, then the small print. */
export function Footer() {
  const { t } = useApp();
  const f = t.foot;
  const [fb, setFb] = useState(false);
  const [msg, setMsg] = useState("");
  const [sent, setSent] = useState(""); // "" | sending | done | error | busy
  useEffect(() => { const h = () => setFb(true); addEventListener("cv:contact", h); return () => removeEventListener("cv:contact", h); }, []);
  const nav = (e, to, hash) => { e.preventDefault(); go(to); setTimeout(() => (hash ? document.getElementById(hash)?.scrollIntoView({ behavior: "smooth" }) : scrollTo(0, 0)), 120); };
  const quick = async (e) => {
    e.preventDefault();
    if (msg.trim().length < 5) return;
    setSent("sending");
    try {
      const r = await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: msg, category: "other", source: "footer" }) });
      if (r.ok) { setSent("done"); setMsg(""); } else setSent(r.status === 429 ? "busy" : "error");
    } catch { setSent("error"); }
  };
  const label = "font-mono text-[11px] uppercase tracking-[0.12em] text-[#6e6e6b]";
  const big = "text-[11px] font-medium uppercase tracking-[0.12em] text-[#141413]";
  return (
    <footer className="relative border-t border-[#c6c6c2] text-[#141413]">
      <div className="mx-auto max-w-[1240px] px-5 pt-16 sm:px-8 lg:pt-20">
        <div className="grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className={label}>{f.colMission}</p>
            <p className="display mt-4 max-w-[260px] text-[22px] italic leading-[1.25]" lang="en">{f.motto}</p>
            <button type="button" onClick={() => setFb(true)} className={`${big} mt-6 inline-flex items-center gap-1.5 border-b border-[#141413] pb-1 transition-colors hover:border-seal hover:text-seal`}>{f.getInTouch} <span aria-hidden>↗</span></button>
          </div>
          <div>
            <p className={label}>{f.colChannels}</p>
            {BRAND.email && <a href={`mailto:${BRAND.email}`} className="link-u mt-4 inline-block text-[15px]">{BRAND.email}</a>}
            <ul className={`${BRAND.email ? "mt-5" : "mt-4"} flex flex-col gap-3`}>
              {[["LinkedIn", BRAND.links.linkedin], ["Instagram", BRAND.links.instagram]].filter(([, u]) => u).map(([n, u]) => (
                <li key={n}><a href={u} target="_blank" rel="noopener noreferrer" className={`${big} inline-flex items-center gap-1.5 transition-colors hover:text-seal`}>{n} <span aria-hidden>↗</span></a></li>
              ))}
            </ul>
          </div>
          <div>
            <p className={label}>{f.colPlace}</p>
            <address className="mt-4 text-[15px] not-italic leading-relaxed">{f.address}</address>
            <p className="display mt-3 text-[17px] leading-snug text-[#3d3d3b]"><span className="block">40°22′43″ N</span><span className="block">49°50′53″ E</span></p>
          </div>
          <div>
            <p className={label} id="quick-fb">{f.colQuick}</p>
            <form onSubmit={quick} className="mt-4" aria-labelledby="quick-fb">
              <label htmlFor="quick-msg" className="sr-only">{f.quickPh}</label>
              <textarea id="quick-msg" rows={2} value={msg} maxLength={2000} onChange={(e) => { setMsg(e.target.value); if (sent && sent !== "sending") setSent(""); }}
                placeholder={f.quickPh} className="block w-full resize-none border-0 border-b border-[#141413]/40 bg-transparent px-0 pb-2 text-[15px] outline-none placeholder:text-[#6e6e6b] focus:border-[#141413]" />
              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="text-[12.5px] text-[#4a4a48]" aria-live="polite">{sent === "done" ? f.quickDone : sent === "error" ? t.fb.errServer : sent === "busy" ? t.fb.errBusy : ""}</span>
                <button type="submit" disabled={sent === "sending" || msg.trim().length < 5} className={`${big} shrink-0 transition-colors hover:text-seal disabled:text-[#6e6e6b]`}>{sent === "sending" ? t.fb.sending : f.quickSend} <span aria-hidden>→</span></button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* the chapter's name, across the page */}
      <div className="mx-auto max-w-[1240px] overflow-hidden px-5 pt-16 sm:px-8 lg:pt-24">
        <p aria-hidden className="display select-none whitespace-nowrap text-[#141413]" style={{ fontSize: "clamp(3.2rem, 11.5vw, 11rem)", letterSpacing: "-0.03em", lineHeight: 0.95, fontWeight: 500 }}>IMechE ASOIU</p>
      </div>

      <div className="mx-auto mt-8 flex max-w-[1240px] flex-col gap-4 border-t border-[#c6c6c2] px-5 py-6 text-[12.5px] text-[#4a4a48] sm:px-8 md:flex-row md:items-center md:justify-between">
        <span>© 2026 IMechE ASOIU Student Chapter · Official Credentials Registry</span>
        <nav aria-label={f.links}>
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            <li><a href="/" onClick={(e) => nav(e, "/")} className="link-u hover:text-[#141413]">{f.overview}</a></li>
            <li><a href="/museum" onClick={(e) => nav(e, "/museum")} className="link-u hover:text-[#141413]">{f.museum}</a></li>
            <li><a href="/#programs" onClick={(e) => nav(e, "/", "programs")} className="link-u hover:text-[#141413]">{t.nav.programs}</a></li>
            <li><a href="/#faq" onClick={(e) => nav(e, "/", "faq")} className="link-u hover:text-[#141413]">{t.nav.faq}</a></li>
            <li><a href="/admin" onClick={(e) => nav(e, "/admin")} className="link-u hover:text-[#141413]">{f.admin}</a></li>
          </ul>
        </nav>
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
    <header className="no-print relative z-40 bg-transparent">
      <div className="mx-auto grid h-16 max-w-[1240px] grid-cols-[auto_1fr_auto] items-center gap-4 px-5 sm:h-[72px] sm:px-8">
        <Logo />
        <nav aria-label={t.nav.tabs} className="hidden justify-center md:flex"><Links className="flex items-center gap-7 text-[14.5px]" /></nav>
        <div className="col-start-3 flex items-center gap-4">
          <LangSwitch />
          <button type="button" onClick={openContact} className="whitespace-nowrap text-[14.5px] font-medium text-ink underline decoration-1 underline-offset-[5px] transition-colors hover:text-seal">{t.foot.contact}</button>
        </div>
      </div>
      <nav aria-label={t.nav.tabs} className="overflow-x-auto px-5 pb-2 md:hidden"><Links className="flex w-max items-center gap-5 text-[13.5px]" /></nav>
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
