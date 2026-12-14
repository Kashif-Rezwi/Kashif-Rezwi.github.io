import { createRequire } from 'node:module';
import type { AxeResults, RunOptions } from 'axe-core';
import { expect, test } from '@playwright/test';

const axeScript = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

const studies = [
  'better-dev', 'code-review-agent', 'interactive-lessons', 'lingo-agent',
  'nanodes', 'perplexity', 'server-active-indicator',
];
const pages = ['./', './resume/', ...studies.map((slug) => `./work/${slug}/`), './work/unknown/'];
const widths = [320, 375, 390, 430, 640, 641, 768, 769, 820, 900, 1024, 1100, 1101, 1280, 1440];

for (const slug of studies) {
  test(`${slug} remains readable with motion enabled`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.setViewportSize({ width: 320, height: 568 });
    const response = await page.goto(`./work/${slug}/`);
    expect(response?.status()).toBe(200);
    await expect(page.locator('html')).toHaveClass(/js-reveal/);
    const article = page.locator('.markdown');
    await article.evaluate((node) => node.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await expect(article).toHaveCSS('opacity', '1');

    await page.setViewportSize({ width: 568, height: 320 });
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/js-reveal/);
    await article.evaluate((node) => node.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await expect(article).toHaveCSS('opacity', '1');
  });
}

for (const path of pages) {
  test(`exported layout fits and links resolve on ${path}`, async ({ page, browserName, request, baseURL }) => {
    test.skip(browserName !== 'chromium', 'Chromium runs the full export crawl');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const response = await page.goto(path);
    expect(response?.status()).toBe(path.includes('unknown') ? 404 : 200);
    await expect(page.getByRole('main')).toHaveCount(1);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    for (const width of widths) {
      await page.setViewportSize({ width, height: 844 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0);
    }
    const links = await page.evaluate(() => [...new Set(
      [...document.querySelectorAll('a[href], img[src], link[href], script[src], svg image[href]')].flatMap((el) => {
        const path = el.getAttribute('href') ?? el.getAttribute('src');
        const srcSet = el.getAttribute('srcset')?.split(',').map((part) => part.trim().split(/\s+/)[0]) ?? [];
        return [...(path ? [path] : []), ...srcSet];
      }).map((path) => new URL(path, location.href).href)
        .filter((path) => path.startsWith(location.origin + '/')),
    )]);
    for (const url of links) {
      expect(url.startsWith(baseURL!), url).toBeTruthy();
      const target = await request.get(url);
      const fragment = new URL(url).hash.slice(1);
      const expectedFallback = path.includes("unknown") && fragment && new URL(url).pathname === new URL(path, baseURL).pathname;
      expect(expectedFallback ? target.status() === 404 : target.ok(), url).toBeTruthy();
      if (fragment) expect(await target.text(), url).toContain(`id="${fragment}"`);
    }
  });
}

test('narrow project tags leave room for the more links', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  for (const width of [320, 360, 375, 390, 748]) {
    await page.setViewportSize({ width, height: 568 });
    const links = page.getByRole('link', { name: /more technologies, see/ });
    await expect(links).toHaveCount(4);
    for (const link of await links.all()) {
      await link.focus();
      expect(await link.evaluate((el) => {
        const link = el.getBoundingClientRect();
        const list = el.closest('ul')!.getBoundingClientRect();
        return link.right <= list.right + 1 && link.bottom <= list.bottom + 1;
      }), `more link at ${width}px`).toBeTruthy();
    }
  }
});

test('skill badge icons reveal brand colors on hover across themes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1280, height: 844 });
  for (const scheme of ['dark', 'light']) {
    await page.goto(`./?theme=${scheme}`);
    for (const label of ['TypeScript', 'React', 'SSE', 'Vitest', 'Ownership']) {
      const badge = page.locator('#skills li.tech-item').filter({ hasText: new RegExp(`^${label}$`) });
      await badge.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      const svg = badge.locator('svg');
      await expect(svg).toHaveCSS('opacity', '0.75');
      const restColor = await svg.evaluate((el) => getComputedStyle(el).color);
      await badge.hover();
      await expect(svg).toHaveCSS('opacity', '1');
      const hoverColor = await svg.evaluate((el) => getComputedStyle(el).color);
      expect(hoverColor, `${label} in ${scheme}`).not.toBe(restColor);
      if (label === 'Vitest') await expect(svg).toHaveCSS('background-color', 'rgb(23, 35, 30)');
      await page.mouse.move(0, 700);
    }
  }
});

