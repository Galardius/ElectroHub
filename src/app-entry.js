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
