import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useAppRegistry, type AppRegistryEntry } from '../registry/appRegistry';
import { useFederationStore } from '../store/federationStore';
import { useWindowStore } from '../store/windowStore';
import { useToastStore } from '../store/toastStore';
import { computeWindowVisibility } from '../utils/windowGeometry';
import { forceRefreshRemote } from './runtime';
import {
  CHAOS_MANIFEST_URL,
  runFaultRecoveryDemo,
  runPollingGateDemo,
} from './demoScenarios';

vi.mock('./runtime', () => ({
  forceRefreshRemote: vi.fn(),
  registerAppRemotes: vi.fn(),
  loadRemoteComponent: vi.fn(),
}));

const REMOTE_ENTRIES: Record<string, AppRegistryEntry> = {
  network: {
    isRemote: true,
    remote: {
      name: 'remoteNetwork',
      module: 'NetworkApp',
      entry: 'http://localhost:3001/mf-manifest.json',
      prodEntry: 'https://remote-network.example/mf-manifest.json',
    },
    defaultConfig: {
      componentType: 'network',
      title: 'Network',
      icon: 'network',
    },
  },
  compute: {
    isRemote: true,
    remote: {
      name: 'remoteCompute',
      module: 'ComputeApp',
      entry: 'http://localhost:3002/mf-manifest.json',
      prodEntry: 'https://remote-compute.example/mf-manifest.json',
    },
    defaultConfig: {
      componentType: 'compute',
      title: 'Compute',
      icon: 'cpu',
    },
  },
};

const baseEntries = { ...useAppRegistry.getState().entries };

describe('demoScenarios', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(window, 'innerWidth', { value: 1280, configurable: true });
    Object.defineProperty(window, 'innerHeight', { value: 720, configurable: true });

    useWindowStore.setState({ windows: [], activeWindowId: null });
    useFederationStore.setState({ remotes: {} });
    useToastStore.setState({ toasts: [] });
    useAppRegistry.setState({
      entries: { ...baseEntries, ...REMOTE_ENTRIES },
      status: 'ready',
    });
  });

  describe('runFaultRecoveryDemo', () => {
    it('places Inspector on the left, poisons remoteNetwork, and opens Network on the right', () => {
      useWindowStore.getState().openWindow('about', 'About');
      useWindowStore.getState().openWindow('network', 'Network');
      const prevNetId = useWindowStore
        .getState()
        .windows.find((w) => w.componentType === 'network')?.id;

      runFaultRecoveryDemo();

      const windows = useWindowStore.getState().windows;
      const aboutWin = windows.find((w) => w.componentType === 'about');
      const inspectorWin = windows.find((w) => w.componentType === 'inspector');
      const netWin = windows.find((w) => w.componentType === 'network');

      expect(aboutWin?.isMinimized).toBe(true);
      expect(inspectorWin).toBeDefined();
      expect(inspectorWin?.isMinimized).toBe(false);
      expect(inspectorWin?.snapZone).toBe('left');

      expect(netWin).toBeDefined();
      expect(netWin?.id).not.toBe(prevNetId);
      expect(netWin?.isMinimized).toBe(false);
      expect(netWin?.snapZone).toBe('right');

      expect(forceRefreshRemote).toHaveBeenCalledWith({
        name: 'remoteNetwork',
        entry: CHAOS_MANIFEST_URL,
      });
      const tele = useFederationStore.getState().remotes['remoteNetwork'];
      expect(tele?.status).toBe('chaos');
      expect(tele?.resolvedFrom).toBe('chaos');

      const toasts = useToastStore.getState().toasts;
      expect(toasts).toHaveLength(1);
      expect(toasts[0].type).toBe('warning');
    });

    it('falls back safely to opening Inspector when network remote is unavailable', () => {
      useAppRegistry.setState({ entries: { ...baseEntries }, status: 'degraded' });

      runFaultRecoveryDemo();

      const windows = useWindowStore.getState().windows;
      expect(windows.map((w) => w.componentType)).toEqual(['inspector']);
      expect(forceRefreshRemote).not.toHaveBeenCalled();
    });
  });

  describe('runPollingGateDemo', () => {
    it('stacks Network over Compute on the left and places Inspector on the right so Compute is occluded', () => {
      useWindowStore.getState().openWindow('about', 'About');

      runPollingGateDemo();

      const windows = useWindowStore.getState().windows;
      const aboutWin = windows.find((w) => w.componentType === 'about');
      const computeWin = windows.find((w) => w.componentType === 'compute');
      const networkWin = windows.find((w) => w.componentType === 'network');
      const inspectorWin = windows.find((w) => w.componentType === 'inspector');

      expect(aboutWin?.isMinimized).toBe(true);
      expect(computeWin?.snapZone).toBe('left');
      expect(networkWin?.snapZone).toBe('left');
      expect(inspectorWin?.snapZone).toBe('right');
      expect(networkWin!.zIndex).toBeGreaterThan(computeWin!.zIndex);

      const visibility = computeWindowVisibility(windows);
      expect(visibility.compute).toEqual({ visible: false, reason: 'occluded' });
      expect(visibility.network).toEqual({ visible: true, reason: 'visible' });
      expect(visibility.inspector).toEqual({ visible: true, reason: 'visible' });

      const toasts = useToastStore.getState().toasts;
      expect(toasts).toHaveLength(1);
      expect(toasts[0].type).toBe('info');
    });

    it('heals a chaotic remote before launching the polling gate layout', () => {
      useFederationStore.getState().markChaos('remoteNetwork');
      useWindowStore.getState().openWindow('network', 'Network');
      const brokenNetId = useWindowStore
        .getState()
        .windows.find((w) => w.componentType === 'network')?.id;

      runPollingGateDemo();

      expect(forceRefreshRemote).toHaveBeenCalledWith({
        name: 'remoteNetwork',
        entry: 'http://localhost:3001/mf-manifest.json',
      });
      const freshNetWin = useWindowStore
        .getState()
        .windows.find((w) => w.componentType === 'network');
      expect(freshNetWin?.id).not.toBe(brokenNetId);
    });
  });

  describe('small-screen guard and Inspector tab sync', () => {
    it('skips the polling gate demo on mobile viewports (no side-by-side layout)', () => {
      Object.defineProperty(window, 'innerWidth', { value: 390, configurable: true });

      runPollingGateDemo();

      expect(useWindowStore.getState().windows).toHaveLength(0);
      expect(useToastStore.getState().toasts).toHaveLength(0);
    });

    it('switches Inspector tab back to remotes and avoids split snapping on mobile viewports', () => {
      Object.defineProperty(window, 'innerWidth', { value: 390, configurable: true });
      useFederationStore.getState().setActiveInspectorTab('harness');

      runFaultRecoveryDemo();

      expect(useFederationStore.getState().activeInspectorTab).toBe('remotes');
      const windows = useWindowStore.getState().windows;
      const inspectorWin = windows.find((w) => w.componentType === 'inspector');
      const netWin = windows.find((w) => w.componentType === 'network');
      expect(inspectorWin?.snapZone).toBeUndefined();
      expect(netWin?.snapZone).toBeUndefined();
      expect(netWin?.isMaximized).toBe(true);
    });
  });
});
