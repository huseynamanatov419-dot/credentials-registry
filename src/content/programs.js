/* The official programs of the IMechE ASOIU Student Chapter, 2026/27 season.
   One list for the whole site: the home page (programs, ticker), the museum, the admin's suggestions,
   and the API's sample records. `id` is the registry code that starts every Credential ID.
   `cert: false` marks a program that gives no certificate: it is listed, but has no place in the museum. */
export const ORG = "IMechE ASOIU Student Chapter";

/* season figures, as the chapter reported them (anonymous: counts only).
   apps = registrations. grads = certificates issued, counted from the issued Canva certificate sets;
   null where that set hasn't been shared yet. */
export const SEASON_TOTALS = { programs: 9, apps: 435, grads: 205, rate: 47.1 };

export const CATALOGUE = [
  { id: "WELLOPS", title: "WellOps: Subsurface to Surface", field: "energy", apps: 49, grads: { excellence: 5, completion: 23 },
    summary: "An intensive training in oil and gas and well operations." },
  { id: "ROBOTICS", title: "Robotics & Mechatronics Bootcamp", field: "mechatronics", apps: 36, grads: { completion: 21 },
    summary: "Mechatronics, robotics and control systems." },
  { id: "ANSYS", title: "ANSYS Software Training", field: "simulation", apps: 78, grads: { completion: 13 },
    summary: "Engineering simulation and finite element analysis (FEA/CFD)." },
  { id: "POLYMER", title: "Polymer Technology", field: "materials", apps: 42, grads: null,
    summary: "Chemical engineering and modern polymer materials." },
  { id: "AGENTIC", title: "Agentic AI", field: "ai", apps: 70, grads: null,
    summary: "AI agents and automated workflows." },
  { id: "W2R", title: "From Well to Refinery", field: "energy", apps: 44, grads: { completion: 15 },
    summary: "The oil and gas chain, from production to refining." },
  { id: "MECAREERS", title: "ME Careers Bootcamp", field: "careers", apps: 42, grads: { completion: 22 },
    summary: "Career preparation and a technical interview camp for engineers." },
  { id: "DRILLNOVA", title: "DrillNova", field: "energy", apps: 46, grads: null,
    summary: "Drilling engineering and well design simulation." },
  { id: "SHAPE", title: "Shape Your Future", field: "careers", apps: 28, accepted: 100, grads: null, cert: false,
    summary: "A development and mentoring program for young engineers." },
];
