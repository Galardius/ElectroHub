import { useEffect, useMemo, useState } from 'react';
import SignatureModal from '../components/SignatureModal.jsx';
import { IconCheck, IconPen, IconPrinter } from '../components/MobileIcons.jsx';
import {
  emitStorageSync,
  formatStamp,
  getContent,
  getTechName,
  KEYS,
  readJson,
  setTechName,
  writeJson,
} from '../utils/fieldStorage.js';

const GENERAL_CHECKLIST = [
  'בדיקת הזנת חשמל והארקה תקינה',
  'בדיקת לחצים, טמפרטורה ושעונים',
  'בדיקת נזילות, צנרת ואטמים',
  'בדיקת מפסקי בטיחות והגנות',
  'ניקיון כללי וסיום עבודה תקין',
];

const DEFECT_CHIPS = ['נדרש כיוון/כיול', 'נזילה קלה', 'בלאי חלק', 'דרוש שירות ספק'];

function formatFormTitle(def) {
  if (!def) return 'ביקורת שטח';
  return [def.title, def.frequency].filter(Boolean).join(' — ');
}

function buildFreshForm(formId, forms, techOverride) {
  const tech = techOverride ?? getTechName();
  const date = formatStamp();

  if (formId === 'general') {
    return {
      formId: 'general',
      title: 'ביקורת ציוד כללית',
      frequency: 'שטח',
      unitLabel: 'ציוד / מערכת',
      note: '',
      source: null,
      equipmentName: '',
      tech,
      date,
      units: [],
      checks: GENERAL_CHECKLIST,
      dateFields: [],
      items: GENERAL_CHECKLIST.map((check) => ({
        unit: '',
        check,
        label: check,
        status: 'ok',
        note: '',
      })),
      dateValues: [],
      notes: '',
      signatureUrl: '',
    };
  }

  const def = forms.find((f) => f.id === formId) || forms[0];
  if (!def) {
    return buildFreshForm('general', forms, tech);
  }

  const units = Array.isArray(def.units) ? def.units : [];
  const checks = Array.isArray(def.checks) ? def.checks : [];
  const dateFields = Array.isArray(def.dateFields) ? def.dateFields : [];
  const groups = units.length > 0 ? units : [''];

  const items = [];
  const dateValues = [];
  for (const unit of groups) {
    for (const check of checks) {
      items.push({
        unit,
        check,
        label: unit ? `${unit} · ${check}` : check,
        status: 'ok',
        note: '',
      });
    }
    for (const df of dateFields) {
      dateValues.push({ unit, label: df, value: '' });
    }
  }

  return {
    formId: def.id,
    title: def.title,
    frequency: def.frequency || '',
    unitLabel: def.unitLabel || 'מיקום',
    note: def.note || '',
    source: def.source || null,
    equipmentName: formatFormTitle(def),
    tech,
    date,
    units,
    checks,
    dateFields,
    items,
    dateValues,
    notes: '',
    signatureUrl: '',
  };
}

function loadInitialForm(forms) {
  const defaultId = forms[0]?.id || 'general';
  const saved = readJson(KEYS.INSP_DRAFT, null);
  if (saved && saved.formId && Array.isArray(saved.items)) {
    const valid = saved.formId === 'general' || forms.some((f) => f.id === saved.formId);
    if (valid) {
      return {
        ...buildFreshForm(saved.formId, forms, saved.tech),
        ...saved,
        dateValues: Array.isArray(saved.dateValues) ? saved.dateValues : [],
      };
    }
  }
  return buildFreshForm(defaultId, forms);
}

