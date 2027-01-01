import { readdirSync, readFileSync } from 'node:fs';
import { expect, test, type APIResponse } from '@playwright/test';
import matter from 'gray-matter';
import { workSchema } from '../src/lib/content/schemas';
import { expectNoAxeViolations } from './helpers/axe';
import { recordResumeActions } from './helpers/resume';

// Derive the expected public routes from authored content, not from the export
// under test (a missing exported page must still fail the crawl).
const workDirectory = new URL('../src/content/work/', import.meta.url);
const studies = readdirSync(workDirectory)
  .filter(name => name.endsWith('.md') && !name.startsWith('.'))
  .filter(name => !workSchema.parse(matter(readFileSync(new URL(name, workDirectory), 'utf8')).data).draft)
  .map(name => name.slice(0, -3))
  .sort();
const pages = ['./', './resume/', ...studies.map((slug) => `./work/${slug}/`), './work/unknown/'];
// Route-specific content still gets narrow/breakpoint/wide checks; exercise the full
// responsive sweep on each distinct page layout, not every identical article template.
const isRepresentativePage = (path: string) => path === './' || path === './resume/' ||
  path === './work/code-review-agent/' || path === './work/unknown/';
const widths = [320, 375, 390, 430, 640, 641, 768, 769, 820, 900, 1024, 1100, 1101, 1280, 1440];

test('editorial reading surfaces and tactile actions share the theme design roles', { tag: '@gate' }, async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });

  for (const theme of ['light', 'dark'] as const) {
    await page.goto(`./?theme=${theme}`);
    const heading = page.locator('#about h2');
    const label = page.locator('#about .section-label').first();
    const project = page.locator('#work article.glass-role-surface').first();
    const contact = page.locator('#contact .container-site');
    const tech = project.locator('.tech-tag').first();
    const stack = page.getByRole('list', { name: 'Stack', exact: true }).first();
    const reactMark = stack.getByRole('listitem').filter({ hasText: /^React$/ }).locator('svg');
    const skillsReactMark = page.locator('#skills [data-core="true"] [data-skill-id="react"] svg');
    const resume = page.locator('#home a[data-resume-link]');
    const projectAction = project.locator('a[data-cursor="wrap"]').filter({ hasText: 'Read case study' });

    await expect(label).toHaveCSS('text-transform', 'none');
    await expect(heading).toHaveCSS('font-size', '32px');
    await expect(project).toHaveCSS('border-top-width', '0px');
    await expect(project).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(contact).toHaveCSS('backdrop-filter', 'none');
    await expect(contact).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(tech).toHaveCSS('background-color', theme === 'light' ? 'rgb(240, 240, 240)' : 'rgb(28, 28, 28)');
    await expect(tech).toHaveCSS('font-size', '12px');
    await expect(tech.locator('svg')).toHaveAttribute('aria-hidden', 'true');
    await expect(reactMark).toHaveCSS('color', await skillsReactMark.evaluate(icon => getComputedStyle(icon).color));
    const experienceItems = page.locator('#experience .tech-item');
    await expect(experienceItems.locator('svg[aria-hidden="true"]')).toHaveCount(await experienceItems.count());
    await expect(resume).toHaveCSS('min-block-size', '44px');
    await expect(projectAction).toHaveCSS('min-block-size', '40px');
  }
});

