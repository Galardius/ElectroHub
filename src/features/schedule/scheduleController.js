/**
 * ElectroHub 3.0 — Quarterly Maintenance Calendar Controller (Iteration 2.2.1)
 * Clean 3-month / 4-week engineering calendar on desktop, swipeable 1-month
 * calendar on mobile, contextual detail popover (desktop) & bottom sheet (mobile),
 * glowing semantic frequency indicators, and discreet A4 landscape print menu.
 */

import {
  FREQUENCY_META,
  QUARTER_ORDER,
  buildMonthCalendarWeeks,
  buildNormalizedSchedule,
  buildQuarterCalendar,
  classifySpecLabel,
  getJerusalemDateParts,
  getMonthsForQuarter,
  getQuarterForMonth,
} from './scheduleModel.js';
import {
  bindScheduleBrowserPrint,
  printScheduleDocument,
} from './schedulePrint.js';
import { esc, renderPhoneChips } from '../../shared/utils/formatters.js';

const LEGEND_ITEMS = [
  { tone: 'monthly', label: 'חודשי' },
  { tone: 'quarterly', label: 'תלת־חודשי' },
  { tone: 'annual', label: 'שנתי' },
  { tone: 'external', label: 'חיצוני' },
];

const DOT_LABELS = {
  monthly: 'חודשי',
  quarterly: 'תלת־חודשי',
  annual: 'שנתי',
  external: 'שירות חיצוני',
  neutral: 'טיפול ייעודי',
};

function isMobileViewport() {
  return window.matchMedia('(max-width: 767px)').matches;
}

const MOBILE_SCOPES = [
  { id: 'today', label: 'היום' },
  { id: 'week', label: 'השבוע' },
  { id: 'month', label: 'החודש' },
  { id: 'year', label: 'השנה' },
];

function getWeekFromDay(day) {
  return Math.min(4, Math.max(1, Math.ceil((Number(day) || 1) / 7)));
}

function getShiftedJerusalemDate(dayOffset = 0) {
  const base = new Date(Date.now() + dayOffset * 86400000);
  const parts = getJerusalemDateParts(base);
  const d = String(parts.day).padStart(2, '0');
  const m = String(parts.monthNumber).padStart(2, '0');
  return {
    ...parts,
    displayDate: `${d}/${m}/${parts.year}`,
    isoDate: `${parts.year}-${m}-${d}`,
  };
}

const state = {
  initialized: false,
  model: null,
  today: null,
  selectedQuarter: 'q1',
  selectedMonth: 0,
  mobileScope: 'week',
  mobileDayOffset: 0,
  mobileWeekMonth: 0,
  mobileWeekNum: 1,
  mobileYear: new Date().getFullYear(),
  mobileHasEntries: true,
  transitionDir: '', // '' | 'next' | 'prev'
  activeEntry: null,
  activeAnchorEl: null,
  printMenuOpen: false,
  printBound: false,
  globalBound: false,
  entryLookup: new Map(),
};

function ensureInitialPeriod() {
  const today = getJerusalemDateParts();
  state.today = today;
  if (!state.initialized) {
    state.selectedQuarter = today.quarterKey;
    state.selectedMonth = today.monthIndex;
    state.mobileScope = 'week';
    state.mobileDayOffset = 0;
    state.mobileWeekMonth = today.monthIndex;
    state.mobileWeekNum = getWeekFromDay(today.day);
    state.mobileYear = today.year;
    state.initialized = true;
  }
}

function renderDotsHtml(dots) {
  return `<span class="eh-cal-dots" aria-hidden="true">${dots
    .map((tone) => `<span class="eh-cal-dot is-${esc(tone)}"></span>`)
    .join('')}</span>`;
}

function renderActivityRow(entry) {
  state.entryLookup.set(entry.entryKey, entry);
  const isActive = state.activeEntry && state.activeEntry.entryKey === entry.entryKey;
  const noteText = entry.notes.length ? entry.notes.join(' · ') : '';
  const weekText = entry.week ? `שבוע ${entry.week}` : 'לפי תיאום';
  const typeSummary = entry.typeLabels.join(', ') || entry.dots.map((d) => DOT_LABELS[d] || '').join(', ');
  const ariaLabel = `${entry.groupName} — ${entry.monthName}, ${weekText}, ${typeSummary}`;

  return `
    <button
      type="button"
      class="eh-cal-row${isActive ? ' is-active' : ''}"
      data-cal-entry="${esc(entry.entryKey)}"
      aria-haspopup="dialog"
      aria-expanded="${isActive}"
      aria-label="${esc(ariaLabel)}"
    >
      ${renderDotsHtml(entry.dots)}
      <span class="eh-cal-row-text">
        <span class="eh-cal-row-name">${esc(entry.groupName)}</span>
        ${noteText ? `<span class="eh-cal-row-note">${esc(noteText)}</span>` : ''}
      </span>
    </button>
  `;
}

