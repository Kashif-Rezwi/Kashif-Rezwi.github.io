import { readFileSync, readdirSync } from 'node:fs';
import { join, sep } from 'node:path';
import { expect, test, type Locator, type Page } from '@playwright/test';
import sharp from 'sharp';
import { technicalSkills } from '../src/data/skills';
import { skillInventory } from '../src/data/spare-keycaps';

import { expectNoAxeViolations } from './helpers/axe';
import { cursorCapabilities, tabFrom, tabKey } from './helpers/cursor';
const skillEntries = skillInventory(technicalSkills);
const sizes = [[320,568],[375,667],[390,844],[768,1024],[912,700],[1024,768],[1280,720],[1440,900]] as const;

// Match the actual hashed chunk regardless of the export base or bundler.
function keycapChunkMatcher() {
  const root = join(process.env.PREVIEW_BASE?.replace(/^\/+|\/+$/g, '') ? 'dist' : 'out', '_next/static/chunks');
  const paths = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((file) =>
    file.endsWith('.js') && readFileSync(join(root, file), 'utf8').includes('data-cap-xray-group'));
  expect(paths.length).toBeGreaterThan(0);
  return (url: URL) => paths.some((file) => url.pathname.endsWith(`/_next/static/chunks/${file.split(sep).join('/')}`));
}

test('All Skills loads only on intent; Core remains usable during a delayed download and cancellation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/skills/headless-13.glb*', route => route.abort());
  const { promise: gate, resolve: release } = Promise.withResolvers<void>();
  let requests = 0;
  const matcher = keycapChunkMatcher();
  await page.route(matcher, async route => {
    requests += 1;
    await gate;
    await route.continue();
  });
  try {
    await page.goto('./#skills');
    const skills = page.locator('#skills');
    const core = skills.getByRole('button', { name: 'Core skills', exact: true });
    const all = skills.getByRole('button', { name: 'All skills', exact: true });
    await expect(core).toBeEnabled();
    expect(requests).toBe(0);
    await all.focus();
    await expect.poll(() => requests).toBeGreaterThan(0);
    await all.press('Enter');
    await expect(all).toHaveAttribute('aria-busy', 'true');
    await expect(core).toHaveAttribute('aria-pressed', 'true');
    await expect(skills.getByText('Loading Keycap Kit…')).toBeVisible();
    const react = skills.locator('[data-skill-rail]').getByRole('button', { name: 'React', exact: true });
    await react.click();
    await expect(react).toHaveAttribute('aria-pressed', 'true');
    await core.click();
    const received = page.waitForResponse(response => matcher(new URL(response.url())));
    release();
    await (await received).finished();
    await expect(all).not.toHaveAttribute('aria-busy', 'true');
    await expect(core).toHaveAttribute('aria-pressed', 'true');
    await expect(skills.locator('[data-kit-surface]')).toHaveCount(0);
    await all.click();
    await expect(all).toHaveAttribute('aria-pressed', 'true');
    await expect(skills.locator('[data-kit-rail] [data-skill-id]')).toHaveCount(35);
    await expect(skills.locator('[data-kit-surface] [data-cap-xray-group]')).toHaveCount(35);
  } finally {
    release();
  }
});

test('All Skills chunk failure keeps Core accessible and offers a retry', { tag: '@gate' }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/skills/headless-13.glb*', route => route.abort());
  const { promise: gate, resolve: fail } = Promise.withResolvers<void>();
  const matcher = keycapChunkMatcher();
  await page.route(matcher, async route => { await gate; await route.abort(); });
  try {
    await page.goto('./#skills');
    const skills = page.locator('#skills');
    const all = skills.getByRole('button', { name: 'All skills', exact: true });
    await all.click();
    await expect(all).toHaveAttribute('aria-busy', 'true');
    fail();
    await expect(skills.getByText('Keycap Kit could not load. Select All skills to retry.')).toBeVisible();
    await expect(skills.getByRole('button', { name: 'Core skills', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(skills.locator('[data-skill-rail] [data-skill-id]')).toHaveCount(16);
    await page.unroute(matcher);
    await all.click();
    await expect(skills.locator('[data-kit-rail] [data-skill-id]')).toHaveCount(35);
  } finally {
    fail();
  }
});

test('All Skills respects Save-Data before activation and restores focus after a delayed download', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', { configurable: true, value: { saveData: true } });
  });
  await page.route('**/skills/headless-13.glb*', route => route.abort());
  const { promise: gate, resolve: release } = Promise.withResolvers<void>();
  const matcher = keycapChunkMatcher();
  await page.route(matcher, async route => { await gate; await route.continue(); });
  try {
    await page.goto('./#skills');
    const skills = page.locator('#skills');
    const all = skills.getByRole('button', { name: 'All skills', exact: true });
    await expect(all).toBeEnabled();
    const unsolicited = page.waitForRequest(request => matcher(new URL(request.url())), { timeout: 1000 }).then(() => true, () => false);
    await all.hover();
    await all.focus();
    expect(await unsolicited, 'Save-Data must suppress hover/focus prewarm').toBe(false);

    // Deliberate activation still loads the module. Moving focus into the
    // available Core directory must not leave it hidden when loading finishes.
    await all.press('Enter');
    await expect(all).toHaveAttribute('aria-busy', 'true');
    const react = skills.locator('[data-skill-rail]').getByRole('button', { name: 'React', exact: true });
    await react.focus();
    await expect(react).toBeFocused();
    release();
    await expect(all).toHaveAttribute('aria-pressed', 'true');
    await expect(all).toBeFocused();
    await expect(skills.locator('[data-kit-rail] [data-skill-id]')).toHaveCount(35);
  } finally {
    release();
  }
});

async function expectDirectoryAlignment(rail: Locator, keyed: number) {
  const geometry = await rail.locator('[data-skill-id]').evaluateAll(rows => {
    const spread = (values: number[]) => values.length ? Math.max(...values) - Math.min(...values) : 0;
    const items = rows.map(row => {
      const box = row.getBoundingClientRect();
      const icon = row.children[0].getBoundingClientRect();
      const name = row.children[1].getBoundingClientRect();
      const key = row.querySelector('kbd')?.getBoundingClientRect();
      return {
        width: box.width, height: box.height, y: box.top,
        iconOffset: icon.left - box.left, nameOffset: name.left - box.left,
        nameWidth: name.width, keyOffset: key?.width ? box.right - key.right : null,
        overflow: row.scrollWidth > row.clientWidth + 1,
      };
    });
    return {
      itemWidthDelta: spread(items.map(item => item.width)),
      iconOffsetDelta: spread(items.map(item => item.iconOffset)),
      nameOffsetDelta: spread(items.map(item => item.nameOffset)),
      nameWidthDelta: spread(items.map(item => item.nameWidth)),
      keyOffsetDelta: spread(items.flatMap(item => item.keyOffset === null ? [] : [item.keyOffset])),
      rowsEven: items.every(item => items.every(other =>
        Math.abs(item.y - other.y) > 1 || Math.abs(item.height - other.height) <= 1)),
      overflow: items.some(item => item.overflow),
    };
  });
  expect(geometry.itemWidthDelta).toBeLessThanOrEqual(1);
  expect(geometry.iconOffsetDelta).toBeLessThanOrEqual(1);
  expect(geometry.nameOffsetDelta).toBeLessThanOrEqual(1);
  expect(geometry.nameWidthDelta).toBeLessThanOrEqual(1);
  expect(geometry.keyOffsetDelta).toBeLessThanOrEqual(1);
  expect(geometry.rowsEven).toBe(true);
  expect(geometry.overflow).toBe(false);
  await expect(rail.locator('[data-skill-id] kbd')).toHaveCount(keyed);
}


