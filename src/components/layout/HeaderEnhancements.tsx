'use client';

import { useEffect } from 'react';

function enhanceDrawer(header: HTMLElement, signal: AbortSignal) {
  const button = header.querySelector<HTMLButtonElement>('#mobile-menu-btn');
  const drawer = header.querySelector<HTMLElement>('#mobile-nav');
  if (!button || !drawer) return;
  header.dataset.enhanced = '';

  const setDrawer = (isOpen: boolean) => {
    if (drawer.inert === !isOpen) return;
    drawer.dataset.open = String(isOpen);
    drawer.inert = !isOpen;
    button.setAttribute('aria-expanded', String(isOpen));
    button.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
  };

  signal.addEventListener('abort', () => {
    setDrawer(false);
    delete header.dataset.enhanced;
  }, { once: true });
  button.addEventListener('click', () => setDrawer(drawer.inert), { signal });
  header.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || drawer.inert) return;
    event.preventDefault();
    setDrawer(false);
    button.focus();
  }, { signal });
  header.addEventListener('focusout', (event) => {
    if (event.relatedTarget instanceof Node && !header.contains(event.relatedTarget)) setDrawer(false);
  }, { signal });
  const desktop = matchMedia('(width > 640px)');
  desktop.addEventListener('change', () => {
    if (desktop.matches) setDrawer(false);
  }, { signal });
  drawer.addEventListener('focusin', (event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || !input.matches('[data-theme-control]')) return;
    // Reveal the visible choice, even when the browser skips scrolling its transparent input.
    input.labels?.[0]?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
  }, { signal });
  drawer.addEventListener(
    'click',
    (event) => {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>('a');
      if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = link.hash && document.getElementById(link.hash.slice(1));
      if (anchor) {
        anchor.tabIndex = -1;
        anchor.focus({ preventScroll: true });
      }
      setDrawer(false);
    },
    { signal },
  );
}

function enhanceSectionNavigation(header: HTMLElement, signal: AbortSignal) {
  const links = header.querySelectorAll<HTMLAnchorElement>('[data-nav-section]');
  let activeSection: string | undefined;
  function setActiveSection(sectionId?: string) {
    if (sectionId === activeSection) return;
    activeSection = sectionId;
    for (const link of links) {
      if (sectionId && link.dataset.navSection === sectionId) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }

  const sectionIds = new Set(Array.from(links, (link) => link.dataset.navSection));
  const sections = document.querySelectorAll<HTMLElement>('main > section[id]');
  const nav = header.querySelector('nav');
  let scrollFrame = 0;
  if (sections.length) {
    const syncHash = () => {
      const hash = window.location.hash.slice(1);
      if (hash && sectionIds.has(hash)) setActiveSection(hash);
    };
    const syncScrollPosition = () => {
      const readingLine = (nav?.getBoundingClientRect().height ?? 0) + window.innerHeight * 0.25;
      let current = sections[0]?.id;
      for (const section of sections) {
        if (section.getBoundingClientRect().top > readingLine) break;
        current = section.id;
      }
      setActiveSection(sectionIds.has(current) ? current : undefined);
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
  } else if (document.querySelector('main [data-case-study]')) {
    setActiveSection('work');
  }

  signal.addEventListener('abort', () => {
    cancelAnimationFrame(scrollFrame);
    setActiveSection(undefined);
  }, { once: true });
}

function enhanceTheme(header: HTMLElement, signal: AbortSignal) {
  const root = document.documentElement;
  const radios = header.querySelectorAll<HTMLInputElement>('input[data-theme-control]');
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
        const url = new URL(location.href);
        if (url.searchParams.has('theme')) {
          url.searchParams.delete('theme');
          history.replaceState(history.state, '', url);
        }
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
          root.style.removeProperty('color-scheme');
        }
        syncThemeControls(theme);
        window.dispatchEvent(new CustomEvent('portfolio-theme-change', { detail: theme }));
      },
      { signal },
    );
  }
}

export default function HeaderEnhancements() {
  useEffect(() => {
    const header = document.getElementById('site-header');
    if (!header) return;
    const controller = new AbortController();
    enhanceDrawer(header, controller.signal);
    enhanceSectionNavigation(header, controller.signal);
    enhanceTheme(header, controller.signal);
    return () => controller.abort();
  }, []);

  return null;
}
