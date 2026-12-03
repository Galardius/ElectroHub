# ElectroHub v2.5.1

מערכת ניהול ותפעול תחום אלקטרו-מכניקה — היחידה לשירותים טכניים, בית החולים ברזילי (אשקלון).

## טכנולוגיות מרכזיות
- **React 19** + **TypeScript**
- **Vite 8**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Lucide React**

## פקודות פיתוח ובדיקה
- התקנת חבילות: `npm install`
- הפעלת שרת פיתוח (פורט `3000`): `npm run dev`
- בדיקת טיפוסים: `npm run lint`
- הרצת בדיקות יחידה: `npm test`
- בנייה לפרודקשן: `npm run build`
- ניקוי תיקיית `dist`: `npm run clean`

## מבנה הפרויקט
- `src/App.tsx` — שלד הניווט, סנכרון History/Hash, קיצורי מקלדת (`Ctrl+K` / `Esc`), ומודאלים מרכזיים.
- `src/components/BlueprintBackground.tsx` — שכבת רקע CAD אלקטרו-מכנית אינטראקטיבית המסונכרנת לערכת הנושא וצבע הדגש.
- `src/components/TopBar.tsx` — סרגל עליון צף, חיפוש קולי/מהיר, מתג יום/לילה וטאבים נפתחים.
- `src/components/ui/` — 8 משפחות קומפוננטות UI רוחביות (`DataTable`, `PageHeader`, `Button`, `FilterControls`, `StatusBadge`, `OverlayShell`, `Surface`, `FormFields`).
- `src/components/SettingsDrawer.tsx` + `src/components/settings/` — פאנל התאמה אישית מוגן PIN המפוצל לטאבים (`AppearanceTab`, `ModulesTab`, `DataEditorTab`, `SecurityBackupTab`).
- `src/components/views/` — מסכי המערכת ותת-תיקיות ייעודיות (`schedule/`, `equipment/`, `documents/`, וכן `HomeView`, `FaultsView`, `ContactsView`).
- `src/components/modules/` — סימולטורים אינטראקטיביים (`AutoclaveModule`, `HotWaterPumpsModule`, `ModuleModal`).
- `src/data/` — מאגרי נתוני הציוד, לוח הטיפולים, התקלות, אנשי הקשר ותבניות טפסי ה-A4.
- `src/utils/` — מנוע תזמון, מנוע חיפוש, שמירה והתאמת תצוגה (`storage.ts`), חיפוש קולי ובדיקות יחידה.

## הנחיות עבודה ועיצוב
לכללי העיצוב, הטוקנים, הצבעים, הטיפוגרפיה והארכיטקטורה יש לעיין ב-[AGENTS.md](AGENTS.md).
