/// <reference types="@rsbuild/core/types" />

interface Window {
  /** Set by the standalone bootstrap once the MSW worker is running, so the
   *  api facade uses real `fetch`+MSW. Undefined when embedded in the host
   *  (no service worker cross-origin) → the facade falls back to in-memory. */
  __PROTO_COMPUTE_MSW__?: boolean;
  /** Seeded + updated by the host federation bridge (see src/federation/hostBridge.ts). */
  __PROTO_LOCALE__?: 'ko' | 'en';
  /** Per-app window visibility map published by the host federation bridge. */
  __PROTO_APP_VISIBILITY__?: Record<
    string,
    { visible: boolean; reason: 'visible' | 'minimized' | 'occluded' | 'background' }
  >;
  /** True when embedded in the host shell (seeded by src/federation/hostBridge.ts). */
  __PROTO_HOST_BRIDGE__?: boolean;
  /** Pending cross-MFE navigation intent seeded by the host bridge. */
  __PROTO_PENDING_NAV__?: {
    targetApp: 'network' | 'compute';
    resourceType: 'network' | 'floatingIp' | 'server';
    query: string;
    sourceApp: string;
    timestamp: number;
  } | null;
}
