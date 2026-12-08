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
  { label: 'בדיקת הזנת חשמל והארקה תקינה' },
  { label: 'בדיקת לחצים, טמפרטורה ושעונים' },
  { label: 'בדיקת נזילות, צנרת ואטמים' },
  { label: 'בדיקת מפסקי בטיחות והגנות' },
  { label: 'ניקיון כללי וסיום עבודה תקין' },
];

const DEFECT_CHIPS = ['נדרש כיוון/כיול', 'נזילה קלה', 'בלאי חלק', 'דרוש שירות ספק'];

function buildInitialDraft(templateId, ip) {
  const saved = readJson(KEYS.INSP_DRAFT, null);
  if (saved && saved.templateId === templateId) {
    return saved;
  }
  const sourceItems = templateId === 'pilot' ? ip.checklist || [] : GENERAL_CHECKLIST;
  return {
    templateId,
    equipmentName: templateId === 'pilot' ? ip.draftTitle || 'אוטוקלבים 11–13' : '',
    tech: getTechName(),
    date: formatStamp(),
    items: sourceItems.map((it) => ({
      label: typeof it === 'string' ? it : it.label || '',
      status: 'ok',
      note: '',
    })),
    notes: '',
    signatureUrl: '',
  };
}

export default function FieldInspectionsView() {
  const content = getContent();
  const ip = content.inspectionPilot || {};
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

  const [templateId, setTemplateId] = useState(() => {
    const saved = readJson(KEYS.INSP_DRAFT, null);
    return saved?.templateId || 'pilot';
  });
  const [form, setForm] = useState(() => buildInitialDraft(templateId, ip));
  const [sigModalOpen, setSigModalOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [history, setHistory] = useState(() => readJson(KEYS.INSP_HISTORY, []));

  // Auto-save draft on every change
  useEffect(() => {
    writeJson(KEYS.INSP_DRAFT, form);
  }, [form]);

  const switchTemplate = (nextId) => {
    setTemplateId(nextId);
    const sourceItems = nextId === 'pilot' ? ip.checklist || [] : GENERAL_CHECKLIST;
    setForm({
      templateId: nextId,
      equipmentName: nextId === 'pilot' ? ip.draftTitle || 'אוטוקלבים 11–13' : '',
      tech: form.tech || getTechName(),
      date: formatStamp(),
      items: sourceItems.map((it) => ({
        label: typeof it === 'string' ? it : it.label || '',
        status: 'ok',
        note: '',
      })),
      notes: '',
      signatureUrl: '',
    });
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

  const handleMarkAllOk = () => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((it) => ({ ...it, status: 'ok', note: '' })),
    }));
    setFeedback('כל הסעיפים סומנו כ"תקין".');
  };

  const handleSaveDraft = () => {
    if (form.tech.trim()) setTechName(form.tech.trim());
    const stamp = formatStamp();
    setForm((prev) => ({ ...prev, date: stamp }));

    const drafts = readJson(KEYS.DRAFTS, []);
    const title = form.equipmentName || ip.draftTitle || 'ביקורת שטח';
    const nextDrafts = [{ title, date: stamp }, ...drafts.filter((d) => d.title !== title)].slice(0, 10);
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

    // Sync defects to shared electrohub_defects
    if (defectsFound.length > 0) {
      const existingDefects = readJson(KEYS.DEFECTS, []);
      const newDefects = defectsFound.map((d) => ({
        item: `${form.equipmentName || 'ביקורת'}: ${d.label}${d.note ? ` (${d.note})` : ''}`,
        date: stamp,
      }));
      writeJson(KEYS.DEFECTS, [...newDefects, ...existingDefects]);
    }

    // Remove matching draft
    const title = form.equipmentName || ip.draftTitle || 'ביקורת שטח';
    const drafts = readJson(KEYS.DRAFTS, []).filter((d) => d.title !== title);
    writeJson(KEYS.DRAFTS, drafts);

    // Save to signed history
    const record = {
      id: `insp-${Date.now()}`,
      ...form,
      date: stamp,
      title: templateId === 'pilot' ? ip.title : `ביקורת שטח — ${form.equipmentName || 'ציוד מחלקתי'}`,
      defectsCount: defectsFound.length,
    };
    const nextHistory = [record, ...history].slice(0, 15);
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

  const handlePrint = () => {
    if (form.tech.trim()) setTechName(form.tech.trim());
    window.print();
  };

  const reportTitle =
    templateId === 'pilot'
      ? ip.title || 'ביקורת חודשית — אוטוקלבים 11, 12, 13'
      : `דוח ביקורת שטח — ${form.equipmentName || 'ציוד אלקטרו-מכני'}`;

  return (
    <>
      <div className="flex flex-col gap-3 pb-10 no-print">
        {/* Template Switcher + Mark All OK */}
        <div className="eh-shell flex flex-col gap-2.5">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => switchTemplate('pilot')}
              className={`h-9 rounded-[10px] font-title text-label-md ${
                templateId === 'pilot' ? 'eh-pill-active' : 'eh-pill-idle'
              }`}
            >
              פיילוט אוטוקלבים
            </button>
            <button
              type="button"
              onClick={() => switchTemplate('general')}
              className={`h-9 rounded-[10px] font-title text-label-md ${
                templateId === 'general' ? 'eh-pill-active' : 'eh-pill-idle'
              }`}
            >
              ביקורת ציוד כללית
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="min-w-0 flex-1">
              <span className="font-tech text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant" dir="ltr">
                {templateId === 'pilot' ? ip.badge : 'FIELD · INSPECTION'}
              </span>
              <h1 className="font-title text-headline-md text-light-on-surface dark:text-dark-on-surface leading-snug">
                {reportTitle}
              </h1>
            </div>
            <button
              type="button"
              onClick={handleMarkAllOk}
              className="h-9 px-3 rounded-[10px] eh-pill-active font-title text-label-md shrink-0"
            >
              הכל תקין
            </button>
          </div>
        </div>

        {/* Auto-filled Tech & Date + Equipment Picker */}
        <div className="eh-shell flex flex-col gap-2.5">
          {templateId === 'general' && (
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

        {/* Interactive Checklist */}
        <div className="eh-shell flex flex-col gap-2">
          {form.items.map((item, idx) => {
            const isDefect = item.status === 'defect';
            return (
              <div
                key={`${item.label}-${idx}`}
                className={`soft-card p-3 flex flex-col gap-2.5 ${isDefect ? 'border-external' : ''}`}
              >
                <div className="font-title text-body-md text-light-on-surface dark:text-dark-on-surface">
                  {item.label}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setItemStatus(idx, 'ok')}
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
                    onClick={() => setItemStatus(idx, 'defect')}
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
                          onClick={() => setItemNote(idx, chip)}
                          className="px-2 py-0.5 rounded-[7px] eh-badge-external font-label text-tech-sm"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={item.note}
                      onChange={(e) => setItemNote(idx, e.target.value)}
                      placeholder="פירוט הליקוי..."
                      className="w-full h-9 rounded-[9px] bg-light-surface dark:bg-dark-surface border border-external text-light-on-surface dark:text-dark-on-surface px-3 font-body text-label-md focus:ring-0"
                    />
                  </div>
                )}
              </div>
            );
          })}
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

          {feedback && (
            <p className="font-label text-label-md text-racing">{feedback}</p>
          )}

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
              onClick={handlePrint}
              className="h-11 rounded-[10px] eh-btn-tactile border border-light-outline-variant dark:border-dark-outline-variant font-title text-label-md text-light-on-surface dark:text-dark-on-surface inline-flex items-center justify-center gap-1.5"
            >
              <IconPrinter className="w-4 h-4 text-racing" />
              <span>הדפס</span>
            </button>
          </div>
        </div>

        {/* Recent Signed Inspections */}
        {history.length > 0 && (
          <div className="eh-shell flex flex-col gap-2">
            <h2 className="font-title text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant px-1">
              ביקורות אחרונות שנחתמו ({history.length})
            </h2>
            {history.slice(0, 3).map((rec) => (
              <div key={rec.id} className="soft-card p-3 flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
                    {rec.title}
                  </div>
                  <div className="font-tech text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant" dir="ltr">
                    {rec.date} · {rec.tech}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setForm(rec);
                    setTimeout(() => window.print(), 80);
                  }}
                  className="h-8 px-2.5 rounded-[8px] eh-btn-tactile border border-light-outline-variant dark:border-dark-outline-variant inline-flex items-center gap-1 font-label text-tech-sm shrink-0"
                >
                  <IconPrinter className="w-3.5 h-3.5" />
                  <span>הדפס</span>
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
            <div className="eh-print-org">המרכז הרפואי האוניברסיטאי ברזילי · המחלקה לשירותים טכניים · אלקטרו-מכניקה</div>
            <h1>{reportTitle}</h1>
          </div>
          <div className="eh-print-meta" dir="ltr">{form.date}</div>
        </div>

        <div className="eh-print-info-grid">
          <div><strong>שם הטכנאי המבצע:</strong> {form.tech || '—'}</div>
          <div><strong>ציוד / מערכת:</strong> {form.equipmentName || '—'}</div>
        </div>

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
            {form.items.map((it, idx) => (
              <tr key={`${it.label}-${idx}`}>
                <td dir="ltr">{idx + 1}</td>
                <td>{it.label}</td>
                <td>{it.status === 'defect' ? 'ליקוי' : 'תקין'}</td>
                <td>{it.note || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {form.notes && (
          <div className="eh-print-notes">
            <strong>הערות כלליות:</strong>
            <p>{form.notes}</p>
          </div>
        )}

        <div className="eh-print-sig-row">
          <div>
            <strong>חתימת הטכנאי:</strong>
            {form.signatureUrl ? (
              <img src={form.signatureUrl} alt="חתימה דיגיטלית" className="eh-print-sig-img" />
            ) : (
              <div className="eh-print-sig-line" />
            )}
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
