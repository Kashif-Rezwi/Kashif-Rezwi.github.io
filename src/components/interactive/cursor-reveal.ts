import type { PortraitMagnetMode } from '@/lib/portrait-blob';

// Kept in sync with elastic-motion.ts (verified by unit tests) so Node 22 tests can import directly without bundler aliases.
export const REVEAL_CONTOUR_BOX_SIZE = 260;
export const REVEAL_CONTOUR_ORIGIN = REVEAL_CONTOUR_BOX_SIZE / 2;
export const REVEAL_PORTRAIT_BASE_RADIUS = 14;
export const REVEAL_MACBOOK_BASE_RADIUS = 24.5;

// Deliberate inspection envelope tuning constants (docs/rebuild-02/41-context-aware-cursor-plan.md §3).
export const REVEAL_DWELL_MS = 100;
export const REVEAL_DWELL_MAX_LAG_PX = 8;
export const REVEAL_OPEN_MS = 140;
export const REVEAL_CLOSE_LAG_PX = 16;
export const REVEAL_COLLAPSE_MS = 90;
export const PORTRAIT_REVEAL_APERTURE_PX = 48;
export const MACBOOK_REVEAL_APERTURE_PX = 76;

const FRAME_MS = 1000 / 60;
const STROKE_BASE_PX = 2;

export type RevealSurfaceKind = 'portrait' | 'macbook';
export type RevealContourShape = 'fluid' | 'box';
export type RevealPhase = 'idle' | 'dwell' | 'opening' | 'open' | 'closing';

export type RevealClearReason =
  | 'surface-switch'
  | 'disqualified'
  | 'hide'
  | 'sleep'
  | 'unmount'
  | 'pointerdown'
  | 'cancel'
  | 'capture-lost'
  | 'blur'
  | 'pagehide'
  | 'visibility'
  | 'route'
  | 'media'
  | 'offscreen'
  | 'surface-unregistered'
  | 'surface-unavailable';

export interface RevealContourSnapshot {
  /** Monotonic registration token of the active consumer. */
  token: number;
  /** Active reveal surface category. */
  kind: RevealSurfaceKind;
  /** Whether the live gooey cursor is currently a free fluid contour or a wrapped rounded box. */
  shape: RevealContourShape;
  /** Frame timestamp in ms (rAF clock). */
  time: number;
  /** Current reveal envelope phase. */
  phase: RevealPhase;
  /** Raw viewport pointer coordinates (CSS px). */
  rawX: number;
  rawY: number;
  /** Fluid contour or wrapped box center in viewport coordinates (CSS px), matching pose.x / pose.y. */
  poseX: number;
  poseY: number;
  /** Live wrapped box width/height/radius in CSS px (used when shape === 'box'). */
  boxWidth: number;
  boxHeight: number;
  boxRadius: number;
  /** Unscaled solver radius in CSS px (e.g., 14 on portrait orb, 24.5 free). */
  baseRadius: number;
  /** Local SVG coordinate origin (130). */
  origin: number;
  /** Local SVG viewBox size (260). */
  boxSize: number;
  /** Closed C1 cubic Bézier SVG path in local [0..260] coordinates centered at (130, 130). */
  fluidPath: string;
  /** Monotonic counter incremented only when fluidPath changes (O(1) mask cache key). */
  pathVersion: number;
  /** Single shared visual scale applied identically to rim and consumer mask (>= 1). */
  scale: number;
  /** Smooth reveal weight in [0, 1]. */
  weight: number;
  /** Euclidean distance from raw pointer to fluid contour center (CSS px). */
  lagPx: number;
  /** Rendered aperture diameter in CSS px (2 * baseRadius * scale). */
  aperturePx: number;
}

export interface RevealEligibilityContext {
  time: number;
  rawX: number;
  rawY: number;
  poseX: number;
  poseY: number;
  hit: Element;
  magnetMode: PortraitMagnetMode | null;
  active: boolean;
}

