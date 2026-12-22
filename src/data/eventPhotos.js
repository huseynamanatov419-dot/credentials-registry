/* How each event's Drive photos are shown, from a review of every picture (Dec 2026).
   eventPhotos.json holds, per event:
     group: [id, file name]  the group photo, always shown last
     rot:   [id, ...]        photos whose Drive preview comes out sideways: shown turned 90° clockwise
     drop:  [[id, file name, reason], ...]  near-duplicates (the sharpest of each burst is kept), blurred shots,
                              and extra takes of the same group photo; hidden on the site, untouched in Drive.
   To show a hidden photo again, delete its line from "drop"; to pick another group photo, change "group". */
import PLAN from "./eventPhotos.json";

export const PHOTO_PLAN = Object.fromEntries(Object.entries(PLAN).map(([ev, p]) => [ev, {
  group: p.group ? p.group[0] : null,
  rot: p.rot || [],
  hide: (p.drop || []).map((d) => d[0]),
}]));
