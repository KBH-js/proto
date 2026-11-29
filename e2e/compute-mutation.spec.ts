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
