import { test, expect, bootDesktop, windowFrame } from './fixtures';

test('deep-links from Compute network address to Network detail panel', async ({ page }) => {
  await bootDesktop(page);

  await page.locator('[data-app-icon="compute"]').click();
  const compWin = windowFrame(page, 'Compute Dashboard');
  await expect(compWin).toBeVisible({ timeout: 30_000 });

  await compWin.getByRole('button', { name: /web-a-01/ }).click();
  const netLink = compWin.getByTestId('jump-network-tenant-a-net');
  await expect(netLink).toBeVisible();
  await netLink.click();

  const netWin = windowFrame(page, 'Network Dashboard');
  await expect(netWin).toBeVisible({ timeout: 30_000 });

  const banner = netWin.getByTestId('cross-mfe-banner');
  await expect(banner).toBeVisible();
  await expect(banner).toContainText('tenant-a-net');

  await expect(netWin.getByText('192.168.10.0/24', { exact: true })).toBeVisible();
});

test('deep-links from Compute floating IP to Network Floating IPs tab with highlighted row', async ({
  page,
}) => {
  await bootDesktop(page);

  await page.locator('[data-app-icon="compute"]').click();
  const compWin = windowFrame(page, 'Compute Dashboard');
  await expect(compWin).toBeVisible({ timeout: 30_000 });

  await compWin.getByRole('button', { name: /web-a-01/ }).click();
  const fipLink = compWin.getByTestId('jump-fip-203.0.113.10');
  await expect(fipLink).toBeVisible();
  await fipLink.click();

  const netWin = windowFrame(page, 'Network Dashboard');
  await expect(netWin).toBeVisible({ timeout: 30_000 });

  const banner = netWin.getByTestId('cross-mfe-banner');
  await expect(banner).toBeVisible();
  await expect(banner).toContainText('203.0.113.10');

  const highlightedRow = netWin.locator('tr[data-highlighted="true"]');
  await expect(highlightedRow).toBeVisible();
  await expect(highlightedRow).toContainText('203.0.113.10');
});
