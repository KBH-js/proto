import { createContext, useContext, useSyncExternalStore } from 'react';

/** Fixed 5-second resource status polling cadence. */
export const POLLING_INTERVAL_MS = 5_000;

export type VisibilityReason = 'visible' | 'minimized' | 'occluded' | 'background';

export interface PollingGateState {
  active: boolean;
  reason: VisibilityReason | 'outage';
  refetchInterval: number | false;
}

const VISIBILITY_EVENT = 'host:visibility-changed';

function subscribe(onChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(VISIBILITY_EVENT, onChange);
  document.addEventListener('visibilitychange', onChange);
  return () => {
    window.removeEventListener(VISIBILITY_EVENT, onChange);
    document.removeEventListener('visibilitychange', onChange);
  };
}

function readVisibilityReason(appId: string): VisibilityReason {
  if (typeof document !== 'undefined' && document.hidden) return 'background';
  if (typeof window === 'undefined') return 'visible';
  return window.__PROTO_APP_VISIBILITY__?.[appId]?.reason ?? 'visible';
}

/**
 * Subscribe to the host's multi-window visibility bridge (plus document
 * visibility in standalone mode) and derive the query polling gate state.
 */
export function useWindowPollingGate(appId: string, outage: boolean): PollingGateState {
  const reason = useSyncExternalStore<VisibilityReason>(
    subscribe,
    () => readVisibilityReason(appId),
    () => 'visible',
  );
  const active = reason === 'visible' && !outage;
  return {
    active,
    reason: outage ? 'outage' : reason,
    refetchInterval: active ? POLLING_INTERVAL_MS : false,
  };
}

export const PollingGateContext = createContext<PollingGateState>({
  active: true,
  reason: 'visible',
  refetchInterval: POLLING_INTERVAL_MS,
});

/** Current polling gate state shared across all status queries in this remote. */
export function usePollingGate(): PollingGateState {
  return useContext(PollingGateContext);
}
