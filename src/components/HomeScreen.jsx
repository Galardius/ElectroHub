import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import './HomeScreen.css';

/** Reactor pod order: right column (RTL) then left column. */
const POD_ORDER = ['schedule', 'equipment', 'inspections', 'faults', 'contacts', 'documents'];

const EMPTY_CONTENT = {
  header: {},
  landing: { telemetry: [] },
  focusSlides: [],
  navTree: [],
  itemsByPath: {},
  equipmentView: { inventory: [] },
  scheduleView: { quarters: {} },
};

/** Fallback curved connector arms in 1200x460 viewBox, mirrored for RTL. */
const ARMS = [
  { id: 'arm-0', d: 'M 675 205 C 745 205, 760 75, 845 75', tone: 'a', alt: false },
  { id: 'arm-1', d: 'M 695 230 C 750 230, 790 230, 845 230', tone: 'b', alt: true },
  { id: 'arm-2', d: 'M 675 255 C 745 255, 760 385, 845 385', tone: 'b', alt: false },
  { id: 'arm-3', d: 'M 525 205 C 455 205, 440 75, 355 75', tone: 'a', alt: true },
  { id: 'arm-4', d: 'M 505 230 C 450 230, 410 230, 355 230', tone: 'b', alt: false },
  { id: 'arm-5', d: 'M 525 255 C 455 255, 440 385, 355 385', tone: 'a', alt: true },
];

const ARM_STYLES = [
  { tone: 'a', alt: false },
  { tone: 'b', alt: true },
  { tone: 'b', alt: false },
  { tone: 'a', alt: true },
  { tone: 'b', alt: false },
  { tone: 'a', alt: true },
];

function selectTab(tabId) {
  if (!tabId || typeof window === 'undefined') return;
  if (typeof window.selectReactorTab === 'function') {
    window.selectReactorTab(tabId);
  } else if (typeof window.navigateTo === 'function') {
    window.navigateTo(tabId);
  } else {
    window.location.hash = tabId;
  }
}

function navigate(path) {
  if (!path || typeof window === 'undefined') return;
  if (typeof window.navigateTo === 'function') window.navigateTo(path);
  else window.location.hash = path;
}

