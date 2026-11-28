import { Suspense, lazy, useCallback, useLayoutEffect, useRef, useState, useEffect } from 'react';
import { Rnd } from 'react-rnd';
import { LiquidGlass } from '@proto/shared/glass';
import { WindowState, Position, SnapZone, DEFAULT_MIN_SIZE } from '../../types/window.types';
import { useWindowStore } from '../../store/windowStore';
import { useSnapPreviewStore } from '../../store/snapPreviewStore';
import { detectSnapZone, getViewport } from '../../utils/windowGeometry';
import { useAppRegistry } from '../../registry/appRegistry';
import { loadRemoteComponent, forceRefreshRemote } from '../../federation/runtime';
import { TitleBar, DRAG_HANDLE_CLASS } from './TitleBar';
import { ErrorBoundary } from '../shared/ErrorBoundary';
import { LoadingFallback } from '../shared/LoadingFallback';
import { useToastStore, federationLogger } from '../../store/toastStore';
import { useTranslation, translateAppTitle } from '../../i18n';

interface WindowFrameProps {
  /** The window state object */
  window: WindowState;
}

/** Pointer movement (px) before a drag un-tiles a snapped window */
const UNSNAP_SLOP = 2;

/** Must match the genie animation durations in index.css */
const GENIE_ANIMATION_MS = 220;

type MinimizePhase = 'idle' | 'minimizing' | 'restoring';

/**
 * Extract viewport pointer coordinates from react-draggable's event,
 * which may be a mouse or touch event (touchend carries the pointer
 * only in changedTouches).
 */
function getPointerFromEvent(e: unknown): Position | null {
  const ev = e as {
    touches?: TouchList;
    changedTouches?: TouchList;
    clientX?: number;
    clientY?: number;
  };
  if (ev.touches || ev.changedTouches) {
    const touch = ev.touches?.[0] ?? ev.changedTouches?.[0];
    return touch ? { x: touch.clientX, y: touch.clientY } : null;
  }
  if (typeof ev.clientX === 'number' && typeof ev.clientY === 'number') {
    return { x: ev.clientX, y: ev.clientY };
  }
  return null;
}

/**
 * Wrapper component that tracks when a remote app finishes loading
 * Calls onLoad callback when children are rendered (meaning Suspense resolved)
 */
function RemoteLoadTracker({ 
  children, 
  onLoad, 
  isRemote 
}: { 
  children: React.ReactNode; 
  onLoad: () => void;
  isRemote: boolean;
}) {
  useEffect(() => {
    if (isRemote) {
      onLoad();
    }
  }, [onLoad, isRemote]);
  
  return <>{children}</>;
}

/**
 * Window frame component with drag and resize functionality.
 * Uses react-rnd for smooth drag/resize interactions.
 */