test('mobile Hero leads with portrait and profiles and keeps actions immediately available', { tag: '@gate' }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  for (const theme of ['light', 'dark']) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`./?theme=${theme}`);
    for (const [width, height] of [[390, 844], [320, 568]]) {
      await page.setViewportSize({ width, height });
      await expect.poll(() => page.evaluate(() => {
        const name = document.querySelector('#home h1')!;
        const role = document.querySelector('#home .nanodes-text')!;
        const bio = document.querySelector('#home p')!;
        const resume = document.querySelector('#home [data-resume-link]')!;
        const heroMail = document.querySelector('#home a[href^="mailto:"]')!;
        const heroSocial = document.querySelector('#home nav')!;
        const portrait = document.querySelector('#home [data-portrait-blob]')!;
        const contactMail = document.querySelector('#contact a[href^="mailto:"]')!;
        const linkedIn = document.querySelector('#contact a[href*="linkedin.com"]')!;
        const contactArt = document.querySelector('#ascii-interactive-zone')!;
        const rect = (el: Element) => el.getBoundingClientRect();
        const before = (a: Element, b: Element) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
        const tapTargets = [...heroSocial.querySelectorAll('a'), contactMail, linkedIn];
        return {
          firstPaint: [name, role, bio, resume.parentElement!].every(el => getComputedStyle(el).animationName === 'none' && getComputedStyle(el).opacity === '1'),
          heroActionInView: rect(resume).bottom <= innerHeight + 1 && rect(heroMail).bottom <= innerHeight + 1,
          heroArtworkFirst: rect(portrait).bottom <= rect(heroSocial).top && rect(heroSocial).bottom <= rect(name).top,
          profilesCentered: Math.abs(rect(heroSocial).left + rect(heroSocial).width / 2 - rect(portrait).left - rect(portrait).width / 2) < 1,
          socialRow: rect(heroSocial).height === 44,
          contactArtworkFirst: rect(contactArt).bottom <= rect(document.querySelector('#contact h2')!).top,
          domOrder: before(resume, heroSocial) && before(heroMail, portrait) && before(contactMail, linkedIn) && before(linkedIn, contactArt),
          tapTargets: tapTargets.every(el => rect(el).height >= 44),
          fits: document.documentElement.scrollWidth <= document.documentElement.clientWidth,
        };
      })).toEqual({ firstPaint: true, heroActionInView: true, heroArtworkFirst: true, profilesCentered: true, socialRow: true, contactArtworkFirst: true, domOrder: true, tapTargets: true, fits: true });
    }
  }
});

test('featured work presents one evidence image and preserves project actions', { tag: '@gate' }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 568 });
  for (const theme of ['light', 'dark']) {
    await page.goto(`./?theme=${theme}#work`);
    const cards = page.locator('#work article');
    await expect(cards).toHaveCount(4);
    for (const card of await cards.all()) {
      await expect(card.locator('img')).toHaveCount(1);
      await expect(card.getByRole('link', { name: 'Read case study', exact: true })).toBeVisible();
      await expect(card.getByRole('link', { name: 'Repo', exact: true })).toBeVisible();
      await expect(card.getByRole('link', { name: 'Live demo', exact: true })).toBeVisible();
      await expect(card.locator('a[href$="#tech-stack"]')).toHaveCount(1);
      expect(await card.locator('footer a').evaluateAll(links =>
        links.every(link => link.getBoundingClientRect().height >= 44)
      )).toBe(true);
    }
    await expect(cards.first().locator('img')).toHaveAttribute('alt', /review results \(cropped preview\)/);
    const pending = page.locator('#work li').filter({ has: page.getByRole('heading', { name: 'Interactive Lessons', exact: true }) });
    await expect(pending.getByText('Personal project · 2026 · In progress')).toBeVisible();
    await expect(pending.getByText('No live demo', { exact: true })).toBeVisible();
    await expect(pending.getByRole('link', { name: 'Live demo', exact: true })).toHaveCount(0);
    await expect(pending.getByRole('link', { name: 'Read case study', exact: true })).toBeVisible();
    // All labels must fit inside the SVG viewport, including the final month.
    const calendar = page.getByRole('img', { name: /GitHub contribution calendar/ });
    const labels = await calendar.evaluate(svg => {
      const root = svg as unknown as SVGSVGElement;
      return [...root.querySelectorAll('text')].map(label => {
        const box = label.getBBox();
        return {
          label: label.textContent,
          anchorX: Number(label.getAttribute('x')),
          left: box.x,
          right: box.x + box.width,
          viewBoxWidth: root.viewBox.baseVal.width,
        };
      });
    });
    expect(labels.length).toBeGreaterThan(0);
    expect(labels.filter(({ left, right, viewBoxWidth }) =>
      !(left >= 0 && right <= viewBoxWidth)
    ), `month labels outside the SVG viewport in ${theme} mode`).toEqual([]);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  }
});

