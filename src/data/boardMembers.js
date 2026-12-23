/* The 2026/27 board, team by team, from the chapter's "Welcome to the 2026-2027 Board" posts.
   photo: /members/<id>.jpg (cut from those posts and sharpened). linkedin: only where a public profile clearly
   matches the person (name, ASOIU / IMechE ASOIU); everyone else is left empty rather than guessed.
   bio: two short lines. Where a public profile said something, the line uses it; otherwise it says what the
   role does. Members can send their own lines and links to replace these. */

export const TEAMS = [
  { id: "lead", en: "Lead team", az: "Rəhbər heyət", short: { en: "Lead", az: "Rəhbərlik" } },
  { id: "hr", en: "HR team", az: "HR komandası", short: { en: "HR", az: "HR" } },
  { id: "events", en: "Events team", az: "Tədbirlər komandası", short: { en: "Events", az: "Tədbirlər" } },
  { id: "mech", en: "Mechanical team", az: "Mexanika komandası", short: { en: "Mechanical", az: "Mexanika" } },
  { id: "pet", en: "Petroleum team", az: "Neft komandası", short: { en: "Petroleum", az: "Neft" } },
  { id: "ai", en: "AI & Mechatronics team", az: "Süni intellekt və mexatronika komandası", short: { en: "AI & Mechatronics", az: "Sİ və mexatronika" } },
  { id: "chem", en: "Chemical team", az: "Kimya komandası", short: { en: "Chemical", az: "Kimya" } },
  { id: "pr", en: "Public relations team", az: "İctimaiyyətlə əlaqələr komandası", short: { en: "PR", az: "PR" } },
];

const R = {
  chair: { en: "Chair", az: "Sədr" }, vice: { en: "Vice-Chair", az: "Sədr müavini" },
  ym: { en: "YM Chair", az: "Gənc üzvlər sədri" }, advisor: { en: "Senior Advisor", az: "Baş məsləhətçi" },
  hr: { en: "HR Officer", az: "HR mütəxəssisi" }, eventsLead: { en: "Events Team Leader", az: "Tədbirlər komandasının rəhbəri" },
  lead: { en: "Team Leader", az: "Komanda rəhbəri" }, coord: { en: "Team Coordinator", az: "Komanda koordinatoru" },
  res: { en: "Team Researcher", az: "Komanda tədqiqatçısı" }, smm: { en: "SMM", az: "SMM" },
  designer: { en: "Designer", az: "Dizayner" }, photo: { en: "Photographer", az: "Fotoqraf" }, video: { en: "Videographer", az: "Videoqraf" },
};

/* what each role does, for members whose own words we do not have yet; {t} is the team's name */
const DOES = {
  lead: { en: "Leads the {t} team. Plans its sessions and site visits and keeps its projects moving.", az: "{t} komandasına rəhbərlik edir. Seminar və səfərləri planlayır, layihələri irəli aparır." },
  coord: { en: "Coordinates the {t} team. Speakers, rooms and participants, so every session runs on time.", az: "{t} komandasını koordinasiya edir: spikerlər, otaqlar və iştirakçılar vaxtında hazır olur." },
  res: { en: "Researches for the {t} team. Topics, speakers and the material behind each programme.", az: "{t} komandası üçün araşdırır: mövzular, spikerlər və hər proqramın materialı." },
  hr: { en: "Looks after the people side. Recruitment, onboarding and keeping members involved.", az: "İnsan resursları ilə məşğul olur: üzv qəbulu, adaptasiya və üzvlərin fəallığı." },
  smm: { en: "Runs the chapter's social media. Posts, stories and every announcement.", az: "Bölmənin sosial şəbəkələrini idarə edir: paylaşımlar, story-lər və elanlar." },
  designer: { en: "Designs the chapter's look. Posters, posts and certificates.", az: "Bölmənin vizual dilini yaradır: afişalar, paylaşımlar və sertifikatlar." },
  photo: { en: "Photographs the chapter's trainings and events.", az: "Bölmənin təlim və tədbirlərini fotoya çəkir." },
  video: { en: "Films and edits the chapter's event videos.", az: "Bölmənin tədbir videolarını çəkir və montaj edir." },
};

const m = (id, name, team, role, extra = {}) => ({ id, name, team, role: R[role], does: DOES[role], photo: `/members/${id}.jpg`, linkedin: "", ...extra });

