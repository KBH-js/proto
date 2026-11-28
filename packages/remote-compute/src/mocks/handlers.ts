import { http, HttpResponse } from 'msw';
import * as db from '../data/db';
import type { ServerAction } from '../data/types';

/**
 * MSW REST handlers over the shared in-memory db. Used by the standalone
 * browser worker (src/mocks/browser.ts) and by Vitest (node) contract tests.
 *
 * Patterns are host-agnostic (leading wildcard) so they match regardless of
 * origin — the app fetches root-relative "/api/compute/...". db selectors carry
 * the latency and outage behavior; an armed outage surfaces here as a 503.
 */

type JsonBody = Parameters<typeof HttpResponse.json>[0];

async function ok<T>(fn: () => Promise<T>): Promise<Response> {
  try {
    const data = await fn();
    return HttpResponse.json(data as JsonBody);
  } catch (e) {
    const status = (e as { status?: number }).status ?? 500;
    return HttpResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status });
  }
}

export const handlers = [
  http.get('*/api/compute/servers', () => ok(() => db.listServers())),
  http.get('*/api/compute/flavors', () => ok(() => db.listFlavors())),
  http.get('*/api/compute/hypervisors', () => ok(() => db.listHypervisors())),
  http.get('*/api/compute/servers/:id/volumes', ({ params }) =>
    ok(() => db.listVolumes(String(params.id))),
  ),
  http.get('*/api/compute/summary', () => ok(() => db.getSummary())),
  http.post('*/api/compute/servers/:id/action', async ({ params, request }) => {
    const body = (await request.json().catch(() => ({}))) as { action?: ServerAction };
    const { action } = body;
    if (action !== 'start' && action !== 'stop' && action !== 'reboot') {
      return HttpResponse.json({ error: 'Invalid server action' }, { status: 400 });
    }
    return ok(() => db.performServerAction(String(params.id), action));
  }),
];
