---
name: ui-consistency
description: Audits and fixes visual design inconsistencies across an existing web app using existing project tokens and live browser verification. Use when polishing UI alignment, spacing, typography, buttons, cards, or visual drift.
---

# UI Consistency Audit & Fix (Antigravity)

1. **Inspect Live & Screenshots**
   - Open the running local app using `/browser` (and review any user-attached screenshots).
   - Capture and compare desktop and mobile viewports (e.g., 1440px and 390px).
   - List every visual inconsistency in: spacing (`padding`/`margin`/`gap`), `border-radius`, borders/shadows, font sizes/weights, button & input heights, icon alignment, color drift (hardcoded hex/rgb), and RTL alignment if applicable.

2. **Lock the Existing Design System**
   - Identify the dominant style already used in the repo and consolidate into a clean set of CSS variables or shared utility classes.
   - Never redesign the layout from scratch or alter business logic/copy.

3. **Apply Minimal Fixes**
   - Replace inconsistent/hardcoded values across the affected components.

4. **Verify in Browser**
   - Re-open the affected pages in `/browser` after edits.
   - Verify visual consistency, zero console errors, and no horizontal overflow on desktop and mobile.
   - Report the exact files changed and what each fix resolved.

## ElectroHub specifics
- Tokens and shared component classes live in the `<style>` block of `index.html` (`:root` + `.eh-*` classes) and in `src/components/HomeScreen.css`.
- Real data in `content.js` must never be invented or altered; UI copy (titles, labels, placeholders) may be refined.
- Dev server: `npm run dev` → `http://localhost:3000`. Required checks: `npm run build` and `npm test`.
