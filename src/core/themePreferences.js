/**
 * ElectroHub 3.0 — Theme, Color Preset & Interface Preferences Controller
 * Single controller for Dark/Light mode, 6 Barzilai brand presets, compact density,
 * reduced motion, and local drafts/defects clearing.
 */

import { readStoredRecords } from '../shared/utils/storage.js';
import { getContent } from './contentStore.js';
import { renderBell } from './notifications.js';
import { initInspectionBackup } from '../features/inspections/inspectionBackup.js';

export const COLOR_THEME_IDS = ['cyan', 'orange', 'green', 'crimson'];

let initialized = false;

export function syncMetaThemeColor() {
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (!metaTheme) return;
  const isDark = document.documentElement.classList.contains('dark');
  const computed = getComputedStyle(document.documentElement)
    .getPropertyValue('--eh-bg-primary')
    .trim();
  metaTheme.setAttribute('content', computed || (isDark ? '#080C14' : '#EEF2F6'));
}

export function syncThemeUI() {
  const isDark = document.documentElement.classList.contains('dark');
  syncMetaThemeColor();

  const dBtn = document.getElementById('pref-theme-dark');
  const lBtn = document.getElementById('pref-theme-light');
  if (dBtn && lBtn) {
    dBtn.className = `px-3 py-1 rounded-[8px] font-label text-label-md transition-colors ${isDark ? 'eh-pill-active' : 'eh-pill-idle'}`;
    lBtn.className = `px-3 py-1 rounded-[8px] font-label text-label-md transition-colors ${!isDark ? 'eh-pill-active' : 'eh-pill-idle'}`;
  }

  const headerToggle = document.getElementById('header-theme-toggle');
  if (headerToggle) {
    const label = isDark ? 'החלף למצב בהיר' : 'החלף למצב כהה';
    headerToggle.setAttribute('aria-label', label);
    headerToggle.setAttribute('title', label);
  }
}

export function setThemeMode(mode) {
  const isDark = mode === 'dark';
  document.documentElement.classList.toggle('dark', isDark);
  try {
    localStorage.setItem('electrohub_theme', isDark ? 'dark' : 'light');
  } catch {}
  syncThemeUI();
  window.dispatchEvent(
    new CustomEvent('eh-theme-mode-change', { detail: { mode: isDark ? 'dark' : 'light' } })
  );
}

export function syncPreferencesUI() {
  const compact = document.documentElement.classList.contains('eh-compact');
  const reduced = document.documentElement.classList.contains('eh-reduced-motion');

  const dn = document.getElementById('pref-density-normal');
  const dc = document.getElementById('pref-density-compact');
  if (dn && dc) {
    dn.className = `px-3 py-1 rounded-[8px] font-label text-label-md transition-colors ${!compact ? 'eh-pill-active' : 'eh-pill-idle'}`;
    dc.className = `px-3 py-1 rounded-[8px] font-label text-label-md transition-colors ${compact ? 'eh-pill-active' : 'eh-pill-idle'}`;
  }

  const mf = document.getElementById('pref-motion-full');
  const mr = document.getElementById('pref-motion-reduced');
  if (mf && mr) {
    mf.className = `px-3 py-1 rounded-[8px] font-label text-label-md transition-colors ${!reduced ? 'eh-pill-active' : 'eh-pill-idle'}`;
    mr.className = `px-3 py-1 rounded-[8px] font-label text-label-md transition-colors ${reduced ? 'eh-pill-active' : 'eh-pill-idle'}`;
  }

  const summary = document.getElementById('pref-storage-summary');
  if (summary) {
    const drafts = readStoredRecords('electrohub_drafts');
    const defects = readStoredRecords('electrohub_defects');
    const messages = getContent().inspectionPilot || {};
    if (drafts.status === 'invalid' || defects.status === 'invalid') {
      summary.textContent = messages.storageInvalidError || '';
    } else if (drafts.status !== 'ok' || defects.status !== 'ok') {
      summary.textContent = messages.storageReadError || '';
    } else {
      summary.textContent = `${drafts.records.length} טיוטות · ${defects.records.length} ליקויים פתוחים`;
    }
  }
}

