import { expect, test, type Locator, type Page } from '@playwright/test';
import { ORB_FLUID_PATH } from '../src/components/interactive/elastic-motion';
import { expectNoAxeViolations } from './helpers/axe';
import { changeMediaQuery, cursorCapabilities, firstFocusPaint, firstVisibleBox, focusWrapGeometry, tabFrom, tabKey } from './helpers/cursor';

async function expectCursorAt(cursor: Locator, x: number, y: number, tolerance = 3) {
  await expect.poll(async () => {
    const box = await cursor.boundingBox();
    return box ? Math.hypot(box.x + box.width / 2 - x, box.y + box.height / 2 - y) : Infinity;
  }, { timeout: 10_000 }).toBeLessThanOrEqual(tolerance);
}

function orbFillRect(outer: Locator) {
  return outer.locator('path').evaluate(el => {
    const box = (el as SVGPathElement).getBBox();
    const rect = el.getBoundingClientRect();
    return { x: rect.left, y: rect.top, width: box.width, height: box.height, rectW: rect.width, rectH: rect.height };
  });
}

// Observe the actual layer translation (not the deforming SVG contour's bounds).
// Preserve the existing five-second movement budget inside the renderer, without
// repeated locator round trips. The timer only terminates a stalled observation.
async function expectPortraitRoaming(page: Page) {
  const observation = await page.evaluate(() => {
    const outer = document.querySelector<HTMLElement>('body > [data-cursor-layer="outer"]');
    const budgetMs = 5000;
    const startedAt = performance.now();
    const initialVisibility = document.visibilityState;
    const position = () => {
      const match = outer?.style.transform.match(/^translate3d\(([-+\d.eE]+)px,\s*([-+\d.eE]+)px,/);
      if (!outer || outer.hidden || !match) return null;
      const x = Number(match[1]);
      const y = Number(match[2]);
      return Number.isFinite(x) && Number.isFinite(y) ? { x, y, time: performance.now() } : null;
    };
    const initial = position();
    let last = initial;
    let samples = initial ? 1 : 0;
    let maxDisplacement = 0;
    const snapshot = () => ({
      initial, last, samples, maxDisplacement, elapsed: performance.now() - startedAt,
      initialVisibility, visibility: document.visibilityState,
      hidden: !outer || outer.hidden, transform: outer?.style.transform ?? '',
    });
    return new Promise<ReturnType<typeof snapshot>>(resolve => {
      let frame = 0;
      const finish = () => {
        cancelAnimationFrame(frame);
        clearTimeout(timer);
        resolve(snapshot());
      };
      const timer = window.setTimeout(finish, budgetMs);
      const sample = () => {
        if (document.visibilityState !== 'visible' || performance.now() - startedAt >= budgetMs) return finish();
        last = position();
        if (!initial || !last) return finish();
        samples++;
        maxDisplacement = Math.max(maxDisplacement, Math.hypot(last.x - initial.x, last.y - initial.y));
        if (maxDisplacement > 2) finish();
        else frame = requestAnimationFrame(sample);
      };
      if (!initial || initialVisibility !== 'visible') finish();
      else frame = requestAnimationFrame(sample);
    });
  });
  const diagnostic = `portrait roaming observation: ${JSON.stringify(observation)}`;
  expect(observation.initialVisibility, diagnostic).toBe('visible');
  expect(observation.visibility, diagnostic).toBe('visible');
  expect(observation.hidden, diagnostic).toBe(false);
  expect(observation.maxDisplacement, diagnostic).toBeGreaterThan(2);
}

async function openCursorScenario(page: Page, url = './?theme=dark', viewport = { width: 1440, height: 900 }) {
  await page.setViewportSize(viewport);
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: url.includes('theme=light') ? 'light' : 'dark' });
  await page.goto(url);
  const { pointer } = await cursorCapabilities(page);
  test.skip(!pointer, 'Requires desktop fine pointer and backdrop inversion');
  await expect(page.locator('html')).toHaveAttribute('data-focus-goo-ready', 'true');
  return {
    outer: page.locator('body > [data-cursor-layer="outer"]'),
    dot: page.locator('body > [data-cursor-layer="dot"]'),
    stroke: page.locator('body > [data-cursor-layer="stroke"]'),
    focus: page.locator('body > [data-cursor-layer="focus"]'),
    portrait: page.locator('[data-portrait-blob]'),
    heroEmail: page.locator('#home a[href^="mailto:"]'),
    heroPill: page.locator('#home [data-resume-link]'),
  };
}

// Headless bringToFront() is not a portable OS-window switch. Inject only the
// lifecycle signal under test; pointer and keyboard interactions remain real.
async function dispatchWindowLifecycle(page: Page, type: 'blur' | 'focus') {
  await page.evaluate(type => window.dispatchEvent(new Event(type)), type);
}

// DOM focus tests exercise the real stack directory without starting unrelated
// GPU work. The MacBook renderer requires the GLB before allocating WebGL;
// dedicated @webgl tests exercise its successful loading and integration.
function isolateMacBookRenderer(page: Page) {
  return page.route('**/skills/headless-13.glb*', route => route.abort());
}

