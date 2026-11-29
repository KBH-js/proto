import { useEffect, useRef, useState } from 'react';
import { LiquidGlassFilters } from '@proto/shared/glass';
import { WindowManagerLayout } from './components/templates/WindowManagerLayout';
import { ReaderLayout } from './components/templates/ReaderLayout';
import { ToastContainer } from './components/shared/ToastContainer';
import { BootScreen } from './components/shared/BootScreen';
import { initializeAppRegistry, useAppRegistry } from './registry/appRegistry';
import { useWindowStore } from './store/windowStore';
import { usePrefsStore } from './store/prefsStore';
import { runFaultRecoveryDemo, runPollingGateDemo } from './federation/demoScenarios';
import { isSmallScreen } from './utils/device';

const RESIZE_DEBOUNCE_MS = 150;
const WINDOWS_STORAGE_KEY = 'proto-desktop:windows';

interface BootQuery {
  readerView: boolean;
  requestedApps: string[];
  demo: 'recovery' | 'polling' | null;
}

function parseBootQuery(search: string): BootQuery {
  const params = new URLSearchParams(search);
  const readerView = params.get('view') === 'reader';

  const rawApps = [
    ...(params.get('app')?.split(',') ?? []),
    ...(params.get('open')?.split(',') ?? []),
  ];
  const seen = new Set<string>();
  const requestedApps: string[] = [];
  for (const raw of rawApps) {
    const id = raw.trim().toLowerCase();
    if (id && !seen.has(id)) {
      seen.add(id);
      requestedApps.push(id);
    }
  }

  const demoParam = params.get('demo')?.trim().toLowerCase();
  // The polling demo needs a side-by-side layout, so small screens ignore it.
  const demo =
    demoParam === 'recovery' || (demoParam === 'polling' && !isSmallScreen())
      ? demoParam
      : null;

  return { readerView, requestedApps, demo };
}

function App() {
  const [bootQuery] = useState<BootQuery>(() => parseBootQuery(window.location.search));
  const viewMode = usePrefsStore((state) => state.viewMode);
  const registryStatus = useAppRegistry((state) => state.status);

  // BootScreen owns the gate on desktop mode: it holds until the app catalog
  // resolves (it reads the registry status itself), then calls back to reveal
  // the desktop. Reader mode (via ?view=reader or mobile default) skips the
  // boot overlay for immediate reading.
  const [booting, setBooting] = useState(
    () => !bootQuery.readerView && usePrefsStore.getState().viewMode !== 'reader',
  );

  const openedDeepLinkAppsRef = useRef<Set<string>>(new Set());
  const demoLaunchedRef = useRef(false);

  // Sync `?view=reader` deep link into session viewMode on mount.
  useEffect(() => {
    if (bootQuery.readerView) {
      usePrefsStore.getState().setViewMode('reader');
    }
  }, [bootQuery]);

  // Fetch the remote app catalog and register remotes with the MF runtime.
  // Idempotent on store state — StrictMode double-invocation joins the
  // in-flight fetch, and a dev-HMR store reset re-runs the merge.
  useEffect(() => {
    initializeAppRegistry();
  }, []);

  // Open About automatically for first-time visitors (no persisted window state),
  // unless the URL explicitly requested specific apps or a live demo.
  // Returning visitors who closed every window keep an explicit empty list in storage.
  useEffect(() => {
    if (bootQuery.requestedApps.length > 0 || bootQuery.demo !== null) return;

    try {
      if (
        localStorage.getItem(WINDOWS_STORAGE_KEY) === null &&
        useWindowStore.getState().windows.length === 0
      ) {
        useWindowStore.getState().openWindow('about', 'About');
      }
    } catch {
      // Ignore storage access failures (e.g. private mode restrictions)
    }
  }, [bootQuery]);

  // Deep-link app launching (`?app=<id>` or `?open=<id1,id2>`): local apps open
  // immediately; remote apps open once the catalog resolves.
  useEffect(() => {
    if (bootQuery.requestedApps.length === 0) return;

    const entries = useAppRegistry.getState().entries;
    const { openWindow } = useWindowStore.getState();

    for (const appId of bootQuery.requestedApps) {
      if (openedDeepLinkAppsRef.current.has(appId)) continue;
      const entry = entries[appId];
      if (entry) {
        openWindow(appId, entry.defaultConfig.title);
        openedDeepLinkAppsRef.current.add(appId);
      } else if (registryStatus !== 'loading') {
        openedDeepLinkAppsRef.current.add(appId);
      }
    }
  }, [bootQuery, registryStatus]);

  // Deep-link live demo launching (`?demo=recovery` or `?demo=polling`) once
  // all federated remotes are registered.
  useEffect(() => {
    if (!bootQuery.demo || demoLaunchedRef.current) return;
    if (registryStatus !== 'ready') return;

    demoLaunchedRef.current = true;
    if (bootQuery.demo === 'recovery') {
      runFaultRecoveryDemo();
    } else {
      runPollingGateDemo();
    }
  }, [bootQuery, registryStatus]);

  // Refit windows (maximized/snapped/floating) when the viewport changes
  useEffect(() => {
    let timer: number | undefined;
    const handleResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        useWindowStore.getState().handleViewportResize();
      }, RESIZE_DEBOUNCE_MS);
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <>
      {/* Shared Liquid Glass SVG displacement filters — mounted once for the
          whole federation (host + any remote consuming the singleton). */}
      <LiquidGlassFilters />

      {viewMode === 'reader' ? (
        <ReaderLayout />
      ) : (
        <>
          {booting && <BootScreen onBootComplete={() => setBooting(false)} />}
          <WindowManagerLayout />
        </>
      )}
      <ToastContainer />
    </>
  );
}

export default App;
