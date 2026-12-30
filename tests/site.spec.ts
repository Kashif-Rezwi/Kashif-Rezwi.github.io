import { createRequire } from 'node:module';
import type { AxeResults, RunOptions } from 'axe-core';
import { expect, test, type Page } from '@playwright/test';
import { parseCssColor } from '../src/lib/wordmark-contrast';

const axeScript = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const alphaOf = (color: string) => parseCssColor(color)?.[3] ?? NaN;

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
  test(`exported layout fits and links resolve on ${path}`, { tag: '@preview' }, async ({ page, browserName, request, baseURL }) => {
    test.skip(browserName !== 'chromium', 'Chromium runs the full export crawl');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const response = await page.goto(path);
    expect(response?.status()).toBe(path.includes('unknown') ? 404 : 200);
    await expect(page.getByRole('main')).toHaveCount(1);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    const exportWidths = new URL(baseURL!).pathname === '/' ? widths : [390];
    for (const width of exportWidths) {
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

test('home sections share responsive padding and fill the unobstructed viewport', async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const theme of ['dark', 'light']) {
    await page.goto(`./?theme=${theme}`);
    for (const [width, height] of [[320, 568], [390, 844], [568, 320], [768, 1024], [1024, 768], [1440, 900], [1440, 1200]]) {
      await page.setViewportSize({ width, height });
      const expected = Math.min(80, Math.max(40, width * 0.0625));
      // Viewport emulation can acknowledge a resize before dynamic viewport units have settled.
      await expect(async () => {
        const geometry = await page.evaluate(() => ({
          overflow: document.documentElement.scrollWidth - innerWidth,
          headerOffset: parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop),
          heroHeight: document.querySelector('#home')!.getBoundingClientRect().height,
          sections: [...document.querySelectorAll('main > .section-block')].map(section => {
            const style = getComputedStyle(section);
            const outer = section.getBoundingClientRect();
            const inner = section.querySelector(':scope > .container-site')!.getBoundingClientRect();
            return {
              id: section.id,
              topPadding: parseFloat(style.paddingTop),
              bottomPadding: parseFloat(style.paddingBottom),
              outerTop: outer.top,
              outerBottom: outer.bottom,
              innerTop: inner.top,
              innerBottom: inner.bottom,
            };
          }),
        }));
        const { sections, headerOffset, heroHeight, overflow } = geometry;
        expect(heroHeight, `Home at ${width}×${height} (${theme})`).toBeGreaterThanOrEqual(height - headerOffset - 1);
        expect(sections.map(section => section.id)).toEqual([
          'about', 'skills', 'work', 'experience', 'education', 'testimonials', 'now', 'contact',
        ]);
        for (const [index, section] of sections.entries()) {
          const label = `${section.id} at ${width}×${height} (${theme})`;
          expect(section.topPadding, label).toBeCloseTo(expected, 1);
          expect(section.bottomPadding, label).toBeCloseTo(expected, 1);
          expect(section.outerBottom - section.outerTop, label).toBeCloseTo(
            Math.max(height - headerOffset, section.innerBottom - section.innerTop + 2 * expected), 0,
          );
          expect(section.innerTop - section.outerTop, label).toBeGreaterThanOrEqual(expected - 1);
          expect(section.outerBottom - section.innerBottom, label).toBeGreaterThanOrEqual(expected - 1);
          if (index > 0) {
            const previous = sections[index - 1];
            expect(section.outerTop - previous.outerBottom, label).toBeCloseTo(0, 0);
            expect(section.innerTop - previous.innerBottom, label).toBeGreaterThanOrEqual(2 * expected - 1);
          }
        }
        expect(overflow).toBeLessThanOrEqual(0);
      }).toPass({ timeout: 15_000 });
    }
  }
});

test('anchored home sections never expose neighbouring sections', async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [width, height] of [[390, 844], [1440, 1200]]) {
    await page.setViewportSize({ width, height });
    await page.goto('./');
    // The App Router commits its initial history entry during hydration, after load.
    // Wait for the same readiness signal that enables the mobile navigation.
    await expect(page.locator('#site-header')).toHaveAttribute('data-enhanced', '', { timeout: 15_000 });
    for (const id of ['home', 'about', 'skills', 'work', 'experience', 'education', 'testimonials', 'now', 'contact']) {
      // Native hash navigation, including sections not present in the primary navigation.
      await page.evaluate(hash => { window.location.hash = hash; }, id);
      await expect(page).toHaveURL(new RegExp(`#${id}$`));
      // Read the document directly; no separate locator attachment is needed for static sections.
      await expect.poll(() => page.evaluate(sectionId => {
        const rect = document.getElementById(sectionId)?.getBoundingClientRect();
        if (!rect) return Infinity;
        const headerOffset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
        return Math.max(Math.abs(rect.top - headerOffset), window.innerHeight - rect.bottom);
      }, id), { message: `${id} at ${width}×${height}`, timeout: 15_000 }).toBeLessThanOrEqual(1);
      if (width > 920 && ['home', 'about', 'skills', 'work', 'contact'].includes(id)) {
        await expect(page.locator(`#site-header nav[aria-label="Primary"] [data-nav-section="${id}"]`)).toHaveAttribute('aria-current', 'location');
      }
    }
  }
});

test('a fresh mobile Contact deep link stays isolated through hydration', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./#contact');
  await expect(page.locator('#site-header')).toHaveAttribute('data-enhanced', '', { timeout: 15_000 });
  await expect(page).toHaveURL(/#contact$/);
  await expect.poll(() => page.locator('#contact').evaluate(section => {
    const rect = section.getBoundingClientRect();
    const headerOffset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
    return Math.max(Math.abs(rect.top - headerOffset), innerHeight - rect.bottom);
  })).toBeLessThanOrEqual(1);
});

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

test('skill stack rail reveals brand highlights on hover across themes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1280, height: 844 });
  for (const scheme of ['dark', 'light']) {
    await page.goto(`./?theme=${scheme}`);
    const skills = page.locator('#skills');
    await skills.scrollIntoViewIfNeeded();
    await skills.getByRole('button', { name: 'All skills', exact: true }).click();
    const rail = skills.locator('[data-kit-rail]');
    for (const label of ['TypeScript', 'React', 'RAG', 'Vitest', 'MCP']) {
      const item = rail.getByRole('button', { name: label, exact: true });
      const restBg = await item.evaluate((el) => getComputedStyle(el).backgroundColor);
      await item.hover();
      const hoverBg = await item.evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(hoverBg, `${label} in ${scheme}`).not.toBe(restBg);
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
  await expect(radio).toBeVisible();
  await radio.focus();
  await expect(radio).toBeFocused();
  await expect(page.locator('label[for=menu-theme-system]')).toBeInViewport({ ratio: 1 });
  // Native radios do not wrap at the ends consistently across engines.
  for (const [key, theme] of [['ArrowRight', 'light'], ['ArrowRight', 'dark'], ['ArrowLeft', 'light'], ['ArrowLeft', 'system']]) {
    await page.keyboard.press(key);
    const choice = page.locator(`#menu-theme-${theme}`);
    await expect(choice).toBeFocused();
    await expect(choice).toBeChecked();
    await expect(page.locator(`label[for=menu-theme-${theme}]`)).toBeInViewport({ ratio: 1 });
  }
  await page.keyboard.press('Escape');
  await expect(button).toBeFocused();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#mobile-nav')).toHaveAttribute('inert', '');
  await button.click();
  await page.setViewportSize({ width: 1024, height: 700 });
  await expect(page.locator('#mobile-menu-btn')).toHaveAttribute('aria-expanded', 'false');
  await page.setViewportSize({ width: 568, height: 320 });
  await expect(button).toBeVisible();
});

test('contribution calendar updates scroll and focus affordances on resize', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#work');
  const calendar = page.getByRole('region', { name: 'Scrollable contribution calendar' });
  await expect(calendar).toHaveAttribute('tabindex', '0');
  await expect(calendar).toHaveAttribute('data-scrolled', '');
  await calendar.evaluate(node => { node.scrollLeft = 0; });
  await expect(calendar).not.toHaveAttribute('data-scrolled', '');
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(calendar).not.toHaveAttribute('tabindex', /.+/);
  await expect(calendar).not.toHaveAttribute('data-scrolled', '');
});