test('elastic cursor wraps controls without intercepting input and resets on preference changes', { tag: '@gate' }, async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'dark' });
  await page.goto('./?theme=dark');
  await expect(page.locator('html')).toHaveAttribute('data-resume-ready', '');
  const outer = page.locator('body > [data-cursor-layer="outer"]');
  const stroke = page.locator('body > [data-cursor-layer="stroke"]');
  const dot = page.locator('body > [data-cursor-layer="dot"]');
  const theme = page.locator('label[for="theme-light"]');
  const { pointer: eligible, focus: focusEligible } = await cursorCapabilities(page);
  if (!eligible) test.info().annotations.push({ type: 'capability', description: 'Pointer-specific assertions require desktop fine pointer and backdrop inversion; theme and preference checks still run.' });
  if (focusEligible) await expect(page.locator('html')).toHaveAttribute('data-focus-goo-ready', 'true');

  await page.mouse.move(80, 180);
  if (eligible) {
    await expect(dot).toBeVisible();
    await expect(outer).toBeVisible();
    await expectCursorAt(outer, 80, 180);
    for (const layer of [outer, stroke, dot]) {
      await expect(layer).toHaveCSS('pointer-events', 'none');
      await expect(layer).toHaveAttribute('aria-hidden', 'true');
    }
    await theme.hover({ position: { x: 24, y: 14 } });
    await expect(outer).toBeVisible();
    await expect(outer).toHaveCSS('backdrop-filter', /invert\((1|100%)\)/);
    await expect(stroke).toBeHidden();
    await expect(dot).toBeHidden();
  }
  await theme.click();
  await expect(page.locator('#theme-light')).toBeChecked();

  await changeMediaQuery(page, '(width > 768px)', () => page.setViewportSize({ width: 768, height: 844 }), false);
  await page.mouse.move(60, 180);
  await expect(outer).toBeHidden();
  await expect(dot).toBeHidden();
  await changeMediaQuery(page, '(width > 768px)', () => page.setViewportSize({ width: 769, height: 844 }), true);
  await page.mouse.move(70, 180);
  if (eligible) await expect(dot).toBeVisible();
  await changeMediaQuery(page, '(prefers-reduced-motion: reduce)', () => page.emulateMedia({ reducedMotion: 'reduce' }), true);
  await expect(page.locator('html')).not.toHaveAttribute('data-focus-goo-ready', 'true');
  await page.mouse.move(200, 180);
  await expect(outer).toBeHidden();
  await expect(dot).toBeHidden();
  await changeMediaQuery(page, '(prefers-reduced-motion: reduce)', () => page.emulateMedia({ reducedMotion: 'no-preference' }), false);
  if (focusEligible) await expect(page.locator('html')).toHaveAttribute('data-focus-goo-ready', 'true');
  await page.mouse.move(84, 200);
  if (eligible) {
    await expect(dot).toBeVisible();
    await expect(outer).toBeVisible();
    await expectCursorAt(outer, 84, 200);
  }
});

test('elastic cursor roams inside the portrait and preserves its visual choreography through hover and return', async ({ page }) => {
  test.setTimeout(60_000);
  const { outer, dot, stroke, portrait } = await openCursorScenario(page);
  await expect(page.locator('html')).toHaveAttribute('data-resume-ready', '');
  const theme = page.locator('label[for="theme-light"]');

  // Before any pointer enters Home, the small gooey roams inside the portrait UNDER the navbar.
  await expect(portrait).toHaveAttribute('data-portrait-mode', 'merged');
  await expect(outer).toBeVisible();
  await expect(outer).toHaveAttribute('data-under-nav', 'true');
  await expect(outer).toHaveCSS('z-index', '40');
  await expect(outer).toHaveCSS('mix-blend-mode', 'difference');
  await expect(dot).toBeHidden();
  const initialPortraitBox = (await portrait.boundingBox())!;
  const initial = await orbFillRect(outer);
  expect(Math.min(initial.width, initial.height)).toBeLessThan(36);
  expect(initial.x + initial.rectW / 2).toBeGreaterThan(initialPortraitBox.x);
  expect(initial.x + initial.rectW / 2).toBeLessThan(initialPortraitBox.x + initialPortraitBox.width);
  await expectPortraitRoaming(page);

  await page.mouse.move(80, 180);
  await expect(dot).toBeVisible();
  await expect(outer).toHaveCSS('width', '260px');
  await expect(outer).toHaveCSS('mix-blend-mode', 'difference');
  await expect(stroke).toHaveCSS('color', 'rgb(255, 255, 255)');
  await expect.poll(() => stroke.locator('path').getAttribute('d')).toMatch(/^M .+ C .+ Z$/);
  await expect(dot).toHaveCSS('width', '12px');
  await expectCursorAt(outer, 80, 180);
  await expect(dot).toHaveCSS('mix-blend-mode', 'difference');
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

  await theme.click();
  await expect(page.locator('#theme-light')).toBeChecked();
  await expect(outer).toHaveCSS('border-top-color', 'rgb(0, 0, 0)');
  await page.keyboard.press('k');
  await page.keyboard.press('Escape');
  // Non-focus keyboard presses never dismiss the wrapped cursor over the hovered control.
  await expect(outer).toBeVisible();

  // Ensure Hero portrait is in view, blur focus, then leave the viewport to swim home.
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

  await page.mouse.move(84, 200);
  await expect(dot).toBeVisible();
  await expect(outer).toBeVisible();
  await expectCursorAt(outer, 84, 200);
  // Non-focus keys while idle on the canvas keep both outer gooey and dot visible in place.
  await page.keyboard.press('k');
  await page.keyboard.press('Escape');
  await expect(outer).toBeVisible();
  await expect(dot).toBeVisible();
});

