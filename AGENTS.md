# AGENTS.md — הנחיות עיצוב, ארכיטקטורה ואיכות קוד (ElectroHub)

מסמך זה מגדיר את כללי הממשק, הטוקנים והארכיטקטורה של **ElectroHub** (היחידה לשירותים טכניים / אלקטרו-מכניקה, בית החולים ברזילי).
הכללים נועדו למנוע פערים חזותיים, כפילויות וכשלים בין מסכים — ו**אינם מגבילים** את מנגנון התאמת הצבעים הדינמי של המשתמש (בורר ה-HEX והרקעים) או ביצוע שינויים ממוקדים/נרחבים בעת הצורך.

---

## 1. עקרון גמישות מערכת העיצוב (Flexibility First)
- ברירות המחדל הרשומות כאן הן נקודת הייחוס האחידה של האתר, אך כל רכיב חייב להישאר נשלט ע"י משתני ה-CSS ב-`:root` המוזרקים דינמית מ-[`applyAppearanceToDocument`](src/utils/storage.ts).
- **אסור לעקוף את מנגנון הצבעים הדינמי** עם ערכי HEX קשיחים (כמו `#FF6B00`) בתוך קומפוננטות UI, טבלאות או כפתורים.
- שינויים ממוקדים או רחבים מותרים לחלוטין כל עוד שומרים על חוזה הטוקנים (`--accent`, `--bg-*`, `--text-*`, `--radius-*`, `--border-width`, `--glass-blur`, `--glow-strength`).

---

## 2. צבעים וגוונים (HEX & CSS Variables)

### צבעי דגש ורקע דינמיים (CSS Variables)
יש להשתמש במשתנים הבאים (או במחלקות העזר המוגדרות ב-[`src/index.css`](src/index.css)):
- **דגש ראשי:** `var(--accent)` (ברירת מחדל: `#FF5A00`), משני בהיר: `var(--accent-light)` (`#FF7A1A`), ו-`rgba(var(--accent-rgb), <alpha>)`.
- **משטחי רקע:** `var(--bg-primary)`, `var(--bg-secondary)`, `var(--bg-glass)`, `var(--bg-glass-strong)`, `var(--bg-inner)`, `var(--surface-hover)`, `var(--surface-zebra)`.
  - הערה לרקע הקנבס ([`BlueprintBackground.tsx`](src/components/BlueprintBackground.tsx)): יש לנקות עם `clearRect` כדי שכל 12 ערכות הרקע (`DARK_BG_PRESETS` / `LIGHT_BG_PRESETS`) ייראו דרכו, ולגזור את הדגש מ-`accentColor`.
- **טקסטים:** `.txt-primary` (`var(--text-primary)`), `.txt-secondary` (`var(--text-secondary)`), `.txt-muted` (`var(--text-muted)`), `.txt-accent` (`var(--accent)`).
- **מסגרות:** `.border-theme` (`var(--border-subtle)`), `var(--border-strong)`, `var(--border-hover)`.

### צבעים סמנטיים קבועים
| ייעוד | ערך HEX / מחלקת Tailwind | מקור |
|---|---|---|
| טיפול חודשי | `#10b981` (`emerald`) | [`FREQUENCY_META`](src/data/maintenance.ts) |
| טיפול תלת־חודשי | `#eab308` (`yellow` / `amber`) | [`FREQUENCY_META`](src/data/maintenance.ts) |
| טיפול שנתי | `#3b82f6` (`blue`) | [`FREQUENCY_META`](src/data/maintenance.ts) |
| שירות חיצוני / בודק מוסמך | `#a855f7` (`purple`) | [`FREQUENCY_META`](src/data/maintenance.ts) |
| פעולה הרסנית / שגיאה / אזהרה | `text-red-600 dark:text-red-400` | עקביות Light + Dark |
| תיבות תרשים סכמטי (SVG) | `var(--schematic-box-bg)`, `var(--schematic-box-text)`, `var(--schematic-box-muted)` | [`src/index.css`](src/index.css) |

### טוקני הדפסה לטפסי A4 (`DocumentsView`)
לשמירה על ניגודיות הדפסה נקייה בגווני גרפיט/לבן, יש להשתמש בטוקני `--print-*` ולא להמציא גווני אפור חדשים:
- `--print-ink`: `#1f2024`
- `--print-ink-muted`: `#52555e`
- `--print-surface`: `#f7f7f9`
- `--print-header`: `#2a2c32`
- `--print-border`: `#d6d8df`

---

## 3. פונטים וטיפוגרפיה
- **שפת ממשק ראשית:** נקבעת ע"י `--font-sans` (`Heebo` / `Assistant` / `Rubik`). **אסור** להוסיף `font-rubik` או שם פונט קשיח על עמוד שלם (כמו בלוח הטיפולים).
- **מספרים, קודים, מק״טים, תאריכים וטוקנים באנגלית:** להשתמש תמיד ב-`.mono-num` (`direction: ltr; unicode-bidi: isolate; font-family: var(--font-mono); font-variant-numeric: tabular-nums;`).
- **כותרות דפים ראשיות (`<h1>`):**
  ```tsx
  text-2xl font-black tracking-tight txt-primary sm:text-3xl
  ```
- כשמוסיפים או משנים משפחת/משקל פונט, יש לוודא שכל המשקלים בשימוש נטענים ב-[`index.html`](index.html).

---

