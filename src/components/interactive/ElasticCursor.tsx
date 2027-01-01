'use client';

import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { usePathname } from 'next/navigation';
import { CURSOR_ELIGIBLE_MEDIA, FOCUS_ELIGIBLE_MEDIA } from './cursor-magnet';
import { trackFocus, type FocusBridge } from './cursor-focus';
import type { trackPointer } from './cursor-pointer';
import type { RevealClearReason } from './cursor-reveal';
import { FLUID_BOX_SIZE } from './elastic-motion';
import styles from './ElasticCursor.module.css';
import {
  CURSOR_LAB_UNLOCK_EVENT,
  DEFAULT_CURSOR_SHADE,
  FLUID_OFFSETS,
  createKnockDetector,
  cursorLabUrl,
  getCursorShade,
  readCursorLab,
  readSavedCursorShade,
  themedColor,
  wrapInversion,
  wrapPaint,
  writeSavedCursorShade,
  type CursorShade,
} from './cursor-shades';

const CursorShadeLab = lazy(() => import('./CursorShadeLab'));

interface LabState {
  open: boolean;
  collapsed: boolean;
  shade: CursorShade;
}

const DEFAULT_LAB_STATE: LabState = {
  open: false,
  collapsed: false,
  shade: DEFAULT_CURSOR_SHADE,
};

function isEditableElement(target: EventTarget | null) {
  if (!(target instanceof Element)) return false;
  return !!target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])');
}

function readShadeAttr(el: Element | null) {
  return el?.closest<HTMLElement>('[data-cursor-shade]')?.dataset.cursorShade ?? null;
}

function readEffectiveLabState(): LabState {
  if (typeof window === 'undefined') return DEFAULT_LAB_STATE;
  const fromUrl = readCursorLab(new URLSearchParams(window.location.search));
  const saved = readSavedCursorShade();
  return {
    open: fromUrl.unlocked,
    collapsed: false,
    shade: fromUrl.hasExplicitShade ? fromUrl.shade : (saved ?? DEFAULT_CURSOR_SHADE),
  };
}

