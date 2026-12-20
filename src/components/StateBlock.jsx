import { AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "../ui.jsx";

export const Spinner = ({ label = "Loading" }) => (
  <div className="grid min-h-[30vh] place-items-center" role="status" aria-live="polite">
    <Loader2 className="spin text-muted" aria-hidden /><span className="sr-only">{label}</span>
  </div>
);

export function ErrorBlock({ text, retry, retryLabel }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-4 rounded-[10px] border border-bad/25 bg-bad-tint/50 px-5 py-4 text-[14.5px]">
      <AlertTriangle size={18} className="shrink-0 text-bad" aria-hidden />
      <span className="flex-1">{text}</span>
      {retry && <Button size="sm" variant="ghost" onClick={retry}>{retryLabel}</Button>}
    </div>
  );
}
