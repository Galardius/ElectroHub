---
trigger: model_decision
description: "Apply whenever creating or editing UI components, CSS, Tailwind classes, or layouts."
---

# UI Consistency Guardrails (ElectroHub)

- **Design Tokens Only:** Always use existing CSS variables (`--barzilai-blue-primary`, `--barzilai-cyan`, `--barzilai-navy`, `--barzilai-purple`, `--barzilai-magenta`, `--eh-dark-bg`, `--eh-dark-card`, `--eh-dark-card-high`, `--eh-dark-text`, `--eh-dark-text-muted`, `--eh-dark-border`, `--eh-light-bg`, `--eh-light-card`, `--eh-light-card-high`, `--eh-light-text`, `--eh-light-text-muted`, `--eh-light-border`, `--eh-accent`, `--eh-accent-bright`, `--eh-external`, `--eh-external-bright`, `--eh-radius-outer`, `--eh-radius-inner`, `--eh-radius-control`); never hardcode HEX colors in UI components.
- **Dual-Theme Discipline (AA Contrast):**
  - **Dark Mode (Reactor Obsidian AA):** `#080B12` canvas, `#10141C` cards, `#2A3242` borders, `#A8B1C0` muted text, subtle dual-tone `.rx-glow`.
  - **Light Mode (Cool Slate AA):** `#E6ECF3` cool-gray canvas, `#F8FAFC` crisp cards, `#B4C0CF` borders, `#0F172A` slate text, `#3F4C5F` muted text — never pure white washout and never a pink/magenta radial stain behind the Reactor.
  - **Unified Accent & Presets:** Theme presets (`data-eh-theme`: `core`, `plasma`, `nebula`, `orbit`, `quantum`, `fusion`) are the only way to switch accent palettes; never darken `--eh-accent` into muddy brown/maroon in light mode.
- **2-Mode Unified Architecture (`רגיל` | `מותאם`):**
  - **Normal Mode (`≥768px` default):** In Reactor mode (`html.rx-cockpit-mode`), hide `#desktop-top-header` and flatten nested `.eh-shell` frames inside `.rx-embedded-tab`.
  - **Adapted Mode (`<768px` default or via header toggle, `html.eh-adapted-mode`):** Keep `#desktop-top-header` visible, render `AdaptedHome` without hero/dial/`CTRL+K`, enforce `≥44px` touch targets, `safe-area-inset-bottom` clearance, and fixed `#adapted-bottom-nav` (`ביקורות`, `תקלות`, `טיפולים`, `חיפוש ציוד`).
- **Uniform Sizing & Typography:**
  - Page `h1`: `text-page-title` (`26px`, `font-extrabold`, tight tracking)
  - Section/card `h2`: `text-headline-md` (`18px`, `font-bold`)
  - Inputs & search bars: `h-10`, `rounded-[10px]`
  - Segmented tab pills: `h-8` (`px-3.5 py-1.5 rounded-[9px]`)
  - Action buttons: `h-9` or `h-10`, `rounded-[10px]`
- **RTL & Bidi Safety:** Never place `dir="ltr"` on mixed Hebrew + number strings (e.g., `"33 יחידות"` or `"17 + 20 יח׳"`). Use `dir="ltr"` only on pure numeric values, phone numbers, serials, dates, and clock; use `dir="auto"` on mixed filenames.
- **No Unverified Data & Offline-First:** Never invent hospital data in `content.js` or add runtime CDNs. Always verify desktop (`1440px`, light & dark) and mobile (`390px`) with zero console errors and zero horizontal overflow.
