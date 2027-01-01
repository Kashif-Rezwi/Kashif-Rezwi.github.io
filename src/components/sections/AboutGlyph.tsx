'use client';

import { useEffect, useRef } from 'react';
import type { DisplayController, GlyphFrame } from 'nanodes';
import styles from './About.module.css';

const transition = 'cluster';

export default function AboutGlyph({ frames }: { frames: GlyphFrame[] }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let mounted = true;
    let display: DisplayController | undefined;

    async function mount(target: HTMLDivElement) {
      try {
        const { mountDisplay } = await import('nanodes');
        if (!mounted) return;
        display = mountDisplay(target, frames, {
          variant: 'text',
          transition,
          autoplay: false,
          branding: false,
        });
      } catch (error) {
        if (mounted) console.error('The About Nanodes display could not be rendered.', error);
      }
    }

    // Observe the sized preview while the renderer's host is still empty.
    const preview = host.parentElement;
    let observer: IntersectionObserver | undefined;
    if (preview && 'IntersectionObserver' in window) {
      observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        observer?.disconnect();
        void mount(host);
      }, { rootMargin: '200px 0px' });
      observer.observe(preview);
    } else {
      void mount(host);
    }

    return () => {
      mounted = false;
      observer?.disconnect();
      display?.destroy();
    };
  }, [frames]);

  return <div ref={hostRef} className={styles.host} />;
}
