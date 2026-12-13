'use client';

import { useEffect } from 'react';

export default function HeaderEnhancements() {
  useEffect(() => {
    const button = document.getElementById('mobile-menu-btn');
    const drawer = document.getElementById('mobile-nav');
    const cleanup = new AbortController();
    const { signal } = cleanup;

    function setDrawer(isOpen: boolean) {
      if (!button || !drawer) return;
      drawer.dataset.open = String(isOpen);
      drawer.inert = !isOpen;
      button.setAttribute('aria-expanded', String(isOpen));
    }

    button?.addEventListener('click', () => setDrawer(drawer?.dataset.open !== 'true'), { signal });
    drawer?.addEventListener(
      'click',
      (event) => {
        if (event.target instanceof Element && event.target.closest('a')) setDrawer(false);
      },
      { signal },
    );

    const links = document.querySelectorAll<HTMLAnchorElement>('[data-nav-section]');
    function setActiveSection(sectionId?: string) {
      for (const link of links) {
        if (sectionId && link.dataset.navSection === sectionId) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
    }

    const sections = ['home', 'about', 'skills', 'work', 'contact']
      .map((id) => document.getElementById(id))
      .filter((section): section is HTMLElement => Boolean(section));

    let scrollFrame = 0;
    if (sections.length) {
      const syncHash = () => {
        const hash = window.location.hash.slice(1);
        if (hash && sections.some((section) => section.id === hash)) setActiveSection(hash);
      };
      const syncScrollPosition = () => {
        const readingLine = 65 + window.innerHeight * 0.25;
        let current = sections[0]?.id;
        for (const section of sections) {
          if (section.getBoundingClientRect().top > readingLine) break;
          current = section.id;
        }
        setActiveSection(current);
      };
      const requestSync = () => {
        if (scrollFrame) return;
        scrollFrame = requestAnimationFrame(() => {
          scrollFrame = 0;
          syncScrollPosition();
        });
      };
      syncHash();
      syncScrollPosition();
      window.addEventListener('scroll', requestSync, { passive: true, signal });
      window.addEventListener('resize', requestSync, { signal });
      window.addEventListener('hashchange', syncHash, { signal });
    } else if (window.location.pathname.includes('/work/')) {
      setActiveSection('work');
    }

    const root = document.documentElement;
    const radios = document.querySelectorAll<HTMLInputElement>('input[data-theme-control]');
    function syncThemeControls(theme: string) {
      for (const radio of radios) radio.checked = radio.value === theme;
    }

    syncThemeControls(root.dataset.theme ?? 'system');
    for (const radio of radios) {
      radio.addEventListener(
        'change',
        () => {
          if (!radio.checked) return;
          const theme = radio.value;
          try {
            localStorage.setItem('portfolio-theme', theme);
          } catch {
            // The preference remains active for this document.
          }
          if (theme === 'light' || theme === 'dark') {
            root.dataset.theme = theme;
            root.style.colorScheme = theme;
          } else {
            delete root.dataset.theme;
            root.style.colorScheme = 'light dark';
          }
          syncThemeControls(theme);
          window.dispatchEvent(new CustomEvent('portfolio-theme-change', { detail: theme }));
        },
        { signal },
      );
    }

    return () => {
      cleanup.abort();
      cancelAnimationFrame(scrollFrame);
    };
  }, []);

  return null;
}
