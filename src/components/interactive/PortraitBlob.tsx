'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import {
  BLOB_BASE_RATIO,
  CONTACT_GAP_PX,
  DEEP_MERGE_GAP_PX,
  HALO_BLEED_PX,
  buildPortraitPaths,
  createPortraitPhysics,
  samplePortraitRoam,
  type PortraitMagnetMode,
  type PortraitStepResult,
} from '@/lib/portrait-blob';
import {
  CURSOR_ELIGIBLE_MEDIA,
  notifyCursorMagnetChange,
  registerCursorMagnet,
  type CursorMagnetBias,
  type CursorMagnetHome,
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
  haloGroup: SVGGElement,
  haloPathEl: SVGPathElement,
  dropletEl: SVGCircleElement,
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
  const pathState = {
    lobeAmp: 0,
    lobeAngle: 0,
    rippleAmp: 0,
    rippleAngle: 0,
    photoShiftX: 0,
    photoShiftY: 0,
    haloShiftX: 0,
    haloShiftY: 0,
    dropOffsetX: 0,
    dropOffsetY: 0,
    dropRadius: 0,
  };
  const biasSnapshot: CursorMagnetBias = {
    mode: 'idle',
    pullX: 0,
    pullY: 0,
    rimX: 0,
    rimY: 0,
    targetRadius: 0,
    dotScale: 1,
    escaped: false,
  };
  const roamPoint = { x: 0, y: 0 };
  const homeSnapshot: CursorMagnetHome = {
    cx: 0,
    cy: 0,
    radius: 0,
    inView: false,
    contactGap: CONTACT_GAP_PX,
    deepMergeGap: DEEP_MERGE_GAP_PX,
    sampleRoam: (time: number) => samplePortraitRoam(cx, cy, size, time, 0, roamPoint),
  };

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
    }
  }

  function paint(time: number, result: PortraitStepResult) {
    if (size <= 0) return;
    lastPaintedTime = time;
    const hasDroplet = result.droplet !== null;
    pathState.lobeAmp = result.lobeAmp;
    pathState.lobeAngle = result.lobeAngle;
    pathState.rippleAmp = result.rippleAmp;
    pathState.rippleAngle = result.rippleAngle;
    pathState.photoShiftX = result.photoShiftX;
    pathState.photoShiftY = result.photoShiftY;
    pathState.haloShiftX = result.haloShiftX;
    pathState.haloShiftY = result.haloShiftY;
    if (hasDroplet && result.droplet) {
      pathState.dropOffsetX = result.droplet.x - cx;
      pathState.dropOffsetY = result.droplet.y - cy;
      pathState.dropRadius = result.droplet.radius;
    } else {
      pathState.dropRadius = 0;
    }
    const { photoPath, haloPath } = buildPortraitPaths(size, time, pathState);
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

    if (hasDroplet !== filterApplied) {
      filterApplied = hasDroplet;
      if (hasDroplet) wrapper.dataset.gooActive = 'true';
      else delete wrapper.dataset.gooActive;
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
    biasSnapshot.mode = result.mode;
    biasSnapshot.pullX = result.cursorPullX;
    biasSnapshot.pullY = result.cursorPullY;
    biasSnapshot.rimX = result.rimX;
    biasSnapshot.rimY = result.rimY;
    biasSnapshot.targetRadius = result.targetRadius;
    biasSnapshot.dotScale = result.dotScale;
    biasSnapshot.escaped = result.escaped;
    return biasSnapshot;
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

  function getHome(): CursorMagnetHome | null {
    if (boundsDirty || size <= 0) readBounds();
    if (size <= 0) return null;
    const radius = size * BLOB_BASE_RATIO;
    const visible =
      !document.hidden &&
      cy + radius > 0 &&
      cy - radius < window.innerHeight &&
      cx + radius > 0 &&
      cx - radius < window.innerWidth;
    if (visible && !inView) {
      inView = true;
      schedule();
    }
    homeSnapshot.cx = cx;
    homeSnapshot.cy = cy;
    homeSnapshot.radius = radius;
    homeSnapshot.inView = visible;
    return homeSnapshot;
  }

  function syncActivity() {
    if (isActive()) {
      boundsDirty = true;
      schedule();
    } else {
      stopFrame();
      release(performance.now());
    }
    notifyCursorMagnetChange();
  }

  // Paint initial vector frame synchronously before enabling enhanced SVG halo to avoid flash.
  readBounds();
  if (size > 0) {
    const now = performance.now();
    paint(now, physics.step(cx, cy, size, null, null, now, false));
  }

  const controller = new AbortController();
  const unregister = registerCursorMagnet({ evaluate, release, invalidate, getHome });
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
    haloGroup.removeAttribute('transform');
  };
}

export default function PortraitBlob({ className, children }: Props) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const haloSvgRef = useRef<SVGSVGElement>(null);
  const haloGroupRef = useRef<SVGGElement>(null);
  const haloPathRef = useRef<SVGPathElement>(null);
  const dropletRef = useRef<SVGCircleElement>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const photo = photoRef.current;
    const haloSvg = haloSvgRef.current;
    const haloGroup = haloGroupRef.current;
    const haloPath = haloPathRef.current;
    const droplet = dropletRef.current;
    if (
      !wrapper ||
      !photo ||
      !haloSvg ||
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
        ? startPortraitBlob(wrapper, photo, haloSvg, haloGroup, haloPath, droplet)
        : undefined;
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
      <div className={styles.haloFallback} aria-hidden="true" />
      <svg ref={haloSvgRef} className={styles.haloSvg} aria-hidden="true" focusable="false">
        <g ref={haloGroupRef}>
          <path ref={haloPathRef} fill="currentColor" />
        </g>
        <circle ref={dropletRef} fill="none" r="0" data-portrait-droplet="" />
      </svg>
      <div ref={photoRef} className={styles.photo} data-portrait-photo="">
        {children}
      </div>
    </div>
  );
}
