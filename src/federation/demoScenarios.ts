import { useAppRegistry } from '../registry/appRegistry';
import { useFederationStore } from '../store/federationStore';
import { useWindowStore } from '../store/windowStore';
import { useToastStore } from '../store/toastStore';
import { forceRefreshRemote } from './runtime';
import { translateNow } from '../i18n';

/** RFC 2606 reserved TLD — resolves nowhere, so the load fails fast + cleanly. */
export const CHAOS_MANIFEST_URL = 'https://chaos.invalid/mf-manifest.json';

/**
 * 1-Click Fault Recovery Demo:
 * Minimizes distracting windows, places Federation Inspector on the left half,
 * poisons `remoteNetwork` with a dead manifest URL, and opens a fresh Network
 * window snapped to the right half so the isolated ErrorBoundary + Try Again
 * recovery flow is immediately visible side-by-side.
 */
export function runFaultRecoveryDemo(): void {
  const networkEntry = useAppRegistry.getState().entries['network'];
  const remote = networkEntry?.remote;
  const { openWindow, closeWindow, minimizeAll, snapWindow } = useWindowStore.getState();

  if (!remote) {
    openWindow('inspector', 'Inspector');
    return;
  }

  // Close any existing Network window so reopening creates a fresh lazy wrapper
  // that hits the poisoned container and triggers the per-window ErrorBoundary.
  const existingNetwork = useWindowStore
    .getState()
    .windows.find((w) => w.componentType === 'network');
  if (existingNetwork) {
    closeWindow(existingNetwork.id);
  }

  minimizeAll();

  openWindow('inspector', 'Inspector');
  const inspectorWin = useWindowStore
    .getState()
    .windows.find((w) => w.componentType === 'inspector');
  if (inspectorWin) {
    snapWindow(inspectorWin.id, 'left');
  }

  forceRefreshRemote({ name: remote.name, entry: CHAOS_MANIFEST_URL });
  useFederationStore.getState().markChaos(remote.name);

  openWindow('network', networkEntry.defaultConfig.title || 'Network');
  const netWin = useWindowStore
    .getState()
    .windows.find((w) => w.componentType === 'network');
  if (netWin) {
    snapWindow(netWin.id, 'right');
  }

  useToastStore.getState().addToast({
    type: 'warning',
    message: translateNow('inspector.demoRecoveryToast'),
    duration: 6000,
  });
}

/**
 * 1-Click Polling Gate Demo:
 * Minimizes other windows, heals any chaos/error remotes first, then stacks
 * Network directly over Compute on the left half (100% occlusion) while placing
 * Federation Inspector on the right half so the evaluator can observe
 * `Compute: Paused (occluded)` and `Network: 5s poll` in real time.
 */
export function runPollingGateDemo(): void {
  const entries = useAppRegistry.getState().entries;
  const remotes = useFederationStore.getState().remotes;

  // If either dashboard remote was previously broken (e.g. after the fault demo),
  // restore its healthy manifest entry and drop any stuck ErrorBoundary frame.
  for (const appId of ['compute', 'network'] as const) {
    const remote = entries[appId]?.remote;
    if (!remote) continue;
    const tele = remotes[remote.name];
    if (
      tele &&
      (tele.status === 'chaos' || tele.status === 'error' || tele.resolvedFrom === 'chaos')
    ) {
      forceRefreshRemote({ name: remote.name, entry: remote.entry });
      const brokenWin = useWindowStore
        .getState()
        .windows.find((w) => w.componentType === appId);
      if (brokenWin) {
        useWindowStore.getState().closeWindow(brokenWin.id);
      }
    }
  }

  const { openWindow, minimizeAll, snapWindow } = useWindowStore.getState();
  minimizeAll();

  openWindow('compute', entries['compute']?.defaultConfig.title ?? 'Compute');
  const computeWin = useWindowStore
    .getState()
    .windows.find((w) => w.componentType === 'compute');
  if (computeWin) {
    snapWindow(computeWin.id, 'left');
  }

  openWindow('network', entries['network']?.defaultConfig.title ?? 'Network');
  const networkWin = useWindowStore
    .getState()
    .windows.find((w) => w.componentType === 'network');
  if (networkWin) {
    snapWindow(networkWin.id, 'left');
  }

  openWindow('inspector', entries['inspector']?.defaultConfig.title ?? 'Inspector');
  const inspectorWin = useWindowStore
    .getState()
    .windows.find((w) => w.componentType === 'inspector');
  if (inspectorWin) {
    snapWindow(inspectorWin.id, 'right');
  }

  useToastStore.getState().addToast({
    type: 'info',
    message: translateNow('inspector.demoPollingToast'),
    duration: 6000,
  });
}
