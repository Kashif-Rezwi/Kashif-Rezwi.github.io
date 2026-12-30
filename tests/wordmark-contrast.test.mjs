import assert from 'node:assert/strict';
import test from 'node:test';
import {
  WORDMARK_DARK_HEX,
  WORDMARK_DARK_INK,
  WORDMARK_LIGHT_HEX,
  WORDMARK_LIGHT_INK,
  compositeOver,
  computeSplitClip,
  contrastRatio,
  parseCssColor,
  rectsOverlap,
  resolveHeaderGlassState,
  resolveWordmarkSplit,
} from '../src/lib/wordmark-contrast.ts';

const WORDMARK_RECT = {
  left: 24,
  top: 21,
  right: 148,
  bottom: 44,
  width: 124,
  height: 23,
};

test('parseCssColor parses rgb, rgba, modern slash syntax, color(srgb), and transparent', () => {
  assert.deepEqual(parseCssColor('transparent'), [0, 0, 0, 0]);
  assert.deepEqual(parseCssColor('rgb(15, 15, 15)'), [15, 15, 15, 1]);
  assert.deepEqual(parseCssColor('rgba(255, 255, 255, 0.14)'), [255, 255, 255, 0.14]);
  assert.deepEqual(parseCssColor('rgb(15 15 15 / 62%)'), [15, 15, 15, 0.62]);
  assert.deepEqual(parseCssColor('color(srgb 1 1 1 / 0.25)'), [255, 255, 255, 0.25]);
  assert.deepEqual(parseCssColor('color(srgb 50% 0% 100% / 75%)'), [127.5, 0, 255, 0.75]);
  assert.deepEqual(parseCssColor('rgb(100% 0% 50% / 25%)'), [255, 0, 127.5, 0.25]);
  assert.equal(parseCssColor('not-a-color'), null);
  assert.equal(parseCssColor('rgba(1, 2, 3, 0.5oops)'), null);
  assert.equal(parseCssColor(''), null);
  assert.equal(parseCssColor('oklab(0.4 0.1 0.2 / 0.5)'), null);
});

test('compositeOver and contrastRatio compute exact WCAG contrast values', () => {
  const blackOnWhite = contrastRatio([0, 0, 0], [255, 255, 255]);
  assert.ok(Math.abs(blackOnWhite - 21) < 0.01);

  const airyOverLight = compositeOver([15, 15, 15, 0.14], [248, 248, 248]);
  assert.ok(contrastRatio(WORDMARK_DARK_INK, airyOverLight) > 11);

  // Dense 82% light glass over a dark surface remains light; light ink would fail WCAG.
  const denseLightOverDark = compositeOver([255, 255, 255, 0.82], [15, 15, 15]);
  assert.ok(contrastRatio(WORDMARK_LIGHT_INK, denseLightOverDark) < 2.0);
  assert.ok(contrastRatio(WORDMARK_DARK_INK, denseLightOverDark) > 12.0);
});

test('computeSplitClip calculates exact 2D inset clip rectangles for vertical and horizontal seams', () => {
  // Horizontal seam cutting right through the middle of "Kashif | Rezwi"
  const rightHalf = { left: 86, top: 0, right: 500, bottom: 200, width: 414, height: 200 };
  assert.equal(computeSplitClip(WORDMARK_RECT, rightHalf), 'inset(0.0px 0.0px 0.0px 62.0px)');

  // Vertical scroll seam entering the bottom half of the wordmark
  const risingCard = { left: 0, top: 32, right: 400, bottom: 300, width: 400, height: 268 };
  assert.equal(computeSplitClip(WORDMARK_RECT, risingCard), 'inset(11.0px 0.0px 0.0px 0.0px)');

  // Disjoint rectangle returns null
  const below = { left: 0, top: 65, right: 400, bottom: 300, width: 400, height: 235 };
  assert.equal(computeSplitClip(WORDMARK_RECT, below), null);
});

