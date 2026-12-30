'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties } from 'react';
import { CURSOR_ELIGIBLE_MEDIA, FOCUS_ELIGIBLE_MEDIA } from '@/components/interactive/cursor-magnet';
import {
  getActiveRevealSnapshot,
  getFocusRevealPose,
  onFocusRevealChange,
  registerRevealSurface,
  type RevealContourSnapshot,
} from '@/components/interactive/cursor-reveal';
import SpareKeycap from './SpareKeycap';
import { brandPaths } from '@/lib/brand-paths';
import StackDirectory, { isSkillDetailHidden, SkillDetail } from './StackDirectory';
import { SPARE_FILTERS, spareKeycaps, type SkillEntry, type SpareBucket } from '@/data/skill-inventory';
import {
  KEYCAP_SIZE,
  MACBOOK_AIR_M4_KEY_MM,
  SCATTER_VIEWBOX,
  type PlacedKeycap,
} from '@/lib/keycap-scatter';
import {
  computeKeycapFluidMatrix,
  multiply2dLinear,
  parseCss2dLinear,
  rectsOverlap,
} from '@/lib/keycap-xray';
import { bindViewportKeyboard, isArtworkInViewport, keyLabelFromCode } from '@/lib/skill-keyboard';
import styles from './KeycapReplacementKit.module.css';

interface Props {
  inventory: readonly SkillEntry[];
  placements: readonly PlacedKeycap[];
  category: SpareBucket | null;
  onCategory: (category: SpareBucket | null) => void;
  arrangement: boolean;
  onArrangement: (tidy: boolean) => void;
}

