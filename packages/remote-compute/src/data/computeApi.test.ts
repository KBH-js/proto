// @vitest-environment node
// Node env (like src/federation/catalog.test.ts): MSW + undici fetch are
// reliable here, whereas happy-dom's Response locks its stream under MSW.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { server } from '../../../../src/test/msw/server';
import { handlers as computeHandlers } from '../mocks/handlers';
import { fetchJson, computeApi } from './computeApi';
import type { Server, ComputeSummary } from './types';
import * as db from './db';

beforeEach(() => {
  db.resetDb();
  db.setOutage(false);
  db.setLatency(0);
  server.use(...computeHandlers); // added atop the shared server; reset each test
});

afterEach(() => {
  db.resetDb();
  delete (globalThis as { window?: unknown }).window;
});

describe('computeApi REST contract (MSW)', () => {
  it('fetchJson parses the mocked /servers endpoint', async () => {
    const servers = await fetchJson<Server[]>('/servers');
    expect(servers.length).toBeGreaterThan(0);
    expect(servers[0].id).toMatch(/^srv-/);
  });

  it('fetchJson throws when the endpoint returns a 503 (armed outage)', async () => {
    db.setOutage(true);
    await expect(fetchJson('/servers')).rejects.toThrow(/HTTP 503/);
  });

  it('facade uses the in-memory transport when MSW is inactive', async () => {
    // No window flag → mswActive() is false → reads db directly.
    const summary = await computeApi.getSummary();
    expect(summary).toHaveProperty('servers');
  });

  it('facade routes through fetch/MSW when __PROTO_COMPUTE_MSW__ is set', async () => {
    (globalThis as { window?: unknown }).window = { __PROTO_COMPUTE_MSW__: true };
    const summary: ComputeSummary = await computeApi.getSummary();
    expect(summary.health).toBe('critical');
    expect(summary.hypervisors).toBeGreaterThan(0);
  });

  it('performAction executes stop/start/reboot through MSW POST endpoint', async () => {
    (globalThis as { window?: unknown }).window = { __PROTO_COMPUTE_MSW__: true };

    const stopped = await computeApi.performAction('srv-0001', 'stop');
    expect(stopped.status).toBe('SHUTOFF');
    expect(stopped.powerState).toBe('SHUTDOWN');

    const started = await computeApi.performAction('srv-0001', 'start');
    expect(started.status).toBe('ACTIVE');
    expect(started.powerState).toBe('RUNNING');

    const rebooted = await computeApi.performAction('srv-0001', 'reboot');
    expect(rebooted.status).toBe('ACTIVE');
    expect(Number.isNaN(Date.parse(rebooted.launchedAt))).toBe(false);
  });

  it('performAction surfaces 409 for locked instances and 404 for missing ones via MSW', async () => {
    (globalThis as { window?: unknown }).window = { __PROTO_COMPUTE_MSW__: true };
    await expect(computeApi.performAction('srv-0003', 'stop')).rejects.toThrow(/HTTP 409/);
    await expect(computeApi.performAction('srv-9999', 'stop')).rejects.toThrow(/HTTP 404/);
  });

  it('performAction rejects with HTTP 503 during outage and leaves server unchanged for rollback', async () => {
    (globalThis as { window?: unknown }).window = { __PROTO_COMPUTE_MSW__: true };
    db.setOutage(true);
    await expect(computeApi.performAction('srv-0001', 'stop')).rejects.toThrow(/HTTP 503/);

    db.setOutage(false);
    const servers = await computeApi.listServers();
    expect(servers.find((s) => s.id === 'srv-0001')?.status).toBe('ACTIVE');
  });
});