test('Variant C activates dual-ink split-clip on airy glass over contrasting seams', () => {
  // Dark theme base ink (#f0f0f0) over airy glass crossing a light (#f8f8f8) right half
  const lightSeam = resolveWordmarkSplit({
    wordmarkRect: WORDMARK_RECT,
    baseInk: WORDMARK_LIGHT_INK,
    headerGlass: [255, 255, 255, 0.14],
    surfaces: [{ rect: { left: 86, top: 0, right: 600, bottom: 200, width: 514, height: 200 }, polarity: 'light' }],
  });
  assert.equal(lightSeam.active, true);
  assert.equal(lightSeam.ink, WORDMARK_DARK_HEX);
  assert.equal(lightSeam.clip, 'inset(0.0px 0.0px 0.0px 62.0px)');
  assert.ok(lightSeam.contrast >= 11);

  // Light theme base ink (#111111) over airy glass crossing a dark (#0f0f0f) project cover
  const darkCover = resolveWordmarkSplit({
    wordmarkRect: WORDMARK_RECT,
    baseInk: WORDMARK_DARK_INK,
    headerGlass: [255, 255, 255, 0.22],
    surfaces: [{ rect: { left: 0, top: 30, right: 400, bottom: 300, width: 400, height: 270 }, polarity: 'dark' }],
  });
  assert.equal(darkCover.active, true);
  assert.equal(darkCover.ink, WORDMARK_LIGHT_HEX);
  assert.equal(darkCover.clip, 'inset(9.0px 0.0px 0.0px 0.0px)');
  assert.ok(darkCover.contrast >= 8);
});

test('Variant C contrast guardrail blocks unsafe splits on dense glass, opaque fallbacks, midtones, and mixed media', () => {
  // Dense 82% light glass over a dark surface: composite is still bright gray, so flipping to light ink is blocked.
  const denseLight = resolveWordmarkSplit({
    wordmarkRect: WORDMARK_RECT,
    baseInk: WORDMARK_DARK_INK,
    headerGlass: [255, 255, 255, 0.82],
    surfaces: [{ rect: { left: 0, top: 0, right: 400, bottom: 200, width: 400, height: 200 }, polarity: 'dark' }],
  });
  assert.equal(denseLight.active, false);

  // Fully opaque glass (reduced transparency) never activates split-clip.
  const opaqueGlass = resolveWordmarkSplit({
    wordmarkRect: WORDMARK_RECT,
    baseInk: WORDMARK_LIGHT_INK,
    headerGlass: [22, 22, 22, 1],
    surfaces: [{ rect: { left: 0, top: 0, right: 400, bottom: 200, width: 400, height: 200 }, polarity: 'light' }],
  });
  assert.equal(opaqueGlass.active, false);

  // Midtone and mixed/busy surfaces clamp to base ink even on airy glass.
  for (const polarity of ['midtone', 'mixed']) {
    const clamped = resolveWordmarkSplit({
      wordmarkRect: WORDMARK_RECT,
      baseInk: WORDMARK_LIGHT_INK,
      headerGlass: [255, 255, 255, 0.12],
      surfaces: [{ rect: { left: 0, top: 0, right: 400, bottom: 200, width: 400, height: 200 }, polarity }],
    });
    assert.equal(clamped.active, false, `${polarity} must stay clamped`);
  }
});

test('resolveHeaderGlassState selects rest, scrolled, or dense tiers accurately', () => {
  const headerRect = { left: 0, top: 0, right: 1440, bottom: 65, width: 1440, height: 65 };
  const edgeTouching = { left: 0, top: 65, right: 500, bottom: 365, width: 500, height: 300 };
  const disjointMedia = { left: 100, top: 120, right: 500, bottom: 420, width: 400, height: 300 };
  const touchingMedia = { left: 100, top: 48, right: 500, bottom: 348, width: 400, height: 300 };

  assert.equal(rectsOverlap(headerRect, edgeTouching), false);
  assert.equal(rectsOverlap(headerRect, touchingMedia), true);
  assert.equal(rectsOverlap(headerRect, { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }), false);
  assert.equal(resolveHeaderGlassState(0, false), 'rest');
  assert.equal(resolveHeaderGlassState(12, rectsOverlap(headerRect, disjointMedia)), 'rest');
  assert.equal(resolveHeaderGlassState(13, rectsOverlap(headerRect, disjointMedia)), 'scrolled');
  assert.equal(resolveHeaderGlassState(420, false), 'scrolled');
  // Even at scrollY = 0, intersecting media promotes glass straight to dense.
  assert.equal(resolveHeaderGlassState(0, rectsOverlap(headerRect, touchingMedia)), 'dense');
  assert.equal(resolveHeaderGlassState(980, rectsOverlap(headerRect, touchingMedia)), 'dense');
});
