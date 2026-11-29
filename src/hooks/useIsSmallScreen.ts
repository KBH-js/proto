import { useSyncExternalStore } from 'react';
import { SMALL_SCREEN_BREAKPOINT, isSmallScreen } from '../utils/device';

const QUERY = `(max-width: ${SMALL_SCREEN_BREAKPOINT - 1}px)`;

function subscribe(onChange: () => void): () => void {
  const mq = window.matchMedia?.(QUERY);
  mq?.addEventListener('change', onChange);
  window.addEventListener('resize', onChange);
  return () => {
    mq?.removeEventListener('change', onChange);
    window.removeEventListener('resize', onChange);
  };
}

/**
 * Reactive `isSmallScreen()`. Use this to gate UI in JS rather than with
 * `hidden md:flex`-style classes: remote stylesheets share the host <head> and
 * ship their own unscoped `.hidden`/`.flex` utilities, which override the
 * host's responsive variants once a remote has loaded.
 */
export function useIsSmallScreen(): boolean {
  return useSyncExternalStore(subscribe, isSmallScreen, () => false);
}
