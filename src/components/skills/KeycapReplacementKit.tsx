'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties } from 'react';
import SpareKeycap from './SpareKeycap';
import { brandPaths } from '@/lib/brand-paths';
import StackDirectory, { isSkillDetailHidden, SkillDetail } from './StackDirectory';
import { SPARE_FILTERS, spareKeycaps, type SkillEntry, type SpareBucket } from '@/data/skill-inventory';
import {
  computeSkillKeycapLayout,
  KEYCAP_SIZE,
  MACBOOK_AIR_M4_KEY_MM,
  SCATTER_VIEWBOX,
} from '@/lib/keycap-scatter';
import { useKeycapXray } from './useKeycapXray';
import { bindViewportKeyboard, isArtworkInViewport, keyLabelFromCode } from '@/lib/skill-keyboard';
import styles from './KeycapReplacementKit.module.css';

interface Props {
  inventory: readonly SkillEntry[];
  category: SpareBucket | null;
  onCategory: (category: SpareBucket | null) => void;
  arrangement: boolean;
  onArrangement: (tidy: boolean) => void;
}

const ZERO_OFFSET = { x: 0, y: 0 } as const;
const EMPTY_PRESSED: ReadonlySet<string> = new Set();
const EMPTY_DRAG_OFFSETS: Record<string, { x: number; y: number }> = {};
const FILTER_OPTIONS: readonly { id: SpareBucket | null; label: string }[] = [
  { id: null, label: 'All' },
  ...SPARE_FILTERS,
];
const M4_CORNER_RATIO = MACBOOK_AIR_M4_KEY_MM.cornerRadius / MACBOOK_AIR_M4_KEY_MM.width;
const SURFACE_CAP_STYLE = {
  '--cap-w-cqi': `${((KEYCAP_SIZE.width / SCATTER_VIEWBOX.width) * 100).toFixed(3)}cqi`,
  '--cap-h-cqi': `${((KEYCAP_SIZE.height / SCATTER_VIEWBOX.width) * 100).toFixed(3)}cqi`,
  '--cap-r-cqi': `${(((KEYCAP_SIZE.width * M4_CORNER_RATIO) / SCATTER_VIEWBOX.width) * 100).toFixed(3)}cqi`,
} as CSSProperties;

