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
  const view = skills.getByRole('button', { name: '3D keyboard' });
  const python = skills.getByText('Python (working knowledge)', { exact: true });
  await expect(view).toBeVisible();
  await expect(python).toBeVisible();
  expect(requested).toHaveLength(0);
  await view.click();
  await expect(skills.getByRole('status')).toContainText('All skills are available');
  await expect(python).toBeVisible();
  await expect(skills.getByRole('button', { name: 'All skills' })).toHaveAttribute('aria-pressed', 'true');
});

// Run explicitly on a connected WebGL2 browser. Offline CI never has to reach a CDN.
test('live deck handles focus, selection, theme changes and context loss', async ({ page }) => {
  test.skip(process.env.TEST_SKILLS_WEBGL !== '1', 'Requires CDN access and WebGL2');
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.goto('./');
  const skills = page.locator('#skills');
  await skills.getByRole('button', { name: '3D keyboard' }).click();
  const react = skills.getByRole('button', { name: 'React', exact: true });
  await expect(react).toBeEnabled({ timeout: 22000 });
  const deck = skills.getByRole('group', { name: 'Core skills keyboard' });
  await expect(deck.getByRole('button')).toHaveCount(11);
  const canvas = deck.locator('canvas');
  // Sample the interior of the glass, avoiding the bevel and the key well.
  async function trackpad() {
    const image = sharp(await canvas.screenshot());
    const { width, height } = await image.metadata();
    return image.extract({
      left: Math.round(width * 0.35), top: Math.round(height * 0.58),
      width: Math.round(width * 0.30), height: Math.round(height * 0.23),
    }).greyscale().raw().toBuffer();
  }
  await expect(skills.getByRole('button', { name: 'Reset view' })).toHaveCount(0);
  const midnight = await trackpad();
  await deck.focus();
  await expect(deck).toHaveCSS('outline-style', 'none');
  await expect(canvas).toHaveCSS('outline-style', 'none');
  const idleCanvas = await canvas.screenshot();
  await page.keyboard.press('n');
  await expect(skills.locator('[aria-live]')).toHaveText('Next.js');
  await page.keyboard.press('o');
  await expect(skills.locator('[aria-live]')).toHaveText('Node.js');
  await react.hover();
  await expect(react).toHaveAttribute('data-active', 'true');
  const hoveredReact = await canvas.screenshot();
  expect(hoveredReact.equals(idleCanvas)).toBe(false);
  // Press and hold intensifies the backlight, then releasing clears it completely (no locked glow).
  await page.mouse.down();
  await expect(react).toHaveAttribute('data-pressed', 'true');
  await expect(skills.locator('[aria-live]')).toHaveText('React');
  const heldReact = await canvas.screenshot();
  expect(heldReact.equals(hoveredReact)).toBe(false);
  await page.mouse.up();
  await expect(react).toHaveAttribute('data-pressed', 'false');
  await page.mouse.move(10, 10);
  await expect(react).toHaveAttribute('data-active', 'false');
  await expect.poll(async () => (await canvas.screenshot()).equals(idleCanvas)).toBe(true);
  const typescript = deck.getByRole('button', { name: 'TypeScript', exact: true });
  await typescript.hover();
  await expect(typescript).toHaveAttribute('data-active', 'true');
  expect((await trackpad()).equals(midnight)).toBe(true);
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  const mean = (pixels: Buffer) => pixels.reduce((sum, value) => sum + value, 0) / pixels.length;
  await expect.poll(async () => mean(await trackpad())).toBeGreaterThan(mean(midnight) + 30);
  await page.keyboard.press('Escape');
  await expect(skills.locator('[aria-live]')).toHaveText('');

  // Drag on the canvas to tilt and rotate the 3D keyboard, then reset back to front-facing.
  const beforeDrag = await canvas.screenshot();
  const box = (await canvas.boundingBox())!;

  // Verify passive keys (e.g. Spacebar) are individually hoverable/clickable too.
  await page.mouse.move(box.x + box.width * 0.48, box.y + box.height * 0.43);
  await expect(canvas).toHaveCSS('cursor', 'pointer');
  const hoveredPassive = await canvas.screenshot();
  expect(hoveredPassive.equals(beforeDrag)).toBe(false);
  await page.mouse.click(box.x + box.width * 0.48, box.y + box.height * 0.43);

  // Move onto the clean trackpad (cursor: grab) and drag to extreme diagonal + top-down 3D angles.
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.62);
  await expect(canvas).toHaveCSS('cursor', 'grab');
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.35, box.y + box.height * 0.92, { steps: 8 });
  await page.mouse.up();
  const reset = skills.getByRole('button', { name: 'Reset view' });
  await expect(reset).toBeVisible();
  const rotatedCanvas = await canvas.screenshot();
  expect(rotatedCanvas.equals(beforeDrag)).toBe(false);

  // Verify zero clipping along all four 2px canvas edges even at extreme diagonal + top-down tilt.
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

  // Clicking a legend button or any 3D keyboard key smoothly resets a rotated view back to front-facing.
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.62);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.40, box.y + box.height * 0.78, { steps: 6 });
  await page.mouse.up();
  await expect(reset).toBeVisible();
  await react.click();
  await expect(reset).toHaveCount(0);

  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.62);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.45, box.y + box.height * 0.72, { steps: 6 });
  await page.mouse.up();
  await expect(reset).toBeVisible();
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.36);
  await expect(reset).toHaveCount(0);

  // Pressing a skill key or passive key on the physical keyboard also resets a rotated view.
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.62);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.38, box.y + box.height * 0.76, { steps: 6 });
  await page.mouse.up();
  await expect(reset).toBeVisible();
  await page.keyboard.press('r');
  await expect(reset).toHaveCount(0);
  await expect(skills.locator('[aria-live]')).toHaveText('React');

  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.62);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.62, box.y + box.height * 0.76, { steps: 6 });
  await page.mouse.up();
  await expect(reset).toBeVisible();
  await page.keyboard.press('Space');
  await expect(reset).toHaveCount(0);

  // Verify the zero-gravity float animates when motion is allowed.
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'no-preference' });
  const frameA = await canvas.screenshot();
  await page.waitForTimeout(300);
  const frameB = await canvas.screenshot();
  expect(frameB.equals(frameA)).toBe(false);

  await page.setViewportSize({ width: 375, height: 812 });
  await skills.getByRole('button', { name: 'Python (working knowledge)' }).click();
  await expect(skills.locator('[aria-live]')).toContainText('Python (working knowledge)');
  await skills.locator('canvas').dispatchEvent('webglcontextlost');
  await expect(skills.getByRole('status')).toContainText('All skills are available');
  await expect(skills.getByText('RabbitMQ (working knowledge)')).toBeVisible();
});
