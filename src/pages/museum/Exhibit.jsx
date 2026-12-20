import { useTilt } from "../../hooks/useTilt.js";
import { imgUrl } from "../../content/museum.js";

/* one framed certificate on the wall: turns toward the pointer, lifts its shadow, opens on click */
export default function Exhibit({ ex, m, onOpen, eager = false }) {
  const tilt = useTilt(9);
  const excellence = ex.tier === "excellence";
  return (
    <figure className="group min-w-0">
      <button type="button" onClick={() => onOpen(ex.key)} aria-label={`${m.open}: ${ex.course.title} · ${excellence ? m.excellence : m.completion}`}
        className="block w-full rounded-[6px] text-left focus-visible:outline-offset-4">
        <div {...tilt} className="tilt lift relative overflow-hidden rounded-[6px] border border-line bg-white transition-shadow duration-300 group-hover:shadow-2xl">
          <img src={imgUrl(ex.img, true)} srcSet={`${imgUrl(ex.img, true)} 640w, ${imgUrl(ex.img)} 1400w`} sizes="(min-width: 1024px) 380px, (min-width: 640px) 45vw, 92vw"
            alt="" width="640" height="452" loading={eager ? "eager" : "lazy"} decoding="async" className="block aspect-[1.414/1] w-full object-cover" />
          <span className="glare" aria-hidden />
        </div>
      </button>
      <figcaption className="mt-3 flex items-start justify-between gap-3 px-0.5">
        <span className="min-w-0">
          <span className="block text-[15.5px] font-semibold leading-snug tracking-[-0.01em]">{ex.course.title}</span>
          <span className="mt-0.5 block text-[13.5px] text-muted">{m.fields[ex.course.field]}{ex.course.period ? ` · ${ex.course.period}` : ""}</span>
        </span>
        <span className={`mt-0.5 shrink-0 rounded-full border px-2.5 py-0.5 text-[12.5px] font-semibold ${excellence ? "border-accent/35 bg-accent-tint text-accent-ink" : "border-line-strong bg-sunk text-ink"}`}>
          {excellence ? m.excellence : m.completion}
        </span>
      </figcaption>
    </figure>
  );
}
