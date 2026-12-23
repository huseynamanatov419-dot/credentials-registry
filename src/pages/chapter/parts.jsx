/* Shared pieces of the chapter site: header, section heads, event cards, board cards, partner strip.
   Same tokens as the registry (DESIGN.md): grey ground, white sheets, carbon text, IMechE red, Lora / Onest /
   JetBrains Mono, hairlines and Lucide icons at stroke 1.5. Content comes from src/data/chapterContent.js. */
import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, Factory, Menu, Trophy, UserRound, Wrench, X } from "lucide-react";
import { useApp, go } from "../../store.jsx";
import { Logo, LangSwitch } from "../../ui.jsx";
import { CHAPTER, KINDS, FIELDS } from "../../data/chapterContent.js";
import { eventScenes } from "../../data/eventScenes.js";
import EventMorphCard from "../../components/ui/EventMorphCard.jsx";
import EventsStand from "../../components/ui/EventsStand.jsx";
import { useEventMedia, mediaFor } from "../../lib/useEventMedia.js";
import { PHOTO_PLAN, eventPhotos } from "../../data/eventPhotos.js";
import { TEAMS, MEMBERS } from "../../data/boardMembers.js";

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

/* overlay: for a page that opens with a full-bleed photo hero. The bar sits inside the hero as thin white words
   (logo, then the links beside it on the left; language and a small white pill on the right), with no pill behind
   the links, and it scrolls away with the hero instead of following the page. */
