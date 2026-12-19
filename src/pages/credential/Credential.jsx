import { useEffect } from "react";
import { ArrowLeft, SearchX } from "lucide-react";
import { useApp, go } from "../../store.jsx";
import { useVerification } from "../../hooks/useVerification.js";
import { normalize } from "../../core/id.js";
import { BRAND } from "../../core/brand.js";
import { TopNav, Footer } from "../../ui.jsx";
import { ErrorBlock } from "../../components/StateBlock.jsx";
import VerifyForm from "../../components/VerifyForm.jsx";
import Found from "./Found.jsx";

export default function Credential({ id: raw }) {
  const { t } = useApp();
  const id = normalize(raw);
  const v = useVerification(id);
  useEffect(() => { if (id !== raw) history.replaceState(null, "", `/c/${id}`); }, [id, raw]);
  useEffect(() => {
    const c = v.data?.credential;
    document.title = c ? `${c.name} · ${c.id}` : `${id} · ${BRAND.short || BRAND.unit}`;
  }, [v.data, id]);

  return (
    <div className="grain">
      <TopNav sections={false} />
      <main id="main" className="mx-auto max-w-[1240px] px-5 pb-24 pt-8 sm:px-8 lg:pt-12">
        <button onClick={() => go("/")} className="no-print link-u inline-flex min-h-11 items-center gap-2 text-[14px] text-muted hover:text-ink"><ArrowLeft size={15} aria-hidden />{t.back}</button>
        {v.phase === "loading" && (
          <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center" role="status" aria-live="polite">
            <span className="spin h-8 w-8 rounded-full border-2 border-line border-t-seal" aria-hidden />
            <div className="text-[14px] text-muted">{t.loading}</div>
            <div className="font-mono text-[15px] tracking-[0.06em]">{id}</div>
          </div>
        )}
        {v.phase === "found" && <Found res={v.data} />}
        {v.phase === "missing" && <Missing id={id} error={v.data.error} t={t} />}
        {v.phase === "error" && (
          <div className="mx-auto mt-16 max-w-[640px]">
            <ErrorBlock text={v.data.status === 429 ? t.errBusy : v.data.status === 0 ? t.errNetwork : t.errServer} retry={v.retry} retryLabel={t.retry} />
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

function Missing({ id, error, t }) {
  const msg = error === "typo" ? t.errTypo : error === "format" ? t.errFormat : t.errNotFound;
  return (
    <div className="mx-auto max-w-[640px] py-16 text-center">
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-bad-tint text-bad"><SearchX size={28} aria-hidden /></div>
      <h1 className="display mt-6 text-[clamp(30px,4vw,46px)] leading-tight">{t.notFoundTitle}</h1>
      <div className="mt-3 break-all font-mono text-[15px] tracking-[0.06em] text-muted">{id}</div>
      <p className="mx-auto mt-4 max-w-[480px] text-[15.5px] text-muted">{msg}</p>
      <div className="mt-10 text-left"><VerifyForm big={false} initial={id} autoFocus /></div>
    </div>
  );
}
