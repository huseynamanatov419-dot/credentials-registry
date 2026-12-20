import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ShieldCheck } from "lucide-react";
import { useApp, go } from "../../store.jsx";
import { EXHIBITS, ORGANIZER, SEASON, PINS, imgUrl } from "../../content/museum.js";
import { useTilt } from "../../hooks/useTilt.js";
import { TopNav, Footer } from "../../ui.jsx";

/* The season gallery: a dark hall, a picture light over one gilded frame, and the real certificate
   designs of the season hung in it one at a time. The hung exhibit lives in the address
   (#geostrike-excellence) so it can be sent as a link. */
const keyIndex = () => Math.max(0, EXHIBITS.findIndex((e) => e.key === location.hash.slice(1)));
const ORDER = ["program", "grad", "seal", "id"];

export default function Museum() {
  const { t } = useApp();
  const m = t.museum;
  const [idx, setIdx] = useState(keyIndex);
  const [fade, setFade] = useState(false);
  const [pin, setPin] = useState(null);
  const [locked, setLocked] = useState(false);
  const timer = useRef(0);
  const tilt = useTilt(3);
  const ex = EXHIBITS[idx];
  const n = EXHIBITS.length;

  const show = useCallback((next) => {
    const k = (next + n) % n;
    if (k === idx || fade) return;
    setPin(null); setLocked(false); setFade(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setIdx(k); history.replaceState(null, "", `#${EXHIBITS[k].key}`);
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
      else if (e.key === "Escape") { setPin(null); setLocked(false); }
    };
    addEventListener("keydown", f); return () => removeEventListener("keydown", f);
  }, [idx, show]);
  /* a pinned note closes when the visitor clicks anywhere else */
  useEffect(() => {
    if (!locked) return;
    const f = (e) => { if (!e.target.closest?.("[data-pin]")) { setPin(null); setLocked(false); } };
    addEventListener("pointerdown", f); return () => removeEventListener("pointerdown", f);
  }, [locked]);
  /* the neighbours load before the visitor asks for them */
  useEffect(() => { [idx + 1, idx - 1].forEach((k) => { const i = new Image(); i.src = imgUrl(EXHIBITS[(k + n) % n].img); }); }, [idx, n]);

  const c = ex.course;
  const tierName = ex.tier === "excellence" ? m.excellence : m.completion;
  const notes = {
    program: [m.hot.program, m.hot.programBody({ title: c.title, org: ORGANIZER, season: SEASON, period: c.period })],
    grad: [m.hot.grad, /1st place/.test(ex.line) ? m.hot.gradTop : ex.tier === "excellence" ? m.hot.gradExc : m.hot.gradDone],
    seal: [m.hot.seal, m.hot.sealBody(c.partners)],
    id: [m.hot.id, m.hot.idBody(c.signatories.map((s) => s.name))],
  };
  const spots = PINS[ex.img] || PINS[ex.key];

  return (
    <>
      <TopNav sections={false} />
      <main id="main" className="gallery relative overflow-hidden" data-fade={fade ? "on" : "off"}>
        <div className="drape" aria-hidden />

        <header className="relative mx-auto max-w-[900px] px-5 pt-10 text-center sm:pt-12">
          <p className="font-mono text-[11.5px] uppercase tracking-[0.2em] text-[#c9ad6e]">{m.hall} · {ORGANIZER} · {SEASON}</p>
          <h1 className="display mx-auto mt-3 max-w-[720px] text-[clamp(26px,3.4vw,44px)] leading-[1.08] text-[#f3ead6]">{m.title}</h1>
        </header>

        <section aria-label={m.exhibit} className="relative mx-auto max-w-[1080px] px-4 pb-16 pt-8 sm:px-8">
          {/* the picture light, and the cone it throws */}
          <div className="beam" style={{ top: 64 }} aria-hidden />
          <Lamp />

          <div className="relative grid grid-cols-1 items-center gap-4 sm:grid-cols-[auto_1fr_auto] sm:gap-6">
            <Arrow dir={-1} label={m.prev} onClick={() => show(idx - 1)} className="hidden sm:inline-flex" />

            <figure className="mx-auto w-full max-w-[760px]">
              <div {...tilt} className="tilt gframe relative">
                <div className="mat">
                  <div className="relative" style={{ aspectRatio: "640 / 452" }}>
                    <img key={ex.img} src={imgUrl(ex.img)} srcSet={`${imgUrl(ex.img, true)} 640w, ${imgUrl(ex.img)} 1400w`}
                      sizes="(min-width: 1000px) 680px, 90vw" width="1400" height="989" alt={`${c.title} · ${tierName}`}
                      className="sheet absolute inset-0 h-full w-full bg-white object-cover" />
                    {!fade && spots && ORDER.map((k, i) => (
                      <Pin key={k} n={i + 1} at={spots[k]} id={`note-${k}`} open={pin === k} note={notes[k]}
                        onEnter={() => !locked && setPin(k)} onLeave={() => !locked && setPin(null)}
                        onToggle={() => { if (locked && pin === k) { setPin(null); setLocked(false); } else { setPin(k); setLocked(true); } }} />
                    ))}
                  </div>
                </div>
                <span className="glare" aria-hidden />
              </div>
              <figcaption className="sr-only">{m.pins}</figcaption>
            </figure>

            <Arrow dir={1} label={m.next} onClick={() => show(idx + 1)} className="hidden sm:inline-flex" />
          </div>

          {/* the wall label */}
          <div className={`mx-auto mt-9 max-w-[560px] text-center transition-opacity duration-300 ${fade ? "opacity-0" : "opacity-100"}`} aria-live="polite">
            <div className="flex items-center justify-center gap-4 sm:hidden">
              <Arrow dir={-1} label={m.prev} onClick={() => show(idx - 1)} />
              <span className="font-mono text-[12px] tracking-[0.18em] text-[#c9ad6e]">{String(idx + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}</span>
              <Arrow dir={1} label={m.next} onClick={() => show(idx + 1)} />
            </div>
            <p className="mt-4 hidden font-mono text-[11.5px] uppercase tracking-[0.2em] text-[#c9ad6e] sm:mt-0 sm:block">
              {m.exhibit} {String(idx + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
            </p>
            <h2 className="display mt-3 text-[clamp(22px,2.4vw,30px)] leading-tight text-[#f3ead6]">{c.title}</h2>
            <p className="mt-2 text-[14.5px] text-[#b9b2a2]">
              <span className={ex.tier === "excellence" ? "text-[#e3c77f]" : "text-[#d9d2c2]"}>{tierName}</span>
              {c.period ? ` · ${c.period}` : ""} · {m.season} {SEASON}
            </p>
            <p className="mt-3 text-[13.5px] leading-relaxed text-[#8f897b]">{m.signed}: {c.signatories.map((s) => `${s.name} (${s.role})`).join(" · ")}</p>
          </div>

          {/* every exhibit of the season, as a rail of small frames */}
          <nav aria-label={m.choose} className="mx-auto mt-9 max-w-[960px] overflow-x-auto pb-2">
            <ul className="mx-auto flex w-max gap-3 px-1">
              {EXHIBITS.map((e, k) => (
                <li key={e.key}>
                  <button type="button" onClick={() => show(k)} aria-current={k === idx} aria-label={`${e.course.title} · ${e.tier === "excellence" ? m.excellence : m.completion}`}
                    className={`gthumb block w-[84px] overflow-hidden rounded-[2px] border border-[#3d2e12] bg-[#efe9dc] p-[3px] sm:w-[96px] ${k === idx ? "opacity-100" : "opacity-45 hover:-translate-y-0.5 hover:opacity-90"}`}>
                    <img src={imgUrl(e.img, true)} alt="" loading="lazy" width="640" height="452" className="block aspect-[640/452] w-full object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <p className="mt-8 text-center">
            <a href="/" onClick={(e) => { e.preventDefault(); go("/"); setTimeout(() => document.getElementById("cid")?.focus(), 300); }}
              className="link-u inline-flex items-center gap-2 text-[14px] text-[#d9c189] hover:text-[#f0d996]">
              <ShieldCheck className="h-4 w-4" aria-hidden /> {m.verifyCta}
            </a>
          </p>
          <p className="mt-3 text-center text-[12.5px] text-[#6f6a5e]">{m.note}</p>
        </section>
      </main>
      <Footer />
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

/* one numbered pin and its note; the note opens toward the free side of the sheet */
function Pin({ n, at: [x, y], id, open, note, onEnter, onLeave, onToggle }) {
  const side = x < 0.36 ? { left: `calc(${x * 100}% - 16px)` } : x > 0.64 ? { right: `calc(${(1 - x) * 100}% - 16px)` } : { left: `${x * 100}%`, transform: "translateX(-50%)" };
  const vert = y < 0.5 ? { top: `calc(${y * 100}% + 22px)` } : { bottom: `calc(${(1 - y) * 100}% + 22px)` };
  return (
    <div data-pin onPointerEnter={(e) => e.pointerType === "mouse" && onEnter()} onPointerLeave={(e) => e.pointerType === "mouse" && onLeave()}>
      <button type="button" className="pin" style={{ left: `${x * 100}%`, top: `${y * 100}%` }} aria-expanded={open} aria-controls={id}
        aria-label={`${n}. ${note[0]}`} onClick={onToggle} onFocus={onEnter} onBlur={onLeave}>{n}</button>
      {open && (
        <div id={id} role="note" className="note" style={{ ...side, ...vert }}>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#c9ad6e]">{String(n).padStart(2, "0")} · {note[0]}</p>
          <p className="mt-2 text-[13.5px] leading-relaxed text-[#e6dece]">{note[1]}</p>
        </div>
      )}
    </div>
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
