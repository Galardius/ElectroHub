# AGENTS.md — הנחיות פיתוח, עיצוב וארכיטקטורה (ElectroHub)

מסמך זה מגדיר את כללי העבודה, שפת העיצוב והארכיטקטורה של **ElectroHub** — מערכת לניהול ציוד ותחזוקת מערכות בתחום אלקטרו-מכניקה, המחלקה לשירותים טכניים, המרכז הרפואי האוניברסיטאי ברזילי.

---

## 1. שפה, כיוון ושפת עיצוב (Modern Dark Minimalist UI — Linear / React Bits)
- **שפה וכיוון:** עברית מלאה ב-RTL (`<html lang="he" dir="rtl">`). מספרים, שעון, טלפונים וקודי HEX מוצגים ב-`dir="ltr"` עם `tabular-nums`.
- **סגנון חזותי (ברירת מחדל — Dark, תמיכה מלאה גם ב-Light דרך `.dark` על `<html>`):**
  - **משטחי מאט כהים מקוננים (Nested Matte Dark Surfaces):** קנבס אובסידיאן עמוק (`#0B0B0F`), מעטפת חיצונית מאט (`#14141B`) וכרטיס פנימי מוגבה בגוון Charcoal-Slate (`#1E1E27`) עם שכבות בניגודיות נמוכה ועדינה — אפס עומס חזותי (ללא רשתות רקע רועשות או הילות כבדות).
  - **פינות מעוגלות קונצנטריות (Concentric Rounded Corners):** מעטפת חיצונית `20px` (`--eh-radius-outer`), כרטיס פנימי `14px` (`--eh-radius-inner`), פקדים וכפתורים `10px` (`--eh-radius-control`). אין להשתמש בזוויות קטומות (`clip-path`).
  - **גבולות דקים שקופים למחצה (Hairline Borders):** קווי מסגרת `1px` עדינים — `rgba(255, 255, 255, 0.08)` במצב כהה (`rgba(255, 255, 255, 0.16)` בריחוף) ו-`rgba(15, 18, 25, 0.09)` במצב בהיר.
  - **תגי אייקון מונוכרומטיים מינימליסטיים:** אייקונים בתוך תג עגול שקוף-למחצה (`rgba(255, 255, 255, 0.06)` + מסגרת hairline) עם דגש עדין בריחוף בלבד.
- **טיפוגרפיה:**
  - **Heebo** — גופן ראשי חד לכותרות לבנות בניגודיות גבוהה (`#F5F6F8`), תוויות וטקסט גוף אפור מעודן (`#9697A6`).
  - **Play** — גופן טכני למספרים, שעון, תאריכים, טלפונים, ברקודים וקודי HEX (`font-tech`).

---

## 2. ניווט, מעברים ואנימציות
- **תפריט ענפים (RTL Branched Menu):** מגירת הניווט הצדדית מציגה קו גזע (Trunk) אנכי מימין, קווי חיבור SVG עם פינות מעוגלות (`radius: 10px`) וקו הדגשה מונפש (`400ms`) המשורטט אל הפריט הפעיל/מרחף, עם קיפול חלק (`300ms`).
- **הפרדת ניווט מפוקוס:** הרחבה/קיפול של ענף אב בתפריט אינם מחליפים את המסך ברקע; בחירת יעד סוגרת את המגירה ומחזירה פוקוס למסך הראשי לפני מעבר הדף.
- **מעברי דף (GSAP `AnimatedContent`):** כל כניסה לדף מפעילה כניסה אנכית מדורגת (`gsap`, `power3.out`, `stagger: 0.06`) דרך `src/animations/pageMotion.js`, עם כיבוד מלא של `prefers-reduced-motion`.

---