test('elastic cursor merges genuine Tab focus and detaches into portrait magnet at 769px', async ({ page, browserName }) => {
  const { outer, dot, focus, stroke, portrait } = await openCursorScenario(page, './?theme=light', { width: 769, height: 844 });
  await page.mouse.move(84, 200);
  await expect(dot).toBeVisible();
  await expectCursorAt(outer, 84, 200);
  // Pressing Tab merges the idle cursor gooey cleanly into the Focus Gooey (single creature),
  // and moving the mouse buds it smoothly back out of the Focus Gooey to the pointer.
  const focusHeroEmail = page.locator('#home a[href^="mailto:"]');
  await tabFrom(page, page.locator('#home [data-resume-link]'), focusHeroEmail, browserName);
  await expect(focus).toBeVisible();
  await expect(outer).toBeHidden();
  await expect(dot).toBeHidden();
  await page.mouse.move(110, 240);
  await expect(dot).toBeVisible();
  await expect(outer).toBeVisible();
  await expectCursorAt(outer, 110, 240);
  await focusHeroEmail.evaluate(el => (el as HTMLElement).blur());
  await expect(focus).toBeHidden();
  await portrait.scrollIntoViewIfNeeded();
  await expect(portrait).toBeInViewport();

  // Leaving viewport on Home swims the gooey back into the profile blob to roam as the 28px inverting creature.
  await page.mouse.move(-5, 200);
  await expect(portrait).toHaveAttribute('data-portrait-mode', 'merged');
  await expect(outer).toBeVisible();
  await expect(dot).toBeHidden();
  await expect.poll(async () => {
    const box = await orbFillRect(outer);
    return Math.round(Math.min(box.width, box.height));
  }).toBeLessThan(36);
  const homeBox = (await portrait.boundingBox())!;
  const r1 = await orbFillRect(outer);
  expect(r1.x + r1.rectW / 2).toBeGreaterThan(homeBox.x);
  expect(r1.x + r1.rectW / 2).toBeLessThan(homeBox.x + homeBox.width);
  await expectPortraitRoaming(page);

  // Re-entering across the viewport updates the pointer dot immediately while the gooey detaches from the portrait and swims over.
  await page.mouse.move(432, 215);
  await expect(dot).toBeVisible();
  await expectCursorAt(dot, 432, 215);
  await expect(outer).toBeVisible();
  await expectCursorAt(outer, 432, 215);

  const droplet = portrait.locator('[data-portrait-droplet]');
  const scanLayer = portrait.locator('[data-portrait-scan]');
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
  // (preserving original shape, size, and mix-blend-mode: difference inversion).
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
  // The live photo can extend into the bridge. Preserve the scan wherever
  // the cursor overlaps that deformed photo, but clip it to the same matte.
  await page.mouse.move(pCx - (pRestR + 36), pCy);
  await expect(portrait).toHaveAttribute('data-portrait-mode', 'bridge');
  await expect(portrait).toHaveAttribute('data-goo-active', 'true');
  await expect.poll(async () => Number(await droplet.getAttribute('r'))).toBeGreaterThan(18);
  await expect(outer).toBeVisible();
  await expect(dot).toBeHidden();
  await expect(portrait).toHaveAttribute('data-portrait-scan-active', 'true');
  await expect(outer).toHaveAttribute('data-reveal-kind', 'portrait');
  await expect(scanLayer).toBeVisible();
  await expect.poll(() => portrait.evaluate(el => {
    const photo = el.querySelector('[data-portrait-photo]');
    const scan = el.querySelector('[data-portrait-scan]');
    const clip = photo?.querySelector('clipPath');
    const path = clip?.querySelector('path')?.getAttribute('d');
    const cursorPath = document.querySelector('[data-cursor-layer="outer"] path')?.getAttribute('d');
    return {
      sharedMatte: !!photo && scan?.parentElement === photo &&
        !!photo.querySelector(':scope > img') && getComputedStyle(photo).clipPath.startsWith('path('),
      usesContourClip: !!scan && !!clip?.id && getComputedStyle(scan).clipPath.includes(`#${clip.id}`),
      sameContour: !!path && path === cursorPath,
    };
  })).toEqual({ sharedMatte: true, usesContourClip: true, sameContour: true });
  await page.mouse.move(pCx - (pRestR + 74), pCy);
  await expect(portrait).not.toHaveAttribute('data-portrait-mode', 'merged');
  await expect(portrait).not.toHaveAttribute('data-portrait-mode', 'bridge');
  await expect.poll(async () => Number(await droplet.getAttribute('r'))).toBe(0);
  await expect(outer).toBeVisible();
  await expect(dot).toBeVisible();
  await expect.poll(async () => (await dot.boundingBox())?.width ?? 0).toBeLessThan(14.5);
  await page.mouse.move(pCx - (pRestR + 150), pCy);
  await expect(portrait).toHaveAttribute('data-portrait-mode', 'idle');
  await expect(portrait).not.toHaveAttribute('data-portrait-scan-active', 'true');
  await expect(outer).not.toHaveAttribute('data-reveal-kind', 'portrait');
  await expect(scanLayer).toBeHidden();
  await expect(portrait.locator('[data-portrait-photo] clipPath path')).not.toHaveAttribute('d', /.+/);
  await expect.poll(async () => (await dot.boundingBox())?.width ?? 0).toBeLessThan(12.2);
});

test('elastic cursor wraps page content and navigates offscreen portrait sanctuary at 769px', async ({ page }) => {
  const { outer, dot, stroke, portrait } = await openCursorScenario(page, './?theme=light', { width: 769, height: 844 });
  const theme = page.locator('label[for="theme-light"]');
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

  // A window blur signal from a lower section (#contact) sends the gooey UP toward Hero portrait
  // WITHOUT scrolling, scrolling back up to Hero shows it roaming inside the portrait, and re-entering in a lower section swoops down from the top!
  await page.locator('#contact').scrollIntoViewIfNeeded();
  const contactScrollY = await page.evaluate(() => window.scrollY);
  expect(contactScrollY).toBeGreaterThan(800);
  await page.mouse.move(160, 420);
  await expect(outer).toBeVisible();
  await expect(dot).toBeVisible();
  await expectCursorAt(outer, 160, 420);
  // The injected blur signal swims the gooey off the top edge toward Hero without scrolling the page.
  await dispatchWindowLifecycle(page, 'blur');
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
  const launchBox = await firstVisibleBox(outer, () => page.mouse.move(160, 520));
  await expect(dot).toBeVisible();
  expect(launchBox.y + launchBox.height / 2).toBeLessThan(480);
  await expectCursorAt(outer, 160, 520);
  // Leaving viewport via pointer exit from #contact also sends the gooey up off-screen with zero scroll.
  const preLeaveY = await page.evaluate(() => window.scrollY);
  await page.mouse.move(-5, 520);
  await expect(outer).toBeHidden();
  await expect(dot).toBeHidden();
  expect(await page.evaluate(() => window.scrollY)).toBe(preLeaveY);
});


