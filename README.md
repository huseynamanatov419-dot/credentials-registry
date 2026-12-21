# Credentials — certificate verification

Every certificate gets a Credential ID such as `WELLOPS-0X96-QHAW`. Anyone can type it on the site (or scan the QR code)
and see the holder, the quiz result, the certificate type, the program and the original certificate PDF.

- 90% and above on the final quiz → **Certificate of Excellence**; below 90% → **Certificate of Completion**.
- The last character of every ID is a check character (Damm algorithm over GF(32)): every single mistyped character and
  every swap of two neighbouring characters is caught before any lookup. `npm test` proves it on 3,600 IDs.
  IDs issued before December 2026 used an older check; they still verify if they are in the registry.
- Revoked certificates stay in the registry and show the reason in red.

## Admin (`/admin`)
1. First visit: enter the setup secret (`ADMIN_SETUP_SECRET`) and choose the admin password (stored only as a scrypt hash).
   Without that variable nobody can claim an empty registry.
2. **Programs** → add the course (short code starts every ID).
3. **Credentials → Add people** → paste name, e-mail, score from Google Sheets / Excel → IDs are created.
4. **Canva CSV** → Canva → Bulk create (fields: Name, CredentialID, CertificateType, Score, IssueDate, VerifyURL).
   **QR codes (ZIP)** gives one PNG per ID for the certificate.
5. Download the bulk design as one PDF → **Attach Canva PDF**: each page is read, the ID printed on it is found,
   and the page is saved as that person's certificate.

## Deploy (Vercel)
Vite site + serverless functions in `api/`.

**1. Connect two stores** (Vercel → the project → **Storage** → Connect):

| Store | Used for | Variables Vercel adds |
|---|---|---|
| Upstash Redis | programs, credentials, view counts, admin password hash, rate limits (keys start with `cv:`) | `KV_REST_API_URL`, `KV_REST_API_TOKEN` (or `REGISTRY_KV_REST_API_URL` / `REGISTRY_KV_REST_API_TOKEN` with a `REGISTRY` prefix) |
| Vercel Blob | the original certificate PDFs / images (under `certs/`) | `BLOB_READ_WRITE_TOKEN` |

Without Redis the site runs on the three sample records; without Blob everything works except attaching files.

**2. Environment variables** (Settings → Environment Variables, Production):

| Variable | Needed | What it is |
|---|---|---|
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | yes | added by connecting Upstash Redis |
| `BLOB_READ_WRITE_TOKEN` | for PDFs | added by connecting Vercel Blob |
| `ADMIN_SETUP_SECRET` | once | a long random string; `/admin` asks for it before the first password can be set. Remove it after setup if you like. |
| `VITE_SITE_URL` | yes | the public address, e.g. `https://credentials-registry.vercel.app`; QR codes, LinkedIn and Canva links are built from it |
| `SITE_URL` | yes | the same address, for the API (share cards and link previews) |

**3. Redeploy.** Environment variables reach the site only on the next build (`VITE_` values are written into the
JavaScript at build time): Deployments → the latest one → ⋯ → **Redeploy**.

Limits and caching: `/api/verify`, `/api/og` and the `/c/:id` link-preview page allow 40 requests a minute per address
(counted in Redis); share-card images are cached by the CDN for a day.

Privacy: per certificate the admin chooses whether the grade is public ("Show the grade on the public page", off by default)
and whether the original PDF can be opened ("Show the original PDF", on by default); a revocation reason is public only
when ticked while revoking.

Checks: `npm run lint` (ESLint), `npm test` (Node 20+; check characters and calendar dates) and `npm run build`.
GitHub Actions runs all three on every push and pull request (`.github/workflows/ci.yml`).

## Audit log
Every change made in `/admin` (certificate created, bulk import, edit, revoke, restore, delete, training saved or
deleted, files attached, password changed, backup downloaded) is written to `cv:audit` in Redis with the time,
the action and its target; the last 200 are kept. The **Audit log** tab shows them, newest first. Nothing in the
panel can edit or clear it.

## Backup & restore plan
- **What a backup holds:** *Credentials → Full JSON backup* downloads one `.json` with every training, every
  credential (with e-mails and grades), view counts, hidden trainings, feedback messages and the audit log.
  It does not hold the admin password or the certificate PDFs: those stay in Vercel Blob and the backup keeps
  their links.
- **When:** after every bulk import or batch of changes, and at least once a month. Keep the last three copies
  somewhere private (a personal Google Drive folder, not a shared channel): the file contains e-mail addresses.
- **Restore:** `vercel env pull .env.local`, then
  `node --env-file=.env.local scripts/restore.mjs credentials-backup-YYYY-MM-DD.json` for a dry run that only
  reports what would change, and the same with `--write` to add what is missing. `--write --overwrite` makes the
  backup win for every record it holds, and makes the hidden-training set and the audit log exactly the backup's.
  The restore covers trainings, credentials, view counts, feedback, hidden trainings and the audit log.
  Credentials the backup doesn't hold are never deleted by a restore. `npm test` checks the restore logic.
- **Replaced PDFs** are deleted only after the registry points to the new file. If that delete fails, the old URL
  is kept in `cv:orphan_blobs` (in the backup as `orphanBlobs`, restored by the script); *Clean up orphan blobs*
  in the admin panel tries them again.
- **Bulk PDF uploads** carry a batch id: before changing anything the server saves each credential's previous file
  under `cv:batch:<id>` for 15 minutes, so a failed or interrupted upload is rolled back from the server's own
  snapshot (`files.rollbackBatch`). Limits per upload: 100 MB and 300 pages.
- **Share cards** carry a version (`v`, updated on create, edit, revoke and restore) in their URL, so a change
  shows a fresh card instead of the cached one.
- **Blob:** if the Blob store itself is lost, the PDFs must be uploaded again with *Upload Canva bulk PDF*; the
  registry, IDs and QR codes stay valid without them.

## Privacy & data retention
- **What is public:** for each Credential ID, the holder's name (in Latin letters), the training, the certificate
  type and the issue date. The original certificate file is public while "Show the original PDF" is on (default on;
  a PDF with the grade printed on it shows that grade). The final quiz grade is **private by default** for every
  credential created since December 2026: it appears only where the admin ticked "Show the grade on the public page"
  (older records, made before that default, keep showing it until edited). While the grade is hidden the tier is
  hidden too (Excellence would reveal a score of 90+): the page and the share card say "Verified Credential".
  Hiding the file removes the link from the public page; someone who already copied the direct Blob link can still
  open it until the file itself is removed from the credential. A revocation is public; its reason only if the admin ticked "show the reason".
- **What is never public:** e-mail addresses, view counts per person, feedback messages, the audit log.
- **Consent:** graduates are told at registration that a certificate comes with a public verification page.
  Anyone may ask for the grade to be hidden (edit the credential, untick "Show the grade on the public page") or for
  the credential to be removed (*delete*; the PDF is deleted with it).
- **Search engines:** `/c/:id` pages are `noindex`; a credential is found only by someone who has the ID or QR code.
- **Audit log:** deleting a feedback message leaves only its id and "Feedback deleted" in the log; no name, contact or text.
- **Retention:** credentials stay as long as the certificate is meant to be verifiable. Feedback messages are
  kept up to the last 1,000; the audit log keeps the last 200 changes; rate-limit counters expire after a minute.
  Backups are personal data: delete copies older than the last three.

The organisation name is still empty: set it, the e-mail and social links in `src/core/brand.js`.
