/**
 * ElectroHub 3.0 — Maintenance Schedule Interactive Controller (Iteration 2.2)
 * Renders unified desktop (Monthly / Quarterly / Annual) and mobile-first views,
 * integrated 4-week filtering, semantic frequency badges, sticky detail inspector,
 * inline mobile accordions, and isolated A4 landscape printing.
 */

import {
  FREQUENCY_META,
  QUARTER_ORDER,
  WEEK_OPTIONS,
  buildNormalizedSchedule,
  classifySpecLabel,
  filterCellByWeek,
  getJerusalemDateParts,
  getMonthsForQuarter,
  getQuarterForMonth,
  getVisibleGroups,
} from './scheduleModel.js';
import {
  bindScheduleBrowserPrint,
  printScheduleDocument,
} from './schedulePrint.js';

const PHONE_SVG =
  '<svg class="eh-phone-chip-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderPhoneChipsHtml(rawPhone, label = '') {
  if (!rawPhone || !String(rawPhone).trim()) return '';
  const chips = String(rawPhone)
    .split(/[/,]/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      const tel = p.replace(/[^0-9+*#]/g, '');
      if (!tel) return '';
      const ariaTarget = label ? `${label} — ${p}` : p;
      return `<a href="tel:${esc(tel)}" class="eh-phone-chip" aria-label="חיוג אל ${esc(ariaTarget)}">${PHONE_SVG}<bdi dir="ltr">${esc(p)}</bdi></a>`;
    })
    .filter(Boolean);
  if (!chips.length) return '';
  return `<div class="eh-phone-chips">${chips.join('')}</div>`;
}

function isMobileViewport() {
  return window.matchMedia('(max-width: 767px)').matches;
}

const state = {
  initialized: false,
  model: null,
  today: null,
  viewMode: 'quarter', // 'month' | 'quarter' | 'year'
  selectedQuarter: 'q1',
  selectedMonth: 0,
  selectedWeek: 'all', // 'all' | '1' | '2' | '3' | '4'
  scheduledOnly: false,
  selectedGroup: '',
  mobileExpandedGroup: '',
  userTouchedPeriod: false,
  userTouchedViewMode: false,
  userTouchedFilter: false,
  lastViewportIsMobile: null,
  printBound: false,
};

function ensureInitialState() {
  const today = getJerusalemDateParts();
  state.today = today;
  const mobile = isMobileViewport();

  if (!state.initialized) {
    state.selectedQuarter = today.quarterKey;
    state.selectedMonth = today.monthIndex;
    state.viewMode = mobile ? 'month' : 'quarter';
    state.scheduledOnly = mobile;
    state.selectedWeek = 'all';
    state.lastViewportIsMobile = mobile;
    state.initialized = true;
    return;
  }

  // When crossing desktop <-> mobile breakpoint without explicit user override,
  // adapt default viewMode and scheduledOnly cleanly while preserving any manual period selection.
  if (state.lastViewportIsMobile !== mobile) {
    state.lastViewportIsMobile = mobile;
    if (!state.userTouchedViewMode) {
      state.viewMode = mobile ? 'month' : 'quarter';
    }
    if (!state.userTouchedFilter) {
      state.scheduledOnly = mobile;
    }
  }
}

