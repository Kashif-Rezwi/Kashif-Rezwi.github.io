export type PortraitMagnetMode = 'idle' | 'attract' | 'merged';

interface BlobPoint {
  x: number;
  y: number;
}

export interface PortraitStepResult {
  mode: PortraitMagnetMode;
  /** Radial attraction bias applied to the elastic cursor's outer blob in 'attract' mode. */
  cursorPullX: number;
  cursorPullY: number;
  /** Rim contact / separation anchor in viewport coordinates. */
  rimX: number;
  rimY: number;
  /** True on the single frame the cursor escapes 'merged' past the hysteresis boundary. */
  escaped: boolean;
  /** Translational offsets for the photo and lagging cornflower halo (CSS px). */
  photoShiftX: number;
  photoShiftY: number;
  haloShiftX: number;
  haloShiftY: number;
  /** Active directional bulge/tether amplitude & angle on the contour. */
  lobeAmp: number;
  lobeAngle: number;
  /** Active damped perimeter ripple on merge/escape. */
  rippleAmp: number;
  rippleAngle: number;
}

export const HALO_BLEED_PX = 36;
export const HALO_OUTSET_PX = 8.5;
export const PROXIMITY_RANGE_PX = 104;
export const MERGE_PAD_PX = 4;
export const ESCAPE_PAD_PX = 32;
export const VERTEX_COUNT = 12;

const FRAME_MS = 1000 / 60;
const MAX_CURSOR_PULL_PX = 26;
const MAX_ATTRACT_BODY_PX = 5;
const MAX_MERGED_BODY_PX = 13;
const MAX_ATTRACT_LOBE_PX = 11;
const MAX_MERGED_LOBE_PX = 24;
const LOBE_SIGMA = 0.56;
const RECOIL_MS = 780;
const RECOIL_PERIOD = 0.42;
const RIPPLE_MS = 520;
const RIPPLE_PERIOD = 0.45;

// Incommensurate angular frequencies (rad/ms) for calm, non-repetitive slow morphing.
const OMEGA_2 = (2 * Math.PI) / 13500;
const OMEGA_3 = (2 * Math.PI) / 19300;
const PHASE_2 = 0.55;
const PHASE_3 = 1.9;
const INV_TWO_SIGMA_SQ = 1 / (2 * LOBE_SIGMA * LOBE_SIGMA);

// Precompute constant unit-circle angles and trig values once to avoid 1,440 cos/sin calls/sec.
const THETAS = Float64Array.from({ length: VERTEX_COUNT }, (_, i) => (i * 2 * Math.PI) / VERTEX_COUNT);
const COS_THETA = Float64Array.from(THETAS, Math.cos);
const SIN_THETA = Float64Array.from(THETAS, Math.sin);
const SCRATCH_POINTS: BlobPoint[] = Array.from({ length: VERTEX_COUNT }, () => ({ x: 0, y: 0 }));

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const fraction = (amount: number, frames: number) => 1 - (1 - amount) ** frames;
const smoothstep = (t: number) => {
  const u = clamp(t, 0, 1);
  return u * u * (3 - 2 * u);
};

function approach(from: number, to: number, amount: number, epsilon = 0.05) {
  const next = from + (to - from) * amount;
  return Math.abs(to - next) < epsilon ? to : next;
}

function wrapAngleDiff(a: number, b: number) {
  let diff = a - b;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  return diff;
}

function elasticDecay(progress: number, period: number) {
  return progress >= 1 || progress < 0
    ? 0
    : 2 ** (-10 * progress) * Math.cos((2 * Math.PI * progress) / period);
}

/** Convert a closed ring of points into a smooth C1 Catmull-Rom cubic Bézier SVG path string. */
export function buildClosedBlobPath(points: readonly BlobPoint[]): string {
  const n = points.length;
  if (n < 3) return '';
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)} ${c2x.toFixed(2)} ${c2y.toFixed(2)} ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return `${d} Z`;
}

