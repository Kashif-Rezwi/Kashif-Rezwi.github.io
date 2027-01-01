'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import styles from './AvatarSkeletonReveal.module.css';

interface Props {
  scanSrc?: string;
  scanSrcSet?: string;
  className?: string;
  children: ReactNode;
}

/**
 * Uses the painted pointer and focus contours to reveal the same paired scan.
 * The scan is decorative; the real profile link retains its native behavior.
 */
export default function AvatarSkeletonReveal({ scanSrc, scanSrcSet, className, children }: Props) {
  const rawId = useId();
  const clipId = `avatar-scan-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const containerRef = useRef<HTMLSpanElement>(null);
  const scanLayerRef = useRef<HTMLSpanElement>(null);
  const clipPathRef = useRef<SVGPathElement>(null);
  const focusMaskRef = useRef<SVGPathElement>(null);
  const pointerMaskRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const scanLayer = scanLayerRef.current;
    const clipPath = clipPathRef.current;
    const focusMask = focusMaskRef.current;
    const pointerMask = pointerMaskRef.current;
    if (
      !scanSrc ||
      !container ||
      !scanLayer ||
      !clipPath ||
      !focusMask ||
      !pointerMask ||
      !window.ResizeObserver ||
      !CSS.supports('clip-path', 'url(#a)')
    ) {
      return;
    }

    let mounted = true;
    let cleanup: (() => void) | undefined;
    async function start(target: HTMLSpanElement) {
      try {
        const { startAvatarReveal } = await import('./avatar-reveal-runtime');
        if (!mounted || !scanLayer || !clipPath || !focusMask || !pointerMask || !scanSrc) return;
        cleanup = startAvatarReveal(target, scanLayer, clipPath, focusMask, pointerMask, scanSrc, scanSrcSet, clipId);
      } catch (error) {
        if (mounted) console.error('The enhanced avatar could not be started.', error);
      }
    }

    const observer = 'IntersectionObserver' in window
      ? new IntersectionObserver(([entry]) => {
          if (!entry?.isIntersecting) return;
          observer?.disconnect();
          void start(container);
        }, { rootMargin: '600px 0px' })
      : null;
    if (observer) observer.observe(container);
    else void start(container);

    return () => {
      mounted = false;
      observer?.disconnect();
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
              <mask id={`${clipId}-focus`} x="0" y="0" width="1" height="1" maskContentUnits="userSpaceOnUse" style={{ maskType: 'alpha' }}>
                <path ref={focusMaskRef} fill="white" />
              </mask>
              <mask id={`${clipId}-pointer`} x="0" y="0" width="1" height="1" maskContentUnits="userSpaceOnUse" style={{ maskType: 'alpha' }}>
                <path ref={pointerMaskRef} fill="white" />
              </mask>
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
