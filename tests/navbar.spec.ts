import { expect, test } from '@playwright/test';
import { parseCssColor } from '../src/lib/wordmark-contrast';
import { recordResumeActions } from './helpers/resume';

const alphaOf = (color: string) => parseCssColor(color)?.[3] ?? NaN;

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

  // Exercise a motion-enabled desktop/mobile transition to catch observer errors.
  // The complete height/overflow/overlap matrix belongs to the balanced layout test.
  await page.setViewportSize({ width: 320, height: 800 });
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible();
  await expect(logo).toBeVisible();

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
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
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

test('adaptive header glass transitions rest -> scrolled -> dense and respects forced colors', { tag: '@gate' }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./?theme=dark');
  const header = page.locator('#site-header');
  await expect(header).toHaveAttribute('data-enhanced', '');

  // 1. Clean top of Hero: no tinted strip, blur, or visible divider.
  await expect(header).toHaveAttribute('data-glass-state', 'rest');
  const restBg = await header.evaluate(el => getComputedStyle(el).backgroundColor);
  expect(alphaOf(restBg)).toBe(0);
  await expect(header).toHaveCSS('backdrop-filter', 'none');
  await expect(header).toHaveCSS('border-bottom-color', 'rgba(0, 0, 0, 0)');

  // 2. Scrolled into About (text & glass cards): balanced scrolled state.
  await page.evaluate(() => {
    const aboutTop = document.getElementById('about')!.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: Math.round(aboutTop - 65), behavior: 'instant' });
  });
  await expect(header).toHaveAttribute('data-glass-state', 'scrolled');
  const scrolledBg = await header.evaluate(el => getComputedStyle(el).backgroundColor);
  await expect(header).toHaveCSS('backdrop-filter', /blur\(/);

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

  // A light-theme deep link gets glass, and returning to the top clears it again.
  await page.emulateMedia({ forcedColors: 'none', reducedMotion: 'reduce', colorScheme: 'light' });
  await page.goto('./?theme=light#about');
  await expect(header).toHaveAttribute('data-glass-state', 'scrolled');
  await expect(header).toHaveCSS('backdrop-filter', /blur\(/);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(header).toHaveAttribute('data-glass-state', 'rest');
  await expect(header).toHaveCSS('backdrop-filter', 'none');
  expect(alphaOf(await header.evaluate(el => getComputedStyle(el).backgroundColor))).toBe(0);
});