function renderWeekSection(weekNum, entries) {
  const bodyHtml = entries.length
    ? `<div class="eh-cal-row-list">${entries.map(renderActivityRow).join('')}</div>`
    : '<div class="eh-cal-empty-dash" aria-label="אין טיפולים מתוכננים">—</div>';

  return `
    <div class="eh-cal-week" data-week="${weekNum}">
      <div class="eh-cal-week-head">
        <span class="eh-cal-week-label">שבוע <span class="eh-cal-week-num">${weekNum}</span></span>
      </div>
      ${bodyHtml}
    </div>
  `;
}

function renderUnassignedSection(entries) {
  const bodyHtml = entries.length
    ? `<div class="eh-cal-row-list">${entries.map(renderActivityRow).join('')}</div>`
    : '<div class="eh-cal-empty-dash" aria-label="אין פעילויות ללא שבוע">—</div>';

  return `
    <div class="eh-cal-week is-unassigned">
      <div class="eh-cal-week-head">
        <span class="eh-cal-week-label is-muted">לפי תיאום</span>
      </div>
      ${bodyHtml}
    </div>
  `;
}

function renderMonthColumn(mCal, { includeUnassignedRow = false, showHeader = true } = {}) {
  const isCurrentMonth = state.today && mCal.monthIndex === state.today.monthIndex;

  return `
    <section
      class="eh-cal-month${isCurrentMonth ? ' is-current-month' : ''}${includeUnassignedRow ? ' has-unassigned-row' : ''}"
      aria-label="${esc(mCal.monthName)}"
    >
      ${
        showHeader
          ? `<header class="eh-cal-month-head">
              <h2 class="eh-cal-month-title">${esc(mCal.monthName)}</h2>
            </header>`
          : ''
      }
      ${renderWeekSection(1, mCal.weeks[1])}
      ${renderWeekSection(2, mCal.weeks[2])}
      ${renderWeekSection(3, mCal.weeks[3])}
      ${renderWeekSection(4, mCal.weeks[4])}
      ${includeUnassignedRow ? renderUnassignedSection(mCal.unassigned) : ''}
    </section>
  `;
}

function renderQuarterNav() {
  const navEl = document.getElementById('schedule-quarter-nav');
  if (!navEl || !state.model) return;

  const activeIdx = Math.max(0, QUARTER_ORDER.indexOf(state.selectedQuarter));
  navEl.style.setProperty('--q-index', String(activeIdx));

  const buttonsHtml = QUARTER_ORDER.map((qKey) => {
    const q = state.model.quarters[qKey];
    const active = qKey === state.selectedQuarter;
    return `
      <button
        type="button"
        role="tab"
        data-cal-quarter="${qKey}"
        aria-selected="${active}"
        class="eh-cal-qbtn${active ? ' is-active' : ''}"
      >
        <span>${esc(q.label)}</span>
      </button>
    `;
  }).join('');

  // Keep thumb persistent in DOM so CSS transform smoothly slides between quarters
  let thumb = navEl.querySelector('.eh-cal-qbar-thumb');
  let track = navEl.querySelector('.eh-cal-qbar-track');
  if (!thumb || !track) {
    navEl.innerHTML = `
      <span class="eh-cal-qbar-thumb" aria-hidden="true"></span>
      <div class="eh-cal-qbar-track" role="tablist" aria-label="בחירת רבעון">${buttonsHtml}</div>
    `;
  } else {
    track.innerHTML = buttonsHtml;
  }
}

function renderDesktopCalendar() {
  const container = document.getElementById('schedule-desktop-calendar');
  if (!container || !state.model) return;

  const qCal = buildQuarterCalendar(state.model, state.selectedQuarter);
  if (!qCal) return;

  const animClass =
    state.transitionDir === 'next'
      ? ' is-anim-next'
      : state.transitionDir === 'prev'
        ? ' is-anim-prev'
        : '';

  container.innerHTML = `
    <div class="eh-cal-grid${qCal.hasUnassignedInQuarter ? ' has-unassigned-row' : ''}${animClass}">
      ${qCal.months
        .map((mCal) =>
          renderMonthColumn(mCal, {
            includeUnassignedRow: qCal.hasUnassignedInQuarter,
            showHeader: true,
          })
        )
        .join('')}
    </div>
  `;
}

