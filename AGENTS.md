# AGENTS.md — הנחיות פיתוח, עיצוב וארכיטקטורה (ElectroHub)

מסמך זה מגדיר את כללי העבודה, שפת העיצוב והארכיטקטורה של **ElectroHub** — מערכת לניהול ציוד ותחזוקת מערכות בתחום אלקטרו-מכניקה, המחלקה לשירותים טכניים, המרכז הרפואי האוניברסיטאי ברזילי.

---

## 1. שפה, כיוון ושפת עיצוב (Reactor Cockpit & Minimalist Matte UI)
- **שפה וכיוון:** עברית מלאה ב-RTL (`<html lang="he" dir="rtl">`). מספרים, שעון, טלפונים וקודי HEX מוצגים ב-`dir="ltr"` עם `tabular-nums`.
- **ארכיטקטורה דו-פלטפורמית:**
  - **דסקטופ (`≥768px`):** ממשק **Reactor Cockpit** (`src/components/HomeScreen.jsx` + `HomeScreen.css`) עם דיאגרמת ריאקטור מרכזית, 6 קשתות SVG מונפשות, 6 פודים (`schedule`, `equipment`, `inspections`, `faults`, `contacts`, `documents`) וטאבים מוטמעים באותו עמוד מתחת לדיאגרמה (`html.rx-cockpit-mode`). במצב Reactor ההדר הכפול (`#desktop-top-header`) מוסתר לטובת שורת כלים מינימליסטית בראש המסך.
  - **מובייל (`<768px`):** אפליקציית שטח ייעודית (`src/mobile/MobileFieldApp.jsx`, `src/app-entry.js`) עם ניווט תחתון והפרדה מלאה מה-Reactor.
- **סגנון חזותי (Dark כברירת מחדל, ותמיכה מלאה ב-Cool Slate Light Mode דרך `.dark` על `<html>`):**
  - **מצב כהה (Reactor Obsidian):** קנבס עמוק (`#090B0E`), כרטיסי מאט (`#11141A`), משטח מוגבה (`#181C24`) וגבולות דקים (`#262B35`), בתוספת הילה רדיאלית עדינה מאחורי הריאקטור.
  - **מצב בהיר (Cool Slate):** פלטת אפורים קרירים ולא לבן מסנוור — קנבס `#E8EDF3`, כרטיסים `#F8FAFC` (מוגבה `#F1F5F9`), טקסט `#0F172A`, משני `#475569`, וגבולות `#CBD5E1` (ללא הילה ורודה/דו-גוונית מאחורי הריאקטור).
  - **פינות מעוגלות קונצנטריות:** מעטפת חיצונית `20px` (`--eh-radius-outer`), כרטיס פנימי `14px` (`--eh-radius-inner`), פקדים וכפתורים `10px` (`--eh-radius-control`). אין להשתמש בזוויות קטומות (`clip-path`).
- **טיפוגרפיה:**
  - **Heebo** — גופן ראשי לכותרות, תוויות וטקסט גוף.
  - **Play** — גופן טכני למספרים, שעון, תאריכים, טלפונים וקודי HEX (`font-tech`).

---

## 2. ניווט, חיפוש, מעברים ונגישות
- **טאבים מוטמעים + תפריט ענפים (RTL Branched Menu):** לחיצה על 6 הפודים בדסקטופ מחליפה את התוכן מתחת ל-Reactor (`selectReactorTab`) ללא איבוד גלילה; מגירת הניווט הצדדית מציגה את עץ הניווט המלא ב-SVG RTL.
- **חיפוש חכם (`Ctrl+K`):** `src/search/smartSearch.js` מאנדקס את כל `window.ELECTROHUB_CONTENT` כולל נרמול גרשיים/ניקוד (גם בחיפוש המגירה `handleGlobalSearch`).
- **אנימציות ונגישות (`Reduced Motion`):** תמיכה מלאה ב-`@media (prefers-reduced-motion: reduce)` ובמחלקה `.eh-reduced-motion` העוצרות את `rxSpin`, `rxSpinRev`, `silkConduct`, `rxClockPulse` ומעברי GSAP.