export function ChapterNav({ overlay = false }) {
  const { c } = useChapter();
  const { path } = useApp();
  const [compact, setCompact] = useState(false);
  const [open, setOpen] = useState(false);
  /* over a photo hero the bar is part of the hero: it does not follow the page, it scrolls away with the photo;
     on other pages it sticks to the top and turns compact after the first few pixels */
  useEffect(() => {
    if (overlay) { setCompact(false); return undefined; }
    const f = () => setCompact(scrollY > 24);
    f(); addEventListener("scroll", f, { passive: true });
    return () => removeEventListener("scroll", f);
  }, [overlay]);
  useEffect(() => setOpen(false), [path]);
  const items = [["/about", c.nav.about], ["/events", c.nav.events], ["/board", c.nav.board], ["/about#partners", c.nav.partners]];
  const here = (to) => !to.includes("#") && path.startsWith(to);
  return (
    <header className={`no-print z-40 px-3 pt-3 sm:px-5 ${overlay ? "relative -mb-[76px]" : "sticky top-0"}`}>
      {overlay && !compact && !open ? (
        /* inside the photo: thin white words only */
        <div className="relative mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-6 px-6 sm:px-10">
          <div className="flex items-center gap-9">
            <Logo />
            <nav aria-label="Chapter" className="hidden md:block">
              <ul className="flex items-center gap-7">
                {items.map(([to, label]) => (
                  <li key={to}><a href={to} onClick={link(to)} aria-current={here(to) ? "page" : undefined}
                    className={`inline-flex h-9 items-center text-[13.5px] tracking-[0.01em] transition-colors ${here(to) ? "text-white underline decoration-white/70 decoration-1 underline-offset-[7px]" : "text-white/75 hover:text-white"}`}>{label}</a></li>
                ))}
              </ul>
            </nav>
          </div>
          <div className="flex items-center gap-5">
            <LangSwitch dark />
            <a href="/verify" onClick={link("/verify")} className="group hidden h-9 items-center gap-1.5 rounded-full bg-white pl-4 pr-3.5 text-[13px] font-semibold text-ink transition-colors hover:bg-[#dcdcd9] sm:inline-flex">
              {c.home.verifyId}<ArrowUpRight size={15} strokeWidth={SW} aria-hidden className="transition-transform group-hover:-translate-y-px group-hover:translate-x-px" /></a>
            <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="chapter-menu" aria-label={c.nav.menu}
              className="grid h-10 w-10 place-items-center rounded-full border border-white/30 text-white md:hidden"><Menu size={19} strokeWidth={SW} /></button>
          </div>
        </div>
      ) : (
      /* one floating bar: logo left, the four links in a white pill in the middle, language and the red button right */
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
      )}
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

/* what an event card shows: words in the current language, four figures, three pictures, its page */
export function eventView(e, lang, c, media = {}) {
  const t = e[lang] || e.en, st = c.events.stat;
  const kind = (KINDS[e.kind] || {})[lang] || e.kind;
  const month = /^\d{4}-\d{2}$/.test(e.date)
    ? new Date(e.date + "-01T00:00:00").toLocaleDateString(lang === "az" ? "az-AZ" : "en-GB", { month: "short", year: "numeric" })
    : e.date;
  let stats;
  if (e.when === "upcoming") {
    stats = [{ value: month, label: st.date }, { value: st.soon, label: st.reg }, { value: st.baku, label: st.where }, { value: kind, label: st.format, restOnly: true }];
  } else if (e.apps == null) {
    /* an event without a registration count (a competition day, a social): date, photos, format, field */
    const pics = eventPhotos(mediaFor(media, e), PHOTO_PLAN[e.id]).length;
    stats = [
      { value: month, label: st.date },
      { value: pics ? String(pics) : "—", label: st.photos },
      { value: kind, label: st.format },
      { value: (FIELDS[e.field] || {})[lang] || e.field, label: st.field, restOnly: true },
    ];
  } else {
    /* figures from the 2026 activity database (seasonStats.js); certificates from the registry's issued sets */
    const certs = e.grads ? Object.values(e.grads).reduce((x, y) => x + y, 0) : null;
    const ss = e.season || { reg: e.apps };
    const pct = (v) => (v == null ? "—" : (Number.isInteger(v) ? String(v) : String(v).replace(".", lang === "az" ? "," : ".")) + "%");
    stats = [
      { value: String(ss.reg ?? "—"), label: st.apps },
      { value: ss.acc != null ? String(ss.acc) : "—", label: st.accepted },
      { value: pct(ss.rate), label: st.rate2 },
      { value: !e.cert ? "—" : certs != null ? String(certs) : "—", label: st.certs, restOnly: true },
      { value: ss.asoiu != null ? `${ss.asoiu} / ${ss.reg}` : "—", label: st.asoiu, detailOnly: true },
      { value: (FIELDS[e.field] || {})[lang] || e.field, label: st.field, detailOnly: true },
    ];
  }
  /* Drive photos and videos first, then photos written into the content, then the empty slots */
  const drive = eventPhotos(mediaFor(media, e), PHOTO_PLAN[e.id]);
  const scenes = drive.length
    ? drive.map((m, i) => ({ src: m.thumbnailUrl, small: m.smallUrl || m.thumbnailUrl, alt: `${t.title}, ${c.events.picture.toLowerCase()} ${i + 1}`, video: m.type === "video", view: m.viewUrl, remote: true, id: m.id }))
    : (e.photos || eventScenes(e.field)).map((src, i) => ({ src, alt: `${t.title}, ${c.events.picture.toLowerCase()} ${i + 1}` }));
  /* the event page keeps the group photo last; the card opens on it, so the group photo is each event's cover */
  const gid = (PHOTO_PLAN[e.id] || {}).group;
  const gi = gid ? drive.findIndex((m) => m.id === gid) : -1;
  /* the group photo fills the tall card, zoomed in on the people: the ceiling and the front desks are cropped away
     (object-view-box; browsers without it show the plain fill) */
  /* most group photos are taken from the back of the room: the people stand in the lower half, under the board */
  const GROUP_BOX = { wellops: "inset(36% 6% 0% 6%)", geostrike: "inset(24% 6% 8% 6%)", robotics: "inset(24% 6% 8% 6%)" };
  const whole = (sc) => ({ ...sc, viewBox: GROUP_BOX[e.id] || "inset(34% 6% 2% 6%)" });
  const cardScenes = gi >= 0 ? [whole(scenes[gi]), ...scenes.filter((_, i) => i !== gi)] : scenes;
  return { title: t.title, text: t.text, kicker: `${kind} · ${month}`, stats, scenes, cardScenes, total: scenes.length, real: drive.length > 0 || !!e.photos, href: `/events/${e.id}`, month, kind };
}

/* events: filter chips (All / Upcoming / Past) over morph cards */
export function Events({ events, limit, chips = true }) {
  const { c, lang } = useChapter();
  const media = useEventMedia();
  const [show, setShow] = useState("all");
  /* one chip per kind of event in the list (Training, Competition, Social, ...), shown once there are two kinds */
  const kinds = [...new Set(events.map((e) => e.kind))];
  const both = kinds.length > 1;
  const list = events.filter((e) => show === "all" || e.kind === show);
  const shown = limit ? list.slice(0, limit) : list;
  const labels = { prev: c.events.prev, next: c.events.next, show: (i, n) => `${c.events.picture} ${i} / ${n}`, play: c.events.play };
  return (
    <>
      {chips && both && <div role="group" aria-label={c.events.filter} className="inline-flex max-w-full flex-wrap gap-0.5 rounded-[22px] border border-line bg-white/60 p-1">
        {["all", ...kinds].map((k) => (
          <button key={k} type="button" aria-pressed={show === k} onClick={() => setShow(k)}
            className={`h-9 rounded-full px-4 text-[13.5px] transition-colors ${show === k ? "bg-ink text-white" : "text-muted hover:text-ink"}`}>{k === "all" ? c.events.all : (KINDS[k] || {})[lang] || k}</button>
        ))}
      </div>}
      {!shown.length ? <p className="mt-8 text-[15px] text-muted">{c.events.empty}</p> : (
        <ul className={`${chips && both ? "mt-8" : ""} grid gap-5 sm:grid-cols-2 lg:grid-cols-3`}>
          {shown.map((e) => {
            const v = eventView(e, lang, c, media);
            return (
              <li key={e.id} className="min-w-0">
                <EventMorphCard title={v.title} kicker={v.kicker} synopsis={v.text} stats={v.stats.filter((x) => !x.detailOnly)} scenes={v.cardScenes} showCount={v.real}
                  moreLabel={c.events.more} href={v.href} onMore={() => link(v.href)({ preventDefault() {} })} labels={labels} height="570px" />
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

/* the home page's events on a turning stand (EventsStand): the one in the middle is the full card */
export function EventsCarousel({ events }) {
  const { c, lang } = useChapter();
  const media = useEventMedia();
  const labels = { prev: c.events.prev, next: c.events.next, show: (i, n) => `${c.events.picture} ${i} / ${n}`, play: c.events.play };
  /* on the home page every card opens on a moment from the class (the hero shot: someone explaining at the board),
     never on the group photo; the group photo is left out here */
  const views = events.map((e) => {
    const v = eventView(e, lang, c, media);
    const plan = PHOTO_PLAN[e.id] || {};
    const rest = v.scenes.filter((sc) => sc.id !== plan.hero && sc.id !== plan.group);
    const hero = v.scenes.find((sc) => sc.id === plan.hero);
    return { ...v, cardScenes: hero ? [{ ...hero, pos: plan.heroPos }, ...rest] : rest.length ? rest : v.scenes };
  });
  const items = views.map((v, i) => ({ key: events[i].id, title: v.title, kicker: v.kicker, cover: v.real ? v.cardScenes[0]?.src : null, coverPos: v.cardScenes[0]?.pos }));
  return (
    <EventsStand items={items} labels={{ region: c.home.featured.title, prev: c.events.prevEvent, next: c.events.nextEvent }}
      renderMiddle={(i) => {
        const v = views[i];
        return (
          <EventMorphCard title={v.title} kicker={v.kicker} synopsis={v.text} stats={v.stats.filter((x) => !x.detailOnly)} scenes={v.cardScenes} showCount={v.real}
            moreLabel={c.events.more} href={v.href} onMore={() => link(v.href)({ preventDefault() {} })} labels={labels} height="570px" />
        );
      }} />
  );
}

/* one board member as the same morph card the events use: portrait at rest; hover opens it to the photo in a
   frame, the name, two lines about them, their team and the LinkedIn button (hidden when there is no profile) */
export function MemberCard({ p, height = "470px" }) {
  const { c, lang } = useChapter();
  const team = TEAMS.find((t) => t.id === p.team) || TEAMS[0];
  const tn = team.short[lang] || team.short.en;
  const role = p.role[lang] || p.role.en;
  const bio = p.bio ? (p.bio[lang] || p.bio.en) : (p.does[lang] || p.does.en).replace("{t}", tn);
  const stats = [
    { value: tn, label: c.board.team },
    { value: "2026/27", label: c.board.term },
    ...(p.field ? [{ value: p.field[lang] || p.field.en, label: c.board.field }] : []),
  ];
  return (
    <EventMorphCard title={p.name} kicker={role} synopsis={bio} stats={stats}
      scenes={p.photo ? [{ src: p.photo, alt: `${p.name}, ${role}`, pos: "50% 30%" }] : []}
      moreLabel={c.board.open} href={p.linkedin || undefined} external noButton={!p.linkedin}
      labels={{ prev: c.events.prev, next: c.events.next, show: (i, n) => `${c.events.picture} ${i} / ${n}` }} height={height} />
  );
}

/* the whole board, team by team */
export function BoardTeams() {
  const { lang, c } = useChapter();
  return (
    <div className="space-y-16">
      {TEAMS.map((t) => {
        const people = MEMBERS.filter((p) => p.team === t.id);
        if (!people.length) return null;
        return (
          <section key={t.id} aria-labelledby={`team-${t.id}`}>
            <div className="flex items-baseline justify-between gap-4 border-b border-line pb-3">
              <h2 id={`team-${t.id}`} className="display text-[28px] text-ink">{t[lang] || t.en}</h2>
              <span className="font-mono text-[12px] tracking-[0.08em] text-faint">{c.board.members(people.length)}</span>
            </div>
            <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {people.map((p) => <li key={p.id} className="min-w-0"><MemberCard p={p} /></li>)}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
