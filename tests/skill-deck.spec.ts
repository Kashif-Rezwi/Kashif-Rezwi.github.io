import { expect, test } from '@playwright/test';
import sharp from 'sharp';

test('Core skills is the default view, prewarms cached 3D assets after load, and falls back to All skills on model failure', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  const externalRequests: string[] = [];
  page.on('request', (req) => {
    if (/esm\.sh|jsdelivr\.net/.test(req.url())) externalRequests.push(req.url());
  });
  let failModel!: () => void;
  const gate = new Promise<void>((resolve) => { failModel = resolve; });
  await page.route('**/skills/headless-13.glb*', async (route) => {
    await gate;
    await route.abort();
  });
  const glbRequested = page.waitForRequest(/skills\/headless-13\.glb\?v=[0-9a-f]{8}$/, { timeout: 15000 });
  await page.goto('./');
  const skills = page.locator('#skills');
  const coreBtn = skills.getByRole('button', { name: 'Core skills' });
  await expect(coreBtn).toHaveAttribute('aria-pressed', 'true');
  await expect(skills.locator('[data-view-title]')).toContainText('Headless MacBook');

  // The versioned GLB is prewarmed in parallel with the self-hosted Three.js chunk during idle time.
  await glbRequested;
  expect(externalRequests, 'Self-hosted 3D renderer must never hit external CDNs').toEqual([]);
  await expect(skills.locator('[data-ready="true"]')).toHaveCount(0);

  failModel();
  await skills.scrollIntoViewIfNeeded();
  await expect(skills.getByRole('status').first()).toContainText('All skills are available');
  await expect(skills.getByText('Python', { exact: true })).toBeVisible();
  await expect(skills.getByRole('button', { name: 'All skills' })).toHaveAttribute('aria-pressed', 'true');
  await expect(skills.locator('[data-view-title]')).toContainText('Keycap Kit');
  await expect(skills.getByText(/Mounted on Headless MacBook/i)).toHaveCount(0);
});

