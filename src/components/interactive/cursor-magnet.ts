import type { PortraitMagnetMode } from '@/lib/portrait-blob';
import type { RevealSurface } from './cursor-reveal';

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
  targetRadius: number;
  dotScale: number;
  escaped: boolean;
}

export interface CursorMagnetHome {
  cx: number;
  cy: number;
  radius: number;
  inView: boolean;
  contactGap: number;
  deepMergeGap: number;
  sampleRoam(time: number): { x: number; y: number };
}

export interface CursorMagnet {
  evaluate(x: number, y: number, time: number, freeMode: boolean): CursorMagnetBias | null;
  release(time: number): void;
  invalidate(): void;
  getHome(): CursorMagnetHome | null;
  /** Optional typed reveal consumer bridged through the magnet (e.g., portrait inspection). */
  getRevealSurface?(): RevealSurface | null;
}

let activeMagnet: CursorMagnet | null = null;
const listeners = new Set<() => void>();

export function notifyCursorMagnetChange() {
  for (const listener of listeners) listener();
}

export function onCursorMagnetChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function registerCursorMagnet(magnet: CursorMagnet): () => void {
  activeMagnet = magnet;
  notifyCursorMagnetChange();
  return () => {
    if (activeMagnet === magnet) {
      activeMagnet = null;
      notifyCursorMagnetChange();
    }
  };
}

export function getCursorMagnet(): CursorMagnet | null {
  return activeMagnet;
}
