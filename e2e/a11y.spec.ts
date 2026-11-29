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

test('Federation Inspector tabs (Remotes, Harness, Performance) have no critical/serious WCAG 2.1 AA violations', async ({
  page,
}) => {
  await bootDesktop(page);

  await page.locator('[data-app-icon="inspector"]').click();
  const inspectorRegion = page.getByRole('region', { name: 'Inspector' });
  await expect(inspectorRegion).toBeVisible();
  await expect(page.getByText('Federation Inspector', { exact: true })).toBeVisible();

  const remotesResults = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expectNoSeriousViolations(remotesResults);

  await inspectorRegion.getByTestId('inspector-tab-harness').click();
  await expect(inspectorRegion.getByTestId('harness-sim-result')).toBeVisible();
  const harnessResults = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expectNoSeriousViolations(harnessResults);

  await inspectorRegion.getByTestId('inspector-tab-perf').click();
  await expect(inspectorRegion.getByTestId('perf-vital-lcp')).toBeVisible();
  const perfResults = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expectNoSeriousViolations(perfResults);
});

test('Command Palette and federated Compute/Network dashboards have no critical/serious WCAG 2.1 AA violations', async ({
  page,
}) => {
  await bootDesktop(page);

  await page.keyboard.press('Control+k');
  await expect(page.getByTestId('command-palette-input')).toBeVisible();
  const paletteResults = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expectNoSeriousViolations(paletteResults);
  await page.keyboard.press('Escape');

  await page.locator('[data-app-icon="compute"]').click();
  await expect(page.getByText('Compute Dashboard', { exact: true })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('action-stop')).toBeVisible({ timeout: 15_000 });
  const computeResults = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expectNoSeriousViolations(computeResults);

  await page.locator('[data-app-icon="network"]').click();
  await expect(page.getByText('Network Dashboard', { exact: true })).toBeVisible({ timeout: 30_000 });
  const networkResults = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expectNoSeriousViolations(networkResults);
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