test('Core names and inspection work during loading and after WebGL failure; All is still available', { tag: '@gate' }, async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let externalRequests = 0;
  page.on('request', req => { if (/esm\.sh|jsdelivr\.net/.test(req.url())) externalRequests += 1; });
  await page.route('**/skills/headless-13.glb*', async route => { await gate; await route.abort(); });
  await page.goto('./#skills');
  const skills = page.locator('#skills');
  const rail = skills.locator('[data-skill-rail]');
  await expect(skills.getByRole('button',{name:'Core skills',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(rail.locator('[data-skill-id]')).toHaveCount(16);
  const react = rail.getByRole('button',{name:'React',exact:true});
  await react.click();
  await expect(react).toHaveAttribute('aria-pressed','true');
  await expect(rail.locator('[data-skill-note]')).toHaveText('Hooked on state, allergic to mutation.');
  release();
  await expect(skills.getByRole('button',{name:'Retry 3D'})).toBeVisible({timeout:25000});
  await expect(skills.locator('[data-xray-poster]')).toHaveAttribute('data-loaded', '');
  await expect(skills.locator('[data-xray-poster]')).toHaveCSS('opacity', '0.18');
  await expect(react).toHaveAttribute('aria-pressed','true');
  await expect(skills.getByRole('button',{name:'Core skills',exact:true})).toHaveAttribute('aria-pressed','true');
  await react.click();
  await expect(react).toHaveAttribute('aria-pressed','false');
  expect(externalRequests).toBe(0);
  await skills.getByRole('button',{name:'All skills',exact:true}).click();
  await expect(skills.locator('[data-kit-rail] [data-skill-id]')).toHaveCount(35);
});

test('hydrated Skills assets respect the export base and notes need no project links', { tag: ['@preview', '@chromium', '@gate'] }, async ({ page, request, baseURL }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/skills/headless-13.glb*', route => route.abort());
  await page.goto('./#skills');
  const section = page.locator('#skills');
  await section.getByRole('button', { name: 'All skills', exact: true }).click();
  const rail = section.locator('[data-kit-rail]');
  const iconUrl = new URL('icons/react-flow.svg', baseURL);
  await expect(rail.getByRole('button', { name: 'React Flow', exact: true }).locator('image')).toHaveAttribute('href', iconUrl.pathname);
  expect((await request.get(iconUrl.href)).ok()).toBe(true);
  await rail.getByRole('button', { name: 'Next.js', exact: true }).click();
  await expect(rail.locator('[data-skill-note]')).toHaveText('Server or client? This route has range.');
  await expect(rail.locator('[data-skill-detail] a')).toHaveCount(0);
});

test('All skills has 35 named entries and 35 supplementary caps, with persistent filtering and shared inspection', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.setViewportSize({ width:1440,height:900 });
  await page.route('**/skills/headless-13.glb*', route => route.abort());
  await page.goto('./#skills');
  const section = page.locator('#skills');
  await section.getByRole('button',{name:'All skills',exact:true}).click();
  const rail = section.locator('[data-kit-rail]');
  const surface = section.locator('[data-kit-surface]');
  const caps = surface.locator('[data-cap-id]');
  await expect(caps).toHaveCount(35);
  await expect(rail.locator('[data-skill-id]')).toHaveCount(35);
  await expect(surface.locator('[data-cap-id][tabindex="-1"]')).toHaveCount(35);
  const capBounds = await caps.evaluateAll(elements => elements.map(element => element.getBoundingClientRect().toJSON()));
  for (let i=0;i<capBounds.length;i++) {
    for (let j=i+1;j<capBounds.length;j++) {
      const a=capBounds[i], b=capBounds[j];
      expect(Math.min(a.right,b.right)-Math.max(a.left,b.left)<=1 ||
        Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)<=1, 'unmoved caps must not overlap').toBe(true);
    }
  }
  const genAI = rail.getByRole('button',{name:'Gen AI',exact:true});
  await genAI.hover();
  await expect(surface.locator('[data-highlighted=true]')).toHaveCount(7);
  await expect(rail.locator('[data-skill-id]')).toHaveCount(35);
  await genAI.click();
  await page.mouse.move(10,10);
  await expect(genAI).toHaveAttribute('aria-pressed','true');
  await expect(rail.locator('[data-skill-id]')).toHaveCount(7);
  await expect(surface.locator('[data-highlighted=true]')).toHaveCount(7);
  await expect(surface.locator('[data-dimmed=true]')).toHaveCount(28);
  // Previewing All clears the cap highlights without changing the selected filter.
  await rail.getByRole('button',{name:'All',exact:true}).hover();
  await expect(surface.locator('[data-highlighted=true]')).toHaveCount(0);
  await expect(surface.locator('[data-dimmed=true]')).toHaveCount(0);
  await expect(genAI).toHaveAttribute('aria-pressed','true');
  await expect(rail.locator('[data-skill-id]')).toHaveCount(7);
  await page.mouse.move(10,10);
  await expect(surface.locator('[data-highlighted=true]')).toHaveCount(7);
  await rail.getByRole('button',{name:'Backend & Data',exact:true}).click();
  await expect(rail.locator('[data-skill-id]')).toHaveCount(12);
  const rest = rail.getByRole('button',{name:'REST APIs',exact:true});
  await expect(rest.locator('kbd')).toHaveText('8');
  await rest.click();
  await expect(rest).toHaveAttribute('aria-pressed','true');
  await expect(rail.locator('[data-skill-note]')).toHaveText('GET the idea. POST something new.');
  await expect(surface.locator('[data-cap-id=rest-apis]')).toHaveAttribute('aria-pressed','true');

  // Selecting a currently unmatched cap reveals its real group without editing typed text.
  await surface.locator('[data-cap-id=react]').click();
  await expect(rail.getByRole('button',{name:'Frontend',exact:true})).toHaveAttribute('aria-pressed','true');
  const react = rail.getByRole('button',{name:'React',exact:true});
  await expect(react).toHaveAttribute('aria-pressed','true');
  await expect(rail.locator('[data-skill-note]')).toHaveText('Hooked on state, allergic to mutation.');
  await react.click();
  await expect(react).toHaveAttribute('aria-pressed','false');

  await rail.getByRole('button',{name:'All',exact:true}).click();
  await rail.getByRole('button',{name:'All',exact:true}).focus();
  await page.keyboard.down('8'); await page.keyboard.down('9');
  await expect(surface.locator('[data-cap-id=rest-apis]')).toHaveAttribute('data-pressed','true');
  await expect(surface.locator('[data-cap-id=websockets]')).toHaveAttribute('data-pressed','true');
  await expect(rail.locator('[data-skill-id=rest-apis]')).toHaveAttribute('data-pressed','true');
  await expect(rail.locator('[data-skill-id=websockets]')).toHaveAttribute('data-pressed','true');
  await page.keyboard.up('8'); await page.keyboard.up('9');
  // A visible kit mirrors keyboard presses even when the directory has focus.
  await rail.getByRole('button',{name:'React',exact:true}).focus();
  await page.keyboard.down('w');
  await expect(surface.locator('[data-cap-id=tailwind-css]')).toHaveAttribute('data-pressed','true');
  await expect(rail.getByRole('button',{name:'React',exact:true})).toBeFocused();
  await page.keyboard.up('w');
  await expect(surface.locator('[data-pressed=true]')).toHaveCount(0);
  // Editable targets and shortcut modifiers never activate a cap.
  await page.evaluate(() => {
    const input = document.createElement('input');
    input.id = 'keyboard-preview-test';
    input.style.position = 'fixed';
    input.style.top = '80px';
    document.body.append(input);
    input.focus();
  });
  await page.keyboard.down('w');
  await expect(surface.locator('[data-pressed=true]')).toHaveCount(0);
  await expect(page.locator('#keyboard-preview-test')).toHaveValue('w');
  await page.keyboard.up('w');
  await page.locator('#keyboard-preview-test').evaluate(el => el.remove());
  await rail.getByRole('button',{name:'All',exact:true}).focus();
  await page.keyboard.down('Control');
  await page.keyboard.down('7');
  await expect(surface.locator('[data-pressed=true]')).toHaveCount(0);
  await page.keyboard.up('7');
  await page.keyboard.up('Control');
  // Scrolling the artwork away releases held keys and disables new previews.
  await page.keyboard.down('w');
  await expect(surface.locator('[data-cap-id=tailwind-css]')).toHaveAttribute('data-pressed','true');
  await page.evaluate(() => window.scrollTo({top:0,behavior:'instant'}));
  await expect(surface.locator('[data-pressed=true]')).toHaveCount(0);
  await page.keyboard.up('w');
  await page.keyboard.down('7');
  await expect(surface.locator('[data-pressed=true]')).toHaveCount(0);
  await page.keyboard.up('7');
  await surface.scrollIntoViewIfNeeded();
  await surface.focus();
  await page.keyboard.down('w');
  await page.keyboard.down('7');
  await expect(surface.locator('[data-cap-id=tailwind-css]')).toHaveAttribute('data-pressed','true');
  await expect(surface.locator('[data-cap-id=mcp]')).toHaveAttribute('data-pressed','true');
  await expect(rail.locator('[data-skill-id=tailwind-css]')).toHaveAttribute('data-pressed','true');
  await page.keyboard.up('w'); await page.keyboard.up('7');
  await expect(surface.locator('[data-pressed=true]')).toHaveCount(0);
  await expect(rail.locator('[data-skill-id][aria-pressed=true]')).toHaveCount(0);

  // Changing modifiers before release must not leave a physical key held.
  await surface.focus();
  await page.keyboard.down('Shift');
  await page.keyboard.down('Digit7');
  await expect(surface.locator('[data-cap-id=mcp]')).toHaveAttribute('data-pressed','true');
  await page.keyboard.up('Shift');
  await page.keyboard.up('Digit7');
  await expect(surface.locator('[data-pressed=true]')).toHaveCount(0);
  await page.keyboard.down('w');
  await page.keyboard.press('Escape');
  await expect(surface.locator('[data-pressed=true]')).toHaveCount(0);
  await page.keyboard.up('w');

  // Deliberate drag is not a click, and reset restores the deterministic placement.
  const cap = surface.locator('[data-cap-id=github-actions]');
  await cap.scrollIntoViewIfNeeded();
  const initial = (await cap.boundingBox())!;
  const bounds = (await surface.boundingBox())!;
  await page.mouse.move(initial.x+initial.width/2,initial.y+initial.height/2);
  await page.mouse.down();
  await page.mouse.move(bounds.x+bounds.width-35,bounds.y+35,{steps:12});
  await page.mouse.up();
  const moved = (await cap.boundingBox())!;
  expect(Math.hypot(moved.x-initial.x,moved.y-initial.y)).toBeGreaterThan(25);
  await expect(rail.locator('[data-skill-id][aria-pressed=true]')).toHaveCount(0);
  await section.getByRole('button',{name:'Reset layout',exact:true}).click();
  await section.getByRole('button',{name:'Tidy',exact:true}).click();
  await expect(surface).toHaveAttribute('data-tidy','true');
  // Tidy caps cannot drag. A gesture leaving a cap must not inspect it or leave it pressed.
  const tidyCap=surface.locator('[data-cap-id=react]');
  const tidyBounds=(await tidyCap.boundingBox())!;
  await page.mouse.move(tidyBounds.x+tidyBounds.width/2,tidyBounds.y+tidyBounds.height/2);
  await page.mouse.down();
  await page.mouse.move(tidyBounds.x-25,tidyBounds.y+tidyBounds.height/2,{steps:5});
  await page.mouse.up();
  await expect(surface.locator('[data-pressed=true]')).toHaveCount(0);
  await expect(rail.locator('[data-skill-id][aria-pressed=true]')).toHaveCount(0);
  await expect(section.getByRole('button',{name:'Reset layout',exact:true})).toHaveCount(0);
  await rail.getByRole('button',{name:'Tooling',exact:true}).click();
  await section.getByRole('button',{name:'Core skills',exact:true}).click();
  await section.getByRole('button',{name:'All skills',exact:true}).click();
  await expect(surface).toHaveAttribute('data-tidy','true');
  await expect(rail.getByRole('button',{name:'Tooling',exact:true})).toHaveAttribute('aria-pressed','true');
});