interface ContourSpec {
  /** Base portrait box width/height in CSS px (e.g. 260 or 220). */
  size: number;
  /** Local coordinate center (size / 2 for photo; size / 2 + HALO_BLEED_PX for halo). */
  center: number;
  /** Mean resting radius in CSS px. */
  baseRadius: number;
  /** Minimum safe radius floor (protects face framing). */
  minRadius: number;
  /** Maximum radius ceiling (prevents flat edge clipping against element box). */
  maxRadius: number;
  /** Elapsed time in ms. */
  time: number;
  /** Optional phase offset in ms (for gentle halo lag behind photo). */
  timeOffset?: number;
  /** Active directional bulge/tether amplitude (CSS px). */
  lobeAmp: number;
  /** Active directional bulge/tether angle (rad). */
  lobeAngle: number;
  /** Active perimeter ripple amplitude (CSS px). */
  rippleAmp: number;
  /** Active perimeter ripple angle (rad). */
  rippleAngle: number;
}

function writeContourPoints(spec: ContourSpec, out: BlobPoint[]) {
  const {
    size, center, baseRadius, minRadius, maxRadius,
    time, timeOffset = 0, lobeAmp, lobeAngle, rippleAmp, rippleAngle,
  } = spec;
  const t = time + timeOffset;
  const amp2 = size * 0.022;
  const amp3 = size * 0.013;
  const hasLobe = Math.abs(lobeAmp) > 0.01;
  const hasRipple = Math.abs(rippleAmp) > 0.01;

  for (let i = 0; i < VERTEX_COUNT; i++) {
    const theta = THETAS[i];
    const harmonic =
      amp2 * Math.sin(2 * theta + OMEGA_2 * t + PHASE_2) +
      amp3 * Math.sin(3 * theta - OMEGA_3 * t + PHASE_3);

    let lobe = 0;
    if (hasLobe) {
      const diff = wrapAngleDiff(theta, lobeAngle);
      lobe = lobeAmp * Math.exp(-(diff * diff) * INV_TWO_SIGMA_SQ);
    }

    let ripple = 0;
    if (hasRipple) {
      const diff = wrapAngleDiff(theta, rippleAngle);
      ripple = rippleAmp * Math.cos(3 * diff);
    }

    const r = clamp(baseRadius + harmonic + lobe + ripple, minRadius, maxRadius);
    const point = out[i];
    point.x = center + r * COS_THETA[i];
    point.y = center + r * SIN_THETA[i];
  }
}

/** Sample N=12 organic radial contour vertices with face-safe clamping. */
export function sampleContourPoints(spec: ContourSpec): BlobPoint[] {
  const points: BlobPoint[] = Array.from({ length: VERTEX_COUNT }, () => ({ x: 0, y: 0 }));
  writeContourPoints(spec, points);
  return points;
}

export function buildPortraitPaths(
  size: number,
  time: number,
  state: Pick<PortraitStepResult, 'lobeAmp' | 'lobeAngle' | 'rippleAmp' | 'rippleAngle'>,
) {
  const photoBase = size * 0.468;
  const photoMin = size * 0.422;
  const photoMax = size * 0.498;
  writeContourPoints({
    size,
    center: size / 2,
    baseRadius: photoBase,
    minRadius: photoMin,
    maxRadius: photoMax,
    time,
    lobeAmp: state.lobeAmp * 0.35,
    lobeAngle: state.lobeAngle,
    rippleAmp: state.rippleAmp * 0.45,
    rippleAngle: state.rippleAngle,
  }, SCRATCH_POINTS);
  const photoPath = buildClosedBlobPath(SCRATCH_POINTS);

  const haloCenter = size / 2 + HALO_BLEED_PX;
  const haloBase = photoBase + HALO_OUTSET_PX;
  writeContourPoints({
    size,
    center: haloCenter,
    baseRadius: haloBase,
    minRadius: photoMin + 5,
    maxRadius: size / 2 + HALO_BLEED_PX - 2,
    time,
    timeOffset: -650,
    lobeAmp: state.lobeAmp,
    lobeAngle: state.lobeAngle,
    rippleAmp: state.rippleAmp,
    rippleAngle: state.rippleAngle,
  }, SCRATCH_POINTS);
  const haloPath = buildClosedBlobPath(SCRATCH_POINTS);

  return { photoPath, haloPath };
}

