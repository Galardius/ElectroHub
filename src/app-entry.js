import './styles/tailwind.css';
import { initSmartSearch } from './search/smartSearch.js';

initSmartSearch();

let homeIslandLoaded = false;

window.__loadHomeIsland = () => {
  if (homeIslandLoaded) return;
  homeIslandLoaded = true;
  import('./home-entry.jsx');
};

if ((window.location.hash.replace('#', '') || 'home') === 'home') {
  window.__loadHomeIsland();
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => {});
  });
}
