'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import {
  buildPortraitPaths,
  createPortraitPhysics,
  type PortraitMagnetMode,
  type PortraitStepResult,
} from '@/lib/portrait-blob';
import {
  CURSOR_ELIGIBLE_MEDIA,
  registerCursorMagnet,
  type CursorMagnetBias,
} from './cursor-magnet';
import styles from './PortraitBlob.module.css';

interface Props {
  className?: string;
  children: ReactNode;
}

function startPortraitBlob(wrapper: HTMLDivElement, photo: HTMLDivElement, halo: HTMLDivElement) {
  const physics = createPortraitPhysics();
  let frame = 0;
  let inView = true;
  let enhanced = false;
  let boundsDirty = true;
  let cx = 0;
  let cy = 0;
  let size = 0;
  let pointerX: number | null = null;
  let pointerY: number | null = null;
  let pointerFree = false;
  let lastPaintedTime = -1;
  let lastMode: PortraitMagnetMode | undefined;
  let lastPhotoTransform = '';
  let lastHaloTransform = '';

  function readBounds() {
    boundsDirty = false;
    const rect = wrapper.getBoundingClientRect();
    size = rect.width;
    cx = rect.left + rect.width / 2;
    cy = rect.top + rect.height / 2;
  }

  function paint(time: number, result: PortraitStepResult) {
    if (size <= 0) return;
    lastPaintedTime = time;
    const { photoPath, haloPath } = buildPortraitPaths(size, time, result);
    photo.style.clipPath = `path("${photoPath}")`;
    halo.style.clipPath = `path("${haloPath}")`;
    if (!enhanced) {
      enhanced = true;
      wrapper.dataset.blobEnhanced = 'true';
    }
    const photoTransform = result.photoShiftX || result.photoShiftY
      ? `translate3d(${result.photoShiftX}px, ${result.photoShiftY}px, 0)`
      : '';
    if (photoTransform !== lastPhotoTransform) {
      lastPhotoTransform = photoTransform;
      photo.style.transform = photoTransform;
    }
    const haloTransform = result.haloShiftX || result.haloShiftY
      ? `translate3d(${result.haloShiftX}px, ${result.haloShiftY}px, 0)`
      : '';
    if (haloTransform !== lastHaloTransform) {
      lastHaloTransform = haloTransform;
      halo.style.transform = haloTransform;
    }
    if (lastMode !== result.mode) {
      lastMode = result.mode;
      wrapper.dataset.portraitMode = result.mode;
    }
  }

  function isActive() {
    return inView && !document.hidden;
  }

  function stopFrame() {
    if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  function schedule() {
    if (!frame && isActive()) frame = requestAnimationFrame(tick);
  }

  function tick(time: number) {
    frame = 0;
    if (!isActive()) return;
    if (boundsDirty || size <= 0) readBounds();
    if (size > 0 && lastPaintedTime !== time) {
      paint(time, physics.step(cx, cy, size, pointerX, pointerY, time, pointerFree));
    }
    schedule();
  }

  function evaluate(x: number, y: number, time: number, freeMode: boolean): CursorMagnetBias | null {
    if (!isActive()) return null;
    if (boundsDirty || size <= 0) readBounds();
    if (size <= 0) return null;
    pointerX = x;
    pointerY = y;
    pointerFree = freeMode;
    const result = physics.step(cx, cy, size, x, y, time, freeMode);
    paint(time, result);
    return {
      mode: result.mode,
      pullX: result.cursorPullX,
      pullY: result.cursorPullY,
      rimX: result.rimX,
      rimY: result.rimY,
      escaped: result.escaped,
    };
  }

  function release(time: number) {
    pointerX = null;
    pointerY = null;
    pointerFree = false;
    physics.release(time);
  }

  function invalidate() {
    boundsDirty = true;
  }

  function syncActivity() {
    if (isActive()) {
      boundsDirty = true;
      schedule();
    } else {
      stopFrame();
      release(performance.now());
    }
  }

  // Paint initial vector frame synchronously before enabling enhanced bleed box to avoid flash.
  readBounds();
  if (size > 0) {
    const now = performance.now();
    paint(now, physics.step(cx, cy, size, null, null, now, false));
  }

  const controller = new AbortController();
  const unregister = registerCursorMagnet({ evaluate, release, invalidate });
  const resizeObserver = new ResizeObserver(invalidate);
  resizeObserver.observe(wrapper);
  wrapper.parentElement?.addEventListener('animationend', invalidate, { signal: controller.signal });
  document.addEventListener('visibilitychange', syncActivity, { signal: controller.signal });
  window.addEventListener('scroll', invalidate, { passive: true, signal: controller.signal });
  window.addEventListener('resize', invalidate, { passive: true, signal: controller.signal });

  let intersectionObserver: IntersectionObserver | undefined;
  if ('IntersectionObserver' in window) {
    intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        syncActivity();
      },
      { rootMargin: '80px' },
    );
    intersectionObserver.observe(wrapper);
  }

  schedule();

  return () => {
    controller.abort();
    unregister();
    resizeObserver.disconnect();
    intersectionObserver?.disconnect();
    stopFrame();
    delete wrapper.dataset.blobEnhanced;
    delete wrapper.dataset.portraitMode;
    photo.style.clipPath = '';
    photo.style.transform = '';
    halo.style.clipPath = '';
    halo.style.transform = '';
  };
}

export default function PortraitBlob({ className, children }: Props) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const haloRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const photo = photoRef.current;
    const halo = haloRef.current;
    if (
      !wrapper ||
      !photo ||
      !halo ||
      !window.ResizeObserver ||
      !CSS.supports('clip-path', 'path("M 0 0 L 1 1 Z")')
    ) {
      return;
    }

    const media = window.matchMedia(CURSOR_ELIGIBLE_MEDIA);
    let stop: (() => void) | undefined;
    const sync = () => {
      stop?.();
      stop = media.matches ? startPortraitBlob(wrapper, photo, halo) : undefined;
    };
    sync();
    media.addEventListener('change', sync);
    return () => {
      media.removeEventListener('change', sync);
      stop?.();
    };
  }, []);

  return (
    <div
      ref={wrapperRef}
      data-portrait-blob=""
      className={className ? `${styles.blob} ${className}` : styles.blob}
    >
      <div ref={haloRef} className={styles.halo} aria-hidden="true" />
      <div ref={photoRef} className={styles.photo} data-portrait-photo="">
        {children}
      </div>
    </div>
  );
}
