// Photos and videos for the event cards, read from a Google Drive folder the PR team keeps up to date.
// Layout in Drive: one root folder (shared "Anyone with the link: Viewer"), and inside it one subfolder per
// event, named exactly like the event's address on the site (/events/<name>), e.g. "wellops", "robotics".
// Images and videos in a subfolder are shown on that event's card and page, sorted by file name.

const API = "https://www.googleapis.com/drive/v3/files";
const FOLDER = "application/vnd.google-apps.folder";
const ID_OK = /^[A-Za-z0-9_-]{10,100}$/;

/* the Drive settings, or null while they are not set (the site then shows its placeholders) */
export function driveConfig(env = process.env) {
  const key = String(env.GOOGLE_DRIVE_API_KEY || "").trim(), root = String(env.GOOGLE_DRIVE_EVENTS_FOLDER_ID || "").trim();
  return key && ID_OK.test(root) ? { key, root } : null;
}

/* one Drive file as the site uses it: a sharp thumbnail for the card, the Drive page for opening it */
export function toItem(f) {
  const video = String(f.mimeType || "").startsWith("video/");
  return {
    id: f.id, name: String(f.name || "").slice(0, 200), mimeType: f.mimeType, type: video ? "video" : "image",
    thumbnailUrl: `https://drive.google.com/thumbnail?id=${encodeURIComponent(f.id)}&sz=w1600`,
    viewUrl: `https://drive.google.com/file/d/${encodeURIComponent(f.id)}/view`,
  };
}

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

/* { [eventSlug]: [items] } for every subfolder of the root that holds images or videos */
export async function readDrive(cfg, fetchImpl = fetch) {
  const folders = await list(cfg, `'${cfg.root}' in parents and mimeType='${FOLDER}' and trashed=false`, "id,name", fetchImpl);
  const media = {};
  await Promise.all(folders.filter((f) => ID_OK.test(f.id)).map(async (f) => {
    const files = await list(cfg, `'${f.id}' in parents and trashed=false and (mimeType contains 'image/' or mimeType contains 'video/')`, "id,name,mimeType", fetchImpl);
    const items = files.filter((x) => ID_OK.test(x.id)).map(toItem);
    if (items.length) media[slugOf(f.name)] = [...(media[slugOf(f.name)] || []), ...items];
  }));
  return media;
}
