import { upload } from "@vercel/blob/client";
import { tokenStore } from "./api.js";

/* straight from the browser into the Blob store; /api/upload only signs it */
export function uploadCert(program, id, file, ext = "pdf") {
  return upload(`certs/${program}/${id}.${ext}`, file, {
    access: "public", handleUploadUrl: "/api/upload", clientPayload: JSON.stringify({ token: tokenStore.get() }),
    contentType: ext === "pdf" ? "application/pdf" : ext === "png" ? "image/png" : "image/jpeg",
  });
}
