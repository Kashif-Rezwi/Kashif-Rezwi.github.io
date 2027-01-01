import { isPortraitScanAligned, shouldSkipPortraitScan } from '@/lib/portrait-blob';
import { CURSOR_ELIGIBLE_MEDIA, FOCUS_ELIGIBLE_MEDIA } from './cursor-magnet';
import {
  REVEAL_CONTOUR_ORIGIN,
  formatRoundedRectSvgPath,
  getActiveRevealSnapshot,
  getFocusRevealPose,
  onFocusRevealChange,
  registerRevealSurface,
  type RevealContourSnapshot,
} from './cursor-reveal';
import styles from './AvatarSkeletonReveal.module.css';

interface NavigatorWithConnection extends Navigator {
  connection?: { saveData?: boolean; effectiveType?: string };
}

type ScanState = 'idle' | 'loading' | 'ready' | 'failed';
type ScanMode = 'mouse' | 'focus' | 'xor';

export function startAvatarReveal(
  container: HTMLSpanElement,
  scanLayer: HTMLSpanElement,
  clipPath: SVGPathElement,
  focusMask: SVGPathElement,
  pointerMask: SVGPathElement,
  scanSrc: string,
  scanSrcSet: string | undefined,
  clipId: string,
) {
  const media = window.matchMedia(CURSOR_ELIGIBLE_MEDIA);
  const focusMedia = window.matchMedia(FOCUS_ELIGIBLE_MEDIA);
  const clipUrl = `url(#${clipId})`;
  const dualMask = CSS.supports('mask-composite', 'exclude');
  let cleanup: (() => void) | undefined;
  let syncPointerMedia: (() => void) | undefined;

  const mount = () => {
    cleanup?.();
    cleanup = undefined;
    syncPointerMedia = undefined;
    // Pointer eligibility is a subset of focus eligibility. A breakpoint
    // or input-device change alone must not discard an already decoded scan.
    if (!focusMedia.matches) return;

    const controller = new AbortController();
    const baseImg = container.querySelector<HTMLImageElement>('img');
    let disposed = false;
    let inView = false;
    let scanState: ScanState = 'idle';
    let lastMode: ScanMode | null = null;

    function setAttr(el: SVGPathElement, name: string, value: string) {
      if (el.getAttribute(name) !== value) el.setAttribute(name, value);
    }

    function paintPath(target: SVGPathElement, path: string, transform = '') {
      setAttr(target, 'd', path);
      if (transform) setAttr(target, 'transform', transform);
      else if (target.hasAttribute('transform')) target.removeAttribute('transform');
    }

    const clearVisual = () => {
      if (!lastMode) return;
      lastMode = null;
      scanLayer.hidden = true;
      scanLayer.style.opacity = '';
      scanLayer.style.clipPath = clipUrl;
      scanLayer.style.setProperty('-webkit-clip-path', clipUrl);
      scanLayer.style.maskImage = '';
      scanLayer.style.maskComposite = '';
      clipPath.removeAttribute('d');
      clipPath.removeAttribute('transform');
      delete container.dataset.avatarScanActive;
      delete container.dataset.avatarScanMode;
    };

    const ensureLoaded = () => {
      if (scanState !== 'idle' || disposed) return;
      if (shouldSkipPortraitScan((navigator as NavigatorWithConnection).connection)) return;
      scanState = 'loading';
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
          if (disposed || !reg.isCurrent()) return;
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
          sync();
        })
        .catch(() => {
          if (disposed || !reg.isCurrent()) return;
          scanState = 'failed';
          clearVisual();
          scanLayer.replaceChildren();
          delete container.dataset.avatarScanReady;
        });
    };

    const sync = (override?: Readonly<RevealContourSnapshot> | null) => {
      if (disposed || !inView) { clearVisual(); return; }
      const focus = getFocusRevealPose();
      const focusVisible = focusMedia.matches && focus.active && focus.opacity > 0.005;
      const snap = media.matches ? (override === undefined ? getActiveRevealSnapshot(reg.token) : override) : null;
      const mouse = snap && snap.weight > 0.001 ? snap : null;
      if (!focusVisible && !mouse) { clearVisual(); return; }

      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height || rect.bottom <= 0 || rect.top >= window.innerHeight ||
          rect.right <= 0 || rect.left >= window.innerWidth) { clearVisual(); return; }
      const focused = focusVisible &&
        focus.x + focus.width / 2 > rect.left && focus.x - focus.width / 2 < rect.right &&
        focus.y + focus.height / 2 > rect.top && focus.y - focus.height / 2 < rect.bottom;
      if (!focused && !mouse) { clearVisual(); return; }
      if (scanState !== 'ready') { ensureLoaded(); return; }

      const sx = container.offsetWidth > 0 ? rect.width / container.offsetWidth : 1;
      const sy = container.offsetHeight > 0 ? rect.height / container.offsetHeight : 1;
      const localX = (x: number) => (x - rect.left) / sx - container.clientLeft;
      const localY = (y: number) => (y - rect.top) / sy - container.clientTop;
      const boxPath = (x: number, y: number, w: number, h: number, r: number) =>
        formatRoundedRectSvgPath(localX(x), localY(y), w / sx, h / sy, r / Math.min(sx, sy));

      function paintMouse(target: SVGPathElement, contour: Readonly<RevealContourSnapshot>) {
        if (contour.shape === 'box') {
          paintPath(target, boxPath(contour.poseX, contour.poseY, contour.boxWidth, contour.boxHeight, contour.boxRadius));
        } else {
          const transform = `translate(${localX(contour.poseX).toFixed(2)} ${localY(contour.poseY).toFixed(2)}) scale(${(contour.scale / sx).toFixed(4)} ${(contour.scale / sy).toFixed(4)}) translate(${-REVEAL_CONTOUR_ORIGIN} ${-REVEAL_CONTOUR_ORIGIN})`;
          paintPath(target, contour.fluidPath, transform);
        }
      }

      // Two independently inverting wrappers cancel where their painted shapes overlap.
      // Use alpha-mask XOR only in that case; ordinary mouse/focus keeps the cheaper SVG clip.
      let mode: ScanMode;
      let opacity: number;
      if (focused) {
        const focusPath = boxPath(focus.x, focus.y, focus.width, focus.height, focus.radius);
        if (mouse && dualMask) {
          mode = 'xor';
          opacity = 1;
          paintPath(focusMask, focusPath);
          setAttr(focusMask, 'opacity', focus.opacity.toFixed(3));
          paintMouse(pointerMask, mouse);
          setAttr(pointerMask, 'opacity', mouse.weight.toFixed(3));
        } else {
          mode = 'focus';
          opacity = focus.opacity;
          paintPath(clipPath, focusPath);
        }
      } else if (mouse) {
        mode = 'mouse';
        opacity = mouse.weight;
        paintMouse(clipPath, mouse);
      } else {
        return;
      }

      if (mode !== lastMode) {
        lastMode = mode;
        scanLayer.style.clipPath = mode === 'xor' ? 'none' : clipUrl;
        scanLayer.style.setProperty('-webkit-clip-path', scanLayer.style.clipPath);
        scanLayer.style.maskImage = mode === 'xor' ? `url(#${clipId}-focus), url(#${clipId}-pointer)` : '';
        scanLayer.style.maskComposite = mode === 'xor' ? 'exclude' : '';
        container.dataset.avatarScanActive = 'true';
        container.dataset.avatarScanMode = mode;
      }
      const value = opacity < 0.999 ? opacity.toFixed(3) : '';
      if (scanLayer.style.opacity !== value) scanLayer.style.opacity = value;
      if (scanLayer.hidden) scanLayer.hidden = false;
    };

    const reg = registerRevealSurface({
      kind: 'portrait',
      element: container,
      allowWhileWrapped: true,
      preserveCursorAppearance: true,
      revealOnOverlap: true,
      instantClip: true,
      getBounds() {
        return inView && media.matches ? container.getBoundingClientRect() : null;
      },
      canReveal() {
        if (!media.matches) return false;
        if (scanState === 'idle') ensureLoaded();
        return scanState === 'ready';
      },
      onContour: sync,
      onClear: () => sync(null),
    });
    const unsubscribeFocus = onFocusRevealChange(() => sync());

    const onIntent = (event: PointerEvent) => {
      if (media.matches && event.pointerType === 'mouse' && event.isPrimary && !event.buttons) {
        ensureLoaded();
      }
    };

    // Warm lazily once the Testimonials card nears the viewport so the very first edge touch is instant.
    const card = container.closest('figure') ?? container;
    card.addEventListener('pointerenter', onIntent, { passive: true, signal: controller.signal });

    let intersectionObserver: IntersectionObserver | undefined;
    if ('IntersectionObserver' in window) {
      intersectionObserver = new IntersectionObserver(
        ([entry]) => {
          inView = entry.isIntersecting;
          if (inView && media.matches) ensureLoaded();
          sync();
        },
        { rootMargin: '240px' },
      );
      intersectionObserver.observe(container);
    } else {
      inView = true;
      sync();
    }

    syncPointerMedia = () => {
      if (media.matches) {
        if (inView) ensureLoaded();
        reg.invalidate();
      } else {
        reg.clear('media');
      }
      sync();
    };

    cleanup = () => {
      disposed = true;
      controller.abort();
      intersectionObserver?.disconnect();
      unsubscribeFocus();
      reg.unregister();
      clearVisual();
      scanLayer.replaceChildren();
      delete container.dataset.avatarScanReady;
    };
  };

  mount();
  const onPointerMediaChange = () => syncPointerMedia?.();
  media.addEventListener('change', onPointerMediaChange);
  focusMedia.addEventListener('change', mount);
  return () => {
    media.removeEventListener('change', onPointerMediaChange);
    focusMedia.removeEventListener('change', mount);
    cleanup?.();
  };
}
