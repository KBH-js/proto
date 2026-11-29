import { test, expect, bootDesktop } from './fixtures';

test('theme toggle flips the dark class on the shell root', async ({ page }) => {
  await bootDesktop(page);

  // WindowManagerLayout scopes Tailwind dark variants via a `dark` class
  // on the shell root — not on <html>.
  const shellRoot = page.locator('div.w-screen.h-screen');
  await expect(shellRoot).toHaveClass(/\bdark\b/);

  await page.getByRole('button', { name: 'Switch to light mode' }).click();

  await expect(shellRoot).not.toHaveClass(/\bdark\b/);
  await expect(page.getByRole('button', { name: 'Switch to dark mode' })).toBeVisible();
});

test('locale toggle switches shell strings between English and Korean', async ({ page }) => {
  await bootDesktop(page);

  await expect(page.locator('[data-app-icon="network"]')).toContainText('Network');

  // The control advertises the TARGET locale, labelled in that language:
  // the English UI offers "한국어로 전환" with a "KO" badge…
  const toggle = page.getByTestId('locale-toggle');
  await expect(toggle).toHaveAccessibleName('한국어로 전환');
  await expect(toggle).toHaveText('KO');
  await toggle.click();

  await expect(page.locator('[data-app-icon="network"]')).toContainText('네트워크');
  // …and the Korean UI offers "Switch to English" with an "EN" badge.
  await expect(toggle).toHaveAccessibleName('Switch to English');
  await expect(toggle).toHaveText('EN');
  await toggle.click();
  await expect(page.locator('[data-app-icon="network"]')).toContainText('Network');
});
