'use client';

import { useEffect, useRef } from 'react';
import { contactTech } from '@/lib/contact-tech';
import styles from './ContactTech.module.css';

const techNames = contactTech.map((tech) => tech.name).join(' · ');
const fallback = techNames.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export default function ContactTech() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    let disposed = false;
    let destroy: (() => void) | undefined;

    async function mount(target: HTMLDivElement) {
      try {
        const { mountDisplay, prepareFrames } = await import('nanodes');
        if (disposed) return;

        const scenes = contactTech.map((tech) => ({
          label: tech.name,
          color: tech.color,
          nodes: [
            { type: 'svg' as const, path: tech.svg, scale: tech.scaleModifier },
            // Keep the complete name legible within the fixed-width grid.
            {
              type: 'text' as const,
              text: tech.name === 'REACT QUERY' ? 'REACT\nQUERY' : tech.name,
              align: 'center' as const,
            },
          ],
        }));
        const frames = prepareFrames(scenes, { columns: 38, rows: 20, gap: 2 });
        const display = mountDisplay(target, frames, {
          autoplay: true,
          pauseOnHover: window.matchMedia('(any-hover: hover)').matches,
        });
        const glyph = target.querySelector<HTMLElement>('.nanodes-glyph');
        function releasePointerFocus(event: MouseEvent) {
          // A pointer click should not leave a focus hold behind.
          if (event.detail > 0) glyph?.blur();
        }
        if (glyph) {
          glyph.title = 'Click to cycle tech stack';
          glyph.addEventListener('click', releasePointerFocus);
        }

        destroy = () => {
          glyph?.removeEventListener('click', releasePointerFocus);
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

    void mount(host);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      dispose();
    };
  }, []);

  return (
    <div className={styles['contact-tech']}>
      <div id="ascii-interactive-zone" ref={ref} />
      <noscript dangerouslySetInnerHTML={{ __html: `<p>${fallback}</p>` }} />
    </div>
  );
}