test('All skills Keycap Kit centers all 33 A–Z + 1–7 keycaps beside the 3-column Tech Stack card with Gen AI and mobile cluster', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto('./');
  const skills = page.locator('#skills');

  // Top switcher shows Core skills active first, then All skills; switching tabs causes zero vertical shift.
  await skills.scrollIntoViewIfNeeded();
  const switcherButtons = skills.getByRole('group', { name: 'Technical skills view' }).getByRole('button');
  await expect(switcherButtons).toHaveText(['Core skills', 'All skills']);
  await expect(switcherButtons.nth(0)).toHaveAttribute('aria-pressed', 'true');
  const tabYBefore = (await switcherButtons.nth(0).boundingBox())!.y;
  await switcherButtons.nth(1).click();
  await expect(skills.locator('[data-view-title]')).toContainText('Keycap Kit');
  const tabYAfter = (await switcherButtons.nth(0).boundingBox())!.y;
  expect(Math.abs(tabYAfter - tabYBefore), 'Tab bar must not shift vertically when switching tabs').toBeLessThanOrEqual(0.5);

  const kit = skills.locator('[data-keycap-kit]');
  await kit.scrollIntoViewIfNeeded();

  const surface = kit.locator('[data-kit-surface]');
  const kitRail = kit.locator('[data-kit-rail]');
  const caps = surface.getByRole('button');
  await expect(caps).toHaveCount(33);
  await expect(kitRail.locator('button[aria-keyshortcuts]')).toHaveCount(33);
  await expect(kitRail.getByRole('button', { name: 'React', exact: true })).toBeVisible();
  await expect(kitRail.getByRole('button', { name: 'Python', exact: true })).toBeVisible();
  await expect(kitRail.getByRole('button', { name: 'LLM Inference', exact: true })).toBeVisible();
  await expect(kitRail.getByRole('button', { name: 'MCP', exact: true })).toBeVisible();
  await expect(kitRail.getByRole('button', { name: 'Prompt Engineering', exact: true })).toBeVisible();
  await expect(kit.getByText('AI & LLM', { exact: true })).toHaveCount(0);

  // Verify zero label truncation across all 33 items in the unified 3-column Tech Stack card.
  const truncatedLabels = await kitRail.locator('button[aria-keyshortcuts] span').evaluateAll((els) =>
    els.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent?.trim()),
  );
  expect(truncatedLabels, 'No skill label inside the 3-column Tech Stack card may truncate').toEqual([]);

  // Right-hand Tech Stack card sits to the right of the scattered keycaps and hosts the category filters & Tidy toggle.
  const surfBox = (await surface.boundingBox())!;
  const kitRailBox = (await kitRail.boundingBox())!;
  expect(kitRailBox.x).toBeGreaterThanOrEqual(surfBox.x + surfBox.width - 2);

  // Verify zero pairwise overlap AND vertical centering of the 26 keycaps relative to the Tech Stack card.
  const boxes = await caps.evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, label: el.getAttribute('aria-label') };
    }),
  );
  let minTop = Infinity;
  let maxBottom = -Infinity;
  for (let i = 0; i < boxes.length; i++) {
    minTop = Math.min(minTop, boxes[i].top);
    maxBottom = Math.max(maxBottom, boxes[i].bottom);
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i];
      const b = boxes[j];
      const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      expect(
        overlapX <= 1 || overlapY <= 1,
        `Keycaps overlapped: ${a.label} vs ${b.label}`,
      ).toBe(true);
    }
  }
  const capsMidY = (minTop + maxBottom) / 2;
  const railMidY = kitRailBox.y + kitRailBox.height / 2;
  expect(Math.abs(capsMidY - railMidY), 'Scattered keycaps must align vertically centered with Tech Stack card').toBeLessThan(12);

  // Hovering a skill in the right-hand card illuminates its matching loose keycap.
  const railNest = kitRail.getByRole('button', { name: 'NestJS', exact: true });
  await railNest.hover();
  await expect(surface.locator('[data-active="true"]')).toHaveCount(1);
  await page.mouse.move(10, 10);

  // Hovering category chips embedded inside the Tech Stack card highlights matching caps without click-locking.
  const frontendChip = kitRail.getByText('Frontend', { exact: true });
  await frontendChip.hover();
  await expect(surface.locator('[data-highlighted="true"]')).toHaveCount(10);
  await expect(surface.locator('[data-dimmed="true"]')).toHaveCount(23);
  const genAiChip = kitRail.getByText('Gen AI', { exact: true });
  await genAiChip.hover();
  await expect(surface.locator('[data-highlighted="true"]')).toHaveCount(7);
  await expect(surface.locator('[data-dimmed="true"]')).toHaveCount(26);
  await page.mouse.move(10, 10);
  await expect(surface.locator('[data-dimmed="true"]')).toHaveCount(0);

  // Live physical keyboard presses (A–Z & 1–7) depress & glow matching keycaps and highlight the Tech Stack card without clicking first.
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  const tailwind = surface.getByRole('button', { name: /Tailwind CSS/ });
  const railTailwind = kitRail.getByRole('button', { name: 'Tailwind CSS', exact: true });
  const reactCap = surface.getByRole('button', { name: /React —/ });
  const railReact = kitRail.getByRole('button', { name: 'React', exact: true });
  const mcpCap = surface.getByRole('button', { name: /MCP —/ });
  const railMcp = kitRail.getByRole('button', { name: 'MCP', exact: true });
  await page.keyboard.down('w');
  await page.keyboard.down('r');
  await page.keyboard.down('7');
  await expect(tailwind).toHaveAttribute('data-pressed', 'true');
  await expect(railTailwind).toHaveAttribute('data-pressed', 'true');
  await expect(reactCap).toHaveAttribute('data-pressed', 'true');
  await expect(railReact).toHaveAttribute('data-pressed', 'true');
  await expect(mcpCap).toHaveAttribute('data-pressed', 'true');
  await expect(railMcp).toHaveAttribute('data-pressed', 'true');
  await expect(kit.locator('[aria-live]')).toHaveText('MCP');
  await page.keyboard.up('w');
  await page.keyboard.up('r');
  await page.keyboard.up('7');
  await expect(tailwind).toHaveAttribute('data-pressed', 'false');
  await expect(railTailwind).toHaveAttribute('data-pressed', 'false');
  await expect(reactCap).toHaveAttribute('data-pressed', 'false');
  await expect(railReact).toHaveAttribute('data-pressed', 'false');
  await expect(mcpCap).toHaveAttribute('data-pressed', 'false');
  await expect(railMcp).toHaveAttribute('data-pressed', 'false');

  // Clicking a spare keycap toggles selection and Escape clears it cleanly.
  await tailwind.click();
  await expect(tailwind).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(tailwind).toHaveAttribute('aria-pressed', 'false');

  // Dragging a loose keycap moves freely across the full canvas (past the old 140px limit) with no Reset button.
  const githubActionsCap = surface.getByRole('button', { name: /GitHub Actions —/ });
  const beforeDragBox = (await githubActionsCap.boundingBox())!;
  const targetX = surfBox.x + surfBox.width - 36;
  const targetY = surfBox.y + 36;
  await page.mouse.move(beforeDragBox.x + beforeDragBox.width / 2, beforeDragBox.y + beforeDragBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(targetX, targetY, { steps: 10 });
  await page.mouse.up();
  const afterDragBox = (await githubActionsCap.boundingBox())!;
  expect(afterDragBox.x - beforeDragBox.x).toBeGreaterThan(220);
  await expect(kitRail.getByRole('button', { name: /Reset/i })).toHaveCount(0);

  // Tidy toggle embedded inside the Tech Stack card snaps caps cleanly and switches back to Scatter.
  const tidyBtn = kitRail.getByRole('button', { name: 'Tidy', exact: true });
  await tidyBtn.click();
  await expect(surface).toHaveAttribute('data-tidy', 'true');
  await kitRail.getByRole('button', { name: 'Scatter', exact: true }).click();
  await expect(surface).toHaveAttribute('data-tidy', 'false');

  // Mobile staggered cluster has zero horizontal overflow.
  await page.setViewportSize({ width: 375, height: 812 });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

// Self-hosted WebGL2 deck test (zero CDN dependency; opt-in via TEST_SKILLS_WEBGL=1 for headless CI without GPU).
test('live deck runs offline self-hosted, caches GLB, keeps alive across tabs, and handles Sky HUD + context loss', async ({ page }) => {
  test.skip(process.env.TEST_SKILLS_WEBGL !== '1', 'Requires WebGL2 support');
  const externalRequests: string[] = [];
  let glbFetchCount = 0;
  page.on('request', (req) => {
    if (/esm\.sh|jsdelivr\.net/.test(req.url())) externalRequests.push(req.url());
    if (/skills\/headless-13\.glb/.test(req.url())) glbFetchCount += 1;
  });
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.addInitScript(() => {
    const battery = Object.assign(new EventTarget(), { charging: false, level: 0.62 });
    (window as Window & { __setBattery?: (charging: boolean, level: number) => void }).__setBattery = (charging, level) => {
      const prevCharging = battery.charging;
      const prevLevel = battery.level;
      battery.charging = charging;
      battery.level = level;
      if (charging !== prevCharging) battery.dispatchEvent(new Event('chargingchange'));
      if (level !== prevLevel) battery.dispatchEvent(new Event('levelchange'));
    };
    Object.defineProperty(navigator, 'getBattery', {
      configurable: true,
      value: () => Promise.resolve(battery),
    });
  });
  await page.goto('./');
  const skills = page.locator('#skills');
  await skills.scrollIntoViewIfNeeded();
  await expect(skills.getByRole('button', { name: 'Core skills' })).toHaveAttribute('aria-pressed', 'true');
  await expect(skills.locator('[data-view-title]')).toContainText('Headless MacBook');
  const react = skills.getByRole('button', { name: 'React', exact: true });
  await expect(react).toBeEnabled({ timeout: 22000 });
  await expect(skills.locator('[data-skill-stage] > [data-ready="true"] canvas')).toHaveCSS('opacity', '1');
  expect(externalRequests, 'Must load 100% self-hosted without external CDNs').toEqual([]);

  // Switching to All skills and back to Core skills keeps WebGL alive (0 ms instant, zero GLB refetch).
  const fetchesBeforeSwitch = glbFetchCount;
  await skills.getByRole('button', { name: 'All skills' }).click();
  await expect(skills.locator('[data-keycap-kit]')).toBeVisible();
  await skills.getByRole('button', { name: 'Core skills' }).click();
  await expect(skills.locator('[data-skill-stage] > [data-ready="true"] canvas')).toBeVisible();
  await expect(react).toBeEnabled();
  expect(glbFetchCount).toBe(fetchesBeforeSwitch);

  const deck = skills.getByRole('group', { name: 'Core skills keyboard' });
  const stage = deck.locator('[data-skill-stage]');
  const rail = deck.locator('[data-skill-rail]');
  await expect(rail.getByRole('button')).toHaveCount(10);
  await expect(rail.getByRole('button', { name: 'Python', exact: true })).toHaveCount(0);
  await expect(skills.locator('[data-keycap-kit]')).toHaveCount(0);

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

  // Live hardware LEDs: MagSafe 3 mirrors Battery API (off -> amber charging -> emerald charged -> off)
  // and Caps Lock LED mirrors real OS Caps Lock state via getModifierState('CapsLock').
  await expect(stage).toHaveAttribute('data-magsafe', 'off');
  await expect(stage).toHaveAttribute('data-caps-lock', 'false');
  const ledsOffCanvas = await canvas.screenshot();
  await page.evaluate(() => {
    (window as Window & { __setBattery?: (c: boolean, l: number) => void }).__setBattery?.(true, 0.62);
    window.dispatchEvent(new KeyboardEvent('keydown', {
      code: 'CapsLock',
      key: 'CapsLock',
      modifierCapsLock: true,
      bubbles: true,
    }));
  });
  await expect(stage).toHaveAttribute('data-magsafe', 'charging');
  await expect(stage).toHaveAttribute('data-caps-lock', 'true');
  const ledsActiveCanvas = await canvas.screenshot();
  expect(ledsActiveCanvas.equals(ledsOffCanvas)).toBe(false);
  await page.evaluate(() => {
    (window as Window & { __setBattery?: (c: boolean, l: number) => void }).__setBattery?.(true, 1.0);
  });
  await expect(stage).toHaveAttribute('data-magsafe', 'charged');
  await page.evaluate(() => {
    (window as Window & { __setBattery?: (c: boolean, l: number) => void }).__setBattery?.(false, 0.62);
    window.dispatchEvent(new KeyboardEvent('keyup', {
      code: 'CapsLock',
      key: 'CapsLock',
      modifierCapsLock: false,
      bubbles: true,
    }));
  });
  await expect(stage).toHaveAttribute('data-magsafe', 'off');
  await expect(stage).toHaveAttribute('data-caps-lock', 'false');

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
  await expect(skills.getByRole('button', { name: /Reset/i })).toHaveCount(0);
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
  await expect.poll(async () => maxPixelDiff(await canvas.screenshot(), idleCanvas)).toBeLessThanOrEqual(4);

  // Hovering and holding a stack rail button illuminates the key and clears cleanly after release + Escape.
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
  await page.keyboard.press('Escape');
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
  await expect(skills.getByRole('button', { name: /Reset/i })).toHaveCount(0);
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

  await page.keyboard.press('Escape');

  // Clicking a 3D key directly on the canvas transitions to typing view and populates the Sky HUD,
  // and clicking the circular close bubble beside the text bubble dismisses it and returns to top-down view.
  await canvas.scrollIntoViewIfNeeded();
  const keyBox = (await canvas.boundingBox())!;
  const keyCenterX = keyBox.x + macSpanW * 0.5;
  await page.mouse.move(keyCenterX, keyBox.y + keyBox.height * 0.48);
  await expect(canvas).toHaveCSS('cursor', 'pointer');
  await page.mouse.click(keyCenterX, keyBox.y + keyBox.height * 0.48);
  await expect(deck.locator('[data-sky-hud]')).toBeVisible();
  const closeBubble = deck.getByRole('button', { name: 'Close', exact: true });
  await expect(closeBubble).toBeVisible();
  const bubbleBox = (await deck.locator('[data-sky-typed]').boundingBox())!;
  const closeBox = (await closeBubble.boundingBox())!;
  expect(closeBox.x).toBeGreaterThanOrEqual(bubbleBox.x + bubbleBox.width);
  await closeBubble.click();
  await expect(deck.locator('[data-sky-hud]')).toHaveCount(0);

  // Verify the zero-gravity float animates when motion is allowed.
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'no-preference' });
  const frameA = await canvas.screenshot();
  await page.waitForTimeout(300);
  const frameB = await canvas.screenshot();
  expect(frameB.equals(frameA)).toBe(false);

  await page.setViewportSize({ width: 375, height: 812 });
  await skills.getByRole('button', { name: 'Docker', exact: true }).click();
  await expect(skills.locator('[aria-live]')).toContainText('Docker');
  await skills.locator('canvas').dispatchEvent('webglcontextlost');
  await expect(skills.getByRole('status')).toContainText('All skills are available');
  await expect(skills.getByText('RabbitMQ', { exact: true })).toBeVisible();
});