test('balanced 3-zone desktop navbar centers primary links and groups Resume with theme controls', { tag: '@gate' }, async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./');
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
  for (const width of [1440, 1152, 1151, 1041, 1024, 960, 921]) {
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
        overflowX: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
        drawerVisible: !!menuRect,
        menuTapOk: !menuRect || Math.min(menuRect.width, menuRect.height) >= 44,
        logoWraps: nav.querySelector('a')!.getClientRects().length > 1,
        logoOverlapsLinks: !!listRect && logo.right > listRect.left - 2,
        logoOverlapsMenu: !!menuRect && logo.right > menuRect.left - 4,
        linksOverlapResume: !!listRect && !!resumeRect && listRect.right > resumeRect.left - 2,
        themeClipped: !!themeRect && themeRect.right > document.documentElement.clientWidth - 4,
      };
    }), { message: `layout at ${width}px` }).toEqual({
      height: expectedHeight,
      overflowX: 0,
      drawerVisible: expectDrawer,
      menuTapOk: true,
      logoWraps: false,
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
  await page.evaluate(async () => { await document.fonts.ready; });
  await expect.poll(() => page.evaluate(() => {
    const nav = document.querySelector('#site-header nav[aria-label="Primary"]')!;
    const logo = nav.querySelector('a')!.getBoundingClientRect();
    const list = nav.querySelector('ul')!.getBoundingClientRect();
    const tools = nav.querySelector('[data-resume-link]')!.parentElement!.getBoundingClientRect();
    const overlap = (a: DOMRect, b: DOMRect) => a.right > b.left + 1 && a.left < b.right - 1 && a.bottom > b.top + 1 && a.top < b.bottom - 1;
    return {
      overflowX: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
      logoToolsOverlap: overlap(logo, tools),
      logoLinksOverlap: overlap(logo, list),
      linksToolsOverlap: overlap(list, tools),
      toolsTopSafe: tools.top >= 4,
      toolsClipped: tools.right > document.documentElement.clientWidth - 1,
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
      scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
      hash: location.hash,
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
  await expect(page).toHaveURL(/#home$/);
  await header.locator('nav[aria-label="Primary"]').getByRole('link', { name: 'About', exact: true }).click();
  await expect(page).toHaveURL(/#about$/);
  await expect(header).toHaveAttribute('data-enhanced', '', { timeout: 15_000 });
  try {
    await expect.poll(async () => Math.abs((await anchorGeometry()).delta)).toBeLessThanOrEqual(1);
  } catch (error) {
    await test.info().attach('activated-anchor-geometry', { body: JSON.stringify(await anchorGeometry()), contentType: 'application/json' });
    throw error;
  }
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  });

  // User scrolling within the correction window must take precedence, even
  // while the section's leading edge is still underneath the fixed header.
  const scrollBeforeUserInput = (await anchorGeometry()).scrollY;
  await page.mouse.move(900, 500);
  await page.mouse.wheel(0, 40);
  await expect.poll(async () => (await anchorGeometry()).scrollY - scrollBeforeUserInput).toBeGreaterThan(15);
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  expect((await anchorGeometry()).scrollY).toBeGreaterThan(scrollBeforeUserInput + 15);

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

test('mobile drawer uses dense glass without shifting clearance and restores focus after Resume', { tag: '@gate' }, async ({ page }) => {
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
  await expect(drawer.getByRole('link', { name: 'Experience', exact: true })).toBeVisible();
  const targets = await drawer.locator('a, label[data-theme-choice]').evaluateAll(elements => elements.map(element => element.getBoundingClientRect().height));
  expect(Math.min(...targets)).toBeGreaterThanOrEqual(44);
  await expect.poll(async () => alphaOf(await header.evaluate(el => getComputedStyle(el).backgroundColor))).toBeGreaterThanOrEqual(0.8);
  expect(await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop))).toBe(before);
  expect(restAlpha).toBe(0);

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

test('navigation exposes Experience and the native keyboard bypass lands at main', { tag: '@gate' }, async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const primary = page.getByRole('navigation', { name: 'Primary' });
  const skip = page.getByRole('link', { name: 'Skip to content' });
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';

  await expect(primary.getByRole('link', { name: 'Kashif Rezwi home' })).toHaveAttribute('aria-current', 'location');
  await expect(primary.locator('ul a')).toHaveText(['About', 'Skills', 'Projects', 'Experience', 'Contact']);
  await expect(skip).toHaveCSS('clip-path', /^inset\(50%(?: 50%){0,3}\)$/);
  await page.keyboard.press(tab);
  await expect(skip).toBeFocused();
  await expect(skip).toHaveCSS('clip-path', 'none');
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();
  await expect(page).toHaveURL(/#main$/);
  await page.keyboard.press(tab);
  await expect(page.locator('#home [data-resume-link]')).toBeFocused();

  await primary.getByRole('link', { name: 'Experience', exact: true }).click();
  await expect(page).toHaveURL(/#experience$/);
  await expect(primary.getByRole('link', { name: 'Experience', exact: true })).toHaveAttribute('aria-current', 'location');
  await expect(primary.getByRole('link', { name: 'Kashif Rezwi home' })).not.toHaveAttribute('aria-current', 'location');
});

test('short mobile drawer scrolls to the theme control and Escape restores focus', { tag: '@gate' }, async ({ page }) => {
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
});

test('no-script mobile links and resume download have usable fallbacks', { tag: '@gate' }, async ({ browser, baseURL, browserName }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  try {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(new URL('./', baseURL).href);
    await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Projects' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Experience' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: /Resume/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeHidden();
    await expect(page.locator('#site-header')).toHaveCSS('position', 'static');
    await expect(page.locator('body')).toHaveCSS('padding-top', '0px');
    await expect(page.locator('html')).toHaveCSS('scroll-padding-top', '0px');
    const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
    await page.keyboard.press(tab);
    await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#main')).toBeFocused();
    await page.keyboard.press(tab);
    await expect(page.locator('#home [data-resume-link]')).toBeFocused();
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

test('theme overrides give way to a saved selection', { tag: '@gate' }, async ({ page }) => {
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

test('homepage controls initialize when paint timing is unavailable', { tag: '@gate' }, async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    Object.defineProperty(PerformanceObserver, 'supportedEntryTypes', {
      value: PerformanceObserver.supportedEntryTypes.filter(entry => entry !== 'paint'),
    });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  await expect(page.locator('#site-header')).toHaveAttribute('data-enhanced', '');
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(page.getByRole('button', { name: 'Close menu' })).toBeVisible();
  expect(errors).toEqual([]);
});
