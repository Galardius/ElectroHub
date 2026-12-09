# AGENTS.md — הנחיות פיתוח, עיצוב וארכיטקטורה (ElectroHub)

מסמך זה מגדיר את כללי העבודה, שפת העיצוב והארכיטקטורה של **ElectroHub** — מערכת לניהול ציוד ותחזוקת מערכות בתחום אלקטרו-מכניקה, המחלקה לשירותים טכניים, המרכז הרפואי האוניברסיטאי ברזילי.

---

## 1. שפה, כיוון ושפת עיצוב (Reactor Cockpit & Minimalist Matte UI)
- **שפה וכיוון:** עברית מלאה ב-RTL (`<html lang="he" dir="rtl">`). מספרים, שעון, טלפונים וקודי דגם מוצגים ב-`dir="ltr"` עם `tabular-nums`.
- **ארכיטקטורת שני מצבים אחודה (ללא אפליקציית שטח נפרדת):**
  - **מצב רגיל (`≥768px` כברירת מחדל):** ממשק **Reactor Cockpit** (`src/components/HomeScreen.jsx` + `HomeScreen.css`) עם דיאגרמת ריאקטור מרכזית, 6 קשתות SVG מונפשות, 6 פודים (`schedule`, `equipment`, `inspections`, `faults`, `contacts`, `documents`) וטאבים מוטמעים מתחת לדיאגרמה (`html.rx-cockpit-mode`). במצב Reactor ההדר הכפול (`#desktop-top-header`) מוסתר לטובת שורת כלים מינימליסטית בראש המסך.
  - **מצב מותאם (`<768px` כברירת מחדל, או דרך מתג `רגיל | מותאם` בראש המסך):** אותה שפה עיצובית וטוקנים (`html.eh-adapted-mode`), במבנה ממוקד שטח (`AdaptedHome` ב-`HomeScreen.jsx`): שורת חיפוש מהירה ללא תגית `CTRL+K`, שני כפתורי פעולה ראשיים (`התחל טופס ביקורת`, `מציאת / דיווח תקלה`), כרטיסיות לטיוטות, תקלות פתוחות וטיפולי החודש, ותפריט ניווט תחתון קבוע (`#adapted-bottom-nav`: `ביקורות`, `תקלות`, `טיפולים`, `חיפוש ציוד`). נשמר ב-`sessionStorage` תחת `electrohub_view_mode`.
- **סגנון חזותי (Dark כברירת מחדל, ותמיכה מלאה ב-Cool Slate Light Mode דרך `.dark` על `<html>`):**
  - **מצב כהה (Reactor Obsidian AA):** קנבס עמוק (`#080B12`), כרטיסי מאט (`#10141C`), משטח מוגבה (`#171C26`), טקסט משני `#A8B1C0` וגבולות `#2A3242`, בתוספת הילה רדיאלית עדינה מאחורי הריאקטור.
  - **מצב בהיר (Cool Slate AA):** פלטת אפורים קרירים ולא לבן מסנוור — קנבס `#E6ECF3`, כרטיסים `#F8FAFC` (מוגבה `#EEF2F7`), טקסט `#0F172A`, משני `#3F4C5F` וגבולות `#B4C0CF` (ללא הילה דו-גוונית מאחורי הריאקטור).
  - **פינות מעוגלות קונצנטריות:** מעטפת חיצונית `20px` (`--eh-radius-outer`), כרטיס פנימי `14px` (`--eh-radius-inner`), פקדים וכפתורים `10px` (`--eh-radius-control`). אין להשתמש בזוויות קטומות (`clip-path`).
- **טיפוגרפיה:**
  - **Heebo** — גופן ראשי לכותרות, תוויות וטקסט גוף.
  - **Play** — גופן טכני למספרים, שעון, תאריכים, טלפונים ומספרים סידוריים (`font-tech`).

---

