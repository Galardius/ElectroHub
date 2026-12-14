/**
 * ElectroHub 3.0 — Theme, Color Preset & Interface Preferences Controller
 * Single controller for Dark/Light mode, 6 Barzilai brand presets, compact density,
 * reduced motion, and local drafts/defects clearing.
 */

import { loadStore } from '../shared/utils/storage.js';
import { renderBell } from './notifications.js';

export const COLOR_THEME_IDS = ['core', 'plasma', 'nebula', 'orbit', 'quantum', 'fusion'];

let initialized = false;

export function syncMetaThemeColor() {
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (!metaTheme) return;
  const isDark = document.documentElement.classList.contains('dark');
  const computed = getComputedStyle(document.documentElement)
    .getPropertyValue('--eh-bg-primary')
    .trim();
  metaTheme.setAttribute('content', computed || (isDark ? '#080C14' : '#F2F5FA'));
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
    const drafts = loadStore('electrohub_drafts').length;
    const defects = loadStore('electrohub_defects').length;
    summary.textContent = `${drafts} טיוטות · ${defects} ליקויים פתוחים`;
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
  try {
    localStorage.removeItem('electrohub_drafts');
    localStorage.removeItem('electrohub_defects');
  } catch {}
  renderBell();
  syncPreferencesUI();
}

export function syncThemeCards() {
  const current = document.documentElement.getAttribute('data-eh-theme') || 'core';
  document.querySelectorAll('[data-theme-card]').forEach((card) => {
    card.setAttribute('aria-pressed', String(card.getAttribute('data-theme-card') === current));
  });
}

export function applyColorTheme(id) {
  const themeId = COLOR_THEME_IDS.includes(id) ? id : 'core';
  document.documentElement.setAttribute('data-eh-theme', themeId);
  try {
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
    document.getElementById('pref-density-normal')?.addEventListener('click', () => setDensityMode('normal'));
    document.getElementById('pref-density-compact')?.addEventListener('click', () => setDensityMode('compact'));
    document.getElementById('pref-motion-full')?.addEventListener('click', () => setMotionMode(false));
    document.getElementById('pref-motion-reduced')?.addEventListener('click', () => setMotionMode(true));
    document.getElementById('pref-clear-local-btn')?.addEventListener('click', clearLocalInspectionData);

    window.addEventListener('eh-tokens-updated', syncMetaThemeColor);
    window.addEventListener('eh-notifications-updated', syncPreferencesUI);
  }

  syncThemeUI();
  syncPreferencesUI();
  syncThemeCards();
}
