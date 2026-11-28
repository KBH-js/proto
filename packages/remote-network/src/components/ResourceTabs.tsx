import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { networkApi } from '../data/networkApi';
import type { TFunction } from '../i18n';
import { usePollingGate } from '../polling';
import { StatusBadge } from './StatusBadge';
import { LoadingRows, ErrorState, EmptyState } from './states';

export type ResourceTab = 'routers' | 'fips';

/** Routers table — its own `['routers']` query; cached across tab switches. */
function RoutersTable({ t }: { t: TFunction }) {
  const { refetchInterval } = usePollingGate();
  const q = useQuery({
    queryKey: ['routers'],
    queryFn: networkApi.listRouters,
    refetchInterval,
  });
  if (q.isPending) return <LoadingRows rows={3} />;
  if (q.isError) return <ErrorState onRetry={() => q.refetch()} t={t} />;
  if (q.data.length === 0) return <EmptyState t={t} />;

  return (
    <table className="w-full text-left text-xs">
      <thead className="bg-sunken text-2xs uppercase tracking-wider text-muted">
        <tr>
          <th className="px-3 py-1.5 font-semibold">{t('colName')}</th>
          <th className="px-3 py-1.5 font-semibold">{t('colStatus')}</th>
          <th className="px-3 py-1.5 font-semibold">{t('colHa')}</th>
          <th className="px-3 py-1.5 font-semibold">{t('colExtGateway')}</th>
          <th className="px-3 py-1.5 font-semibold">{t('tenant')}</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {q.data.map((r) => (
          <tr key={r.id} className="text-body">
            <td className="px-3 py-1.5 font-medium">{r.name}</td>
            <td className="px-3 py-1.5">
              <StatusBadge status={r.status} />
            </td>
            <td className="px-3 py-1.5">{r.ha ? '✓' : '—'}</td>
            <td className="px-3 py-1.5 font-mono">{r.externalGateway ?? '—'}</td>
            <td className="px-3 py-1.5 font-mono text-muted">{r.tenant}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Floating IPs table — its own `['floatingIps']` query. */
function FloatingIpsTable({
  t,
  highlightedFloatingIp,
}: {
  t: TFunction;
  highlightedFloatingIp?: string | null;
}) {
  const { refetchInterval } = usePollingGate();
  const q = useQuery({
    queryKey: ['floatingIps'],
    queryFn: networkApi.listFloatingIps,
    refetchInterval,
  });
  if (q.isPending) return <LoadingRows rows={3} />;
  if (q.isError) return <ErrorState onRetry={() => q.refetch()} t={t} />;
  if (q.data.length === 0) return <EmptyState t={t} />;

  return (
    <table className="w-full text-left text-xs">
      <thead className="bg-sunken text-2xs uppercase tracking-wider text-muted">
        <tr>
          <th className="px-3 py-1.5 font-semibold">{t('colFloatingIp')}</th>
          <th className="px-3 py-1.5 font-semibold">{t('colFixedIp')}</th>
          <th className="px-3 py-1.5 font-semibold">{t('colStatus')}</th>
          <th className="px-3 py-1.5 font-semibold">{t('tenant')}</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {q.data.map((f) => {
          const isHighlighted = !!highlightedFloatingIp && f.floatingIp === highlightedFloatingIp;
          return (
            <tr
              key={f.id}
              data-highlighted={isHighlighted ? 'true' : undefined}
              ref={isHighlighted ? (el) => el?.scrollIntoView?.({ block: 'nearest' }) : undefined}
              className={isHighlighted ? 'bg-accent-soft font-semibold text-body' : 'text-body'}
            >
              <td className="px-3 py-1.5 font-mono">{f.floatingIp}</td>
              <td className="px-3 py-1.5 font-mono">
                {f.fixedIp ?? <span className="text-faint">{t('unassociated')}</span>}
              </td>
              <td className="px-3 py-1.5">
                <StatusBadge status={f.status} />
              </td>
              <td className="px-3 py-1.5 font-mono text-muted">{f.tenant}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** Bottom tabbed panel (routers / floating IPs). */
export function ResourceTabs({
  t,
  activeTab,
  onTabChange,
  highlightedFloatingIp,
}: {
  t: TFunction;
  activeTab?: ResourceTab;
  onTabChange?: (tab: ResourceTab) => void;
  highlightedFloatingIp?: string | null;
}) {
  const [internalTab, setInternalTab] = useState<ResourceTab>('routers');
  const tab = activeTab ?? internalTab;
  const setTab = (next: ResourceTab) => {
    setInternalTab(next);
    onTabChange?.(next);
  };

  const tabBtn = (id: ResourceTab, label: string) => (
    <button
      onClick={() => setTab(id)}
      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
        tab === id ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-sunken'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="rounded-xl border border-line bg-panel">
      <div className="flex items-center gap-1 border-b border-line px-2 py-1.5">
        {tabBtn('routers', t('tabRouters'))}
        {tabBtn('fips', t('tabFloatingIps'))}
      </div>
      <div className="max-h-44 overflow-auto">
        {tab === 'routers' ? (
          <RoutersTable t={t} />
        ) : (
          <FloatingIpsTable t={t} highlightedFloatingIp={highlightedFloatingIp} />
        )}
      </div>
    </div>
  );
}
