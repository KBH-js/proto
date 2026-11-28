import { test, expect, bootDesktop, windowFrame } from './fixtures';

/**
 * Verifies the 3-tab Federation Inspector navigation:
 * - Default tab is Remotes & Chaos (preserving existing chaos & polling views).
 * - Harness & Gates tab shows the quality-gate pipeline and live ESLint simulator.
 * - Performance tab surfaces Live Web Vitals and Module Federation resource chunks.
 */
test('Inspector switches across Remotes, Harness & Gates, and Performance tabs', async ({
  page,
}) => {
  await bootDesktop(page);

  await page.locator('[data-app-icon="inspector"]').click();
  const inspectorWin = windowFrame(page, 'Federation Inspector');
  await expect(inspectorWin).toBeVisible();

  const remotesTab = inspectorWin.getByTestId('inspector-tab-remotes');
  const harnessTab = inspectorWin.getByTestId('inspector-tab-harness');
  const perfTab = inspectorWin.getByTestId('inspector-tab-perf');

  // Default active tab is Remotes & Chaos
  await expect(remotesTab).toHaveAttribute('aria-selected', 'true');
  await expect(inspectorWin.getByRole('button', { name: 'Heal all' })).toBeVisible();

  // Switch to Harness & Gates
  await harnessTab.click();
  await expect(harnessTab).toHaveAttribute('aria-selected', 'true');
  await expect(inspectorWin.getByText('Automated Quality-Gate Pipeline')).toBeVisible();

  // Simulator flags the default raw hex preset as blocked
  const simResult = inspectorWin.getByTestId('harness-sim-result');
  await expect(simResult).toHaveAttribute('data-status', 'fail');
  await expect(simResult).toContainText('Blocked (ESLint error)');
  await expect(simResult).toContainText('local/no-raw-colors');

  // Switching to Tailwind arbitrary px preset triggers local/no-raw-px
  await inspectorWin.getByTestId('harness-preset-px').click();
  await expect(simResult).toHaveAttribute('data-status', 'fail');
  await expect(simResult).toContainText('local/no-raw-px');

  // Switching to valid design token preset passes
  await inspectorWin.getByTestId('harness-preset-valid').click();
  await expect(simResult).toHaveAttribute('data-status', 'pass');
  await expect(simResult).toContainText('Pass — adheres to design token rules.');

  // Switch to Performance tab
  await perfTab.click();
  await expect(perfTab).toHaveAttribute('aria-selected', 'true');
  await expect(inspectorWin.getByText('Live Web Vitals')).toBeVisible();
  await expect(inspectorWin.getByText('Module Federation Resource Chunks')).toBeVisible();

  // Switch back to Remotes & Chaos
  await remotesTab.click();
  await expect(remotesTab).toHaveAttribute('aria-selected', 'true');
  await expect(inspectorWin.getByRole('button', { name: 'Heal all' })).toBeVisible();
});