export function setDensityMode(mode) {
  const compact = mode === 'compact';
  document.documentElement.classList.toggle('eh-compact', compact);
  try {
    localStorage.setItem('electrohub_density', compact ? 'compact' : 'normal');
  } catch {}
  syncPreferencesUI();
}

export function setMotionMode(reduced) {
  document.documentElement.classList.toggle('eh-reduced-motion', Boolean(reduced));
  try {
    localStorage.setItem('electrohub_reduced_motion', reduced ? 'true' : 'false');
  } catch {}
  syncPreferencesUI();
}

export function clearLocalInspectionData() {
  const keys = ['electrohub_drafts', 'electrohub_defects'];
  const summary = document.getElementById('pref-storage-summary');
  summary?.setAttribute('role', 'status');
  if (keys.some((key) => readStoredRecords(key).status !== 'ok')) {
    syncPreferencesUI();
    return;
  }
  let clearFailed = false;
  try {
    keys.forEach((key) => localStorage.removeItem(key));
  } catch {
    clearFailed = true;
  }
  renderBell();
  syncPreferencesUI();
  if (clearFailed && summary) {
    summary.textContent = getContent().inspectionPilot?.storageClearError || '';
  }
}

export function syncThemeCards() {
  const current = document.documentElement.getAttribute('data-accent') || 'cyan';
  document.querySelectorAll('[data-theme-card]').forEach((card) => {
    card.setAttribute('aria-pressed', String(card.getAttribute('data-theme-card') === current));
  });
}

export function applyColorTheme(id) {
  const themeId = COLOR_THEME_IDS.includes(id) ? id : 'cyan';
  document.documentElement.setAttribute('data-accent', themeId);
  document.documentElement.setAttribute('data-eh-theme', themeId);
  try {
    localStorage.setItem('electrohub_accent_preset', themeId);
    localStorage.setItem('electrohub_color_theme', themeId);
  } catch {}
  syncThemeCards();
  window.dispatchEvent(new CustomEvent('eh-color-theme-change', { detail: { themeId } }));
}

export function initThemePreferences() {
  // Expose global hooks required by React islands (PersistentShellHeader, DesignTokensStudio)
  window.setThemeMode = setThemeMode;
  window.applyColorTheme = applyColorTheme;

  if (!initialized) {
    initialized = true;

    const themeGrid = document.getElementById('theme-grid');
    if (themeGrid) {
      themeGrid.addEventListener('click', (e) => {
        const card = e.target.closest('[data-theme-card]');
        if (card) applyColorTheme(card.getAttribute('data-theme-card'));
      });
    }

    document.getElementById('pref-theme-dark')?.addEventListener('click', () => setThemeMode('dark'));
    document.getElementById('pref-theme-light')?.addEventListener('click', () => setThemeMode('light'));
    document.getElementById('header-theme-toggle')?.addEventListener('click', () => {
      const isDark = document.documentElement.classList.contains('dark');
      setThemeMode(isDark ? 'light' : 'dark');
    });
    document.getElementById('pref-density-normal')?.addEventListener('click', () => setDensityMode('normal'));
    document.getElementById('pref-density-compact')?.addEventListener('click', () => setDensityMode('compact'));
    document.getElementById('pref-motion-full')?.addEventListener('click', () => setMotionMode(false));
    document.getElementById('pref-motion-reduced')?.addEventListener('click', () => setMotionMode(true));
    document.getElementById('pref-clear-local-btn')?.addEventListener('click', clearLocalInspectionData);
    initInspectionBackup(getContent().inspectionPilot, () => {
      renderBell();
      syncPreferencesUI();
      window.dispatchEvent(new CustomEvent('eh-field-storage-sync'));
    });

    window.addEventListener('eh-tokens-updated', syncMetaThemeColor);
    window.addEventListener('eh-theme-mode-change', syncThemeUI);
    window.addEventListener('eh-notifications-updated', syncPreferencesUI);
  }

  syncThemeUI();
  syncPreferencesUI();
  syncThemeCards();
}
