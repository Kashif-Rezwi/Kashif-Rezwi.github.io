'use client';

import { useEffect, useRef } from 'react';
import { CURSOR_ELIGIBLE_MEDIA, getCursorMagnet } from './cursor-magnet';
import { createCursorMotion, elasticTail, type CursorTarget } from './elastic-motion';
import styles from './ElasticCursor.module.css';

const NATIVE_ONLY = '[data-cursor="off"], .skip-link, :disabled, [aria-disabled="true"], [inert], textarea, select, [contenteditable]:not([contenteditable="false"])';
const FREE_ONLY = 'canvas, [data-cap-id], [data-cursor="free"], h1, h2, h3, h4, h5, h6';
const CONTROL_SELECTOR = 'a[href], button, input, [data-cursor]';
const BUTTON_INPUT_TYPES = new Set(['button', 'submit', 'reset', 'checkbox', 'radio']);
const RELEASE_MS = 700;
const RELEASE_PERIOD = 0.35;

function getTarget(hit: Element | null) {
  if (!hit || hit.closest(NATIVE_ONLY)) return 'off';
  if (hit.closest(FREE_ONLY)) return null;
  const control = hit.closest<HTMLElement>(CONTROL_SELECTOR);
  if (control instanceof HTMLInputElement && !BUTTON_INPUT_TYPES.has(control.type)) {
    return 'off';
  }
  if (!control) return null;
  const rect = control.getBoundingClientRect();
  if (!rect.width || !rect.height || rect.width > 240 || rect.height > 64 || control.getClientRects().length > 1) {
    return null;
  }
  // Nanodes' branding link uses a taller 44px touch box above its bottom-aligned visual pill.
  const pillHeight = control.classList.contains('nanodes-branding')
    ? parseFloat(getComputedStyle(control, '::before').height)
    : 0;
  const height = pillHeight > 0 && pillHeight < rect.height ? pillHeight : rect.height;
  const visual = control.dataset.cursor === 'magnetic'
    ? control.querySelector<HTMLElement | SVGElement>(':scope > [data-cursor-visual], :scope > svg')
    : null;
  const bounds: CursorTarget = {
    cx: rect.left + rect.width / 2, cy: rect.bottom - height / 2,
    width: rect.width, height, magnetic: !!visual,
  };
  return { control, bounds, visual };
}

