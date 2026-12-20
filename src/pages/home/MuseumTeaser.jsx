import { ArrowRight } from "lucide-react";
import { useApp, go } from "../../store.jsx";
import { EXHIBITS } from "../../content/museum.js";
import { Reveal } from "../../ui.jsx";
import Exhibit from "../museum/Exhibit.jsx";
import SectionHead from "./SectionHead.jsx";

const PICKS = ["agentic-ai-excellence", "geostrike-excellence", "robotics-completion"];

export default function MuseumTeaser() {
  const { t } = useApp();
  const m = t.museum;
  const picks = PICKS.map((k) => EXHIBITS.find((e) => e.key === k)).filter(Boolean);
  return (
    <section id="museum" className="grid-dots scroll-mt-16 border-b border-line">
      <div className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 lg:py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHead k={m.kicker} title={m.teaserTitle} lead={m.teaserLead} />
          <a href="/museum" onClick={(e) => { e.preventDefault(); go("/museum"); }}
            className="inline-flex h-11 items-center gap-2 rounded-md bg-seal px-5 text-[15px] font-medium text-white transition-colors hover:bg-seal-2">{m.teaserCta}<ArrowRight size={16} aria-hidden /></a>
        </div>
        <div className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {picks.map((ex, n) => (
            <Reveal key={ex.key} delay={n * 70}>
              <Exhibit ex={ex} m={m} onOpen={(k) => go(`/museum#${k}`)} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