function renderInlineActivity(entry) {
  state.entryLookup.set(entry.entryKey, entry);
  const isActive = state.activeEntry && state.activeEntry.entryKey === entry.entryKey;
  const noteText = entry.notes.length ? entry.notes.join(' · ') : '';
  const weekText = entry.week ? `שבוע ${entry.week}` : 'לפי תיאום';
  const typeSummary = entry.typeLabels.join(', ') || entry.dots.map((d) => DOT_LABELS[d] || '').join(', ');
  const ariaLabel = `${entry.groupName} — ${entry.monthName}, ${weekText}, ${typeSummary}`;

  return `
    <button
      type="button"
      class="eh-task-inline${isActive ? ' is-active' : ''}"
      data-cal-entry="${esc(entry.entryKey)}"
      aria-haspopup="dialog"
      aria-expanded="${isActive}"
      aria-label="${esc(ariaLabel)}"
    >
      <span class="eh-task-inline-core">
        ${renderDotsHtml(entry.dots)}
        <span class="eh-task-inline-name">${esc(entry.groupName)}</span>
      </span>
      ${noteText ? `<span class="eh-task-inline-note">(${esc(noteText)})</span>` : ''}
    </button>
  `;
}

function renderInlineWeekGroup(label, entries) {
  if (!entries.length) return '';
  return `
    <div class="eh-tasks-group">
      <h3 class="eh-tasks-group-title">${esc(label)}</h3>
      <div class="eh-task-inline-list">${entries.map(renderInlineActivity).join('')}</div>
    </div>
  `;
}

function renderMobileScopeBar() {
  return `
    <div class="eh-tasks-segmented" role="tablist" aria-label="טווח זמן למשימות">
      ${MOBILE_SCOPES.map((s) => {
        const active = state.mobileScope === s.id;
        return `
          <button
            type="button"
            role="tab"
            aria-selected="${active}"
            data-task-scope="${s.id}"
            class="eh-tasks-seg-btn${active ? ' is-active' : ''}"
          >${esc(s.label)}</button>
        `;
      }).join('')}
    </div>
  `;
}

function renderMobilePeriodNav(label, isCurrent, stepAttr) {
  return `
    <div class="eh-cal-mobile-head">
      <button type="button" class="eh-cal-mobile-arrow" ${stepAttr}="-1" aria-label="תקופה קודמת">
        <span class="material-symbols-outlined text-[20px]" aria-hidden="true">chevron_right</span>
      </button>
      <h2 class="eh-cal-mobile-month${isCurrent ? ' is-current-month' : ''}">${esc(label)}</h2>
      <button type="button" class="eh-cal-mobile-arrow" ${stepAttr}="1" aria-label="תקופה הבאה">
        <span class="material-symbols-outlined text-[20px]" aria-hidden="true">chevron_left</span>
      </button>
    </div>
  `;
}