export const MEMBERS = [
  m("madina-jafarova", "Madina Jafarova", "lead", "chair", {
    linkedin: "https://az.linkedin.com/in/madina-jafarova-b35364350", field: { en: "Mechanical", az: "Mexanika" },
    bio: { en: "Mechanical engineering student drawn to oil and gas and subsea operations. Chairs the chapter's board.", az: "Neft-qaz və sualtı əməliyyatlarla maraqlanan mexanika mühəndisliyi tələbəsi. Bölmənin idarə heyətinin sədridir." },
  }),
  m("aytaj-taghizade", "Aytaj Taghizade", "lead", "vice", {
    bio: { en: "Works alongside the Chair on the chapter's plans, partners and programmes.", az: "Sədrlə birlikdə bölmənin planları, tərəfdaşları və proqramları üzərində işləyir." },
  }),
  m("mehdi-mehdizade", "Mehdi Mehdizade", "lead", "ym", {
    linkedin: "https://az.linkedin.com/in/mehdi5aa", field: { en: "AMIMechE", az: "AMIMechE" },
    bio: { en: "Piping material engineer and an associate member of IMechE. Leads the chapter's young members.", az: "Boru kəməri materialları mühəndisi, IMechE-nin assosiativ üzvü. Bölmənin gənc üzvlərinə rəhbərlik edir." },
  }),
  m("rafig-babazade", "Rafig Babazade", "lead", "advisor", {
    bio: { en: "Advises the board on plans, partners and keeping the chapter steady from one season to the next.", az: "İdarə heyətinə planlar, tərəfdaşlar və bölmənin mövsümdən mövsümə davamlılığı barədə məsləhət verir." },
  }),
  m("aydan-guliyeva", "Aydan Guliyeva", "hr", "hr"),
  m("ayshan-nahmatova", "Ayshan Nahmatova", "hr", "hr"),
  m("aydan-osmanli", "Aydan Osmanli", "hr", "hr"),
  m("rail-abdullazade", "Rail Abdullazade", "events", "eventsLead", {
    bio: { en: "Runs every chapter event on the ground, from booking the room to the last certificate.", az: "Bölmənin hər tədbirini yerində idarə edir: otağın sifarişindən son sertifikata qədər." },
  }),
  m("tunar-mammadov", "Tunar Mammadov", "mech", "lead"),
  m("elshad-aliyev", "Elshad Aliyev", "mech", "coord"),
  m("aziza-hajiyeva", "Aziza Hajiyeva", "mech", "res"),
  m("nargiz-alakbarova", "Nargiz Alakbarova", "mech", "res"),
  m("sevinj-hasanova", "Sevinj Hasanova", "pet", "lead"),
  m("lamiya-abbasli", "Lamiya Abbasli", "pet", "coord"),
  m("farid-nuruzade", "Farid Nuruzade", "pet", "coord", {
    linkedin: "https://az.linkedin.com/in/faridnuruzada", field: { en: "SOCAR OGSRDI", az: "SOCAR NQETLİ" },
    bio: { en: "Coordinates the Petroleum team's sessions. Started an internship at SOCAR's oil and gas research institute.", az: "Neft komandasının seminarlarını koordinasiya edir. SOCAR-ın neft-qaz elmi-tədqiqat institutunda təcrübəyə başlayıb." },
  }),
  m("kanan-mammadov", "Kanan Mammadov", "pet", "res"),
  m("emil-rasulov", "Emil Rasulov", "pet", "res"),
  m("nazrin-abushova", "Nazrin Abushova", "pet", "res"),
  m("ismayil-hajiyev", "Ismayil Hajiyev", "ai", "lead"),
  m("amin-mikayilov", "Amin Mikayilov", "ai", "coord"),
  m("huseyn-amanatov", "Huseyn Amanatov", "ai", "coord", {
    field: { en: "Electrical", az: "Elektrik" },
    bio: { en: "Electrical and electronics engineering student. Leads the chapter's AI Agents workshop and builds this site.", az: "Elektrik və elektronika mühəndisliyi tələbəsi. Bölmənin AI Agents seminarına rəhbərlik edir və bu saytı qurur." },
  }),
  m("salman-hajiyev", "Salman Hajiyev", "ai", "res"),
  m("huseynali-hanifazade", "Huseynali Hanifazade", "ai", "res"),
  m("nazpari-husenli", "Nazpari Husenli", "chem", "lead"),
  m("gunel-salimova", "Gunel Salimova", "chem", "coord"),
  m("miraslan-babazade", "Miraslan Babazade", "chem", "coord", {
    linkedin: "https://az.linkedin.com/in/miraslan-babazada-735313368", field: { en: "Chemical", az: "Kimya" },
    bio: { en: "Chemical engineering student at ASOIU. Volunteered on the venue operations team at the Baku Grand Prix.", az: "ADNSU-da kimya mühəndisliyi tələbəsi. Bakı Qran-prisində məkan əməliyyatları komandasında könüllü olub." },
  }),
  m("khojanazar-muhammad-amin", "Khojanazar Muhammad Amin", "chem", "res"),
  m("nihal-shirinova", "Nihal Shirinova", "chem", "res"),
  m("nazrin-dadasheva", "Nazrin Dadasheva", "pr", "lead"),
  m("aysu-suleymanova", "Aysu Suleymanova", "pr", "smm"),
  m("shabnam-jabbarli", "Shabnam Jabbarli", "pr", "smm"),
  m("elman-mammadli", "Elman Mammadli", "pr", "designer"),
  m("nilufar-abdullayeva", "Nilufar Abdullayeva", "pr", "designer"),
  m("gulay-aliyeva", "Gulay Aliyeva", "pr", "photo"),
  m("aytaj-rahimova", "Aytaj Rahimova", "pr", "video"),
];
