import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  CardBlueprintBg,
  CategoryIcon,
  CentralHudRings,
  HudCategorySchematic,
  HudEnergyCore,
} from '../../shared/components/HudVisuals.jsx';
import './HomeScreen.css';
import { STANDARD_NAV_LABELS } from '../search/smartSearch.js';
import {
  buildNormalizedSchedule,
  getJerusalemDateParts,
  getVisibleGroups,
} from '../schedule/scheduleModel.js';
import { readStoredRecords } from '../../shared/utils/storage.js';

/** Reactor card order: aligned with top navbar (RTL 01-03 right col, 04-06 left col). */
const POD_ORDER = ['schedule', 'inspections', 'equipment', 'faults', 'contacts', 'documents'];

const POD_CODES = {
  schedule: '01 · SCHEDULE',
  inspections: '02 · INSPECT',
  equipment: '03 · SYSTEMS',
  faults: '04 · FAULTS',
  contacts: '05 · CONTACTS',
  documents: '06 · DOCS',
};

/** Permanent professional descriptions displayed exclusively on homepage navigation cards. */
const POD_DESCRIPTIONS = {
  schedule: 'תכנון שנתי ופריסת טיפולי התחזוקה המונעת',
  equipment: 'מיפוי מערכות, מפרטים טכניים ומיקומי ציוד',
  inspections: 'ביצוע בדיקות תקופתיות, תיעוד וחתימה דיגיטלית',
  faults: 'איתור תקלות, אבחון ודרכי טיפול',
  contacts: 'נותני שירות, טכנאים וגורמי תמיכה מקצועיים',
  documents: 'נהלים, הוראות יצרן וספרות טכנית',
};

/** Primary field actions prioritized on mobile (<768px) in RTL 2x2 order. */
const MOBILE_PRIMARY_ACTIONS = [
  { id: 'schedule', label: 'לוח טיפולים', icon: 'schedule', targetTab: 'schedule' },
  { id: 'inspections', label: 'ביקורות', icon: 'inspections', targetTab: 'inspections' },
  { id: 'qr-scan', label: 'סריקת ציוד', icon: 'qr-scan', futureFeature: 'qr-equipment-scan' },
  { id: 'contacts', label: 'אנשי קשר', icon: 'contacts', targetTab: 'contacts' },
];

const EMPTY_CONTENT = {
  header: {},
  landing: { telemetry: [] },
  focusSlides: [],
  navTree: [],
  itemsByPath: {},
  equipmentView: { inventory: [] },
  scheduleView: { quarters: {} },
};

/** Fallback symmetrical connector paths in 1200x480 viewBox. */
const FALLBACK_ARMS = [
  { id: 'schedule', d: 'M 730 185 C 790 185, 810 80, 875 80', sx: 730, sy: 185, ex: 875, ey: 80, tone: 'a' },
  { id: 'equipment', d: 'M 745 240 C 795 240, 825 240, 875 240', sx: 745, sy: 240, ex: 875, ey: 240, tone: 'b' },
  { id: 'inspections', d: 'M 730 295 C 790 295, 810 400, 875 400', sx: 730, sy: 295, ex: 875, ey: 400, tone: 'a' },
  { id: 'faults', d: 'M 470 185 C 410 185, 390 80, 325 80', sx: 470, sy: 185, ex: 325, ey: 80, tone: 'b' },
  { id: 'contacts', d: 'M 455 240 C 405 240, 375 240, 325 240', sx: 455, sy: 240, ex: 325, ey: 240, tone: 'a' },
  { id: 'documents', d: 'M 470 295 C 410 295, 390 400, 325 400', sx: 470, sy: 295, ex: 325, ey: 400, tone: 'b' },
];

function selectTab(tabId) {
  if (!tabId || typeof window === 'undefined') return;
  if (typeof window.selectReactorTab === 'function') {
    window.selectReactorTab(tabId);
  } else if (typeof window.navigateTo === 'function') {
    window.navigateTo(tabId);
  } else {
    window.location.hash = tabId;
  }
}

