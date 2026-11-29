import { test, expect, bootDesktop, windowFrame } from './fixtures';

test('loads the Network remote through the Module Federation runtime', async ({ page }) => {
  await bootDesktop(page);

  await page.locator('[data-app-icon="network"]').click();

  // Title bar carries the remote badge (dev entry → MFE:DEV)
  const win = windowFrame(page, 'MFE:DEV');
  await expect(win).toBeVisible({ timeout: 30_000 });

  // The exposed module actually rendered — not just the frame
  await expect(win.getByText('Network Dashboard')).toBeVisible({ timeout: 30_000 });

  // Load telemetry surfaces as a toast
  await expect(page.getByText(/loaded in \d+ms/)).toBeVisible();
});

test('keeps semantic styles intact across both Network and Compute when loaded together', async ({
  page,
}) => {
  await bootDesktop(page);

  await page.locator('[data-app-icon="network"]').click();
  await expect(windowFrame(page, 'Network Dashboard')).toBeVisible({ timeout: 30_000 });

  await page.locator('[data-app-icon="compute"]').click();
  await expect(windowFrame(page, 'Compute Dashboard')).toBeVisible({ timeout: 30_000 });

  const darkStyles = await page.evaluate(() => {
    // `.remote-*` is a `display: contents` scope wrapper; the styled root is its child.
    const net = document.querySelector('.remote-network > div');
    const cmp = document.querySelector('.remote-compute > div');
    const hostAccent = document.querySelector('[data-testid="system-tray"] .text-accent');
    const netCs = net ? getComputedStyle(net) : null;
    const cmpCs = cmp ? getComputedStyle(cmp) : null;
    const hostCs = hostAccent ? getComputedStyle(hostAccent) : null;
    return {
      netBg: netCs?.backgroundColor,
      netColor: netCs?.color,
      netAccent: netCs?.getPropertyValue('--remote-accent').trim(),
      cmpBg: cmpCs?.backgroundColor,
      cmpColor: cmpCs?.color,
      cmpAccent: cmpCs?.getPropertyValue('--remote-accent').trim(),
      hostAccentColor: hostCs?.color,
    };
  });

  const parseChannels = (cssColor: string | undefined): number[] =>
    (cssColor?.match(/\d+/g) ?? []).map(Number);

  // Neither remote collapses to transparent/black when both stylesheets share <head>
  expect(parseChannels(darkStyles.netBg)).toEqual([15, 23, 42]);
  expect(parseChannels(darkStyles.netColor)).toEqual([226, 232, 240]);
  expect(parseChannels(darkStyles.cmpBg)).toEqual([15, 23, 42]);
  expect(parseChannels(darkStyles.cmpColor)).toEqual([226, 232, 240]);
  // Each remote keeps its distinct domain accent (indigo vs violet)
  expect(darkStyles.netAccent).toBe('129 140 248');
  expect(darkStyles.cmpAccent).toBe('167 139 250');
  // Host shell accent fallback stays intact outside remote roots
  expect(parseChannels(darkStyles.hostAccentColor)).toEqual([10, 132, 255]);

  // Remote utilities are scoped to their own subtree, so a remote's `.hidden`
  // must not override the host's responsive variants (`hidden md:flex`).
  await expect(
    page.getByTestId('system-tray').getByRole('button', { name: /Module Federation/ }),
  ).toBeVisible();
});
