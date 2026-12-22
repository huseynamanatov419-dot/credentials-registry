/* Shared pieces of the chapter site: header, section heads, event cards, board cards, partner strip.
   Same tokens as the registry (DESIGN.md): grey ground, white sheets, carbon text, IMechE red, Lora / Onest /
   JetBrains Mono, hairlines and Lucide icons at stroke 1.5. Content comes from src/data/chapterContent.js. */
import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, Factory, Menu, Trophy, UserRound, Wrench, X } from "lucide-react";
import { useApp, go } from "../../store.jsx";
import { Logo, LangSwitch, LinkedInIcon, InstagramIcon, openContact } from "../../ui.jsx";
import FeedbackDialog from "../../components/FeedbackDialog.jsx";
import { BRAND } from "../../core/brand.js";
import { CHAPTER, KINDS } from "../../data/chapterContent.js";

export const SW = 1.5; /* Lucide stroke width across the chapter site */
export const useChapter = () => { const { lang } = useApp(); return { lang, c: CHAPTER[lang] || CHAPTER.en }; };

/* in-app navigation: path (and optional #section) without a page reload */
export const link = (to) => (e) => {
  e.preventDefault();
  const [page, hash] = to.split("#");
  if (location.pathname !== (page || "/")) go(page || "/");
  if (!hash) return setTimeout(() => scrollTo(0, 0), 60);
  /* the page may still be loading: look for the section for up to two seconds */
  let tries = 0;
  const seek = () => { const el = document.getElementById(hash); if (el) el.scrollIntoView({ behavior: "smooth" }); else if (++tries < 20) setTimeout(seek, 100); };
  setTimeout(seek, 80);
};

