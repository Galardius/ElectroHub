import { readStoredRecords, saveStore } from '../../shared/utils/storage.js';

const format = 'electrohub-inspection-backup';
const version = 1;
const stores = {
  inspections: 'electrohub_field_insp_history',
  drafts: 'electrohub_drafts',
  defects: 'electrohub_defects',
};

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isText = (value) => typeof value === 'string';
const arrayOf = (value, predicate) => Array.isArray(value) && value.every(predicate);
const optionalText = (record, fields) =>
  fields.every((field) => record[field] === undefined || isText(record[field]));
const validInspection = (record) => isRecord(record) &&
  isText(record.id) && Boolean(record.id) &&
  isText(record.title) && isText(record.date) &&
  optionalText(record, ['tech', 'formId', 'frequency', 'unitLabel', 'note', 'notes']) &&
  (record.defectsCount === undefined || Number.isSafeInteger(record.defectsCount)) &&
  arrayOf(record.units, isText) &&
  arrayOf(record.columns, (column) => isRecord(column) && isText(column.label) &&
    (column.excludeUnits === undefined || arrayOf(column.excludeUnits, isText))) &&
  (record.checks === undefined || arrayOf(record.checks, isText)) &&
  (record.dateFields === undefined || arrayOf(record.dateFields, isText)) &&
  arrayOf(record.items, isRecord) &&
  arrayOf(record.dateValues, (entry) => isRecord(entry) && optionalText(entry, ['value'])) &&
  (record.signatureUrl === '' ||
    (isText(record.signatureUrl) && /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(record.signatureUrl)));
const validators = {
  drafts: (record) => isRecord(record) && (record.id === undefined
    ? isText(record.title) && isText(record.date)
    : validInspection(record) && record.schemaVersion === 1 &&
      isText(record.formId) && isText(record.tech) && isText(record.createdAt) && isText(record.updatedAt)),
  defects: (record) => isRecord(record) && isText(record.item) && isText(record.date),
  inspections: validInspection,
};

function readLocal() {
  const records = {};
  for (const [group, key] of Object.entries(stores)) {
    const result = readStoredRecords(key);
    if (result.status !== 'ok') return result;
    records[group] = result.records;
  }
  return { status: 'ok', records };
}

export function createInspectionBackup() {
  const local = readLocal();
  if (local.status !== 'ok') return local;
  if (!validRecords(local.records)) return { status: 'invalid' };
  return {
    status: 'ok',
    backup: { format, version, exportedAt: new Date().toISOString(), records: local.records },
  };
}

function validRecords(records) {
  return isRecord(records) && Object.keys(records).length === Object.keys(stores).length &&
    Object.keys(stores).every((group) => arrayOf(records[group], validators[group]));
}

function stableJson(value) {
  return JSON.stringify(value, (_key, node) => {
    if (!isRecord(node)) return node;
    return Object.fromEntries(Object.entries(node).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
  });
}

export function previewInspectionRestore(file) {
  if (!isRecord(file) || file.format !== format || file.version !== version ||
      !isText(file.exportedAt) || !Number.isFinite(Date.parse(file.exportedAt)) ||
      !validRecords(file.records)) {
    return { status: 'invalidFile' };
  }
  const local = readLocal();
  if (local.status !== 'ok') return local;
  if (!validRecords(local.records)) return { status: 'invalid' };

  const additions = {};
  let duplicates = 0;
  for (const group of Object.keys(stores)) {
    additions[group] = [];
    const hasStableId = (record) => group !== 'defects' && Boolean(record.id);
    const byId = new Map();
    const available = new Map();
    for (const record of local.records[group]) {
      const value = stableJson(record);
      if (hasStableId(record)) {
        if (byId.has(record.id) && byId.get(record.id) !== value) return { status: 'fileConflict' };
        byId.set(record.id, value);
      } else {
        available.set(value, (available.get(value) || 0) + 1);
      }
    }
    for (const record of file.records[group]) {
      const value = stableJson(record);
      if (hasStableId(record)) {
        if (byId.has(record.id)) {
          if (byId.get(record.id) !== value) return { status: 'fileConflict' };
          duplicates++;
          continue;
        }
        byId.set(record.id, value);
      } else if (available.get(value)) {
        available.set(value, available.get(value) - 1);
        duplicates++;
        continue;
      }
      additions[group].push(record);
    }
  }
  return { status: 'ok', local: local.records, additions, duplicates };
}

export function applyInspectionRestore(file, preview) {
  const current = previewInspectionRestore(file);
  if (current.status !== 'ok') return current;
  if (stableJson(current.local) !== stableJson(preview.local)) {
    return { status: 'changed', preview: current };
  }
  for (const [group, key] of Object.entries(stores)) {
    if (!current.additions[group].length) continue;
    const merged = [...current.local[group], ...current.additions[group]];
    if (!saveStore(key, merged)) return { status: 'importPartial' };
  }
  return { status: 'ok' };
}

export function initInspectionBackup(messages, onChange) {
  const labels = messages?.backup;
  const exportButton = document.getElementById('inspection-backup-export');
  const importLabel = document.getElementById('inspection-backup-import-label');
  const fileInput = document.getElementById('inspection-backup-file');
  const applyButton = document.getElementById('inspection-backup-apply');
  const status = document.getElementById('inspection-backup-status');
  if (!labels || !exportButton || !importLabel || !fileInput || !applyButton || !status) return;
  exportButton.textContent = labels.exportLabel;
  importLabel.textContent = labels.importLabel;
  applyButton.textContent = labels.applyLabel;

  let selectedFile;
  let preview;
  let selection = 0;
  const showError = (code) => {
    status.textContent = labels[code] ||
      (code === 'invalid' ? messages.storageInvalidError : messages.storageReadError);
  };
  const showPreview = (result) => {
    preview = result.status === 'ok' ? result : undefined;
    applyButton.hidden = !preview;
    if (!preview) {
      showError(result.status);
      return;
    }
    const counts = Object.fromEntries(Object.entries(preview.additions)
      .map(([group, records]) => [group, records.length]));
    counts.duplicates = preview.duplicates;
    status.textContent = labels.preview.replace(/\{(\w+)\}/g, (_, key) => counts[key]);
  };

  exportButton.addEventListener('click', () => {
    const result = createInspectionBackup();
    if (result.status !== 'ok') {
      showError(result.status);
      return;
    }
    const blob = new Blob([JSON.stringify(result.backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `electrohub-backup-${result.backup.exportedAt.slice(0, 10)}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    status.textContent = labels.exportReady;
  });

  fileInput.addEventListener('change', async () => {
    const token = ++selection;
    const [file] = fileInput.files;
    fileInput.value = '';
    selectedFile = undefined;
    preview = undefined;
    applyButton.hidden = true;
    status.textContent = '';
    if (!file) return;
    let raw;
    try {
      raw = await file.text();
    } catch {
      if (token === selection) showError('fileReadError');
      return;
    }
    if (token !== selection) return;
    try {
      selectedFile = JSON.parse(raw);
    } catch {
      showError('invalidFile');
      return;
    }
    showPreview(previewInspectionRestore(selectedFile));
  });

  applyButton.addEventListener('click', () => {
    if (!preview) return;
    const result = applyInspectionRestore(selectedFile, preview);
    if (result.status === 'changed') {
      showPreview(result.preview);
      status.textContent = `${labels.importChanged} ${status.textContent}`;
      return;
    }
    preview = undefined;
    applyButton.hidden = true;
    if (result.status === 'ok') status.textContent = labels.importReady;
    else showError(result.status);
    onChange();
  });
}