test('case-study section index matches authored headings and native fragment navigation', { tag: '@gate' }, async ({ page, browser, baseURL }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const slug of studies) {
    const response = await page.goto(`./work/${slug}/?theme=dark`);
    expect(response?.status()).toBe(200);
    const index = page.getByRole('navigation', { name: 'On this page' });
    const headings = await page.locator('.markdown h2').evaluateAll(nodes =>
      nodes.map(node => ({ label: node.textContent, href: `#${node.id}` })));
    expect(headings.length).toBeGreaterThan(0);
    expect(await index.getByRole('link').evaluateAll(nodes =>
      nodes.map(node => ({ label: node.textContent, href: node.getAttribute('href') }))
    )).toEqual(headings);
    await expect(page.getByRole('heading', { name: 'Tech stack', exact: true })).toHaveAttribute('id', 'tech-stack');
    const techStack = page.getByRole('list', { name: 'Tech stack', exact: true });
    await expect(techStack.locator('svg[aria-hidden="true"]')).toHaveCount(await techStack.getByRole('listitem').count());
    const cover = page.locator('figure img');
    if (await cover.count()) {
      const screenshot = page.getByRole('link', { name: 'Open screenshot', exact: true });
      await expect(screenshot).toHaveAttribute('href', (await cover.getAttribute('src'))!);
      await expect(screenshot).toHaveAttribute('target', '_blank');
    }
    await expect(page.locator('main h1')).toHaveCSS('animation-name', 'none');
    await expect(page.locator('.markdown')).toHaveCSS('opacity', '1');
    // A direct link to an ordinary heading should land below the fixed header.
    const destination = headings[1] ?? headings[0];
    await index.getByRole('link', { name: destination.label!, exact: true }).click();
    await expect(page).toHaveURL(url => url.hash === destination.href);
    await expect.poll(() => page.locator(destination.href).evaluate(node => {
      const top = node.getBoundingClientRect().top;
      return top >= document.querySelector('#site-header')!.getBoundingClientRect().bottom - 1 && top < innerHeight;
    })).toBe(true);
  }

  const context = await browser.newContext({ javaScriptEnabled: false, baseURL, viewport: { width: 390, height: 844 } });
  try {
    const nativePage = await context.newPage();
    await nativePage.goto('./work/code-review-agent/');
    await nativePage.getByRole('navigation', { name: 'On this page' }).getByRole('link', { name: 'Challenges', exact: true }).click();
    await expect(nativePage).toHaveURL(/#challenges$/);
    await expect(nativePage.locator('#challenges')).toBeInViewport();
  } finally {
    await context.close();
  }
});

test('architecture diagram scrolls independently and unavailable demo stays informational', { tag: '@gate' }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('./work/interactive-lessons/?theme=light');
  const region = page.locator('figure [role="region"]');
  await expect(region).toHaveAttribute('tabindex', '0');
  await expect(page.getByText('Scroll horizontally to explore', { exact: false })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Live demo', exact: true })).toHaveCount(0);
  await expect(page.getByText('No live demo', { exact: true })).toHaveCount(2);
  const dimensions = await region.evaluate(node => ({
    viewport: node.clientWidth,
    content: node.scrollWidth,
    offset: node.scrollLeft,
    fontSize: parseFloat(getComputedStyle(node.querySelector('pre')!).fontSize)
  }));
  expect(dimensions.content).toBeGreaterThan(dimensions.viewport);
  expect(dimensions.offset).toBe(0);
  expect(dimensions.fontSize).toBeGreaterThanOrEqual(10);
  await expect(region).toHaveAttribute('data-keyboard-scroll-ready', '');
  await region.focus();
  await expect(region).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => region.evaluate(node => node.scrollLeft)).toBeGreaterThan(0);
  await expect(region).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect.poll(() => region.evaluate(node => node.scrollLeft)).toBe(0);
  await page.keyboard.press('Tab');
  await expect(region).not.toBeFocused();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect.poll(() => region.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
});

