/**
 * Tracks whether an element is meaningfully visible in the viewport (at least 20%
 * intersecting) with a synchronous bounding-rect fallback before the first observer callback.
 */
export function observeViewportVisibility(
  element: HTMLElement,
  onHidden?: () => void,
): { isVisible: () => boolean; disconnect: () => void } {
  let visible = false;

  const observer = new IntersectionObserver(
    ([entry]) => {
      const next = Boolean(entry?.isIntersecting && entry.intersectionRatio >= 0.2);
      visible = next;
      if (!next) onHidden?.();
    },
    { threshold: [0, 0.2, 0.5] },
  );
  observer.observe(element);

  return {
    isVisible() {
      if (visible) return true;
      const rect = element.getBoundingClientRect();
      const visibleH = Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0);
      return rect.height > 0 && visibleH >= Math.min(rect.height * 0.2, 120);
    },
    disconnect() {
      observer.disconnect();
    },
  };
}

export function isEditableTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (
    target.isContentEditable || target.matches('input, textarea, select')
  );
}
