# Security

How the Credentials Registry protects its data, what is enforced in code, and what has to be switched on
outside this repository. "In code" means implemented here and covered by `npm test`; "external" means a
setting in Vercel, Cloudmersive, GitHub or DNS that this repository cannot turn on by itself.

## What is enforced in code

| Area | How it works | Tests |
|---|---|---|
| Admin session | HMAC-signed token in an `HttpOnly; Secure; SameSite=Strict; Path=/` cookie (7 days with "remember me", 12 h without). Each session has a random id kept in Redis: logout deletes it, so a copied cookie dies at once. Password or MFA changes bump the version and end every other session; the current one is re-issued (rotation). Tokens are never accepted from bodies, queries or URLs, never returned in JSON, never logged. | `security.test.mjs`, `security2.test.mjs` |
| Two-step sign-in | TOTP (RFC 6238, 30 s, 6 digits) with ±1 step drift and replay protection (a used step is refused). After the password a 5-minute HttpOnly ticket allows at most 5 codes; 6 codes / 5 min per address. 10 one-time recovery codes, stored as SHA-256. The TOTP secret is stored AES-256-GCM encrypted. Locked out: password + `ADMIN_SETUP_SECRET` (`mfa.reset`, 3 tries / hour). | `security2.test.mjs` (incl. RFC test vector) |
| CSRF | SameSite=Strict cookie + Origin allowlist + a required `x-cv-csrf: 1` header on every admin call and upload-token request (cross-site pages cannot set it without a preflight, which is refused). | `security2.test.mjs` |
| CORS | `api/_lib.js gate()`: own host, production, this project's previews, localhost only outside production. Foreign origins and their preflights get 403. Never `*`. | `security.test.mjs` |
| Passwords | scrypt with a random salt, constant-time compare; setup secret compared in constant time. | existing tests |
| Rate limits | Upstash Redis fixed windows per hashed IP. Login/setup 8 / 15 min, MFA 6 / 5 min + 5 per ticket, MFA setup 10 / h, MFA reset 3 / h, token guessing 30 / min, admin 600 / min, uploads 120 / min, scans 300 / h, verify 40 / min, program list 120 / min, media 60 / min, file downloads 60 / min, share pages 40 / min, OG images 40 / min, feedback 5 / 10 min, backup 10 / h. Sensitive limits fail closed: no store means "limited", a store error means 500. | `security.test.mjs`, `nostore.test.mjs` |
| Client IP | Only `x-real-ip` / `x-vercel-forwarded-for`, which Vercel's edge sets and overwrites. `x-forwarded-for` is never trusted. | — |
| Private files | New files go to a private Blob store. The public never sees a storage URL: `/api/verify` hands out a `/f/<ID>.pdf?e=&s=` link valid 15 minutes, signed over the id, the record's version and the expiry. `api/file.js` re-checks on every request: valid signature, not expired, credential not revoked, file not hidden (`showFile`). Hiding, editing or revoking changes the version, so old links die. The admin opens files with the session cookie. | `security2.test.mjs` |
| Uploads | Browser → `quarantine/` (private store, deleted by Blob after 1 day) → `files.scan`: size ≤ 25 MB, magic bytes must match the extension, PDF must end with `%%EOF` and contain no JavaScript, launch actions, embedded files, XFA or encryption (hex-escaped names decoded first), PNG/JPEG must be complete, then the Cloudmersive virus scan. Only `CleanResult: true` releases the file to `certs/`; no key, HTTP error, timeout or an inconclusive answer keeps it in quarantine; an infected file is deleted. Quarantine paths can never be attached. A valid signature is not treated as safe. | `security2.test.mjs` |
| Credential IDs | `makeId` draws from `crypto.getRandomValues` (32 symbols, unbiased). Format and Damm check character unchanged; old IDs keep validating. Tests can pass their own `rand`. | `security2.test.mjs`, `id.test.mjs` |
| Input | JSON bodies over 2 MB, non-object bodies, unknown actions → 400 JSON. IDs normalised and length-checked; file names matched against fixed patterns (no paths). Errors never carry stack traces, paths or env values (fuzzed). Share-page meta tags are HTML-escaped; QR codes are drawn as SVG paths, no HTML strings. Spreadsheet import reads values, not formulas. | `security2.test.mjs` (fuzz) |
| Cache privacy | Private answers: `no-store, no-cache, must-revalidate, proxy-revalidate` + `Pragma: no-cache`. Hidden grades hide the tier too; private revocation reasons and hidden files never reach public JSON, HTML or OG images. OG image URLs carry the record version; an old version redirects to the current one. | `security.test.mjs`, `security2.test.mjs` |
| Backups | `scripts/backup.mjs` (weekly in `.github/workflows/backup.yml`): snapshot with a SHA-256 over all records + every attached file, each file checked against its recorded SHA-256, packed and AES-256-GCM encrypted, then read back and verified before it counts. Restore refuses a backup whose checksum does not match. `scripts/restore-full.mjs` re-uploads the files; `scripts/restore.mjs` merges records (dry run by default, `--overwrite` only on request). | `backup.test.mjs`, `restore.test.mjs` |
| Headers | CSP (no inline scripts), HSTS with preload, `X-Frame-Options: DENY` (files: `SAMEORIGIN`), nosniff, strict referrer, Permissions-Policy, COOP. | live check |
| Dependencies | Dependabot weekly (npm + Actions; ESLint majors by hand). CI fails on high/critical findings in production and in all dependencies. Dependency review on pull requests, CodeQL (security-extended), weekly passive ZAP baseline. | CI |

