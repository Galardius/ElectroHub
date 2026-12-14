/**
 * ElectroHub 3.0 — Main Application Bootstrapper
 * Loads modular stylesheets in strict cascade order, applies committed design
 * token overrides, initializes core services + feature views, and mounts the
 * persistent React shell & HomeScreen islands.
 */

// 1. Stylesheets in strict CSS cascade order
import './styles/tailwind.css';
import './styles/tokens.css';
import './styles/themes.css';
import './styles/base.css';
import './styles/navigation.css';
import './styles/internalShell.css';
import './styles/scheduleView.css';
import './styles/print.css';

// 2. Design token override re-sync (keeps #eh-design-tokens-override last in <head>)
import { applyCommittedTokensOnBoot } from './features/settings/tokens/designTokens.js';

// 3. Core shell modules
import { getContent, initContentStore } from './core/contentStore.js';
import { initNotifications } from './core/notifications.js';
import { initFloatingNav } from './core/navigation.js';
import { initDrawer } from './core/drawer.js';
import { initThemePreferences } from './core/themePreferences.js';
import { initRouter, navigateTo } from './core/router.js';
import { initHebrewFileUploads } from './shared/utils/hebrewFileUpload.js';

// 4. Feature views & controllers
import { initSmartSearch } from './features/search/smartSearch.js';
import { initScheduleController } from './features/schedule/scheduleController.js';
import {
  initEquipmentView,
  focusEquipmentInventorySearch,
  focusEquipmentTarget,
  resetEquipmentSearchFilter,
} from './features/equipment/equipmentView.js';
import {
  initFaultsView,
  focusFaultTarget,
  resetFaultSearchFilter,
} from './features/faults/faultsView.js';
import {
  initContactsView,
  handleContactsWindowScroll,
  focusContactTarget,
  resetContactsFilter,
} from './features/contacts/contactsView.js';
import {
  initDocumentsView,
  focusDocumentTarget,
  resetDocumentsSearchFilter,
} from './features/documents/documentsView.js';
import { clearHighlightTargets } from './shared/utils/formatters.js';
import { initInspectionsView } from './features/inspections/inspectionsView.js';
import { initExternalMaintenance } from './features/inspections/externalMaintenance.js';

// Ensure saved Design Tokens Studio overrides sit after bundled stylesheets
applyCommittedTokensOnBoot();

// Bootstrap single source of truth from window.ELECTROHUB_CONTENT
initContentStore();

// Initialize core navigation, notifications, preferences, and feature views
initNotifications({ onNavigate: navigateTo });
initFloatingNav({ onNavigate: navigateTo });
initDrawer({
  onNavigate: navigateTo,
  onEquipmentSearch: focusEquipmentInventorySearch,
});
initScheduleController();
initEquipmentView({ onNavigate: navigateTo });
initFaultsView();
initContactsView();
initDocumentsView();
initInspectionsView();
initExternalMaintenance(getContent().externalMaintenance);
initThemePreferences();
initHebrewFileUploads();
initSmartSearch();

// Activate hash router and render initial route before React shell mounts
initRouter({
  onRouteAfterSwap: (path, navTarget) => {
    handleContactsWindowScroll();
    if (!navTarget) {
      clearHighlightTargets();
      if (path === 'faults') resetFaultSearchFilter();
      else if (path === 'equipment') resetEquipmentSearchFilter();
      else if (path === 'contacts') resetContactsFilter();
      else if (path === 'documents') resetDocumentsSearchFilter();
      return;
    }
    if (navTarget.type === 'faults' && path === 'faults') {
      focusFaultTarget(navTarget);
    } else if (navTarget.type === 'equipment' && path === 'equipment') {
      focusEquipmentTarget(navTarget);
    } else if (navTarget.type === 'contacts' && path === 'contacts') {
      focusContactTarget(navTarget);
    } else if (navTarget.type === 'documents' && path === 'documents') {
      focusDocumentTarget(navTarget);
    }
  },
});

let shellIslandLoaded = false;

window.__loadHomeIsland = () => {
  if (shellIslandLoaded) return;
  shellIslandLoaded = true;
  import('./home-entry.jsx');
};

// Always mount the persistent application shell (logo, title, subtitle, search),
// route-aware HomeScreen host, and Settings DesignTokensStudio immediately.
window.__loadHomeIsland();

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => {});
  });
}
