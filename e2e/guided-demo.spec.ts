import { test, expect, bootDesktop, windowFrame } from './fixtures';

/**
 * Verifies the 1-Click Guided Demo Scenarios in Federation Inspector:
 * 1. Fault recovery demo poisons Network on the right while keeping Inspector
 *    live on the left, and Try Again restores the Network Dashboard.
 * 2. Polling gate demo stacks Network over Compute on the left while placing
 *    Inspector on the right, pausing Compute polling (occluded) while Network
 *    stays active.
 */
test('1-click fault recovery demo injects a Network fault and recovers via Try Again', async ({
  page,
}) => {
  await bootDesktop(page);

  await page.locator('[data-app-icon="inspector"]').click();
  const inspectorWin = windowFrame(page, 'Federation Inspector');
  await expect(inspectorWin).toBeVisible();

  await inspectorWin.getByRole('button', { name: '1-Click fault recovery demo' }).click();

  await expect(page.getByText('Network is currently unavailable')).toBeVisible({
    timeout: 30_000,
  });
  await expect(inspectorWin).toBeVisible();
  await expect(inspectorWin.getByRole('button', { name: 'Heal all' })).toBeVisible();

  await page.getByRole('button', { name: 'Try Again' }).click();
  await expect(page.getByText('Network Dashboard')).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByText('Network is currently unavailable')).toHaveCount(0);
});

test('1-click polling gate demo occludes Compute behind Network while Inspector stays visible', async ({
  page,
}) => {
  await bootDesktop(page);

  await page.locator('[data-app-icon="inspector"]').click();
  const inspectorWin = windowFrame(page, 'Federation Inspector');
  await expect(inspectorWin).toBeVisible();

  await inspectorWin.getByRole('button', { name: '1-Click polling gate demo' }).click();

  await expect(inspectorWin.getByTestId('inspector-poll-compute')).toHaveAttribute(
    'data-polling-state',
    'occluded',
  );
  await expect(inspectorWin.getByTestId('inspector-poll-network')).toHaveAttribute(
    'data-polling-state',
    'active',
  );
});
