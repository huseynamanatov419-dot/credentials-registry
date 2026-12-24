/* The full backup, testable without network: snapshot + every attached file in one ZIP, encrypted with
   AES-256-GCM (key from the passphrase via scrypt). Each file's SHA-256 is checked on the way in and written to
   manifest.json; the snapshot's own checksum is checked too. Any mismatch or missing file fails the backup:
   an incomplete backup is never reported as a success. */
import crypto from "node:crypto";
import JSZip from "jszip";
import { digest, sha256 } from "../src/core/canon.js";

const MAGIC = Buffer.from("CVBAK1\n");

export function encrypt(buf, pass) {
  if (!pass || pass.length < 16) throw new Error("BACKUP_PASSPHRASE must be at least 16 characters.");
  const salt = crypto.randomBytes(16), iv = crypto.randomBytes(12);
  const key = crypto.scryptSync(pass, salt, 32, { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  const c = crypto.createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([c.update(buf), c.final()]);
  return Buffer.concat([MAGIC, salt, iv, c.getAuthTag(), enc]);
}
export function decrypt(file, pass) {
  if (!file.subarray(0, MAGIC.length).equals(MAGIC)) throw new Error("Not a registry backup (.cvbak) file.");
  let o = MAGIC.length;
  const salt = file.subarray(o, o += 16), iv = file.subarray(o, o += 12), tag = file.subarray(o, o += 16), enc = file.subarray(o);
  const key = crypto.scryptSync(pass, salt, 32, { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  const d = crypto.createDecipheriv("aes-256-gcm", key, iv);
  d.setAuthTag(tag);
  try { return Buffer.concat([d.update(enc), d.final()]); } catch { throw new Error("Wrong passphrase, or the backup file is damaged."); }
}

/* fetchFile(link) -> Buffer. Returns { buffer (encrypted), report } */
export async function build({ snapshot, links }, fetchFile, pass) {
  if (!snapshot || snapshot.format !== "credentials-registry-backup") throw new Error("The server did not send a snapshot.");
  if (digest(snapshot) !== snapshot.integrity) throw new Error("The snapshot's checksum does not match what the server sent.");
  const zip = new JSZip();
  const manifest = { format: "credentials-registry-full-backup", version: 1, createdAt: new Date().toISOString(), snapshotIntegrity: snapshot.integrity, files: [] };
  for (const f of snapshot.files) {
    const link = links[f.id];
    if (!link) throw new Error(`No download link for ${f.id}.`);
    const bytes = await fetchFile(link);
    if (!bytes || !bytes.length) throw new Error(`The file of ${f.id} came back empty.`);
    const sum = sha256(bytes);
    if (f.sha256 && f.sha256 !== sum) throw new Error(`The file of ${f.id} does not match its recorded checksum.`);
    const name = `files/${f.id}.${(/\.([a-z]+)$/i.exec(new URL(f.url).pathname) || [])[1] || "pdf"}`;
    zip.file(name, bytes);
    manifest.files.push({ id: f.id, name, url: f.url, sha256: sum, size: bytes.length });
  }
  zip.file("snapshot.json", JSON.stringify(snapshot));
  zip.file("manifest.json", JSON.stringify(manifest, null, 2));
  const plain = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
  const out = encrypt(plain, pass);
  /* read it back before calling it done */
  const again = await verify(out, pass);
  return { buffer: out, report: { files: manifest.files.length, creds: snapshot.creds.length, bytes: out.length, verified: again.ok } };
}

/* decrypt, unzip and check every checksum; returns { ok, snapshot, manifest, files: Map(name -> Buffer) } */
export async function verify(buf, pass) {
  const zip = await JSZip.loadAsync(decrypt(buf, pass));
  const snapshot = JSON.parse(await zip.file("snapshot.json").async("string"));
  const manifest = JSON.parse(await zip.file("manifest.json").async("string"));
  if (digest(snapshot) !== snapshot.integrity || manifest.snapshotIntegrity !== snapshot.integrity) throw new Error("The snapshot inside the backup is damaged.");
  const files = new Map();
  for (const f of manifest.files) {
    const e = zip.file(f.name);
    if (!e) throw new Error(`${f.name} is missing from the backup.`);
    const b = await e.async("nodebuffer");
    if (sha256(b) !== f.sha256) throw new Error(`${f.name} is damaged (checksum mismatch).`);
    files.set(f.name, b);
  }
  if (manifest.files.length !== snapshot.files.length) throw new Error("The backup holds fewer files than the snapshot lists.");
  return { ok: true, snapshot, manifest, files };
}
