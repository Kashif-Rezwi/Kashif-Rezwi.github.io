import { expect, type Locator, type Page } from '@playwright/test';

type BrowserName = 'chromium' | 'firefox' | 'webkit';

/** WebKit needs the full keyboard-access shortcut to include links on macOS. */
export function tabKey(browserName: BrowserName, backwards = false) {
  return `${browserName === 'webkit' ? 'Alt+' : ''}${backwards ? 'Shift+' : ''}Tab`;
}

/** Position keyboard navigation deliberately; only a trusted Tab may focus the destination. */
export async function tabFrom(page: Page, from: Locator, to: Locator, browserName: BrowserName, backwards = false) {
  await from.focus();
  await expect(from).toBeFocused();
  await page.keyboard.press(tabKey(browserName, backwards));
  await expect(to).toBeFocused();
  await expect(to).toHaveAttribute('data-focus-goo-keyboard', '');
}

export async function cursorCapabilities(page: Page) {
  return page.evaluate(() => {
    const focus = !!window.ResizeObserver &&
      (CSS.supports('backdrop-filter', 'invert(1)') || CSS.supports('-webkit-backdrop-filter', 'invert(1)')) &&
      matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)').matches;
    return {
      focus,
      pointer: focus && matchMedia('(width > 768px) and (hover: hover) and (pointer: fine)').matches,
    };
  });
}

/** Read the first rendered box in the browser, not after a potentially delayed Node assertion. */
export async function firstVisibleBox(layer: Locator, activate: () => Promise<void>) {
  await expect(layer).toBeHidden();
  await expect(layer).toHaveAttribute('hidden', '');
  const observation = await layer.evaluateHandle(el => {
    const state: { box: { x: number; y: number; width: number; height: number } | null } = { box: null };
    const observer = new MutationObserver(() => {
      if (el.hasAttribute('hidden')) return;
      const { x, y, width, height } = el.getBoundingClientRect();
      state.box = { x, y, width, height };
      observer.disconnect();
    });
    observer.observe(el, { attributes: true, attributeFilter: ['hidden'] });
    return { state, observer };
  });
  try {
    await activate();
    await expect(layer).toBeVisible();
    const box = await observation.evaluate(({ state }) => state.box);
    expect(box, 'first revealed cursor geometry must be captured').not.toBeNull();
    if (!box) throw new Error('Cursor was not painted from the hidden state');
    return box;
  } finally {
    await observation.evaluate(({ observer }) => observer.disconnect());
    await observation.dispose();
  }
}

/** Sample the target and animated wrapper in the same rendering task. */
export function focusWrapGeometry(target: Locator) {
  return target.evaluate(el => {
    const layer = el.ownerDocument.querySelector<HTMLElement>('body > [data-cursor-layer="focus"]');
    if (!layer || layer.hidden) return null;
    const target = el.getBoundingClientRect();
    const wrapper = layer.getBoundingClientRect();
    if (!target.width || !target.height || !wrapper.width || !wrapper.height) return null;
    const box = ({ x, y, width, height }: DOMRect) => ({ x, y, width, height });
    return { target: box(target), wrapper: box(wrapper) };
  });
}

/** Capture the first real focus event before the wrapper's next animation frame. */
export async function firstFocusPaint(page: Page, activate: () => Promise<void>) {
  const observation = await page.evaluateHandle(() => {
    const state: { paint: { outline: string; covered: boolean } | null } = { paint: null };
    const controller = new AbortController();
    document.addEventListener('focusin', event => {
      if (!(event.target instanceof Element)) return;
      state.paint = {
        outline: getComputedStyle(event.target).outlineStyle,
        covered: document.documentElement.dataset.focusGoo === 'true',
      };
    }, { once: true, signal: controller.signal });
    return { state, controller };
  });
  try {
    await activate();
    return await observation.evaluate(({ state }) => state.paint);
  } finally {
    await observation.evaluate(({ controller }) => controller.abort());
    await observation.dispose();
  }
}

/** Observe the actual media-query change, rather than guessing how many frames it takes. */
export async function changeMediaQuery(page: Page, query: string, change: () => Promise<void>, expected: boolean) {
  const pending = await page.evaluateHandle(query => {
    const media = matchMedia(query);
    const controller = new AbortController();
    const changed = new Promise<boolean>(resolve => {
      media.addEventListener('change', event => resolve(event.matches), { once: true, signal: controller.signal });
    });
    return { changed, controller };
  }, query);
  try {
    await change();
    expect(await pending.evaluate(({ changed }) => changed), `media query ${query}`).toBe(expected);
  } finally {
    await pending.evaluate(({ controller }) => controller.abort());
    await pending.dispose();
  }
}
