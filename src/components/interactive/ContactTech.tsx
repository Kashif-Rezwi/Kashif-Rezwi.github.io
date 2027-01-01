'use client';

import { useEffect, useRef } from 'react';
import styles from './ContactTech.module.css';

export default function ContactTech({ techNames }: { techNames: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    let disposed = false;
    let destroy: (() => void) | undefined;

    async function mount(target: HTMLDivElement) {
      try {
        const [{ mountDisplay, prepareFrames }, { contactTech }] = await Promise.all([
          import('nanodes'), import('@/lib/contact-tech'),
        ]);
        if (disposed) return;

        const scenes = contactTech.map((tech) => ({
          label: tech.name,
          color: tech.color,
          nodes: [
            { type: 'svg' as const, path: tech.svg, scale: tech.scaleModifier },
            {
              type: 'text' as const,
              text: tech.name === 'REACT QUERY' ? 'REACT\nQUERY' : tech.name,
              align: 'center' as const,
            },
          ],
        }));
        const frames = prepareFrames(scenes, { columns: 38, rows: 20, gap: 2 });
        const display = mountDisplay(target, frames, {
          autoplay: !document.documentElement.hasAttribute('data-motion-paused'),
          pauseOnHover: window.matchMedia('(any-hover: hover)').matches,
        });
        function syncMotion() {
          if (document.documentElement.hasAttribute('data-motion-paused')) display.pause();
          else display.play();
        }
        window.addEventListener('portfolio-motion-change', syncMotion);
        const glyph = target.querySelector<HTMLElement>('.nanodes-glyph');
        function releasePointerFocus(event: MouseEvent) {
          // Release pointer focus so autoplay can resume. Keyboard focus stays in place.
          if (event.detail > 0) glyph?.blur();
        }
        if (glyph) {
          glyph.title = 'Click to cycle tech stack';
          glyph.addEventListener('click', releasePointerFocus);
        }

        destroy = () => {
          glyph?.removeEventListener('click', releasePointerFocus);
          window.removeEventListener('portfolio-motion-change', syncMotion);
          display.destroy();
        };
      } catch (error) {
        if (disposed) return;
        target.textContent = techNames;
        console.error('The tech stack visualization could not be rendered.', error);
      }
    }

    function dispose() {
      disposed = true;
      destroy?.();
      destroy = undefined;
    }

    function onPageHide(event: PageTransitionEvent) {
      if (!event.persisted) dispose();
    }

    let observer: IntersectionObserver | undefined;
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        observer?.disconnect();
        void mount(host);
      }, { rootMargin: '300px' });
      observer.observe(host);
    } else {
      void mount(host);
    }
    window.addEventListener('pagehide', onPageHide);
    return () => {
      observer?.disconnect();
      window.removeEventListener('pagehide', onPageHide);
      dispose();
    };
  }, [techNames]);

  return (
    <div className={styles['contact-tech']}>
      <div id="ascii-interactive-zone" ref={ref} />
      <noscript><p>{techNames}</p></noscript>
    </div>
  );
}
