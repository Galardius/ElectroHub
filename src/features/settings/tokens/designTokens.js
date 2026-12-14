/**
 * ElectroHub — Central Design Tokens Registry (Single Source of Truth)
 *
 * All tokens map 1:1 to CSS Custom Properties consumed across index.html,
 * HomeScreen.css, internalShell.css, scheduleView.css, and tailwind.config.js.
 * Default values reflect the exact live values currently in ElectroHub.
 */

export const DESIGN_TOKENS_STORAGE_KEY = 'electrohub_design_tokens_v1';
export const DESIGN_TOKENS_STYLE_ID = 'eh-design-tokens-override';
export const DESIGN_TOKENS_VERSION = 1;

export const TOKEN_CATEGORIES = [
  {
    id: 'colors',
    title: 'Colors',
    labelHe: 'צבעים',
    description: 'צבעים ראשיים, משניים, רקעים, משטחים, טקסטים והדגשות',
  },
  {
    id: 'typography',
    title: 'Typography',
    labelHe: 'טיפוגרפיה',
    description: 'משפחות פונטים, גדלים, משקלים וגובה שורות',
  },
  {
    id: 'spacing',
    title: 'Spacing',
    labelHe: 'מרווחים',
    description: 'מרווחים פנימיים, חיצוניים וסקאלת ריווח',
  },
  {
    id: 'sizing',
    title: 'Sizing',
    labelHe: 'מידות ורוחבים',
    description: 'מידות רכיבים, גובה פקדים ורוחב אזורי תוכן',
  },
  {
    id: 'radius',
    title: 'Border Radius',
    labelHe: 'עיגול פינות',
    description: 'פינות קונצנטריות לפאנלים, כרטיסים, פקדים וכמוסות',
  },
  {
    id: 'borders',
    title: 'Borders & Dividers',
    labelHe: 'מסגרות וקווי הפרדה',
    description: 'עובי וצבע מסגרות, קווי הפרדה ואלומת הדגשה',
  },
  {
    id: 'shadows',
    title: 'Shadows & Effects',
    labelHe: 'צללים ואפקטים',
    description: 'צללים, עוצמת זוהר, שקיפות משטחים וטשטוש זכוכית',
  },
  {
    id: 'motion',
    title: 'Motion & Animation',
    labelHe: 'תנועה והנפשה',
    description: 'מהירות, משך ועקומות הנפשה למעברים ואינטראקציות',
  },
  {
    id: 'themes',
    title: 'Themes',
    labelHe: 'ערכות נושא (בהיר / כהה)',
    description: 'ניהול נפרד ומדויק של ערכי הטוקנים במצב בהיר ובמצב כהה',
  },
];

export const FONT_FAMILY_OPTIONS = [
  { label: 'Heebo (ברירת מחדל)', value: "'Heebo', sans-serif" },
  { label: 'Play (טכני)', value: "'Play', sans-serif" },
  { label: 'JetBrains Mono (מונוספייס)', value: "'JetBrains Mono', ui-monospace, monospace" },
  { label: 'System UI (מערכת)', value: "system-ui, -apple-system, 'Segoe UI', sans-serif" },
  { label: 'Arial / Helvetica', value: "'Arial', 'Helvetica Neue', sans-serif" },
];

export const FONT_WEIGHT_OPTIONS = [
  { label: '300 — דק (Light)', value: '300' },
  { label: '400 — רגיל (Regular)', value: '400' },
  { label: '500 — בינוני (Medium)', value: '500' },
  { label: '600 — חצי מודגש (SemiBold)', value: '600' },
  { label: '700 — מודגש (Bold)', value: '700' },
  { label: '800 — מודגש מאוד (ExtraBold)', value: '800' },
];

