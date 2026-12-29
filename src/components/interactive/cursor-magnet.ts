import type { PortraitMagnetMode } from '@/lib/portrait-blob';

export const CURSOR_ELIGIBLE_MEDIA =
  '(width > 768px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)';

export const FOCUS_ELIGIBLE_MEDIA =
  '(prefers-reduced-motion: no-preference) and (forced-colors: none)';

export interface CursorMagnetBias {
  mode: PortraitMagnetMode;
  pullX: number;
  pullY: number;
  rimX: number;
  rimY: number;
  opacity: number;
  targetRadius: number;
  strokeOpacity: number;
  dotOpacity: number;
  dotScale: number;
  escaped: boolean;
}

export interface CursorMagnet {
  evaluate(x: number, y: number, time: number, freeMode: boolean): CursorMagnetBias | null;
  release(time: number): void;
  invalidate(): void;
}

let activeMagnet: CursorMagnet | null = null;

export function registerCursorMagnet(magnet: CursorMagnet): () => void {
  activeMagnet = magnet;
  return () => {
    if (activeMagnet === magnet) activeMagnet = null;
  };
}

export function getCursorMagnet(): CursorMagnet | null {
  return activeMagnet;
}
