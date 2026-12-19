import { useMemo } from "react";
import QRCode from "qrcode";

/* QR code drawn as one React <path> from the code's module matrix: no HTML strings are injected */
export default function QR({ text, className = "", dark = "#141d26", label = "QR code" }) {
  const { size, d } = useMemo(() => {
    const { modules } = QRCode.create(String(text), { errorCorrectionLevel: "M" });
    let path = "";
    for (let y = 0; y < modules.size; y++)
      for (let x = 0; x < modules.size; x++)
        if (modules.get(y, x)) path += `M${x} ${y}h1v1h-1z`;
    return { size: modules.size, d: path };
  }, [text]);
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className={className} role="img" aria-label={label} shapeRendering="crispEdges">
      <path d={d} fill={dark} />
    </svg>
  );
}
