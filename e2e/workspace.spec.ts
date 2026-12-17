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

test('runs a Learning Lab challenge and evaluates its fixed workload', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Learning Lab' }).click();
  await page.getByRole('tab', { name: /Challenges/ }).click();
  await page.getByRole('button', { name: /Meet a latency budget/ }).click();
  await expect(page.getByRole('heading', { name: 'Cache first' })).toBeVisible();

  await page.getByRole('button', { name: 'Run experiment', exact: true }).first().click();
  await expect(page.getByText(/Experiment complete/)).toBeVisible();
  await page.getByRole('button', { name: 'Learning Lab' }).click();
  const result = page.locator('.challenge-result');
  await expect(result).toBeVisible();
  await expect(result.getByText('Seeded workload', { exact: true })).toBeVisible();
  await expect(result.getByText('P95 latency', { exact: true })).toBeVisible();
});

test('starts a guided scenario separately from the architecture catalog', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Scenarios' }).click();
  await expect(page.getByText('Run a controlled experiment.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Does Round Robin respect backend capacity?' })).toBeVisible();

  await page.getByRole('button', { name: 'Start scenario' }).click();
  await expect(page.getByRole('region', { name: 'Active guided scenario' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Balanced web service' })).toBeVisible();
  await page.getByRole('button', { name: 'Run experiment', exact: true }).first().click();
  await expect(page.getByText(/Experiment complete/)).toBeVisible();

  await page.getByRole('button', { name: 'Architecture Library' }).click();
  await expect(page.getByRole('heading', { name: 'Architecture Library' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Cache-heavy storefront/ })).toBeVisible();
  await expect(page.getByText('Run a controlled experiment.')).toHaveCount(0);
});

test('renders architecture previews from real graphs and avoids horizontal overflow at desktop widths', async ({ page }) => {
  await page.goto('/');

  for (const width of [1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const section of ['Workspace', 'Learning Lab', 'Scenarios', 'Architecture Library', 'Documentation']) {
      await page.getByRole('button', { name: section, exact: true }).click();
      if (section === 'Architecture Library') {
        await expect(page.locator('.topology-preview')).toHaveCount(8);
        await expect(page.locator('.template-spec').first()).toContainText('nodes');
        const gridColumns = await page.locator('.template-grid').evaluate(grid => getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).length);
        expect(gridColumns, `architecture grid columns at ${width}px`).toBe(4);
        const cardsStayInBounds = await page.locator('.template-card').evaluateAll(cards => cards.every(card => card.getBoundingClientRect().right <= window.innerWidth + 1));
        expect(cardsStayInBounds, `architecture cards clipped at ${width}px`).toBe(true);
        await expect(page.locator('.template-spec span').first()).toHaveCSS('color', 'rgb(137, 139, 146)');
      }
      if (section === 'Workspace') {
        await expect(page.getByPlaceholder('Find a component')).toBeVisible();
        await expect(page.locator('.component-item').filter({ hasText: 'Message queue' }).locator('span').nth(1)).toHaveCSS('white-space', 'nowrap');
        const shortcutModifier = await page.evaluate(() => /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent) ? '⌘' : 'Ctrl');
        await expect(page.locator('.shortcut-hint')).toHaveText(`${shortcutModifier} ↵`);
        const runButtonStaysInBounds = await page.locator('.button-run').first().evaluate(button => button.getBoundingClientRect().right <= window.innerWidth + 1);
        expect(runButtonStaysInBounds, `run button clipped at ${width}px`).toBe(true);
        await expect.poll(() => page.locator('.flow-wrap').evaluate(element => {
          const viewport = element.getBoundingClientRect();
          const nodes = Array.from(element.querySelectorAll('.react-flow__node'));
          return nodes.flatMap((node, index) => {
            const bounds = node.getBoundingClientRect();
            return bounds.left < viewport.left - 2 || bounds.top < viewport.top - 2 || bounds.right > viewport.right + 2 || bounds.bottom > viewport.bottom + 2 ? [index] : [];
          });
        })).toEqual([]);
      }
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${section} overflow at ${width}px`).toBeLessThanOrEqual(1);
    }
  }
});

test('supports the run shortcut and a collapsible results drawer', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.monitor-panel')).toHaveClass(/collapsed/);
  await page.keyboard.press('Control+Enter');
  await expect(page.getByText(/Experiment complete/)).toBeVisible();
  await expect(page.locator('.monitor-panel')).not.toHaveClass(/collapsed/);

  await page.getByRole('button', { name: 'Collapse results panel' }).click();
  await expect(page.locator('.monitor-panel')).toHaveClass(/collapsed/);
  await page.getByRole('button', { name: 'Expand results panel' }).click();
  await expect(page.locator('.monitor-panel')).not.toHaveClass(/collapsed/);
});
