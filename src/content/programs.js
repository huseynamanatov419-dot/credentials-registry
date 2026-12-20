/* The official programs of the IMechE ASOIU Student Chapter, 2026/27 season.
   One list for the whole site: the home page (programs, ticker), the museum, the admin's suggestions,
   and the API's sample records. `id` is the registry code that starts every Credential ID.
   `cert: false` marks a program that gives no certificate: it is listed, but has no place in the museum. */
export const ORG = "IMechE ASOIU Student Chapter";

export const CATALOGUE = [
  { id: "WELLOPS", title: "WellOps: Subsurface to Surface", field: "energy", summary: "Well operations, from the subsurface to the surface." },
  { id: "ROBOTICS", title: "Robotics & Mechatronics Bootcamp", field: "mechatronics", summary: "A bootcamp in robotics and mechatronics." },
  { id: "ANSYS", title: "ANSYS Software Training", field: "simulation", summary: "Engineering simulation with ANSYS software." },
  { id: "POLYMER", title: "Polymer Technology", field: "materials", summary: "Polymer materials and how they are made and used." },
  { id: "AGENTIC", title: "Agentic AI", field: "ai", summary: "Artificial intelligence, from models to agentic systems." },
  { id: "W2R", title: "From Well to Refinery", field: "energy", summary: "The oil and gas chain, from the well to the refinery." },
  { id: "MECAREERS", title: "ME Careers Bootcamp", field: "careers", summary: "Career paths in mechanical engineering." },
  { id: "DRILLNOVA", title: "DrillNova", field: "energy", summary: "A training program on drilling." },
  { id: "SHAPE", title: "Shape Your Future", field: "careers", summary: "Planning the next steps of an engineering future.", cert: false },
];
