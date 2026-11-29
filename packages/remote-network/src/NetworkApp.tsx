import { useEffect, useState } from 'react';
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { Link2, Network as NetworkIcon, RefreshCw, Search, X, Zap } from 'lucide-react';
// CSS must be imported by the exposed module so its styles (and the scoped
// design tokens) are injected when the host loads this app via MF.
import './index.css';
import { networkApi } from './data/networkApi';
import { setOutage, isOutage } from './data/db';
import { useT } from './i18n';
import { PollingGateContext, useWindowPollingGate } from './polling';
import { SummaryCards } from './components/SummaryCards';
import { NetworkTable } from './components/NetworkTable';
import { DetailPanel } from './components/DetailPanel';
import { ResourceTabs, type ResourceTab } from './components/ResourceTabs';
import { LoadingRows, ErrorState, EmptyState } from './components/states';

type StatusFilter = 'ALL' | 'ACTIVE' | 'ISSUES';

const ISSUE_STATUSES = new Set(['ERROR', 'DOWN', 'SHUTOFF', 'PAUSED', 'BUILD']);
const SPARKLINE_SERIES = [10, 6, 12, 7, 4, 9, 5, 11];

function sparklinePoints(tick: number): string {
  const len = SPARKLINE_SERIES.length;
  const offset = tick % len;
  return Array.from({ length: len }, (_, i) => {
    const x = Math.round((i / (len - 1)) * 44) + 2;
    const y = SPARKLINE_SERIES[(i + offset) % len];
    return `${x},${y}`;
  }).join(' ');
}

// Remote-internal QueryClient — NOT shared with the host. Each remote owns its
// own cache; only react/react-dom are negotiated as MF singletons.
const queryClient = new QueryClient({
  defaultOptions: {
    // retry:0 — a simulated outage is persistent, so retrying is pointless and
    // only delays the error state. staleTime keeps data cached across views.
    queries: { staleTime: 30_000, retry: 0, refetchOnWindowFocus: false },
  },
});

/**
 * Cloud network dashboard remote.
 *
 * Uses per-resource TanStack Query queries with independent loading/error
 * states, cross-view caching, and a "Simulate outage" toggle to exercise
 * error, retry, and recovery flows.
 */
export default function NetworkApp() {
  return (
    <QueryClientProvider client={queryClient}>
      <Dashboard />
    </QueryClientProvider>
  );
}

function Dashboard() {
  const [outage, setOutageState] = useState(isOutage());
  const gate = useWindowPollingGate('network', outage);
  return (
    <PollingGateContext.Provider value={gate}>
      <DashboardContent outage={outage} setOutageState={setOutageState} gate={gate} />
    </PollingGateContext.Provider>
  );
}