export interface RevealSurface {
  readonly kind: RevealSurfaceKind;
  readonly element: Element;
  readonly targetAperturePx?: number;
  readonly referenceRadius?: number;
  /** Optional dwell override in ms (defaults to REVEAL_DWELL_MS = 100). */
  readonly dwellMs?: number;
  /** Optional max lag during dwell in CSS px (defaults to REVEAL_DWELL_MAX_LAG_PX = 8). */
  readonly dwellMaxLagPx?: number;
  /** Optional max lag while open before collapsing (defaults to REVEAL_CLOSE_LAG_PX = 16). */
  readonly closeLagPx?: number;
  /** When true, allows revealing during autonomous roaming over the surface (e.g., Hero portrait gooey). */
  readonly allowWhileRoaming?: boolean;
  /** When true, keeps the gooey cursor's exact shape, size (scale = 1), fill, dot, and color inversion untouched. */
  readonly preserveCursorAppearance?: boolean;
  /** When true, allows revealing while the gooey wraps the target control (e.g., teammate avatar links). */
  readonly allowWhileWrapped?: boolean;
  /** When true, activates whenever the live gooey silhouette geometrically overlaps this surface (even when unwrapped/pointer outside). */
  readonly revealOnOverlap?: boolean;
  /** When true, reveals immediately at weight = 1 while overlapping and clears immediately once overlap ends (the live clip edge IS the transition). */
  readonly instantClip?: boolean;
  /** Optional custom viewport bounding box for geometric overlap tests (defaults to element.getBoundingClientRect()). */
  getBounds?(): { left: number; top: number; right: number; bottom: number } | null;
  /** Optional readiness/hit filter (e.g., decoded portrait + merged, or MacBook chassis/key/trackpad hit). */
  canReveal?(ctx: RevealEligibilityContext): boolean;
  /** Receives the reused per-frame snapshot while reveal weight > 0. Copy any retained fields. */
  onContour(snapshot: Readonly<RevealContourSnapshot>): void;
  /** Deterministic explicit clear invoked before switching surfaces, hiding, sleeping, unmounting, or disqualifying. */
  onClear(reason: RevealClearReason, token: number): void;
}

export interface RegisteredRevealSurface {
  readonly token: number;
  readonly surface: RevealSurface;
  readonly source: 'registry' | 'magnet';
}

export interface RevealRegistration {
  readonly token: number;
  invalidate(): void;
  clear(reason?: RevealClearReason): void;
  unregister(): void;
  isCurrent(): boolean;
}

export interface RevealStepInput {
  time: number;
  rawX: number;
  rawY: number;
  poseX: number;
  poseY: number;
  baseRadius: number;
  fluidPath: string;
  shape?: RevealContourShape;
  boxWidth?: number;
  boxHeight?: number;
  boxRadius?: number;
  intentAllowed: boolean;
  candidate: RegisteredRevealSurface | null;
  hit: Element | null;
  magnetMode: PortraitMagnetMode | null;
}

export interface RevealStepOutput {
  active: boolean;
  kind: RevealSurfaceKind | null;
  phase: RevealPhase;
  scale: number;
  weight: number;
  preserveCursorAppearance: boolean;
  needsFrame: boolean;
}

export interface ContourScreenBounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface FocusRevealPose {
  active: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
  opacity: number;
  target: Element | null;
}

type RegistryListener = () => void;
type ClearRequestListener = (token: number, reason: RevealClearReason) => void;
type RevealFrameDriver = (time: number) => void;
type SnapshotReader = (token?: number) => Readonly<RevealContourSnapshot> | null;
type FocusPoseListener = () => void;

let nextRevealToken = 1;
const registeredSurfaces = new Set<RegisteredRevealSurface>();
const magnetEntries = new WeakMap<RevealSurface, RegisteredRevealSurface>();
const registryListeners = new Set<RegistryListener>();
const clearRequestListeners = new Set<ClearRequestListener>();
const focusPoseListeners = new Set<FocusPoseListener>();
let activeFrameDriver: RevealFrameDriver | null = null;
let activeSnapshotReader: SnapshotReader | null = null;
const activeFocusPose: FocusRevealPose = {
  active: false,
  x: 0,
  y: 0,
  width: 0,
  height: 0,
  radius: 12,
  opacity: 0,
  target: null,
};

