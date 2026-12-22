/* Pictures for the event cards until real photographs arrive: technical drawings in the site's colours,
   drawn as SVG and used as image sources. One drawing per field, three sheets per event (overview, a detail
   enlarged, a section in red). To use photographs instead, give an event  photos: ["/events/<id>/1.webp", …]
   in chapterContent.js; the card takes them in place of these. */

const INK = "#e9e9e6", DIM = "rgba(233,233,230,.35)", RED = "#e30613";

/* each drawing sits in a 1536 x 1024 sheet, centred near (768, 560) */
const DRAWINGS = {
  energy: `
    <path d="M300 640 H1240" stroke="${INK}" stroke-width="3"/>
    <g stroke="${DIM}" stroke-width="2" fill="none">
      <path d="M220 720 C420 700 560 740 760 720 S1100 700 1320 722"/><path d="M220 800 C420 780 600 820 780 800 S1120 780 1320 804"/>
      <path d="M220 880 C440 860 620 900 800 880 S1140 860 1320 884"/>
    </g>
    <path d="M900 640 V960" stroke="${RED}" stroke-width="4" stroke-dasharray="18 10"/>
    <rect x="880" y="600" width="40" height="40" fill="none" stroke="${INK}" stroke-width="3"/>
    <path d="M560 640 L640 420 L720 640" fill="none" stroke="${INK}" stroke-width="4"/>
    <path d="M430 400 L900 452" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
    <path d="M900 452 C960 460 980 520 952 580 L904 600" fill="none" stroke="${INK}" stroke-width="5"/>
    <circle cx="640" cy="420" r="16" fill="${RED}"/>
    <circle cx="460" cy="560" r="62" fill="none" stroke="${INK}" stroke-width="4"/><circle cx="460" cy="560" r="10" fill="${INK}"/>
    <path d="M430 404 L460 560" stroke="${INK}" stroke-width="4"/>
    <path d="M1000 620 H1240 M1000 600 H1240" stroke="${DIM}" stroke-width="3"/>`,
  mechatronics: `
    <path d="M520 860 H1020" stroke="${INK}" stroke-width="3"/>
    <rect x="640" y="790" width="260" height="70" rx="8" fill="none" stroke="${INK}" stroke-width="4"/>
    <circle cx="770" cy="760" r="40" fill="none" stroke="${INK}" stroke-width="4"/><circle cx="770" cy="760" r="10" fill="${RED}"/>
    <path d="M770 760 L640 470" stroke="${INK}" stroke-width="26" stroke-linecap="round"/>
    <circle cx="640" cy="470" r="34" fill="none" stroke="${INK}" stroke-width="4"/><circle cx="640" cy="470" r="9" fill="${RED}"/>
    <path d="M640 470 L960 380" stroke="${INK}" stroke-width="20" stroke-linecap="round"/>
    <circle cx="960" cy="380" r="24" fill="none" stroke="${INK}" stroke-width="4"/>
    <path d="M980 372 L1040 330 M980 392 L1050 410" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>
    <path d="M700 300 A200 200 0 0 1 900 280" fill="none" stroke="${RED}" stroke-width="3" stroke-dasharray="12 8"/>
    <path d="M520 560 A260 260 0 0 1 600 380" fill="none" stroke="${DIM}" stroke-width="3" stroke-dasharray="6 8"/>`,
  simulation: `
    <defs><linearGradient id="s" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="${RED}" stop-opacity=".85"/><stop offset=".5" stop-color="#8f8f8b" stop-opacity=".5"/><stop offset="1" stop-color="#4a4a48" stop-opacity=".3"/></linearGradient></defs>
    <path d="M460 360 H700 V640 H1080 V820 H460 Z" fill="url(#s)" stroke="${INK}" stroke-width="4"/>
    <circle cx="580" cy="460" r="44" fill="#141413" stroke="${INK}" stroke-width="4"/>
    <g stroke="rgba(233,233,230,.45)" stroke-width="1.5">
      ${Array.from({ length: 12 }, (_, i) => `<line x1="${460 + i * 52}" y1="${i < 5 ? 360 : 640}" x2="${460 + i * 52}" y2="820"/>`).join("")}
      ${Array.from({ length: 9 }, (_, i) => `<line x1="460" y1="${380 + i * 52}" x2="${380 + i * 52 > 640 ? 1080 : 700}" y2="${380 + i * 52}"/>`).join("")}
      ${Array.from({ length: 10 }, (_, i) => `<line x1="${460 + i * 62}" y1="820" x2="${520 + i * 62}" y2="${i < 4 ? 360 : 640}"/>`).join("")}
    </g>
    <path d="M1080 700 L1180 700 M1080 760 L1180 760" stroke="${RED}" stroke-width="4"/>
    <path d="M1160 680 L1180 700 L1160 720 M1160 740 L1180 760 L1160 780" fill="none" stroke="${RED}" stroke-width="4"/>
    <rect x="1220" y="300" width="28" height="320" fill="url(#s)" stroke="${INK}" stroke-width="2"/>`,
  materials: `
    ${Array.from({ length: 8 }, (_, i) => {
      const x = 380 + i * 110, y = i % 2 ? 620 : 520;
      return `<circle cx="${x}" cy="${y}" r="26" fill="none" stroke="${INK}" stroke-width="4"/>`
        + (i < 7 ? `<line x1="${x + 24}" y1="${y + (i % 2 ? -10 : 10)}" x2="${x + 86}" y2="${y + (i % 2 ? -90 : 90)}" stroke="${INK}" stroke-width="4"/>` : "")
        + `<line x1="${x}" y1="${y + (i % 2 ? 26 : -26)}" x2="${x}" y2="${y + (i % 2 ? 110 : -110)}" stroke="${DIM}" stroke-width="3"/>`
        + `<circle cx="${x}" cy="${y + (i % 2 ? 130 : -130)}" r="16" fill="${i % 3 ? "none" : RED}" stroke="${i % 3 ? DIM : RED}" stroke-width="3"/>`;
    }).join("")}
    <path d="M330 380 H310 V780 H330 M1220 380 H1240 V780 H1220" fill="none" stroke="${RED}" stroke-width="4"/>
    <text x="1260" y="800" font-family="monospace" font-size="56" fill="${RED}">n</text>`,
  ai: `
    ${[[420, [360, 520, 680, 840]], [700, [300, 460, 620, 780, 900]], [980, [360, 520, 680, 840]], [1200, [520, 680]]].map(([x, ys], li, all) =>
      ys.map((y) => (all[li + 1] ? all[li + 1][1].map((y2) => `<line x1="${x}" y1="${y}" x2="${all[li + 1][0]}" y2="${y2}" stroke="${DIM}" stroke-width="2"/>`).join("") : "")).join("")
    ).join("")}
    <path d="M420 520 L700 620 L980 520 L1200 680" fill="none" stroke="${RED}" stroke-width="5"/>
    ${[[420, [360, 520, 680, 840]], [700, [300, 460, 620, 780, 900]], [980, [360, 520, 680, 840]], [1200, [520, 680]]].map(([x, ys]) =>
      ys.map((y) => `<circle cx="${x}" cy="${y}" r="22" fill="#141413" stroke="${INK}" stroke-width="4"/>`).join("")).join("")}
    <circle cx="700" cy="620" r="22" fill="${RED}"/><circle cx="1200" cy="680" r="22" fill="${RED}"/>`,
  careers: `
    <path d="M380 860 H1180 M380 860 V300" stroke="${INK}" stroke-width="4"/>
    ${[0, 1, 2, 3, 4].map((i) => `<rect x="${440 + i * 140}" y="${760 - i * 100}" width="90" height="${100 + i * 100}" fill="none" stroke="${INK}" stroke-width="4"/>`).join("")}
    <path d="M440 780 C640 760 820 600 1140 360" fill="none" stroke="${RED}" stroke-width="5"/>
    <path d="M1100 352 L1146 356 L1130 398" fill="none" stroke="${RED}" stroke-width="5"/>
    <path d="M1060 260 V340 M1060 260 L1120 280 L1060 300" fill="none" stroke="${INK}" stroke-width="4"/>`,
  visit: `
    <path d="M260 840 H1280" stroke="${INK}" stroke-width="3"/>
    <path d="M360 840 V560 H560 V840 M560 840 V620 H760 V840" fill="none" stroke="${INK}" stroke-width="4"/>
    <rect x="420" y="360" width="44" height="200" fill="none" stroke="${INK}" stroke-width="4"/><rect x="620" y="420" width="40" height="200" fill="none" stroke="${INK}" stroke-width="4"/>
    <g fill="none" stroke="${DIM}" stroke-width="3" stroke-dasharray="4 14" stroke-linecap="round"><path d="M442 350 C430 300 470 270 450 220"/><path d="M640 410 C628 370 668 340 650 300"/></g>
    <ellipse cx="960" cy="640" rx="110" ry="30" fill="none" stroke="${INK}" stroke-width="4"/>
    <path d="M850 640 V820 A110 30 0 0 0 1070 820 V640" fill="none" stroke="${INK}" stroke-width="4"/>
    <ellipse cx="1180" cy="700" rx="70" ry="20" fill="none" stroke="${INK}" stroke-width="4"/><path d="M1110 700 V830 M1250 700 V830" stroke="${INK}" stroke-width="4"/>
    <path d="M760 720 H850 M1070 760 H1110" stroke="${RED}" stroke-width="6"/>`,
  competition: `
    <path d="M560 420 L880 320 L1120 420 L800 520 Z" fill="none" stroke="${INK}" stroke-width="4"/>
    <path d="M560 420 V640 L800 740 V520 M800 740 L1120 640 V420" fill="none" stroke="${INK}" stroke-width="4"/>
    <ellipse cx="840" cy="420" rx="70" ry="28" fill="none" stroke="${RED}" stroke-width="4"/>
    <path d="M770 420 V470 M910 420 V470" stroke="${RED}" stroke-width="3"/>
    <path d="M540 660 L780 760" stroke="${DIM}" stroke-width="2"/><path d="M820 780 L1140 680" stroke="${RED}" stroke-width="2"/>
    <text x="940" y="770" font-family="monospace" font-size="34" fill="${RED}">120.00</text>
    <text x="560" y="760" font-family="monospace" font-size="34" fill="${INK}" opacity=".6">80.00</text>`,
  workshop: `
    <path d="M460 780 L980 380" stroke="${INK}" stroke-width="26" stroke-linecap="round"/>
    <path d="M1010 350 m-64 0 a64 64 0 1 0 128 0 a64 64 0 1 0 -128 0" fill="none" stroke="${INK}" stroke-width="6"/>
    <path d="M985 320 L1040 280" stroke="#141413" stroke-width="34"/>
    <rect x="600" y="360" width="520" height="56" rx="6" transform="rotate(35 860 388)" fill="none" stroke="${RED}" stroke-width="4"/>
    ${Array.from({ length: 16 }, (_, i) => `<line x1="${640 + i * 28}" y1="360" x2="${640 + i * 28}" y2="${i % 4 ? 378 : 392}" transform="rotate(35 860 388)" stroke="${RED}" stroke-width="3"/>`).join("")}
    <path d="M1080 520 V620 L1120 600" fill="none" stroke="${RED}" stroke-width="4" transform="rotate(35 860 388)"/>`,
};

