const databaseName = 'electrohub-external-maintenance';
const storeName = 'reports';
const backupFormat = 'electrohub-external-maintenance';

function openReports() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName, { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function useReports(mode, operation) {
  const db = await openReports();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, mode);
      const result = operation(transaction.objectStore(storeName));
      transaction.oncomplete = () => resolve(result?.result);
      transaction.onabort = () => reject(transaction.error);
      transaction.onerror = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

const listReports = () => useReports('readonly', (store) => store.getAll());
const addReports = (reports) => useReports('readwrite', (store) => {
  for (const report of reports) store.add(report);
});

async function approvalType(file) {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const text = new TextDecoder().decode(bytes);
  if (text.startsWith('%PDF-')) return 'application/pdf';
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => bytes[index] === byte)) return 'image/png';
  if (text.startsWith('RIFF') && text.slice(8) === 'WEBP') return 'image/webp';
  return '';
}

const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jerusalem' }).format(new Date());
function isDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function serialize(report) {
  const { id, kind, equipment, date, filename, approval, savedAt } = report;
  const bytes = new Uint8Array(await approval.arrayBuffer());
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  }
  return { id, kind, equipment, date, filename, savedAt, data: btoa(binary) };
}

async function prepareImport(backup, kinds) {
  if (backup?.format !== backupFormat || backup.version !== 1 || !Array.isArray(backup.reports)) {
    return { status: 'invalidBackup' };
  }
  const incoming = new Map();
  for (const entry of backup.reports) {
    if (!entry || !['id', 'equipment', 'filename', 'savedAt', 'data']
      .every((field) => typeof entry[field] === 'string' && entry[field].trim()) ||
      !Object.hasOwn(kinds, entry.kind) || !isDate(entry.date) || entry.date > today()) {
      return { status: 'invalidBackup' };
    }
    let bytes;
    try {
      bytes = Uint8Array.from(atob(entry.data), (character) => character.charCodeAt(0));
    } catch {
      return { status: 'invalidBackup' };
    }
    const file = new Blob([bytes]);
    const type = await approvalType(file);
    if (!type) return { status: 'invalidBackup' };
    const { id, kind, equipment, date, filename, savedAt } = entry;
    const report = { id, kind, equipment, date, filename, savedAt, approval: file.slice(0, file.size, type) };
    const canonical = JSON.stringify(await serialize(report));
    const previous = incoming.get(id);
    if (previous && previous.canonical !== canonical) return { status: 'conflict' };
    incoming.set(id, { report, canonical });
  }
  const local = await listReports();
  const additions = [];
  for (const existing of local) {
    const match = incoming.get(existing.id);
    if (!match) continue;
    if (JSON.stringify(await serialize(existing)) !== match.canonical) return { status: 'conflict' };
    incoming.delete(existing.id);
  }
  for (const { report } of incoming.values()) additions.push(report);
  return { status: 'ok', additions, duplicates: backup.reports.length - additions.length };
}

