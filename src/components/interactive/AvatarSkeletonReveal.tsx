'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { isPortraitScanAligned, shouldSkipPortraitScan } from '@/lib/portrait-blob';
import { CURSOR_ELIGIBLE_MEDIA } from './cursor-magnet';
import {
  REVEAL_CONTOUR_ORIGIN,
  formatRoundedRectSvgPath,
  registerRevealSurface,
  type RevealContourSnapshot,
} from './cursor-reveal';
import styles from './AvatarSkeletonReveal.module.css';

interface Props {
  scanSrc?: string;
  scanSrcSet?: string;
  className?: string;
  children: ReactNode;
}

interface NavigatorWithConnection extends Navigator {
  connection?: { saveData?: boolean; effectiveType?: string };
}

type ScanState = 'idle' | 'loading' | 'ready' | 'failed';

/**
 * Registers a teammate avatar onto the shared gooey contour so hovering with the fluid gooey
 * reveals their pose-matched raw skeleton without wrapping the link or blocking clicks/focus.
 */
export default function AvatarSkeletonReveal({ scanSrc, scanSrcSet, className, children }: Props) {
  const rawId = useId();
  const clipId = `avatar-scan-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const containerRef = useRef<HTMLSpanElement>(null);
  const scanLayerRef = useRef<HTMLSpanElement>(null);
  const clipPathRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const scanLayer = scanLayerRef.current;
    const clipPath = clipPathRef.current;
    if (
      !scanSrc ||
      !container ||
      !scanLayer ||
      !clipPath ||
      !window.ResizeObserver ||
      !CSS.supports('clip-path', 'url(#a)')
    ) {
      return;
    }

    const media = window.matchMedia(CURSOR_ELIGIBLE_MEDIA);
    let cleanup: (() => void) | undefined;

    const mount = () => {
      cleanup?.();
      cleanup = undefined;
      if (!media.matches) return;

      const controller = new AbortController();
      const baseImg = container.querySelector<HTMLImageElement>('img');
      let disposed = false;
      let inView = false;
      let scanState: ScanState = 'idle';
      let loadToken = 0;
      let lastClipKey = '';
      let lastTransform = '';
      let lastOpacity = '';

      const clearVisual = () => {
        lastClipKey = '';
        lastTransform = '';
        lastOpacity = '';
        if (!scanLayer.hidden) scanLayer.hidden = true;
        scanLayer.style.opacity = '';
        clipPath.removeAttribute('d');
        clipPath.removeAttribute('transform');
        delete container.dataset.avatarScanActive;
      };

      const ensureLoaded = () => {
        if (scanState !== 'idle' || disposed) return;
        if (shouldSkipPortraitScan((navigator as NavigatorWithConnection).connection)) return;
        scanState = 'loading';
        const token = ++loadToken;
        const img = document.createElement('img');
        img.alt = '';
        img.setAttribute('aria-hidden', 'true');
        img.draggable = false;
        img.decoding = 'async';
        img.fetchPriority = 'low';
        img.className = styles.scanImg;
        if (scanSrcSet) img.srcset = scanSrcSet;
        img.src = scanSrc;

        const decodePromise =
          typeof img.decode === 'function'
            ? img.decode()
            : new Promise<void>((resolve, reject) => {
                if (img.complete && img.naturalWidth > 0) resolve();
                else {
                  img.addEventListener('load', () => resolve(), { once: true });
                  img.addEventListener('error', () => reject(new Error('Avatar scan load failed')), { once: true });
                }
              });

        void decodePromise
          .then(() => {
            if (disposed || token !== loadToken || !reg.isCurrent()) return;
            const bw = baseImg?.naturalWidth || img.naturalWidth;
            const bh = baseImg?.naturalHeight || img.naturalHeight;
            if (!isPortraitScanAligned(bw, bh, img.naturalWidth, img.naturalHeight)) {
              scanState = 'failed';
              return;
            }
            scanLayer.replaceChildren(img);
            scanState = 'ready';
            container.dataset.avatarScanReady = 'true';
            reg.invalidate();
          })
          .catch(() => {
            if (disposed || token !== loadToken) return;
            scanState = 'failed';
            scanLayer.replaceChildren();
            delete container.dataset.avatarScanReady;
          });
      };

      const reg = registerRevealSurface({
        kind: 'portrait',
        element: container,
        allowWhileWrapped: true,
        preserveCursorAppearance: true,
        revealOnOverlap: true,
        instantClip: true,
        getBounds() {
          return inView ? container.getBoundingClientRect() : null;
        },
        canReveal() {
          if (scanState === 'idle') ensureLoaded();
          return scanState === 'ready';
        },
        onContour(snap: Readonly<RevealContourSnapshot>) {
          if (scanState !== 'ready' || snap.weight <= 0) return;
          const rect = container.getBoundingClientRect();
          const sx = container.offsetWidth > 0 ? rect.width / container.offsetWidth : 1;
          const sy = container.offsetHeight > 0 ? rect.height / container.offsetHeight : 1;
          const localX = (snap.poseX - rect.left) / sx - container.clientLeft;
          const localY = (snap.poseY - rect.top) / sy - container.clientTop;
          if (snap.shape === 'box') {
            const boxPath = formatRoundedRectSvgPath(
              localX,
              localY,
              snap.boxWidth / sx,
              snap.boxHeight / sy,
              snap.boxRadius / Math.min(sx, sy),
            );
            const clipKey = `b:${boxPath}`;
            if (clipKey !== lastClipKey) {
              lastClipKey = clipKey;
              clipPath.setAttribute('d', boxPath);
            }
            if (lastTransform !== '') {
              lastTransform = '';
              clipPath.removeAttribute('transform');
            }
          } else {
            const clipKey = `f:${snap.pathVersion}`;
            if (clipKey !== lastClipKey) {
              lastClipKey = clipKey;
              clipPath.setAttribute('d', snap.fluidPath);
            }
            const transform = `translate(${localX.toFixed(2)} ${localY.toFixed(2)}) scale(${(snap.scale / sx).toFixed(4)} ${(snap.scale / sy).toFixed(4)}) translate(${-REVEAL_CONTOUR_ORIGIN} ${-REVEAL_CONTOUR_ORIGIN})`;
            if (transform !== lastTransform) {
              lastTransform = transform;
              clipPath.setAttribute('transform', transform);
            }
          }
          const opacity = snap.weight < 0.999 ? snap.weight.toFixed(3) : '';
          if (opacity !== lastOpacity) {
            lastOpacity = opacity;
            scanLayer.style.opacity = opacity;
          }
          if (scanLayer.hidden) scanLayer.hidden = false;
          if (container.dataset.avatarScanActive !== 'true') {
            container.dataset.avatarScanActive = 'true';
          }
        },
        onClear() {
          clearVisual();
        },
      });

      const onIntent = (event: PointerEvent) => {
        if (event.pointerType === 'mouse' && event.isPrimary && !event.buttons) {
          ensureLoaded();
        }
      };

      // Warm lazily once the Testimonials card nears the viewport so the very first edge touch is instant.
      const card = container.closest('figure') ?? container;
      card.addEventListener('pointerenter', onIntent, { passive: true, signal: controller.signal });
      container.addEventListener('pointerenter', onIntent, { passive: true, signal: controller.signal });

      let intersectionObserver: IntersectionObserver | undefined;
      if ('IntersectionObserver' in window) {
        intersectionObserver = new IntersectionObserver(
          ([entry]) => {
            inView = entry.isIntersecting;
            if (inView) ensureLoaded();
          },
          { rootMargin: '240px' },
        );
        intersectionObserver.observe(container);
      } else {
        inView = true;
      }

      cleanup = () => {
        disposed = true;
        loadToken++;
        controller.abort();
        intersectionObserver?.disconnect();
        reg.unregister();
        clearVisual();
        scanLayer.replaceChildren();
        delete container.dataset.avatarScanReady;
      };
    };

    mount();
    media.addEventListener('change', mount);
    return () => {
      media.removeEventListener('change', mount);
      cleanup?.();
    };
  }, [scanSrc, scanSrcSet, clipId]);

  return (
    <span
      ref={containerRef}
      data-avatar-reveal=""
      className={className ? `${styles.wrap} ${className}` : styles.wrap}
    >
      {children}
      {scanSrc && (
        <>
          <svg className={styles.clipSvg} width="0" height="0" aria-hidden="true" focusable="false">
            <defs>
              <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
                <path ref={clipPathRef} />
              </clipPath>
            </defs>
          </svg>
          <span
            ref={scanLayerRef}
            hidden
            aria-hidden="true"
            data-avatar-scan=""
            className={styles.scanLayer}
            style={{ clipPath: `url(#${clipId})`, WebkitClipPath: `url(#${clipId})` }}
          />
        </>
      )}
    </span>
  );
}
