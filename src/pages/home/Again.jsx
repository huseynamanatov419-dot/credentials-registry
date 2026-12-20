import { useApp } from "../../store.jsx";
import VerifyForm from "../../components/VerifyForm.jsx";

export default function Again({ reg }) {
  const { t } = useApp();
  return (
    <section className="border-b border-line">
      <div className="mx-auto max-w-[760px] px-5 py-16 sm:px-8 lg:py-24">
        <h2 className="display text-center text-[clamp(26px,3vw,36px)] leading-[1.15]">{t.againTitle}</h2>
        <div className="mx-auto mt-8 max-w-[620px]"><VerifyForm big={false} fieldId="cid2" samples={reg?.samples || []} /></div>
      </div>
    </section>
  );
}
