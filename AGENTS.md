# AGENTS.md — הנחיות פיתוח, עיצוב וארכיטקטורה (ElectroHub)

מסמך זה מגדיר את כללי העבודה, שפת העיצוב והארכיטקטורה של **ElectroHub** — מערכת לניהול ציוד ותחזוקת מערכות בתחום אלקטרו-מכניקה, המחלקה לשירותים טכניים, המרכז הרפואי האוניברסיטאי ברזילי.

---

## 1. שפה, כיוון ושפת עיצוב (Industrial Sci-Fi HUD)
- **שפה וכיוון (RTL & Typography):** עברית מלאה ב-RTL (`<html lang="he" dir="rtl">`).
  - **Heebo** — גופן ראשי לכותרות, תוויות וטקסט גוף בעברית RTL.
  - **Play** ו-**JetBrains Mono** — גופנים טכניים למדדי טלמטריה, שעון, תאריכים, טלפונים ומספרים סידוריים ב-`dir="ltr"` עם `tabular-nums` (`font-tech`).
- **ארכיטקטורת שני מצבים אחודה (ללא אפליקציית שטח נפרדת וללא `src/mobile/`):**
  - **מצב רגיל (`≥768px` כברירת מחדל):** ממשק **Reactor Cockpit** (`src/components/HomeScreen.jsx` + `HomeScreen.css`) עם דיאגרמת ריאקטור מרכזית, 6 קשתות SVG מונפשות, 6 פודים (`schedule`, `equipment`, `inspections`, `faults`, `contacts`, `documents`) וטאבים מוטמעים מתחת לדיאגרמה (`html.rx-cockpit-mode`). במצב Reactor ההדר הכפול (`#desktop-top-header`) מוסתר לטובת שורת כלים מינימליסטית בראש המסך.
  - **מצב מותאם (`<768px` כברירת מחדל, או דרך מתג `רגיל | מותאם` בראש המסך):** אותה שפה עיצובית וטוקנים (`html.eh-adapted-mode`) בתוך אותו בסיס קוד רספונסיבי אחוד (`AdaptedHome` ב-`HomeScreen.jsx`): שורת חיפוש מהירה ללא תגית `CTRL+K`, שני כפתורי פעולה ראשיים (`התחל טופס ביקורת`, `מציאת / דיווח תקלה`), כרטיסיות לטיוטות, תקלות פתוחות וטיפולי החודש, ותפריט ניווט תחתון קבוע (`#adapted-bottom-nav`: `ביקורות`, `תקלות`, `טיפולים`, `חיפוש ציוד`). נשמר ב-`sessionStorage` תחת `electrohub_view_mode`.
- **פלטת המותג של המרכז הרפואי ברזילי (Industrial Sci-Fi HUD):**
  - קנבס כהה ראשי (Obsidian): `#090D12`
  - הדגשת ציאן ראשית: `#0093C9`
  - כחול מותג עמוק: `#005B9F`
  - הדגשת מג'נטה משנית: `#B51E7B`
  - התרעה / אזהרה תעשייתית: `#FF5500`
  - תמיכה מלאה גם במצב בהיר (Cool Slate AA) דרך מחלקת `.dark` על `<html>`.
- **Open HUD Layout (איסור קופסאות מקוננות במובייל):**
  - חל איסור מוחלט על קינון כבד של "קופסה בתוך קופסה" במסכי מובייל.
  - יש להשתמש במפרידי קו דקים (`1px solid rgba(0, 147, 201, 0.18)`) ובסוגרי פינה (corner brackets) במקום גבולות כבדים מקוננים, תוך שמירה על פינות קונצנטריות ללא `clip-path`.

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

## 6. בדיקות חובה וכללי Git לפני סיום שינוי
```bash
npm test        # הרצת בדיקות הסנכרון והתקינות (tests/content.test.mjs)
npm run build   # בניית פרודקשן נקייה ואימות העתקת content.js ו-public/
npm run dev     # שרת פיתוח מקומי בפורט 3000 לבדיקת דסקטופ (1440px) ומובייל (390px)
```
- **כללי Git:** יש להריץ תמיד `npm test` ו-`npm run build` לאחר השלמת שינויים, ליצור `git commit` מקומי עם הודעה תמציתית, ולעולם **לא** להריץ `git push` או `npm run deploy` אלא אם ניתנה הנחיה מפורשת לכך.

---

## 7. Project Map & Read Boundaries
- **Primary data source:** `content.js` (`window.ELECTROHUB_CONTENT`)
- **UI entry & components:** `index.html`, `src/components/`
- **Search logic:** `src/search/smartSearch.js`
- **Tests:** `tests/content.test.mjs`
- **Do NOT read** `node_modules/`, `dist/`, `build/`, `package-lock.json`, or large binary assets unless explicitly asked.

---

## 8. Exact Commands
- Install (only if `node_modules` is missing): `npm install`
- Test: `npm test`
- Build: `npm run build`
- Local save: `git commit -m "<type>: <short description>"`

---

## 9. Boundaries (Always / Ask First / Never)
### Always
- Complete ONE small, focused task per session and edit only the files needed for it.
- Keep Hebrew UI labels minimal and operational; never add unrequested subtitles, placeholder text, or fake data.
- Before finishing, verify with `npm test` and `npm run build` (run `npm install` once first if `node_modules` is missing), then make a local `git commit`.

### Ask First
- Before editing shared layout/navigation, global CSS variables, or more than 3 files at once — state a short plan and wait for confirmation.
- Before adding new npm dependencies or refactoring working components.

### Never
- NEVER run `git push`, `npm run deploy`, or trigger live deployments without explicit user approval.
- NEVER modify `.env`, secrets, or deployment configs, and never write credentials into this file.
- NEVER keep retrying blindly: if a fix fails twice on the same error, STOP, summarize the exact error, and ask the user.

---

## 10. Known Gotchas (Update When New Bugs Happen)
- In `smartSearch.js`, read faults and docs from `content.itemsByPath.faults` and `content.itemsByPath.documents` (not `faultsView.faults` / `documentsView.docs`).
- Inventory fields are `dept`, `domain`, `group`, `vendor`, `notes` (not `location`, `department`, `manufacturer`, `model`).
- Keep signature canvas `#sig-canvas` on a light paper background even in dark mode so black ink stays visible and prints cleanly.
