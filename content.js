/**
 * ============================================================
 *  ElectroHub — קובץ תוכן ותצורה מרכזי (content.js)
 * ============================================================
 *  כאן מרוכזים כל הטקסטים, עץ הניווט (ענפים ותתי-ענפים) ונתוני האמת.
 *  שינוי כאן מתעדכן אוטומטית בתפריט, בכותרות, בפירורי הלחם ובחיפוש.
 *  הערה: יש לשמור קובץ זה באותה תיקייה יחד עם index.html.
 */

window.ELECTROHUB_CONTENT = {
  siteTitle: 'ElectroHub — אלקטרו-מכניקה | המרכז הרפואי האוניברסיטאי ברזילי',

  header: {
    brandPrefix: 'Electro',
    brandAccent: 'Hub',
    department: 'אלקטרו-מכניקה',
    unit: 'המחלקה לשירותים טכניים',
    hospital: 'המרכז הרפואי האוניברסיטאי, ביה"ח ברזילי',
  },

  search: {
    placeholder: 'חפש...',
    noResults: 'לא נמצאו תוצאות',
  },

  landing: {
    eyebrow: 'המחלקה לשירותים טכניים · אלקטרו-מכניקה · בית החולים ברזילי',
    title: 'ניהול ציוד ותחזוקת מערכות',
  },

  // ==========================================================
  //  עץ הניווט (ענפים ותתי-ענפים)
  //  ניתן לשנות שמות (label) או להוסיף תתי-ענפים (children) בכל רמה.
  // ==========================================================
  navTree: [
    {
      id: 'home',
      label: 'בית',
      icon: 'home',
    },
    {
      id: 'schedule',
      label: 'לוח טיפולים',
      icon: 'calendar_month',
      children: [
        { id: 'week1', label: 'שבוע 1' },
        { id: 'week2', label: 'שבוע 2' },
        { id: 'week3', label: 'שבוע 3' },
        { id: 'week4', label: 'שבוע 4' },
      ],
    },
    {
      id: 'equipment',
      label: 'ציוד ומכונות',
      icon: 'precision_manufacturing',
      children: [
        {
          id: 'autoclave',
          label: 'אוטוקלבים (Tuttnauer)',
          children: [
            { id: 'recent', label: 'טיפולים אחרונים' },
          ],
        },
        { id: 'steam', label: 'מחוללי קיטור (Tuttnauer)' },
        { id: 'ultrasonic', label: 'מנקי אולטרסוניק (Tuttnauer)' },
        { id: 'washers', label: 'מדיחי חיטוי (Miele)' },
        { id: 'elevators', label: 'מעליות' },
        { id: 'lifts', label: 'מנופי חולים' },
        { id: 'beds', label: 'מיטות חשמליות' },
        { id: 'compressors', label: 'מדחסי אוויר' },
        { id: 'hotwater', label: 'משאבות סחרור מים חמים' },
        { id: 'kitchen', label: 'ציוד מטבח' },
      ],
    },
    {
      id: 'faults',
      label: 'תקלות ופתרונות',
      icon: 'menu_book',
    },
    {
      id: 'contacts',
      label: 'אנשי קשר וספקים',
      icon: 'contacts',
    },
    {
      id: 'documents',
      label: 'מסמכים',
      icon: 'description',
    },
    {
      id: 'settings',
      label: 'הגדרות',
      icon: 'settings',
    },
  ],

  // ==========================================================
  //  נתוני אמת לפי נתיב (Path)
  //  שדות ריקים ('') ממתינים להזנה שלך — ללא נתוני דמה מומצאים.
  // ==========================================================
  itemsByPath: {
    'schedule/week1': [],
    'schedule/week2': [],
    'schedule/week3': [],
    'schedule/week4': [],

    'equipment/autoclave': [],
    'equipment/autoclave/recent': [],
    'equipment/steam': [],
    'equipment/ultrasonic': [],
    'equipment/washers': [],
    'equipment/elevators': [],
    'equipment/lifts': [],
    'equipment/beds': [],
    'equipment/compressors': [],
    'equipment/hotwater': [],
    'equipment/kitchen': [],

    'faults': [],

    'contacts': [
      { title: 'אלקטרה מעליות', meta: '', phone: '' },
      { title: 'לדיקו', meta: '', phone: '' },
      { title: 'טיסנקרופ', meta: '', phone: '' },
      { title: 'KONE', meta: '', phone: '' },
      { title: 'כפיר', meta: '', phone: '' },
      { title: 'שינדלר', meta: '', phone: '' },
      { title: 'אלקטרה תעמל מזרע', meta: '', phone: '' },
      { title: 'Tuttnauer', meta: '', phone: '' },
      { title: 'יגב', meta: '', phone: '' },
      { title: 'דיוק', meta: '', phone: '' },
    ],

    'documents': [],
  },
};
