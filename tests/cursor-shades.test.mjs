import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mixOverBackdrop, ratio, token, translucentColorOver } from '../scripts/contrast-palette.mjs';
import {
  CURSOR_SHADE_STORAGE_KEY,
  CURSOR_SHADES,
  DEFAULT_CURSOR_SHADE,
  createKnockDetector,
  cursorLabUrl,
  getCursorShade,
  readCursorLab,
  readSavedCursorShade,
  wrapInversion,
  wrapPaint,
  wrapSwatchPaint,
  writeSavedCursorShade,
} from '../src/components/interactive/cursor-shades.ts';

test('cursor shade lab defaults to Classic and accepts explicit URL shade presets', () => {
  assert.equal(DEFAULT_CURSOR_SHADE.id, 'classic');
  assert.equal(DEFAULT_CURSOR_SHADE.pureInvert, true);
  for (const query of ['', 'cursor=true', 'cursor=Lab&shade=jade', 'shade=amber', 'cursor=studio']) {
    assert.deepEqual(readCursorLab(new URLSearchParams(query)), {
      unlocked: false,
      hasExplicitShade: false,
      shade: DEFAULT_CURSOR_SHADE,
    });
  }
  assert.deepEqual(readCursorLab(new URLSearchParams('cursor=lab')), {
    unlocked: true,
    hasExplicitShade: false,
    shade: DEFAULT_CURSOR_SHADE,
  });
  assert.deepEqual(readCursorLab(new URLSearchParams('cursor=lab&shade=not-a-preset')), {
    unlocked: true,
    hasExplicitShade: true,
    shade: DEFAULT_CURSOR_SHADE,
  });
  for (const shade of CURSOR_SHADES) {
    assert.deepEqual(readCursorLab(new URLSearchParams('cursor=lab&shade=' + shade.id)), {
      unlocked: true,
      hasExplicitShade: true,
      shade,
    });
  }
  assert.equal(getCursorShade(null), DEFAULT_CURSOR_SHADE);
});

test('shade URLs preserve unrelated query parameters, preview base paths and anchors', () => {
  const original = 'https://example.test/portfolio-preview/work/?theme=dark&context=demo#details';
  const selected = cursorLabUrl(original, getCursorShade('prism'));
  assert.equal(selected.origin + selected.pathname, 'https://example.test/portfolio-preview/work/');
  assert.equal(selected.hash, '#details');
  assert.equal(selected.searchParams.get('theme'), 'dark');
  assert.equal(selected.searchParams.get('context'), 'demo');
  assert.equal(selected.searchParams.get('cursor'), 'lab');
  assert.equal(selected.searchParams.get('shade'), 'prism');
  const reset = cursorLabUrl(selected.href, DEFAULT_CURSOR_SHADE);
  assert.equal(reset.searchParams.get('cursor'), 'lab');
  assert.equal(reset.searchParams.has('shade'), false);
  assert.equal(cursorLabUrl(selected.href, null).href, original);
});

test('portrait knock detector unlocks after 5 rapid taps and expires stale streaks', () => {
  const detector = createKnockDetector(5, 2400);
  assert.equal(detector.tap(100), false);
  assert.equal(detector.tap(500), false);
  assert.equal(detector.tap(900), false);
  assert.equal(detector.tap(1300), false);
  assert.equal(detector.tap(1700), true);
  assert.equal(detector.tap(1800), false);
  assert.equal(detector.tap(5000), false);
  assert.equal(detector.tap(5300), false);
  assert.equal(detector.tap(5600), false);
  assert.equal(detector.tap(5900), false);
  assert.equal(detector.tap(6200), true);
  assert.equal(detector.tap(7000), false);
  assert.equal(detector.tap(7100), false);
  detector.reset();
  assert.equal(detector.tap(7200), false);
  assert.equal(detector.tap(7300), false);
  assert.equal(detector.tap(7400), false);
  assert.equal(detector.tap(7500), false);
  assert.equal(detector.tap(7600), true);
});

