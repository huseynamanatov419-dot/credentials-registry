/* The certificate museum: the real certificate designs of the IMechE ASOIU Student Chapter, 2026/27.
   Every field below is read off the certificate itself; nothing is added. Dates appear only where the
   certificate prints them. `program` links a course to its registry code once its certificates are issued. */
const CHAIR = { name: "Madina Jafarova", role: "Chairperson" };
const YM = { name: "Mehdi Mehdizade", role: "YM Chair" };

import { CATALOGUE, ORG } from "./programs.js";

export const ORGANIZER = ORG;
export const SEASON = "2026/27";

/* the season's nine programs (src/content/programs.js), each with the certificate designs we have for it.
   A program without a design yet hangs as an empty frame until its certificate arrives. */
const DESIGNS = {
  AGENTIC: { signatories: [CHAIR, YM], partners: [], period: "",
    tiers: { excellence: { img: "agentic-ai-excellence", line: "For achieving 1st place in the “Agentic AI: From Models to Systems” course organized by the IMechE ASOIU Student Chapter." } } },
  WELLOPS: { signatories: [CHAIR, YM], partners: [], period: "",
    tiers: {
      excellence: { img: "wellops-excellence", line: "For outstanding achievement in the “WellOps: Subsurface to Surface” course organized by the IMechE ASOIU Student Chapter." },
      completion: { img: "wellops-participation", line: "For successful completion of the “WellOps: Subsurface to Surface” course organized by IMechE ASOIU Student Chapter." },
    } },
  POLYMER: { signatories: [CHAIR, YM], partners: ["Azerbaijan State Oil and Industry University"], period: "",
    tiers: {
      excellence: { img: "polymer-excellence", line: "For outstanding achievement in the “Polymer Technology” course organized by the IMechE ASOIU Student Chapter." },
      completion: { img: "polymer-participation", line: "For successful completion of the “Polymer Technology” course organized by IMechE ASOIU Student Chapter." },
    } },
  W2R: { signatories: [CHAIR, YM], partners: [], period: "",
    tiers: { completion: { img: "well-to-refinery-participation", line: "For successful completion of the “From Well To Refinery” course organized by IMechE ASOIU Student Chapter." } } },
  ROBOTICS: { signatories: [CHAIR, YM], partners: [], period: "",
    tiers: { completion: { img: "robotics-participation", line: "For successful completion of the “Robotics & Mechatronics” course organized by IMechE ASOIU Student Chapter." } } },
  MECAREERS: { signatories: [CHAIR, YM], partners: [], period: "",
    tiers: { completion: { img: "mecareers-participation", line: "For successful completion of the “MECHANICAL ENGINEERING: Careers Bootcamp” course organized by IMechE ASOIU Student Chapter." } } },
  ANSYS: { signatories: [CHAIR, { name: "Ali Askarov", role: "Mentor" }], partners: [], period: "",
    tiers: { completion: { img: "ansys-participation", line: "For successful completion of the “ANSYS Software Training” course organized by IMechE ASOIU Student Chapter." } } },
};

export const COURSES = CATALOGUE.filter((p) => p.cert !== false).map((p) => ({
  id: p.id.toLowerCase(), title: p.title, field: p.field, program: p.id,
  signatories: [], partners: [], period: "", tiers: {}, ...DESIGNS[p.id],
}));

/* one exhibit per certificate design */
export const EXHIBITS = COURSES.flatMap((c) => {
  const t = Object.entries(c.tiers);
  return t.length ? t.map(([tier, v]) => ({ key: `${c.id}-${tier}`, course: c, tier, ...v })) : [{ key: c.id, course: c, tier: null, img: null, line: "" }];
});
export const imgUrl = (name, small) => (name ? `/museum/${name}${small ? "-sm" : ""}.webp?v=specimen1` : "");

