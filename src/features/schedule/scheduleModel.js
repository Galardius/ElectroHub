/**
 * ElectroHub 3.0 — Maintenance Schedule Pure Data Model (Iteration 2.2)
 * Read-only normalization, Asia/Jerusalem period resolution, semantic parsing,
 * and 4-week filtering over window.ELECTROHUB_CONTENT.scheduleView.
 */

export const JERUSALEM_TZ = 'Asia/Jerusalem';

export const QUARTER_ORDER = ['q1', 'q2', 'q3', 'q4'];

export const QUARTER_HEBREW_TITLES = {
  q1: 'רבעון א׳',
  q2: 'רבעון ב׳',
  q3: 'רבעון ג׳',
  q4: 'רבעון ד׳',
};

export const FALLBACK_MONTH_NAMES = [
  'ינואר',
  'פברואר',
  'מרץ',
  'אפריל',
  'מאי',
  'יוני',
  'יולי',
  'אוגוסט',
  'ספטמבר',
  'אוקטובר',
  'נובמבר',
  'דצמבר',
];

export const SHORT_MONTH_NAMES = [
  'ינו׳',
  'פבר׳',
  'מרץ',
  'אפר׳',
  'מאי',
  'יוני',
  'יולי',
  'אוג׳',
  'ספט׳',
  'אוק׳',
  'נוב׳',
  'דצמ׳',
];

export const WEEK_OPTIONS = [
  { id: 'all', label: 'כל השבועות', shortLabel: 'הכל' },
  { id: '1', label: 'שבוע 1', shortLabel: 'שבוע 1', weekNumber: 1 },
  { id: '2', label: 'שבוע 2', shortLabel: 'שבוע 2', weekNumber: 2 },
  { id: '3', label: 'שבוע 3', shortLabel: 'שבוע 3', weekNumber: 3 },
  { id: '4', label: 'שבוע 4', shortLabel: 'שבוע 4', weekNumber: 4 },
];

export const EQUIPMENT_GROUP_ICONS = {
  'אוטוקלבים': 'science',
  'MIELE': 'local_laundry_service',
  'ארונות ייבוש': 'air',
  'שוטפי סירים': 'water_drop',
  'ציוד מטבח': 'kitchen',
  'עגלות חימום': 'thermostat',
  'טרמינלים': 'electrical_services',
  'משאבות מים': 'plumbing',
  'מדחסי אוויר': 'speed',
  'מיטות חשמליות': 'bed',
  'מנופים': 'precision_manufacturing',
  'מעליות': 'elevator',
};

export const FREQUENCY_META = {
  monthly: {
    id: 'monthly',
    label: 'חודשי',
    shortLabel: 'חודשי',
    printAbbr: 'חודשי',
    icon: 'autorenew',
  },
  quarterly: {
    id: 'quarterly',
    label: 'תלת־חודשי',
    shortLabel: 'תלת־חודשי',
    printAbbr: 'תלת־ח׳',
    icon: 'calendar_view_month',
  },
  annual: {
    id: 'annual',
    label: 'שנתי',
    shortLabel: 'שנתי',
    printAbbr: 'שנתי',
    icon: 'event_repeat',
  },
  external: {
    id: 'external',
    label: 'שירות חיצוני',
    shortLabel: 'חיצוני',
    printAbbr: 'חיצוני',
    icon: 'verified_user',
  },
};

/**
 * Resolve current date components in the hospital's local timezone (Asia/Jerusalem).
 */
