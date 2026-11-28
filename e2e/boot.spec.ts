import { test as firstRun, expect as baseExpect } from '@playwright/test';
import { test, expect, bootDesktop, windowFrame, PREFS_SEED } from './fixtures';

// Uses the raw Playwright test: seeds prefs (English) but NOT the persisted
// window list, so this spec exercises the first-visit default desktop.
firstRun('first run opens the About window automatically without a tour overlay', async ({ page }) => {
  await page.addInitScript((prefs) => {
    localStorage.setItem('proto-desktop:prefs', prefs);
  }, PREFS_SEED);
  await page.goto('/');

  await baseExpect(page.getByText('KBH-Desktop', { exact: true })).toBeHidden({ timeout: 30_000 });
  await baseExpect(page.getByRole('dialog')).toHaveCount(0);
  await baseExpect(windowFrame(page, 'Byunghoon Kang')).toBeVisible({ timeout: 30_000 });
});

test('boots to a desktop with all apps and a healthy federation tray', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  await bootDesktop(page);

  // 3 local apps + 2 remotes from the runtime catalog
  await expect(page.locator('[data-app-icon]')).toHaveCount(5);
  // Tray status strip proves the manifest resolved and remotes registered
  await expect(page.locator('[data-testid="system-tray"]')).toContainText(
    'Module Federation · 2 remotes',
  );

  expect(consoleErrors).toEqual([]);
});
