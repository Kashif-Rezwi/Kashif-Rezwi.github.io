'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { CURSOR_ELIGIBLE_MEDIA, FOCUS_ELIGIBLE_MEDIA, getCursorMagnet } from './cursor-magnet';
import {
  FLUID_BOX_SIZE,
  createCursorMotion,
  createFocusMotion,
  elasticTail,
  type CursorTarget,
  type FocusTarget,
} from './elastic-motion';
import styles from './ElasticCursor.module.css';

const NATIVE_ONLY = '[data-cursor="off"], .skip-link, :disabled, [aria-disabled="true"], [inert], textarea, select, [contenteditable]:not([contenteditable="false"])';
const FREE_ONLY = 'canvas, [data-cap-id], [data-cursor="free"]';
const CONTROL_SELECTOR = 'a[href], button, input, [data-cursor]';
const BUTTON_INPUT_TYPES = new Set(['button', 'submit', 'reset', 'checkbox', 'radio']);
const RELEASE_MS = 700;
const RELEASE_PERIOD = 0.35;

function getControlRect(control: HTMLElement | SVGElement) {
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

function getTarget(hit: Element | null) {
  if (!hit || hit.closest(NATIVE_ONLY)) return 'off';
  if (hit.closest(FREE_ONLY)) return null;
  const control = hit.closest<HTMLElement>(CONTROL_SELECTOR);
  if (control instanceof HTMLInputElement && !BUTTON_INPUT_TYPES.has(control.type)) {
    return 'off';
  }
  if (!control) return null;
  const mode = control.dataset.cursor;
  const compactOrb = mode === 'orb' || mode === 'orb-magnetic';
  const rect = getControlRect(control);
  if (!rect) return null;
  if (!compactOrb && (rect.width > 240 || rect.height > 64 || control.getClientRects().length > 1)) {
    return null;
  }
  const visual = mode === 'magnetic' || mode === 'orb-magnetic'
    ? control.querySelector<HTMLElement | SVGElement>(':scope > [data-cursor-visual], :scope > svg')
    : null;
  const bounds: CursorTarget = {
    cx: rect.cx, cy: rect.cy,
    width: rect.width, height: rect.height, magnetic: !!visual, compactOrb,
  };
  return { control, bounds, visual };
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

function getFocusTarget(el: HTMLElement | SVGElement): FocusTarget | null {
  const rect = getControlRect(el);
  if (!rect) return null;
  const compactRow = !!el.closest('[data-stack-list]');
  const largeSurface =
    el instanceof HTMLCanvasElement ||
    el.hasAttribute('data-kit-surface') ||
    (rect.width >= 380 && rect.height >= 120);
  const pad = compactRow || largeSurface ? 2 : 8;
  const corner = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
  const radius = compactRow ? 8 : corner >= rect.height * 0.45 ? rect.height / 2 + pad : 12;
  return { cx: rect.cx, cy: rect.cy, width: rect.width, height: rect.height, radius, pad };
}

function isSameControl(pointerControl: Element | null, focusEl: Element | null) {
  if (!pointerControl || !focusEl) return false;
  return (
    pointerControl === focusEl ||
    (pointerControl instanceof HTMLLabelElement && pointerControl.control === focusEl)
  );
}

function hasRunningAnimation(el: Element | null) {
  for (let cur: Element | null = el; cur && cur !== document.documentElement; cur = cur.parentElement) {
    if (cur.getAnimations?.().some(anim => anim.playState === 'running')) return true;
  }
  return false;
}

function trackFocus(
  focusLayer: HTMLElement,
  getWrappedPointerControl: () => Element | null,
) {
  const controller = new AbortController();
  const options = { signal: controller.signal, passive: true, capture: true };
  const observer = new ResizeObserver(invalidate);
  const motion = createFocusMotion();
  let observedEl: HTMLElement | SVGElement | null = null;
  let dirty = true;
  let frame = 0;
  let cached: FocusTarget | null = null;
  let lastWidth = -1;
  let lastHeight = -1;
  let lastRadius = -1;
  let lastX = NaN;
  let lastY = NaN;
  let lastOpacity = '';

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
    lastWidth = lastHeight = lastRadius = -1;
    lastOpacity = '';
  }

  function syncObserved(el: HTMLElement | SVGElement | null) {
    if (observedEl === el) return;
    observer.disconnect();
    observedEl = el;
    if (el) observer.observe(el);
  }

  function render(time: number) {
    frame = 0;
    if (document.hidden) return;
    const activeEl = document.activeElement;
    if (isSameControl(getWrappedPointerControl(), activeEl)) {
      syncObserved(null);
      cached = null;
      motion.reset();
      hide();
      return;
    }
    if (dirty || (observedEl && !observedEl.isConnected)) {
      dirty = false;
      const focusEl = isFocusVisible(activeEl) ? activeEl : null;
      cached = focusEl ? getFocusTarget(focusEl) : null;
      syncObserved(cached ? focusEl : null);
    }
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
      return;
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
    if (focusLayer.hidden || lastX !== pose.x || lastY !== pose.y) {
      lastX = pose.x;
      lastY = pose.y;
      focusLayer.style.transform = `translate3d(${pose.x}px, ${pose.y}px, 0) translate(-50%, -50%)`;
    }
    const opacity = pose.opacity < 0.999 ? pose.opacity.toFixed(3) : '';
    if (opacity !== lastOpacity) {
      lastOpacity = opacity;
      focusLayer.style.opacity = opacity;
    }
    if (focusLayer.hidden) focusLayer.hidden = false;

    if (animating) dirty = true;
    if (moving || animating) wake();
  }

  function onVisibility() {
    if (document.hidden) {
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

  function onKeyDown() {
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

  document.addEventListener('focusin', invalidate, options);
  document.addEventListener('focusout', invalidate, options);
  document.addEventListener('pointerdown', invalidateIfActive, options);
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
  window.addEventListener('resize', invalidateIfActive, options);
  window.addEventListener('hashchange', invalidate, options);
  window.addEventListener('popstate', invalidate, options);
  invalidate();

  const stop = () => {
    controller.abort();
    cancelAnimationFrame(frame);
    observer.disconnect();
    motion.reset();
    delete document.documentElement.dataset.focusGoo;
    hide();
  };
  return { stop, invalidate };
}

function trackPointer(
  blob: HTMLElement,
  invertPath: SVGPathElement,
  strokeSvg: SVGSVGElement,
  strokePath: SVGPathElement,
  dot: HTMLElement,
  onWrappedChange?: (control: Element | null) => void,
) {
  const controller = new AbortController();
  const options = { signal: controller.signal, passive: true, capture: true };
  const observer = new ResizeObserver(invalidate);
  const returning = new Map<HTMLElement | SVGElement, { x: number; y: number; start: number }>();
  let target: ReturnType<typeof getTarget> = null;
  let wrappedControl: Element | null = null;
  let motion: ReturnType<typeof createCursorMotion> | undefined;
  let frame = 0;
  let tracking = false;
  let away = false;
  let dragging = false;
  let dirty = true;
  let x = 0;
  let y = 0;
  let dotX = NaN;
  let dotY = NaN;
  let lastDotScale = '';
  let lastDotSize = '';
  let lastFluidMode: boolean | null = null;
  let lastFluidPath = '';
  let lastStrokeVisible = false;
  let lastStrokeOpacity = '';

  function isInsideViewport(px: number, py: number) {
    return px >= 0 && py >= 0 && px < window.innerWidth && py < window.innerHeight;
  }

  function clampToViewport() {
    x = Math.min(Math.max(x, 0), Math.max(0, window.innerWidth - 1));
    y = Math.min(Math.max(y, 0), Math.max(0, window.innerHeight - 1));
  }

  function wake() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  function invalidate() {
    dirty = true;
    getCursorMagnet()?.invalidate();
    if (tracking) wake();
  }

  function releaseVisual(visual: HTMLElement | SVGElement | null | undefined, time: number) {
    if (!visual) return;
    if (motion && (motion.pose.pullX || motion.pose.pullY)) {
      returning.set(visual, { x: motion.pose.pullX, y: motion.pose.pullY, start: time });
    } else {
      visual.style.translate = '';
    }
  }

  function syncWrappedControl(nextTarget: ReturnType<typeof getTarget>) {
    const next = nextTarget && nextTarget !== 'off' && !nextTarget.bounds.compactOrb
      ? nextTarget.control
      : null;
    if (next === wrappedControl) return;
    wrappedControl = next;
    onWrappedChange?.(next);
  }

  function clearTarget(time: number) {
    observer.disconnect();
    getCursorMagnet()?.release(time);
    const previous = target === 'off' ? null : target;
    target = null;
    syncWrappedControl(null);
    releaseVisual(previous?.visual, time);
    if (motion) {
      motion.pose.pullX = 0;
      motion.pose.pullY = 0;
    }
  }

  function measure(time: number) {
    dirty = false;
    const next = getTarget(document.elementFromPoint(x, y));
    const previous = target === 'off' ? null : target;
    const active = next === 'off' ? null : next;
    if (previous?.control !== active?.control) {
      observer.disconnect();
      if (active) observer.observe(active.control);
    }
    if (previous?.visual !== active?.visual) {
      // Re-entering an icon during spring-back resumes its current offset.
      motion ??= createCursorMotion(x, y, time);
      const { pose } = motion;
      releaseVisual(previous?.visual, time);
      const release = active?.visual && returning.get(active.visual);
      const tail = release ? elasticTail((time - release.start) / RELEASE_MS, RELEASE_PERIOD) : 0;
      pose.pullX = release ? release.x * tail : 0;
      pose.pullY = release ? release.y * tail : 0;
      if (active?.visual) returning.delete(active.visual);
    }
    target = next;
    syncWrappedControl(next);
  }

  function render(time: number) {
    frame = 0;
    const isTraveling = motion?.isTraveling() ?? false;
    if (away || isTraveling) {
      if (target) clearTarget(time);
      dirty = true;
    } else if (dirty || (target && target !== 'off' && !target.control.isConnected)) {
      // Read layout only on a boundary or layout change, before applying any writes.
      measure(time);
    }
    for (const [visual, release] of returning) {
      const progress = (time - release.start) / RELEASE_MS;
      const tail = elasticTail(progress, RELEASE_PERIOD);
      if (progress >= 1 || !visual.isConnected) {
        visual.style.translate = '';
        returning.delete(visual);
      } else {
        visual.style.translate = `${release.x * tail}px ${release.y * tail}px`;
      }
    }
    if (returning.size) wake();
    const magnet = away || isTraveling ? null : getCursorMagnet();
    if (target === 'off') {
      magnet?.release(time);
      if (motion) hide();
      return;
    }

    const mag = target
      ? (magnet?.evaluate(x, y, time, false), null)
      : (magnet?.evaluate(x, y, time, true) ?? null);
    motion ??= createCursorMotion(x, y, time);
    const { pose } = motion;
    const { x: bx, y: by, width, height, radius, pullX, pullY } = pose;
    const moving = motion.advance(x, y, time, target?.bounds ?? null, mag);
    if (isTraveling && !motion.isTraveling() && !away) {
      dirty = true;
      wake();
    }
    const hideBlob = pose.opacity <= 0;
    const showStroke = !hideBlob && pose.fluidActive;

    if (!hideBlob) {
      const modeSwitched = lastFluidMode !== pose.fluidActive;
      if (modeSwitched) {
        lastFluidMode = pose.fluidActive;
        blob.classList.toggle(styles.outerFluid, pose.fluidActive);
        if (pose.fluidActive) {
          blob.style.width = '';
          blob.style.height = '';
          blob.style.borderRadius = '';
        } else {
          invertPath.removeAttribute('d');
          lastFluidPath = '';
        }
      }

      if (pose.fluidActive) {
        if (pose.fluidPath !== lastFluidPath) {
          lastFluidPath = pose.fluidPath;
          invertPath.setAttribute('d', pose.fluidPath);
          strokePath.setAttribute('d', pose.fluidPath);
        }
      } else {
        if (modeSwitched || width !== pose.width) blob.style.width = `${pose.width}px`;
        if (modeSwitched || height !== pose.height) blob.style.height = `${pose.height}px`;
        if (modeSwitched || radius !== pose.radius) blob.style.borderRadius = `${pose.radius}px`;
      }

      if (blob.hidden || modeSwitched || bx !== pose.x || by !== pose.y) {
        const transform = `translate3d(${pose.x}px, ${pose.y}px, 0) translate(-50%, -50%)`;
        blob.style.transform = transform;
        if (pose.fluidActive) strokeSvg.style.transform = transform;
      }

      if (pose.fluidActive) {
        const strokeOp = pose.strokeOpacity < 0.999 ? pose.strokeOpacity.toFixed(3) : '';
        if (strokeOp !== lastStrokeOpacity) {
          lastStrokeOpacity = strokeOp;
          strokeSvg.style.opacity = strokeOp;
        }
      } else if (lastStrokeOpacity) {
        lastStrokeOpacity = '';
        strokeSvg.style.opacity = '';
      }
    } else if (lastStrokeOpacity) {
      lastStrokeOpacity = '';
      strokeSvg.style.opacity = '';
    }

    if (target?.visual && (pullX !== pose.pullX || pullY !== pose.pullY)) {
      target.visual.style.translate = pose.pullX || pose.pullY ? `${pose.pullX}px ${pose.pullY}px` : '';
    }
    const showDot = pose.dotOpacity > 0 && pose.dotScale > 0.04;
    if (showDot) {
      const grow = pose.dotScale > 1.004;
      const dotSize = grow ? `${(12 * pose.dotScale).toFixed(2)}px` : '';
      const dotScale = !grow && pose.dotScale < 0.999 ? pose.dotScale.toFixed(3) : '';
      if (dotSize !== lastDotSize) {
        lastDotSize = dotSize;
        dot.style.width = dotSize;
        dot.style.height = dotSize;
      }
      if (dot.hidden || dotX !== x || dotY !== y || dotScale !== lastDotScale) {
        dotX = x;
        dotY = y;
        lastDotScale = dotScale;
        dot.style.transform = dotScale
          ? `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${dotScale})`
          : `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      }
    } else if (lastDotSize) {
      lastDotSize = '';
      dot.style.width = '';
      dot.style.height = '';
    }
    if (blob.hidden !== hideBlob) blob.hidden = hideBlob;
    if (showStroke !== lastStrokeVisible) {
      lastStrokeVisible = showStroke;
      if (showStroke) strokeSvg.dataset.active = 'true';
      else delete strokeSvg.dataset.active;
    }
    if (dot.hidden !== !showDot) dot.hidden = !showDot;
    if (moving) wake();
  }

  function hide() {
    motion = undefined;
    dotX = dotY = NaN;
    lastDotScale = '';
    lastDotSize = '';
    lastFluidMode = null;
    lastFluidPath = '';
    lastStrokeVisible = false;
    lastStrokeOpacity = '';
    blob.hidden = dot.hidden = true;
    dot.style.width = dot.style.height = '';
    delete strokeSvg.dataset.active;
    blob.classList.remove(styles.outerFluid);
    blob.style.width = blob.style.height = blob.style.borderRadius = '';
    invertPath.removeAttribute('d');
    strokeSvg.style.opacity = '';
    strokePath.removeAttribute('d');
  }

  function reset() {
    dragging = false;
    away = false;
    if (!tracking) return;
    cancelAnimationFrame(frame);
    frame = 0;
    observer.disconnect();
    getCursorMagnet()?.release(performance.now());
    if (target && target !== 'off' && target.visual) target.visual.style.translate = '';
    for (const visual of returning.keys()) visual.style.translate = '';
    returning.clear();
    target = null;
    syncWrappedControl(null);
    tracking = false;
    dirty = true;
    hide();
  }

  function leave() {
    if (!tracking) return;
    clampToViewport();
    if (away) return;
    away = true;
    clearTarget(performance.now());
    if (!document.hidden) wake();
  }

  function visibility() {
    if (document.hidden) {
      leave();
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      return;
    }
    if (tracking) wake();
  }

  function resize() {
    if (away && tracking) clampToViewport();
    invalidate();
  }

  function move(event: PointerEvent) {
    if (event.pointerType !== 'mouse' || !event.isPrimary || event.buttons) {
      if (tracking) reset();
      dragging = event.pointerType === 'mouse' && !!event.buttons;
      return;
    }
    if (!isInsideViewport(event.clientX, event.clientY)) {
      leave();
      return;
    }
    dragging = false;
    if (!tracking) {
      tracking = true;
      away = false;
      x = event.clientX;
      y = event.clientY;
      dirty = true;
      wake();
      return;
    }
    x = event.clientX;
    y = event.clientY;
    if (away) {
      away = false;
      dirty = true;
      motion?.beginTravel(x, y);
      wake();
      return;
    }
    if (dirty || target !== 'off') wake();
  }

  document.addEventListener('pointermove', move, options);
  document.addEventListener('pointerover', invalidate, options);
  document.addEventListener('pointerdown', event => {
    if (tracking && event.pointerType !== 'mouse') reset();
  }, options);
  document.addEventListener('pointerup', event => {
    if (dragging) move(event);
  }, options);
  document.addEventListener('lostpointercapture', invalidate, options);
  document.addEventListener('pointercancel', reset, options);
  document.addEventListener('scroll', invalidate, options);
  document.addEventListener('focusin', invalidate, options);
  document.addEventListener('click', invalidate, options);
  document.addEventListener('transitionend', event => {
    if (tracking && event.propertyName === 'transform') invalidate();
  }, options);
  document.addEventListener('animationend', invalidate, options);
  document.addEventListener('visibilitychange', visibility, options);
  document.documentElement.addEventListener('mouseleave', leave, { signal: controller.signal });
  window.addEventListener('resize', resize, options);
  window.addEventListener('hashchange', invalidate, options);
  window.addEventListener('popstate', invalidate, options);
  window.addEventListener('blur', leave, { signal: controller.signal });
  window.addEventListener('pagehide', reset, { signal: controller.signal });
  const stop = () => {
    controller.abort();
    reset();
  };
  return { stop, invalidate };
}

export default function ElasticCursor() {
  const pathname = usePathname();
  const outer = useRef<HTMLDivElement>(null);
  const invertPath = useRef<SVGPathElement>(null);
  const strokeSvg = useRef<SVGSVGElement>(null);
  const strokePath = useRef<SVGPathElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const focus = useRef<HTMLDivElement>(null);
  const invalidateRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const blob = outer.current;
    const fillEl = invertPath.current;
    const svg = strokeSvg.current;
    const pathEl = strokePath.current;
    const dot = inner.current;
    const focusEl = focus.current;
    const supportsInvert =
      CSS.supports('backdrop-filter', 'invert(1)') ||
      CSS.supports('-webkit-backdrop-filter', 'invert(1)');
    if (!blob || !fillEl || !svg || !pathEl || !dot || !focusEl || !window.ResizeObserver || !supportsInvert) return;
    const cursorMedia = window.matchMedia(CURSOR_ELIGIBLE_MEDIA);
    const focusMedia = window.matchMedia(FOCUS_ELIGIBLE_MEDIA);
    let cursorController: { stop: () => void; invalidate: () => void } | undefined;
    let focusController: { stop: () => void; invalidate: () => void } | undefined;
    let wrappedPointerControl: Element | null = null;

    const syncCursor = () => {
      cursorController?.stop();
      wrappedPointerControl = null;
      cursorController = cursorMedia.matches
        ? trackPointer(blob, fillEl, svg, pathEl, dot, control => {
            wrappedPointerControl = control;
            focusController?.invalidate();
          })
        : undefined;
      focusController?.invalidate();
    };
    const syncFocus = () => {
      focusController?.stop();
      focusController = focusMedia.matches
        ? trackFocus(focusEl, () => wrappedPointerControl)
        : undefined;
    };

    invalidateRef.current = () => {
      cursorController?.invalidate();
      focusController?.invalidate();
    };
    syncCursor();
    syncFocus();
    cursorMedia.addEventListener('change', syncCursor);
    focusMedia.addEventListener('change', syncFocus);
    return () => {
      cursorMedia.removeEventListener('change', syncCursor);
      focusMedia.removeEventListener('change', syncFocus);
      invalidateRef.current = null;
      cursorController?.stop();
      focusController?.stop();
    };
  }, []);

  useEffect(() => {
    invalidateRef.current?.();
  }, [pathname]);

  return <>
    <div
      ref={outer}
      hidden
      aria-hidden="true"
      data-cursor-layer="outer"
      className={`${styles.layer} ${styles.outer} fixed left-0 top-0 pointer-events-none`}
    >
      <svg
        aria-hidden="true"
        focusable="false"
        width={FLUID_BOX_SIZE}
        height={FLUID_BOX_SIZE}
        viewBox={`0 0 ${FLUID_BOX_SIZE} ${FLUID_BOX_SIZE}`}
        className={styles.fluidFillSvg}
      >
        <path ref={invertPath} fill="#ffffff" />
      </svg>
    </div>
    <svg
      ref={strokeSvg}
      aria-hidden="true"
      focusable="false"
      data-cursor-layer="stroke"
      width={FLUID_BOX_SIZE}
      height={FLUID_BOX_SIZE}
      viewBox={`0 0 ${FLUID_BOX_SIZE} ${FLUID_BOX_SIZE}`}
      className={`${styles.strokeSvg} fixed left-0 top-0 pointer-events-none`}
    >
      <path ref={strokePath} fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
    <div ref={inner} hidden aria-hidden="true" data-cursor-layer="dot" className={`${styles.layer} ${styles.dot} fixed left-0 top-0 pointer-events-none`} />
    <div ref={focus} hidden aria-hidden="true" data-cursor-layer="focus" className={`${styles.focus} fixed left-0 top-0 pointer-events-none`} />
  </>;
}
