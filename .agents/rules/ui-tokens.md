---
trigger: model_decision
description: "Apply whenever creating or editing UI components, CSS, Tailwind classes, or layouts."
---

# UI Consistency Guardrails (ElectroHub)

- **Design Tokens Only:** Always use existing CSS variables (`--eh-dark-bg`, `--eh-dark-card`, `--eh-dark-card-high`, `--eh-dark-text`, `--eh-dark-text-muted`, `--eh-light-*`, `--eh-hairline-dark`, `--eh-hairline-light`, `--eh-accent`, `--eh-accent-deep`, `--eh-radius-outer`, `--eh-radius-inner`, `--eh-radius-control`); never introduce hardcoded hex colors or arbitrary spacing values in UI components.
- **Nested Matte Layering:** Wrap every view's primary card grid or data table inside an `.eh-shell` outer matte frame (`rounded-[20px]`, `1px` hairline border, `p-3`) containing `.soft-card` inner elevated cards (`rounded-[14px]`, `1px` hairline border).
- **Monochrome-First Hierarchy:** Use `.eh-pill-active` (white on dark / black on light) and `.eh-pill-idle` for active tabs, segmented toggles, and primary actions. Reserve `--eh-accent` sparingly for small status indicators, brand accent, active branch trace line, and semantic highlights.
- **Uniform Sizing & Typography:**
  - Page `h1`: `text-page-title` (`26px`, `font-extrabold`, tight tracking)
  - Section/card `h2`: `text-headline-md` (`18px`, `font-bold`)
  - Inputs & search bars: `h-10`, `rounded-[10px]`
  - Segmented tab pills: `h-8` (`px-3.5 py-1.5 rounded-[9px]`)
  - Action buttons: `h-9` or `h-10`, `rounded-[10px]`
- **RTL & Bidi Safety:** Never place `dir="ltr"` on mixed Hebrew + number strings (e.g., `"33 יחידות"` or `"17 + 20 יח׳"`). Use `dir="ltr"` only on pure numeric values, phone numbers, serials, dates, and codes; use `dir="auto"` on mixed filenames.
- **No Unverified Data:** Never invent or alter real hospital data in `content.js`. Always verify desktop (`1440px`) and mobile (`390px`) with zero console errors and zero horizontal overflow.
