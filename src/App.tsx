import { useEffect, useState } from 'react';
import { LiquidGlassFilters } from '@proto/shared/glass';
import { WindowManagerLayout } from './components/templates/WindowManagerLayout';
import { ToastContainer } from './components/shared/ToastContainer';
import { BootScreen } from './components/shared/BootScreen';
import { initializeAppRegistry } from './registry/appRegistry';
import { useWindowStore } from './store/windowStore';

const RESIZE_DEBOUNCE_MS = 150;
const WINDOWS_STORAGE_KEY = 'proto-desktop:windows';

function App() {
  // BootScreen owns the gate: it holds until the app catalog resolves (it reads
  // the registry status itself), then calls back to reveal the desktop.
  const [booting, setBooting] = useState(true);

  // Fetch the remote app catalog and register remotes with the MF runtime.
  // Idempotent on store state — StrictMode double-invocation joins the
  // in-flight fetch, and a dev-HMR store reset re-runs the merge.
  useEffect(() => {
    initializeAppRegistry();
  }, []);

  // Open About automatically for first-time visitors (no persisted window state).
  // Returning visitors who closed every window keep an explicit empty list in storage.
  useEffect(() => {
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
  }, []);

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

      {booting && <BootScreen onBootComplete={() => setBooting(false)} />}

      <WindowManagerLayout />
      <ToastContainer />
    </>
  );
}

export default App;
