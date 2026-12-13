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
    if (scroll && scroll.scrollWidth > scroll.clientWidth) scroll.scrollLeft = scroll.scrollWidth;
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
