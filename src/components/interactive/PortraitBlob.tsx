'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { CURSOR_ELIGIBLE_MEDIA } from './cursor-magnet';
import styles from './PortraitBlob.module.css';

interface Props {
  className?: string;
  scanSrc?: string;
  children: ReactNode;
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
    let revision = 0;
    const sync = () => {
      const current = ++revision;
      stop?.();
      stop = undefined;
      if (!media.matches || document.documentElement.hasAttribute('data-motion-paused')) return;
      void import('./portrait-blob-runtime').then(({ startPortraitBlob }) => {
        if (current !== revision) return;
        stop = startPortraitBlob(
          wrapper,
          photo,
          haloSvg,
          haloGroup,
          haloPath,
          droplet,
          scanSrc,
          scanLayerRef.current,
          scanClipPathRef.current,
        );
      }).catch(error => {
        if (current === revision) console.error('The enhanced portrait could not be started.', error);
      });
    };
    sync();
    media.addEventListener('change', sync);
    window.addEventListener('portfolio-motion-change', sync);
    return () => {
      revision++;
      media.removeEventListener('change', sync);
      window.removeEventListener('portfolio-motion-change', sync);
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
            <div
              ref={scanLayerRef}
              hidden
              aria-hidden="true"
              data-portrait-scan=""
              className={styles.scanLayer}
              style={{ clipPath: `url(#${scanClipId})`, WebkitClipPath: `url(#${scanClipId})` }}
            />
          </>
        )}
      </div>
    </div>
  );
}