function isReducedMotionPreferred() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    document.documentElement.classList.contains('eh-reduced-motion')
  );
}

function shouldRunStartupSequence() {
  if (typeof window === 'undefined') return false;
  if (isReducedMotionPreferred()) return false;
  try {
    return window.sessionStorage.getItem('eh_v3_startup_done') !== '1';
  } catch {
    return false;
  }
}

export default function HomeScreen() {
  const [activeTab, setActiveTab] = useState(() =>
    typeof window !== 'undefined' && window.__reactorActiveTab ? window.__reactorActiveTab : 'schedule'
  );
  const [hoveredCardId, setHoveredCardId] = useState(null);
  const [previewCategoryId, setPreviewCategoryId] = useState(null);
  const [isBooting, setIsBooting] = useState(shouldRunStartupSequence);
  const [isPaused, setIsPaused] = useState(false);
  const [armGeometry, setArmGeometry] = useState({
    width: 1200,
    height: 480,
    arms: FALLBACK_ARMS,
  });
  const [mobileBridge, setMobileBridge] = useState(null);
  const [storageTick, setStorageTick] = useState(0);

  const rootRef = useRef(null);
  const cockpitRef = useRef(null);
  const dialRef = useRef(null);
  const podRefs = useRef(new Map());
  const isInViewRef = useRef(true);
  const lastTouchInteractionRef = useRef(false);

  const content =
    typeof window !== 'undefined' && window.ELECTROHUB_CONTENT ? window.ELECTROHUB_CONTENT : EMPTY_CONTENT;

  // Keep last hovered category mounted during fade-out for a silky bidirectional cross-fade.
  useEffect(() => {
    if (hoveredCardId) setPreviewCategoryId(hoveredCardId);
  }, [hoveredCardId]);

  // Run the subtle once-per-session startup choreography (<1.5s, non-blocking).
  useEffect(() => {
    if (!isBooting) return undefined;
    try {
      window.sessionStorage.setItem('eh_v3_startup_done', '1');
    } catch {
      // Ignore private browsing storage errors.
    }
    const timer = window.setTimeout(() => setIsBooting(false), 1450);
    return () => window.clearTimeout(timer);
  }, [isBooting]);

  // Pause continuous ambient SVG/CSS animations when off-screen or browser tab is hidden.
  useEffect(() => {
    const updatePauseState = () => {
      const hidden = document.visibilityState === 'hidden';
      setIsPaused(hidden || !isInViewRef.current);
      if (hidden) setHoveredCardId(null);
    };

    document.addEventListener('visibilitychange', updatePauseState);

    let observer = null;
    const target = cockpitRef.current;
    if (typeof IntersectionObserver !== 'undefined' && target) {
      observer = new IntersectionObserver(
        (entries) => {
          isInViewRef.current = entries.some((entry) => entry.isIntersecting);
          updatePauseState();
        },
        { threshold: 0.05 }
      );
      observer.observe(target);
    }

    return () => {
      document.removeEventListener('visibilitychange', updatePauseState);
      if (observer) observer.disconnect();
    };
  }, []);

  // Keep the highlighted pod synced and clear any transient touch preview when navigating.
  useEffect(() => {
    const onTabChange = (e) => {
      if (e?.detail?.tab) setActiveTab(e.detail.tab);
      if (lastTouchInteractionRef.current) {
        setHoveredCardId(null);
        lastTouchInteractionRef.current = false;
      }
    };
    const onHashReset = () => {
      if (lastTouchInteractionRef.current) {
        setHoveredCardId(null);
        lastTouchInteractionRef.current = false;
      }
    };
    window.addEventListener('eh-reactor-tab-change', onTabChange);
    window.addEventListener('hashchange', onHashReset);
    if (window.__reactorActiveTab) setActiveTab(window.__reactorActiveTab);
    return () => {
      window.removeEventListener('eh-reactor-tab-change', onTabChange);
      window.removeEventListener('hashchange', onHashReset);
    };
  }, []);

  useEffect(() => {
    const bump = () => setStorageTick((t) => t + 1);
    window.addEventListener('eh-field-storage-sync', bump);
    window.addEventListener('eh-notifications-updated', bump);
    return () => {
      window.removeEventListener('eh-field-storage-sync', bump);
      window.removeEventListener('eh-notifications-updated', bump);
    };
  }, []);

  const pods = useMemo(() => {
    const byId = new Map((content.navTree || []).map((n) => [n.id, n]));
    return POD_ORDER.map((id) => byId.get(id)).filter(Boolean);
  }, [content.navTree]);

  const derivedStats = useMemo(() => {
    const inventory = content.equipmentView?.inventory || [];
    const totalUnits = inventory.reduce((sum, r) => sum + (Number(r.qty) || 0), 0);
    const faultsCount = (content.itemsByPath?.faults || []).length;
    const contactsCount = (content.itemsByPath?.contacts || []).length;
    const docsCount = (content.itemsByPath?.documents || []).length;

    let monthScheduledCount = 0;
    try {
      const { monthIndex } = getJerusalemDateParts();
      const model = buildNormalizedSchedule(content);
      monthScheduledCount = getVisibleGroups(model, {
        monthIndices: [monthIndex],
        scheduledOnly: true,
      }).length;
    } catch {
      monthScheduledCount = 0;
    }

    const signedRes = readStoredRecords('electrohub_inspections');
    const draftsRes = readStoredRecords('electrohub_drafts');
    const signedCount = signedRes.status === 'ok' ? signedRes.records.length : 0;
    const draftsCount = draftsRes.status === 'ok' ? draftsRes.records.length : 0;

    return {
      schedule: `${monthScheduledCount} טיפולים החודש`,
      inspections: draftsCount > 0 ? `${signedCount} שמורות · ${draftsCount} טיוטות` : `${signedCount} ביקורות שמורות`,
      equipment: `${totalUnits} יח׳ ב־${inventory.length} קבוצות`,
      faults: `${faultsCount} תקלות מתועדות`,
      contacts: `${contactsCount} ספקים`,
      documents: `${docsCount} מסמכים`,
    };
  }, [content, storageTick]);

  // Measure live DOM geometry of the central HUD dial and cards for desktop conduits (>=1024px)
  // and symmetrical mobile/tablet energy branches (<1024px).
  const measureArms = useCallback(() => {
    if (typeof window === 'undefined') return;

    const cockpitEl = cockpitRef.current;
    const dialEl = dialRef.current;
    if (!cockpitEl || !dialEl) return;

    const cockpitRect = cockpitEl.getBoundingClientRect();
    if (cockpitRect.width < 120 || cockpitRect.height < 120) return;

    const dialRect = dialEl.getBoundingClientRect();
    const cx = dialRect.left - cockpitRect.left + dialRect.width / 2;
    const cy = dialRect.top - cockpitRect.top + dialRect.height / 2;
    const ringRadius = dialRect.width * (149 / 320);

    if (!window.matchMedia('(min-width: 1024px)').matches) {
      const rightCardEl = podRefs.current.get('schedule');
      const leftCardEl = podRefs.current.get('faults');
      if (!rightCardEl) return;

      const rightRect = rightCardEl.getBoundingClientRect();
      const leftRect = leftCardEl ? leftCardEl.getBoundingClientRect() : null;
      const sx = Number(cx.toFixed(1));
      const sy = Number((cy + ringRadius).toFixed(1));
      const rx = Number((rightRect.left - cockpitRect.left + rightRect.width / 2).toFixed(1));
      const ry = Number((rightRect.top - cockpitRect.top).toFixed(1));

      const isSingleCol = !leftRect || Math.abs(leftRect.top - rightRect.top) > 24;
      const width = Math.round(cockpitRect.width);
      const height = Math.round(cockpitRect.height);

      let nextBridge = null;
      if (isSingleCol) {
        nextBridge = {
          width,
          height,
          sx,
          sy,
          branches: [
            {
              id: 'center',
              d: `M ${sx} ${sy} L ${rx} ${ry}`,
              ex: rx,
              ey: ry,
              tone: 'a',
            },
          ],
        };
      } else {
        const lx = Number((leftRect.left - cockpitRect.left + leftRect.width / 2).toFixed(1));
        const ly = Number((leftRect.top - cockpitRect.top).toFixed(1));
        const targetY = Math.min(ry, ly);
        const spanY = Math.max(14, targetY - sy);
        const midY = Number((sy + spanY * 0.5).toFixed(1));
        const rRadius = Math.min(10, Math.abs(rx - sx) * 0.25, spanY * 0.42);
        const lRadius = Math.min(10, Math.abs(sx - lx) * 0.25, spanY * 0.42);
        const rad = Number(Math.max(4, Math.min(rRadius, lRadius)).toFixed(1));
        const rDir = rx >= sx ? 1 : -1;
        const lDir = lx >= sx ? 1 : -1;

        const rightPath = `M ${sx} ${sy} V ${(midY - rad).toFixed(1)} Q ${sx} ${midY}, ${(sx + rDir * rad).toFixed(1)} ${midY} H ${(rx - rDir * rad).toFixed(1)} Q ${rx} ${midY}, ${rx} ${(midY + rad).toFixed(1)} V ${ry}`;
        const leftPath = `M ${sx} ${sy} V ${(midY - rad).toFixed(1)} Q ${sx} ${midY}, ${(sx + lDir * rad).toFixed(1)} ${midY} H ${(lx - lDir * rad).toFixed(1)} Q ${lx} ${midY}, ${lx} ${(midY + rad).toFixed(1)} V ${ly}`;

        nextBridge = {
          width,
          height,
          sx,
          sy,
          branches: [
            { id: 'right', d: rightPath, ex: rx, ey: ry, tone: 'a' },
            { id: 'left', d: leftPath, ex: lx, ey: ly, tone: 'b' },
          ],
        };
      }

      setMobileBridge((prev) => {
        if (
          prev &&
          prev.width === nextBridge.width &&
          prev.height === nextBridge.height &&
          prev.sx === nextBridge.sx &&
          prev.sy === nextBridge.sy &&
          prev.branches.length === nextBridge.branches.length &&
          prev.branches.every((b, idx) => b.d === nextBridge.branches[idx].d)
        ) {
          return prev;
        }
        return nextBridge;
      });
      return;
    }

    const computed = [];
    pods.forEach((node, orderIdx) => {
      const podEl = podRefs.current.get(node.id);
      if (!podEl) return;

      const podRect = podEl.getBoundingClientRect();
      const podCenterX = podRect.left - cockpitRect.left + podRect.width / 2;
      const isRightOfDial = podCenterX > cx;
      const rowIdx = orderIdx % 3;
      const angleDeg = rowIdx === 0 ? -22 : rowIdx === 2 ? 22 : 0;
      const angleRad = (angleDeg * Math.PI) / 180;
      const dirSign = isRightOfDial ? 1 : -1;

      const sx = cx + dirSign * ringRadius * Math.cos(angleRad);
      const sy = cy + ringRadius * Math.sin(angleRad);
      const ex = isRightOfDial
        ? podRect.left - cockpitRect.left
        : podRect.right - cockpitRect.left;
      const ey = podRect.top - cockpitRect.top + podRect.height / 2;

      const dx = ex - sx;
      const c1x = sx + dx * 0.44;
      const c2x = sx + dx * 0.56;

      // Path is drawn from HUD docking node (sx, sy) -> card edge node (ex, ey).
      computed.push({
        id: node.id,
        orderIdx,
        d: `M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${c1x.toFixed(1)} ${sy.toFixed(1)}, ${c2x.toFixed(1)} ${ey.toFixed(1)}, ${ex.toFixed(1)} ${ey.toFixed(1)}`,
        sx: Number(sx.toFixed(1)),
        sy: Number(sy.toFixed(1)),
        ex: Number(ex.toFixed(1)),
        ey: Number(ey.toFixed(1)),
        tone: orderIdx % 2 === 0 ? 'a' : 'b',
      });
    });

    if (!computed.length) return;

    const nextWidth = Math.round(cockpitRect.width);
    const nextHeight = Math.round(cockpitRect.height);

    setArmGeometry((prev) => {
      if (
        prev.width === nextWidth &&
        prev.height === nextHeight &&
        prev.arms.length === computed.length &&
        prev.arms.every((arm, idx) => arm.d === computed[idx].d)
      ) {
        return prev;
      }
      return { width: nextWidth, height: nextHeight, arms: computed };
    });
  }, [pods]);

  useLayoutEffect(() => {
    let rafId = window.requestAnimationFrame(measureArms);
    const scheduleMeasure = () => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(measureArms);
    };

    const cockpitEl = cockpitRef.current;
    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined' && cockpitEl) {
      resizeObserver = new ResizeObserver(scheduleMeasure);
      resizeObserver.observe(cockpitEl);
      const gridEl = cockpitEl.querySelector('.rx-grid');
      if (gridEl) resizeObserver.observe(gridEl);
    }

    window.addEventListener('resize', scheduleMeasure);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(scheduleMeasure).catch(() => {});
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener('resize', scheduleMeasure);
    };
  }, [measureArms]);

  // Update card spotlight coordinates via CSS variables (zero React re-renders).
  const handleCardPointerMove = useCallback((e) => {
    if (e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    e.currentTarget.style.setProperty('--mx', `${x.toFixed(1)}px`);
    e.currentTarget.style.setProperty('--my', `${y.toFixed(1)}px`);
  }, []);

  const handleCardPointerEnter = useCallback((cardId, e) => {
    if (e.pointerType === 'touch') return;
    lastTouchInteractionRef.current = false;
    setHoveredCardId(cardId);
  }, []);

  const handleCardPointerLeave = useCallback((cardId, e) => {
    if (e.pointerType === 'touch') return;
    setHoveredCardId((prev) => (prev === cardId ? null : prev));
  }, []);

  const handleCardPointerDown = useCallback((cardId, e) => {
    if (e.pointerType !== 'touch') return;
    lastTouchInteractionRef.current = true;
    setHoveredCardId(cardId);
  }, []);

  const handleCardPointerCancel = useCallback((cardId, e) => {
    if (e.pointerType !== 'touch') return;
    lastTouchInteractionRef.current = false;
    setHoveredCardId((prev) => (prev === cardId ? null : prev));
  }, []);

  const renderPod = (node, orderIdx) => {
    const tone = orderIdx % 2 === 0 ? 'a' : 'b';
    const isSelected = activeTab === node.id;
    const isHovered = hoveredCardId === node.id;
    const isDimmed = Boolean(hoveredCardId && !isHovered);
    const techCode = POD_CODES[node.id] || `${String(orderIdx + 1).padStart(2, '0')} · ${node.id.toUpperCase()}`;
    const displayLabel = STANDARD_NAV_LABELS[node.id] || node.label;

    return (
      <button
        key={node.id}
        ref={(el) => {
          if (el) podRefs.current.set(node.id, el);
          else podRefs.current.delete(node.id);
        }}
        type="button"
        data-tab={node.id}
        style={{ '--boot-idx': orderIdx }}
        className={`rx-pod rx-tone-${tone}${isSelected ? ' is-active' : ''}${isHovered ? ' is-hovered' : ''}${isDimmed ? ' is-dimmed' : ''}`}
        onPointerEnter={(e) => handleCardPointerEnter(node.id, e)}
        onPointerLeave={(e) => handleCardPointerLeave(node.id, e)}
        onPointerDown={(e) => handleCardPointerDown(node.id, e)}
        onPointerCancel={(e) => handleCardPointerCancel(node.id, e)}
        onPointerMove={handleCardPointerMove}
        onFocus={() => {
          if (!lastTouchInteractionRef.current) setHoveredCardId(node.id);
        }}
        onBlur={() => setHoveredCardId((prev) => (prev === node.id ? null : prev))}
        onClick={() => {
          setActiveTab(node.id);
          selectTab(node.id);
          if (lastTouchInteractionRef.current) {
            setHoveredCardId(null);
            lastTouchInteractionRef.current = false;
          }
        }}
      >
        {/* Subtle 4-7% engineering blueprint backdrop */}
        <span className="rx-card-bp-wrap" aria-hidden="true">
          <CardBlueprintBg categoryId={node.id} />
        </span>

        {/* Soft cursor-following spotlight layer */}
        <span className="rx-card-spotlight" aria-hidden="true" />

        {/* Minimal precision corner fiducials */}
        <span className="rx-card-corner rx-card-corner-tr" aria-hidden="true" />
        <span className="rx-card-corner rx-card-corner-bl" aria-hidden="true" />

        <span className="rx-pod-top">
          <span className="rx-pod-code" dir="ltr">
            {techCode}
          </span>
          <span className="rx-pod-icon-wrap" aria-hidden="true">
            <CategoryIcon categoryId={node.id} />
          </span>
        </span>

        <span className="rx-pod-body">
          <span className="rx-pod-title">{displayLabel}</span>
          {(POD_DESCRIPTIONS[node.id] || node.subtitle) && (
            <span className="rx-pod-sub">{POD_DESCRIPTIONS[node.id] || node.subtitle}</span>
          )}
          {derivedStats[node.id] && (
            <span className="rx-pod-stat">{derivedStats[node.id]}</span>
          )}
        </span>
      </button>
    );
  };

  const rightPods = pods.slice(0, 3);
  const leftPods = pods.slice(3, 6);

  return (
    <div
      ref={rootRef}
      className={`rx-root rx-home-cockpit-root${isBooting ? ' is-booting' : ''}${isPaused ? ' rx-anims-paused' : ''}`}
    >
      {/* CENTRAL INTERACTIVE HUD + ENERGY CONNECTIONS + SIX NAVIGATION CARDS */}
      <div ref={cockpitRef} className="rx-cockpit" role="region" aria-label="לוח בקרה ראשי">
        {/* Desktop Symmetrical Energy Conduits (>=1024px) */}
        <svg
          className="rx-arms"
          viewBox={`0 0 ${armGeometry.width} ${armGeometry.height}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {armGeometry.arms.map((arm, idx) => {
            const isLit = hoveredCardId === arm.id;
            const isDimmed = Boolean(hoveredCardId && !isLit);
            const isActiveSelected = activeTab === arm.id && !hoveredCardId;
            return (
              <g
                key={arm.id || idx}
                style={{ '--arm-idx': idx }}
                className={`rx-arm-group${isLit ? ' is-lit' : ''}${isDimmed ? ' is-dimmed' : ''}${isActiveSelected ? ' is-selected' : ''}`}
              >
                {/* Thin base trace */}
                <path d={arm.d} className="rx-arm-base" />

                {/* Illuminated active highlight path */}
                <path d={arm.d} className={`rx-arm-glow rx-stroke-${arm.tone}`} />

                {/* Traveling energy pulse (card -> HUD when hovered, gentle ambient idle otherwise) */}
                <path
                  d={arm.d}
                  pathLength={160}
                  className={`rx-arm-pulse rx-stroke-${arm.tone}${isLit ? ' is-inbound' : idx % 2 === 1 ? ' is-idle-alt' : ' is-idle'}`}
                />

                {/* Docking endpoint nodes (HUD rim & card edge) */}
                <circle cx={arm.sx} cy={arm.sy} r={isLit ? 3.8 : 2.6} className={`rx-arm-node rx-node-${arm.tone}`} />
                <circle cx={arm.ex} cy={arm.ey} r={isLit ? 3.8 : 2.6} className={`rx-arm-node rx-node-${arm.tone}`} />
              </g>
            );
          })}
        </svg>

        {/* Mobile & Tablet Live-Anchored Energy Connection Bridge (<1024px) */}
        {mobileBridge && (
          <svg
            className="rx-mobile-bridge-overlay"
            viewBox={`0 0 ${mobileBridge.width} ${mobileBridge.height}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {mobileBridge.branches.map((branch) => (
              <g key={branch.id}>
                <path d={branch.d} className="rx-bridge-base" />
                <path
                  d={branch.d}
                  pathLength={100}
                  className={`rx-bridge-pulse rx-stroke-${branch.tone}`}
                />
                <circle
                  cx={branch.ex}
                  cy={branch.ey}
                  r="2.6"
                  className={`rx-arm-node rx-node-${branch.tone}`}
                />
              </g>
            ))}
            <circle
              cx={mobileBridge.sx}
              cy={mobileBridge.sy}
              r="2.8"
              className="rx-arm-node rx-node-a"
            />
          </svg>
        )}

        <div className="rx-grid">
          {/* Right Column (RTL Start): Cards 01, 02, 03 */}
          <div className="rx-col rx-col-right">{rightPods.map((n, i) => renderPod(n, i))}</div>

          {/* Center Stage: Precision Interactive Mechanical HUD (Text-Free) */}
          <div className="rx-center">
            <div
              ref={dialRef}
              className={`rx-dial${hoveredCardId ? ' is-previewing' : ''}`}
              aria-hidden="true"
            >
              <CentralHudRings activeCategory={hoveredCardId} />

              {/* Idle State: Luminous Minimal Energy Core */}
              <div className={`rx-dial-layer rx-dial-idle${hoveredCardId ? ' is-hidden' : ''}`}>
                <div className="rx-dial-core-wrap">
                  <HudEnergyCore />
                </div>
              </div>

              {/* Interactive State: Centered Animated Category Illustration Only */}
              <div className={`rx-dial-layer rx-dial-preview${hoveredCardId ? ' is-visible' : ''}`}>
                {previewCategoryId && (
                  <div className="rx-dial-schematic-wrap">
                    <HudCategorySchematic categoryId={previewCategoryId} />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Left Column (RTL End): Cards 04, 05, 06 */}
          <div className="rx-col rx-col-left">{leftPods.map((n, i) => renderPod(n, i + 3))}</div>
        </div>
      </div>

      {/* MOBILE FIELD COMMAND GRID (<768px ONLY, SHARED SHELL & TOKENS) */}
      <nav className="rx-mobile-field" aria-label="פעולות שטח ראשיות">
        {MOBILE_PRIMARY_ACTIONS.map((action) => {
          const isFuture = Boolean(action.futureFeature);
          return (
            <button
              key={action.id}
              type="button"
              className="rx-mobile-card"
              data-future-feature={action.futureFeature || undefined}
              aria-label={isFuture ? `${action.label} — זמין בהמשך` : action.label}
              onClick={() => {
                if (isFuture || !action.targetTab) return;
                if (typeof window !== 'undefined') window.__reactorActiveTab = action.targetTab;
                setActiveTab(action.targetTab);
                selectTab(action.targetTab);
              }}
            >
              <span className="rx-mobile-card-icon">
                <CategoryIcon categoryId={action.icon} />
              </span>
              <span className="rx-mobile-card-title">{action.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
