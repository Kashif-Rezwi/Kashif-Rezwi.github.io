import { check, mixOverBackdrop, token } from './contrast-palette.mjs';

for (const theme of ['dark', 'light']) {
  for (const material of ['glass-bg', 'glass-surface-bg', 'glass-primary-bg']) {
    const backdrop = token('color-canvas', theme);
    const composite = mixOverBackdrop(token(material, theme), theme, backdrop);
    for (const ink of ['ink', 'ink-muted', 'ink-dim-glass', 'accent-text']) {
      check(`${theme} ${ink} on ${material}`, token(`color-${ink}`, theme), composite, 4.5);
    }
  }

  // Adaptive header utility tiers:
  // - rest: only active over clean, uniform canvas at top of page.
  const restComposite = mixOverBackdrop(token('glass-utility-rest-bg', theme), theme, token('color-canvas', theme));
  for (const ink of ['ink', 'ink-muted', 'accent-text']) {
    check(`${theme} ${ink} on glass-utility-rest-bg (canvas)`, token(`color-${ink}`, theme), restComposite, 4.5);
  }

  // - scrolled: active over text/card sections, dark covers, mid-gray, and Cornflower.
  for (const [label, backdrop] of [
    ['canvas', token('color-canvas', theme)],
    ['dark-cover', '#161c28'],
    ['mid-gray', '#7e7e7e'],
    ['cornflower', '#6495ed'],
  ]) {
    const composite = mixOverBackdrop(token('glass-utility-bg', theme), theme, backdrop);
    for (const ink of ['ink', 'ink-muted', 'accent-text']) {
      check(`${theme} ${ink} on glass-utility-bg (${label})`, token(`color-${ink}`, theme), composite, 4.5);
    }
  }

  // - dense: active over busy imagery, project covers, portrait blob, and 3D hardware.
  for (const [label, backdrop] of [
    ['canvas', token('color-canvas', theme)],
    ['dark-cover', '#161c28'],
    ['mid-gray', '#7e7e7e'],
    ['cornflower', '#6495ed'],
    ['white', '#ffffff'],
  ]) {
    const composite = mixOverBackdrop(token('glass-utility-dense-bg', theme), theme, backdrop);
    for (const ink of ['ink', 'ink-muted', 'accent-text']) {
      check(`${theme} ${ink} on glass-utility-dense-bg (${label})`, token(`color-${ink}`, theme), composite, 4.5);
    }
  }
}
