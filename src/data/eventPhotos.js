/* Which Drive photos each event shows, from a review of every picture (Dec 2026).
   eventPhotos.json holds, per event:
     pick:  [[id, file name], ...]  the curated set, in the order shown: one best shot per scene or angle
                                    (speaker, room from the back, room from the front, certificates, hands-on),
                                    at most ten, the group photo last
     group: [id, file name]         the group photo (also the last entry of pick)
     hero:  id                      the photo the /events hero shows: a wide shot of the speaker explaining a slide
                                    at the board, students in front (any photo in the event's Drive folder)
     heroPos: "50% 22%"            optional: where the wide hero frames that photo (default 50% 42%)
     drop:  [[id, file name, reason], ...]  the record of near-duplicates and blurred shots found in the review
   Photos are never deleted from Drive; anything not in "pick" is only left off the site.
   An event without a "pick" list (a new folder) shows its first ten photos until it is reviewed. */
import PLAN from "./eventPhotos.json" with { type: "json" };

export const MAX_PHOTOS = 10;

export const PHOTO_PLAN = Object.fromEntries(Object.entries(PLAN).map(([ev, p]) => [ev, {
  pick: p.pick ? p.pick.map((x) => x[0]) : null,
  group: p.group ? p.group[0] : null,
  hero: p.hero || null,
  heroPos: p.heroPos || null,
  hide: (p.drop || []).map((d) => d[0]),
}]));

/* the photos an event shows: images only, the curated order when there is one, never more than ten */
export function eventPhotos(items, plan = {}) {
  const images = (items || []).filter((m) => m && m.type === "image");
  if (plan.pick) {
    const byId = new Map(images.map((m) => [m.id, m]));
    return plan.pick.map((id) => byId.get(id)).filter(Boolean).slice(0, MAX_PHOTOS);
  }
  const hidden = new Set(plan.hide || []);
  const list = images.filter((m) => !hidden.has(m.id));
  const gi = plan.group ? list.findIndex((m) => m.id === plan.group) : -1;
  const group = gi >= 0 ? list.splice(gi, 1)[0] : null;
  return group ? [...list.slice(0, MAX_PHOTOS - 1), group] : list.slice(0, MAX_PHOTOS);
}