test('Keycap Kit X-ray persists through Tab-focused dragging and releases on focus transfer', async ({ page, browserName }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.route('**/skills/headless-13.glb*', route => route.abort());
  await page.goto('./#skills');
  const skills = page.locator('#skills');
  await skills.getByRole('button', { name: 'All skills', exact: true }).click();
  const surface = skills.locator('[data-kit-surface]');
  const cap = surface.locator('[data-cap-id=github-actions]');
  const group = cap.locator('[data-cap-xray-group]');
  const focusLayer = page.locator('body > [data-cursor-layer="focus"]');
  const tidy = skills.getByRole('button', { name: 'Tidy', exact: true });
  await expect(surface.locator('svg[data-cap-xray]')).toHaveCount(35);
  await surface.scrollIntoViewIfNeeded();

  async function hoverCap() {
    const box = (await cap.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.move(box.x + box.width / 2 + 3, box.y + box.height / 2 + 2);
  }

  // The SVG painter is independent of the MacBook GLB and preserves the
  // existing mouse clip and focus/mouse XOR path contracts.
  await hoverCap();
  await expect(surface).toHaveAttribute('data-kit-xray-active', 'true');
  await expect(surface).toHaveAttribute('data-kit-xray-mode', 'mouse');
  await expect(group).toHaveAttribute('clip-path', /url\(#/);

  await page.mouse.move(8, 8);
  await tabFrom(page, tidy, surface, browserName, true);
  await expect(surface).toHaveAttribute('data-kit-xray-mode', 'focus');
  await surface.scrollIntoViewIfNeeded();
  await hoverCap();
  await expect(surface).toHaveAttribute('data-kit-xray-mode', 'xor');
  await expect(group).toHaveAttribute('mask', /url\(#/);
  const xor = cap.locator('[data-cap-xray-xor]');
  await expect(xor).toHaveAttribute('d', /^M/);
  await expect(xor).toHaveAttribute('transform', /^matrix\(/);

  const expectFullXray = async () => {
    await expect(surface).toBeFocused();
    await expect(surface).toHaveAttribute('data-focus-goo-keyboard', '');
    await expect(focusLayer).toBeVisible();
    await expect(surface).toHaveAttribute('data-kit-xray-mode', 'focus');
    // Verify the actual SVG paint, not only the surface's mode marker.
    await expect.poll(() => surface.evaluate(el =>
      [...el.querySelectorAll<SVGSVGElement>('svg[data-cap-xray]')].filter(svg =>
        Number(svg.style.opacity) > 0.98 &&
        !!svg.querySelector('[data-cap-xray-group]:not([clip-path]):not([mask])'),
      ).length,
    )).toBe(35);
  };

  // A genuine drag must move the cap without dropping keyboard ownership or
  // its unmasked full X-ray paint while the pointer is captured.
  const box = (await cap.boundingBox())!;
  const bounds = (await surface.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const dx = x < bounds.x + bounds.width / 2 ? 55 : -55;
  const dy = y < bounds.y + bounds.height / 2 ? 32 : -32;
  await page.mouse.move(x, y);
  await page.mouse.down();
  try {
    await expect(surface).toBeFocused();
    await expect(surface).toHaveAttribute('data-focus-goo-keyboard', '');
    await page.mouse.move(x + dx, y + dy, { steps: 6 });
    await expect(surface.locator('[data-dragging=true]')).toHaveCount(1);
    await expectFullXray();
    expect(await cap.evaluate(el => {
      const r = el.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    }).then(p => Math.hypot(p.x - x, p.y - y))).toBeGreaterThan(25);
  } finally {
    await page.mouse.up();
  }
  await expect(surface.locator('[data-dragging=true]')).toHaveCount(0);
  await expect(cap).toHaveAttribute('aria-pressed', 'false');
  await expect(skills.getByRole('button', { name: 'Reset layout', exact: true })).toBeVisible();
  await page.mouse.move(8, 8);
  await expectFullXray();

  // Focus can really leave. Reentering with a pointer cannot manufacture the
  // full wrapper, even after using the physical keyboard to preview a cap.
  await page.keyboard.press(tabKey(browserName));
  await expect(tidy).toBeFocused();
  await expect(surface).not.toHaveAttribute('data-focus-goo-keyboard', '');
  await expect(surface).not.toHaveAttribute('data-kit-xray-active', 'true');
  // Real pointer entry pauses the scattered cap's continuous drift before
  // Playwright checks click stability. Do not force-click an animated target.
  await hoverCap();
  await expect.poll(() => cap.evaluate(el => ({
    hovered: el.matches(':hover'),
    drift: getComputedStyle(el.parentElement!).animationPlayState,
  }))).toEqual({ hovered: true, drift: 'paused' });
  await cap.click();
  await expect(surface).toBeFocused();
  await page.keyboard.press('w');
  await expect(surface).not.toHaveAttribute('data-focus-goo-keyboard', '');
  await expect(focusLayer).toBeHidden();
  await hoverCap();
  await expect(surface).toHaveAttribute('data-kit-xray-mode', 'mouse');
  await expect(group).toHaveAttribute('clip-path', /url\(#/);
});

test('skill notes reveal correctly and clearing selection restores the hint', async ({ page, browserName }) => {
  test.setTimeout(60_000); // All 35 real button interactions in one pass, including a fresh load.
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:320,height:568});
  await page.route('**/skills/headless-13.glb*',route=>route.abort());
  await page.goto('./#skills');
  const section=page.locator('#skills');
  await section.getByRole('button',{name:'All skills',exact:true}).click();
  const rail=section.locator('[data-kit-rail]');
  const footer=rail.locator('[data-skill-detail]');
  await expect(footer).toHaveAttribute('data-note-state','idle');
  await expect(footer.locator('strong')).toHaveText('Ideas compile here.');
  await expect(footer.locator('[data-skill-hint]')).toHaveText('Select any skill to explore.');
  // Chromium exhausts all content. Other engines exercise the same DOM/ARIA contract
  // with the longest name+note per group at the narrowest supported width.
  const samples = browserName === 'chromium' ? skillEntries : [...new Set(skillEntries.map(item => item.bucket))].map(bucket =>
    skillEntries.filter(item => item.bucket === bucket).reduce((longest, item) =>
      item.name.length + item.note.length > longest.name.length + longest.note.length ? item : longest));
  for (const {id,name,note,noteEmphasis} of samples) {
    await rail.getByRole('button',{name,exact:true}).click();
    await expect.poll(() => rail.evaluate(el => {
      const detail = el.querySelector<HTMLElement>('[data-skill-detail]');
      return {
        selected: Array.from(el.querySelectorAll('[data-skill-id][aria-pressed="true"]'), row => row.getAttribute('data-skill-id')),
        state: detail?.getAttribute('data-note-state'),
        name: detail?.querySelector('strong')?.textContent,
        note: detail?.querySelector('[data-skill-note]')?.textContent,
        emphasis: detail?.querySelector('[data-note-emphasis]')?.textContent,
        announcement: el.querySelector('[aria-live="polite"]')?.textContent,
        links: detail?.querySelectorAll('a').length,
        emoji: /\p{Extended_Pictographic}/u.test(detail?.textContent ?? ''),
        fits: Boolean(detail && detail.scrollHeight <= detail.clientHeight + 1 && detail.scrollWidth <= detail.clientWidth + 1),
      };
    }), {message: name + ' must show its own note without clipping'}).toEqual({
      selected: [id], state: 'selected', name, note, emphasis: noteEmphasis,
      announcement: name + '. ' + note, links: 0, emoji: false, fits: true,
    });
  }
  expect(await footer.locator('[data-note-panel]').evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
  // macOS WebKit does not move keyboard focus to a button on click.
  await rail.locator('[data-skill-id][aria-pressed="true"]').focus();
  await page.keyboard.press('Escape');
  await expect(footer.locator('[data-skill-note]')).toHaveCount(0);
  await expect(footer).toHaveAttribute('data-note-state','idle');
  await expect(footer.locator('strong')).toHaveText('Ideas compile here.');
  await expect(footer.locator('[data-skill-hint]')).toHaveText('Select any skill to explore.');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await rail.getByRole('button',{name:'React',exact:true}).click();
  await expect(footer.locator('[data-skill-note]')).toHaveText('Hooked on state, allergic to mutation.');
  const hierarchy = await footer.evaluate(el => {
    const headline = getComputedStyle(el.querySelector('strong')!);
    const phrase = getComputedStyle(el.querySelector('[data-skill-note]')!);
    const emphasis = getComputedStyle(el.querySelector('[data-note-emphasis]')!);
    return { headlineLarger: parseFloat(headline.fontSize) > parseFloat(phrase.fontSize),
      headlineHeavier: Number(headline.fontWeight) > Number(phrase.fontWeight),
      emphasisHeavier: Number(emphasis.fontWeight) > Number(phrase.fontWeight),
      naturalCase: headline.textTransform === 'none' };
  });
  expect(hierarchy).toEqual({headlineLarger:true,headlineHeavier:true,emphasisHeavier:true,naturalCase:true});
  expect(await footer.locator('[data-note-panel]').evaluate(el=>getComputedStyle(el).animationName)).not.toBe('none');
  await rail.getByRole('button',{name:'Tailwind CSS',exact:true}).click();
  await expect(footer.locator('[data-note-emphasis]')).toHaveText('stack them');
  expect(await footer.locator('[data-note-panel]').evaluate(el=>getComputedStyle(el).animationName)).not.toBe('none');
});

test('Tech Stack height, category tabs and skill notes stay stable across category changes', async ({page}) => {
  await page.route('**/skills/headless-13.glb*', route=>route.abort());
  await page.emulateMedia({reducedMotion:'reduce'});
  for (const theme of ['dark','light']) {
    await page.goto(`./?theme=${theme}#skills`);
    const section=page.locator('#skills');
    for (const [width,height] of [[320,568],[1440,900]]) {
      await page.setViewportSize({width,height});
      await section.getByRole('button',{name:'Core skills',exact:true}).click();
      const coreHeight=(await section.locator('[data-skill-rail]').boundingBox())!.height;
      await section.getByRole('button',{name:'All skills',exact:true}).click();
      const rail=section.locator('[data-kit-rail]');
      const categories=rail.getByRole('group',{name:'Filter technical skills'}).getByRole('button');
      const initial=(await rail.boundingBox())!;
      const dimensions=await categories.evaluateAll(els=>els.map(el=>[el.clientWidth,el.clientHeight]));
      expect(initial.height).toBeCloseTo(coreHeight,0);
      for (const name of ['Frontend','Backend & Data','Gen AI','Tooling','All']) {
        await rail.getByRole('button',{name,exact:true}).click();
        expect((await rail.boundingBox())!.height).toBeCloseTo(initial.height,0);
        expect(await categories.evaluateAll(els=>els.map(el=>[el.clientWidth,el.clientHeight]))).toEqual(dimensions);
      }
      await expect(rail.getByText('Working knowledge',{exact:true})).toHaveCount(0);
      const list=rail.locator('[data-stack-list]');
      expect(await list.evaluate(el=>el.scrollHeight>el.clientHeight)).toBe(true);
      const iconSurfaces=await rail.locator('[data-skill-id]').evaluateAll(rows=>rows.map(row=>{
        const icon=row.querySelector('svg');
        return Boolean(icon && icon.parentElement &&
          getComputedStyle(icon.parentElement).backgroundColor==='rgba(0, 0, 0, 0)' &&
          getComputedStyle(icon).backgroundColor==='rgba(0, 0, 0, 0)');
      }));
      expect(iconSurfaces).toHaveLength(35);
      expect(iconSurfaces.every(Boolean)).toBe(true);
      const rows = rail.locator('[data-skill-id]');
      const rowSizes = () => rows.evaluateAll(items => items.map(el => [el.clientWidth, el.clientHeight]));
      const beforeSelection = await rowSizes();
      await rail.getByRole('button',{name:'Python',exact:true}).click();
      expect(await rowSizes()).toEqual(beforeSelection);
      await expect(rail.locator('[data-skill-note]')).toHaveText('Indentation is a contract, not a suggestion.');
      const footer=rail.locator('[data-skill-detail]');
      for (const name of ['Prompt Engineering', 'React Testing Library']) {
        await rail.getByRole('button',{name,exact:true}).click();
        await expect(footer.locator('strong')).toHaveText(name);
        expect(await footer.evaluate(el => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
      }
      expect((await rail.boundingBox())!.height).toBeCloseTo(initial.height,0);
      if (width===320) {
        // Center the cap in the viewport, then verify the pinned footer is actually offscreen.
        const pythonCap = section.locator('[data-cap-id=python]');
        await pythonCap.evaluate(el => el.scrollIntoView({block:'center', inline:'nearest', behavior:'instant'}));
        // Rotated keycaps report ~0.999995 intersectionRatio in Chromium due to float32 rounding.
        await expect(pythonCap).toBeInViewport({ratio:0.99});
        await expect.poll(() => footer.evaluate(el =>
          el.getBoundingClientRect().bottom <= (document.getElementById('site-header')?.getBoundingClientRect().bottom ?? 0)
        )).toBe(true);
        await pythonCap.click();
        const details=section.locator('[data-keycap-kit] [data-skill-detail]');
        await expect(details).toHaveCount(2);
        await expect(details.last().locator('[data-skill-note]')).toHaveText('Indentation is a contract, not a suggestion.');
      }
    }
  }
});

for (const theme of ['dark','light']) {
  test(`responsive matrix: both Skills views in ${theme} mode`, async ({ page }) => {
    await page.emulateMedia({colorScheme:theme as 'dark'|'light',reducedMotion:'reduce'});
    await page.route('**/skills/headless-13.glb*',route=>route.abort());
    await page.goto(`./?theme=${theme}#skills`);
    const section=page.locator('#skills');
    for (const [width,height] of sizes) {
      await page.setViewportSize({width,height});
      await section.getByRole('button',{name:'Core skills',exact:true}).click();
      await page.evaluate(() => document.querySelector('#skills')?.scrollIntoView({behavior:'instant',block:'start'}));
      const core=section.locator('[data-skill-rail]');
      await expect(core.locator('[data-skill-id]')).toHaveCount(16);
      await expectDirectoryAlignment(core,16);
      const card=(await core.boundingBox())!;
      const artwork=(await section.locator('[data-skill-art]').boundingBox())!;
      if (width<1024) expect(card.y+card.height).toBeLessThanOrEqual(artwork.y+1);
      else expect(artwork.x+artwork.width).toBeLessThanOrEqual(card.x+1);
      if (width<400) {
        const visible = await core.locator('[data-skill-id]').evaluateAll(elements=>elements.filter(el=>{
          const r=el.getBoundingClientRect(); return r.top>=0 && r.bottom<=innerHeight;
        }).map(el=>el.getAttribute('data-skill-id')));
        for(const name of ['react','typescript','node-js','mongodb']) expect(visible).toContain(name);
      }
      await section.getByRole('button',{name:'All skills',exact:true}).click();
      const rail=section.locator('[data-kit-rail]');
      const surface=section.locator('[data-kit-surface]');
      await expect(rail.locator('[data-skill-id]')).toHaveCount(35);
      await expectDirectoryAlignment(rail,35);
      await expect(surface).toHaveAttribute('data-tidy','false');
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
    }
  });
}

test.describe('without JavaScript',()=>{
  test.use({javaScriptEnabled:false});
  test('Core names and complete static disclosure remain readable', { tag: '@gate' }, async ({page})=>{
    await page.goto('./#skills');
    const section=page.locator('#skills');
    await expect(section.locator('[data-skill-rail] [data-skill-id]')).toHaveCount(16);
    await section.locator('summary').click();
    await expect(section.locator('noscript details li')).toHaveCount(35);
    await expect(section.locator('noscript details')).toHaveAttribute('open','');
  });
});

test('keyboard focus and contrast pass axe in Skills in both themes and views', { tag: ['@chromium', '@gate'] }, async ({ page }) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.route('**/skills/headless-13.glb*',route=>route.abort());
  for (const theme of ['dark','light']) {
    await page.goto(`./?theme=${theme}#skills`);
    const section=page.locator('#skills');
    for (const view of ['Core skills','All skills']) {
      await section.getByRole('button',{name:view,exact:true}).click();
      const rail=section.locator(view==='Core skills'?'[data-skill-rail]':'[data-kit-rail]');
      await rail.getByRole('button',{name:'React',exact:true}).click();
      await expectNoAxeViolations(page, `${theme} ${view}`, '#skills', ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']);
    }
  }
});

// A touch-capable device may still use a physical keyboard. Pointer hover must
// stay optional without disabling keyboard focus paint while Focus Gooey is ready.
test.describe('touch viewport with a keyboard', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test('Skills keeps keyboard hover cues without pointer hover', { tag: '@chromium' }, async ({ page, browserName }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'dark' });
    await page.route('**/skills/headless-13.glb*', route => route.abort());
    await page.goto('./?theme=dark#skills');
    expect(await page.evaluate(() => matchMedia('(hover: none)').matches)).toBe(true);
    expect(await cursorCapabilities(page)).toEqual({ focus: true, pointer: false });
    await expect(page.locator('html')).toHaveAttribute('data-focus-goo-ready', 'true');

    const section = page.locator('#skills');
    const core = section.getByRole('button', { name: 'Core skills', exact: true });
    const all = section.getByRole('button', { name: 'All skills', exact: true });
    await expect(all).toBeEnabled();
    const expectKeyboardPaint = async (from: Locator, to: Locator) => {
      const resting = await to.evaluate(el => getComputedStyle(el).backgroundColor);
      await tabFrom(page, from, to, browserName);
      await expect(to).toHaveCSS('outline-style', 'none');
      expect(await to.evaluate(el => el.matches(':hover'))).toBe(false);
      await expect(to).not.toHaveCSS('background-color', resting);
    };
    await expectKeyboardPaint(core, all);
    await page.keyboard.press('Space');
    const filters = section.getByRole('group', { name: 'Filter technical skills' });
    await expect(filters).toBeVisible();
    const filterButtons = filters.getByRole('button');
    await expectKeyboardPaint(filterButtons.first(), filterButtons.nth(1));
  });
});

test('Skills uses local focus cues instead of nested or full-surface outlines', { tag: '@gate' }, async ({page, browserName})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:1440,height:900});
  await page.route('**/skills/headless-13.glb*',route=>route.abort());
  for (const theme of ['dark','light'] as const) {
    await page.emulateMedia({colorScheme:theme});
    // The previous theme ends with the pointer over the directory.
    // Clear hover before sampling the next theme's resting card border.
    await page.mouse.move(10,10);
    await page.goto(`./?theme=${theme}#skills`);
    const section=page.locator('#skills');
    const core=section.locator('[data-skill-rail]');
    await expect(core).toHaveCSS('border-top-width','1px');
    await expect.poll(()=>core.evaluate(el=>el.matches(':hover') ||
      el.getAnimations().some(animation=>animation.playState==='running'))).toBe(false);
    const coreRestBorder=await core.evaluate(el=>getComputedStyle(el).borderTopColor);
    const react=core.getByRole('button',{name:'React',exact:true});
    await react.click();
    await expect(react).toHaveAttribute('aria-pressed','true');
    await expect(react).toHaveCSS('border-left-width','0px');
    expect(await react.evaluate(el=>getComputedStyle(el,'::before').content)).toBe('none');
    // Keyboard focus uses a compact solid dot and fill, without a perimeter or underline.
    await page.mouse.move(10, 10);
    const next=core.getByRole('button',{name:'Next.js',exact:true});
    // Reduced motion disables the custom focus marker; verify native Tab directly.
    await react.focus();
    await expect(react).toBeFocused();
    await page.keyboard.press(tabKey(browserName));
    await expect(next).toBeFocused();
    await page.keyboard.press('Space');
    await expect(next).toBeFocused();
    await expect(next).toHaveAttribute('aria-pressed','true');
    await expect.poll(()=>next.evaluate(el=>el.matches(':focus-visible'))).toBe(true);
    await expect.poll(()=>core.evaluate(el=>el.matches(':hover'))).toBe(false);
    await expect(core).toHaveCSS('border-top-color',coreRestBorder);
    await expect(next).toHaveCSS('box-shadow','none');
    await expect.poll(()=>next.evaluate(el=>getComputedStyle(el,'::after').content)).toBe('""');

    await section.getByRole('button',{name:'All skills',exact:true}).click();
    const rail=section.locator('[data-kit-rail]');
    const surface=section.locator('[data-kit-surface]');
    for (const label of ['TypeScript', 'Node.js', 'RAG', 'Vitest']) {
      const item = rail.getByRole('button', { name: label, exact: true });
      const restBg = await item.evaluate(el => getComputedStyle(el).backgroundColor);
      await item.hover();
      await expect.poll(() => item.evaluate(el => getComputedStyle(el).backgroundColor), { message: `${label} hover in ${theme}` }).not.toBe(restBg);
      await page.mouse.move(10, 10);
    }

    await expect(rail).toHaveCSS('border-top-width','1px');
    await rail.getByRole('button',{name:'Gen AI',exact:true}).click();
    const rag=surface.locator('[data-cap-id=rag]');
    await rag.click();
    await expect(rag).toHaveAttribute('aria-pressed','true');
    await expect(rag).toHaveCSS('outline-style','none');
    const face=rag.locator('[data-cap-face]');
    const shell=rag.locator('[data-cap-shell]');
    const light=rag.locator('[data-cap-underlight]');
    expect(await face.evaluate(el=>getComputedStyle(el,'::after').content)).toBe('none');
    await expect(face).toHaveCSS('border-top-width','0px');
    await expect(light).toHaveCSS('z-index','0');
    await expect(shell).toHaveCSS('z-index','1');
    const lightPlacement=await rag.evaluate(el=>{
      const diffuser=el.querySelector<HTMLElement>('[data-cap-underlight]')!;
      const skirt=el.querySelector<HTMLElement>('[data-cap-shell]')!;
      return {
        topInset:diffuser.offsetTop-skirt.offsetTop,
        bottomExtension:diffuser.offsetTop+diffuser.offsetHeight-skirt.offsetTop-skirt.offsetHeight,
      };
    });
    expect(lightPlacement.topInset).toBeGreaterThan(0);
    expect(lightPlacement.bottomExtension).toBeGreaterThan(2);
    await page.mouse.move(10,10);
    await expect(light).toHaveCSS('opacity','0.84');
    await expect(rag).toHaveCSS('outline-style','none');
    await expect(section.getByRole('button',{name:'Reset layout',exact:true})).toHaveCount(0);
    await rail.getByRole('button',{name:'RAG',exact:true}).click();
    await page.mouse.move(10,10);
    await expect(rag).toHaveAttribute('aria-pressed','false');
    await expect(light).toHaveCSS('opacity','0');

    await surface.press('3');
    await expect(surface).toBeFocused();
    await expect(surface).toHaveCSS('outline-style','none');
    await expect(section.locator('[data-keycap-kit] [data-surface-focus]')).toHaveCount(0);
    await rail.getByRole('button',{name:'Gen AI',exact:true}).click();
    await expect(section.locator('[data-keycap-kit] [data-surface-focus]')).toHaveCount(0);
  }
});

test('MacBook prewarms near Skills without offscreen GPU boot and suspends offscreen draws', { tag: '@webgl' }, async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  type Probe = { bootMargin: string; contexts: number; draws: number };
  await page.addInitScript(() => {
    const probe: Probe = { bootMargin: '', contexts: 0, draws: 0 };
    Object.defineProperty(window, '__macbookGpuProbe', { value: probe });
    const isMacBook = (el: unknown) => el instanceof HTMLCanvasElement && !!el.closest('[data-skill-stage]');
    const observe = IntersectionObserver.prototype.observe;
    IntersectionObserver.prototype.observe = function (target) {
      if (isMacBook(target) && this.rootMargin === '300px 0px 300px 0px') probe.bootMargin = this.rootMargin;
      observe.call(this, target);
    };
    const getContext = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value: function (this: HTMLCanvasElement, ...args: unknown[]) {
        if (isMacBook(this) && args[0] === 'webgl2') probe.contexts++;
        return Reflect.apply(getContext, this, args);
      },
    });
    // Count real draw submissions without making a synchronous GPU readback.
    const gl = WebGL2RenderingContext.prototype;
    for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced'] as const) {
      const draw = gl[name];
      Object.defineProperty(gl, name, {
        value: function (this: WebGL2RenderingContext, ...args: unknown[]) {
          if (isMacBook(this.canvas)) probe.draws++;
          return Reflect.apply(draw, this, args);
        },
      });
    }
  });
  const readProbe = () => page.evaluate(() => (window as unknown as { __macbookGpuProbe: Probe }).__macbookGpuProbe);
  const matchesModel = (url: string) => /\/skills\/headless-13\.glb\?v=/.test(url);
  let modelRequests = 0;
  page.on('request', req => { if (matchesModel(req.url())) modelRequests++; });
  await page.goto('./');
  const canvas = page.locator('#skills canvas');
  await expect(canvas).toHaveCount(1);
  // Verify the production mount policy as well as the actual GPU activity.
  await expect.poll(async () => (await readProbe()).bootMargin).toBe('300px 0px 300px 0px');
  expect(await canvas.evaluate(el => el.getBoundingClientRect().top - innerHeight)).toBeGreaterThan(1000);
  expect(modelRequests).toBe(0);
  const [response] = await Promise.all([
    page.waitForResponse(res => matchesModel(res.url())),
    canvas.evaluate(el => window.scrollBy({ top: el.getBoundingClientRect().top - innerHeight - 650, behavior: 'instant' })),
  ]);
  expect(response.ok()).toBe(true);
  await response.finished();
  expect(await readProbe()).toMatchObject({ contexts: 0, draws: 0 });
  await expect(page.locator('#skills [data-ready=true] canvas')).toHaveCount(0);

  await canvas.scrollIntoViewIfNeeded();
  await expect(page.locator('#skills [data-ready=true] canvas')).toBeVisible({ timeout: 25000 });
  await expect.poll(async () => (await readProbe()).draws).toBeGreaterThan(0);
  const contexts = (await readProbe()).contexts;
  expect(contexts).toBeGreaterThan(0);

  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await expect(canvas).not.toBeInViewport();
  // Observe the real viewport exit; two paint callbacks let the scene process
  // the same intersection and later the theme change, without a fixed sleep.
  await canvas.evaluate(el => new Promise<void>(resolve => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) return;
      observer.disconnect();
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });
    observer.observe(el);
  }));
  const before = (await readProbe()).draws;
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'light');
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  expect((await readProbe()).draws, 'offscreen theme changes must not wake the GPU').toBe(before);
  await canvas.scrollIntoViewIfNeeded();
  await expect.poll(async () => (await readProbe()).draws).toBeGreaterThan(before);
  expect((await readProbe()).contexts, 'returning to Skills must reuse the renderer').toBe(contexts);
});

