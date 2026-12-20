/* The certificate museum: the real certificate designs of the IMechE ASOIU Student Chapter, 2026/27.
   Every field below is read off the certificate itself; nothing is added. Dates appear only where the
   certificate prints them. `program` links a course to its registry code once its certificates are issued. */
const CHAIR = { name: "Madina Jafarova", role: "Chairperson" };
const YM = { name: "Mehdi Mehdizade", role: "YM Chair" };

export const ORGANIZER = "IMechE ASOIU Student Chapter";
export const SEASON = "2026/27";

export const COURSES = [
  {
    id: "agentic-ai", title: "Agentic AI: From Models to Systems", field: "ai", program: null,
    signatories: [CHAIR, YM], partners: [], period: "",
    tiers: { excellence: { img: "agentic-ai-excellence", line: "For achieving 1st place in the “Agentic AI: From Models to Systems” course organized by the IMechE ASOIU Student Chapter." } },
  },
  {
    id: "geostrike", title: "GEOSTRIKE: From Exploration to Drilling", field: "energy", program: null,
    signatories: [
      { name: "Madina Jafarova", role: "Chairperson at IMechE ASOIU SC" },
      { name: "Fuad Gadirov", role: "President of SEG BHOS SC" },
      { name: "Etibar Imanov", role: "Chairperson at R&D ASOIU Student Union" },
      { name: "Madina Jafarzade", role: "President of SEG ASOIU SC" },
    ],
    partners: ["SEG ASOIU Student Chapter", "SEG Baku Higher Oil School Student Chapter", "R&D ASOIU Student Union"],
    period: "31 October – 5 December 2026",
    tiers: {
      excellence: { img: "geostrike-excellence", line: "For outstanding achievement in the “GEOSTRIKE: From Exploration to Drilling” course, held from 31 October to 5 December 2026." },
      completion: { img: "geostrike-participation", line: "For successful completion of the “GEOSTRIKE: From Exploration to Drilling” course, held from 31 October to 5 December 2026." },
    },
  },
  {
    id: "wellops", title: "WellOps: Subsurface to Surface", field: "energy", program: null,
    signatories: [CHAIR, YM], partners: [], period: "",
    tiers: {
      excellence: { img: "wellops-excellence", line: "For outstanding achievement in the “WellOps: Subsurface to Surface” course organized by the IMechE ASOIU Student Chapter." },
      completion: { img: "wellops-participation", line: "For successful completion of the “WellOps: Subsurface to Surface” course organized by IMechE ASOIU Student Chapter." },
    },
  },
  {
    id: "polymer", title: "Polymer Technology", field: "materials", program: null,
    signatories: [CHAIR, YM], partners: ["Azerbaijan State Oil and Industry University"], period: "",
    tiers: {
      excellence: { img: "polymer-excellence", line: "For outstanding achievement in the “Polymer Technology” course organized by the IMechE ASOIU Student Chapter." },
      completion: { img: "polymer-participation", line: "For successful completion of the “Polymer Technology” course organized by IMechE ASOIU Student Chapter." },
    },
  },
  {
    id: "well-to-refinery", title: "From Well To Refinery", field: "energy", program: null,
    signatories: [CHAIR, YM], partners: [], period: "",
    tiers: { completion: { img: "well-to-refinery-participation", line: "For successful completion of the “From Well To Refinery” course organized by IMechE ASOIU Student Chapter." } },
  },
  {
    id: "robotics", title: "Robotics & Mechatronics", field: "mechatronics", program: null,
    signatories: [CHAIR, YM], partners: [], period: "",
    tiers: { completion: { img: "robotics-participation", line: "For successful completion of the “Robotics & Mechatronics” course organized by IMechE ASOIU Student Chapter." } },
  },
  {
    id: "ansys", title: "ANSYS Software Training", field: "simulation", program: null,
    signatories: [CHAIR, { name: "Ali Askarov", role: "Mentor" }], partners: [], period: "",
    tiers: { completion: { img: "ansys-participation", line: "For successful completion of the “ANSYS Software Training” course organized by IMechE ASOIU Student Chapter." } },
  },
];

/* one exhibit per certificate design */
export const EXHIBITS = COURSES.flatMap((c) => Object.entries(c.tiers).map(([tier, v]) => ({ key: `${c.id}-${tier}`, course: c, tier, ...v })));
export const imgUrl = (name, small) => `/museum/${name}${small ? "-sm" : ""}.webp`;

/* where the four gallery pins sit on each design, as fractions of the sheet (x, y):
   program = the course line, grad = the name line, seal = the issuer's mark, id = the signature row,
   which is where each issued copy gets its Credential ID and QR. Read off the images in public/museum. */
const RED = { seal: [0.2, 0.06], grad: [0.27, 0.42], program: [0.055, 0.56], id: [0.21, 0.69] };
export const PINS = {
  "agentic-ai-excellence": { seal: [0.255, 0.14], grad: [0.5, 0.52], program: [0.205, 0.585], id: [0.17, 0.74] },
  "ansys-participation": { ...RED, id: [0.21, 0.71] },
  "robotics-participation": RED,
  "wellops-excellence": { ...RED, id: [0.21, 0.67] },
  "wellops-participation": { ...RED, id: [0.21, 0.67] },
  "geostrike-excellence": { seal: [0.24, 0.06], grad: [0.5, 0.45], program: [0.13, 0.55], id: [0.2, 0.73] },
  "geostrike-participation": { seal: [0.24, 0.06], grad: [0.5, 0.45], program: [0.17, 0.55], id: [0.2, 0.73] },
  "polymer-excellence": { seal: [0.19, 0.07], grad: [0.5, 0.53], program: [0.25, 0.6], id: [0.2, 0.74] },
  "polymer-participation": { seal: [0.19, 0.07], grad: [0.5, 0.47], program: [0.22, 0.575], id: [0.2, 0.74] },
  "well-to-refinery-participation": { seal: [0.25, 0.16], grad: [0.5, 0.505], program: [0.2, 0.6], id: [0.18, 0.75] },
};
