import { useMemo, useState } from 'react';
import BottomSheet from '../components/BottomSheet.jsx';
import { IconCheck, IconPhone, IconSearch } from '../components/MobileIcons.jsx';
import {
  emitStorageSync,
  formatStamp,
  getContent,
  getCurrentQuarterKey,
  getTechName,
  KEYS,
  readJson,
  writeJson,
} from '../utils/fieldStorage.js';

export default function FieldScheduleView() {
  const content = getContent();
  const sv = content.scheduleView || {};
  const quarters = sv.quarters || {};
  const groupDetails = sv.groupDetails || {};

  const [qKey, setQKey] = useState(() => getCurrentQuarterKey());
  const [monthIdx, setMonthIdx] = useState(() => new Date().getMonth() % 3);
  const [filter, setFilter] = useState('all'); // 'all' | 'pending' | 'done'
  const [query, setQuery] = useState('');
  const [doneMap, setDoneMap] = useState(() => readJson(KEYS.SCHEDULE_DONE, {}));
  const [selectedGroup, setSelectedGroup] = useState(null);

  const quarter = quarters[qKey] || {};
  const months = quarter.months || [];

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (quarter.rows || [])
      .map((row) => {
        const groupName = row[0];
        const scheduleText = row[monthIdx + 1] || '—';
        const doneKey = `${qKey}:${monthIdx}:${groupName}`;
        const doneRecord = doneMap[doneKey] || null;
        return {
          groupName,
          scheduleText,
          doneKey,
          doneRecord,
          hasTask: scheduleText !== '—',
          detail: groupDetails[groupName] || null,
        };
      })
      .filter((item) => {
        if (!item.hasTask) return false;
        if (filter === 'pending' && item.doneRecord) return false;
        if (filter === 'done' && !item.doneRecord) return false;
        if (!q) return true;
        return `${item.groupName} ${item.scheduleText} ${item.detail?.vendor || ''}`
          .toLowerCase()
          .includes(q);
      });
  }, [quarter, monthIdx, qKey, doneMap, filter, query, groupDetails]);

  const toggleDone = (item) => {
    const next = { ...doneMap };
    if (next[item.doneKey]) {
      delete next[item.doneKey];
    } else {
      next[item.doneKey] = {
        at: formatStamp(),
        tech: getTechName() || 'טכנאי משמרת',
      };
    }
    setDoneMap(next);
    writeJson(KEYS.SCHEDULE_DONE, next);
    emitStorageSync();
    if (selectedGroup && selectedGroup.doneKey === item.doneKey) {
      setSelectedGroup({ ...item, doneRecord: next[item.doneKey] || null });
    }
  };

  return (
    <div className="flex flex-col gap-3 pb-6">
      {/* Quarter & Month Switcher */}
      <div className="eh-shell flex flex-col gap-2.5">
        <div className="grid grid-cols-4 gap-1.5">
          {['q1', 'q2', 'q3', 'q4'].map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setQKey(key)}
              className={`h-9 rounded-[10px] font-tech text-tech-sm transition-colors ${
                qKey === key ? 'eh-pill-active' : 'eh-pill-idle'
              }`}
            >
              {key.toUpperCase()}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {months.map((mName, idx) => (
            <button
              key={mName}
              type="button"
              onClick={() => setMonthIdx(idx)}
              className={`h-8 rounded-[9px] font-label text-label-md transition-colors ${
                monthIdx === idx
                  ? 'eh-btn-tactile border border-racing text-racing'
                  : 'eh-pill-idle'
              }`}
            >
              {mName}
            </button>
          ))}
        </div>

        <div className="tactile-search flex items-center gap-2 px-3 h-10">
          <IconSearch className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="סנן מערכת או קבלן..."
            className="w-full bg-transparent border-0 p-0 text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus:ring-0"
          />
        </div>

        <div className="flex items-center gap-1.5">
          {[
            { id: 'all', label: 'הכל' },
            { id: 'pending', label: 'ממתין לביצוע' },
            { id: 'done', label: 'בוצע' },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFilter(pill.id)}
              className={`h-8 px-3 rounded-[9px] font-label text-label-md transition-colors ${
                filter === pill.id ? 'eh-pill-active' : 'eh-pill-idle'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {/* Maintenance Cards */}
      <div className="eh-shell flex flex-col gap-2">
        {rows.length === 0 ? (
          <div className="soft-card p-6 text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            אין טיפולים להצגה בסינון הנוכחי.
          </div>
        ) : (
          rows.map((item) => {
            const isDone = Boolean(item.doneRecord);
            return (
              <div key={item.doneKey} className="soft-card p-3.5 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedGroup(item)}
                  className="flex items-start justify-between gap-2 text-right w-full"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                      {item.groupName}
                    </div>
                    <div className="font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {item.scheduleText}
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full font-label text-tech-sm shrink-0 ${
                      isDone ? 'eh-pill-active' : 'eh-badge-neutral'
                    }`}
                  >
                    {isDone ? 'בוצע' : 'מתוכנן'}
                  </span>
                </button>

                {item.doneRecord && (
                  <div className="font-tech text-tech-sm text-racing" dir="ltr">
                    {item.doneRecord.at} · {item.doneRecord.tech}
                  </div>
                )}

                <div className="flex items-center gap-2 pt-1 border-t border-light-outline-variant dark:border-dark-outline-variant">
                  <button
                    type="button"
                    onClick={() => toggleDone(item)}
                    className={`flex-1 h-9 rounded-[10px] font-title text-label-md inline-flex items-center justify-center gap-1.5 ${
                      isDone
                        ? 'eh-btn-tactile border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                        : 'eh-pill-active'
                    }`}
                  >
                    <IconCheck className="w-4 h-4" />
                    <span>{isDone ? 'בטל סימון' : 'סמן בוצע'}</span>
                  </button>

                  {item.detail?.phone && (
                    <a
                      href={`tel:${String(item.detail.phone).split('/')[0].replace(/[^\d+*#]/g, '')}`}
                      className="h-9 px-3 rounded-[10px] eh-btn-tactile border border-light-outline-variant dark:border-dark-outline-variant inline-flex items-center gap-1.5 font-label text-label-md text-light-on-surface dark:text-dark-on-surface shrink-0"
                    >
                      <IconPhone className="w-3.5 h-3.5 text-racing" />
                      <span>ספק</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Group Details Sheet */}
      <BottomSheet
        open={Boolean(selectedGroup)}
        onClose={() => setSelectedGroup(null)}
        title={selectedGroup?.groupName}
        subtitle={`${months[monthIdx] || ''} · ${selectedGroup?.scheduleText || ''}`}
      >
        {selectedGroup && (
          <div className="flex flex-col gap-3">
            {selectedGroup.detail ? (
              <>
                <div className="soft-card p-3 flex flex-col gap-1">
                  <span className="font-label text-tech-sm text-racing">
                    {selectedGroup.detail.primaryLabel}
                  </span>
                  <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                    {selectedGroup.detail.primaryText}
                  </p>
                </div>
                {selectedGroup.detail.secondaryText && (
                  <div className="soft-card p-3 flex flex-col gap-1">
                    <span className="font-label text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {selectedGroup.detail.secondaryLabel}
                    </span>
                    <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                      {selectedGroup.detail.secondaryText}
                    </p>
                  </div>
                )}
                {selectedGroup.detail.vendor && (
                  <div className="soft-card p-3 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-label text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        קבלן / ספק מבצע
                      </div>
                      <div className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                        {selectedGroup.detail.vendor}
                      </div>
                    </div>
                    {selectedGroup.detail.phone && (
                      <a
                        href={`tel:${String(selectedGroup.detail.phone).split('/')[0].replace(/[^\d+*#]/g, '')}`}
                        dir="ltr"
                        className="h-9 px-3 rounded-[10px] eh-pill-active inline-flex items-center gap-1.5 font-tech text-tech-sm shrink-0"
                      >
                        <IconPhone className="w-3.5 h-3.5" />
                        <span>חייג</span>
                      </a>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="soft-card p-3 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                אין פירוט נוסף לקבוצה זו.
              </div>
            )}

            <button
              type="button"
              onClick={() => toggleDone(selectedGroup)}
              className="h-11 rounded-[10px] eh-pill-active font-title text-label-md inline-flex items-center justify-center gap-2"
            >
              <IconCheck className="w-4 h-4" />
              <span>{selectedGroup.doneRecord ? 'בטל סימון ביצוע' : 'סמן טיפול כבוצע'}</span>
            </button>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
