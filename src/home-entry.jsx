import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './animations/pageMotion.js';
import PersistentShellHeader from './shared/components/PersistentShellHeader.jsx';
import HomeScreen from './features/home/HomeScreen.jsx';
import ContactsView from './features/contacts/ContactsView.jsx';
import DesignTokensStudio from './features/settings/tokens/DesignTokensStudio.jsx';

function isHomePath(path) {
  const clean = String(path || '').replace(/^#/, '').trim();
  return !clean || clean === 'home';
}

function HomeCockpitHost() {
  const [isHomeActive, setIsHomeActive] = useState(() => {
    if (typeof window === 'undefined') return true;
    const activeRoute = document.documentElement.classList.contains('eh-home-route')
      ? 'home'
      : window.location.hash;
    return isHomePath(activeRoute);
  });

  useEffect(() => {
    const onRouteChange = (e) => {
      setIsHomeActive(isHomePath(e?.detail?.path));
    };
    const onHashChange = () => {
      setIsHomeActive(isHomePath(window.location.hash));
    };
    window.addEventListener('eh-route-change', onRouteChange);
    window.addEventListener('hashchange', onHashChange);
    return () => {
      window.removeEventListener('eh-route-change', onRouteChange);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, []);

  return isHomeActive ? <HomeScreen /> : null;
}

const headerMountNode = document.getElementById('persistent-shell-header-root');
if (headerMountNode) {
  createRoot(headerMountNode).render(
    <StrictMode>
      <PersistentShellHeader />
    </StrictMode>
  );
}

const homeMountNode = document.getElementById('home-react-root');
if (homeMountNode) {
  createRoot(homeMountNode).render(
    <StrictMode>
      <HomeCockpitHost />
    </StrictMode>
  );
}

const tokensStudioMountNode = document.getElementById('design-tokens-studio-root');
if (tokensStudioMountNode) {
  createRoot(tokensStudioMountNode).render(
    <StrictMode>
      <DesignTokensStudio />
    </StrictMode>
  );
}

const contactsMountNode = document.getElementById('contacts-react-root');
if (contactsMountNode) {
  createRoot(contactsMountNode).render(
    <StrictMode>
      <ContactsView />
    </StrictMode>
  );
}
