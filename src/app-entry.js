import './styles/tailwind.css';
import { initSmartSearch } from './search/smartSearch.js';

initSmartSearch();

let homeIslandLoaded = false;

window.__loadHomeIsland = () => {
  if (homeIslandLoaded) return;
  homeIslandLoaded = true;
  import('./home-entry.jsx');
};

const mobileMql = window.matchMedia('(max-width: 767px)');

function syncAutoAdaptedMode() {
  let hasManualOverride = false;
  try {
    hasManualOverride = Boolean(sessionStorage.getItem('electrohub_view_mode'));
  } catch {}
  if (hasManualOverride) return;

  const isAdapted = mobileMql.matches;
  document.documentElement.classList.toggle('eh-adapted-mode', isAdapted);
  window.dispatchEvent(
    new CustomEvent('eh-view-mode-change', {
      detail: { mode: isAdapted ? 'adapted' : 'desktop', isAdapted },
    })
  );
  if (typeof window.navigateTo === 'function') {
    const hashPath = window.location.hash.replace('#', '') || 'home';
    window.navigateTo(hashPath, false, true);
  }
}

mobileMql.addEventListener('change', syncAutoAdaptedMode);

if ((window.location.hash.replace('#', '') || 'home') === 'home' || !document.documentElement.classList.contains('eh-adapted-mode')) {
  window.__loadHomeIsland();
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => {});
  });
}