export function publishFocusRevealPose(
  active: boolean,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  opacity: number,
  target: Element | null,
): void {
  const changed =
    activeFocusPose.active !== active ||
    activeFocusPose.target !== target ||
    Math.abs(activeFocusPose.x - x) > 0.05 ||
    Math.abs(activeFocusPose.y - y) > 0.05 ||
    Math.abs(activeFocusPose.width - width) > 0.05 ||
    Math.abs(activeFocusPose.height - height) > 0.05 ||
    Math.abs(activeFocusPose.radius - radius) > 0.05 ||
    Math.abs(activeFocusPose.opacity - opacity) > 0.002;
  activeFocusPose.active = active;
  activeFocusPose.x = x;
  activeFocusPose.y = y;
  activeFocusPose.width = width;
  activeFocusPose.height = height;
  activeFocusPose.radius = radius;
  activeFocusPose.opacity = opacity;
  activeFocusPose.target = target;
  if (changed) {
    for (const listener of focusPoseListeners) listener();
  }
}

export function getFocusRevealPose(): Readonly<FocusRevealPose> {
  return activeFocusPose;
}

export function onFocusRevealChange(listener: FocusPoseListener): () => void {
  focusPoseListeners.add(listener);
  return () => {
    focusPoseListeners.delete(listener);
  };
}

function notifyRegistryChange() {
  for (const listener of registryListeners) listener();
}

function requestTokenClear(token: number, reason: RevealClearReason) {
  for (const listener of clearRequestListeners) listener(token, reason);
}

function smoothstep01(t: number): number {
  const u = t <= 0 ? 0 : t >= 1 ? 1 : t;
  return u * u * (3 - 2 * u);
}

export function defaultRevealAperture(kind: RevealSurfaceKind): number {
  return kind === 'portrait' ? PORTRAIT_REVEAL_APERTURE_PX : MACBOOK_REVEAL_APERTURE_PX;
}

export function defaultRevealBaseRadius(kind: RevealSurfaceKind): number {
  return kind === 'portrait' ? REVEAL_PORTRAIT_BASE_RADIUS : REVEAL_MACBOOK_BASE_RADIUS;
}

export function resolveRevealTargetScale(
  surface: Pick<RevealSurface, 'kind' | 'targetAperturePx' | 'referenceRadius' | 'preserveCursorAppearance'>,
): number {
  if (surface.preserveCursorAppearance) return 1;
  const aperture = surface.targetAperturePx ?? defaultRevealAperture(surface.kind);
  const baseRadius = Math.max(1, surface.referenceRadius ?? defaultRevealBaseRadius(surface.kind));
  return Math.max(1, aperture / (2 * baseRadius));
}

/** Build an SVG rounded-rectangle path centered at (cx, cy) matching CSS border-radius. */
export function formatRoundedRectSvgPath(
  cx: number,
  cy: number,
  width: number,
  height: number,
  radius: number,
): string {
  const w = Math.max(0, width);
  const h = Math.max(0, height);
  if (w <= 0 || h <= 0) return '';
  const r = Math.min(Math.max(0, radius), w / 2, h / 2);
  const left = cx - w / 2;
  const top = cy - h / 2;
  const right = left + w;
  const bottom = top + h;
  const rr = r.toFixed(2);
  return (
    `M ${(left + r).toFixed(2)} ${top.toFixed(2)}` +
    ` H ${(right - r).toFixed(2)}` +
    ` A ${rr} ${rr} 0 0 1 ${right.toFixed(2)} ${(top + r).toFixed(2)}` +
    ` V ${(bottom - r).toFixed(2)}` +
    ` A ${rr} ${rr} 0 0 1 ${(right - r).toFixed(2)} ${bottom.toFixed(2)}` +
    ` H ${(left + r).toFixed(2)}` +
    ` A ${rr} ${rr} 0 0 1 ${left.toFixed(2)} ${(bottom - r).toFixed(2)}` +
    ` V ${(top + r).toFixed(2)}` +
    ` A ${rr} ${rr} 0 0 1 ${(left + r).toFixed(2)} ${top.toFixed(2)} Z`
  );
}