interface CapXrayEntry {
  id: string;
  slotEl: HTMLElement;
  capEl: HTMLButtonElement;
  svgEl: SVGSVGElement;
  groupEl: SVGGElement;
  clipPathEl: SVGPathElement;
  xorPathEl: SVGPathElement;
  clipUrl: string;
  maskUrl: string;
  mode: 'off' | 'full' | 'clip' | 'xor';
  opacity: string;
  lastPathVersion: number;
  lastTransform: string;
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
  inventory, placements, category, onCategory, arrangement: tidy, onArrangement,
}: Props) {
  const xrayIdPrefix = `kx-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const xraySymbolId = `${xrayIdPrefix}-switch`;
  const caps = useMemo(() => spareKeycaps(inventory), [inventory]);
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
  const visibleRef = useRef(false);
  const draggingIdsRef = useRef(new Set<string>());
  const clearXrayRef = useRef<(() => void) | null>(null);
  const syncXrayRef = useRef<(() => void) | null>(null);
  const layoutById = useMemo(() => new Map(placements.map((item) => [item.id, item])), [placements]);
  const capByLetter = useMemo(() => new Map(caps.map((cap) => [cap.keyLabel.toUpperCase(), cap])), [caps]);
  const entriesById = useMemo(() => new Map(inventory.map((entry) => [entry.id, entry])), [inventory]);
  const groups = useMemo(() => SPARE_FILTERS.filter((filter) => !category || category === filter.id)
    .map(({ id, label }) => ({ label, entries: inventory.filter((entry) => entry.bucket === id) })), [inventory, category]);

  useEffect(() => {
    visibleRef.current = visible;
    if (!visible) clearXrayRef.current?.();
    else syncXrayRef.current?.();
  }, [visible]);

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

  // Synchronize monochrome M4 scissor-switch X-ray across all 35 individual keycaps:
  // - Mouse gooey hovering keys: clips X-ray pixel-exact to the live bending gooey contour (1-4 overlapping keys only).
  // - Focus Gooey wrapping All Skills surface: reveals scissor-switch X-ray on all 35 keys simultaneously.
  // - Mouse gooey hovering ON TOP of Focus Gooey: XOR masks out the mouse circle to show the outer obsidian keycaps!
  useEffect(() => {
    const surface = surfaceRef.current;
    if (!surface) return;

    const pointerMedia = window.matchMedia(CURSOR_ELIGIBLE_MEDIA);
    const focusMedia = window.matchMedia(FOCUS_ELIGIBLE_MEDIA);
    const entries: CapXrayEntry[] = [];
    const capButtons = surface.querySelectorAll<HTMLButtonElement>('button[data-cap-id]');
    for (const capEl of capButtons) {
      const id = capEl.dataset.capId;
      const slotEl = capEl.closest<HTMLElement>(`.${styles.capSlot}`);
      const svgEl = capEl.querySelector<SVGSVGElement>('svg[data-cap-xray]');
      const groupEl = svgEl?.querySelector<SVGGElement>('[data-cap-xray-group]');
      const clipPathEl = svgEl?.querySelector<SVGPathElement>('[data-cap-xray-clip]');
      const xorPathEl = svgEl?.querySelector<SVGPathElement>('[data-cap-xray-xor]');
      if (!id || !slotEl || !svgEl || !groupEl || !clipPathEl || !xorPathEl) continue;
      entries.push({
        id,
        slotEl,
        capEl,
        svgEl,
        groupEl,
        clipPathEl,
        xorPathEl,
        clipUrl: `url(#${xrayIdPrefix}-c-${id})`,
        maskUrl: `url(#${xrayIdPrefix}-m-${id})`,
        mode: 'off',
        opacity: '0',
        lastPathVersion: -1,
        lastTransform: '',
      });
    }

    const rects: Array<DOMRect | null> = new Array(entries.length).fill(null);

    function setOff(entry: CapXrayEntry) {
      if (entry.mode === 'off' && entry.opacity === '0') return;
      entry.mode = 'off';
      entry.opacity = '0';
      entry.lastTransform = '';
      entry.svgEl.style.opacity = '0';
      entry.groupEl.removeAttribute('clip-path');
      entry.groupEl.removeAttribute('mask');
    }

    function setFull(entry: CapXrayEntry, opacityStr: string) {
      if (entry.mode !== 'full') {
        entry.mode = 'full';
        entry.lastTransform = '';
        entry.groupEl.removeAttribute('clip-path');
        entry.groupEl.removeAttribute('mask');
      }
      if (entry.opacity !== opacityStr) {
        entry.opacity = opacityStr;
        entry.svgEl.style.opacity = opacityStr;
      }
    }

    let transitionRaf = 0;

    function cancelTransitionRaf() {
      if (transitionRaf) {
        cancelAnimationFrame(transitionRaf);
        transitionRaf = 0;
      }
    }

    function clearAll() {
      cancelTransitionRaf();
      for (const entry of entries) setOff(entry);
      delete surface!.dataset.kitXrayActive;
      delete surface!.dataset.kitXrayMode;
    }

    clearXrayRef.current = clearAll;
    syncXrayRef.current = () => syncXray();

    function syncXray(snapOverride?: Readonly<RevealContourSnapshot> | null) {
      if (!visibleRef.current || (!pointerMedia.matches && !focusMedia.matches)) {
        clearAll();
        return;
      }

      const surfaceRect = surface!.getBoundingClientRect();
      if (
        surfaceRect.width <= 0 ||
        surfaceRect.height <= 0 ||
        surfaceRect.bottom <= 0 ||
        surfaceRect.top >= window.innerHeight
      ) {
        clearAll();
        return;
      }

      const fp = getFocusRevealPose();
      let focusActive = false;
      if (focusMedia.matches && fp.active && fp.opacity > 0.005 && fp.width > 1 && fp.height > 1) {
        const fLeft = fp.x - fp.width * 0.5;
        const fTop = fp.y - fp.height * 0.5;
        const fRight = fp.x + fp.width * 0.5;
        const fBottom = fp.y + fp.height * 0.5;
        focusActive =
          fp.target === surface ||
          rectsOverlap(fLeft, fTop, fRight, fBottom, surfaceRect.left, surfaceRect.top, surfaceRect.right, surfaceRect.bottom);
      }

      const snap = snapOverride !== undefined ? snapOverride : (reg ? getActiveRevealSnapshot(reg.token) : null);
      const mouseActive =
        pointerMedia.matches &&
        draggingIdsRef.current.size === 0 &&
        Boolean(snap && snap.weight > 0.001 && snap.shape === 'fluid' && snap.fluidPath);

      if (!focusActive && !mouseActive) {
        clearAll();
        return;
      }

      const focusOp = focusActive ? fp.opacity.toFixed(3) : '0';

      if (focusActive && !mouseActive) {
        for (const entry of entries) setFull(entry, focusOp);
        surface!.dataset.kitXrayActive = 'true';
        surface!.dataset.kitXrayMode = 'focus';
        return;
      }

      // Mouse gooey active (alone -> clip X-ray; over Focus Gooey -> XOR punch back to outer keycap).
      const activeSnap = snap!;
      const gooHalf = activeSnap.baseRadius * activeSnap.scale + 10;
      const gooLeft = activeSnap.poseX - gooHalf;
      const gooTop = activeSnap.poseY - gooHalf;
      const gooRight = activeSnap.poseX + gooHalf;
      const gooBottom = activeSnap.poseY + gooHalf;

      // Batch all DOM geometry reads before mutating SVG clip/mask attributes.
      for (let i = 0; i < entries.length; i++) {
        rects[i] = entries[i].capEl.getBoundingClientRect();
      }

      const mouseOp = activeSnap.weight.toFixed(3);
      let anyMouseHit = false;
      let needsTransitionFrame = false;

      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        const rect = rects[i];
        const hitsMouse =
          rect !== null &&
          rect.width > 0 &&
          rect.height > 0 &&
          rectsOverlap(gooLeft, gooTop, gooRight, gooBottom, rect.left, rect.top, rect.right, rect.bottom);

        if (!hitsMouse) {
          if (focusActive) setFull(entry, focusOp);
          else setOff(entry);
          continue;
        }

        const slotLin = parseCss2dLinear(getComputedStyle(entry.slotEl).transform);
        const capLin = parseCss2dLinear(getComputedStyle(entry.capEl).transform);
        const linear = multiply2dLinear(slotLin, capLin);
        const matrix = computeKeycapFluidMatrix(
          rect.left,
          rect.top,
          rect.width,
          rect.height,
          entry.capEl.offsetWidth,
          entry.capEl.offsetHeight,
          linear,
          activeSnap.poseX,
          activeSnap.poseY,
          activeSnap.origin,
          activeSnap.scale,
        );
        if (!matrix) {
          if (focusActive) setFull(entry, focusOp);
          else setOff(entry);
          continue;
        }

        anyMouseHit = true;
        if (
          !needsTransitionFrame &&
          (entry.slotEl.getAnimations?.().some((a) => a.playState === 'running') ||
            entry.capEl.getAnimations?.().some((a) => a.playState === 'running'))
        ) {
          needsTransitionFrame = true;
        }
        if (focusActive) {
          if (entry.mode !== 'xor') {
            entry.mode = 'xor';
            entry.groupEl.removeAttribute('clip-path');
            entry.groupEl.setAttribute('mask', entry.maskUrl);
          }
          if (entry.lastPathVersion !== activeSnap.pathVersion) {
            entry.lastPathVersion = activeSnap.pathVersion;
            entry.xorPathEl.setAttribute('d', activeSnap.fluidPath);
          }
          if (entry.lastTransform !== matrix) {
            entry.lastTransform = matrix;
            entry.xorPathEl.setAttribute('transform', matrix);
          }
          if (entry.opacity !== focusOp) {
            entry.opacity = focusOp;
            entry.svgEl.style.opacity = focusOp;
          }
        } else {
          if (entry.mode !== 'clip') {
            entry.mode = 'clip';
            entry.groupEl.removeAttribute('mask');
            entry.groupEl.setAttribute('clip-path', entry.clipUrl);
          }
          if (entry.lastPathVersion !== activeSnap.pathVersion) {
            entry.lastPathVersion = activeSnap.pathVersion;
            entry.clipPathEl.setAttribute('d', activeSnap.fluidPath);
          }
          if (entry.lastTransform !== matrix) {
            entry.lastTransform = matrix;
            entry.clipPathEl.setAttribute('transform', matrix);
          }
          if (entry.opacity !== mouseOp) {
            entry.opacity = mouseOp;
            entry.svgEl.style.opacity = mouseOp;
          }
        }
      }

      if (needsTransitionFrame) {
        if (!transitionRaf) {
          transitionRaf = requestAnimationFrame(() => {
            transitionRaf = 0;
            syncXray();
          });
        }
      } else {
        cancelTransitionRaf();
      }

      if (focusActive || anyMouseHit) {
        surface!.dataset.kitXrayActive = 'true';
        surface!.dataset.kitXrayMode = focusActive ? (anyMouseHit ? 'xor' : 'focus') : 'mouse';
      } else {
        delete surface!.dataset.kitXrayActive;
        delete surface!.dataset.kitXrayMode;
      }
    }

    const reg = registerRevealSurface({
      kind: 'macbook',
      element: surface,
      preserveCursorAppearance: true,
      revealOnOverlap: true,
      instantClip: true,
      getBounds() {
        if (!visibleRef.current || draggingIdsRef.current.size > 0) return null;
        const r = surface.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0 || r.bottom <= 0 || r.top >= window.innerHeight) return null;
        return r;
      },
      canReveal() {
        return visibleRef.current && draggingIdsRef.current.size === 0 && pointerMedia.matches;
      },
      onContour(snapshot) {
        syncXray(snapshot);
      },
      onClear() {
        syncXray(null);
      },
    });

    const unsubFocus = onFocusRevealChange(() => syncXray());
    const onMediaChange = () => syncXray();
    pointerMedia.addEventListener('change', onMediaChange);
    focusMedia.addEventListener('change', onMediaChange);
    syncXray();

    return () => {
      clearXrayRef.current = null;
      syncXrayRef.current = null;
      cancelTransitionRaf();
      pointerMedia.removeEventListener('change', onMediaChange);
      focusMedia.removeEventListener('change', onMediaChange);
      unsubFocus();
      reg.unregister();
      clearAll();
    };
  }, [caps, xrayIdPrefix]);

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
    if (isDragging) {
      draggingIdsRef.current.add(id);
      clearXrayRef.current?.();
    } else {
      draggingIdsRef.current.delete(id);
    }
  }, []);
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
          <div ref={surfaceRef} className={styles.surface} style={SURFACE_CAP_STYLE} data-kit-surface="" data-tidy={tidy} data-visible={visible}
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