test('no-script mobile links and resume download have usable fallbacks', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  try {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(new URL('./', baseURL).href);
    await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Projects' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: /Resume/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeHidden();
    await expect(page.locator('#site-header')).toHaveCSS('position', 'static');
    await expect(page.locator('body')).toHaveCSS('padding-top', '0px');
    await expect(page.locator('html')).toHaveCSS('scroll-padding-top', '0px');
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Contact', exact: true }).click();
    await expect(page).toHaveURL(/#contact$/);
    await expect.poll(() => page.locator('#contact').evaluate(section => {
      const rect = section.getBoundingClientRect();
      return Math.max(Math.abs(rect.top), innerHeight - rect.bottom);
    })).toBeLessThanOrEqual(1);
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

test('dot matrices initialize only in view and resize their bitmap to match CSS geometry', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const home = page.locator('#home > canvas');
  const contact = page.locator('#contact > canvas');
  const ready = (canvas: HTMLCanvasElement) => canvas.previousElementSibling?.getAttribute('data-ready') === 'true';
  await expect.poll(() => home.evaluate(ready)).toBe(true);
  expect(await contact.evaluate(ready)).toBe(false);
  expect(await contact.evaluate((canvas: HTMLCanvasElement) => [canvas.width, canvas.height])).toEqual([300, 150]);
  await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Contact', exact: true }).click();
  await expect.poll(() => contact.evaluate(ready)).toBe(true);
  await page.setViewportSize({ width: 390, height: 844 });
  await contact.scrollIntoViewIfNeeded();
  await expect.poll(() => contact.evaluate((canvas: HTMLCanvasElement) => {
    const bounds = canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    return canvas.width === Math.round(bounds.width * dpr)
      && canvas.height === Math.round(bounds.height * dpr);
  })).toBe(true);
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

test('indexing metadata and both sitemap files match the export base', { tag: '@preview' }, async ({ page, request, baseURL }) => {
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

async function recordResumeActions(page: Page) {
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
}

test('resume enhancement keeps viewer and download actions separate', async ({ page }) => {
  await recordResumeActions(page);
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

test('elastic cursor wraps controls without intercepting input and resets on preference changes', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'dark' });
  await page.goto('./?theme=dark');
  await expect(page.locator('html')).toHaveAttribute('data-resume-ready', '');
  const outer = page.locator('body > [data-cursor-layer="outer"]');
  const stroke = page.locator('body > [data-cursor-layer="stroke"]');
  const dot = page.locator('body > [data-cursor-layer="dot"]');
  const focus = page.locator('body > [data-cursor-layer="focus"]');
  const theme = page.locator('label[for="theme-light"]');
  const portrait = page.locator('[data-portrait-blob]');
  const eligible = await page.evaluate(() =>
    matchMedia('(hover: hover) and (pointer: fine) and (forced-colors: none)').matches &&
    (CSS.supports('backdrop-filter', 'invert(1)') || CSS.supports('-webkit-backdrop-filter', 'invert(1)')));
  const orbFillRect = () =>
    outer.locator('path').evaluate(el => {
      const box = (el as SVGPathElement).getBBox();
      const r = el.getBoundingClientRect();
      return { x: r.left, y: r.top, width: box.width, height: box.height, rectW: r.width, rectH: r.height };
    });
  if (eligible) {
    // Before any pointer enters the window on Home, the gooey lives inside the profile blob UNDER the navbar (z-index: 40) and roams organically.
    await expect(portrait).toHaveAttribute('data-portrait-mode', 'merged');
    await expect(outer).toBeVisible();
    await expect(outer).toHaveAttribute('data-under-nav', 'true');
    await expect(outer).toHaveCSS('z-index', '40');
    await expect(outer).toHaveCSS('mix-blend-mode', 'difference');
    await expect(dot).toBeHidden();
    const initialPortraitBox = (await portrait.boundingBox())!;
    const p1 = await orbFillRect();
    expect(Math.min(p1.width, p1.height)).toBeLessThan(36);
    expect(p1.x + p1.rectW / 2).toBeGreaterThan(initialPortraitBox.x);
    expect(p1.x + p1.rectW / 2).toBeLessThan(initialPortraitBox.x + initialPortraitBox.width);
    await expect.poll(async () => {
      const p2 = await orbFillRect();
      return Math.hypot(p2.x - p1.x, p2.y - p1.y);
    }).toBeGreaterThan(2);
  }
  await page.mouse.move(80, 180);
  if (eligible) {
    await expect(dot).toBeVisible();
    await expect(outer).toHaveCSS('width', '260px');
    await expect(outer).toHaveCSS('mix-blend-mode', 'difference');
    await expect(stroke).toHaveCSS('color', 'rgb(255, 255, 255)');
    await expect.poll(() => stroke.locator('path').getAttribute('d')).toMatch(/^M .+ C .+ Z$/);
    await expect(dot).toHaveCSS('width', '12px');
    await expect.poll(async () => {
      const box = await outer.boundingBox();
      return box && [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)];
    }).toEqual([80, 180]);
    await expect(dot).toHaveCSS('mix-blend-mode', 'difference');
    for (const layer of [outer, stroke, dot]) {
      await expect(layer).toHaveCSS('pointer-events', 'none');
      await expect(layer).toHaveAttribute('aria-hidden', 'true');
    }
    const before = await theme.boundingBox();
    await theme.hover({ position: { x: 24, y: 14 } });
    // Hovering a navbar control elevates the gooey OVER the frosted-glass navbar (z-index: 90).
    await expect(outer).not.toHaveAttribute('data-under-nav', 'true');
    await expect(outer).toHaveCSS('z-index', '90');
    await expect(outer).toHaveCSS('width', '48px');
    await expect(outer).toHaveCSS('height', '44px');
    await expect(outer).toHaveCSS('border-radius', '22px');
    await expect(outer).toHaveCSS('backdrop-filter', /invert\((1|100%)\)/);
    await expect(stroke).toBeHidden();
    await expect(dot).toBeHidden();
    await expect.poll(() => theme.locator('svg').evaluate(icon => icon.style.translate)).not.toBe('');
    expect(await theme.boundingBox()).toEqual(before);
  }
  await theme.click();
  await expect(page.locator('#theme-light')).toBeChecked();
  if (eligible) await expect(outer).toHaveCSS('border-top-color', 'rgb(0, 0, 0)');
  await page.keyboard.press('k');
  await page.keyboard.press('Escape');
  if (eligible) {
    // Non-focus keyboard presses never dismiss the wrapped cursor over the hovered control.
    await expect(outer).toBeVisible();
    // Ensure Hero portrait is in view, blur focus, then leave viewport so cursor swims home to the portrait.
    await page.evaluate(() => {
      (document.activeElement as HTMLElement | null)?.blur?.();
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
    await expect(portrait).toBeInViewport();
    await page.mouse.move(-5, 200);
    await expect(theme.locator('svg')).toHaveCSS('translate', 'none');
    await expect(portrait).toHaveAttribute('data-portrait-mode', 'merged');
    await expect(outer).toBeVisible();
    await expect(dot).toBeHidden();
  }

  const settleMedia = () => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.setViewportSize({ width: 768, height: 844 });
  await settleMedia();
  await page.mouse.move(60, 180);
  await expect(outer).toBeHidden();
  await page.setViewportSize({ width: 769, height: 844 });
  await settleMedia();
  await page.mouse.move(70, 180);
  if (eligible) await expect(dot).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await settleMedia();
  await page.mouse.move(200, 180);
  await expect(outer).toBeHidden();
  await expect(dot).toBeHidden();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await settleMedia();
  await page.mouse.move(84, 200);
  if (eligible) {
    await expect(dot).toBeVisible();
    await expect(outer).toBeVisible();
    await expect.poll(async () => {
      const box = await outer.boundingBox();
      return box && [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)];
    }).toEqual([84, 200]);

    // Non-focus keys while idle on the canvas keep both outer gooey and dot visible in place.
    await page.keyboard.press('k');
    await page.keyboard.press('Escape');
    await expect(outer).toBeVisible();
    await expect(dot).toBeVisible();

    // Pressing Tab merges the idle cursor gooey cleanly into the Focus Gooey (single creature),
    // and moving the mouse buds it smoothly back out of the Focus Gooey to the pointer.
    const focusHeroEmail = page.locator('#home a[href^="mailto:"]');
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
    await focusHeroEmail.scrollIntoViewIfNeeded();
    await focusHeroEmail.focus();
    await expect(focus).toBeVisible();
    await expect(outer).toBeHidden();
    await expect(dot).toBeHidden();
    await page.mouse.move(110, 240);
    await expect(dot).toBeVisible();
    await expect(outer).toBeVisible();
    await expect.poll(async () => {
      const box = await outer.boundingBox();
      return box && [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)];
    }).toEqual([110, 240]);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur?.());
    await expect(focus).toBeHidden();

    // Leaving viewport on Home swims the gooey back into the profile blob to roam as the 28px inverting creature.
    await page.mouse.move(-5, 200);
    await expect(portrait).toHaveAttribute('data-portrait-mode', 'merged');
    await expect(outer).toBeVisible();
    await expect(dot).toBeHidden();
    await expect.poll(async () => {
      const box = await orbFillRect();
      return Math.round(Math.min(box.width, box.height));
    }).toBeLessThan(36);
    const homeBox = (await portrait.boundingBox())!;
    const r1 = await orbFillRect();
    expect(r1.x + r1.rectW / 2).toBeGreaterThan(homeBox.x);
    expect(r1.x + r1.rectW / 2).toBeLessThan(homeBox.x + homeBox.width);
    await expect.poll(async () => {
      const r2 = await orbFillRect();
      return Math.hypot(r2.x - r1.x, r2.y - r1.y);
    }).toBeGreaterThan(2);

    // Re-entering across the viewport updates the pointer dot immediately while the gooey detaches from the portrait and swims over.
    await page.mouse.move(432, 215);
    await expect(dot).toBeVisible();
    await expect.poll(async () => {
      const box = await dot.boundingBox();
      return box && [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)];
    }).toEqual([432, 215]);
    await expect(outer).toBeVisible();
    await expect.poll(async () => {
      const box = await outer.boundingBox();
      return box && [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)];
    }).toEqual([432, 215]);

    const droplet = portrait.locator('[data-portrait-droplet]');
    await portrait.scrollIntoViewIfNeeded();
    await expect(portrait).toHaveAttribute('data-blob-enhanced', 'true');
    const pBox = (await portrait.boundingBox())!;
    const pCx = pBox.x + pBox.width / 2;
    const pCy = pBox.y + pBox.height / 2;
    const pRestR = pBox.width * 0.555;
    await page.mouse.move(pCx - (pRestR + 62), pCy);
    await expect(portrait).toHaveAttribute('data-portrait-mode', 'attract');
    await expect(outer).toBeVisible();
    await expect(outer).toHaveCSS('mix-blend-mode', 'difference');
    await expect.poll(async () => Number(await droplet.getAttribute('r'))).toBe(0);
    await expect.poll(async () => {
      const [ob, db] = await Promise.all([outer.boundingBox(), dot.boundingBox()]);
      return ob && db ? (ob.x + ob.width / 2) - (db.x + db.width / 2) : 0;
    }).toBeGreaterThan(1.5);
    // Dot increases subtly during outer attract (12px -> ~13.8px), then pops to the 28px inverting orb right on contact.
    await expect.poll(async () => (await dot.boundingBox())?.width ?? 0).toBeGreaterThan(12.05);
    expect((await dot.boundingBox())?.width ?? 0).toBeLessThan(14.5);
    await page.mouse.move(pCx - (pRestR + 24), pCy);
    await expect(portrait).toHaveAttribute('data-portrait-mode', 'bridge');
    await expect(portrait).toHaveAttribute('data-goo-active', 'true');
    await expect.poll(async () => Number(await droplet.getAttribute('r'))).toBeGreaterThan(15);
    await expect(outer).toBeVisible();
    await expect(outer).toHaveCSS('mix-blend-mode', 'difference');
    await expect(stroke).toHaveAttribute('data-active', 'true');
    await expect(dot).toBeHidden();
    await expect.poll(async () => {
      const box = await stroke.locator('path').boundingBox();
      return box ? Math.round(Math.min(box.width, box.height)) : 0;
    }).toBeLessThan(38);
    await page.mouse.move(pCx, pCy);
    await expect(portrait).toHaveAttribute('data-portrait-mode', 'merged');
    // Merged hover reveals Kashif's raw skeleton inside the exact untouched 28px inverting orb
    // (preserving original shape, size, and mix-blend-mode: difference inversion) and collapses cleanly on bridge retreat.
    await expect(outer).toBeVisible();
    await expect(outer).toHaveCSS('mix-blend-mode', 'difference');
    await expect(outer.locator('path')).toHaveCSS('opacity', '1');
    await expect(stroke).toHaveAttribute('data-active', 'true');
    await expect(stroke).toHaveCSS('opacity', '1');
    await expect(dot).toBeHidden();
    await expect(portrait).toHaveAttribute('data-portrait-scan-active', 'true');
    await expect(outer).toHaveAttribute('data-reveal-kind', 'portrait');
    await expect(stroke.locator('path')).not.toHaveAttribute('transform', /.+/);
    await expect.poll(async () => {
      const box = await stroke.locator('path').boundingBox();
      return box ? Math.round(Math.min(box.width, box.height)) : 0;
    }).toBeLessThan(38);
    await expect.poll(async () => Number(await droplet.getAttribute('r'))).toBe(0);
    // Retreating out through bridge collapses the reveal cleanly back to the 28px orb around the Cornflower neck.
    await page.mouse.move(pCx - (pRestR + 36), pCy);
    await expect(portrait).toHaveAttribute('data-portrait-mode', 'bridge');
    await expect(portrait).not.toHaveAttribute('data-portrait-scan-active', 'true');
    await expect(outer).not.toHaveAttribute('data-reveal-kind', 'portrait');
    await expect(portrait).toHaveAttribute('data-goo-active', 'true');
    await expect.poll(async () => Number(await droplet.getAttribute('r'))).toBeGreaterThan(18);
    await expect(outer).toBeVisible();
    await expect(dot).toBeHidden();
    await page.mouse.move(pCx - (pRestR + 74), pCy);
    await expect(portrait).not.toHaveAttribute('data-portrait-mode', 'merged');
    await expect(portrait).not.toHaveAttribute('data-portrait-mode', 'bridge');
    await expect.poll(async () => Number(await droplet.getAttribute('r'))).toBe(0);
    await expect(outer).toBeVisible();
    await expect(dot).toBeVisible();
    await expect.poll(async () => (await dot.boundingBox())?.width ?? 0).toBeLessThan(14.5);
    await page.mouse.move(pCx - (pRestR + 150), pCy);
    await expect(portrait).toHaveAttribute('data-portrait-mode', 'idle');
    await expect.poll(async () => (await dot.boundingBox())?.width ?? 0).toBeLessThan(12.2);

    const nanodes = page.locator('#ascii-interactive-zone');
    const glyph = nanodes.locator('.nanodes-glyph');
    const branding = nanodes.locator('.nanodes-branding');
    await nanodes.scrollIntoViewIfNeeded();
    await expect(glyph).toBeVisible();
    const gBox = (await glyph.boundingBox())!;
    const before = await glyph.getAttribute('aria-label');
    await page.mouse.move(gBox.x + gBox.width / 2, gBox.y + gBox.height / 2);
    await expect(outer).toBeVisible();
    await expect(dot).toBeVisible();
    await page.mouse.click(gBox.x + gBox.width / 2, gBox.y + gBox.height / 2);
    await expect(glyph).not.toHaveAttribute('aria-label', before!);
    const bBox = (await branding.boundingBox())!;
    await page.mouse.move(bBox.x + bBox.width - 14, bBox.y + bBox.height - 14);
    await expect(dot).toBeHidden();
    await expect(outer).toHaveCSS('width', '116px');
    await expect(outer).toHaveCSS('height', '44px');

    // Shaded CTA wraps consistently in the gooey wrapper with a concentric capsule radius (matching Focus Gooey).
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    const heroCta = page.locator('#home [data-resume-link]');
    await heroCta.scrollIntoViewIfNeeded();
    const ctaBox = (await heroCta.boundingBox())!;
    await page.mouse.move(ctaBox.x + ctaBox.width / 2, ctaBox.y + ctaBox.height / 2);
    await expect(outer).toBeVisible();
    await expect(dot).toBeHidden();
    await expect(stroke).toBeHidden();
    await expect(outer).toHaveCSS('backdrop-filter', /invert\((1|100%)\)/);
    await expect.poll(async () => parseFloat(await outer.evaluate(el => getComputedStyle(el).width))).toBeGreaterThan(ctaBox.width + 10);
    await expect.poll(async () => parseFloat(await outer.evaluate(el => getComputedStyle(el).borderTopLeftRadius))).toBeGreaterThan(20);

    // Adjacent link wraps with the gooey box just like before.
    const heroEmail = page.locator('#home a[href^="mailto:"]');
    const emailBox = (await heroEmail.boundingBox())!;
    await page.mouse.move(emailBox.x + emailBox.width / 2, emailBox.y + emailBox.height / 2);
    await expect(dot).toBeHidden();
    await expect(stroke).toBeHidden();
    await expect.poll(async () => parseFloat(await outer.evaluate(el => getComputedStyle(el).width))).toBeGreaterThan(emailBox.width + 10);

    // Scrolled to a lower section (#contact): leaving window (or switching windows via blur) sends the gooey UP toward Hero portrait
    // WITHOUT scrolling, scrolling back up to Hero shows it roaming inside the portrait, and re-entering in a lower section swoops down from the top!
    await page.locator('#contact').scrollIntoViewIfNeeded();
    const contactScrollY = await page.evaluate(() => window.scrollY);
    expect(contactScrollY).toBeGreaterThan(800);
    await page.mouse.move(160, 420);
    await expect(outer).toBeVisible();
    await expect(dot).toBeVisible();
    await expect.poll(async () => {
      const box = await outer.boundingBox();
      return box && [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)];
    }).toEqual([160, 420]);
    // Switching windows (blur) from #contact swims the gooey off the top edge toward Hero without scrolling the page.
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await expect(outer).toBeHidden();
    await expect(dot).toBeHidden();
    expect(await page.evaluate(() => window.scrollY)).toBe(contactScrollY);
    // Scrolling back to Hero while cursor is still outside resumes the roaming creature right inside the portrait.
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await expect(portrait).toHaveAttribute('data-portrait-mode', 'merged');
    await expect(outer).toBeVisible();
    await expect(dot).toBeHidden();
    // Portrait scrolled halfway under the navbar: roaming orb stays UNDER the frosted-glass navbar (z-index: 40),
    // and when the cursor appears on the navbar, the gooey routes around the bottom lip before climbing OVER it (z-index: 90).
    await page.evaluate(() => window.scrollTo({ top: 375, behavior: 'instant' }));
    await expect(portrait).toHaveAttribute('data-portrait-mode', 'merged');
    await expect(outer).toBeVisible();
    await expect(outer).toHaveAttribute('data-under-nav', 'true');
    await expect(outer).toHaveCSS('z-index', '40');
    // At 769px the desktop theme pill lives in the tablet drawer, so hover the visible menu button.
    const navTarget = (await theme.isVisible()) ? theme : page.locator('#mobile-menu-btn');
    const navTargetBox = (await navTarget.boundingBox())!;
    await page.mouse.move(navTargetBox.x + navTargetBox.width / 2, navTargetBox.y + navTargetBox.height / 2);
    await expect(outer).not.toHaveAttribute('data-under-nav', 'true');
    await expect(outer).toHaveCSS('z-index', '90');
    await expect.poll(async () => {
      const box = await outer.boundingBox();
      return box && Math.abs((box.y + box.height / 2) - (navTargetBox.y + navTargetBox.height / 2));
    }).toBeLessThan(6);
    await page.mouse.move(-5, navTargetBox.y + navTargetBox.height / 2);
    await expect(portrait).toHaveAttribute('data-portrait-mode', 'merged');
    await expect(outer).toHaveAttribute('data-under-nav', 'true');
    await expect(outer).toHaveCSS('z-index', '40');

    // Scrolling Hero down and back up via ArrowDown/ArrowUp keys preserves roaming smoothly.
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur?.());
    for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowDown');
    await expect(portrait).toHaveAttribute('data-portrait-mode', 'merged');
    await expect(outer).toBeVisible();
    for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowUp');
    await expect(portrait).toHaveAttribute('data-portrait-mode', 'merged');
    // Scrolling back down to #contact while cursor is still outside parks off-screen at 0% CPU,
    // then re-entering on #contact swoops the gooey down from the top edge toward the new pointer position.
    await page.evaluate(y => window.scrollTo({ top: y, behavior: 'instant' }), contactScrollY);
    await expect(outer).toBeHidden();
    await page.mouse.move(160, 520);
    await expect(dot).toBeVisible();
    await expect(outer).toBeVisible();
    const launchBox = await outer.boundingBox();
    expect(launchBox && launchBox.y + launchBox.height / 2).toBeLessThan(480);
    await expect.poll(async () => {
      const box = await outer.boundingBox();
      return box && [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)];
    }).toEqual([160, 520]);
    // Leaving viewport via pointer exit from #contact also sends the gooey up off-screen with zero scroll.
    const preLeaveY = await page.evaluate(() => window.scrollY);
    await page.mouse.move(-5, 520);
    await expect(outer).toBeHidden();
    await expect(dot).toBeHidden();
    expect(await page.evaluate(() => window.scrollY)).toBe(preLeaveY);
  }
});

