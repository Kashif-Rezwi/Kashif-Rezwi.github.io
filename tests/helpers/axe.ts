import { createRequire } from 'node:module';
import { expect, type Page } from '@playwright/test';
import type { AxeResults, RunOptions } from 'axe-core';

const axeScript = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const accessibleTags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

export async function expectNoAxeViolations(page: Page, message: string, scope?: string, tags = accessibleTags) {
  if (!await page.evaluate(() => 'axe' in window)) await page.addScriptTag({ path: axeScript });
  const violations = await page.evaluate(async ({ scope, tags }) => {
    const axe = (window as Window & { axe?: { run: (context: string | Document, options: RunOptions) => Promise<AxeResults> } }).axe;
    if (!axe) throw new Error('axe failed to initialize');
    const result = await axe.run(scope ?? document, { runOnly: { type: 'tag', values: tags } });
    return result.violations.map(({ id, nodes }) => ({ id, nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })) }));
  }, { scope, tags });
  expect(violations, message).toEqual([]);
}
