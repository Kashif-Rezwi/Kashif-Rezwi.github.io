'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import SpareKeycap from './SpareKeycap';
import StackDirectory, { SkillDetail } from './StackDirectory';
import { SPARE_FILTERS, spareKeycaps, type SkillEntry, type SpareBucket } from '@/data/skill-inventory';
import type { PlacedKeycap } from '@/lib/keycap-scatter';
import { keyLabelFromCode } from '@/lib/skill-keyboard';
import styles from './KeycapReplacementKit.module.css';

interface Props {
  inventory: readonly SkillEntry[];
  placements: readonly PlacedKeycap[];
  category: SpareBucket | null;
  onCategory: (category: SpareBucket | null) => void;
  arrangement: boolean;
  onArrangement: (tidy: boolean) => void;
}

const ZERO_OFFSET = { x: 0, y: 0 } as const;
export default function KeycapReplacementKit({
  inventory, placements, category, onCategory, arrangement: tidy, onArrangement,
}: Props) {
  const caps = useMemo(() => spareKeycaps(inventory), [inventory]);
  // undefined = no preview; null = temporarily preview All, even with a pinned category.
  const [hoveredFilter, setHoveredFilter] = useState<SpareBucket | null | undefined>(undefined);
  const [inspectedId, setInspectedId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailOutside, setDetailOutside] = useState(false);
  const [keyboardPressedIds, setKeyboardPressedIds] = useState<ReadonlySet<string>>(() => new Set());
  const [dragOffsets, setDragOffsets] = useState<Record<string, { x: number; y: number }>>({});
  const [visible, setVisible] = useState(false);

  const kitRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const layoutById = useMemo(() => new Map(placements.map((item) => [item.id, item])),[placements]);
  const capByLetter = useMemo(() => new Map(caps.map((cap) => [cap.keyLabel.toUpperCase(),cap])),[caps]);
  const entriesById = useMemo(() => new Map(inventory.map((entry) => [entry.id, entry])),[inventory]);
  const groups = useMemo(() => SPARE_FILTERS.filter((filter) => !category || category === filter.id)
    .map(({ id,label }) => ({ label, entries: inventory.filter((entry) => entry.bucket === id) })),[inventory,category]);

  const releaseAll = useCallback(() => setKeyboardPressedIds((previous) => previous.size ? new Set() : previous),[]);
  useEffect(() => {
    const surface = surfaceRef.current;
    if (!surface) return;
    let inView = false;
    const sync = () => setVisible(inView && !document.hidden);
    const visibility = new IntersectionObserver(([entry]) => { inView = Boolean(entry?.isIntersecting); sync(); });
    visibility.observe(surface);
    const size = new ResizeObserver(() => setDragOffsets((previous) => Object.keys(previous).length ? {} : previous));
    size.observe(surface);
    const onVisibility = () => { sync(); if (document.hidden) releaseAll(); };
    window.addEventListener('blur',releaseAll);
    document.addEventListener('visibilitychange',onVisibility);
    return () => {
      size.disconnect();
      visibility.disconnect();
      window.removeEventListener('blur',releaseAll);
      document.removeEventListener('visibilitychange',onVisibility);
    };
  },[releaseAll]);

  const handleDragOffset = useCallback((id: string, offset: { x: number; y: number }) => {
    setDragOffsets((previous) => {
      const current = previous[id] ?? ZERO_OFFSET;
      if (current.x === offset.x && current.y === offset.y) return previous;
      if (offset.x || offset.y) return { ...previous, [id]: offset };
      const next = { ...previous };
      delete next[id];
      return next;
    });
  },[]);
  const select = useCallback((id: string, fromSurface = false) => {
    const entry = entriesById.get(id);
    if (!entry) return;
    if (category && category !== entry.bucket) onCategory(entry.bucket);
    const rail = kitRef.current?.querySelector('[data-kit-rail]');
    const card = rail?.getBoundingClientRect();
    const footer = rail?.querySelector('[data-skill-detail]')?.getBoundingClientRect();
    // The fixed directory scrolls the selected row into view without moving the page.
    // When the footer is off-screen on a phone, repeat the detail next to the artwork.
    const detailVisible = Boolean(card && footer && footer.bottom > 65 && footer.top < window.innerHeight);
    setDetailOutside(fromSurface && !detailVisible);
    setSelectedId((previous) => previous === id ? null : id);
  },[entriesById,category,onCategory]);
  const selectCap = useCallback((id: string) => select(id,true),[select]);
  const setFilter = (next: SpareBucket | null) => {
    setHoveredFilter(undefined);
    setInspectedId(null);
    onCategory(next);
    if (selectedId && next && entriesById.get(selectedId)?.bucket !== next) {
      setSelectedId(null);
      setDetailOutside(false);
    }
  };
  const highlightBucket = hoveredFilter === undefined ? category : hoveredFilter;

  return (
    <div ref={kitRef} className={styles.kit} data-keycap-kit="">
      <div className={styles.stage}>
        <StackDirectory groups={groups}
          selected={selectedId} preview={inspectedId} pressed={keyboardPressedIds}
          previewBucket={hoveredFilter ?? null}
          onPreview={setInspectedId} onSelect={(id) => select(id)}
          header={<div className={styles.filters} role="group" aria-label="Filter technical skills">
            {[{id: null,label:'All'}, ...SPARE_FILTERS].map((filter) => (
              <button key={filter.id ?? 'all'} type="button" className={styles.filterChip}
                aria-pressed={category === filter.id}
                onPointerEnter={(event) => { if (event.pointerType === 'mouse') setHoveredFilter(filter.id); }}
                onPointerLeave={() => setHoveredFilter(undefined)}
                onFocus={(event) => { if (event.currentTarget.matches(':focus-visible')) setHoveredFilter(filter.id); }}
                onBlur={() => setHoveredFilter(undefined)}
                onClick={() => setFilter(filter.id)}>{filter.label}</button>
            ))}
          </div>}/>
        <div className={styles.artwork}>
          <div ref={surfaceRef} className={styles.surface} data-kit-surface="" data-tidy={tidy} data-visible={visible}
            role="group" aria-label="Keycap Kit keyboard. Focus to press A to Z or 1 to 7." tabIndex={0}
            onPointerDown={() => surfaceRef.current?.focus({preventScroll:true})}
            onClick={(event) => {
              if (event.target === event.currentTarget || (event.target as HTMLElement).hasAttribute('data-caps-layer')) {
                setSelectedId(null);
                setInspectedId(null);
                setDetailOutside(false);
              }
            }}
            onBlur={releaseAll}
            onKeyDown={(event) => {
              if (event.target !== event.currentTarget || event.metaKey || event.ctrlKey || event.altKey || event.nativeEvent.isComposing) return;
              if (event.key === 'Escape') {
                if (selectedId || keyboardPressedIds.size) {
                  event.preventDefault(); setSelectedId(null); setInspectedId(null); setDetailOutside(false); releaseAll();
                }
                return;
              }
              const cap = capByLetter.get(keyLabelFromCode(event.code) ?? '');
              if (!cap) return;
              event.preventDefault();
              if (!event.repeat) setKeyboardPressedIds((previous) => new Set(previous).add(cap.id));
            }}
            onKeyUp={(event) => {
              const cap = capByLetter.get(keyLabelFromCode(event.code) ?? '');
              if (!cap) return;
              setKeyboardPressedIds((previous) => {
                if (!previous.has(cap.id)) return previous;
                const next = new Set(previous);
                next.delete(cap.id);
                return next;
              });
            }}>
            <div className={styles.capsLayer} data-caps-layer="">
              {caps.map((cap) => {
                const layout = layoutById.get(cap.id);
                if (!layout) return null;
                const active = inspectedId === cap.id || keyboardPressedIds.has(cap.id);
                const selected = selectedId === cap.id;
                return <SpareKeycap key={cap.id} cap={cap} layout={layout} surfaceRef={surfaceRef}
                  tidy={tidy} dimmed={Boolean(highlightBucket && cap.bucket !== highlightBucket && !active && !selected)}
                  highlighted={Boolean(highlightBucket && cap.bucket === highlightBucket)}
                  active={active} externalPressed={keyboardPressedIds.has(cap.id)} selected={selected}
                  dragOffset={dragOffsets[cap.id] ?? ZERO_OFFSET} onDragOffset={handleDragOffset}
                  onInspect={setInspectedId} onSelect={selectCap}/>;
              })}
            </div>
          </div>
          <div className={styles.artControls}>
            <span>{tidy ? 'Tap a key to inspect' : 'Drag to rearrange · Tap to inspect'}</span>
            <button type="button" className={styles.modeBtn} aria-pressed={tidy}
              onClick={() => { setDragOffsets({}); onArrangement(!tidy); }}>{tidy ? 'Scatter' : 'Tidy'}</button>
            {!tidy && Object.keys(dragOffsets).length > 0 && <button type="button" className={styles.modeBtn} onClick={() => setDragOffsets({})}>Reset layout</button>}
          </div>
          {detailOutside && selectedId && <SkillDetail entry={entriesById.get(selectedId)}/>}
        </div>
      </div>
    </div>
  );
}
