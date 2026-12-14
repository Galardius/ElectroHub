/**
 * ElectroHub 3.0 — Digital Periodic Inspections View
 * Supports all 10 official forms from content.js, 3-state matrix,
 * black-ink touch signature on light paper surface, local binder archive,
 * and institutional A4 portrait print sheet (#desktop-print-sheet).
 */

import { esc, formatDateOnly } from '../../shared/utils/formatters.js';
import { readStoredRecords, saveStore } from '../../shared/utils/storage.js';
import { getContent } from '../../core/contentStore.js';
import { renderBell } from '../../core/notifications.js';

const AUTHORIZED_TECHS = ['יוסי אלבז', 'שמעון בן חמו', 'אדיר דנדקר'];

let initialized = false;

function getFormColumns(form) {
  if (Array.isArray(form.columns) && form.columns.length) return form.columns;
  const cols = (form.checks || []).map((label) => ({ label, type: 'check' }));
  (form.dateFields || []).forEach((label) => cols.push({ label, type: 'date' }));
  return cols;
}

function getTeamColumns(form) {
  return getFormColumns(form).filter((column) => column.performedBy !== 'external');
}

function toDateInputValue(date) {
  const raw = String(date || '').trim();
  return /[./]/.test(raw) ? raw.split(/[./]/).reverse().join('-') : raw;
}

function buildDesktopPrintHTML(rec) {
  const units = Array.isArray(rec.units) ? rec.units : [];
  const cols =
    Array.isArray(rec.columns) && rec.columns.length
      ? rec.columns
      : [
          ...(Array.isArray(rec.checks) ? rec.checks.map((label) => ({ label, type: 'check' })) : []),
          ...(Array.isArray(rec.dateFields)
            ? rec.dateFields.map((label) => ({ label, type: 'date' }))
            : []),
        ];
  const items = Array.isArray(rec.items) ? rec.items : [];
  const dateValues = Array.isArray(rec.dateValues) ? rec.dateValues : [];
  const defectsCount = items.filter((it) => it.status === 'defect').length;

  const headCols = [
    '<th>#</th>',
    `<th>${esc(rec.unitLabel || "מיקום / מחלקה / מס'")}</th>`,
    ...cols.map((c) => `<th>${esc(c.label)}</th>`),
  ].join('');

  const bodyRows = units
    .map((unit, uIdx) => {
      const cells = cols
        .map((col) => {
          if (Array.isArray(col.excludeUnits) && col.excludeUnits.includes(unit)) {
            return '<td>—</td>';
          }
          if (col.type === 'date') {
            const dv = dateValues.find((d) => d.unit === unit && d.label === col.label);
            return `<td dir="ltr">${esc((dv && dv.value) || '—')}</td>`;
          }
          const m = items.find(
            (it) =>
              it.unit === unit && (it.check === col.label || it.label === `${unit} · ${col.label}`)
          );
          const st = m ? m.status : '';
          if (st === 'defect') return '<td>✕ ליקוי</td>';
          if (st === 'ok') return '<td>✓ תקין</td>';
          return '<td>☐</td>';
        })
        .join('');
      return `<tr><td dir="ltr">${uIdx + 1}</td><td><strong>${esc(unit)}</strong></td>${cells}</tr>`;
    })
    .join('');

  const tableHtml = `<table class="eh-dprint-table"><thead><tr>${headCols}</tr></thead><tbody>${bodyRows}</tbody></table>`;

  const sigHtml = rec.signatureUrl
    ? `<img src="${esc(rec.signatureUrl)}" alt="חתימת טכנאי" class="eh-dprint-sig-img" />`
    : '<div class="eh-dprint-sig-line"></div>';
  const messages = getContent().inspectionPilot || {};
  const signedAt = rec.signedAt && Number.isFinite(Date.parse(rec.signedAt))
    ? new Date(rec.signedAt).toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem' })
    : '';

  return `
    <div class="eh-dprint-header">
      <div>
        <div class="eh-dprint-org">המרכז הרפואי האוניברסיטאי ברזילי · המחלקה לשירותים טכניים · תחום אלקטרו-מכניקה</div>
        <h1>${esc(rec.title || '')}</h1>
      </div>
      <div class="eh-dprint-meta">${esc(messages.inspectionDateLabel)} <bdi dir="ltr">${esc(rec.date || '')}</bdi></div>
    </div>
    <div class="eh-dprint-info">
      <div><strong>שם הטכנאי המבצע:</strong> ${esc(rec.tech || '—')}</div>
      <div><strong>תדירות:</strong> ${esc(rec.frequency || '—')}</div>
      ${signedAt ? `<div><strong>${esc(messages.signedAtLabel)}</strong> <bdi dir="ltr">${esc(signedAt)}</bdi></div>` : ''}
      <div><strong>סיכום:</strong> ${defectsCount > 0 ? `${defectsCount} ליקויים` : 'תקין'}</div>
    </div>
    ${rec.note ? `<div class="eh-dprint-note"><strong>הנחיית טופס:</strong> ${esc(rec.note)}</div>` : ''}
    ${tableHtml}
    <div class="eh-dprint-notes">
      <strong>הערות וממצאים:</strong>
      <div class="eh-dprint-notes-text">${esc(rec.notes || '—')}</div>
    </div>
    <div class="eh-dprint-footer">
      <div>
        <strong>חתימת הטכנאי:</strong>
        ${sigHtml}
      </div>
      <div class="eh-dprint-org">תורן אלקטרו-מכניקה: 4507 · המחלקה לשירותים טכניים, ביה״ח ברזילי</div>
    </div>
  `;
}

