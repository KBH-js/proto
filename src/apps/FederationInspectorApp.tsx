import { version as reactVersion, useEffect, useState } from 'react';
import {
  Activity,
  Zap,
  Server,
  AlertTriangle,
  Play,
  ShieldAlert,
  ShieldCheck,
  HeartPulse,
  PauseCircle,
  Layers,
} from 'lucide-react';
import { useAppRegistry } from '../registry/appRegistry';
import { useFederationStore, type RemoteStatus } from '../store/federationStore';
import { useWindowStore } from '../store/windowStore';
import { useToastStore } from '../store/toastStore';
import { forceRefreshRemote } from '../federation/runtime';
import {
  CHAOS_MANIFEST_URL,
  runFaultRecoveryDemo,
  runPollingGateDemo,
} from '../federation/demoScenarios';
import { computeWindowVisibility } from '../utils/windowGeometry';
import { useTranslation, translateAppTitle, type TKey } from '../i18n';
import { Tooltip } from '../components/atoms/Tooltip';
import { HarnessTab } from './inspector/HarnessTab';
import { useIsSmallScreen } from '../hooks/useIsSmallScreen';

/**
 * Federation Inspector — makes the runtime Module Federation layer visible.
 *
 * Shows, per remote: the URL it was injected with (dev/prod), live load
 * status, last load time (ms), and load count — plus a one-click "Break"
 * that poisons a container and reopens its window so the per-frame
 * ErrorBoundary + Try Again recovery is demonstrated on demand.
 *
 * Local app (part of the host bundle), so it always renders even when the
 * remote catalog is degraded.
 */

/** Interval matching remote dashboard 5-second visibility-gated polling. */
const POLL_INTERVAL_MS = 5000;

const STATUS_STYLE: Record<RemoteStatus, string> = {
  registered: 'bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-gray-300',
  loading: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  loaded: 'bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300',
  error: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300',
  chaos: 'bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300',
};

const STATUS_LABEL: Record<RemoteStatus, TKey> = {
  registered: 'inspector.stRegistered',
  loading: 'inspector.stLoading',
  loaded: 'inspector.stLoaded',
  error: 'inspector.stError',
  chaos: 'inspector.stChaos',
};

