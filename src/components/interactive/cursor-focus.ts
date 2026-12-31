import { publishFocusRevealPose } from './cursor-reveal.ts';
import { createFocusMotion, type FocusTarget } from './elastic-motion.ts';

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

function isFocusControl(el: EventTarget | null): el is HTMLElement | SVGElement {
  return (el instanceof HTMLElement || el instanceof SVGElement) &&
    el !== document.body && el !== document.documentElement &&
    el.isConnected && !el.closest('[inert]');
}

/** An indicator must cover the actual control, not merely have a visible layer. */
export function coversControlBox(
  pose: { x: number; y: number; width: number; height: number },
  target: Pick<FocusTarget, 'cx' | 'cy' | 'width' | 'height'>,
  scale = 1,
) {
  return Math.abs(pose.x - target.cx) + target.width / 2 <= pose.width * scale / 2 &&
    Math.abs(pose.y - target.cy) + target.height / 2 <= pose.height * scale / 2;
}

// Interactive artwork may need DOM focus for typing and dragging without any
// full-surface inversion. Only a trusted Tab arrival qualifies for its wrapper.
function requiresTabArrival(el: Element) {
  return el.hasAttribute('data-focus-goo-tab-only');
}

const FOCUS_KEYS = new Set(['Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown', 'Enter', ' ', 'Escape']);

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
  getCoveredPointerControl: () => Element | null,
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
  let sampledActive: Element | null = null;
  let windowBlurred = false;
  // A key can confer ownership only on a focus transition it actually causes.
  // Keyboard-origin visibility survives pointer travel; Tab-only artwork also
  // retains confirmed ownership until actual focus leaves it.
  let navigationKey: string | null = null;
  let keyboardFocus: HTMLElement | SVGElement | null = null;
  let pendingKeyboardTarget: HTMLElement | SVGElement | null = null;
  let transferredKeyboardFocus: HTMLElement | SVGElement | null = null;
  let pointerX = NaN;
  let pointerY = NaN;
  let lastWidth = -1;
  let lastHeight = -1;
  let lastRadius = -1;
  let lastX = NaN;
  let lastY = NaN;
  let lastScale = 1;
  let lastOpacity = '';
  let lastUnderNav: boolean | null = null;
  let notifiedEl: HTMLElement | SVGElement | null = null;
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

  const root = document.documentElement;
  root.dataset.focusGooReady = 'true';

  function setCoverage(covered: boolean) {
    if (covered) {
      if (root.dataset.focusGoo !== 'true') root.dataset.focusGoo = 'true';
    } else if (root.dataset.focusGoo !== undefined) {
      delete root.dataset.focusGoo;
    }
  }

  function setKeyboardFocus(el: HTMLElement | SVGElement | null) {
    if (keyboardFocus === el) return;
    keyboardFocus?.removeAttribute('data-focus-goo-keyboard');
    keyboardFocus = el;
    keyboardFocus?.setAttribute('data-focus-goo-keyboard', '');
  }

  function clearKeyboardTransition() {
    navigationKey = null;
    pendingKeyboardTarget = null;
    transferredKeyboardFocus = null;
  }

  function wake() {
    if (!frame && !document.hidden && !windowBlurred) frame = requestAnimationFrame(render);
  }

  function invalidate() {
    // A hidden focus layer can claim coverage only while the pointer covers
    // the same control. Restore its fallback before the next frame if it stops.
    if (focusLayer.hidden && root.dataset.focusGoo === 'true' &&
        !isSameControl(getCoveredPointerControl(), document.activeElement)) {
      setCoverage(false);
    }
    dirty = true;
    wake();
  }

  function hide(coveredByPointer = false) {
    setCoverage(coveredByPointer);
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
    const activeEl = document.activeElement;
    // Removing a focused node may not dispatch focusout. Reconcile ownership
    // with actual DOM focus before using any cached geometry.
    if (keyboardFocus && (keyboardFocus !== activeEl || !keyboardFocus.isConnected)) {
      setKeyboardFocus(null);
      dirty = true;
    }
    if (isSameControl(getWrappedPointerControl(), activeEl)) {
      dirty = false;
      cached = null;
      syncObserved(null);
      return true;
    }
    if (dirty || sampledActive !== activeEl || (observedEl && !observedEl.isConnected)) {
      dirty = false;
      sampledActive = activeEl;
      const focusEl = isFocusControl(activeEl) &&
        (activeEl === keyboardFocus || (!requiresTabArrival(activeEl) && activeEl.matches(':focus-visible'))) ? activeEl : null;
      cached = focusEl ? getFocusTarget(focusEl) : null;
      // Keep observing a temporarily zero-sized focused control so that layout
      // recovery can wake the wrapper without requiring another focus event.
      syncObserved(focusEl);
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
    const reason: FocusChangeReason = overrideReason ??
      (nextEl && nextEl === pendingKeyboardTarget ? 'keyboard' : 'sync');
    pendingKeyboardTarget = null;
    if (nextEl === notifiedEl && reason !== 'keyboard') return;
    notifiedEl = nextEl;
    onSanctuaryChange?.(reason);
  }

  function render(time: number) {
    frame = 0;
    if (document.hidden || windowBlurred) return;
    if (refreshCached()) {
      motion.reset();
      hide(isSameControl(getCoveredPointerControl(), document.activeElement));
      notifyIfChanged(null);
      return;
    }
    const current = buildSanctuary();
    const animating = hasRunningAnimation(observedEl);
    const moving = motion.advance(cached, time);
    const { pose } = motion;

    if (pose.opacity <= 0) {
      hide();
      if (moving || animating) {
        if (animating) dirty = true;
        wake();
      }
      notifyIfChanged(null);
      return;
    }

    if (current && !current.inView) {
      motion.pause();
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
    if (focusLayer.hidden || opacity !== lastOpacity) {
      lastOpacity = opacity;
      focusLayer.style.opacity = opacity;
    }
    if (focusLayer.hidden) focusLayer.hidden = false;
    setCoverage(!!current && !!cached && pose.opacity === 1 && coversControlBox(pose, cached, pose.scale));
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

  function suspend(reason?: FocusChangeReason) {
    clearKeyboardTransition();
    if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    cached = null;
    syncObserved(null);
    motion.reset();
    hide();
    notifyIfChanged(null, reason);
  }

  function onVisibility() {
    if (document.hidden) suspend();
    else invalidate();
  }

  function invalidateIfActive() {
    if (observedEl || motion.pose.opacity > 0) invalidate();
  }

  function onFocusIn() {
    const active = document.activeElement;
    const control = isFocusControl(active);
    const tabOnly = control && requiresTabArrival(active);
    const fromKeyboard = control && navigationKey !== null && (!tabOnly || navigationKey === 'Tab') &&
      !windowBlurred && !document.hidden;
    navigationKey = null;
    // Repeated focusin or a script transfer from a confirmed keyboard target
    // may preserve visibility; Tab-only artwork never inherits a transfer.
    setKeyboardFocus(control &&
      (fromKeyboard || active === keyboardFocus || (!tabOnly && active === transferredKeyboardFocus)) ? active : null);
    transferredKeyboardFocus = null;
    pendingKeyboardTarget = fromKeyboard ? active : active === pendingKeyboardTarget ? pendingKeyboardTarget : null;
    setCoverage(false);
    invalidate();
  }

  function onFocusOut(event: FocusEvent) {
    // Tab-only artwork owns its wrapper for this focus tenure, not as a
    // transferable input mode (a pointer click may now leave it).
    transferredKeyboardFocus = keyboardFocus && !requiresTabArrival(keyboardFocus) &&
      isFocusControl(event.relatedTarget) && !requiresTabArrival(event.relatedTarget) ? event.relatedTarget : null;
    // Coalesced transfers before the next paint are still the same unconsumed
    // keyboard transition; transfers after notification are ordinary syncs.
    pendingKeyboardTarget = pendingKeyboardTarget === keyboardFocus ? transferredKeyboardFocus : null;
    setKeyboardFocus(null);
    setCoverage(false);
    invalidate();
  }

  function onPointerMove(event: PointerEvent) {
    if (event.clientX === pointerX && event.clientY === pointerY) return;
    pointerX = event.clientX;
    pointerY = event.clientY;
    clearKeyboardTransition();
  }

  function onPointerDown(event: PointerEvent) {
    pointerX = event.clientX;
    pointerY = event.clientY;
    clearKeyboardTransition();
    // Clicking or dragging an already Tab-focused artwork does not change its
    // focus tenure. Actual focusout (including a click elsewhere) releases it.
    if (keyboardFocus && keyboardFocus === document.activeElement && requiresTabArrival(keyboardFocus)) return;
    setKeyboardFocus(null);
    setCoverage(false);
    invalidate();
  }

  function onWindowBlur() {
    windowBlurred = true;
    suspend('blur');
  }

  function onWindowFocus() {
    if (!windowBlurred) return;
    windowBlurred = false;
    // Restoring window focus re-syncs any focused control without treating it as a fresh Tab press.
    clearKeyboardTransition();
    invalidate();
  }

  function onKeyDown(event: KeyboardEvent) {
    navigationKey = event.isTrusted && !event.metaKey && !event.ctrlKey &&
      (event.key === 'Tab' || (!event.altKey && FOCUS_KEYS.has(event.key))) ? event.key : null;
    // Native :focus-visible may change without a focusin (e.g. keyboard input
    // on an already focused radio). Re-read it but do not manufacture ownership.
    invalidate();
  }

  function onKeyUp(event: KeyboardEvent) {
    if (event.key === navigationKey) navigationKey = null;
    if (isFocusControl(document.activeElement)) invalidate();
  }

  function onMotionEvent(event: Event) {
    if (observedEl && event.target instanceof Node && event.target.contains(observedEl)) {
      invalidate();
    }
  }

  document.addEventListener('focusin', onFocusIn, options);
  document.addEventListener('focusout', onFocusOut, options);
  document.addEventListener('pointermove', onPointerMove, options);
  document.addEventListener('pointerdown', onPointerDown, options);
  document.addEventListener('keydown', onKeyDown, options);
  document.addEventListener('keyup', onKeyUp, options);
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
    clearKeyboardTransition();
    setKeyboardFocus(null);
    delete root.dataset.focusGooReady;
    hide();
  };
  return { stop, invalidate, getSanctuary, pulse };
}