for (const { device, colorScheme, reducedMotion } of [
  { device: 'mobile', colorScheme: 'dark', reducedMotion: 'reduce' },
  { device: 'mobile', colorScheme: 'light', reducedMotion: 'no-preference' },
  { device: 'desktop', colorScheme: 'dark', reducedMotion: 'no-preference' },
  { device: 'desktop', colorScheme: 'light', reducedMotion: 'reduce' },
] as const) {
  test(`${device} core artwork reserves its control row through renderer loading and readiness (${colorScheme})`, { tag: '@webgl' }, async ({ page }) => {
    const mobile = device === 'mobile';
    const reduced = reducedMotion === 'reduce';
    const themePrefix = mobile ? 'menu-theme' : 'theme';
    await page.setViewportSize(mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion, colorScheme: 'light' });
    let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    await page.route('**/skills/headless-13.glb*', async route => { await gate; await route.continue(); });
    await page.goto('./?theme=dark#skills');
    const section = page.locator('#skills');
    const controls = section.locator('[data-skill-art] [inert]');
    const poster = section.locator('[data-xray-poster]');
    await expect(controls).toHaveCount(1);
    const before = await section.evaluate(node => node.getBoundingClientRect().height);
    try {
      await section.locator('canvas').scrollIntoViewIfNeeded();
      await expect(poster).toHaveCSS('opacity', '1');
      if (reduced) await expect(poster).toHaveCSS('transition-property', 'none');
      await expect(poster).toHaveAttribute('src', /radiograph-dark\.webp$/);
      await expect(poster).toHaveCSS('filter', 'none');
      if (mobile) await page.getByRole('button', { name: 'Open menu' }).click();
      await page.locator(`label[for=${themePrefix}-light]`).click();
      await expect(poster).toHaveAttribute('src', /13-radiograph\.webp$/);
      await poster.evaluate(image => (image as HTMLImageElement).decode());
      await page.emulateMedia({ colorScheme, reducedMotion });
      await expect(poster).toHaveAttribute('src', /13-radiograph\.webp$/);
      await page.locator(`label[for=${themePrefix}-system]`).click();
      await expect(poster).toHaveAttribute('src', colorScheme === 'dark' ? /radiograph-dark\.webp$/ : /13-radiograph\.webp$/);
      await poster.evaluate(image => (image as HTMLImageElement).decode());
      await expect(poster).toHaveCSS('filter', 'none');
      if (mobile) await page.keyboard.press('Escape');
    } finally {
      release();
    }
    await expect(section.getByRole('button', { name: 'Try typing', exact: true })).toBeVisible({ timeout: 25000 });
    await expect(poster).toHaveCSS('animation-name', reduced ? 'none' : /revealKeyboard/);
    await expect(poster).toHaveCSS('opacity', '0');
    await expect(section.locator('canvas')).toHaveCSS('opacity', '1');
    const after = await section.evaluate(node => node.getBoundingClientRect().height);
    expect(Math.abs(after - before)).toBeLessThanOrEqual(1);
  });
}

