import {
  getCursorMagnet,
  onCursorMagnetChange,
  type CursorMagnetBias,
  type CursorMagnetHome,
} from './cursor-magnet';
import {
  coversControlBox,
  getControlRect,
  isSameControl,
  resolveWrapRadius,
  type FocusBridge,
  type FocusChangeReason,
  type FocusOrigin,
  type FocusSanctuary,
} from './cursor-focus';
import {
  collectOverlapRevealBounds,
  createRevealController,
  formatContourStrokeWidth,
  formatContourSvgTransform,
  getMagnetRevealEntry,
  hasRegisteredRevealSurfaces,
  onRevealClearRequest,
  onRevealRegistryChange,
  pickOverlappingRevealSurface,
  resolveRevealSurface,
  setRevealRuntime,
  type OverlapSurfaceBounds,
  type RegisteredRevealSurface,
  type RevealClearReason,
  type RevealStepInput,
  type RevealSurfaceKind,
} from './cursor-reveal';
import {
  FLUID_BASE_RADIUS,
  createCursorMotion,
  createReturnSwim,
  distanceToRect,
  elasticTail,
  projectToRectEdge,
  projectToViewportEdge,
  type CursorTarget,
} from './elastic-motion';

const NATIVE_ONLY = '[data-cursor="off"], :disabled, [aria-disabled="true"], [inert], textarea, select, [contenteditable]:not([contenteditable="false"])';
const FREE_ONLY = 'canvas, [data-cap-id], [data-cursor="free"]';
const CONTROL_SELECTOR = 'a[href], button, input, [data-cursor]';
const BUTTON_INPUT_TYPES = new Set(['button', 'submit', 'reset', 'checkbox', 'radio']);
const RELEASE_MS = 700;
const RELEASE_PERIOD = 0.35;
const ROAM_BLEND_MS = 520;
const FOCUS_ABSORB_TAPER_PX = 38;
const FOCUS_BUD_RADIUS = 10;
const NAV_LIP_CLEARANCE = 46;
const NAV_OVERLAP_MARGIN = 32;
const HANDOFF_KEY = 'portfolio-cursor-handoff';
const HANDOFF_MAX_AGE_MS = 15000;

// Cached across synchronous React StrictMode dev remounts until the first real painted rAF frame.
let pendingHandoff: { x: number; y: number } | null | undefined;

type Presence = 'hidden-nav' | 'focused' | 'roaming' | 'returning' | 'active';
type ReturnKind = 'focus' | 'portrait' | 'nav';

export interface PointerLayers {
  blob: HTMLElement;
  invertPath: SVGPathElement;
  strokeSvg: SVGSVGElement;
  strokePath: SVGPathElement;
  dot: HTMLElement;
  outerFluidClass: string;
}

function getTarget(hit: Element | null) {
  if (!hit || hit.closest(NATIVE_ONLY)) return 'off';
  if (hit.closest(FREE_ONLY)) return null;
  const control = hit.closest<HTMLElement>(CONTROL_SELECTOR);
  if (control instanceof HTMLInputElement && !BUTTON_INPUT_TYPES.has(control.type)) {
    return 'off';
  }
  if (!control) return null;
  const mode = control.dataset.cursor;
  const explicitWrap = mode === 'wrap' || mode === 'magnetic';
  const rect = getControlRect(control);
  if (!rect) return null;
  if (!explicitWrap && (rect.width > 240 || rect.height > 64 || control.getClientRects().length > 1)) {
    return null;
  }
  const visual = mode === 'magnetic'
    ? control.querySelector<HTMLElement | SVGElement>(':scope > [data-cursor-visual], :scope > svg')
    : null;
  const inLab = !!control.closest('[data-cursor-lab]');
  const pad = inLab ? 2 : 8;
  const radius = resolveWrapRadius(control, rect.height, pad, inLab ? 10 : 12);
  const bounds: CursorTarget = {
    cx: rect.cx, cy: rect.cy,
    width: rect.width, height: rect.height, radius, pad, magnetic: !!visual,
  };
  return { control, bounds, visual };
}

function computeNavLipWaypoint(startX: number, targetX: number, navBottom: number) {
  const dx = targetX - startX;
  const lipX = Math.abs(dx) < 90
    ? startX + (startX > window.innerWidth / 2 ? -56 : 56)
    : startX + dx * 0.42;
  return {
    x: Math.min(Math.max(lipX, 44), Math.max(44, window.innerWidth - 44)),
    y: navBottom + NAV_LIP_CLEARANCE,
  };
}

function computeNavPocketX(fromX: number) {
  const vw = window.innerWidth;
  const targetX = fromX + (vw / 2 - fromX) * 0.2;
  return Math.min(Math.max(targetX, 48), Math.max(48, vw - 48));
}

function clearHandoff() {
  pendingHandoff = null;
  try {
    sessionStorage.removeItem(HANDOFF_KEY);
  } catch {
    // Ignore storage access restrictions.
  }
}

function savePointerHandoff(px: number, py: number) {
  try {
    sessionStorage.setItem(HANDOFF_KEY, JSON.stringify({ x: px, y: py, t: Date.now() }));
  } catch {
    // Ignore storage access restrictions (e.g., private browsing or sandboxed contexts).
  }
}

