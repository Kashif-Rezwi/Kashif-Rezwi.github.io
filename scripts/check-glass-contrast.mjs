import { check, mixOverBackdrop, token } from './contrast-palette.mjs';

for (const theme of ['dark', 'light']) {
  for (const material of ['glass-bg', 'glass-surface-bg', 'glass-primary-bg']) {
    const backdrop = token('color-canvas', theme);
    const composite = mixOverBackdrop(token(material, theme), theme, backdrop);
    for (const ink of ['ink', 'ink-muted', 'ink-dim-glass', 'accent-text']) {
      check(`${theme} ${ink} on ${material}`, token(`color-${ink}`, theme), composite, 4.5);
    }
  }
}
