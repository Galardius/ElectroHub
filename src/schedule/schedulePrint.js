/**
 * ElectroHub 3.0 — Isolated A4 Landscape Maintenance Schedule Print Engine (Iteration 2.2)
 * Renders an official black-and-white institutional document for Barzilai University Medical Center.
 * Strictly isolated from #desktop-print-sheet (A4 Portrait inspection forms).
 */

import {
  FREQUENCY_META,
  getJerusalemDateParts,
  getMonthsForQuarter,
  filterCellByWeek,
} from './scheduleModel.js';

const PRINT_STYLE_ID = 'eh-schedule-print-page-rule';
const PRINT_SHEET_ID = 'schedule-print-sheet';
const PRINT_HTML_CLASS = 'eh-printing-schedule';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatEventForPrint(ev, compact = false) {
  const parts = [];
  if (ev.week) {
    parts.push(compact ? `ש${ev.week}` : `שבוע ${ev.week}`);
  }
  if (ev.frequency) {
    parts.push(compact ? FREQUENCY_META[ev.frequency].printAbbr : FREQUENCY_META[ev.frequency].label);
  }
  if (ev.specialLabel) {
    parts.push(ev.specialLabel);
  }
  if (ev.hasExternal && ev.externalLabel) {
    parts.push(compact ? `(${ev.externalLabel.replace('שירות חיצוני · ', '')})` : `[${ev.externalLabel}]`);
  }
  return parts.length ? parts.join(' · ') : ev.raw;
}

function formatCellForPrint(cell, selectedWeek = 'all', compact = false) {
  const filtered = filterCellByWeek(cell, selectedWeek);
  if (filtered.isEmpty || !filtered.events.length) return '—';
  return filtered.events.map((ev) => formatEventForPrint(ev, compact)).join(' / ');
}

function buildPeriodMeta(model, state, today) {
  const year = today.year;
  const weekSuffix = state.selectedWeek && state.selectedWeek !== 'all'
    ? ` · סינון: שבוע ${state.selectedWeek}`
    : '';

  if (state.viewMode === 'month') {
    const month = model.months[state.selectedMonth] || model.months[0];
    return {
      periodHeading: `לוח טיפולים חודשי — ${month.name} ${year}${weekSuffix}`,
      periodBadge: `${month.name} ${year}`,
      modeLabel: 'תצוגה חודשית',
    };
  }

  if (state.viewMode === 'year') {
    return {
      periodHeading: `תוכנית טיפולים ותחזוקה שנתית מלאה — ${year}${weekSuffix}`,
      periodBadge: `שנת ${year}`,
      modeLabel: 'תצוגה שנתית (12 חודשים)',
    };
  }

  const q = model.quarters[state.selectedQuarter] || model.quarters.q1;
  return {
    periodHeading: `תוכנית טיפולים רבעונית — ${q.hebrewTitle} (${q.label}) ${year}${weekSuffix}`,
    periodBadge: `${q.hebrewTitle} · ${year}`,
    modeLabel: `רבעון (${q.label})`,
  };
}

function buildMonthlyPrintTable(model, state) {
  const mIndex = state.selectedMonth;
  const monthName = model.months[mIndex]?.name || '';
  const selectedWeek = state.selectedWeek || 'all';

  const rowsHtml = model.groups
    .map((group) => {
      const cell = group.cells[mIndex];
      const filtered = filterCellByWeek(cell, selectedWeek);
      const weeksText = filtered.events
        .map((ev) => (ev.week ? `שבוע ${ev.week}` : 'לפי תיאום'))
        .filter((v, idx, arr) => arr.indexOf(v) === idx)
        .join(', ');
      const activityText = formatCellForPrint(cell, selectedWeek, false);
      const specText = [
        group.detail.primaryLabel ? `<strong>${esc(group.detail.primaryLabel)}</strong> ${esc(group.detail.primaryText || '')}` : '',
        group.detail.secondaryText ? `<strong>${esc(group.detail.secondaryLabel || '')}</strong> ${esc(group.detail.secondaryText)}` : '',
      ]
        .filter(Boolean)
        .join(' &nbsp;|&nbsp; ');
      const phonePart = group.detail.phone
        ? `<div class="eh-sp-phone" dir="ltr">${esc(group.detail.phone)}</div>`
        : '';

      return `
        <tr class="${filtered.isEmpty ? 'eh-sp-row-empty' : ''}">
          <td class="eh-sp-col-group"><strong>${esc(group.name)}</strong></td>
          <td class="eh-sp-col-week">${filtered.isEmpty ? '—' : esc(weeksText || '—')}</td>
          <td class="eh-sp-col-activity">${esc(activityText)}</td>
          <td class="eh-sp-col-vendor">${esc(group.responsibility.label)}${phonePart}</td>
          <td class="eh-sp-col-spec">${specText || '—'}</td>
        </tr>
      `;
    })
    .join('');

  return `
    <table class="eh-sp-table eh-sp-table-monthly">
      <thead>
        <tr>
          <th style="width: 14%">קבוצת ציוד</th>
          <th style="width: 9%">שבוע</th>
          <th style="width: 21%">טיפול מתוכנן (${esc(monthName)})</th>
          <th style="width: 18%">גורם אחראי / ספק</th>
          <th style="width: 38%">מפרט ביצוע</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  `;
}

