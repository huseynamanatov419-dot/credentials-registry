import { useId } from "react";
/* The centre of the home hero: a gear train over a camshaft, drawn as a technical sheet in the site's
   colours (white parts, carbon lines, red centre lines and call-outs). The gears share one module, so their
   teeth mesh; each turns at the speed its tooth count gives it, in the right direction. */

const M = 5; /* module: one value for every gear, so the teeth mesh */
const pitchR = (z) => (M * z) / 2;

/* tooth outline: root circle, flank up, tip, flank down; tooth centre sits at 0.31 of each pitch */
function teeth(z) {
  const R = pitchR(z), ro = R + M, ri = R - 1.25 * M, w = (2 * Math.PI) / z;
  const p = (r, a) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
  let d = "";
  for (let i = 0; i < z; i++) {
    const a = i * w;
    d += `${i ? "L" : "M"}${p(ri, a)} L${p(ro, a + w * 0.18)} L${p(ro, a + w * 0.44)} L${p(ri, a + w * 0.62)} A${ri.toFixed(2)} ${ri.toFixed(2)} 0 0 1 ${p(ri, a + w)} `;
  }
  return d + "Z";
}

/* place each gear and find the turn that puts its teeth into the gaps of the gear it meshes with */
const frac = (x) => x - Math.floor(x);
function build() {
  const g = [{ id: "a", z: 44, x: 365, y: 210, off: 0, dir: 1 }];
  const mesh = (from, z, angleDeg, id) => {
    const a = g.find((q) => q.id === from), d = pitchR(a.z) + pitchR(z), t = (angleDeg * Math.PI) / 180;
    const wi = 360 / a.z, wj = 360 / z;
    const u = frac((angleDeg - a.off) / wi);
    const delta = 0.31 - u;
    const off = angleDeg + 180 - (delta + 0.5) * wj - 0.31 * wj;
    g.push({ id, z, x: a.x + d * Math.cos(t), y: a.y + d * Math.sin(t), off, dir: -a.dir });
  };
  mesh("a", 26, 25, "b");
  mesh("a", 18, 205, "c");
  mesh("b", 14, -55, "d");
  return g;
}
const GEARS = build();
const BASE_TURN = 70; /* seconds for one turn of the 44-tooth gear */

function GearPart({ z, x, y, off, dir, uid }) {
  const R = pitchR(z), ri = R - 1.25 * M, rim = ri - 7, hub = Math.max(14, R * 0.26), holes = z >= 30 ? 6 : z >= 18 ? 5 : 0;
  const hr = (rim - hub) * 0.32, hc = (rim + hub) / 2;
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      <circle r={R} fill="none" stroke="#e30613" strokeWidth="0.7" strokeDasharray="6 3 1.5 3" opacity="0.7" />
      <g className="mech-spin" style={{ animationDuration: `${(BASE_TURN * z) / 44}s`, animationDirection: dir > 0 ? "normal" : "reverse" }}>
        <g transform={`rotate(${off.toFixed(2)})`}>
          <path d={teeth(z)} fill={`url(#${uid}metal)`} stroke="#141413" strokeWidth="1.2" strokeLinejoin="round" />
          <circle r={rim} fill="none" stroke="#141413" strokeWidth="1" />
          <circle r={rim - 4} fill="none" stroke="#b3b3ae" strokeWidth="0.7" />
          {Array.from({ length: holes }, (_, i) => {
            const a = (i * 2 * Math.PI) / holes;
            return <circle key={i} cx={hc * Math.cos(a)} cy={hc * Math.sin(a)} r={hr} fill="#dcdcd9" stroke="#141413" strokeWidth="1" />;
          })}
          <circle r={hub} fill="#ffffff" stroke="#141413" strokeWidth="1.2" />
          <circle r={hub * 0.55} fill="#141413" />
          <rect x={-hub * 0.12} y={-hub * 0.72} width={hub * 0.24} height={hub * 0.26} fill="#ffffff" />
        </g>
      </g>
      <g stroke="#e30613" strokeWidth="0.9">
        <line x1={-5} y1={0} x2={5} y2={0} /><line x1={0} y1={-5} x2={0} y2={5} />
      </g>
    </g>
  );
}