/** Shared single-source mapping: screen = poseCenter + scale * (p - [origin, origin]). */
export function mapContourPointToScreen(
  px: number,
  py: number,
  poseX: number,
  poseY: number,
  scale: number,
  origin = REVEAL_CONTOUR_ORIGIN,
  out?: { x: number; y: number },
): { x: number; y: number } {
  const x = poseX + scale * (px - origin);
  const y = poseY + scale * (py - origin);
  if (out) {
    out.x = x;
    out.y = y;
    return out;
  }
  return { x, y };
}

/** Inverse mapping from viewport CSS coords into local [0..1] contour texture UV space (for WebGL Path2D mask). */
export function mapScreenToContourUv(
  screenX: number,
  screenY: number,
  poseX: number,
  poseY: number,
  scale: number,
  origin = REVEAL_CONTOUR_ORIGIN,
  boxSize = REVEAL_CONTOUR_BOX_SIZE,
  out?: { u: number; v: number },
): { u: number; v: number } {
  const safeScale = scale > 1e-4 ? scale : 1;
  const u = (origin + (screenX - poseX) / safeScale) / boxSize;
  const v = (origin + (screenY - poseY) / safeScale) / boxSize;
  if (out) {
    out.u = u;
    out.v = v;
    return out;
  }
  return { u, v };
}

/** SVG transform attribute scaling the cursor's own [0..260] rim/fill path around (130, 130). */
export function formatContourSvgTransform(scale: number, origin = REVEAL_CONTOUR_ORIGIN): string {
  if (Math.abs(scale - 1) < 0.0005) return '';
  return `translate(${origin} ${origin}) scale(${scale.toFixed(4)}) translate(${-origin} ${-origin})`;
}

/** Constant visual rim stroke width (2 CSS px) under uniform SVG path scaling. */
export function formatContourStrokeWidth(scale: number, baseStrokePx = STROKE_BASE_PX): string {
  if (Math.abs(scale - 1) < 0.0005) return '';
  return (baseStrokePx / scale).toFixed(4);
}

/**
 * SVG transform attribute positioning and scaling the exact same [0..260] fluidPath inside
 * a local consumer surface whose live top-left viewport corner is (surfaceLeft, surfaceTop).
 */
export function formatLocalContourSvgTransform(
  poseX: number,
  poseY: number,
  surfaceLeft: number,
  surfaceTop: number,
  scale: number,
  origin = REVEAL_CONTOUR_ORIGIN,
): string {
  const tx = (poseX - surfaceLeft).toFixed(2);
  const ty = (poseY - surfaceTop).toFixed(2);
  const s = scale.toFixed(4);
  return `translate(${tx} ${ty}) scale(${s}) translate(${-origin} ${-origin})`;
}

/** Conservative screen-space bounding box of the scaled contour (useful for WebGL setViewOffset tiles). */
export function computeContourScreenBounds(
  snapshot: Pick<RevealContourSnapshot, 'poseX' | 'poseY' | 'baseRadius' | 'scale'>,
  paddingPx = 6,
  out?: ContourScreenBounds,
): ContourScreenBounds {
  const half = snapshot.baseRadius * snapshot.scale + paddingPx;
  const left = snapshot.poseX - half;
  const top = snapshot.poseY - half;
  const right = snapshot.poseX + half;
  const bottom = snapshot.poseY + half;
  const width = right - left;
  const height = bottom - top;
  if (out) {
    out.left = left;
    out.top = top;
    out.right = right;
    out.bottom = bottom;
    out.width = width;
    out.height = height;
    return out;
  }
  return { left, top, right, bottom, width, height };
}

/** Register a scoped reveal surface (e.g., ready Core MacBook canvas) with a unique async-guard token. */
export function registerRevealSurface(surface: RevealSurface): RevealRegistration {
  const token = nextRevealToken++;
  const entry: RegisteredRevealSurface = { token, surface, source: 'registry' };
  let alive = true;
  registeredSurfaces.add(entry);
  notifyRegistryChange();

  return {
    token,
    invalidate() {
      if (!alive) return;
      notifyRegistryChange();
    },
    clear(reason: RevealClearReason = 'surface-unavailable') {
      if (!alive) return;
      requestTokenClear(token, reason);
    },
    unregister() {
      if (!alive) return;
      alive = false;
      registeredSurfaces.delete(entry);
      requestTokenClear(token, 'surface-unregistered');
      notifyRegistryChange();
    },
    isCurrent() {
      return alive && registeredSurfaces.has(entry);
    },
  };
}

