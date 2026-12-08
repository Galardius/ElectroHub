import { useMemo } from 'react';
import {
  IconBolt,
  IconCalendar,
  IconClipboard,
  IconPhone,
  IconPlus,
  IconSearch,
  IconWrench,
} from '../components/MobileIcons.jsx';
import { getContent, getCurrentQuarterKey, getTechName, KEYS, readJson } from '../utils/fieldStorage.js';

export default function FieldHomeView({ onNavigateTab, onOpenNewFault, onOpenSearch }) {
  const content = getContent();
  const techName = getTechName();
  const qKey = getCurrentQuarterKey();
  const quarter = content.scheduleView?.quarters?.[qKey] || {};
  const monthIdx = new Date().getMonth() % 3;
  const currentMonthName = quarter.months?.[monthIdx] || '';

  const openFieldFaults = useMemo(
    () => readJson(KEYS.FIELD_FAULTS, []).filter((f) => f.status !== 'resolved').length,
    []
  );
  const openDefects = useMemo(() => readJson(KEYS.DEFECTS, []).length, []);
  const draftsCount = useMemo(() => readJson(KEYS.DRAFTS, []).length, []);
  const scheduleDone = useMemo(() => readJson(KEYS.SCHEDULE_DONE, {}), []);

  const activeTreatments = useMemo(() => {
    const rows = quarter.rows || [];
    const list = [];
    for (const row of rows) {
      const groupName = row[0];
      const cell = row[monthIdx + 1] || '—';
      if (cell && cell !== '—') {
        const doneKey = `${qKey}:${monthIdx}:${groupName}`;
        list.push({
          groupName,
          cell,
          done: Boolean(scheduleDone[doneKey]),
          detail: content.scheduleView?.groupDetails?.[groupName] || null,
        });
      }
    }
    return list;
  }, [quarter, monthIdx, qKey, scheduleDone, content.scheduleView]);

  const topVendors = useMemo(() => (content.itemsByPath?.contacts || []).filter((c) => c.phone).slice(0, 5), [content]);

  return (
    <div className="flex flex-col gap-4 pb-2">
      {/* One UI Hero Card */}
      <div className="eh-shell">
        <div className="soft-card p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full eh-badge-neutral font-tech text-tech-sm">
              <IconBolt className="w-3.5 h-3.5 text-racing" />
              <span>מצב שטח · {qKey.toUpperCase()} {currentMonthName}</span>
            </span>
            {techName && (
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                שלום, {techName}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <h1 className="font-title text-page-title text-light-on-surface dark:text-dark-on-surface">
              מרכז עבודה בשטח
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              גישה מיידית לתקלות, טיפולי החודש וטפסי ביקורת עם חתימה והדפסה.
            </p>
          </div>

          {/* Live Status Strip */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            <button
              type="button"
              onClick={() => onNavigateTab('faults')}
              className="eh-mob-stat-tile"
            >
              <span className="font-tech text-headline-md tabular-nums text-light-on-surface dark:text-dark-on-surface" dir="ltr">
                {openFieldFaults + openDefects}
              </span>
              <span className="font-label text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                תקלות פתוחות
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('schedule')}
              className="eh-mob-stat-tile"
            >
              <span className="font-tech text-headline-md tabular-nums text-light-on-surface dark:text-dark-on-surface" dir="ltr">
                {activeTreatments.filter((t) => !t.done).length}/{activeTreatments.length}
              </span>
              <span className="font-label text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                טיפולי החודש
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('inspections')}
              className="eh-mob-stat-tile"
            >
              <span className="font-tech text-headline-md tabular-nums text-light-on-surface dark:text-dark-on-surface" dir="ltr">
                {draftsCount}
              </span>
              <span className="font-label text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                טיוטות ביקורת
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* 1-Tap Field Actions */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onOpenNewFault}
          className="h-12 px-3.5 rounded-[14px] eh-pill-active font-title text-label-md inline-flex items-center justify-center gap-2"
        >
          <IconPlus className="w-5 h-5" />
          <span>דווח תקלה</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab('inspections')}
          className="h-12 px-3.5 rounded-[14px] eh-btn-tactile border border-light-outline-variant dark:border-dark-outline-variant font-title text-label-md text-light-on-surface dark:text-dark-on-surface inline-flex items-center justify-center gap-2"
        >
          <IconClipboard className="w-5 h-5 text-racing" />
          <span>התחל ביקורת</span>
        </button>
      </div>

      {/* Current Month Treatments Preview */}
      <div className="eh-shell">
        <div className="flex items-center justify-between px-1 pb-2.5">
          <div className="flex items-center gap-2">
            <IconCalendar className="w-4 h-4 text-racing" />
            <h2 className="font-title text-headline-md text-light-on-surface dark:text-dark-on-surface">
              טיפולים לחודש {currentMonthName}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('schedule')}
            className="font-label text-label-md text-racing"
          >
            הכל
          </button>
        </div>
        <div className="flex flex-col gap-2">
          {activeTreatments.slice(0, 4).map((t) => (
            <button
              key={t.groupName}
              type="button"
              onClick={() => onNavigateTab('schedule')}
              className="soft-card p-3 flex items-center justify-between gap-3 text-right"
            >
              <div className="min-w-0 flex-1">
                <div className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
                  {t.groupName}
                </div>
                <div className="font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {t.cell}
                </div>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full font-label text-tech-sm shrink-0 ${
                  t.done ? 'eh-pill-active' : 'eh-badge-neutral'
                }`}
              >
                {t.done ? 'בוצע' : 'מתוכנן'}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Quick Tap-to-Call Vendors */}
      <div className="eh-shell">
        <div className="flex items-center justify-between px-1 pb-2.5">
          <div className="flex items-center gap-2">
            <IconWrench className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant" />
            <h2 className="font-title text-headline-md text-light-on-surface dark:text-dark-on-surface">
              חיוג מהיר לספקים
            </h2>
          </div>
          <button
            type="button"
            onClick={onOpenSearch}
            className="inline-flex items-center gap-1 font-label text-label-md text-racing"
          >
            <IconSearch className="w-3.5 h-3.5" />
            <span>חפש ספק</span>
          </button>
        </div>

        <div className="flex flex-col gap-2">
          {topVendors.map((v) => (
            <div
              key={v.id || v.title}
              className="soft-card px-3 py-2.5 flex items-center justify-between gap-3"
            >
              <div className="min-w-0 flex-1">
                <div className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
                  {v.title}
                </div>
                <div className="font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {v.domain}
                </div>
              </div>
              <a
                href={`tel:${String(v.phone).replace(/[^\d+*#]/g, '')}`}
                dir="ltr"
                className="h-9 px-3 rounded-[10px] eh-btn-tactile border border-light-outline-variant dark:border-dark-outline-variant inline-flex items-center gap-1.5 font-tech text-tech-sm text-light-on-surface dark:text-dark-on-surface shrink-0"
              >
                <IconPhone className="w-3.5 h-3.5 text-racing" />
                <span className="tabular-nums">{v.phone}</span>
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
