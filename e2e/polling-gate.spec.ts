import { test, expect, bootDesktop, windowFrame } from './fixtures';

test('pauses 5s polling when occluded or minimized and resumes when visible', async ({ page }) => {
  await bootDesktop(page);

  // Open Network: alone on screen → polling gate is active
  await page.locator('[data-app-icon="network"]').click();
  const netWin = windowFrame(page, 'Network Dashboard');
  await expect(netWin).toBeVisible({ timeout: 30_000 });
  const netBadge = netWin.getByTestId('polling-gate-badge');
  await expect(netBadge).toHaveAttribute('data-polling-state', 'active');

  // Open Compute on top (default cascade covers >85% of Network) → Network pauses as occluded
  await page.locator('[data-app-icon="compute"]').click();
  const compWin = windowFrame(page, 'Compute Dashboard');
  await expect(compWin).toBeVisible({ timeout: 30_000 });
  await expect(compWin.getByTestId('polling-gate-badge')).toHaveAttribute(
    'data-polling-state',
    'active',
  );
  await expect(netBadge).toHaveAttribute('data-polling-state', 'occluded');

  // Minimize Compute → Network is uncovered again and resumes polling
  await compWin.getByRole('button', { name: 'Minimize window' }).click();
  await expect(compWin).toBeHidden();
  await expect(netBadge).toHaveAttribute('data-polling-state', 'active');

  // Open Inspector → reflects both live gates (Compute minimized, Network occluded behind Inspector)
  await page.locator('[data-app-icon="inspector"]').click();
  const inspectorWin = windowFrame(page, 'Federation Inspector');
  await expect(inspectorWin).toBeVisible();
  await expect(inspectorWin.getByTestId('inspector-poll-compute')).toHaveAttribute(
    'data-polling-state',
    'minimized',
  );
  await expect(inspectorWin.getByTestId('inspector-poll-network')).toHaveAttribute(
    'data-polling-state',
    'occluded',
  );
});
