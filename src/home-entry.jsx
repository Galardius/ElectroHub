import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './animations/pageMotion.js';
import HomeScreen from './components/HomeScreen.jsx';

const mountNode = document.getElementById('home-react-root');
if (mountNode) {
  createRoot(mountNode).render(
    <StrictMode>
      <HomeScreen />
    </StrictMode>
  );
}