/** Assign a stable registration token to an optional magnet-bridged reveal surface. */
export function getMagnetRevealEntry(surface: RevealSurface | null | undefined): RegisteredRevealSurface | null {
  if (!surface) return null;
  let entry = magnetEntries.get(surface);
  if (!entry) {
    entry = { token: nextRevealToken++, surface, source: 'magnet' };
    magnetEntries.set(surface, entry);
  }
  return entry;
}

export function hasRegisteredRevealSurfaces(): boolean {
  return registeredSurfaces.size > 0;
}

function containsHit(container: Element, hit: Element): boolean {
  if (!container.isConnected) return false;
  return container === hit || container.contains(hit);
}

/**
 * Resolve the single most-specific registered surface whose element contains the topmost hit.
 * Preserves existing null target semantics when no surface is registered or hit.
 */
export function resolveRevealSurface(
  hit: Element | null,
  magnetSurface?: RevealSurface | null,
): RegisteredRevealSurface | null {
  if (!hit) return null;
  let best: RegisteredRevealSurface | null = null;
  const consider = (entry: RegisteredRevealSurface | null) => {
    if (!entry || !containsHit(entry.surface.element, hit)) return;
    if (!best || best.surface.element.contains(entry.surface.element)) {
      best = entry;
    }
  };
  consider(getMagnetRevealEntry(magnetSurface));
  for (const entry of registeredSurfaces) consider(entry);
  return best;
}

export interface OverlapSurfaceBounds {
  entry: RegisteredRevealSurface;
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * Collect viewport bounds of all registered/magnet surfaces opting into `revealOnOverlap`.
 * Reuses caller-owned scratch objects so geometry reads stay zero-allocation and staged before DOM writes.
 */
export function collectOverlapRevealBounds(
  out: OverlapSurfaceBounds[],
  magnetSurface?: RevealSurface | null,
  viewportWidth = typeof window !== 'undefined' ? window.innerWidth : Infinity,
  viewportHeight = typeof window !== 'undefined' ? window.innerHeight : Infinity,
): number {
  let count = 0;
  const consider = (entry: RegisteredRevealSurface | null) => {
    if (!entry || !entry.surface.revealOnOverlap || !entry.surface.element.isConnected) return;
    const rect = entry.surface.getBounds
      ? entry.surface.getBounds()
      : entry.surface.element.getBoundingClientRect();
    if (!rect) return;
    if (
      rect.right <= rect.left ||
      rect.bottom <= rect.top ||
      rect.bottom <= 0 ||
      rect.top >= viewportHeight ||
      rect.right <= 0 ||
      rect.left >= viewportWidth
    ) {
      return;
    }
    if (count < out.length) {
      const slot = out[count];
      slot.entry = entry;
      slot.left = rect.left;
      slot.top = rect.top;
      slot.right = rect.right;
      slot.bottom = rect.bottom;
    } else {
      out.push({ entry, left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom });
    }
    count++;
  };
  consider(getMagnetRevealEntry(magnetSurface));
  for (const entry of registeredSurfaces) consider(entry);
  return count;
}

/**
 * Pick the closest `revealOnOverlap` surface whose staged viewport rect intersects the live gooey bounds.
 */
export function pickOverlappingRevealSurface(
  bounds: readonly OverlapSurfaceBounds[],
  count: number,
  gooLeft: number,
  gooTop: number,
  gooRight: number,
  gooBottom: number,
): RegisteredRevealSurface | null {
  if (count <= 0) return null;
  const gcx = (gooLeft + gooRight) / 2;
  const gcy = (gooTop + gooBottom) / 2;
  let best: RegisteredRevealSurface | null = null;
  let bestDistSq = Infinity;
  for (let i = 0; i < count; i++) {
    const b = bounds[i];
    if (b.right <= gooLeft || b.left >= gooRight || b.bottom <= gooTop || b.top >= gooBottom) {
      continue;
    }
    const cx = (b.left + b.right) / 2;
    const cy = (b.top + b.bottom) / 2;
    const distSq = (cx - gcx) ** 2 + (cy - gcy) ** 2;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      best = b.entry;
    }
  }
  return best;
}

