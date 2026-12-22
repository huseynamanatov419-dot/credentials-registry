import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/* One fixed frame for an event's photos, stepped with arrow buttons like the Museum hall: ← / →, an "06 / 12"
   counter, a cross-fade between pictures, keyboard arrows while the slider has focus, and a swipe on touch.
   The frame never changes height. Landscape photos fill it, framed from the upper part so heads stay in;
   portrait photos are shown whole on the dark backdrop instead of being cut. */
export default function EventSlider({ scenes, labels, playLabel, showCount = true }) {
  const n = scenes.length;
  const [idx, setIdx] = useState(0);
  const [shown, setShown] = useState(0); /* the picture the fade lands on */
  const [fading, setFading] = useState(false);
  const [tall, setTall] = useState({});
  const timer = useRef(0), touch = useRef(null);

  const show = useCallback((k) => {
    if (n < 2) return;
    const t = ((k % n) + n) % n;
    setIdx(t);
    setFading(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { setShown(t); requestAnimationFrame(() => setFading(false)); }, 180);
  }, [n]);
  useEffect(() => () => clearTimeout(timer.current), []);
  /* the neighbours load before the visitor asks for them */
  useEffect(() => {
    if (n < 2) return;
    [idx + 1, idx - 1].forEach((k) => { const s = scenes[(k + n) % n]; if (s && !s.video) { const i = new Image(); i.referrerPolicy = "no-referrer"; i.src = s.src; } });
  }, [idx, n, scenes]);

  const onKey = (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); show(idx + 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); show(idx - 1); }
  };
  const s = scenes[Math.min(shown, n - 1)];
  if (!s) return null;
  const portrait = tall[shown] || s.rot;
  const pad = (x) => String(x).padStart(2, "0");

  return (
    <div className="select-none" role="group" aria-roledescription="carousel" aria-label={labels.gallery} tabIndex={0} onKeyDown={onKey}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - (touch.current ?? 0); touch.current = null; if (Math.abs(d) > 40) show(idx + (d < 0 ? 1 : -1)); }}>
      <div className="relative aspect-[4/3] overflow-hidden rounded-[18px] border border-line bg-[#141413]">
        {portrait && <img src={s.small || s.src} alt="" aria-hidden referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-2xl" />}
        {s.rot ? (
          /* a photo whose Drive preview is sideways, turned upright and shown whole */
          <span className="absolute inset-0 [container-type:size]">
            <img key={shown} src={s.src} alt={s.alt} width="1600" height="1200" referrerPolicy="no-referrer" decoding="async"
              className={`absolute left-1/2 top-1/2 h-[100cqw] w-[100cqh] max-w-none -translate-x-1/2 -translate-y-1/2 rotate-90 object-contain transition-opacity duration-200 ease-out ${fading ? "opacity-0" : "opacity-100"}`} />
          </span>
        ) : (
        <img key={shown} src={s.src} alt={s.alt} width="1600" height="1200" referrerPolicy="no-referrer" decoding="async"
          onLoad={(e) => { const im = e.currentTarget; if (im.naturalHeight > im.naturalWidth * 1.02) setTall((m) => (m[shown] ? m : { ...m, [shown]: true })); }}
          className={`relative block h-full w-full transition-opacity duration-200 ease-out ${fading ? "opacity-0" : "opacity-100"} ${portrait ? "object-contain" : "object-cover object-[50%_22%]"}`} />
        )}
        {s.video && s.view && (
          <a href={s.view} target="_blank" rel="noopener noreferrer" aria-label={playLabel}
            className="absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-seal text-white shadow-lg transition-transform hover:scale-105">
            <svg viewBox="0 0 24 24" fill="currentColor" className="ml-1 h-6 w-6" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" /></svg>
          </a>
        )}
        {n > 1 && (
          <>
            <Arrow dir={-1} label={labels.prev} onClick={() => show(idx - 1)} className="absolute left-3 top-1/2 -translate-y-1/2" />
            <Arrow dir={1} label={labels.next} onClick={() => show(idx + 1)} className="absolute right-3 top-1/2 -translate-y-1/2" />
          </>
        )}
        {showCount && n > 1 && (
          <span className="absolute right-3 top-3 rounded-full bg-[#141413]/60 px-2.5 py-1 font-mono text-[11px] tracking-[0.12em] text-white backdrop-blur" aria-live="polite">
            {pad(idx + 1)} / {pad(n)}
          </span>
        )}
      </div>
      {n > 1 && (
        <div className="mt-3 h-[3px] overflow-hidden rounded-full bg-line" aria-hidden>
          <div className="h-full rounded-full bg-seal transition-[width] duration-300 ease-out" style={{ width: `${((idx + 1) / n) * 100}%` }} />
        </div>
      )}
    </div>
  );
}

function Arrow({ dir, label, onClick, className = "" }) {
  const I = dir < 0 ? ChevronLeft : ChevronRight;
  return (
    <button type="button" onClick={onClick} aria-label={label}
      className={`inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/35 bg-[#141413]/45 text-white backdrop-blur transition-colors duration-200 hover:border-white hover:bg-[#141413]/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${className}`}>
      <I className="h-5 w-5" aria-hidden />
    </button>
  );
}