test('MacBook initializes with background animation frames suspended and draws when visible again', { tag: '@webgl' }, async ({ page }) => {
  test.setTimeout(45000);
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 900 });
  // Reproduce the native Safari failure deterministically, independent of whether
  // the test runner's browser actually throttles background tabs.
  await page.addInitScript(() => {
    let hidden = true;
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => hidden ? 'hidden' : 'visible' });
    const request = window.requestAnimationFrame.bind(window);
    const cancel = window.cancelAnimationFrame.bind(window);
    const deferred = new Map<number, FrameRequestCallback>();
    const resumed = new Map<number, number>();
    let nextId = -1;
    window.requestAnimationFrame = (callback) => {
      if (!hidden) return request(callback);
      const id = nextId--;
      deferred.set(id, callback);
      return id;
    };
    window.cancelAnimationFrame = (id) => {
      if (id >= 0) return cancel(id);
      deferred.delete(id);
      const nativeId = resumed.get(id);
      if (nativeId !== undefined) cancel(nativeId);
      resumed.delete(id);
    };
    window.addEventListener('skills-test-visible', () => {
      hidden = false;
      for (const [id, callback] of deferred) {
        resumed.set(id, request(time => {
          resumed.delete(id);
          callback(time);
        }));
      }
      deferred.clear();
      document.dispatchEvent(new Event('visibilitychange'));
    }, { once: true });
  });
  await page.goto('./#skills');
  const skills = page.locator('#skills');
  const canvas = skills.locator('canvas');

  // No animation callbacks are permitted to run during this assertion. The
  // previous implementation could not become ready until two such callbacks.
  await expect.poll(() => page.evaluate(() => ({
    hidden: document.hidden,
    ready: document.querySelector('#skills canvas')?.parentElement?.getAttribute('data-ready'),
  })), { timeout: 25000 }).toEqual({ hidden: true, ready: 'true' });
  await expect(skills.getByRole('button', { name: 'Retry 3D' })).toHaveCount(0);

  await page.evaluate(() => window.dispatchEvent(new Event('skills-test-visible')));
  await canvas.scrollIntoViewIfNeeded();
  await expect(canvas).toHaveCSS('opacity', '1');
  // Verify actual pixels, not just a ready flag, once painting is available.
  await expect.poll(async () => {
    const { data, info } = await sharp(await canvas.screenshot()).resize(40, 30).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    let distinct = 0;
    for (let i = 0; i < data.length; i += info.channels) {
      if (Math.max(...Array.from(data.subarray(i, i + 3), (v, channel) => Math.abs(v - data[channel]))) > 20) distinct++;
    }
    return distinct;
  }).toBeGreaterThan(30);
  await canvas.press('ArrowRight');
  await expect(skills.getByRole('button', { name: 'Reset view', exact: true })).toBeVisible();
  await skills.getByRole('button', { name: 'All skills', exact: true }).click();
  await skills.getByRole('button', { name: 'Core skills', exact: true }).click();
  await expect(canvas).toBeVisible();
  await expect(skills.getByRole('button', { name: 'Retry 3D' })).toHaveCount(0);
});