---

## 3. מקור אמת יחיד לתוכן (`content.js`) וביקורות דיגיטליות
- **כל הטקסטים, הכותרות, עץ הניווט (`navTree`), נתוני הציוד/תקלות/ספקים/מסמכים (`itemsByPath`, `scheduleView`, `equipmentView`, `faultsView`, `contactsView`, `documentsView`) ו-10 טפסי הביקורת הרשמיים (`inspectionForms`) מנוהלים אך ורק מתוך [`content.js`](content.js).**
- **אפס נתוני דמה מומצאים:** שדות ריקים נשארים `''` או `[]`. קבצי PDF מחלקתיים מאוחסנים ב-`public/documents/` ומקושרים בנתיבים יחסיים בלבד.
- **ביקורות והדפסת A4:** כל 10 הטפסים ב-`inspectionForms` זמינים בדסקטופ ובמובייל (`FieldInspectionsView.jsx`), עם שמירה בארכיון הקלסר (`electrohub_field_insp_history`), חתימה שחורה נקייה והדפסת A4 במצב בהיר נקי (`#desktop-print-sheet` / `#mobile-print-sheet`).

---

## 4. טוקנים גלובליים לצבעים (Untitled UI Dual Color Picker)
- **אין להשתמש בצבעי HEX קשיחים בתוך רכיבי UI.** הצבעים נשלטים ע"י משתני CSS ב-`:root` וניתנים להתאמה בבורר הצבעים הכפול (Untitled UI) במסך ההגדרות (`#view-settings`):
  - **צבע ראשי (ברירת מחדל Magenta):** `--eh-accent` (`#EC4899`), `--eh-accent-bright` (`#F472B6`), `--eh-accent-deep` (`#BE185D` — ניגודיות AA במצב בהיר). נשמר ב-`localStorage` תחת `electrohub_accent`.
  - **צבע משני (ברירת מחדל Cyan):** `--eh-external` (`#38BDF8`), `--eh-external-bright` (`#7DD3FC`), `--eh-external-deep` (`#0369A1` — ניגודיות AA במצב בהיר). נשמר ב-`localStorage` תחת `electrohub_secondary`.
- **ללא CDN בזמן ריצה:** Tailwind CSS והנכסים מתקמפלים מקומית דרך `npm run build` (`src/styles/tailwind.css`, `tailwind.config.js`) לעבודה באופליין עם `public/sw.js`.

---

## 5. מבנה קבצים ובנייה
- `index.html` — שלד האתר, טוקני העיצוב, הטאבים המוטמעים, הדפסת A4 ובורר הצבעים הכפול.
- `content.js` — מקור האמת היחיד לתוכן, עץ הניווט ו-10 טפסי הביקורת (מועתק אוטומטית בזמן `build`).
- `src/components/HomeScreen.jsx` + `HomeScreen.css` — תצוגת ה-Reactor Cockpit לדסקטופ.
- `src/mobile/` — אפליקציית השטח למובייל (`<768px`), כולל `FieldInspectionsView.jsx`.
- `src/search/smartSearch.js` — חיפוש חכם גלובלי (`Ctrl+K`).
- `tests/content.test.mjs` — בדיקות סנכרון ותקינות ל-`content.js`, `index.html`, טפסי הביקורת ונכסי ה-PWA.
- `public/` — קבצים סטטיים, מסמכי PDF (`public/documents/`) ו-PWA (`sw.js`, `manifest.webmanifest`).

---

## 6. בדיקות חובה לפני סיום שינוי
```bash
npm test        # הרצת בדיקות הסנכרון והתקינות (tests/content.test.mjs)
npm run build   # בניית פרודקשן נקייה ואימות העתקת content.js ו-public/
npm run dev     # שרת פיתוח מקומי בפורט 3000 לבדיקת דסקטופ (1440px) ומובייל (390px)
```