export const EASING_OPTIONS = [
  { label: 'Premium Out (ברירת מחדל)', value: 'cubic-bezier(0.16, 1, 0.3, 1)' },
  { label: 'Snappy UI', value: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  { label: 'Standard Material', value: 'cubic-bezier(0.4, 0, 0.2, 1)' },
  { label: 'Spring Glide', value: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
  { label: 'Ease Out', value: 'ease-out' },
  { label: 'Linear', value: 'linear' },
];

export const SHADOW_PRESETS = {
  card: {
    light: [
      { label: 'ברירת מחדל', value: '0 2px 10px rgba(15, 23, 42, 0.05), 0 8px 24px -10px rgba(15, 23, 42, 0.08)' },
      { label: 'עדין', value: '0 1px 3px rgba(15, 23, 42, 0.06)' },
      { label: 'עמוק', value: '0 10px 28px -8px rgba(15, 23, 42, 0.16), 0 2px 6px rgba(15, 23, 42, 0.06)' },
      { label: 'ללא צל', value: 'none' },
    ],
    dark: [
      { label: 'ברירת מחדל', value: '0 4px 18px rgba(0, 0, 0, 0.34), 0 1px 2px rgba(0, 0, 0, 0.25)' },
      { label: 'עדין', value: '0 2px 8px rgba(0, 0, 0, 0.28)' },
      { label: 'עמוק', value: '0 12px 32px -6px rgba(0, 0, 0, 0.68), 0 2px 8px rgba(0, 0, 0, 0.4)' },
      { label: 'ללא צל', value: 'none' },
    ],
  },
  elevated: {
    light: [
      { label: 'ברירת מחדל', value: '0 12px 32px -8px rgba(15, 23, 42, 0.14), 0 2px 8px rgba(15, 23, 42, 0.06)' },
      { label: 'רך', value: '0 6px 20px -6px rgba(15, 23, 42, 0.10)' },
      { label: 'בולט', value: '0 20px 44px -12px rgba(15, 23, 42, 0.22), 0 4px 12px rgba(15, 23, 42, 0.08)' },
      { label: 'ללא צל', value: 'none' },
    ],
    dark: [
      { label: 'ברירת מחדל', value: '0 16px 40px -10px rgba(0, 0, 0, 0.62), 0 2px 10px rgba(0, 0, 0, 0.35)' },
      { label: 'רך', value: '0 10px 24px -8px rgba(0, 0, 0, 0.45)' },
      { label: 'בולט', value: '0 24px 56px -12px rgba(0, 0, 0, 0.8), 0 4px 16px rgba(0, 0, 0, 0.5)' },
      { label: 'ללא צל', value: 'none' },
    ],
  },
};

export const REACTOR_THEME_PRESETS = {
  core: {
    label: 'ליבת ברזילי',
    code: 'BARZILAI CORE',
    light: {
      '--eh-accent': '#005B9F',
      '--eh-accent-bright': '#0077C8',
      '--eh-external': '#0284C7',
      '--eh-external-bright': '#0EA5E9',
      '--eh-on-accent': '#FFFFFF',
    },
    dark: {
      '--eh-accent': '#56B4FF',
      '--eh-accent-bright': '#88CCFF',
      '--eh-external': '#22D3EE',
      '--eh-external-bright': '#67E8F9',
      '--eh-on-accent': '#080C14',
    },
  },
  plasma: {
    label: 'פלזמה',
    code: 'MAGENTA PLASMA',
    light: {
      '--eh-accent': '#B51E7B',
      '--eh-accent-bright': '#B51E7B',
      '--eh-external': '#006E9C',
      '--eh-external-bright': '#0093C9',
      '--eh-on-accent': '#FFFFFF',
    },
    dark: {
      '--eh-accent': '#F06AB8',
      '--eh-accent-bright': '#F6A0D2',
      '--eh-external': '#38B6E8',
      '--eh-external-bright': '#7FD0F0',
      '--eh-on-accent': '#09090B',
    },
  },
  nebula: {
    label: 'ערפילית',
    code: 'NEBULA DRIFT',
    light: {
      '--eh-accent': '#7E287D',
      '--eh-accent-bright': '#7E287D',
      '--eh-external': '#B51E7B',
      '--eh-external-bright': '#B51E7B',
      '--eh-on-accent': '#FFFFFF',
    },
    dark: {
      '--eh-accent': '#D08BD0',
      '--eh-accent-bright': '#E2B2E2',
      '--eh-external': '#F06AB8',
      '--eh-external-bright': '#F6A0D2',
      '--eh-on-accent': '#09090B',
    },
  },
  orbit: {
    label: 'מסלול עמוק',
    code: 'DEEP ORBIT',
    light: {
      '--eh-accent': '#1C2F85',
      '--eh-accent-bright': '#1C2F85',
      '--eh-external': '#006E9C',
      '--eh-external-bright': '#0093C9',
      '--eh-on-accent': '#FFFFFF',
    },
    dark: {
      '--eh-accent': '#8C9BF0',
      '--eh-accent-bright': '#B4BEF6',
      '--eh-external': '#38B6E8',
      '--eh-external-bright': '#7FD0F0',
      '--eh-on-accent': '#09090B',
    },
  },
  quantum: {
    label: 'שדה קוונטי',
    code: 'QUANTUM FIELD',
    light: {
      '--eh-accent': '#006E9C',
      '--eh-accent-bright': '#0093C9',
      '--eh-external': '#7E287D',
      '--eh-external-bright': '#7E287D',
      '--eh-on-accent': '#FFFFFF',
    },
    dark: {
      '--eh-accent': '#38B6E8',
      '--eh-accent-bright': '#7FD0F0',
      '--eh-external': '#D08BD0',
      '--eh-external-bright': '#E2B2E2',
      '--eh-on-accent': '#09090B',
    },
  },
  fusion: {
    label: 'היתוך',
    code: 'FUSION CORE',
    light: {
      '--eh-accent': '#B51E7B',
      '--eh-accent-bright': '#B51E7B',
      '--eh-external': '#005B9F',
      '--eh-external-bright': '#005B9F',
      '--eh-on-accent': '#FFFFFF',
    },
    dark: {
      '--eh-accent': '#F06AB8',
      '--eh-accent-bright': '#F6A0D2',
      '--eh-external': '#5AA9E6',
      '--eh-external-bright': '#8FC6F0',
      '--eh-on-accent': '#09090B',
    },
  },
};

/**
 * Canonical schema of all editable Design Tokens.
 * `scoped: 'theme'` tokens store independent values under `light` and `dark`.
 * `scoped: 'global'` tokens store a single site-wide value under `global`.
 */
export const DESIGN_TOKEN_SCHEMA = [
  // ===================== COLORS =====================
  {
    id: '--eh-accent',
    category: 'colors',
    scoped: 'theme',
    isThemeAccent: true,
    label: 'צבע הדגשה ראשי',
    description: 'כפתורים ראשיים, עמוד פעיל, פוקוס והדגשות מרכזיות',
    control: 'color',
    aliases: {
      light: ['--eh-accent-deep'],
      dark: ['--eh-accent-deep'],
    },
    defaults: { light: '#005B9F', dark: '#56B4FF' },
  },
  {
    id: '--eh-accent-bright',
    category: 'colors',
    scoped: 'theme',
    isThemeAccent: true,
    label: 'הדגשה ראשית בהירה',
    description: 'מצבי ריחוף, הילה והדגשות מודגשות',
    control: 'color',
    defaults: { light: '#0077C8', dark: '#88CCFF' },
  },
  {
    id: '--eh-external',
    category: 'colors',
    scoped: 'theme',
    isThemeAccent: true,
    label: 'צבע משני / אנרגיה',
    description: 'קווי אנרגיה, מדדי שירות חיצוני והדגשה משנית',
    control: 'color',
    aliases: {
      light: ['--eh-energy', '--eh-external-deep'],
      dark: ['--eh-energy', '--eh-external-deep'],
    },
    defaults: { light: '#0284C7', dark: '#22D3EE' },
  },
  {
    id: '--eh-external-bright',
    category: 'colors',
    scoped: 'theme',
    isThemeAccent: true,
    label: 'צבע משני בהיר',
    description: 'הארה משנית ותגי דגש',
    control: 'color',
    defaults: { light: '#0EA5E9', dark: '#67E8F9' },
  },
  {
    id: '--eh-on-accent',
    category: 'colors',
    scoped: 'theme',
    isThemeAccent: true,
    label: 'טקסט על צבע הדגשה',
    description: 'צבע טקסט וסימנים על רקע הדגשה ראשי',
    control: 'color',
    defaults: { light: '#FFFFFF', dark: '#080C14' },
  },
  {
    id: '--eh-bg-primary',
    category: 'colors',
    scoped: 'theme',
    label: 'רקע ראשי (Canvas)',
    description: 'צבע הרקע הכללי של האתר',
    control: 'color',
    aliases: {
      light: ['--eh-light-bg'],
      dark: ['--eh-dark-bg'],
    },
    defaults: { light: '#F2F5FA', dark: '#080C14' },
  },
  {
    id: '--eh-bg-secondary',
    category: 'colors',
    scoped: 'theme',
    label: 'רקע משני',
    description: 'רקע לסרגלים, פקדים מקובצים ורכיבים משוקעים',
    control: 'color',
    aliases: {
      light: ['--eh-light-bg-secondary'],
      dark: ['--eh-dark-bg-secondary'],
    },
    defaults: { light: '#E8EEF6', dark: '#0D131E' },
  },
  {
    id: '--eh-surface-card',
    category: 'colors',
    scoped: 'theme',
    label: 'משטח כרטיסים',
    description: 'רקע כרטיסים, פאנלים ושדות קלט',
    control: 'color',
    aliases: {
      light: ['--eh-light-card', '--eh-card'],
      dark: ['--eh-dark-card', '--eh-card'],
    },
    defaults: { light: '#FFFFFF', dark: '#111925' },
  },
  {
    id: '--eh-surface-elevated',
    category: 'colors',
    scoped: 'theme',
    label: 'משטח מוגבה (Hover / Popover)',
    description: 'משטח כרטיסים מוגבהים, תפריטים צפים ומצבי ריחוף',
    control: 'color',
    aliases: {
      light: ['--eh-light-card-high'],
      dark: ['--eh-dark-card-high'],
    },
    defaults: { light: '#F7FAFD', dark: '#161F2E' },
  },
  {
    id: '--eh-text-primary',
    category: 'colors',
    scoped: 'theme',
    label: 'טקסט ראשי',
    description: 'כותרות, תוויות מרכזיות ותוכן ראשי',
    control: 'color',
    aliases: {
      light: ['--eh-light-text'],
      dark: ['--eh-dark-text'],
    },
    defaults: { light: '#0F172A', dark: '#F1F5F9' },
  },
  {
    id: '--eh-text-secondary',
    category: 'colors',
    scoped: 'theme',
    label: 'טקסט משני',
    description: 'כותרות משנה, תיאורים וטקסט עזר',
    control: 'color',
    aliases: {
      light: ['--eh-light-text-muted'],
      dark: ['--eh-dark-text-muted'],
    },
    defaults: { light: '#42526B', dark: '#A3B3C6' },
  },
  {
    id: '--eh-cal-dot-monthly',
    category: 'colors',
    scoped: 'theme',
    label: 'סמנטי — טיפול חודשי',
    description: 'צבע חיווי לטיפולים חודשיים בלוח הטיפולים',
    control: 'color',
    defaults: { light: '#10B981', dark: '#34D399' },
  },
  {
    id: '--eh-cal-dot-quarterly',
    category: 'colors',
    scoped: 'theme',
    label: 'סמנטי — טיפול רבעוני',
    description: 'צבע חיווי לטיפולים רבעוניים',
    control: 'color',
    defaults: { light: '#F97316', dark: '#FB923C' },
  },
  {
    id: '--eh-cal-dot-annual',
    category: 'colors',
    scoped: 'theme',
    label: 'סמנטי — טיפול שנתי',
    description: 'צבע חיווי לטיפולים שנתיים',
    control: 'color',
    defaults: { light: '#3B82F6', dark: '#60A5FA' },
  },
  {
    id: '--eh-cal-dot-external',
    category: 'colors',
    scoped: 'theme',
    label: 'סמנטי — גורם חיצוני',
    description: 'צבע חיווי לבדיקות ושירות חיצוני',
    control: 'color',
    defaults: { light: '#A855F7', dark: '#C084FC' },
  },

  // ===================== TYPOGRAPHY =====================
  {
    id: '--eh-font-sans',
    category: 'typography',
    scoped: 'global',
    label: 'פונט ראשי (עברית וממשק)',
    description: 'משפחת הפונטים הראשית לכל הכותרות, הניווט וטקסט הגוף',
    control: 'font',
    options: FONT_FAMILY_OPTIONS,
    defaultValue: "'Heebo', sans-serif",
  },
  {
    id: '--eh-font-tech',
    category: 'typography',
    scoped: 'global',
    label: 'פונט טכני (מדדים ומותג)',
    description: 'משפחת פונטים למדדי טלמטריה, תאריכים ומספרים',
    control: 'font',
    options: FONT_FAMILY_OPTIONS,
    defaultValue: "'Play', sans-serif",
  },
  {
    id: '--eh-font-mono',
    category: 'typography',
    scoped: 'global',
    label: 'פונט מונוספייס (קוד וטלפונים)',
    description: 'מספרים סידוריים, טלפונים וקיצורי מקלדת',
    control: 'font',
    options: FONT_FAMILY_OPTIONS,
    defaultValue: "'JetBrains Mono', ui-monospace, monospace",
  },
  {
    id: '--eh-font-size-base',
    category: 'typography',
    scoped: 'global',
    label: 'גודל טקסט בסיסי',
    description: 'גודל הגופן של תוכן גוף, שדות קלט וכרטיסים',
    control: 'length',
    unit: 'px',
    min: 12,
    max: 18,
    step: 0.5,
    defaultValue: '14px',
  },
  {
    id: '--eh-font-size-title',
    category: 'typography',
    scoped: 'global',
    label: 'גודל כותרת עמוד',
    description: 'גודל הכותרות הראשיות בראש כל עמוד',
    control: 'length',
    unit: 'px',
    min: 18,
    max: 34,
    step: 1,
    defaultValue: '24px',
  },
  {
    id: '--eh-font-size-section',
    category: 'typography',
    scoped: 'global',
    label: 'גודל כותרת משנה',
    description: 'כותרות מקטעים וכרטיסי ניווט',
    control: 'length',
    unit: 'px',
    min: 14,
    max: 24,
    step: 0.5,
    defaultValue: '17.5px',
  },
  {
    id: '--eh-font-size-label',
    category: 'typography',
    scoped: 'global',
    label: 'גודל תוויות ופס ניווט',
    description: 'גודל טקסט בפס הניווט המרכזי, כפתורים ותגיות',
    control: 'length',
    unit: 'px',
    min: 11,
    max: 17,
    step: 0.5,
    defaultValue: '14px',
  },
  {
    id: '--eh-font-weight-regular',
    category: 'typography',
    scoped: 'global',
    label: 'משקל טקסט רגיל',
    description: 'משקל ברירת המחדל לפסקאות ותיאורים',
    control: 'weight',
    options: FONT_WEIGHT_OPTIONS,
    defaultValue: '400',
  },
  {
    id: '--eh-font-weight-medium',
    category: 'typography',
    scoped: 'global',
    label: 'משקל בינוני (ניווט וכפתורים)',
    description: 'משקל ללשוניות ניווט, תוויות וכפתורים משניים',
    control: 'weight',
    options: FONT_WEIGHT_OPTIONS,
    defaultValue: '500',
  },
  {
    id: '--eh-font-weight-bold',
    category: 'typography',
    scoped: 'global',
    label: 'משקל כותרות והדגשות',
    description: 'משקל לכותרות עמודים, כרטיסים ופעיל',
    control: 'weight',
    options: FONT_WEIGHT_OPTIONS,
    defaultValue: '600',
  },
  {
    id: '--eh-line-height-body',
    category: 'typography',
    scoped: 'global',
    label: 'גובה שורה — גוף טקסט',
    description: 'יחס גובה שורה לטקסט קריא',
    control: 'number',
    unit: '',
    min: 1.2,
    max: 2.0,
    step: 0.05,
    defaultValue: '1.5',
  },
  {
    id: '--eh-line-height-heading',
    category: 'typography',
    scoped: 'global',
    label: 'גובה שורה — כותרות',
    description: 'יחס גובה שורה לכותרות',
    control: 'number',
    unit: '',
    min: 1.05,
    max: 1.6,
    step: 0.05,
    defaultValue: '1.25',
  },

  // ===================== SPACING =====================
  {
    id: '--eh-space-2',
    category: 'spacing',
    scoped: 'global',
    label: 'ריווח צפוף (Space 2)',
    description: 'ריווח בין פריטים צמודים ופקדים קומפקטיים',
    control: 'length',
    unit: 'px',
    min: 4,
    max: 16,
    step: 1,
    defaultValue: '8px',
  },
  {
    id: '--eh-space-3',
    category: 'spacing',
    scoped: 'global',
    label: 'ריווח בסיסי (Space 3)',
    description: 'מרווח פנימי בפקדים ורשימות',
    control: 'length',
    unit: 'px',
    min: 6,
    max: 24,
    step: 1,
    defaultValue: '12px',
  },
  {
    id: '--eh-space-4',
    category: 'spacing',
    scoped: 'global',
    label: 'ריווח סטנדרטי (Space 4)',
    description: 'ריווח גריד ורכיבים בממשק',
    control: 'length',
    unit: 'px',
    min: 8,
    max: 32,
    step: 1,
    defaultValue: '16px',
  },
  {
    id: '--eh-space-5',
    category: 'spacing',
    scoped: 'global',
    label: 'ריווח מקטעים (Section Gap)',
    description: 'מרווח אנכי בין מקטעים בתוך כל עמוד',
    control: 'length',
    unit: 'px',
    min: 10,
    max: 40,
    step: 2,
    aliases: { global: ['--eh-section-gap'] },
    defaultValue: '20px',
  },
  {
    id: '--eh-card-padding',
    category: 'spacing',
    scoped: 'global',
    label: 'ריווח פנימי בכרטיסים',
    description: 'Padding פנימי של כרטיסי מידע וכרטיסי הבית',
    control: 'length',
    unit: 'px',
    min: 10,
    max: 34,
    step: 1,
    defaultValue: '20px',
  },
  {
    id: '--eh-page-gutter',
    category: 'spacing',
    scoped: 'global',
    label: 'שוליים צדדיים לעמוד (Gutter)',
    description: 'ריווח אופקי מקצוות המסך אל תוכן האתר',
    control: 'length',
    unit: 'px',
    min: 12,
    max: 64,
    step: 2,
    defaultValue: '24px',
  },

  // ===================== SIZING =====================
  {
    id: '--eh-max-width',
    category: 'sizing',
    scoped: 'global',
    label: 'רוחב מרבי לאזור התוכן',
    description: 'רוחב המקסימום של מעטפת העמודים במסכים רחבים',
    control: 'length',
    unit: 'px',
    min: 1040,
    max: 1920,
    step: 20,
    defaultValue: '1600px',
  },
  {
    id: '--eh-search-max-width',
    category: 'sizing',
    scoped: 'global',
    label: 'רוחב מרבי לשורת החיפוש',
    description: 'רוחב שורת החיפוש הראשית במעטפת האתר',
    control: 'length',
    unit: 'px',
    min: 380,
    max: 920,
    step: 10,
    defaultValue: '650px',
  },
  {
    id: '--eh-nav-height',
    category: 'sizing',
    scoped: 'global',
    label: 'גובה פס הניווט הצף',
    description: 'גובה הכמוסה המרכזית של הניווט',
    control: 'length',
    unit: 'px',
    min: 36,
    max: 60,
    step: 1,
    defaultValue: '44px',
  },
  {
    id: '--eh-search-height',
    category: 'sizing',
    scoped: 'global',
    label: 'גובה שורת החיפוש',
    description: 'גובה שדה החיפוש הגלובלי',
    control: 'length',
    unit: 'px',
    min: 38,
    max: 60,
    step: 1,
    defaultValue: '48px',
  },
  {
    id: '--eh-control-height',
    category: 'sizing',
    scoped: 'global',
    label: 'גובה כפתורים ופקדים',
    description: 'גובה מינימלי לכפתורים, שדות קלט ותגי טלפון',
    control: 'length',
    unit: 'px',
    min: 32,
    max: 52,
    step: 1,
    defaultValue: '40px',
  },
  {
    id: '--eh-pod-min-height',
    category: 'sizing',
    scoped: 'global',
    label: 'גובה מינימלי לכרטיסי הבית',
    description: 'גובה ששת כרטיסי הניווט בעמוד הבית',
    control: 'length',
    unit: 'px',
    min: 100,
    max: 185,
    step: 2,
    defaultValue: '134px',
  },

  // ===================== BORDER RADIUS =====================
  {
    id: '--eh-radius-outer',
    category: 'radius',
    scoped: 'global',
    label: 'עיגול פינות חיצוני (Panels)',
    description: 'מעטפות חיצוניות, מגירות ולוחות מרכזיים',
    control: 'length',
    unit: 'px',
    min: 0,
    max: 28,
    step: 1,
    defaultValue: '16px',
  },
  {
    id: '--eh-radius-inner',
    category: 'radius',
    scoped: 'global',
    label: 'עיגול פינות כרטיסים (Cards)',
    description: 'כרטיסי תוכן, כרטיסי הבית ותיבות משנה',
    control: 'length',
    unit: 'px',
    min: 0,
    max: 26,
    step: 1,
    defaultValue: '14px',
  },
  {
    id: '--eh-radius-control',
    category: 'radius',
    scoped: 'global',
    label: 'עיגול פינות פקדים (Inputs)',
    description: 'שדות חיפוש, קבוצות בורר ותפריטים',
    control: 'length',
    unit: 'px',
    min: 0,
    max: 22,
    step: 1,
    defaultValue: '12px',
  },
  {
    id: '--eh-radius-btn',
    category: 'radius',
    scoped: 'global',
    label: 'עיגול פינות כפתורים',
    description: 'כפתורי פעולה, שבבי טלפון ותגים',
    control: 'length',
    unit: 'px',
    min: 0,
    max: 24,
    step: 1,
    defaultValue: '10px',
  },
  {
    id: '--eh-radius-pill',
    category: 'radius',
    scoped: 'global',
    label: 'עיגול כמוסות (Nav & Search)',
    description: 'פס הניווט הצף ושורת החיפוש המעוגלת',
    control: 'length',
    unit: 'px',
    min: 8,
    max: 9999,
    step: 2,
    sliderMax: 40,
    defaultValue: '9999px',
  },

  // ===================== BORDERS & DIVIDERS =====================
  {
    id: '--eh-border-width',
    category: 'borders',
    scoped: 'global',
    label: 'עובי מסגרות',
    description: 'עובי קווי המסגרת של כרטיסים, פקדים ופס הניווט',
    control: 'length',
    unit: 'px',
    min: 0,
    max: 3,
    step: 0.5,
    defaultValue: '1px',
  },
  {
    id: '--eh-border-subtle',
    category: 'borders',
    scoped: 'theme',
    label: 'צבע מסגרת מוגדרת',
    description: 'מסגרות כרטיסים, שדות קלט וכפתורים משניים',
    control: 'color',
    aliases: {
      light: ['--eh-light-border'],
      dark: ['--eh-dark-border'],
    },
    defaults: { light: '#CBD6E4', dark: '#253448' },
  },
  {
    id: '--eh-border',
    category: 'borders',
    scoped: 'theme',
    label: 'מסגרת קו דק (Hairline)',
    description: 'מסגרות עדינות ושקופות למחצה וקווי הפרדה פנימיים',
    control: 'color-alpha',
    aliases: {
      light: ['--eh-hairline-light'],
      dark: ['--eh-hairline-dark'],
    },
    defaults: { light: 'rgba(15, 23, 42, 0.12)', dark: 'rgba(148, 163, 184, 0.16)' },
  },
  {
    id: '--eh-divider-height',
    category: 'borders',
    scoped: 'global',
    label: 'עובי קו הפרדה (Divider)',
    description: 'גובה קווי ההפרדה הגלובליים בין מקטעים',
    control: 'length',
    unit: 'px',
    min: 1,
    max: 4,
    step: 1,
    defaultValue: '1px',
  },
  {
    id: '--eh-divider-opacity',
    category: 'borders',
    scoped: 'global',
    label: 'אטימות קו הפרדה',
    description: 'רמת הנראות של קווי ההפרדה',
    control: 'number',
    unit: '',
    min: 0.1,
    max: 1,
    step: 0.05,
    defaultValue: '0.7',
  },
  {
    id: '--eh-divider-beam-width',
    category: 'borders',
    scoped: 'global',
    label: 'רוחב אלומת הדגשה בקו הפרדה',
    description: 'אחוז רוחב אלומת האור בקווי הפרדה מונפשים',
    control: 'length',
    unit: '%',
    min: 10,
    max: 60,
    step: 2,
    defaultValue: '24%',
  },

  // ===================== SHADOWS & EFFECTS =====================
  {
    id: '--eh-shadow-card',
    category: 'shadows',
    scoped: 'theme',
    label: 'צל כרטיסים',
    description: 'הצללה סטנדרטית לכרטיסים ושדות קלט',
    control: 'shadow',
    presetKey: 'card',
    defaults: {
      light: '0 2px 10px rgba(15, 23, 42, 0.05), 0 8px 24px -10px rgba(15, 23, 42, 0.08)',
      dark: '0 4px 18px rgba(0, 0, 0, 0.34), 0 1px 2px rgba(0, 0, 0, 0.25)',
    },
  },
  {
    id: '--eh-shadow-elevated',
    category: 'shadows',
    scoped: 'theme',
    label: 'צל אלמנטים צפים ומוגבהים',
    description: 'פס הניווט הצף, תפריטים נפתחים וכרטיסים בריחוף',
    control: 'shadow',
    presetKey: 'elevated',
    defaults: {
      light: '0 12px 32px -8px rgba(15, 23, 42, 0.14), 0 2px 8px rgba(15, 23, 42, 0.06)',
      dark: '0 16px 40px -10px rgba(0, 0, 0, 0.62), 0 2px 10px rgba(0, 0, 0, 0.35)',
    },
  },
  {
    id: '--eh-glass-bg',
    category: 'shadows',
    scoped: 'theme',
    label: 'משטח זכוכית (Glass Surface)',
    description: 'רקע שקוף למחצה לפס הניווט הצף ושורת החיפוש',
    control: 'color-alpha',
    defaults: {
      light: 'rgba(255, 255, 255, 0.78)',
      dark: 'rgba(17, 25, 37, 0.76)',
    },
  },
  {
    id: '--eh-glass-blur',
    category: 'shadows',
    scoped: 'global',
    label: 'עוצמת טשטוש זכוכית (Blur)',
    description: 'רדיוס backdrop-filter לפס הניווט, שורת החיפוש וכרטיסים',
    control: 'length',
    unit: 'px',
    min: 0,
    max: 32,
    step: 1,
    defaultValue: '14px',
  },
  {
    id: '--eh-surface-opacity',
    category: 'shadows',
    scoped: 'global',
    label: 'שקיפות אפקטי רקע',
    description: 'עוצמת הרשת ההנדסית וההילה הסביבתית',
    control: 'number',
    unit: '',
    min: 0,
    max: 1,
    step: 0.05,
    defaultValue: '1',
  },
  {
    id: '--eh-glow-strength',
    category: 'shadows',
    scoped: 'global',
    label: 'עוצמת זוהר הדגשה (Glow)',
    description: 'מכפיל לזוהר סביב לשונית פעילה והריאקטור המרכזי',
    control: 'number',
    unit: '',
    min: 0,
    max: 1.5,
    step: 0.1,
    defaultValue: '0.85',
  },

  // ===================== MOTION & ANIMATION =====================
  {
    id: '--eh-dur-fast',
    category: 'motion',
    scoped: 'global',
    label: 'משך מעבר מהיר (Fast)',
    description: 'לחיצות כפתור ושינויי צבע מיידיים',
    control: 'duration',
    unit: 'ms',
    min: 0,
    max: 400,
    step: 10,
    defaultValue: '140ms',
  },
  {
    id: '--eh-dur-hover',
    category: 'motion',
    scoped: 'global',
    label: 'משך ריחוף (Hover)',
    description: 'ריחוף מעל כרטיסים, לשוניות וכפתורים',
    control: 'duration',
    unit: 'ms',
    min: 0,
    max: 500,
    step: 10,
    defaultValue: '220ms',
  },
  {
    id: '--eh-dur-ui',
    category: 'motion',
    scoped: 'global',
    label: 'משך מעבר עמוד ו-UI',
    description: 'מעברי עמודים ותנועת מחוון הניווט הפעיל',
    control: 'duration',
    unit: 'ms',
    min: 0,
    max: 700,
    step: 10,
    defaultValue: '300ms',
  },
  {
    id: '--eh-dur-hud',
    category: 'motion',
    scoped: 'global',
    label: 'משך הנפשת HUD',
    description: 'מעברי ליבת הריאקטור והתצוגות המקדימות',
    control: 'duration',
    unit: 'ms',
    min: 0,
    max: 900,
    step: 20,
    defaultValue: '420ms',
  },
  {
    id: '--eh-ease-premium',
    category: 'motion',
    scoped: 'global',
    label: 'עקומת הנפשה (Easing)',
    description: 'עקומת ההאצה וההאטה של המעברים במערכת',
    control: 'easing',
    options: EASING_OPTIONS,
    defaultValue: 'cubic-bezier(0.16, 1, 0.3, 1)',
  },
  {
    id: '--eh-divider-beam-speed',
    category: 'motion',
    scoped: 'global',
    label: 'מהירות אלומת קו הפרדה',
    description: 'משך מחזור מלא של אלומת האור (בשניות)',
    control: 'duration',
    unit: 's',
    min: 1,
    max: 15,
    step: 0.5,
    defaultValue: '5s',
  },
];

export const TOKEN_MAP = Object.fromEntries(DESIGN_TOKEN_SCHEMA.map((t) => [t.id, t]));

/**
 * Returns the baseline default token state matching ElectroHub's built-in design system.
 */
export function createDefaultTokenState() {
  const global = {};
  const light = {};
  const dark = {};
  for (const def of DESIGN_TOKEN_SCHEMA) {
    if (def.scoped === 'global') {
      global[def.id] = def.defaultValue;
    } else {
      light[def.id] = def.defaults.light;
      dark[def.id] = def.defaults.dark;
    }
  }
  return {
    version: DESIGN_TOKENS_VERSION,
    global,
    light,
    dark,
  };
}

/**
 * Returns the effective default value for a token, taking the active Reactor color preset
 * into account for accent tokens so defaults mirror what's actually rendered on screen.
 */
export function getEffectiveDefaultValue(tokenId, scope = 'global', activeColorTheme = 'core') {
  const def = TOKEN_MAP[tokenId];
  if (!def) return '';
  if (def.scoped === 'global') return def.defaultValue;
  const mode = scope === 'dark' ? 'dark' : 'light';
  if (def.isThemeAccent && REACTOR_THEME_PRESETS[activeColorTheme]?.[mode]?.[tokenId]) {
    return REACTOR_THEME_PRESETS[activeColorTheme][mode][tokenId];
  }
  return def.defaults[mode];
}

const FORBIDDEN_CSS_PATTERN = /[;{}<>]|url\s*\(|expression\s*\(|@import|javascript:/i;

/**
 * Sanitizes a single token value against CSS injection and invalid formats.
 * Returns normalized string value, or null if invalid.
 */
export function sanitizeTokenValue(tokenDef, rawValue) {
  if (!tokenDef || rawValue === undefined || rawValue === null) return null;
  const str = String(rawValue).trim();
  if (!str || str.length > 220 || FORBIDDEN_CSS_PATTERN.test(str)) {
    return null;
  }

  switch (tokenDef.control) {
    case 'color': {
      if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(str)) return str;
      if (/^(rgb|rgba|hsl|hsla)\([0-9.,%\s/+-]+\)$/i.test(str)) return str;
      return null;
    }
    case 'color-alpha': {
      if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(str)) return str;
      if (/^(rgb|rgba|hsl|hsla)\([0-9.,%\s/+-]+\)$/i.test(str)) return str;
      return null;
    }
    case 'length':
    case 'duration': {
      if (/^-?\d+(\.\d+)?(px|rem|em|%|vh|vw|ms|s)$/.test(str)) return str;
      if (/^clamp\([0-9a-zA-Z.,%\s+-]+\)$/.test(str)) return str;
      if (str === '0') return `0${tokenDef.unit || 'px'}`;
      return null;
    }
    case 'number': {
      const n = Number(str);
      if (!Number.isFinite(n)) return null;
      return String(n);
    }
    case 'weight': {
      const n = Number(str);
      if (!Number.isFinite(n) || n < 100 || n > 900) return null;
      return String(Math.round(n));
    }
    case 'font': {
      if (/^[a-zA-Z0-9\s'",\-_]+$/.test(str)) return str;
      return null;
    }
    case 'easing': {
      if (/^(linear|ease|ease-in|ease-out|ease-in-out)$/.test(str)) return str;
      if (/^cubic-bezier\(\s*-?\d*\.?\d+\s*,\s*-?\d*\.?\d+\s*,\s*-?\d*\.?\d+\s*,\s*-?\d*\.?\d+\s*\)$/.test(str)) {
        return str;
      }
      return null;
    }
    case 'shadow': {
      if (str === 'none') return 'none';
      if (/^[0-9a-zA-Z#(),.\s%-]+$/.test(str)) return str;
      return null;
    }
    default:
      return str;
  }
}

/**
 * Normalizes a partial or full token state into a clean overrides-only payload
 * (storing only values that differ from defaults, or full state merged with defaults).
 */
export function mergeWithDefaults(partialState, activeColorTheme = 'core') {
  const base = createDefaultTokenState();
  // Apply active preset defaults to base light/dark accent tokens
  const preset = REACTOR_THEME_PRESETS[activeColorTheme] || REACTOR_THEME_PRESETS.core;
  Object.assign(base.light, preset.light);
  Object.assign(base.dark, preset.dark);

  if (!partialState || typeof partialState !== 'object') return base;

  const scopes = ['global', 'light', 'dark'];
  for (const scope of scopes) {
    const src = partialState[scope];
    if (!src || typeof src !== 'object') continue;
    for (const [tokenId, rawVal] of Object.entries(src)) {
      const def = TOKEN_MAP[tokenId];
      if (!def) continue;
      if (scope === 'global' && def.scoped !== 'global') continue;
      if (scope !== 'global' && def.scoped !== 'theme') continue;
      const clean = sanitizeTokenValue(def, rawVal);
      if (clean !== null) {
        base[scope][tokenId] = clean;
      }
    }
  }
  return base;
}

/**
 * Extracts only the custom overrides relative to the active color theme defaults.
 */
export function extractOverrides(state, activeColorTheme = 'core') {
  const overrides = {
    version: DESIGN_TOKENS_VERSION,
    global: {},
    light: {},
    dark: {},
  };

  for (const def of DESIGN_TOKEN_SCHEMA) {
    if (def.scoped === 'global') {
      const val = state?.global?.[def.id];
      if (val !== undefined && val !== def.defaultValue) {
        overrides.global[def.id] = val;
      }
    } else {
      for (const mode of ['light', 'dark']) {
        const val = state?.[mode]?.[def.id];
        const baseline = getEffectiveDefaultValue(def.id, mode, activeColorTheme);
        if (val !== undefined && val !== baseline) {
          overrides[mode][def.id] = val;
        }
      }
    }
  }
  return overrides;
}

export function countModifiedTokens(state, activeColorTheme = 'core') {
  const ov = extractOverrides(state, activeColorTheme);
  return (
    Object.keys(ov.global).length +
    Object.keys(ov.light).length +
    Object.keys(ov.dark).length
  );
}

/**
 * Builds the single authoritative CSS text injected into <style id="eh-design-tokens-override">.
 * Emits CSS Custom Properties only for overridden tokens (plus their synchronized aliases)
 * so default theme presets work natively while custom overrides win globally with zero duplication.
 */
export function buildTokenCssText(state, activeColorTheme = 'core') {
  const ov = extractOverrides(state, activeColorTheme);
  const globalLines = [];
  const lightLines = [];
  const lightAccentLines = [];
  const darkLines = [];
  const darkAccentLines = [];

  for (const [tokenId, value] of Object.entries(ov.global)) {
    const def = TOKEN_MAP[tokenId];
    if (!def) continue;
    globalLines.push(`  ${tokenId}: ${value};`);
    for (const alias of def.aliases?.global || []) {
      globalLines.push(`  ${alias}: ${value};`);
    }
  }

  for (const [tokenId, value] of Object.entries(ov.light)) {
    const def = TOKEN_MAP[tokenId];
    if (!def) continue;
    const bucket = def.isThemeAccent ? lightAccentLines : lightLines;
    bucket.push(`  ${tokenId}: ${value};`);
    for (const alias of def.aliases?.light || []) {
      bucket.push(`  ${alias}: ${value};`);
    }
  }

  for (const [tokenId, value] of Object.entries(ov.dark)) {
    const def = TOKEN_MAP[tokenId];
    if (!def) continue;
    const bucket = def.isThemeAccent ? darkAccentLines : darkLines;
    bucket.push(`  ${tokenId}: ${value};`);
    for (const alias of def.aliases?.dark || []) {
      bucket.push(`  ${alias}: ${value};`);
    }
  }

  const blocks = [];
  if (globalLines.length || lightLines.length) {
    blocks.push(`html:root {\n${[...globalLines, ...lightLines].join('\n')}\n}`);
  }
  if (lightAccentLines.length) {
    blocks.push(`html:root, html:root[data-eh-theme] {\n${lightAccentLines.join('\n')}\n}`);
  }
  if (darkLines.length) {
    blocks.push(`html.dark:root {\n${darkLines.join('\n')}\n}`);
  }
  if (darkAccentLines.length) {
    blocks.push(`html.dark:root, html.dark:root[data-eh-theme] {\n${darkAccentLines.join('\n')}\n}`);
  }

  return blocks.join('\n\n');
}

export function getActiveColorThemeId() {
  if (typeof document === 'undefined') return 'core';
  return document.documentElement.getAttribute('data-eh-theme') || 'core';
}

export function loadStoredTokenOverrides() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(DESIGN_TOKENS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function loadCommittedTokenState(activeColorTheme = getActiveColorThemeId()) {
  const stored = loadStoredTokenOverrides();
  return mergeWithDefaults(stored, activeColorTheme);
}

export function applyTokenStateToDom(state, activeColorTheme = getActiveColorThemeId()) {
  if (typeof document === 'undefined') return;
  let styleEl = document.getElementById(DESIGN_TOKENS_STYLE_ID);
  const cssText = buildTokenCssText(state, activeColorTheme);

  if (!cssText) {
    if (styleEl) styleEl.textContent = '';
    return;
  }

  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = DESIGN_TOKENS_STYLE_ID;
  }
  styleEl.textContent = cssText;
  // Keep override stylesheet last in <head> so it always wins over Vite-injected styles
  document.head.appendChild(styleEl);

  // Keep browser chrome theme-color meta synced with active primary background
  const isDark = document.documentElement.classList.contains('dark');
  const bg = state?.[isDark ? 'dark' : 'light']?.['--eh-bg-primary'];
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme && bg) {
    metaTheme.setAttribute('content', bg);
  }
}

export function applyCommittedTokensOnBoot() {
  const activeColorTheme = getActiveColorThemeId();
  const committed = loadCommittedTokenState(activeColorTheme);
  applyTokenStateToDom(committed, activeColorTheme);
  return committed;
}

export function saveTokenState(state, activeColorTheme = getActiveColorThemeId()) {
  const overrides = extractOverrides(state, activeColorTheme);
  const hasAny =
    Object.keys(overrides.global).length > 0 ||
    Object.keys(overrides.light).length > 0 ||
    Object.keys(overrides.dark).length > 0;

  if (typeof window !== 'undefined') {
    try {
      if (hasAny) {
        window.localStorage.setItem(DESIGN_TOKENS_STORAGE_KEY, JSON.stringify(overrides));
      } else {
        window.localStorage.removeItem(DESIGN_TOKENS_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }
  applyTokenStateToDom(state, activeColorTheme);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('eh-tokens-updated', { detail: { state } }));
  }
  return overrides;
}

export function exportTokenStateToJson(state, activeColorTheme = getActiveColorThemeId()) {
  return JSON.stringify(
    {
      schema: 'electrohub-design-tokens',
      version: DESIGN_TOKENS_VERSION,
      exportedAt: new Date().toISOString(),
      activeColorTheme,
      global: state.global,
      light: state.light,
      dark: state.dark,
    },
    null,
    2
  );
}

/**
 * Validates and parses an imported JSON token bundle.
 * Returns { ok: true, state, appliedCount, ignoredCount } or { ok: false, error }.
 */
export function parseImportedTokenJson(rawText, activeColorTheme = getActiveColorThemeId()) {
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'קובץ JSON אינו תקין — בדוק את התחביר ונסה שנית.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'מבנה ה-JSON חייב להיות אובייקט הכולל global / light / dark.' };
  }

  if (!parsed.global && !parsed.light && !parsed.dark) {
    return { ok: false, error: 'לא נמצאו מפתחות טוקנים מוכרים (global, light או dark).' };
  }

  let appliedCount = 0;
  let ignoredCount = 0;
  const cleanPayload = { global: {}, light: {}, dark: {} };

  for (const scope of ['global', 'light', 'dark']) {
    const bucket = parsed[scope];
    if (!bucket || typeof bucket !== 'object') continue;
    for (const [tokenId, rawVal] of Object.entries(bucket)) {
      const def = TOKEN_MAP[tokenId];
      if (!def) {
        ignoredCount++;
        continue;
      }
      if ((scope === 'global' && def.scoped !== 'global') || (scope !== 'global' && def.scoped !== 'theme')) {
        ignoredCount++;
        continue;
      }
      const sanitized = sanitizeTokenValue(def, rawVal);
      if (sanitized === null) {
        ignoredCount++;
        continue;
      }
      cleanPayload[scope][tokenId] = sanitized;
      appliedCount++;
    }
  }

  if (appliedCount === 0) {
    return { ok: false, error: 'לא נמצאו ערכי טוקנים תקינים לייבוא.' };
  }

  const nextState = mergeWithDefaults(cleanPayload, activeColorTheme);
  return {
    ok: true,
    state: nextState,
    appliedCount,
    ignoredCount,
  };
}

/**
 * Utility helpers for converting between color strings and UI controls.
 */
export function parseRgbaString(value) {
  const str = String(value || '').trim();
  const rgbaMatch = str.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)$/i);
  if (rgbaMatch) {
    const r = Math.min(255, Math.max(0, Number(rgbaMatch[1])));
    const g = Math.min(255, Math.max(0, Number(rgbaMatch[2])));
    const b = Math.min(255, Math.max(0, Number(rgbaMatch[3])));
    const a = rgbaMatch[4] !== undefined ? Math.min(1, Math.max(0, Number(rgbaMatch[4]))) : 1;
    const hex = `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
    return { hex, alpha: Number(a.toFixed(2)) };
  }
  const hexMatch = str.match(/^#([0-9a-fA-F]{6})$/);
  if (hexMatch) {
    return { hex: `#${hexMatch[1]}`, alpha: 1 };
  }
  const shortHexMatch = str.match(/^#([0-9a-fA-F]{3})$/);
  if (shortHexMatch) {
    const [r, g, b] = shortHexMatch[1].split('');
    return { hex: `#${r}${r}${g}${g}${b}${b}`, alpha: 1 };
  }
  return { hex: '#005B9F', alpha: 0.5 };
}

export function hexAndAlphaToRgba(hex, alpha) {
  const clean = String(hex || '#005B9F').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  const a = Math.min(1, Math.max(0, Number(alpha)));
  return `rgba(${r}, ${g}, ${b}, ${Number(a.toFixed(2))})`;
}

export function parseNumericUnit(value, fallbackUnit = 'px') {
  const str = String(value || '').trim();
  const match = str.match(/^(-?\d+(?:\.\d+)?)([a-z%]*)$/i);
  if (!match) return { num: 0, unit: fallbackUnit };
  return { num: Number(match[1]), unit: match[2] || fallbackUnit };
}
