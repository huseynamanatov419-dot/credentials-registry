import { Kicker, Reveal } from "../../ui.jsx";

export default function SectionHead({ k, title, lead }) {
  return (
    <Reveal className="max-w-[640px]">
      <Kicker>{k}</Kicker>
      <h2 className="display mt-4 text-[clamp(30px,3.8vw,50px)] leading-[1.04]">{title}</h2>
      {lead && <p className="mt-4 text-[16.5px] leading-relaxed text-muted">{lead}</p>}
    </Reveal>
  );
}
