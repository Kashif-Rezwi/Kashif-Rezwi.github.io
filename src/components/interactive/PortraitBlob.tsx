'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import {
  HALO_BLEED_PX,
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

function startPortraitBlob(
  wrapper: HTMLDivElement,
  photo: HTMLDivElement,
  haloSvg: SVGSVGElement,
  gooFilter: SVGFilterElement,
  gooGroup: SVGGElement,
  haloGroup: SVGGElement,
  haloPathEl: SVGPathElement,
  dropletEl: SVGCircleElement,
  gooId: string,
) {
  const physics = createPortraitPhysics();
  let frame = 0;
  let inView = true;
  let enhanced = false;
  let boundsDirty = true;
  let cx = 0;
  let cy = 0;
  let size = 0;
  let lastSvgSize = 0;
  let pointerX: number | null = null;
  let pointerY: number | null = null;
  let pointerFree = false;
  let lastPaintedTime = -1;
  let lastMode: PortraitMagnetMode | undefined;
  let lastPhotoTransform = '';
  let lastHaloTransform = '';
  let dropletVisible = false;
  let filterApplied = false;

  function readBounds() {
    boundsDirty = false;
    const rect = wrapper.getBoundingClientRect();
    size = rect.width;
    cx = rect.left + rect.width / 2;
    cy = rect.top + rect.height / 2;
    const svgSize = Math.round(size + HALO_BLEED_PX * 2);
    if (size > 0 && svgSize !== lastSvgSize) {
      lastSvgSize = svgSize;
      const box = String(svgSize);
      haloSvg.setAttribute('viewBox', `0 0 ${box} ${box}`);
      gooFilter.setAttribute('x', '0');
      gooFilter.setAttribute('y', '0');
      gooFilter.setAttribute('width', box);
      gooFilter.setAttribute('height', box);
    }
  }

  function paint(time: number, result: PortraitStepResult) {
    if (size <= 0) return;
    lastPaintedTime = time;
    const { photoPath, haloPath } = buildPortraitPaths(size, time, result);
    photo.style.clipPath = `path("${photoPath}")`;
    haloPathEl.setAttribute('d', haloPath);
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
      ? `translate(${result.haloShiftX.toFixed(2)} ${result.haloShiftY.toFixed(2)})`
      : '';
    if (haloTransform !== lastHaloTransform) {
      lastHaloTransform = haloTransform;
      if (haloTransform) haloGroup.setAttribute('transform', haloTransform);
      else haloGroup.removeAttribute('transform');
    }

    const hasDroplet = result.droplet !== null;
    if (hasDroplet && result.droplet) {
      const origin = size / 2 + HALO_BLEED_PX;
      dropletEl.setAttribute('cx', (origin + (result.droplet.x - cx)).toFixed(2));
      dropletEl.setAttribute('cy', (origin + (result.droplet.y - cy)).toFixed(2));
      dropletEl.setAttribute('r', result.droplet.radius.toFixed(2));
      dropletVisible = true;
    } else if (dropletVisible) {
      dropletEl.setAttribute('r', '0');
      dropletVisible = false;
    }

    // Engage the SVG gooey metaball filter whenever the cursor droplet is fusing/separating
    // (exact 50% alpha midpoint 24*a - 12 avoids size pop while keeping idle morph 0% blur cost).
    if (hasDroplet !== filterApplied) {
      filterApplied = hasDroplet;
      if (hasDroplet) {
        gooGroup.setAttribute('filter', `url(#${gooId})`);
        wrapper.dataset.gooActive = 'true';
      } else {
        gooGroup.removeAttribute('filter');
        delete wrapper.dataset.gooActive;
      }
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
      opacity: result.cursorOpacity,
      targetRadius: result.targetRadius,
      strokeOpacity: result.strokeOpacity,
      dotOpacity: result.dotOpacity,
      dotScale: result.dotScale,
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

  // Paint initial vector frame synchronously before enabling enhanced SVG halo to avoid flash.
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
    delete wrapper.dataset.gooActive;
    photo.style.clipPath = '';
    photo.style.transform = '';
    haloPathEl.removeAttribute('d');
    dropletEl.setAttribute('r', '0');
    gooGroup.removeAttribute('filter');
    haloGroup.removeAttribute('transform');
  };
}

export default function PortraitBlob({ className, children }: Props) {
  const rawId = useId();
  const gooId = `portrait-goo-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const wrapperRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const haloSvgRef = useRef<SVGSVGElement>(null);
  const gooFilterRef = useRef<SVGFilterElement>(null);
  const gooGroupRef = useRef<SVGGElement>(null);
  const haloGroupRef = useRef<SVGGElement>(null);
  const haloPathRef = useRef<SVGPathElement>(null);
  const dropletRef = useRef<SVGCircleElement>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const photo = photoRef.current;
    const haloSvg = haloSvgRef.current;
    const gooFilter = gooFilterRef.current;
    const gooGroup = gooGroupRef.current;
    const haloGroup = haloGroupRef.current;
    const haloPath = haloPathRef.current;
    const droplet = dropletRef.current;
    if (
      !wrapper ||
      !photo ||
      !haloSvg ||
      !gooFilter ||
      !gooGroup ||
      !haloGroup ||
      !haloPath ||
      !droplet ||
      !window.ResizeObserver ||
      !CSS.supports('clip-path', 'path("M 0 0 L 1 1 Z")')
    ) {
      return;
    }

    const media = window.matchMedia(CURSOR_ELIGIBLE_MEDIA);
    let stop: (() => void) | undefined;
    const sync = () => {
      stop?.();
      stop = media.matches
        ? startPortraitBlob(wrapper, photo, haloSvg, gooFilter, gooGroup, haloGroup, haloPath, droplet, gooId)
        : undefined;
    };
    sync();
    media.addEventListener('change', sync);
    return () => {
      media.removeEventListener('change', sync);
      stop?.();
    };
  }, [gooId]);

  return (
    <div
      ref={wrapperRef}
      data-portrait-blob=""
      className={className ? `${styles.blob} ${className}` : styles.blob}
    >
      <div className={styles.haloFallback} aria-hidden="true" />
      <svg ref={haloSvgRef} className={styles.haloSvg} aria-hidden="true" focusable="false">
        <defs>
          <filter id={gooId} ref={gooFilterRef} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation="10" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -12"
              result="goo"
            />
          </filter>
        </defs>
        <g ref={gooGroupRef}>
          <g ref={haloGroupRef}>
            <path ref={haloPathRef} fill="currentColor" />
          </g>
          <circle ref={dropletRef} fill="currentColor" r="0" data-portrait-droplet="" />
        </g>
      </svg>
      <div ref={photoRef} className={styles.photo} data-portrait-photo="">
        {children}
      </div>
    </div>
  );
}
