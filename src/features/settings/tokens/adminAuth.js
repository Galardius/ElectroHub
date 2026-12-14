/**
 * ElectroHub — Administrator Role Gate for Design Token Management
 *
 * Restricts editing of global Design Tokens to the System Administrator.
 * Stores only salted SHA-256 hashes in localStorage (never plaintext credentials)
 * and keeps active unlocked state scoped to the browser session.
 */

const ADMIN_CRED_KEY = 'electrohub_admin_auth_v1';
const ADMIN_SESSION_KEY = 'electrohub_admin_session_v1';
const DEFAULT_INITIAL_PASSCODE = 'barzilai-admin';
const DEFAULT_SALT = 'eh-barzilai-em-v1';

async function sha256Hex(input) {
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    const bytes = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Deterministic fallback hash only if Web Crypto is unavailable in restricted context
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

function generateSalt() {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint8Array(12);
    crypto.getRandomValues(arr);
    return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `eh-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function loadCredentialRecord() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ADMIN_CRED_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.hash === 'string' && typeof parsed.salt === 'string') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function isUsingDefaultPasscode() {
  const rec = loadCredentialRecord();
  return !rec || rec.isDefault === true;
}

export function isAdminUnlocked() {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(ADMIN_SESSION_KEY) === 'admin-active';
  } catch {
    return false;
  }
}

export function lockAdminSession() {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
}

export async function verifyAndUnlockAdmin(passcode) {
  const candidate = String(passcode || '').trim();
  if (!candidate) {
    return { ok: false, error: 'יש להזין סיסמת מנהל מערכת.' };
  }

  const record = loadCredentialRecord();
  let expectedHash;
  let salt;

  if (record) {
    salt = record.salt;
    expectedHash = record.hash;
  } else {
    salt = DEFAULT_SALT;
    expectedHash = await sha256Hex(`${DEFAULT_SALT}:${DEFAULT_INITIAL_PASSCODE}`);
  }

  const candidateHash = await sha256Hex(`${salt}:${candidate}`);
  if (candidateHash !== expectedHash) {
    return { ok: false, error: 'סיסמת מנהל שגויה. הגישה לעריכת הטוקנים נשארת נעולה.' };
  }

  try {
    window.sessionStorage.setItem(ADMIN_SESSION_KEY, 'admin-active');
  } catch {
    // Allow in-memory unlock even if sessionStorage is restricted
  }
  return { ok: true };
}

export async function changeAdminPasscode(currentPasscode, nextPasscode) {
  const verified = await verifyAndUnlockAdmin(currentPasscode);
  if (!verified.ok) {
    return { ok: false, error: 'הסיסמה הנוכחית שגויה.' };
  }

  const cleanNext = String(nextPasscode || '').trim();
  if (cleanNext.length < 4) {
    return { ok: false, error: 'הסיסמה החדשה חייבת להכיל לפחות 4 תווים.' };
  }

  const newSalt = generateSalt();
  const newHash = await sha256Hex(`${newSalt}:${cleanNext}`);
  try {
    window.localStorage.setItem(
      ADMIN_CRED_KEY,
      JSON.stringify({
        salt: newSalt,
        hash: newHash,
        isDefault: false,
        updatedAt: new Date().toISOString(),
      })
    );
  } catch {
    return { ok: false, error: 'שמירת הסיסמה נכשלה.' };
  }

  return { ok: true };
}
