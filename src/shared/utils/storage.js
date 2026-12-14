/**
 * ElectroHub 3.0 — Safe LocalStorage Helpers
 */

export function loadStore(key, fallback = []) {
  const result = readStoredRecords(key);
  return result.status === 'ok' && result.records.length ? result.records : fallback;
}

export function saveStore(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
    return true;
  } catch {
    return false;
  }
}

export function readStoredRecords(key) {
  let raw;
  try {
    raw = localStorage.getItem(key);
  } catch {
    return { status: 'unavailable' };
  }
  if (raw === null) return { status: 'ok', records: [] };

  try {
    const records = JSON.parse(raw);
    if (Array.isArray(records) && records.every((record) =>
      record !== null && typeof record === 'object' && !Array.isArray(record)
    )) {
      return { status: 'ok', records };
    }
  } catch {
    // Keep the original value for recovery.
  }
  return { status: 'invalid' };
}
