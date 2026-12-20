import { useEffect, useRef, useState } from "react";
import { useApp } from "../store.jsx";

/* A thin vertical rail on the right edge of the overview: a dot slides along it with the scroll, and the
   number and name of the part of the page in view stand beside it, set vertically. Hidden below 1024 px,
   where it would sit on the content. */
const PARTS = [["verify", "search"], ["programs", "trainings"], ["stats", "stats"], ["contact", "contact"]];

export default function SectionRail() {
  const { t } = useApp();
  const [k, setK] = useState(0);
  const dot = useRef(null);
  useEffect(() => {
    let raf = 0;
    const f = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => {
      const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      if (dot.current) dot.current.style.top = `${Math.min(1, scrollY / max) * 100}%`;
      let cur = 0;
      PARTS.forEach(([id], i) => { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top < innerHeight * 0.5) cur = i; });
      if (scrollY >= max - 4) cur = PARTS.length - 1;
      setK(cur);
    }); };
    f(); addEventListener("scroll", f, { passive: true }); addEventListener("resize", f);
    return () => { cancelAnimationFrame(raf); removeEventListener("scroll", f); removeEventListener("resize", f); };
  }, []);
  const jump = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  return (
    <nav aria-label={t.rail.label} className="no-print fixed right-5 top-1/2 z-30 hidden -translate-y-1/2 lg:block">
      <div className="flex items-start gap-3">
        {/* the name of the part in view, set vertically */}
        <span key={k} className="rail-label font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-[#141413]" style={{ writingMode: "vertical-rl" }} aria-live="polite">
          {String(k + 1).padStart(2, "0")} · {t.rail[PARTS[k][1]]}
        </span>
        <div className="relative h-[38vh] w-[2px] rounded-full bg-[#141413]/15">
          <span ref={dot} className="rail-dot absolute left-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#141413]" style={{ top: 0 }} aria-hidden />
          {PARTS.map(([id, key], i) => (
            <button key={id} type="button" onClick={() => jump(id)} aria-label={`${String(i + 1).padStart(2, "0")} · ${t.rail[key]}`} aria-current={i === k ? "true" : undefined}
              className="absolute left-1/2 grid h-5 w-5 -translate-x-1/2 -translate-y-1/2 place-items-center" style={{ top: `${(i / (PARTS.length - 1)) * 100}%` }}>
              <span className={`block h-1.5 w-1.5 rounded-full transition-colors ${i <= k ? "bg-[#141413]" : "bg-[#141413]/30"}`} />
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}