function sheet(field, v) {
  const art = DRAWINGS[field] || DRAWINGS.workshop;
  const view = [
    { t: "", glow: "62% 78%" },
    { t: "translate(-420 -300) scale(1.55)", glow: "30% 30%" },
    { t: "translate(80 40) scale(.9)", glow: "50% 50%", red: true },
  ][v];
  const grid = Array.from({ length: 25 }, (_, i) => `<line x1="${i * 64}" y1="0" x2="${i * 64}" y2="1024"/>`).join("")
    + Array.from({ length: 17 }, (_, i) => `<line x1="0" y1="${i * 64}" x2="1536" y2="${i * 64}"/>`).join("");
  const [gx, gy] = view.glow.split(" ").map((p) => parseFloat(p) / 100);
  const body = view.red ? art.replaceAll(INK, RED).replaceAll(DIM, "rgba(227,6,19,.45)") : art;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1536 1024" width="1536" height="1024">`
    + `<defs><radialGradient id="g" cx="${gx}" cy="${gy}" r=".7"><stop offset="0" stop-color="${view.red ? "#3a0d10" : "#5a1418"}"/><stop offset=".55" stop-color="#1d1d1c"/><stop offset="1" stop-color="#0e0e0d"/></radialGradient></defs>`
    + `<rect width="1536" height="1024" fill="url(#g)"/>`
    + `<g stroke="rgba(233,233,230,.06)" stroke-width="1">${grid}</g>`
    + `<g fill="none">${view.t ? `<g transform="${view.t}">${body}</g>` : body}</g>`
    + `<rect x="24" y="24" width="1488" height="976" fill="none" stroke="rgba(233,233,230,.18)" stroke-width="2"/></svg>`;
}

const cache = new Map();
export function eventScenes(field) {
  const key = field;
  if (!cache.has(key)) cache.set(key, [0, 1, 2].map((v) => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(sheet(field, v))));
  return cache.get(key);
}