/* the camshaft: journals, lobes, collars and a splined end, along a dash-dot centre line */
function Camshaft({ uid }) {
  const lobes = [-170, -70, 40, 150];
  return (
    <g transform="translate(345 372) rotate(-4)">
      <line x1={-312} y1={0} x2={312} y2={0} stroke="#e30613" strokeWidth="0.9" strokeDasharray="14 4 2 4" />
      <rect x={-270} y={-13} width={540} height={26} rx={3} fill={`url(#${uid}shaft)`} stroke="#141413" strokeWidth="1.2" />
      {[-230, -120, -10, 100, 210].map((cx) => (
        <g key={cx}>
          <rect x={cx - 13} y={-22} width={26} height={44} rx={4} fill={`url(#${uid}shaft)`} stroke="#141413" strokeWidth="1.2" />
          <line x1={cx - 13} y1={-14} x2={cx + 13} y2={-14} stroke="#b3b3ae" strokeWidth="0.7" />
          <line x1={cx - 13} y1={14} x2={cx + 13} y2={14} stroke="#b3b3ae" strokeWidth="0.7" />
        </g>
      ))}
      {lobes.map((cx, i) => (
        <path key={cx} transform={`translate(${cx} 0) rotate(${i % 2 ? 180 : 0})`}
          d="M-16 4 C-16 -10 -9 -34 0 -34 C9 -34 16 -10 16 4 C16 14 9 20 0 20 C-9 20 -16 14 -16 4Z"
          fill={`url(#${uid}metal)`} stroke="#141413" strokeWidth="1.2" />
      ))}
      {/* splined drive end with a section hatch */}
      <rect x={270} y={-17} width={34} height={34} rx={2} fill="#ffffff" stroke="#141413" strokeWidth="1.2" />
      {[276, 283, 290, 297].map((x) => <line key={x} x1={x} y1={-17} x2={x} y2={17} stroke="#141413" strokeWidth="0.6" />)}
      <rect x={-300} y={-10} width={30} height={20} fill="#ffffff" stroke="#141413" strokeWidth="1.2" />
      <clipPath id={`${uid}hatch`}><rect x={-300} y={-10} width={30} height={20} /></clipPath>
      <g clipPath={`url(#${uid}hatch)`} stroke="#141413" strokeWidth="0.6">
        {Array.from({ length: 8 }, (_, i) => <line key={i} x1={-306 + i * 6} y1={12} x2={-286 + i * 6} y2={-12} />)}
      </g>
      {/* overall length */}
      <g stroke="#e30613" strokeWidth="0.8" fill="#e30613">
        <line x1={-300} y1={44} x2={304} y2={44} />
        <path d="M-300 44 l8 -3 v6z" /><path d="M304 44 l-8 -3 v6z" />
        <line x1={-300} y1={30} x2={-300} y2={50} /><line x1={304} y1={30} x2={304} y2={50} />
      </g>
      <text x={0} y={39} textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="10" fill="#e30613" letterSpacing="0.6">L 604</text>
    </g>
  );
}

export default function Mechanism({ label, className = "", style }) {
  const a = GEARS[0];
  /* the hero renders this drawing twice (wide and narrow layouts); ids must not collide */
  const uid = "m" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg viewBox="0 0 720 520" role="img" aria-label={label} className={className} style={style}>
      <defs>
        <linearGradient id={`${uid}metal`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" /><stop offset="0.55" stopColor="#f1f1ef" /><stop offset="1" stopColor="#d9d9d6" />
        </linearGradient>
        <linearGradient id={`${uid}shaft`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" /><stop offset="0.5" stopColor="#f4f4f2" /><stop offset="1" stopColor="#cfcfcc" />
        </linearGradient>
        <filter id={`${uid}shadow`} x="-10%" y="-10%" width="120%" height="130%">
          <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="#141413" floodOpacity="0.16" />
        </filter>
      </defs>

      {/* construction circle round the driving gear */}
      <circle cx={a.x} cy={a.y} r={pitchR(a.z) + 46} fill="none" stroke="#141413" strokeWidth="0.6" strokeDasharray="2 5" opacity="0.25" />

      <g filter={`url(#${uid}shadow)`}>
        <Camshaft uid={uid} />
        {GEARS.map((g) => <GearPart key={g.id} {...g} uid={uid} />)}
      </g>

      {/* call-outs */}
      <g fontFamily="JetBrains Mono, monospace" fontSize="10" letterSpacing="0.6">
        <path d={`M${a.x - 80} ${a.y - 80} L${a.x - 128} ${a.y - 138} H${a.x - 214}`} stroke="#e30613" strokeWidth="0.8" fill="none" />
        <text x={a.x - 214} y={a.y - 144} fill="#e30613">Ø 220 · z 44</text>
      </g>
    </svg>
  );
}