export function onRevealRegistryChange(listener: RegistryListener): () => void {
  registryListeners.add(listener);
  return () => {
    registryListeners.delete(listener);
  };
}

/** Wake the pointer tracker when a magnet-bridged reveal surface finishes decode or changes readiness. */
export function notifyRevealSurfaceChange(): void {
  notifyRegistryChange();
}

export function onRevealClearRequest(listener: ClearRequestListener): () => void {
  clearRequestListeners.add(listener);
  return () => {
    clearRequestListeners.delete(listener);
  };
}

/** Attach the live pointer tracker's idempotent frame advance and snapshot reader. */
export function setRevealRuntime(driver: RevealFrameDriver, readSnapshot: SnapshotReader): () => void {
  activeFrameDriver = driver;
  activeSnapshotReader = readSnapshot;
  return () => {
    if (activeFrameDriver === driver) activeFrameDriver = null;
    if (activeSnapshotReader === readSnapshot) activeSnapshotReader = null;
  };
}

/**
 * Idempotent frame-ordering hook for consumers with their own rAF loop (e.g., Skills WebGL).
 * Ordering pointer advance before consumer draw for the same frame timestamp eliminates 1-frame rim/mask lag
 * without ever stepping physics twice.
 */
export function advanceCursorForFrame(time: number): void {
  activeFrameDriver?.(time);
}

/**
 * Read the last published active reveal contour snapshot (optionally scoped to a registration token)
 * so floating 3D or breathing portrait frames can reproject while the pointer loop sleeps.
 */
export function getActiveRevealSnapshot(token?: number): Readonly<RevealContourSnapshot> | null {
  return activeSnapshotReader ? activeSnapshotReader(token) : null;
}

/**
 * Pure, zero-allocation state machine governing deliberate reveal dwell, smooth aperture scaling,
 * high-speed lag protection, 90 ms ordinary retreat, single active consumer, and deterministic clears.
 */
