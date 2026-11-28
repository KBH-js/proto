import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as db from './db';

beforeEach(() => {
  db.resetDb();
  db.setOutage(false);
  db.setLatency(0);
});

afterEach(() => {
  db.resetDb();
});

describe('db selectors', () => {
  it('lists servers, each carrying its addresses', async () => {
    const servers = await db.listServers();
    expect(servers.length).toBeGreaterThan(0);
    expect(servers[0]).toHaveProperty('addresses');
    expect(Array.isArray(servers[0].addresses)).toBe(true);
  });

  it('every server references an existing flavor and hypervisor', async () => {
    const [servers, flavors, hypervisors] = await Promise.all([
      db.listServers(),
      db.listFlavors(),
      db.listHypervisors(),
    ]);
    const flavorIds = new Set(flavors.map((f) => f.id));
    const hosts = new Set(hypervisors.map((h) => h.hostname));
    expect(servers.every((s) => flavorIds.has(s.flavorId))).toBe(true);
    expect(servers.every((s) => hosts.has(s.host))).toBe(true);
  });

  it('returns volumes for a booted server and empty for an unknown id', async () => {
    const servers = await db.listServers();
    const active = servers.find((s) => s.status === 'ACTIVE')!;
    const volumes = await db.listVolumes(active.id);
    expect(volumes.length).toBeGreaterThan(0);
    expect(volumes.some((v) => v.bootable)).toBe(true);
    expect(await db.listVolumes('does-not-exist')).toEqual([]);

    const building = servers.find((s) => s.status === 'BUILD')!;
    expect(await db.listVolumes(building.id)).toEqual([]);
  });

  it('summary aggregates capacity and derives health (dataset has an ERROR server)', async () => {
    const s = await db.getSummary();
    expect(s.servers).toBeGreaterThan(0);
    expect(s.activeServers).toBeLessThanOrEqual(s.servers);
    expect(s.vcpusUsed).toBeLessThanOrEqual(s.vcpusTotal);
    expect(s.memoryMbUsed).toBeLessThanOrEqual(s.memoryMbTotal);
    expect(s.hypervisorsUp).toBeLessThanOrEqual(s.hypervisors);
    expect(s.health).toBe('critical');
  });

  it('rejects with a 503-style error when an outage is armed', async () => {
    db.setOutage(true);
    await expect(db.listServers()).rejects.toThrow(/outage/i);
    await expect(db.getSummary()).rejects.toThrow(/unreachable/i);
  });
});

describe('db mutations (performServerAction)', () => {
  it('stops an ACTIVE server and updates summary activeServers', async () => {
    const before = await db.getSummary();
    const updated = await db.performServerAction('srv-0001', 'stop');
    expect(updated.status).toBe('SHUTOFF');
    expect(updated.powerState).toBe('SHUTDOWN');
    expect(updated.taskState).toBeNull();

    const after = await db.getSummary();
    expect(after.activeServers).toBe(before.activeServers - 1);
  });

  it('starts a SHUTOFF server and restores ACTIVE/RUNNING', async () => {
    const before = await db.getSummary();
    const updated = await db.performServerAction('srv-0006', 'start');
    expect(updated.status).toBe('ACTIVE');
    expect(updated.powerState).toBe('RUNNING');
    expect(updated.taskState).toBeNull();

    const after = await db.getSummary();
    expect(after.activeServers).toBe(before.activeServers + 1);
  });

  it('reboots an ACTIVE server and keeps valid ISO launchedAt', async () => {
    const updated = await db.performServerAction('srv-0001', 'reboot');
    expect(updated.status).toBe('ACTIVE');
    expect(updated.powerState).toBe('RUNNING');
    expect(updated.taskState).toBeNull();
    expect(Number.isNaN(Date.parse(updated.launchedAt))).toBe(false);
  });

  it('rejects with 404 when server does not exist', async () => {
    await expect(db.performServerAction('srv-missing', 'stop')).rejects.toMatchObject({
      status: 404,
    });
  });

  it('rejects with 409 when server is locked', async () => {
    await expect(db.performServerAction('srv-0003', 'stop')).rejects.toMatchObject({
      status: 409,
    });
  });

  it('rejects with 503 when outage is armed without mutating state', async () => {
    db.setOutage(true);
    await expect(db.performServerAction('srv-0001', 'stop')).rejects.toMatchObject({
      status: 503,
    });
    db.setOutage(false);
    const list = await db.listServers();
    expect(list.find((s) => s.id === 'srv-0001')?.status).toBe('ACTIVE');
  });

  it('resetDb restores pristine seed state', async () => {
    await db.performServerAction('srv-0001', 'stop');
    db.resetDb();
    const list = await db.listServers();
    expect(list.find((s) => s.id === 'srv-0001')?.status).toBe('ACTIVE');
  });
});
