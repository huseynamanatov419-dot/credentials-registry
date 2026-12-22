/* A spur gear with a turbine rotor inside, drawn as a technical sheet: the part turns, the frame stays. */
const TEETH = 36, RO = 150, RI = 138;
const gearPath = (() => {
  const w = (2 * Math.PI) / TEETH, p = (r, a) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
  let d = "";
  for (let i = 0; i < TEETH; i++) {
    const a = i * w;
    d += `${i ? "L" : "M"}${p(RI, a)} L${p(RO, a + w * 0.18)} L${p(RO, a + w * 0.44)} L${p(RI, a + w * 0.62)} `;
    d += `A${RI} ${RI} 0 0 1 ${p(RI, a + w)} `;
  }
  return d + "Z";
})();
/* curved rotor blades between the hub and the rim */
const BLADES = Array.from({ length: 14 }, (_, i) => {
  const a = (i * 2 * Math.PI) / 14, r1 = 40, r2 = 112, s = 0.55;
  const x1 = r1 * Math.cos(a), y1 = r1 * Math.sin(a), x2 = r2 * Math.cos(a + s), y2 = r2 * Math.sin(a + s);
  const cx = 86 * Math.cos(a + 0.05), cy = 86 * Math.sin(a + 0.05);
  return `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
});
const TICKS = Array.from({ length: 72 }, (_, i) => i * 5);

export default function Gear({ label, className = "" }) {
  return (
    <svg viewBox="-200 -200 400 400" role="img" aria-label={label} className={className}>
      {/* reference circle and angle ticks: fixed, like the frame of a drawing */}
      <circle r="186" fill="none" stroke="#b3b3ae" strokeWidth="0.8" strokeDasharray="2 5" />
      {TICKS.map((d) => {
        const major = d % 90 === 0, mid = d % 30 === 0, a = (d * Math.PI) / 180, r1 = 172, r2 = major ? 196 : mid ? 182 : 177;
        return <line key={d} x1={r1 * Math.cos(a)} y1={r1 * Math.sin(a)} x2={r2 * Math.cos(a)} y2={r2 * Math.sin(a)} stroke={major ? "#e30613" : "#8f8f8b"} strokeWidth={major ? 1.4 : 0.7} />;
      })}
      {/* the part itself turns slowly */}
      <g className="gear-spin">
        <path d={gearPath} fill="#ffffff" stroke="#141413" strokeWidth="1.3" strokeLinejoin="round" />
        <circle r="124" fill="none" stroke="#141413" strokeWidth="1" />
        <circle r="116" fill="none" stroke="#c6c6c2" strokeWidth="0.8" />
        {Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return <circle key={i} cx={130 * Math.cos(a)} cy={130 * Math.sin(a)} r="2.6" fill="none" stroke="#141413" strokeWidth="0.9" />; })}
        {BLADES.map((d, i) => <path key={i} d={d} fill="none" stroke="#141413" strokeWidth="1.1" strokeLinecap="round" />)}
        <circle r="40" fill="#ffffff" stroke="#141413" strokeWidth="1.2" />
        <circle r="26" fill="#141413" />
        <rect x="-4" y="-30" width="8" height="8" fill="#ffffff" />
        <circle r="9" fill="#dcdcd9" />
      </g>
      {/* red centre lines and crosshair, fixed */}
      <g stroke="#e30613" strokeWidth="1" fill="none">
        <line x1="-200" y1="0" x2="-150" y2="0" strokeDasharray="10 3 2 3" />
        <line x1="150" y1="0" x2="200" y2="0" strokeDasharray="10 3 2 3" />
        <line x1="0" y1="-200" x2="0" y2="-150" strokeDasharray="10 3 2 3" />
        <line x1="0" y1="150" x2="0" y2="200" strokeDasharray="10 3 2 3" />
        <circle r="5" />
        <line x1="-12" y1="0" x2="12" y2="0" /><line x1="0" y1="-12" x2="0" y2="12" />
      </g>
      {/* dimension call-outs */}
      <g fontFamily="JetBrains Mono, monospace" fontSize="9" letterSpacing="0.6">
        <line x1="-106" y1="-106" x2="-150" y2="-150" stroke="#e30613" strokeWidth="0.8" />
        <line x1="-150" y1="-150" x2="-196" y2="-150" stroke="#e30613" strokeWidth="0.8" />
        <text x="-196" y="-155" fill="#e30613">Ø 300</text>
        <text x="196" y="168" textAnchor="end" fill="#4a4a48">Z 36 · M 8.3</text>
      </g>
    </svg>
  );
}