function renderMobileCalendar() {
  const container = document.getElementById('schedule-mobile-calendar');
  if (!container || !state.model) return;

  const animClass =
    state.transitionDir === 'next'
      ? ' is-anim-next'
      : state.transitionDir === 'prev'
        ? ' is-anim-prev'
        : '';

  let periodNavHtml = '';
  let bodyHtml = '';
  let hasEntries = false;

  if (state.mobileScope === 'today') {
    const targetDay = getShiftedJerusalemDate(state.mobileDayOffset);
    const isCurrent = state.mobileDayOffset === 0;
    const prefix = isCurrent ? 'היום · ' : state.mobileDayOffset === 1 ? 'מחר · ' : state.mobileDayOffset === -1 ? 'אתמול · ' : '';
    periodNavHtml = renderMobilePeriodNav(`${prefix}${targetDay.displayDate}`, isCurrent, 'data-task-day-step');

    const mCal = buildMonthCalendarWeeks(state.model, targetDay.monthIndex);
    const allMonthEntries = mCal
      ? [
          ...mCal.weeks[1],
          ...mCal.weeks[2],
          ...mCal.weeks[3],
          ...mCal.weeks[4],
          ...mCal.unassigned,
        ]
      : [];
    const exactDaily = allMonthEntries.filter((e) => e.exactDate === targetDay.isoDate);
    hasEntries = exactDaily.length > 0;

    bodyHtml = hasEntries
      ? `<div class="eh-task-inline-list">${exactDaily.map(renderInlineActivity).join('')}</div>`
      : `<div class="eh-tasks-empty-wrap"><p class="eh-tasks-empty-plain">אין משימות להיום</p></div>`;
  } else if (state.mobileScope === 'week') {
    const mCal = buildMonthCalendarWeeks(state.model, state.mobileWeekMonth);
    const entries = mCal ? mCal.weeks[state.mobileWeekNum] || [] : [];
    const isCurrent =
      state.today &&
      state.mobileWeekMonth === state.today.monthIndex &&
      state.mobileWeekNum === getWeekFromDay(state.today.day);

    const yearLabel = state.today ? state.today.year : state.mobileYear;
    periodNavHtml = renderMobilePeriodNav(
      `${mCal ? mCal.monthName : ''} ${yearLabel} · שבוע ${state.mobileWeekNum}`,
      isCurrent,
      'data-task-week-step'
    );

    hasEntries = entries.length > 0;
    bodyHtml = hasEntries
      ? `<div class="eh-task-inline-list">${entries.map(renderInlineActivity).join('')}</div>`
      : `<div class="eh-tasks-empty-wrap"><p class="eh-tasks-empty-plain">אין משימות לשבוע זה</p></div>`;
  } else if (state.mobileScope === 'month') {
    const mCal = buildMonthCalendarWeeks(state.model, state.selectedMonth);
    if (!mCal) return;
    const isCurrent = state.today && mCal.monthIndex === state.today.monthIndex;
    const yearLabel = state.today ? state.today.year : state.mobileYear;
    periodNavHtml = renderMobilePeriodNav(`${mCal.monthName} ${yearLabel}`, isCurrent, 'data-cal-month-step');

    const monthGroupsHtml = [
      renderInlineWeekGroup('שבוע 1', mCal.weeks[1]),
      renderInlineWeekGroup('שבוע 2', mCal.weeks[2]),
      renderInlineWeekGroup('שבוע 3', mCal.weeks[3]),
      renderInlineWeekGroup('שבוע 4', mCal.weeks[4]),
      renderInlineWeekGroup('לפי תיאום', mCal.unassigned),
    ]
      .filter(Boolean)
      .join('');

    hasEntries = Boolean(monthGroupsHtml);
    bodyHtml = hasEntries
      ? `<div class="eh-tasks-groups">${monthGroupsHtml}</div>`
      : `<div class="eh-tasks-empty-wrap"><p class="eh-tasks-empty-plain">אין משימות לחודש זה</p></div>`;
  } else {
    // 'year': high-density annual scan grouped by month
    const currentMonthIdx = state.today ? state.today.monthIndex : -1;
    const isCurrentYear = state.today && state.mobileYear === state.today.year;
    periodNavHtml = renderMobilePeriodNav(String(state.mobileYear), isCurrentYear, 'data-task-year-step');

    const monthsHtml = Array.from({ length: 12 }, (_, idx) => {
      const mCal = buildMonthCalendarWeeks(state.model, idx);
      if (!mCal) return '';
      const allEntries = [
        ...mCal.weeks[1],
        ...mCal.weeks[2],
        ...mCal.weeks[3],
        ...mCal.weeks[4],
        ...mCal.unassigned,
      ];
      if (!allEntries.length) return '';
      hasEntries = true;
      const isCurr = isCurrentYear && idx === currentMonthIdx;
      return `
        <section class="eh-tasks-year-row${isCurr ? ' is-current-month' : ''}" aria-label="${esc(mCal.monthName)}">
          <h3 class="eh-tasks-year-row-title">${esc(mCal.monthName)}</h3>
          <div class="eh-task-inline-list">${allEntries.map(renderInlineActivity).join('')}</div>
        </section>
      `;
    })
      .filter(Boolean)
      .join('');

    bodyHtml = hasEntries
      ? `<div class="eh-tasks-year-dense">${monthsHtml}</div>`
      : `<div class="eh-tasks-empty-wrap"><p class="eh-tasks-empty-plain">אין משימות לשנה זו</p></div>`;
  }

  state.mobileHasEntries = hasEntries;

  container.innerHTML = `
    ${renderMobileScopeBar()}
    ${periodNavHtml}
    <div class="eh-cal-mobile-stage${animClass}" data-cal-swipe-zone="${state.mobileScope === 'year' ? 'false' : 'true'}">
      ${bodyHtml}
    </div>
  `;
}