function DashboardContent({
  outage,
  setOutageState,
  gate,
}: {
  outage: boolean;
  setOutageState: (next: boolean) => void;
  gate: ReturnType<typeof useWindowPollingGate>;
}) {
  const { t } = useT();
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [resourceTab, setResourceTab] = useState<ResourceTab>('routers');
  const [linkedContext, setLinkedContext] = useState<{
    resourceType: 'network' | 'floatingIp';
    query: string;
    sourceApp: string;
    timestamp: number;
  } | null>(null);

  useEffect(() => {
    const applyIntent = (intent: NonNullable<Window['__PROTO_PENDING_NAV__']>) => {
      if (intent.targetApp !== 'network') return;
      if (intent.resourceType !== 'network' && intent.resourceType !== 'floatingIp') return;
      setLinkedContext({
        resourceType: intent.resourceType,
        query: intent.query,
        sourceApp: intent.sourceApp,
        timestamp: intent.timestamp,
      });
      if (intent.resourceType === 'floatingIp') {
        setResourceTab('fips');
      }
      if (window.__PROTO_PENDING_NAV__?.timestamp === intent.timestamp) {
        window.__PROTO_PENDING_NAV__ = null;
      }
    };

    if (typeof window === 'undefined') return;

    if (window.__PROTO_PENDING_NAV__?.targetApp === 'network') {
      applyIntent(window.__PROTO_PENDING_NAV__);
    }

    const onNavigate = (event: Event) => {
      const detail = (event as CustomEvent<Window['__PROTO_PENDING_NAV__']>).detail;
      if (detail) applyIntent(detail);
    };

    window.addEventListener('host:navigate-app', onNavigate);
    return () => window.removeEventListener('host:navigate-app', onNavigate);
  }, []);

  const summaryQ = useQuery({
    queryKey: ['summary'],
    queryFn: networkApi.getSummary,
    refetchInterval: gate.refetchInterval,
  });
  const networksQ = useQuery({
    queryKey: ['networks'],
    queryFn: networkApi.listNetworks,
    refetchInterval: gate.refetchInterval,
  });

  // Track successful sync ticks so evaluators can watch polling run / freeze.
  const [syncCount, setSyncCount] = useState(0);
  const [lastUpdatedAt, setLastUpdatedAt] = useState(0);
  if (summaryQ.dataUpdatedAt > 0 && summaryQ.dataUpdatedAt !== lastUpdatedAt) {
    setLastUpdatedAt(summaryQ.dataUpdatedAt);
    setSyncCount((c) => c + 1);
  }

  const toggleOutage = () => {
    const next = !outage;
    setOutage(next);
    setOutageState(next);
    // Reset (not just invalidate) so a FRESH fetch runs: armed → loading → error,
    // disarmed → loading → data. invalidate would keep the stale data on failure,
    // hiding the error state.
    qc.resetQueries();
  };
  const refresh = () => qc.invalidateQueries();

  const networks = networksQ.data ?? [];

  // Auto-select matching network once data loads for a network deep-link intent.
  const [appliedNavTs, setAppliedNavTs] = useState<number | null>(null);
  if (
    linkedContext?.resourceType === 'network' &&
    appliedNavTs !== linkedContext.timestamp &&
    networks.length > 0
  ) {
    setAppliedNavTs(linkedContext.timestamp);
    const match = networks.find((n) => n.name === linkedContext.query);
    if (match) setSelectedId(match.id);
  }

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredNetworks = networks.filter((n) => {
    if (statusFilter === 'ACTIVE' && n.status !== 'ACTIVE') return false;
    if (statusFilter === 'ISSUES' && !ISSUE_STATUSES.has(n.status)) return false;
    if (!normalizedQuery) return true;
    return (
      n.name.toLowerCase().includes(normalizedQuery) ||
      n.tenant.toLowerCase().includes(normalizedQuery) ||
      n.subnets.some((sub) => sub.cidr.toLowerCase().includes(normalizedQuery))
    );
  });
  const defaultNetwork =
    networks.find((n) => n.name === 'tenant-a-net') ??
    networks.find((n) => n.status === 'ACTIVE') ??
    networks[0] ??
    null;
  const selected = (selectedId ? networks.find((n) => n.id === selectedId) : null) ?? defaultNetwork;

  const filterChips: Array<{ id: StatusFilter; label: string }> = [
    { id: 'ALL', label: t('filterAll') },
    { id: 'ACTIVE', label: t('filterActive') },
    { id: 'ISSUES', label: t('filterIssues') },
  ];

  const pollLabel = gate.active
    ? `${t('pollActive')}${syncCount > 0 ? ` #${syncCount}` : ''}`
    : gate.reason === 'occluded'
      ? t('pollPausedOccluded')
      : gate.reason === 'minimized'
        ? t('pollPausedMinimized')
        : gate.reason === 'background'
          ? t('pollPausedBackground')
          : t('pollPausedOutage');

  return (
    // @container: layout responds to the app's own width — required because the
    // shell window resizes independently of the viewport; also correct standalone.
    <div className="remote-network @container flex h-full w-full flex-col overflow-hidden bg-surface font-sans text-body">
      {/* Toolbar */}
      <header className="flex items-center justify-between gap-3 border-b border-line bg-panel px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-accent/15 text-accent">
            <NetworkIcon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className="truncate text-sm font-bold text-body">{t('title')}</h1>
              {/* Seeded DOWN/ERROR resources are intentional (they demo the
                  error states) — label them so 'Critical' health reads as
                  fixture data, not a broken app. */}
              <span className="inline-flex flex-shrink-0 items-center rounded-full bg-warn/15 px-2 py-0.5 text-2xs font-medium text-warn">
                {t('demoData')}
              </span>
            </div>
            <p className="truncate text-2xs text-muted">{t('subtitle')}</p>
          </div>
        </div>
        {/* Button labels collapse to icons below @md so narrow windows keep
            room for the title (each keeps an aria-label). */}
        <div className="flex flex-shrink-0 items-center gap-1.5">
          <div className="inline-flex items-center gap-1.5">
            <svg
              aria-hidden="true"
              viewBox="0 0 48 16"
              data-testid="polling-sparkline"
              data-tick={syncCount}
              className={`hidden h-4 w-12 @sm:block ${gate.active ? 'text-ok' : 'text-warn'}`}
            >
              <polyline
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={sparklinePoints(syncCount)}
              />
            </svg>
            <span
              data-testid="polling-gate-badge"
              data-polling-state={gate.active ? 'active' : gate.reason}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-2xs font-medium tabular-nums ${
                gate.active ? 'bg-ok/15 text-ok' : 'bg-warn/15 text-warn'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  gate.active ? 'bg-ok animate-pulse' : 'bg-warn'
                }`}
              />
              {pollLabel}
            </span>
          </div>
          <button
            onClick={refresh}
            aria-label={t('refresh')}
            className="inline-flex items-center gap-1.5 rounded-md bg-sunken px-2.5 py-1.5 text-xs font-medium text-body transition-colors hover:bg-line"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span className="hidden @md:inline">{t('refresh')}</span>
          </button>
          <button
            onClick={toggleOutage}
            aria-label={outage ? t('outageArmed') : t('simulateOutage')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
              outage ? 'bg-danger/15 text-danger' : 'bg-sunken text-muted hover:bg-line'
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            <span className="hidden @md:inline">{outage ? t('outageArmed') : t('simulateOutage')}</span>
          </button>
        </div>
      </header>

      {/* Summary KPIs */}
      <div className="px-4 pt-3">
        {summaryQ.isPending ? (
          <LoadingRows rows={1} />
        ) : summaryQ.isError ? (
          <div className="rounded-lg bg-danger/10 px-3 py-2 text-xs text-danger">
            {t('errorTitle')}
          </div>
        ) : (
          <SummaryCards summary={summaryQ.data} t={t} />
        )}
      </div>

      {/* Cross-MFE deep-link context banner */}
      {linkedContext && (
        <div className="px-4 pt-2">
          <div
            data-testid="cross-mfe-banner"
            className="flex items-center justify-between gap-2 rounded-lg border border-accent/30 bg-accent-soft px-3 py-1.5 text-xs text-accent"
          >
            <div className="flex min-w-0 items-center gap-1.5">
              <Link2 className="h-3.5 w-3.5 flex-shrink-0" aria-hidden="true" />
              <span className="truncate font-medium">
                {t('openedFromCompute', { query: linkedContext.query })}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setLinkedContext(null)}
              aria-label={t('dismissBanner')}
              className="rounded p-0.5 text-accent transition-colors hover:bg-accent/15"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Master–detail: stacks vertically in narrow windows, side-by-side from
          @2xl (672px of app width); each half keeps its own internal scroll. */}
      <div className="grid min-h-0 flex-1 gap-3 p-4 grid-cols-1 grid-rows-[minmax(0,1fr)_minmax(0,1fr)] @2xl:grid-rows-1 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <section className="flex flex-col overflow-hidden rounded-xl border border-line bg-panel">
          <div className="border-b border-line px-3 py-2 text-2xs font-semibold uppercase tracking-wider text-muted">
            {t('sumNetworks')}
          </div>
          <div className="flex flex-wrap items-center gap-1.5 border-b border-line bg-sunken/50 px-2.5 py-2">
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label={t('searchPlaceholder')}
                placeholder={t('searchPlaceholder')}
                data-testid="search-input"
                className="w-full rounded-md border border-line bg-panel py-1 pl-7 pr-2 text-xs text-body placeholder:text-faint focus:border-accent focus:outline-none"
              />
            </div>
            <div className="flex flex-shrink-0 items-center gap-1" role="group">
              {filterChips.map((chip) => {
                const active = statusFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    aria-pressed={active}
                    data-testid={`filter-${chip.id.toLowerCase()}`}
                    onClick={() => setStatusFilter(chip.id)}
                    className={`rounded-md px-2 py-1 text-2xs font-semibold transition-colors ${
                      active
                        ? 'bg-accent text-white'
                        : 'bg-panel text-muted hover:bg-line hover:text-body'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex-1 overflow-auto">
            {networksQ.isPending ? (
              <LoadingRows />
            ) : networksQ.isError ? (
              <ErrorState onRetry={() => networksQ.refetch()} t={t} />
            ) : filteredNetworks.length === 0 ? (
              <EmptyState t={t} />
            ) : (
              <NetworkTable
                networks={filteredNetworks}
                selectedId={selected?.id ?? null}
                onSelect={setSelectedId}
                t={t}
              />
            )}
          </div>
        </section>

        <section className="flex flex-col overflow-hidden rounded-xl border border-line bg-panel">
          <DetailPanel network={selected} t={t} />
        </section>
      </div>

      {/* Routers / Floating IPs */}
      <div className="px-4 pb-4">
        <ResourceTabs
          t={t}
          activeTab={resourceTab}
          onTabChange={setResourceTab}
          highlightedFloatingIp={
            linkedContext?.resourceType === 'floatingIp' ? linkedContext.query : null
          }
        />
      </div>
    </div>
  );
}
