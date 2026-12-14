'use client';

import { useEffect, useRef, type ReactNode } from 'react';

export default function ContributionScroll({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const scroll = ref.current;
    if (!scroll) return;

    const sync = () => {
      const overflow = scroll.scrollWidth > scroll.clientWidth;
      if (overflow) scroll.tabIndex = 0;
      else scroll.removeAttribute('tabindex');
      scroll.toggleAttribute('data-scrolled', overflow && scroll.scrollLeft > 0);
    };
    if (scroll.scrollWidth > scroll.clientWidth) scroll.scrollLeft = scroll.scrollWidth;
    sync();
    const resize = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(sync);
    resize?.observe(scroll);
    scroll.addEventListener('scroll', sync, { passive: true });
    return () => {
      resize?.disconnect();
      scroll.removeEventListener('scroll', sync);
    };
  }, []);

  return (
    <div ref={ref} className={className} role="region" aria-label="Scrollable contribution calendar" tabIndex={0}>
      {children}
    </div>
  );
}
