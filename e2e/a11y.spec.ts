import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { test, expect, bootDesktop } from './fixtures';

type AxeResults = Awaited<ReturnType<AxeBuilder['analyze']>>;

/** Wait for finite CSS transitions (e.g. theme `transition-colors`) before scanning contrast. */
async function waitForTransitions(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const finite = document
      .getAnimations()
      .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity);
    await Promise.all(finite.map((a) => a.finished.catch(() => undefined)));
  });
}

function expectNoSeriousViolations(results: AxeResults): void {
  const serious = results.violations.filter(
    (v) => v.impact === 'critical' || v.impact === 'serious',
  );
  const summary = serious
    .map((v) => `[${v.impact}] ${v.id}: ${v.nodes[0]?.html ?? '(no node html)'}`)
    .join('\n');

  expect(serious, summary || 'Expected zero critical/serious WCAG 2.1 AA violations').toHaveLength(
    0,
  );
}

test('Desktop + About window has no critical/serious WCAG 2.1 AA violations in dark and light modes', async ({
  page,
}) => {
  await bootDesktop(page);

  await page.locator('[data-app-icon="about"]').click();
  await expect(page.getByRole('region', { name: 'About' })).toBeVisible();
  await expect(page.getByText('Byunghoon Kang', { exact: true })).toBeVisible();

  const darkResults = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expectNoSeriousViolations(darkResults);

  await page.getByRole('button', { name: 'Switch to light mode' }).click();
  await expect(page.getByRole('button', { name: 'Switch to dark mode' })).toBeVisible();
  await waitForTransitions(page);

  const lightResults = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expectNoSeriousViolations(lightResults);
});

test('Federation Inspector window has no critical/serious WCAG 2.1 AA violations in dark mode', async ({
  page,
}) => {
  await bootDesktop(page);

  await page.locator('[data-app-icon="inspector"]').click();
  await expect(page.getByRole('region', { name: 'Inspector' })).toBeVisible();
  await expect(page.getByText('Federation Inspector', { exact: true })).toBeVisible();

  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expectNoSeriousViolations(results);
});

test('Simple web view (/?view=reader) has no critical/serious WCAG 2.1 AA violations in dark and light modes', async ({
  page,
}) => {
  await page.goto('/?view=reader');
  await expect(page.getByTestId('reader-layout')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('Byunghoon Kang', { exact: true })).toBeVisible({ timeout: 30_000 });

  const darkResults = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expectNoSeriousViolations(darkResults);

  await page.getByRole('button', { name: 'Switch to light mode' }).click();
  await expect(page.getByRole('button', { name: 'Switch to dark mode' })).toBeVisible();
  await waitForTransitions(page);

  const lightResults = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expectNoSeriousViolations(lightResults);
});
