'use client';

import { useEffect, useRef, type ReactNode } from 'react';

export default function ArchitectureScroll({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const region = ref.current;
    if (!region) return;

    // Focusable overflow containers do not consistently respond to
    // horizontal arrow keys across engines. Keep this enhancement local;
    // native touch, wheel, Tab and vertical-page navigation remain intact.
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented || event.target !== region ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') ||
        region.scrollWidth <= region.clientWidth
      ) return;

      event.preventDefault();
      region.scrollLeft += event.key === 'ArrowRight' ? 48 : -48;
    };

    region.addEventListener('keydown', onKeyDown);
    region.dataset.keyboardScrollReady = '';
    return () => {
      region.removeEventListener('keydown', onKeyDown);
      delete region.dataset.keyboardScrollReady;
    };
  }, []);

  return (
    <div ref={ref} className={className} tabIndex={0} role="region" aria-labelledby="architecture-caption">
      {children}
    </div>
  );
}
