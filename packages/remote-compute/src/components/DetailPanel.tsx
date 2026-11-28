import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ArrowUpRight, Play, RotateCw, Square, X } from 'lucide-react';
import { computeApi } from '../data/computeApi';
import type { Server, ServerAction } from '../data/types';
import type { TFunction } from '../i18n';
import { usePollingGate } from '../polling';
import { StatusBadge } from './StatusBadge';
import { LoadingRows, ErrorState, EmptyState } from './states';

function applyOptimisticAction(server: Server, action: ServerAction): Server {
  if (action === 'stop') {
    return { ...server, status: 'SHUTOFF', powerState: 'SHUTDOWN', taskState: null };
  }
  return { ...server, status: 'ACTIVE', powerState: 'RUNNING', taskState: null };
}

/**
 * Detail for the selected instance: spec, its addresses, and its volume
 * attachments. Volumes come from their own `['volumes', id]` query — switching
 * instances refetches only the volumes (summary/servers stay cached), and
 * revisiting an instance is instant from cache. Flavors share the `['flavors']`
 * cache with the bottom tab.
 */
export function DetailPanel({ server, t }: { server: Server | null; t: TFunction }) {
  const { refetchInterval } = usePollingGate();
  const qc = useQueryClient();
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [lastServerId, setLastServerId] = useState<string | null>(server?.id ?? null);

  if ((server?.id ?? null) !== lastServerId) {
    setLastServerId(server?.id ?? null);
    setMutationError(null);
  }

  const actionMutation = useMutation({
    mutationFn: ({ serverId, action }: { serverId: string; action: ServerAction }) =>
      computeApi.performAction(serverId, action),
    onMutate: async ({ serverId, action }) => {
      setMutationError(null);
      await qc.cancelQueries({ queryKey: ['servers'] });
      const previousServers = qc.getQueryData<Server[]>(['servers']);
      qc.setQueryData<Server[]>(['servers'], (old) =>
        old?.map((s) => (s.id === serverId ? applyOptimisticAction(s, action) : s)),
      );
      return { previousServers };
    },
    onError: (_err, _vars, context) => {
      if (context?.previousServers) {
        qc.setQueryData<Server[]>(['servers'], context.previousServers);
      }
      setMutationError(t('actionRollbackError'));
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['servers'] });
      void qc.invalidateQueries({ queryKey: ['summary'] });
    },
  });

  const volumesQ = useQuery({
    queryKey: ['volumes', server?.id],
    queryFn: () => computeApi.listVolumes(server!.id),
    enabled: !!server,
    refetchInterval,
  });
  const flavorsQ = useQuery({
    queryKey: ['flavors'],
    queryFn: computeApi.listFlavors,
    enabled: !!server,
    refetchInterval,
  });

  if (!server) {
    return (
      <div className="grid h-full place-items-center p-6 text-center text-sm text-muted">
        {t('selectPrompt')}
      </div>
    );
  }

  const hasHostBridge = typeof window !== 'undefined' && Boolean(window.__PROTO_HOST_BRIDGE__);
  const actionsDisabled = server.locked || actionMutation.isPending;
  const lockedTitle = server.locked ? t('actionLockedTip') : undefined;
  const showStart = server.status === 'SHUTOFF' || server.status === 'PAUSED';
  const showStopAndReboot = server.status === 'ACTIVE';

  const triggerAction = (action: ServerAction) => {
    actionMutation.mutate({ serverId: server.id, action });
  };

  const navigateToNetwork = (resourceType: 'network' | 'floatingIp', query: string) => {
    window.dispatchEvent(
      new CustomEvent('host:request-navigate', {
        detail: {
          targetApp: 'network',
          resourceType,
          query,
          sourceApp: 'compute',
          timestamp: Date.now(),
        },
      }),
    );
  };

  const flavor = flavorsQ.data?.find((f) => f.id === server.flavorId);
  const spec: Array<{ label: string; value: React.ReactNode; mono?: boolean }> = [
    {
      label: t('specFlavor'),
      value: flavor
        ? `${flavor.name} — ${flavor.vcpus} vCPU · ${Math.round(flavor.ramMb / 1024)} GiB · ${flavor.diskGb} GiB`
        : '—',
    },
    { label: t('specImage'), value: server.imageName, mono: true },
    { label: t('specHost'), value: server.host, mono: true },
    { label: t('specAz'), value: server.availabilityZone, mono: true },
    { label: t('specPower'), value: <StatusBadge status={server.powerState} /> },
    { label: t('specKeypair'), value: server.keyName ?? '—', mono: true },
    { label: t('specLaunched'), value: server.launchedAt.slice(0, 10), mono: true },
    { label: t('tenant'), value: server.tenant, mono: true },
  ];

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-semibold text-body">{server.name}</span>
            <StatusBadge status={server.status} />
          </div>
          <span className="font-mono text-2xs text-muted">
            {server.tenant} · {server.host}
          </span>
        </div>
        {(showStart || showStopAndReboot) && (
          <div className="flex flex-shrink-0 items-center gap-1.5">
            {showStart && (
              <button
                type="button"
                data-testid="action-start"
                disabled={actionsDisabled}
                title={lockedTitle}
                onClick={() => triggerAction('start')}
                className="inline-flex items-center gap-1 rounded-md bg-ok/15 px-2 py-1 text-2xs font-semibold text-ok transition-colors hover:bg-ok/25 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Play className="h-3 w-3" aria-hidden="true" />
                {t('actionStart')}
              </button>
            )}
            {showStopAndReboot && (
              <>
                <button
                  type="button"
                  data-testid="action-stop"
                  disabled={actionsDisabled}
                  title={lockedTitle}
                  onClick={() => triggerAction('stop')}
                  className="inline-flex items-center gap-1 rounded-md bg-danger/15 px-2 py-1 text-2xs font-semibold text-danger transition-colors hover:bg-danger/25 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Square className="h-3 w-3" aria-hidden="true" />
                  {t('actionStop')}
                </button>
                <button
                  type="button"
                  data-testid="action-reboot"
                  disabled={actionsDisabled}
                  title={lockedTitle}
                  onClick={() => triggerAction('reboot')}
                  className="inline-flex items-center gap-1 rounded-md bg-sunken px-2 py-1 text-2xs font-semibold text-body transition-colors hover:bg-line disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RotateCw className="h-3 w-3" aria-hidden="true" />
                  {t('actionReboot')}
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Inline mutation rollback banner */}
      {mutationError && (
        <div
          role="alert"
          data-testid="mutation-error"
          className="flex items-center justify-between gap-2 border-b border-danger/30 bg-danger/10 px-3 py-1.5 text-xs text-danger"
        >
          <div className="flex min-w-0 items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0" aria-hidden="true" />
            <span className="truncate">{mutationError}</span>
          </div>
          <button
            type="button"
            onClick={() => setMutationError(null)}
            aria-label={t('dismissBanner')}
            className="rounded p-0.5 text-danger transition-colors hover:bg-danger/15"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="flex-1 overflow-auto p-3 space-y-4">
        {/* Spec */}
        <section>
          <h3 className="mb-1.5 text-2xs font-semibold uppercase tracking-wider text-muted">
            {t('detailSpec')}
          </h3>
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-lg border border-line p-2.5">
            {spec.map((row) => (
              <div key={row.label} className="min-w-0">
                <div className="text-2xs font-semibold uppercase tracking-wider text-faint">
                  {row.label}
                </div>
                <div className={`truncate text-xs text-body ${row.mono ? 'font-mono' : ''}`}>
                  {row.value}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Addresses */}
        <section>
          <h3 className="mb-1.5 text-2xs font-semibold uppercase tracking-wider text-muted">
            {t('detailAddresses')}
          </h3>
          {server.addresses.length === 0 ? (
            <p className="text-xs text-faint">{t('empty')}</p>
          ) : (
            <div className="overflow-hidden rounded-lg border border-line">
              <table className="w-full text-left text-xs">
                <thead className="bg-sunken text-2xs uppercase tracking-wider text-muted">
                  <tr>
                    <th className="px-2 py-1.5 font-semibold">{t('colNetwork')}</th>
                    <th className="px-2 py-1.5 font-semibold">{t('colIp')}</th>
                    <th className="px-2 py-1.5 font-semibold">{t('colType')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {server.addresses.map((a) => (
                    <tr key={`${a.network}-${a.ip}`} className="text-body">
                      <td className="px-2 py-1.5 font-mono">
                        {hasHostBridge ? (
                          <button
                            type="button"
                            data-testid={`jump-network-${a.network}`}
                            title={t('openInNetwork')}
                            onClick={() => navigateToNetwork('network', a.network)}
                            className="text-accent hover:underline inline-flex items-center gap-1"
                          >
                            <span>{a.network}</span>
                            <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                          </button>
                        ) : (
                          a.network
                        )}
                      </td>
                      <td className="px-2 py-1.5 font-mono">
                        {hasHostBridge && a.type === 'floating' ? (
                          <button
                            type="button"
                            data-testid={`jump-fip-${a.ip}`}
                            title={t('openInNetwork')}
                            onClick={() => navigateToNetwork('floatingIp', a.ip)}
                            className="text-accent hover:underline inline-flex items-center gap-1"
                          >
                            <span>{a.ip}</span>
                            <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                          </button>
                        ) : (
                          a.ip
                        )}
                      </td>
                      <td className="px-2 py-1.5">
                        {a.type === 'floating' ? t('typeFloating') : t('typeFixed')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Volumes */}
        <section>
          <h3 className="mb-1.5 text-2xs font-semibold uppercase tracking-wider text-muted">
            {t('detailVolumes')}
          </h3>
          {volumesQ.isPending ? (
            <LoadingRows rows={2} />
          ) : volumesQ.isError ? (
            <ErrorState onRetry={() => volumesQ.refetch()} t={t} />
          ) : volumesQ.data.length === 0 ? (
            <EmptyState t={t} />
          ) : (
            <div className="overflow-hidden rounded-lg border border-line">
              <table className="w-full text-left text-xs">
                <thead className="bg-sunken text-2xs uppercase tracking-wider text-muted">
                  <tr>
                    <th className="px-2 py-1.5 font-semibold">{t('colDevice')}</th>
                    <th className="px-2 py-1.5 font-semibold">{t('colVolumeName')}</th>
                    <th className="px-2 py-1.5 font-semibold">{t('colSize')}</th>
                    <th className="px-2 py-1.5 font-semibold">{t('colBootable')}</th>
                    <th className="px-2 py-1.5 font-semibold">{t('colStatus')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {volumesQ.data.map((v) => (
                    <tr key={v.id} className="text-body">
                      <td className="px-2 py-1.5 font-mono">{v.device}</td>
                      <td className="px-2 py-1.5 font-mono">{v.volumeName}</td>
                      <td className="px-2 py-1.5 font-mono">{v.sizeGb} GiB</td>
                      <td className="px-2 py-1.5">{v.bootable ? '✓' : '—'}</td>
                      <td className="px-2 py-1.5">
                        <StatusBadge status={v.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
