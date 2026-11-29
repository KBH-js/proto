import { test, expect, bootDesktop, windowFrame } from './fixtures';

test('navigating to /?view=reader opens ReaderLayout without desktop chrome and switches back to desktop', async ({
  page,
}) => {
  await page.goto('/?view=reader');

  await expect(page.getByText('Byunghoon Kang', { exact: true })).toBeVisible({ timeout: 30_000 });
  const switchButton = page.getByRole('button', { name: 'Switch to Interactive Desktop' });
  await expect(switchButton).toBeVisible();
  await expect(page.locator('[data-testid="system-tray"]')).toHaveCount(0);
  await expect(page.locator('[data-app-icon]')).toHaveCount(0);

  await switchButton.click();

  await expect(page.locator('[data-testid="system-tray"]')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('[data-app-icon="network"]')).toBeVisible({ timeout: 30_000 });
  expect(new URL(page.url()).searchParams.has('view')).toBe(false);
});

test('navigating to /?app=resume opens the Resume window automatically', async ({ page }) => {
  await page.goto('/?app=resume');

  await expect(page.getByText('KBH-Desktop', { exact: true })).toBeHidden({ timeout: 30_000 });
  await expect(windowFrame(page, 'Resume.pdf')).toBeVisible({ timeout: 30_000 });
});

test('clicking Simple web view in the desktop taskbar switches to ReaderLayout', async ({
  page,
}) => {
  await bootDesktop(page);

  await page.getByTestId('system-tray').getByRole('button', { name: 'Simple web view' }).click();

  await expect(page.getByText('Byunghoon Kang', { exact: true })).toBeVisible({ timeout: 10_000 });
  await expect(
    page.getByRole('button', { name: 'Switch to Interactive Desktop' }),
  ).toBeVisible();
  await expect(page.locator('[data-testid="system-tray"]')).toHaveCount(0);
});

test('narrow mobile viewports default to ReaderLayout and can switch to desktop', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  await expect(page.getByTestId('reader-layout')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('Byunghoon Kang', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Switch to Interactive Desktop' }).click();
  await expect(page.locator('[data-testid="system-tray"]')).toBeVisible({ timeout: 30_000 });
});
