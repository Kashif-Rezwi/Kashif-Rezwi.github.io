import { expect, test } from '@playwright/test';
import { expectNoAxeViolations } from './helpers/axe';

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
      await expectNoAxeViolations(page, `Shade Lab ${scheme}`);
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
