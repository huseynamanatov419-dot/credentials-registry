import { upload } from "@vercel/blob/client";
import { admin } from "./api.js";

/* where uploads go (private store or the older public one) comes from the server once per page load */
let cfg = null;
const config = async () => (cfg ??= admin("status").catch(() => ({ filesPrivate: false })));

/* 1) straight from the browser into quarantine (/api/upload only signs it), 2) the server inspects and
   virus-scans it and moves it to certs/. Only the clean copy's URL comes back; a refused file throws. */
export async function uploadCert(program, id, file, ext = "pdf") {
  const { filesPrivate } = await config();
  const q = await upload(`quarantine/certs/${program}/${id}.${ext}`, file, {
    access: filesPrivate ? "private" : "public", handleUploadUrl: "/api/upload", clientPayload: "{}",
    headers: { "x-cv-csrf": "1" },
    contentType: ext === "pdf" ? "application/pdf" : ext === "png" ? "image/png" : "image/jpeg",
  });
  const r = await admin("files.scan", { url: q.url });
  return { url: r.url, sha256: r.sha256 };
}
