import { test, expect, bootDesktop, windowFrame } from './fixtures';

test('performs compute power actions (Stop -> SHUTOFF -> Start -> ACTIVE) with optimistic updates', async ({
  page,
}) => {
  await bootDesktop(page);

  await page.locator('[data-app-icon="compute"]').click();
  const compWin = windowFrame(page, 'Compute Dashboard');
  await expect(compWin).toBeVisible({ timeout: 30_000 });

  const webRow = compWin.getByRole('button', { name: /web-a-01/ });
  await expect(webRow).toBeVisible({ timeout: 15_000 });
  await webRow.click();
  await expect(webRow).toHaveAttribute('aria-current', 'true');
  await expect(webRow).toContainText('ACTIVE');

  const stopBtn = compWin.getByTestId('action-stop');
  await expect(stopBtn).toBeVisible();
  await stopBtn.click();

  await expect(webRow).toContainText('SHUTOFF');
  const startBtn = compWin.getByTestId('action-start');
  await expect(startBtn).toBeVisible();
  await startBtn.click();

  await expect(webRow).toContainText('ACTIVE');
  await expect(compWin.getByTestId('action-stop')).toBeVisible();
});

test('filters compute instances by search query and ISSUES status chip', async ({ page }) => {
  await bootDesktop(page);

  await page.locator('[data-app-icon="compute"]').click();
  const compWin = windowFrame(page, 'Compute Dashboard');
  await expect(compWin).toBeVisible({ timeout: 30_000 });

  const webRow = compWin.getByRole('button', { name: /web-a-01/ });
  const dbRow = compWin.getByRole('button', { name: /db-a-01/ });
  const legacyRow = compWin.getByRole('button', { name: /legacy-app-01/ });
  await expect(webRow).toBeVisible({ timeout: 15_000 });

  // Search narrows list to db-a-01
  const searchInput = compWin.getByRole('searchbox');
  await searchInput.fill('db-a-01');
  await expect(dbRow).toBeVisible();
  await expect(webRow).toBeHidden();

  // Clear search and apply ISSUES filter → shows legacy-app-01, hides ACTIVE web-a-01
  await searchInput.fill('');
  await compWin.getByTestId('filter-issues').click();
  await expect(legacyRow).toBeVisible();
  await expect(webRow).toBeHidden();

  // Reset back to ALL
  await compWin.getByTestId('filter-all').click();
  await expect(webRow).toBeVisible();
});