test('elastic cursor uses Focus Gooey and behind-navbar sanctuaries on secondary routes', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'dark' });
  await page.goto('./work/code-review-agent/?theme=dark');
  const outer = page.locator('body > [data-cursor-layer="outer"]');
  const dot = page.locator('body > [data-cursor-layer="dot"]');
  const focus = page.locator('body > [data-cursor-layer="focus"]');
  const eligible = await page.evaluate(() =>
    matchMedia('(hover: hover) and (pointer: fine) and (forced-colors: none)').matches &&
    (CSS.supports('backdrop-filter', 'invert(1)') || CSS.supports('-webkit-backdrop-filter', 'invert(1)')));
  if (!eligible) return;

  // Fresh Case Study load (no portrait, no Focus Gooey): hidden behind the top navbar at 0% CPU.
  await expect(outer).toBeHidden();
  await expect(dot).toBeHidden();
  // Pointer enters on page content -> cursor emerges from behind the top navbar and docks OVER the navbar layer (z-index: 90).
  await page.mouse.move(220, 360);
  await expect(dot).toBeVisible();
  await expect(outer).toBeVisible();
  const caseLaunch = await outer.boundingBox();
  expect(caseLaunch && caseLaunch.y + caseLaunch.height / 2).toBeLessThan(330);
  await expect.poll(async () => {
    const box = await outer.boundingBox();
    return box && [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)];
  }).toEqual([220, 360]);
  // Slowly gliding the active cursor up toward and across the navbar stays OVER the navbar the whole way (never dips under or snaps!).
  for (const stepY of [140, 90, 75, 65, 32]) {
    await page.mouse.move(320, stepY);
    await expect(outer).not.toHaveAttribute('data-under-nav', 'true');
    await expect(outer).toHaveCSS('z-index', '90');
  }
  await page.mouse.move(220, 360);
  await expect.poll(async () => {
    const box = await outer.boundingBox();
    return box && [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)];
  }).toEqual([220, 360]);

  // Non-focus keys keep the active cursor calmly in place.
  await page.keyboard.press('a');
  await expect(outer).toBeVisible();
  await expect(dot).toBeVisible();

  // Focusing a link absorbs the cursor gooey into Focus Gooey (single unified creature).
  const backWork = page.locator('main a', { hasText: 'Work' }).first();
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
  await backWork.focus();
  await expect(focus).toBeVisible();
  await expect(outer).toBeHidden();
  await expect(dot).toBeHidden();

  // Moving the mouse buds the cursor back out of Focus Gooey's rim to the pointer.
  await page.mouse.move(520, 360);
  await expect(outer).toBeVisible();
  await expect(dot).toBeVisible();
  await expect.poll(async () => {
    const box = await outer.boundingBox();
    return box && [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)];
  }).toEqual([520, 360]);

  // Leaving viewport with Focus Gooey visible absorbs into Focus Gooey; clearing Focus Gooey retreats behind navbar.
  await page.mouse.move(-5, 360);
  await expect(focus).toBeVisible();
  await expect(outer).toBeHidden();
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur?.());
  await expect(focus).toBeHidden();
  await expect(outer).toBeHidden();
  await expect(dot).toBeHidden();

  // Re-entering directly on the navbar emerges from behind the navbar, routes around the bottom lip, and elevates OVER it (z-index: 90).
  const caseThemeBox = (await page.locator('label[for="theme-light"]').boundingBox())!;
  await page.mouse.move(caseThemeBox.x + caseThemeBox.width / 2, caseThemeBox.y + caseThemeBox.height / 2);
  await expect(outer).not.toHaveAttribute('data-under-nav', 'true');
  await expect(outer).toHaveCSS('z-index', '90');
  // Leaving from OVER the navbar dips over the lip and retreats behind the navbar with zero scroll.
  const caseScrollBefore = await page.evaluate(() => window.scrollY);
  await page.mouse.move(-5, caseThemeBox.y + caseThemeBox.height / 2);
  await expect(outer).toBeHidden();
  await expect(dot).toBeHidden();
  expect(await page.evaluate(() => window.scrollY)).toBe(caseScrollBefore);

  // Same behind-navbar sanctuary holds on /resume/.
  await page.goto('./resume/');
  await expect(outer).toBeHidden();
  await page.mouse.move(140, 260);
  await expect(outer).toBeVisible();
  await expect.poll(async () => {
    const box = await outer.boundingBox();
    return box && [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)];
  }).toEqual([140, 260]);
  await page.mouse.move(-5, 260);
  await expect(outer).toBeHidden();
  await expect(dot).toBeHidden();

  // Clicking "Read case study" on Home hands off the active cursor seamlessly onto the Case Study page without requiring another mouse move!
  await page.goto('./?theme=dark');
  const caseStudyLink = page.locator('#work a[data-cursor="wrap"][href*="work/code-review-agent"]').first();
  await caseStudyLink.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const linkBox = (await caseStudyLink.boundingBox())!;
  const clickX = Math.round(linkBox.x + linkBox.width / 2);
  const clickY = Math.round(linkBox.y + linkBox.height / 2);
  await page.mouse.move(clickX, clickY);
  await expect(outer).toBeVisible();
  await Promise.all([
    page.waitForURL(/\/work\/code-review-agent\/?/),
    page.mouse.click(clickX, clickY),
  ]);
  await expect(outer).toBeVisible();
  await expect(outer).toHaveCSS('z-index', '90');
  await expect.poll(async () => {
    const box = await outer.boundingBox();
    return box && Math.hypot((box.x + box.width / 2) - clickX, (box.y + box.height / 2) - clickY);
  }).toBeLessThan(8);

  // Same seamless handoff works in reverse (clicking "← Work" back to Home /#work) and across reload.
  await page.reload();
  await expect(outer).toBeVisible();
  const backToWork = page.locator('main a', { hasText: 'Work' }).first();
  const backBox = (await backToWork.boundingBox())!;
  const backX = Math.round(backBox.x + backBox.width / 2);
  const backY = Math.round(backBox.y + backBox.height / 2);
  await page.mouse.move(backX, backY);
  await Promise.all([
    page.waitForURL(/#work/),
    page.mouse.click(backX, backY),
  ]);
  await expect(outer).toBeVisible();
});

