import { useEffect, useMemo, useState } from 'react';
import BottomSheet from '../components/BottomSheet.jsx';
import { IconCheck, IconPhone, IconPlus, IconSearch } from '../components/MobileIcons.jsx';
import {
  emitStorageSync,
  findMatchingVendor,
  formatStamp,
  getContent,
  getTechName,
  KEYS,
  readJson,
  setTechName,
  writeJson,
} from '../utils/fieldStorage.js';

const QUICK_SYMPTOMS = [
  'תקלת חיישן / בקר',
  'נזילת מים / קיטור',
  'רעש / רעידות חריגות',
  'קצר / קפיצת מאמ"ת',
  'דרוש כיול / שירות ספק',
];

export default function FieldFaultsView({ openNewSignal = 0 }) {
  const content = getContent();
  const knowledgeFaults = content.itemsByPath?.faults || [];
  const inventoryNames = useMemo(
    () =>
      Array.from(
        new Set(
          (content.equipmentView?.inventory || [])
            .map((item) => (item.dept ? `${item.name} (${item.dept})` : item.name))
            .filter(Boolean)
        )
      ),
    [content]
  );

  const [subTab, setSubTab] = useState('log'); // 'log' | 'guide'
  const [statusFilter, setStatusFilter] = useState('open'); // 'open' | 'resolved' | 'all'
  const [query, setQuery] = useState('');
  const [fieldFaults, setFieldFaults] = useState(() => readJson(KEYS.FIELD_FAULTS, []));
  const [inspDefects, setInspDefects] = useState(() => readJson(KEYS.DEFECTS, []));
  const [selectedGuide, setSelectedGuide] = useState(null);
  const [selectedFieldFault, setSelectedFieldFault] = useState(null);
  const [newSheetOpen, setNewSheetOpen] = useState(false);

  // New fault form state
  const [equipInput, setEquipInput] = useState('');
  const [deptInput, setDeptInput] = useState('');
  const [severity, setSeverity] = useState('normal'); // 'urgent' | 'normal'
  const [descInput, setDescInput] = useState('');
  const [techInput, setTechInput] = useState(() => getTechName());

  useEffect(() => {
    if (openNewSignal > 0) {
      setTechInput(getTechName());
      setNewSheetOpen(true);
    }
  }, [openNewSignal]);

  useEffect(() => {
    const onSync = () => {
      setFieldFaults(readJson(KEYS.FIELD_FAULTS, []));
      setInspDefects(readJson(KEYS.DEFECTS, []));
    };
    window.addEventListener('eh-field-storage-sync', onSync);
    return () => window.removeEventListener('eh-field-storage-sync', onSync);
  }, []);

  const filteredGuide = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return knowledgeFaults;
    return knowledgeFaults.filter((f) =>
      `${f.title || ''} ${f.code || ''} ${f.deptLabel || ''} ${f.meta || ''} ${f.fix || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [knowledgeFaults, query]);

  const filteredLog = useMemo(() => {
    const q = query.trim().toLowerCase();
    return fieldFaults.filter((f) => {
      if (statusFilter === 'open' && f.status === 'resolved') return false;
      if (statusFilter === 'resolved' && f.status !== 'resolved') return false;
      if (!q) return true;
      return `${f.equipment || ''} ${f.dept || ''} ${f.description || ''} ${f.tech || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [fieldFaults, statusFilter, query]);

  const equipSuggestions = useMemo(() => {
    const q = equipInput.trim().toLowerCase();
    if (!q || q.length < 2) return [];
    return inventoryNames.filter((n) => n.toLowerCase().includes(q)).slice(0, 5);
  }, [equipInput, inventoryNames]);

  const handleCreateFault = (e) => {
    e.preventDefault();
    if (!equipInput.trim()) return;
    if (techInput.trim()) setTechName(techInput.trim());

    const entry = {
      id: `ff-${Date.now()}`,
      equipment: equipInput.trim(),
      dept: deptInput.trim(),
      severity,
      description: descInput.trim() || 'נפתחה קריאת שטח',
      tech: techInput.trim() || 'טכנאי משמרת',
      createdAt: formatStamp(),
      status: 'open',
      resolution: '',
    };

    const next = [entry, ...fieldFaults];
    setFieldFaults(next);
    writeJson(KEYS.FIELD_FAULTS, next);
    emitStorageSync();

    setEquipInput('');
    setDeptInput('');
    setDescInput('');
    setSeverity('normal');
    setNewSheetOpen(false);
    setSubTab('log');
    setStatusFilter('open');
  };

  const handleToggleResolve = (faultId) => {
    const next = fieldFaults.map((f) => {
      if (f.id !== faultId) return f;
      const isResolved = f.status === 'resolved';
      return {
        ...f,
        status: isResolved ? 'open' : 'resolved',
        resolvedAt: isResolved ? '' : formatStamp(),
      };
    });
    setFieldFaults(next);
    writeJson(KEYS.FIELD_FAULTS, next);
    emitStorageSync();
    setSelectedFieldFault((prev) => (prev ? next.find((x) => x.id === prev.id) || null : null));
  };

  const handleCloseInspDefect = (idx) => {
    const next = inspDefects.filter((_, i) => i !== idx);
    setInspDefects(next);
    writeJson(KEYS.DEFECTS, next);
    emitStorageSync();
  };

  return (
    <div className="flex flex-col gap-3 pb-20">
      {/* Sticky Search + Sub-Tabs (WhatsApp style) */}
      <div className="eh-shell flex flex-col gap-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('log')}
            className={`flex-1 h-9 rounded-[10px] font-title text-label-md transition-colors ${
              subTab === 'log' ? 'eh-pill-active' : 'eh-pill-idle'
            }`}
          >
            יומן תקלות שטח ({fieldFaults.filter((f) => f.status !== 'resolved').length + inspDefects.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('guide')}
            className={`flex-1 h-9 rounded-[10px] font-title text-label-md transition-colors ${
              subTab === 'guide' ? 'eh-pill-active' : 'eh-pill-idle'
            }`}
          >
            ספר תקלות ({knowledgeFaults.length})
          </button>
        </div>

        <div className="tactile-search flex items-center gap-2 px-3 h-10">
          <IconSearch className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={subTab === 'log' ? 'חפש ציוד, מחלקה או תיאור...' : 'חפש קוד תקלה, מכונה או פתרון...'}
            className="w-full bg-transparent border-0 p-0 text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus:ring-0"
          />
        </div>

        {subTab === 'log' && (
          <div className="flex items-center gap-1.5">
            {[
              { id: 'open', label: 'פתוחות' },
              { id: 'resolved', label: 'טופלו' },
              { id: 'all', label: 'הכל' },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setStatusFilter(pill.id)}
                className={`h-8 px-3 rounded-[9px] font-label text-label-md transition-colors ${
                  statusFilter === pill.id ? 'eh-pill-active' : 'eh-pill-idle'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* LOG TAB */}
      {subTab === 'log' && (
        <div className="flex flex-col gap-2.5">
          {/* Open Defects from Inspection Forms */}
          {statusFilter !== 'resolved' && inspDefects.length > 0 && (
            <div className="eh-shell flex flex-col gap-2">
              <div className="flex items-center justify-between px-1">
                <span className="font-title text-label-md text-external-bright">
                  ליקויים פתוחים מביקורות ({inspDefects.length})
                </span>
              </div>
              {inspDefects.map((def, idx) => (
                <div
                  key={`${def.item}-${idx}`}
                  className="soft-card p-3 border-external flex items-center justify-between gap-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
                      {def.item}
                    </div>
                    <div className="font-tech text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums" dir="ltr">
                      {def.date}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCloseInspDefect(idx)}
                    className="h-8 px-3 rounded-[9px] eh-badge-external font-label text-tech-sm shrink-0"
                  >
                    סגור ליקוי
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Field Faults List */}
          <div className="eh-shell flex flex-col gap-2">
            {filteredLog.length === 0 ? (
              <div className="soft-card p-6 text-center flex flex-col items-center gap-2">
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {statusFilter === 'open' ? 'אין תקלות שטח פתוחות כרגע.' : 'לא נמצאו תקלות תואמות.'}
                </p>
                <button
                  type="button"
                  onClick={() => setNewSheetOpen(true)}
                  className="h-9 px-4 rounded-[10px] eh-pill-active font-title text-label-md"
                >
                  דווח תקלה חדשה
                </button>
              </div>
            ) : (
              filteredLog.map((f) => {
                const isResolved = f.status === 'resolved';
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSelectedFieldFault(f)}
                    className="soft-card p-3.5 flex flex-col gap-1.5 text-right"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                        {f.equipment}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-label text-tech-sm shrink-0 ${
                          isResolved
                            ? 'eh-badge-neutral'
                            : f.severity === 'urgent'
                              ? 'eh-badge-external'
                              : 'eh-pill-active'
                        }`}
                      >
                        {isResolved ? 'טופל' : f.severity === 'urgent' ? 'דחוף' : 'פתוחה'}
                      </span>
                    </div>
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2">
                      {f.description}
                    </p>
                    <div className="flex items-center justify-between text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant pt-0.5">
                      <span>{f.dept || f.tech}</span>
                      <span className="font-tech tabular-nums" dir="ltr">
                        {f.createdAt}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* KNOWLEDGE GUIDE TAB */}
      {subTab === 'guide' && (
        <div className="eh-shell flex flex-col gap-2">
          {filteredGuide.length === 0 ? (
            <div className="soft-card p-6 text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              לא נמצאו תקלות התואמות לחיפוש.
            </div>
          ) : (
            filteredGuide.map((f) => (
              <button
                key={f.id || `${f.title}-${f.code}`}
                type="button"
                onClick={() => setSelectedGuide(f)}
                className="soft-card p-3.5 flex flex-col gap-1.5 text-right"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                    {f.title}
                  </span>
                  {f.deptLabel && (
                    <span className="px-2 py-0.5 rounded-full eh-badge-neutral font-label text-tech-sm shrink-0">
                      {f.deptLabel}
                    </span>
                  )}
                </div>
                {f.code && (
                  <span className="font-tech text-tech-sm text-racing text-right" dir="ltr">
                    {f.code}
                  </span>
                )}
                {f.fix && (
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2">
                    {f.fix}
                  </p>
                )}
              </button>
            ))
          )}
        </div>
      )}

      {/* Floating Action Button (WhatsApp style +) */}
      <button
        type="button"
        onClick={() => {
          setTechInput(getTechName());
          setNewSheetOpen(true);
        }}
        aria-label="דווח תקלה חדשה"
        className="eh-mob-fab no-print"
      >
        <IconPlus className="w-6 h-6" />
      </button>

      {/* New Field Fault Bottom Sheet */}
      <BottomSheet
        open={newSheetOpen}
        onClose={() => setNewSheetOpen(false)}
        title="דיווח תקלת שטח חדשה"
        subtitle="מילוי מהיר עם השלמה אוטומטית מהמאגר"
      >
        <form id="new-field-fault-form" onSubmit={handleCreateFault} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <label className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              ציוד / מערכת *
            </label>
            <input
              type="text"
              required
              value={equipInput}
              onChange={(e) => setEquipInput(e.target.value)}
              placeholder="הקלד שם מכונה (למשל: אוטוקלב, מדחס)..."
              className="w-full h-10 rounded-[10px] bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface px-3 font-body text-body-md focus:border-racing focus:ring-0"
            />
            {equipSuggestions.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {equipSuggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setEquipInput(s)}
                    className="px-2.5 py-1 rounded-[8px] eh-badge-neutral font-label text-tech-sm text-right"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1">
              <label className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                מחלקה / מיקום
              </label>
              <input
                type="text"
                value={deptInput}
                onChange={(e) => setDeptInput(e.target.value)}
                placeholder="למשל: אספקה סטרילית"
                className="w-full h-10 rounded-[10px] bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface px-3 font-body text-body-md focus:border-racing focus:ring-0"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                שם טכנאי
              </label>
              <input
                type="text"
                value={techInput}
                onChange={(e) => setTechInput(e.target.value)}
                placeholder="שם טכנאי..."
                className="w-full h-10 rounded-[10px] bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface px-3 font-body text-body-md focus:border-racing focus:ring-0"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              דחיפות
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSeverity('normal')}
                className={`h-9 rounded-[10px] font-title text-label-md ${
                  severity === 'normal' ? 'eh-pill-active' : 'eh-pill-idle border border-light-outline-variant dark:border-dark-outline-variant'
                }`}
              >
                רגילה
              </button>
              <button
                type="button"
                onClick={() => setSeverity('urgent')}
                className={`h-9 rounded-[10px] font-title text-label-md ${
                  severity === 'urgent'
                    ? 'bg-external text-white'
                    : 'eh-pill-idle border border-light-outline-variant dark:border-dark-outline-variant'
                }`}
              >
                דחופה / השבתה
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              תיאור התקלה (או בחירה מהירה)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_SYMPTOMS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setDescInput((prev) => (prev ? `${prev} · ${chip}` : chip))}
                  className="px-2.5 py-1 rounded-[8px] eh-btn-tactile border border-light-outline-variant dark:border-dark-outline-variant font-label text-tech-sm text-light-on-surface dark:text-dark-on-surface"
                >
                  + {chip}
                </button>
              ))}
            </div>
            <textarea
              rows={2}
              value={descInput}
              onChange={(e) => setDescInput(e.target.value)}
              placeholder="פרטי התקלה בשטח..."
              className="w-full rounded-[10px] bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface px-3 py-2 font-body text-body-md focus:border-racing focus:ring-0"
            />
          </div>

          <button type="submit" className="h-11 rounded-[10px] eh-pill-active font-title text-label-md mt-1">
            שמור תקלה ביומן השטח
          </button>
        </form>
      </BottomSheet>

      {/* Field Fault Detail Sheet */}
      <BottomSheet
        open={Boolean(selectedFieldFault)}
        onClose={() => setSelectedFieldFault(null)}
        title={selectedFieldFault?.equipment}
        subtitle={selectedFieldFault?.createdAt}
      >
        {selectedFieldFault && (() => {
          const vendor = findMatchingVendor(`${selectedFieldFault.equipment} ${selectedFieldFault.dept}`);
          const isResolved = selectedFieldFault.status === 'resolved';
          return (
            <div className="flex flex-col gap-3">
              <div className="soft-card p-3 flex flex-col gap-1.5">
                <span className="font-label text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  תיאור וממצאים
                </span>
                <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                  {selectedFieldFault.description}
                </p>
                <div className="flex items-center justify-between pt-1 text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span>טכנאי: {selectedFieldFault.tech}</span>
                  {selectedFieldFault.dept && <span>מיקום: {selectedFieldFault.dept}</span>}
                </div>
              </div>

              {vendor && (
                <a
                  href={`tel:${String(vendor.phone).replace(/[^\d+*#]/g, '')}`}
                  className="h-11 px-4 rounded-[10px] eh-btn-tactile border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between"
                >
                  <span className="font-title text-label-md text-light-on-surface dark:text-dark-on-surface">
                    חייג לספק: {vendor.title}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-tech text-tech-sm text-racing" dir="ltr">
                    <IconPhone className="w-4 h-4" />
                    {vendor.phone}
                  </span>
                </a>
              )}

              <button
                type="button"
                onClick={() => handleToggleResolve(selectedFieldFault.id)}
                className={`h-11 rounded-[10px] font-title text-label-md inline-flex items-center justify-center gap-2 ${
                  isResolved
                    ? 'eh-btn-tactile border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                    : 'eh-pill-active'
                }`}
              >
                <IconCheck className="w-4 h-4" />
                <span>{isResolved ? 'החזר לסטטוס פתוחה' : 'סמן תקלה כטופלה'}</span>
              </button>
            </div>
          );
        })()}
      </BottomSheet>

      {/* Knowledge Fault Detail Sheet */}
      <BottomSheet
        open={Boolean(selectedGuide)}
        onClose={() => setSelectedGuide(null)}
        title={selectedGuide?.title}
        subtitle={selectedGuide?.deptLabel}
      >
        {selectedGuide && (() => {
          const vendor = findMatchingVendor(`${selectedGuide.title} ${selectedGuide.deptLabel}`);
          return (
            <div className="flex flex-col gap-3">
              {selectedGuide.code && (
                <div className="soft-card p-3">
                  <div className="font-label text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    קוד / תקלה
                  </div>
                  <div className="font-tech text-title-sm text-racing pt-0.5" dir="ltr">
                    {selectedGuide.code}
                  </div>
                </div>
              )}
              {selectedGuide.meta && (
                <div className="soft-card p-3">
                  <div className="font-label text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    תסמינים
                  </div>
                  <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface pt-0.5">
                    {selectedGuide.meta}
                  </p>
                </div>
              )}
              {selectedGuide.fix && (
                <div className="soft-card p-3 border-racing/40">
                  <div className="font-label text-tech-sm text-racing">פתרון מומלץ בשטח</div>
                  <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface pt-1 leading-relaxed">
                    {selectedGuide.fix}
                  </p>
                </div>
              )}
              {vendor && (
                <a
                  href={`tel:${String(vendor.phone).replace(/[^\d+*#]/g, '')}`}
                  className="h-11 px-4 rounded-[10px] eh-pill-active flex items-center justify-between"
                >
                  <span className="font-title text-label-md">חייג לספק: {vendor.title}</span>
                  <span className="inline-flex items-center gap-1.5 font-tech text-tech-sm" dir="ltr">
                    <IconPhone className="w-4 h-4" />
                    {vendor.phone}
                  </span>
                </a>
              )}
            </div>
          );
        })()}
      </BottomSheet>
    </div>
  );
}