function renderLegend() {
  const legendEl = document.getElementById('schedule-calendar-legend');
  if (!legendEl) return;
  const hideLegend = isMobileViewport() && !state.mobileHasEntries;
  legendEl.classList.toggle('hidden', hideLegend);
  if (hideLegend) {
    legendEl.innerHTML = '';
    return;
  }
  legendEl.innerHTML = LEGEND_ITEMS.map(
    (item) => `
      <span class="eh-cal-legend-item">
        <span class="eh-cal-dot is-${esc(item.tone)}" aria-hidden="true"></span>
        <span>${esc(item.label)}</span>
      </span>
    `
  ).join('');
}

function renderSpecRow(label, text) {
  if (!label && !text) return '';
  const tones = classifySpecLabel(label);
  const dotCluster = tones.length ? renderDotsHtml(tones) : '';
  return `
    <div class="eh-cal-detail-spec">
      <div class="eh-cal-detail-spec-head">
        ${dotCluster}
        <span class="eh-cal-detail-spec-label">${esc(label || '')}</span>
      </div>
      <p class="eh-cal-detail-spec-text">${esc(text || '')}</p>
    </div>
  `;
}

function buildDetailBodyHtml(entry) {
  const { group } = entry;
  const { detail, responsibility } = group;
  const weekDisplay = entry.week ? `שבוע ${entry.week}` : 'לפי תיאום מוסמך';
  const phonesHtml = renderPhoneChips(detail.phone, group.name);

  const typeChips = entry.dots
    .map((tone) => {
      const label =
        tone === 'external'
          ? entry.events.find((e) => e.externalLabel)?.externalLabel || FREQUENCY_META.external.label
          : DOT_LABELS[tone] || '';
      return `<span class="eh-cal-detail-type"><span class="eh-cal-dot is-${esc(tone)}" aria-hidden="true"></span><span>${esc(label)}</span></span>`;
    })
    .join('');

  const specialNotes = entry.events
    .map((e) => e.specialLabel)
    .filter(Boolean)
    .map(
      (txt) =>
        `<span class="eh-cal-detail-type"><span class="eh-cal-dot is-neutral" aria-hidden="true"></span><span>${esc(txt)}</span></span>`
    )
    .join('');

  return `
    <div class="eh-cal-detail-header">
      <div class="eh-cal-detail-title-group">
        <span class="eh-cal-detail-icon" aria-hidden="true">
          <span class="material-symbols-outlined text-[19px]">${esc(group.icon)}</span>
        </span>
        <div class="min-w-0">
          <h3 id="schedule-detail-title" class="eh-cal-detail-title">${esc(group.name)}</h3>
          <div class="eh-cal-detail-when">${esc(entry.monthName)} · ${esc(weekDisplay)}</div>
        </div>
      </div>
      <button type="button" class="eh-cal-detail-close" data-cal-close-detail="true" aria-label="סגור פרטים">
        <span class="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
      </button>
    </div>

    <div class="eh-cal-detail-types" aria-label="סוגי תחזוקה">
      ${typeChips}${specialNotes}
    </div>

    <div class="eh-cal-detail-specs">
      ${renderSpecRow(detail.primaryLabel, detail.primaryText)}
      ${detail.secondaryText ? renderSpecRow(detail.secondaryLabel, detail.secondaryText) : ''}
    </div>

    <div class="eh-cal-detail-provider">
      <span class="eh-cal-detail-provider-label">גורם אחראי / ספק:</span>
      <span class="eh-cal-detail-provider-val${responsibility.type === 'external' ? ' is-external' : ''}">${esc(responsibility.label)}</span>
    </div>

    ${
      phonesHtml || detail.targetPath
        ? `<div class="eh-cal-detail-footer">
            ${phonesHtml}
            ${
              detail.targetPath
                ? `<button type="button" data-cal-nav="${esc(detail.targetPath)}" class="eh-btn-secondary eh-cal-detail-nav-btn">
                    <span>${esc(state.model.openEquipmentLabel)}</span>
                    <span class="material-symbols-outlined text-[17px]" aria-hidden="true">chevron_left</span>
                  </button>`
                : ''
            }
          </div>`
        : ''
    }
  `;
}