export function getJerusalemDateParts(now = new Date()) {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: JERUSALEM_TZ,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    });
    const parts = formatter.formatToParts(now);
    const year = Number(parts.find((p) => p.type === 'year')?.value) || now.getFullYear();
    const monthNum = Number(parts.find((p) => p.type === 'month')?.value) || now.getMonth() + 1;
    const day = Number(parts.find((p) => p.type === 'day')?.value) || now.getDate();
    const monthIndex = Math.max(0, Math.min(11, monthNum - 1));
    const quarterIndex = Math.floor(monthIndex / 3);
    return {
      year,
      monthIndex,
      monthNumber: monthIndex + 1,
      day,
      quarterIndex,
      quarterKey: QUARTER_ORDER[quarterIndex] || 'q1',
    };
  } catch {
    const monthIndex = now.getMonth();
    const quarterIndex = Math.floor(monthIndex / 3);
    return {
      year: now.getFullYear(),
      monthIndex,
      monthNumber: monthIndex + 1,
      day: now.getDate(),
      quarterIndex,
      quarterKey: QUARTER_ORDER[quarterIndex] || 'q1',
    };
  }
}

export function getQuarterForMonth(monthIndex) {
  const safe = Math.max(0, Math.min(11, Number(monthIndex) || 0));
  return QUARTER_ORDER[Math.floor(safe / 3)];
}

export function getMonthsForQuarter(quarterKey) {
  const idx = QUARTER_ORDER.indexOf(quarterKey);
  const start = idx >= 0 ? idx * 3 : 0;
  return [start, start + 1, start + 2];
}

/**
 * Extract explicit week number (1..4) from a Hebrew schedule string, if present.
 */
function extractExplicitWeek(text) {
  const match = String(text || '').match(/שבוע\s*([1-4])/);
  return match ? Number(match[1]) : null;
}

/**
 * Parse a single event segment within a schedule cell.
 * Preserves frequency and external service as independent dimensions.
 */
function parseCellSegment(segmentText, fallbackWeek = null) {
  const raw = String(segmentText || '').trim();
  const explicitWeek = extractExplicitWeek(raw);

  // Strip leading "שבוע X |" or "שבוע X " to analyze the activity description
  const cleaned = raw
    .replace(/^שבוע\s*[1-4]\s*\|?\s*/, '')
    .trim();

  // Determine maintenance frequency (strictly from existing text — never guess)
  let frequency = null;
  if (cleaned.includes('תלת־חודשי') || cleaned.includes('תלת-חודשי')) {
    frequency = 'quarterly';
  } else if (cleaned.includes('שנתי')) {
    frequency = 'annual';
  } else if (cleaned.includes('חודשי')) {
    frequency = 'monthly';
  }

  // Determine external service dimension independently of frequency
  let externalLabel = '';
  let hasExternal = false;
  if (cleaned.includes('בודק מוסמך')) {
    hasExternal = true;
    externalLabel = cleaned.includes('בדיקת בטיחות')
      ? 'בדיקת בטיחות · בודק מוסמך'
      : 'בודק מוסמך';
  } else if (cleaned.includes('יגב')) {
    hasExternal = true;
    externalLabel = 'שירות חיצוני · יגב';
  } else if (cleaned.includes('ולידציה')) {
    hasExternal = true;
    const valMatch = cleaned.match(/ולידציה(?:\s+[\d/]+)?/);
    externalLabel = valMatch ? valMatch[0].trim() : 'ולידציה';
  }

  // Determine special non-frequency activity text (e.g. "ניקוי כימי 11/12/13" or "מסננים")
  let specialLabel = '';
  if (cleaned.includes('ניקוי כימי')) {
    const chemMatch = cleaned.match(/ניקוי כימי(?:\s+[\d/]+)?/);
    specialLabel = chemMatch ? chemMatch[0].trim() : 'ניקוי כימי';
  } else if (!frequency && !hasExternal && cleaned) {
    specialLabel = cleaned;
  }

  // Only apply fallbackWeek (from groupDetails.primaryLabel) when a monthly routine
  // belongs to an equipment group whose fixed routine week is explicitly stated in content.js
  // (e.g. Autoclaves in Nov/Dec: "ניקוי כימי 11/12/13 + חודשי" -> week 4).
  // Never invent a week for external-only entries like Elevators ("בדיקת בטיחות בודק מוסמך").
  const week = explicitWeek ?? (frequency && fallbackWeek ? fallbackWeek : null);

  return {
    raw,
    cleaned,
    week,
    weekIsExplicit: explicitWeek !== null,
    frequency,
    frequencyLabel: frequency ? FREQUENCY_META[frequency].label : '',
    hasExternal,
    externalLabel,
    specialLabel,
  };
}

