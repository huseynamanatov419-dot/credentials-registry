import { useId } from "react";

/* The registrar's corner of the hero certificate: a red wax seal pressed with "IMechE", and beside it the
   wooden and brass stamp that made it. Pure SVG with soft cast shadows; `turn` changes with the certificate
   so the pair settles again each time. Decorative only. */
export default function SealStamp({ turn }) {
  const id = useId().replace(/:/g, "");
  const rim = Array.from({ length: 120 }, (_, k) => {
    const a = (k / 120) * Math.PI * 2, r = 45.5 + 2.2 * Math.sin(7 * a) + 1.3 * Math.sin(11 * a + 1) + 0.9 * Math.sin(3 * a + 0.5);
    return `${(50 + r * Math.cos(a)).toFixed(2)},${(50 + r * Math.sin(a)).toFixed(2)}`;
  }).join(" ");
  return (
    <div className="pointer-events-none absolute bottom-0 right-0 z-10 h-0 w-0" aria-hidden>
      {/* the stamp, standing just off the sheet (hidden on narrow screens, where there is no room) */}
      <div key={`s${turn}`} className="stamp-settle absolute hidden sm:block" style={{ right: "-46px", bottom: "-6px", width: 62, height: 156, transform: "rotate(9deg)", transformOrigin: "50% 100%" }}>
        <svg viewBox="0 0 62 156" className="h-full w-full overflow-visible">
          <defs>
            <linearGradient id={`${id}-wood`} x1="0" x2="1"><stop offset="0" stopColor="#6b3e1f" /><stop offset=".35" stopColor="#a86b3c" /><stop offset=".55" stopColor="#c98b55" /><stop offset="1" stopColor="#5a3218" /></linearGradient>
            <linearGradient id={`${id}-brass`} x1="0" x2="1"><stop offset="0" stopColor="#7a5a17" /><stop offset=".3" stopColor="#e7c463" /><stop offset=".5" stopColor="#fff1b8" /><stop offset=".7" stopColor="#c89a2e" /><stop offset="1" stopColor="#6b4c12" /></linearGradient>
            <radialGradient id={`${id}-sh`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#000" stopOpacity=".35" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
          </defs>
          <ellipse cx="31" cy="152" rx="34" ry="6" fill={`url(#${id}-sh)`} />
          {/* brass foot */}
          <path d="M9 128 h44 v16 a22 6 0 0 1 -44 0z" fill={`url(#${id}-brass)`} />
          <ellipse cx="31" cy="128" rx="22" ry="5.5" fill="#f3d77e" />
          <path d="M15 118 h32 v10 a16 4.5 0 0 1 -32 0z" fill={`url(#${id}-brass)`} />
          <ellipse cx="31" cy="118" rx="16" ry="4.2" fill="#f6df92" />
          {/* wooden handle: waist and knob */}
          <path d="M24 118 C22 100 18 92 19 76 C20 60 27 54 26 40 C25 28 14 24 14 12 C14 3 22 -2 31 -2 C40 -2 48 3 48 12 C48 24 37 28 36 40 C35 54 42 60 43 76 C44 92 40 100 38 118 Z" fill={`url(#${id}-wood)`} />
          <path d="M28 6 C27 20 30 30 29 44 M33 50 C32 70 35 86 33 112" stroke="#4a2810" strokeOpacity=".28" strokeWidth=".8" fill="none" />
          <ellipse cx="25" cy="10" rx="4" ry="7" fill="#fff" fillOpacity=".18" transform="rotate(-12 25 10)" />
        </svg>
      </div>

      {/* the wax seal, pressed over the corner of the sheet */}
      <div key={`w${turn}`} className="wax-settle absolute" style={{ right: "-26px", bottom: "-30px", width: "clamp(72px, 17vw, 96px)", aspectRatio: "1 / 1" }}>
        <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible" style={{ filter: "drop-shadow(0 6px 6px rgba(60,0,0,.35)) drop-shadow(0 1px 1px rgba(0,0,0,.35))" }}>
          <defs>
            <radialGradient id={`${id}-w`} cx="38%" cy="32%" r="75%"><stop offset="0" stopColor="#ff4d4d" /><stop offset=".45" stopColor="#e30613" /><stop offset=".82" stopColor="#9b0a12" /><stop offset="1" stopColor="#6e070d" /></radialGradient>
            <radialGradient id={`${id}-p`} cx="50%" cy="45%" r="60%"><stop offset="0" stopColor="#d50a13" /><stop offset="1" stopColor="#a1080f" /></radialGradient>
            <path id={`${id}-arc`} d="M50 50 m-27 0 a27 27 0 1 1 54 0 a27 27 0 1 1 -54 0" />
          </defs>
          <polygon points={rim} fill={`url(#${id}-w)`} />
          <circle cx="50" cy="50" r="34" fill={`url(#${id}-p)`} />
          <circle cx="50" cy="50" r="34" fill="none" stroke="#6e070d" strokeWidth="1.4" />
          <circle cx="50" cy="50.7" r="34" fill="none" stroke="#ffb3b3" strokeOpacity=".4" strokeWidth=".7" />
          <circle cx="50" cy="50" r="21" fill="none" stroke="#6e070d" strokeWidth=".9" />
          <text fontFamily="ui-sans-serif, system-ui" fontSize="5.6" fontWeight="700" letterSpacing="1.1" fill="#5e050a">
            <textPath href={`#${id}-arc`}>ASOIU · STUDENT CHAPTER · ASOIU · STUDENT CHAPTER ·</textPath>
          </text>
          <text x="50" y="54.6" textAnchor="middle" fontFamily="Lora, Georgia, serif" fontSize="11.5" fontWeight="700" fill="#ffd0d0" fillOpacity=".35">IMechE</text>
          <text x="50" y="54" textAnchor="middle" fontFamily="Lora, Georgia, serif" fontSize="11.5" fontWeight="700" fill="#5e050a">IMechE</text>
          <ellipse cx="36" cy="28" rx="11" ry="4.5" fill="#fff" fillOpacity=".2" transform="rotate(-28 36 28)" />
        </svg>
      </div>
    </div>
  );
}
