'use client';

import { useEffect } from 'react';

export default function SiteEnhancements() {
  useEffect(() => {
    const root = document.documentElement;
    let observer: IntersectionObserver | undefined;

    if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              observer?.unobserve(entry.target);
            }
          }
        },
        { rootMargin: '0px 0px -40px 0px' },
      );

      // Preserve content already in view when enhancement starts (including
      // after restored scroll or anchor navigation). Read before writing.
      const targets = [...document.querySelectorAll('.reveal:not(.is-visible)')];
      const { clientWidth: width, clientHeight: height } = root;
      const visible = new Set(targets.filter(element => {
        const { top, bottom, left, right } = element.getBoundingClientRect();
        return bottom > 0 && top < height && right > 0 && left < width;
      }));
      for (const element of targets) {
        if (visible.has(element)) element.classList.add('is-visible');
        else observer.observe(element);
      }
      root.classList.add('js-reveal');
    }

    return () => {
      observer?.disconnect();
      root.classList.remove('js-reveal');
    };
  }, []);

  useEffect(() => {
    function openResume(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
          event.ctrlKey || event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>('a[data-resume-link]');
      if (!link?.getAttribute('href')) return;

      event.preventDefault();
      window.open(link.dataset.resumeLink || link.href, '_blank', 'noopener,noreferrer');
      const downloadUrl = link.dataset.resumeDownload;
      if (downloadUrl) {
        const download = document.createElement('a');
        download.href = downloadUrl;
        document.body.appendChild(download);
        download.click();
        download.remove();
      }
    }

    document.addEventListener('click', openResume);
    const root = document.documentElement;
    root.dataset.resumeReady = '';
    return () => {
      document.removeEventListener('click', openResume);
      delete root.dataset.resumeReady;
    };
  }, []);

  return null;
}