test('saved cursor shade persists non-default selections and clears on Classic default', () => {
  const map = new Map();
  const mockStorage = {
    getItem: key => map.get(key) ?? null,
    setItem: (key, value) => { map.set(key, value); },
    removeItem: key => { map.delete(key); },
  };
  assert.equal(readSavedCursorShade(mockStorage), null);
  writeSavedCursorShade(getCursorShade('afterglow'), mockStorage);
  assert.equal(readSavedCursorShade(mockStorage)?.id, 'afterglow');
  map.set(CURSOR_SHADE_STORAGE_KEY, 'unknown-shade');
  assert.equal(readSavedCursorShade(mockStorage)?.id, DEFAULT_CURSOR_SHADE.id);
  writeSavedCursorShade(DEFAULT_CURSOR_SHADE, mockStorage);
  assert.equal(readSavedCursorShade(mockStorage), null);
});

test('shade catalog uses Classic as default, preserves Prism paint, and stays structurally valid', () => {
  assert.equal(new Set(CURSOR_SHADES.map(shade => shade.id)).size, CURSOR_SHADES.length);
  assert.equal(CURSOR_SHADES.filter(shade => shade.kind === 'gradient').length, 6);
  assert.equal(CURSOR_SHADES.filter(shade => shade.kind === 'solid').length, 7);

  assert.equal(DEFAULT_CURSOR_SHADE.id, 'classic');
  assert.deepEqual(DEFAULT_CURSOR_SHADE.dark.fluid, ['#ffffff', '#ffffff', '#ffffff', '#ffffff']);
  assert.deepEqual(DEFAULT_CURSOR_SHADE.light.fluid, ['#ffffff', '#ffffff', '#ffffff', '#ffffff']);
  assert.equal(wrapPaint(DEFAULT_CURSOR_SHADE), 'none');
  assert.equal(wrapInversion(DEFAULT_CURSOR_SHADE), 'invert(100%)');
  assert.equal(wrapSwatchPaint(DEFAULT_CURSOR_SHADE), 'linear-gradient(90deg, #111111 50%, #f0f0f0 50%)');

  const prism = getCursorShade('prism');
  assert.deepEqual(prism.dark.fluid, ['#a4bebb', '#a7bad9', '#b5b6e0', '#c8b2d1']);
  assert.deepEqual(prism.light.fluid, ['#c8fff6', '#f2ffac', '#fff5bf', '#ffebff']);
  assert.equal(wrapPaint(prism), 'linear-gradient(115deg, light-dark(#009edb38, #15ebc94d), light-dark(#5619fe38, #955aff4d) 52%, light-dark(#ed116638, #ff459b4d))');
  assert.equal(wrapInversion(prism), undefined);
  assert.equal(wrapSwatchPaint(prism), 'linear-gradient(90deg, light-dark(#009edb, #15ebc9), light-dark(#5619fe, #955aff) 52%, light-dark(#ed1166, #ff459b))');

  for (const shade of CURSOR_SHADES) for (const theme of ['light', 'dark']) {
    const { fluid, wrap } = shade[theme];
    assert.ok(fluid.every(color => /^#[\da-f]{6}$/i.test(color)));
    assert.ok(wrap.every(color => /^#[\da-f]{8}$/i.test(color)));
    assert.equal(new Set(wrap.map(color => color.slice(7))).size, 1, 'wrap tint alpha must stay consistent');
    if (shade.kind === 'solid') {
      assert.equal(new Set(fluid).size, 1);
      assert.equal(new Set(wrap).size, 1);
    }
  }
});

const rgb = hex => hex.slice(1, 7).match(/../g).map(value => parseInt(value, 16));
const clamp = value => Math.min(255, Math.max(0, value));
const pairs = [
  ...['canvas', 'surface'].flatMap(surface => ['ink', 'ink-muted', 'ink-dim', 'accent-text'].map(ink => [ink, surface])),
  ['button-ink', 'button-fill'], ['button-ink', 'button-hover'],
];

test('all 13 shades maintain 4.5:1 for the canonical text and button pairs', () => {
  for (const shade of CURSOR_SHADES) {
    if (shade.pureInvert) {
      for (const theme of ['dark', 'light']) {
        for (const pair of pairs) {
          const [fg, bg] = pair.map(name => rgb(token(name.startsWith('button-') ? name : 'color-' + name, theme)));
          const inv = color => color.map(v => 255 - v);
          const contrast = ratio(inv(fg), inv(bg));
          assert.ok(contrast >= 4.5, `classic ${theme} ${pair.join('/')}: ${contrast.toFixed(3)}:1`);
        }
      }
      continue;
    }
    for (const theme of ['dark', 'light']) for (const pass of ['fluid', 'wrap']) {
      const stops = shade[theme][pass].map(rgb);
      const alpha = pass === 'wrap' ? parseInt(shade[theme].wrap[0].slice(7), 16) / 255 : 0;
      let worst = Infinity;
      let pairName = '';
      for (const pair of pairs) {
        const [fg, bg] = pair.map(name => rgb(token(name.startsWith('button-') ? name : 'color-' + name, theme)));
        for (let i = 1; i < stops.length; i++) for (let j = 0; j <= 200; j++) {
          const pigment = stops[i - 1].map((value, k) => Math.round(value + (stops[i][k] - value) * j / 200));
          const transform = color => color.map((value, k) => {
            if (pass === 'fluid') return Math.abs(pigment[k] - value);
            const filter = theme === 'dark'
              ? ((255 - value) * 0.76 - 127.5) * 2.3 + 127.5
              : (255 - value * 0.9 - 127.5) * 1.18 + 127.5;
            return (1 - alpha) * clamp(filter) + alpha * pigment[k];
          });
          const contrast = ratio(transform(fg), transform(bg));
          if (contrast < worst) {
            worst = contrast;
            pairName = pair.join('/');
          }
        }
      }
      assert.ok(worst >= 4.5, `${shade.id} ${theme} ${pass} ${pairName}: ${worst.toFixed(3)}:1`);
    }
  }
});


test('Classic retains 4.5:1 in normal and inverted polarity on opaque, glass, and tinted text surfaces', () => {
  const complement = color => (typeof color === 'string' ? rgb(color) : color).map(value => 255 - value);
  const surfaces = ['canvas', 'surface', 'surface-2'];
  const inks = ['ink', 'ink-muted', 'ink-dim', 'ink-dim-glass', 'accent-text'];
  for (const theme of ['dark', 'light']) {
    const color = name => token(name, theme);
    const assertPair = (label, foreground, background) => {
      // Single inversion is shared by the white difference fill and pure
      // backdrop inversion. A double inversion returns the normal colors.
      for (const [pass, fg, bg] of [
        ['normal / double', foreground, background],
        ['Classic', complement(foreground), complement(background)],
      ]) {
        const contrast = ratio(fg, bg);
        assert.ok(contrast >= 4.5, `${theme} ${pass} ${label}: ${contrast.toFixed(3)}:1`);
      }
    };
    // Opaque controls include the theme switch's surface-2.
    for (const surface of surfaces) {
      for (const ink of inks) {
        assertPair(`${ink}/${surface}`, color('color-' + ink), color('color-' + surface));
      }
      // Glass backdrops here are composited against the page's three opaque surfaces;
      // arbitrary photography or other translucent layers still require pixel checks.
      for (const material of ['glass-bg', 'glass-surface-bg', 'glass-primary-bg']) {
        const background = mixOverBackdrop(color(material), theme, color('color-' + surface));
        for (const ink of ['ink', 'ink-muted', 'ink-dim-glass', 'accent-text']) {
          assertPair(`${ink}/${material} on ${surface}`, color('color-' + ink), background);
        }
      }
      const tinted = translucentColorOver(color('color-accent-soft'), color('color-' + surface));
      for (const ink of ['ink', 'ink-muted', 'accent-text']) {
        assertPair(`${ink}/accent-soft on ${surface}`, color('color-' + ink), tinted);
      }
      assertPair(`reading-accent/accent-soft on ${surface}`, color('reading-accent'), tinted);
    }
    for (const fill of ['button-fill', 'button-hover']) {
      assertPair(`button-ink/${fill}`, color('button-ink'), color(fill));
    }
  }
});