export default function ElasticCursor() {
  const pathname = usePathname();
  const shades = useId();
  const [lab, setLab] = useState<LabState>(DEFAULT_LAB_STATE);
  const [previewShadeId, setPreviewShadeId] = useState<string | null>(null);
  const [gooeyPaused, setGooeyPaused] = useState(false);
  const activeShade = previewShadeId ? getCursorShade(previewShadeId) : lab.shade;
  const inversion = wrapInversion(activeShade);
  const paint = {
    '--cursor-wrap-paint': wrapPaint(activeShade),
    ...(inversion ? { '--inversion': inversion } : {}),
  } as CSSProperties;
  const outer = useRef<HTMLDivElement>(null);
  const invertPath = useRef<SVGPathElement>(null);
  const strokeSvg = useRef<SVGSVGElement>(null);
  const strokePath = useRef<SVGPathElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const focus = useRef<HTMLDivElement>(null);
  const invalidateRef = useRef<(() => void) | null>(null);
  const clearRevealRef = useRef<((reason: RevealClearReason) => void) | null>(null);
  const prevPathnameRef = useRef(pathname);
  const labRef = useRef<LabState>(DEFAULT_LAB_STATE);

  useEffect(() => {
    labRef.current = lab;
  }, [lab]);

  const syncLabUrl = useCallback((next: CursorShade | null) => {
    try {
      const target = cursorLabUrl(window.location.href, next);
      if (target.href !== window.location.href) {
        window.history.replaceState(null, '', target);
      }
    } catch {
      // Ignore history restrictions in sandboxed environments.
    }
  }, []);

  const openLab = useCallback(() => {
    const next = { ...labRef.current, open: true, collapsed: false };
    labRef.current = next;
    syncLabUrl(next.shade);
    setLab(prev => ({ ...prev, open: true, collapsed: false }));
  }, [syncLabUrl]);

  const handleToggleCollapsed = useCallback(() => {
    setLab(prev => ({ ...prev, collapsed: !prev.collapsed }));
  }, []);

  const handleSelectShade = useCallback((nextShade: CursorShade) => {
    writeSavedCursorShade(nextShade);
    labRef.current = { ...labRef.current, shade: nextShade };
    if (labRef.current.open) syncLabUrl(nextShade);
    setLab(prev => ({ ...prev, shade: nextShade }));
  }, [syncLabUrl]);

  const handleCloseLab = useCallback(() => {
    labRef.current = { ...labRef.current, open: false, collapsed: false };
    setPreviewShadeId(null);
    syncLabUrl(null);
    setLab(prev => ({ ...prev, open: false, collapsed: false }));
  }, [syncLabUrl]);

  useEffect(() => {
    const syncFromLocation = () => {
      const next = readEffectiveLabState();
      labRef.current = {
        open: next.open,
        collapsed: next.open ? labRef.current.collapsed : false,
        shade: next.shade,
      };
      if (next.open) writeSavedCursorShade(next.shade);
      else setPreviewShadeId(null);
      setLab(prev => ({
        open: next.open,
        collapsed: next.open ? prev.collapsed : false,
        shade: next.shade,
      }));
    };
    syncFromLocation();
    window.addEventListener('popstate', syncFromLocation);
    return () => window.removeEventListener('popstate', syncFromLocation);
  }, [pathname]);

  useEffect(() => {
    const controller = new AbortController();
    const knocks = createKnockDetector();
    const onUnlockEvent = () => openLab();
    const onDocumentClick = (event: MouseEvent) => {
      if (event.button !== 0 || !(event.target instanceof Element)) return;
      if (!event.target.closest('[data-portrait-blob]')) {
        knocks.reset();
        return;
      }
      if (knocks.tap(performance.now())) {
        openLab();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        !event.altKey ||
        !event.shiftKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.repeat ||
        event.code !== 'KeyG' ||
        isEditableElement(event.target)
      ) {
        return;
      }
      event.preventDefault();
      if (labRef.current.open) handleCloseLab();
      else openLab();
    };
    window.addEventListener(CURSOR_LAB_UNLOCK_EVENT, onUnlockEvent, { signal: controller.signal });
    document.addEventListener('click', onDocumentClick, { signal: controller.signal, passive: true });
    document.addEventListener('keydown', onKeyDown, { signal: controller.signal });
    return () => controller.abort();
  }, [handleCloseLab, openLab]);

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
    if (
      !blob ||
      !fillEl ||
      !svg ||
      !pathEl ||
      !dot ||
      !focusEl ||
      !window.ResizeObserver ||
      !supportsInvert
    ) {
      setGooeyPaused(true);
      return;
    }

    const cursorMedia = window.matchMedia(CURSOR_ELIGIBLE_MEDIA);
    const focusMedia = window.matchMedia(FOCUS_ELIGIBLE_MEDIA);
    let cursorController: ReturnType<typeof trackPointer> | undefined;
    let cursorRevision = 0;
    let focusController: ReturnType<typeof trackFocus> | undefined;
    let wrappedPointerControl: Element | null = null;
    let coveredPointerControl: Element | null = null;
    const focusBridge: FocusBridge = {
      getSanctuary: () => focusController?.getSanctuary() ?? null,
      pulse: strength => focusController?.pulse(strength),
    };

    const syncPaused = () => {
      setGooeyPaused(!cursorMedia.matches && !focusMedia.matches);
    };

    const syncCursor = (stopReason: RevealClearReason = 'media') => {
      const revision = ++cursorRevision;
      cursorController?.stop(stopReason);
      cursorController = undefined;
      wrappedPointerControl = null;
      coveredPointerControl = null;
      if (cursorMedia.matches) {
        void import('./cursor-pointer').then(({ trackPointer }) => {
          if (revision !== cursorRevision) return;
          cursorController = trackPointer(
            {
              blob,
              invertPath: fillEl,
              strokeSvg: svg,
              strokePath: pathEl,
              dot,
              outerFluidClass: styles.outerFluid,
            },
            focusBridge,
            control => {
              wrappedPointerControl = control;
              setPreviewShadeId(readShadeAttr(control));
              focusController?.invalidate();
            },
            control => {
              coveredPointerControl = control;
              focusController?.invalidate();
            },
          );
          focusController?.invalidate();
        }).catch(error => {
          if (revision === cursorRevision) console.error('The enhanced pointer could not be started.', error);
        });
      }
      focusController?.invalidate();
      syncPaused();
    };
    const onCursorMediaChange = () => syncCursor('media');
    const syncFocus = () => {
      focusController?.stop();
      focusController = focusMedia.matches
        ? trackFocus(
            focusEl,
            () => wrappedPointerControl,
            () => coveredPointerControl,
            reason => {
              if (!wrappedPointerControl) {
                setPreviewShadeId(readShadeAttr(focusController?.getSanctuary()?.el ?? null));
              }
              cursorController?.onFocusChange(reason);
            },
          )
        : undefined;
      cursorController?.onFocusChange('sync');
      syncPaused();
    };

    invalidateRef.current = () => {
      cursorController?.invalidate();
      focusController?.invalidate();
    };
    clearRevealRef.current = reason => {
      cursorController?.clearReveal(reason);
    };
    syncFocus();
    syncCursor('media');
    cursorMedia.addEventListener('change', onCursorMediaChange);
    focusMedia.addEventListener('change', syncFocus);
    return () => {
      cursorRevision++;
      cursorMedia.removeEventListener('change', onCursorMediaChange);
      focusMedia.removeEventListener('change', syncFocus);
      invalidateRef.current = null;
      clearRevealRef.current = null;
      cursorController?.stop('unmount');
      focusController?.stop();
    };
  }, []);

  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      clearRevealRef.current?.('route');
    }
    invalidateRef.current?.();
  }, [pathname, lab.open, lab.collapsed]);

  return (
    <>
      <div
        ref={outer}
        hidden
        aria-hidden="true"
        data-cursor-layer="outer"
        style={paint}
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
          <defs>
            <linearGradient id={shades} x2="80%" y2="100%">
              {FLUID_OFFSETS.map((offset, index) => (
                <stop
                  key={offset}
                  offset={offset}
                  stopColor={themedColor(activeShade.light.fluid[index], activeShade.dark.fluid[index])}
                />
              ))}
            </linearGradient>
          </defs>
          <path ref={invertPath} fill={`url(#${shades}) #fff`} />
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
      <div
        ref={inner}
        hidden
        aria-hidden="true"
        data-cursor-layer="dot"
        className={`${styles.layer} ${styles.dot} fixed left-0 top-0 pointer-events-none`}
      />
      <div
        ref={focus}
        hidden
        aria-hidden="true"
        data-cursor-layer="focus"
        style={paint}
        className={`${styles.focus} fixed left-0 top-0 pointer-events-none`}
      />
      {lab.open && (
        <Suspense fallback={null}>
          <CursorShadeLab
            shade={lab.shade}
            collapsed={lab.collapsed}
            paused={gooeyPaused}
            onSelect={handleSelectShade}
            onToggleCollapsed={handleToggleCollapsed}
            onClose={handleCloseLab}
          />
        </Suspense>
      )}
    </>
  );
}