export function createRevealController() {
  let activeEntry: RegisteredRevealSurface | null = null;
  let phase: RevealPhase = 'idle';
  let dwellMs = 0;
  let progress = 0;
  let lastTime = -1;
  let lastLagPx = Infinity;
  let notifiedActive = false;
  let lastPublishedPath = '';
  let pathVersion = 0;

  const eligibilityCtx: RevealEligibilityContext = {
    time: 0,
    rawX: 0,
    rawY: 0,
    poseX: 0,
    poseY: 0,
    hit: null as unknown as Element,
    magnetMode: null,
    active: false,
  };

  const snapshot: RevealContourSnapshot = {
    token: 0,
    kind: 'portrait',
    shape: 'fluid',
    time: 0,
    phase: 'idle',
    rawX: 0,
    rawY: 0,
    poseX: 0,
    poseY: 0,
    boxWidth: 0,
    boxHeight: 0,
    boxRadius: 0,
    baseRadius: REVEAL_PORTRAIT_BASE_RADIUS,
    origin: REVEAL_CONTOUR_ORIGIN,
    boxSize: REVEAL_CONTOUR_BOX_SIZE,
    fluidPath: '',
    pathVersion: 0,
    scale: 1,
    weight: 0,
    lagPx: 0,
    aperturePx: REVEAL_PORTRAIT_BASE_RADIUS * 2,
  };

  const output: RevealStepOutput = {
    active: false,
    kind: null,
    phase: 'idle',
    scale: 1,
    weight: 0,
    preserveCursorAppearance: false,
    needsFrame: false,
  };

  function writeIdleOutput(needsFrame = false): RevealStepOutput {
    output.active = false;
    output.kind = null;
    output.phase = phase;
    output.scale = 1;
    output.weight = 0;
    output.preserveCursorAppearance = false;
    output.needsFrame = needsFrame;
    return output;
  }

  function clear(reason: RevealClearReason): boolean {
    const prev = activeEntry;
    const wasNotified = notifiedActive;
    activeEntry = null;
    phase = 'idle';
    dwellMs = 0;
    progress = 0;
    lastTime = -1;
    lastLagPx = Infinity;
    notifiedActive = false;
    snapshot.token = 0;
    snapshot.phase = 'idle';
    snapshot.scale = 1;
    snapshot.weight = 0;
    writeIdleOutput(false);

    if (prev && wasNotified) {
      try {
        prev.surface.onClear(reason, prev.token);
      } catch {
        // Never allow a consumer teardown fault to break the site cursor.
      }
      return true;
    }
    return prev !== null;
  }

  function clearIfToken(token: number, reason: RevealClearReason): boolean {
    if (!activeEntry || activeEntry.token !== token) return false;
    return clear(reason);
  }

  function step(input: RevealStepInput): RevealStepOutput {
    const rawDt = lastTime < 0 ? 0 : input.time - lastTime;
    const dt = rawDt > 50 ? FRAME_MS : Math.max(rawDt, 0);
    if (lastTime < 0 || input.time > lastTime) lastTime = input.time;

    if (!input.intentAllowed) {
      clear('disqualified');
      return output;
    }

    const lagPx = Math.hypot(input.rawX - input.poseX, input.rawY - input.poseY);
    lastLagPx = lagPx;

    // Deterministic single-consumer handoff: explicitly clear previous consumer before another surface can dwell.
    if (input.candidate && activeEntry && input.candidate.token !== activeEntry.token) {
      clear('surface-switch');
      lastTime = input.time;
    }

    let candidateAllowed = false;
    if (input.candidate && input.hit) {
      if (input.candidate.surface.canReveal) {
        eligibilityCtx.time = input.time;
        eligibilityCtx.rawX = input.rawX;
        eligibilityCtx.rawY = input.rawY;
        eligibilityCtx.poseX = input.poseX;
        eligibilityCtx.poseY = input.poseY;
        eligibilityCtx.hit = input.hit;
        eligibilityCtx.magnetMode = input.magnetMode;
        eligibilityCtx.active = activeEntry?.token === input.candidate.token && progress > 0;
        try {
          candidateAllowed = input.candidate.surface.canReveal(eligibilityCtx);
        } catch {
          candidateAllowed = false;
        }
      } else {
        candidateAllowed = true;
      }
    }

    if (candidateAllowed && input.candidate) {
      const enteredThisFrame = !activeEntry;
      if (enteredThisFrame) {
        activeEntry = input.candidate;
        phase = 'dwell';
        dwellMs = 0;
        progress = 0;
        notifiedActive = false;
      }

      const currentEntry = activeEntry ?? input.candidate;
      if (currentEntry.surface.instantClip) {
        progress = 1;
        phase = 'open';
      } else {
        const surfaceDwellMs = currentEntry.surface.dwellMs ?? REVEAL_DWELL_MS;
        const surfaceDwellMaxLag = currentEntry.surface.dwellMaxLagPx ?? REVEAL_DWELL_MAX_LAG_PX;
        const surfaceCloseLag = currentEntry.surface.closeLagPx ?? REVEAL_CLOSE_LAG_PX;

        if (progress <= 0) {
          if (lagPx <= surfaceDwellMaxLag) {
            phase = 'dwell';
            if (!enteredThisFrame) dwellMs += dt;
            if (dwellMs >= surfaceDwellMs) {
              const overflow = surfaceDwellMs <= 0 ? (enteredThisFrame ? FRAME_MS : dt) : dwellMs - surfaceDwellMs;
              progress = Math.min(1, overflow / REVEAL_OPEN_MS);
              phase = progress >= 1 ? 'open' : 'opening';
            }
          } else {
            // High-speed pass: reset dwell so transient glances never open an accidental scan.
            dwellMs = 0;
            phase = 'dwell';
          }
        } else if (
          lagPx > surfaceCloseLag ||
          (phase === 'closing' && lagPx > surfaceDwellMaxLag)
        ) {
          phase = 'closing';
          progress = Math.max(0, progress - dt / REVEAL_COLLAPSE_MS);
        } else {
          progress = Math.min(1, progress + dt / REVEAL_OPEN_MS);
          phase = progress >= 1 ? 'open' : 'opening';
        }
      }
    } else if (activeEntry && progress > 0 && !activeEntry.surface.instantClip) {
      // Ordinary retreat off the inspectable region: collapse smoothly within 90 ms.
      phase = 'closing';
      progress = Math.max(0, progress - dt / REVEAL_COLLAPSE_MS);
    } else {
      if (activeEntry) {
        clear('disqualified');
      } else {
        lastTime = -1;
      }
      return writeIdleOutput(false);
    }

    if (activeEntry && phase === 'closing' && progress <= 0) {
      clear('disqualified');
      return output;
    }

    if (!activeEntry || progress <= 0) {
      const surfaceDwellMaxLag = activeEntry?.surface.dwellMaxLagPx ?? REVEAL_DWELL_MAX_LAG_PX;
      const keepTickingDwell =
        activeEntry !== null &&
        (phase === 'opening' || (phase === 'dwell' && lagPx <= surfaceDwellMaxLag));
      return writeIdleOutput(keepTickingDwell);
    }

    const weight = smoothstep01(progress);
    const targetScale = resolveRevealTargetScale(activeEntry.surface);
    const scale = 1 + (targetScale - 1) * weight;

    if (input.fluidPath !== lastPublishedPath) {
      lastPublishedPath = input.fluidPath;
      pathVersion++;
    }

    snapshot.token = activeEntry.token;
    snapshot.kind = activeEntry.surface.kind;
    snapshot.shape = input.shape ?? 'fluid';
    snapshot.time = input.time;
    snapshot.phase = phase;
    snapshot.rawX = input.rawX;
    snapshot.rawY = input.rawY;
    snapshot.poseX = input.poseX;
    snapshot.poseY = input.poseY;
    snapshot.boxWidth = input.boxWidth ?? input.baseRadius * 2;
    snapshot.boxHeight = input.boxHeight ?? input.baseRadius * 2;
    snapshot.boxRadius = input.boxRadius ?? input.baseRadius;
    snapshot.baseRadius = input.baseRadius;
    snapshot.origin = REVEAL_CONTOUR_ORIGIN;
    snapshot.boxSize = REVEAL_CONTOUR_BOX_SIZE;
    snapshot.fluidPath = input.fluidPath;
    snapshot.pathVersion = pathVersion;
    snapshot.scale = scale;
    snapshot.weight = weight;
    snapshot.lagPx = lagPx;
    snapshot.aperturePx = 2 * input.baseRadius * scale;

    notifiedActive = true;
    try {
      activeEntry.surface.onContour(snapshot);
    } catch {
      clear('surface-unavailable');
      return output;
    }

    output.active = true;
    output.kind = activeEntry.surface.kind;
    output.phase = phase;
    output.scale = scale;
    output.weight = weight;
    output.preserveCursorAppearance = Boolean(activeEntry.surface.preserveCursorAppearance);
    output.needsFrame = phase === 'opening' || phase === 'closing';
    return output;
  }

  function needsFrame(): boolean {
    if (!activeEntry) return false;
    if (phase === 'opening' || phase === 'closing') return true;
    const maxLag = activeEntry.surface.dwellMaxLagPx ?? REVEAL_DWELL_MAX_LAG_PX;
    return phase === 'dwell' && lastLagPx <= maxLag;
  }

  function getActiveEntry(): RegisteredRevealSurface | null {
    return activeEntry;
  }

  function getSnapshot(token?: number): Readonly<RevealContourSnapshot> | null {
    if (!activeEntry || !notifiedActive || snapshot.weight <= 0) return null;
    if (token !== undefined && activeEntry.token !== token) return null;
    return snapshot;
  }

  function isActive(): boolean {
    return activeEntry !== null && (notifiedActive || phase === 'dwell');
  }

  return {
    step,
    clear,
    clearIfToken,
    needsFrame,
    getActiveEntry,
    getSnapshot,
    isActive,
  };
}
