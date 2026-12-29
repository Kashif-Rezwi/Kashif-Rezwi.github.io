'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { CURSOR_ELIGIBLE_MEDIA, FOCUS_ELIGIBLE_MEDIA } from './cursor-magnet';
import { trackFocus, type FocusBridge } from './cursor-focus';
import { trackPointer } from './cursor-pointer';
import { FLUID_BOX_ORIGIN, FLUID_BOX_SIZE } from './elastic-motion';
import styles from './ElasticCursor.module.css';

export default function ElasticCursor() {
  const pathname = usePathname();
  const outer = useRef<HTMLDivElement>(null);
  const invertPath = useRef<SVGPathElement>(null);
  const strokeSvg = useRef<SVGSVGElement>(null);
  const strokePath = useRef<SVGPathElement>(null);
  const convergeStroke = useRef<SVGCircleElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const focus = useRef<HTMLDivElement>(null);
  const invalidateRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const blob = outer.current;
    const fillEl = invertPath.current;
    const svg = strokeSvg.current;
    const pathEl = strokePath.current;
    const convergeStrokeEl = convergeStroke.current;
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
      !convergeStrokeEl ||
      !dot ||
      !focusEl ||
      !window.ResizeObserver ||
      !supportsInvert
    ) {
      return;
    }

    const cursorMedia = window.matchMedia(CURSOR_ELIGIBLE_MEDIA);
    const focusMedia = window.matchMedia(FOCUS_ELIGIBLE_MEDIA);
    let cursorController: ReturnType<typeof trackPointer> | undefined;
    let focusController: ReturnType<typeof trackFocus> | undefined;
    let wrappedPointerControl: Element | null = null;
    const focusBridge: FocusBridge = {
      getSanctuary: () => focusController?.getSanctuary() ?? null,
      pulse: strength => focusController?.pulse(strength),
    };

    const syncCursor = () => {
      cursorController?.stop();
      wrappedPointerControl = null;
      cursorController = cursorMedia.matches
        ? trackPointer(
            {
              blob,
              invertPath: fillEl,
              strokeSvg: svg,
              strokePath: pathEl,
              convergeStroke: convergeStrokeEl,
              dot,
              outerFluidClass: styles.outerFluid,
            },
            focusBridge,
            control => {
              wrappedPointerControl = control;
              focusController?.invalidate();
            },
          )
        : undefined;
      focusController?.invalidate();
    };
    const syncFocus = () => {
      focusController?.stop();
      focusController = focusMedia.matches
        ? trackFocus(
            focusEl,
            () => wrappedPointerControl,
            () => cursorController?.onFocusChange(),
          )
        : undefined;
      cursorController?.onFocusChange();
    };

    invalidateRef.current = () => {
      cursorController?.invalidate();
      focusController?.invalidate();
    };
    syncFocus();
    syncCursor();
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

  return (
    <>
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
        <circle
          ref={convergeStroke}
          cx={FLUID_BOX_ORIGIN}
          cy={FLUID_BOX_ORIGIN}
          r="0"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          style={{ opacity: 0 }}
          data-cursor-converge-stroke=""
        />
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
        className={`${styles.focus} fixed left-0 top-0 pointer-events-none`}
      />
    </>
  );
}
