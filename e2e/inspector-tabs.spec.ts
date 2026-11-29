import { test, expect, bootDesktop, windowFrame } from './fixtures';

/**
 * Verifies the 2-tab Federation Inspector navigation:
 * - Default tab is Remotes & Chaos (preserving existing chaos & polling views).
 * - Harness & Gates tab shows the quality-gate pipeline.
 */
test('Inspector switches between Remotes and Harness & Gates tabs', async ({ page }) => {
  await bootDesktop(page);

  await page.locator('[data-app-icon="inspector"]').click();
  const inspectorWin = windowFrame(page, 'Federation Inspector');
  await expect(inspectorWin).toBeVisible();

  const remotesTab = inspectorWin.getByTestId('inspector-tab-remotes');
  const harnessTab = inspectorWin.getByTestId('inspector-tab-harness');

  // Default active tab is Remotes & Chaos
  await expect(remotesTab).toHaveAttribute('aria-selected', 'true');
  await expect(inspectorWin.getByRole('button', { name: 'Heal all' })).toBeVisible();

  // Switch to Harness & Gates
  await harnessTab.click();
  await expect(harnessTab).toHaveAttribute('aria-selected', 'true');
  await expect(inspectorWin.getByText('Automated Quality-Gate Pipeline')).toBeVisible();

  // Switch back to Remotes & Chaos
  await remotesTab.click();
  await expect(remotesTab).toHaveAttribute('aria-selected', 'true');
  await expect(inspectorWin.getByRole('button', { name: 'Heal all' })).toBeVisible();
});