test('Tab keyboard focus wraps focused elements in the gooey wrapper without default outlines or focus underlines', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'dark' });
  await page.goto('./?theme=dark');
  await expect(page.locator('html')).toHaveAttribute('data-resume-ready', '');
  const focus = page.locator('body > [data-cursor-layer="focus"]');
  const outer = page.locator('body > [data-cursor-layer="outer"]');

  const supportsInvert = await page.evaluate(() =>
    CSS.supports('backdrop-filter', 'invert(1)') || CSS.supports('-webkit-backdrop-filter', 'invert(1)'));
  if (supportsInvert) {
    await expect(page.locator('html')).toHaveAttribute('data-focus-goo', 'true');
    await expect(page.locator('.skip-link')).toHaveCount(0);
    // Enter keyboard modality and focus the first nav link (macOS WebKit omits <a> from plain Tab unless Alt+Tab).
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
    const logo = page.locator('#site-header nav[aria-label="Primary"] a').first();
    await expect(logo).toBeFocused();
    await expect(focus).toBeVisible();
    await expect(focus).toHaveCSS('border-radius', '12px');
    await expect(focus).toHaveCSS('backdrop-filter', /invert\((1|100%)\)/);
    await expect(logo).toHaveCSS('outline-style', 'none');
    await expect.poll(async () => {
      const [lb, fb] = await Promise.all([logo.boundingBox(), focus.boundingBox()]);
      return lb && fb ? Math.round(fb.width - lb.width) : 0;
    }).toBe(16);

    // Tabbing through nav links wraps each item cleanly without adding default outline or bottom underline.
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    const aboutNav = page.locator('#site-header nav[aria-label="Primary"] a', { hasText: 'About' });
    await aboutNav.focus();
    await expect(aboutNav).toBeFocused();
    await expect(focus).toBeVisible();
    await expect(aboutNav).toHaveCSS('outline-style', 'none');
    const underlineTransform = await aboutNav.locator('span').evaluate(el => getComputedStyle(el, '::after').transform);
    expect(underlineTransform).toMatch(/^matrix\(0,/);
    const aboutBox = (await aboutNav.boundingBox())!;
    await expect.poll(async () => {
      const fb = await focus.boundingBox();
      return fb && [
        Math.round(fb.x + fb.width / 2 - (aboutBox.x + aboutBox.width / 2)) || 0,
        Math.round(fb.width),
        Math.round(fb.height),
      ];
    }).toEqual([0, Math.round(aboutBox.width + 16), Math.round(aboutBox.height + 16)]);

    // Focusing an element absorbs an idle mouse cursor cleanly into Focus Gooey (single creature),
    // and hovering that same focused control hands off seamlessly in place (no double invert).
    const eligible = await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine) and (forced-colors: none)').matches);
    if (eligible) {
      await page.mouse.move(120, 260);
      await expect(outer).toBeVisible();
      const heroEmail = page.locator('#home a[href^="mailto:"]');
      await heroEmail.focus();
      await expect(heroEmail).toBeFocused();
      await expect(focus).toBeVisible();
      await expect(outer).toBeHidden();
      await expect(heroEmail).toHaveCSS('outline-style', 'none');
      // Hovering the same focused control yields seamlessly to pointer wrapper (no double invert).
      const emailBox = (await heroEmail.boundingBox())!;
      await page.mouse.move(emailBox.x + emailBox.width / 2, emailBox.y + emailBox.height / 2);
      await expect(outer).toBeVisible();
      await expect(focus).toBeHidden();
    }

    // Solid Cornflower pill uses the same inverting gooey wrapper with a concentric capsule radius.
    const heroPill = page.locator('#home [data-resume-link]');
    await heroPill.focus();
    await expect(focus).toBeVisible();
    await expect(focus).toHaveCSS('mix-blend-mode', 'normal');
    await expect(focus).toHaveCSS('backdrop-filter', /invert\((1|100%)\)/);
    await expect.poll(async () => parseFloat(await focus.evaluate(el => getComputedStyle(el).borderTopLeftRadius))).toBeGreaterThan(20);

    // Dense stack rows hug cleanly with the same inverting gooey without overlapping sibling rows.
    const coreBtn = page.locator('#skills [data-skill-rail] [data-skill-id="react"]');
    await coreBtn.scrollIntoViewIfNeeded();
    await coreBtn.focus();
    await expect(focus).toBeVisible();
    await expect(focus).toHaveCSS('backdrop-filter', /invert\((1|100%)\)/);
    const rowBox = (await coreBtn.boundingBox())!;
    await expect.poll(async () => {
      const fb = await focus.boundingBox();
      return fb ? Math.round(fb.height - rowBox.height) : 0;
    }).toBe(4);

    // Contact Nanodes glyph & branding use only the gooey wrapper with zero black/CanvasText outline or solid focus pill.
    const nanodesZone = page.locator('#ascii-interactive-zone');
    await nanodesZone.scrollIntoViewIfNeeded();
    const nanodesGlyph = nanodesZone.locator('.nanodes-glyph');
    await expect(nanodesGlyph).toBeVisible();
    await nanodesGlyph.focus();
    await expect(focus).toBeVisible();
    await expect(nanodesGlyph).toHaveCSS('outline-style', 'none');
    const nanodesBranding = nanodesZone.locator('.nanodes-branding');
    await nanodesBranding.focus();
    await expect(focus).toBeVisible();
    await expect(nanodesBranding).toHaveCSS('outline-style', 'none');
    const brandingBeforeBg = await nanodesBranding.evaluate(el => getComputedStyle(el, '::before').backgroundColor);
    expect(brandingBeforeBg).toBe('rgba(0, 0, 0, 0)');

    // Works consistently across secondary routes (/resume/ & /work/...).
    await page.goto('./resume/');
    await expect(page.locator('html')).toHaveAttribute('data-focus-goo', 'true');
    const backHome = page.locator('main a', { hasText: /Back home/ });
    await page.keyboard.press('Tab');
    await backHome.focus();
    await expect(focus).toBeVisible();
    await expect(backHome).toHaveCSS('outline-style', 'none');

    // Reduced motion restores accessible CSS outlines and disables Focus Gooey.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(page.locator('html')).not.toHaveAttribute('data-focus-goo', 'true');
    await expect(focus).toBeHidden();
    await expect(backHome).toHaveCSS('outline-style', 'solid');
  }
});