function consumePointerHandoff(): { x: number; y: number } | null {
  try {
    const raw = sessionStorage.getItem(HANDOFF_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(HANDOFF_KEY);
    const parsed = JSON.parse(raw) as { x?: unknown; y?: unknown; t?: unknown };
    if (
      typeof parsed.x !== 'number' ||
      typeof parsed.y !== 'number' ||
      typeof parsed.t !== 'number' ||
      !Number.isFinite(parsed.x) ||
      !Number.isFinite(parsed.y) ||
      Date.now() - parsed.t > HANDOFF_MAX_AGE_MS
    ) {
      return null;
    }
    if (parsed.x < 0 || parsed.y < 0 || parsed.x >= window.innerWidth || parsed.y >= window.innerHeight) {
      return null;
    }
    return { x: parsed.x, y: parsed.y };
  } catch {
    return null;
  }
}

function readPendingHandoff(): { x: number; y: number } | null {
  if (pendingHandoff === undefined) {
    pendingHandoff = consumePointerHandoff();
  }
  return pendingHandoff;
}

export function trackPointer(
  layers: PointerLayers,
  focusBridge: FocusBridge,
  onWrappedChange?: (control: Element | null) => void,
  onCoveredChange?: (control: Element | null) => void,
) {
  const { blob, invertPath, strokeSvg, strokePath, dot, outerFluidClass } = layers;
  const controller = new AbortController();
  const options = { signal: controller.signal, passive: true, capture: true };
  const observer = new ResizeObserver(invalidate);
  const revealObserver = new ResizeObserver(invalidate);
  const reveal = createRevealController();
  const returning = new Map<HTMLElement | SVGElement, { x: number; y: number; start: number }>();
  const overlapBounds: OverlapSurfaceBounds[] = [];
  const returnSwim = createReturnSwim();
  const savedOrigin: FocusOrigin = { cx: 0, cy: 0, width: 0, height: 0, radius: 12, onNav: false };
  const revealInput: RevealStepInput = {
    time: 0,
    rawX: 0,
    rawY: 0,
    poseX: 0,
    poseY: 0,
    baseRadius: FLUID_BASE_RADIUS,
    fluidPath: '',
    shape: 'fluid',
    boxWidth: 0,
    boxHeight: 0,
    boxRadius: 0,
    intentAllowed: false,
    candidate: null,
    hit: null,
    magnetMode: null,
  };

  let target: ReturnType<typeof getTarget> = null;
  let hitElement: Element | null = null;
  let observedRevealEl: Element | null = null;
  let wrappedControl: Element | null = null;
  let coveredControl: Element | null = null;
  let motion: ReturnType<typeof createCursorMotion> | undefined;
  let frame = 0;
  let lastAdvancedTime = -1;
  let advancedExternally = false;
  let presence: Presence = 'hidden-nav';
  let returnKind: ReturnKind = 'nav';
  let pointerInside = false;
  let pointerInsideBeforeHide = false;
  let windowBlurred = false;
  let dragging = false;
  let dirty = true;
  let revealMoveArmed = false;
  let disarmedAtX = NaN;
  let disarmedAtY = NaN;
  let x = 0;
  let y = 0;
  let lastPointerX = NaN;
  let lastPointerY = NaN;
  let vx = 0;
  let vy = 0;
  let navRetreatX = 0;
  let roamOffsetX = 0;
  let roamOffsetY = 0;
  let roamStartTime = 0;
  let roamNeedsSeed = false;
  let hasFocusOrigin = false;
  let dotX = NaN;
  let dotY = NaN;
  let lastDotScale = '';
  let lastDotSize = '';
  let lastFluidMode: boolean | null = null;
  let lastFluidPath = '';
  let lastStrokeVisible = false;
  let lastStrokeOpacity = '';
  let lastContourTransform = '';
  let lastStrokeWidth = '';
  let lastFillOpacity = '';
  let lastDotOpacity = '';
  let lastRevealKind: RevealSurfaceKind | null = null;
  let currentRevealScale = 1;
  let currentRevealWeight = 0;
  let currentRevealKind: RevealSurfaceKind | null = null;
  let currentRevealPreserveCursor = false;
  let bodyUnderNav = true;
  let lastBodyUnderNav: boolean | null = null;
  let lastDotUnderNav: boolean | null = null;
  let headerBottom = 0;
  let headerDirty = true;

  function syncObservedReveal(el: Element | null) {
    if (observedRevealEl === el) return;
    revealObserver.disconnect();
    observedRevealEl = el;
    if (el) revealObserver.observe(el);
  }

  function disarmReveal(px?: number, py?: number) {
    revealMoveArmed = false;
    if (px !== undefined && py !== undefined && Number.isFinite(px) && Number.isFinite(py)) {
      disarmedAtX = px;
      disarmedAtY = py;
    } else {
      disarmedAtX = NaN;
      disarmedAtY = NaN;
    }
  }

  function resetRevealRimPaint() {
    if (lastContourTransform) {
      lastContourTransform = '';
      strokePath.removeAttribute('transform');
      invertPath.removeAttribute('transform');
    }
    if (lastStrokeWidth) {
      lastStrokeWidth = '';
      strokePath.style.strokeWidth = '';
    }
    if (lastFillOpacity) {
      lastFillOpacity = '';
      invertPath.style.opacity = '';
    }
    if (lastDotOpacity) {
      lastDotOpacity = '';
      dot.style.opacity = '';
    }
  }

  function resetRevealRim() {
    currentRevealScale = 1;
    currentRevealWeight = 0;
    currentRevealKind = null;
    currentRevealPreserveCursor = false;
    resetRevealRimPaint();
    if (lastRevealKind !== null) {
      lastRevealKind = null;
      delete blob.dataset.revealKind;
      delete strokeSvg.dataset.revealKind;
    }
  }

  function clearReveal(reason: RevealClearReason, disarm = false) {
    if (disarm) disarmReveal(x, y);
    reveal.clear(reason);
    syncObservedReveal(null);
    resetRevealRim();
  }

  function isElementInViewport(el: Element): boolean {
    if (!el.isConnected) return false;
    const rect = el.getBoundingClientRect();
    return (
      rect.width > 0 &&
      rect.height > 0 &&
      rect.bottom > 0 &&
      rect.top < window.innerHeight &&
      rect.right > 0 &&
      rect.left < window.innerWidth
    );
  }

  function getHeaderBottom() {
    if (headerDirty) {
      headerDirty = false;
      const header = document.getElementById('site-header');
      headerBottom = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
    }
    return headerBottom;
  }

  function syncNavDepth(nextBodyUnder: boolean, nextDotUnder: boolean) {
    bodyUnderNav = nextBodyUnder;
    if (lastBodyUnderNav !== nextBodyUnder) {
      lastBodyUnderNav = nextBodyUnder;
      if (nextBodyUnder) {
        blob.dataset.underNav = 'true';
        strokeSvg.dataset.underNav = 'true';
      } else {
        delete blob.dataset.underNav;
        delete strokeSvg.dataset.underNav;
      }
    }
    if (lastDotUnderNav !== nextDotUnder) {
      lastDotUnderNav = nextDotUnder;
      if (nextDotUnder) dot.dataset.underNav = 'true';
      else delete dot.dataset.underNav;
    }
  }

  function resolveBodyUnderNav(
    navBottom: number,
    wantUnder: boolean,
    holdWhileWaypoint: boolean,
    waypointUnder: boolean,
    emergingDownward = false,
  ) {
    if (navBottom <= 0) return false;
    if (holdWhileWaypoint) return waypointUnder;
    if (wantUnder) {
      return bodyUnderNav || !motion || motion.pose.y >= navBottom + motion.pose.radius + 4;
    }
    // Only stay UNDER while gliding downward out from behind the navbar toward a page target;
    // once clear below the glass (or climbing up after a lip detour), elevate cleanly to OVER.
    return (
      emergingDownward &&
      bodyUnderNav &&
      !!motion &&
      motion.pose.y < navBottom + motion.pose.radius + 4
    );
  }

  function saveFocusOrigin(focus: FocusSanctuary) {
    savedOrigin.cx = focus.cx;
    savedOrigin.cy = focus.cy;
    savedOrigin.width = focus.width;
    savedOrigin.height = focus.height;
    savedOrigin.radius = focus.radius;
    savedOrigin.onNav = focus.onNav;
    hasFocusOrigin = true;
  }

  function isInsideViewport(px: number, py: number) {
    return px >= 0 && py >= 0 && px < window.innerWidth && py < window.innerHeight;
  }

  function clampToViewport() {
    x = Math.min(Math.max(x, 0), Math.max(0, window.innerWidth - 1));
    y = Math.min(Math.max(y, 0), Math.max(0, window.innerHeight - 1));
  }

  function wake() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(render);
  }

  function invalidate() {
    dirty = true;
    headerDirty = true;
    getCursorMagnet()?.invalidate();
    if (presence === 'active' || presence === 'returning' || presence === 'roaming') wake();
  }

  function releaseVisual(visual: HTMLElement | SVGElement | null | undefined, time: number) {
    if (!visual) return;
    if (motion && (motion.pose.pullX || motion.pose.pullY)) {
      returning.set(visual, { x: motion.pose.pullX, y: motion.pose.pullY, start: time });
    } else {
      visual.style.translate = '';
    }
  }

  function syncCoveredControl(next: Element | null) {
    if (next === coveredControl) return;
    coveredControl = next;
    onCoveredChange?.(next);
  }

  function syncWrappedControl(nextTarget: ReturnType<typeof getTarget>) {
    const next = nextTarget && nextTarget !== 'off' ? nextTarget.control : null;
    if (next === wrappedControl) return;
    wrappedControl = next;
    syncCoveredControl(null);
    onWrappedChange?.(next);
  }

  function clearTarget(time: number, releaseMagnet = true) {
    observer.disconnect();
    if (releaseMagnet) getCursorMagnet()?.release(time);
    const previous = target === 'off' ? null : target;
    target = null;
    hitElement = null;
    syncWrappedControl(null);
    releaseVisual(previous?.visual, time);
    if (motion) {
      motion.pose.pullX = 0;
      motion.pose.pullY = 0;
    }
  }

  function enterHiddenNav(reason: RevealClearReason = 'sleep') {
    clearReveal(reason, true);
    presence = 'hidden-nav';
    roamNeedsSeed = false;
    hasFocusOrigin = false;
    dirty = false;
    hide(reason);
  }

  function enterFocused(focus: FocusSanctuary, withPulse: boolean) {
    clearReveal('sleep', true);
    saveFocusOrigin(focus);
    presence = 'focused';
    roamNeedsSeed = false;
    dirty = false;
    hide('sleep');
    if (withPulse) focusBridge.pulse(0.055);
  }

  function enterRoaming(home: CursorMagnetHome, now: number, seedImmediate: boolean) {
    const magnetSurface = getCursorMagnet()?.getRevealSurface?.() ?? null;
    const keepRoamingReveal =
      Boolean(magnetSurface?.allowWhileRoaming) &&
      reveal.getActiveEntry()?.surface === magnetSurface;
    if (keepRoamingReveal) disarmReveal(x, y);
    else clearReveal('sleep', true);
    if (seedImmediate) {
      // Defer exact fluid seeding to the first rAF tick so it uses the live rAF clock and settled layout bounds.
      roamNeedsSeed = true;
    } else {
      roamNeedsSeed = false;
      roamOffsetX = vx - home.cx;
      roamOffsetY = vy - home.cy;
      roamStartTime = now;
    }
    presence = 'roaming';
    hasFocusOrigin = false;
    dirty = false;
    wake();
  }

  function ensureMotion(sx: number, sy: number, now: number, startRadius?: number) {
    motion ??= createCursorMotion(sx, sy, now);
    if (startRadius !== undefined) motion.seedFluid(sx, sy, startRadius);
  }

  function budFromOriginToPointer(origin: FocusOrigin, now: number, withRecoil: boolean) {
    const navBottom = getHeaderBottom();
    if (withRecoil) focusBridge.pulse(-0.045);
    const rim = projectToRectEdge(origin.cx, origin.cy, origin.width / 2, origin.height / 2, x, y);
    const rimBehindNav = navBottom > 0 && !origin.onNav && rim.y < navBottom + NAV_OVERLAP_MARGIN;
    syncNavDepth(rimBehindNav, false);
    motion = createCursorMotion(rim.x, rim.y, now);
    const waypoint =
      rimBehindNav && y < navBottom + NAV_OVERLAP_MARGIN
        ? computeNavLipWaypoint(rim.x, x, navBottom)
        : undefined;
    motion.beginTravel(x, y, waypoint, FOCUS_BUD_RADIUS, true);
    presence = 'active';
    dirty = true;
    wake();
  }

  function startReturnToSanctuary(
    now: number,
    overrideX?: number,
    overrideY?: number,
    overrideUnderNav?: boolean,
    startRadius?: number,
  ) {
    clearReveal(windowBlurred ? 'blur' : 'sleep', true);
    const focus = focusBridge.getSanctuary();
    const home = getCursorMagnet()?.getHome() ?? null;
    const navBottom = getHeaderBottom();
    const startX = overrideX ?? (motion ? motion.pose.x : x);
    const startY = overrideY ?? (motion ? motion.pose.y : y);
    const startUnder = overrideUnderNav ?? bodyUnderNav;

    // Tier 1: Visible Focus Gooey
    if (focus && focus.inView) {
      const wantUnder = navBottom > 0 && !focus.onNav;
      const gap = distanceToRect(startX, startY, focus.cx, focus.cy, focus.width / 2, focus.height / 2);
      if (gap <= 14 && (startUnder === wantUnder || navBottom <= 0 || startY >= navBottom + NAV_OVERLAP_MARGIN)) {
        enterFocused(focus, true);
        return;
      }
      const initialUnder =
        navBottom <= 0
          ? false
          : startY >= navBottom + NAV_OVERLAP_MARGIN
            ? wantUnder
            : startUnder;
      ensureMotion(startX, startY, now, startRadius);
      syncNavDepth(initialUnder, initialUnder);
      presence = 'returning';
      returnKind = 'focus';
      vx = startX;
      vy = startY;
      const needsLipDetour =
        navBottom > 0 &&
        initialUnder !== wantUnder &&
        (startY < navBottom + NAV_OVERLAP_MARGIN || focus.cy < navBottom + NAV_OVERLAP_MARGIN);
      const waypoint = needsLipDetour ? computeNavLipWaypoint(startX, focus.cx, navBottom) : undefined;
      returnSwim.start(startX, startY, focus.cx, focus.cy, now, waypoint);
      wake();
      return;
    }

    // Tier 2: Home Profile Gooey
    if (home) {
      const canResumeInside =
        home.inView &&
        (startUnder || startY >= navBottom + NAV_OVERLAP_MARGIN) &&
        Math.hypot(startX - home.cx, startY - home.cy) <= home.radius + home.deepMergeGap;
      if (canResumeInside) {
        vx = startX;
        vy = startY;
        enterRoaming(home, now, false);
        return;
      }
      const needsLipDetour =
        navBottom > 0 &&
        !startUnder &&
        startY < navBottom + NAV_OVERLAP_MARGIN &&
        (!home.inView || home.cy < navBottom + 56);
      // Already clear below the navbar? Flip invisibly to z-index: 40 immediately so the upward swim passes beneath the glass.
      const initialUnder = navBottom > 0 && (startUnder || (!needsLipDetour && startY >= navBottom + NAV_OVERLAP_MARGIN));
      ensureMotion(startX, startY, now, startRadius);
      syncNavDepth(initialUnder, initialUnder);
      presence = 'returning';
      returnKind = 'portrait';
      vx = startX;
      vy = startY;
      const waypoint = needsLipDetour ? computeNavLipWaypoint(startX, home.cx, navBottom) : undefined;
      returnSwim.start(startX, startY, home.cx, home.cy, now, waypoint);
      wake();
      return;
    }

    // Tier 3: Top Behind Navbar (Case Studies, Resume, 404 — no Focus Gooey, no Profile Gooey)
    if (startY <= -44 && startUnder) {
      enterHiddenNav();
      return;
    }
    const needsLipDetour = navBottom > 0 && !startUnder && startY < navBottom + NAV_OVERLAP_MARGIN;
    const initialUnder = navBottom > 0 && (startUnder || !needsLipDetour);
    ensureMotion(startX, startY, now, startRadius);
    syncNavDepth(initialUnder, initialUnder);
    presence = 'returning';
    returnKind = 'nav';
    vx = startX;
    vy = startY;
    navRetreatX = computeNavPocketX(startX);
    const waypoint = needsLipDetour ? computeNavLipWaypoint(startX, navRetreatX, navBottom) : undefined;
    returnSwim.start(startX, startY, navRetreatX, -56, now, waypoint);
    wake();
  }

  function syncSanctuary() {
    if (document.hidden) return;
    const focus = focusBridge.getSanctuary();
    const home = getCursorMagnet()?.getHome() ?? null;
    if (presence === 'hidden-nav') {
      if (focus && focus.inView) enterFocused(focus, false);
      else if (home) enterRoaming(home, performance.now(), true);
    } else if (presence === 'roaming' || presence === 'returning') {
      wake();
    }
  }

  function onFocusChange(reason: FocusChangeReason = 'sync') {
    if (document.hidden) return;
    if (reason === 'blur') onWindowBlur();
    const now = performance.now();
    const focus = focusBridge.getSanctuary();
    if (focus && focus.inView) {
      if (presence === 'focused') {
        saveFocusOrigin(focus);
        return;
      }
      if (presence === 'hidden-nav') {
        enterFocused(focus, false);
        return;
      }
      if (presence === 'roaming') {
        const home = getCursorMagnet()?.getHome() ?? null;
        getCursorMagnet()?.release(now);
        if (!home?.inView || !motion || blob.hidden) {
          enterFocused(focus, false);
          return;
        }
        startReturnToSanctuary(now);
        return;
      }
      if (presence === 'active') {
        // Only a genuine keyboard focus move may absorb an active mouse cursor.
        // Window-focus restores and scroll-back re-appearances must never hijack the user's pointer.
        if (reason !== 'keyboard') return;
        lastPointerX = x;
        lastPointerY = y;
        clearTarget(now, true);
        startReturnToSanctuary(now);
        return;
      }
      if (presence === 'returning' && returnKind !== 'focus') {
        getCursorMagnet()?.release(now);
        startReturnToSanctuary(now);
      }
      return;
    }

    // Focus Gooey vanished or scrolled out of view.
    if (presence === 'focused') {
      const hadOrigin = hasFocusOrigin;
      hasFocusOrigin = false;
      if (pointerInside && hadOrigin) {
        budFromOriginToPointer(savedOrigin, now, false);
      } else if (pointerInside) {
        presence = 'active';
        dirty = true;
        wake();
      } else if (hadOrigin) {
        const navBottom = getHeaderBottom();
        startReturnToSanctuary(now, savedOrigin.cx, savedOrigin.cy, navBottom > 0 && !savedOrigin.onNav, FOCUS_BUD_RADIUS);
      } else {
        syncSanctuary();
      }
      return;
    }
    if (presence === 'returning' && returnKind === 'focus') {
      if (pointerInside) {
        presence = 'active';
        dirty = true;
        motion?.beginTravel(x, y);
        wake();
      } else {
        startReturnToSanctuary(now);
      }
    }
  }

  function measure(time: number) {
    dirty = false;
    const hit = document.elementFromPoint(x, y);
    hitElement = hit;
    const next = getTarget(hit);
    const previous = target === 'off' ? null : target;
    const active = next === 'off' ? null : next;
    if (previous?.control !== active?.control) {
      observer.disconnect();
      if (active) observer.observe(active.control);
    }
    if (previous?.visual !== active?.visual) {
      // Re-entering an icon during spring-back resumes its current offset.
      motion ??= createCursorMotion(x, y, time);
      const { pose } = motion;
      releaseVisual(previous?.visual, time);
      const release = active?.visual && returning.get(active.visual);
      const tail = release ? elasticTail((time - release.start) / RELEASE_MS, RELEASE_PERIOD) : 0;
      pose.pullX = release ? release.x * tail : 0;
      pose.pullY = release ? release.y * tail : 0;
      if (active?.visual) returning.delete(active.visual);
    }
    target = next;
    syncWrappedControl(next);
  }

  function stepAndPaint(
    tx: number,
    ty: number,
    time: number,
    activeTarget: Exclude<ReturnType<typeof getTarget>, 'off'> | null,
    mag: CursorMagnetBias | null,
    dotOnBody = false,
    radiusOverride?: number,
    onAfterAdvance?: (pose: ReturnType<typeof createCursorMotion>['pose']) => void,
  ) {
    motion ??= createCursorMotion(tx, ty, time);
    const { pose } = motion;
    const { x: prevX, y: prevY, width: prevW, height: prevH, radius: prevR, pullX: prevPullX, pullY: prevPullY } = pose;
    const moving = motion.advance(tx, ty, time, activeTarget?.bounds ?? null, mag, radiusOverride);
    onAfterAdvance?.(pose);
    const showStroke = pose.fluidActive;
    const modeSwitched = lastFluidMode !== pose.fluidActive;

    if (modeSwitched) {
      lastFluidMode = pose.fluidActive;
      blob.classList.toggle(outerFluidClass, pose.fluidActive);
      if (pose.fluidActive) {
        blob.style.width = '';
        blob.style.height = '';
        blob.style.borderRadius = '';
      } else {
        invertPath.removeAttribute('d');
        lastFluidPath = '';
      }
    }

    if (pose.fluidActive) {
      if (pose.fluidPath !== lastFluidPath) {
        lastFluidPath = pose.fluidPath;
        invertPath.setAttribute('d', pose.fluidPath);
        strokePath.setAttribute('d', pose.fluidPath);
      }
    } else {
      if (modeSwitched || prevW !== pose.width) blob.style.width = `${pose.width}px`;
      if (modeSwitched || prevH !== pose.height) blob.style.height = `${pose.height}px`;
      if (modeSwitched || prevR !== pose.radius) blob.style.borderRadius = `${pose.radius}px`;
    }

    if (blob.hidden || modeSwitched || prevX !== pose.x || prevY !== pose.y) {
      const transform = `translate3d(${pose.x}px, ${pose.y}px, 0) translate(-50%, -50%)`;
      blob.style.transform = transform;
      if (pose.fluidActive) strokeSvg.style.transform = transform;
    }

    if (pose.fluidActive) {
      const strokeOp = pose.strokeOpacity < 0.999 ? pose.strokeOpacity.toFixed(3) : '';
      if (strokeOp !== lastStrokeOpacity) {
        lastStrokeOpacity = strokeOp;
        strokePath.style.opacity = strokeOp;
      }
    } else if (lastStrokeOpacity) {
      lastStrokeOpacity = '';
      strokePath.style.opacity = '';
    }

    if (activeTarget?.visual && (prevPullX !== pose.pullX || prevPullY !== pose.pullY)) {
      activeTarget.visual.style.translate = pose.pullX || pose.pullY ? `${pose.pullX}px ${pose.pullY}px` : '';
    }
    const showDot = pose.dotOpacity > 0 && pose.dotScale > 0.04;
    if (showDot) {
      const dotCoordX = dotOnBody ? pose.x : tx;
      const dotCoordY = dotOnBody ? pose.y : ty;
      const grow = pose.dotScale > 1.004;
      const dotSize = grow ? `${(12 * pose.dotScale).toFixed(2)}px` : '';
      const dotScale = !grow && pose.dotScale < 0.999 ? pose.dotScale.toFixed(3) : '';
      if (dotSize !== lastDotSize) {
        lastDotSize = dotSize;
        dot.style.width = dotSize;
        dot.style.height = dotSize;
      }
      if (dot.hidden || dotX !== dotCoordX || dotY !== dotCoordY || dotScale !== lastDotScale) {
        dotX = dotCoordX;
        dotY = dotCoordY;
        lastDotScale = dotScale;
        dot.style.transform = dotScale
          ? `translate3d(${dotCoordX}px, ${dotCoordY}px, 0) translate(-50%, -50%) scale(${dotScale})`
          : `translate3d(${dotCoordX}px, ${dotCoordY}px, 0) translate(-50%, -50%)`;
      }
    } else if (lastDotSize) {
      lastDotSize = '';
      dot.style.width = '';
      dot.style.height = '';
    }

    if (currentRevealWeight > 0) {
      if (pose.fluidActive && !currentRevealPreserveCursor) {
        const contourTransform = formatContourSvgTransform(currentRevealScale);
        if (contourTransform !== lastContourTransform) {
          lastContourTransform = contourTransform;
          if (contourTransform) {
            strokePath.setAttribute('transform', contourTransform);
            invertPath.setAttribute('transform', contourTransform);
          } else {
            strokePath.removeAttribute('transform');
            invertPath.removeAttribute('transform');
          }
        }
        const strokeWidth = formatContourStrokeWidth(currentRevealScale);
        if (strokeWidth !== lastStrokeWidth) {
          lastStrokeWidth = strokeWidth;
          strokePath.style.strokeWidth = strokeWidth;
        }
        const fillOpacity = currentRevealWeight > 0.0005 ? Math.max(0, 1 - currentRevealWeight).toFixed(3) : '';
        if (fillOpacity !== lastFillOpacity) {
          lastFillOpacity = fillOpacity;
          invertPath.style.opacity = fillOpacity;
        }
        const dotRevealOpacity = showDot ? fillOpacity : '';
        if (dotRevealOpacity !== lastDotOpacity) {
          lastDotOpacity = dotRevealOpacity;
          dot.style.opacity = dotRevealOpacity;
        }
      } else {
        resetRevealRimPaint();
      }
      if (currentRevealKind !== lastRevealKind) {
        lastRevealKind = currentRevealKind;
        if (currentRevealKind) {
          blob.dataset.revealKind = currentRevealKind;
          strokeSvg.dataset.revealKind = currentRevealKind;
        } else {
          delete blob.dataset.revealKind;
          delete strokeSvg.dataset.revealKind;
        }
      }
    } else {
      resetRevealRim();
    }

    if (blob.hidden) blob.hidden = false;
    if (showStroke !== lastStrokeVisible) {
      lastStrokeVisible = showStroke;
      if (showStroke) strokeSvg.dataset.active = 'true';
      else delete strokeSvg.dataset.active;
    }
    if (dot.hidden !== !showDot) dot.hidden = !showDot;
    return moving;
  }

  function stepRoaming(time: number) {
    const magnet = getCursorMagnet();
    const home = magnet?.getHome() ?? null;
    if (!home) {
      magnet?.release(time);
      enterHiddenNav();
      return;
    }
    if (!home.inView) {
      // Portrait is scrolled off-screen: stay conceptually home in 'roaming' while pausing rAF at 0% CPU.
      magnet?.release(time);
      roamNeedsSeed = true;
      if (!blob.hidden || !dot.hidden || motion) hide();
      return;
    }
    const raw = home.sampleRoam(time);
    if (roamNeedsSeed) {
      roamNeedsSeed = false;
      vx = x = raw.x;
      vy = y = raw.y;
      roamOffsetX = raw.x - home.cx;
      roamOffsetY = raw.y - home.cy;
      roamStartTime = time - ROAM_BLEND_MS;
      motion ??= createCursorMotion(vx, vy, time);
      motion.seedPortraitOrb(vx, vy);
    } else {
      const blendT = Math.min(1, Math.max(0, (time - roamStartTime) / ROAM_BLEND_MS));
      const blend = blendT * blendT * (3 - 2 * blendT);
      const startX = home.cx + roamOffsetX;
      const startY = home.cy + roamOffsetY;
      vx = startX + (raw.x - startX) * blend;
      vy = startY + (raw.y - startY) * blend;
    }
    const hasNav = getHeaderBottom() > 0;
    syncNavDepth(hasNav, hasNav);
    const mag = magnet?.evaluate(vx, vy, time, true) ?? null;
    const magnetRevealSurface = magnet?.getRevealSurface?.() ?? null;
    const roamCandidate = magnetRevealSurface?.allowWhileRoaming
      ? getMagnetRevealEntry(magnetRevealSurface)
      : null;
    stepAndPaint(vx, vy, time, null, mag, false, undefined, pose => {
      if (!roamCandidate && !reveal.isActive()) {
        currentRevealScale = 1;
        currentRevealWeight = 0;
        currentRevealKind = null;
        currentRevealPreserveCursor = false;
        return;
      }
      revealInput.time = time;
      revealInput.rawX = vx;
      revealInput.rawY = vy;
      revealInput.poseX = pose.x;
      revealInput.poseY = pose.y;
      revealInput.baseRadius = pose.radius;
      revealInput.fluidPath = pose.fluidPath;
      revealInput.shape = 'fluid';
      revealInput.boxWidth = pose.width;
      revealInput.boxHeight = pose.height;
      revealInput.boxRadius = pose.radius;
      revealInput.intentAllowed = Boolean(roamCandidate) && pose.fluidActive && home.inView;
      revealInput.candidate = roamCandidate;
      revealInput.hit = roamCandidate ? roamCandidate.surface.element : null;
      revealInput.magnetMode = mag?.mode ?? null;
      const out = reveal.step(revealInput);
      currentRevealScale = out.scale;
      currentRevealWeight = out.weight;
      currentRevealKind = out.kind;
      currentRevealPreserveCursor = out.preserveCursorAppearance;
      syncObservedReveal(reveal.getActiveEntry()?.surface.element ?? null);
    });
    wake();
  }

  function stepReturnFocus(time: number, navBottom: number) {
    const focus = focusBridge.getSanctuary();
    if (!focus || !focus.inView) {
      if (pointerInside) {
        presence = 'active';
        dirty = true;
        motion?.beginTravel(x, y);
        wake();
      } else {
        startReturnToSanctuary(time);
      }
      return;
    }
    const step = returnSwim.step(focus.cx, focus.cy, focus.cx, focus.cy, 0, 0, true, time, motion?.pose.y);
    vx = step.vx;
    vy = step.vy;
    const nextUnder = resolveBodyUnderNav(navBottom, !focus.onNav, step.hasWaypoint, bodyUnderNav);
    syncNavDepth(nextUnder, nextUnder);
    const curX = motion ? motion.pose.x : step.x;
    const curY = motion ? motion.pose.y : step.y;
    const rimGap = distanceToRect(curX, curY, focus.cx, focus.cy, focus.width / 2, focus.height / 2);
    const radiusOverride =
      !step.hasWaypoint && rimGap < FOCUS_ABSORB_TAPER_PX
        ? 7 + (FLUID_BASE_RADIUS - 7) * (rimGap / FOCUS_ABSORB_TAPER_PX)
        : undefined;
    stepAndPaint(step.x, step.y, time, null, null, true, radiusOverride);
    const afterGap = motion
      ? distanceToRect(motion.pose.x, motion.pose.y, focus.cx, focus.cy, focus.width / 2, focus.height / 2)
      : rimGap;
    if (!step.hasWaypoint && (afterGap <= 2 || step.rem <= 14)) {
      enterFocused(focus, true);
      return;
    }
    wake();
  }

  function stepReturnNav(time: number, navBottom: number) {
    const step = returnSwim.step(navRetreatX, -56, navRetreatX, -56, 0, 0, false, time, motion?.pose.y);
    vx = step.vx;
    vy = step.vy;
    const nextUnder = resolveBodyUnderNav(navBottom, true, step.hasWaypoint, false);
    syncNavDepth(nextUnder, nextUnder);
    stepAndPaint(step.x, step.y, time, null, null, true);
    if (!step.hasWaypoint && ((motion && motion.pose.y <= -44) || step.rem <= 12)) {
      enterHiddenNav();
      return;
    }
    wake();
  }

  function stepReturnPortrait(time: number, navBottom: number) {
    const magnet = getCursorMagnet();
    const home = magnet?.getHome() ?? null;
    if (!home) {
      startReturnToSanctuary(time);
      return;
    }
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const goal = home.inView
      ? home.sampleRoam(time)
      : projectToViewportEdge(vx, vy, home.cx, home.cy, vw, vh, 64);
    const step = returnSwim.step(
      goal.x,
      goal.y,
      home.cx,
      home.cy,
      home.radius,
      home.contactGap,
      home.inView,
      time,
      motion?.pose.y,
    );
    vx = step.vx;
    vy = step.vy;
    const nextUnder = resolveBodyUnderNav(navBottom, true, step.hasWaypoint, false);
    syncNavDepth(nextUnder, nextUnder);
    const mag = home.inView && nextUnder ? (magnet?.evaluate(step.x, step.y, time, true) ?? null) : null;
    const magnetRevealSurface = magnet?.getRevealSurface?.() ?? null;
    const returnOverlapCount =
      home.inView && nextUnder && magnetRevealSurface?.allowWhileRoaming && magnetRevealSurface.revealOnOverlap
        ? collectOverlapRevealBounds(overlapBounds, magnetRevealSurface)
        : 0;
    stepAndPaint(step.x, step.y, time, null, mag, true, undefined, pose => {
      if (returnOverlapCount <= 0) {
        if (reveal.isActive()) clearReveal('sleep');
        return;
      }
      const half = pose.radius + 4;
      const hitCandidate = pickOverlappingRevealSurface(
        overlapBounds,
        returnOverlapCount,
        pose.x - half,
        pose.y - half,
        pose.x + half,
        pose.y + half,
      );
      revealInput.time = time;
      revealInput.rawX = step.x;
      revealInput.rawY = step.y;
      revealInput.poseX = pose.x;
      revealInput.poseY = pose.y;
      revealInput.baseRadius = pose.radius;
      revealInput.fluidPath = pose.fluidPath;
      revealInput.shape = 'fluid';
      revealInput.boxWidth = pose.width;
      revealInput.boxHeight = pose.height;
      revealInput.boxRadius = pose.radius;
      revealInput.intentAllowed = pose.fluidActive && home.inView;
      revealInput.candidate = hitCandidate;
      revealInput.hit = hitCandidate ? hitCandidate.surface.element : null;
      revealInput.magnetMode = mag?.mode ?? null;
      const out = reveal.step(revealInput);
      currentRevealScale = out.scale;
      currentRevealWeight = out.weight;
      currentRevealKind = out.kind;
      currentRevealPreserveCursor = out.preserveCursorAppearance;
      syncObservedReveal(reveal.getActiveEntry()?.surface.element ?? null);
    });
    if (!home.inView && !step.hasWaypoint) {
      const pose = motion!.pose;
      const exitedViewport = pose.x <= -48 || pose.x >= vw + 48 || pose.y <= -48 || pose.y >= vh + 48;
      if (exitedViewport || step.rem <= 12) {
        presence = 'roaming';
        roamNeedsSeed = true;
        hide();
        return;
      }
    } else if (home.inView && !step.hasWaypoint && mag?.mode === 'merged' && step.rem <= 36) {
      vx = step.x;
      vy = step.y;
      enterRoaming(home, time, false);
      return;
    }
    wake();
  }

  function flushReturningVisuals(time: number) {
    for (const [visual, release] of returning) {
      const progress = (time - release.start) / RELEASE_MS;
      const tail = elasticTail(progress, RELEASE_PERIOD);
      if (progress >= 1 || !visual.isConnected) {
        visual.style.translate = '';
        returning.delete(visual);
      } else {
        visual.style.translate = `${release.x * tail}px ${release.y * tail}px`;
      }
    }
    if (returning.size) wake();
  }

  function advanceForFrame(time: number, fromExternal = false) {
    if (document.hidden) return;
    if (fromExternal) {
      if (time === lastAdvancedTime) return;
      if (!frame && !dirty && !reveal.needsFrame() && returning.size === 0) {
        return;
      }
    } else if (advancedExternally && time === lastAdvancedTime) {
      advancedExternally = false;
      wake();
      return;
    }
    if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    lastAdvancedTime = time;
    advancedExternally = fromExternal;
    // Once a real rAF frame runs (past any synchronous StrictMode dev remount), consume the cached handoff.
    if (pendingHandoff) pendingHandoff = null;

    if (presence === 'hidden-nav' || presence === 'focused') {
      flushReturningVisuals(time);
      return;
    }
    if (presence === 'roaming') {
      flushReturningVisuals(time);
      stepRoaming(time);
      return;
    }

    // Stage geometry reads before DOM writes.
    const navBottom = getHeaderBottom();
    if (presence === 'returning') {
      flushReturningVisuals(time);
      if (returnKind === 'focus') stepReturnFocus(time, navBottom);
      else if (returnKind === 'nav') stepReturnNav(time, navBottom);
      else stepReturnPortrait(time, navBottom);
      return;
    }

    const pointerOnNav = navBottom > 0 && y < navBottom;
    const isTraveling = motion?.isTraveling() ?? false;
    if (
      !isTraveling &&
      (dirty ||
        (target && target !== 'off' && !target.control.isConnected) ||
        (hitElement && !hitElement.isConnected))
    ) {
      measure(time);
    }

    const leavingPortrait = motion?.isLeavingPortrait() ?? false;
    const magnet = isTraveling && !leavingPortrait ? null : getCursorMagnet();
    const magnetRevealSurface = magnet?.getRevealSurface?.() ?? null;
    const hasAnyReveal = Boolean(magnetRevealSurface) || hasRegisteredRevealSurfaces() || reveal.isActive();

    let activeSurfaceOffscreen = false;
    let directCandidate: RegisteredRevealSurface | null = null;
    let overlapCount = 0;
    if (hasAnyReveal) {
      const activeEntry = reveal.getActiveEntry();
      if (activeEntry && !isElementInViewport(activeEntry.surface.element)) {
        activeSurfaceOffscreen = true;
      }
      if (!pointerOnNav && target !== 'off') {
        overlapCount = collectOverlapRevealBounds(overlapBounds, magnetRevealSurface);
      }
      if (
        !isTraveling &&
        target !== 'off' &&
        !pointerOnNav &&
        hitElement &&
        !hitElement.closest('#site-header, [data-cursor-lab]')
      ) {
        const matched = resolveRevealSurface(hitElement, magnetRevealSurface);
        if (
          matched &&
          !(matched.surface.revealOnOverlap && matched.surface.getBounds) &&
          (target === null || matched.surface.allowWhileWrapped) &&
          isElementInViewport(matched.surface.element)
        ) {
          directCandidate = matched;
        }
      }
    }

    // All geometry reads above are complete; perform DOM writes and physics updates below.
    if (activeSurfaceOffscreen) clearReveal('offscreen');
    if (isTraveling) {
      if (target) clearTarget(time, !motion?.isLeavingPortrait());
      dirty = true;
    }
    flushReturningVisuals(time);

    if (target === 'off') {
      clearReveal('disqualified');
      magnet?.release(time);
      if (motion) hide('disqualified');
      return;
    }

    // Never let an underlying portrait magnet grab a cursor that is hovering on top of the frosted-glass navbar.
    const detachAtNavLip =
      leavingPortrait &&
      pointerOnNav &&
      motion &&
      !motion.hasTravelWaypoint() &&
      motion.getGuide().y <= navBottom + NAV_OVERLAP_MARGIN;
    const mag = target || (pointerOnNav && !leavingPortrait) || detachAtNavLip
      ? (magnet?.evaluate(x, y, time, false), null)
      : leavingPortrait && motion
        ? (() => {
            const guide = motion.getGuide();
            return magnet?.evaluate(guide.x, guide.y, time, true) ?? null;
          })()
        : (magnet?.evaluate(x, y, time, true) ?? null);

    let revealNeedsFrame = false;
    let nextBodyUnder = false;
    const moving = stepAndPaint(x, y, time, target, mag, false, undefined, pose => {
      // Active user cursor stays OVER the navbar by default (zero clipping or mid-navbar snap);
      // only stays UNDER while detouring out from behind the navbar or gliding downward through the glass.
      const emergingDownward = isTraveling && y >= navBottom + NAV_OVERLAP_MARGIN;
      nextBodyUnder = resolveBodyUnderNav(
        navBottom,
        false,
        !!motion?.hasTravelWaypoint(),
        true,
        emergingDownward,
      );
      if (!hasAnyReveal && !reveal.isActive()) {
        currentRevealScale = 1;
        currentRevealWeight = 0;
        currentRevealKind = null;
        currentRevealPreserveCursor = false;
        return;
      }
      let candidate = directCandidate;
      if (!candidate && overlapCount > 0 && !pointerOnNav && !nextBodyUnder && target !== 'off') {
        const halfW = pose.fluidActive ? pose.radius + 4 : pose.width / 2;
        const halfH = pose.fluidActive ? pose.radius + 4 : pose.height / 2;
        candidate = pickOverlappingRevealSurface(
          overlapBounds,
          overlapCount,
          pose.x - halfW,
          pose.y - halfH,
          pose.x + halfW,
          pose.y + halfH,
        );
      }
      const isOverlapCandidate = Boolean(candidate?.surface.revealOnOverlap);
      const allowWrapped = Boolean(
        candidate?.surface.allowWhileWrapped || reveal.getActiveEntry()?.surface.allowWhileWrapped,
      );
      const intentAllowed = isOverlapCandidate
        ? presence === 'active' &&
          !dragging &&
          !pointerOnNav &&
          !nextBodyUnder &&
          target !== 'off'
        : presence === 'active' &&
          revealMoveArmed &&
          !dragging &&
          !isTraveling &&
          !leavingPortrait &&
          !pointerOnNav &&
          !nextBodyUnder &&
          (allowWrapped ? target !== 'off' : target === null && pose.fluidActive);
      revealInput.time = time;
      revealInput.rawX = x;
      revealInput.rawY = y;
      revealInput.poseX = pose.x;
      revealInput.poseY = pose.y;
      revealInput.baseRadius = pose.radius;
      revealInput.fluidPath = pose.fluidPath;
      revealInput.shape = pose.fluidActive ? 'fluid' : 'box';
      revealInput.boxWidth = pose.width;
      revealInput.boxHeight = pose.height;
      revealInput.boxRadius = pose.radius;
      revealInput.intentAllowed = intentAllowed;
      revealInput.candidate = candidate;
      revealInput.hit = hitElement ?? candidate?.surface.element ?? null;
      revealInput.magnetMode = mag?.mode ?? null;
      const out = reveal.step(revealInput);
      currentRevealScale = out.scale;
      currentRevealWeight = out.weight;
      currentRevealKind = out.kind;
      currentRevealPreserveCursor = out.preserveCursorAppearance;
      revealNeedsFrame = out.needsFrame;
      syncObservedReveal(reveal.getActiveEntry()?.surface.element ?? null);
    });

    if (leavingPortrait && motion && !motion.isLeavingPortrait() && pointerOnNav) {
      magnet?.release(time);
    }
    syncNavDepth(nextBodyUnder, false);
    // Target selection alone is insufficient: the morph must actually cover
    // the control before Focus Gooey can suppress the ordinary focus cue.
    syncCoveredControl(
      target && motion && !motion.pose.fluidActive && !blob.hidden &&
      !(bodyUnderNav && target.control.closest('#site-header, [data-cursor-lab]')) &&
      coversControlBox(motion.pose, target.bounds) ? target.control : null,
    );
    if (isTraveling && motion && !motion.isTraveling()) {
      dirty = true;
      wake();
    }
    if (moving || revealNeedsFrame) wake();
    else if (!frame) motion?.pause();
  }

  function render(time: number) {
    frame = 0;
    advanceForFrame(time, false);
  }

  function hide(reason: RevealClearReason = 'hide') {
    syncCoveredControl(null);
    clearReveal(reason);
    motion = undefined;
    lastAdvancedTime = -1;
    advancedExternally = false;
    hitElement = null;
    dotX = dotY = NaN;
    lastDotScale = '';
    lastDotSize = '';
    lastFluidMode = null;
    lastFluidPath = '';
    lastStrokeVisible = false;
    lastStrokeOpacity = '';
    bodyUnderNav = false;
    lastBodyUnderNav = null;
    lastDotUnderNav = null;
    blob.hidden = dot.hidden = true;
    dot.style.width = dot.style.height = '';
    delete blob.dataset.underNav;
    delete strokeSvg.dataset.underNav;
    delete dot.dataset.underNav;
    delete strokeSvg.dataset.active;
    blob.classList.remove(outerFluidClass);
    blob.style.width = blob.style.height = blob.style.borderRadius = '';
    invertPath.removeAttribute('d');
    strokePath.style.opacity = '';
    strokePath.removeAttribute('d');
  }

  function reset(reason: RevealClearReason = 'unmount') {
    clearReveal(reason, true);
    dragging = false;
    pointerInside = false;
    lastPointerX = lastPointerY = NaN;
    hasFocusOrigin = false;
    cancelAnimationFrame(frame);
    frame = 0;
    lastAdvancedTime = -1;
    advancedExternally = false;
    observer.disconnect();
    getCursorMagnet()?.release(performance.now());
    if (target && target !== 'off' && target.visual) target.visual.style.translate = '';
    for (const visual of returning.keys()) visual.style.translate = '';
    returning.clear();
    target = null;
    hitElement = null;
    syncWrappedControl(null);
    presence = 'hidden-nav';
    roamNeedsSeed = false;
    dirty = true;
    hide(reason);
  }

  function leave(reason: RevealClearReason = 'sleep') {
    clearReveal(reason, true);
    dragging = false;
    pointerInside = false;
    pointerInsideBeforeHide = false;
    clearHandoff();
    if (presence !== 'active') return;
    clampToViewport();
    const now = performance.now();
    const hasFocus = !!focusBridge.getSanctuary()?.inView;
    const keepPortrait = !hasFocus && !!getCursorMagnet()?.getHome();
    clearTarget(now, !keepPortrait);
    startReturnToSanctuary(now);
  }

  function onWindowBlur() {
    if (windowBlurred) return;
    windowBlurred = true;
    leave('blur');
  }

  function visibility() {
    if (document.hidden) {
      // Remember whether the pointer was inside before tab hide/unload because browsers can fire
      // visibilitychange before pagehide during link navigation and reloads.
      pointerInsideBeforeHide = pointerInside || dragging;
      clearReveal('visibility', true);
      dragging = false;
      pointerInside = false;
      pendingHandoff = null;
      const now = performance.now();
      clearTarget(now, true);
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      lastAdvancedTime = -1;
      advancedExternally = false;
      // Snap cleanly to resting state while hidden so returning to the tab never replays a stale retreat.
      enterHiddenNav('visibility');
      return;
    }
    pointerInsideBeforeHide = false;
    disarmReveal(x, y);
    clearHandoff();
    syncSanctuary();
  }

  function activateAt(clientX: number, clientY: number, fromRealMove: boolean) {
    if (!isInsideViewport(clientX, clientY)) {
      leave('sleep');
      return;
    }
    // Ignore zero-distance synthetic mouse refreshes while merged in Focus Gooey so keyboard navigation stays uninterrupted.
    if (
      (presence === 'focused' || (presence === 'returning' && returnKind === 'focus')) &&
      pointerInside &&
      Math.hypot(clientX - lastPointerX, clientY - lastPointerY) < 2
    ) {
      return;
    }
    const prev = presence;
    const navBottom = getHeaderBottom();
    const pointerOnNav = navBottom > 0 && clientY < navBottom;
    if (fromRealMove) {
      const movedEnough =
        Number.isNaN(disarmedAtX) ||
        Number.isNaN(disarmedAtY) ||
        Math.hypot(clientX - disarmedAtX, clientY - disarmedAtY) >= 1;
      if (movedEnough) {
        revealMoveArmed = true;
        disarmedAtX = NaN;
        disarmedAtY = NaN;
      }
    } else {
      const roamingHome = prev === 'roaming' ? (getCursorMagnet()?.getHome() ?? null) : null;
      const preserveRoamingReveal =
        prev === 'roaming' &&
        Boolean(reveal.getActiveEntry()?.surface.allowWhileRoaming) &&
        !pointerOnNav &&
        roamingHome !== null &&
        roamingHome.inView &&
        Math.hypot(clientX - roamingHome.cx, clientY - roamingHome.cy) <=
          roamingHome.radius + roamingHome.contactGap;
      if (!preserveRoamingReveal) clearReveal('disqualified', false);
      disarmReveal();
    }
    const wasDragging = dragging;
    dragging = false;
    pointerInside = true;
    if (pendingHandoff) pendingHandoff = null;
    x = clientX;
    y = clientY;
    lastPointerX = x;
    lastPointerY = y;
    const now = performance.now();

    if (prev === 'focused') {
      const liveFocus = focusBridge.getSanctuary();
      const liveInView = !!(liveFocus && liveFocus.inView);
      const origin = liveInView ? liveFocus : hasFocusOrigin ? savedOrigin : null;
      hasFocusOrigin = false;
      // Moving directly onto the focused control itself hands off cleanly in-place with zero double-invert flash.
      if (liveInView && liveFocus) {
        const hit = document.elementFromPoint(x, y);
        const resolved = getTarget(hit);
        if (resolved && resolved !== 'off' && isSameControl(resolved.control, liveFocus.el)) {
          presence = 'active';
          dirty = false;
          hitElement = hit;
          target = resolved;
          observer.disconnect();
          observer.observe(resolved.control);
          syncWrappedControl(resolved);
          syncNavDepth(false, false);
          motion = createCursorMotion(x, y, now);
          motion.seedWrapped(liveFocus.cx, liveFocus.cy, liveFocus.width, liveFocus.height, liveFocus.radius);
          wake();
          return;
        }
      }
      if (origin) {
        budFromOriginToPointer(origin, now, liveInView);
        return;
      }
      syncNavDepth(false, false);
    }

    presence = 'active';
    dirty = true;
    if (prev === 'hidden-nav') {
      if (wasDragging) {
        syncNavDepth(false, false);
        wake();
        return;
      }
      const spawnX = computeNavPocketX(x);
      syncNavDepth(navBottom > 0, false);
      motion = createCursorMotion(spawnX, -48, now);
      const waypoint =
        navBottom > 0 && y < navBottom + NAV_OVERLAP_MARGIN
          ? computeNavLipWaypoint(spawnX, x, navBottom)
          : undefined;
      motion.beginTravel(x, y, waypoint);
      wake();
      return;
    }
    if (prev === 'roaming' || prev === 'returning') {
      const home = getCursorMagnet()?.getHome() ?? null;
      if (prev === 'roaming' && home && !home.inView) {
        const needsLip = navBottom > 0 && y < navBottom + NAV_OVERLAP_MARGIN && home.cy < navBottom;
        const lipTargetY = needsLip ? navBottom + NAV_LIP_CLEARANCE : y;
        const entry = projectToViewportEdge(
          x,
          lipTargetY,
          home.cx,
          home.cy,
          window.innerWidth,
          window.innerHeight,
          48,
        );
        syncNavDepth(navBottom > 0, false);
        motion = createCursorMotion(entry.x, entry.y, now);
        const waypoint = needsLip ? computeNavLipWaypoint(entry.x, x, navBottom) : undefined;
        motion.beginTravel(x, y, waypoint);
      } else {
        if (!motion) {
          if (home && home.inView) {
            motion = createCursorMotion(home.cx, home.cy, now);
            motion.seedPortraitOrb(home.cx, home.cy);
          } else {
            syncNavDepth(false, false);
            motion = createCursorMotion(x, y, now);
          }
        }
        const startX = motion.pose.x;
        const startY = motion.pose.y;
        const needsLipDetour =
          navBottom > 0 &&
          bodyUnderNav &&
          startY < navBottom + NAV_OVERLAP_MARGIN &&
          y < navBottom + NAV_OVERLAP_MARGIN;
        const insidePortrait =
          !pointerOnNav &&
          home !== null &&
          home.inView &&
          Math.hypot(x - home.cx, y - home.cy) <= home.radius + home.contactGap;
        if (needsLipDetour) {
          motion.beginTravel(x, y, computeNavLipWaypoint(startX, x, navBottom));
        } else {
          // Already clear below the navbar? Elevate invisibly to OVER before moving upward.
          if (bodyUnderNav && startY >= navBottom + NAV_OVERLAP_MARGIN) syncNavDepth(false, false);
          if (!insidePortrait) motion.beginTravel(x, y);
        }
      }
      wake();
      return;
    }
    if (dirty || target !== 'off') wake();
  }

  function handlePointerInput(event: PointerEvent, fromRealMove: boolean) {
    if (
      windowBlurred &&
      fromRealMove &&
      Math.hypot(event.clientX - lastPointerX, event.clientY - lastPointerY) < 2
    ) {
      return;
    }
    windowBlurred = false;
    if (event.pointerType !== 'mouse' || !event.isPrimary || event.buttons) {
      const reason: RevealClearReason = event.buttons ? 'pointerdown' : 'disqualified';
      if (presence !== 'hidden-nav') reset(reason);
      else clearReveal(reason, true);
      dragging = event.pointerType === 'mouse' && !!event.buttons;
      return;
    }
    activateAt(event.clientX, event.clientY, fromRealMove);
  }

  function restoreFromHandoff() {
    const handoff = readPendingHandoff();
    if (!handoff) return false;
    x = handoff.x;
    y = handoff.y;
    lastPointerX = x;
    lastPointerY = y;
    disarmReveal(x, y);
    pointerInside = true;
    presence = 'active';
    dirty = true;
    syncNavDepth(false, false);
    wake();
    return true;
  }

  function onClick(event: MouseEvent) {
    if (event.detail > 0 && isInsideViewport(event.clientX, event.clientY)) {
      x = event.clientX;
      y = event.clientY;
      pointerInside = true;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
      const navigatesDocument =
        !!link &&
        link.origin === location.origin &&
        (!link.target || link.target === '_self') &&
        (link.pathname !== location.pathname || link.search !== location.search);
      if (navigatesDocument) savePointerHandoff(x, y);
    }
    invalidate();
  }

  function canWakeStationary(clientX: number, clientY: number) {
    return !pointerInside && !windowBlurred && (clientX > 0 || clientY > 0) && isInsideViewport(clientX, clientY);
  }

  function onPointerOver(event: PointerEvent) {
    // Whenever the pointer re-enters a focused window from outside (including window/Space switches while roaming or focused),
    // wake the gooey immediately without waiting for an extra mouse wiggle.
    if (
      event.pointerType === 'mouse' &&
      event.isPrimary &&
      !event.buttons &&
      canWakeStationary(event.clientX, event.clientY)
    ) {
      handlePointerInput(event, false);
      return;
    }
    invalidate();
  }

  function onPageHide() {
    clearReveal('pagehide', true);
    if ((pointerInside || pointerInsideBeforeHide || dragging) && isInsideViewport(x, y)) {
      pendingHandoff = null;
      savePointerHandoff(x, y);
    } else {
      clearHandoff();
    }
    pointerInsideBeforeHide = false;
    reset('pagehide');
  }

  function onPageShow(event: PageTransitionEvent) {
    if (!event.persisted) return;
    pendingHandoff = undefined;
    disarmReveal();
    if (!restoreFromHandoff()) syncSanctuary();
  }

  const unsubMagnet = onCursorMagnetChange(() => {
    const active = reveal.getActiveEntry();
    if (active && active.source === 'magnet') {
      const currentMagnetSurface = getCursorMagnet()?.getRevealSurface?.() ?? null;
      if (currentMagnetSurface !== active.surface) {
        clearReveal('surface-unregistered');
      }
    }
    syncSanctuary();
  });
  const unsubRevealRegistry = onRevealRegistryChange(() => {
    const active = reveal.getActiveEntry();
    if (active && active.source === 'magnet') {
      const currentMagnetSurface = getCursorMagnet()?.getRevealSurface?.() ?? null;
      if (currentMagnetSurface !== active.surface) {
        clearReveal('surface-unregistered');
      }
    }
    invalidate();
  });
  const unsubRevealClear = onRevealClearRequest((token, reason) => {
    if (reveal.clearIfToken(token, reason)) {
      syncObservedReveal(null);
      resetRevealRim();
      invalidate();
    }
  });
  const unsubRevealRuntime = setRevealRuntime(
    time => advanceForFrame(time, true),
    token => reveal.getSnapshot(token),
  );
  const themeObserver = new MutationObserver(invalidate);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const colorSchemeMedia = window.matchMedia?.('(prefers-color-scheme: dark)');
  colorSchemeMedia?.addEventListener('change', invalidate, { signal: controller.signal });
  window.visualViewport?.addEventListener('resize', invalidate, options);
  window.visualViewport?.addEventListener('scroll', invalidate, options);

  document.addEventListener('pointermove', event => handlePointerInput(event, true), options);
  document.addEventListener('pointerover', onPointerOver, options);
  document.addEventListener('pointerdown', event => {
    windowBlurred = false;
    if (!reveal.getActiveEntry()?.surface.revealOnOverlap) {
      clearReveal('pointerdown', true);
    }
    if (event.pointerType !== 'mouse') {
      if (presence !== 'hidden-nav') reset('pointerdown');
      return;
    }
    if (event.isPrimary && isInsideViewport(event.clientX, event.clientY)) {
      x = event.clientX;
      y = event.clientY;
      disarmReveal(x, y);
      pointerInside = true;
      if (presence === 'focused' || (presence === 'returning' && returnKind === 'focus')) {
        lastPointerX = lastPointerY = NaN;
      }
    }
  }, options);
  window.addEventListener('pointerup', event => {
    if (event.pointerType !== 'mouse' || !event.isPrimary) return;
    if (dragging || (presence !== 'active' && isInsideViewport(event.clientX, event.clientY))) {
      handlePointerInput(event, false);
    }
  }, options);
  document.addEventListener('wheel', event => {
    if (canWakeStationary(event.clientX, event.clientY)) {
      activateAt(event.clientX, event.clientY, false);
    }
  }, options);
  document.addEventListener('lostpointercapture', () => {
    clearReveal('capture-lost', true);
    invalidate();
  }, options);
  document.addEventListener('pointercancel', () => reset('cancel'), options);
  document.addEventListener('scroll', invalidate, options);
  document.addEventListener('focusin', invalidate, options);
  document.addEventListener('click', onClick, options);
  document.addEventListener('transitionend', event => {
    if (presence === 'active' && event.propertyName === 'transform') invalidate();
  }, options);
  document.addEventListener('animationend', () => {
    if (presence === 'active') invalidate();
  }, options);
  document.addEventListener('visibilitychange', visibility, options);
  document.documentElement.addEventListener('mouseleave', () => leave('sleep'), { signal: controller.signal });
  window.addEventListener('resize', invalidate, options);
  window.addEventListener('hashchange', () => {
    clearReveal('route', true);
    invalidate();
  }, options);
  window.addEventListener('popstate', () => {
    clearReveal('route', true);
    invalidate();
  }, options);
  window.addEventListener('blur', onWindowBlur, { signal: controller.signal });
  window.addEventListener('focus', () => {
    windowBlurred = false;
  }, { signal: controller.signal });
  window.addEventListener('pagehide', onPageHide, { signal: controller.signal });
  window.addEventListener('pageshow', onPageShow, options);

  // Restore exact active cursor across same-tab navigations/reloads, otherwise sync to the highest-priority sanctuary.
  if (!restoreFromHandoff()) syncSanctuary();

  const stop = (reason: RevealClearReason = 'unmount') => {
    unsubMagnet();
    unsubRevealRegistry();
    unsubRevealClear();
    unsubRevealRuntime();
    themeObserver.disconnect();
    revealObserver.disconnect();
    controller.abort();
    reset(reason);
  };
  return {
    stop,
    invalidate,
    onFocusChange,
    clearReveal: (reason: RevealClearReason) => clearReveal(reason, true),
  };
}
