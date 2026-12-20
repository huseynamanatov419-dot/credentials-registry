# DESIGN.md — Credentials Registry

The visual system for the certificate verification site of the **IMechE ASOIU Student Chapter**.
It is the source of truth for every page, the certificate itself, the share card and print.
Code that disagrees with this file is wrong; change the file first, then the code.

## 1. Character

An engineering instrument, not a brochure. The page answers one question — *is this certificate real?* —
with the precision of a measurement report: exact numbers, plain labels, thin rules, nothing decorative.
References: Linear's restraint, Stripe's documentation clarity, a calibration certificate's layout.

What it is **not**: cream paper, serif display type, gold seals, guilloche patterns, grain, glows,
heavy drop shadows, rotated stamps, marquee tickers, numbered "01 — Section" eyebrows, highlighter marks.

## 2. Colour

Three colours carry the whole system. Everything else is a step of slate between them.

| Token (Tailwind) | Hex | Use | Contrast |
|---|---|---|---|
| `paper` | `#F8FAFC` | page background | — |
| `surface` / `raised` | `#FFFFFF` | cards, inputs, the certificate sheet | — |
| `sunk` | `#F1F5F9` | quiet fills, table hover, progress track | — |
| `ink` | `#0F172A` | text, primary buttons, dark bands | 17.1 : 1 on paper |
| `ink-2` | `#1E293B` | hover of dark controls | — |
| `muted` | `#475569` | secondary text | 7.2 : 1 on paper |
| `faint` | `#64748B` | tertiary text, captions (never under 13px) | 4.6 : 1 on paper |
| `line` | `#E2E8F0` | every 1px border and rule | — |
| `line-strong` | `#CBD5E1` | input borders, dividers that must be seen | — |
| `accent` | `#E30613` | IMechE red: brand mark notch, hero emphasis, Excellence, the 90% line, focus ring | 4.7 : 1 on paper, white on it 4.9 : 1 |
| `accent-ink` | `#B8050F` | red text at small sizes and on tints | 6.5 : 1 on paper |
| `accent-tint` | `#FEF2F2` | background of red badges | — |
| `ok` | `#15803D` / tint `#F0FDF4` | "Verified" only | 4.8 : 1 on paper |
| `bad` | `#B91C1C` / tint `#FEF2F2` | "Revoked", errors | 6.0 : 1 on paper |

Rules:
- **Red is rationed.** At most one red element per viewport region: the brand mark, an Excellence badge,
  the 90% line, the focused field. Buttons are ink, not red. Red is never a background for body text.
- Red on `ink` is only 3.7 : 1 — use it there only for marks and lines, never for text.
- Revoked and error states use `bad` **with an icon and a word**; colour is never the only signal.
- No gradients, except none. No opacity tricks for text colour — use the tokens.

## 3. Type

| Role | Family | Size / line-height | Weight | Tracking |
|---|---|---|---|---|
| Display (h1) | Plus Jakarta Sans Variable | clamp(36px, 4.6vw, 60px) / 1.04 | 700 | -0.035em |
| Section title (h2) | Plus Jakarta Sans | clamp(28px, 3.2vw, 40px) / 1.1 | 700 | -0.03em |
| Card title (h3) | Plus Jakarta Sans | 17–20px / 1.3 | 650 | -0.01em |
| Body | Plus Jakarta Sans | 16px / 1.6 (15px in dense tables) | 400 | 0 |
| Label | Plus Jakarta Sans | 13px / 1.4 | 600 | 0, sentence case |
| Data: IDs, scores, dates in tables | JetBrains Mono Variable | 13–15px | 500 | 0.02em |

- Numbers that are compared (scores, counts) use `tabular-nums`.
- No serif, no italics for display, no tracked capitals. The only uppercase is the credential ID itself.
- Body text never under 15px; nothing a person must read under 13px.
- Headings `text-wrap: balance`, paragraphs `text-wrap: pretty`, measure ≤ 70 characters.

## 4. Space, grid, radius

- 4px base. Steps: 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96.
- Content max 1200px, gutters 20px (mobile) / 32px (≥ 640px). Sections 96px apart on desktop, 64px on mobile.
- Radius: 6px controls, 10px cards, 2px the certificate sheet. Pills only for status badges.

## 5. Surfaces: the 1px card

```
background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 10px;
```
- Separation comes from the border, not shadow. One shadow exists, for floating things only
  (dialogs, the certificate preview): `0 1px 2px rgba(15,23,42,.06), 0 8px 24px -12px rgba(15,23,42,.18)`.
