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

    const syncPosition = () => scroll.toggleAttribute('data-scrolled', scroll.scrollLeft > 0);
    const syncOverflow = () => {
      if (scroll.scrollWidth > scroll.clientWidth) scroll.tabIndex = 0;
      else scroll.removeAttribute('tabindex');
      syncPosition();
    };
    if (scroll.scrollWidth > scroll.clientWidth) scroll.scrollLeft = scroll.scrollWidth;
    syncOverflow();
    const resize = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(syncOverflow);
    if (resize) resize.observe(scroll);
    else window.addEventListener('resize', syncOverflow);
    scroll.addEventListener('scroll', syncPosition, { passive: true });
    return () => {
      if (resize) resize.disconnect();
      else window.removeEventListener('resize', syncOverflow);
      scroll.removeEventListener('scroll', syncPosition);
    };
  }, []);

  return (
    <div ref={ref} className={className} role="region" aria-label="Scrollable contribution calendar" tabIndex={0}>
      {children}
    </div>
  );
}