/**
 * Parse a raw schedule cell into structured, read-only maintenance metadata.
 */
export function parseScheduleCell(rawCell, groupDetail = null) {
  const raw = String(rawCell || '').trim();
  if (!raw || raw === '—' || raw === '-') {
    return {
      isEmpty: true,
      raw: '—',
      events: [],
      weeks: [],
      frequencies: [],
      hasExternal: false,
    };
  }

  const primaryWeekFallback = groupDetail ? extractExplicitWeek(groupDetail.primaryLabel) : null;

  // Split multi-event cells like "שבוע 2 תלת־חודשי · שבוע 3 מסננים"
  const rawSegments = raw
    .split(/\s*·\s*/)
    .map((s) => s.trim())
    .filter(Boolean);

  const events = rawSegments.map((seg) => parseCellSegment(seg, primaryWeekFallback));
  const weeks = [...new Set(events.map((e) => e.week).filter((w) => w !== null))].sort((a, b) => a - b);
  const frequencies = [...new Set(events.map((e) => e.frequency).filter(Boolean))];
  const hasExternal = events.some((e) => e.hasExternal);

  return {
    isEmpty: false,
    raw,
    events,
    weeks,
    frequencies,
    hasExternal,
  };
}

/**
 * Derive responsibility type from groupDetails.vendor without inventing new fields.
 */
export function classifyResponsibility(vendorText) {
  const v = String(vendorText || '').trim();
  if (!v) return { type: 'internal', label: 'תחזוקה פנימית' };
  const hasInternal = v.includes('תחזוקה פנימית');
  const hasPlus = v.includes('+');
  if (hasInternal && hasPlus) {
    return { type: 'mixed', label: v };
  }
  if (hasInternal) {
    return { type: 'internal', label: v };
  }
  return { type: 'external', label: v };
}

/**
 * Classify a spec label ("חודשי (שבוע 4):", "תלת־חודשי + שנתי:", "גורם חיצוני:", etc.)
 * into semantic badge tones strictly matching existing copy.
 */
export function classifySpecLabel(labelText) {
  const text = String(labelText || '');
  const tones = [];
  if (text.includes('חודשי') && !text.includes('תלת־חודשי') && !text.includes('תלת-חודשי')) {
    tones.push('monthly');
  }
  if (text.includes('תלת־חודשי') || text.includes('תלת-חודשי')) {
    tones.push('quarterly');
  }
  if (text.includes('שנתי') && !text.includes('חצי־שנתי') && !text.includes('רב־שנתי')) {
    tones.push('annual');
  }
  if (text.includes('חיצוני') || text.includes('בטיחות') || text.includes('חצי־שנתי')) {
    tones.push('external');
  }
  return tones;
}

/**
 * Build the normalized 12-group x 12-month maintenance schedule model from content.js.
 */
