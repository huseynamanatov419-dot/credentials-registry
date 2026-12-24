/* All the words, people, events and figures of the chapter site (/, /about, /events, /board), in one place.
   Replace anything marked  placeholder: true  (or written in [square brackets]) when the Chair sends the final
   text. The past events are the real 2026/27 trainings from src/content/programs.js; everything else here is
   a stand-in. English first, Azerbaijani second; keep both in step. */
import { CATALOGUE } from "../content/programs.js";
import { SEASON_STATS, SEASON_TOTAL } from "./seasonStats.js";

/* --- figures for the strip under the hero (placeholder values from the brief) --- */
export const METRICS = [
  { value: String(SEASON_TOTAL.reg), en: "Registrations in 2026", az: "2026-da qeydiyyat" },
  { value: String(SEASON_TOTAL.acc), en: "Participants accepted", az: "Qəbul olunan iştirakçı" },
  { value: String(SEASON_TOTAL.projects), en: "Training programmes", az: "Təlim proqramı" },
  { value: Math.round(SEASON_TOTAL.rate) + "%", en: "Acceptance rate", az: "Qəbul faizi" },
];

/* --- the Google Drive folder (under the PR team's media folder) that holds each training's photos and videos;
   /api/media lowercases folder names and turns spaces into dashes --- */
const DRIVE = {
  WELLOPS: "wellops:-subsurface-to-surface", ROBOTICS: "robotics-&-mechatronics", ANSYS: "ansys-software-engineering",
  POLYMER: "polymer-technology", AGENTIC: "agentic-ai", W2R: "from-well-to-refinery",
  MECAREERS: "mechanical-engineering-bootcamp", DRILLNOVA: "drill-nova", SHAPE: "shape-your-future",
};

/* --- events: kind = … ; focal (optional) = where a card frames its photos, e.g. "50% 25%" (default "50% 40%") --- */
/* --- events: kind = workshop | visit | competition | training; when = upcoming | past --- */
const SEASON = CATALOGUE.map((p) => ({
  id: p.id.toLowerCase(), driveFolder: DRIVE[p.id], when: "past", kind: "training", date: "2026/27", registry: p.cert !== false ? p.id : null,
  field: p.field, apps: SEASON_STATS[p.id]?.reg ?? p.apps, grads: p.grads, cert: p.cert !== false, season: SEASON_STATS[p.id] || null,
  en: { title: p.title, text: p.summary }, az: { title: p.title, text: p.summary },
}));
/* the chapter's other events, each with its own Drive folder. Text in [square brackets] is a stand-in:
   replace it with the real date, speaker or partner when the PR team confirms it. */
const OTHER = [
  { id: "f1-watch-party", driveFolder: "f1-watch-party", when: "past", kind: "social", field: "community", date: "2026-12",
    en: { title: "F1 Watch Party", text: "Members watched the race together on the big screen. [Add the race, date and venue.]" },
    az: { title: "F1 izləmə gecəsi", text: "Üzvlər yarışı böyük ekranda birlikdə izlədi. [Yarışı, tarixi və məkanı əlavə edin.]" } },
  { id: "geostrike-day-5", driveFolder: "geostrike-day-5", when: "past", kind: "seminar", field: "energy", date: "2026-11",
    en: { title: "GeoStrike · Day 5", text: "The fifth day of GeoStrike: talks and team sessions. [Add the speaker and the day's programme.]" },
    az: { title: "GeoStrike · 5-ci gün", text: "GeoStrike-ın beşinci günü: çıxışlar və komanda işi. [Spikeri və günün proqramını əlavə edin.]" } },
  { id: "geostrike-day-3", driveFolder: "geostrike-day-3", when: "past", kind: "seminar", field: "energy", date: "2026-11",
    en: { title: "GeoStrike · Day 3", text: "The third day of GeoStrike. Photos will appear here once they are uploaded. [Add the day's programme.]" },
    az: { title: "GeoStrike · 3-cü gün", text: "GeoStrike-ın üçüncü günü. Şəkillər yükləndikdən sonra burada görünəcək. [Günün proqramını əlavə edin.]" } },
  { id: "geostrike", driveFolder: "geostrike", when: "past", kind: "seminar", field: "energy", date: "2026-11",
    en: { title: "GeoStrike", text: "A multi-day geoscience and energy programme run by the chapter. [Add the format, partner and dates.]" },
    az: { title: "GeoStrike", text: "Bölmənin keçirdiyi çoxgünlük geoelm və enerji proqramı. [Formatı, tərəfdaşı və tarixləri əlavə edin.]" } },
];
export const EVENTS = [...OTHER, ...SEASON];
/* the six cards on the home page */
export const FEATURED_IDS = ["wellops", "robotics", "drillnova", "agentic", "geostrike", "f1-watch-party"];
export const FIELDS = {
  energy: { en: "Energy", az: "Enerji" }, mechatronics: { en: "Mechatronics", az: "Mexatronika" }, simulation: { en: "Simulation", az: "Simulyasiya" },
  materials: { en: "Materials", az: "Materiallar" }, ai: { en: "AI", az: "Süni intellekt" }, careers: { en: "Careers", az: "Karyera" },
  visit: { en: "Industry", az: "Sənaye" }, competition: { en: "Design", az: "Dizayn" }, workshop: { en: "Hands-on", az: "Praktika" },
  community: { en: "Community", az: "İcma" },
};
export const KINDS = {
  workshop: { en: "Workshop", az: "Praktik məşğələ" }, visit: { en: "Site visit", az: "Sahə səfəri" },
  competition: { en: "Competition", az: "Yarış" }, training: { en: "Training", az: "Təlim" },
  seminar: { en: "Seminar", az: "Seminar" }, social: { en: "Social", az: "Sosial" },
};

