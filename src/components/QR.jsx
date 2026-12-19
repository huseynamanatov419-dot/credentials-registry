import { useEffect, useState } from "react";
import QRCode from "qrcode";

/* crisp SVG QR code for any text */
export default function QR({ text, className = "", dark = "#141d26", light = "#ffffff00", label = "QR code" }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    let live = true;
    QRCode.toString(text, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark, light } }).then((s) => live && setSvg(s));
    return () => { live = false; };
  }, [text, dark, light]);
  return <div className={`[&>svg]:h-full [&>svg]:w-full ${className}`} dangerouslySetInnerHTML={{ __html: svg }} aria-label={label} role="img" />;
}