export function buildNormalizedSchedule(content) {
  const sv = content?.scheduleView;
  if (!sv || !sv.quarters) return null;

  const months = [];
  const quarters = {};

  QUARTER_ORDER.forEach((qKey, qIdx) => {
    const qData = sv.quarters[qKey];
    const qMonthNames = (qData?.months && qData.months.length === 3)
      ? qData.months
      : FALLBACK_MONTH_NAMES.slice(qIdx * 3, qIdx * 3 + 3);
    const monthIndices = [qIdx * 3, qIdx * 3 + 1, qIdx * 3 + 2];

    qMonthNames.forEach((name, i) => {
      const mIndex = qIdx * 3 + i;
      months.push({
        index: mIndex,
        name,
        shortName: SHORT_MONTH_NAMES[mIndex] || name,
        quarterKey: qKey,
      });
    });

    quarters[qKey] = {
      key: qKey,
      hebrewTitle: QUARTER_HEBREW_TITLES[qKey],
      label: qData?.label || `${qMonthNames[0]} – ${qMonthNames[2]}`,
      monthIndices,
      months: qMonthNames,
    };
  });

  // Preserve exact group ordering from q1 (or first available quarter)
  const baseQuarter = sv.quarters.q1 || sv.quarters.q4 || Object.values(sv.quarters)[0];
  const groupNames = (baseQuarter?.rows || []).map((r) => r[0]);

  const groups = groupNames.map((name) => {
    const detail = (sv.groupDetails && sv.groupDetails[name]) || {};
    const responsibility = classifyResponsibility(detail.vendor);
    const cells = new Array(12).fill(null);

    QUARTER_ORDER.forEach((qKey, qIdx) => {
      const qRows = sv.quarters[qKey]?.rows || [];
      const row = qRows.find((r) => r[0] === name);
      for (let offset = 0; offset < 3; offset++) {
        const mIndex = qIdx * 3 + offset;
        const rawCell = row ? row[offset + 1] : '—';
        cells[mIndex] = parseScheduleCell(rawCell, detail);
      }
    });

    // Annual summary derived strictly from the 12 parsed cells
    const activeMonths = [];
    const allFrequencies = new Set();
    const allWeeks = new Set();
    let hasExternalInYear = false;

    cells.forEach((cell, mIndex) => {
      if (!cell.isEmpty) {
        activeMonths.push(mIndex);
        cell.frequencies.forEach((f) => allFrequencies.add(f));
        cell.weeks.forEach((w) => allWeeks.add(w));
        if (cell.hasExternal) hasExternalInYear = true;
      }
    });

    return {
      name,
      icon: EQUIPMENT_GROUP_ICONS[name] || 'build',
      detail,
      responsibility,
      cells,
      activeMonths,
      allFrequencies: [...allFrequencies],
      allWeeks: [...allWeeks].sort((a, b) => a - b),
      hasExternalInYear,
    };
  });

  return {
    title: sv.title || 'תוכנית טיפולים ותחזוקה שנתית',
    subtitle: sv.subtitle || '',
    groupColumnLabel: sv.groupColumnLabel || 'קבוצת ציוד',
    detailHeading: sv.detailHeading || 'מפרט טיפול ופרטי ביצוע',
    detailHint: sv.detailHint || '',
    openEquipmentLabel: sv.openEquipmentLabel || 'לענף הציוד',
    months,
    quarters,
    groups,
    groupsByName: Object.fromEntries(groups.map((g) => [g.name, g])),
  };
}

/**
 * Filter a cell's events for a selected week ('all' | '1' | '2' | '3' | '4').
 * Returns matching events and whether the cell matches the active week filter.
 */
export function filterCellByWeek(cell, selectedWeek) {
  if (!cell || cell.isEmpty) {
    return { matches: false, events: [], isEmpty: true };
  }
  if (!selectedWeek || selectedWeek === 'all') {
    return { matches: true, events: cell.events, isEmpty: false };
  }
  const weekNum = Number(selectedWeek);
  const matchingEvents = cell.events.filter((ev) => ev.week === weekNum);
  return {
    matches: matchingEvents.length > 0,
    events: matchingEvents,
    isEmpty: matchingEvents.length === 0,
  };
}

/**
 * Determine which equipment groups match the active period, week filter, and scheduled-only toggle.
 */
export function getVisibleGroups(model, { monthIndices, selectedWeek = 'all', scheduledOnly = false }) {
  if (!model) return [];
  return model.groups
    .map((group) => {
      const periodCells = monthIndices.map((mIdx) => ({
        monthIndex: mIdx,
        rawCell: group.cells[mIdx],
        filtered: filterCellByWeek(group.cells[mIdx], selectedWeek),
      }));
      const hasAnyInPeriod = periodCells.some((c) => !c.rawCell.isEmpty);
      const hasMatchInPeriod = periodCells.some((c) => c.filtered.matches);
      return {
        group,
        periodCells,
        hasAnyInPeriod,
        hasMatchInPeriod,
      };
    })
    .filter((entry) => {
      if (selectedWeek !== 'all') {
        return entry.hasMatchInPeriod;
      }
      if (scheduledOnly) {
        return entry.hasAnyInPeriod;
      }
      return true;
    });
}