/* --- the board: photo = path under /public, or null for the monochrome placeholder --- */
export const BOARD = [
  { role: { en: "Chair", az: "Sədr" }, name: "[Name Surname]", linkedin: "", photo: null, placeholder: true },
  { role: { en: "Vice-Chair", az: "Sədr müavini" }, name: "[Name Surname]", linkedin: "", photo: null, placeholder: true },
  { role: { en: "Secretary", az: "Katib" }, name: "[Name Surname]", linkedin: "", photo: null, placeholder: true },
  { role: { en: "Treasurer", az: "Xəzinədar" }, name: "[Name Surname]", linkedin: "", photo: null, placeholder: true },
];
export const LEADS = [
  { role: { en: "Events Lead", az: "Tədbirlər rəhbəri" }, name: "[Name Surname]", linkedin: "", photo: null, placeholder: true },
  { role: { en: "PR & Media Lead", az: "PR və media rəhbəri" }, name: "[Name Surname]", linkedin: "", photo: null, placeholder: true },
  { role: { en: "Technical Lead", az: "Texniki rəhbər" }, name: "[Name Surname]", linkedin: "", photo: null, placeholder: true },
  { role: { en: "Partnerships Lead", az: "Tərəfdaşlıq rəhbəri" }, name: "[Name Surname]", linkedin: "", photo: null, placeholder: true },
];
export const ALUMNI = [
  { name: "[Former Chair]", years: "[20XX–20XX]", now: { en: "[Role, Company]", az: "[Vəzifə, şirkət]" }, placeholder: true },
  { name: "[Former Vice-Chair]", years: "[20XX–20XX]", now: { en: "[Role, Company]", az: "[Vəzifə, şirkət]" }, placeholder: true },
  { name: "[Former Secretary]", years: "[20XX–20XX]", now: { en: "[Role, Company]", az: "[Vəzifə, şirkət]" }, placeholder: true },
];

/* --- sponsors for the home page strip: placeholders until the Chair confirms them. Drop in the real ones here:
   name, logo ("/sponsors/name.svg", monochrome), url (the sponsor's site; the logo links to it) --- */
export const SPONSORS = ["[Sponsor One]", "[Sponsor Two]", "[Sponsor Three]", "[Sponsor Four]", "[Sponsor Five]", "[Sponsor Six]", "[Sponsor Seven]", "[Sponsor Eight]"]
  .map((name) => ({ name, logo: null, url: "", placeholder: true }));

/* --- home page media. reel: drop the montage at /public/chapter-reel.mp4 (muted, 10-15 s, H.264); until then the
   poster (a real event photo from Drive) shows. outro: put a photo at /public/home/outro.jpg and set image to it;
   until then the HQ photo is used, blurred sideways, over this gradient --- */
export const HOME_MEDIA = {
  reel: { src: "/chapter-reel.mp4", poster: "/chapter-reel.jpg", posterEvent: "drillnova",
    credit: { name: { en: "Aytaj Rahimova", az: "Aytac Rəhimova" }, role: { en: "Videographer · PR team", az: "Videoqraf · PR komandası" }, href: "/board" } },
  outro: { image: "/home/imeche-hq.jpg", fallback: "radial-gradient(120% 90% at 30% 20%, #3a3a37 0%, #1e1e1c 45%, #141413 100%)" },
};

/* --- testimonials for the home page: placeholders until real quotes (with permission) arrive --- */
export const TESTIMONIALS = [
  { who: "alumni", quote: { en: "[A two or three sentence quote from an alumnus about what the chapter gave them.]", az: "[Məzunun bölmənin ona nə verdiyi barədə iki-üç cümləlik sözləri.]" }, name: "[Name Surname]", role: { en: "[Alumnus, now Role at Company]", az: "[Məzun, indi Şirkətdə Vəzifə]" } },
  { who: "speaker", quote: { en: "[A quote from a trainer or speaker about teaching at the chapter.]", az: "[Təlimçi və ya spikerin bölmədə dərs demək barədə sözləri.]" }, name: "[Name Surname]", role: { en: "[Trainer, Company]", az: "[Təlimçi, Şirkət]" } },
  { who: "mentor", quote: { en: "[A quote from an industry mentor about the students they met.]", az: "[Sənaye mentorunun tanış olduğu tələbələr barədə sözləri.]" }, name: "[Name Surname]", role: { en: "[Mentor, Company]", az: "[Mentor, Şirkət]" } },
  { who: "board", quote: { en: "[A quote from a board member about running the chapter.]", az: "[İdarə heyəti üzvünün bölməni idarə etmək barədə sözləri.]" }, name: "[Name Surname]", role: { en: "[Board role]", az: "[Heyətdə vəzifə]" } },
  { who: "participant", quote: { en: "[A quote from a training participant about what they built or learned.]", az: "[Təlim iştirakçısının nə öyrəndiyi və ya qurduğu barədə sözləri.]" }, name: "[Name Surname]", role: { en: "[Participant, programme]", az: "[İştirakçı, proqram]" } },
].map((t) => ({ ...t, placeholder: true }));

