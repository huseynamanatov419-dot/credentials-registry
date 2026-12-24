// Certificate files go straight from the admin's browser to Vercel Blob; this only signs the upload.
// Every upload lands in quarantine/ (private store when connected; Blob deletes it after 1 day). It is attached
// to nothing until the admin panel asks files.scan, which inspects it, runs the virus scan and only then copies
// it to certs/. Size, type and path are fixed here; the browser's own claims about the file are not trusted.
import { handleUpload } from "@vercel/blob/client";
import { authed, gate, readBody, cookieToken, csrfOk, limited, ipOf } from "./_lib.js";
import { privateStore, MAX_FILE } from "./_files.js";

const SAFE = new Set(["Signed out. Sign in again.", "Only PDF, PNG or JPG certificate files.", "Too many uploads. Wait a minute."]);

export default async function handler(req, res) {
  if (gate(req, res)) return;
  const b = readBody(req);
  if (!b) return res.status(400).json({ error: "The request could not be read." });
  /* the browser asks for an upload token (needs the session cookie and the CSRF header); Vercel later reports
     the finished upload, signed with the store's token, which handleUpload checks */
  if (b.type === "blob.generate-client-token" && !csrfOk(req)) return res.status(403).json({ error: "Missing request header. Reload the page." });
  try {
    const priv = privateStore();
    const out = await handleUpload({
      body: b, request: req, token: priv ? process.env.BLOB_PRIVATE_READ_WRITE_TOKEN : process.env.BLOB_READ_WRITE_TOKEN,
      onBeforeGenerateToken: async (pathname) => {
        if (!(await authed(cookieToken(req)))) throw new Error("Signed out. Sign in again.");
        if (await limited("upload", ipOf(req), 120, 60, { strict: true })) throw new Error("Too many uploads. Wait a minute.");
        if (!/^quarantine\/certs\/[A-Z0-9]{2,12}\/[A-Z0-9-]{6,30}\.(pdf|png|jpg|jpeg)$/i.test(pathname)) throw new Error("Only PDF, PNG or JPG certificate files.");
        return { allowedContentTypes: ["application/pdf", "image/png", "image/jpeg"], maximumSizeInBytes: MAX_FILE, addRandomSuffix: true, ttlDays: 1 };
      },
      onUploadCompleted: async () => { /* nothing to do: files.scan decides what happens to the file */ },
    });
    return res.status(200).json(out);
  } catch (e) {
    /* only our own messages go back; anything else is logged and answered plainly */
    const msg = String((e && e.message) || "");
    if (!SAFE.has(msg)) console.error("upload", e?.message || e);
    return res.status(400).json({ error: SAFE.has(msg) ? msg : "The upload could not be prepared." });
  }
}