function deriveCompactActivityNote(ev) {
  const notes = [];
  if (ev.specialLabel) {
    notes.push(ev.specialLabel);
  }
  if (ev.hasExternal && ev.externalLabel) {
    const shortExt = ev.externalLabel
      .replace('בדיקת בטיחות · ', '')
      .replace('שירות חיצוני · ', '')
      .trim();
    if (shortExt && !notes.includes(shortExt)) {
      notes.push(shortExt);
    }
  }
  return notes.join(' · ');
}

function buildEntryDots(ev) {
  const dots = [];
  if (ev.frequency) {
    dots.push(ev.frequency);
  }
  if (ev.hasExternal) {
    dots.push('external');
  }
  if (!dots.length) {
    dots.push('neutral');
  }
  return dots;
}

function buildAccessibleTypeLabels(ev) {
  const labels = [];
  if (ev.frequency) {
    labels.push(FREQUENCY_META[ev.frequency].label);
  }
  if (ev.hasExternal && ev.externalLabel) {
    labels.push(ev.externalLabel);
  } else if (ev.hasExternal) {
    labels.push(FREQUENCY_META.external.label);
  }
  if (ev.specialLabel) {
    labels.push(ev.specialLabel);
  }
  return labels;
}

/**
 * Group all scheduled maintenance activities for a single month (0..11) into
 * exactly four maintenance weeks (1..4) plus an optional unassigned-week bucket
 * for entries that have no explicit week in content.js (e.g. Elevators safety check).
 */
export function buildMonthCalendarWeeks(model, monthIndex) {
  const month = model?.months?.[monthIndex];
  if (!model || !month) return null;

  const weeks = { 1: [], 2: [], 3: [], 4: [] };
  const unassigned = [];

  model.groups.forEach((group) => {
    const cell = group.cells[monthIndex];
    if (!cell || cell.isEmpty) return;

    cell.events.forEach((ev) => {
      const bucket = ev.week && weeks[ev.week] ? weeks[ev.week] : unassigned;
      const existing = bucket.find((item) => item.groupName === group.name);
      const dots = buildEntryDots(ev);
      const note = deriveCompactActivityNote(ev);
      const typeLabels = buildAccessibleTypeLabels(ev);

      if (existing) {
        dots.forEach((d) => {
          if (!existing.dots.includes(d)) existing.dots.push(d);
        });
        typeLabels.forEach((lbl) => {
          if (!existing.typeLabels.includes(lbl)) existing.typeLabels.push(lbl);
        });
        if (note && !existing.notes.includes(note)) {
          existing.notes.push(note);
        }
        existing.events.push(ev);
        existing.raw = existing.events.map((e) => e.raw).join(' · ');
      } else {
        bucket.push({
          entryKey: `${monthIndex}|${ev.week ?? 'unassigned'}|${group.name}`,
          monthIndex,
          monthName: month.name,
          week: ev.week,
          groupName: group.name,
          icon: group.icon,
          dots,
          notes: note ? [note] : [],
          typeLabels,
          events: [ev],
          raw: ev.raw,
          group,
        });
      }
    });
  });

  return {
    monthIndex,
    monthName: month.name,
    shortName: month.shortName,
    quarterKey: month.quarterKey,
    weeks,
    unassigned,
  };
}

/**
 * Build the complete 3-month quarterly calendar dataset for a quarter key (q1..q4).
 */
export function buildQuarterCalendar(model, quarterKey) {
  const quarter = model?.quarters?.[quarterKey];
  if (!model || !quarter) return null;

  const months = quarter.monthIndices.map((mIdx) => buildMonthCalendarWeeks(model, mIdx));
  const hasUnassignedInQuarter = months.some((m) => m.unassigned.length > 0);

  return {
    quarter,
    months,
    hasUnassignedInQuarter,
  };
}

