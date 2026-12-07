# ElectroHub

מערכת לניהול ציוד ותחזוקת מערכות בתחום אלקטרו-מכניקה, המחלקה לשירותים טכניים, המרכז הרפואי האוניברסיטאי ברזילי.

## שפת עיצוב וחוויית משתמש
- **Modern Dark Minimalist UI (Linear / React Bits):** משטחי מאט כהים מקוננים (מעטפת Obsidian `#14141B` וכרטיס פנימי Charcoal-Slate `#1E1E27`), פינות מעוגלות קונצנטריות, קווי הפרדה דקים `1px rgba(255, 255, 255, 0.08)` ותגי אייקון מונוכרומטיים נקיים.
- **RTL Branched Menu:** תפריט צד עם קו גזע וחיבורי SVG מעוגלים המתארכים אל הפריט הנבחר.
- **GSAP AnimatedContent:** מעברי כניסה מדורגים בכל דף עם כיבוד `prefers-reduced-motion`.

## פיתוח, בדיקות ובנייה
- `npm install` — התקנת חבילות (`react`, `ogl`, `gsap`, `vite`)
- `npm run dev` — שרת פיתוח בכתובת `http://localhost:3000`
- `npm test` — הרצת בדיקות תקינות וסנכרון (`tests/content.test.mjs`)
- `npm run build` — יצירת גרסת הפצה נקייה
- `npm run preview` — הצגת גרסת ההפצה המקומית
- `npm run deploy` — פריסה ל-Cloudflare

## מבנה קבצים עיקרי
- `index.html` — שלד הממשק, טוקני העיצוב והלוגיקה בצד הלקוח
- `content.js` — מקור האמת היחיד לתוכן, עץ הניווט, לוח הטיפולים, מלאי הציוד (114 פריטים + 14 סידוריים + 24 מחלקות מיטות), 27 תקלות, 21 ספקים ו-33 מסמכים תפעוליים
- `src/components/HomeScreen.jsx` + `HomeScreen.css` — מסך הבית ורכיב `ElectricLogo.jsx`
- `src/animations/pageMotion.js` + `src/components/AnimatedContent.jsx` — מנוע מעברי הדף מבוסס GSAP
- `AGENTS.md` — הנחיות פיתוח, עיצוב וארכיטקטורה מלאות
