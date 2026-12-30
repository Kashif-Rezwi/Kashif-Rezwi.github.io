import { publishFocusRevealPose } from './cursor-reveal';
import { createFocusMotion, type FocusTarget } from './elastic-motion';

export interface FocusOrigin {
  cx: number;
  cy: number;
  width: number;
  height: number;
  radius: number;
  onNav: boolean;
}

export interface FocusSanctuary extends FocusOrigin {
  inView: boolean;
  el: HTMLElement | SVGElement;
}

export type FocusChangeReason = 'keyboard' | 'blur' | 'sync';

export interface FocusBridge {
  getSanctuary: () => FocusSanctuary | null;
  pulse: (strength: number) => void;
}

export function getControlRect(control: HTMLElement | SVGElement) {
  const rect = control.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  // Nanodes' branding link uses a taller 44px touch box above its bottom-aligned visual pill.
  const pillHeight = control instanceof HTMLElement && control.classList.contains('nanodes-branding')
    ? parseFloat(getComputedStyle(control, '::before').height)
    : 0;
  const height = pillHeight > 0 && pillHeight < rect.height ? pillHeight : rect.height;
  return {
    cx: rect.left + rect.width / 2,
    cy: rect.bottom - height / 2,
    width: rect.width,
    height,
  };
}

export function isSameControl(pointerControl: Element | null, focusEl: Element | null) {
  if (!pointerControl || !focusEl) return false;
  return (
    pointerControl === focusEl ||
    (pointerControl instanceof HTMLLabelElement && pointerControl.control === focusEl)
  );
}

function isFocusVisible(el: Element | null): el is HTMLElement | SVGElement {
  if (!(el instanceof HTMLElement || el instanceof SVGElement) || !el.isConnected || el.closest('[inert]')) {
    return false;
  }
  try {
    return el.matches(':focus-visible');
  } catch {
    return false;
  }
}

/** Match concentric pill radii for capsule controls while keeping rectangular controls crisp. */
export function resolveWrapRadius(el: Element, height: number, pad: number, fallback: number) {
  const corner = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
  return corner >= height * 0.45 ? height / 2 + pad : fallback;
}

function getFocusTarget(el: HTMLElement | SVGElement): FocusTarget | null {
  const rect = getControlRect(el);
  if (!rect) return null;
  const stackRow = !!el.closest('[data-stack-list]');
  const labControl = !!el.closest('[data-cursor-lab]');
  const largeSurface =
    el instanceof HTMLCanvasElement ||
    el.hasAttribute('data-kit-surface') ||
    (rect.width >= 380 && rect.height >= 120);
  const pad = stackRow || labControl || largeSurface ? 2 : 8;
  const radius = stackRow ? 8 : resolveWrapRadius(el, rect.height, pad, labControl ? 10 : 12);
  return { cx: rect.cx, cy: rect.cy, width: rect.width, height: rect.height, radius, pad };
}

function hasRunningAnimation(el: Element | null) {
  for (let cur: Element | null = el; cur && cur !== document.documentElement; cur = cur.parentElement) {
    if (cur.getAnimations?.().some(anim => anim.playState === 'running')) return true;
  }
  return false;
}

