import { useCallback, useEffect, useState } from 'react';
import { Gauge, RefreshCw, Package } from 'lucide-react';
import { useFederationStore } from '../../store/federationStore';
import { useTranslation } from '../../i18n';

interface WebVitalsState {
  lcpMs: number | null;
  cls: number | null;
  domInteractiveMs: number | null;
  loadEventMs: number | null;
}

interface ResourceChunkRow {
  name: string;
  basename: string;
  sizeKb: string;
  durationMs: number;
  cached: boolean;
}

interface LayoutShiftEntry extends PerformanceEntry {
  value: number;
  hadRecentInput: boolean;
}

const MF_RESOURCE_PATTERNS = [
  'mf-manifest',
  'remoteEntry',
  'remote-network',
  'remote-compute',
  ':5003',
  ':5004',
  '__federation_',
] as const;

function isFederationResource(url: string): boolean {
  return MF_RESOURCE_PATTERNS.some((pattern) => url.includes(pattern));
}

function extractBasename(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl, window.location.origin);
    const segments = parsed.pathname.split('/').filter(Boolean);
    const last = segments[segments.length - 1];
    return last ? `${parsed.host}/${last}` : parsed.host;
  } catch {
    const clean = rawUrl.split('?')[0];
    const parts = clean.split('/').filter(Boolean);
    return parts[parts.length - 1] ?? rawUrl;
  }
}

function readNavigationVitals(): Pick<WebVitalsState, 'domInteractiveMs' | 'loadEventMs'> {
  if (typeof performance === 'undefined' || typeof performance.getEntriesByType !== 'function') {
    return { domInteractiveMs: null, loadEventMs: null };
  }
  const nav = performance.getEntriesByType('navigation')[0] as
    | PerformanceNavigationTiming
    | undefined;
  if (!nav) {
    return { domInteractiveMs: null, loadEventMs: null };
  }
  return {
    domInteractiveMs: nav.domInteractive > 0 ? Math.round(nav.domInteractive) : null,
    loadEventMs: nav.loadEventEnd > 0 ? Math.round(nav.loadEventEnd) : null,
  };
}

function readFederationChunks(): ResourceChunkRow[] {
  if (typeof performance === 'undefined' || typeof performance.getEntriesByType !== 'function') {
    return [];
  }
  const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
  return resources
    .filter((entry) => isFederationResource(entry.name))
    .map((entry) => {
      const bytes = entry.transferSize > 0 ? entry.transferSize : entry.decodedBodySize;
      const sizeKb = bytes > 0 ? `${(bytes / 1024).toFixed(1)} kB` : '—';
      const cached = entry.transferSize === 0 && entry.decodedBodySize > 0;
      return {
        name: entry.name,
        basename: extractBasename(entry.name),
        sizeKb,
        durationMs: Math.round(entry.duration),
        cached,
      };
    });
}

function metricTone(value: number | null, goodMax: number, warnMax: number): string {
  if (value === null) return 'text-gray-400 dark:text-gray-500';
  if (value <= goodMax) return 'text-emerald-600 dark:text-emerald-400';
  if (value <= warnMax) return 'text-amber-600 dark:text-amber-400';
  return 'text-red-600 dark:text-red-400';
}