function readLocalArray(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getCurrentQuarterKey() {
  const m = new Date().getMonth();
  return `q${Math.floor(m / 3) + 1}`;
}

function normText(v) {
  return String(v ?? '')
    .toLowerCase()
    .replace(/[\u0591-\u05C7"׳״'`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function collectBranches(nodes, prefix = '', out = []) {
  for (const n of nodes || []) {
    const p = prefix ? `${prefix}/${n.id}` : n.id;
    if (n.id !== 'home' && n.id !== 'settings') {
      out.push({ path: p, label: n.label, subtitle: n.subtitle || '' });
    }
    if (Array.isArray(n.children) && n.children.length) {
      collectBranches(n.children, p, out);
    }
  }
  return out;
}

function AdaptedHome({ content }) {
  const [fieldQuery, setFieldQuery] = useState('');
  const [drafts, setDrafts] = useState(() => readLocalArray('electrohub_drafts'));
  const [defects, setDefects] = useState(() => readLocalArray('electrohub_defects'));
  const [fieldFaults, setFieldFaults] = useState(() =>
    readLocalArray('electrohub_field_faults').filter((f) => f.status !== 'resolved')
  );

  useEffect(() => {
    const refresh = () => {
      setDrafts(readLocalArray('electrohub_drafts'));
      setDefects(readLocalArray('electrohub_defects'));
      setFieldFaults(readLocalArray('electrohub_field_faults').filter((f) => f.status !== 'resolved'));
    };
    window.addEventListener('storage', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  const qKey = getCurrentQuarterKey();
  const quarter = content.scheduleView?.quarters?.[qKey] || {};
  const monthIdx = new Date().getMonth() % 3;
  const currentMonthName = quarter.months?.[monthIdx] || '';

  const monthlyTreatments = useMemo(() => {
    const rows = quarter.rows || [];
    const list = [];
    for (const row of rows) {
      const groupName = row[0];
      const cell = row[monthIdx + 1] || '—';
      if (cell && cell !== '—') {
        list.push({ groupName, cell });
      }
    }
    return list;
  }, [quarter, monthIdx]);

  const allBranches = useMemo(() => collectBranches(content.navTree || []), [content.navTree]);

  const quickResults = useMemo(() => {
    const q = normText(fieldQuery);
    if (!q) return null;

    const equipment = (content.equipmentView?.inventory || [])
      .filter((item) => normText(`${item.name || ''} ${item.dept || ''} ${item.domain || ''} ${item.group || ''} ${item.vendor || ''} ${item.notes || ''}`).includes(q))
      .slice(0, 4);

    const faults = (content.itemsByPath?.faults || [])
      .filter((f) => normText(`${f.title || ''} ${f.code || ''} ${f.deptLabel || ''} ${f.fix || ''}`).includes(q))
      .slice(0, 4);

    const locations = allBranches
      .filter((b) => normText(`${b.label} ${b.subtitle}`).includes(q))
      .slice(0, 4);

    const contacts = (content.itemsByPath?.contacts || [])
      .filter((c) => normText(`${c.title || ''} ${c.domain || ''} ${c.phone || ''}`).includes(q))
      .slice(0, 3);

    return { equipment, faults, locations, contacts };
  }, [fieldQuery, content, allBranches]);

  const openFaultsCount = defects.length + fieldFaults.length;

  const totalEquipmentCount = useMemo(() => {
    const invSum = (content.equipmentView?.inventory || []).reduce((s, item) => s + (Number(item.qty) || 0), 0);
    const bedsSum = (content.equipmentView?.bedsByDepartment || []).reduce((s, b) => s + (Number(b.total) || 0), 0);
    const total = invSum + bedsSum;
    return total > 0 ? `${total}+` : (content.landing?.telemetry?.[0]?.value || '690+');
  }, [content]);

  const formsCount = (content.inspectionForms || []).length;

  return (
    <div className="w-full max-w-[820px] mx-auto flex flex-col gap-3 pt-0.5" dir="rtl">
      {/* 0. Zero-Wrap Hero & Sci-Fi Telemetry Gauge */}
      <section className="relative flex items-center justify-between gap-2.5 px-2.5 py-2 border-b border-[color-mix(in_srgb,var(--eh-accent)_18%,transparent)]">
        <span className="pointer-events-none absolute top-0 right-0 w-2.5 h-2.5 border-t border-r border-[color-mix(in_srgb,var(--eh-accent)_40%,transparent)]" aria-hidden="true" />
        <span className="pointer-events-none absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-[color-mix(in_srgb,var(--eh-accent)_40%,transparent)]" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h1 className="font-title font-extrabold text-[20px] sm:text-[22px] leading-[1.15] tracking-tight">
            <span className="block text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">אלקטרו-מכניקה חכמה</span>
            <span className="block text-racing whitespace-nowrap">המרכז הרפואי ברזילי</span>
          </h1>
          <p className="mt-0.5 font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap overflow-hidden text-ellipsis">
            המחלקה לשירותים טכניים · בי&quot;ח ברזילי
          </p>
        </div>

        {/* Central Sci-Fi Telemetry Gauge */}
        <div className="relative shrink-0 w-[64px] h-[64px] sm:w-[76px] sm:h-[76px] flex items-center justify-center" aria-label={`מעל ${totalEquipmentCount.replace('+', '')} פריטי ציוד`}>
          <span className="pointer-events-none absolute top-0 right-0 w-2 h-2 border-t border-r border-[color-mix(in_srgb,var(--eh-accent)_40%,transparent)]" aria-hidden="true" />
          <span className="pointer-events-none absolute top-0 left-0 w-2 h-2 border-t border-l border-[color-mix(in_srgb,var(--eh-accent)_40%,transparent)]" aria-hidden="true" />
          <span className="pointer-events-none absolute bottom-0 right-0 w-2 h-2 border-b border-r border-[color-mix(in_srgb,var(--eh-accent)_40%,transparent)]" aria-hidden="true" />
          <span className="pointer-events-none absolute bottom-0 left-0 w-2 h-2 border-b border-l border-[color-mix(in_srgb,var(--eh-accent)_40%,transparent)]" aria-hidden="true" />
          <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
            <defs>
              <linearGradient id="eh-gauge-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--eh-accent)" />
                <stop offset="100%" stopColor="var(--eh-external)" />
              </linearGradient>
            </defs>
            <circle cx="40" cy="40" r="33" fill="none" stroke="var(--eh-accent)" strokeOpacity="0.18" strokeWidth="2" strokeDasharray="2 4" />
            <circle cx="40" cy="40" r="28" fill="none" stroke="url(#eh-gauge-grad)" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="132 44" transform="rotate(-110 40 40)" />
          </svg>
          <span dir="ltr" className="absolute font-tech text-[15px] font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">{totalEquipmentCount}</span>
        </div>
      </section>

      {/* 1. Quick Touch-Friendly Field Search Bar (No CTRL+K tag) */}
      <div className="flex flex-col gap-2">
        <div className="relative flex items-center gap-2.5 px-3 h-11 sm:h-12 rounded-[10px] border border-[color-mix(in_srgb,var(--eh-accent)_28%,transparent)] bg-light-surface dark:bg-dark-surface focus-within:border-[var(--eh-accent)] focus-within:ring-2 focus-within:ring-[var(--eh-accent)] transition-colors">
          <span className="pointer-events-none absolute top-0 right-0 w-2 h-2 border-t border-r border-[color-mix(in_srgb,var(--eh-accent)_60%,transparent)] rounded-tr-[10px]" aria-hidden="true" />
          <span className="pointer-events-none absolute bottom-0 left-0 w-2 h-2 border-b border-l border-[color-mix(in_srgb,var(--eh-accent)_60%,transparent)] rounded-bl-[10px]" aria-hidden="true" />
          <span className="material-symbols-outlined text-[18px] sm:text-[20px] text-racing shrink-0" aria-hidden="true">
            search
          </span>
          <input
            type="search"
            autoComplete="off"
            value={fieldQuery}
            onChange={(e) => setFieldQuery(e.target.value)}
            placeholder="חיפוש..."
            aria-label="חיפוש ציוד, מיקום או תקלה"
            className="w-full min-w-0 flex-1 bg-transparent border-0 p-0 text-[14px] sm:text-[15px] font-body text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus:ring-0 focus:outline-none"
          />
          {fieldQuery && (
            <button
              type="button"
              onClick={() => setFieldQuery('')}
              aria-label="נקה חיפוש"
              className="inline-flex items-center justify-center w-11 h-11 -ml-2 rounded-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eh-accent)]"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                close
              </span>
            </button>
          )}
        </div>

        {/* Live Inline Field Search Results */}
        {quickResults && (
          <div className="mt-3 flex flex-col gap-2">
            {quickResults.equipment.length === 0 &&
            quickResults.faults.length === 0 &&
            quickResults.locations.length === 0 &&
            quickResults.contacts.length === 0 ? (
              <div className="soft-card p-3.5 text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                לא נמצאו תוצאות עבור &ldquo;{fieldQuery}&rdquo;
              </div>
            ) : (
              <>
                {quickResults.equipment.map((eq, idx) => (
                  <button
                    key={`eq-${idx}-${eq.name}`}
                    type="button"
                    onClick={() => navigate('equipment')}
                    className="soft-card p-3.5 flex items-center justify-between gap-3 text-right hover:border-racing transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
                        {eq.name}
                      </div>
                      <div className="font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {[eq.dept, eq.domain, eq.vendor].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-[8px] eh-badge-accent font-label text-tech-sm shrink-0">
                      ציוד
                    </span>
                  </button>
                ))}

                {quickResults.faults.map((f, idx) => (
                  <button
                    key={`flt-${idx}-${f.title}`}
                    type="button"
                    onClick={() => navigate('faults')}
                    className="soft-card p-3.5 flex items-center justify-between gap-3 text-right hover:border-racing transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
                        {f.title}
                      </div>
                      <div className="font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {f.fix || f.deptLabel}
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-[8px] eh-badge-accent font-tech text-tech-sm shrink-0">
                      {f.code || 'תקלה'}
                    </span>
                  </button>
                ))}

                {quickResults.locations.map((loc) => (
                  <button
                    key={loc.path}
                    type="button"
                    onClick={() => navigate(loc.path)}
                    className="soft-card p-3.5 flex items-center justify-between gap-3 text-right hover:border-racing transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
                        {loc.label}
                      </div>
                      {loc.subtitle && (
                        <div className="font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                          {loc.subtitle}
                        </div>
                      )}
                    </div>
                    <span className="material-symbols-outlined text-[20px] text-racing shrink-0" aria-hidden="true">
                      chevron_left
                    </span>
                  </button>
                ))}

                {quickResults.contacts.map((c, idx) => (
                  <div
                    key={`cnt-${idx}-${c.title}`}
                    className="soft-card p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
                        {c.title}
                      </div>
                      <div className="font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {c.domain}
                      </div>
                    </div>
                    {c.phone && (
                      <a
                        href={`tel:${String(c.phone).split('/')[0].replace(/[^0-9+*]/g, '')}`}
                        dir="ltr"
                        className="h-11 px-3.5 rounded-[10px] eh-pill-active inline-flex items-center gap-1.5 font-tech text-tech-sm shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eh-accent)]"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          call
                        </span>
                        <span>{c.phone}</span>
                      </a>
                    )}
                  </div>
                ))}
              </>
            )}
          </div>
        )}
      </div>

      {/* 2. Large Primary Action Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => navigate('inspections')}
          className="min-h-[58px] px-5 py-3.5 rounded-[16px] eh-pill-active font-title text-[16px] font-bold inline-flex items-center justify-center gap-2.5 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eh-accent)]"
        >
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            assignment
          </span>
          <span>התחל טופס ביקורת</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('faults')}
          className="min-h-[58px] px-5 py-3.5 rounded-[16px] eh-btn-tactile border border-[var(--eh-hairline-light)] dark:border-[var(--eh-hairline-dark)] hover:border-racing font-title text-[16px] font-bold text-light-on-surface dark:text-dark-on-surface inline-flex items-center justify-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eh-accent)]"
        >
          <span className="material-symbols-outlined text-[22px] text-racing" aria-hidden="true">
            build
          </span>
          <span>מציאת / דיווח תקלה</span>
        </button>
      </div>

      {/* 3. Open HUD Sections: Inspection Drafts, Open Faults & Monthly Maintenance */}
      <div className="grid grid-cols-1 gap-4">
        {/* Inspection Drafts */}
        <section className="flex flex-col gap-2.5 pt-2 border-t border-[color-mix(in_srgb,var(--eh-accent)_18%,transparent)]" aria-label="טיוטות ביקורת">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-racing" aria-hidden="true">
                edit_document
              </span>
              <h2 className="font-title text-headline-md text-light-on-surface dark:text-dark-on-surface">
                טיוטות ביקורת
              </h2>
            </div>
            <span className="px-2.5 py-0.5 rounded-full eh-badge-accent font-tech text-tech-sm tabular-nums" dir="ltr">
              {drafts.length}
            </span>
          </div>

          {drafts.length === 0 ? (
            <button
              type="button"
              onClick={() => navigate('inspections')}
              className="soft-card p-4 flex items-center justify-between gap-3 text-right hover:border-racing transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eh-accent)]"
            >
              <div className="flex flex-col gap-0.5">
                <span className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                  אין טיוטות שמורות כרגע
                </span>
                <span className="font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  לחץ לפתיחת אחד מ-{formsCount} טפסי הביקורת הרשמיים
                </span>
              </div>
              <span className="material-symbols-outlined text-[20px] text-racing shrink-0" aria-hidden="true">
                chevron_left
              </span>
            </button>
          ) : (
            <div className="flex flex-col gap-2">
              {drafts.map((d, i) => (
                <button
                  key={`${d.title}-${i}`}
                  type="button"
                  onClick={() => navigate('inspections')}
                  className="soft-card p-4 flex items-center justify-between gap-3 text-right hover:border-racing transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eh-accent)]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
                      {d.title}
                    </div>
                    <div className="font-tech text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant" dir="ltr">
                      {d.date}
                    </div>
                  </div>
                  <span className="px-3 py-1.5 rounded-[10px] eh-pill-active font-label text-label-md shrink-0">
                    המשך
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Open Faults */}
        <section className="flex flex-col gap-2.5 pt-2 border-t border-[color-mix(in_srgb,var(--eh-accent)_18%,transparent)]" aria-label="תקלות פתוחות">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-racing" aria-hidden="true">
                warning
              </span>
              <h2 className="font-title text-headline-md text-light-on-surface dark:text-dark-on-surface">
                תקלות פתוחות
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('faults')}
              className="inline-flex items-center gap-1.5 font-label text-label-md text-racing"
            >
              <span>ספר תקלות ({(content.itemsByPath?.faults || []).length})</span>
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                chevron_left
              </span>
            </button>
          </div>

          {openFaultsCount === 0 ? (
            <button
              type="button"
              onClick={() => navigate('faults')}
              className="soft-card p-4 flex items-center justify-between gap-3 text-right hover:border-racing transition-colors"
            >
              <div className="flex flex-col gap-0.5">
                <span className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                  אין ליקויים או תקלות פתוחות
                </span>
                <span className="font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  לחץ לחיפוש פתרונות וקודי תקלה בספר התקלות
                </span>
              </div>
              <span className="px-2.5 py-1 rounded-full eh-badge-accent font-tech text-tech-sm tabular-nums shrink-0" dir="ltr">
                0
              </span>
            </button>
          ) : (
            <div className="flex flex-col gap-2">
              {defects.slice(0, 4).map((def, idx) => (
                <button
                  key={`def-${idx}-${def.item}`}
                  type="button"
                  onClick={() => navigate('faults')}
                  className="soft-card p-4 flex items-center justify-between gap-3 text-right hover:border-racing transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
                      {def.item}
                    </div>
                    <div className="font-tech text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant" dir="ltr">
                      {def.date}
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-[8px] eh-badge-accent font-label text-tech-sm shrink-0">
                    ליקוי מביקורת
                  </span>
                </button>
              ))}
              {fieldFaults.slice(0, 4).map((ff, idx) => (
                <button
                  key={`ff-${idx}-${ff.title || ff.id}`}
                  type="button"
                  onClick={() => navigate('faults')}
                  className="soft-card p-4 flex items-center justify-between gap-3 text-right hover:border-racing transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
                      {ff.title || ff.machine}
                    </div>
                    <div className="font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {ff.location || ff.notes}
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-[8px] eh-badge-accent font-label text-tech-sm shrink-0">
                    פתוחה
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Monthly Maintenance */}
        <section className="flex flex-col gap-2.5 pt-2 border-t border-[color-mix(in_srgb,var(--eh-accent)_18%,transparent)]" aria-label="טיפולי החודש">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-racing" aria-hidden="true">
                calendar_month
              </span>
              <h2 className="font-title text-headline-md text-light-on-surface dark:text-dark-on-surface">
                טיפולי החודש {currentMonthName ? `· ${currentMonthName}` : ''}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('schedule')}
              className="inline-flex items-center gap-1 font-label text-label-md text-racing"
            >
              <span>לוח מלא</span>
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                chevron_left
              </span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {monthlyTreatments.slice(0, 6).map((t) => (
              <button
                key={t.groupName}
                type="button"
                onClick={() => navigate('schedule')}
                className="soft-card p-4 flex items-center justify-between gap-3 text-right hover:border-racing transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
                    {t.groupName}
                  </div>
                  <div className="font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {t.cell}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full eh-badge-neutral font-tech text-tech-sm shrink-0" dir="ltr">
                  {qKey.toUpperCase()}
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export default function HomeScreen() {
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : true
  );
  const [isAdapted, setIsAdapted] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false
  );
  const [activeTab, setActiveTab] = useState(() =>
    typeof window !== 'undefined' && window.__reactorActiveTab ? window.__reactorActiveTab : 'schedule'
  );
  const [focusIdx, setFocusIdx] = useState(0);
  const [query, setQuery] = useState('');
  const [armGeometry, setArmGeometry] = useState({
    width: 1200,
    height: 460,
    arms: ARMS,
  });

  const cockpitRef = useRef(null);
  const dialRef = useRef(null);
  const podRefs = useRef(new Map());

  const content =
    typeof window !== 'undefined' && window.ELECTROHUB_CONTENT ? window.ELECTROHUB_CONTENT : EMPTY_CONTENT;
  const landing = content.landing || {};
  const header = content.header || {};
  const telemetry = Array.isArray(landing.telemetry) ? landing.telemetry : [];
  const focusSlides = Array.isArray(content.focusSlides) ? content.focusSlides : [];
  const activeSlide = focusSlides[focusIdx] || focusSlides[0] || null;

  // Keep the theme, responsive breakpoint, and <meta name="theme-color"> in sync with <html> attributes.
  useEffect(() => {
    const html = document.documentElement;
    const mql = window.matchMedia('(max-width: 767px)');
    const sync = () => {
      const dark = html.classList.contains('dark');
      setIsDark(dark);
      setIsAdapted(mql.matches);
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) metaTheme.setAttribute('content', dark ? '#090D12' : '#F8FAFC');
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(html, { attributes: true, attributeFilter: ['class', 'data-eh-theme'] });
    mql.addEventListener('change', sync);
    return () => {
      observer.disconnect();
      mql.removeEventListener('change', sync);
    };
  }, []);

  // Keep the highlighted pod synced with the embedded workspace tab below the Reactor.
  useEffect(() => {
    const onTabChange = (e) => {
      if (e?.detail?.tab) setActiveTab(e.detail.tab);
    };
    window.addEventListener('eh-reactor-tab-change', onTabChange);
    if (window.__reactorActiveTab) setActiveTab(window.__reactorActiveTab);
    return () => window.removeEventListener('eh-reactor-tab-change', onTabChange);
  }, []);

  // Rotate weekly focus slide (disabled under reduced motion).
  useEffect(() => {
    if (focusSlides.length <= 1) return undefined;
    const reduced =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.classList.contains('eh-reduced-motion');
    if (reduced) return undefined;
    const id = window.setInterval(() => setFocusIdx((p) => (p + 1) % focusSlides.length), 5500);
    return () => window.clearInterval(id);
  }, [focusSlides.length]);

  const pods = useMemo(() => {
    const byId = new Map((content.navTree || []).map((n) => [n.id, n]));
    return POD_ORDER.map((id) => byId.get(id)).filter(Boolean);
  }, [content.navTree]);

  const settingsNode = useMemo(
    () => (content.navTree || []).find((n) => n.id === 'settings') || null,
    [content.navTree]
  );

  // Measure live DOM positions of the reactor dial and 6 pods so optical fibers connect edge-to-edge at any desktop width.
  const measureArms = useCallback(() => {
    if (typeof window === 'undefined' || isAdapted) return;
    if (!window.matchMedia('(min-width: 1024px)').matches) return;

    const cockpitEl = cockpitRef.current;
    const dialEl = dialRef.current;
    if (!cockpitEl || !dialEl) return;

    const cockpitRect = cockpitEl.getBoundingClientRect();
    if (cockpitRect.width < 100 || cockpitRect.height < 100) return;

    const dialRect = dialEl.getBoundingClientRect();
    const cx = dialRect.left - cockpitRect.left + dialRect.width / 2;
    const cy = dialRect.top - cockpitRect.top + dialRect.height / 2;
    const ringRadius = dialRect.width * (118 / 260);

    const computed = [];
    pods.forEach((node, orderIdx) => {
      const podEl = podRefs.current.get(node.id);
      if (!podEl) return;

      const podRect = podEl.getBoundingClientRect();
      const podCenterX = podRect.left - cockpitRect.left + podRect.width / 2;
      const isRightOfDial = podCenterX > cx;
      const rowIdx = orderIdx % 3;
      const angleDeg = rowIdx === 0 ? -16 : rowIdx === 2 ? 16 : 0;
      const angleRad = (angleDeg * Math.PI) / 180;
      const dirSign = isRightOfDial ? 1 : -1;

      const sx = cx + dirSign * ringRadius * Math.cos(angleRad);
      const sy = cy + ringRadius * Math.sin(angleRad);
      const ex = isRightOfDial
        ? podRect.left - cockpitRect.left + 1
        : podRect.right - cockpitRect.left - 1;
      const ey = podRect.top - cockpitRect.top + podRect.height / 2;

      const dx = ex - sx;
      const c1x = sx + dx * 0.45;
      const c2x = sx + dx * 0.55;
      const style = ARM_STYLES[orderIdx] || { tone: orderIdx % 2 === 0 ? 'a' : 'b', alt: false };

      computed.push({
        id: `arm-${node.id}`,
        d: `M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${c1x.toFixed(1)} ${sy.toFixed(1)}, ${c2x.toFixed(1)} ${ey.toFixed(1)}, ${ex.toFixed(1)} ${ey.toFixed(1)}`,
        tone: style.tone,
        alt: style.alt,
      });
    });

    if (!computed.length) return;

    const nextWidth = Math.round(cockpitRect.width);
    const nextHeight = Math.round(cockpitRect.height);

    setArmGeometry((prev) => {
      if (
        prev.width === nextWidth &&
        prev.height === nextHeight &&
        prev.arms.length === computed.length &&
        prev.arms.every((arm, idx) => arm.d === computed[idx].d)
      ) {
        return prev;
      }
      return { width: nextWidth, height: nextHeight, arms: computed };
    });
  }, [isAdapted, pods]);

  useLayoutEffect(() => {
    if (isAdapted) return undefined;

    let rafId = window.requestAnimationFrame(measureArms);
    const scheduleMeasure = () => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(measureArms);
    };

    const cockpitEl = cockpitRef.current;
    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined' && cockpitEl) {
      resizeObserver = new ResizeObserver(scheduleMeasure);
      resizeObserver.observe(cockpitEl);
      const gridEl = cockpitEl.querySelector('.rx-grid');
      if (gridEl) resizeObserver.observe(gridEl);
    }

    window.addEventListener('resize', scheduleMeasure);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(scheduleMeasure).catch(() => {});
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener('resize', scheduleMeasure);
    };
  }, [isAdapted, measureArms]);

  const toggleTheme = () => {
    if (typeof window.toggleTheme === 'function') {
      window.toggleTheme();
    } else {
      const next = document.documentElement.classList.toggle('dark');
      try {
        localStorage.setItem('electrohub_theme', next ? 'dark' : 'light');
      } catch {}
    }
  };


  const openSearch = (value = '') => {
    if (typeof window.openSmartSearch === 'function') window.openSmartSearch(value);
  };

  if (isAdapted) {
    return <AdaptedHome content={content} />;
  }

  const primaryTelemetry = telemetry[0] || null;
  const secondaryTelemetry = telemetry[1] || null;
  const isExternalFocus = activeSlide?.tone === 'external';
  const focusPath = activeSlide?.targetPath || 'schedule';

  const renderPod = (node, orderIdx) => {
    const tone = orderIdx % 2 === 0 ? 'a' : 'b';
    const isSelected = activeTab === node.id;
    return (
      <button
        key={node.id}
        ref={(el) => {
          if (el) podRefs.current.set(node.id, el);
          else podRefs.current.delete(node.id);
        }}
        type="button"
        data-tab={node.id}
        aria-pressed={isSelected}
        className={`rx-pod rx-tone-${tone}${isSelected ? ' is-active' : ''}`}
        onClick={() => {
          setActiveTab(node.id);
          selectTab(node.id);
        }}
      >
        <span className="rx-pod-top">
          <span className="rx-pod-code" dir="ltr">
            {String(orderIdx + 1).padStart(2, '0')} // {node.id.toUpperCase()}
          </span>
          {node.icon && (
            <span className="material-symbols-outlined rx-pod-icon" aria-hidden="true">
              {node.icon}
            </span>
          )}
        </span>
        <span className="rx-pod-title">{node.label}</span>
        {node.subtitle && <span className="rx-pod-sub">{node.subtitle}</span>}
      </button>
    );
  };

  const rightPods = pods.slice(0, 3);
  const leftPods = pods.slice(3, 6);

  return (
    <div className="rx-root">
      <header className="rx-header">
        <div className="rx-utility">
          <button
            type="button"
            className="rx-icon-btn"
            onClick={() => typeof window.toggleDrawer === 'function' && window.toggleDrawer()}
            aria-label="פתח תפריט ניווט"
            title="תפריט ניווט"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              menu
            </span>
          </button>

          {settingsNode && (
            <button
              type="button"
              className="rx-icon-btn"
              onClick={() => navigate(settingsNode.id)}
              aria-label={settingsNode.label}
              title={settingsNode.label}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                {settingsNode.icon || 'settings'}
              </span>
            </button>
          )}

          <button
            type="button"
            className="rx-chip"
            onClick={toggleTheme}
            aria-label="החלף מצב בהיר או כהה"
            aria-pressed={isDark}
          >
            <span className="rx-chip-dot" aria-hidden="true" />
            <span className="material-symbols-outlined rx-chip-icon" aria-hidden="true">
              {isDark ? 'dark_mode' : 'light_mode'}
            </span>
            <span className="rx-chip-label" dir="ltr">
              {isDark ? 'DARK' : 'LIGHT'}
            </span>
          </button>

          <div className="rx-chip rx-clock-pill" aria-label="שעה נוכחית">
            <span className="rx-clock-dot" aria-hidden="true" />
            <span id="rx-clock" className="rx-clock-val" dir="ltr">
              {new Date().toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit', hour12: false })}
            </span>
          </div>
        </div>

        <div className="rx-heading">
          <h1 className="rx-title">
            {landing.titleLine1 ? (
              <>
                {landing.titleLine1} <span className="rx-title-accent">{landing.titleAccent}</span>{' '}
                {landing.titleLine3}
              </>
            ) : (
              landing.title
            )}
          </h1>
          {(header.unit || header.hospital) && (
            <p className="rx-subtitle">{[header.unit, header.hospital].filter(Boolean).join(' | ')}</p>
          )}
        </div>

        <div className="rx-search">
          <span className="material-symbols-outlined rx-search-icon" aria-hidden="true">
            search
          </span>
          <input
            id="rx-search"
            type="search"
            autoComplete="off"
            value={query}
            placeholder="חיפוש מהיר בציוד, תקלות, ספקים ומסמכים..."
            aria-label="חיפוש מהיר"
            onChange={(e) => {
              const value = e.target.value;
              if (value.trim()) {
                setQuery('');
                openSearch(value);
              } else {
                setQuery(value);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') openSearch('');
            }}
          />
          <kbd className="rx-kbd" dir="ltr">
            CTRL+K
          </kbd>
        </div>
      </header>

      <div ref={cockpitRef} className="rx-cockpit" role="region" aria-label="לוח בקרה ראשי">
        <svg
          className="rx-arms"
          viewBox={`0 0 ${armGeometry.width} ${armGeometry.height}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {armGeometry.arms.map((arm, idx) => (
            <g key={arm.id || idx}>
              <path d={arm.d} className="rx-arm-base" />
              <path
                d={arm.d}
                pathLength={160}
                className={`rx-arm-pulse rx-stroke-${arm.tone} ${arm.alt ? 'silk-pulse-alt' : 'silk-pulse'}`}
              />
            </g>
          ))}
        </svg>

        <div className="rx-grid">
          <div className="rx-col">{rightPods.map((n, i) => renderPod(n, i))}</div>

          <div className="rx-center">
            <div ref={dialRef} className="rx-dial">
              <svg viewBox="0 0 260 260" fill="none" aria-hidden="true">
                <circle cx="130" cy="130" r="118" className="rx-ring rx-ring-outer rx-ring-cw" />
                <circle cx="130" cy="130" r="98" className="rx-ring rx-ring-mid rx-ring-ccw" />
                <circle cx="130" cy="130" r="82" className="rx-ring rx-ring-core" />
              </svg>
              <div className="rx-dial-body">
                {primaryTelemetry && (
                  <>
                    <span className="rx-dial-kicker">{primaryTelemetry.label}</span>
                    <span className="rx-dial-value" dir="ltr">
                      {primaryTelemetry.value}
                    </span>
                  </>
                )}
                {secondaryTelemetry && (
                  <span className="rx-dial-meta">
                    <span dir="ltr">{secondaryTelemetry.value}</span> {secondaryTelemetry.label}
                  </span>
                )}
                {activeSlide && (
                  <button
                    type="button"
                    className={`rx-dial-focus ${isExternalFocus ? 'is-external' : 'is-accent'}`}
                    onClick={() => {
                      setActiveTab(focusPath);
                      selectTab(focusPath);
                    }}
                    title={`${activeSlide.label} — ${activeSlide.title}: ${activeSlide.desc}`}
                  >
                    {activeSlide.title}
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="rx-col">{leftPods.map((n, i) => renderPod(n, i + 3))}</div>
        </div>
      </div>
    </div>
  );
}