## External settings (not active until done)

### 1. Vercel environment variables (Project → Settings → Environment Variables, Production)

| Variable | Value | Why |
|---|---|---|
| `BLOB_PRIVATE_READ_WRITE_TOKEN` | set automatically when you connect a **private** Blob store (Storage → Create → Blob → access: Private → connect to this project) | private file storage |
| `CLOUDMERSIVE_API_KEY` | from cloudmersive.com → API Keys | virus scanning; without it uploads cannot be attached |
| `MFA_ENCRYPTION_KEY` | 32+ random characters | TOTP secret encryption independent of the database |
| `BACKUP_TOKEN` | 32+ random characters | lets the weekly backup read the registry |
| `ADMIN_SETUP_SECRET` | only while needed | first password, or MFA reset when locked out; delete afterwards |

Redeploy after changing them. Then: Admin → Account → turn on two-step sign-in, save the recovery codes, and
press "Move older files to the private store" until nothing is left.

### 2. GitHub (Settings → Secrets and variables → Actions)

`BACKUP_TOKEN` (same as in Vercel) and `BACKUP_PASSPHRASE` (16+ characters; keep a copy outside GitHub: without
it no backup can be opened). The repository is public, so backup artifacts are downloadable by GitHub users;
they are encrypted for that reason. Settings → Code security: turn on Dependabot alerts, secret scanning and
push protection.

### 3. Vercel Firewall (Project → Firewall)

Nothing here is active until it is configured in the dashboard; this repository cannot verify it.

1. **Attack Challenge Mode**: leave off normally; switch on during an attack.
2. **Bot protection**: Firewall → Bot Management → turn on "Bot Protection" (challenge non-browser traffic on `/admin` and `/api/admin`); keep verified bots allowed so link previews work.
3. **Custom rules** (Firewall → Configure → New rule):
   - `Request path starts with /api/admin` → Rate limit 60 requests / 60 s per IP → Deny.
   - `Request path starts with /api/verify` → Rate limit 120 / 60 s per IP → Challenge.
   - `Request path starts with /api/upload or /api/backup` → Rate limit 30 / 60 s per IP → Deny.
   - Optional: `Request path starts with /admin` and country not in your list → Challenge.
4. **DDoS**: Vercel's platform mitigation is automatic for all plans; check Firewall → Overview during traffic spikes. Spend Management (Settings → Billing) caps cost if an attack gets through.

### 4. DNS and e-mail (when the custom domain is bought)

- DNSSEC on at the registrar (Namecheap: Domain → Advanced DNS → DNSSEC).
- `CAA` record: `0 issue "letsencrypt.org"` (Vercel issues Let's Encrypt certificates).
- If the domain sends e-mail: `SPF` TXT `v=spf1 include:<your mail provider> -all`, the provider's `DKIM` records, and `DMARC` TXT on `_dmarc`: `v=DMARC1; p=quarantine; rua=mailto:<address>`. If it never sends e-mail: `v=spf1 -all` and `v=DMARC1; p=reject;` so nobody can send mail as the chapter.
- Add the domain to `PROD` in `api/_lib.js`, `SITE_URL` / `VITE_SITE_URL`, and redirect the old address so printed QR codes keep working.

### 5. People and devices

Phishing, malicious browser extensions and man-in-the-browser attacks act on the admin's own device; code can
only limit the damage (MFA, short sessions, HttpOnly cookies, CSP, origin checks). The admin should use a
dedicated browser profile without extensions for `/admin`, keep the OS and browser updated, store the password
and recovery codes in a password manager, and only sign in at the real address (check it before typing).

## Known limits

- `style-src 'unsafe-inline'` remains in the CSP: the UI sets inline styles. Scripts are not allowed inline.
- Files attached before the private store existed stay in the public store until they are moved; their old URLs
  work until then (they have random, unguessable names).
- The PDF structure checks are heuristics; the virus scan is the safety decision, and it is only as good as
  Cloudmersive's engines.
- A signed link shared within its 15 minutes works for anyone holding it during that time.

## Reporting a problem

Write to the chapter's contact address (Footer on the site) with "Security" in the subject. Please do not test
against the live site beyond what is needed to show the problem.
