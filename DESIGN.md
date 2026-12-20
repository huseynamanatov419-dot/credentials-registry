# DESIGN.md — Credentials Registry

The visual system of the IMechE ASOIU Student Chapter's certificate verification site
(credentials-registry.vercel.app). **Theme: Mainframe architectural grey.** The pages look like a drawing office
wall: a grey ground, white sheets on it, carbon text, and IMechE red as the one brand signal. The site
(`src/index.css`, the `@theme` block) and the share card (`api/og.js`) use the same tokens. Change a value in
both places, or the LinkedIn card and the site drift apart.

## 1. Colour

| Token | Hex | Use |
|---|---|---|
| `paper` | `#DCDCD9` | page ground (architectural grey), the share card's background |
| `surface` | `#E6E6E3` | quiet bands |
| `raised` | `#FFFFFF` | sheets and cards: certificate, record, admin panels, the share card's sheet |
| `sunk` / `steel-soft` | `#CFCFCC` / `#ECECEA` | tracks, quiet fills, the grade capsule on the share card |
| `ink` | `#141413` | text, the carbon "Get in touch" button, active nav pill |
| `muted` / `faint` | `#4A4A48` / `#5C5C59` | secondary text (≥ 4.5 : 1 on `paper` and on white) |
| `line` / `line-soft` / `line-strong` | `#C6C6C2` / `#D2D2CE` / `#B3B3AE` | 1px rules and borders |
| `seal` / `accent` | `#E30613` | IMechE red: primary buttons, the wax seal, focus, the bar of a figure |
| `seal-2` | `#B8050F` | red hover, focus outline |
| `accent-ink` | `#A8040D` | red text on white (passes 4.5 : 1) |
| `accent-tint` | `#FDE7E8` | red highlight behind a word or row |
| `gold` / `gold-bright` / `gold-soft` | `#8A6410` / `#B8860B` / `#F3E6C4` | Excellence only, never decoration |
| `ok` / `ok-tint` | `#15803D` / `#DCFCE7` | Verified, always with an icon and the word |
| `bad` / `bad-tint` | `#C0050F` / `#FDE2E3` | Revoked, errors, always with an icon and the word |

Red is a signal, not a fill: one red element per view carries the action. Excellence is gold, Completion is carbon.

## 2. Type

| Role | Face | Where |
|---|---|---|
| Display / editorial | **Lora** 500 (and italic) | names, headings, figures, the footer wordmark; `letter-spacing: -0.018em` |
| Interface and body | **Onest** 400/600 | text, buttons, forms; 15–17px, line-height 1.55 |
| Technical | **JetBrains Mono** 500 | Credential IDs, metrics labels, table heads, kickers (11–12px, 0.14em tracking) |

All three cover Azerbaijani (ə, ş, ğ, ç, ö, ü, ı): every face ships its latin and latin-ext file. Display sizes
clamp between 28 and 78px; body never below 15px (admin tables 13px).

## 3. Surfaces and depth

- Sheets: white, 1px `line`, radius 14–22px. Capsules (statistics, FAQ): translucent white, 16px radius,
  lift 4px on hover with a deeper shadow.
- The header starts tall and transparent and becomes a compact frosted bar (`#DCDCD9` at 70%, 14px blur) on scroll;
  the active section sits under a sliding carbon pill.
- The contact dialog is frosted glass that tilts toward the pointer (±3°).
- Certificate images are objects: layered shadow, a red wax seal and a brass stamp settle on them when they change.
- Motion uses `cubic-bezier(0.16, 1, 0.3, 1)` (out-expo) or `(0.22, 1, 0.36, 1)`; all of it stops under
  `prefers-reduced-motion`.

## 4. The share card (`api/og.js`, 1200 × 630)

What LinkedIn, WhatsApp and Telegram show next to a `/c/:id` link. Grey ground with a 40px margin, one white sheet
(radius 22, 1px `line`), a 5px IMechE red rule along its top edge, the chapter logo top left, the state as a pill
top right (Verified green, Revoked red, Not found grey; mono uppercase), "Certificate holder" in mono, the name in
Lora 500 (76px, 62px for long names), the certificate type in Lora italic (gold for Excellence, `accent-ink` for
Completion), the training in Onest, and the Credential ID in JetBrains Mono at the bottom. The grade, when the
admin left it public, sits in a capsule on the right with a bar to the score (gold for Excellence, red otherwise).

## 5. Sample certificates

The museum and home-page templates carry a baked-in watermark (SPECIMEN · NÜMUNƏ · NOT VALID WITHOUT ID),
the ID `SPECIMEN-SAMPLE` and a QR code to `/c/SPECIMEN`. They cannot be dragged, saved by right click or printed.

## 6. Accessibility

Text contrast ≥ 4.5 : 1 everywhere (checked on `paper` and white); focus is a 2px red outline; every status uses an
icon and a word, never colour alone; touch targets ≥ 44px; the page works at 375px without horizontal scroll.
