import { usePrefsStore, type Locale, type Theme } from '../store/prefsStore';
import { useWindowStore } from '../store/windowStore';
import { useAppRegistry } from '../registry/appRegistry';
import type { AppNavigationIntent } from '../global';
import {
  computeWindowVisibility,
  type AppVisibilityState,
} from '../utils/windowGeometry';

/**
 * Host → remote federation bridge.
 *
 * Remotes are independent builds and cannot import host stores. This bridge
 * exposes shell `locale`, `theme`, per-app window visibility (`visible`,
 * `minimized`, `occluded`, `background`), and cross-remote navigation intents
 * through seeded globals plus `host:*` CustomEvents so remotes stay in sync
 * across the Module Federation boundary.
 */

let started = false;

function emitLocale(locale: Locale): void {
  document.documentElement.lang = locale;
  window.__PROTO_LOCALE__ = locale;
  window.dispatchEvent(new CustomEvent('host:locale-changed', { detail: { locale } }));
}

function emitTheme(theme: Theme): void {
  window.__PROTO_THEME__ = theme;
  window.dispatchEvent(new CustomEvent('host:theme-changed', { detail: { theme } }));
}

function visibilityEqual(
  a: Record<string, AppVisibilityState>,
  b: Record<string, AppVisibilityState>,
): boolean {
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (const key of keysA) {
    if (!b[key] || a[key].visible !== b[key].visible || a[key].reason !== b[key].reason) {
      return false;
    }
  }
  return true;
}

function emitVisibility(visibility: Record<string, AppVisibilityState>): void {
  window.__PROTO_APP_VISIBILITY__ = visibility;
  window.dispatchEvent(new CustomEvent('host:visibility-changed', { detail: { visibility } }));
}

/**
 * Handle a cross-MFE navigation intent: seed the pending payload so a lazily
 * mounted remote can consume it on first render, open/focus the target window,
 * and broadcast `host:navigate-app` for already-mounted remotes.
 */
export function dispatchAppNavigation(intent: AppNavigationIntent): void {
  window.__PROTO_PENDING_NAV__ = intent;
  const entry = useAppRegistry.getState().entries[intent.targetApp];
  const title = entry?.defaultConfig.title ?? intent.targetApp;
  useWindowStore.getState().openWindow(intent.targetApp, title);
  window.dispatchEvent(new CustomEvent('host:navigate-app', { detail: intent }));
}

/** Wire prefs, window visibility, and cross-MFE navigation to the bridge. Idempotent. */
export function initHostBridge(): void {
  if (started) return;
  started = true;

  const { locale, theme } = usePrefsStore.getState();
  document.documentElement.lang = locale;
  window.__PROTO_HOST_BRIDGE__ = true;
  window.__PROTO_LOCALE__ = locale;
  window.__PROTO_THEME__ = theme;

  let lastVisibility = computeWindowVisibility(
    useWindowStore.getState().windows,
    document.hidden,
  );
  window.__PROTO_APP_VISIBILITY__ = lastVisibility;

  const syncVisibility = () => {
    const next = computeWindowVisibility(
      useWindowStore.getState().windows,
      document.hidden,
    );
    if (!visibilityEqual(lastVisibility, next)) {
      lastVisibility = next;
      emitVisibility(next);
    }
  };

  usePrefsStore.subscribe((state, prev) => {
    if (state.locale !== prev.locale) emitLocale(state.locale);
    if (state.theme !== prev.theme) emitTheme(state.theme);
  });

  useWindowStore.subscribe(syncVisibility);
  document.addEventListener('visibilitychange', syncVisibility);
  window.addEventListener('host:request-navigate', (event) => {
    if (event.detail) {
      dispatchAppNavigation(event.detail);
    }
  });
}
