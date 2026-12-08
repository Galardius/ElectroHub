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

function shouldUseMobileMode() {
  try {
    return mobileMql.matches && sessionStorage.getItem('electrohub_force_desktop') !== '1';
  } catch {
    return mobileMql.matches;
  }
}

async function syncViewportMode() {
  const isMobile = shouldUseMobileMode();
  const returnBtn = document.getElementById('return-mobile-mode-btn');

  if (isMobile) {
    document.documentElement.classList.add('eh-mobile-mode');
    if (returnBtn) returnBtn.classList.add('hidden');
    const mod = await import('./mobile-entry.jsx');
    mod.mountMobileFieldApp(() => {
      try {
        sessionStorage.setItem('electrohub_force_desktop', '1');
      } catch {}
      syncViewportMode();
    });
  } else {
    document.documentElement.classList.remove('eh-mobile-mode');
    if (returnBtn) {
      returnBtn.classList.toggle('hidden', !mobileMql.matches);
    }
    try {
      const mod = await import('./mobile-entry.jsx');
      mod.unmountMobileFieldApp();
    } catch {}
    if ((window.location.hash.replace('#', '') || 'home') === 'home') {
      window.__loadHomeIsland();
    }
  }
}

window.__returnToMobileMode = () => {
  try {
    sessionStorage.removeItem('electrohub_force_desktop');
  } catch {}
  syncViewportMode();
};

mobileMql.addEventListener('change', syncViewportMode);
syncViewportMode();

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => {});
  });
}
