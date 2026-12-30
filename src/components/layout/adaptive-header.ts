import {
  WORDMARK_DARK_INK,
  WORDMARK_LIGHT_INK,
  parseCssColor,
  rectsOverlap,
  resolveHeaderGlassState,
  resolveWordmarkSplit,
  type HeaderGlassState,
  type SurfacePolarity,
} from '@/lib/wordmark-contrast';

const DENSE_SURFACE_SELECTOR = '[data-wordmark-surface], [data-portrait-blob], [data-skill-art], [data-kit-surface]';

function isSurfacePolarity(value: string | undefined): value is SurfacePolarity {
  return value === 'dark' || value === 'light' || value === 'midtone' || value === 'mixed';
}

/** Adaptive paint shares the header's section-tracking frame and cleanup lifecycle. */
export function createAdaptiveHeaderSync(header: HTMLElement, requestSync: () => void, signal: AbortSignal) {
  const visual = header.querySelector<HTMLElement>('[data-wordmark]');
  const logo = visual?.closest<HTMLAnchorElement>('a');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const reducedTransparency = matchMedia('(prefers-reduced-transparency: reduce)');
  const forcedColors = matchMedia('(forced-colors: active)');
  const colorScheme = matchMedia('(prefers-color-scheme: light)');

  let lastGlassState: HeaderGlassState | undefined;
  let lastInk = '';
  let lastClip = '';

  const clearSplit = () => {
    if (!logo || !lastClip) return;
    delete logo.dataset.wordmarkSplit;
    logo.style.removeProperty('--logo-split-clip');
    logo.style.removeProperty('--logo-split-ink');
    lastClip = '';
    lastInk = '';
  };

  const sync = (navRect: DOMRect) => {
    const headerRect = header.getBoundingClientRect();
    // The drawer has its own dense CSS state. Only the fixed primary rail determines
    // the scroll tier, so opening a drawer cannot leave a stale busy-media state.
    const band = {
      left: headerRect.left,
      right: headerRect.right,
      top: navRect.top,
      bottom: navRect.bottom + 1,
      width: headerRect.width,
      height: navRect.height + 1,
    };
    const canSplit = !!logo && !!visual && !reducedMotion.matches && !reducedTransparency.matches && !forcedColors.matches;
    let dense = false;
    let wordmarkRect: DOMRect | undefined;
    const surfaces: { rect: DOMRect; polarity: SurfacePolarity }[] = [];

    // Markers can mount dynamically (e.g. Skills). Inspect their current bounds
    // once; don't collect dense rectangles only to repeat the same intersection test.
    for (const node of document.querySelectorAll<HTMLElement>(DENSE_SURFACE_SELECTOR)) {
      const rect = node.getBoundingClientRect();
      if (!rectsOverlap(band, rect)) continue;
      dense = true;
      if (!canSplit || !visual) break;
      const polarity = node.dataset.wordmarkSurface;
      if (!isSurfacePolarity(polarity)) continue;
      wordmarkRect ??= visual.getBoundingClientRect();
      if (rectsOverlap(wordmarkRect, rect)) surfaces.push({ rect, polarity });
    }

    const nextGlassState = resolveHeaderGlassState(window.scrollY, dense);
    if (nextGlassState !== lastGlassState) {
      header.dataset.glassState = nextGlassState;
      lastGlassState = nextGlassState;
    }

    if (!logo || !wordmarkRect || !surfaces.length) {
      clearSplit();
      return;
    }

    const headerGlass = parseCssColor(getComputedStyle(header).backgroundColor);
    if (!headerGlass || headerGlass[3] >= 0.98) {
      clearSplit();
      return;
    }

    // The base wordmark uses the theme's ink token. Hover/focus may temporarily
    // paint accent ink, so never use that transient color as the split baseline.
    const theme = document.documentElement.dataset.theme;
    const isLightTheme = theme === 'light' || (!theme && colorScheme.matches);
    const next = resolveWordmarkSplit({
      wordmarkRect,
      baseInk: isLightTheme ? WORDMARK_DARK_INK : WORDMARK_LIGHT_INK,
      headerGlass,
      surfaces,
    });

    if (!next.active) {
      clearSplit();
      return;
    }

    if (next.ink !== lastInk) {
      logo.style.setProperty('--logo-split-ink', next.ink);
      lastInk = next.ink;
    }
    if (next.clip !== lastClip) {
      logo.style.setProperty('--logo-split-clip', next.clip);
      if (!lastClip) logo.dataset.wordmarkSplit = 'active';
      lastClip = next.clip;
    }
  };

  // All Skills mounts on intent, while the Core artwork remains in the hidden deck.
  // A scoped observer refreshes paint even if the view changes without a scroll.
  const skills = document.querySelector('#skills [data-skill-toolbar]')?.parentElement;
  const viewObserver = skills ? new MutationObserver(requestSync) : null;
  if (skills && viewObserver) {
    viewObserver.observe(skills, { childList: true });
  }

  window.addEventListener('portfolio-theme-change', requestSync, { signal });
  header.addEventListener('transitionend', (event) => {
    if (event.target === header && event.propertyName === 'background-color') requestSync();
  }, { signal });
  for (const media of [reducedMotion, reducedTransparency, forcedColors, colorScheme]) {
    media.addEventListener('change', requestSync, { signal });
  }
  signal.addEventListener('abort', () => {
    viewObserver?.disconnect();
    clearSplit();
    delete header.dataset.glassState;
  }, { once: true });
  return sync;
}
