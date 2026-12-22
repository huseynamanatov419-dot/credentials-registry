/* 2026 season figures from the chapter's "Activity Database 2026" sheet (Dashboard and Dashboard Data tabs).
   Counts only: no names or contact details are copied here. Update these numbers when the sheet changes.
   reg = registrations, acc = accepted into the programme, rate = acceptance rate (%), asoiu = applicants from ASOIU. */
export const SEASON_STATS = {
  WELLOPS: { reg: 49, acc: 23, rate: 46.9, asoiu: 43 },
  ROBOTICS: { reg: 36, acc: 15, rate: 41.7, asoiu: 12 },
  ANSYS: { reg: 78, acc: 15, rate: 19.2, asoiu: 23 },
  POLYMER: { reg: 42, acc: 17, rate: 40.5, asoiu: 27 },
  AGENTIC: { reg: 70, acc: 19, rate: 27.1, asoiu: 66 },
  W2R: { reg: 44, acc: 27, rate: 61.4, asoiu: 38 },
  MECAREERS: { reg: 42, acc: 28, rate: 66.7, asoiu: 30 },
  DRILLNOVA: { reg: 46, acc: 33, rate: 71.7, asoiu: 39 },
  SHAPE: { reg: 28, acc: 28, rate: 100, asoiu: 9 },
};
/* the whole season: 435 registrations across 9 projects, 205 accepted, 287 from ASOIU (66%),
   registration windows 26.09 to 13.12.2026, busiest day 12.11.2026 with 36 registrations */
export const SEASON_TOTAL = { reg: 435, acc: 205, rate: 47.1, projects: 9, asoiu: 287, asoiuShare: 66, other: 76, peak: 36 };
