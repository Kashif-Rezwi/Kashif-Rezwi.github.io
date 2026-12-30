import { expect, test, type Locator, type Page } from '@playwright/test';
import sharp from 'sharp';
import { cursorCapabilities, tabFrom } from './helpers/cursor';

type RGB = [number, number, number];

const complement = (color: RGB): RGB => [255 - color[0], 255 - color[1], 255 - color[2]];
function rgb(color: string): RGB {
  const channels = color.match(/\d+/g)?.map(Number);
  if (channels?.length !== 3) throw new Error(`Unexpected computed color: ${color}`);
  return [channels[0], channels[1], channels[2]];
}
function contrast(a: RGB, b: RGB) {
  const luminance = (color: RGB) => color.reduce((sum, value, index) => {
    const channel = value / 255;
    return sum + [0.2126, 0.7152, 0.0722][index] * (channel <= 0.04045
      ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  }, 0);
  const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

async function assertInvertedPixels(page: Page, x: number, y: number, expected: [RGB, RGB]) {
  // Sample two opaque patches ±15 CSS px from the pointer. This avoids the
  // inner 12px dot, the outer rim, and anti-aliased glyph edges.
  let pixels: [RGB, RGB] = [[0, 0, 0], [0, 0, 0]];
  // Neutral patches are stable across display profiles. Chromatic patches can
  // shift when a browser converts wide-gamut compositor output to screenshots;
  // still demand a near-complement and check its actual measured contrast.
  const neutral = expected.every(color => color.every(channel => channel === color[0]));
  const tolerance = neutral ? 3 : 24;
  await expect.poll(async () => {
    const image = await page.screenshot({
      clip: { x: x - 20, y: y - 2, width: 40, height: 4 },
      scale: 'css',
    });
    const { data, info } = await sharp(image).toColourspace('srgb').removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const sample = (px: number): RGB => {
      const offset = (2 * info.width + px) * info.channels;
      return [data[offset], data[offset + 1], data[offset + 2]];
    };
    pixels = [sample(5), sample(35)];
    return Math.max(...pixels.flatMap((pixel, i) =>
      pixel.map((channel, k) => Math.abs(channel - expected[i][k]))));
  }, { timeout: 8000, message: 'paint must match Classic RGB complement within screenshot color tolerance' }).toBeLessThanOrEqual(tolerance);
  expect(contrast(...pixels), 'rendered patch contrast').toBeGreaterThanOrEqual(4.5);
}

async function expectLayerCoversTarget(layer: Locator, target: Locator) {
  await expect(layer).toBeVisible();
  await expect(layer).toHaveCSS('opacity', '1');
  await expect(layer).toHaveCSS('backdrop-filter', /^invert\((1|100%)\)$/);
  await expect(layer).toHaveCSS('mix-blend-mode', 'normal');
  await expect(layer).toHaveCSS('background-image', 'none');
  await expect.poll(async () => {
    const [layerBox, targetBox] = await Promise.all([layer.boundingBox(), target.boundingBox()]);
    return Boolean(
      layerBox &&
      targetBox &&
      layerBox.x <= targetBox.x + 1 &&
      layerBox.y <= targetBox.y + 1 &&
      layerBox.x + layerBox.width >= targetBox.x + targetBox.width - 1 &&
      layerBox.y + layerBox.height >= targetBox.y + targetBox.height - 1,
    );
  }).toBe(true);
}

for (const theme of ['dark', 'light']) {
  test(`Classic rendered contrast: ${theme} free, mouse wrap and keyboard wrap`, { tag: '@gate' }, async ({ page, browserName }) => {
    test.setTimeout(60000);
    // Playwright's Firefox/WebKit screenshot capture omits CSS backdrop-filter
    // compositing (while still capturing mix-blend-mode: difference). Assert
    // composited backdrop-filter pixels in Chromium and live geometry/filter
    // parity across all three engines.
    const compositesBackdropInScreenshots = browserName === 'chromium';
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: theme as 'dark' | 'light' });
    // Secondary route avoids the Hero roaming-cursor handoff or an incidental WebGL load.
    await page.goto(`./resume/?theme=${theme}`);
    const { pointer: eligible } = await cursorCapabilities(page);
    test.skip(!eligible, 'Requires fine pointer and backdrop inversion');
    const outer = page.locator('[data-cursor-layer="outer"]');
    const dot = page.locator('[data-cursor-layer="dot"]');
    const focus = page.locator('[data-cursor-layer="focus"]');
    await expect(page.locator('html')).toHaveAttribute('data-focus-goo-ready', 'true');
    await expect(focus).toHaveCSS('backdrop-filter', /^invert\((1|100%)\)$/);

    // Isolated test-only swatches, painted using the live production tokens.
    // The real pointer/focus controllers and their real CSS perform the reveal.
    await page.evaluate(() => {
      const fixture = document.createElement('div');
      fixture.id = 'contrast-fixture';
      fixture.style.cssText = 'position:fixed;left:350px;top:220px;z-index:30;width:180px;display:grid;gap:30px';
      for (const tag of ['div', 'button']) {
        const swatch = document.createElement(tag);
        swatch.id = `contrast-${tag}`;
        swatch.dataset.cursor = tag === 'div' ? 'free' : 'wrap';
        swatch.style.cssText = 'display:flex;height:70px;width:180px;padding:0;border:0;border-radius:0;justify-content:flex-end';
        // The free swatch is the fixture's adjacent keyboard starting point.
        // Tab must actually navigate to the button, never focus it by script.
        if (tag === 'div') swatch.tabIndex = 0;
        if (tag === 'button') {
          swatch.setAttribute('aria-label', 'Contrast test swatch');
          (swatch as HTMLButtonElement).type = 'button';
        }
        const foreground = document.createElement('span');
        foreground.setAttribute('aria-hidden', 'true');
        foreground.style.cssText = 'width:50%;height:100%;background:currentColor';
        swatch.append(foreground);
        fixture.append(swatch);
      }
      document.body.append(fixture);
    });

    const button = page.locator('#contrast-button');
    // Test the weakest original text case and the filled CTA pair, both before
    // and under actual compositor inversion (including focus).
    for (const [ink, surface] of [
      ['--color-ink-dim', '--color-surface-2'],
      ['--button-ink', '--button-fill'],
    ]) {
      const colors = await page.locator('#contrast-fixture').evaluate((fixture, [ink, surface]) => {
        for (const swatch of fixture.children) {
          (swatch as HTMLElement).style.color = `var(${ink})`;
          (swatch as HTMLElement).style.backgroundColor = `var(${surface})`;
        }
        const style = getComputedStyle(fixture.firstElementChild!);
        return [style.backgroundColor, style.color];
      }, [ink, surface]);
      const base: [RGB, RGB] = [rgb(colors[0]), rgb(colors[1])];
      expect(contrast(...base)).toBeGreaterThanOrEqual(4.5);
      const expected: [RGB, RGB] = [complement(base[0]), complement(base[1])];

      await page.mouse.move(440, 255);
      await expect(outer).toHaveCSS('mix-blend-mode', 'difference');
      await expect(dot).toBeVisible();
      await assertInvertedPixels(page, 440, 255, expected);

      await page.mouse.move(440, 355);
      await expect(dot).toBeHidden();
      await expectLayerCoversTarget(outer, button);
      if (compositesBackdropInScreenshots) {
        await assertInvertedPixels(page, 440, 355, expected);
      }

      await page.mouse.move(100, 180);
      await tabFrom(page, page.locator('#contrast-div'), button, browserName);
      await expect(page.locator('html')).toHaveAttribute('data-focus-goo', 'true');
      await expectLayerCoversTarget(focus, button);
      if (compositesBackdropInScreenshots) {
        await assertInvertedPixels(page, 440, 355, expected);
      }
      await button.evaluate(el => (el as HTMLElement).blur());
      await expect(focus).toBeHidden();
    }
  });
}