test('short mobile drawer scrolls to the theme control and Escape restores focus', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const button = page.getByRole('button', { name: 'Open menu' });
  await button.click();
  await expect(page.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true');
  const radio = page.locator('#menu-theme-system');
  await radio.focus();
  await expect(page.locator('label[for=menu-theme-system]')).toBeInViewport();
  await page.keyboard.press('Escape');
  await expect(button).toBeFocused();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await button.click();
  await page.setViewportSize({ width: 1024, height: 700 });
  await expect(page.locator('#mobile-menu-btn')).toHaveAttribute('aria-expanded', 'false');
  await page.setViewportSize({ width: 568, height: 320 });
  await expect(button).toBeVisible();
});

test('no-script mobile links and resume download have usable fallbacks', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  try {
    await page.goto(new URL('./', baseURL).href);
    await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Projects' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeHidden();
    await page.goto(new URL('./resume/', baseURL).href);
    await expect(page.getByRole('link', { name: /Download PDF/ })).toHaveAttribute('href', /export=download/);
  } finally {
    await page.close();
  }
});

test('theme overrides give way to a saved selection', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  await page.goto('./?theme=dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.locator('label[for=theme-light]').click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.locator('label[for=theme-system]').click();
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', /.+/);
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(248, 248, 248)');
});

test('Contact mounts near view and responds to keyboard activation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const contact = page.locator('#ascii-interactive-zone');
  const glyph = contact.getByRole('button');
  await expect(glyph).toHaveCount(0);
  await contact.scrollIntoViewIfNeeded();
  await expect(glyph).toHaveAccessibleName(/JAVASCRIPT/);
  await glyph.press('Enter');
  await expect(glyph).toHaveAccessibleName(/TYPESCRIPT/);
});

test('indexing metadata and both sitemap files match the export base', async ({ page, request, baseURL }) => {
  const preview = new URL(baseURL!).pathname !== '/';
  await page.goto('./');
  if (preview) await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
  else await expect(page.locator('meta[name=robots]')).toHaveCount(0);
  await page.goto('./work/unknown/');
  await expect(page).toHaveTitle('404 · Page not found · Kashif Rezwi');
  await expect(page.locator('meta[name=robots]').first()).toHaveAttribute('content', 'noindex');
  const index = await (await request.get('./sitemap-index.xml')).text();
  const map = await (await request.get('./sitemap-0.xml')).text();
  const robots = await (await request.get('./robots.txt')).text();
  const path = new URL(baseURL!).pathname;
  expect(index).toContain(`${path}sitemap-0.xml`);
  expect(map.match(/<loc>/g)).toHaveLength(9);
  expect(map).toContain(`${path}work/code-review-agent/`);
  expect(robots.includes('Sitemap:')).toBe(!preview);
});

for (const path of pages) {
  test(`axe on ${path} in both themes and layouts`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Chromium runs the full axe matrix');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const scheme of ['light', 'dark']) {
      await page.goto(`${path}?theme=${scheme}`);
      for (const width of [390, 1440]) {
        await page.setViewportSize({ width, height: 844 });
        await page.addScriptTag({ path: axeScript });
        const { violations } = await page.evaluate((tags) => {
          const axe = (window as Window & { axe?: { run: (options: RunOptions) => Promise<AxeResults> } }).axe;
          if (!axe) throw new Error('axe failed to initialize');
          return axe.run({ runOnly: { type: 'tag', values: tags } });
        }, ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']);
        expect(violations.map(({ id, nodes }) => ({ id, nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })) })), `${scheme} at ${width}`).toEqual([]);
      }
    }
  });
}

test('resume enhancement keeps viewer and download actions separate', async ({ page }) => {
  await page.addInitScript(() => {
    const recorded: string[] = [];
    const record = (url: string) => {
      recorded.push(url);
      document.body.dataset.resumeActions = JSON.stringify(recorded);
    };
    window.open = (url) => {
      if (url) record(String(url));
      return null;
    };
    const click = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      if (this.href.includes('export=download')) record(this.href);
      else click.call(this);
    };
  });
  await page.goto('./resume/');
  await expect(page.locator('html')).toHaveAttribute('data-resume-ready', '');
  await page.getByRole('link', { name: 'Download PDF and open the viewer' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-resume-actions', /drive\.google\.com\/file.+export=download/);
});

test('initial render has no unexpected layout shift when the Contact display mounts', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'The layout-shift performance entry is Chromium-only');
  await page.addInitScript(() => {
    let total = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const shift = entry as PerformanceEntry & { hadRecentInput: boolean; value: number };
        if (!shift.hadRecentInput) total += shift.value;
      }
      document.documentElement.dataset.layoutShift = String(total);
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  const contact = page.locator('#ascii-interactive-zone');
  await contact.scrollIntoViewIfNeeded();
  await expect(contact.getByRole('button')).toBeVisible();
  expect(Number(await page.locator('html').getAttribute('data-layout-shift') ?? 0)).toBeLessThan(0.01);
});
