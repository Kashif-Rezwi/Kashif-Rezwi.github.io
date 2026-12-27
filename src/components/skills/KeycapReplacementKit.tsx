'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import SpareKeycap from './SpareKeycap';
import { SPARE_FILTERS, type SpareBucket, type SpareKeycapData } from '@/data/spare-keycaps';
import type { PlacedKeycap } from '@/lib/keycap-scatter';
import { isEditableTarget, observeViewportVisibility } from '@/lib/viewport-visibility';
import styles from './KeycapReplacementKit.module.css';

interface KeycapReplacementKitProps {
  caps: readonly SpareKeycapData[];
  placements: readonly PlacedKeycap[];
}

const ZERO_OFFSET = { x: 0, y: 0 } as const;
const WIDE_LABEL_MIN_CHARS = 16;

export default function KeycapReplacementKit({
  caps,
  placements,
}: KeycapReplacementKitProps) {
  const [hoveredFilter, setHoveredFilter] = useState<SpareBucket | null>(null);
  const [tidy, setTidy] = useState(false);
  const [inspectedId, setInspectedId] = useState<string | null>(null);
  const [railPressedId, setRailPressedId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [keyboardPressedIds, setKeyboardPressedIds] = useState<ReadonlySet<string>>(() => new Set());
  const [announcedName, setAnnouncedName] = useState('');
  const [dragOffsets, setDragOffsets] = useState<Record<string, { x: number; y: number }>>({});

  const kitRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);

  const layoutById = useMemo(
    () => new Map(placements.map((item) => [item.id, item])),
    [placements],
  );
  const capByLetter = useMemo(
    () => new Map(caps.map((cap) => [cap.keyLabel.toUpperCase(), cap])),
    [caps],
  );

  // Live physical keyboard presses (A–Z & 1–7) depress and backlight the matching keycap & rail item
  // automatically whenever the Keycap Kit is scrolled into view — mirroring the 3D Headless MacBook.
  useEffect(() => {
    const kitEl = kitRef.current;
    if (!kitEl) return;

    const releaseAll = () => {
      setKeyboardPressedIds((prev) => (prev.size === 0 ? prev : new Set()));
    };

    const viewport = observeViewportVisibility(kitEl, releaseAll);

    const resolveCap = (event: KeyboardEvent): SpareKeycapData | undefined => {
      if (event.key.length === 1) {
        const byKey = capByLetter.get(event.key.toUpperCase());
        if (byKey) return byKey;
      }
      if (event.code.startsWith('Key') && event.code.length === 4) {
        return capByLetter.get(event.code[3].toUpperCase());
      }
      if (event.code.startsWith('Digit') && event.code.length === 6) {
        return capByLetter.get(event.code[5]);
      }
      return undefined;
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing || isEditableTarget(event.target)) return;

      const activeEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const insideKit = Boolean(activeEl && kitEl.contains(activeEl));
      if (!insideKit && !viewport.isVisible()) return;

      if (event.ctrlKey || event.altKey || event.metaKey || event.key === 'Tab') {
        releaseAll();
        return;
      }

      if (event.key === 'Escape') {
        setInspectedId(null);
        setSelectedId(null);
        setRailPressedId(null);
        setAnnouncedName('');
        releaseAll();
        return;
      }

      if (event.key.length !== 1) return;
      const cap = resolveCap(event);
      if (!cap) return;

      setAnnouncedName(cap.name);
      if (event.repeat) return;
      setKeyboardPressedIds((prev) => {
        if (prev.has(cap.id)) return prev;
        const next = new Set(prev);
        next.add(cap.id);
        return next;
      });
    };

    const onKeyUp = (event: KeyboardEvent) => {
      const cap = resolveCap(event);
      if (!cap) return;
      setKeyboardPressedIds((prev) => {
        if (!prev.has(cap.id)) return prev;
        const next = new Set(prev);
        next.delete(cap.id);
        return next;
      });
    };

    const onVisibilityChange = () => {
      if (document.hidden) releaseAll();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', releaseAll);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      viewport.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', releaseAll);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [capByLetter]);

  const handleDragOffset = useCallback((id: string, offset: { x: number; y: number }) => {
    setDragOffsets((prev) => ({ ...prev, [id]: offset }));
  }, []);

  const handleSelectCap = useCallback((id: string) => {
    setSelectedId((prev) => (prev === id ? null : id));
  }, []);

  const handleToggleTidy = useCallback(() => {
    setDragOffsets({});
    setTidy((prev) => !prev);
  }, []);

  return (
    <div ref={kitRef} className={styles.kit} data-keycap-kit="">
      {/* Unified stage: centered scattered keycaps left + right-hand glass Tech Stack card with embedded filters */}
      <div className={styles.stage}>
        <div
          ref={surfaceRef}
          className={styles.surface}
          data-kit-surface=""
          data-tidy={tidy}
          onClick={(event) => {
            if (event.target === event.currentTarget) setSelectedId(null);
          }}
        >
          <div className={styles.capsLayer}>
            {caps.map((cap) => {
              const layout = layoutById.get(cap.id);
              if (!layout) return null;
              const matches = hoveredFilter === null || cap.bucket === hoveredFilter;
              const dimmed = hoveredFilter !== null && !matches;
              const highlighted = hoveredFilter !== null && matches;
              const isKeyPressed = keyboardPressedIds.has(cap.id);
              return (
                <SpareKeycap
                  key={cap.id}
                  cap={cap}
                  layout={layout}
                  surfaceRef={surfaceRef}
                  tidy={tidy}
                  dimmed={dimmed}
                  highlighted={highlighted}
                  active={inspectedId === cap.id}
                  externalPressed={railPressedId === cap.id || isKeyPressed}
                  selected={selectedId === cap.id}
                  dragOffset={dragOffsets[cap.id] ?? ZERO_OFFSET}
                  onDragOffset={handleDragOffset}
                  onInspect={setInspectedId}
                  onSelect={handleSelectCap}
                />
              );
            })}
          </div>
        </div>

        <aside
          className={styles.rail}
          data-kit-rail=""
          aria-label="All technical skills"
        >
          <div className={styles.railHeader}>
            <div className={styles.railTitleRow}>
              <span className={styles.railTitle} aria-hidden="true">Tech stack</span>
              <button
                type="button"
                className={styles.modeBtn}
                aria-pressed={tidy}
                onClick={(event) => {
                  if (event.detail > 0) event.currentTarget.blur();
                  handleToggleTidy();
                }}
                title={tidy ? 'Scatter loose keycaps' : 'Snap keycaps into tidy rows'}
              >
                {tidy ? 'Scatter' : 'Tidy'}
              </button>
            </div>

            <div
              className={styles.filters}
              role="group"
              aria-label="Hover a category to highlight matching skills"
              onPointerLeave={() => setHoveredFilter(null)}
            >
              {SPARE_FILTERS.map((filter) => (
                <span
                  key={filter.id}
                  tabIndex={0}
                  className={styles.filterChip}
                  data-active={hoveredFilter === filter.id}
                  onPointerEnter={(event) => {
                    if (event.pointerType === 'mouse') setHoveredFilter(filter.id);
                  }}
                  onFocus={() => setHoveredFilter(filter.id)}
                  onBlur={() => setHoveredFilter(null)}
                >
                  {filter.label}
                </span>
              ))}
            </div>
          </div>
          <div className={styles.railList}>
            {caps.map((cap) => {
              const matches = hoveredFilter === null || cap.bucket === hoveredFilter;
              const dimmed = hoveredFilter !== null && !matches;
              const isActive = inspectedId === cap.id;
              const isPressed =
                railPressedId === cap.id || selectedId === cap.id || keyboardPressedIds.has(cap.id);
              return (
                <button
                  key={cap.id}
                  type="button"
                  className={styles.railItem}
                  data-active={isActive}
                  data-pressed={isPressed}
                  data-dimmed={dimmed}
                  data-wide={cap.name.length >= WIDE_LABEL_MIN_CHARS || undefined}
                  aria-keyshortcuts={cap.keyLabel}
                  aria-pressed={selectedId === cap.id}
                  style={{ '--brand': cap.brandLight, '--brand-on-dark': cap.brand } as React.CSSProperties}
                  onPointerEnter={(event) => {
                    if (event.pointerType === 'mouse') setInspectedId(cap.id);
                  }}
                  onPointerLeave={() => {
                    setRailPressedId((prev) => (prev === cap.id ? null : prev));
                    setInspectedId((prev) => (prev === cap.id ? null : prev));
                  }}
                  onFocus={() => setInspectedId(cap.id)}
                  onBlur={() => {
                    setRailPressedId((prev) => (prev === cap.id ? null : prev));
                    setInspectedId((prev) => (prev === cap.id ? null : prev));
                  }}
                  onPointerDown={(event) => {
                    if (event.isPrimary && (event.pointerType !== 'mouse' || event.button === 0)) {
                      setRailPressedId(cap.id);
                      setInspectedId(cap.id);
                    }
                  }}
                  onPointerUp={() => setRailPressedId(null)}
                  onPointerCancel={() => setRailPressedId(null)}
                  onClick={(event) => {
                    if (event.detail > 0) event.currentTarget.blur();
                    handleSelectCap(cap.id);
                  }}
                >
                  <kbd className={styles.railKey} aria-hidden="true">{cap.keyLabel}</kbd>
                  <span className={styles.railName}>{cap.name}</span>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
      <span className="sr-only" aria-live="polite" aria-atomic="true">{announcedName}</span>
    </div>
  );
}