function trackPointer(blob: HTMLElement, dot: HTMLElement) {
  const controller = new AbortController();
  const options = { signal: controller.signal, passive: true, capture: true };
  const observer = new ResizeObserver(invalidate);
  const returning = new Map<HTMLElement | SVGElement, { x: number; y: number; start: number }>();
  let target: ReturnType<typeof getTarget> = null;
  let motion: ReturnType<typeof createCursorMotion> | undefined;
  let frame = 0;
  let tracking = false;
  let dragging = false;
  let dirty = true;
  let x = 0;
  let y = 0;
  let dotX = NaN;
  let dotY = NaN;

  function wake() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  function invalidate() {
    dirty = true;
    getCursorMagnet()?.invalidate();
    if (tracking) wake();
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
      if (previous?.visual) {
        if (pose.pullX || pose.pullY) {
          returning.set(previous.visual, { x: pose.pullX, y: pose.pullY, start: time });
        } else {
          previous.visual.style.translate = '';
        }
      }
      const release = active?.visual && returning.get(active.visual);
      const tail = release ? elasticTail((time - release.start) / RELEASE_MS, RELEASE_PERIOD) : 0;
      pose.pullX = release ? release.x * tail : 0;
      pose.pullY = release ? release.y * tail : 0;
      if (active?.visual) returning.delete(active.visual);
    }
    target = next;
  }

  function render(time: number) {
    frame = 0;
    // Read layout only on a boundary or layout change, before applying any writes.
    if (dirty || (target && target !== 'off' && !target.control.isConnected)) measure(time);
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
    const magnet = getCursorMagnet();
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
    const { x: bx, y: by, width, height, radius, angle, sx, sy, pullX, pullY, opacity } = pose;
    const moving = motion.advance(x, y, time, target?.bounds ?? null, mag);
    const hideBlob = pose.opacity <= 0;
    if (!hideBlob) {
      if (width !== pose.width) blob.style.width = `${pose.width}px`;
      if (height !== pose.height) blob.style.height = `${pose.height}px`;
      if (radius !== pose.radius) blob.style.borderRadius = `${pose.radius}px`;
      if (blob.hidden || bx !== pose.x || by !== pose.y || angle !== pose.angle || sx !== pose.sx || sy !== pose.sy) {
        blob.style.transform = `translate3d(${pose.x}px, ${pose.y}px, 0) translate(-50%, -50%) rotate(${pose.angle}rad) scale(${pose.sx}, ${pose.sy})`;
      }
      if (opacity !== pose.opacity || (pose.opacity < 1 && !blob.style.opacity)) {
        blob.style.opacity = pose.opacity < 1 ? String(pose.opacity) : '';
      }
    } else if (blob.style.opacity) {
      blob.style.opacity = '';
    }
    if (target?.visual && (pullX !== pose.pullX || pullY !== pose.pullY)) {
      target.visual.style.translate = pose.pullX || pose.pullY ? `${pose.pullX}px ${pose.pullY}px` : '';
    }
    if (!target && (dot.hidden || dotX !== x || dotY !== y)) {
      dotX = x;
      dotY = y;
      dot.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
    }
    if (blob.hidden !== hideBlob) blob.hidden = hideBlob;
    if (dot.hidden !== !!target) dot.hidden = !!target;
    if (moving) wake();
  }

  function hide() {
    motion = undefined;
    dotX = dotY = NaN;
    blob.hidden = dot.hidden = true;
    blob.style.width = blob.style.height = blob.style.borderRadius = blob.style.opacity = '';
  }

  function reset() {
    dragging = false;
    if (!tracking) return;
    cancelAnimationFrame(frame);
    frame = 0;
    observer.disconnect();
    getCursorMagnet()?.release(performance.now());
    if (target && target !== 'off' && target.visual) target.visual.style.translate = '';
    for (const visual of returning.keys()) visual.style.translate = '';
    returning.clear();
    target = null;
    tracking = false;
    dirty = true;
    hide();
  }

  function move(event: PointerEvent) {
    if (event.pointerType !== 'mouse' || !event.isPrimary || event.buttons) {
      if (tracking) reset();
      dragging = event.pointerType === 'mouse' && !!event.buttons;
      return;
    }
    dragging = false;
    tracking = true;
    x = event.clientX;
    y = event.clientY;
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
  document.addEventListener('transitionend', event => {
    if (event.propertyName === 'transform' && target && target !== 'off') invalidate();
  }, options);
  document.addEventListener('animationend', invalidate, options);
  document.addEventListener('keydown', reset, options);
  document.addEventListener('visibilitychange', reset, options);
  document.documentElement.addEventListener('mouseleave', reset, { signal: controller.signal });
  window.addEventListener('resize', invalidate, options);
  window.addEventListener('hashchange', invalidate, options);
  window.addEventListener('popstate', invalidate, options);
  window.addEventListener('blur', reset, { signal: controller.signal });
  window.addEventListener('pagehide', reset, { signal: controller.signal });
  return () => {
    controller.abort();
    reset();
  };
}

export default function ElasticCursor() {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const blob = outer.current;
    const dot = inner.current;
    const supportsInvert =
      CSS.supports('backdrop-filter', 'invert(1)') ||
      CSS.supports('-webkit-backdrop-filter', 'invert(1)');
    if (!blob || !dot || !window.ResizeObserver || !supportsInvert) return;
    const media = window.matchMedia(CURSOR_ELIGIBLE_MEDIA);
    let stop: (() => void) | undefined;
    const sync = () => {
      stop?.();
      stop = media.matches ? trackPointer(blob, dot) : undefined;
    };
    sync();
    media.addEventListener('change', sync);
    return () => {
      media.removeEventListener('change', sync);
      stop?.();
    };
  }, []);

  return <>
    <div ref={outer} hidden aria-hidden="true" data-cursor-layer="outer" className={`${styles.layer} ${styles.outer} fixed left-0 top-0 pointer-events-none`} />
    <div ref={inner} hidden aria-hidden="true" data-cursor-layer="dot" className={`${styles.layer} ${styles.dot} fixed left-0 top-0 pointer-events-none`} />
  </>;
}