function positionDesktopPopover(panelEl, anchorEl) {
  if (!panelEl || !anchorEl) return;
  const anchorRect = anchorEl.getBoundingClientRect();
  const panelRect = panelEl.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const margin = 14;
  const gap = 10;

  // Prefer opening to the left of the anchor in RTL; fall back to right, then centered below
  let left = anchorRect.left - panelRect.width - gap;
  if (left < margin) {
    left = anchorRect.right + gap;
  }
  if (left + panelRect.width > vw - margin) {
    left = Math.max(margin, Math.min(vw - panelRect.width - margin, anchorRect.left));
  }

  let top = anchorRect.top - 12;
  if (top + panelRect.height > vh - margin) {
    top = Math.max(margin, vh - panelRect.height - margin);
  }
  if (top < margin) {
    top = margin;
  }

  panelEl.style.left = `${Math.round(left)}px`;
  panelEl.style.top = `${Math.round(top)}px`;
}

function renderDetailOverlay() {
  const layer = document.getElementById('schedule-detail-layer');
  if (!layer) return;

  if (!state.activeEntry) {
    layer.classList.remove('is-open', 'is-mobile-sheet', 'is-desktop-popover');
    layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML = '';
    return;
  }

  const mobile = isMobileViewport();
  layer.classList.add('is-open');
  layer.classList.toggle('is-mobile-sheet', mobile);
  layer.classList.toggle('is-desktop-popover', !mobile);
  layer.setAttribute('aria-hidden', 'false');

  layer.innerHTML = `
    <div class="eh-cal-detail-backdrop" data-cal-close-detail="true"></div>
    <div
      class="eh-cal-detail-panel${mobile ? ' is-sheet' : ' is-popover'}"
      role="dialog"
      aria-modal="${mobile}"
      aria-labelledby="schedule-detail-title"
    >
      ${mobile ? '<div class="eh-cal-sheet-handle" aria-hidden="true"></div>' : ''}
      ${buildDetailBodyHtml(state.activeEntry)}
    </div>
  `;

  const panelEl = layer.querySelector('.eh-cal-detail-panel');
  if (!mobile && panelEl && state.activeAnchorEl) {
    positionDesktopPopover(panelEl, state.activeAnchorEl);
  }
}

function closeDetailOverlay({ restoreFocus = false } = {}) {
  const prevAnchor = state.activeAnchorEl;
  if (!state.activeEntry) return;
  state.activeEntry = null;
  state.activeAnchorEl = null;

  document.querySelectorAll('#view-schedule .eh-cal-row.is-active').forEach((btn) => {
    btn.classList.remove('is-active');
    btn.setAttribute('aria-expanded', 'false');
  });

  renderDetailOverlay();
  if (restoreFocus && prevAnchor && document.body.contains(prevAnchor)) {
    prevAnchor.focus();
  }
}

function openDetailOverlay(entryKey, anchorEl) {
  const entry = state.entryLookup.get(entryKey);
  if (!entry) return;

  // Toggle off if clicking the already open entry
  if (state.activeEntry && state.activeEntry.entryKey === entryKey) {
    closeDetailOverlay();
    return;
  }

  closePrintMenu();
  state.activeEntry = entry;
  state.activeAnchorEl = anchorEl;

  document.querySelectorAll('#view-schedule .eh-cal-row.is-active').forEach((btn) => {
    btn.classList.remove('is-active');
    btn.setAttribute('aria-expanded', 'false');
  });
  if (anchorEl) {
    anchorEl.classList.add('is-active');
    anchorEl.setAttribute('aria-expanded', 'true');
  }

  renderDetailOverlay();
}

function togglePrintMenu(forceOpen) {
  const menu = document.getElementById('schedule-print-menu');
  const trigger = document.getElementById('schedule-print-trigger');
  if (!menu || !trigger) return;

  const next = typeof forceOpen === 'boolean' ? forceOpen : !state.printMenuOpen;
  state.printMenuOpen = next;
  menu.classList.toggle('is-open', next);
  menu.setAttribute('aria-hidden', String(!next));
  trigger.setAttribute('aria-expanded', String(next));
}

function closePrintMenu() {
  if (state.printMenuOpen) togglePrintMenu(false);
}

function syncScheduleTitle() {
  const titleEl = document.getElementById('schedule-title');
  if (!titleEl || !state.model) return;
  titleEl.textContent = isMobileViewport()
    ? 'משימות'
    : state.model.title || 'תוכנית טיפולים ותחזוקה שנתית';
}