test('GLB cache prunes only stale revisions and reuses available storage on return', { tag: '@webgl' }, async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 900 });
  const modelPattern = '**/skills/headless-13.glb*';
  const { promise: gate, resolve: release } = Promise.withResolvers<void>();
  await page.route(modelPattern, async route => { await gate; await route.continue(); });
  let modelUrl: string;
  let seeds: string[];
  const readSeeds = (urls: string[]) => page.evaluate(async entries => {
    const cache = await caches.open('skills-3d-v1');
    return Promise.all(entries.map(async url => Boolean(await cache.match(url))));
  }, urls);
  try {
    const [requested] = await Promise.all([
      page.waitForRequest(req => /\/skills\/headless-13\.glb\?v=/.test(req.url())),
      page.goto('./#skills'),
    ]);
    modelUrl = requested.url();
    // WebKit can discard a context's Cache Storage between documents. Seed the
    // live app's store while its model response is held, so selective deletion
    // is measured against entries the loader can actually see in every engine.
    seeds = [
      new URL('?v=stale', modelUrl).href,
      new URL('?probe=unversioned', modelUrl).href,
      new URL('/other-preview/skills/headless-13.glb?v=stale', modelUrl).href,
    ];
    await page.evaluate(async urls => {
      const cache = await caches.open('skills-3d-v1');
      for (const url of urls) await cache.put(url, new Response('test seed'));
    }, seeds);
    expect(await readSeeds(seeds), 'all seeds must exist before the model response').toEqual([true, true, true]);
  } finally {
    release();
  }
  const canvas = page.locator('#skills [data-ready=true] canvas');
  const modelPresent = () => page.evaluate(async url => {
    try {
      const cache = await caches.open('skills-3d-v1');
      return (await cache.match(url))?.ok ?? false;
    } catch {
      return false;
    }
  }, modelUrl);
  await expect(canvas).toBeVisible({ timeout: 25000 });
  await expect.poll(() => readSeeds(seeds), { message: 'only stale revisions of the same model may be pruned' }).toEqual([false, true, true]);
  await expect.poll(modelPresent, { message: 'the current model must persist when storage is available' }).toBe(true);
  await page.unroute(modelPattern);

  // On reload, a network request is justified only if the actual stored model is
  // missing/unavailable before its response. Do not equate browser eviction or
  // ephemeral storage with faulty application pruning, and never bypass an existing hit.
  const fallbackCacheChecks: boolean[] = [];
  await page.route(modelPattern, async route => {
    try { fallbackCacheChecks.push(await modelPresent()); }
    finally { await route.continue(); }
  });
  await page.reload();
  await expect(canvas).toBeVisible({ timeout: 25000 });
  expect(fallbackCacheChecks.length, 'at most one return-visit model fetch').toBeLessThanOrEqual(1);
  expect(fallbackCacheChecks, 'a return visit must not fetch a model already in Cache Storage').not.toContain(true);
  if (fallbackCacheChecks.length) {
    test.info().annotations.push({ type: 'cache-storage', description: 'Return visit used the network because the stored model was absent or unavailable.' });
  }
});