export default function KeycapReplacementKit({
  inventory, category, onCategory, arrangement: tidy, onArrangement,
}: Props) {
  const xrayIdPrefix = `kx-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const xraySymbolId = `${xrayIdPrefix}-switch`;
  const caps = useMemo(() => spareKeycaps(inventory), [inventory]);
  const placements = useMemo(() => computeSkillKeycapLayout(caps), [caps]);
  // undefined = no preview; null = temporarily preview All, even with a pinned category.
  const [hoveredFilter, setHoveredFilter] = useState<SpareBucket | null | undefined>(undefined);
  const [inspectedId, setInspectedId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailOutside, setDetailOutside] = useState(false);
  const [keyboardPressedIds, setKeyboardPressedIds] = useState<ReadonlySet<string>>(EMPTY_PRESSED);
  const [dragOffsets, setDragOffsets] = useState<Record<string, { x: number; y: number }>>(EMPTY_DRAG_OFFSETS);
  const [visible, setVisible] = useState(false);

  const kitRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const draggingIdsRef = useRef(new Set<string>());
  const layoutById = useMemo(() => new Map(placements.map((item) => [item.id, item])), [placements]);
  const capByLetter = useMemo(() => new Map(caps.map((cap) => [cap.keyLabel.toUpperCase(), cap])), [caps]);
  const entriesById = useMemo(() => new Map(inventory.map((entry) => [entry.id, entry])), [inventory]);
  const groups = useMemo(() => SPARE_FILTERS.filter((filter) => !category || category === filter.id)
    .map(({ id, label }) => ({ label, entries: inventory.filter((entry) => entry.bucket === id) })), [inventory, category]);

  const xray = useKeycapXray(surfaceRef, visible, draggingIdsRef, xrayIdPrefix, caps);

  const releaseAll = useCallback(() => setKeyboardPressedIds((previous) => (previous.size ? EMPTY_PRESSED : previous)), []);
  useEffect(() => {
    const surface = surfaceRef.current;
    if (!surface) return;
    const size = new ResizeObserver(() => setDragOffsets((previous) => (Object.keys(previous).length ? EMPTY_DRAG_OFFSETS : previous)));
    size.observe(surface);
    const unbind = bindViewportKeyboard(surface, {
      down(event) {
        const cap = capByLetter.get(keyLabelFromCode(event.code) ?? '');
        if (cap) setKeyboardPressedIds((previous) => previous.has(cap.id) ? previous : new Set(previous).add(cap.id));
      },
      up(event) {
        const cap = capByLetter.get(keyLabelFromCode(event.code) ?? '');
        if (!cap) return;
        setKeyboardPressedIds((previous) => {
          if (!previous.has(cap.id)) return previous;
          const next = new Set(previous);
          next.delete(cap.id);
          return next;
        });
      },
      release: releaseAll,
      visibilityChange: setVisible,
    });
    return () => {
      size.disconnect();
      unbind();
    };
  }, [releaseAll, capByLetter]);

  const handleDragOffset = useCallback((id: string, offset: { x: number; y: number }) => {
    setDragOffsets((previous) => {
      const current = previous[id] ?? ZERO_OFFSET;
      if (current.x === offset.x && current.y === offset.y) return previous;
      if (offset.x || offset.y) return { ...previous, [id]: offset };
      const next = { ...previous };
      delete next[id];
      return next;
    });
  }, []);
  const handleDragState = useCallback((id: string, isDragging: boolean) => {
    if (isDragging) draggingIdsRef.current.add(id);
    else draggingIdsRef.current.delete(id);
    // Dragging suspends the pointer lens, not the independently owned focus X-ray.
    xray.current?.sync();
  }, [xray]);
  const select = useCallback((id: string, fromSurface = false) => {
    const entry = entriesById.get(id);
    if (!entry) return;
    if (category && category !== entry.bucket) onCategory(entry.bucket);
    // The fixed directory scrolls the selected row into view without moving the page.
    // When the footer is off-screen on a phone, repeat the detail next to the artwork.
    setDetailOutside(fromSurface && isSkillDetailHidden(kitRef.current));
    setSelectedId((previous) => (previous === id ? null : id));
  }, [entriesById, category, onCategory]);
  const selectCap = useCallback((id: string) => select(id, true), [select]);
  const setFilter = useCallback((next: SpareBucket | null) => {
    setHoveredFilter(undefined);
    setInspectedId(null);
    setDetailOutside(false);
    onCategory(next);
    setSelectedId((current) => (current && next && entriesById.get(current)?.bucket !== next ? null : current));
  }, [entriesById, onCategory]);
  const filterHeader = useMemo(() => (
    <div className={styles.filters} role="group" aria-label="Filter technical skills">
      {FILTER_OPTIONS.map((filter) => (
        <button key={filter.id ?? 'all'} type="button" className={styles.filterChip}
          aria-pressed={category === filter.id}
          onPointerEnter={(event) => { if (event.pointerType === 'mouse') setHoveredFilter(filter.id); }}
          onPointerLeave={() => setHoveredFilter(undefined)}
          onFocus={(event) => { if (event.currentTarget.matches(':focus-visible')) setHoveredFilter(filter.id); }}
          onBlur={() => setHoveredFilter(undefined)}
          onClick={() => setFilter(filter.id)}>{filter.label}</button>
      ))}
    </div>
  ), [category, setFilter]);
  const highlightBucket = hoveredFilter === undefined ? category : hoveredFilter;

  return (
    <div ref={kitRef} className={styles.kit} data-keycap-kit="">
      <div className={styles.stage}>
        <StackDirectory groups={groups} totalCount={inventory.length} iconPaths={brandPaths}
          selected={selectedId} preview={inspectedId} pressed={keyboardPressedIds}
          previewBucket={hoveredFilter ?? null}
          onPreview={setInspectedId} onSelect={select}
          header={filterHeader}/>
        <div className={styles.artwork}>
          <div ref={surfaceRef} className={styles.surface} style={SURFACE_CAP_STYLE} data-kit-surface="" data-focus-goo-tab-only="" data-tidy={tidy} data-visible={visible}
            role="group" aria-label="Keycap Kit keyboard. Press A to Z or 1 to 9 while the artwork is visible." tabIndex={0}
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
              if (event.target !== event.currentTarget || event.metaKey || event.ctrlKey || event.altKey || event.nativeEvent.isComposing || !isArtworkInViewport(event.currentTarget)) return;
              if (event.key === 'Escape') {
                if (selectedId || keyboardPressedIds.size) {
                  event.preventDefault(); setSelectedId(null); setInspectedId(null); setDetailOutside(false); releaseAll();
                }
              }
            }}>
            {/* Shared monochrome 13-inch MacBook Air M4 1u scissor-switch radiograph referenced by all 35 keys */}
            <svg className={styles.xrayDefs} aria-hidden="true" focusable="false">
              <defs>
                <g id={xraySymbolId}>
                  <rect x="0" y="0" width="100" height="98" rx="8" fill="var(--cap-xray-bg)" />
                  <rect x="4" y="4" width="92" height="90" rx="6" fill="var(--cap-xray-plate)" stroke="var(--cap-xray-mid)" strokeWidth="1.8" />
                  {/* Dual PCB switch-matrix copper traces & SMD backlight LED pad */}
                  <line x1="45" y1="4" x2="45" y2="94" stroke="var(--cap-xray-trace)" strokeWidth="2.2" />
                  <line x1="55" y1="4" x2="55" y2="94" stroke="var(--cap-xray-trace)" strokeWidth="2.2" />
                  <rect x="42" y="80" width="16" height="7" rx="1.6" fill="var(--cap-xray-dense)" stroke="var(--cap-xray-core)" strokeWidth="1" />
                  <circle cx="34" cy="84" r="2.2" fill="var(--cap-xray-mid)" />
                  <circle cx="66" cy="84" r="2.2" fill="var(--cap-xray-mid)" />
                  {/* 4 corner metal retention hooks & slide-pin slots */}
                  <rect x="8.5" y="8.5" width="11" height="6.5" rx="2" fill="var(--cap-xray-dense)" />
                  <rect x="80.5" y="8.5" width="11" height="6.5" rx="2" fill="var(--cap-xray-dense)" />
                  <rect x="8.5" y="83" width="11" height="6.5" rx="2" fill="var(--cap-xray-dense)" />
                  <rect x="80.5" y="83" width="11" height="6.5" rx="2" fill="var(--cap-xray-dense)" />
                  {/* Outer & inner interlocking Apple scissor-switch butterfly arms */}
                  <rect x="14" y="13" width="72" height="72" rx="7" fill="none" stroke="var(--cap-xray-dense)" strokeWidth="3.2" />
                  <rect x="23" y="21" width="54" height="56" rx="5.5" fill="none" stroke="var(--cap-xray-mid)" strokeWidth="2.4" />
                  <line x1="14" y1="22" x2="24" y2="28" stroke="var(--cap-xray-dense)" strokeWidth="2.6" strokeLinecap="round" />
                  <line x1="86" y1="22" x2="76" y2="28" stroke="var(--cap-xray-dense)" strokeWidth="2.6" strokeLinecap="round" />
                  <line x1="14" y1="76" x2="24" y2="70" stroke="var(--cap-xray-dense)" strokeWidth="2.6" strokeLinecap="round" />
                  <line x1="86" y1="76" x2="76" y2="70" stroke="var(--cap-xray-dense)" strokeWidth="2.6" strokeLinecap="round" />
                  {/* Horizontal pivot axle pins & top/bottom snap-clip bars */}
                  <rect x="33" y="11" width="34" height="4.2" rx="1.8" fill="var(--cap-xray-core)" />
                  <rect x="33" y="82.8" width="34" height="4.2" rx="1.8" fill="var(--cap-xray-mid)" />
                  <circle cx="15.5" cy="49" r="3.4" fill="var(--cap-xray-core)" />
                  <circle cx="84.5" cy="49" r="3.4" fill="var(--cap-xray-core)" />
                  <line x1="18.5" y1="49" x2="28" y2="49" stroke="var(--cap-xray-dense)" strokeWidth="2.6" />
                  <line x1="72" y1="49" x2="81.5" y2="49" stroke="var(--cap-xray-dense)" strokeWidth="2.6" />
                  {/* Central silicone elastomer dome & dense conductive contact pill */}
                  <circle cx="50" cy="49" r="18" fill="none" stroke="var(--cap-xray-mid)" strokeWidth="2" />
                  <circle cx="50" cy="49" r="12.6" fill="var(--cap-xray-mid)" stroke="var(--cap-xray-dense)" strokeWidth="2.2" />
                  <circle cx="50" cy="49" r="6.2" fill="var(--cap-xray-dense)" />
                  <circle cx="50" cy="49" r="2.6" fill="var(--cap-xray-core)" />
                </g>
              </defs>
            </svg>
            <div className={styles.capsLayer} data-caps-layer="">
              {caps.map((cap) => {
                const layout = layoutById.get(cap.id);
                if (!layout) return null;
                const active = inspectedId === cap.id || keyboardPressedIds.has(cap.id);
                const selected = selectedId === cap.id;
                return <SpareKeycap key={cap.id} cap={cap} layout={layout} surfaceRef={surfaceRef}
                  xraySymbolId={xraySymbolId} xrayIdPrefix={xrayIdPrefix}
                  tidy={tidy} dimmed={Boolean(highlightBucket && cap.bucket !== highlightBucket && !active && !selected)}
                  highlighted={Boolean(highlightBucket && cap.bucket === highlightBucket)}
                  active={active} externalPressed={keyboardPressedIds.has(cap.id)} selected={selected}
                  dragOffset={dragOffsets[cap.id] ?? ZERO_OFFSET} onDragOffset={handleDragOffset}
                  onDragState={handleDragState} onInspect={setInspectedId} onSelect={selectCap}/>;
              })}
            </div>
          </div>
          <div className={styles.artControls}>
            <span>{tidy ? 'Tap a key to inspect' : 'Drag to rearrange · Tap to inspect'}</span>
            <button type="button" className={styles.modeBtn} aria-pressed={tidy}
              onClick={() => { setDragOffsets(EMPTY_DRAG_OFFSETS); onArrangement(!tidy); }}>{tidy ? 'Scatter' : 'Tidy'}</button>
            {!tidy && Object.keys(dragOffsets).length > 0 && <button type="button" className={styles.modeBtn} onClick={() => setDragOffsets(EMPTY_DRAG_OFFSETS)}>Reset layout</button>}
          </div>
          {detailOutside && selectedId && <SkillDetail entry={entriesById.get(selectedId)}/>}
        </div>
      </div>
    </div>
  );
}