function prepareDesktopInspection(rec) {
  const sheet = document.getElementById('desktop-print-sheet');
  if (sheet) sheet.innerHTML = buildDesktopPrintHTML(rec);
  return sheet;
}

export async function printDesktopInspection(rec) {
  const sheet = prepareDesktopInspection(rec);
  if (!sheet) return;
  const signature = sheet.querySelector('.eh-dprint-sig-img');
  if (signature) await signature.decode().catch(() => {});
  window.print();
}

export function initInspectionsView() {
  const content = getContent();
  const ip = content.inspectionPilot;
  if (!ip) return;

  window.printDesktopInspection = printDesktopInspection;

  if (initialized) return;
  initialized = true;

  const forms = Array.isArray(content.inspectionForms)
    ? content.inspectionForms.filter((form) => getTeamColumns(form).length > 0)
    : [];

  const markAllBtn = document.getElementById('mark-all-ok-btn');
  const titleEl = document.getElementById('insp-title');
  const dateInput = document.getElementById('insp-date');

  const syncMobileInspectionsChrome = () => {
    const mobile = window.matchMedia('(max-width: 767px)').matches;
    if (titleEl) {
      titleEl.textContent = mobile
        ? 'ביקורות'
        : ip.pageTitle || 'ביצוע ביקורת תקופתית לציוד ומערכות אלקטרו-מכניקה';
    }
  };
  syncMobileInspectionsChrome();
  window.addEventListener('resize', syncMobileInspectionsChrome, { passive: true });

  const mobileTabsEl = document.getElementById('insp-mobile-tabs');
  const performPanel = document.getElementById('insp-perform-panel');
  const archiveSection = document.getElementById('insp-archive-section');
  const externalSection = document.getElementById('external-maintenance-section');
  let activeMobileTab = 'perform';

  const applyMobileInspectionsTab = (tabId) => {
    activeMobileTab = tabId || 'perform';
    if (mobileTabsEl) {
      mobileTabsEl.querySelectorAll('[data-insp-tab]').forEach((btn) => {
        const isAct = btn.getAttribute('data-insp-tab') === activeMobileTab;
        btn.classList.toggle('is-active', isAct);
        btn.setAttribute('aria-selected', String(isAct));
      });
    }
    if (performPanel) performPanel.classList.toggle('eh-insp-mobile-hidden', activeMobileTab !== 'perform');
    if (archiveSection) archiveSection.classList.toggle('eh-insp-mobile-hidden', activeMobileTab !== 'archive');
    if (externalSection) externalSection.classList.toggle('eh-insp-mobile-hidden', activeMobileTab !== 'external');
    if (markAllBtn) markAllBtn.classList.toggle('eh-insp-mobile-hidden', activeMobileTab !== 'perform');
  };

  if (mobileTabsEl) {
    applyMobileInspectionsTab('perform');
    mobileTabsEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-insp-tab]');
      if (!btn) return;
      applyMobileInspectionsTab(btn.getAttribute('data-insp-tab'));
    });
  }
  const notesLabel = document.getElementById('insp-notes-label');
  const notesInput = document.getElementById('insp-notes');
  const sigLabel = document.getElementById('insp-sig-label');
  const sigClearBtn = document.getElementById('sig-clear-btn');
  const saveDraftBtn = document.getElementById('save-draft-btn');
  const signFinishBtn = document.getElementById('sign-finish-btn');
  const printBinderBtn = document.getElementById('print-binder-btn');

  if (markAllBtn) markAllBtn.textContent = ip.markAllOkLabel || 'סמן הכל ✓';
  if (dateInput) {
    dateInput.value = toDateInputValue(formatDateOnly());
    dateInput.max = dateInput.value;
  }
  const dateLabel = document.getElementById('insp-date-label');
  if (dateLabel) dateLabel.textContent = ip.inspectionDateLabel;
  if (notesLabel) notesLabel.textContent = ip.notesLabel || 'הערות וממצאים';
  if (notesInput) notesInput.placeholder = ip.notesPlaceholder || '';
  if (sigLabel) sigLabel.textContent = ip.sigLabel || 'חתימה דיגיטלית';
  if (sigClearBtn) sigClearBtn.textContent = ip.sigClearLabel || 'נקה חתימה';
  if (saveDraftBtn) saveDraftBtn.textContent = ip.saveDraftLabel || 'שמור טיוטה';
  if (signFinishBtn) signFinishBtn.textContent = ip.signFinishLabel || 'חתום וסיים';
  if (printBinderBtn) printBinderBtn.textContent = ip.printBinderLabel || 'הדפס A4';

  const formBtn = document.getElementById('insp-form-btn');
  const formBtnText = document.getElementById('insp-form-btn-text');
  const techBtn = document.getElementById('insp-tech-btn');
  const techBtnText = document.getElementById('insp-tech-btn-text');
  const lockBanner = document.getElementById('insp-lock-banner');
  const bodyWrap = document.getElementById('insp-body-wrap');
  const noteEl = document.getElementById('insp-form-note');
  const checklistEl = document.getElementById('insp-checklist');
  const pickerModal = document.getElementById('insp-picker-modal');
  const pickerTitle = document.getElementById('insp-picker-title');
  const pickerList = document.getElementById('insp-picker-list');
  const pickerClose = document.getElementById('insp-picker-close');

  if (!formBtn || !techBtn || !lockBanner || !bodyWrap || !checklistEl) return;

  let selectedForm = null;
  let selectedTech = '';
  let activeDraft = null;
  let signedRecord = null;
  let signing = false;
  let archiveLimit = 12;
  let draftDirty = false;
  let draftTimer;
  try {
    const savedTech = localStorage.getItem('electrohub_tech_name') || '';
    if (AUTHORIZED_TECHS.includes(savedTech)) {
      selectedTech = savedTech;
      if (techBtnText) techBtnText.textContent = savedTech;
    }
  } catch {}

  function updateLockState() {
    const isReady = Boolean(selectedForm && AUTHORIZED_TECHS.includes(selectedTech));
    lockBanner.classList.toggle('hidden', isReady);
    bodyWrap.classList.toggle('hidden', !isReady);
    bodyWrap.classList.toggle('flex', isReady);
    if (markAllBtn) markAllBtn.disabled = !isReady;
    if (noteEl) {
      const showNote = isReady && Boolean(selectedForm.note);
      noteEl.textContent = showNote ? selectedForm.note : '';
      noteEl.classList.toggle('hidden', !showNote);
    }
  }

  function applyCellVisual(btn, status) {
    btn.setAttribute('data-status', status);
    if (status === 'ok') {
      btn.textContent = '✓';
      btn.className =
        'insp-cell-btn min-h-[40px] min-w-[40px] px-2 rounded-[8px] bg-[var(--eh-accent)] text-on-racing font-title text-[16px] font-bold inline-flex items-center justify-center transition-colors';
    } else if (status === 'defect') {
      btn.textContent = '✕';
      btn.className =
        'insp-cell-btn min-h-[40px] min-w-[40px] px-2 rounded-[8px] bg-[var(--eh-external)] text-on-racing font-title text-[16px] font-bold inline-flex items-center justify-center transition-colors';
    } else {
      btn.textContent = '☐';
      btn.className =
        'insp-cell-btn min-h-[40px] min-w-[40px] px-2 rounded-[8px] border border-[var(--eh-border)] bg-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-[var(--eh-accent)] font-title text-[16px] inline-flex items-center justify-center transition-colors';
    }
  }

  function renderInspectionTable() {
    if (!selectedForm) {
      checklistEl.innerHTML = '';
      return;
    }
    const cols = getTeamColumns(selectedForm);
    const units = Array.isArray(selectedForm.units) ? selectedForm.units : [];
    const unitHeader = selectedForm.unitLabel || "מיקום / מחלקה / מס'";

    const thead = `
      <thead class="bg-[color-mix(in_srgb,var(--eh-accent)_8%,transparent)] border-b border-[var(--eh-border)]">
        <tr>
          <th class="px-3 py-2.5 text-right font-title text-[13px] font-bold text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">${esc(unitHeader)}</th>
          ${cols.map((c) => `<th class="px-2.5 py-2.5 text-center font-label text-[12px] font-semibold text-light-on-surface dark:text-dark-on-surface min-w-[96px]">${esc(c.label)}</th>`).join('')}
        </tr>
      </thead>`;

    const tbody = units
      .map((unit) => {
        const cells = cols
          .map((col, cIdx) => {
            const excluded = Array.isArray(col.excludeUnits) && col.excludeUnits.includes(unit);
            if (excluded) {
              return '<td class="px-2 py-2 text-center font-tech text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">—</td>';
            }
            if (col.type === 'date') {
              return `<td class="px-2 py-2 text-center"><input type="date" dir="ltr" data-unit="${esc(unit)}" data-col="${esc(col.label)}" class="insp-date-input h-10 rounded-[8px] bg-light-surface dark:bg-dark-surface border border-[var(--eh-border)] text-light-on-surface dark:text-dark-on-surface px-2 font-tech text-[12px] tabular-nums"></td>`;
            }
            return `<td class="px-2 py-2 text-center"><button type="button" class="insp-cell-btn" data-unit="${esc(unit)}" data-col="${esc(col.label)}" data-col-idx="${cIdx}" data-status="" aria-label="${esc(unit)} — ${esc(col.label)}">☐</button></td>`;
          })
          .join('');
        return `<tr class="border-b border-[var(--eh-border)] last:border-b-0"><td class="px-3 py-2.5 font-body text-body-md font-medium text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">${esc(unit)}</td>${cells}</tr>`;
      })
      .join('');

    checklistEl.innerHTML = `<table class="w-full border-collapse text-right">${thead}<tbody>${tbody}</tbody></table>`;
    checklistEl.querySelectorAll('.insp-cell-btn').forEach((btn) => applyCellVisual(btn, ''));
  }

  let lastPickerTrigger = null;

  function openPicker(type, triggerEl) {
    if (!pickerModal || !pickerTitle || !pickerList) return;
    lastPickerTrigger = triggerEl || document.activeElement;
    if (type === 'form') {
      pickerTitle.textContent = 'בחר טופס ביקורת';
      pickerList.innerHTML = forms
        .map((f) => {
          const active = selectedForm && selectedForm.id === f.id;
          return `<button type="button" data-pick-form="${esc(f.id)}" class="w-full text-right px-3.5 py-2.5 rounded-[8px] font-body text-body-md transition-colors ${active ? 'bg-[var(--eh-accent)] text-on-racing font-bold' : 'text-light-on-surface dark:text-dark-on-surface hover:bg-[color-mix(in_srgb,var(--eh-accent)_12%,transparent)]'}">${esc(f.title)}</button>`;
        })
        .join('');
    } else {
      pickerTitle.textContent = 'בחר שם טכנאי';
      pickerList.innerHTML = AUTHORIZED_TECHS.map((name) => {
        const active = selectedTech === name;
        return `<button type="button" data-pick-tech="${esc(name)}" class="w-full text-right px-3.5 py-2.5 rounded-[8px] font-body text-body-md transition-colors ${active ? 'bg-[var(--eh-accent)] text-on-racing font-bold' : 'text-light-on-surface dark:text-dark-on-surface hover:bg-[color-mix(in_srgb,var(--eh-accent)_12%,transparent)]'}">${esc(name)}</button>`;
      }).join('');
    }
    pickerModal.classList.remove('hidden');
    pickerClose?.focus();
  }

  function closePicker() {
    pickerModal?.classList.add('hidden');
    if (lastPickerTrigger && typeof lastPickerTrigger.focus === 'function') {
      lastPickerTrigger.focus();
      lastPickerTrigger = null;
    }
  }

  formBtn.addEventListener('click', () => openPicker('form', formBtn));
  techBtn.addEventListener('click', () => openPicker('tech', techBtn));
  pickerClose?.addEventListener('click', closePicker);
  pickerModal?.addEventListener('click', (e) => {
    if (e.target === pickerModal) closePicker();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && pickerModal && !pickerModal.classList.contains('hidden')) {
      closePicker();
    }
  });

  pickerList?.addEventListener('click', (e) => {
    const fBtn = e.target.closest('[data-pick-form]');
    if (fBtn) {
      const id = fBtn.getAttribute('data-pick-form');
      if (signing || (id === selectedForm?.id && !signedRecord) || !flushDraft()) {
        closePicker();
        return;
      }
      resetDraftFields();
      selectedForm = forms.find((f) => f.id === id) || null;
      if (selectedForm) {
        if (formBtnText) formBtnText.textContent = selectedForm.title;
        renderInspectionTable();
      }
      updateLockState();
      closePicker();
      return;
    }
    const tBtn = e.target.closest('[data-pick-tech]');
    if (tBtn) {
      const name = tBtn.getAttribute('data-pick-tech');
      if (AUTHORIZED_TECHS.includes(name)) {
        if (signing || name === selectedTech || !flushDraft()) {
          closePicker();
          return;
        }
        resetDraftFields();
        selectedTech = name;
        if (techBtnText) techBtnText.textContent = name;
        renderInspectionTable();
        try {
          localStorage.setItem('electrohub_tech_name', name);
        } catch {}
      }
      updateLockState();
      closePicker();
    }
  });

  // 3-state cycle: '' -> 'ok' -> 'defect' -> ''
  checklistEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.insp-cell-btn');
    if (!btn || signedRecord || signing) return;
    const cur = btn.getAttribute('data-status') || '';
    const next = cur === '' ? 'ok' : cur === 'ok' ? 'defect' : '';
    applyCellVisual(btn, next);
    scheduleDraftSave();
  });

  markAllBtn?.addEventListener('click', () => {
    if (signedRecord || signing) return;
    checklistEl.querySelectorAll('.insp-cell-btn[data-status=""]').forEach((btn) => applyCellVisual(btn, 'ok'));
    scheduleDraftSave();
  });
  checklistEl.addEventListener('input', (e) => {
    if (e.target.matches('.insp-date-input')) scheduleDraftSave();
  });
  notesInput?.addEventListener('input', scheduleDraftSave);
  dateInput?.addEventListener('input', scheduleDraftSave);

  updateLockState();

  // Touch & Mouse Signature Canvas (always black ink on light paper background)
  const sigCanvas = document.getElementById('sig-canvas');
  let drawing = false;
  let hasSigStroke = false;
  let pendingSignature = '';

  if (sigCanvas) {
    const ctx = sigCanvas.getContext('2d');
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';

    const getPos = (e) => {
      const rect = sigCanvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: (clientX - rect.left) * (sigCanvas.width / rect.width),
        y: (clientY - rect.top) * (sigCanvas.height / rect.height),
      };
    };

    const startDraw = (e) => {
      if (signedRecord || signing) return;
      pendingSignature = '';
      drawing = true;
      hasSigStroke = true;
      ctx.strokeStyle = '#111111';
      const p = getPos(e);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
    };

    const moveDraw = (e) => {
      if (!drawing) return;
      e.preventDefault();
      const p = getPos(e);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    };

    const endDraw = () => {
      if (drawing) scheduleDraftSave();
      drawing = false;
    };

    sigCanvas.addEventListener('mousedown', startDraw);
    sigCanvas.addEventListener('mousemove', moveDraw);
    window.addEventListener('mouseup', endDraw);
    sigCanvas.addEventListener('touchstart', startDraw, { passive: true });
    sigCanvas.addEventListener('touchmove', moveDraw, { passive: false });
    sigCanvas.addEventListener('touchend', endDraw);
    sigCanvas.addEventListener('touchcancel', endDraw);

    sigClearBtn?.addEventListener('click', () => {
      if (signedRecord || signing) return;
      ctx.clearRect(0, 0, sigCanvas.width, sigCanvas.height);
      hasSigStroke = false;
      pendingSignature = '';
      scheduleDraftSave();
    });
  }

  function exportCleanBlackSignature(canvas) {
    if (!canvas || !hasSigStroke) return '';
    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height;
    const octx = out.getContext('2d');
    octx.drawImage(canvas, 0, 0);
    const imgData = octx.getImageData(0, 0, out.width, out.height);
    const d = imgData.data;
    let nonEmpty = false;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] > 10) {
        nonEmpty = true;
        d[i] = 18;
        d[i + 1] = 19;
        d[i + 2] = 24;
      }
    }
    if (!nonEmpty) return '';
    octx.putImageData(imgData, 0, 0);
    return out.toDataURL('image/png');
  }

  function collectCurrentDesktopInspection() {
    const stamp = dateInput && dateInput.value ? dateInput.value.split('-').reverse().join('/') : formatDateOnly();
    const notes = (notesInput?.value || '').trim();
    const items = [];
    checklistEl.querySelectorAll('.insp-cell-btn').forEach((btn) => {
      const unit = btn.getAttribute('data-unit') || '';
      const check = btn.getAttribute('data-col') || '';
      const status = btn.getAttribute('data-status') || '';
      items.push({
        unit,
        check,
        label: unit ? `${unit} · ${check}` : check,
        status,
        note: '',
      });
    });
    const dateValues = [];
    checklistEl.querySelectorAll('.insp-date-input').forEach((inp) => {
      dateValues.push({
        unit: inp.getAttribute('data-unit') || '',
        label: inp.getAttribute('data-col') || '',
        value: inp.value || '',
      });
    });
    const defectsCount = items.filter((it) => it.status === 'defect').length;
    const cols = selectedForm ? getTeamColumns(selectedForm) : [];
    return {
      formId: selectedForm ? selectedForm.id : '',
      title: selectedForm ? selectedForm.title : '',
      frequency: selectedForm ? selectedForm.frequency || '' : '',
      unitLabel: selectedForm ? selectedForm.unitLabel || "מיקום / מחלקה / מס'" : "מיקום / מחלקה / מס'",
      note: selectedForm ? selectedForm.note || '' : '',
      tech: selectedTech,
      date: stamp,
      units: selectedForm && Array.isArray(selectedForm.units) ? selectedForm.units : [],
      columns: cols,
      items,
      dateValues,
      notes,
      defectsCount,
      signatureUrl: exportCleanBlackSignature(sigCanvas) || pendingSignature,
    };
  }

  function storageReadMessage(status) {
    return status === 'invalid' ? ip.storageInvalidError : ip.storageReadError;
  }

  function showArchiveError(listEl, message) {
    const error = document.createElement('p');
    error.setAttribute('role', 'alert');
    error.textContent = message;
    listEl.prepend(error);
  }

  function renderInspectionArchive() {
    const listEl = document.getElementById('insp-archive-list');
    const countEl = document.getElementById('insp-archive-count');
    if (!listEl) return;
    const result = readStoredRecords('electrohub_field_insp_history');
    if (result.status !== 'ok') {
      if (countEl) countEl.textContent = '—';
      listEl.replaceChildren();
      showArchiveError(listEl, storageReadMessage(result.status));
      return;
    }
    const history = result.records;
    if (countEl) countEl.textContent = String(history.length);
    if (!history.length) {
      listEl.innerHTML =
        '<p class="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant px-1 py-2">טרם נחתמו ביקורות בארכיון הקלסר המקומי. חתום על טופס למעלה כדי לשמור ולהדפיס מחדש ב-A4.</p>';
      return;
    }
    listEl.innerHTML = history
      .slice(0, archiveLimit)
      .map(
        (rec) => `
        <div class="soft-card rounded-[12px] border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div class="min-w-0 flex-1 flex flex-col gap-0.5">
            <span class="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">${esc(rec.title || 'ביקורת')}</span>
            <span class="font-tech text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
              ${esc(rec.date || '')} · ${esc(rec.tech || 'ללא שם')} · ${rec.defectsCount > 0 ? `${rec.defectsCount} ליקויים` : 'תקין'}
            </span>
            <bdi dir="ltr" class="text-tech-sm break-all">${esc(rec.id)}</bdi>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button type="button" data-arch-print="${esc(rec.id)}" class="h-8 px-3 rounded-[8px] eh-pill-active font-label text-tech-sm inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity">
              <span class="material-symbols-outlined text-[15px]" aria-hidden="true">print</span>
              <span>הדפס A4</span>
            </button>
          </div>
        </div>
      `
      )
      .join('');
    if (history.length > archiveLimit) {
      const more = document.createElement('button');
      more.type = 'button';
      more.className = 'eh-btn-secondary self-start';
      more.textContent = ip.archiveMoreLabel;
      more.addEventListener('click', () => {
        archiveLimit += 12;
        renderInspectionArchive();
      });
      listEl.append(more);
    }
  }

  const archiveListEl = document.getElementById('insp-archive-list');
  archiveListEl?.addEventListener('click', (e) => {
    const printBtn = e.target.closest('[data-arch-print]');
    if (!printBtn) return;
    const result = readStoredRecords('electrohub_field_insp_history');
    if (result.status !== 'ok') {
      renderInspectionArchive();
      return;
    }
    const record = result.records.find((entry) => entry.id === printBtn.dataset.archPrint);
    if (record) {
      printDesktopInspection(record);
    } else {
      renderInspectionArchive();
      showArchiveError(archiveListEl, ip.archiveHistoryMissing);
    }
  });

  renderInspectionArchive();
  window.addEventListener('eh-field-storage-sync', renderInspectionArchive);

  const feedbackEl = document.getElementById('insp-feedback');
  feedbackEl?.setAttribute('role', 'status');
  function showFeedback(msg) {
    if (!feedbackEl) return;
    feedbackEl.textContent = msg;
    feedbackEl.classList.remove('hidden');
  }

  function resetDraftFields() {
    window.clearTimeout(draftTimer);
    activeDraft = null;
    signedRecord = null;
    draftDirty = false;
    for (const control of [dateInput, notesInput, saveDraftBtn, signFinishBtn]) {
      if (control) control.disabled = false;
    }
    if (dateInput) {
      dateInput.value = toDateInputValue(formatDateOnly());
      dateInput.max = dateInput.value;
    }
    if (notesInput) notesInput.value = '';
    if (sigCanvas) sigCanvas.getContext('2d').clearRect(0, 0, sigCanvas.width, sigCanvas.height);
    hasSigStroke = false;
    pendingSignature = '';
    drawing = false;
    if (feedbackEl) feedbackEl.classList.add('hidden');
  }

  function saveDraft({ automatic = false } = {}) {
    if (!selectedForm || signedRecord || signing || !AUTHORIZED_TECHS.includes(selectedTech)) return false;
    const result = readStoredRecords('electrohub_drafts');
    if (result.status !== 'ok') {
      showFeedback(storageReadMessage(result.status));
      return false;
    }
    const prior = activeDraft && result.records.find((record) => record.id === activeDraft.id);
    if (activeDraft && prior?.updatedAt !== activeDraft.updatedAt) {
      showFeedback(ip.draftChangedElsewhere);
      return false;
    }
    const now = new Date().toISOString();
    const draft = {
      ...collectCurrentDesktopInspection(),
      id: activeDraft?.id || crypto.randomUUID(),
      schemaVersion: 1,
      createdAt: activeDraft?.createdAt || now,
      updatedAt: now,
    };
    const drafts = prior
      ? result.records.map((record) => record === prior ? draft : record)
      : [...result.records, draft];
    if (!saveStore('electrohub_drafts', drafts)) {
      showFeedback(ip.draftWriteError);
      return false;
    }
    activeDraft = draft;
    draftDirty = false;
    renderBell();
    showFeedback(automatic ? ip.draftAutoSaved : ip.draftSavedMessage);
    return true;
  }

  function flushDraft() {
    window.clearTimeout(draftTimer);
    return !draftDirty || saveDraft({ automatic: true });
  }

  function scheduleDraftSave() {
    if (!selectedForm || signedRecord || signing || !AUTHORIZED_TECHS.includes(selectedTech)) return;
    draftDirty = true;
    window.clearTimeout(draftTimer);
    draftTimer = window.setTimeout(flushDraft, 250);
  }

  function resumeDraft({ id, index }) {
    if (signing || !flushDraft()) return;
    const result = readStoredRecords('electrohub_drafts');
    if (result.status !== 'ok') {
      showFeedback(storageReadMessage(result.status));
      return;
    }
    const draft = id
      ? result.records.find((record) => record.id === id)
      : result.records[index];
    const form = draft && forms.find((candidate) =>
      id ? candidate.id === draft.formId : !draft.id && candidate.title === draft.title);
    if (id) {
      const history = readStoredRecords('electrohub_field_insp_history');
      if (history.status !== 'ok') {
        showFeedback(storageReadMessage(history.status));
        return;
      }
      if (history.records.some((entry) => entry.sourceDraftId === id)) {
        showFeedback(ip.archiveAlreadySigned);
        return;
      }
    }
    if (!form || (id && (!AUTHORIZED_TECHS.includes(draft.tech) || draft.schemaVersion !== 1 ||
      !Array.isArray(draft.items) || !Array.isArray(draft.dateValues)))) {
      showFeedback(ip.draftUnavailable);
      return;
    }
    const externalLabels = new Set(getFormColumns(form).filter((column) =>
      column.performedBy === 'external').map((column) => column.label));
    if (id && (JSON.stringify(form.units || []) !== JSON.stringify(draft.units) ||
      JSON.stringify(getTeamColumns(form)) !==
        JSON.stringify(draft.columns?.filter((column) => !externalLabels.has(column.label))))) {
      showFeedback(ip.draftFormChanged);
      return;
    }
    resetDraftFields();
    selectedForm = form;
    if (formBtnText) formBtnText.textContent = form.title;
    renderInspectionTable();
    if (id) {
      selectedTech = draft.tech;
      if (techBtnText) techBtnText.textContent = draft.tech;
      activeDraft = draft;
      if (dateInput) dateInput.value = toDateInputValue(draft.date || '');
      if (notesInput) notesInput.value = draft.notes || '';
      checklistEl.querySelectorAll('.insp-cell-btn, .insp-date-input').forEach((control) => {
        const { unit, col } = control.dataset;
        if (control.matches('.insp-cell-btn')) {
          const item = draft.items.find((entry) => entry?.unit === unit && entry.check === col);
          applyCellVisual(control, item?.status || '');
        } else {
          const entry = draft.dateValues.find((value) => value?.unit === unit && value.label === col);
          control.value = entry?.value || '';
        }
      });
      restoreDraftSignature(draft);
    }
    updateLockState();
    showFeedback(id ? ip.draftRestored : ip.draftLegacy);
  }

  function restoreDraftSignature(draft) {
    if (!sigCanvas || !/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(draft.signatureUrl || '')) return;
    const signature = draft.signatureUrl;
    pendingSignature = signature;
    const image = new Image();
    image.addEventListener('load', () => {
      if (activeDraft?.id !== draft.id || pendingSignature !== signature || drawing || hasSigStroke) return;
      sigCanvas.getContext('2d').drawImage(image, 0, 0, sigCanvas.width, sigCanvas.height);
      hasSigStroke = true;
      pendingSignature = '';
    });
    image.src = signature;
  }

  saveDraftBtn?.addEventListener('click', () => {
    window.clearTimeout(draftTimer);
    saveDraft();
  });
  window.addEventListener('eh-continue-inspection-draft', (event) => resumeDraft(event.detail));
  window.addEventListener('eh-route-change', (event) => {
    if (event.detail.path !== 'inspections') flushDraft();
  });
  window.addEventListener('pagehide', flushDraft);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushDraft();
  });

  signFinishBtn?.addEventListener('click', async () => {
    if (!selectedForm || signedRecord || signing || !AUTHORIZED_TECHS.includes(selectedTech)) return;
    if (dateInput && (!dateInput.value || !dateInput.validity.valid)) {
      showFeedback(ip.missingInspectionDate);
      return;
    }
    if (!flushDraft()) return;
    const draft = activeDraft;
    const record = {
      ...collectCurrentDesktopInspection(),
      id: `insp-${draft?.id || crypto.randomUUID()}`,
      ...(draft ? { sourceDraftId: draft.id } : {}),
      signedAt: new Date().toISOString(),
    };
    if (record.items.some((item) => item.status !== 'ok' && item.status !== 'defect')) {
      showFeedback(ip.missingInspectionChecks);
      return;
    }
    if (record.dateValues.some((entry) => !entry.value)) {
      showFeedback(ip.missingInspectionDates);
      return;
    }
    if (!record.signatureUrl) {
      showFeedback(ip.missingInspectionSignature);
      return;
    }
    signing = true;
    for (const control of [dateInput, notesInput, saveDraftBtn, signFinishBtn]) {
      if (control) control.disabled = true;
    }
    try {
      if (navigator.locks) {
        await navigator.locks.request('electrohub-inspection-signing', () => storeSignedInspection(record, draft));
      } else {
        storeSignedInspection(record, draft);
      }
    } catch {
      showFeedback(signedRecord ? ip.defectsWriteWarning : ip.inspectionWriteError);
    } finally {
      signing = false;
      for (const control of [dateInput, notesInput, saveDraftBtn, signFinishBtn]) {
        if (control) control.disabled = Boolean(signedRecord);
      }
    }
  });

  function storeSignedInspection(record, draft) {
    const history = readStoredRecords('electrohub_field_insp_history');
    if (history.status !== 'ok') {
      showFeedback(storageReadMessage(history.status));
      return;
    }
    const alreadySigned = history.records.find((entry) => entry.id === record.id ||
      (draft && entry.sourceDraftId === draft.id));
    if (alreadySigned) {
      signedRecord = alreadySigned;
      showFeedback(ip.archiveAlreadySigned);
      return;
    }
    if (!saveStore('electrohub_field_insp_history', [record, ...history.records])) {
      showFeedback(ip.inspectionWriteError);
      return;
    }
    window.clearTimeout(draftTimer);
    signedRecord = record;
    prepareDesktopInspection(record);
    for (const control of [dateInput, notesInput, saveDraftBtn, signFinishBtn]) {
      if (control) control.disabled = true;
    }
    draftDirty = false;
    activeDraft = null;
    let draftRemoved = true;
    if (draft) {
      const current = readStoredRecords('electrohub_drafts');
      draftRemoved = current.status === 'ok' && saveStore('electrohub_drafts', current.records
        .filter((entry) => entry.id !== draft.id || entry.updatedAt !== draft.updatedAt));
    }

    // The signed record includes every finding even if updating the bell fails.
    const newDefects = record.items
      .filter((item) => item.status === 'defect')
      .map((item) => ({
        item: item.label, date: record.date, inspectionId: record.id, unit: item.unit, check: item.check,
      }));
    let defectsSaved = true;
    if (newDefects.length) {
      const defects = readStoredRecords('electrohub_defects');
      defectsSaved = defects.status === 'ok' &&
        saveStore('electrohub_defects', [...defects.records, ...newDefects]);
    }
    renderInspectionArchive();
    renderBell();

    if (!defectsSaved) {
      showFeedback(ip.defectsWriteWarning);
    } else if (!draftRemoved) {
      showFeedback(ip.signedDraftCleanupWarning);
    } else if (newDefects.length) {
      showFeedback((ip.signedDefectsTemplate || '').replace('{count}', String(newDefects.length)));
    } else {
      showFeedback(ip.signedOkMessage || 'הביקורת נחתמה ונשמרה בהצלחה');
    }
  }

  printBinderBtn?.addEventListener('click', () => {
    if (!selectedForm || !AUTHORIZED_TECHS.includes(selectedTech)) return;
    const record = signedRecord || collectCurrentDesktopInspection();
    printDesktopInspection(record);
  });
}
