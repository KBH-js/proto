import { test, expect, bootDesktop, windowFrame } from './fixtures';

test('opens command palette with Ctrl+K, filters Inspector, and launches via Enter', async ({
  page,
}) => {
  await bootDesktop(page);

  await page.keyboard.press('Control+k');
  const input = page.getByTestId('command-palette-input');
  await expect(input).toBeVisible();
  await expect(input).toBeFocused();

  await page.keyboard.type('Inspector');
  await page.keyboard.press('Enter');

  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(windowFrame(page, 'Federation Inspector')).toBeVisible();
});

test('closes command palette with Escape', async ({ page }) => {
  await bootDesktop(page);

  await page.keyboard.press('Control+k');
  await expect(page.getByTestId('command-palette-input')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(1);

  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
