/* Empty photo slots for the event cards until the chapter's photographs arrive: a plain carbon frame with a
   camera mark and the slot number. To fill them, give an event  photos: ["/events/<id>/1.webp", …]  in
   chapterContent.js (any number of photos); the card and the event page take them in place of these. */

const SLOTS = 3;

function slot(i) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1536 1024" width="1536" height="1024">`
    + `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#262625"/><stop offset="1" stop-color="#141413"/></linearGradient></defs>`
    + `<rect width="1536" height="1024" fill="url(#g)"/>`
    + `<g transform="translate(768 470)" fill="none" stroke="rgba(244,244,242,.35)" stroke-width="5" stroke-linejoin="round">`
    + `<path d="M-70 -34 h28 l14 -22 h56 l14 22 h28 a12 12 0 0 1 12 12 v84 a12 12 0 0 1 -12 12 h-140 a12 12 0 0 1 -12 -12 v-84 a12 12 0 0 1 12 -12z"/>`
    + `<circle cx="0" cy="18" r="30"/></g>`
    + `<text x="768" y="600" text-anchor="middle" font-family="monospace" font-size="30" letter-spacing="6" fill="rgba(244,244,242,.35)">${i + 1} / ${SLOTS}</text></svg>`;
}

const URLS = Array.from({ length: SLOTS }, (_, i) => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(slot(i)));
export const eventScenes = () => URLS;
