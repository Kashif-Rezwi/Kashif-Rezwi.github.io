'use client';

import { useEffect } from 'react';
import { createAdaptiveHeaderSync } from './adaptive-header';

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
  const desktop = matchMedia('(width > 920px)');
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
      const samePage = link.origin === location.origin && link.pathname === location.pathname && link.search === location.search;
      const anchor = samePage && link.hash && document.getElementById(link.hash.slice(1));
      if (anchor) {
        anchor.tabIndex = -1;
        anchor.focus({ preventScroll: true });
      } else {
        // In particular, Resume opens a new tab; don't strand focus in an inert drawer.
        button.focus({ preventScroll: true });
      }
      setDrawer(false);
    },
    { signal },
  );
}

function createSectionNavigationSync(header: HTMLElement, signal: AbortSignal) {
  const links = header.querySelectorAll<HTMLAnchorElement>('[data-nav-section]');
  const sectionIds = new Set(Array.from(links, (link) => link.dataset.navSection));
  const sections = document.querySelectorAll<HTMLElement>('main > section[id]');
  let activeSection: string | undefined;

  function setActiveSection(sectionId?: string) {
    if (sectionId === activeSection) return;
    activeSection = sectionId;
    for (const link of links) {
      if (sectionId && link.dataset.navSection === sectionId) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }

  const syncHash = () => {
    const hash = window.location.hash.slice(1);
    if (hash && sectionIds.has(hash)) setActiveSection(hash);
  };

  if (sections.length) {
    syncHash();
    window.addEventListener('hashchange', syncHash, { signal });
  } else if (document.querySelector('main [data-case-study]')) {
    setActiveSection('work');
  }

  signal.addEventListener('abort', () => setActiveSection(undefined), { once: true });

  return (navRect: DOMRect) => {
    if (!sections.length) return;
    const readingLine = navRect.bottom + window.innerHeight * 0.25;
    let current = sections[0]?.id;
    for (const section of sections) {
      if (section.getBoundingClientRect().top > readingLine) break;
      current = section.id;
    }
    setActiveSection(sectionIds.has(current) ? current : undefined);
  };
}

function enhanceTheme(header: HTMLElement, signal: AbortSignal) {
  const root = document.documentElement;
  const radios = header.querySelectorAll<HTMLInputElement>('input[data-theme-control]');
  function syncThemeControls(theme: string) {
    for (const radio of radios) radio.checked = radio.value === theme;
  }

  syncThemeControls(root.dataset.theme ?? 'system');
  header.addEventListener('change', (event) => {
    const radio = event.target;
    if (!(radio instanceof HTMLInputElement) || !radio.matches('[data-theme-control]') || !radio.checked) return;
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
  }, { signal });
}

export default function HeaderEnhancements() {
  useEffect(() => {
    const header = document.getElementById('site-header');
    const nav = header?.querySelector<HTMLElement>('nav[aria-label="Primary"]');
    if (!header || !nav) return;
    const controller = new AbortController();
    const { signal } = controller;
    const root = document.documentElement;
    const toggles = header.querySelectorAll<HTMLButtonElement>('[data-motion-toggle]');
    function setPaused(paused: boolean) {
      root.toggleAttribute('data-motion-paused', paused);
      for (const toggle of toggles) {
        toggle.setAttribute('aria-pressed', String(paused));
        toggle.title = paused ? 'Resume automatic motion' : 'Pause automatic motion';
      }
      window.dispatchEvent(new Event('portfolio-motion-change'));
    }
    setPaused(root.hasAttribute('data-motion-paused'));
    for (const toggle of toggles) {
      toggle.addEventListener('click', () => {
        const paused = !root.hasAttribute('data-motion-paused');
        setPaused(paused);
        try { localStorage.setItem('portfolio-motion', paused ? 'paused' : 'system'); }
        catch { /* The current page still honors the choice when storage is blocked. */ }
      }, { signal });
    }

    enhanceDrawer(header, signal);
    enhanceTheme(header, signal);
    const syncSection = createSectionNavigationSync(header, signal);

    let frame = 0;
    let clearanceDirty = true;
    let lastClearance = '';
    let pendingAnchor: { target: HTMLElement; expires: number } | undefined;
    const cancelAnchor = () => { pendingAnchor = undefined; };
    const sync = () => {
      frame = 0;
      const rect = nav.getBoundingClientRect();
      // Only remeasure clearance on size changes. Apply the root layout write
      // outside ResizeObserver delivery, before sampling page/wordmark geometry.
      if (clearanceDirty) {
        clearanceDirty = false;
        const height = rect.height + parseFloat(getComputedStyle(header).borderBottomWidth);
        const next = `${Math.ceil(height)}px`;
        if (next !== lastClearance) {
          root.style.setProperty('--header-height-measured', next);
          lastClearance = next;
        }
      }
      if (pendingAnchor) {
        if (performance.now() >= pendingAnchor.expires || location.hash.slice(1) !== pendingAnchor.target.id) {
          cancelAnchor();
        } else {
          const top = pendingAnchor.target.getBoundingClientRect().top;
          const clearance = parseFloat(lastClearance);
          // Native fragment positioning can be reapplied during late layout.
          // Recheck on the existing scroll/resize scheduler, retrying only an
          // alignment error within the brief navigation window.
          const alignmentError = top - clearance;
          if (top >= 0 && Math.abs(alignmentError) > 1) {
            const before = window.scrollY;
            window.scrollBy({ top: alignmentError, behavior: 'instant' });
            // A clamped scroll cannot converge by repeating the same frame.
            // Future scroll/resize events still recheck the anchor.
            if (window.scrollY !== before) requestSync();
          }
        }
      }
      syncSection(rect);
      syncAdaptive(rect);
    };
    const requestSync = () => {
      if (!frame) frame = requestAnimationFrame(sync);
    };
    const syncAdaptive = createAdaptiveHeaderSync(header, requestSync, signal);

    // Only the primary rail affects clearance, never the expandable drawer.
    // ResizeObserver must not write layout-affecting styles during delivery.
    const requestMeasure = () => {
      clearanceDirty = true;
      requestSync();
    };
    const observer = new ResizeObserver(requestMeasure);
    observer.observe(nav, { box: 'border-box' });
    sync();
    window.addEventListener('scroll', requestSync, { passive: true, signal });
    window.addEventListener('resize', requestMeasure, { signal });
    window.addEventListener('hashchange', () => {
      cancelAnchor();
      const target = document.getElementById(location.hash.slice(1));
      if (!target?.matches('main > section[id]') || getComputedStyle(root).scrollBehavior !== 'auto') return;
      // Allow a late native landing/reflow without permanently tracking a hash.
      pendingAnchor = { target, expires: performance.now() + 1500 };
      requestSync();
    }, { signal });
    // Any new user input takes precedence over the pending fragment correction.
    for (const type of ['wheel', 'pointerdown', 'keydown'] as const) {
      window.addEventListener(type, cancelAnchor, { passive: true, capture: true, signal });
    }
    signal.addEventListener('abort', () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      root.style.removeProperty('--header-height-measured');
    }, { once: true });

    return () => controller.abort();
  }, []);

  return null;
}