/* --- partners: shown as monochrome wordmarks until logo files arrive (logo: "/partners/name.svg") --- */
export const PARTNERS = ["[Partner One]", "[Partner Two]", "[Partner Three]", "[Partner Four]", "[Partner Five]", "[Partner Six]"]
  .map((name) => ({ name, logo: null, url: "", placeholder: true }));

/* --- the cards that circle the gear in the home hero (figures are placeholders from the brief) --- */
export const ORBIT = [
  { value: String(SEASON_TOTAL.reg), en: "Registrations in 2026", az: "2026-da qeydiyyat" },
  { value: String(SEASON_TOTAL.acc), en: "Participants accepted", az: "Qəbul olunan iştirakçı" },
  { value: String(SEASON_TOTAL.projects), en: "Training programmes", az: "Təlim proqramı" },
  { value: Math.round(SEASON_TOTAL.rate) + "%", en: "Acceptance rate", az: "Qəbul faizi" },
  { value: SEASON_TOTAL.asoiuShare + "%", en: "Applicants from ASOIU", az: "ADNSU-dan müraciət" },
  { value: "IMechE UK", en: "Student chapter", az: "Tələbə bölməsi" },
];

/* --- words --- */
export const CHAPTER = {
  en: {
    title: "IMechE ASOIU Student Chapter",
    nav: { about: "About", events: "Events", board: "Board", partners: "Partners", verify: "Verify Credential", menu: "Menu", close: "Close menu" },
    home: {
      line1: "Engineering precision", line2: "for tomorrow's leaders.",
      lead: "Advancing mechanical engineering at ASOIU through technical workshops, industry visits, and verified credentials.",
      events: "Explore events", verify: "Verify certificate", verifyId: "Verify ID",
      seal: "IMECHE ASOIU · EST. 20XX · ", trust: "Official chapter under the Institution of Mechanical Engineers (UK).",
      mark: "PRECISION · IMPACT · INNOVATION", figures: "Chapter figures",
      cardLeft: { title: "Trainings taught by engineers.", text: "Trainers with 5+ years at bp, SOCAR and other leading companies." },
      cardRight: { title: "Industry visits, all year.", text: "SOCAR Polymer, SLB, Baker Hughes, Azerenerji, Baku Steel Company and more." }, placeholderNote: "Figures from the chapter's 2026 activity database: 9 programmes, registrations 26.09–13.12.2026.",
      gear: "Technical drawing of a gear train over a camshaft",
      featured: { kicker: "Featured events & highlights", title: "What's on at the chapter.", all: "View all events" },
      hero: {
        kicker: "IMechE · ASOIU Student Chapter · Baku", stats: ["Registrations in 2026", "Participants accepted", "Training programmes", "Acceptance rate"],
        place: { kind: "THE INSTITUTION · SINCE 1847", title: "One Birdcage Walk, Westminster", callout: "IMECHE HEADQUARTERS · LONDON", maps: "https://www.google.com/maps/search/?api=1&query=Institution+of+Mechanical+Engineers%2C+1+Birdcage+Walk%2C+London+SW1H+9JJ" },
        dim: "LONDON → BAKU · 4,000 KM", clocks: ["London", "Baku"],
      },
      bar: { kicker: "Credential registry", title: "Check a certificate ID.", open: "Open the registry" },
      rngs: {
        eventsKicker: "[ Events & projects ]", eventsTitle: "What's on at the chapter.", all: "All", allEvents: "View all events",
        statement: ["We build", "engineers", "with", "real-world", "skills that make the industry take notice."],
        statementSub: "Trainings taught by working engineers, site visits, competitions and certificates anyone can check.",
        about: "Learn about us",
        stats: [{ v: 13, l: "Events & projects" }, { v: 435, l: "Registrations in 2026" }, { v: 66, s: "%", l: "Applicants from ASOIU" }, { v: 100, s: "%", l: "Certificates you can verify" }],
        sponsorsLabel: "[ Partners & sponsors ]",
        fuel: ["We give students the", "fuel", "to engineer."],
        fuelSub: "Four things the chapter does, all year, for every engineering student at ASOIU.",
        whatLabel: "[ What we do ]",
        cards: [
          { n: "01", title: "Technical workshops", blurb: "Software and lab skills the curriculum leaves out, taught by engineers who use them every day.", items: ["ANSYS and finite element analysis", "CAD and technical drawing", "PLC and automation", "Hands-on engineering labs"], cta: "See the trainings", to: "/events" },
          { n: "02", title: "Industry site visits", blurb: "Plants, refineries and workshops in and around Baku, seen from the inside.", items: ["Oil and gas", "Energy and power", "Manufacturing plants", "Questions to the engineers on site"], cta: "See the visits", to: "/events" },
          { n: "03", title: "Competitions & projects", blurb: "Team challenges where what you learned has to work under a deadline.", items: ["Hackathons", "Design challenges", "GeoStrike", "Robotics teams"], cta: "See the competitions", to: "/events" },
          { n: "04", title: "Verified credentials", blurb: "Every certificate carries a Credential ID with a Damm check character. Anyone can check it here in seconds.", items: ["Damm GF(32) check character", "Public registry at /verify", "QR code on every certificate", "Excellence and completion levels"], cta: "Verify a certificate", to: "/verify" },
        ],
        visits: ["SOCAR Polymer", "SLB", "Baker Hughes", "Azerenerji", "Baku Steel Company"],
        verifyCaption: "Type a Credential ID to check it",
        storyTitle: ["The", "real", "story.", "From the people who worked with us."],
        storySub: "What it is like to learn, teach and organise with the chapter.",
        storyLabel: "[ Testimonials ]",
      },
      teams: {
        kicker: "[ Who runs the chapter ]", title: "Eight teams,", titleEm: "one chapter", titleEnd: "",
        sub: "Pick a team to see who is in it. Every training, visit and certificate on this site comes from one of them.",
        members: "members", cta: "Meet the whole board", to: "/board",
        about: {
          lead: "Sets the chapter's direction for the season and speaks for it to IMechE, the university and partners.",
          hr: "Brings new members in, gets them started and keeps them involved through the year.",
          events: "Turns plans into days: rooms, speakers, registration and everything on the day itself.",
          mech: "Runs the mechanical side: design and simulation trainings and visits to industry.",
          pet: "Covers oil and gas: drilling, production and the companies behind them.",
          ai: "Brings AI, robotics and automation into the chapter's programme.",
          chem: "Covers process and chemical engineering topics and the plants that use them.",
          pr: "Tells the chapter's story: posts, design, photos and video.",
        },
      },
      gain: {
        kicker: "[ What you gain ]", title: "Build", titleEm: "career-ready", titleEnd: "engineering skills",
        items: [
          { k: "learn", name: "Learn", text: "Hands-on CAD, ANSYS, PLC and technical workshops led by engineers who use them at work.", cta: "Explore events", to: "/events", event: "ansys" },
          { k: "connect", name: "Connect", text: "Meet engineers, mentors and peers from Azerbaijan's energy and technology sectors, face to face.", cta: "Explore events", to: "/events", event: "mecareers" },
          { k: "compete", name: "Compete", text: "Team challenges, GeoStrike, robotics builds and problem-solving competitions against the clock.", cta: "Explore events", to: "/events", event: "wellops" },
          { k: "verify", name: "Verify", text: "Every certificate carries a Credential ID with a Damm check character, checkable by anyone at /verify.", cta: "Verify a credential", to: "/verify" },
        ],
        regs: "registrations", acc: "accepted", checked: "Damm GF(32) check character", verifyHint: "Type a Credential ID",
      },
      reel: { badge: "Chapter reel · 2026–2027", title: "See", em: "engineering", end: "in motion.", sub: "Trainings, site visits and competitions from the 2026/27 season, in a few seconds.", cta: "Explore events", credit: "Shot & edited by" },
      outro: { title: "Let's build the next generation of engineers,", em: "together.", contact: "Get in touch", verify: "Verify certificate" },
    },
    foot: { registry: "Credential Registry", notice: "Certificates in the museum are SPECIMEN templates, not valid without a Credential ID. The registry shows no e-mail addresses; grades are public only where the chapter allows it." },
    hero: {
      tag: "EST. [20XX] · BAKU, AZERBAIJAN · ASOIU",
      title: "Advancing Mechanical Engineering at ASOIU.",
      lead: "The student chapter of the Institution of Mechanical Engineers at Azerbaijan State Oil and Industry University: workshops, site visits and trainings that take engineering students from the lecture hall to industry.",
      events: "Explore events", verify: "Verify certificate", photo: "Chapter photograph · placeholder",
    },
    metricsNote: "Figures from the chapter's 2026 activity database.",
    about: {
      kicker: "About the chapter", title: "Engineers in training, working with industry.",
      body: "We are a student-run chapter affiliated with IMechE, the Institution of Mechanical Engineers in the UK, founded in 1847. We connect ASOIU students with practising engineers, give them hands-on skills the curriculum leaves out, and issue certificates anyone can verify online.",
      more: "More about us",
      pillars: [
        { icon: "wrench", title: "Technical workshops", text: "Software, design and lab skills taught by engineers who use them every day." },
        { icon: "factory", title: "Industry site visits", text: "Plants, refineries and workshops in and around Baku, seen from the inside." },
        { icon: "trophy", title: "Competitions & research", text: "Team design challenges, research projects and national competitions." },
      ],
    },
    events: {
      kicker: "Events & projects", title: "What we run.", all: "All", upcoming: "Upcoming", past: "Past", seeAll: "All events",
      placeholder: "Placeholder", cert: "Certificates in the registry", empty: "No events in this list yet.", filter: "Show events",
      more: "Know more", prev: "Previous picture", next: "Next picture", picture: "Picture", play: "Play video", prevEvent: "Previous event", nextEvent: "Next event",
      stat: { apps: "Registrations", certs: "Certificates", rate: "Completed", field: "Field", accepted: "Accepted", rate2: "Acceptance", asoiu: "From ASOIU", photos: "Photos", date: "Date", format: "Format", reg: "Registration", soon: "Soon", where: "Where", baku: "Baku", pending: "Pending" },
      detail: { back: "All events", figures: "Figures", gallery: "Photographs", registry: "Find a certificate from this programme", noCert: "This programme gives no certificate.", soon: "Date, place and registration link will appear here.", drawn: "Event photographs will be added here." },
    },
    registry: {
      kicker: "Official credential registry", title: "Every certificate we issue can be checked.",
      lead: "Each certificate carries a Credential ID and a QR code. Type the ID to see who it was issued to, for which training, and whether it is still valid.",
      open: "Open the registry", museum: "See sample certificates",
    },
    board: {
      kicker: "Executive board", title: "The people running the chapter.", seeAll: "Board and alumni", leads: "Team leads", alumni: "Alumni",
      linkedin: "LinkedIn profile of", photo: "Portrait placeholder",
      team: "Team", term: "Board", field: "Field", members: (n) => `${n} ${n === 1 ? "member" : "members"}`, open: "LinkedIn",
    },
    partners: { kicker: "Industry partners & sponsors", title: "Built with industry.", become: "Become a partner", lead: "Partner logos will appear here." },
    pages: {
      about: {
        title: "About the chapter",
        history: { h: "History", p: "[Founding year, founders and first events: to be written with the Chair.] The chapter grew from a small study group into one of ASOIU's most active student organisations, running nine trainings with 435 registrations in the 2026/27 season." },
        mission: { h: "Mission", p: "To give mechanical, energy and industrial engineering students at ASOIU the practical skills, industry contacts and recognised credentials they need to start their careers." },
        vision: { h: "Vision", p: "[A sentence on where the chapter wants to be in five years.]" },
        network: { h: "Part of a global network", p: "IMechE (the Institution of Mechanical Engineers, London) has more than 110,000 members in over 140 countries. Its student chapters give members access to its events, competitions and professional development routes, including the path towards Chartered Engineer status." },
      },
      events: { title: "Events & projects", lead: "Trainings, workshops, site visits and competitions the chapter has run.",
        hero: { kicker: "Events & projects · 2026", title: "Real engineering,", emphasis: "beyond the classroom", after: ".",
          lead: "Hands-on trainings, technical seminars and industry visits run by IMechE ASOIU, with a verifiable certificate at the end of every programme.",
          browse: "Browse events", verify: "Verify certificate", region: "Event photos", prev: "Previous photo", next: "Next photo",
          show: (i, n, t) => `Photo ${i} of ${n}: ${t}`, place: "Baku",
          stats: { events: "Events & projects", reg: "Registrations in 2026", acc: "Participants accepted", verified: "Verifiable credentials" } } },
      board: { title: "Executive board", lead: "The 2026/27 board, team leads and the alumni who built the chapter." },
    },
  },
  az: {
    title: "IMechE ASOIU Tələbə Bölməsi",
    nav: { about: "Haqqımızda", events: "Tədbirlər", board: "İdarə heyəti", partners: "Tərəfdaşlar", verify: "Sertifikatı yoxla", menu: "Menyu", close: "Menyunu bağla" },
    home: {
      line1: "Mühəndislikdə dəqiqlik,", line2: "sabahın liderləri üçün.",
      lead: "Texniki seminarlar, sənaye səfərləri və yoxlanıla bilən sertifikatlarla ADNSU-da mexanika mühəndisliyini irəli aparırıq.",
      events: "Tədbirlərə bax", verify: "Sertifikatı yoxla", verifyId: "ID yoxla",
      seal: "IMECHE ASOIU · EST. 20XX · ", trust: "Mexanika Mühəndisləri İnstitutunun (UK) rəsmi tələbə bölməsi.",
      mark: "PRECISION · IMPACT · INNOVATION", figures: "Bölmənin rəqəmləri",
      cardLeft: { title: "Mühəndislərin keçdiyi təlimlər.", text: "bp, SOCAR və digər aparıcı şirkətlərdə 5+ il təcrübəli təlimçilər." },
      cardRight: { title: "İl boyu sənaye səfərləri.", text: "SOCAR Polymer, SLB, Baker Hughes, Azərenerji, Baku Steel Company və digərləri." }, placeholderNote: "Rəqəmlər bölmənin 2026 fəaliyyət bazasındandır: 9 proqram, qeydiyyat 26.09–13.12.2026.",
      gear: "Paylayıcı val üzərində dişli ötürmənin texniki çertyoju",
      featured: { kicker: "Seçilmiş tədbirlər", title: "Bölmədə nələr var.", all: "Bütün tədbirlər" },
      hero: {
        kicker: "IMechE · ADNSU Tələbə Bölməsi · Bakı", stats: ["2026-da qeydiyyat", "Qəbul olunan iştirakçı", "Təlim proqramı", "Qəbul faizi"],
        place: { kind: "İNSTİTUT · 1847-DƏN", title: "One Birdcage Walk, Vestminster", callout: "IMECHE QƏRARGAHI · LONDON", maps: "https://www.google.com/maps/search/?api=1&query=Institution+of+Mechanical+Engineers%2C+1+Birdcage+Walk%2C+London+SW1H+9JJ" },
        dim: "LONDON → BAKI · 4 000 KM", clocks: ["London", "Bakı"],
      },
      bar: { kicker: "Sertifikat reyestri", title: "Sertifikat ID-ni yoxlayın.", open: "Reyestri aç" },
      rngs: {
        eventsKicker: "[ Tədbirlər və layihələr ]", eventsTitle: "Bölmədə nələr var.", all: "Hamısı", allEvents: "Bütün tədbirlər",
        statement: ["Biz", "mühəndisləri", "", "real iş", "bacarıqları ilə yetişdiririk ki, sənaye onları görsün."],
        statementSub: "İşləyən mühəndislərin keçdiyi təlimlər, sahə səfərləri, yarışlar və hər kəsin yoxlaya biləcəyi sertifikatlar.",
        about: "Bizi tanıyın",
        stats: [{ v: 13, l: "Tədbir və layihə" }, { v: 435, l: "2026-da qeydiyyat" }, { v: 66, s: "%", l: "ADNSU-dan müraciət" }, { v: 100, s: "%", l: "Yoxlanıla bilən sertifikat" }],
        sponsorsLabel: "[ Tərəfdaşlar və sponsorlar ]",
        fuel: ["Tələbələrə mühəndislik üçün", "yanacaq", "veririk."],
        fuelSub: "Bölmənin il boyu ADNSU-nun hər mühəndislik tələbəsi üçün etdiyi dörd iş.",
        whatLabel: "[ Nə edirik ]",
        cards: [
          { n: "01", title: "Texniki seminarlar", blurb: "Proqramın öyrətmədiyi proqram və laboratoriya bacarıqları, onları hər gün işlədən mühəndislərdən.", items: ["ANSYS və sonlu elementlər analizi", "CAD və texniki çertyoj", "PLC və avtomatika", "Praktik laboratoriyalar"], cta: "Təlimlərə bax", to: "/events" },
          { n: "02", title: "Sənaye səfərləri", blurb: "Bakı və ətrafındakı zavodlar, emal müəssisələri və emalatxanalar, içəridən.", items: ["Neft və qaz", "Enerji", "İstehsal zavodları", "Yerindəki mühəndislərə suallar"], cta: "Səfərlərə bax", to: "/events" },
          { n: "03", title: "Yarışlar və layihələr", blurb: "Öyrəndiklərinin son tarix altında işləməli olduğu komanda yarışları.", items: ["Hakatonlar", "Dizayn yarışları", "GeoStrike", "Robototexnika komandaları"], cta: "Yarışlara bax", to: "/events" },
          { n: "04", title: "Yoxlanılan sertifikatlar", blurb: "Hər sertifikatın Damm yoxlama simvollu Credential ID-si var. Hər kəs onu burada saniyələr içində yoxlaya bilər.", items: ["Damm GF(32) yoxlama simvolu", "/verify ictimai reyestri", "Hər sertifikatda QR kod", "Excellence və Completion səviyyələri"], cta: "Sertifikatı yoxla", to: "/verify" },
        ],
        visits: ["SOCAR Polymer", "SLB", "Baker Hughes", "Azərenerji", "Baku Steel Company"],
        verifyCaption: "Yoxlamaq üçün Credential ID yazın",
        storyTitle: ["", "Real", "hekayə.", "Bizimlə işləyən insanlardan."],
        storySub: "Bölmə ilə öyrənmək, dərs demək və tədbir qurmaq necədir.",
        storyLabel: "[ Rəylər ]",
      },
      teams: {
        kicker: "[ Bölməni kim idarə edir ]", title: "Səkkiz komanda,", titleEm: "bir bölmə", titleEnd: "",
        sub: "Komandanı seçin, kimlərdən ibarət olduğunu görün. Bu saytdakı hər təlim, səfər və sertifikat onlardan birinin işidir.",
        members: "üzv", cta: "Bütün idarə heyəti", to: "/board",
        about: {
          lead: "Bölmənin mövsüm üzrə istiqamətini müəyyən edir, IMechE, universitet və tərəfdaşlar qarşısında onu təmsil edir.",
          hr: "Yeni üzvləri qəbul edir, adaptasiyasına kömək edir və il boyu fəal saxlayır.",
          events: "Planları tədbirə çevirir: otaqlar, spikerlər, qeydiyyat və tədbir günü hər şey.",
          mech: "Mexanika istiqamətini aparır: dizayn və simulyasiya təlimləri, sənayeyə səfərlər.",
          pet: "Neft-qaz mövzularını əhatə edir: qazma, hasilat və bu işin arxasındakı şirkətlər.",
          ai: "Süni intellekt, robototexnika və avtomatlaşdırmanı bölmənin proqramına gətirir.",
          chem: "Proses və kimya mühəndisliyi mövzularını və onları tətbiq edən zavodları əhatə edir.",
          pr: "Bölmənin hekayəsini danışır: paylaşımlar, dizayn, foto və video.",
        },
      },
      gain: {
        kicker: "[ Nə qazanırsınız ]", title: "Karyeraya", titleEm: "hazır", titleEnd: "mühəndislik bacarıqları qurun",
        items: [
          { k: "learn", name: "Öyrən", text: "İşində bu alətləri işlədən mühəndislərin apardığı CAD, ANSYS, PLC və texniki seminarlar.", cta: "Tədbirlərə bax", to: "/events", event: "ansys" },
          { k: "connect", name: "Tanış ol", text: "Azərbaycanın enerji və texnologiya sahələrindən mühəndislər, mentorlar və həmyaşıdlarla üz-üzə tanışlıq.", cta: "Tədbirlərə bax", to: "/events", event: "mecareers" },
          { k: "compete", name: "Yarış", text: "Komanda yarışları, GeoStrike, robot qurmaq və vaxtla yarışan məsələ həlli.", cta: "Tədbirlərə bax", to: "/events", event: "wellops" },
          { k: "verify", name: "Yoxla", text: "Hər sertifikatın Damm yoxlama simvollu Credential ID-si var, hər kəs /verify-da yoxlaya bilər.", cta: "Sertifikatı yoxla", to: "/verify" },
        ],
        regs: "qeydiyyat", acc: "qəbul", checked: "Damm GF(32) yoxlama simvolu", verifyHint: "Credential ID yazın",
      },
      reel: { badge: "Bölmə videosu · 2026–2027", title: "", em: "Mühəndisliyi", end: "hərəkətdə görün.", sub: "2026/27 mövsümünün təlimləri, səfərləri və yarışları, bir neçə saniyədə.", cta: "Tədbirlərə bax", credit: "Çəkiliş və montaj" },
      outro: { title: "Gələcək nəsil mühəndisləri yetişdirək,", em: "birlikdə.", contact: "Bizə yazın", verify: "Sertifikatı yoxla" },
    },
    foot: { registry: "Sertifikat reyestri", notice: "Muzeydəki sertifikatlar SPECIMEN nümunə şablonlarıdır, Credential ID olmadan etibarlı deyil. Reyestr e-poçt ünvanlarını göstərmir; ballar yalnız bölmə icazə verdikdə ictimaidir." },
    hero: {
      tag: "EST. [20XX] · BAKU, AZERBAIJAN · ASOIU",
      title: "ADNSU-da mexanika mühəndisliyini irəli aparırıq.",
      lead: "Azərbaycan Dövlət Neft və Sənaye Universitetində Mexanika Mühəndisləri İnstitutunun (IMechE) tələbə bölməsi: mühəndislik tələbələrini auditoriyadan sənayeyə aparan seminarlar, sahə səfərləri və təlimlər.",
      events: "Tədbirlərə bax", verify: "Sertifikatı yoxla", photo: "Bölmənin fotosu · yer tutucu",
    },
    metricsNote: "Rəqəmlər bölmənin 2026 fəaliyyət bazasındandır.",
    about: {
      kicker: "Bölmə haqqında", title: "Sənaye ilə birlikdə yetişən mühəndislər.",
      body: "Biz Böyük Britaniyadakı Mexanika Mühəndisləri İnstitutuna (IMechE, 1847-ci ildə qurulub) bağlı, tələbələrin idarə etdiyi bölməyik. ADNSU tələbələrini işləyən mühəndislərlə tanış edir, tədris planında olmayan praktik bacarıqları öyrədir və hər kəsin onlayn yoxlaya biləcəyi sertifikatlar veririk.",
      more: "Ətraflı",
      pillars: [
        { icon: "wrench", title: "Texniki seminarlar", text: "Proqram, dizayn və laboratoriya bacarıqlarını hər gün işlədən mühəndislərdən öyrənin." },
        { icon: "factory", title: "Sənaye səfərləri", text: "Bakı və ətrafındakı zavod, emal müəssisəsi və emalatxanalar içəridən." },
        { icon: "trophy", title: "Yarışlar və tədqiqat", text: "Komanda dizayn yarışları, tədqiqat layihələri və milli müsabiqələr." },
      ],
    },
    events: {
      kicker: "Tədbirlər və layihələr", title: "Nə edirik.", all: "Hamısı", upcoming: "Qarşıdakı", past: "Keçmiş", seeAll: "Bütün tədbirlər",
      more: "Ətraflı", prev: "Əvvəlki şəkil", next: "Növbəti şəkil", picture: "Şəkil", play: "Videonu aç", prevEvent: "Əvvəlki tədbir", nextEvent: "Növbəti tədbir",
      stat: { apps: "Qeydiyyat", certs: "Sertifikat", rate: "Tamamlama", field: "Sahə", accepted: "Qəbul", rate2: "Qəbul faizi", asoiu: "ADNSU-dan", photos: "Foto", date: "Tarix", format: "Format", reg: "Qeydiyyat", soon: "Tezliklə", where: "Yer", baku: "Bakı", pending: "Gözlənilir" },
      detail: { back: "Bütün tədbirlər", figures: "Rəqəmlər", gallery: "Fotoşəkillər", registry: "Bu proqramın sertifikatını tap", noCert: "Bu proqram sertifikat vermir.", soon: "Tarix, yer və qeydiyyat linki burada görünəcək.", drawn: "Tədbir fotoşəkilləri bura əlavə olunacaq." },
      placeholder: "Yer tutucu", cert: "Sertifikatları reyestrdədir", empty: "Bu siyahıda hələ tədbir yoxdur.", filter: "Tədbirləri göstər",
    },
    registry: {
      kicker: "Rəsmi sertifikat reyestri", title: "Verdiyimiz hər sertifikatı yoxlamaq olar.",
      lead: "Hər sertifikatın Credential ID-si və QR kodu var. ID-ni yazın: kimə, hansı təlimə görə verildiyini və hələ də etibarlı olub-olmadığını görəcəksiniz.",
      open: "Reyestri aç", museum: "Nümunə sertifikatlara bax",
    },
    board: {
      kicker: "İdarə heyəti", title: "Bölməni idarə edənlər.", seeAll: "İdarə heyəti və məzunlar", leads: "Komanda rəhbərləri", alumni: "Məzunlar",
      linkedin: "LinkedIn profili:", photo: "Portret yer tutucusu",
      team: "Komanda", term: "Heyət", field: "Sahə", members: (n) => `${n} üzv`, open: "LinkedIn",
    },
    partners: { kicker: "Sənaye tərəfdaşları və sponsorlar", title: "Sənaye ilə birlikdə.", become: "Tərəfdaş olun", lead: "Tərəfdaşların loqoları burada olacaq." },
    pages: {
      about: {
        title: "Bölmə haqqında",
        history: { h: "Tarix", p: "[Yaranma ili, təsisçilər və ilk tədbirlər: Sədrlə birlikdə yazılacaq.] Bölmə kiçik oxu qrupundan ADNSU-nun ən fəal tələbə təşkilatlarından birinə çevrilib: 2026/27 mövsümündə 435 qeydiyyatla doqquz təlim keçirib." },
        mission: { h: "Missiya", p: "ADNSU-nun mexanika, enerji və sənaye mühəndisliyi tələbələrinə karyeraya başlamaq üçün lazım olan praktik bacarıqları, sənaye əlaqələrini və tanınan sertifikatları vermək." },
        vision: { h: "Vizyon", p: "[Bölmənin beş ildən sonra harada olmaq istədiyi barədə bir cümlə.]" },
        network: { h: "Qlobal şəbəkənin bir hissəsi", p: "IMechE (London, Mexanika Mühəndisləri İnstitutu) 140-dan çox ölkədə 110 000-dən artıq üzvü birləşdirir. Tələbə bölmələri üzvlərə İnstitutun tədbirlərinə, yarışlarına və peşəkar inkişaf yollarına, o cümlədən Chartered Engineer statusuna gedən yola çıxış verir." },
      },
      events: { title: "Tədbirlər və layihələr", lead: "Bölmənin keçirdiyi təlimlər, seminarlar, sahə səfərləri və yarışlar.",
        hero: { kicker: "Tədbirlər və layihələr · 2026", title: "Real mühəndislik,", emphasis: "auditoriyadan kənarda", after: ".",
          lead: "IMechE ASOIU-nun praktik təlimləri, texniki seminarları və sənaye səfərləri. Hər proqramın sonunda yoxlana bilən sertifikat.",
          browse: "Tədbirlərə bax", verify: "Sertifikatı yoxla", region: "Tədbir fotoşəkilləri", prev: "Əvvəlki foto", next: "Növbəti foto",
          show: (i, n, t) => `Foto ${i} / ${n}: ${t}`, place: "Bakı",
          stats: { events: "Tədbir və layihə", reg: "2026-da qeydiyyat", acc: "Qəbul olunan iştirakçı", verified: "Yoxlana bilən sertifikat" } } },
      board: { title: "İdarə heyəti", lead: "2026/27 idarə heyəti, komanda rəhbərləri və bölməni quran məzunlar." },
    },
  },
};
