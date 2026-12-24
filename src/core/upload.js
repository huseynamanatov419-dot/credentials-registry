import { upload } from "@vercel/blob/client";

/* straight from the browser into the Blob store; /api/upload only signs it */
export function uploadCert(program, id, file, ext = "pdf") {
  return upload(`certs/${program}/${id}.${ext}`, file, {
    access: "public", handleUploadUrl: "/api/upload", clientPayload: "{}", /* the session cookie signs the request */
    contentType: ext === "pdf" ? "application/pdf" : ext === "png" ? "image/png" : "image/jpeg",
  });
}
