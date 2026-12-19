// Certificate files go straight from the admin's browser to Vercel Blob; this only signs the upload.
import { handleUpload } from "@vercel/blob/client";
import { del } from "@vercel/blob";
import { body, authed } from "./_lib.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).end();
  try {
    const out = await handleUpload({
      body: body(req), request: req,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        let cp = {}; try { cp = JSON.parse(clientPayload || "{}"); } catch {}
        if (!(await authed(cp.token))) throw new Error("Signed out. Sign in again.");
        if (!/^certs\/[A-Z0-9]{2,12}\/[A-Z0-9-]{6,30}\.(pdf|png|jpg|jpeg)$/i.test(pathname)) throw new Error("Only PDF, PNG or JPG certificate files.");
        return { allowedContentTypes: ["application/pdf", "image/png", "image/jpeg"], maximumSizeInBytes: 25 * 1024 * 1024, addRandomSuffix: true };
      },
      /* the browser names the file type itself: read the first bytes and delete anything that is not a real PDF, PNG or JPEG */
      onUploadCompleted: async ({ blob }) => {
        try {
          const r = await fetch(blob.url, { headers: { Range: "bytes=0-7" } });
          const b = new Uint8Array(await r.arrayBuffer());
          const hex = [...b.slice(0, 4)].map((x) => x.toString(16).padStart(2, "0")).join("");
          const ok = hex === "25504446" /* %PDF */ || hex === "89504e47" /* PNG */ || hex.startsWith("ffd8ff") /* JPEG */;
          if (!ok) await del(blob.url);
        } catch (e) { console.error("upload check", e); }
      },
    });
    return res.status(200).json(out);
  } catch (e) {
    return res.status(400).json({ error: String(e.message || e) });
  }
}