export default function FieldInspectionsView() {
  const content = getContent();
  const ip = content.inspectionPilot || {};
  const inspectionForms = useMemo(
    () => (Array.isArray(content.inspectionForms) ? content.inspectionForms : []),
    [content]
  );

  const equipmentList = useMemo(
    () =>
      Array.from(
        new Set(
          (content.equipmentView?.inventory || [])
            .map((r) => (r.dept ? `${r.name} — ${r.dept}` : r.name))
            .filter(Boolean)
        )
      ),
    [content]
  );

  const [form, setForm] = useState(() => loadInitialForm(inspectionForms));
  const [sigModalOpen, setSigModalOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [history, setHistory] = useState(() => readJson(KEYS.INSP_HISTORY, []));
  const [printRecord, setPrintRecord] = useState(null);

  // Auto-save draft on every change
  useEffect(() => {
    writeJson(KEYS.INSP_DRAFT, form);
  }, [form]);

  // Sync history when updated from elsewhere
  useEffect(() => {
    const onSync = () => setHistory(readJson(KEYS.INSP_HISTORY, []));
    window.addEventListener('eh-field-storage-sync', onSync);
    return () => window.removeEventListener('eh-field-storage-sync', onSync);
  }, []);

  const switchForm = (nextFormId) => {
    setForm(buildFreshForm(nextFormId, inspectionForms, form.tech || getTechName()));
    setFeedback('');
  };

  const setItemStatus = (idx, status) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((it, i) => (i === idx ? { ...it, status } : it)),
    }));
  };

  const setItemNote = (idx, note) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((it, i) => (i === idx ? { ...it, note } : it)),
    }));
  };

  const setDateFieldValue = (unit, label, value) => {
    setForm((prev) => ({
      ...prev,
      dateValues: (prev.dateValues || []).map((dv) =>
        dv.unit === unit && dv.label === label ? { ...dv, value } : dv
      ),
    }));
  };

  const handleMarkAllOk = () => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((it) => ({ ...it, status: 'ok', note: '' })),
    }));
    setFeedback('כל הסעיפים סומנו כ"תקין".');
  };

  const reportTitle =
    form.formId === 'general'
      ? `דוח ביקורת שטח — ${form.equipmentName || 'ציוד אלקטרו-מכני'}`
      : formatFormTitle(form);

  const handleSaveDraft = () => {
    if (form.tech.trim()) setTechName(form.tech.trim());
    const stamp = formatStamp();
    setForm((prev) => ({ ...prev, date: stamp }));

    const drafts = readJson(KEYS.DRAFTS, []);
    const title = reportTitle;
    const nextDrafts = [{ title, date: stamp }, ...drafts.filter((d) => d.title !== title)].slice(0, 15);
    writeJson(KEYS.DRAFTS, nextDrafts);
    emitStorageSync();
    setFeedback(ip.draftSavedMessage || 'הטיוטה נשמרה והתווספה להתראות.');
  };

  const handleSignAndFinish = () => {
    if (!form.tech.trim()) {
      setFeedback('נא להזין שם טכנאי מבצע לפני חתימה.');
      return;
    }
    if (!form.signatureUrl) {
      setSigModalOpen(true);
      return;
    }
    setTechName(form.tech.trim());
    const stamp = formatStamp();
    const defectsFound = form.items.filter((it) => it.status === 'defect');

    if (defectsFound.length > 0) {
      const existingDefects = readJson(KEYS.DEFECTS, []);
      const newDefects = defectsFound.map((d) => ({
        item: `${reportTitle} · ${d.label}${d.note ? ` (${d.note})` : ''}`,
        date: stamp,
      }));
      writeJson(KEYS.DEFECTS, [...newDefects, ...existingDefects]);
    }

    const drafts = readJson(KEYS.DRAFTS, []).filter((d) => d.title !== reportTitle);
    writeJson(KEYS.DRAFTS, drafts);

    const record = {
      id: `insp-${Date.now()}`,
      ...form,
      date: stamp,
      title: reportTitle,
      defectsCount: defectsFound.length,
    };
    const nextHistory = [record, ...history].slice(0, 25);
    setHistory(nextHistory);
    writeJson(KEYS.INSP_HISTORY, nextHistory);
    emitStorageSync();

    setForm((prev) => ({ ...prev, date: stamp }));
    setFeedback(
      defectsFound.length > 0
        ? `הביקורת נחתמה ונשמרה (${defectsFound.length} ליקויים דווחו).`
        : ip.signedOkMessage || 'הביקורת נחתמה ונשמרה בהצלחה (הכל תקין).'
    );
  };

  const triggerPrint = (rec) => {
    if (form.tech.trim()) setTechName(form.tech.trim());
    setPrintRecord(rec);
    setTimeout(() => {
      window.print();
    }, 80);
  };

  // Group checklist items and date fields by unit for display
  const groupedUnits = useMemo(() => {
    const map = new Map();
    form.items.forEach((item, idx) => {
      const key = item.unit || '';
      if (!map.has(key)) map.set(key, { unit: key, items: [], dates: [] });
      map.get(key).items.push({ ...item, idx });
    });
    (form.dateValues || []).forEach((dv) => {
      const key = dv.unit || '';
      if (!map.has(key)) map.set(key, { unit: key, items: [], dates: [] });
      map.get(key).dates.push(dv);
    });
    return Array.from(map.values());
  }, [form.items, form.dateValues]);

  const activePrint = printRecord || { ...form, title: reportTitle };
  const printUnits = Array.isArray(activePrint.units) ? activePrint.units : [];
  const printChecks = Array.isArray(activePrint.checks) ? activePrint.checks : [];
  const printDateFields = Array.isArray(activePrint.dateFields) ? activePrint.dateFields : [];
  const printHasMatrix = printUnits.length > 0 && (printChecks.length > 0 || printDateFields.length > 0);
  const printDefectsCount = (activePrint.items || []).filter((it) => it.status === 'defect').length;

  return (
    <>
      <div className="flex flex-col gap-3 pb-10 no-print">
        {/* Official 10-Forms Selector + Mark All OK */}
        <div className="eh-shell flex flex-col gap-2.5">
          <div className="flex flex-col gap-1">
            <label
              htmlFor="eh-mob-form-select"
              className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              {ip.formLabel || 'בחר טופס ביקורת'} ({inspectionForms.length} טפסים רשמיים)
            </label>
            <select
              id="eh-mob-form-select"
              value={form.formId}
              onChange={(e) => switchForm(e.target.value)}
              className="w-full h-10 rounded-[10px] bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface px-3 font-body text-body-md focus:border-racing focus:ring-0"
            >
              {inspectionForms.map((f) => (
                <option key={f.id} value={f.id}>
                  {formatFormTitle(f)}
                </option>
              ))}
              <option value="general">ביקורת ציוד כללית — שטח</option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="min-w-0 flex-1">
              <span
                className="font-tech text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                dir="ltr"
              >
                {form.frequency ? `INSPECTION · ${form.frequency}` : 'FIELD · INSPECTION'}
              </span>
              <h1 className="font-title text-headline-md text-light-on-surface dark:text-dark-on-surface leading-snug">
                {reportTitle}
              </h1>
            </div>
            {form.items.length > 0 && (
              <button
                type="button"
                onClick={handleMarkAllOk}
                className="h-9 px-3 rounded-[10px] eh-pill-active font-title text-label-md shrink-0"
              >
                הכל תקין
              </button>
            )}
          </div>

          {form.note && (
            <p className="font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant border-t border-light-outline-variant dark:border-dark-outline-variant pt-2">
              {form.note}
            </p>
          )}
        </div>

        {/* Auto-filled Tech & Date + Optional Equipment Picker */}
        <div className="eh-shell flex flex-col gap-2.5">
          {form.formId === 'general' && (
            <div className="flex flex-col gap-1">
              <label className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                בחירת ציוד / מערכת
              </label>
              <input
                type="text"
                list="eh-mob-equip-list"
                value={form.equipmentName}
                onChange={(e) => setForm((prev) => ({ ...prev, equipmentName: e.target.value }))}
                placeholder="הקלד או בחר ציוד..."
                className="w-full h-10 rounded-[10px] bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface px-3 font-body text-body-md focus:border-racing focus:ring-0"
              />
              <datalist id="eh-mob-equip-list">
                {equipmentList.map((eq) => (
                  <option key={eq} value={eq} />
                ))}
              </datalist>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1">
              <label className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                שם הטכנאי *
              </label>
              <input
                type="text"
                value={form.tech}
                onChange={(e) => setForm((prev) => ({ ...prev, tech: e.target.value }))}
                placeholder="שם טכנאי..."
                className="w-full h-10 rounded-[10px] bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface px-3 font-body text-body-md focus:border-racing focus:ring-0"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                תאריך ושעה
              </label>
              <input
                type="text"
                readOnly
                dir="ltr"
                value={form.date}
                className="w-full h-10 rounded-[10px] bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant px-3 font-tech text-tech-sm tabular-nums text-right"
              />
            </div>
          </div>
        </div>

        {/* Unit-Grouped Interactive Checklist & Date Fields */}
        <div className="flex flex-col gap-2.5">
          {groupedUnits.map((grp) => (
            <div key={grp.unit || '__single__'} className="eh-shell flex flex-col gap-2">
              {grp.unit && (
                <div className="flex items-center justify-between px-1">
                  <h2 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                    {grp.unit}
                  </h2>
                  <span className="font-tech text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {form.unitLabel || 'יחידה'}
                  </span>
                </div>
              )}

              {grp.items.map((item) => {
                const isDefect = item.status === 'defect';
                return (
                  <div
                    key={`${item.label}-${item.idx}`}
                    className={`soft-card p-3 flex flex-col gap-2.5 ${isDefect ? 'border-external' : ''}`}
                  >
                    <div className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface">
                      {item.check || item.label}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setItemStatus(item.idx, 'ok')}
                        className={`h-10 rounded-[10px] font-title text-label-md transition-colors ${
                          !isDefect
                            ? 'eh-pill-active'
                            : 'eh-btn-tactile border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                        }`}
                      >
                        {ip.okLabel || 'תקין'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setItemStatus(item.idx, 'defect')}
                        className={`h-10 rounded-[10px] font-title text-label-md transition-colors ${
                          isDefect
                            ? 'bg-external text-white'
                            : 'eh-btn-tactile border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                        }`}
                      >
                        {ip.defectLabel || 'ליקוי'}
                      </button>
                    </div>

                    {isDefect && (
                      <div className="flex flex-col gap-1.5 pt-1">
                        <div className="flex flex-wrap gap-1.5">
                          {DEFECT_CHIPS.map((chip) => (
                            <button
                              key={chip}
                              type="button"
                              onClick={() => setItemNote(item.idx, chip)}
                              className="px-2 py-0.5 rounded-[7px] eh-badge-external font-label text-tech-sm"
                            >
                              {chip}
                            </button>
                          ))}
                        </div>
                        <input
                          type="text"
                          value={item.note}
                          onChange={(e) => setItemNote(item.idx, e.target.value)}
                          placeholder="פירוט הליקוי..."
                          className="w-full h-9 rounded-[9px] bg-light-surface dark:bg-dark-surface border border-external text-light-on-surface dark:text-dark-on-surface px-3 font-body text-label-md focus:ring-0"
                        />
                      </div>
                    )}
                  </div>
                );
              })}

              {grp.dates.map((dv) => (
                <label
                  key={`${dv.unit}-${dv.label}`}
                  className="soft-card p-3 flex flex-col gap-1.5"
                >
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {dv.label}
                  </span>
                  <input
                    type="date"
                    dir="ltr"
                    value={dv.value}
                    onChange={(e) => setDateFieldValue(dv.unit, dv.label, e.target.value)}
                    className="w-full h-10 rounded-[10px] bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface px-3 font-tech text-tech-sm tabular-nums"
                  />
                </label>
              ))}
            </div>
          ))}
        </div>

        {/* Notes & Signature Card */}
        <div className="eh-shell flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <label className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              הערות וממצאים כלליים
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
              placeholder={ip.notesPlaceholder || 'הערות טכנאי...'}
              className="w-full rounded-[10px] bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface px-3 py-2 font-body text-body-md focus:border-racing focus:ring-0"
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                חתימה דיגיטלית
              </span>
              <button
                type="button"
                onClick={() => setSigModalOpen(true)}
                className="inline-flex items-center gap-1.5 font-title text-label-md text-racing"
              >
                <IconPen className="w-4 h-4" />
                <span>{form.signatureUrl ? 'עדכן חתימה' : 'פתח מודל חתימה'}</span>
              </button>
            </div>

            {form.signatureUrl ? (
              <button
                type="button"
                onClick={() => setSigModalOpen(true)}
                className="p-3 flex items-center justify-center bg-white border border-light-outline-variant dark:border-dark-outline-variant rounded-[12px]"
              >
                <img src={form.signatureUrl} alt="חתימה דיגיטלית" className="max-h-24 w-auto" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setSigModalOpen(true)}
                className="h-16 rounded-[12px] border border-dashed border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center gap-2 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                <IconPen className="w-4 h-4 text-racing" />
                <span>לחץ כאן לחתימה נוחה במסך מלא</span>
              </button>
            )}
          </div>

          {feedback && <p className="font-label text-label-md text-racing">{feedback}</p>}

          {/* Action Buttons */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            <button
              type="button"
              onClick={handleSaveDraft}
              className="h-11 rounded-[10px] eh-btn-tactile border border-light-outline-variant dark:border-dark-outline-variant font-title text-label-md text-light-on-surface dark:text-dark-on-surface"
            >
              שמור טיוטה
            </button>
            <button
              type="button"
              onClick={handleSignAndFinish}
              className="h-11 rounded-[10px] eh-pill-active font-title text-label-md inline-flex items-center justify-center gap-1"
            >
              <IconCheck className="w-4 h-4" />
              <span>חתום וסיים</span>
            </button>
            <button
              type="button"
              onClick={() => triggerPrint(null)}
              className="h-11 rounded-[10px] eh-btn-tactile border border-light-outline-variant dark:border-dark-outline-variant font-title text-label-md text-light-on-surface dark:text-dark-on-surface inline-flex items-center justify-center gap-1.5"
            >
              <IconPrinter className="w-4 h-4 text-racing" />
              <span>הדפס A4</span>
            </button>
          </div>
        </div>

        {/* Binder Archive — Recent Signed Inspections */}
        {history.length > 0 && (
          <div className="eh-shell flex flex-col gap-2">
            <h2 className="font-title text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant px-1">
              ארכיון קלסר ביקורות ({history.length})
            </h2>
            {history.slice(0, 6).map((rec) => (
              <div key={rec.id} className="soft-card p-3 flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
                    {rec.title}
                  </div>
                  <div
                    className="font-tech text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    dir="ltr"
                  >
                    {rec.date} · {rec.tech || '—'}
                    {rec.defectsCount > 0 ? ` · ${rec.defectsCount} ליקויים` : ' · תקין'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => triggerPrint(rec)}
                  className="h-8 px-2.5 rounded-[8px] eh-btn-tactile border border-light-outline-variant dark:border-dark-outline-variant inline-flex items-center gap-1 font-label text-tech-sm shrink-0"
                >
                  <IconPrinter className="w-3.5 h-3.5" />
                  <span>הדפס A4</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Dedicated A4 Print Sheet (Visible ONLY when printing) */}
      <div id="mobile-print-sheet" dir="rtl">
        <div className="eh-print-header">
          <div>
            <div className="eh-print-org">
              המרכז הרפואי האוניברסיטאי ברזילי · המחלקה לשירותים טכניים · תחום אלקטרו-מכניקה
            </div>
            <h1>{activePrint.title || reportTitle}</h1>
          </div>
          <div className="eh-print-meta" dir="ltr">
            {activePrint.date}
          </div>
        </div>

        <div className="eh-print-info-grid">
          <div>
            <strong>שם הטכנאי המבצע:</strong> {activePrint.tech || '—'}
          </div>
          <div>
            <strong>תוצאה מסכמת:</strong>{' '}
            {printDefectsCount > 0 ? `${printDefectsCount} ליקויים` : 'תקין'}
          </div>
        </div>

        {activePrint.note && (
          <div className="eh-print-notes">
            <strong>הנחיית טופס:</strong> {activePrint.note}
          </div>
        )}

        {printHasMatrix ? (
          <table className="eh-print-table">
            <thead>
              <tr>
                <th>#</th>
                <th>{activePrint.unitLabel || 'מיקום'}</th>
                {printChecks.map((chk) => (
                  <th key={chk}>{chk}</th>
                ))}
                {printDateFields.map((df) => (
                  <th key={df}>{df}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {printUnits.map((unit, uIdx) => (
                <tr key={unit}>
                  <td dir="ltr">{uIdx + 1}</td>
                  <td>
                    <strong>{unit}</strong>
                  </td>
                  {printChecks.map((chk) => {
                    const match = (activePrint.items || []).find(
                      (it) => it.unit === unit && (it.check === chk || it.label === `${unit} · ${chk}`)
                    );
                    const isDef = match?.status === 'defect';
                    return (
                      <td key={chk}>
                        {isDef ? `✗ ליקוי${match?.note ? ` (${match.note})` : ''}` : '✓ תקין'}
                      </td>
                    );
                  })}
                  {printDateFields.map((df) => {
                    const dv = (activePrint.dateValues || []).find(
                      (d) => d.unit === unit && d.label === df
                    );
                    return (
                      <td key={df} dir="ltr">
                        {dv?.value || '—'}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="eh-print-table">
            <thead>
              <tr>
                <th>#</th>
                <th>סעיף בדיקה</th>
                <th>תוצאה</th>
                <th>הערות / ממצאים</th>
              </tr>
            </thead>
            <tbody>
              {(activePrint.items || []).map((it, idx) => (
                <tr key={`${it.label}-${idx}`}>
                  <td dir="ltr">{idx + 1}</td>
                  <td>{it.check || it.label}</td>
                  <td>{it.status === 'defect' ? '✗ ליקוי' : '✓ תקין'}</td>
                  <td>{it.note || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {activePrint.notes && (
          <div className="eh-print-notes">
            <strong>הערות וממצאים כלליים:</strong>
            <p>{activePrint.notes}</p>
          </div>
        )}

        <div className="eh-print-sig-row">
          <div>
            <strong>חתימת הטכנאי:</strong>
            {activePrint.signatureUrl ? (
              <img src={activePrint.signatureUrl} alt="חתימה דיגיטלית" className="eh-print-sig-img" />
            ) : (
              <div className="eh-print-sig-line" />
            )}
          </div>
          <div className="eh-print-org" style={{ marginTop: '12px' }}>
            תורן אלקטרו-מכניקה: 4507 · המחלקה לשירותים טכניים, ביה״ח ברזילי
          </div>
        </div>
      </div>

      <SignatureModal
        open={sigModalOpen}
        initialDataUrl={form.signatureUrl}
        onClose={() => setSigModalOpen(false)}
        onConfirm={(dataUrl) => {
          setForm((prev) => ({ ...prev, signatureUrl: dataUrl }));
          setSigModalOpen(false);
          setFeedback('החתימה נוספה לטופס.');
        }}
      />
    </>
  );
}
