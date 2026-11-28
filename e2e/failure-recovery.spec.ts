import { test, expect, bootDesktop } from './fixtures';

/**
 * Verifies per-window fault isolation and recovery: a broken remote fails into
 * its own frame's ErrorBoundary while the rest of the shell stays live, and
 * Try Again force-re-registers the remote with a fresh lazy wrapper.
 *
 * This spec intentionally produces console errors (chaos.invalid network
 * failure + React boundary logging) — do not assert on console cleanliness.
 */
test('a broken remote fails into its own frame and Try Again recovers it', async ({ page }) => {
  await bootDesktop(page);

  // Break the Network container via the Inspector's chaos demo
  await page.locator('[data-app-icon="inspector"]').click();
  const networkRow = page
    .getByRole('listitem')
    .filter({ hasText: 'remoteNetwork/NetworkApp' });
  await networkRow.getByRole('button', { name: 'Break' }).click();

  // The reopened Network window fails into its per-frame ErrorBoundary
  await expect(page.getByText('Network is currently unavailable')).toBeVisible({
    timeout: 30_000,
  });
  // The rest of the shell is untouched — the Inspector window is still live
  await expect(page.getByRole('button', { name: 'Heal all' })).toBeVisible();

  // Try Again re-registers the healthy entry and swaps a fresh lazy wrapper
  await page.getByRole('button', { name: 'Try Again' }).click();
  await expect(page.getByText('Network Dashboard')).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByText('Network is currently unavailable')).toHaveCount(0);
});
