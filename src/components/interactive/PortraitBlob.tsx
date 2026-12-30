'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import {
  BLOB_BASE_RATIO,
  CONTACT_GAP_PX,
  DEEP_MERGE_GAP_PX,
  HALO_BLEED_PX,
  buildPortraitPaths,
  createPortraitPhysics,
  isPortraitScanAligned,
  resolveLivePhotoOrigin,
  samplePortraitRoam,
  shouldSkipPortraitScan,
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
import {
  formatLocalContourSvgTransform,
  notifyRevealSurfaceChange,
  type RevealContourSnapshot,
  type RevealSurface,
} from './cursor-reveal';
import styles from './PortraitBlob.module.css';

interface Props {
  className?: string;
  scanSrc?: string;
  children: ReactNode;
}

interface NavigatorWithConnection extends Navigator {
  connection?: { saveData?: boolean; effectiveType?: string };
}

type ScanState = 'idle' | 'loading' | 'ready' | 'failed';

function startPortraitBlob(
  wrapper: HTMLDivElement,
  photo: HTMLDivElement,
  haloSvg: SVGSVGElement,
  haloGroup: SVGGElement,
  haloPathEl: SVGPathElement,
  dropletEl: SVGCircleElement,
  scanSrc: string | undefined,
  scanStage: HTMLDivElement | null,
  scanLayer: HTMLDivElement | null,
  scanClipPath: SVGPathElement | null,
) {
  const physics = createPortraitPhysics();
  const baseImg = photo.querySelector<HTMLImageElement>('img');
  let frame = 0;
  let disposed = false;
  let inView = true;
  let enhanced = false;
  let boundsDirty = true;
  let cx = 0;
  let cy = 0;
  let size = 0;
  let basePhotoLeft = 0;
  let basePhotoTop = 0;
  let photoWidth = 0;
  let photoHeight = 0;
  let appliedPhotoShiftX = 0;
  let appliedPhotoShiftY = 0;
  let appliedHaloShiftX = 0;
  let appliedHaloShiftY = 0;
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

  let scanState: ScanState = 'idle';
  let scanLoadToken = 0;
  let waitingBaseLoad = false;
  let contourVisible = false;
  let lastHaloClipPath = '';
  let appliedHaloClipPath = '';
  let lastScanPathVersion = -1;
  let lastScanTransform = '';
  let lastScanOpacity = '';

  const livePhotoOrigin = { x: 0, y: 0 };
  const liveHaloBounds = { left: 0, top: 0, right: 0, bottom: 0 };
  const activeContour = {
    poseX: 0,
    poseY: 0,
    baseRadius: 14,
    scale: 1,
    weight: 0,
    fluidPath: '',
    pathVersion: -1,
  };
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

  function isParentAnimating(): boolean {
    const parent = wrapper.parentElement;
    if (!parent?.getAnimations) return false;
    return parent.getAnimations().some(anim => anim.playState === 'running');
  }

  function readBounds() {
    boundsDirty = false;
    const rect = wrapper.getBoundingClientRect();
    size = rect.width;
    cx = rect.left + rect.width / 2;
    cy = rect.top + rect.height / 2;
    const photoRect = photo.getBoundingClientRect();
    basePhotoLeft = photoRect.left - appliedPhotoShiftX;
    basePhotoTop = photoRect.top - appliedPhotoShiftY;
    photoWidth = photoRect.width;
    photoHeight = photoRect.height;
    const svgSize = Math.round(size + HALO_BLEED_PX * 2);
    if (size > 0 && svgSize !== lastSvgSize) {
      lastSvgSize = svgSize;
      const box = String(svgSize);
      haloSvg.setAttribute('viewBox', `0 0 ${box} ${box}`);
    }
  }

  function clearScanVisual() {
    contourVisible = false;
    lastScanPathVersion = -1;
    lastScanTransform = '';
    lastScanOpacity = '';
    if (scanStage && appliedHaloClipPath) {
      appliedHaloClipPath = '';
      scanStage.style.clipPath = '';
    }
    if (scanLayer) {
      if (!scanLayer.hidden) scanLayer.hidden = true;
      scanLayer.style.opacity = '';
    }
    if (scanClipPath) {
      scanClipPath.removeAttribute('d');
      scanClipPath.removeAttribute('transform');
    }
    delete wrapper.dataset.portraitScanActive;
  }

  function syncScanVisual() {
    if (!contourVisible || !scanStage || !scanLayer || !scanClipPath || scanState !== 'ready' || activeContour.weight <= 0) {
      return;
    }
    resolveLivePhotoOrigin(
      basePhotoLeft,
      basePhotoTop,
      0,
      0,
      appliedPhotoShiftX,
      appliedPhotoShiftY,
      livePhotoOrigin,
    );
    // Only clip .scanStage to the closed Cornflower halo when the gooey approaches the outer rim;
    // when strictly inside the halo (100% of roaming and most face/chest sweeps), skip nested CSS path() rasterization.
    const distFromHalo = Math.hypot(
      activeContour.poseX - (cx + appliedHaloShiftX),
      activeContour.poseY - (cy + appliedHaloShiftY),
    );
    const needsRimClip = distFromHalo + activeContour.baseRadius * activeContour.scale + 6 > size * 0.48;
    if (needsRimClip) {
      if (lastHaloClipPath && lastHaloClipPath !== appliedHaloClipPath) {
        appliedHaloClipPath = lastHaloClipPath;
        scanStage.style.clipPath = `path("${lastHaloClipPath}")`;
      }
    } else if (appliedHaloClipPath) {
      appliedHaloClipPath = '';
      scanStage.style.clipPath = '';
    }
    if (activeContour.pathVersion !== lastScanPathVersion) {
      lastScanPathVersion = activeContour.pathVersion;
      scanClipPath.setAttribute('d', activeContour.fluidPath);
    }
    const transform = formatLocalContourSvgTransform(
      activeContour.poseX,
      activeContour.poseY,
      livePhotoOrigin.x,
      livePhotoOrigin.y,
      activeContour.scale,
    );
    if (transform !== lastScanTransform) {
      lastScanTransform = transform;
      scanClipPath.setAttribute('transform', transform);
    }
    const opacity = activeContour.weight < 0.999 ? activeContour.weight.toFixed(3) : '';
    if (opacity !== lastScanOpacity) {
      lastScanOpacity = opacity;
      scanLayer.style.opacity = opacity;
    }
    if (scanLayer.hidden) scanLayer.hidden = false;
    if (wrapper.dataset.portraitScanActive !== 'true') {
      wrapper.dataset.portraitScanActive = 'true';
    }
  }

  function ensureScanLoaded() {
    if (!scanSrc || !scanLayer || !scanClipPath || scanState !== 'idle' || disposed) return;
    if (shouldSkipPortraitScan((navigator as NavigatorWithConnection).connection)) return;
    if (baseImg && !(baseImg.complete && baseImg.naturalWidth > 0)) {
      if (!waitingBaseLoad) {
        waitingBaseLoad = true;
        baseImg.addEventListener(
          'load',
          () => {
            waitingBaseLoad = false;
            ensureScanLoaded();
          },
          { once: true, signal: controller.signal },
        );
      }
      return;
    }

    scanState = 'loading';
    const loadToken = ++scanLoadToken;
    const img = document.createElement('img');
    img.alt = '';
    img.setAttribute('aria-hidden', 'true');
    img.draggable = false;
    img.decoding = 'async';
    img.fetchPriority = 'low';
    img.className = styles.scanImg;
    img.dataset.portraitScanImg = 'true';
    img.src = scanSrc;

    const decodePromise =
      typeof img.decode === 'function'
        ? img.decode()
        : new Promise<void>((resolve, reject) => {
            if (img.complete && img.naturalWidth > 0) resolve();
            else {
              img.addEventListener('load', () => resolve(), { once: true });
              img.addEventListener('error', () => reject(new Error('Portrait scan load failed')), { once: true });
            }
          });

    void decodePromise
      .then(() => {
        if (disposed || loadToken !== scanLoadToken) return;
        const baseW = baseImg?.naturalWidth || img.naturalWidth;
        const baseH = baseImg?.naturalHeight || img.naturalHeight;
        if (!isPortraitScanAligned(baseW, baseH, img.naturalWidth, img.naturalHeight)) {
          scanState = 'failed';
          return;
        }
        scanLayer.replaceChildren(img);
        scanState = 'ready';
        wrapper.dataset.portraitScanReady = 'true';
        notifyRevealSurfaceChange();
      })
      .catch(() => {
        if (disposed || loadToken !== scanLoadToken) return;
        scanState = 'failed';
        scanLayer.replaceChildren();
        delete wrapper.dataset.portraitScanReady;
      });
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
    const { photoPath, haloPath, haloClipPath } = buildPortraitPaths(size, time, pathState);
    lastHaloClipPath = haloClipPath;
    photo.style.clipPath = `path("${photoPath}")`;
    haloPathEl.setAttribute('d', haloPath);
    if (!enhanced) {
      enhanced = true;
      wrapper.dataset.blobEnhanced = 'true';
      // Enhanced mode changes .photo box coordinates; re-read bounds before any scan alignment.
      boundsDirty = true;
    }

    appliedPhotoShiftX = result.photoShiftX;
    appliedPhotoShiftY = result.photoShiftY;
    appliedHaloShiftX = result.haloShiftX;
    appliedHaloShiftY = result.haloShiftY;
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

    if (contourVisible) {
      if (boundsDirty || isParentAnimating()) readBounds();
      syncScanVisual();
    }
  }

  function isActive() {
    return inView && !document.hidden;
  }

  function stopFrame() {
    physics.pause();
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
    if (boundsDirty || size <= 0 || isParentAnimating()) readBounds();
    if (size > 0 && lastPaintedTime !== time) {
      paint(time, physics.step(cx, cy, size, pointerX, pointerY, time, pointerFree));
    }
    schedule();
  }

  function evaluate(x: number, y: number, time: number, freeMode: boolean): CursorMagnetBias | null {
    if (!isActive()) return null;
    if (boundsDirty || size <= 0 || isParentAnimating()) readBounds();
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

  const revealSurface: RevealSurface | null =
    scanSrc && scanStage && scanLayer && scanClipPath
      ? {
          kind: 'portrait',
          element: photo,
          allowWhileRoaming: true,
          allowWhileWrapped: true,
          preserveCursorAppearance: true,
          revealOnOverlap: true,
          instantClip: true,
          getBounds() {
            if (boundsDirty || size <= 0 || isParentAnimating()) readBounds();
            if (size <= 0) return null;
            const r = size * BLOB_BASE_RATIO + 4;
            const hcx = cx + appliedHaloShiftX;
            const hcy = cy + appliedHaloShiftY;
            liveHaloBounds.left = hcx - r;
            liveHaloBounds.top = hcy - r;
            liveHaloBounds.right = hcx + r;
            liveHaloBounds.bottom = hcy + r;
            return liveHaloBounds;
          },
          canReveal() {
            if (scanState === 'idle') ensureScanLoaded();
            if (scanState !== 'ready' || !isActive()) return false;
            if (boundsDirty || size <= 0 || photoWidth <= 0 || photoHeight <= 0) readBounds();
            return size > 0 && photoWidth > 0 && photoHeight > 0;
          },
          onContour(snap: Readonly<RevealContourSnapshot>) {
            activeContour.poseX = snap.poseX;
            activeContour.poseY = snap.poseY;
            activeContour.baseRadius = snap.baseRadius;
            activeContour.scale = snap.scale;
            activeContour.weight = snap.weight;
            activeContour.fluidPath = snap.fluidPath;
            activeContour.pathVersion = snap.pathVersion;
            contourVisible = true;
            if (boundsDirty || photoWidth <= 0 || isParentAnimating()) readBounds();
            syncScanVisual();
          },
          onClear() {
            clearScanVisual();
          },
        }
      : null;

  function getRevealSurface(): RevealSurface | null {
    return revealSurface;
  }

  function syncActivity() {
    if (isActive()) {
      boundsDirty = true;
      schedule();
    } else {
      stopFrame();
      clearScanVisual();
      release(performance.now());
    }
    notifyCursorMagnetChange();
  }

  const controller = new AbortController();

  // Paint initial vector frame synchronously before enabling enhanced SVG halo to avoid flash.
  readBounds();
  if (size > 0) {
    const now = performance.now();
    paint(now, physics.step(cx, cy, size, null, null, now, false));
  }

  const unregister = registerCursorMagnet({ evaluate, release, invalidate, getHome, getRevealSurface });
  const resizeObserver = new ResizeObserver(invalidate);
  resizeObserver.observe(wrapper);
  wrapper.parentElement?.addEventListener('animationend', invalidate, { signal: controller.signal });
  document.addEventListener('visibilitychange', syncActivity, { signal: controller.signal });
  window.addEventListener('scroll', invalidate, { passive: true, signal: controller.signal });
  window.addEventListener('resize', invalidate, { passive: true, signal: controller.signal });
  window.visualViewport?.addEventListener('resize', invalidate, { passive: true, signal: controller.signal });
  window.visualViewport?.addEventListener('scroll', invalidate, { passive: true, signal: controller.signal });

  if (revealSurface) {
    // Load after base portrait LCP finishes so the roaming gooey reveals the raw skeleton automatically.
    ensureScanLoaded();
    const onEligibleIntent = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.isPrimary && !event.buttons) {
        ensureScanLoaded();
      }
    };
    wrapper.addEventListener('pointerenter', onEligibleIntent, { passive: true, signal: controller.signal });
    wrapper.addEventListener('pointermove', onEligibleIntent, { passive: true, signal: controller.signal });
  }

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
    disposed = true;
    scanLoadToken++;
    controller.abort();
    unregister();
    resizeObserver.disconnect();
    intersectionObserver?.disconnect();
    stopFrame();
    clearScanVisual();
    scanLayer?.replaceChildren();
    delete wrapper.dataset.blobEnhanced;
    delete wrapper.dataset.portraitMode;
    delete wrapper.dataset.gooActive;
    delete wrapper.dataset.portraitScanReady;
    photo.style.clipPath = '';
    photo.style.transform = '';
    haloPathEl.removeAttribute('d');
    dropletEl.setAttribute('r', '0');
    haloGroup.removeAttribute('transform');
  };
}