## 2. ניווט, חיפוש, מעברים ונגישות
- **טאבים מוטמעים + תפריט ענפים (RTL Branched Menu):** לחיצה על 6 הפודים בדסקטופ מחליפה את התוכן מתחת ל-Reactor (`selectReactorTab`) ללא איבוד גלילה; מגירת הניווט הצדדית מציגה את עץ הניווט המלא ב-SVG RTL.
- **חיפוש חכם (`Ctrl+K`):** `src/search/smartSearch.js` מאנדקס את כל `window.ELECTROHUB_CONTENT` כולל נרמול גרשיים/ניקוד (גם בחיפוש המגירה `handleGlobalSearch`).
- **אנימציות ונגישות (`Reduced Motion`):** תמיכה מלאה ב-`@media (prefers-reduced-motion: reduce)` ובמחלקה `.eh-reduced-motion` העוצרות את `rxSpin`, `rxSpinRev`, `silkConduct`, `rxClockPulse` ומעברי GSAP.

---

## 3. מקור אמת יחיד לתוכן (`content.js`) וביקורות דיגיטליות
- **כל הטקסטים, הכותרות, עץ הניווט (`navTree`), נתוני הציוד/תקלות/ספקים/מסמכים (`itemsByPath`, `scheduleView`, `equipmentView`, `faultsView`, `contactsView`, `documentsView`) ו-10 טפסי הביקורת הרשמיים (`inspectionForms`) מנוהלים אך ורק מתוך [`content.js`](content.js).**
- **אפס נתוני דמה מומצאים:** שדות ריקים נשארים `''` או `[]`. קבצי PDF מחלקתיים מאוחסנים ב-`public/documents/` ומקושרים בנתיבים יחסיים בלבד.
- **ביקורות והדפסת A4:** כל 10 הטפסים ב-`inspectionForms` זמינים במצב רגיל ובמצב מותאם, עם שמירה בארכיון הקלסר (`electrohub_field_insp_history`), חתימה שחורה נקייה (`#111111`) והדפסת A4 במצב בהיר נקי (`#desktop-print-sheet`).

---

## 4. טוקנים גלובליים לצבעים וערכות נושא (Barzilai Brand Palette)
- **אין להשתמש בצבעי HEX קשיחים בתוך רכיבי UI.** הצבעים נשלטים ע"י משתני המותג הרשמיים של בית החולים ברזילי ב-`:root` (`--barzilai-blue-primary`, `--barzilai-cyan`, `--barzilai-navy`, `--barzilai-purple`, `--barzilai-magenta`) ו-6 ערכות הנושא לריאקטור במסך ההגדרות (`#view-settings`, `data-eh-theme` על `<html>`):
  - `core` (ליבת ברזילי — ברירת מחדל), `plasma` (פלזמה), `nebula` (ערפילית), `orbit` (מסלול עמוק), `quantum` (שדה קוונטי), `fusion` (היתוך).
  - הערכה הנבחרת נשמרת ב-`localStorage` תחת `electrohub_color_theme` ומכוונת לניגודיות AA הן במצב בהיר והן במצב כהה.
- **ללא CDN בזמן ריצה:** Tailwind CSS והנכסים מתקמפלים מקומית דרך `npm run build` (`src/styles/tailwind.css`, `tailwind.config.js`) לעבודה באופליין עם `public/sw.js`.

---

## 5. מבנה קבצים ובנייה
- `index.html` — שלד האתר, טוקני העיצוב, ערכות הנושא, הניווט התחתון במצב מותאם והדפסת A4.
- `content.js` — מקור האמת היחיד לתוכן, עץ הניווט ו-10 טפסי הביקורת (מועתק אוטומטית בזמן `build`).
- `src/components/HomeScreen.jsx` + `HomeScreen.css` — תצוגת ה-Reactor Cockpit (`רגיל`) ותצוגת השטח (`AdaptedHome`, `מותאם`).
- `src/app-entry.js` — טעינת אינדקס החיפוש, אי ה-HomeScreen וסנכרון `eh-adapted-mode`.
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