## 3. מקור אמת יחיד לתוכן (`content.js`)
- **כל הטקסטים, הכותרות, עץ הניווט (`navTree`) ונתוני האמת (`itemsByPath`, `scheduleView`, `equipmentView`, `faultsView`, `contactsView`, `documentsView`) מנוהלים אך ורק מתוך [`content.js`](content.js).**
- **אין לקודד תוכן קשיח ב-[`index.html`](index.html):** כל טקסט תצוגה, ענף ניווט או רשומת ציוד/ספק/טיפול חייב להגיע מ-`window.ELECTROHUB_CONTENT`.
- **אפס נתוני דמה מומצאים:** שדות שטרם הוזנו להם נתוני אמת נשארים ריקים (`''` למחרוזות, `[]` לרשימות). אין להמציא טלפונים, תקלות, ציוד או תאריכי טיפול.
- כל נתיב ענף ב-`navTree` (למעט `home` ו-`settings`) חייב להופיע כמפתח תואם ב-`itemsByPath`.

---

## 4. טוקנים גלובליים לצבעים ולפסי הפרדה
- **אין לעקוף את מערכת הצבעים הדינמית** עם ערכי HEX קשיחים בתוך רכיבי UI. כל הצבעים נשלטים ע"י משתני CSS גלובליים ב-`:root` (ומתעדכנים דינמית מבורר הצבעים במסך ההגדרות):
  - **צבעי הדגשה:** `--eh-accent` (`#FF5500`), `--eh-accent-bright` (`#FF7733`), `--eh-accent-deep` (`#B83B00` — מותאם לניגודיות WCAG AA במצב בהיר), `--eh-on-accent` (`#111116`).
  - **מצב כהה (Obsidian / Charcoal-Slate):** `--eh-dark-bg` (`#0B0B0F`), `--eh-dark-card` (`#14141B`), `--eh-dark-card-high` (`#1E1E27`), `--eh-dark-text` (`#F5F6F8`), `--eh-dark-text-muted` (`#9697A6`), `--eh-dark-border` (`#262632`), `--eh-hairline-dark` (`rgba(255, 255, 255, 0.08)`).
  - **מצב בהיר:** `--eh-light-bg` (`#F2F3F6`), `--eh-light-card` (`#FFFFFF`), `--eh-light-card-high` (`#F7F8FA`), `--eh-light-text` (`#121318`), `--eh-light-text-muted` (`#575B68`), `--eh-light-border` (`#DFE2E8`), `--eh-hairline-light` (`rgba(15, 18, 25, 0.09)`).
- **פסי הפרדה אחידים:** כל פס הפרדה באתר משתמש במחלקה הגלובלית `.eh-divider` (ובגרסה המונפשת `.eh-divider--animated`) הנשלטת ע"י `--eh-divider-height`, `--eh-divider-opacity`, `--eh-divider-beam-width` ו-`--eh-divider-beam-speed`.

---

## 5. מבנה קבצים ובנייה
- `index.html` — שלד האתר, טוקני העיצוב, תפריט ה-Branched Menu והלוגיקה בצד הלקוח.
- `content.js` — מקור האמת היחיד לתוכן, עץ הניווט ונתוני האמת (מועתק אוטומטית בזמן `build`).
- `src/components/HomeScreen.jsx` + `HomeScreen.css` — מסך הבית ורכיב `ElectricLogo.jsx`.
- `src/animations/pageMotion.js` + `src/components/AnimatedContent.jsx` — מנוע מעברי הדף מבוסס `gsap`.
- `tests/content.test.mjs` — בדיקות סנכרון ותקינות ל-`content.js`, `index.html` ונכסי ה-PWA.
- `public/` — קבצים סטטיים ו-PWA (`favicon.svg`, `electrohub-logo.svg`, `manifest.webmanifest`).
- `vite.config.ts` — הגדרות Vite + Cloudflare והעתקת `content.js` ו-`public/`.

---

## 6. בדיקות חובה לפני סיום שינוי
```bash
npm run build   # בניית פרודקשן נקייה ואימות העתקת content.js ו-public/
npm test        # הרצת בדיקות הסנכרון והתקינות (tests/content.test.mjs)
npm run dev     # הרצת שרת פיתוח מקומי בפורט 3000 לבדיקת תצוגה
```