- Grids of cards share borders (`gap: 1px` over a `line` background) so the rules read as one drawing.
- Hover on interactive cards: border `line-strong`, no lift, no scale.

## 5a. Depth: tilt, glare, layered shadow

Certificates are objects, so they get depth; everything else stays flat.
- **Tilt**: a certificate sheet turns toward the pointer, up to 9° in the museum and 5–7° elsewhere,
  with a soft-light glare that follows the pointer. Off on touch screens and under reduced motion.
- **Layered shadow** (`.lift`): four stacked shadows (1px contact, 2px, 12px ambient, 32px drop) so a
  sheet reads as paper lifted off the page. Only certificate sheets and the museum dialog use it.
- **Stack**: in the hero a blank sheet sits rotated 2.5° under the certificate.
- **Dot grid** (`.grid-dots`, 20px, 9% ink): the floor of the museum and of the hero's sheet area only.

## 6. Components

- **Button primary**: ink fill, white text, 44px tall (36px "sm" only in dense admin rows), 6px radius.
- **Button secondary**: white, 1px `line-strong` border, ink text.
- **Field**: white, 1px `line-strong`, 6px radius, 16px text; focus = 2px `accent` ring + border `accent`.
  Error = `aria-invalid`, border `bad`, message under the field in `bad` with an icon.
- **Status pill**: 13px/600, 1px border in the state colour, tint background, leading icon.
  Verified = `ok`, Revoked = `bad`, Excellence = `accent`, Completion = ink on `sunk`.
- **Score meter**: 8px track `sunk`, fill ink (Completion) or `accent` (Excellence), a 2px `accent`
  tick at 90% labelled "90% · Excellence threshold".
- **Section label**: 13px/600 in `muted`, sentence case, no numbers (red stays rationed).
- Icons: Lucide, 1.75 stroke, 16–20px, always `aria-hidden` next to a text label.

## 7. Motion

Purposeful and short: 150–250ms, `cubic-bezier(.2,.8,.2,1)`. Allowed: a 12px fade-up on first view,
colour/border transitions, the score meter filling once. Nothing loops. Everything stops under
`prefers-reduced-motion`.

## 8. The certificate (screen, PDF, print)

- A4 landscape (1.414 : 1), white sheet, 1px `line` frame inset 3.2% of the width, a 6px red rule along
  the top edge, the chapter mark top-left.
- Content, left-aligned on a 12-column grid: tier title ("Certificate of Excellence" / "of Completion"),
  holder name (largest text, 700), program title, score, then a bottom row:
  instructor · issue date · credential ID (JetBrains Mono) · QR code.
- All sizes are in container units (`cqw`) so screen, PDF and print are the same drawing.
  At the credential page's desktop width no text is under 11px.
- **Print**: `@page { size: A4 landscape; margin: 0 }`; only the sheet prints, edge to edge, no shadow,
  no UI, colours exact (`print-color-adjust: exact`).

## 8a. Museum (`/museum`)

The hall of the season's real certificate designs (IMechE ASOIU Student Chapter, 2026/27).
Anthracite header band with a dot grid, then the exhibits on a dotted floor, three per row.
Each exhibit: the certificate image (WebP, 640w / 1400w), tilt + glare, course title, field, tier pill.
Click opens a dialog: the certificate large (tilting), tier switch when a course has both, the facts
printed on the certificate (course, organizer, partners, dates when printed, signatories, the award line),
← → to walk the hall, Esc to leave, and a link to check an ID. The open exhibit is in the address
(`/museum#geostrike-excellence`). Content comes only from the certificates; nothing is invented.

## 9. Accessibility (WCAG 2.2 AA)

- Text contrast ≥ 4.5 : 1, large text and UI marks ≥ 3 : 1 (values in §2).
- Every control reachable by keyboard; visible 2px `accent` focus ring with 2px offset.
- Touch targets ≥ 44 × 44px; inputs 16px to avoid iOS zoom.
- Status never by colour alone; icons decorative (`aria-hidden`) beside words.
- Skip link, landmarks (`header`, `main`, `footer`), one `h1` per page.

## 10. Share card (OG image, 1200 × 630)

White background, 6px red top rule, chapter mark, status pill, holder name 72px/700, tier and program,
score as a large mono number with "% final quiz", credential ID in mono at the bottom.