function buildQuarterlyPrintTable(model, state) {
  const qKey = state.selectedQuarter || 'q1';
  const q = model.quarters[qKey] || model.quarters.q1;
  const monthIndices = getMonthsForQuarter(qKey);
  const selectedWeek = state.selectedWeek || 'all';

  const rowsHtml = model.groups
    .map((group) => {
      const mCells = monthIndices
        .map((mIdx) => {
          const text = formatCellForPrint(group.cells[mIdx], selectedWeek, false);
          return `<td class="${text === '—' ? 'eh-sp-cell-dash' : ''}">${esc(text)}</td>`;
        })
        .join('');

      const specSummary = group.detail.primaryText
        ? `<strong>${esc(group.detail.primaryLabel || '')}</strong> ${esc(group.detail.primaryText)}`
        : '—';
      const phonePart = group.detail.phone
        ? `<div class="eh-sp-phone" dir="ltr">${esc(group.detail.phone)}</div>`
        : '';

      return `
        <tr>
          <td class="eh-sp-col-group"><strong>${esc(group.name)}</strong></td>
          ${mCells}
          <td class="eh-sp-col-vendor">${esc(group.responsibility.label)}${phonePart}</td>
          <td class="eh-sp-col-spec">${specSummary}</td>
        </tr>
      `;
    })
    .join('');

  return `
    <table class="eh-sp-table eh-sp-table-quarterly">
      <thead>
        <tr>
          <th style="width: 13%">קבוצת ציוד</th>
          <th style="width: 14%">${esc(q.months[0])}</th>
          <th style="width: 14%">${esc(q.months[1])}</th>
          <th style="width: 14%">${esc(q.months[2])}</th>
          <th style="width: 17%">גורם אחראי / ספק</th>
          <th style="width: 28%">מפרט ביצוע עיקרי</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  `;
}

function buildAnnualPrintTable(model, state) {
  const selectedWeek = state.selectedWeek || 'all';
  const headMonths = model.months
    .map((m) => `<th>${esc(m.name)}</th>`)
    .join('');

  const rowsHtml = model.groups
    .map((group) => {
      const monthTds = model.months
        .map((m) => {
          const text = formatCellForPrint(group.cells[m.index], selectedWeek, true);
          return `<td class="${text === '—' ? 'eh-sp-cell-dash' : ''}">${esc(text)}</td>`;
        })
        .join('');

      return `
        <tr>
          <td class="eh-sp-col-group">
            <strong>${esc(group.name)}</strong>
            <div class="eh-sp-sub-vendor">${esc(group.responsibility.label)}</div>
          </td>
          ${monthTds}
        </tr>
      `;
    })
    .join('');

  return `
    <table class="eh-sp-table eh-sp-table-annual">
      <thead>
        <tr>
          <th class="eh-sp-col-group">קבוצת ציוד</th>
          ${headMonths}
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  `;
}

/**
 * Populate #schedule-print-sheet with a clean B&W A4 landscape official schedule.
 */