export function FederationInspectorApp() {
  const { t } = useTranslation();
  const activeTab = useFederationStore((s) => s.activeInspectorTab);
  const setActiveTab = useFederationStore((s) => s.setActiveInspectorTab);
  const entries = useAppRegistry((s) => s.entries);
  const registryStatus = useAppRegistry((s) => s.status);
  const telemetry = useFederationStore((s) => s.remotes);
  const markChaos = useFederationStore((s) => s.markChaos);
  const windows = useWindowStore((s) => s.windows);
  const openWindow = useWindowStore((s) => s.openWindow);
  const closeWindow = useWindowStore((s) => s.closeWindow);
  const addToast = useToastStore((s) => s.addToast);
  // The polling demo compares two windows side by side — desktop only.
  const smallScreen = useIsSmallScreen();

  const remoteApps = Object.values(entries).filter((e) => e.isRemote && e.remote);
  const visibilityMap = computeWindowVisibility(windows);
  const pausedRemoteCount = remoteApps.filter((e) => {
    const vis = visibilityMap[e.defaultConfig.componentType];
    return vis !== undefined && !vis.visible;
  }).length;

  const [suppressedPolls, setSuppressedPolls] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const currentEntries = Object.values(useAppRegistry.getState().entries).filter(
        (e) => e.isRemote && e.remote,
      );
      const currentVisibility = computeWindowVisibility(
        useWindowStore.getState().windows,
        document.hidden,
      );
      const paused = currentEntries.filter((e) => {
        const vis = currentVisibility[e.defaultConfig.componentType];
        return vis !== undefined && !vis.visible;
      }).length;
      if (paused > 0) {
        setSuppressedPolls((prev) => prev + paused);
      }
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, []);

  const handleOpen = (componentType: string, title: string) => {
    openWindow(componentType, title);
  };

  const handleBreak = (componentType: string, title: string, name: string) => {
    // Poison the container with a dead URL (simulates a stale/redeployed chunk)…
    forceRefreshRemote({ name, entry: CHAOS_MANIFEST_URL });
    markChaos(name);
    // …then reopen a fresh window so the failed load hits the ErrorBoundary.
    const open = useWindowStore.getState().windows.find((w) => w.componentType === componentType);
    if (open) closeWindow(open.id);
    openWindow(componentType, title);
    addToast({
      type: 'warning',
      message: t('inspector.chaosToast', { name: translateAppTitle(t, componentType, title) }),
      duration: 5000,
    });
  };

  const handleHealAll = () => {
    for (const e of remoteApps) {
      if (e.remote) forceRefreshRemote({ name: e.remote.name, entry: e.remote.entry });
    }
    addToast({ type: 'success', message: t('inspector.healToast'), duration: 3000 });
  };

  const registryTone =
    registryStatus === 'ready'
      ? 'bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300'
      : registryStatus === 'degraded'
        ? 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300'
        : 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300';
  const registryLabel =
    registryStatus === 'ready'
      ? t('inspector.statusReady')
      : registryStatus === 'degraded'
        ? t('inspector.statusDegraded')
        : t('inspector.statusLoading');

  return (
    <div className="flex flex-col h-full bg-white dark:bg-neutral-900 overflow-auto text-gray-800 dark:text-neutral-100">
      {/* Header + Tab Bar */}
      <div className="px-5 pt-4 border-b border-gray-200 dark:border-white/10 bg-gray-50/80 dark:bg-neutral-900">
        <div className="flex items-center gap-3 pb-3">
          <div className="w-10 h-10 rounded-xl bg-gray-200/70 dark:bg-white/10 flex items-center justify-center text-gray-700 dark:text-gray-200">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-gray-900 dark:text-white">{t('inspector.title')}</h1>
            <p className="text-xs text-gray-500 dark:text-gray-400">{t('inspector.subtitle')}</p>
          </div>
        </div>

        <div role="tablist" aria-label={t('inspector.title')} className="flex items-center gap-1 -mb-px">
          {(
            [
              { id: 'remotes', label: t('inspector.tabRemotes'), icon: Server },
              { id: 'harness', label: t('inspector.tabHarness'), icon: ShieldCheck },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`inspector-tab-${tab.id}`}
                aria-selected={selected}
                aria-controls={`inspector-panel-${tab.id}`}
                data-testid={`inspector-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-2 text-xs border-b-2 transition-colors ${
                  selected
                    ? 'border-indigo-600 text-indigo-700 font-semibold dark:border-indigo-400 dark:text-indigo-300'
                    : 'border-transparent text-gray-500 hover:text-gray-800 font-medium dark:text-gray-400 dark:hover:text-gray-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div
        role="tabpanel"
        id={`inspector-panel-${activeTab}`}
        aria-labelledby={`inspector-tab-${activeTab}`}
        className="flex-1 p-5 space-y-5"
      >
        {activeTab === 'remotes' && (
          <>
        {/* Top summary — React singleton + registry status + polls suppressed */}
        <div className="grid grid-cols-1 @md:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl border border-gray-200 bg-gray-50 dark:border-white/10 dark:bg-white/5">
            <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
              <Zap className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span className="text-xs font-semibold uppercase tracking-wider">
                {t('inspector.reactSingleton')}
              </span>
            </div>
            <p className="mt-1.5 text-lg font-bold text-gray-900 dark:text-gray-100">React {reactVersion}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{t('inspector.singletonCaption')}</p>
          </div>
          <div className="p-3.5 rounded-xl border border-gray-200 bg-gray-50 dark:border-white/10 dark:bg-white/5">
            <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
              <Server className="w-4 h-4" />
              <span className="text-xs font-semibold uppercase tracking-wider">
                {t('inspector.registryStatus')}
              </span>
            </div>
            <span className={`mt-2 inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${registryTone}`}>
              {registryLabel}
            </span>
          </div>
          <div className="p-3.5 rounded-xl border border-gray-200 bg-gray-50 dark:border-white/10 dark:bg-white/5">
            <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
              <PauseCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span className="text-xs font-semibold uppercase tracking-wider">
                {t('inspector.savedPolls')}
              </span>
            </div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <p
                data-testid="inspector-saved-polls"
                className="text-lg font-bold text-gray-900 dark:text-gray-100 tabular-nums"
              >
                {suppressedPolls}
              </p>
              {pausedRemoteCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-3xs font-semibold bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300 tabular-nums">
                  +{pausedRemoteCount}/5s
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{t('inspector.savedPollsCaption')}</p>
          </div>
        </div>

        {/* 1-Click Guided Demo Scenarios */}
        <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl border border-indigo-200/70 bg-indigo-50/50 dark:border-indigo-500/20 dark:bg-indigo-500/10">
          <button
            type="button"
            onClick={runFaultRecoveryDemo}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 dark:text-red-300 dark:bg-neutral-900/80 dark:border-red-500/30 dark:hover:bg-red-500/15 transition-colors"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            {t('inspector.demoRecovery')}
          </button>
          {!smallScreen && (
            <button
              type="button"
              onClick={runPollingGateDemo}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-indigo-700 bg-white border border-indigo-200 hover:bg-indigo-50 dark:text-indigo-300 dark:bg-neutral-900/80 dark:border-indigo-500/30 dark:hover:bg-indigo-500/15 transition-colors"
            >
              <Layers className="w-3.5 h-3.5" />
              {t('inspector.demoPolling')}
            </button>
          )}
        </div>

        {/* Remotes table */}
        <div className="rounded-xl border border-gray-200 dark:border-white/10 overflow-hidden">
          <div className="flex items-center justify-between px-3 py-2 bg-gray-50 dark:bg-white/5 border-b border-gray-200 dark:border-white/10">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              {t('inspector.colApp')}
            </span>
            <Tooltip label={t('inspector.healAllTitle')}>
              <button
                onClick={handleHealAll}
                className="flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium text-green-700 bg-green-50 hover:bg-green-100 dark:text-green-300 dark:bg-green-500/10 dark:hover:bg-green-500/20 transition-colors"
              >
                <HeartPulse className="w-3.5 h-3.5" />
                {t('inspector.healAll')}
              </button>
            </Tooltip>
          </div>

          {remoteApps.length === 0 ? (
            <div className="px-3 py-6 text-center text-sm text-gray-400 dark:text-gray-500">
              {t('inspector.noRemotes')}
            </div>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-white/5">
              {remoteApps.map((e) => {
                const remote = e.remote!;
                const tele = telemetry[remote.name];
                const status: RemoteStatus = tele?.status ?? 'registered';
                const entry = tele?.entry ?? remote.entry;
                const isDev = (tele?.resolvedFrom ?? (entry.includes('localhost') ? 'dev' : 'prod')) === 'dev';
                const isChaos = tele?.resolvedFrom === 'chaos';
                const title = translateAppTitle(t, e.defaultConfig.componentType, e.defaultConfig.title);
                const vis = visibilityMap[e.defaultConfig.componentType];
                const pollBadge = !vis
                  ? { label: t('inspector.pollClosed'), tone: 'bg-gray-100 text-gray-500 dark:bg-white/10 dark:text-gray-400', state: 'closed' }
                  : vis.visible
                    ? { label: t('inspector.pollActive'), tone: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300', state: 'active' }
                    : vis.reason === 'minimized'
                      ? { label: t('inspector.pollMinimized'), tone: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300', state: 'minimized' }
                      : vis.reason === 'occluded'
                        ? { label: t('inspector.pollOccluded'), tone: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300', state: 'occluded' }
                        : { label: t('inspector.pollBackground'), tone: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300', state: 'background' };

                return (
                  <li key={remote.name} className="px-3 py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm text-gray-800 dark:text-gray-100">{title}</span>
                          <span className="text-3xs font-mono text-gray-400 dark:text-gray-500">
                            {remote.name}/{remote.module}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span
                            className={`px-1 py-0.5 rounded text-3xs font-bold uppercase ${
                              isChaos
                                ? 'bg-red-100 text-red-600 dark:bg-red-500/15 dark:text-red-300'
                                : isDev
                                  ? 'bg-cyan-100 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300'
                                  : 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                            }`}
                          >
                            {isChaos ? 'CHAOS' : isDev ? t('inspector.dev') : t('inspector.prod')}
                          </span>
                          <span className="text-2xs text-gray-500 dark:text-gray-400 font-mono truncate max-w-56" title={entry}>
                            {entry}
                          </span>
                        </div>
                        {tele?.error && (
                          <p className="mt-1 text-2xs text-red-500 dark:text-red-400 truncate max-w-72" title={tele.error}>
                            {tele.error}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-col items-end gap-1 flex-shrink-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            data-testid={`inspector-poll-${e.defaultConfig.componentType}`}
                            data-polling-state={pollBadge.state}
                            className={`px-1.5 py-0.5 rounded-full text-3xs font-semibold ${pollBadge.tone}`}
                          >
                            {pollBadge.label}
                          </span>
                          <span className={`px-1.5 py-0.5 rounded-full text-3xs font-semibold ${STATUS_STYLE[status]}`}>
                            {t(STATUS_LABEL[status])}
                          </span>
                        </div>
                        <span className="text-2xs text-gray-500 dark:text-gray-400 tabular-nums">
                          {tele?.lastLoadMs != null ? `${tele.lastLoadMs}ms` : t('inspector.notLoaded')}
                          <span className="text-gray-300 dark:text-gray-600"> · </span>
                          {t('inspector.colLoads')} {tele?.loadCount ?? 0}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 mt-2">
                      <button
                        onClick={() => handleOpen(e.defaultConfig.componentType, e.defaultConfig.title)}
                        className="flex items-center gap-1 px-2 py-1 rounded-md text-2xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 dark:text-indigo-300 dark:bg-indigo-500/10 dark:hover:bg-indigo-500/20 transition-colors"
                      >
                        <Play className="w-3 h-3" />
                        {t('inspector.openApp')}
                      </button>
                      <Tooltip label={t('inspector.breakTitle')}>
                        <button
                          onClick={() => handleBreak(e.defaultConfig.componentType, e.defaultConfig.title, remote.name)}
                          className="flex items-center gap-1 px-2 py-1 rounded-md text-2xs font-medium text-red-700 bg-red-50 hover:bg-red-100 dark:text-red-300 dark:bg-red-500/10 dark:hover:bg-red-500/20 transition-colors"
                        >
                          <ShieldAlert className="w-3 h-3" />
                          {t('inspector.break')}
                        </button>
                      </Tooltip>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Explainer */}
        <div className="flex gap-2.5 p-3.5 rounded-xl bg-gray-50 border border-gray-200 dark:bg-white/5 dark:border-white/10">
          <AlertTriangle className="w-4 h-4 text-gray-500 dark:text-gray-400 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">{t('inspector.explainer')}</p>
        </div>
          </>
        )}

        {activeTab === 'harness' && <HarnessTab />}
      </div>
    </div>
  );
}
