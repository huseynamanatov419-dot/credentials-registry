import { Kicker, Reveal } from "../../ui.jsx";

export default function SectionHead({ k, title, lead }) {
  return (
    <Reveal className="max-w-[640px]">
      <Kicker>{k}</Kicker>
      <h2 className="display mt-3 text-[clamp(28px,3.2vw,40px)] leading-[1.1]">{title}</h2>
      {lead && <p className="mt-3 text-[16.5px] text-muted">{lead}</p>}
    </Reveal>
  );
}