test('elastic cursor uses Focus Gooey and behind-navbar sanctuaries on secondary routes', async ({ page, browserName }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'dark' });
  await page.goto('./work/code-review-agent/?theme=dark');
  const outer = page.locator('body > [data-cursor-layer="outer"]');
  const dot = page.locator('body > [data-cursor-layer="dot"]');
  const focus = page.locator('body > [data-cursor-layer="focus"]');
  const { pointer: eligible } = await cursorCapabilities(page);
  test.skip(!eligible, 'Requires desktop fine pointer and backdrop inversion');
  await expect(page.locator('html')).toHaveAttribute('data-focus-goo-ready', 'true');

  // Fresh Case Study load (no portrait, no Focus Gooey): hidden behind the top navbar at 0% CPU.
  await expect(outer).toBeHidden();
  await expect(dot).toBeHidden();
  // Pointer enters on page content -> cursor emerges from behind the top navbar and docks OVER the navbar layer (z-index: 90).
  const caseLaunch = await firstVisibleBox(outer, () => page.mouse.move(220, 360));
  await expect(dot).toBeVisible();
  expect(caseLaunch.y + caseLaunch.height / 2).toBeLessThan(330);
  await expectCursorAt(outer, 220, 360);
  // Slowly gliding the active cursor up toward and across the navbar stays OVER the navbar the whole way (never dips under or snaps!).
  for (const stepY of [140, 90, 75, 65, 32]) {
    await page.mouse.move(320, stepY);
    await expect(outer).not.toHaveAttribute('data-under-nav', 'true');
    await expect(outer).toHaveCSS('z-index', '90');
  }
  await page.mouse.move(220, 360);
  await expectCursorAt(outer, 220, 360);

  // Non-focus keys keep the active cursor calmly in place.
  await page.keyboard.press('a');
  await expect(outer).toBeVisible();
  await expect(dot).toBeVisible();

  // Focusing a link absorbs the cursor gooey into Focus Gooey (single unified creature).
  const backWork = page.locator('main a', { hasText: 'Projects' }).first();
  await tabFrom(page, page.locator('main a', { hasText: 'View repo' }).first(), backWork, browserName, true);
  await expect(focus).toBeVisible();
  await expect(outer).toBeHidden();
  await expect(dot).toBeHidden();

  // Moving the mouse buds the cursor back out of Focus Gooey's rim to the pointer.
  await page.mouse.move(520, 360);
  await expect(outer).toBeVisible();
  await expect(dot).toBeVisible();
  await expectCursorAt(outer, 520, 360);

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
  await expect(page.locator('html')).toHaveAttribute('data-focus-goo-ready', 'true');
  await expect(outer).toBeHidden();
  await page.mouse.move(140, 260);
  await expect(outer).toBeVisible();
  await expectCursorAt(outer, 140, 260);
  await page.mouse.move(-5, 260);
  await expect(outer).toBeHidden();
  await expect(dot).toBeHidden();

  // Clicking "Read case study" on Home hands off the active cursor seamlessly onto the Case Study page without requiring another mouse move!
  await page.goto('./?theme=dark');
  await expect(page.locator('html')).toHaveAttribute('data-focus-goo-ready', 'true');
  const caseStudyLink = page.locator('#work a[data-cursor="wrap"][href*="work/code-review-agent"]').first();
  await caseStudyLink.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await caseStudyLink.hover();
  await expect(outer).toBeVisible();
  const clickPointKey = '__playwrightCursorClickPoint';
  await page.evaluate((key) => {
    document.addEventListener('click', (event) => {
      if (!(event.target instanceof Element) || !event.target.closest('#work a[data-cursor="wrap"][href*="work/code-review-agent"]')) return;
      sessionStorage.setItem(key, `${event.clientX},${event.clientY}`);
    }, { capture: true, once: true });
  }, clickPointKey);
  await Promise.all([
    page.waitForURL(/\/work\/code-review-agent\/?/),
    caseStudyLink.click(),
  ]);
  await expect(outer).toBeVisible();
  await expect(outer).toHaveCSS('z-index', '90');
  const clickPoint = await page.evaluate((key) => {
    const point = sessionStorage.getItem(key);
    sessionStorage.removeItem(key);
    if (!point) return null;
    const [x, y] = point.split(',').map(Number);
    return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
  }, clickPointKey);
  expect(clickPoint).not.toBeNull();
  if (!clickPoint) throw new Error('Case study click coordinates must be captured before navigation');
  await expectCursorAt(outer, clickPoint.x, clickPoint.y, 8);

  // Same seamless handoff works in reverse (clicking "← Projects" back to Home /#work) and across reload.
  await page.reload();
  await expect(outer).toBeVisible();
  const backToWork = page.locator('main a', { hasText: 'Projects' }).first();
  const backBox = (await backToWork.boundingBox())!;
  const backX = Math.round(backBox.x + backBox.width / 2);
  const backY = Math.round(backBox.y + backBox.height / 2);
  await page.mouse.move(backX, backY);
  await Promise.all([
    page.waitForURL(/#work/),
    backToWork.click(),
  ]);
  await expect(outer).toBeVisible();
});

test('Tab keyboard focus wraps focused elements with their usual hover effects and no extra outline', { tag: '@gate' }, async ({ page, browserName }) => {
  await isolateMacBookRenderer(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'dark' });
  await page.goto('./?theme=dark');
  await expect(page.locator('html')).toHaveAttribute('data-resume-ready', '');
  const focus = page.locator('body > [data-cursor-layer="focus"]');

  const capabilities = await cursorCapabilities(page);
  test.skip(!capabilities.focus, 'Requires focus backdrop inversion');
  await expect(page.locator('html')).toHaveAttribute('data-focus-goo-ready', 'true');
  await expect(page.locator('html')).not.toHaveAttribute('data-focus-goo', 'true');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  // Sample the first focus event, before the wrapper gets an animation frame.
  // This catches the original one-frame outline flash, not merely settled paint.
  expect(await firstFocusPaint(page, () => page.keyboard.press(tabKey(browserName))))
    .toEqual({ outline: 'none', covered: false });
  await expect(skip).toBeFocused();
  await expect(skip).toHaveCSS('clip-path', 'none');
  await expect(focus).toBeVisible();
  expect(await firstFocusPaint(page, () => page.keyboard.press(tabKey(browserName))))
    .toEqual({ outline: 'none', covered: false });
  const logo = page.locator('#site-header nav[aria-label="Primary"] a').first();
  await expect(logo).toBeFocused();
  await expect(focus).toBeVisible();
  await expect(focus).toHaveCSS('border-radius', '12px');
  await expect(focus).toHaveCSS('backdrop-filter', /invert\((1|100%)\)/);
  await expect(logo).toHaveAttribute('data-focus-goo-keyboard', '');
  await expect(page.locator('html')).toHaveAttribute('data-focus-goo', 'true');
  await expect(logo).toHaveCSS('outline-style', 'none');
  await expect.poll(async () => {
    const geometry = await focusWrapGeometry(logo);
    return geometry ? Math.round(geometry.wrapper.width - geometry.target.width) : null;
  }).toBe(16);

  // Tabbing uses the normal hover underline, but never adds a second outline beside Focus Gooey.
  await page.keyboard.press(tabKey(browserName));
  const aboutNav = page.locator('#site-header nav[aria-label="Primary"] a', { hasText: 'About' });
  await expect(aboutNav).toBeFocused();
  await expect(focus).toBeVisible();
  await expect(aboutNav).toHaveAttribute('data-focus-goo-keyboard', '');
  await expect(page.locator('html')).toHaveAttribute('data-focus-goo', 'true');
  await expect(aboutNav).toHaveCSS('outline-style', 'none');
  expect(await aboutNav.evaluate(el => el.matches(':hover'))).toBe(false);
  await expect.poll(() => aboutNav.locator('span').evaluate(el => getComputedStyle(el, '::after').transform)).toMatch(/^matrix\(1,/);
  await expect.poll(async () => {
    const geometry = await focusWrapGeometry(aboutNav);
    if (!geometry) return null;
    const { wrapper: fb, target: aboutBox } = geometry;
    return [
      Math.round(fb.x + fb.width / 2 - (aboutBox.x + aboutBox.width / 2)) || 0,
      Math.round(fb.width) - Math.round(aboutBox.width + 16),
      Math.round(fb.height) - Math.round(aboutBox.height + 16),
    ];
  }).toEqual([0, 0, 0]);
});

