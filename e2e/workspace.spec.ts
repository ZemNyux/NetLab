import { expect, test } from '@playwright/test';

test('runs a seeded experiment, compares routing policies, and restores a saved run', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Balanced web service' })).toBeVisible();

  await page.getByRole('button', { name: 'Run experiment', exact: true }).first().click();
  await expect(page.getByText(/Experiment complete/)).toBeVisible();
  await expect(page.getByText('Throughput', { exact: true })).toBeVisible();
  await expect(page.getByText('P95 latency', { exact: true })).toBeVisible();

  await page.locator('header .top-actions button[title="Compare controlled variants"]').click();
  await expect(page.getByText('Controlled comparison')).toBeVisible();
  await expect(page.getByText(/Least Connections/)).toBeVisible();

  await page.getByRole('button', { name: 'History', exact: true }).click();
  await expect(page.getByText('EXPERIMENT SNAPSHOT')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Restore snapshot' }).first()).toBeVisible();
});

test('loads a starter architecture and inspects completed request events', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Architecture Library' }).click();
  await page.getByRole('button', { name: /Basic three tier/ }).click();
  await expect(page.getByRole('heading', { name: 'Basic three tier' })).toBeVisible();
  await page.getByRole('button', { name: 'Run experiment', exact: true }).first().click();
  await expect(page.getByText('Throughput', { exact: true })).toBeVisible();
  await page.getByLabel('Replay timeline').press('End');
  await page.getByRole('button', { name: 'Events' }).click();
  await expect(page.getByText(/request-complete/).first()).toBeVisible();
});
