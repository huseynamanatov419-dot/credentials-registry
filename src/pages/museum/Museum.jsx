import { guard } from "../../core/specimen.js";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ShieldCheck } from "lucide-react";
import { useApp, go } from "../../store.jsx";
import { EXHIBITS, ORGANIZER, SEASON, imgUrl } from "../../content/museum.js";
import { useTilt } from "../../hooks/useTilt.js";
import { TopNav, Footer } from "../../ui.jsx";
import Carousel from "./Carousel.jsx";
import ExhibitDialog from "./ExhibitDialog.jsx";

/* The season gallery: a dark hall, a picture light over one gilded frame, and the real certificate
   designs of the season hung in it one at a time. The hung exhibit lives in the address
   (#geostrike-excellence) so it can be sent as a link. */
const keyIndex = () => Math.max(0, EXHIBITS.findIndex((e) => e.key === location.hash.slice(1)));

export default function Museum() {
  const { t, lang } = useApp();
  const m = t.museum;
  const [idx, setIdx] = useState(keyIndex);
  const [fade, setFade] = useState(false);
  const [open, setOpen] = useState(() => new URLSearchParams(location.search).has("open"));
  const timer = useRef(0);
  const tilt = useTilt(3);
  const ex = EXHIBITS[idx];
  const n = EXHIBITS.length;

  const pending = useRef(null);
  const show = useCallback((next) => {
    const k = (next + n) % n;
    pending.current = k; // a pick made mid-fade still lands when the fade ends
    if (fade || k === idx) return;
    setFade(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const t = pending.current;
      setIdx(t); history.replaceState(null, "", `#${EXHIBITS[t].key}`);
      requestAnimationFrame(() => setFade(false));
    }, 300);
  }, [idx, n, fade]);

  useEffect(() => { document.title = `${m.hall} · ${SEASON}`; }, [m.hall]);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    const f = () => setIdx(keyIndex());
    addEventListener("hashchange", f); return () => removeEventListener("hashchange", f);
  }, []);
  useEffect(() => {
    const f = (e) => {
      if (e.target.closest?.("input, textarea")) return;
      if (e.key === "ArrowRight") show(idx + 1);
      else if (e.key === "ArrowLeft") show(idx - 1);
    };
    addEventListener("keydown", f); return () => removeEventListener("keydown", f);
  }, [idx, show]);
  /* the neighbours load before the visitor asks for them */
  useEffect(() => { [idx + 1, idx - 1].forEach((k) => { const u = imgUrl(EXHIBITS[(k + n) % n].img); if (u) { const i = new Image(); i.src = u; } }); }, [idx, n]);

  const c = ex.course;
  const tierName = !ex.tier ? m.soon : ex.tier === "excellence" ? m.excellence : m.completion;
  return (
    <>
      <p className="print-only specimen-print-note">{lang === "en" ? "The museum shows sample templates only and cannot be printed. A real certificate is printed from its own page: credentials-registry.vercel.app/c/<ID>." : "Muzey yalnız nümunə şablonlarını göstərir və çap olunmur. Real sertifikat öz səhifəsindən çap edilir: credentials-registry.vercel.app/c/<ID>."}</p>
      <div className="museum-page contents">
      <TopNav sections={false} />
      <main id="main" className="gallery relative overflow-hidden" data-fade={fade ? "on" : "off"}>
        <div className="drape" aria-hidden />

        <header className="relative mx-auto max-w-[900px] px-5 pt-10 text-center sm:pt-12">
          <p className="font-mono text-[11.5px] uppercase tracking-[0.2em] text-[#c9ad6e]">{m.hall} · {ORGANIZER} · {SEASON}</p>
          <h1 className="display mx-auto mt-3 max-w-[720px] text-[clamp(26px,3.4vw,44px)] leading-[1.08] text-[#f3ead6]">{m.title}</h1>
        </header>

        <section aria-label={m.exhibit} className="relative mx-auto max-w-[1080px] px-4 pb-14 pt-8 sm:px-8">
          {/* the picture light, and the cone it throws */}
          <div className="beam" style={{ top: 64 }} aria-hidden />
          <Lamp />

          <div className="relative grid grid-cols-1 items-center gap-4 sm:grid-cols-[auto_1fr_auto] sm:gap-6">
            <Arrow dir={-1} label={m.prev} onClick={() => show(idx - 1)} className="hidden sm:inline-flex" />

            <figure className="mx-auto w-full max-w-[760px]">
              <div {...tilt} className="tilt gframe relative cursor-zoom-in" onClick={() => setOpen(true)}>
                <div className="mat">
                  <div className="relative" style={{ aspectRatio: "640 / 452" }}>
                    {ex.img ? (
                      <img {...guard} key={ex.img} src={imgUrl(ex.img)} srcSet={`${imgUrl(ex.img, true)} 640w, ${imgUrl(ex.img)} 1400w`}
                      sizes="(min-width: 1000px) 680px, 90vw" width="1400" height="989" alt={`${c.title} · ${tierName}`}
                      className="specimen sheet absolute inset-0 h-full w-full bg-white object-cover" />
                    ) : (
                      <div className="sheet absolute inset-0 grid place-items-center bg-[#f7f2e6] p-[8%] text-center">
                        <div>
                          <p className="font-mono text-[clamp(9px,1vw,11.5px)] uppercase tracking-[0.22em] text-[#8c6d32]">{m.soon}</p>
                          <p className="display mt-[3%] text-[clamp(18px,3.2vw,38px)] leading-tight text-[#2a2418]">{c.title}</p>
                          <p className="mx-auto mt-[3%] max-w-[44ch] text-[clamp(11px,1.3vw,14.5px)] text-[#6d6352]">{m.soonLine}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                <span className="glare" aria-hidden />
              </div>
              <figcaption className="mt-5 text-center">
                <button type="button" onClick={() => setOpen(true)} className="link-u font-mono text-[11.5px] uppercase tracking-[0.2em] text-[#c9ad6e] hover:text-[#f0d996]">{m.details} →</button>
              </figcaption>
            </figure>

            <Arrow dir={1} label={m.next} onClick={() => show(idx + 1)} className="hidden sm:inline-flex" />
          </div>

          {/* on phones the arrows sit under the frame */}
          <div className="mt-7 flex items-center justify-center gap-4 sm:hidden">
            <Arrow dir={-1} label={m.prev} onClick={() => show(idx - 1)} />
            <span className="font-mono text-[12px] tracking-[0.18em] text-[#c9ad6e]">{String(idx + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}</span>
            <Arrow dir={1} label={m.next} onClick={() => show(idx + 1)} />
          </div>
        </section>

        {/* the season collection: every design on a turning stand; the one in the middle hangs above */}
        <section aria-labelledby="hall-h" className="hall relative border-t border-[#b8964e]/15 pb-20 pt-14 sm:pt-16">
          <div className="mx-auto max-w-[1200px] px-4 text-center sm:px-8">
            <p className="font-mono text-[11.5px] uppercase tracking-[0.22em] text-[#8c7a52]">{m.hallKicker}</p>
            <h2 id="hall-h" className="display mt-2 text-[clamp(24px,2.6vw,34px)] text-[#f3ead6]">{m.hallTitle}</h2>
          </div>

          <Carousel items={EXHIBITS} active={idx} onPick={show} onOpen={() => setOpen(true)} m={m} />

          {/* the wall label of the exhibit in the middle */}
          <div key={ex.key} className="label-in mx-auto mt-10 max-w-[620px] px-5 text-center" aria-live="polite">
            <p className="font-mono text-[11.5px] uppercase tracking-[0.2em] text-[#c9ad6e]">
              {m.exhibit} {String(idx + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
            </p>
            <h3 className="display mt-3 text-[clamp(22px,2.4vw,30px)] leading-tight text-[#f3ead6]">{c.title}</h3>
            <p className="mt-2 text-[14.5px] text-[#b9b2a2]">
              <span className={ex.tier === "excellence" ? "text-[#e3c77f]" : "text-[#d9d2c2]"}>{tierName}</span>
              {" · "}{m.fields[c.field]}{c.period ? ` · ${c.period}` : ""} · {m.season} {SEASON}
            </p>
            <p className="mt-3 text-[13.5px] leading-relaxed text-[#8f897b]">{c.signatories.length ? `${m.signed}: ${c.signatories.map((s) => `${s.name} (${s.role})`).join(" · ")}` : m.soonLine}</p>
          </div>

          <p className="mt-10 text-center">
            <a href="/verify" onClick={(e) => { e.preventDefault(); go("/verify"); setTimeout(() => document.getElementById("cid")?.focus(), 300); }}
              className="link-u inline-flex items-center gap-2 text-[14px] text-[#d9c189] hover:text-[#f0d996]">
              <ShieldCheck className="h-4 w-4" aria-hidden /> {m.verifyCta}
            </a>
          </p>
          <p className="mt-3 text-center text-[12.5px] text-[#6f6a5e]">{m.note}</p>
        </section>
      </main>
      <Footer />
      <ExhibitDialog m={m} open={open} idx={idx} onClose={() => setOpen(false)} onStep={(d) => show(idx + d)} onPick={show} />
      </div>
    </>
  );
}

function Arrow({ dir, label, onClick, className = "" }) {
  const I = dir < 0 ? ChevronLeft : ChevronRight;
  return (
    <button type="button" onClick={onClick} aria-label={label}
      className={`h-11 w-11 items-center justify-center rounded-full border border-[#b8964e]/50 text-[#e3c77f] transition-all duration-300 hover:border-[#e3c77f] hover:bg-[#b8964e]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0d996] ${className || "inline-flex"}`}>
      <I className="h-5 w-5" aria-hidden />
    </button>
  );
}

/* a brass picture light: hood, two arms and the wall plate, lit from inside */
function Lamp() {
  return (
    <div className="pointer-events-none relative z-10 mx-auto -mb-3 h-[74px] w-[min(320px,64%)]" aria-hidden>
      <span className="lamp-glow absolute left-[8%] right-[8%] top-[30px] h-[16px] rounded-full bg-[#ffd9a0]/70" />
      <svg viewBox="0 0 320 74" className="relative h-full w-full" preserveAspectRatio="none">
        <defs>
          <linearGradient id="brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f3dc9a" /><stop offset=".35" stopColor="#b8964e" /><stop offset=".7" stopColor="#7d5f29" /><stop offset="1" stopColor="#4d3a17" /></linearGradient>
          <linearGradient id="arm" x1="0" x2="1"><stop offset="0" stopColor="#6e5322" /><stop offset=".5" stopColor="#d9bd77" /><stop offset="1" stopColor="#6e5322" /></linearGradient>
          <linearGradient id="bulb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff6dc" /><stop offset="1" stopColor="#ffcf86" stopOpacity="0" /></linearGradient>
        </defs>
        <path d="M150 30 C150 48 150 58 160 66 M170 30 C170 48 170 58 160 66" stroke="url(#arm)" strokeWidth="4" fill="none" />
        <rect x="146" y="62" width="28" height="10" rx="2" fill="url(#brass)" />
        <rect x="18" y="8" width="284" height="22" rx="11" fill="url(#brass)" />
        <rect x="24" y="10" width="272" height="4" rx="2" fill="#fff3cc" opacity=".55" />
        <circle cx="18" cy="19" r="9" fill="url(#brass)" /><circle cx="302" cy="19" r="9" fill="url(#brass)" />
        <rect x="30" y="28" width="260" height="5" rx="2.5" fill="url(#bulb)" />
      </svg>
    </div>
  );
}