test('keyboard focus wraps hero controls, stack rows and Nanodes without double inversion or outlines', { tag: '@gate' }, async ({ page, browserName }) => {
  await isolateMacBookRenderer(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'dark' });
  await page.goto('./?theme=dark');
  const capabilities = await cursorCapabilities(page);
  test.skip(!capabilities.focus, 'Requires focus backdrop inversion');
  await expect(page.locator('html')).toHaveAttribute('data-focus-goo-ready', 'true');
  const focus = page.locator('body > [data-cursor-layer="focus"]');
  const outer = page.locator('body > [data-cursor-layer="outer"]');

  // Focusing an element absorbs an idle mouse cursor cleanly into Focus Gooey (single creature),
  // and hovering that same focused control hands off seamlessly in place (no double invert).
  if (capabilities.pointer) {
    await page.mouse.move(120, 260);
    await expect(outer).toBeVisible();
    const heroEmail = page.locator('#home a[href^="mailto:"]');
    await tabFrom(page, page.locator('#home [data-resume-link]'), heroEmail, browserName);
    await expect(focus).toBeVisible();
    await expect(outer).toBeHidden();
    await expect(page.locator('html')).toHaveAttribute('data-focus-goo', 'true');
    await expect(heroEmail).toHaveCSS('outline-style', 'none');
    // Hovering the same focused control yields seamlessly to pointer wrapper (no double invert).
    const emailBox = (await heroEmail.boundingBox())!;
    await page.mouse.move(emailBox.x + emailBox.width / 2, emailBox.y + emailBox.height / 2);
    await expect(outer).toBeVisible();
    await expect(focus).toBeHidden();
    await expect(page.locator('html')).toHaveAttribute('data-focus-goo', 'true');
    await expect(heroEmail).toHaveCSS('outline-style', 'none');
  }

  // The Resume action keeps its usual animated hover fill with the gooey wrapper.
  const heroPill = page.locator('#home [data-resume-link]');
  await tabFrom(page, page.locator('#home a[href^="mailto:"]'), heroPill, browserName, true);
  await expect(focus).toBeVisible();
  await expect(focus).toHaveCSS('mix-blend-mode', 'normal');
  await expect(focus).toHaveCSS('backdrop-filter', /invert\((1|100%)\)/);
  await expect.poll(async () => parseFloat(await focus.evaluate(el => getComputedStyle(el).borderTopLeftRadius))).toBeGreaterThan(20);
  await expect(heroPill).toHaveCSS('outline-style', 'none');
  await expect.poll(() => heroPill.evaluate(el => getComputedStyle(el, '::before').transform)).toBe('matrix(1, 0, 0, 1, 0, 0)');

  // Dense stack rows hug cleanly with the same inverting gooey without overlapping sibling rows.
  const coreBtn = page.locator('#skills [data-skill-rail] [data-skill-id="react"]');
  await tabFrom(page, page.locator('#skills [data-skill-rail] [data-skill-id="next-js"]'), coreBtn, browserName, true);
  await expect(focus).toBeVisible();
  await expect(focus).toHaveCSS('backdrop-filter', /invert\((1|100%)\)/);
  await expect.poll(async () => {
    const geometry = await focusWrapGeometry(coreBtn);
    return geometry ? Math.round(geometry.wrapper.height - geometry.target.height) : null;
  }).toBe(4);

  // Contact Nanodes glyph & branding use the ordinary hover visuals, not an extra outline or solid focus pill.
  const nanodesZone = page.locator('#ascii-interactive-zone');
  await nanodesZone.scrollIntoViewIfNeeded();
  const nanodesGlyph = nanodesZone.locator('.nanodes-glyph');
  await expect(nanodesGlyph).toBeVisible();
  const nanodesBranding = nanodesZone.locator('.nanodes-branding');
  await tabFrom(page, nanodesBranding, nanodesGlyph, browserName, true);
  await expect(focus).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-focus-goo', 'true');
  await expect(nanodesGlyph).toHaveCSS('outline-style', 'none');
  await page.keyboard.press(tabKey(browserName));
  await expect(nanodesBranding).toBeFocused();
  await expect(nanodesBranding).toHaveAttribute('data-focus-goo-keyboard', '');
  await expect(focus).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-focus-goo', 'true');
  await expect(nanodesBranding).toHaveCSS('outline-style', 'none');
  const coveredPaint = await nanodesBranding.evaluate(el => {
    const style = getComputedStyle(el, '::before');
    // Resolve the dependency's ordinary translucent hover color in this engine.
    const probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;background:var(--nanodes-branding-hover, color-mix(in srgb, currentColor 16%, transparent))';
    el.append(probe);
    try {
      return {
        background: style.backgroundColor,
        hoverBackground: getComputedStyle(probe).backgroundColor,
        transition: style.transitionProperty,
      };
    } finally {
      probe.remove();
    }
  });
  expect(coveredPaint.background).toBe(coveredPaint.hoverBackground);
  expect(coveredPaint.transition).toBe('none');

  // Temporary coverage loss must not flash a second outline or a solid pill.
  // Keyboard hover paint remains visible while the installed wrapper is hidden.
  await dispatchWindowLifecycle(page, 'blur');
  await expect(focus).toBeHidden();
  await expect(page.locator('html')).not.toHaveAttribute('data-focus-goo', 'true');
  await expect(nanodesBranding).toBeFocused();
  await expect(nanodesBranding).toHaveAttribute('data-focus-goo-keyboard', '');
  const fallbackPaint = await nanodesBranding.evaluate(el => {
    const style = getComputedStyle(el, '::before');
    return {
      background: style.backgroundColor,
      transition: style.transitionProperty,
      outline: getComputedStyle(el).outlineStyle,
    };
  });
  expect(fallbackPaint.transition).toBe('none');
  expect(fallbackPaint.background).toBe(coveredPaint.hoverBackground);
  expect(fallbackPaint.outline).toBe('none');

  await dispatchWindowLifecycle(page, 'focus');
  await expect(focus).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-focus-goo', 'true');
  expect(await nanodesBranding.evaluate(el => getComputedStyle(el, '::before').backgroundColor)).toBe(coveredPaint.hoverBackground);
  await page.keyboard.press(tabKey(browserName, true));
  await expect(nanodesGlyph).toBeFocused();
  // Once keyboard focus leaves, the dependency's ordinary hover transition remains.
  expect(await nanodesBranding.evaluate(el => getComputedStyle(el, '::before').transitionProperty)).toBe('background-color');
});