test('timeline dates and evidence align across stacked and split layouts', { tag: '@gate' }, async ({ page }) => {
  await page.goto('./');
  const entries = page.locator('#experience article, #education li');
  await expect(entries).toHaveCount(6);
  for (const width of [320, 768, 959, 960, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    const positions = await entries.evaluateAll(items => items.map(item => {
      const heading = item.querySelector('h3')!.getBoundingClientRect();
      const period = item.querySelector(':scope > div > p')!.getBoundingClientRect();
      const evidence = item.lastElementChild!.getBoundingClientRect();
      return {
        dateAligned: Math.abs(period.left - heading.left) < 1,
        stacked: Math.abs(evidence.left - heading.left) < 1 && evidence.top >= period.bottom,
        split: evidence.left >= heading.right && Math.abs(evidence.top - heading.top) < 1,
        fits: item.scrollWidth <= item.clientWidth,
      };
    }));
    for (const position of positions) {
      expect(position, `Timeline at ${width}px`).toMatchObject({
        dateAligned: true, fits: true, stacked: width < 960, split: width >= 960,
      });
    }
  }
});

test('offscreen reveal initialization hides immediately but preserves the entrance animation', { tag: '@gate' }, async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./?theme=dark');
  await expect(page.locator('html')).toHaveClass(/js-reveal/);
  const target = page.locator('#work .reveal').first();
  const initial = await target.evaluate(element => {
    const style = getComputedStyle(element);
    return {
      belowViewport: element.getBoundingClientRect().top >= innerHeight,
      revealed: element.classList.contains('is-visible'),
      opacity: style.opacity,
      transitions: style.transitionProperty.split(',').map(property => property.trim()),
    };
  });
  expect(initial.belowViewport).toBe(true);
  expect(initial.revealed).toBe(false);
  expect(initial.opacity).toBe('0');
  expect(initial.transitions).not.toContain('opacity');
  expect(initial.transitions).not.toContain('transform');
  expect(initial.transitions).not.toContain('all');

  await target.evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await expect(target).toHaveClass(/is-visible/);
  await expect(target).toHaveCSS('transition-property', /opacity.*transform/);
  await expect(target).toHaveCSS('opacity', '1');
});

test('case-study template remains readable with motion enabled', { tag: '@gate' }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 320, height: 568 });
  const response = await page.goto('./work/code-review-agent/');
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