/**
 * Stateful 4-state magnetic attraction, merge, escape-hysteresis, and recoil solver.
 * Pure math — no DOM reads or writes.
 */
export function createPortraitPhysics() {
  let mode: PortraitMagnetMode = 'idle';
  let lastTime = -1;

  let photoShiftX = 0;
  let photoShiftY = 0;
  let haloShiftX = 0;
  let haloShiftY = 0;
  let lobeAmp = 0;
  let lobeAngle = 0;

  let recoilStart = -Infinity;
  let recoilLobe = 0;
  let recoilBodyX = 0;
  let recoilBodyY = 0;
  let recoilAngle = 0;

  let rippleStart = -Infinity;
  let rippleSeed = 0;
  let rippleAngle = 0;

  function triggerRecoil(time: number, angle: number, snapRipple: number) {
    recoilStart = time;
    recoilLobe = lobeAmp;
    recoilBodyX = photoShiftX;
    recoilBodyY = photoShiftY;
    recoilAngle = angle;
    rippleStart = time;
    rippleSeed = snapRipple;
    rippleAngle = angle;
  }

  function step(
    cx: number,
    cy: number,
    size: number,
    px: number | null,
    py: number | null,
    time: number,
    freeMode: boolean,
  ): PortraitStepResult {
    const elapsed = lastTime < 0 ? FRAME_MS : time - lastTime;
    const dt = elapsed > 50 ? FRAME_MS : Math.max(elapsed, 0);
    const frames = dt / FRAME_MS;
    lastTime = time;

    const restRadius = size * 0.468 + HALO_OUTSET_PX;
    const mergeRadius = restRadius + MERGE_PAD_PX;
    const escapeRadius = restRadius + ESCAPE_PAD_PX;
    const outerProximity = mergeRadius + PROXIMITY_RANGE_PX;

    const hasPointer = px !== null && py !== null && freeMode;
    const dx = hasPointer ? px - cx : 0;
    const dy = hasPointer ? py - cy : 0;
    const dist = hasPointer ? Math.hypot(dx, dy) : Infinity;
    const ux = dist > 0.001 && Number.isFinite(dist) ? dx / dist : 1;
    const uy = dist > 0.001 && Number.isFinite(dist) ? dy / dist : 0;
    const pointerAngle = hasPointer ? Math.atan2(dy, dx) : lobeAngle;

    const prevMode = mode;
    let escaped = false;

    if (!hasPointer) {
      if (prevMode === 'merged') {
        triggerRecoil(time, lobeAngle, -6.5);
        escaped = true;
      } else if (prevMode === 'attract' && lobeAmp > 0.5) {
        triggerRecoil(time, lobeAngle, 0);
      }
      mode = 'idle';
    } else if (prevMode === 'merged') {
      if (dist > escapeRadius) {
        mode = dist <= outerProximity ? 'attract' : 'idle';
        escaped = true;
        triggerRecoil(time, pointerAngle, -8.5);
      }
    } else if (dist <= mergeRadius) {
      mode = 'merged';
      recoilStart = -Infinity;
      rippleStart = time;
      rippleSeed = 6.5;
      rippleAngle = pointerAngle;
    } else if (dist <= outerProximity) {
      mode = 'attract';
      recoilStart = -Infinity;
    } else {
      if (prevMode === 'attract' && lobeAmp > 0.5) {
        triggerRecoil(time, lobeAngle, 0);
      }
      mode = 'idle';
    }

    let cursorPullX = 0;
    let cursorPullY = 0;
    let targetBodyX = 0;
    let targetBodyY = 0;
    let targetLobe = 0;

    if (mode === 'attract' && hasPointer) {
      const w = smoothstep(1 - (dist - mergeRadius) / PROXIMITY_RANGE_PX);
      const w2 = w * w;
      cursorPullX = -ux * MAX_CURSOR_PULL_PX * w2;
      cursorPullY = -uy * MAX_CURSOR_PULL_PX * w2;
      targetBodyX = ux * MAX_ATTRACT_BODY_PX * w2;
      targetBodyY = uy * MAX_ATTRACT_BODY_PX * w2;
      targetLobe = MAX_ATTRACT_LOBE_PX * w2;
    } else if (mode === 'merged' && hasPointer) {
      // Stronger internal pull: body tracks pointer with soft clamping; rim stretches past edge.
      const pullMag = Math.min(dist * 0.14, MAX_MERGED_BODY_PX);
      targetBodyX = ux * pullMag;
      targetBodyY = uy * pullMag;
      const rimStart = restRadius * 0.42;
      const rimT = smoothstep((dist - rimStart) / (escapeRadius - rimStart));
      targetLobe = 2.5 + (MAX_MERGED_LOBE_PX - 2.5) * rimT;
    }

    const recoilProgress = (time - recoilStart) / RECOIL_MS;
    if (mode !== 'merged' && recoilProgress >= 0 && recoilProgress < 1) {
      const decay = elasticDecay(recoilProgress, RECOIL_PERIOD);
      lobeAmp = targetLobe + recoilLobe * decay;
      lobeAngle = recoilAngle;
      photoShiftX = targetBodyX + recoilBodyX * decay;
      photoShiftY = targetBodyY + recoilBodyY * decay;
      const haloEase = fraction(0.18, frames);
      haloShiftX = approach(haloShiftX, photoShiftX, haloEase);
      haloShiftY = approach(haloShiftY, photoShiftY, haloEase);
    } else {
      const bodyEase = fraction(mode === 'merged' ? 0.18 : 0.14, frames);
      const haloEase = fraction(mode === 'merged' ? 0.12 : 0.11, frames);
      const lobeEase = fraction(mode === 'merged' ? 0.22 : 0.16, frames);
      photoShiftX = approach(photoShiftX, targetBodyX, bodyEase);
      photoShiftY = approach(photoShiftY, targetBodyY, bodyEase);
      haloShiftX = approach(haloShiftX, targetBodyX * 1.15, haloEase);
      haloShiftY = approach(haloShiftY, targetBodyY * 1.15, haloEase);
      lobeAmp = approach(lobeAmp, targetLobe, lobeEase);
      if (hasPointer && (mode === 'attract' || mode === 'merged')) {
        if (lobeAmp < 0.25) {
          lobeAngle = pointerAngle;
        } else {
          lobeAngle += wrapAngleDiff(pointerAngle, lobeAngle) * fraction(0.24, frames);
        }
      }
    }

    const rippleProgress = (time - rippleStart) / RIPPLE_MS;
    const rippleAmp = rippleProgress >= 0 && rippleProgress < 1
      ? rippleSeed * elasticDecay(rippleProgress, RIPPLE_PERIOD)
      : 0;

    const rimRadius = restRadius + (escaped ? 10 : -10);
    const rimX = cx + haloShiftX + ux * rimRadius;
    const rimY = cy + haloShiftY + uy * rimRadius;

    return {
      mode,
      cursorPullX,
      cursorPullY,
      rimX,
      rimY,
      escaped,
      photoShiftX,
      photoShiftY,
      haloShiftX,
      haloShiftY,
      lobeAmp,
      lobeAngle,
      rippleAmp,
      rippleAngle,
    };
  }

  function release(time: number) {
    if (mode === 'merged' || lobeAmp > 0.5) {
      triggerRecoil(time, lobeAngle, mode === 'merged' ? -6.5 : 0);
    }
    mode = 'idle';
  }

  return { step, release };
}