function getActiveMonthIndices() {
  if (state.viewMode === 'month') {
    return [state.selectedMonth];
  }
  if (state.viewMode === 'year') {
    return [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  }
  return getMonthsForQuarter(state.selectedQuarter);
}

function isAtCurrentPeriod() {
  if (!state.today) return true;
  if (state.viewMode === 'month') {
    return state.selectedMonth === state.today.monthIndex;
  }
  if (state.viewMode === 'quarter') {
    return state.selectedQuarter === state.today.quarterKey;
  }
  return true;
}

function renderFrequencyTag(tone, text, compact = false) {
  const shapeClass = tone === 'external' ? 'eh-freq-mark-diamond' : 'eh-freq-mark-dot';
  return `<span class="eh-freq-badge eh-freq-${esc(tone)}${compact ? ' is-compact' : ''}"><span class="${shapeClass}" aria-hidden="true"></span><span>${esc(text)}</span></span>`;
}

function renderCellEvents(events, { compact = false, showWeek = true } = {}) {
  if (!events || !events.length) {
    return '<span class="eh-sched-dash" aria-label="אין טיפול מתוכנן">—</span>';
  }

  return `<div class="eh-sched-event-stack${compact ? ' is-compact' : ''}">
    ${events
      .map((ev) => {
        const badges = [];
        if (ev.frequency) {
          const label = compact
            ? FREQUENCY_META[ev.frequency].printAbbr
            : FREQUENCY_META[ev.frequency].label;
          badges.push(renderFrequencyTag(ev.frequency, label, compact));
        }
        if (ev.hasExternal && ev.externalLabel) {
          const extLabel = compact
            ? ev.externalLabel
                .replace('בדיקת בטיחות · ', '')
                .replace('שירות חיצוני · ', '')
            : ev.externalLabel;
          badges.push(renderFrequencyTag('external', extLabel, compact));
        }
        if (ev.specialLabel) {
          badges.push(
            `<span class="eh-freq-badge eh-freq-neutral${compact ? ' is-compact' : ''}"><span>${esc(ev.specialLabel)}</span></span>`
          );
        }

        const weekHtml = showWeek && ev.week
          ? `<span class="eh-sched-week-tag">${compact ? `ש${ev.week}` : `שבוע ${ev.week}`}</span>`
          : '';

        return `<div class="eh-sched-event-item">${weekHtml}<div class="eh-sched-badge-row">${badges.join('')}</div></div>`;
      })
      .join('')}
  </div>`;
}

function renderHeaderAndControls(visibleCount) {
  const { model, today } = state;
  const viewTabsEl = document.getElementById('schedule-view-tabs');
  const periodBarEl = document.getElementById('schedule-period-nav');
  const weekBarEl = document.getElementById('schedule-week-filter');
  const filterMetaEl = document.getElementById('schedule-filter-meta');
  const legendEl = document.getElementById('schedule-legend');

  if (viewTabsEl) {
    const modes = [
      { id: 'month', label: 'חודשי' },
      { id: 'quarter', label: 'רבעוני' },
      { id: 'year', label: 'שנתי' },
    ];
    viewTabsEl.innerHTML = modes
      .map((m) => {
        const active = state.viewMode === m.id;
        return `<button type="button" role="tab" data-sched-mode="${m.id}" aria-selected="${active}" class="eh-sched-seg-btn ${active ? 'eh-pill-active' : 'eh-pill-idle'}">${esc(m.label)}</button>`;
      })
      .join('');
  }

  if (periodBarEl) {
    const atCurrent = isAtCurrentPeriod();

    if (state.viewMode === 'month') {
      const monthObj = model.months[state.selectedMonth] || model.months[0];
      const isCurrentMonth = state.selectedMonth === today.monthIndex;
      const monthOptions = model.months
        .map(
          (m) =>
            `<option value="${m.index}"${m.index === state.selectedMonth ? ' selected' : ''}>${esc(m.name)} ${today.year}${m.index === today.monthIndex ? ' (נוכחי)' : ''}</option>`
        )
        .join('');

      periodBarEl.innerHTML = `
        <div class="eh-sched-stepper" role="group" aria-label="ניווט בין חודשים">
          <button type="button" class="eh-btn-icon eh-sched-step-btn" data-sched-step="-1" aria-label="חודש קודם" title="חודש קודם">
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">chevron_right</span>
          </button>
          <div class="eh-sched-month-select-wrap">
            <label for="schedule-month-select" class="sr-only">בחירת חודש</label>
            <select id="schedule-month-select" class="eh-sched-month-select" aria-label="בחירת חודש">
              ${monthOptions}
            </select>
            ${isCurrentMonth ? '<span class="eh-sched-now-dot" title="החודש הנוכחי">נוכחי</span>' : ''}
          </div>
          <button type="button" class="eh-btn-icon eh-sched-step-btn" data-sched-step="1" aria-label="חודש הבא" title="חודש הבא">
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">chevron_left</span>
          </button>
        </div>
        ${
          !atCurrent
            ? `<button type="button" class="eh-sched-today-btn" data-sched-return="today">
                <span class="material-symbols-outlined text-[16px]" aria-hidden="true">today</span>
                <span>לחודש הנוכחי</span>
              </button>`
            : `<span class="eh-sched-period-caption">${esc(monthObj.name)} · ${esc(model.quarters[monthObj.quarterKey].hebrewTitle)}</span>`
        }
      `;
    } else if (state.viewMode === 'quarter') {
      const qButtons = QUARTER_ORDER.map((qKey) => {
        const q = model.quarters[qKey];
        const active = state.selectedQuarter === qKey;
        const isCurrentQ = qKey === today.quarterKey;
        return `<button type="button" role="tab" data-sched-quarter="${qKey}" aria-selected="${active}" class="eh-sched-seg-btn ${active ? 'eh-pill-active' : 'eh-pill-idle'}">
          <span>${esc(q.label)}</span>
          ${isCurrentQ ? '<span class="eh-sched-q-current" aria-label="רבעון נוכחי"></span>' : ''}
        </button>`;
      }).join('');

      periodBarEl.innerHTML = `
        <div class="eh-segmented eh-sched-quarter-tabs" role="tablist" aria-label="בחירת רבעון">
          ${qButtons}
        </div>
        ${
          !atCurrent
            ? `<button type="button" class="eh-sched-today-btn" data-sched-return="today">
                <span class="material-symbols-outlined text-[16px]" aria-hidden="true">today</span>
                <span>לתקופה הנוכחית</span>
              </button>`
            : ''
        }
      `;
    } else {
      const curMonthName = model.months[today.monthIndex]?.name || '';
      periodBarEl.innerHTML = `
        <div class="eh-sched-year-summary">
          <span class="eh-sched-year-title">שנת <bdi dir="ltr" class="eh-ltr-token">${today.year}</bdi></span>
          <span class="eh-sched-meta-sep" aria-hidden="true">·</span>
          <span class="eh-sched-year-note">12 חודשים · החודש הנוכחי: <strong>${esc(curMonthName)}</strong></span>
        </div>
      `;
    }
  }

  if (weekBarEl) {
    weekBarEl.innerHTML = `
      <span class="eh-sched-bar-label">סינון מחזור שבועי:</span>
      <div class="eh-segmented eh-sched-week-seg" role="radiogroup" aria-label="סינון לפי שבוע במחזור">
        ${WEEK_OPTIONS.map((opt) => {
          const active = state.selectedWeek === opt.id;
          return `<button type="button" role="radio" aria-checked="${active}" data-sched-week="${opt.id}" class="eh-sched-seg-btn ${active ? 'eh-pill-active' : 'eh-pill-idle'}">${esc(opt.label)}</button>`;
        }).join('')}
      </div>
    `;
  }

  if (filterMetaEl) {
    const showScheduledToggle = state.viewMode === 'month';
    const scheduledCountInMonth = state.viewMode === 'month'
      ? model.groups.filter((g) => !g.cells[state.selectedMonth].isEmpty).length
      : model.groups.length;

    const toggleHtml = showScheduledToggle
      ? `<div class="eh-segmented eh-sched-scope-seg" role="radiogroup" aria-label="סינון קבוצות ציוד">
          <button type="button" role="radio" aria-checked="${state.scheduledOnly}" data-sched-scope="scheduled" class="eh-sched-seg-btn ${state.scheduledOnly ? 'eh-pill-active' : 'eh-pill-idle'}">
            <span>ציוד המתוכנן לטיפול</span>
            <span class="eh-sched-count-num" dir="ltr">${scheduledCountInMonth}</span>
          </button>
          <button type="button" role="radio" aria-checked="${!state.scheduledOnly}" data-sched-scope="all" class="eh-sched-seg-btn ${!state.scheduledOnly ? 'eh-pill-active' : 'eh-pill-idle'}">
            <span>כל הציוד</span>
            <span class="eh-sched-count-num" dir="ltr">${model.groups.length}</span>
          </button>
        </div>`
      : '';

    const countText =
      state.selectedWeek !== 'all'
        ? `מוצגות ${visibleCount} קבוצות ב${WEEK_OPTIONS.find((w) => w.id === state.selectedWeek)?.label || ''}`
        : `${visibleCount} מתוך ${model.groups.length} קבוצות ציוד`;

    filterMetaEl.innerHTML = `
      ${toggleHtml}
      <span class="eh-sched-visible-count">${esc(countText)}</span>
    `;
  }

  if (legendEl) {
    legendEl.innerHTML = `
      <span class="eh-sched-legend-item"><span class="eh-freq-mark-dot eh-legend-monthly" aria-hidden="true"></span><span>חודשי</span></span>
      <span class="eh-sched-legend-item"><span class="eh-freq-mark-dot eh-legend-quarterly" aria-hidden="true"></span><span>תלת־חודשי</span></span>
      <span class="eh-sched-legend-item"><span class="eh-freq-mark-dot eh-legend-annual" aria-hidden="true"></span><span>שנתי</span></span>
      <span class="eh-sched-legend-item"><span class="eh-freq-mark-diamond eh-legend-external" aria-hidden="true"></span><span>שירות חיצוני</span></span>
    `;
  }
}

function buildAnnualScheduleSummaryText(group, model) {
  if (!group.activeMonths.length) return 'ללא מועדים קבועים בטבלה';
  if (group.activeMonths.length === 12) return 'פעיל בכל 12 חודשי השנה';
  return group.activeMonths.map((mIdx) => model.months[mIdx]?.name || '').join(', ');
}

function renderSpecBlock(label, text) {
  if (!label && !text) return '';
  const tones = classifySpecLabel(label);
  const toneTags = tones
    .map((tone) => renderFrequencyTag(tone, FREQUENCY_META[tone].label, true))
    .join('');

  return `
    <div class="eh-sched-spec-block">
      <div class="eh-sched-spec-head">
        <span class="eh-sched-spec-label">${esc(label || '')}</span>
        ${toneTags ? `<div class="eh-sched-spec-tones">${toneTags}</div>` : ''}
      </div>
      <p class="eh-sched-spec-text">${esc(text || '')}</p>
    </div>
  `;
}

function renderDetailContent(group, { wide = false } = {}) {
  const { model } = state;
  if (!group) {
    return `
      <div class="eh-sched-detail-empty">
        <span class="eh-sched-detail-kicker">${esc(model.detailHeading)}</span>
        <p class="eh-sched-detail-hint">${esc(model.detailHint)}</p>
      </div>
    `;
  }

  const { detail, responsibility } = group;
  const phonesHtml = renderPhoneChipsHtml(detail.phone, group.name);
  const activeMonthsText = buildAnnualScheduleSummaryText(group, model);
  const weeksSummary = group.allWeeks.length
    ? group.allWeeks.map((w) => `שבוע ${w}`).join(', ')
    : 'לפי תיאום מוסמך';
  const respToneClass =
    responsibility.type === 'internal'
      ? 'is-internal'
      : responsibility.type === 'mixed'
        ? 'is-mixed'
        : 'is-external';

  const headerSection = `
    <div class="eh-sched-detail-head">
      <div class="eh-sched-detail-title-row">
        <span class="eh-sched-group-icon is-lg" aria-hidden="true">
          <span class="material-symbols-outlined text-[20px]">${esc(group.icon)}</span>
        </span>
        <div class="min-w-0 flex-1">
          <span class="eh-sched-detail-kicker">${esc(model.detailHeading)}</span>
          <h2 class="eh-sched-detail-title">${esc(group.name)}</h2>
        </div>
      </div>
      <div class="eh-sched-resp-line ${respToneClass}">
        <span class="eh-sched-resp-label">גורם אחראי / ספק:</span>
        <span class="eh-sched-resp-val">${esc(responsibility.label)}</span>
      </div>
      <div class="eh-sched-meta-inline">
        <span>מחזור: <strong>${esc(weeksSummary)}</strong></span>
        <span aria-hidden="true">·</span>
        <span>חודשים: <strong>${esc(activeMonthsText)}</strong></span>
      </div>
    </div>
  `;

  const specsSection = `
    <div class="eh-sched-detail-specs">
      ${renderSpecBlock(detail.primaryLabel, detail.primaryText)}
      ${detail.secondaryText ? renderSpecBlock(detail.secondaryLabel, detail.secondaryText) : ''}
    </div>
  `;

  const actionsSection = `
    <div class="eh-sched-detail-actions">
      ${phonesHtml}
      ${
        detail.targetPath
          ? `<button type="button" data-sched-nav="${esc(detail.targetPath)}" class="eh-btn-secondary eh-sched-branch-btn">
              <span>${esc(model.openEquipmentLabel)}</span>
              <span class="material-symbols-outlined text-[17px]" aria-hidden="true">chevron_left</span>
            </button>`
          : ''
      }
    </div>
  `;

  if (wide) {
    return `
      <div class="eh-sched-detail-wide-grid">
        ${headerSection}
        ${specsSection}
        ${actionsSection}
      </div>
    `;
  }

  return `${headerSection}${specsSection}${actionsSection}`;
}

function renderEmptyFilterState() {
  const weekLabel =
    WEEK_OPTIONS.find((w) => w.id === state.selectedWeek)?.label || 'הסינון הנוכחי';
  const showResetScope = state.viewMode === 'month' && state.scheduledOnly && state.selectedWeek === 'all';
  return `
    <div class="eh-empty-state eh-sched-empty">
      <span class="material-symbols-outlined text-[28px] text-[var(--eh-text-secondary)]" aria-hidden="true">event_busy</span>
      <div class="flex flex-col gap-1">
        <p class="font-title text-[15px] font-semibold text-[var(--eh-text-primary)]">
          ${showResetScope ? 'אין טיפולים מתוכננים בחודש זה' : `אין טיפולים מתוכננים עבור ${esc(weekLabel)} בתקופה שנבחרה`}
        </p>
        <p class="font-body text-[13.5px] text-[var(--eh-text-secondary)]">
          ניתן לאפס את הסינון או לבחור תקופה אחרת לצפייה בכל קבוצות הציוד.
        </p>
      </div>
      <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
        ${
          state.selectedWeek !== 'all'
            ? '<button type="button" class="eh-btn-secondary" data-sched-week="all">הצג את כל השבועות</button>'
            : ''
        }
        ${
          showResetScope
            ? '<button type="button" class="eh-btn-secondary" data-sched-scope="all">הצג את כל הציוד</button>'
            : ''
        }
      </div>
    </div>
  `;
}

function renderDesktopView(visibleEntries) {
  const container = document.getElementById('schedule-desktop-root');
  if (!container) return;

  const { model, today } = state;

  if (!visibleEntries.length) {
    container.innerHTML = renderEmptyFilterState();
    return;
  }

  // Ensure a valid selected group for the detail panel
  if (!state.selectedGroup || !visibleEntries.some((e) => e.group.name === state.selectedGroup)) {
    state.selectedGroup = visibleEntries[0].group.name;
  }
  const activeGroup = model.groupsByName[state.selectedGroup] || visibleEntries[0].group;

  if (state.viewMode === 'year') {
    const headMonths = model.months
      .map((m) => {
        const isCurrent = m.index === today.monthIndex;
        return `<th scope="col" class="eh-sched-th-month is-annual${isCurrent ? ' is-current-month' : ''}">
          <span>${esc(m.shortName)}</span>
          ${isCurrent ? '<span class="eh-sched-th-now" aria-label="חודש נוכחי"></span>' : ''}
        </th>`;
      })
      .join('');

    const rowsHtml = visibleEntries
      .map(({ group, periodCells }) => {
        const isSelected = group.name === activeGroup.name;
        const cellsHtml = periodCells
          .map(({ monthIndex, filtered }) => {
            const isCurrent = monthIndex === today.monthIndex;
            const tooltip = filtered.isEmpty
              ? `${group.name} · ${model.months[monthIndex].name}: ללא טיפול`
              : `${group.name} · ${model.months[monthIndex].name}: ${filtered.events.map((e) => e.raw).join(' · ')}`;
            return `<td class="eh-sched-td-annual${isCurrent ? ' is-current-month' : ''}" title="${esc(tooltip)}">
              ${renderCellEvents(filtered.events, { compact: true, showWeek: true })}
            </td>`;
          })
          .join('');

        return `
          <tr tabindex="0" data-sched-group="${esc(group.name)}" aria-selected="${isSelected}" class="eh-sched-row${isSelected ? ' is-selected' : ''}">
            <th scope="row" class="eh-sched-td-group is-annual">
              <div class="eh-sched-group-cell">
                <span class="eh-sched-group-icon" aria-hidden="true">
                  <span class="material-symbols-outlined text-[17px]">${esc(group.icon)}</span>
                </span>
                <span class="eh-sched-group-name">${esc(group.name)}</span>
              </div>
            </th>
            ${cellsHtml}
          </tr>
        `;
      })
      .join('');

    container.innerHTML = `
      <div class="eh-sched-annual-layout">
        <div class="eh-card eh-sched-table-card">
          <div class="eh-sched-table-wrap">
            <table class="eh-sched-table is-annual">
              <thead>
                <tr>
                  <th scope="col" class="eh-sched-th-group">${esc(model.groupColumnLabel)}</th>
                  ${headMonths}
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
        </div>
        <aside id="schedule-detail-panel" aria-live="polite" class="eh-card eh-sched-detail eh-sched-detail-wide">
          ${renderDetailContent(activeGroup, { wide: true })}
        </aside>
      </div>
    `;
    return;
  }

  let tableHtml = '';

  if (state.viewMode === 'month') {
    const mIndex = state.selectedMonth;
    const monthName = model.months[mIndex]?.name || '';
    const isCurrentMonth = mIndex === today.monthIndex;

    const rowsHtml = visibleEntries
      .map(({ group, periodCells }) => {
        const isSelected = group.name === activeGroup.name;
        const filtered = periodCells[0].filtered;
        const weeksLabel = filtered.events.length
          ? [...new Set(filtered.events.map((e) => (e.week ? `שבוע ${e.week}` : 'לפי תיאום')))].join(' · ')
          : '—';

        return `
          <tr tabindex="0" data-sched-group="${esc(group.name)}" aria-selected="${isSelected}" class="eh-sched-row${isSelected ? ' is-selected' : ''}">
            <th scope="row" class="eh-sched-td-group">
              <div class="eh-sched-group-cell">
                <span class="eh-sched-group-icon" aria-hidden="true">
                  <span class="material-symbols-outlined text-[18px]">${esc(group.icon)}</span>
                </span>
                <span class="eh-sched-group-name">${esc(group.name)}</span>
              </div>
            </th>
            <td class="eh-sched-td-week">${filtered.isEmpty ? '<span class="eh-sched-dash">—</span>' : `<span class="eh-sched-week-pill">${esc(weeksLabel)}</span>`}</td>
            <td class="eh-sched-td-events">${renderCellEvents(filtered.events, { compact: false, showWeek: false })}</td>
            <td class="eh-sched-td-vendor">${esc(group.responsibility.label)}</td>
          </tr>
        `;
      })
      .join('');

    tableHtml = `
      <table class="eh-sched-table is-monthly">
        <thead>
          <tr>
            <th scope="col" class="eh-sched-th-group">${esc(model.groupColumnLabel)}</th>
            <th scope="col" class="eh-sched-th-week">שבוע</th>
            <th scope="col" class="eh-sched-th-month${isCurrentMonth ? ' is-current-month' : ''}">
              <span>טיפול מתוכנן · ${esc(monthName)}</span>
              ${isCurrentMonth ? '<span class="eh-sched-now-chip">נוכחי</span>' : ''}
            </th>
            <th scope="col" class="eh-sched-th-vendor">גורם אחראי / ספק</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    `;
  } else {
    // Quarterly matrix (default desktop view)
    const q = model.quarters[state.selectedQuarter] || model.quarters.q1;
    const headCols = q.monthIndices
      .map((mIdx) => {
        const isCurrent = mIdx === today.monthIndex;
        return `<th scope="col" class="eh-sched-th-month${isCurrent ? ' is-current-month' : ''}">
          <span>${esc(model.months[mIdx].name)}</span>
          ${isCurrent ? '<span class="eh-sched-now-chip">נוכחי</span>' : ''}
        </th>`;
      })
      .join('');

    const rowsHtml = visibleEntries
      .map(({ group, periodCells }) => {
        const isSelected = group.name === activeGroup.name;
        const cellsHtml = periodCells
          .map(({ monthIndex, filtered }) => {
            const isCurrent = monthIndex === today.monthIndex;
            return `<td class="eh-sched-td-cell${isCurrent ? ' is-current-month' : ''}">
              ${renderCellEvents(filtered.events, { compact: false, showWeek: true })}
            </td>`;
          })
          .join('');

        return `
          <tr tabindex="0" data-sched-group="${esc(group.name)}" aria-selected="${isSelected}" class="eh-sched-row${isSelected ? ' is-selected' : ''}">
            <th scope="row" class="eh-sched-td-group">
              <div class="eh-sched-group-cell">
                <span class="eh-sched-group-icon" aria-hidden="true">
                  <span class="material-symbols-outlined text-[18px]">${esc(group.icon)}</span>
                </span>
                <span class="eh-sched-group-name">${esc(group.name)}</span>
              </div>
            </th>
            ${cellsHtml}
          </tr>
        `;
      })
      .join('');

    tableHtml = `
      <table class="eh-sched-table is-quarterly">
        <thead>
          <tr>
            <th scope="col" class="eh-sched-th-group">${esc(model.groupColumnLabel)}</th>
            ${headCols}
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    `;
  }

  // RTL order: Primary Schedule Matrix on the RIGHT (column 1), Sticky Detail Panel on the LEFT (column 2)
  container.innerHTML = `
    <div class="eh-sched-split">
      <div class="eh-card eh-sched-table-card">
        <div class="eh-sched-table-wrap">${tableHtml}</div>
      </div>
      <div class="eh-sched-detail-col">
        <aside id="schedule-detail-panel" aria-live="polite" class="eh-card eh-sched-detail">
          ${renderDetailContent(activeGroup, { wide: false })}
        </aside>
      </div>
    </div>
  `;
}

function renderMobileSummaryBody(entry) {
  const { model, today } = state;
  const { group, periodCells } = entry;

  if (state.viewMode === 'month') {
    const filtered = periodCells[0].filtered;
    if (filtered.isEmpty) {
      return '<span class="eh-sched-m-empty-note">אין טיפול מתוכנן בחודש זה</span>';
    }
    return renderCellEvents(filtered.events, { compact: false, showWeek: true });
  }

  if (state.viewMode === 'quarter') {
    return `
      <div class="eh-sched-m-q-rows">
        ${periodCells
          .map(({ monthIndex, filtered }) => {
            const isCurrent = monthIndex === today.monthIndex;
            return `
              <div class="eh-sched-m-q-row${isCurrent ? ' is-current-month' : ''}">
                <span class="eh-sched-m-q-month">
                  ${esc(model.months[monthIndex].name)}
                  ${isCurrent ? '<span class="eh-sched-m-now-dot" aria-label="חודש נוכחי"></span>' : ''}
                </span>
                <div class="eh-sched-m-q-val">
                  ${renderCellEvents(filtered.events, { compact: true, showWeek: true })}
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  // Annual mobile overview: 4x3 compact month mini-grid (zero horizontal overflow)
  return `
    <div class="eh-sched-m-year-grid" aria-label="פריסה שנתית ל${esc(group.name)}">
      ${periodCells
        .map(({ monthIndex, filtered }) => {
          const isCurrent = monthIndex === today.monthIndex;
          let toneClass = 'is-empty';
          if (!filtered.isEmpty) {
            const first = filtered.events[0];
            if (first.frequency) {
              toneClass = `is-${first.frequency}`;
            } else if (first.hasExternal) {
              toneClass = 'is-external';
            } else {
              toneClass = 'is-neutral';
            }
          }
          const hasExt = filtered.events.some((e) => e.hasExternal);
          return `<span class="eh-sched-m-year-cell ${toneClass}${isCurrent ? ' is-current-month' : ''}">
            <span>${esc(model.months[monthIndex].shortName)}</span>
            ${hasExt ? '<span class="eh-freq-mark-diamond is-tiny" aria-hidden="true"></span>' : ''}
          </span>`;
        })
        .join('')}
    </div>
  `;
}

function renderMobileView(visibleEntries) {
  const container = document.getElementById('schedule-mobile-root');
  if (!container) return;

  if (!visibleEntries.length) {
    container.innerHTML = renderEmptyFilterState();
    return;
  }

  const itemsHtml = visibleEntries
    .map((entry, idx) => {
      const { group } = entry;
      const expanded = state.mobileExpandedGroup === group.name;
      const panelId = `sched-m-panel-${idx}`;

      return `
        <article class="eh-sched-m-item${expanded ? ' is-expanded' : ''}">
          <button
            type="button"
            class="eh-sched-m-trigger"
            data-sched-mobile-toggle="${esc(group.name)}"
            aria-expanded="${expanded}"
            aria-controls="${panelId}"
          >
            <div class="eh-sched-m-head">
              <div class="eh-sched-group-cell">
                <span class="eh-sched-group-icon" aria-hidden="true">
                  <span class="material-symbols-outlined text-[19px]">${esc(group.icon)}</span>
                </span>
                <div class="eh-sched-m-title-wrap">
                  <span class="eh-sched-group-name">${esc(group.name)}</span>
                  <span class="eh-sched-m-vendor">${esc(group.responsibility.label)}</span>
                </div>
              </div>
              <span class="material-symbols-outlined eh-sched-m-chevron" aria-hidden="true">expand_more</span>
            </div>
            <div class="eh-sched-m-summary">
              ${renderMobileSummaryBody(entry)}
            </div>
          </button>

          <div id="${panelId}" class="eh-sched-m-accordion${expanded ? ' is-open' : ''}">
            <div class="eh-sched-m-accordion-inner">
              <div class="eh-sched-m-detail">
                ${renderDetailContent(group, { wide: false })}
              </div>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  container.innerHTML = `<div class="eh-card eh-sched-m-list">${itemsHtml}</div>`;
}

function renderAll() {
  if (!state.model) return;
  const monthIndices = getActiveMonthIndices();
  const effectiveScheduledOnly = state.viewMode === 'month' ? state.scheduledOnly : false;
  const visibleEntries = getVisibleGroups(state.model, {
    monthIndices,
    selectedWeek: state.selectedWeek,
    scheduledOnly: effectiveScheduledOnly,
  });

  renderHeaderAndControls(visibleEntries.length);
  renderDesktopView(visibleEntries);
  renderMobileView(visibleEntries);
}

function updateDesktopSelectionOnly(groupName) {
  if (!state.model || !state.model.groupsByName[groupName]) return;
  state.selectedGroup = groupName;

  document.querySelectorAll('#schedule-desktop-root tr[data-sched-group]').forEach((tr) => {
    const active = tr.getAttribute('data-sched-group') === groupName;
    tr.classList.toggle('is-selected', active);
    tr.setAttribute('aria-selected', String(active));
  });

  const panel = document.getElementById('schedule-detail-panel');
  if (panel) {
    panel.innerHTML = renderDetailContent(state.model.groupsByName[groupName], {
      wide: state.viewMode === 'year',
    });
  }
}

function bindEvents() {
  const root = document.getElementById('view-schedule');
  if (!root || root.dataset.scheduleBound === 'true') return;
  root.dataset.scheduleBound = 'true';

  root.addEventListener('click', (event) => {
    const modeBtn = event.target.closest('[data-sched-mode]');
    if (modeBtn) {
      const nextMode = modeBtn.getAttribute('data-sched-mode');
      if (nextMode && nextMode !== state.viewMode) {
        state.viewMode = nextMode;
        state.userTouchedViewMode = true;
        if (nextMode === 'quarter') {
          state.selectedQuarter = getQuarterForMonth(state.selectedMonth);
        } else if (nextMode === 'month') {
          const qMonths = getMonthsForQuarter(state.selectedQuarter);
          if (!qMonths.includes(state.selectedMonth)) {
            state.selectedMonth = qMonths.includes(state.today.monthIndex)
              ? state.today.monthIndex
              : qMonths[0];
          }
        }
        renderAll();
      }
      return;
    }

    const quarterBtn = event.target.closest('[data-sched-quarter]');
    if (quarterBtn) {
      const qKey = quarterBtn.getAttribute('data-sched-quarter');
      if (qKey && state.model.quarters[qKey]) {
        state.selectedQuarter = qKey;
        state.userTouchedPeriod = true;
        const qMonths = getMonthsForQuarter(qKey);
        if (!qMonths.includes(state.selectedMonth)) {
          state.selectedMonth = qMonths.includes(state.today.monthIndex)
            ? state.today.monthIndex
            : qMonths[0];
        }
        renderAll();
      }
      return;
    }

    const stepBtn = event.target.closest('[data-sched-step]');
    if (stepBtn) {
      const delta = Number(stepBtn.getAttribute('data-sched-step')) || 0;
      const nextMonth = (state.selectedMonth + delta + 12) % 12;
      state.selectedMonth = nextMonth;
      state.selectedQuarter = getQuarterForMonth(nextMonth);
      state.userTouchedPeriod = true;
      renderAll();
      return;
    }

    const returnBtn = event.target.closest('[data-sched-return="today"]');
    if (returnBtn) {
      const today = getJerusalemDateParts();
      state.today = today;
      state.selectedMonth = today.monthIndex;
      state.selectedQuarter = today.quarterKey;
      state.userTouchedPeriod = false;
      renderAll();
      return;
    }

    const weekBtn = event.target.closest('[data-sched-week]');
    if (weekBtn) {
      const nextWeek = weekBtn.getAttribute('data-sched-week') || 'all';
      if (nextWeek !== state.selectedWeek) {
        state.selectedWeek = nextWeek;
        renderAll();
      }
      return;
    }

    const scopeBtn = event.target.closest('[data-sched-scope]');
    if (scopeBtn) {
      const scope = scopeBtn.getAttribute('data-sched-scope');
      state.scheduledOnly = scope === 'scheduled';
      state.userTouchedFilter = true;
      renderAll();
      return;
    }

    const printBtn = event.target.closest('[data-sched-print]');
    if (printBtn) {
      printScheduleDocument(state.model, state);
      return;
    }

    const navBtn = event.target.closest('[data-sched-nav]');
    if (navBtn) {
      const path = navBtn.getAttribute('data-sched-nav');
      if (path && typeof window.navigateTo === 'function') {
        window.navigateTo(path);
      }
      return;
    }

    const mobileToggle = event.target.closest('[data-sched-mobile-toggle]');
    if (mobileToggle) {
      const groupName = mobileToggle.getAttribute('data-sched-mobile-toggle') || '';
      state.mobileExpandedGroup = state.mobileExpandedGroup === groupName ? '' : groupName;
      state.selectedGroup = groupName;
      renderAll();
      return;
    }

    const desktopRow = event.target.closest('tr[data-sched-group]');
    if (desktopRow) {
      const groupName = desktopRow.getAttribute('data-sched-group') || '';
      updateDesktopSelectionOnly(groupName);
    }
  });

  root.addEventListener('change', (event) => {
    if (event.target && event.target.id === 'schedule-month-select') {
      const nextMonth = Number(event.target.value);
      if (!Number.isNaN(nextMonth) && nextMonth >= 0 && nextMonth <= 11) {
        state.selectedMonth = nextMonth;
        state.selectedQuarter = getQuarterForMonth(nextMonth);
        state.userTouchedPeriod = true;
        renderAll();
      }
    }
  });

  root.addEventListener('keydown', (event) => {
    const desktopRow = event.target.closest('tr[data-sched-group]');
    if (desktopRow && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      const groupName = desktopRow.getAttribute('data-sched-group') || '';
      updateDesktopSelectionOnly(groupName);
    }
  });

  const mql = window.matchMedia('(max-width: 767px)');
  mql.addEventListener('change', () => {
    if (!state.model) return;
    ensureInitialState();
    renderAll();
  });
}

export function initScheduleController() {
  const content = window.ELECTROHUB_CONTENT;
  if (!content || !content.scheduleView) return;

  if (!state.model) {
    state.model = buildNormalizedSchedule(content);
  }
  if (!state.model) return;

  ensureInitialState();

  const titleEl = document.getElementById('schedule-title');
  const subtitleEl = document.getElementById('schedule-subtitle');
  if (titleEl) titleEl.textContent = state.model.title;
  if (subtitleEl) subtitleEl.textContent = state.model.subtitle;

  bindEvents();

  if (!state.printBound) {
    state.printBound = true;
    bindScheduleBrowserPrint(() => ({ model: state.model, state }));
  }

  renderAll();
}

// Expose stable global hook for index.html initialization compatibility
window.initScheduleView = initScheduleController;
