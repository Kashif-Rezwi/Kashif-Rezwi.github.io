import { expect, test } from '@playwright/test';
import sharp from 'sharp';

test('the Skills grid loads without WebGL and stays available after a renderer failure', async ({ page }) => {
  const requested: string[] = [];
  await page.route('**/skills/scene.js', (route) => {
    requested.push(route.request().url());
    return route.abort();
  });
  await page.goto('./');
  const skills = page.locator('#skills');
  const view = skills.getByRole('button', { name: 'Headless MacBook' });
  const python = skills.getByText('Python', { exact: true });
  await expect(view).toBeVisible();
  await expect(python).toBeVisible();
  expect(requested).toHaveLength(0);
  await view.click();
  await expect(skills.getByRole('status')).toContainText('All skills are available');
  await expect(python).toBeVisible();
  await expect(skills.getByRole('button', { name: 'All skills' })).toHaveAttribute('aria-pressed', 'true');
});

// Run explicitly on a connected WebGL2 browser. Offline CI never has to reach a CDN.
test('live deck handles top-down rest, Sky typing view, side stack rail, theme changes and context loss', async ({ page }) => {
  test.skip(process.env.TEST_SKILLS_WEBGL !== '1', 'Requires CDN access and WebGL2');
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto('./');
  const skills = page.locator('#skills');
  await skills.getByRole('button', { name: 'Headless MacBook' }).click();
  const react = skills.getByRole('button', { name: 'React', exact: true });
  await expect(react).toBeEnabled({ timeout: 22000 });
  const deck = skills.getByRole('group', { name: 'Core skills keyboard' });
  const stage = deck.locator('[data-skill-stage]');
  const rail = deck.locator('[data-skill-rail]');
  await expect(rail.getByRole('button')).toHaveCount(11);

  // Verify the stack rail lives inside the canvas stage on the right side (not below it).
  const stageBox = (await stage.boundingBox())!;
  const railBox = (await rail.boundingBox())!;
  expect(railBox.x).toBeGreaterThan(stageBox.x + stageBox.width * 0.55);
  expect(railBox.y).toBeGreaterThanOrEqual(stageBox.y - 2);
  expect(railBox.y + railBox.height).toBeLessThanOrEqual(stageBox.y + stageBox.height + 2);

  const canvas = deck.locator('canvas');
  const box = (await canvas.boundingBox())!;
  const macSpanW = railBox.x - box.x;
  const macCenterFrac = (macSpanW * 0.5) / box.width;

  // Sample the interior of the glass trackpad using the MacBook's shifted horizontal center.
  async function trackpad() {
    const image = sharp(await canvas.screenshot());
    const { width, height } = await image.metadata();
    const span = width * macCenterFrac * 2;
    return image.extract({
      left: Math.round(span * 0.38), top: Math.round(height * 0.62),
      width: Math.round(span * 0.24), height: Math.round(height * 0.16),
    }).greyscale().raw().toBuffer();
  }

  await expect(skills.getByRole('button', { name: 'Reset view' })).toHaveCount(0);
  await expect(deck.locator('[data-sky-hud]')).toHaveCount(0);
  await expect(deck).toHaveCSS('outline-style', 'none');
  await expect(canvas).toHaveCSS('outline-style', 'none');
  const midnight = await trackpad();
  const idleCanvas = await canvas.screenshot();

  // Typing works automatically when scrolled to the Skills section without clicking the canvas first.
  await deck.scrollIntoViewIfNeeded();
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.type('Hi there!');
  const skyTyped = deck.locator('[data-sky-typed]');
  await expect(skyTyped).toHaveText('Hi there!');
  await expect(skyTyped.locator('[data-skill-char="typescript"]')).toHaveText('t');
  await expect(skyTyped.locator('[data-skill-char="react"]')).toHaveText('r');
  const skyBox = (await deck.locator('[data-sky-hud]').boundingBox())!;
  expect(skyBox.x + skyBox.width).toBeLessThan(railBox.x);
  expect(Math.abs((skyBox.x + skyBox.width / 2) - (box.x + macSpanW / 2))).toBeLessThan(24);
  const reset = skills.getByRole('button', { name: 'Reset view' });
  await expect(reset).toBeVisible();
  const typingCanvas = await canvas.screenshot();
  expect(typingCanvas.equals(idleCanvas)).toBe(false);

  // Typing beyond 24 characters puts leading ellipsis on the left and keeps the latest characters visible.
  await page.keyboard.type(' 1234567890abcdefghijkXYZ');
  await expect(skyTyped).toContainText('…');
  await expect(skyTyped).toContainText('XYZ');

  // Pressing Enter floats the phrase upward; typing "headless" + Enter triggers the easter egg.
  await page.keyboard.press('Enter');
  await expect(deck.locator('[data-sky-hud]')).toContainText('XYZ');
  await page.keyboard.type('headless');
  await page.keyboard.press('Enter');
  await expect(deck.locator('[data-sky-hud]')).toContainText('0% screen');
  await page.keyboard.press('n');
  await expect(skills.locator('[aria-live]')).toHaveText('Next.js');
  await page.keyboard.press('o');
  await expect(skills.locator('[aria-live]')).toHaveText('Node.js');

  async function maxPixelDiff(a: Buffer, b: Buffer) {
    const [ia, ib] = await Promise.all([sharp(a).raw().toBuffer(), sharp(b).raw().toBuffer()]);
    if (ia.length !== ib.length) return 255;
    let max = 0;
    for (let i = 0; i < ia.length; i++) {
      const d = Math.abs(ia[i] - ib[i]);
      if (d > max) max = d;
    }
    return max;
  }

  // Escape clears the Sky HUD and returns cleanly to the initial top-down view.
  await page.keyboard.press('Escape');
  await expect(skills.locator('[aria-live]')).toHaveText('');
  await expect(deck.locator('[data-sky-hud]')).toHaveCount(0);
  await expect(reset).toHaveCount(0);
  await expect.poll(async () => maxPixelDiff(await canvas.screenshot(), idleCanvas)).toBeLessThanOrEqual(4);

  // Hovering and holding a stack rail button illuminates the key and clears cleanly after release + reset.
  await react.hover();
  await expect(react).toHaveAttribute('data-active', 'true');
  const hoveredReact = await canvas.screenshot();
  expect(hoveredReact.equals(idleCanvas)).toBe(false);
  await page.mouse.down();
  await expect(react).toHaveAttribute('data-pressed', 'true');
  await expect(skills.locator('[aria-live]')).toHaveText('React');
  const heldReact = await canvas.screenshot();
  expect(heldReact.equals(hoveredReact)).toBe(false);
  await page.mouse.up();
  await expect(react).toHaveAttribute('data-pressed', 'false');
  await page.mouse.move(10, 10);
  await expect(react).toHaveAttribute('data-active', 'false');
  await reset.click();
  await expect(reset).toHaveCount(0);
  await expect.poll(async () => maxPixelDiff(await canvas.screenshot(), idleCanvas)).toBeLessThanOrEqual(4);

  const typescript = rail.getByRole('button', { name: 'TypeScript', exact: true });
  await typescript.hover();
  await expect(typescript).toHaveAttribute('data-active', 'true');
  expect((await trackpad()).equals(midnight)).toBe(true);
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  const mean = (pixels: Buffer) => pixels.reduce((sum, value) => sum + value, 0) / pixels.length;
  await expect.poll(async () => mean(await trackpad())).toBeGreaterThan(mean(midnight) + 30);
  await page.mouse.move(10, 10);

  // Drag on the canvas to tilt and rotate the 3D keyboard, then verify zero edge clipping.
  await canvas.scrollIntoViewIfNeeded();
  const dragBox = (await canvas.boundingBox())!;
  const beforeDrag = await canvas.screenshot();
  const macCenterX = dragBox.x + macSpanW * 0.5;
  await page.mouse.move(macCenterX, dragBox.y + dragBox.height * 0.65);
  await expect(canvas).toHaveCSS('cursor', 'grab');
  await page.mouse.down();
  await page.mouse.move(macCenterX - 110, dragBox.y + dragBox.height * 0.30, { steps: 8 });
  await page.mouse.up();
  await expect(reset).toBeVisible();
  const rotatedCanvas = await canvas.screenshot();
  expect(rotatedCanvas.equals(beforeDrag)).toBe(false);

  // Verify zero clipping along all four 2px canvas edges even at extreme diagonal tilt.
  const rotatedBg = await sharp(rotatedCanvas).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const bgPixel = (x: number, y: number) => {
    const i = (y * rotatedBg.info.width + x) * 4;
    return [rotatedBg.data[i], rotatedBg.data[i + 1], rotatedBg.data[i + 2]];
  };
  const corner = bgPixel(0, 0);
  const edgeDiff = (x: number, y: number) => {
    const p = bgPixel(x, y);
    return Math.max(Math.abs(p[0] - corner[0]), Math.abs(p[1] - corner[1]), Math.abs(p[2] - corner[2]));
  };
  const { width: cw, height: ch } = rotatedBg.info;
  let maxEdgeDelta = 0;
  for (let x = 0; x < cw; x += 2) {
    maxEdgeDelta = Math.max(maxEdgeDelta, edgeDiff(x, 0), edgeDiff(x, ch - 1));
  }
  for (let y = 0; y < ch; y += 2) {
    maxEdgeDelta = Math.max(maxEdgeDelta, edgeDiff(0, y), edgeDiff(cw - 1, y));
  }
  expect(maxEdgeDelta, 'MacBook must stay completely inside canvas bounds without edge clipping').toBeLessThan(12);

  await reset.click();
  await expect(reset).toHaveCount(0);

  // Clicking a 3D key directly on the canvas transitions to typing view and populates the Sky HUD.
  await canvas.scrollIntoViewIfNeeded();
  const keyBox = (await canvas.boundingBox())!;
  const keyCenterX = keyBox.x + macSpanW * 0.5;
  await page.mouse.move(keyCenterX, keyBox.y + keyBox.height * 0.48);
  await expect(canvas).toHaveCSS('cursor', 'pointer');
  await page.mouse.click(keyCenterX, keyBox.y + keyBox.height * 0.48);
  await expect(deck.locator('[data-sky-hud]')).toBeVisible();
  await expect(reset).toBeVisible();
  await reset.click();
  await expect(reset).toHaveCount(0);

  // Verify the zero-gravity float animates when motion is allowed.
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'no-preference' });
  const frameA = await canvas.screenshot();
  await page.waitForTimeout(300);
  const frameB = await canvas.screenshot();
  expect(frameB.equals(frameA)).toBe(false);

  await page.setViewportSize({ width: 375, height: 812 });
  await skills.getByRole('button', { name: 'Python', exact: true }).click();
  await expect(skills.locator('[aria-live]')).toContainText('Python');
  await skills.locator('canvas').dispatchEvent('webglcontextlost');
  await expect(skills.getByRole('status')).toContainText('All skills are available');
  await expect(skills.getByText('RabbitMQ', { exact: true })).toBeVisible();
});
