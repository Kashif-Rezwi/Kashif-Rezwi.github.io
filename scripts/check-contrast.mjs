import { check, translucentColorOver, token } from './contrast-palette.mjs';

for (const theme of ['dark', 'light']) {
  const color = (name) => token(name, theme);
  for (const surface of ['canvas', 'surface']) {
    for (const ink of ['ink', 'ink-muted', 'ink-dim', 'accent-text']) {
      check(`${theme} ${ink} on ${surface}`, color(`color-${ink}`), color(`color-${surface}`), 4.5);
    }
  }
  check(`${theme} button label`, color('button-ink'), color('button-fill'), 4.5);
  check(`${theme} hovered button label`, color('button-ink'), color('button-hover'), 4.5);
  check(`${theme} focus indicator`, color('color-accent-text'), color('color-surface-2'), 3);
  for (const surface of ['canvas', 'surface', 'surface-2']) {
    check(`${theme} control border on ${surface}`, color('color-control-border'), color(`color-${surface}`), 3);
  }
  check(`${theme} technology metadata`, color('color-ink-muted'), color('color-surface-2'), 4.5);
  check(`${theme} inline code`, color('reading-accent'),
    translucentColorOver(color('color-accent-soft'), color('color-canvas')), 4.5);
}
