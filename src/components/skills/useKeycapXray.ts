'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { CURSOR_ELIGIBLE_MEDIA, FOCUS_ELIGIBLE_MEDIA } from '@/components/interactive/cursor-magnet';
import {
  getActiveRevealSnapshot,
  getFocusRevealPose,
  onFocusRevealChange,
  registerRevealSurface,
  type RevealContourSnapshot,
} from '@/components/interactive/cursor-reveal';
import type { SpareKeycapData } from '@/data/skill-inventory';
import {
  computeKeycapFluidMatrix,
  createKeycapXrayPainter,
  multiply2dLinear,
  parseCss2dLinear,
  rectsOverlap,
} from '@/lib/keycap-xray';
import styles from './KeycapReplacementKit.module.css';

type CapEntry = {
  slot: HTMLElement;
  cap: HTMLButtonElement;
  floating: HTMLElement;
  paint: ReturnType<typeof createKeycapXrayPainter>;
};

function isVisible(rect: DOMRect) {
  return rect.width > 0 && rect.height > 0 &&
    rect.bottom > 0 && rect.top < window.innerHeight &&
    rect.right > 0 && rect.left < window.innerWidth;
}

/** DOM-only X-ray painting: no React renders on contour frames. */
export function useKeycapXray(
  surfaceRef: RefObject<HTMLDivElement | null>,
  visible: boolean,
  dragging: RefObject<Set<string>>,
  idPrefix: string,
  caps: readonly SpareKeycapData[],
) {
  const visibleRef = useRef(false);
  const controller = useRef<{ clear: () => void; sync: () => void } | null>(null);

  useEffect(() => {
    const surface = surfaceRef.current;
    if (!surface) return;
    const pointerMedia = matchMedia(CURSOR_ELIGIBLE_MEDIA);
    const focusMedia = matchMedia(FOCUS_ELIGIBLE_MEDIA);
    const entries: CapEntry[] = [];
    for (const cap of surface.querySelectorAll<HTMLButtonElement>('button[data-cap-id]')) {
      const id = cap.dataset.capId;
      const slot = cap.closest<HTMLElement>(`.${styles.capSlot}`);
      const floating = cap.closest<HTMLElement>(`.${styles.capFloat}`);
      const svg = cap.querySelector<SVGSVGElement>('svg[data-cap-xray]');
      const group = svg?.querySelector<SVGGElement>('[data-cap-xray-group]');
      const clip = svg?.querySelector<SVGPathElement>('[data-cap-xray-clip]');
      const xor = svg?.querySelector<SVGPathElement>('[data-cap-xray-xor]');
      if (!id || !slot || !floating || !svg || !group || !clip || !xor) continue;
      entries.push({
        cap,
        slot,
        floating,
        paint: createKeycapXrayPainter(svg, group, clip, xor, `url(#${idPrefix}-c-${id})`, `url(#${idPrefix}-m-${id})`),
      });
    }
    // Reuse the per-cap matrix buffer; read all geometry before painting any cap.
    const matrices: (string | null)[] = new Array(entries.length).fill(null);
    let transitionFrame = 0;
    let activeMode: 'mouse' | 'focus' | 'xor' | undefined;
    let disposed = false;

    function cancelTransition() {
      if (transitionFrame) cancelAnimationFrame(transitionFrame);
      transitionFrame = 0;
    }

    function setActiveMode(next?: typeof activeMode) {
      if (activeMode === next) return;
      activeMode = next;
      if (next) {
        surface!.dataset.kitXrayActive = 'true';
        surface!.dataset.kitXrayMode = next;
      } else {
        delete surface!.dataset.kitXrayActive;
        delete surface!.dataset.kitXrayMode;
      }
    }

    function clear() {
      cancelTransition();
      if (!activeMode) return;
      for (const entry of entries) entry.paint.off();
      setActiveMode();
    }

    function sync(override?: Readonly<RevealContourSnapshot> | null) {
      if (disposed) return;
      if (!visibleRef.current || (!pointerMedia.matches && !focusMedia.matches)) {
        clear();
        return;
      }
      const bounds = surface!.getBoundingClientRect();
      if (!isVisible(bounds)) {
        clear();
        return;
      }

      const focus = getFocusRevealPose();
      const focusActive = focusMedia.matches && focus.active && focus.opacity > 0.005 &&
        focus.width > 1 && focus.height > 1 && (focus.target === surface || rectsOverlap(
          focus.x - focus.width / 2, focus.y - focus.height / 2,
          focus.x + focus.width / 2, focus.y + focus.height / 2,
          bounds.left, bounds.top, bounds.right, bounds.bottom,
        ));
      const snap = override !== undefined ? override : getActiveRevealSnapshot(reg.token);
      const mouseActive = pointerMedia.matches && dragging.current.size === 0 &&
        snap && snap.weight > 0.001 && snap.shape === 'fluid' && snap.fluidPath;

      if (!focusActive && !mouseActive) {
        clear();
        return;
      }

      const focusOpacity = focus.opacity.toFixed(3);
      if (!mouseActive || !snap) {
        cancelTransition();
        for (const entry of entries) entry.paint.full(focusOpacity);
        setActiveMode('focus');
        return;
      }

      const half = snap.baseRadius * snap.scale + 10;
      let anyHit = false;
      let needsTransitionFrame = false;
      for (let i = 0; i < entries.length; i++) {
        const { cap, slot, floating } = entries[i];
        const rect = cap.getBoundingClientRect();
        matrices[i] = null;
        if (rect.width <= 0 || rect.height <= 0 || !rectsOverlap(
          snap.poseX - half, snap.poseY - half, snap.poseX + half, snap.poseY + half,
          rect.left, rect.top, rect.right, rect.bottom,
        )) continue;
        const linear = multiply2dLinear(
          multiply2dLinear(
            parseCss2dLinear(getComputedStyle(slot).transform),
            parseCss2dLinear(getComputedStyle(floating).transform),
          ),
          parseCss2dLinear(getComputedStyle(cap).transform),
        );
        const matrix = computeKeycapFluidMatrix(
          rect.left, rect.top, rect.width, rect.height, cap.offsetWidth, cap.offsetHeight,
          linear, snap.poseX, snap.poseY, snap.origin, snap.scale,
        );
        if (!matrix) continue;
        matrices[i] = matrix;
        anyHit = true;
        if (!needsTransitionFrame) {
          needsTransitionFrame = slot.getAnimations?.().some((a) => a.playState === 'running') ||
            floating.getAnimations?.().some((a) => a.playState === 'running') ||
            cap.getAnimations?.().some((a) => a.playState === 'running') || false;
        }
      }

      const opacity = focusActive ? focusOpacity : snap.weight.toFixed(3);
      const mode = focusActive ? 'xor' : 'clip';
      for (let i = 0; i < entries.length; i++) {
        const { paint } = entries[i];
        const matrix = matrices[i];
        if (matrix) paint.masked(mode, opacity, snap.pathVersion, snap.fluidPath, matrix);
        else if (focusActive) paint.full(focusOpacity);
        else paint.off();
      }
      if (needsTransitionFrame && !transitionFrame) {
        transitionFrame = requestAnimationFrame(() => {
          transitionFrame = 0;
          sync();
        });
      } else if (!needsTransitionFrame) cancelTransition();
      setActiveMode(focusActive ? (anyHit ? 'xor' : 'focus') : anyHit ? 'mouse' : undefined);
    }

    const reg = registerRevealSurface({
      kind: 'macbook',
      element: surface,
      preserveCursorAppearance: true,
      revealOnOverlap: true,
      instantClip: true,
      getBounds() {
        if (!visibleRef.current || dragging.current.size > 0) return null;
        const rect = surface.getBoundingClientRect();
        return isVisible(rect) ? rect : null;
      },
      canReveal: () => visibleRef.current && dragging.current.size === 0 && pointerMedia.matches,
      onContour: sync,
      onClear: () => sync(null),
    });
    const unsub = onFocusRevealChange(() => sync());
    const onMediaChange = () => sync();
    pointerMedia.addEventListener('change', onMediaChange);
    focusMedia.addEventListener('change', onMediaChange);
    controller.current = { clear, sync: () => sync() };
    sync();

    return () => {
      disposed = true;
      controller.current = null;
      pointerMedia.removeEventListener('change', onMediaChange);
      focusMedia.removeEventListener('change', onMediaChange);
      unsub();
      reg.unregister();
      clear();
    };
  }, [surfaceRef, idPrefix, caps, dragging]);

  useEffect(() => {
    visibleRef.current = visible;
    if (visible) controller.current?.sync();
    else controller.current?.clear();
  }, [visible]);

  return controller;
}
