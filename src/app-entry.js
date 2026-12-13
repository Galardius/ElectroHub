import './styles/tailwind.css';
import './styles/internalShell.css';
import './styles/scheduleView.css';
import { initSmartSearch } from './search/smartSearch.js';
import { initScheduleController } from './schedule/scheduleController.js';

initSmartSearch();
initScheduleController();

let shellIslandLoaded = false;

window.__loadHomeIsland = () => {
  if (shellIslandLoaded) return;
  shellIslandLoaded = true;
  import('./home-entry.jsx');
};

// Always mount the persistent application shell (logo, title, subtitle, search)
// and route-aware HomeScreen host immediately on every route and viewport.
window.__loadHomeIsland();

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => {});
  });
}