export function PerformanceTab() {
  const { t } = useTranslation();
  const remotes = useFederationStore((s) => s.remotes);

  const [vitals, setVitals] = useState<WebVitalsState>(() => ({
    lcpMs: null,
    cls: null,
    ...readNavigationVitals(),
  }));
  const [chunks, setChunks] = useState<ResourceChunkRow[]>(() => readFederationChunks());

  const refresh = useCallback(() => {
    const nav = readNavigationVitals();
    setVitals((prev) => ({ ...prev, ...nav }));
    setChunks(readFederationChunks());
  }, []);

  // Re-read MF resource entries automatically whenever a remote finishes loading.
  useEffect(() => {
    setChunks(readFederationChunks());
  }, [remotes]);

  useEffect(() => {
    if (typeof PerformanceObserver === 'undefined') return;

    const observers: PerformanceObserver[] = [];

    try {
      const lcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const latest = entries[entries.length - 1];
        if (latest) {
          setVitals((prev) => ({ ...prev, lcpMs: Math.round(latest.startTime) }));
        }
      });
      lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });
      observers.push(lcpObserver);
    } catch {
      // Browser/environment does not support largest-contentful-paint
    }

    try {
      let clsTotal = 0;
      const clsObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const shift = entry as LayoutShiftEntry;
          if (!shift.hadRecentInput) {
            clsTotal += shift.value;
          }
        }
        setVitals((prev) => ({ ...prev, cls: Number(clsTotal.toFixed(3)) }));
      });
      clsObserver.observe({ type: 'layout-shift', buffered: true });
      observers.push(clsObserver);
    } catch {
      // Browser/environment does not support layout-shift
    }

    return () => {
      for (const observer of observers) {
        observer.disconnect();
      }
    };
  }, []);

  const vitalCards = [
    {
      id: 'lcp',
      label: 'LCP',
      caption: t('inspector.perfCaptions.lcp'),
      display: vitals.lcpMs !== null ? `${vitals.lcpMs} ms` : '—',
      tone: metricTone(vitals.lcpMs, 2500, 4000),
    },
    {
      id: 'cls',
      label: 'CLS',
      caption: t('inspector.perfCaptions.cls'),
      display: vitals.cls !== null ? vitals.cls.toFixed(3) : '0.000',
      tone: metricTone(vitals.cls ?? 0, 0.1, 0.25),
    },
    {
      id: 'dom-interactive',
      label: 'DOM Interactive',
      caption: t('inspector.perfCaptions.domInteractive'),
      display: vitals.domInteractiveMs !== null ? `${vitals.domInteractiveMs} ms` : '—',
      tone: metricTone(vitals.domInteractiveMs, 1500, 3000),
    },
    {
      id: 'load-event',
      label: 'Load Event',
      caption: t('inspector.perfCaptions.loadEvent'),
      display: vitals.loadEventMs !== null ? `${vitals.loadEventMs} ms` : '—',
      tone: metricTone(vitals.loadEventMs, 2500, 4000),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Section 1: Live Web Vitals */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Gauge className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-sm font-bold text-gray-900 dark:text-white">
              {t('inspector.perfVitals')}
            </h2>
          </div>
          <button
            type="button"
            onClick={refresh}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 dark:text-indigo-300 dark:bg-indigo-500/10 dark:hover:bg-indigo-500/20 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {t('inspector.perfRefresh')}
          </button>
        </div>

        <div className="grid grid-cols-2 @md:grid-cols-4 gap-3">
          {vitalCards.map((card) => (
            <div
              key={card.id}
              data-testid={`perf-vital-${card.id}`}
              className="p-3.5 rounded-xl border border-gray-200 bg-gray-50 dark:border-white/10 dark:bg-white/5"
            >
              <span className="text-3xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                {card.label}
              </span>
              <p className={`mt-1.5 text-lg font-bold tabular-nums ${card.tone}`}>{card.display}</p>
              <p className="text-3xs text-gray-500 dark:text-gray-400 mt-0.5 truncate">
                {card.caption}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: Module Federation Resource Chunks */}
      <section className="rounded-xl border border-gray-200 dark:border-white/10 overflow-hidden">
        <div className="flex items-center justify-between px-3.5 py-2.5 bg-gray-50 dark:bg-white/5 border-b border-gray-200 dark:border-white/10">
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-gray-500 dark:text-gray-400" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-300">
              {t('inspector.perfResources')}
            </h2>
          </div>
          <span className="text-3xs font-mono text-gray-400 dark:text-gray-500 tabular-nums">
            {chunks.length}
          </span>
        </div>

        {chunks.length === 0 ? (
          <div className="px-4 py-6 text-center text-xs text-gray-500 dark:text-gray-400">
            {t('inspector.perfEmpty')}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 dark:border-white/5 text-3xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  <th className="px-3.5 py-2">{t('inspector.perfColResource')}</th>
                  <th className="px-3 py-2 text-right">{t('inspector.perfColSize')}</th>
                  <th className="px-3 py-2 text-right">{t('inspector.perfColDuration')}</th>
                  <th className="px-3.5 py-2 text-right">{t('inspector.perfColCache')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-white/5 text-xs">
                {chunks.map((chunk, index) => (
                  <tr
                    key={`${chunk.name}-${index}`}
                    className="hover:bg-gray-50/70 dark:hover:bg-white/5"
                  >
                    <td
                      className="px-3.5 py-2 font-mono text-2xs text-gray-800 dark:text-gray-200 max-w-64 truncate"
                      title={chunk.name}
                    >
                      {chunk.basename}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-2xs text-gray-600 dark:text-gray-300 tabular-nums whitespace-nowrap">
                      {chunk.sizeKb}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-2xs text-gray-600 dark:text-gray-300 tabular-nums whitespace-nowrap">
                      {chunk.durationMs} ms
                    </td>
                    <td className="px-3.5 py-2 text-right whitespace-nowrap">
                      <span
                        className={`inline-block px-1.5 py-0.5 rounded-full text-3xs font-semibold ${
                          chunk.cached
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                            : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                        }`}
                      >
                        {chunk.cached
                          ? t('inspector.perfTransferCached')
                          : t('inspector.perfTransferNetwork')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