## 4. גדלים, מרווחים, רדיוסים ומסגרות
- **רדיוסים נשלטים:** לכרטיסים להשתמש ב-`.glass-card` / `.glass-panel` (`--radius-card`); לפקדים, תגים וכפתורים להשתמש ב-`.control-radius` או `rounded-[var(--radius-control)]`. **אין להשתמש ב-`!rounded-*`** על רכיבים שאמורים להגיב להגדרות המשתמש.
- **ריווח דפים:**
  - קונטיינר ראשי בכל View: `space-y-6`.
  - שדות חיפוש/סינון בתוך דפים: `h-9`.
  - כפתורי סגירה `X` במודאלים ובמגירות: `h-8 w-8`.
- **זהות כפתורים אחידה:**
  - פעולה ראשית / טאב פעיל / סינון פעיל: `.btn-racing`.
  - פעולה משנית / פקד לא פעיל / שדה קלט קומפקטי: `.btn-surface`.
- **העדפת CSS חסכוני:** הימנעו מאנימציות `box-shadow` אינסופיות על אלמנטים עם `backdrop-filter: blur(...)`.

---

## 5. ניווט, מעברים, אבטחה וניקיון קוד
- **ניווט והיסטוריה:** שמירה על סנכרון URL Hash (`#home`, `#schedule`, `#faults`, `#equipment`, `#contacts`, `#documents`) ותמיכה ב-`popstate`, כולל איפוס תת-תצוגה (למשל `selectedEquipmentId` ב-[`EquipmentView`](src/components/views/EquipmentView.tsx)) בלחיצה חוזרת על טאב הניווט.
- **תזמון גלילה (`scrollIntoView`):** במעבר מתוצאות חיפוש מהיר לתצוגה עם `.animate-view-enter` (`240ms`), יש להשהות גלילה ל-`260ms` לפחות ולנקות את ה-timer ב-unmount.
- **הגנת PIN:** כל הוספה או עריכה של נתוני אמת (לוחות טיפול, ציוד, תקלות, אנשי קשר, מודולים) חייבת לעבור דרך אימות PIN (`settingsUnlocked` / `verifyPin`).
- **ניקיון זיכרון ומחזור חיים:** כל `setTimeout`, `setInterval`, `requestAnimationFrame` או `addEventListener` חייב ניקוי מפורש ב-cleanup של `useEffect`.
- **אפס קוד מת:** אין להשאיר תיקיות/קומפוננטות ללא שימוש או props שאינם מנוצלים.

---

## 6. משפחות קומפוננטות רוחביות (`src/components/ui/`)
כדי לשמור על אחידות רוחבית (ושינוי במקום אחד שמחיל את הכללים על כל המסכים), כל רכיב UI חדש או קיים ישתמש ב-8 המשפחות שב-[`src/components/ui/index.ts`](src/components/ui/index.ts):

1. **`DataTable`, `TableHead`, `TableHeaderCell`, `TableRow`, `TableCell`** ([`DataTable.tsx`](src/components/ui/DataTable.tsx)) — מקור אמת אחיד לכל הטבלאות באתר (`variant="app"` למסכים ו-`variant="print"` לטפסי A4).
2. **`PageHeader`, `SectionHeader`** ([`PageHeader.tsx`](src/components/ui/PageHeader.tsx)) — כותרות עמוד (`<h1>`), מונים, קו תחתון וכותרות מקטעים (`<h2>`).
3. **`Button`, `IconButton`** ([`Button.tsx`](src/components/ui/Button.tsx)) — כל כפתורי הפעולה (`primary`, `surface`, `danger`, `ghost`) וכפתורי אייקון (`h-7 w-7` / `h-8 w-8`).
4. **`SearchInput`, `FilterChipBar`** ([`FilterControls.tsx`](src/components/ui/FilterControls.tsx)) — שדות חיפוש (`h-9` + ניקוי פנימי) וסרגלי סינון/טאבים.
5. **`FrequencyBadge`, `StatusPill`** ([`StatusBadge.tsx`](src/components/ui/StatusBadge.tsx)) — תגיות תדירות (`subtle`, `vibrant`, `dot`) ותגיות סטטוס/חומרה.
6. **`ModalShell`, `DrawerShell`** ([`OverlayShell.tsx`](src/components/ui/OverlayShell.tsx)) — מעטפת מודאלים ומגירות כולל `Escape`, לחיצה ברקע וכפתור `X` אחיד.
7. **`SurfaceCard`, `EmptyState`, `TelemetryStrip`** ([`Surface.tsx`](src/components/ui/Surface.tsx)) — כרטיסי זכוכית, מצבים ריקים ורצועות מדדים טכניים.
8. **`FormField`, `TextInput`, `SelectInput`, `TextAreaInput`** ([`FormFields.tsx`](src/components/ui/FormFields.tsx)) — שדות קלט ובחירה אחידים הנשלטים ע"י `--radius-control` ו-`--accent`.

כל הרכיבים האלו מקבלים `variant` ו-`className` אופציונליים כדי לאפשר התאמות ממוקדות בלי לשבור את חוזה הטוקנים.

---

## 7. בדיקות חובה לפני סיום כל שינוי
```bash
npm run lint   # בדיקת טיפוסים (tsc --noEmit)
npm test       # בדיקות יחידה (tsx --test src/utils/electrohub.test.ts)
npm run build  # בניית פרודקשן נקייה (vite build)
```

### תצוגה מקדימה חיה אחרי כל תיקון UI
לאחר כל שינוי ממשק או קוד ב-ElectroHub, יש לוודא ששרת הפיתוח המקומי (`npm run dev` בפורט `3000` עם HMR) פועל ברקע, ולפתוח או לרענן את `http://localhost:3000` בחלונית הדפדפן כדי שהמשתמש יראה את השינויים מיידית.
