import { useEffect } from "react";
import { useApp, go } from "../store.jsx";
import { TopNav, Footer, Button } from "../ui.jsx";
import VerifyForm from "../components/VerifyForm.jsx";

export default function Lost() {
  const { t } = useApp();
  useEffect(() => { document.title = t.lost; }, [t.lost]);
  return (
    <div className="grain">
      <TopNav sections={false} />
      <main id="main" className="mx-auto max-w-[640px] px-5 py-24 text-center sm:px-8">
        <div className="display text-[96px] leading-none text-faint" aria-hidden>404</div>
        <h1 className="display mt-4 text-[clamp(30px,4vw,44px)] leading-tight">{t.lost}</h1>
        <p className="mt-3 text-[15.5px] text-muted">{t.lostLine}</p>
        <div className="mt-10 text-left"><VerifyForm big={false} /></div>
        <Button variant="ghost" className="mt-8" onClick={() => go("/")}>{t.home}</Button>
      </main>
      <Footer />
    </div>
  );
}