test('secondary route Tab focus restores native outlines on reduced motion', { tag: '@gate' }, async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'dark' });
  const focus = page.locator('body > [data-cursor-layer="focus"]');
  await page.goto('./resume/');
  const { focus: supported } = await cursorCapabilities(page);
  test.skip(!supported, 'Requires focus backdrop inversion');
  await expect(page.locator('html')).toHaveAttribute('data-focus-goo-ready', 'true');
  const backHome = page.locator('main a', { hasText: /Back home/ });
  await tabFrom(page, page.getByRole('link', { name: 'Download PDF and open the viewer' }), backHome, browserName);
  await expect(focus).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-focus-goo', 'true');
  await expect(backHome).toHaveCSS('outline-style', 'none');

  // Reduced motion restores accessible CSS outlines and disables Focus Gooey.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('html')).not.toHaveAttribute('data-focus-goo-ready', 'true');
  await expect(page.locator('html')).not.toHaveAttribute('data-focus-goo', 'true');
  await expect(focus).toBeHidden();
  await expect(backHome).toHaveCSS('outline-style', 'solid');
});

test('hidden cursor shade card defaults to Classic, stays absent until triggered, and saves chosen shade after close', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'dark' });
  await page.goto('./?theme=dark');
  const { focus: supported } = await cursorCapabilities(page);
  test.skip(!supported, 'Requires focus backdrop inversion for shade paint assertions');
  await expect(page.locator('html')).toHaveAttribute('data-focus-goo-ready', 'true');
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
  await expect(page.locator('html')).toHaveAttribute('data-focus-goo-ready', 'true');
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
  await expect(page.locator('html')).toHaveAttribute('data-focus-goo-ready', 'true');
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
  await expect(page).not.toHaveURL(/cursor=lab|shade=/);
});

test('five real portrait knocks unlock the hidden shade card', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'dark' });
  await page.goto('./?theme=dark');
  const portrait = page.locator('[data-portrait-blob]');
  const lab = page.locator('[data-cursor-lab]');
  // Each real mouse click must arrive inside the portrait during the production 2.4s window.
  const { focus: supported } = await cursorCapabilities(page);
  if (supported) await expect(page.locator('html')).toHaveAttribute('data-focus-goo-ready', 'true');
  await expect(lab).toHaveCount(0);
  await expect(portrait).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-resume-ready', '');
  await expect(portrait).toHaveAttribute('data-blob-enhanced', 'true');
  const portraitBox = await portrait.boundingBox();
  expect(portraitBox).not.toBeNull();
  if (!portraitBox) throw new Error('Portrait must be visible to receive the knock clicks');
  const portraitX = portraitBox.x + portraitBox.width / 2;
  const portraitY = portraitBox.y + portraitBox.height / 2;
  const clicks = await page.evaluateHandle(() => {
    const stamps: number[] = [];
    const controller = new AbortController();
    document.addEventListener('click', event => {
      if (event.isTrusted && event.target instanceof Element && event.target.closest('[data-portrait-blob]')) {
        stamps.push(performance.now());
      }
    }, { capture: true, signal: controller.signal });
    return { stamps, controller };
  });
  try {
    // Send a real five-click sequence through one mouse command, not five
    // locator actionability checks or five separate round-trips.
    await page.mouse.click(portraitX, portraitY, { clickCount: 5 });
    const stamps = await clicks.evaluate(({ stamps }) => stamps);
    expect(stamps).toHaveLength(5);
    expect(stamps[4] - stamps[0], 'actual browser click delivery interval').toBeLessThanOrEqual(2400);
    await expect(lab).toBeVisible();
  } finally {
    await clicks.evaluate(({ controller }) => controller.abort());
    await clicks.dispose();
  }
});

for (const scheme of ['dark', 'light'] as const) {
  for (const motion of ['no-preference', 'reduce'] as const) {
    test(`hidden cursor shade card passes axe in ${scheme} theme (${motion}) @chromium`, { tag: '@gate' }, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.emulateMedia({ reducedMotion: motion, colorScheme: scheme });
      await page.goto(`./?theme=${scheme}&cursor=lab&shade=cornflower`);
      const lab = page.locator('[data-cursor-lab]');
      await expect(lab).toBeVisible();
      await expect(lab.getByRole('radio', { name: 'Cornflower' })).toBeChecked();
      // Audit actual enhancement state, not pre-hydration paint. Reduced
      // motion also audits the offscreen content without staggered reveals.
      if (motion === 'no-preference') await expect(page.locator('html')).toHaveClass(/js-reveal/);
      else await expect(page.locator('html')).not.toHaveClass(/js-reveal/);
      await expectNoAxeViolations(page, `Shade Lab ${scheme} (${motion})`);
    });
  }
}

test('window blur/focus lifecycle signals restore focus without hijacking an active pointer', { tag: '@gate' }, async ({ page, browserName }) => {
  const { outer, dot, focus, portrait, heroEmail, heroPill } = await openCursorScenario(page);
  await page.mouse.move(340, 260);
  await expectCursorAt(outer, 340, 260);
  await tabFrom(page, heroPill, heroEmail, browserName);
  await expect(focus).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-focus-goo', 'true');
  await expect(outer).toBeHidden();
  await expect(dot).toBeHidden();

  await dispatchWindowLifecycle(page, 'blur');
  await expect(focus).toBeHidden();
  await expect(portrait).toHaveAttribute('data-portrait-mode', 'merged');
  await expect(outer).toBeVisible();

  // Restore with pointer movement BEFORE the window focus signal, the original
  // problematic ordering. The actual focused link must remain focused.
  await page.mouse.move(420, 260);
  await dispatchWindowLifecycle(page, 'focus');
  await expect(heroEmail).toBeFocused();
  await expect(focus).toBeVisible();
  await expect(dot).toBeVisible();
  await expect(outer).toBeVisible();
  await expectCursorAt(outer, 420, 260);
});

test('stationary pointerover lifecycle signal wakes the cursor at the unchanged pointer position', async ({ page }) => {
  const { outer, dot, portrait } = await openCursorScenario(page);
  const x = 260, y = 240;
  await page.mouse.move(x, y);
  await expect(dot).toBeVisible();
  await expectCursorAt(outer, x, y);
  await dispatchWindowLifecycle(page, 'blur');
  await expect(dot).toBeHidden();
  await expect(portrait).toHaveAttribute('data-portrait-mode', 'merged');
  await dispatchWindowLifecycle(page, 'focus');
  // Native stationary re-entry without movement is not exposed by Playwright.
  // Exercise just the pointerover handler at the existing physical coordinates.
  await page.evaluate(({ x, y }) => {
    const target = document.elementFromPoint(x, y);
    if (!target) throw new Error('Stationary pointer must hit page content');
    target.dispatchEvent(new PointerEvent('pointerover', {
      bubbles: true, pointerType: 'mouse', isPrimary: true, buttons: 0,
      clientX: x, clientY: y,
    }));
  }, { x, y });
  await expect(dot).toBeVisible();
  await expect(outer).toBeVisible();
  await expectCursorAt(outer, x, y);
});