function renderAll() {
  if (!state.model) return;
  state.entryLookup.clear();
  syncScheduleTitle();
  renderQuarterNav();
  renderDesktopCalendar();
  renderMobileCalendar();
  renderLegend();
  state.transitionDir = '';
}

function selectQuarter(nextQuarterKey) {
  if (!state.model?.quarters?.[nextQuarterKey] || nextQuarterKey === state.selectedQuarter) {
    return;
  }
  const prevIdx = QUARTER_ORDER.indexOf(state.selectedQuarter);
  const nextIdx = QUARTER_ORDER.indexOf(nextQuarterKey);
  state.transitionDir = nextIdx > prevIdx ? 'next' : 'prev';
  state.selectedQuarter = nextQuarterKey;

  const qMonths = getMonthsForQuarter(nextQuarterKey);
  if (!qMonths.includes(state.selectedMonth)) {
    state.selectedMonth = qMonths.includes(state.today.monthIndex)
      ? state.today.monthIndex
      : qMonths[0];
  }

  closeDetailOverlay();
  renderAll();
}

function stepMobileWeek(delta) {
  const zeroIdx = state.mobileWeekMonth * 4 + (state.mobileWeekNum - 1);
  const nextIdx = (zeroIdx + delta + 48) % 48;
  state.transitionDir = delta > 0 ? 'next' : 'prev';
  state.mobileWeekMonth = Math.floor(nextIdx / 4);
  state.mobileWeekNum = (nextIdx % 4) + 1;
  closeDetailOverlay();
  renderAll();
}

function stepMobileDay(delta) {
  state.transitionDir = delta > 0 ? 'next' : 'prev';
  state.mobileDayOffset += delta;
  closeDetailOverlay();
  renderAll();
}

function stepMobileMonth(delta) {
  const nextMonth = (state.selectedMonth + delta + 12) % 12;
  state.transitionDir = delta > 0 ? 'next' : 'prev';
  state.selectedMonth = nextMonth;
  state.selectedQuarter = getQuarterForMonth(nextMonth);
  closeDetailOverlay();
  renderAll();
}

