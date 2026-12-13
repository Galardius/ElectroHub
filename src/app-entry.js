import './styles/tailwind.css';
import './styles/internalShell.css';
import './styles/scheduleView.css';
import { initSmartSearch } from './search/smartSearch.js';
import { initScheduleController } from './schedule/scheduleController.js';

initSmartSearch();
initScheduleController();

let homeIslandLoaded = false;

window.__loadHomeIsland = () => {
  if (homeIslandLoaded) return;
  homeIslandLoaded = true;
  import('./home-entry.jsx');
};

const mobileMql = window.matchMedia('(max-width: 767px)');

function syncResponsiveHome() {
  if (typeof window.navigateTo === 'function') {
    const hashPath = window.location.hash.replace('#', '') || 'home';
    window.navigateTo(hashPath, false, true);
  }
}

mobileMql.addEventListener('change', syncResponsiveHome);

if ((window.location.hash.replace('#', '') || 'home') === 'home' || !mobileMql.matches) {
  window.__loadHomeIsland();
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => {});
  });
}