test('stationary mouse down/up wakes the cursor after window blur/focus lifecycle signals', async ({ page }) => {
  const { outer, dot, portrait } = await openCursorScenario(page);
  const x = 290, y = 240;
  await page.mouse.move(x, y);
  await expect(dot).toBeVisible();
  await expectCursorAt(outer, x, y);
  await dispatchWindowLifecycle(page, 'blur');
  await expect(dot).toBeHidden();
  await expect(portrait).toHaveAttribute('data-portrait-mode', 'merged');
  await dispatchWindowLifecycle(page, 'focus');
  // No mouse.move or locator.click (which can relocate the pointer) between blur and click.
  await page.mouse.down();
  await page.mouse.up();
  await expect(dot).toBeVisible();
  await expect(outer).toBeVisible();
  await expectCursorAt(outer, x, y);
});

test('scroll-back preserves actual Tab focus without stealing an active mouse cursor', { tag: '@gate' }, async ({ page, browserName }) => {
  const { outer, dot, focus, heroEmail, heroPill } = await openCursorScenario(page);
  await tabFrom(page, heroPill, heroEmail, browserName);
  await expect(focus).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-focus-goo', 'true');
  await page.mouse.move(320, 240);
  await expect(outer).toBeVisible();
  await expectCursorAt(outer, 320, 240);
  await page.locator('#contact').scrollIntoViewIfNeeded();
  await expect(heroEmail).toBeFocused();
  await expect(heroEmail).not.toBeInViewport();
  await expect(focus).toBeHidden();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(heroEmail).toBeFocused();
  await expect(heroEmail).toBeInViewport();
  await expect(focus).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-focus-goo', 'true');
  await expect(outer).toBeVisible();
  await expect(dot).toBeVisible();
  await expectCursorAt(outer, 320, 240);
});

test('programmatic focus transfer keeps the keyboard indicator without taking active pointer ownership', { tag: '@gate' }, async ({ page, browserName }) => {
  const { outer, dot, focus, heroEmail, heroPill } = await openCursorScenario(page);
  await page.mouse.move(320, 240);
  await expect(dot).toBeVisible();
  await expectCursorAt(outer, 320, 240);
  await heroPill.focus();
  await expect(heroPill).toBeFocused();
  await expect(heroPill).not.toHaveAttribute('data-focus-goo-keyboard', '');
  await expect(dot).toBeVisible();
  await expectCursorAt(outer, 320, 240);

  await tabFrom(page, heroPill, heroEmail, browserName);
  await expect(page.locator('html')).toHaveAttribute('data-focus-goo', 'true');
  await expect(outer).toBeHidden();
  // The physical pointer was at 320,240 before Tab; move it to a different free position to bud out.
  await page.mouse.move(340, 240);
  await expectCursorAt(outer, 340, 240);
  // This is deliberately script focus, not a replacement for a Tab press.
  await heroPill.focus();
  await expect(heroPill).toBeFocused();
  await expect(heroPill).toHaveAttribute('data-focus-goo-keyboard', '');
  await expect(focus).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-focus-goo', 'true');
  await expect(outer).toBeVisible();
  await expect(dot).toBeVisible();
  await expectCursorAt(outer, 340, 240);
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
  const { pointer: eligible } = await cursorCapabilities(page);
  test.skip(!eligible, 'Requires desktop fine pointer and backdrop inversion');
  await expect(page.locator('html')).toHaveAttribute('data-focus-goo-ready', 'true');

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
  await page.mouse.move(120, 260);
  for (let i = 0; i < 2; i++) {
    const link = page.locator('#testimonials a:has([data-avatar-reveal])').nth(i);
    const avatar = avatars.nth(i);
    const nextProfile = page.locator('#testimonials a:has([data-avatar-reveal])').nth(1);
    const afterProfile = i === 0 ? nextProfile : page.locator('#now a').first();
    await expect(link).toHaveAttribute('href', /linkedin\.com/);
    // Approach the second author from the first. Focusing a distant link
    // in the following section scrolls the scan target out of view in WebKit.
    if (i === 0) await tabFrom(page, afterProfile, link, browserName, true);
    else await tabFrom(page, page.locator('#testimonials a:has([data-avatar-reveal])').first(), link, browserName);
    await expect(focus).toBeVisible();
    await expect(avatar).toHaveAttribute('data-avatar-scan-mode', 'focus');
    await expect(avatar.locator('[data-avatar-scan]')).toBeVisible();
    await expect.poll(() => avatar.locator('clipPath path').getAttribute('d')).toMatch(/^M .+ A .+ Z$/);
    await page.keyboard.press(tabKey(browserName));
    await expect(afterProfile).toBeFocused();
    await expect(avatar).not.toHaveAttribute('data-avatar-scan-active', 'true');
  }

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

  expect(pageErrors).toEqual([]);
});

test('teammate focus-only scan loads on intent and survives pointer eligibility changes', async ({ page, browserName }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 760, height: 844 });
  const scanRequests: string[] = [];
  page.on('request', req => {
    if (/testimonials\/[^/]+-scan-\d+\.avif/.test(req.url())) scanRequests.push(req.url());
  });
  await page.goto('./?theme=dark#testimonials');
  expect(await cursorCapabilities(page)).toEqual({ focus: true, pointer: false });
  const link = page.locator('#testimonials a:has([data-avatar-reveal])').first();
  const avatar = link.locator('[data-avatar-reveal]');
  const afterProfile = page.locator('#testimonials a:has([data-avatar-reveal])').nth(1);
  await avatar.scrollIntoViewIfNeeded();
  await expect(avatar).toBeVisible();
  await expect(avatar.locator('[data-avatar-scan] img')).toHaveCount(0);
  expect(scanRequests).toEqual([]);

  await tabFrom(page, afterProfile, link, browserName, true);
  await expect(avatar).toHaveAttribute('data-avatar-scan-mode', 'focus');
  const scan = avatar.locator('[data-avatar-scan] img');
  await expect(scan).toBeVisible();
  const decodedImage = await scan.evaluateHandle(el => el);
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await avatar.scrollIntoViewIfNeeded();
    expect(await cursorCapabilities(page)).toEqual({ focus: true, pointer: true });
    await expect(link).toBeFocused();
    await expect(avatar).toHaveAttribute('data-avatar-scan-mode', 'focus');
    expect(await scan.evaluate((el, original) => el === original, decodedImage)).toBe(true);

    await page.setViewportSize({ width: 760, height: 844 });
    await avatar.scrollIntoViewIfNeeded();
    await expect(link).toBeFocused();
    await expect(avatar).toHaveAttribute('data-avatar-scan-mode', 'focus');
    expect(await scan.evaluate((el, original) => el === original, decodedImage)).toBe(true);
    await page.keyboard.press(tabKey(browserName));
    await expect(afterProfile).toBeFocused();
    await expect(avatar.locator('[data-avatar-scan]')).toBeHidden();
  } finally {
    await decodedImage.dispose();
  }
});