test('live MacBook preserves hardware, cache, direct inspection, typing, tilt and failure recovery', { tag: '@webgl' }, async ({page})=>{
  await page.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'});
  await page.setViewportSize({width:1440,height:900});
  let fetches=0;
  page.on('request',req=>{if(/skills\/headless-13\.glb/.test(req.url())) fetches+=1;});
  await page.addInitScript(()=>{
    const battery=Object.assign(new EventTarget(),{charging:false,level:.62});
    (window as Window & {__setBattery?:(c:boolean,l:number)=>void}).__setBattery=(c,l)=>{
      battery.charging=c; battery.level=l;
      battery.dispatchEvent(new Event('chargingchange'));
      battery.dispatchEvent(new Event('levelchange'));
    };
    Object.defineProperty(navigator,'getBattery',{configurable:true,value:()=>Promise.resolve(battery)});
  });
  await page.goto('./#skills');
  const skills=page.locator('#skills');
  const rail=skills.locator('[data-skill-rail]');
  const canvas=skills.locator('canvas');
  const stage=skills.locator('[data-skill-stage]');
  await expect(skills.locator('[data-ready=true] canvas')).toBeVisible({timeout:25000});
  const beforeSwitch=fetches;
  await skills.getByRole('button',{name:'All skills',exact:true}).click();
  await skills.getByRole('button',{name:'Core skills',exact:true}).click();
  await expect(canvas).toBeVisible();
  expect(fetches).toBe(beforeSwitch);

  await expect(stage).toHaveAttribute('data-magsafe','off');
  const setBattery=(c:boolean,l:number)=>page.evaluate(([charging,level])=>{
    (window as Window & {__setBattery?:(c:boolean,l:number)=>void}).__setBattery?.(Boolean(charging),Number(level));
  },[c,l]);
  await setBattery(true,.62);
  await expect(stage).toHaveAttribute('data-magsafe','charging');
  await page.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keydown',{code:'CapsLock',key:'CapsLock',modifierCapsLock:true})));
  await expect(stage).toHaveAttribute('data-caps-lock','true');
  await setBattery(true,1);
  await expect(stage).toHaveAttribute('data-magsafe','charged');
  await setBattery(false,.5);
  await expect(stage).toHaveAttribute('data-magsafe','off');
  await page.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keyup',{code:'CapsLock',key:'CapsLock',modifierCapsLock:false})));
  await expect(stage).toHaveAttribute('data-caps-lock','false');

  const react=rail.getByRole('button',{name:'React',exact:true});
  await react.focus();
  await page.keyboard.down('r');
  await expect(react).toHaveAttribute('data-pressed','true');
  await expect(react).toBeFocused();
  await expect(react).toHaveAttribute('aria-pressed','false');
  await expect(skills.locator('[data-sky-typed]')).toHaveCount(0);
  await page.keyboard.up('r');
  await expect(react).toHaveAttribute('data-pressed','false');
  await page.keyboard.down('r');
  await page.evaluate(() => window.scrollTo({top:0,behavior:'instant'}));
  await expect(react).toHaveAttribute('data-pressed','false');
  await page.keyboard.up('r');
  await page.keyboard.down('r');
  await expect(react).toHaveAttribute('data-pressed','false');
  await page.keyboard.up('r');
  await canvas.focus();
  await page.evaluate(() => window.scrollTo({top:0,behavior:'instant'}));
  await page.keyboard.down('r');
  await expect(react).toHaveAttribute('data-pressed','false');
  await page.keyboard.up('r');
  await react.scrollIntoViewIfNeeded();
  await react.click();
  await expect(react).toHaveAttribute('aria-pressed','true');
  await expect(skills.locator('[data-sky-typed]')).toHaveCount(0);
  const pinned=await canvas.screenshot();
  await react.click();
  await page.mouse.move(10,10);
  const unpinned=await canvas.screenshot();
  expect(pinned.equals(unpinned)).toBe(false);

  // Locate a physically mounted key via the linked hover state, then click the same coordinate.
  await canvas.scrollIntoViewIfNeeded();
  await page.emulateMedia({reducedMotion:'no-preference'});
  const bounds=(await canvas.boundingBox())!;
  let hit:string|null=null;
  for (const y of [.31,.35,.40,.45]) {
    for (const x of [.4,.44,.48,.52,.56,.60]) {
      await page.mouse.move(bounds.x+bounds.width*x,bounds.y+bounds.height*y);
      hit=await rail.locator('[data-skill-id][data-active=true]').first().getAttribute('data-skill-id',{timeout:300}).catch(()=>null);
      if(hit) break;
    }
    if(hit) break;
  }
  expect(hit,'a branded physical key must be raycastable').toBeTruthy();
  if (await page.evaluate(() => matchMedia('(pointer: fine) and (hover: hover) and (forced-colors: none)').matches &&
    (CSS.supports('backdrop-filter', 'invert(1)') || CSS.supports('-webkit-backdrop-filter', 'invert(1)')))) {
    const dot = page.locator('[data-cursor-layer="dot"]');
    await expect(dot).toBeVisible();
    await expect.poll(() => dot.evaluate(node => {
      const rect = node.getBoundingClientRect();
      return document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)?.tagName;
    })).toBe('CANVAS');
  }
  await page.mouse.down(); await page.mouse.up();
  const hitRow=rail.locator(`[data-skill-id="${hit}"]`);
  await expect(hitRow).toHaveAttribute('aria-pressed','true');
  const hitSkill=skillEntries.find(item=>item.id===hit);
  expect(hitSkill).toBeDefined();
  await expect(rail.locator('[data-skill-detail] strong')).toHaveText(hitSkill!.name);
  await expect(rail.locator('[data-skill-note]')).toHaveText(hitSkill!.note);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('[data-cursor-layer="outer"]')).toBeHidden();
  await expect(skills.locator('[data-sky-typed]')).toHaveCount(0);

  await skills.getByRole('button',{name:'Try typing',exact:true}).click();
  await expect(canvas).toHaveCSS('outline-style','none');
  await expect(skills.locator('[data-sky-typed]')).toHaveCSS('border-top-width','1px');
  await expect(skills.getByRole('button',{name:'Close typing',exact:true})).toBeVisible();
  await page.keyboard.type('headless');
  await expect(skills.locator('[data-sky-typed]')).toHaveText('headless');
  await page.keyboard.press('Enter');
  await expect(skills.locator('[data-sky-sent]')).toContainText('0% screen');
  await page.keyboard.type('hello');
  await page.keyboard.press('Enter');
  await expect(skills.locator('[data-sky-sent]')).toHaveCount(1);
  await expect(skills.locator('[data-sky-sent]')).toHaveText('hello');
  await page.keyboard.type('constructor');
  await page.keyboard.press('Enter');
  await expect(skills.locator('[data-sky-sent]')).toHaveText('constructor');
  await page.keyboard.type('__proto__');
  await page.keyboard.press('Enter');
  await expect(skills.locator('[data-sky-sent]')).toHaveText('__proto__');
  await expect(skills.locator('[data-sky-departing]')).toHaveCount(0);
  await skills.getByRole('button',{name:'Close typing',exact:true}).click();
  await expect(skills.locator('[data-sky-hud]')).toHaveCount(0);
  await skills.getByRole('button',{name:'Try typing',exact:true}).click();
  await page.keyboard.press('Escape');
  await expect(skills.locator('[data-sky-typed]')).toHaveCount(0);
  await expect(skills.getByRole('button',{name:'Try typing',exact:true})).toBeFocused();
  await expect(skills.getByRole('button',{name:'Try typing',exact:true})).toHaveCSS('box-shadow','none');
  await expect(rail.locator(`[data-skill-id="${hit}"]`)).toHaveAttribute('aria-pressed','true');
  await canvas.focus();
  const beforeTilt=await canvas.screenshot();
  await canvas.press('ArrowRight');
  await expect(canvas).toHaveCSS('outline-style','none');
  await expect(skills.locator('[data-skill-art] [data-surface-focus]')).toHaveCount(0);
  await expect(skills.getByRole('button',{name:'Reset view',exact:true})).toBeVisible();
  const tilted=await canvas.screenshot();
  expect(tilted.equals(beforeTilt)).toBe(false);
  const pixels=await sharp(tilted).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const {width,height,channels}=pixels.info;
  const pixel=(x:number,y:number)=>[...pixels.data.subarray((y*width+x)*channels,(y*width+x)*channels+3)];
  const corner=pixel(0,0);
  let delta=0;
  for(let x=0;x<width;x+=2) for(const y of [0,height-1]) delta=Math.max(delta,...pixel(x,y).map((v,i)=>Math.abs(v-corner[i])));
  for(let y=0;y<height;y+=2) for(const x of [0,width-1]) delta=Math.max(delta,...pixel(x,y).map((v,i)=>Math.abs(v-corner[i])));
  expect(delta,'tilted model remains inside the canvas').toBeLessThan(12);
  await skills.getByRole('button',{name:'Reset view',exact:true}).click();
  await expect(rail.locator(`[data-skill-id="${hit}"]`)).toHaveAttribute('aria-pressed','true');
  await page.emulateMedia({colorScheme:'light',reducedMotion:'reduce'});
  await expect.poll(async()=> (await canvas.screenshot()).equals(beforeTilt)).toBe(false);
  await canvas.dispatchEvent('webglcontextlost');
  await expect(skills.getByRole('button',{name:'Retry 3D'})).toBeVisible();
  await expect(rail.locator('[data-skill-id]')).toHaveCount(16);
});

/** Each cutaway scenario starts with a ready base model and unloaded internals. */
async function openColdMacBookCutaway(page: Page) {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 1440, height: 900 });

  let internalsFetches = 0;
  page.on('request', (req) => {
    if (/skills\/headless-13-internals\.glb/.test(req.url())) internalsFetches += 1;
  });

  await page.goto('./#skills');
  const skills = page.locator('#skills');
  const stage = skills.locator('[data-skill-stage]');
  const canvas = skills.locator('canvas');
  await expect(skills.locator('[data-ready=true] canvas')).toBeVisible({ timeout: 25000 });
  await canvas.scrollIntoViewIfNeeded();
  await expect(stage).not.toHaveAttribute('data-cutaway-ready', 'true');
  expect(internalsFetches, 'internals GLB must not be fetched in base prewarm').toBe(0);
  return { skills, stage, canvas, internalsFetchCount: () => internalsFetches };
}

test('MacBook internals cutaway loads lazily, preserves gooey appearance, and supports typing', { tag: '@webgl' }, async ({ page }) => {
  const { skills, stage, canvas, internalsFetchCount } = await openColdMacBookCutaway(page);
  const box = await canvas.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  });

  // Hovering the MacBook loads internals lazily and reveals X-ray while leaving the gooey appearance untouched.
  await page.mouse.move(box.x + box.w * 0.48, box.y + box.h * 0.40);
  await page.mouse.move(box.x + box.w * 0.50, box.y + box.h * 0.42);
  await expect(stage).toHaveAttribute('data-cutaway-ready', 'true', { timeout: 10000 });
  await expect(stage).toHaveAttribute('data-cutaway-active', 'true', { timeout: 5000 });
  expect(internalsFetchCount()).toBe(1);
  const gooeyUnchanged = await page.evaluate(() => {
    const strokePath = document.querySelector('[data-cursor-layer="stroke"] path');
    const invertPath = document.querySelector('[data-cursor-layer="outer"] path');
    const dot = document.querySelector('[data-cursor-layer="dot"]');
    return {
      strokeTransform: strokePath?.getAttribute('transform') ?? null,
      invertOpacity: invertPath ? getComputedStyle(invertPath).opacity : null,
      dotOpacity: dot ? getComputedStyle(dot).opacity : null,
    };
  });
  expect(gooeyUnchanged).toEqual({ strokeTransform: null, invertOpacity: '1', dotOpacity: '1' });

  // Sweep across the key matrix and batteries without reloading or disqualifying the cutaway.
  for (const [x, y] of [[0.43, 0.43], [0.56, 0.48], [0.65, 0.65], [0.32, 0.65]]) {
    await page.mouse.move(box.x + box.w * x, box.y + box.h * y, { steps: 4 });
    await expect(stage).toHaveAttribute('data-cutaway-mode', 'mouse');
    await expect(stage).toHaveAttribute('data-cutaway-ready', 'true');
  }
  expect(internalsFetchCount()).toBe(1);

  // Pointer or keyboard activation of Try typing transfers DOM focus, not
  // Tab ownership. Typing must keep the free X-ray instead of inverting the canvas.
  const focusLayer = page.locator('body > [data-cursor-layer="focus"]');
  const outer = page.locator('body > [data-cursor-layer="outer"]');
  const tryTyping = skills.getByRole('button', { name: 'Try typing', exact: true });
  await tryTyping.click();
  await expect(canvas).toBeFocused();
  await page.keyboard.type('df');
  await expect(skills.locator('[data-sky-typed]')).toHaveText('df');
  await expect(canvas).not.toHaveAttribute('data-focus-goo-keyboard', '');
  await expect(focusLayer).toBeHidden();
  await canvas.scrollIntoViewIfNeeded();
  const typingBox = (await canvas.boundingBox())!;
  await page.mouse.move(typingBox.x + typingBox.width * 0.50, typingBox.y + typingBox.height * 0.46, { steps: 4 });
  await expect(stage).toHaveAttribute('data-cutaway-mode', 'mouse');
  await expect(outer).toHaveAttribute('data-reveal-kind', 'macbook');
  await expect(focusLayer).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(tryTyping).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(canvas).toBeFocused();
  await page.keyboard.type('df');
  await expect(skills.locator('[data-sky-typed]')).toHaveText('df');
  await expect(canvas).not.toHaveAttribute('data-focus-goo-keyboard', '');
  await expect(focusLayer).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(tryTyping).toBeFocused();
});

