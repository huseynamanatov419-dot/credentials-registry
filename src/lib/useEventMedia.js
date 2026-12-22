/* Event photos and videos from the PR team's Google Drive folder, through /api/media. Asked once per visit
   and shared by every card; until it answers, or if Drive is not set up, the map is empty and the cards
   show their placeholders. */
import { useEffect, useState } from "react";

let asked = null;
const load = () => (asked ??= fetch("/api/media")
  .then((r) => (r.ok ? r.json() : { media: {} }))
  .then((j) => (j && typeof j.media === "object" && j.media) || {})
  .catch(() => ({})));

export function useEventMedia() {
  const [media, setMedia] = useState({});
  useEffect(() => {
    let alive = true;
    load().then((m) => { if (alive) setMedia(m); });
    return () => { alive = false; };
  }, []);
  return media;
}

/* the items for one event: its folder is named like its address (/events/<id>), or like its driveFolder */
export function mediaFor(media, e) {
  const want = String(e.driveFolder || e.id).trim().toLowerCase().replace(/\s+/g, "-").replace(/(\.\.\.|…)$/, "");
  if (media[want]) return media[want];
  /* a shortened name ("robotics-&", "ansys-software") still finds its folder, if only one folder starts with it */
  const hits = Object.keys(media).filter((k) => k.startsWith(want));
  return hits.length === 1 ? media[hits[0]] : [];
}