export default function PortraitBlob({ className, scanSrc, children }: Props) {
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const scanClipId = `portrait-scan-${safeId}`;
  const wrapperRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const haloSvgRef = useRef<SVGSVGElement>(null);
  const haloGroupRef = useRef<SVGGElement>(null);
  const haloPathRef = useRef<SVGPathElement>(null);
  const dropletRef = useRef<SVGCircleElement>(null);
  const scanStageRef = useRef<HTMLDivElement>(null);
  const scanLayerRef = useRef<HTMLDivElement>(null);
  const scanClipPathRef = useRef<SVGPathElement>(null);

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
        ? startPortraitBlob(
            wrapper,
            photo,
            haloSvg,
            haloGroup,
            haloPath,
            droplet,
            scanSrc,
            scanStageRef.current,
            scanLayerRef.current,
            scanClipPathRef.current,
          )
        : undefined;
    };
    sync();
    media.addEventListener('change', sync);
    return () => {
      media.removeEventListener('change', sync);
      stop?.();
    };
  }, [scanSrc, scanClipId]);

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
        {scanSrc && (
          <>
            <svg className={styles.scanClipSvg} width="0" height="0" aria-hidden="true" focusable="false">
              <defs>
                <clipPath id={scanClipId} clipPathUnits="userSpaceOnUse">
                  <path ref={scanClipPathRef} />
                </clipPath>
              </defs>
            </svg>
            <div ref={scanStageRef} className={styles.scanStage} aria-hidden="true">
              <div
                ref={scanLayerRef}
                hidden
                aria-hidden="true"
                data-portrait-scan=""
                className={styles.scanLayer}
                style={{ clipPath: `url(#${scanClipId})`, WebkitClipPath: `url(#${scanClipId})` }}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