for (const path of pages) {
  test(`exported layout fits and links resolve on ${path}`, { tag: ['@preview', '@chromium', '@gate'] }, async ({ page, request, baseURL }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const response = await page.goto(path);
    expect(response?.status()).toBe(path.includes('unknown') ? 404 : 200);
    await expect(page.getByRole('main')).toHaveCount(1);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    const exportWidths = new URL(baseURL!).pathname !== '/' ? [390]
      : isRepresentativePage(path) ? widths : [320, 640, 641, 768, 769, 1440];
    for (const width of exportWidths) {
      await page.setViewportSize({ width, height: 844 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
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
    const checked = new Map<string, APIResponse>();
    for (const url of links) {
      expect(url.startsWith(baseURL!), url).toBeTruthy();
      const destination = new URL(url);
      const fragment = destination.hash.slice(1);
      destination.hash = '';
      const target = checked.get(destination.href) ?? await request.get(destination.href);
      checked.set(destination.href, target);
      const expectedFallback = path.includes('unknown') && fragment && destination.pathname === new URL(path, baseURL).pathname;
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
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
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
      if (width > 920 && ['home', 'about', 'skills', 'work', 'experience', 'contact'].includes(id)) {
        await expect(page.locator(`#site-header nav[aria-label="Primary"] [data-nav-section="${id}"]`)).toHaveAttribute('aria-current', 'location');
      }
    }
  }
});

test('a fresh mobile Contact deep link stays isolated through hydration', { tag: '@gate' }, async ({ page }) => {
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

test('About shows a static glyph until near view and keeps lettering interactive', { tag: '@gate' }, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 740 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await expect(page.locator('#site-header')).toHaveAttribute('data-enhanced', '');
  const card = page.getByRole('complementary', { name: 'A personal project' });
  const fallback = card.getByRole('img', { name: 'Hello', exact: true });
  const glyph = card.getByRole('button');
  await expect(fallback).toBeVisible();
  await expect(glyph).toHaveCount(0);
  const fallbackHeight = (await fallback.boundingBox())?.height;

  await card.getByRole('heading').scrollIntoViewIfNeeded();
  await expect(glyph).toHaveAccessibleName(/^Hello/);
  await expect(fallback).toHaveCount(0);
  expect((await glyph.boundingBox())?.height).toBe(fallbackHeight);
  await glyph.click();
  await expect(glyph).toHaveAccessibleName(/^World/);
  await glyph.press('Space');
  await expect(glyph).toHaveAccessibleName(/^Hello/);
  await expect(card.getByRole('link', { name: /Read about Nanodes/ })).toHaveCSS('min-block-size', '44px');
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

test('indexing metadata and both sitemap files match the export base', { tag: ['@preview', '@chromium', '@gate'] }, async ({ page, request, baseURL }) => {
  const preview = new URL(baseURL!).pathname !== '/';
  const path = new URL(baseURL!).pathname;
  await page.goto('./');
  await expect(page).toHaveTitle('Kashif Rezwi — Full Stack Developer');
  await expect(page.locator('link[rel=icon]')).toHaveAttribute('href', `${path}favicon.ico?v=skeleton-headshot`);
  const manifestResponse = await request.get('./manifest.webmanifest');
  expect(manifestResponse.ok()).toBeTruthy();
  expect((await manifestResponse.json()).name).toBe('Kashif Rezwi — Full Stack Developer');
  if (preview) await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
  else await expect(page.locator('meta[name=robots]')).toHaveCount(0);
  await page.goto('./work/unknown/');
  await expect(page).toHaveTitle('404 · Page not found · Kashif Rezwi');
  await expect(page.locator('meta[name=robots]').first()).toHaveAttribute('content', 'noindex');
  const index = await (await request.get('./sitemap-index.xml')).text();
  const map = await (await request.get('./sitemap-0.xml')).text();
  const robots = await (await request.get('./robots.txt')).text();
  expect(index).toContain(`${path}sitemap-0.xml`);
  expect(map.match(/<loc>/g)).toHaveLength(studies.length + 2);
  for (const slug of studies) expect(map).toContain(`${path}work/${slug}/`);
  expect(robots.includes('Sitemap:')).toBe(!preview);
});

for (const path of pages) {
  test(`axe on ${path} in both themes`, { tag: ['@chromium', '@gate'] }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const scheme of ['light', 'dark']) {
      await page.goto(`${path}?theme=${scheme}`);
      for (const width of isRepresentativePage(path) ? [390, 1440] : [390]) {
        await page.setViewportSize({ width, height: 844 });
        await expectNoAxeViolations(page, `${scheme} at ${width}`);
      }
    }
  });
}

test('resume enhancement keeps viewer and download actions separate', { tag: '@gate' }, async ({ page }) => {
  await recordResumeActions(page);
  await page.goto('./resume/');
  await expect(page.locator('html')).toHaveAttribute('data-resume-ready', '');
  await page.getByRole('link', { name: 'Download PDF and open the viewer' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-resume-actions', /drive\.google\.com\/file.+export=download/);
});

test('initial render has no unexpected layout shift when the Contact display mounts', { tag: '@chromium' }, async ({ page }) => {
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

test('Contact and footer keep a single set of contact links', { tag: '@gate' }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const path of ['./', './resume/', './work/nanodes/']) {
    await page.goto(path);
    const footer = page.getByRole('contentinfo');
    const profiles = footer.getByRole('navigation', { name: 'Social profiles' });
    for (const name of ['GitHub profile', 'LinkedIn profile', 'LeetCode profile', 'dev.to blog']) {
      await expect(profiles.getByRole('link', { name })).toBeVisible();
    }
    const source = footer.getByRole('link', { name: 'Source' });
    for (const width of [320, 390, 640, 641, 896, 900, 901, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      // Read both rows in the same frame so scroll anchoring cannot skew their relative positions.
      await expect.poll(() => footer.evaluate(el => {
        const credit = el.querySelector('p')!.getBoundingClientRect();
        const icons = el.querySelector('nav')!.getBoundingClientRect();
        return {
          fits: el.scrollWidth <= el.clientWidth,
          creditHeight: credit.height,
          profilesHeight: icons.height,
          aligned: matchMedia('(max-width: 40rem)').matches
            ? icons.top >= credit.bottom
            : Math.abs(icons.top - credit.top) < 1,
        };
      }), { message: `Footer at ${width}px on ${path}` }).toEqual({
        fits: true, creditHeight: 44, profilesHeight: 44, aligned: true,
      });
    }
    await expect(footer.locator('a[href^="mailto:"]')).toHaveCount(0);
    await expect(profiles.getByRole('link')).toHaveCount(4);
    await expect(source).toBeVisible();
    await expect(footer.getByRole('link', { name: 'Back to top' })).toHaveCount(0);
  }
});

test('Contact invitation leads to direct email and LinkedIn actions', { tag: '@gate' }, async ({ page }) => {
  await page.goto('./#contact');
  const contact = page.locator('#contact');
  await expect(contact.getByRole('heading', { name: 'Contact', level: 2 })).toBeVisible();
  await expect(contact.getByText('Let’s talk.', { exact: true })).toBeVisible();
  await expect(contact.getByRole('link', { name: 'Send an email' })).toHaveAttribute('href', /^mailto:/);
  const linkedin = contact.getByRole('link', { name: 'LinkedIn', exact: true });
  await expect(linkedin).toBeVisible();
  await expect(linkedin.locator('.link-arrow[data-dir="up-right"]')).toBeVisible();
  await expect(contact.locator('[data-copy-email]')).toHaveCount(0);
});

test('About actions wrap at enlarged text and Skills stays anchored across views', { tag: '@gate' }, async ({ page }) => {
  await page.route('**/skills/headless-13.glb*', route => route.abort());
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#skills');
  const top = () => page.locator('#skills aside:visible').evaluate(panel =>
    panel.getBoundingClientRect().top - document.querySelector('#skills')!.getBoundingClientRect().top);
  const initial = await top();
  await page.getByRole('button', { name: 'All skills', exact: true }).click();
  await expect(page.locator('[data-kit-rail]')).toBeVisible();
  expect(Math.abs(await top() - initial)).toBeLessThanOrEqual(1);
  await page.getByRole('button', { name: 'Core skills', exact: true }).click();
  await page.addStyleTag({ content: 'html { font-size: 200% !important }' });
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await expect.poll(() => page.evaluate(() => {
      const root = document.documentElement;
      if (root.scrollWidth <= root.clientWidth) return null;
      const outside = [...document.querySelectorAll('body *')]
        .filter(el => el instanceof HTMLElement && el.getBoundingClientRect().right > root.clientWidth &&
          !el.closest('[hidden], [inert]') && getComputedStyle(el).visibility === 'visible')
        .slice(0, 12)
        .map(el => [el.localName, el.id || el.getAttribute('class'), el.getBoundingClientRect().right]);
      return { viewport: root.clientWidth, scrollWidth: root.scrollWidth, outside };
    }), { message: `Page overflow at ${width}px with enlarged text` }).toBeNull();
    for (const action of await page.locator('#about a').all()) {
      expect(await action.evaluate(el => el.getBoundingClientRect().right <= document.documentElement.clientWidth)).toBe(true);
    }
  }

  await page.getByRole('button', { name: 'Open menu' }).click();
  const drawer = page.getByRole('navigation', { name: 'Mobile' });
  await expect(drawer).toHaveAttribute('data-open', 'true');
  await expect.poll(() => drawer.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
  await expect.poll(() => drawer.locator('[data-theme-group], [data-motion-toggle]').evaluateAll(controls =>
    controls.every(control => {
      const { left, right } = control.getBoundingClientRect();
      return left >= 0 && right <= document.documentElement.clientWidth;
    })
  )).toBe(true);
});

test('automatic motion stays paused across reload and manual technology cycling works', { tag: '@gate' }, async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./');
  const toggle = page.locator('[data-motion-toggle]:visible');
  await expect(page.locator('#site-header')).toHaveAttribute('data-enhanced', '');
  await expect(toggle).toHaveAccessibleName('Pause automatic motion');
  await expect(toggle.getByText('Motion', { exact: true })).toBeVisible();
  await expect(toggle.getByText('Auto', { exact: true })).toHaveCSS('opacity', '1');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(toggle.getByText('Paused', { exact: true })).toHaveCSS('opacity', '1');
  await page.reload();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(toggle.getByText('Paused', { exact: true })).toHaveCSS('opacity', '1');
  await page.getByRole('button', { name: 'All skills', exact: true }).click();
  const cap = page.locator('[data-caps-layer] [data-cap-id]').first();
  await expect(cap).toBeVisible();
  await expect.poll(() => cap.evaluate(el => getComputedStyle(el.parentElement!).animationPlayState)).toBe('paused');
  await page.locator('#contact').scrollIntoViewIfNeeded();
  const glyph = page.locator('#contact .nanodes-glyph');
  await expect(glyph).toBeVisible();
  const initial = await glyph.getAttribute('aria-label');
  await glyph.click();
  await expect(glyph).not.toHaveAttribute('aria-label', initial!);
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(toggle.getByText('Auto', { exact: true })).toHaveCSS('opacity', '1');
});
