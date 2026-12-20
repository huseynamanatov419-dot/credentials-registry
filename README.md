# Credentials — certificate verification

Every certificate gets a Credential ID such as `WELLOPS-0X96-QHA7`. Anyone can type it on the site (or scan the QR code)
and see the holder, the quiz result, the certificate type, the program and the original certificate PDF.

- 90% and above on the final quiz → **Certificate of Excellence**; below 90% → **Certificate of Completion**.
- The last character of every ID is a check character, so a mistyped code is caught before any lookup.
- Revoked certificates stay in the registry and show the reason in red.

## Admin (`/admin`)
1. First visit: set the admin password (stored only as a scrypt hash).
2. **Programs** → add the course (short code starts every ID).
3. **Credentials → Add people** → paste name, e-mail, score from Google Sheets / Excel → IDs are created.
4. **Canva CSV** → Canva → Bulk create (fields: Name, CredentialID, CertificateType, Score, IssueDate, VerifyURL).
   **QR codes (ZIP)** gives one PNG per ID for the certificate.
5. Download the bulk design as one PDF → **Attach Canva PDF**: each page is read, the ID printed on it is found,
   and the page is saved as that person's certificate.

## Deploy (Vercel)
Vite site + functions in `api/`. Connect in Vercel → Storage: an **Upstash Redis** store (keys start with `cv:`)
and a **Blob** store (files under `certs/`). Without a store the site shows sample records.
The organisation name is still empty: set it, the e-mail and social links in `src/core/brand.js`.
