'use client';

import { memo, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import TechIcon from '@/components/icons/TechIcon';
import type { SpareKeycapData } from '@/data/skill-inventory';
import { SCATTER_VIEWBOX, type PlacedKeycap } from '@/lib/keycap-scatter';
import styles from './KeycapReplacementKit.module.css';

interface SpareKeycapProps {
  cap: SpareKeycapData;
  layout: PlacedKeycap;
  surfaceRef: RefObject<HTMLDivElement | null>;
  tidy: boolean;
  dimmed: boolean;
  highlighted: boolean;
  active: boolean;
  externalPressed: boolean;
  selected: boolean;
  dragOffset: { readonly x: number; readonly y: number };
  onDragOffset: (id: string, offset: { x: number; y: number }) => void;
  onInspect: (id: string | null) => void;
  onSelect: (id: string) => void;
}

// Reserve room for the illuminated skirt and the cap's lifted state at a drag edge.
const EDGE_MARGIN_PX = 7;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function resetPointerTilt(el: HTMLButtonElement): void {
  el.style.removeProperty('--tilt-x');
  el.style.removeProperty('--tilt-y');
  el.style.removeProperty('--glare-x');
  el.style.removeProperty('--glare-y');
}

function SpareKeycap({
  cap,
  layout,
  surfaceRef,
  tidy,
  dimmed,
  highlighted,
  active,
  externalPressed,
  selected,
  dragOffset,
  onDragOffset,
  onInspect,
  onSelect,
}: SpareKeycapProps) {
  const [dragging, setDragging] = useState(false);
  const [localPressed, setLocalPressed] = useState(false);
  const [pulsing, setPulsing] = useState(false);

  const pulseTimer = useRef<number | null>(null);
  const dragState = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    originX: number;
    originY: number;
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    moved: boolean;
  } | null>(null);
  const suppressClick = useRef(false);

  useEffect(() => () => {
    if (pulseTimer.current !== null) window.clearTimeout(pulseTimer.current);
  }, []);

  const triggerPulse = () => {
    if (pulseTimer.current !== null) window.clearTimeout(pulseTimer.current);
    setPulsing(true);
    pulseTimer.current = window.setTimeout(() => {
      setPulsing(false);
      pulseTimer.current = null;
    }, 180);
  };

  const finishPointer = (event: ReactPointerEvent<HTMLButtonElement>, cancelled = false) => {
    const state = dragState.current;
    if (!state || state.pointerId !== event.pointerId) return;
    dragState.current = null;
    // A drag or cancelled gesture must never subsequently inspect the cap.
    suppressClick.current = cancelled || state.moved;
    setLocalPressed(false);
    setDragging(false);
    event.currentTarget.style.removeProperty('--drag-spin');
    if (cancelled || event.pointerType !== 'mouse') {
      resetPointerTilt(event.currentTarget);
      onInspect(null);
    }
    // Pointerup/pointercancel implicitly release capture; lost capture uses the same cleanup.
  };

  const pressed = localPressed || externalPressed;
  const xPct = tidy ? layout.tidyXPct : layout.xPct;
  const yPct = tidy ? layout.tidyYPct : layout.yPct;
  const restAngle = tidy ? 0 : layout.angle;

  const style = {
    '--cap-x': `${xPct}%`,
    '--cap-y': `${yPct}%`,
    '--cap-w-cqi': `${((layout.width / SCATTER_VIEWBOX.width) * 100).toFixed(3)}cqi`,
    '--cap-h-cqi': `${((layout.height / SCATTER_VIEWBOX.width) * 100).toFixed(3)}cqi`,
    '--cap-rot': `${restAngle}deg`,
    '--cap-mobile-rot': `${tidy ? 0 : layout.mobileAngle}deg`,
    '--drag-x': `${tidy ? 0 : dragOffset.x}px`,
    '--drag-y': `${tidy ? 0 : dragOffset.y}px`,
    '--float-delay': `${layout.floatDelay}s`,
    '--float-dur': `${layout.floatDuration}s`,
    '--cap-brand': cap.brandLight,
    '--cap-brand-on-dark': cap.brand,
  } as React.CSSProperties;

  return (
    <div
      className={styles.capSlot}
      style={style}
      data-dragging={dragging}
      data-dimmed={dimmed}
      data-highlighted={highlighted}
      data-active={active}
      data-selected={selected}
      data-pulsing={pulsing || externalPressed}
      data-tidy={tidy}
    >
      <div className={styles.capFloat}>
        <span className={styles.capHalo} aria-hidden="true" />
        <button
          type="button"
          className={styles.cap}
          data-pressed={pressed}
          tabIndex={-1}
          aria-hidden="true"
          data-cap-id={cap.id}
          aria-pressed={selected}
          aria-label={cap.name}
          onPointerEnter={(event) => {
            if (event.pointerType === 'mouse') onInspect(cap.id);
          }}
          onPointerLeave={(event) => {
            resetPointerTilt(event.currentTarget);
            if (!dragging) onInspect(null);
          }}
          onFocus={() => onInspect(cap.id)}
          onBlur={(event) => {
            resetPointerTilt(event.currentTarget);
            onInspect(null);
          }}
          onPointerDown={(event) => {
            if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
            event.preventDefault();
            suppressClick.current = false;
            setLocalPressed(true);
            triggerPulse();
            onInspect(cap.id);
            const surfaceRect = tidy ? undefined : surfaceRef.current?.getBoundingClientRect();
            const capRect = event.currentTarget.getBoundingClientRect();
            let minX = -Infinity;
            let maxX = Infinity;
            let minY = -Infinity;
            let maxY = Infinity;
            if (surfaceRect && capRect.width > 0 && capRect.height > 0) {
              const restCenterX = capRect.left + capRect.width * 0.5 - dragOffset.x;
              const restCenterY = capRect.top + capRect.height * 0.5 - dragOffset.y;
              const halfW = capRect.width * 0.5 + EDGE_MARGIN_PX;
              const halfH = capRect.height * 0.5 + EDGE_MARGIN_PX;
              minX = surfaceRect.left + halfW - restCenterX;
              maxX = surfaceRect.right - halfW - restCenterX;
              minY = surfaceRect.top + halfH - restCenterY;
              maxY = surfaceRect.bottom - halfH - restCenterY;
            }
            dragState.current = {
              pointerId: event.pointerId,
              startX: event.clientX,
              startY: event.clientY,
              lastX: event.clientX,
              originX: dragOffset.x,
              originY: dragOffset.y,
              minX,
              maxX,
              minY,
              maxY,
              moved: false,
            };
            try { event.currentTarget.setPointerCapture(event.pointerId); } catch {}
          }}
          onPointerMove={(event) => {
            const btn = event.currentTarget;
            const state = dragState.current;
            if (state && state.pointerId === event.pointerId) {
              const dx = event.clientX - state.startX;
              const dy = event.clientY - state.startY;
              if (!state.moved) {
                if (Math.hypot(dx, dy) < (event.pointerType === 'touch' ? 12 : 8)) return;
                if (!tidy && event.pointerType === 'touch' && Math.abs(dy) >= Math.abs(dx)) return;
                state.moved = true;
                setLocalPressed(false);
                if (!tidy) setDragging(true);
              }
              if (tidy) return;
              const stepX = event.clientX - state.lastX;
              state.lastX = event.clientX;
              btn.style.setProperty('--drag-spin', `${clamp(stepX * 0.7, -9, 9).toFixed(1)}deg`);
              onDragOffset(cap.id, {
                x: clamp(state.originX + dx, state.minX, state.maxX),
                y: clamp(state.originY + dy, state.minY, state.maxY),
              });
              return;
            }

            if (event.pointerType !== 'mouse') return;
            const rect = btn.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const nx = (event.clientX - rect.left) / rect.width;
            const ny = (event.clientY - rect.top) / rect.height;
            btn.style.setProperty('--tilt-x', `${((0.5 - ny) * 16).toFixed(1)}deg`);
            btn.style.setProperty('--tilt-y', `${((nx - 0.5) * 16).toFixed(1)}deg`);
            btn.style.setProperty('--glare-x', `${(nx * 100).toFixed(0)}%`);
            btn.style.setProperty('--glare-y', `${(ny * 100).toFixed(0)}%`);
          }}
          onPointerUp={(event) => finishPointer(event)}
          onPointerCancel={(event) => finishPointer(event, true)}
          onLostPointerCapture={(event) => finishPointer(event, true)}
          onClick={(event) => {
            if (suppressClick.current) {
              suppressClick.current = false;
              return;
            }
            surfaceRef.current?.focus({ preventScroll: true });
            if (event.detail === 0) triggerPulse();
            onSelect(cap.id);
          }}
        >
          <span className={styles.capUnderlight} aria-hidden="true" data-cap-underlight="" />
          <span className={styles.capShell} aria-hidden="true" data-cap-shell="">
            <span className={styles.capTop} data-cap-face="">
              <span className={styles.capGlare} aria-hidden="true" />
              <span className={styles.capIcon} aria-hidden="true">
                <TechIcon name={cap.icon} size={22} />
              </span>
            </span>
          </span>
        </button>
      </div>
    </div>
  );
}

export default memo(SpareKeycap);