export function WindowFrame({ window: win }: WindowFrameProps) {
  // Individual selectors: actions are referentially stable, so this
  // component only re-renders when activeWindowId (or its own props) change
  const activeWindowId = useWindowStore((state) => state.activeWindowId);
  const focusWindow = useWindowStore((state) => state.focusWindow);
  const closeWindow = useWindowStore((state) => state.closeWindow);
  const minimizeWindow = useWindowStore((state) => state.minimizeWindow);
  const maximizeWindow = useWindowStore((state) => state.maximizeWindow);
  const restoreWindow = useWindowStore((state) => state.restoreWindow);
  const snapWindow = useWindowStore((state) => state.snapWindow);
  const unsnapWindow = useWindowStore((state) => state.unsnapWindow);
  const updateWindowPosition = useWindowStore((state) => state.updateWindowPosition);
  const updateWindowSize = useWindowStore((state) => state.updateWindowSize);

  const setPreviewZone = useSnapPreviewStore((state) => state.setZone);
  const addToast = useToastStore((state) => state.addToast);
  const { t } = useTranslation();

  // Drag-time snap tracking. Refs, not state: onDrag fires per mousemove
  // and must not re-render; the preview store re-renders only SnapPreview.
  const dragStartPointerRef = useRef<Position | null>(null);
  const armedZoneRef = useRef<SnapZone | null>(null);

  // Genie minimize/restore. The phase is DERIVED from store transitions
  // (adjust-state-during-render pattern) instead of a pre-commit timer, so
  // every minimize path animates — including taskbar clicks, which call the
  // store directly. It must run before the isMinimized null-gate below so a
  // just-minimized frame stays mounted long enough to play its animation.
  const [phase, setPhase] = useState<MinimizePhase>('idle');
  // Suppresses the mount 'animate-window-open' replay right after a genie
  // restore finishes (the class swap would otherwise restart the animation).
  const [hasRestored, setHasRestored] = useState(false);
  const [prevMinimized, setPrevMinimized] = useState(win.isMinimized);
  if (prevMinimized !== win.isMinimized) {
    setPrevMinimized(win.isMinimized);
    setPhase(win.isMinimized ? 'minimizing' : 'restoring');
  }

  const frameRef = useRef<HTMLElement>(null);

  // Aim the genie at this window's own taskbar item: measure both rects
  // pre-paint and hand the offset/scale to the keyframes as CSS variables.
  useLayoutEffect(() => {
    if (phase === 'idle') return;
    const el = frameRef.current;
    if (el) {
      const frameRect = el.getBoundingClientRect();
      let tx = 0;
      let ty = frameRect.height > 0 ? frameRect.height / 2 : 24;
      let scale = 0.1;
      if (frameRect.width > 0) {
        const item = document.querySelector(`[data-window-id="${win.id}"]`);
        if (item) {
          const itemRect = item.getBoundingClientRect();
          tx = itemRect.left + itemRect.width / 2 - (frameRect.left + frameRect.width / 2);
          ty = itemRect.top + itemRect.height / 2 - (frameRect.top + frameRect.height / 2);
        }
        scale = Math.min(Math.max(48 / frameRect.width, 0.05), 0.2);
      }
      el.style.setProperty('--genie-tx', `${tx}px`);
      el.style.setProperty('--genie-ty', `${ty}px`);
      el.style.setProperty('--genie-scale', `${scale}`);
    }
    const timer = window.setTimeout(() => {
      if (phase === 'restoring') setHasRestored(true);
      setPhase('idle');
    }, GENIE_ANIMATION_MS);
    return () => window.clearTimeout(timer);
  }, [phase, win.id]);

  const handleMinimize = () => {
    minimizeWindow(win.id);
  };

  const isActive = activeWindowId === win.id;
  
  // Track load time for remote apps
  const loadStartTime = useRef<number>(Date.now());
  const hasLoggedRef = useRef(false);

  // Get the app entry from the registry (reactive — remote apps appear
  // after the catalog resolves at runtime)
  const appEntry = useAppRegistry((state) => state.entries[win.componentType]);
  const remote = appEntry?.remote;
  const isRemote = appEntry?.isRemote ?? false;
  const remoteModule = remote ? `${remote.name}/${remote.module}` : undefined;
  // Localized window title (falls back to the stored/manifest title for
  // remotes without a translation entry) — updates live on locale switch.
  const displayTitle = translateAppTitle(t, win.componentType, win.title);

  // Remote apps get a per-window lazy wrapper that loads through the MF
  // runtime — failures reject into this window's ErrorBoundary only.
  // React.lazy permanently caches a rejected load promise, so retry must
  // produce a FRESH wrapper. The wrapper lives in useState (not useMemo):
  // state updates survive React Compiler memoization, guaranteeing the
  // stale wrapper is actually replaced on retry.
  const [remoteComponent, setRemoteComponent] = useState(() =>
    remote ? lazy(() => loadRemoteComponent(`${remote.name}/${remote.module}`)) : null,
  );

  // Persisted remote windows rehydrate during boot, BEFORE the app catalog
  // resolves — so at mount `remote` is undefined and the wrapper above seeds
  // to null. Without this, once the catalog registers the remote the window
  // would stay stuck on the "app not found" fallback forever. Seed a fresh
  // wrapper the moment `remote` first becomes available. The `!remoteComponent`
  // guard keeps this a one-shot: it never fires when a wrapper already exists
  // (normal mount, or after handleRetry), so it can't clobber a live load.
  useEffect(() => {
    if (remote && !remoteComponent) {
      setRemoteComponent(() =>
        lazy(() => loadRemoteComponent(`${remote.name}/${remote.module}`)),
      );
    }
  }, [remote, remoteComponent]);

  const AppComponent = appEntry?.component ?? remoteComponent;

  // Recovery flow for a failed remote load: reset the MF runtime's cached
  // container for this remote (force re-registration), then swap in a
  // fresh lazy wrapper. Other windows — including healthy windows of the
  // SAME remote — are unaffected: their module code is already running
  // in the React tree.
  const handleRetry = useCallback(() => {
    if (!remote) return;
    forceRefreshRemote({ name: remote.name, entry: remote.entry });
    hasLoggedRef.current = false;
    loadStartTime.current = Date.now();
    setRemoteComponent(() =>
      lazy(() => loadRemoteComponent(`${remote.name}/${remote.module}`)),
    );
  }, [remote]);

  // Callback when remote component loads successfully
  const handleRemoteLoaded = () => {
    // Use ref to prevent double logging in StrictMode
    if (isRemote && !hasLoggedRef.current && remoteModule) {
      hasLoggedRef.current = true;
      
      const loadTime = Date.now() - loadStartTime.current;
      
      // Styled console log
      federationLogger.moduleLoaded(remoteModule, loadTime);
      
      // Toast notification
      addToast({
        type: 'system',
        message: t('window.remoteLoaded', { module: remoteModule, ms: loadTime }),
        duration: 4000,
      });
    }
  };

  // Don't render if minimized — except while the genie-minimize animation is
  // still playing (restore renders first, then animates back out).
  if (win.isMinimized && phase !== 'minimizing') {
    return null;
  }

  const handleDragStart = (e: unknown) => {
    dragStartPointerRef.current = getPointerFromEvent(e);
    armedZoneRef.current = null;
    // Perf: downgrade Liquid Glass refraction to plain blur while dragging so
    // the SVG displacement filter isn't recomputed every pointer frame.
    document.documentElement.classList.add('lg-dragging');
  };

  const handleDrag = (e: unknown) => {
    const pointer = getPointerFromEvent(e);
    if (!pointer) return;

    // Dragging a tiled window restores its pre-snap size under the cursor
    if (win.snapZone) {
      const start = dragStartPointerRef.current;
      const moved =
        !start ||
        Math.abs(pointer.x - start.x) > UNSNAP_SLOP ||
        Math.abs(pointer.y - start.y) > UNSNAP_SLOP;
      if (!moved) return;
      unsnapWindow(win.id, pointer);
    }

    const zone = detectSnapZone(pointer.x, pointer.y, getViewport());
    if (zone !== armedZoneRef.current) {
      armedZoneRef.current = zone;
      setPreviewZone(zone);
    }
  };

  const handleDragStop = (
    _e: unknown,
    data: { x: number; y: number }
  ) => {
    document.documentElement.classList.remove('lg-dragging');
    const zone = armedZoneRef.current;
    armedZoneRef.current = null;
    setPreviewZone(null);

    if (zone) {
      // Snap commits its own geometry — don't also commit the drop position
      snapWindow(win.id, zone);
      return;
    }

    // Still snapped here means the pointer never moved (plain click on the
    // titlebar) — keep the tile instead of committing a no-op position
    if (win.snapZone) return;

    updateWindowPosition(win.id, { x: data.x, y: data.y });
  };

  const handleResizeStop = (
    _e: unknown,
    _direction: unknown,
    ref: HTMLElement,
    _delta: unknown,
    position: { x: number; y: number }
  ) => {
    updateWindowSize(win.id, {
      w: ref.offsetWidth,
      h: ref.offsetHeight,
    });
    updateWindowPosition(win.id, position);
  };

  const handleMouseDown = () => {
    if (!isActive) {
      focusWindow(win.id);
    }
  };

  const handleMaximizeToggle = () => {
    if (win.isMaximized) {
      restoreWindow(win.id);
    } else {
      maximizeWindow(win.id);
    }
  };

  return (
    <Rnd
      position={{ x: win.position.x, y: win.position.y }}
      size={{ width: win.size.w, height: win.size.h }}
      minWidth={DEFAULT_MIN_SIZE.w}
      minHeight={DEFAULT_MIN_SIZE.h}
      dragHandleClassName={DRAG_HANDLE_CLASS}
      onDragStart={handleDragStart}
      onDrag={handleDrag}
      onDragStop={handleDragStop}
      onResizeStop={handleResizeStop}
      onMouseDown={handleMouseDown}
      disableDragging={win.isMaximized}
      enableResizing={!win.isMaximized}
      style={{
        zIndex: win.zIndex,
      }}
      bounds="parent"
    >
      <LiquidGlass
        ref={frameRef}
        variant="window"
        role="region"
        aria-label={displayTitle}
        className={`
          flex flex-col h-full
          overflow-hidden
          ${
            phase === 'minimizing'
              ? 'animate-window-genie-min'
              : phase === 'restoring'
                ? 'animate-window-genie-restore'
                : hasRestored
                  ? ''
                  : 'animate-window-open'
          }
          ${isActive ? 'ring-1 ring-white/25 dark:ring-white/15' : ''}
        `}
      >
        {/* Title Bar */}
        <TitleBar
          title={displayTitle}
          isActive={isActive}
          isMaximized={win.isMaximized}
          onClose={() => closeWindow(win.id)}
          onMinimize={handleMinimize}
          onMaximize={handleMaximizeToggle}
          isRemote={isRemote}
          icon={appEntry?.defaultConfig.icon}
        />

        {/* Content Area — transparent so the window's Liquid Glass panel shows
            through. Host-local apps paint their own (often translucent) surface;
            remotes paint their opaque background over the glass. @container makes
            app layouts respond to the window's width instead of the viewport's. */}
        <div className="flex-1 overflow-auto @container">
          {AppComponent ? (
            <ErrorBoundary
              appName={displayTitle}
              onClose={() => closeWindow(win.id)}
              onRetry={isRemote ? handleRetry : undefined}
            >
              <Suspense fallback={<LoadingFallback message={t('window.loading', { title: displayTitle })} />}>
                <RemoteLoadTracker onLoad={handleRemoteLoaded} isRemote={isRemote}>
                  <AppComponent />
                </RemoteLoadTracker>
              </Suspense>
            </ErrorBoundary>
          ) : (
            <div className="flex items-center justify-center h-full text-gray-500 dark:text-gray-400">
              {t('window.notFound', { type: win.componentType })}
            </div>
          )}
        </div>
      </LiquidGlass>
    </Rnd>
  );
}