export function trackFocus(
  focusLayer: HTMLElement,
  getWrappedPointerControl: () => Element | null,
  onSanctuaryChange?: (reason: FocusChangeReason) => void,
) {
  const controller = new AbortController();
  const options = { signal: controller.signal, passive: true, capture: true };
  const observer = new ResizeObserver(invalidate);
  const motion = createFocusMotion();
  let observedEl: HTMLElement | SVGElement | null = null;
  let dirty = true;
  let frame = 0;
  let cached: FocusTarget | null = null;
  let windowBlurred = false;
  let hadKeyInput = false;
  let pendingKeyboardFocus = false;
  let lastWidth = -1;
  let lastHeight = -1;
  let lastRadius = -1;
  let lastX = NaN;
  let lastY = NaN;
  let lastScale = 1;
  let lastOpacity = '';
  let lastUnderNav: boolean | null = null;
  let notifiedEl: HTMLElement | SVGElement | null = null;
  let notifiedInView = false;
  const sanctuary: FocusSanctuary = {
    cx: 0,
    cy: 0,
    width: 0,
    height: 0,
    radius: 12,
    inView: false,
    onNav: false,
    el: focusLayer,
  };

  document.documentElement.dataset.focusGoo = 'true';

  function wake() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(render);
  }

  function invalidate() {
    dirty = true;
    wake();
  }

  function hide() {
    if (!focusLayer.hidden) focusLayer.hidden = true;
    lastX = lastY = NaN;
    lastScale = 1;
    lastWidth = lastHeight = lastRadius = -1;
    lastOpacity = '';
    lastUnderNav = null;
    delete focusLayer.dataset.underNav;
    publishFocusRevealPose(false, 0, 0, 0, 0, 12, 0, null);
  }

  function syncObserved(el: HTMLElement | SVGElement | null) {
    if (observedEl === el) return;
    observer.disconnect();
    observedEl = el;
    if (el) observer.observe(el);
  }

  function refreshCached() {
    if (windowBlurred) {
      dirty = false;
      cached = null;
      syncObserved(null);
      return false;
    }
    const activeEl = document.activeElement;
    if (isSameControl(getWrappedPointerControl(), activeEl)) {
      dirty = false;
      cached = null;
      syncObserved(null);
      return true;
    }
    if (dirty || (observedEl && !observedEl.isConnected)) {
      dirty = false;
      const focusEl = isFocusVisible(activeEl) ? activeEl : null;
      cached = focusEl ? getFocusTarget(focusEl) : null;
      syncObserved(cached ? focusEl : null);
    }
    return false;
  }

  function buildSanctuary(): FocusSanctuary | null {
    if (!cached || !observedEl || !observedEl.isConnected) return null;
    const pad = (cached.pad ?? 8) * 2;
    const width = cached.width + pad;
    const height = cached.height + pad;
    const inView =
      cached.cy + height / 2 > 0 &&
      cached.cy - height / 2 < window.innerHeight &&
      cached.cx + width / 2 > 0 &&
      cached.cx - width / 2 < window.innerWidth;
    sanctuary.cx = cached.cx;
    sanctuary.cy = cached.cy;
    sanctuary.width = width;
    sanctuary.height = height;
    sanctuary.radius = cached.radius ?? 12;
    sanctuary.inView = inView;
    sanctuary.onNav = !!observedEl.closest('#site-header, [data-cursor-lab]');
    sanctuary.el = observedEl;
    return sanctuary;
  }

  function getSanctuary() {
    if (document.hidden || windowBlurred) return null;
    if (refreshCached()) return null;
    return buildSanctuary();
  }

  function pulse(strength: number) {
    if (!observedEl || motion.pose.opacity <= 0) return;
    motion.pulse(strength);
    wake();
  }

  function notifyIfChanged(current: FocusSanctuary | null, overrideReason?: FocusChangeReason) {
    const nextEl = current && current.inView ? current.el : null;
    const nextInView = !!(current && current.inView);
    if (nextEl === notifiedEl && nextInView === notifiedInView) {
      if (!nextEl) pendingKeyboardFocus = false;
      return;
    }
    const reason: FocusChangeReason = overrideReason ?? (nextEl && pendingKeyboardFocus ? 'keyboard' : 'sync');
    pendingKeyboardFocus = false;
    notifiedEl = nextEl;
    notifiedInView = nextInView;
    onSanctuaryChange?.(reason);
  }

  function render(time: number) {
    frame = 0;
    if (document.hidden) return;
    if (refreshCached()) {
      motion.reset();
      hide();
      notifyIfChanged(null);
      return;
    }
    const current = buildSanctuary();
    const animating = hasRunningAnimation(observedEl);
    const moving = motion.advance(cached, time);
    const { pose } = motion;

    if (pose.opacity <= 0) {
      hide();
      if (!cached) {
        syncObserved(null);
      } else if (moving || animating) {
        if (animating) dirty = true;
        wake();
      }
      notifyIfChanged(null);
      return;
    }

    if (current && !current.inView) {
      hide();
      notifyIfChanged(current);
      return;
    }

    // Preserve the active stacking plane while fading out so blurred page focus never flashes over the navbar.
    if (current) {
      const underNav = !current.onNav;
      if (lastUnderNav !== underNav) {
        lastUnderNav = underNav;
        if (underNav) focusLayer.dataset.underNav = 'true';
        else delete focusLayer.dataset.underNav;
      }
    }

    if (focusLayer.hidden || lastWidth !== pose.width) {
      lastWidth = pose.width;
      focusLayer.style.width = `${pose.width}px`;
    }
    if (focusLayer.hidden || lastHeight !== pose.height) {
      lastHeight = pose.height;
      focusLayer.style.height = `${pose.height}px`;
    }
    if (focusLayer.hidden || lastRadius !== pose.radius) {
      lastRadius = pose.radius;
      focusLayer.style.borderRadius = `${pose.radius}px`;
    }
    if (focusLayer.hidden || lastX !== pose.x || lastY !== pose.y || lastScale !== pose.scale) {
      lastX = pose.x;
      lastY = pose.y;
      lastScale = pose.scale;
      focusLayer.style.transform = pose.scale !== 1
        ? `translate3d(${pose.x}px, ${pose.y}px, 0) translate(-50%, -50%) scale(${pose.scale.toFixed(4)})`
        : `translate3d(${pose.x}px, ${pose.y}px, 0) translate(-50%, -50%)`;
    }
    const opacity = pose.opacity < 0.999 ? pose.opacity.toFixed(3) : '';
    if (opacity !== lastOpacity) {
      lastOpacity = opacity;
      focusLayer.style.opacity = opacity;
    }
    if (focusLayer.hidden) focusLayer.hidden = false;
    publishFocusRevealPose(
      true,
      pose.x,
      pose.y,
      pose.width * pose.scale,
      pose.height * pose.scale,
      pose.radius * pose.scale,
      pose.opacity,
      observedEl,
    );

    notifyIfChanged(current);

    if (animating) dirty = true;
    if (moving || animating) wake();
  }

  function onVisibility() {
    if (document.hidden) {
      hadKeyInput = false;
      pendingKeyboardFocus = false;
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      return;
    }
    invalidate();
  }

  function invalidateIfActive() {
    if (observedEl || motion.pose.opacity > 0) invalidate();
  }

  function onFocusIn() {
    windowBlurred = false;
    pendingKeyboardFocus = hadKeyInput;
    invalidate();
  }

  function onFocusOut() {
    pendingKeyboardFocus = false;
    invalidate();
  }

  function onPointerDown() {
    windowBlurred = false;
    hadKeyInput = false;
    pendingKeyboardFocus = false;
    invalidateIfActive();
  }

  function onWindowBlur() {
    windowBlurred = true;
    hadKeyInput = false;
    pendingKeyboardFocus = false;
    cached = null;
    syncObserved(null);
    motion.reset();
    hide();
    notifyIfChanged(null, 'blur');
  }

  function onWindowFocus() {
    if (!windowBlurred) return;
    windowBlurred = false;
    // Restoring window focus re-syncs any focused control without treating it as a fresh Tab press.
    hadKeyInput = false;
    pendingKeyboardFocus = false;
    invalidate();
  }

  function onKeyDown(event: KeyboardEvent) {
    windowBlurred = false;
    if (event.key === 'Tab' || (!event.metaKey && !event.ctrlKey && !event.altKey)) {
      hadKeyInput = true;
    }
    const active = document.activeElement;
    if (observedEl || motion.pose.opacity > 0 || (active && active !== document.body && active !== document.documentElement)) {
      invalidate();
    }
  }

  function onMotionEvent(event: Event) {
    if (observedEl && event.target instanceof Node && event.target.contains(observedEl)) {
      invalidate();
    }
  }

  document.addEventListener('focusin', onFocusIn, options);
  document.addEventListener('focusout', onFocusOut, options);
  document.addEventListener('pointerdown', onPointerDown, options);
  document.addEventListener('keydown', onKeyDown, options);
  document.addEventListener('click', invalidateIfActive, options);
  document.addEventListener('scroll', invalidateIfActive, options);
  document.addEventListener('transitionrun', onMotionEvent, options);
  document.addEventListener('transitionend', onMotionEvent, options);
  document.addEventListener('transitioncancel', onMotionEvent, options);
  document.addEventListener('animationstart', onMotionEvent, options);
  document.addEventListener('animationend', onMotionEvent, options);
  document.addEventListener('animationcancel', onMotionEvent, options);
  document.addEventListener('visibilitychange', onVisibility, options);
  window.addEventListener('blur', onWindowBlur, { signal: controller.signal });
  window.addEventListener('focus', onWindowFocus, { signal: controller.signal });
  window.addEventListener('resize', invalidateIfActive, options);
  window.addEventListener('hashchange', invalidate, options);
  window.addEventListener('popstate', invalidate, options);
  invalidate();

  const stop = () => {
    controller.abort();
    cancelAnimationFrame(frame);
    observer.disconnect();
    motion.reset();
    notifiedEl = null;
    notifiedInView = false;
    delete document.documentElement.dataset.focusGoo;
    hide();
  };
  return { stop, invalidate, getSanctuary, pulse };
}