test('Contact email copy button announces status without shifting layout', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#contact');
  const trigger = page.getByRole('button', { name: /Copy kashifrezwi850@gmail\.com/ });
  await expect(trigger).toBeVisible();
  const before = await trigger.boundingBox();
  await trigger.click();
  await expect(page.locator('#contact [role="status"]')).toHaveText(/Copied|Copy failed/);
  expect(await trigger.boundingBox()).toEqual(before);
});

test('hidden cursor shade card defaults to Classic, stays absent until triggered, saves chosen shade after close, and passes axe', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'dark' });
  await page.goto('./?theme=dark');
  const lab = page.locator('[data-cursor-lab]');
  const focusLayer = page.locator('[data-cursor-layer="focus"]');

  // Card is completely hidden by default and default shade is Classic (pure #ffffff / invert(100%)).
  await expect(lab).toHaveCount(0);
  await expect.poll(() =>
    page.locator('[data-cursor-layer="outer"] linearGradient stop').first().evaluate(el => getComputedStyle(el).stopColor),
  ).toBe('rgb(255, 255, 255)');
  await expect(focusLayer).toHaveCSS('background-image', 'none');
  await expect(focusLayer).toHaveCSS('backdrop-filter', /^invert\((1|100%)\)$/);

  // Explicit URL parameter opens the card on Classic; selecting Afterglow saves it.
  await page.goto('./?theme=dark&cursor=lab');
  await expect(lab).toBeVisible();
  await expect(lab.getByRole('radio', { name: /Classic/ })).toBeChecked();
  await lab.locator('label', { hasText: 'Afterglow' }).click();
  await expect(lab.getByRole('radio', { name: 'Afterglow' })).toBeChecked();
  await expect(page).toHaveURL(/cursor=lab&shade=afterglow|shade=afterglow&cursor=lab/);
  await expect.poll(() =>
    page.locator('[data-cursor-layer="outer"] linearGradient stop').first().evaluate(el => getComputedStyle(el).stopColor),
  ).toBe('rgb(199, 184, 146)');

  // Collapse & expand work while the card is open.
  await lab.getByRole('button', { name: 'Collapse shade picker' }).click();
  await expect(lab.getByRole('button', { name: 'Expand shade picker' })).toHaveAttribute('aria-expanded', 'false');
  await lab.getByRole('button', { name: 'Expand shade picker' }).click();
  await expect(lab.getByRole('button', { name: 'Collapse shade picker' })).toHaveAttribute('aria-expanded', 'true');

  // Closing the card completely removes it from DOM and strips URL params while KEEPING Afterglow saved!
  await lab.getByRole('button', { name: 'Close shade picker' }).click();
  await expect(lab).toHaveCount(0);
  await expect(page).not.toHaveURL(/cursor=lab|shade=/);
  await expect.poll(() =>
    page.locator('[data-cursor-layer="outer"] linearGradient stop').first().evaluate(el => getComputedStyle(el).stopColor),
  ).toBe('rgb(199, 184, 146)');

  // Navigating to a secondary route and reloading keep the card hidden and preserve Afterglow.
  const caseStudyLink = page.locator('#work a[href*="work/code-review-agent"]').first();
  await caseStudyLink.scrollIntoViewIfNeeded();
  await Promise.all([page.waitForURL(/\/work\/code-review-agent\/?/), caseStudyLink.click()]);
  await expect(lab).toHaveCount(0);
  await expect.poll(() =>
    page.locator('[data-cursor-layer="outer"] linearGradient stop').first().evaluate(el => getComputedStyle(el).stopColor),
  ).toBe('rgb(199, 184, 146)');
  await page.reload();
  await expect(lab).toHaveCount(0);
  await expect.poll(() =>
    page.locator('[data-cursor-layer="outer"] linearGradient stop').first().evaluate(el => getComputedStyle(el).stopColor),
  ).toBe('rgb(199, 184, 146)');

  // Alt+Shift+G opens the card with Afterglow checked, and Escape removes it cleanly.
  await page.keyboard.press('Alt+Shift+KeyG');
  await expect(lab).toBeVisible();
  await expect(lab.getByRole('radio', { name: 'Afterglow' })).toBeChecked();
  await page.keyboard.press('Escape');
  await expect(lab).toHaveCount(0);

  // Knocking 5 times on Kashif's Hero portrait opens the hidden card on Home.
  await page.goto('./?theme=dark');
  await expect(lab).toHaveCount(0);
  const portrait = page.locator('[data-portrait-blob]');
  await expect(portrait).toBeVisible();
  for (let i = 0; i < 5; i++) await portrait.click();
  await expect(lab).toBeVisible();

  // Verify axe WCAG 2.2 AA compliance in both dark and light themes while the Shades card is open.
  if (browserName === 'chromium') {
    for (const scheme of ['dark', 'light']) {
      await page.goto(`./?theme=${scheme}&cursor=lab&shade=cornflower`);
      await expect(lab.getByRole('radio', { name: 'Cornflower' })).toBeChecked();
      await page.addScriptTag({ path: axeScript });
      const { violations } = await page.evaluate((tags) => {
        const axe = (window as Window & { axe?: { run: (options: RunOptions) => Promise<AxeResults> } }).axe;
        if (!axe) throw new Error('axe failed to initialize');
        return axe.run({ runOnly: { type: 'tag', values: tags } });
      }, ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']);
      expect(violations.map(({ id, nodes }) => ({ id, nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })) })), `Shade Lab ${scheme}`).toEqual([]);
    }
  }
});

test('window switches, stationary clicks, and scroll-back never strand the cursor or hijack it into stale Tab focus', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'dark' });
  await page.goto('./?theme=dark');
  const outer = page.locator('body > [data-cursor-layer="outer"]');
  const dot = page.locator('body > [data-cursor-layer="dot"]');
  const focus = page.locator('body > [data-cursor-layer="focus"]');
  const portrait = page.locator('[data-portrait-blob]');
  const eligible = await page.evaluate(() =>
    matchMedia('(hover: hover) and (pointer: fine) and (forced-colors: none)').matches &&
    (CSS.supports('backdrop-filter', 'invert(1)') || CSS.supports('-webkit-backdrop-filter', 'invert(1)')));
  if (!eligible) return;

  // 1. Active cursor + keyboard focus (so BOTH Tab Focus Gooey and Profile Gooey exist), then switch desktop windows (blur).
  await page.mouse.move(340, 260);
  await expect(outer).toBeVisible();
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
  const heroEmail = page.locator('#home a[href^="mailto:"]');
  await heroEmail.focus();
  await expect(focus).toBeVisible();
  await expect(outer).toBeHidden();

  // Window blur hides stale Focus Gooey and parks the cursor cleanly in the Hero Profile Gooey (even with pointerInside=true).
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(focus).toBeHidden();
  await expect(portrait).toHaveAttribute('data-portrait-mode', 'merged');
  await expect(outer).toBeVisible();

  // Returning to the window while moving the mouse brings the cursor straight to the pointer
  // even when window.focus fires concurrently — it must NEVER get hijacked back into heroEmail!
  await page.mouse.move(420, 260);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(dot).toBeVisible();
  await expect(outer).toBeVisible();
  await expect.poll(async () => {
    const box = await outer.boundingBox();
    return box && [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)];
  }).toEqual([420, 260]);

  // 2. Stationary pointerover after leaving wakes the cursor from Profile Gooey without needing a mouse wiggle.
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(dot).toBeHidden();
  await expect(portrait).toHaveAttribute('data-portrait-mode', 'merged');
  await page.evaluate(() => {
    window.dispatchEvent(new Event('focus'));
    const target = document.elementFromPoint(260, 240) ?? document.body;
    target.dispatchEvent(new PointerEvent('pointerover', {
      bubbles: true,
      pointerType: 'mouse',
      isPrimary: true,
      buttons: 0,
      clientX: 260,
      clientY: 240,
    }));
  });
  await expect(dot).toBeVisible();
  await expect(outer).toBeVisible();
  await expect.poll(async () => {
    const box = await outer.boundingBox();
    return box && [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)];
  }).toEqual([260, 240]);

  // 2b. Stationary click (pointerdown + pointerup without moving) also wakes the cursor cleanly from Profile Gooey.
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(dot).toBeHidden();
  await expect(portrait).toHaveAttribute('data-portrait-mode', 'merged');
  await page.evaluate(() => {
    window.dispatchEvent(new Event('focus'));
    const target = document.elementFromPoint(290, 240) ?? document.body;
    const init: PointerEventInit = {
      bubbles: true,
      pointerType: 'mouse',
      isPrimary: true,
      buttons: 0,
      clientX: 290,
      clientY: 240,
    };
    target.dispatchEvent(new PointerEvent('pointerdown', { ...init, buttons: 1 }));
    target.dispatchEvent(new PointerEvent('pointerup', init));
  });
  await expect(dot).toBeVisible();
  await expect(outer).toBeVisible();
  await expect.poll(async () => {
    const box = await outer.boundingBox();
    return box && [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)];
  }).toEqual([290, 240]);

  // 3. Scrolling a previously Tab-focused link out of view and back into view never steals an active mouse cursor.
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
  await heroEmail.focus();
  await expect(focus).toBeVisible();
  await page.mouse.move(320, 240);
  await expect(outer).toBeVisible();
  await page.locator('#contact').scrollIntoViewIfNeeded();
  await expect(focus).toBeHidden();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(focus).toBeVisible();
  await expect(outer).toBeVisible();
  await expect(dot).toBeVisible();
  await expect.poll(async () => {
    const box = await outer.boundingBox();
    return box && [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)];
  }).toEqual([320, 240]);
});