function bindEvents() {
  const root = document.getElementById('view-schedule');
  if (!root || root.dataset.calBound === 'true') return;
  root.dataset.calBound = 'true';

  root.addEventListener('click', (event) => {
    const scopeBtn = event.target.closest('[data-task-scope]');
    if (scopeBtn) {
      const nextScope = scopeBtn.getAttribute('data-task-scope');
      if (nextScope && nextScope !== state.mobileScope) {
        state.mobileScope = nextScope;
        state.transitionDir = '';
        closeDetailOverlay();
        renderAll();
      }
      return;
    }

    const dayStepBtn = event.target.closest('[data-task-day-step]');
    if (dayStepBtn) {
      stepMobileDay(Number(dayStepBtn.getAttribute('data-task-day-step')) || 0);
      return;
    }

    const weekStepBtn = event.target.closest('[data-task-week-step]');
    if (weekStepBtn) {
      stepMobileWeek(Number(weekStepBtn.getAttribute('data-task-week-step')) || 0);
      return;
    }

    const yearStepBtn = event.target.closest('[data-task-year-step]');
    if (yearStepBtn) {
      const delta = Number(yearStepBtn.getAttribute('data-task-year-step')) || 0;
      state.transitionDir = delta > 0 ? 'next' : 'prev';
      state.mobileYear += delta;
      closeDetailOverlay();
      renderAll();
      return;
    }

    const qBtn = event.target.closest('[data-cal-quarter]');
    if (qBtn) {
      selectQuarter(qBtn.getAttribute('data-cal-quarter'));
      return;
    }

    const stepBtn = event.target.closest('[data-cal-month-step]');
    if (stepBtn) {
      stepMobileMonth(Number(stepBtn.getAttribute('data-cal-month-step')) || 0);
      return;
    }

    const entryBtn = event.target.closest('[data-cal-entry]');
    if (entryBtn) {
      openDetailOverlay(entryBtn.getAttribute('data-cal-entry'), entryBtn);
      return;
    }

    const printTrigger = event.target.closest('#schedule-print-trigger');
    if (printTrigger) {
      event.stopPropagation();
      closeDetailOverlay();
      togglePrintMenu();
      return;
    }

    const printModeBtn = event.target.closest('[data-cal-print-mode]');
    if (printModeBtn) {
      const mode = printModeBtn.getAttribute('data-cal-print-mode') || 'quarter';
      closePrintMenu();
      printScheduleDocument(state.model, {
        viewMode: mode,
        selectedQuarter: state.selectedQuarter,
        selectedMonth: state.selectedMonth,
        selectedWeek: 'all',
      });
      return;
    }
  });

  // Mobile horizontal swipe gestures (RTL: swipe right -> next month, swipe left -> prev month)
  let touchStartX = 0;
  let touchStartY = 0;
  let touchActive = false;

  root.addEventListener(
    'touchstart',
    (event) => {
      if (!isMobileViewport() || event.touches.length !== 1) return;
      if (!event.target.closest('[data-cal-swipe-zone="true"]')) return;
      touchStartX = event.touches[0].clientX;
      touchStartY = event.touches[0].clientY;
      touchActive = true;
    },
    { passive: true }
  );

  root.addEventListener(
    'touchend',
    (event) => {
      if (!touchActive || !event.changedTouches.length) return;
      touchActive = false;
      const dx = event.changedTouches[0].clientX - touchStartX;
      const dy = event.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) < 48 || Math.abs(dy) > Math.abs(dx) * 0.8) return;
      // RTL reading order: next period sits to the left, so swiping right (dx > 0) reveals next period
      const dir = dx > 0 ? 1 : -1;
      if (state.mobileScope === 'today') stepMobileDay(dir);
      else if (state.mobileScope === 'week') stepMobileWeek(dir);
      else if (state.mobileScope === 'month') stepMobileMonth(dir);
    },
    { passive: true }
  );

  if (!state.globalBound) {
    state.globalBound = true;

    const detailLayer = document.getElementById('schedule-detail-layer');
    if (detailLayer) {
      detailLayer.addEventListener('click', (event) => {
        if (event.target.closest('[data-cal-close-detail="true"]')) {
          closeDetailOverlay({ restoreFocus: true });
          return;
        }
        const navBtn = event.target.closest('[data-cal-nav]');
        if (navBtn) {
          const path = navBtn.getAttribute('data-cal-nav');
          closeDetailOverlay();
          if (path && typeof window.navigateTo === 'function') {
            window.navigateTo(path);
          }
        }
      });
    }

    document.addEventListener('click', (event) => {
      if (state.printMenuOpen && !event.target.closest('.eh-cal-print-wrap')) {
        closePrintMenu();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        if (state.activeEntry) {
          closeDetailOverlay({ restoreFocus: true });
        }
        if (state.printMenuOpen) {
          closePrintMenu();
        }
      }
    });

    const closeTransientScheduleUi = () => {
      closeDetailOverlay();
      closePrintMenu();
    };
    window.addEventListener('hashchange', closeTransientScheduleUi);
    window.addEventListener('eh-route-change', closeTransientScheduleUi);

    window.addEventListener(
      'resize',
      () => {
        syncScheduleTitle();
        renderLegend();
        if (!state.activeEntry) return;
        const layer = document.getElementById('schedule-detail-layer');
        const panelEl = layer?.querySelector('.eh-cal-detail-panel');
        const mobile = isMobileViewport();
        if (layer) {
          const wasMobile = layer.classList.contains('is-mobile-sheet');
          if (wasMobile !== mobile) {
            renderDetailOverlay();
          } else if (!mobile && panelEl && state.activeAnchorEl) {
            positionDesktopPopover(panelEl, state.activeAnchorEl);
          }
        }
      },
      { passive: true }
    );
  }
}

export function initScheduleController() {
  const content = window.ELECTROHUB_CONTENT;
  if (!content || !content.scheduleView) return;

  if (!state.model) {
    state.model = buildNormalizedSchedule(content);
  }
  if (!state.model) return;

  ensureInitialPeriod();

  const titleEl = document.getElementById('schedule-title');
  if (titleEl) {
    titleEl.textContent = state.model.title || 'תוכנית טיפולים ותחזוקה שנתית';
  }

  bindEvents();

  if (!state.printBound) {
    state.printBound = true;
    bindScheduleBrowserPrint(() => ({
      model: state.model,
      state: {
        viewMode: isMobileViewport() ? (state.mobileScope === 'year' ? 'year' : 'month') : 'quarter',
        selectedQuarter: state.selectedQuarter,
        selectedMonth: state.mobileScope === 'week' ? state.mobileWeekMonth : state.selectedMonth,
        selectedWeek: 'all',
      },
    }));
  }

  renderAll();
}

window.initScheduleView = initScheduleController;
