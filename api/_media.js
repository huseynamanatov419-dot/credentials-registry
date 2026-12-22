// Photos for the event cards, read from a Google Drive folder the PR team keeps up to date. Photos only:
// videos in the folders are never listed, fetched or shown.
// Layout in Drive: one root folder (shared "Anyone with the link"), and inside it one subfolder per event.
// A subfolder matches an event by its address (/events/<name>) or by the event's driveFolder in chapterContent.js.
// Images in a subfolder are offered to that event's card and page, sorted by file name; src/data/eventPhotos.json
// then picks at most ten of them per event.

const API = "https://www.googleapis.com/drive/v3/files";
const FOLDER = "application/vnd.google-apps.folder";
const ID_OK = /^[A-Za-z0-9_-]{10,100}$/;

/* the Drive settings, or null while they are not set (the site then shows its placeholders) */
export function driveConfig(env = process.env) {
  const key = String(env.GOOGLE_DRIVE_API_KEY || "").trim(), root = String(env.GOOGLE_DRIVE_EVENTS_FOLDER_ID || "").trim();
  return key && ID_OK.test(root) ? { key, root } : null;
}

/* Drive's own thumbnail link (googleusercontent.com) needs no Google sign-in, unlike drive.google.com/thumbnail,
   which sends a signed-in browser through accounts.google.com. Its size is the trailing =s<px>. */
const LH = /^https:\/\/[a-z0-9-]+\.googleusercontent\.com\//;
const sized = (link, px) => (/=s\d+(-[a-z0-9-]+)?$/i.test(link) ? link.replace(/=s\d+(-[a-z0-9-]+)?$/i, `=s${px}`) : `${link}=s${px}`);

/* one Drive file as the site uses it: a sharp picture, a small one for grids, the Drive page for opening it */
export function toItem(f) {
  const video = String(f.mimeType || "").startsWith("video/");
  const link = typeof f.thumbnailLink === "string" && LH.test(f.thumbnailLink) ? f.thumbnailLink : null;
  const id = encodeURIComponent(f.id);
  return {
    id: f.id, name: String(f.name || "").slice(0, 200), mimeType: f.mimeType, type: video ? "video" : "image",
    thumbnailUrl: link ? sized(link, 1600) : `https://drive.google.com/thumbnail?id=${id}&sz=w1600`,
    smallUrl: link ? sized(link, 480) : `https://drive.google.com/thumbnail?id=${id}&sz=w480`,
    viewUrl: `https://drive.google.com/file/d/${id}/view`,
  };
}

/* folders in the media root that are not events (board meetings, member portraits, info sessions, careers):
   left out of the answer, so they can never show up as an event on the site */
export const NOT_EVENTS = [/^imeche-new-board/, /^\d{4}-\d{4}-member/, /^info-session/, /^career$/];
export const isEventFolder = (slug) => !NOT_EVENTS.some((re) => re.test(slug));

/* a subfolder name as an event key: "Robotics", " robotics " and "ROBOTICS" all match /events/robotics */
export const slugOf = (name) => String(name || "").trim().toLowerCase().replace(/\s+/g, "-").slice(0, 80);

async function list(cfg, q, fields, fetchImpl) {
  const out = [];
  let page = "";
  for (let i = 0; i < 10; i++) { /* at most 10 pages of 1000: far beyond any real folder */
    const u = new URL(API);
    u.search = new URLSearchParams({
      q, fields: `nextPageToken,files(${fields})`, pageSize: "1000", orderBy: "name", key: cfg.key,
      supportsAllDrives: "true", includeItemsFromAllDrives: "true", ...(page ? { pageToken: page } : {}),
    }).toString();
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 8000);
    let r;
    try { r = await fetchImpl(u, { signal: ctl.signal }); } finally { clearTimeout(t); }
    if (!r.ok) throw new Error(`drive ${r.status}`);
    const j = await r.json();
    out.push(...(j.files || []));
    if (!j.nextPageToken) break;
    page = j.nextPageToken;
  }
  return out;
}

/* { [eventSlug]: [items] } for every subfolder of the root that holds images */
export async function readDrive(cfg, fetchImpl = fetch) {
  const folders = await list(cfg, `'${cfg.root}' in parents and mimeType='${FOLDER}' and trashed=false`, "id,name", fetchImpl);
  const media = {};
  await Promise.all(folders.filter((f) => ID_OK.test(f.id) && isEventFolder(slugOf(f.name))).map(async (f) => {
    const files = await list(cfg, `'${f.id}' in parents and trashed=false and mimeType contains 'image/'`, "id,name,mimeType,thumbnailLink", fetchImpl);
    const items = files.filter((x) => ID_OK.test(x.id) && String(x.mimeType || "").startsWith("image/")).map(toItem);
    if (items.length) media[slugOf(f.name)] = [...(media[slugOf(f.name)] || []), ...items];
  }));
  return media;
}
