import { useApp } from "../../store.jsx";
import VerifyForm from "../../components/VerifyForm.jsx";

export default function Again({ reg }) {
  const { t } = useApp();
  return (
    <section className="relative overflow-hidden">
      <div className="glow-gold pointer-events-none absolute inset-0" />
      <div className="relative mx-auto max-w-[820px] px-5 py-20 text-center sm:px-8 lg:py-24">
        <h2 className="display text-[clamp(30px,4vw,52px)] leading-[1.05]">{t.againTitle}</h2>
        <div className="mx-auto mt-8 max-w-[620px] text-left"><VerifyForm big={false} fieldId="cid2" samples={reg?.samples || []} /></div>
      </div>
    </section>
  );
}