export function initExternalMaintenance(labels) {
  const form = document.getElementById('external-maintenance-form');
  if (!form || !labels) return;
  const byId = (name) => document.getElementById(`external-maintenance-${name}`);
  const kind = byId('kind');
  const equipment = byId('equipment');
  const date = byId('date');
  const file = byId('file');
  const submit = byId('save');
  const status = byId('status');
  const list = byId('reports');
  const restoreFile = byId('restore-file');
  const restore = byId('restore');
  const restoreAction = byId('restore-action');
  for (const [element, label] of Object.entries({
    heading: 'heading', 'kind-label': 'kindLabel', 'equipment-label': 'equipmentLabel',
    'date-label': 'dateLabel', 'file-label': 'approvalLabel', save: 'saveLabel',
    export: 'exportLabel', 'restore-label': 'importLabel', restore: 'applyLabel',
  })) byId(element).textContent = labels[label];
  for (const [value, label] of Object.entries(labels.kinds)) kind.add(new Option(label, value));
  date.max = today();

  async function refresh() {
    try {
      const reports = await listReports();
      reports.sort((left, right) => right.date.localeCompare(left.date) || right.savedAt.localeCompare(left.savedAt));
      const rows = reports.map((report) => {
        const row = document.createElement('li');
        row.className = 'flex flex-wrap items-center justify-between gap-2 py-2';
        const label = document.createElement('span');
        const displayDate = /^\d{4}-\d{2}-\d{2}$/.test(report.date)
          ? report.date.split('-').reverse().join('/')
          : report.date;
        const textPrefix = document.createTextNode(`${labels.kinds[report.kind]} · ${report.equipment} · `);
        const dateSpan = document.createElement('span');
        dateSpan.setAttribute('dir', 'ltr');
        dateSpan.className = 'inline-block font-tech tabular-nums';
        dateSpan.textContent = displayDate;
        label.append(textPrefix, dateSpan);
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'eh-btn-secondary';
        button.textContent = labels.downloadLabel;
        button.addEventListener('click', () => download(report.approval, report.filename));
        row.append(label, button);
        return row;
      });
      if (!rows.length) {
        const row = document.createElement('li');
        row.textContent = labels.none;
        rows.push(row);
      }
      list.replaceChildren(...rows);
    } catch {
      const row = document.createElement('li');
      row.textContent = labels.readError;
      list.replaceChildren(row);
    }
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    const [approval] = file.files;
    if (!equipment.value.trim() || !isDate(date.value) || date.value > today() || !approval) {
      status.textContent = labels.missingInput;
      return;
    }
    const report = {
      id: crypto.randomUUID(), kind: kind.value, equipment: equipment.value.trim(),
      date: date.value, filename: approval.name, savedAt: new Date().toISOString(),
    };
    submit.disabled = true;
    try {
      const type = await approvalType(approval);
      if (!type) {
        status.textContent = labels.unsupportedFile;
        return;
      }
      await addReports([{ ...report, approval: approval.slice(0, approval.size, type) }]);
      form.reset();
      status.textContent = labels.saved;
      await refresh();
    } catch {
      status.textContent = labels.writeError;
    } finally {
      submit.disabled = false;
    }
  });

  byId('export').addEventListener('click', async () => {
    try {
      const reports = await Promise.all((await listReports()).map(serialize));
      download(new Blob([JSON.stringify({ format: backupFormat, version: 1, reports })],
        { type: 'application/json' }), `electrohub-external-${today()}.json`);
      status.textContent = labels.exportReady;
    } catch {
      status.textContent = labels.readError;
    }
  });

  let backup;
  let preview;
  let selection = 0;
  function showPreview(plan) {
    preview = plan.status === 'ok' ? plan : undefined;
    restoreAction.hidden = !preview?.additions.length;
    status.textContent = preview
      ? labels.preview.replace('{count}', preview.additions.length).replace('{duplicates}', preview.duplicates)
      : labels[plan.status];
  }

  restoreFile.addEventListener('change', async () => {
    const token = ++selection;
    const [selected] = restoreFile.files;
    restoreFile.value = '';
    restoreAction.hidden = true;
    preview = undefined;
    if (!selected) return;
    try {
      const candidate = JSON.parse(await selected.text());
      const plan = await prepareImport(candidate, labels.kinds);
      if (token !== selection) return;
      backup = candidate;
      showPreview(plan);
    } catch {
      if (token === selection) status.textContent = labels.invalidBackup;
    }
  });

  restore.addEventListener('click', async () => {
    if (!preview || restore.disabled) return;
    const token = selection;
    restore.disabled = true;
    try {
      const plan = await prepareImport(backup, labels.kinds);
      if (token !== selection) return;
      if (plan.status !== 'ok') {
        showPreview(plan);
        return;
      }
      if (plan.additions.length !== preview.additions.length) {
        showPreview(plan);
        status.textContent = `${labels.importChanged} ${status.textContent}`;
        return;
      }
      await addReports(plan.additions);
      if (token === selection) {
        restoreAction.hidden = true;
        preview = undefined;
        status.textContent = labels.importReady;
      }
      await refresh();
    } catch {
      if (token === selection) status.textContent = labels.importError;
    } finally {
      restore.disabled = false;
    }
  });

  window.addEventListener('eh-route-change', (event) => {
    if (event.detail.path === 'inspections') refresh();
  });
}
