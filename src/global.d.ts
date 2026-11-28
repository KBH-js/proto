import type { AppVisibilityState } from './utils/windowGeometry';

/**
 * Host → remote federation bridge globals + events.
 *
 * The host seeds these globals and dispatches the events on every prefs or
 * window-visibility change (see src/federation/hostBridge.ts) so
 * independently-built remotes can react without importing host modules.
 */
declare global {
  interface Window {
    __PROTO_LOCALE__?: 'ko' | 'en';
    __PROTO_THEME__?: 'dark' | 'light';
    __PROTO_APP_VISIBILITY__?: Record<string, AppVisibilityState>;
  }

  interface WindowEventMap {
    'host:locale-changed': CustomEvent<{ locale: 'ko' | 'en' }>;
    'host:theme-changed': CustomEvent<{ theme: 'dark' | 'light' }>;
    'host:visibility-changed': CustomEvent<{ visibility: Record<string, AppVisibilityState> }>;
  }
}

export {};