test('portrait Save-Data skips the scan request during real roaming and hover', async ({ page }) => {
  const scanRequests: string[] = [];
  const pageErrors: string[] = [];
  page.on('request', req => {
    if (req.url().includes('portrait-scan')) scanRequests.push(req.url());
  });
  page.on('pageerror', err => pageErrors.push(err.message));
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'connection', {
      configurable: true,
      get: () => ({ saveData: true, effectiveType: '4g' }),
    });
  });
  const { portrait, outer } = await openCursorScenario(page);
  await expect(portrait).toHaveAttribute('data-portrait-mode', 'merged');
  await expect(portrait).toHaveAttribute('data-blob-enhanced', 'true');
  await expect.poll(() => portrait.locator('img').first().evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  const box = (await portrait.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await expect(portrait).toHaveAttribute('data-portrait-mode', 'merged');
  await expect(outer).toBeVisible();
  expect(scanRequests).toEqual([]);
  await expect(portrait).not.toHaveAttribute('data-portrait-scan-active', 'true');
  await expect(portrait.locator('[data-portrait-scan]')).toBeHidden();
  expect(pageErrors).toEqual([]);
});

test('failed portrait scan request keeps the base photo and unmodified cursor rim', async ({ page }) => {
  const failures: string[] = [];
  const pageErrors: string[] = [];
  page.on('requestfailed', req => {
    if (req.url().includes('portrait-scan')) failures.push(req.url());
  });
  page.on('pageerror', err => pageErrors.push(err.message));
  await page.route('**/portrait-scan.avif', route => route.abort());
  const { portrait, outer, stroke, dot } = await openCursorScenario(page, './?theme=light');
  await expect(portrait).toHaveAttribute('data-blob-enhanced', 'true');
  const lightBox = (await portrait.boundingBox())!;
  const lCx = Math.round(lightBox.x + lightBox.width / 2);
  const lCy = Math.round(lightBox.y + lightBox.height / 2);
  await page.mouse.move(lCx, lCy);
  await expect(portrait).toHaveAttribute('data-portrait-mode', 'merged');
  await expect.poll(() => failures.length, { message: 'the scan request must actually fail' }).toBeGreaterThan(0);

  // The request may have failed before the pointer moved. Sample the painted
  // rest contour and its position together, not the transient elastic bounds.
  await expect(stroke).toBeVisible();
  await expect(outer).toBeVisible();
  await expect.poll(() => page.evaluate(({ x, y, restPath }) => {
    const rim = document.querySelector<SVGPathElement>('[data-cursor-layer="stroke"] path');
    const fill = document.querySelector<SVGPathElement>('[data-cursor-layer="outer"] path');
    if (!rim?.ownerSVGElement || !fill?.ownerSVGElement) return null;
    const rimSvg = rim.ownerSVGElement;
    const rimRect = rimSvg.getBoundingClientRect();
    const fillRect = fill.ownerSVGElement.getBoundingClientRect();
    const box = rim.getBBox();
    const viewBox = rimSvg.viewBox.baseVal;
    const centerX = rimRect.left + (box.x + box.width / 2 - viewBox.x) * rimRect.width / viewBox.width;
    const centerY = rimRect.top + (box.y + box.height / 2 - viewBox.y) * rimRect.height / viewBox.height;
    return {
      restContour: rim.getAttribute('d') === restPath,
      matchingPaths: fill.getAttribute('d') === rim.getAttribute('d'),
      // getBBox excludes the 2px stroke consistently across engines.
      diameter: [
        Math.round(box.width * rimRect.width / viewBox.width),
        Math.round(box.height * rimRect.height / viewBox.height),
      ],
      centered: Math.hypot(centerX - x, centerY - y) <= 3,
      aligned: Math.abs(rimRect.left - fillRect.left) <= 1 &&
        Math.abs(rimRect.top - fillRect.top) <= 1 &&
        Math.abs(rimRect.width - fillRect.width) <= 1 &&
        Math.abs(rimRect.height - fillRect.height) <= 1,
      rimTransform: rim.getAttribute('transform'),
      fillTransform: fill.getAttribute('transform'),
      rimOpacity: getComputedStyle(rim).opacity,
      fillOpacity: getComputedStyle(fill).opacity,
      strokeWidth: parseFloat(getComputedStyle(rim).strokeWidth),
    };
  }, { x: lCx, y: lCy, restPath: ORB_FLUID_PATH }), {
    message: 'stationary fallback must paint the unscaled 28px orb at the pointer',
  }).toEqual({
    restContour: true,
    matchingPaths: true,
    diameter: [28, 28],
    centered: true,
    aligned: true,
    rimTransform: null,
    fillTransform: null,
    rimOpacity: '1',
    fillOpacity: '1',
    strokeWidth: 2,
  });
  await expect(dot).toBeHidden();
  await expect(outer).toHaveCSS('mix-blend-mode', 'difference');
  await expect(outer).not.toHaveAttribute('data-reveal-kind');
  await expect(stroke).not.toHaveAttribute('data-reveal-kind');

  const scanLayer = portrait.locator('[data-portrait-scan]');
  await expect(scanLayer).toHaveCount(1);
  await expect(scanLayer).toBeHidden();
  await expect(scanLayer.locator('img')).toHaveCount(0);
  await expect(portrait).not.toHaveAttribute('data-portrait-scan-ready', 'true');
  await expect(portrait).not.toHaveAttribute('data-portrait-scan-active', 'true');
  const basePhoto = portrait.locator('[data-portrait-photo] > img');
  await expect(basePhoto).toBeVisible();
  expect(await basePhoto.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  expect(pageErrors).toEqual([]);
});
