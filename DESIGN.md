# DESIGN.md — Credentials Registry

The visual system of the certificate verification site of the **IMechE ASOIU Student Chapter**.
Theme: *a registrar's ledger in IMechE colours* — warm certificate paper, an editorial serif, the chapter's
deep navy, IMechE red as the brand signal and gold kept for Excellence, as on the chapter's own certificates.

## 1. Colour

| Token | Hex | Use |
|---|---|---|
| `paper` | `#F3F0E8` | page ground (certificate paper) |
| `surface` / `raised` | `#FBFAF6` / `#FFFFFF` | bands, cards |
| `sunk` | `#E8E3D7` | quiet fills, tracks |
| `ink` | `#141D26` | text |
| `muted` / `faint` | `#55626D` / `#59626B` | secondary text (≥ 4.5 : 1 on paper) |
| `line` / `line-strong` | `#DCD5C6` / `#CFC6B4` | 1px rules |
| `seal` | `#1B2540` | IMechE navy: primary buttons, dark bands, footer |
| `accent` | `#E30613` | IMechE red: the logo tile, highlights, focus ring |
| `accent-ink` / `accent-tint` | `#B8050F` / `#FBE3E4` | red text (section labels), red highlight behind words |
| `gold` / `gold-bright` / `gold-soft` | `#8A6418` / `#D9A441` / `#F0DFB4` | Excellence only |
| `steel` | `#52606C` | Completion |
| `ok` / `bad` | `#1E7A4F` / `#B0392A` | Verified / Revoked, always with an icon and a word |

## 2. Type

Literata (serif, optical sizes) for display and names; Onest for interface and body; JetBrains Mono for
credential IDs and codes. Display 36–78px, line-height 1.0–1.05, tracking −0.03em. Body 15–17px.
Section labels 13.5px/600 in `accent-ink`, sentence case, no numbering.

## 3. Surfaces and depth

- Cards: white or `surface`, 1px `line`, 10px radius.
- Certificate sheets are objects: layered shadow (`.lift`), a slight rotation in the hero over a blank sheet,
  and **tilt** toward the pointer with a soft glare (`useTilt`, 5–9°; off on touch and reduced motion).
- Textures, used lightly: paper grain over the page, a guilloche pattern behind the hero and on the
  certificate, a dot grid on the museum floor.
- The green "Verified" stamp lands on the certificate once, with a short press animation.

## 4. The certificate

A4 landscape (1.414 : 1) drawn in container units, so screen, PDF and print are one drawing: double frame,
corner ornaments, the chapter mark, tier title, holder name in Literata italic, program, score,
instructor, a seal with the score, credential ID and QR. Gold frame and seal for Excellence, steel for Completion.
Print: only the sheet, A4 landscape, no margins.

## 5. Museum (`/museum`)

The season's real certificate designs (IMechE ASOIU Student Chapter, 2026/27) on a dotted floor under a
navy header. Each exhibit tilts and lifts on hover; a click opens it large with the facts printed on it
(course, organizer, partners, dates when printed, signatories, the award line), ← → to walk the hall,
Esc to leave, and a shareable address (`/museum#geostrike-excellence`). Nothing is added that the
certificate does not say.

## 6. Accessibility

Text ≥ 4.5 : 1; nothing a person must read under 11px; 44px targets; visible 2px red focus ring;
status never by colour alone; skip link; reduced motion stops every animation and the tilt.