test('portrait and teammate raw skeletons reveal on roaming and hover without altering gooey shape, size, or color inversion', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'dark' });
  const scanRequests: string[] = [];
  const pageErrors: string[] = [];
  page.on('request', req => {
    if (req.url().includes('portrait-scan')) scanRequests.push(req.url());
  });
  page.on('pageerror', err => pageErrors.push(err.message));

  await page.goto('./?theme=dark');
  const portrait = page.locator('[data-portrait-blob]');
  const scanLayer = portrait.locator('[data-portrait-scan]');
  const outer = page.locator('body > [data-cursor-layer="outer"]');
  const stroke = page.locator('body > [data-cursor-layer="stroke"]');
  const dot = page.locator('body > [data-cursor-layer="dot"]');
  const focus = page.locator('body > [data-cursor-layer="focus"]');
  const strokePath = stroke.locator('path');
  const eligible = await page.evaluate(() =>
    matchMedia('(hover: hover) and (pointer: fine) and (forced-colors: none)').matches &&
    (CSS.supports('backdrop-filter', 'invert(1)') || CSS.supports('-webkit-backdrop-filter', 'invert(1)')));
  if (!eligible) return;

  const checkPortraitAlignment = async () =>
    page.evaluate(() => {
      const photo = document.querySelector('[data-portrait-photo]');
      const clipPath = document.querySelector('[data-portrait-photo] clipPath path');
      const rimPath = document.querySelector('[data-cursor-layer="stroke"] path');
      const rimSvg = document.querySelector('[data-cursor-layer="stroke"]');
      const invPath = document.querySelector('[data-cursor-layer="outer"] path');
      if (!photo || !clipPath || !rimPath || !rimSvg || !invPath) return null;
      const pRect = photo.getBoundingClientRect();
      const sRect = rimSvg.getBoundingClientRect();
      const rimCenterX = sRect.left + sRect.width / 2;
      const rimCenterY = sRect.top + sRect.height / 2;
      const match = clipPath.getAttribute('transform')?.match(
        /^translate\((-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)\) scale\((-?\d+(?:\.\d+)?)\) translate\(-130 -130\)$/,
      );
      if (!match) return null;
      const [, tx, ty, scale] = match.map(Number);
      return {
        samePath: clipPath.getAttribute('d') === rimPath.getAttribute('d'),
        driftPx: Math.hypot(pRect.left + tx - rimCenterX, pRect.top + ty - rimCenterY),
        scale,
        rimTransform: rimPath.getAttribute('transform'),
        invOpacity: getComputedStyle(invPath).opacity,
      };
    });

  // 1. Roaming gooey over Kashif's portrait reveals the raw skeleton while keeping the exact 28px inverting orb untouched.
  await expect(portrait).toHaveAttribute('data-portrait-mode', 'merged');
  await expect(portrait).toHaveAttribute('data-portrait-scan-ready', 'true');
  await expect(portrait).toHaveAttribute('data-portrait-scan-active', 'true');
  await expect(outer).toHaveAttribute('data-reveal-kind', 'portrait');
  await expect(outer).toHaveCSS('mix-blend-mode', 'difference');
  await expect(scanLayer).toBeVisible();
  await expect(scanLayer).toHaveAttribute('aria-hidden', 'true');
  await expect(scanLayer).toHaveCSS('pointer-events', 'none');
  await expect(page.locator('[data-portrait-scan]')).toHaveCount(1);
  expect(scanRequests.length).toBe(1);
  await expect.poll(async () => {
    const aligned = await checkPortraitAlignment();
    return (
      aligned &&
      aligned.samePath &&
      Math.abs(aligned.scale - 1) < 0.01 &&
      aligned.rimTransform === null &&
      aligned.invOpacity === '1' &&
      aligned.driftPx <= 1
    );
  }).toBe(true);

  // 2. A single direct hover from roaming onto Kashif's eyes preserves the exact 28px inverting orb within 1 CSS px.
  const box = (await portrait.boundingBox())!;
  const eyeX = Math.round(box.x + box.width * 0.50);
  const eyeY = Math.round(box.y + box.height * 0.34);
  await page.mouse.move(eyeX, eyeY);
  await expect(portrait).toHaveAttribute('data-portrait-scan-active', 'true');
  await expect(outer).toHaveAttribute('data-reveal-kind', 'portrait');
  await expect(scanLayer).toBeVisible();
  await expect.poll(async () => {
    const aligned = await checkPortraitAlignment();
    return (
      aligned &&
      aligned.samePath &&
      Math.abs(aligned.scale - 1) < 0.01 &&
      aligned.rimTransform === null &&
      aligned.invOpacity === '1' &&
      aligned.driftPx <= 1
    );
  }).toBe(true);

  // 3. Sweeping down to the lower blazer edge keeps the raw skeleton revealed consistently, and moving clear off the portrait hides it.
  const firstTransform = await portrait.locator('clipPath path').getAttribute('transform');
  const blazerX = Math.round(box.x + box.width * 0.54);
  const blazerY = Math.round(box.y + box.height / 2 + 134);
  for (let i = 1; i <= 10; i++) {
    await page.mouse.move(eyeX + ((blazerX - eyeX) * i) / 10, eyeY + ((blazerY - eyeY) * i) / 10);
  }
  await expect(portrait).toHaveAttribute('data-portrait-scan-active', 'true');
  await expect(scanLayer).toBeVisible();
  await expect.poll(() => portrait.locator('clipPath path').getAttribute('transform')).not.toBe(firstTransform);
  await page.mouse.move(120, 260);
  await expect(portrait).not.toHaveAttribute('data-portrait-scan-active', 'true');
  await expect(scanLayer).toBeHidden();

  // 4. Both teammate avatars reveal raw skeletons BOTH when the unwrapped 49px fluid gooey overlaps their edge
  //    AND when wrapped inside the exact original 64x64 inverting link box (preserving links + Focus Gooey).
  const avatars = page.locator('#testimonials [data-avatar-reveal]');
  await expect(avatars).toHaveCount(2);
  for (let i = 0; i < 2; i++) {
    const avatar = avatars.nth(i);
    await avatar.scrollIntoViewIfNeeded();
    // Wait for scroll-reveal entrance transitions on #testimonials to stop shifting the avatar vertically.
    let prevY = NaN;
    await expect.poll(async () => {
      const boxNow = await avatar.boundingBox();
      if (!boxNow) return false;
      const settled = Number.isFinite(prevY) && Math.abs(boxNow.y - prevY) < 0.5;
      prevY = boxNow.y;
      return settled;
    }, { intervals: [150, 150, 150, 200] }).toBe(true);
    const aBox = (await avatar.boundingBox())!;
    // First hover just below-right of the avatar so the gooey stays unwrapped fluid while overlapping its lower edge.
    await page.mouse.move(aBox.x + aBox.width / 2 + 12, aBox.y + aBox.height + 10, { steps: 8 });
    await expect(avatar).toHaveAttribute('data-avatar-scan-ready', 'true');
    await expect(avatar).toHaveAttribute('data-avatar-scan-active', 'true');
    await expect(avatar.locator('[data-avatar-scan]')).toBeVisible();
    await expect(dot).toBeVisible();
    await expect(stroke).toHaveAttribute('data-active', 'true');
    await expect.poll(async () =>
      avatar.evaluate(el => {
        const clipPath = el.querySelector('clipPath path');
        const rimPath = document.querySelector('[data-cursor-layer="stroke"] path');
        return Boolean(clipPath && rimPath && clipPath.getAttribute('d') === rimPath.getAttribute('d'));
      }),
    ).toBe(true);

    // Re-read settled avatar rect (card hover lift shifts -2px) then glide directly onto the avatar link.
    const hoveredBox = (await avatar.boundingBox())!;
    await page.mouse.move(hoveredBox.x + hoveredBox.width / 2, hoveredBox.y + hoveredBox.height / 2, { steps: 6 });
    await expect(avatar).toHaveAttribute('data-avatar-scan-active', 'true');
    await expect(avatar.locator('[data-avatar-scan]')).toBeVisible();
    await expect(outer).toHaveAttribute('data-reveal-kind', 'portrait');
    await expect(stroke).toBeHidden();
    await expect(outer).toHaveCSS('border-radius', '12px');
    await expect(outer).toHaveCSS('backdrop-filter', /invert\((1|100%)\)/);
    await expect.poll(async () => {
      const ob = await outer.boundingBox();
      return ob && Math.round(ob.width) >= 62 && Math.round(ob.width) <= 68 && Math.round(ob.height) >= 62 && Math.round(ob.height) <= 68;
    }).toBe(true);
    await expect.poll(() => avatar.locator('clipPath path').getAttribute('d')).toMatch(/^M .+ A .+ Z$/);
  }
  const firstAvatarLink = page.locator('#testimonials a:has([data-avatar-reveal])').first();
  await expect(firstAvatarLink).toHaveAttribute('href', /linkedin\.com/);
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
  await firstAvatarLink.focus();
  await expect(firstAvatarLink).toBeFocused();
  await expect(focus).toBeVisible();

  // 5. Desktop compact 220px wrapper (900px viewport) also aligns cleanly in light theme.
  await page.setViewportSize({ width: 900, height: 844 });
  await page.goto('./?theme=light');
  await expect(portrait).toHaveAttribute('data-blob-enhanced', 'true');
  const compactBox = (await portrait.boundingBox())!;
  expect(Math.round(compactBox.width)).toBe(220);
  const cX = Math.round(compactBox.x + compactBox.width * 0.5);
  const cY = Math.round(compactBox.y + compactBox.height * 0.45);
  await page.mouse.move(cX, cY);
  await expect(portrait).toHaveAttribute('data-portrait-scan-active', 'true');
  await expect(scanLayer).toBeVisible();

  // 6. Save-Data connection skips downloading portrait-scan.avif and keeps the portrait cleanly on the base photo.
  const saveDataContext = await page.context().browser()!.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'no-preference',
    colorScheme: 'dark',
  });
  const saveDataPage = await saveDataContext.newPage();
  const saveDataRequests: string[] = [];
  saveDataPage.on('request', req => {
    if (req.url().includes('portrait-scan')) saveDataRequests.push(req.url());
  });
  await saveDataPage.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'connection', {
      configurable: true,
      get: () => ({ saveData: true, effectiveType: '4g' }),
    });
  });
  await saveDataPage.goto(page.url().replace(/\?theme=light$/, '?theme=dark'));
  const sdPortrait = saveDataPage.locator('[data-portrait-blob]');
  await expect(sdPortrait).toHaveAttribute('data-portrait-mode', 'merged');
  await saveDataPage.waitForTimeout(300);
  expect(saveDataRequests).toEqual([]);
  await expect(sdPortrait).not.toHaveAttribute('data-portrait-scan-active', 'true');
  await expect(sdPortrait.locator('[data-portrait-scan]')).toBeHidden();
  await saveDataContext.close();

  // 7. Failed decode falls back cleanly to the base portrait alone without errors.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.route('**/portrait-scan.avif', route => route.abort());
  await page.goto('./?theme=light');
  await expect(portrait).toHaveAttribute('data-blob-enhanced', 'true');
  const lightBox = (await portrait.boundingBox())!;
  const lCx = Math.round(lightBox.x + lightBox.width / 2);
  const lCy = Math.round(lightBox.y + lightBox.height / 2);
  await page.mouse.move(lCx, lCy);
  await expect(portrait).toHaveAttribute('data-portrait-mode', 'merged');
  await page.waitForTimeout(300);
  await expect(portrait).not.toHaveAttribute('data-portrait-scan-ready', 'true');
  await expect(portrait).not.toHaveAttribute('data-portrait-scan-active', 'true');
  await expect(scanLayer).toBeHidden();
  const baseComplete = await portrait.locator('img').first().evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0);
  expect(baseComplete).toBe(true);
  const fallbackRim = await strokePath.boundingBox();
  expect(fallbackRim && Math.min(fallbackRim.width, fallbackRim.height)).toBeLessThan(38);
  expect(pageErrors).toEqual([]);
});