export function ChapterNav() {
  const { c } = useChapter();
  const { path } = useApp();
  const [compact, setCompact] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => { const f = () => setCompact(scrollY > 24); f(); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f); }, []);
  useEffect(() => setOpen(false), [path]);
  const items = [["/about", c.nav.about], ["/events", c.nav.events], ["/board", c.nav.board], ["/about#partners", c.nav.partners]];
  const here = (to) => !to.includes("#") && path.startsWith(to);
  return (
    <header className="no-print sticky top-0 z-40 px-3 pt-3 sm:px-5">
      {/* one floating bar: logo left, the four links in a white pill in the middle, language and the red button right */}
      <div className={`relative mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-3 rounded-full px-3 transition-[background-color,box-shadow,border-color] duration-500 ease-out-expo sm:px-4 ${compact || open ? "border border-line bg-[#dcdcd9]/80 shadow-[0_14px_40px_-24px_rgba(20,20,19,.35)] backdrop-blur-[14px]" : "border border-transparent"}`}>
        <Logo />
        <nav aria-label="Chapter" className="absolute left-1/2 hidden -translate-x-1/2 md:block">
          <ul className="flex items-center gap-0.5 rounded-full border border-black/10 bg-white p-1 shadow-[0_8px_24px_-18px_rgba(20,20,19,.4)]">
            {items.map(([to, label]) => (
              <li key={to}><a href={to} onClick={link(to)} aria-current={here(to) ? "page" : undefined}
                className={`inline-flex h-9 items-center rounded-full px-4 text-[14px] transition-colors ${here(to) ? "bg-ink text-white" : "text-ink hover:bg-paper/70"}`}>{label}</a></li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-3">
          <LangSwitch />
          <a href="/verify" onClick={link("/verify")} className="group hidden h-10 items-center gap-1.5 rounded-full bg-seal pl-4 pr-3.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-seal-2 sm:inline-flex">
            {c.home.verifyId}<ArrowUpRight size={16} strokeWidth={SW} aria-hidden className="transition-transform group-hover:-translate-y-px group-hover:translate-x-px" /></a>
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="chapter-menu" aria-label={open ? c.nav.close : c.nav.menu}
            className="grid h-11 w-11 place-items-center rounded-full border border-black/10 bg-white text-ink md:hidden">{open ? <X size={20} strokeWidth={SW} /> : <Menu size={20} strokeWidth={SW} />}</button>
        </div>
      </div>
      {open && (
        <nav id="chapter-menu" aria-label="Chapter" className="mx-auto mt-2 max-w-[1240px] rounded-[22px] border border-black/10 bg-white p-3 shadow-[0_18px_44px_-24px_rgba(20,20,19,.35)] md:hidden">
          <ul>
            {items.map(([to, label]) => <li key={to}><a href={to} onClick={link(to)} className="flex h-12 items-center rounded-[14px] px-3 text-[16px] text-ink hover:bg-paper/60">{label}</a></li>)}
          </ul>
          <a href="/verify" onClick={link("/verify")} className="mt-2 flex h-12 items-center justify-center gap-1.5 rounded-full bg-seal text-[14px] font-semibold text-white">{c.home.verifyId}<ArrowUpRight size={16} strokeWidth={SW} aria-hidden /></a>
        </nav>
      )}
    </header>
  );
}

/* the chapter's own footer: address, contact, pages, and what the registry and the museum show */
export function ChapterFooter() {
  const { c } = useChapter();
  const f = c.home.foot;
  const pages = [["/about", c.nav.about], ["/events", c.nav.events], ["/board", c.nav.board], ["/verify", c.foot.registry], ["/museum", f.museum]];
  const socials = [["LinkedIn", BRAND.links.linkedin, LinkedInIcon], ["Instagram", BRAND.links.instagram, InstagramIcon]].filter(([, u]) => u);
  return (
    <footer className="no-print border-t border-line">
      <div className="mx-auto grid max-w-[1240px] gap-10 px-5 py-14 sm:grid-cols-2 sm:px-8 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-5 max-w-[300px] text-[14px] leading-relaxed text-muted">{c.home.trust}</p>
        </div>
        <div>
          <h2 className="font-mono text-[11.5px] tracking-[0.12em] text-faint">{f.address}</h2>
          <address className="mt-4 text-[14.5px] not-italic leading-relaxed text-ink">{f.addr.map((l) => <span key={l} className="block">{l}</span>)}</address>
        </div>
        <div>
          <h2 className="font-mono text-[11.5px] tracking-[0.12em] text-faint">{f.contact}</h2>
          {BRAND.email ? <a href={`mailto:${BRAND.email}`} className="link-u mt-4 inline-block text-[14.5px]">{BRAND.email}</a>
            : <p className="mt-4 text-[14.5px] text-faint">{f.email}</p>}
          <ul className="mt-4 flex gap-2">
            {socials.map(([n, u, Icon]) => (
              <li key={n}><a href={u} target="_blank" rel="noreferrer" aria-label={n} className="grid h-10 w-10 place-items-center rounded-full border border-line bg-raised text-ink transition-colors hover:border-ink"><Icon /></a></li>
            ))}
          </ul>
          <button type="button" onClick={openContact} className="link-u mt-4 text-[14px] text-ink">{f.write}</button>
        </div>
        <nav aria-label={f.pages}>
          <h2 className="font-mono text-[11.5px] tracking-[0.12em] text-faint">{f.pages}</h2>
          <ul className="mt-4 space-y-2 text-[14.5px]">
            {pages.map(([to, label]) => <li key={to}><a href={to} onClick={link(to)} className="link-u text-ink">{label}</a></li>)}
          </ul>
        </nav>
      </div>
      <div className="mx-auto flex max-w-[1240px] flex-col gap-3 border-t border-line px-5 py-6 text-[12.5px] text-muted sm:px-8 md:flex-row md:items-start md:justify-between">
        <span>© 2026 {c.title}</span>
        <p className="max-w-[620px] leading-relaxed">{f.notice}</p>
      </div>
      <FeedbackMount />
    </footer>
  );
}

/* the contact dialog lives in the registry footer; the chapter footer mounts its own copy */
function FeedbackMount() {
  const [open, setOpen] = useState(false);
  useEffect(() => { const h = () => setOpen(true); addEventListener("cv:contact", h); return () => removeEventListener("cv:contact", h); }, []);
  return <FeedbackDialog open={open} onClose={() => setOpen(false)} />;
}

/* a section opening: a short mono kicker, then the Lora heading */
export function Head({ kicker, title, id, action }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="font-mono text-[11.5px] tracking-[0.14em] text-faint">{kicker}</p>
        <h2 id={id} className="display mt-3 max-w-[720px] text-[clamp(28px,3.4vw,44px)] leading-[1.08] text-ink">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export function More({ to, children }) {
  return (
    <a href={to} onClick={link(to)} className="group inline-flex items-center gap-2 text-[14px] font-medium text-ink">
      <span className="link-u">{children}</span><ArrowRight size={16} strokeWidth={SW} className="transition-transform group-hover:translate-x-0.5" aria-hidden />
    </a>
  );
}

export const PILLAR_ICONS = { wrench: Wrench, factory: Factory, trophy: Trophy };

/* events: filter chips (All / Upcoming / Past) over a grid of white cards */
export function Events({ events, limit, chips = true }) {
  const { c, lang } = useChapter();
  const [show, setShow] = useState("all");
  const list = events.filter((e) => show === "all" || e.when === show);
  const shown = limit ? list.slice(0, limit) : list;
  const fmt = (d) => (/^\d{4}-\d{2}$/.test(d) ? d.replace("-", " · ") : d);
  return (
    <>
      {chips && <div role="group" aria-label={c.events.filter} className="inline-flex rounded-full border border-line bg-white/60 p-1">
        {["all", "upcoming", "past"].map((k) => (
          <button key={k} type="button" aria-pressed={show === k} onClick={() => setShow(k)}
            className={`h-9 rounded-full px-4 text-[13.5px] transition-colors ${show === k ? "bg-ink text-white" : "text-muted hover:text-ink"}`}>{c.events[k]}</button>
        ))}
      </div>}
      {!shown.length ? <p className="mt-8 text-[15px] text-muted">{c.events.empty}</p> : (
        <ul className={`${chips ? "mt-8" : ""} grid gap-px overflow-hidden rounded-[14px] border border-line bg-line sm:grid-cols-2 lg:grid-cols-3`}>
          {shown.map((e) => {
            const t = e[lang] || e.en;
            return (
              <li key={e.id} className="flex flex-col bg-raised p-6">
                <div className="flex items-center justify-between gap-3 font-mono text-[11.5px] tracking-[0.08em] text-faint">
                  <span>{fmt(e.date)}</span>
                  <span className={e.when === "upcoming" ? "text-seal" : ""}>{(KINDS[e.kind] || {})[lang] || e.kind}</span>
                </div>
                <h3 className="display mt-4 text-[21px] leading-snug text-ink">{t.title}</h3>
                <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{t.text}</p>
                <div className="mt-auto flex flex-wrap gap-2 pt-5 text-[12px]">
                  {e.placeholder && <span className="rounded-full border border-dashed border-line-strong px-2.5 py-0.5 text-faint">{c.events.placeholder}</span>}
                  {e.registry && <span className="rounded-full bg-sunk px-2.5 py-0.5 font-mono text-[11px] text-muted">{e.registry} · {c.events.cert}</span>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

const LinkedIn = (p) => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={SW} strokeLinejoin="round" {...p}>
    <rect x="3" y="3" width="18" height="18" rx="2" /><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7" />
  </svg>
);

/* people: a monochrome portrait (or its placeholder), name, role, LinkedIn */
export function People({ people }) {
  const { c, lang } = useChapter();
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {people.map((p, i) => (
        <li key={i} className="overflow-hidden rounded-[14px] border border-line bg-raised">
          <div className="relative aspect-[4/5] bg-sunk">
            {p.photo ? <img src={p.photo} alt="" className="h-full w-full object-cover grayscale" loading="lazy" />
              : <div role="img" aria-label={c.board.photo} className="grid h-full place-items-center text-line-strong"><UserRound size={56} strokeWidth={1} /></div>}
          </div>
          <div className="flex items-start justify-between gap-3 p-5">
            <div>
              <div className="display text-[19px] leading-tight text-ink">{p.name}</div>
              <div className="mt-1 font-mono text-[11.5px] tracking-[0.08em] text-faint">{p.role[lang] || p.role.en}</div>
            </div>
            {p.linkedin ? <a href={p.linkedin} target="_blank" rel="noreferrer" aria-label={`${c.board.linkedin} ${p.name}`} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line text-muted hover:border-ink hover:text-ink"><LinkedIn /></a>
              : <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-dashed border-line text-line-strong"><LinkedIn /></span>}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Partners({ partners }) {
  return (
    <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-[14px] border border-line bg-line sm:grid-cols-3 lg:grid-cols-6">
      {partners.map((p) => (
        <li key={p.name} className="grid h-24 place-items-center bg-raised px-4 text-center">
          {p.logo ? <img src={p.logo} alt={p.name} className="max-h-10 max-w-full object-contain opacity-70 grayscale" loading="lazy" />
            : <span className="font-mono text-[12.5px] tracking-[0.06em] text-faint">{p.name}</span>}
        </li>
      ))}
    </ul>
  );
}

/* the top of the inner pages */
export function PageHead({ kicker, title, lead }) {
  return (
    <div className="mx-auto max-w-[1240px] px-5 pb-10 pt-10 sm:px-8 sm:pt-16">
      <p className="font-mono text-[11.5px] tracking-[0.14em] text-faint">{kicker}</p>
      <h1 className="display mt-4 max-w-[860px] text-[clamp(36px,5vw,64px)] leading-[1.04] text-ink">{title}</h1>
      {lead && <p className="mt-5 max-w-[640px] text-[17px] leading-relaxed text-muted">{lead}</p>}
    </div>
  );
}
