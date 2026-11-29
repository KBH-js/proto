import { useAppRegistry } from '../registry/appRegistry';
import { useFederationStore } from '../store/federationStore';
import { useWindowStore } from '../store/windowStore';
import { useToastStore } from '../store/toastStore';
import { isSmallScreen } from '../utils/device';
import { forceRefreshRemote } from './runtime';
import { translateNow } from '../i18n';

/** RFC 2606 reserved TLD — resolves nowhere, so the load fails fast + cleanly. */
export const CHAOS_MANIFEST_URL = 'https://chaos.invalid/mf-manifest.json';

/**
 * 1-Click Fault Recovery Demo:
 * Minimizes distracting windows, switches Inspector to the Remotes tab,
 * poisons `remoteNetwork` with a dead manifest URL, and opens a fresh Network
 * window so the isolated ErrorBoundary + Try Again recovery flow is visible.
 * On desktop viewports, snaps Inspector left and Network right; on small
 * screens (<768px), opens maximized without split snapping.
 */
export function runFaultRecoveryDemo(): void {
  const networkEntry = useAppRegistry.getState().entries['network'];
  const remote = networkEntry?.remote;
  const { openWindow, closeWindow, minimizeAll, snapWindow } = useWindowStore.getState();
  const smallScreen = isSmallScreen();

  useFederationStore.getState().setActiveInspectorTab('remotes');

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
  if (!smallScreen) {
    const inspectorWin = useWindowStore
      .getState()
      .windows.find((w) => w.componentType === 'inspector');
    if (inspectorWin) {
      snapWindow(inspectorWin.id, 'left');
    }
  }

  forceRefreshRemote({ name: remote.name, entry: CHAOS_MANIFEST_URL });
  useFederationStore.getState().markChaos(remote.name);

  openWindow('network', networkEntry.defaultConfig.title || 'Network');
  if (!smallScreen) {
    const netWin = useWindowStore
      .getState()
      .windows.find((w) => w.componentType === 'network');
    if (netWin) {
      snapWindow(netWin.id, 'right');
    }
  }

  useToastStore.getState().addToast({
    type: 'warning',
    message: translateNow(
      smallScreen ? 'inspector.demoRecoveryMobileToast' : 'inspector.demoRecoveryToast',
    ),
    duration: 6000,
  });
}

/**
 * 1-Click Polling Gate Demo:
 * Minimizes other windows, heals any chaos/error remotes first, switches
 * Inspector to the Remotes tab, then stacks Network over Compute.
 * On desktop viewports, snaps Compute + Network on the left and Inspector on
 * the right so `Compute: Paused (occluded)` and `Network: 5s poll` appear side
 * by side. On small screens (<768px), keeps maximized stacking without split snap.
 */
export function runPollingGateDemo(): void {
  const entries = useAppRegistry.getState().entries;
  const remotes = useFederationStore.getState().remotes;
  const smallScreen = isSmallScreen();

  useFederationStore.getState().setActiveInspectorTab('remotes');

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
  if (!smallScreen) {
    const computeWin = useWindowStore
      .getState()
      .windows.find((w) => w.componentType === 'compute');
    if (computeWin) {
      snapWindow(computeWin.id, 'left');
    }
  }

  openWindow('network', entries['network']?.defaultConfig.title ?? 'Network');
  if (!smallScreen) {
    const networkWin = useWindowStore
      .getState()
      .windows.find((w) => w.componentType === 'network');
    if (networkWin) {
      snapWindow(networkWin.id, 'left');
    }
  }

  openWindow('inspector', entries['inspector']?.defaultConfig.title ?? 'Inspector');
  if (!smallScreen) {
    const inspectorWin = useWindowStore
      .getState()
      .windows.find((w) => w.componentType === 'inspector');
    if (inspectorWin) {
      snapWindow(inspectorWin.id, 'right');
    }
  }

  useToastStore.getState().addToast({
    type: 'info',
    message: translateNow(
      smallScreen ? 'inspector.demoPollingMobileToast' : 'inspector.demoPollingToast',
    ),
    duration: 6000,
  });
}