test('adaptive wordmark (Variant C) preserves header geometry, single DOM text, and contrast-guarded split-clip', async ({ page, browserName }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', err => pageErrors.push(err.message));

  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'dark' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./?theme=dark');
  await expect(page.locator('#site-header')).toHaveAttribute('data-enhanced', '');

  const logo = page.locator('#site-header nav[aria-label="Primary"] a').first();
  const visual = logo.locator('[data-wordmark]');

  // Single semantic text node, editorial sans typography, preserved magnetic hook.
  await expect(logo).toHaveText('Kashif Rezwi');
  await expect(logo).toHaveAttribute('aria-label', 'Kashif Rezwi home');
  await expect(logo).toHaveAttribute('data-cursor', 'magnetic');
  await expect(visual).toHaveAttribute('data-wordmark', 'Kashif Rezwi');
  await expect(logo).toHaveCSS('font-size', '21px');
  await expect(logo).toHaveCSS('font-weight', '600');

  // Exact header height lock and zero horizontal overflow across desktop & mobile widths.
  for (const [width, expectedHeight] of [[1440, 65], [1024, 65], [768, 65], [641, 65], [640, 59], [390, 59], [320, 59]] as const) {
    await page.setViewportSize({ width, height: 800 });
    await expect.poll(() => page.evaluate(() => {
      const h = document.getElementById('site-header')!;
      const nav = h.querySelector('nav[aria-label="Primary"]')!;
      const logoEl = nav.querySelector('a')!;
      const headerRect = h.getBoundingClientRect();
      const logoRect = logoEl.getBoundingClientRect();
      const navLinks = nav.querySelector('ul');
      const linksRect = navLinks && getComputedStyle(navLinks).display !== 'none' ? navLinks.getBoundingClientRect() : null;
      const menuBtn = document.getElementById('mobile-menu-btn');
      const menuRect = menuBtn && getComputedStyle(menuBtn).display !== 'none' ? menuBtn.getBoundingClientRect() : null;
      const themeGroup = h.querySelector('[data-theme-group]');
      const themeRect = themeGroup && getComputedStyle(themeGroup).display !== 'none' ? themeGroup.getBoundingClientRect() : null;
      return {
        headerHeight: Math.round(headerRect.height),
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
        logoWraps: logoEl.getClientRects().length > 1,
        overlapsLinks: !!linksRect && logoRect.right > linksRect.left - 2,
        overlapsMenu: !!menuRect && logoRect.right > menuRect.left - 4,
        themeClipped: !!themeRect && themeRect.right > window.innerWidth - 4,
        linksOverlapTheme: !!linksRect && !!themeRect && linksRect.right > themeRect.left - 2,
      };
    }), { message: `header geometry at ${width}px` }).toEqual({
      headerHeight: expectedHeight,
      overflowX: 0,
      logoWraps: false,
      overlapsLinks: false,
      overlapsMenu: false,
      themeClipped: false,
      linksOverlapTheme: false,
    });
  }

  // Variant C contrast guardrail: activates crisp #111111 split-clip over an airy light seam,
  // clamps on midtones, and disengages ::after cleanly on keyboard focus.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => {
    const h = document.getElementById('site-header')!;
    h.style.background = 'rgba(255, 255, 255, 0.14)';
    const logoRect = h.querySelector('[data-wordmark]')!.getBoundingClientRect();
    const probe = document.createElement('div');
    probe.id = 'wordmark-seam-probe';
    probe.dataset.wordmarkSurface = 'light';
    probe.style.cssText = `position:fixed;top:0;left:${Math.round(logoRect.left + logoRect.width / 2)}px;width:400px;height:120px;z-index:1;pointer-events:none;`;
    document.body.appendChild(probe);
    window.dispatchEvent(new Event('resize'));
  });
  await expect(logo).toHaveAttribute('data-wordmark-split', 'active');
  const activeVars = await logo.evaluate(el => ({
    ink: el.style.getPropertyValue('--logo-split-ink').trim(),
    clip: el.style.getPropertyValue('--logo-split-clip').trim(),
  }));
  expect(activeVars.ink).toBe('#111111');
  expect(activeVars.clip).toMatch(/^inset\(0\.0px 0\.0px 0\.0px \d+\.\dpx\)$/);
  await expect.poll(() =>
    visual.evaluate(el => parseFloat(getComputedStyle(el, '::after').opacity)),
  ).toBeGreaterThan(0.95);

  // Keyboard focus disengages the split layer so Focus Gooey inverts cleanly.
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
  await expect(logo).toBeFocused();
  await expect.poll(() =>
    visual.evaluate(el => parseFloat(getComputedStyle(el, '::after').opacity)),
  ).toBeLessThan(0.05);

  // Midtone surface clamps back to base ink cleanly.
  await page.evaluate(() => {
    const probe = document.getElementById('wordmark-seam-probe')!;
    probe.dataset.wordmarkSurface = 'midtone';
    window.dispatchEvent(new Event('resize'));
  });
  await expect(logo).not.toHaveAttribute('data-wordmark-split', 'active');

  // Cleanup probe & verify zero errors.
  await page.evaluate(() => {
    document.getElementById('wordmark-seam-probe')?.remove();
    document.getElementById('site-header')!.style.removeProperty('background');
  });
  expect(pageErrors).toEqual([]);
});

test('adaptive header glass transitions rest -> scrolled -> dense and respects forced colors', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./?theme=dark');
  const header = page.locator('#site-header');
  await expect(header).toHaveAttribute('data-enhanced', '');

  // 1. Clean top of Hero: airy rest state.
  await expect(header).toHaveAttribute('data-glass-state', 'rest');
  const restBg = await header.evaluate(el => getComputedStyle(el).backgroundColor);

  // 2. Scrolled into About (text & glass cards): balanced scrolled state.
  await page.evaluate(() => {
    const aboutTop = document.getElementById('about')!.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: Math.round(aboutTop - 65), behavior: 'instant' });
  });
  await expect(header).toHaveAttribute('data-glass-state', 'scrolled');
  const scrolledBg = await header.evaluate(el => getComputedStyle(el).backgroundColor);

  // 3. Scrolling directly over a dark Work cover image: dense frosted state.
  await page.evaluate(() => {
    const cover = document.querySelector('#work [data-wordmark-surface]')!;
    const coverTop = cover.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: Math.round(coverTop - 20), behavior: 'instant' });
  });
  await expect(header).toHaveAttribute('data-glass-state', 'dense');
  const denseBg = await header.evaluate(el => getComputedStyle(el).backgroundColor);

  // Alpha monotonically deepens: rest < scrolled < dense.
  expect(alphaOf(restBg)).toBeLessThan(alphaOf(scrolledBg));
  expect(alphaOf(scrolledBg)).toBeLessThan(alphaOf(denseBg));
  expect(alphaOf(denseBg)).toBeGreaterThanOrEqual(0.8);

  // 4. Forced colors disables backdrop-filter and paints an opaque system surface across all states.
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(header).toHaveCSS('backdrop-filter', 'none');
  const forcedBg = await header.evaluate(el => getComputedStyle(el).backgroundColor);
  expect(alphaOf(forcedBg)).toBe(1);
});

