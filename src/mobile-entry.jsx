import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import MobileFieldApp from './mobile/MobileFieldApp.jsx';

let root = null;

export function mountMobileFieldApp(onSwitchToDesktop) {
  const mountNode = document.getElementById('mobile-field-root');
  if (!mountNode) return;
  if (!root) {
    root = createRoot(mountNode);
  }
  root.render(
    <StrictMode>
      <MobileFieldApp onSwitchToDesktop={onSwitchToDesktop} />
    </StrictMode>
  );
}

export function unmountMobileFieldApp() {
  if (root) {
    root.unmount();
    root = null;
  }
}