test('MacBook internals cutaway preserves Tab focus through drag and releases on focus transfer', { tag: '@webgl' }, async ({ page, browserName }) => {
  const { skills, stage, canvas, internalsFetchCount } = await openColdMacBookCutaway(page);
  const focusLayer = page.locator('body > [data-cursor-layer="focus"]');
  const tryTyping = skills.getByRole('button', { name: 'Try typing', exact: true });

  // Load the interior through genuine Tab focus without any prior pointer reveal.
  await page.mouse.move(8, 8);
  await tabFrom(page, tryTyping, canvas, browserName, true);
  await canvas.scrollIntoViewIfNeeded();
  await expect(stage).toHaveAttribute('data-cutaway-ready', 'true', { timeout: 10000 });
  await expect(stage).toHaveAttribute('data-cutaway-active', 'true', { timeout: 5000 });
  await expect(stage).toHaveAttribute('data-cutaway-mode', 'focus', { timeout: 5000 });
  expect(internalsFetchCount(), 'Tab focus must load the internals only once').toBe(1);

  // Hovering the mouse gooey ON TOP of the Focus-wrapped 3D MacBook enters XOR mode
  // (outer MacBook layer inside mouse gooey, X-ray internals everywhere else inside Focus Gooey).
  const focusedCanvasBox = (await canvas.boundingBox())!;
  await page.mouse.move(focusedCanvasBox.x + focusedCanvasBox.width * 0.56, focusedCanvasBox.y + focusedCanvasBox.height * 0.42);
  await page.mouse.move(focusedCanvasBox.x + focusedCanvasBox.width * 0.58, focusedCanvasBox.y + focusedCanvasBox.height * 0.43);
  await expect(stage).toHaveAttribute('data-cutaway-mode', 'xor', { timeout: 5000 });

  // Clicking and dragging a genuinely Tab-focused canvas preserve both its
  // keyboard ownership and the full cutaway; the mouse lens pauses during drag.
  const resetView = skills.getByRole('button', { name: 'Reset view', exact: true });
  await expect(resetView).toHaveCount(0);
  const dragX = focusedCanvasBox.x + focusedCanvasBox.width * 0.15;
  const dragY = focusedCanvasBox.y + focusedCanvasBox.height * 0.15;
  await page.mouse.click(dragX, dragY);
  await expect(canvas).toBeFocused();
  await expect(canvas).toHaveAttribute('data-focus-goo-keyboard', '');
  await expect(focusLayer).toBeVisible();
  await expect(stage).toHaveAttribute('data-cutaway-active', 'true');
  await page.mouse.down();
  try {
    await page.mouse.move(dragX + 45, dragY + 28, { steps: 5 });
    await expect(resetView).toBeVisible();
    await expect(canvas).toBeFocused();
    await expect(focusLayer).toBeVisible();
    await expect(stage).toHaveAttribute('data-cutaway-mode', 'focus');
  } finally {
    await page.mouse.up();
  }
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Home');
  await page.mouse.move(8, 8);
  await expect(canvas).toHaveAttribute('data-focus-goo-keyboard', '');
  await expect(stage).toHaveAttribute('data-cutaway-mode', 'focus');
  await expect(focusLayer).toBeVisible();

  // Actual focus transfer releases the full wrapper. A subsequent pointer
  // arrival on the canvas cannot manufacture a fresh keyboard wrapper.
  await page.keyboard.press(tabKey(browserName));
  await expect(tryTyping).toBeFocused();
  await expect(canvas).not.toHaveAttribute('data-focus-goo-keyboard', '');
  await canvas.scrollIntoViewIfNeeded();
  const pointerBox = (await canvas.boundingBox())!;
  await page.mouse.click(pointerBox.x + pointerBox.width * 0.15, pointerBox.y + pointerBox.height * 0.15);
  await expect(canvas).toBeFocused();
  await page.mouse.move(pointerBox.x + pointerBox.width * 0.52, pointerBox.y + pointerBox.height * 0.43, { steps: 4 });
  await expect(stage).toHaveAttribute('data-cutaway-mode', 'mouse');
  await expect(focusLayer).toBeHidden();

  // Switching Core -> All clears 3D cutaway cleanly. The DOM-only Kit X-ray
  // lifecycle has its own regression, independent of WebGL availability.
  await skills.getByRole('button', { name: 'All skills', exact: true }).click();
  await expect(stage).not.toHaveAttribute('data-cutaway-active', 'true');
  await expect(skills.locator('[data-kit-surface]')).toBeVisible();

  await skills.getByRole('button', { name: 'Core skills', exact: true }).click();
  await expect(canvas).toBeVisible();
});

test('MacBook internals cutaway degrades cleanly when its GLB is unavailable', { tag: '@webgl' }, async ({ page }) => {
  // The fresh test context has empty Cache Storage and only one WebGL scene.
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.route('**/skills/headless-13-internals.glb*', route => route.abort());
  await page.goto('./#skills');
  const skills = page.locator('#skills');
  const stage = skills.locator('[data-skill-stage]');
  const canvas = skills.locator('canvas');
  await expect(skills.locator('[data-ready=true] canvas')).toBeVisible({ timeout: 25000 });
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  });
  const failedInternals = page.waitForEvent('requestfailed', req =>
    /skills\/headless-13-internals\.glb/.test(req.url()),
  );
  await page.mouse.move(box.x + box.w * 0.48, box.y + box.h * 0.40);
  await page.mouse.move(box.x + box.w * 0.50, box.y + box.h * 0.42);
  await failedInternals;
  await expect(skills.locator('[data-ready=true] canvas')).toBeVisible();
  await expect(stage).not.toHaveAttribute('data-cutaway-ready', 'true');
  await expect(stage).not.toHaveAttribute('data-cutaway-active', 'true');
  await expect(skills.getByRole('button', { name: 'Retry 3D' })).toHaveCount(0);
});

test('adaptive navbar recognizes the lazy All Skills artwork as a dense surface', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.route('**/skills/headless-13.glb*', route => route.abort());
  await page.goto('./?theme=dark#skills');
  const skills = page.locator('#skills');
  await skills.getByRole('button', { name: 'All skills', exact: true }).click();
  const surface = skills.locator('[data-kit-surface]');
  await expect(surface).toBeVisible();
  await surface.evaluate(el => {
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: Math.round(top - 20), behavior: 'instant' });
  });
  await expect(page.locator('#site-header')).toHaveAttribute('data-glass-state', 'dense');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(page.locator('#site-header')).toHaveAttribute('data-glass-state', 'rest');
});

test('Skills directories keep keyboard navigation and filter resets without scroll labels', { tag: '@gate' }, async ({ page, browserName }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./#skills');
  const skills = page.locator('#skills');
  for (const mode of ['Core skills', 'All skills']) {
    await skills.getByRole('button', { name: mode, exact: true }).click();
    const rail = skills.locator(mode === 'Core skills' ? '[data-skill-rail]' : '[data-kit-rail]');
    const list = rail.locator('[data-stack-list]');
    const rows = list.locator('[data-skill-id]');
    await expect(rows.first()).toBeEnabled();
    await expect(rail.getByText('Scroll', { exact: true })).toHaveCount(0);
    await list.evaluate(el => { el.scrollTop = el.scrollHeight; });
    await expect.poll(() => list.evaluate(el => el.scrollTop)).toBeGreaterThan(0);

    await rows.nth(-2).focus();
    await list.evaluate(el => { el.scrollTop = 0; });
    await page.keyboard.press(tabKey(browserName));
    await expect(rows.last()).toBeFocused();
    await expect.poll(() => list.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
    await page.keyboard.press('Enter');
    await expect(rows.last()).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Escape');
    await expect(rows.last()).toHaveAttribute('aria-pressed', 'false');
  }

  const kit = skills.locator('[data-kit-rail]');
  const filters = kit.getByRole('group', { name: 'Filter technical skills' });
  await filters.getByRole('button', { name: 'Gen AI', exact: true }).click();
  await expect(kit.locator('[data-stack-list]')).toHaveJSProperty('scrollTop', 0);
  await filters.getByRole('button', { name: 'All', exact: true }).click();
  await expect(kit.locator('[data-skill-id]')).toHaveCount(35);
  expect(await kit.locator('[data-stack-list]').evaluate(el => el.scrollTop)).toBe(0);
});

test('without JavaScript the Core directory fits above the full Skills disclosure', { tag: '@gate' }, async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  try {
    await page.goto('./#skills');
    const summary = page.locator('#skills summary');
    await expect(summary).toBeVisible();
    // Read both edges in a single frame as the initial hash scroll settles.
    await expect.poll(() => page.locator('#skills').evaluate(section => {
      const rows = section.querySelectorAll('[data-skill-rail] [data-skill-id]');
      const last = rows[rows.length - 1].getBoundingClientRect();
      return section.querySelector('summary')!.getBoundingClientRect().top - last.bottom;
    })).toBeGreaterThanOrEqual(0);
    await summary.click();
    await expect(page.locator('#skills details')).toHaveAttribute('open', '');
  } finally {
    await page.close();
  }
});

test('selected skills glow without a row border or outline in both views', { tag: '@gate' }, async ({ page }) => {
  await page.route('**/skills/headless-13.glb*', route => route.abort());
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#skills');
  const skills = page.locator('#skills');
  for (const mode of ['Core skills', 'All skills']) {
    await skills.getByRole('button', { name: mode, exact: true }).click();
    const rail = skills.locator(mode === 'Core skills' ? '[data-skill-rail]' : '[data-kit-rail]');
    const row = rail.getByRole('button', { name: 'React', exact: true });
    await row.click();
    await page.mouse.move(0, 0);
    await expect(row).toHaveAttribute('aria-pressed', 'true');
    await expect(row).toHaveCSS('background-image', 'none');
    await expect(row.locator('kbd')).not.toHaveCSS('border-color', 'rgba(0, 0, 0, 0)');
    await expect(row.locator('span[aria-hidden="true"]').first()).toHaveCSS('filter', /drop-shadow/);
    await expect(row).toHaveCSS('box-shadow', 'none');
    await expect(row).toHaveCSS('outline-style', 'none');
    expect(await row.evaluate(el => {
      const css = getComputedStyle(el);
      return [css.borderTopWidth, css.borderRightWidth, css.borderBottomWidth, css.borderLeftWidth];
    })).toEqual(['0px', '0px', '0px', '0px']);
    await row.click();
    await expect(row).toHaveAttribute('aria-pressed', 'false');
    await expect(row.locator('span[aria-hidden="true"]').first()).toHaveCSS('filter', 'none');
  }
});
