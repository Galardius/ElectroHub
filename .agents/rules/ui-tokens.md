---
trigger: model_decision
description: "Apply whenever creating or editing UI components, CSS, Tailwind classes, or layouts."
---

# UI Consistency Guardrails (ElectroHub)

- **Design Tokens Only:** Always use existing CSS variables (`--eh-dark-bg`, `--eh-dark-card`, `--eh-dark-card-high`, `--eh-dark-text`, `--eh-dark-text-muted`, `--eh-dark-border`, `--eh-light-bg`, `--eh-light-card`, `--eh-light-card-high`, `--eh-light-text`, `--eh-light-text-muted`, `--eh-light-border`, `--eh-accent`, `--eh-accent-deep`, `--eh-external`, `--eh-external-deep`, `--eh-radius-outer`, `--eh-radius-inner`, `--eh-radius-control`); never hardcode HEX colors in UI components.
- **Dual-Theme Discipline:**
  - **Dark Mode (Reactor Obsidian):** `#090B0E` canvas, `#11141A` cards, `#262B35` borders, subtle dual-tone `.rx-glow`.
  - **Light Mode (Cool Slate):** `#E8EDF3` cool-gray canvas, `#F8FAFC` crisp cards, `#CBD5E1` borders, `#0F172A` slate text — never pure white washout and never a pink/magenta radial stain behind the Reactor.
- **Minimalist Embedded Cockpit (`≥768px`):** In Reactor mode (`html.rx-cockpit-mode`), hide `#desktop-top-header` and flatten nested `.eh-shell` frames inside `.rx-embedded-tab` so data tables sit cleanly above the fold.
- **Uniform Sizing & Typography:**
  - Page `h1`: `text-page-title` (`26px`, `font-extrabold`, tight tracking)
  - Section/card `h2`: `text-headline-md` (`18px`, `font-bold`)
  - Inputs & search bars: `h-10`, `rounded-[10px]`
  - Segmented tab pills: `h-8` (`px-3.5 py-1.5 rounded-[9px]`)
  - Action buttons: `h-9` or `h-10`, `rounded-[10px]`
- **RTL & Bidi Safety:** Never place `dir="ltr"` on mixed Hebrew + number strings (e.g., `"33 יחידות"` or `"17 + 20 יח׳"`). Use `dir="ltr"` only on pure numeric values, phone numbers, serials, dates, clock, and HEX codes; use `dir="auto"` on mixed filenames.
- **No Unverified Data & Offline-First:** Never invent hospital data in `content.js` or add runtime CDNs. Always verify desktop (`1440px`, light & dark) and mobile (`390px`) with zero console errors and zero horizontal overflow.