test('balanced 3-zone desktop navbar centers primary links and groups Resume with theme controls', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./?theme=dark');
  const header = page.locator('#site-header');
  await expect(header).toHaveAttribute('data-enhanced', '');

  // Resume is grouped with the theme control (outside the primary link list).
  const grouping = await page.evaluate(() => {
    const nav = document.querySelector('#site-header nav[aria-label="Primary"]')!;
    const list = nav.querySelector('ul')!;
    const resume = nav.querySelector('[data-resume-link]')!;
    const theme = nav.querySelector('[data-theme-group]')!;
    return {
      listCount: list.querySelectorAll('a').length,
      resumeInList: list.contains(resume),
      sharedParent: resume.parentElement === theme.parentElement,
      resumeBeforeTheme: Boolean(resume.compareDocumentPosition(theme) & Node.DOCUMENT_POSITION_FOLLOWING),
    };
  });
  expect(grouping).toEqual({
    listCount: 5,
    resumeInList: false,
    sharedParent: true,
    resumeBeforeTheme: true,
  });

  // Primary navigation sits dead-center on the container axis at >= 921px.
  for (const width of [1440, 1152, 960, 921]) {
    await page.setViewportSize({ width, height: 800 });
    const delta = await page.evaluate(() => {
      const nav = document.querySelector('#site-header nav[aria-label="Primary"]')!.getBoundingClientRect();
      const list = document.querySelector('#site-header nav[aria-label="Primary"] ul')!.getBoundingClientRect();
      return Math.abs((nav.left + nav.width / 2) - (list.left + list.width / 2));
    });
    expect(delta, `center offset at ${width}px`).toBeLessThanOrEqual(2);
  }

  // Zero overlap, wrapping, or clipping across the 920/921px drawer breakpoint and mobile.
  for (const [width, expectedHeight, expectDrawer] of [
    [921, 65, false],
    [920, 65, true],
    [768, 65, true],
    [641, 65, true],
    [640, 59, true],
    [390, 59, true],
    [320, 59, true],
  ] as const) {
    await page.setViewportSize({ width, height: 800 });
    await expect.poll(() => page.evaluate(() => {
      const h = document.getElementById('site-header')!;
      const nav = h.querySelector('nav[aria-label="Primary"]')!;
      const logo = nav.querySelector('a')!.getBoundingClientRect();
      const list = nav.querySelector('ul');
      const listRect = list && getComputedStyle(list).display !== 'none' ? list.getBoundingClientRect() : null;
      const resume = nav.querySelector('[data-resume-link]');
      const resumeRect = resume && getComputedStyle(resume.parentElement!).display !== 'none' ? resume.getBoundingClientRect() : null;
      const theme = nav.querySelector('[data-theme-group]');
      const themeRect = theme && getComputedStyle(theme.parentElement!).display !== 'none' ? theme.getBoundingClientRect() : null;
      const menuBtn = document.getElementById('mobile-menu-btn')!;
      const menuStyle = getComputedStyle(menuBtn);
      const menuRect = menuStyle.display !== 'none' ? menuBtn.getBoundingClientRect() : null;
      return {
        height: Math.round(h.getBoundingClientRect().height),
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
        drawerVisible: !!menuRect,
        menuTapOk: !menuRect || Math.min(menuRect.width, menuRect.height) >= 44,
        logoOverlapsLinks: !!listRect && logo.right > listRect.left - 2,
        logoOverlapsMenu: !!menuRect && logo.right > menuRect.left - 4,
        linksOverlapResume: !!listRect && !!resumeRect && listRect.right > resumeRect.left - 2,
        themeClipped: !!themeRect && themeRect.right > window.innerWidth - 4,
      };
    }), { message: `layout at ${width}px` }).toEqual({
      height: expectedHeight,
      overflowX: 0,
      drawerVisible: expectDrawer,
      menuTapOk: true,
      logoOverlapsLinks: false,
      logoOverlapsMenu: false,
      linksOverlapResume: false,
      themeClipped: false,
    });
  }

  // Opening the drawer at tablet width (768px) works and auto-closes across 920 -> 921px.
  await page.setViewportSize({ width: 768, height: 800 });
  const menuBtn = page.getByRole('button', { name: 'Open menu' });
  await menuBtn.click();
  await expect(page.locator('#mobile-nav')).toHaveAttribute('data-open', 'true');
  await expect(page.locator('#mobile-nav [data-resume-link]')).toBeVisible();
  await page.setViewportSize({ width: 921, height: 800 });
  await expect(page.locator('#mobile-nav')).toHaveAttribute('data-open', 'false');

  // 200% root text zoom on 1440px desktop wraps cleanly via flexbox without overlap or clipping in all engines.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  await expect.poll(() => page.evaluate(() => {
    const nav = document.querySelector('#site-header nav[aria-label="Primary"]')!;
    const logo = nav.querySelector('a')!.getBoundingClientRect();
    const list = nav.querySelector('ul')!.getBoundingClientRect();
    const tools = nav.querySelector('[data-resume-link]')!.parentElement!.getBoundingClientRect();
    const overlap = (a: DOMRect, b: DOMRect) => a.right > b.left + 1 && a.left < b.right - 1 && a.bottom > b.top + 1 && a.top < b.bottom - 1;
    return {
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
      logoToolsOverlap: overlap(logo, tools),
      logoLinksOverlap: overlap(logo, list),
      linksToolsOverlap: overlap(list, tools),
      toolsTopSafe: tools.top >= 4,
      toolsClipped: tools.right > window.innerWidth - 1,
      clearanceMatches: Math.abs(parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) - nav.getBoundingClientRect().bottom - 1) <= 1,
    };
  })).toEqual({
    overflowX: 0,
    logoToolsOverlap: false,
    logoLinksOverlap: false,
    linksToolsOverlap: false,
    toolsTopSafe: true,
    toolsClipped: false,
    clearanceMatches: true,
  });

  // Native hash navigation must honor the now taller primary row, not the original 65 px token.
  await page.evaluate(() => { location.hash = 'about'; });
  const anchorGeometry = () => page.evaluate(() => {
    const header = document.getElementById('site-header')!.getBoundingClientRect();
    const section = document.getElementById('about')!.getBoundingClientRect();
    return {
      sectionTop: section.top,
      headerBottom: header.bottom,
      scrollPaddingTop: getComputedStyle(document.documentElement).scrollPaddingTop,
      scrollY: window.scrollY,
      delta: section.top - header.bottom,
    };
  });
  try {
    await expect.poll(async () => Math.abs((await anchorGeometry()).delta)).toBeLessThanOrEqual(1);
  } catch (error) {
    // Keep the exact 1px gate, but expose the signed discrepancy on failure.
    await test.info().attach('zoomed-anchor-geometry', { body: JSON.stringify(await anchorGeometry()), contentType: 'application/json' });
    throw error;
  }

  // A user-activated native link must land at the same clearance after text resize.
  await page.evaluate(() => { location.hash = 'home'; });
  await header.locator('nav[aria-label="Primary"]').getByRole('link', { name: 'About', exact: true }).click();
  await expect.poll(async () => Math.abs((await anchorGeometry()).delta)).toBeLessThanOrEqual(1);

  // Narrow text enlargement must retain the whole wordmark and a usable menu target.
  await page.setViewportSize({ width: 320, height: 700 });
  await expect.poll(() => page.evaluate(() => {
    const header = document.getElementById('site-header')!.getBoundingClientRect();
    const logo = document.querySelector('#site-header [data-wordmark]')!.getBoundingClientRect();
    const menu = document.getElementById('mobile-menu-btn')!.getBoundingClientRect();
    return {
      fits: logo.left >= header.left && logo.right <= menu.left + 1 && menu.right <= header.right + 1,
      tapTarget: menu.width >= 44 && menu.height >= 44,
      clearanceMatches: Math.abs(parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) - header.bottom) <= 1,
    };
  })).toEqual({ fits: true, tapTarget: true, clearanceMatches: true });
  await page.evaluate(() => { document.documentElement.style.removeProperty('font-size'); });
  await expect.poll(() => page.evaluate(() => ({
    height: Math.round(document.getElementById('site-header')!.getBoundingClientRect().height),
    clearance: parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop),
  }))).toEqual({ height: 59, clearance: 59 });
  expect(pageErrors).toEqual([]);
});

test('mobile drawer uses dense glass without shifting clearance and restores focus after Resume', async ({ page }) => {
  await recordResumeActions(page);
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./?theme=dark');
  const header = page.locator('#site-header');
  const button = page.locator('#mobile-menu-btn');
  const drawer = page.locator('#mobile-nav');
  await expect(header).toHaveAttribute('data-glass-state', 'rest');
  const restAlpha = alphaOf(await header.evaluate(el => getComputedStyle(el).backgroundColor));
  const before = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop));
  await button.click();
  await expect(drawer).toHaveAttribute('data-open', 'true');
  await expect.poll(async () => alphaOf(await header.evaluate(el => getComputedStyle(el).backgroundColor))).toBeGreaterThanOrEqual(0.8);
  expect(await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop))).toBe(before);
  expect(restAlpha).toBeLessThan(0.8);

  // Open-drawer selectors must not override reduced-transparency/forced-color fallbacks.
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(header).toHaveCSS('backdrop-filter', 'none');
  expect(alphaOf(await header.evaluate(el => getComputedStyle(el).backgroundColor))).toBe(1);
  await page.emulateMedia({ forcedColors: 'none' });

  // The enhanced Resume opens the viewer and triggers a separate download. Stub
  // both without leaving the local page or touching a third-party service.
  await expect(page.locator('html')).toHaveAttribute('data-resume-ready', '');
  const resume = drawer.locator('[data-resume-link]');
  await resume.focus();
  await resume.press('Enter');
  await expect(page.locator('body')).toHaveAttribute('data-resume-actions', /drive\.google\.com\/file.+export=download/);
  await expect(drawer).toHaveAttribute('inert', '');
  await expect(button).toBeFocused();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
});