export function renderSchedulePrintSheet(model, state) {
  const sheet = document.getElementById(PRINT_SHEET_ID);
  if (!sheet || !model) return;

  const today = getJerusalemDateParts();
  const meta = buildPeriodMeta(model, state, today);
  const printedDate = `${String(today.day).padStart(2, '0')}.${String(today.monthNumber).padStart(2, '0')}.${today.year}`;

  let tableHtml = '';
  if (state.viewMode === 'month') {
    tableHtml = buildMonthlyPrintTable(model, state);
  } else if (state.viewMode === 'year') {
    tableHtml = buildAnnualPrintTable(model, state);
  } else {
    tableHtml = buildQuarterlyPrintTable(model, state);
  }

  sheet.innerHTML = `
    <div class="eh-sp-doc">
      <header class="eh-sp-header">
        <div class="eh-sp-org-block">
          <div class="eh-sp-org-line eh-sp-org-main">המרכז הרפואי האוניברסיטאי ברזילי</div>
          <div class="eh-sp-org-line">המחלקה לשירותים טכניים</div>
          <div class="eh-sp-org-line">תחום אלקטרו־מכניקה</div>
        </div>
        <div class="eh-sp-title-block">
          <h1 class="eh-sp-doc-title">${esc(meta.periodHeading)}</h1>
          <div class="eh-sp-doc-sub">${esc(model.subtitle)}</div>
        </div>
        <div class="eh-sp-meta-block">
          <div><strong>תקופה:</strong> ${esc(meta.periodBadge)}</div>
          <div><strong>תאריך הפקה:</strong> <span dir="ltr">${esc(printedDate)}</span></div>
          <div><strong>סוג מסמך:</strong> תכנון תחזוקה מונעת</div>
        </div>
      </header>

      ${tableHtml}

      <footer class="eh-sp-footer">
        <div class="eh-sp-legend">
          <strong>מקרא קיצורים:</strong>
          ש1–ש4 = שבוע במחזור החודשי · חודשי = טיפול חודשי · תלת־ח׳ = טיפול תלת־חודשי · שנתי = טיפול שנתי · (ספק/בודק) = גורם שירות חיצוני
        </div>
        <div class="eh-sp-footer-meta">
          ElectroHub · המחלקה לשירותים טכניים, המרכז הרפואי ברזילי · תורן אלקטרו־מכניקה: <span dir="ltr">4507</span>
        </div>
      </footer>
    </div>
  `;
}

function enableSchedulePrintMode() {
  document.documentElement.classList.add(PRINT_HTML_CLASS);
  if (!document.getElementById(PRINT_STYLE_ID)) {
    const style = document.createElement('style');
    style.id = PRINT_STYLE_ID;
    style.textContent = '@media print { @page { size: A4 landscape; margin: 8mm; } }';
    document.head.appendChild(style);
  }
}

export function cleanupSchedulePrintMode() {
  document.documentElement.classList.remove(PRINT_HTML_CLASS);
  const style = document.getElementById(PRINT_STYLE_ID);
  if (style) style.remove();
}

/**
 * Trigger isolated A4 landscape printing for the maintenance schedule.
 */
export function printScheduleDocument(model, state) {
  renderSchedulePrintSheet(model, state);
  enableSchedulePrintMode();

  const handleAfterPrint = () => {
    cleanupSchedulePrintMode();
    window.removeEventListener('afterprint', handleAfterPrint);
  };
  window.addEventListener('afterprint', handleAfterPrint);

  // Trigger browser print dialog; fallback cleanup if browser does not fire afterprint
  window.print();
  window.setTimeout(() => {
    if (document.documentElement.classList.contains(PRINT_HTML_CLASS)) {
      cleanupSchedulePrintMode();
      window.removeEventListener('afterprint', handleAfterPrint);
    }
  }, 1500);
}

/**
 * Bind Ctrl+P / browser print support when viewing #view-schedule standalone,
 * strictly yielding whenever an inspection form print sheet is active.
 */
export function bindScheduleBrowserPrint(getContext) {
  window.addEventListener('beforeprint', () => {
    // Do not hijack inspection form printing
    if (document.documentElement.classList.contains(PRINT_HTML_CLASS)) return;
    const scheduleEl = document.getElementById('view-schedule');
    if (!scheduleEl || scheduleEl.classList.contains('hidden')) return;
    if (scheduleEl.classList.contains('rx-embedded-tab')) return;

    const ctx = getContext();
    if (!ctx?.model || !ctx?.state) return;
    renderSchedulePrintSheet(ctx.model, ctx.state);
    enableSchedulePrintMode();
  });

  window.addEventListener('afterprint', () => {
    cleanupSchedulePrintMode();
  });
}
