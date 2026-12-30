export type PortraitMagnetMode = 'idle' | 'attract' | 'bridge' | 'merged';

interface BlobPoint {
  x: number;
  y: number;
}

interface FrameHarmonics {
  a3: number;
  a4: number;
  a5: number;
  d2: number;
  d3: number;
  d4: number;
  d5: number;
}

export interface DropletSpec {
  /** Metaball cursor droplet center in viewport coordinates (CSS px). */
  x: number;
  y: number;
  /** Round metaball droplet radius (CSS px), smoothly growing from 0 inside to CURSOR_DROPLET_RADIUS outside. */
  radius: number;
}

export interface PortraitStepResult {
  mode: PortraitMagnetMode;
  /** Radial magnetic bias applied to ElasticCursor's outer blob during outer approach. */
  cursorPullX: number;
  cursorPullY: number;
  /** Exact droplet launch anchor in viewport coordinates on escape snap. */
  rimX: number;
  rimY: number;
  /** Target outer fluid radius in CSS px (24.5px free, or 14px inverting orb while touching/merged). */
  targetRadius: number;
  /** Continuous inverting dot size multiplier [1..1.15] (12px -> 13.8px) growing subtly before contact. */
  dotScale: number;
  /** True on the single frame the metaball droplet cleanly separates back to ElasticCursor. */
  escaped: boolean;
  /** Translational offsets for the cutout portrait and cornflower ooey-gooey blob (CSS px). */
  photoShiftX: number;
  photoShiftY: number;
  haloShiftX: number;
  haloShiftY: number;
  /** Active directional magnetic bulge/tether amplitude & angle on the portrait contour. */
  lobeAmp: number;
  lobeAngle: number;
  /** Active damped perimeter ripple on merge/escape. */
  rippleAmp: number;
  rippleAngle: number;
  /** Active round cursor droplet fused via analytic smooth-minimum SDF contour extraction, or null. */
  droplet: DropletSpec | null;
}

export interface PortraitPathState
  extends Pick<PortraitStepResult, 'lobeAmp' | 'lobeAngle' | 'rippleAmp' | 'rippleAngle'> {
  photoShiftX?: number;
  photoShiftY?: number;
  haloShiftX?: number;
  haloShiftY?: number;
  /** Droplet offset relative to wrapper center `(cx, cy)` when fusing/separating in bridge mode. */
  dropOffsetX?: number;
  dropOffsetY?: number;
  dropRadius?: number;
}

/** True when Save-Data or 2G connections advise skipping optional portrait scan downloads. */
export function shouldSkipPortraitScan(
  connection?: { saveData?: boolean; effectiveType?: string } | null,
): boolean {
  return Boolean(connection?.saveData) || /(^|-)2g$/.test(connection?.effectiveType ?? '');
}

/** Confirm decoded base portrait and scan plate share positive bounds and matching aspect ratio (within 2%). */
export function isPortraitScanAligned(
  baseWidth: number,
  baseHeight: number,
  scanWidth: number,
  scanHeight: number,
): boolean {
  if (baseWidth <= 0 || baseHeight <= 0 || scanWidth <= 0 || scanHeight <= 0) return false;
  const baseRatio = baseWidth / baseHeight;
  const scanRatio = scanWidth / scanHeight;
  return Math.abs(baseRatio - scanRatio) / baseRatio <= 0.02;
}

/** Validate that a portrait-scan companion matches the current portrait source hash and pixel dimensions. */
export function isPortraitPairingValid(
  portraitSha256: string,
  baseWidth: number,
  baseHeight: number,
  scanMeta: { portraitSha256?: unknown; width?: unknown; height?: unknown } | null | undefined,
  scanWidth: number,
  scanHeight: number,
): boolean {
  return Boolean(
    scanMeta &&
    typeof scanMeta.portraitSha256 === 'string' &&
    scanMeta.portraitSha256 === portraitSha256 &&
    scanMeta.width === baseWidth &&
    scanMeta.height === baseHeight &&
    scanWidth === baseWidth &&
    scanHeight === baseHeight,
  );
}

/**
 * Compute `.photo`'s live top-left viewport coordinates applying `photoShift` exactly once:
 * subtracts the shift already reflected in `photoRect` and adds the current frame's shift.
 */
export function resolveLivePhotoOrigin(
  photoRectLeft: number,
  photoRectTop: number,
  appliedShiftX: number,
  appliedShiftY: number,
  nextShiftX: number,
  nextShiftY: number,
  out?: BlobPoint,
): BlobPoint {
  const x = photoRectLeft - appliedShiftX + nextShiftX;
  const y = photoRectTop - appliedShiftY + nextShiftY;
  if (out) {
    out.x = x;
    out.y = y;
    return out;
  }
  return { x, y };
}

/** Base radius of the single solid cornflower ooey-gooey blob relative to `.portrait-wrapper` width. */
export const BLOB_BASE_RATIO = 0.555;
/** Wrapper center in `.photo`'s local pixel box (`left: -12%; top: -1.5%`). */
export const PHOTO_CENTER_X_RATIO = 0.62;
export const PHOTO_CENTER_Y_RATIO = 0.515;
export const HALO_BLEED_PX = 200;
/** Nominal cursor droplet radius (analytic SDF uses dropR - 2 = 25px, matching the 50px cursor diameter). */
export const CURSOR_DROPLET_RADIUS = 27;
export const PROXIMITY_RANGE_PX = 76;
/** Edge-to-edge gap (pointer distance past live blob rim) where cursor's pulled rim physically touches the portrait halo. */
export const CONTACT_GAP_PX = 46;
/** Pointer depth inside the live blob rim where the droplet is 100% absorbed into the portrait blob. */
export const DEEP_MERGE_GAP_PX = -14;
/** Escape gap past live blob rim (6px hysteresis past CONTACT_GAP_PX) to hand back cleanly to ElasticCursor. */
export const ESCAPE_GAP_PX = 52;
/** Small inverted fluid orb radius inside the portrait photo (28px diameter). */
export const PORTRAIT_ORB_RADIUS = 14;
export const PORTRAIT_FREE_RADIUS = 24.5;
/** Subtle pre-contact dot anticipation ceiling [12px -> 13.8px] right before popping to 28px on contact. */
export const PRE_MERGE_DOT_MAX_SCALE = 1.15;
/** 8 smooth independent Catmull-Rom anchors matching Erik Cruz's Ooey-Gooey Page Loading blob silhouette. */
export const VERTEX_COUNT = 8;

const FRAME_MS = 1000 / 60;
const MAX_CURSOR_PULL_PX = 8;
const MAX_ATTRACT_BODY_PX = 5;
const MAX_MERGED_BODY_PX = 15;
const MAX_ATTRACT_LOBE_PX = 6;
const MAX_TETHER_LOBE_PX = 12;
const LOBE_SIGMA = 0.56;
const RECOIL_MS = 780;
const RECOIL_PERIOD = 0.38;
const RIPPLE_MS = 520;
const RIPPLE_PERIOD = 0.42;

// Calibrated Ooey-Gooey breathing parameters (plush 4-shoulder squircle <-> soft liquid pebble,
// with k=3 restrained so the silhouette never reads as a triangle):
const AMP_2 = 0.044;
const BREATH_OMEGA = (2 * Math.PI) / 7600;
const DRIFT_2 = (2 * Math.PI) / 9200;
const DRIFT_3 = -(2 * Math.PI) / 11800;
const DRIFT_4 = (2 * Math.PI) / 13800;
const DRIFT_5 = -(2 * Math.PI) / 10600;
const PHASE_2 = -2.4;
const PHASE_3 = -0.45;
const PHASE_4 = 0.1;
const PHASE_5 = 0.35;
const ANCHOR_PHASE = Float64Array.from([0.25, 1.85, 3.25, 4.7, 0.95, 2.55, 4.1, 5.55]);
const ANCHOR_OMEGA = Float64Array.from([5400, 6700, 4900, 6100, 5700, 7100, 5200, 6400], p => (2 * Math.PI) / p);
const BASE_THETAS = Float64Array.from({ length: VERTEX_COUNT }, (_, i) => (i * 2 * Math.PI) / VERTEX_COUNT);
const INV_TWO_SIGMA_SQ = 1 / (2 * LOBE_SIGMA * LOBE_SIGMA);

// Reusable per-frame scratch buffers (zero GC churn at 60 fps).
const SCRATCH_HALO: BlobPoint[] = Array.from({ length: VERTEX_COUNT }, () => ({ x: 0, y: 0 }));
const SCRATCH_CLIP: BlobPoint[] = Array.from({ length: VERTEX_COUNT }, () => ({ x: 0, y: 0 }));
const FRAME_HARMONICS: FrameHarmonics = { a3: 0, a4: 0, a5: 0, d2: 0, d3: 0, d4: 0, d5: 0 };

// Scratch buffers for unified analytic metaball extraction during bridge mode (zero per-frame allocations).
const FUSE_GRID = 44;
const FUSE_MAX_RAW = 520;
const FUSE_SMOOTH_POINTS = 48;
const FUSE_FIELD = new Float32Array((FUSE_GRID + 1) * (FUSE_GRID + 1));
const FUSE_RAW_X = new Float64Array(FUSE_MAX_RAW);
const FUSE_RAW_Y = new Float64Array(FUSE_MAX_RAW);
const FUSE_SMOOTH_X = new Float64Array(FUSE_SMOOTH_POINTS);
const FUSE_SMOOTH_Y = new Float64Array(FUSE_SMOOTH_POINTS);
const FUSE_RING: BlobPoint[] = Array.from({ length: FUSE_SMOOTH_POINTS }, () => ({ x: 0, y: 0 }));
const FUSE_CLIP_RING: BlobPoint[] = Array.from({ length: FUSE_SMOOTH_POINTS }, () => ({ x: 0, y: 0 }));
const FUSE_ANCHOR_WAVE = new Float64Array(VERTEX_COUNT);

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const fraction = (amount: number, frames: number) => 1 - (1 - amount) ** frames;
const smoothstep = (t: number) => {
  const u = clamp(t, 0, 1);
  return u * u * (3 - 2 * u);
};

function approach(from: number, to: number, amount: number, epsilon = 0.02) {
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

/** Precompute time-dependent breathing amplitudes and phase drifts once per frame. */
function updateFrameHarmonics(time: number): FrameHarmonics {
  const breath = 0.5 + 0.5 * Math.sin(BREATH_OMEGA * time);
  FRAME_HARMONICS.a3 = 0.005 + 0.012 * breath;
  FRAME_HARMONICS.a4 = 0.032 - 0.014 * breath;
  FRAME_HARMONICS.a5 = 0.012 + 0.014 * breath;
  FRAME_HARMONICS.d2 = DRIFT_2 * time + PHASE_2;
  FRAME_HARMONICS.d3 = DRIFT_3 * time + PHASE_3;
  FRAME_HARMONICS.d4 = DRIFT_4 * time + PHASE_4;
  FRAME_HARMONICS.d5 = DRIFT_5 * time + PHASE_5;
  return FRAME_HARMONICS;
}

function evalBlobRadius(
  theta: number,
  size: number,
  harmonics: FrameHarmonics,
  localWave: number,
  lobeAmp: number,
  lobeAngle: number,
  rippleAmp: number,
  rippleAngle: number,
) {
  const mod =
    AMP_2 * Math.sin(2 * theta + harmonics.d2) +
    harmonics.a3 * Math.sin(3 * theta + harmonics.d3) +
    harmonics.a4 * Math.sin(4 * theta + harmonics.d4) +
    harmonics.a5 * Math.sin(5 * theta + harmonics.d5) +
    localWave;
  const lobe = Math.abs(lobeAmp) > 0.01
    ? lobeAmp * Math.exp(-(wrapAngleDiff(theta, lobeAngle) ** 2) * INV_TWO_SIGMA_SQ)
    : 0;
  const ripple = Math.abs(rippleAmp) > 0.01
    ? rippleAmp * Math.cos(3 * wrapAngleDiff(theta, rippleAngle))
    : 0;
  return clamp(size * BLOB_BASE_RATIO * (1 + mod) + lobe + ripple, size * 0.49, size / 2 + HALO_BLEED_PX - 44);
}

function writeAnchorRing(
  size: number,
  time: number,
  state: Pick<PortraitStepResult, 'lobeAmp' | 'lobeAngle' | 'rippleAmp' | 'rippleAngle'>,
  centerX: number,
  centerY: number,
  out: BlobPoint[],
  secondCenterX?: number,
  secondCenterY?: number,
  secondOut?: BlobPoint[],
) {
  const harmonics = updateFrameHarmonics(time);
  const { lobeAmp, lobeAngle, rippleAmp, rippleAngle } = state;
  for (let i = 0; i < VERTEX_COUNT; i++) {
    const wave = Math.sin(ANCHOR_OMEGA[i] * time + ANCHOR_PHASE[i]);
    const theta = BASE_THETAS[i] + 0.034 * wave;
    const r = evalBlobRadius(theta, size, harmonics, 0.025 * wave, lobeAmp, lobeAngle, rippleAmp, rippleAngle);
    const rx = r * Math.cos(theta);
    const ry = r * Math.sin(theta);
    out[i].x = centerX + rx;
    out[i].y = centerY + ry;
    if (secondOut && secondCenterX !== undefined && secondCenterY !== undefined) {
      secondOut[i].x = secondCenterX + rx;
      secondOut[i].y = secondCenterY + ry;
    }
  }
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

/**
 * Build an open-top, bottom-hugging clip path whose lower perimeter (3 o'clock -> 6 o'clock -> 9 o'clock)
 * matches `buildClosedBlobPath(points)` identically while extending straight above the head so hair and ears
 * remain unclipped and the blazer tucks seamlessly into the rolling bottom belly.
 */
function buildOpenTopClipPath(points: readonly BlobPoint[], topY: number, sidePad: number): string {
  const n = points.length;
  const half = n / 2;
  const right = points[0];
  const left = points[half];
  let d =
    `M ${(right.x + sidePad).toFixed(2)} ${topY.toFixed(2)}` +
    ` L ${(right.x + sidePad).toFixed(2)} ${right.y.toFixed(2)}` +
    ` L ${right.x.toFixed(2)} ${right.y.toFixed(2)}`;
  for (let i = 0; i < half; i++) {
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
  d +=
    ` L ${(left.x - sidePad).toFixed(2)} ${left.y.toFixed(2)}` +
    ` L ${(left.x - sidePad).toFixed(2)} ${topY.toFixed(2)} Z`;
  return d;
}

/** Exact organic ooey-gooey blob radius at any angle `theta` and timestamp `time`. */
export function sampleHaloRadius(
  size: number,
  theta: number,
  time: number,
  state: Pick<PortraitStepResult, 'lobeAmp' | 'lobeAngle' | 'rippleAmp' | 'rippleAngle'>,
): number {
  const norm = ((theta % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  const pos = (norm / (2 * Math.PI)) * VERTEX_COUNT;
  const i0 = Math.floor(pos) % VERTEX_COUNT;
  const i1 = (i0 + 1) % VERTEX_COUNT;
  const mix = pos - Math.floor(pos);
  const w0 = 0.025 * Math.sin(ANCHOR_OMEGA[i0] * time + ANCHOR_PHASE[i0]);
  const w1 = 0.025 * Math.sin(ANCHOR_OMEGA[i1] * time + ANCHOR_PHASE[i1]);
  return evalBlobRadius(
    theta,
    size,
    updateFrameHarmonics(time),
    w0 + (w1 - w0) * mix,
    state.lobeAmp,
    state.lobeAngle,
    state.rippleAmp,
    state.rippleAngle,
  );
}

/** Sample the N=8 ooey-gooey anchor points centered at `(center, center)`. */
export function sampleBlobPoints(
  size: number,
  center: number,
  time: number,
  state: Pick<PortraitStepResult, 'lobeAmp' | 'lobeAngle' | 'rippleAmp' | 'rippleAngle'>,
): BlobPoint[] {
  const points: BlobPoint[] = Array.from({ length: VERTEX_COUNT }, () => ({ x: 0, y: 0 }));
  writeAnchorRing(size, time, state, center, center, points);
  return points;
}

/**
 * Smooth, non-repeating living-creature wandering trajectory strictly inside the portrait blob's
 * deep-merged interior so the 28px inverting orb glides organically across the portrait with
 * gentle speed modulation (lingering and arcing curiously) and never pokes outside the rim.
 */
export function samplePortraitRoam(
  cx: number,
  cy: number,
  size: number,
  time: number,
  seedPhase = 0,
  out?: BlobPoint,
): BlobPoint {
  const t = time * 0.001 + seedPhase;
  const u = t + 0.42 * Math.sin(t * 0.61) + 0.22 * Math.cos(t * 1.07);
  const rx = size * 0.29;
  const ry = size * 0.27;
  const nx =
    0.58 * Math.sin(u * 0.53 + 0.4) +
    0.28 * Math.sin(u * 1.19 + 2.1) +
    0.14 * Math.cos(u * 0.31 - 0.8);
  const ny =
    0.54 * Math.cos(u * 0.41 + 1.2) +
    0.30 * Math.sin(u * 0.97 + 0.3) +
    0.16 * Math.sin(u * 0.27 + 2.7);
  const mag = Math.hypot(nx, ny);
  const k = mag > 1 ? 1 / mag : 1;
  const x = cx + nx * k * rx;
  const y = cy + size * 0.02 + ny * k * ry;
  if (out) {
    out.x = x;
    out.y = y;
    return out;
  }
  return { x, y };
}

/**
 * Extract the exact smooth-minimum metaball union of the rolling ooey-gooey blob and active cursor
 * droplet in halo-centered local coordinates `(lx, ly)` so `haloPath` and `photoPath` share the
 * exact same razor-sharp vector contour with zero seams or photo blur.
 */
function extractFusedContour(
  size: number,
  time: number,
  state: PortraitPathState,
  dropRelX: number,
  dropRelY: number,
  dropR: number,
): number {
  const harmonics = updateFrameHarmonics(time);
  const { lobeAmp, lobeAngle, rippleAmp, rippleAngle } = state;
  for (let i = 0; i < VERTEX_COUNT; i++) {
    FUSE_ANCHOR_WAVE[i] = 0.025 * Math.sin(ANCHOR_OMEGA[i] * time + ANCHOR_PHASE[i]);
  }
  const effectiveR = Math.max(1, dropR - 2);
  const blendK = 52 * Math.min(1, effectiveR / 22);

  const evalSdf = (lx: number, ly: number) => {
    const dist = Math.hypot(lx, ly);
    const theta = Math.atan2(ly, lx);
    const norm = theta < 0 ? theta + 2 * Math.PI : theta;
    const pos = (norm / (2 * Math.PI)) * VERTEX_COUNT;
    const i0 = Math.floor(pos) % VERTEX_COUNT;
    const i1 = (i0 + 1) % VERTEX_COUNT;
    const mix = pos - Math.floor(pos);
    const localWave = FUSE_ANCHOR_WAVE[i0] + (FUSE_ANCHOR_WAVE[i1] - FUSE_ANCHOR_WAVE[i0]) * mix;
    const rHalo = evalBlobRadius(theta, size, harmonics, localWave, lobeAmp, lobeAngle, rippleAmp, rippleAngle);
    const dHalo = dist - rHalo;
    const dDrop = Math.hypot(lx - dropRelX, ly - dropRelY) - effectiveR;
    const h = Math.max(blendK - Math.abs(dHalo - dDrop), 0) / (blendK || 1);
    return Math.min(dHalo, dDrop) - h * h * blendK * 0.25;
  };

  const projectZero = (xs: Float64Array, ys: Float64Array, idx: number) => {
    for (let iter = 0; iter < 2; iter++) {
      const px = xs[idx];
      const py = ys[idx];
      const f = evalSdf(px, py);
      if (Math.abs(f) < 0.03) break;
      const eps = 0.5;
      const gx = (evalSdf(px + eps, py) - evalSdf(px - eps, py)) / (2 * eps);
      const gy = (evalSdf(px, py + eps) - evalSdf(px, py - eps)) / (2 * eps);
      const g2 = gx * gx + gy * gy;
      if (g2 < 1e-6) break;
      const step = clamp(f / g2, -4, 4);
      xs[idx] = px - step * gx;
      ys[idx] = py - step * gy;
    }
  };

  const haloBound = size * 0.68 + Math.max(0, lobeAmp) + Math.abs(rippleAmp) + 18;
  const minX = Math.min(-haloBound, dropRelX - effectiveR - 20);
  const maxX = Math.max(haloBound, dropRelX + effectiveR + 20);
  const minY = Math.min(-haloBound, dropRelY - effectiveR - 20);
  const maxY = Math.max(haloBound, dropRelY + effectiveR + 20);
  const spanX = maxX - minX;
  const spanY = maxY - minY;
  const cell = Math.max(spanX, spanY) / (FUSE_GRID - 2);
  const cols = Math.min(FUSE_GRID, Math.ceil(spanX / cell) + 1);
  const rows = Math.min(FUSE_GRID, Math.ceil(spanY / cell) + 1);
  const stride = cols + 1;

  let seedIx = -1;
  let seedIy = -1;
  for (let iy = 0; iy <= rows; iy++) {
    const py = minY + iy * cell;
    const rowOff = iy * stride;
    for (let ix = 0; ix <= cols; ix++) {
      const val = evalSdf(minX + ix * cell, py);
      FUSE_FIELD[rowOff + ix] = val;
      if (seedIx < 0 && val <= 0 && ix > 0 && iy > 0) {
        seedIx = ix;
        seedIy = iy;
      }
    }
  }
  if (seedIx < 0) return 0;

  const isoFrac = (a: number, b: number) => {
    const denom = b - a;
    return Math.abs(denom) > 1e-6 ? clamp(-a / denom, 0, 1) : 0.5;
  };

  const startCx = seedIx - 1;
  const startCy = seedIy - 1;
  const startInEdge = 2;
  let cellX = startCx;
  let cellY = startCy;
  let inEdge = startInEdge;
  let rawLen = 0;

  for (let steps = 0; steps < FUSE_MAX_RAW; steps++) {
    if (cellX < 0 || cellY < 0 || cellX >= cols || cellY >= rows) break;
    const r0 = cellY * stride;
    const r1 = r0 + stride;
    const tl = FUSE_FIELD[r0 + cellX];
    const tr = FUSE_FIELD[r0 + cellX + 1];
    const br = FUSE_FIELD[r1 + cellX + 1];
    const bl = FUSE_FIELD[r1 + cellX];
    const mask =
      (tl <= 0 ? 8 : 0) |
      (tr <= 0 ? 4 : 0) |
      (br <= 0 ? 2 : 0) |
      (bl <= 0 ? 1 : 0);

    let outEdge = -1;
    switch (mask) {
      case 1: case 9: case 13: outEdge = 2; break;
      case 2: case 3: case 11: outEdge = 1; break;
      case 4: case 6: case 7: outEdge = 0; break;
      case 8: case 12: case 14: outEdge = 3; break;
      case 5: {
        const center = evalSdf(minX + (cellX + 0.5) * cell, minY + (cellY + 0.5) * cell);
        outEdge = inEdge === 3 ? (center <= 0 ? 0 : 2) : (center <= 0 ? 2 : 0);
        break;
      }
      case 10: {
        const center = evalSdf(minX + (cellX + 0.5) * cell, minY + (cellY + 0.5) * cell);
        outEdge = inEdge === 0 ? (center <= 0 ? 1 : 3) : (center <= 0 ? 3 : 1);
        break;
      }
      default: break;
    }
    if (outEdge < 0) break;

    const x0 = minX + cellX * cell;
    const y0 = minY + cellY * cell;
    if (outEdge === 0) {
      FUSE_RAW_X[rawLen] = x0 + isoFrac(tl, tr) * cell;
      FUSE_RAW_Y[rawLen] = y0;
      cellY -= 1;
      inEdge = 2;
    } else if (outEdge === 1) {
      FUSE_RAW_X[rawLen] = x0 + cell;
      FUSE_RAW_Y[rawLen] = y0 + isoFrac(tr, br) * cell;
      cellX += 1;
      inEdge = 3;
    } else if (outEdge === 2) {
      FUSE_RAW_X[rawLen] = x0 + (1 - isoFrac(br, bl)) * cell;
      FUSE_RAW_Y[rawLen] = y0 + cell;
      cellY += 1;
      inEdge = 0;
    } else {
      FUSE_RAW_X[rawLen] = x0;
      FUSE_RAW_Y[rawLen] = y0 + (1 - isoFrac(bl, tl)) * cell;
      cellX -= 1;
      inEdge = 1;
    }
    rawLen++;
    if (cellX === startCx && cellY === startCy && inEdge === startInEdge) break;
  }

  if (rawLen < 12) return 0;

  // Ensure clockwise orientation in screen space (y-down: 3 o'clock -> 6 o'clock -> 9 o'clock)
  // so `buildOpenTopFromFused` walks cleanly along the lower hemisphere.
  let signedArea = 0;
  for (let i = 0; i < rawLen; i++) {
    const next = (i + 1) % rawLen;
    signedArea += FUSE_RAW_X[i] * FUSE_RAW_Y[next] - FUSE_RAW_X[next] * FUSE_RAW_Y[i];
  }
  if (signedArea < 0) {
    for (let i = 0, j = rawLen - 1; i < j; i++, j--) {
      const tx = FUSE_RAW_X[i];
      const ty = FUSE_RAW_Y[i];
      FUSE_RAW_X[i] = FUSE_RAW_X[j];
      FUSE_RAW_Y[i] = FUSE_RAW_Y[j];
      FUSE_RAW_X[j] = tx;
      FUSE_RAW_Y[j] = ty;
    }
  }

  let perimeter = 0;
  for (let i = 0; i < rawLen; i++) {
    const next = (i + 1) % rawLen;
    perimeter += Math.hypot(FUSE_RAW_X[next] - FUSE_RAW_X[i], FUSE_RAW_Y[next] - FUSE_RAW_Y[i]);
  }
  const stepDist = perimeter / FUSE_SMOOTH_POINTS;
  let smoothLen = 0;
  let accum = 0;
  let nextSample = 0;
  for (let i = 0; i < rawLen && smoothLen < FUSE_SMOOTH_POINTS; i++) {
    const next = (i + 1) % rawLen;
    const ax = FUSE_RAW_X[i];
    const ay = FUSE_RAW_Y[i];
    const dx = FUSE_RAW_X[next] - ax;
    const dy = FUSE_RAW_Y[next] - ay;
    const seg = Math.hypot(dx, dy);
    while (nextSample <= accum + seg && smoothLen < FUSE_SMOOTH_POINTS) {
      const t = seg > 1e-5 ? (nextSample - accum) / seg : 0;
      FUSE_SMOOTH_X[smoothLen] = ax + dx * t;
      FUSE_SMOOTH_Y[smoothLen] = ay + dy * t;
      projectZero(FUSE_SMOOTH_X, FUSE_SMOOTH_Y, smoothLen);
      smoothLen++;
      nextSample += stepDist;
    }
    accum += seg;
  }
  return smoothLen;
}

/**
 * Build an open-top clip path from the clockwise fused metaball contour, walking from the
 * right-midline point (~3 o'clock) through the entire lower hemisphere (including any pulled
 * metaball neck/droplet) to the left-midline point (~9 o'clock) and opening straight above the head.
 */
function buildOpenTopFromFused(
  n: number,
  centerX: number,
  centerY: number,
  topY: number,
  sidePad: number,
): string {
  // Find right-side anchor closest to 3 o'clock (x > 0, |y| minimal) and left-side anchor closest to 9 o'clock.
  let rightIdx = 0;
  let leftIdx = Math.floor(n / 2);
  let bestRight = Infinity;
  let bestLeft = Infinity;
  for (let i = 0; i < n; i++) {
    const lx = FUSE_SMOOTH_X[i];
    const ly = FUSE_SMOOTH_Y[i];
    if (lx > 0 && Math.abs(ly) < bestRight) {
      bestRight = Math.abs(ly);
      rightIdx = i;
    }
    if (lx < 0 && Math.abs(ly) < bestLeft) {
      bestLeft = Math.abs(ly);
      leftIdx = i;
    }
  }
  const steps = (leftIdx - rightIdx + n) % n;
  if (steps < 4) return '';

  const rx0 = centerX + FUSE_SMOOTH_X[rightIdx];
  const ry0 = centerY + FUSE_SMOOTH_Y[rightIdx];
  let d =
    `M ${(rx0 + sidePad).toFixed(2)} ${topY.toFixed(2)}` +
    ` L ${(rx0 + sidePad).toFixed(2)} ${ry0.toFixed(2)}` +
    ` L ${rx0.toFixed(2)} ${ry0.toFixed(2)}`;
  for (let k = 0; k < steps; k++) {
    const i0 = (rightIdx + k - 1 + n) % n;
    const i1 = (rightIdx + k) % n;
    const i2 = (rightIdx + k + 1) % n;
    const i3 = (rightIdx + k + 2) % n;
    const p0x = centerX + FUSE_SMOOTH_X[i0];
    const p0y = centerY + FUSE_SMOOTH_Y[i0];
    const p1x = centerX + FUSE_SMOOTH_X[i1];
    const p1y = centerY + FUSE_SMOOTH_Y[i1];
    const p2x = centerX + FUSE_SMOOTH_X[i2];
    const p2y = centerY + FUSE_SMOOTH_Y[i2];
    const p3x = centerX + FUSE_SMOOTH_X[i3];
    const p3y = centerY + FUSE_SMOOTH_Y[i3];
    const c1x = p1x + (p2x - p0x) / 6;
    const c1y = p1y + (p2y - p0y) / 6;
    const c2x = p2x - (p3x - p1x) / 6;
    const c2y = p2y - (p3y - p1y) / 6;
    d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)} ${c2x.toFixed(2)} ${c2y.toFixed(2)} ${p2x.toFixed(2)} ${p2y.toFixed(2)}`;
  }
  const lxEnd = centerX + FUSE_SMOOTH_X[leftIdx];
  const lyEnd = centerY + FUSE_SMOOTH_Y[leftIdx];
  d +=
    ` L ${(lxEnd - sidePad).toFixed(2)} ${lyEnd.toFixed(2)}` +
    ` L ${(lxEnd - sidePad).toFixed(2)} ${topY.toFixed(2)} Z`;
  return d;
}

/**
 * Build synchronized vector paths for the single-blob portrait:
 * - `haloPath`: closed solid cornflower ooey-gooey blob (or smooth metaball union when fusing) in `.haloSvg` coordinates.
 * - `haloClipPath`: identical closed cornflower contour translated into `.photo`'s local box so the raw-skeleton reveal
 *   replaces human photo pixels with solid `var(--color-accent)` cleanly inside the halo across Chromium, Firefox, and WebKit
 *   without ever spilling outside the halo edge.
 * - `photoPath`: open-top clip path in `.photo`'s local box (offset by `haloShift - photoShift`)
 *   whose lower half matches `haloPath` identically so Kashif's extended blazer fills seamlessly
 *   into the rolling bottom contour and pulled metaball neck with zero seam or photo blur.
 */
export function buildPortraitPaths(size: number, time: number, state: PortraitPathState) {
  const haloCenter = size / 2 + HALO_BLEED_PX;
  const clipCenterX = size * PHOTO_CENTER_X_RATIO + ((state.haloShiftX ?? 0) - (state.photoShiftX ?? 0));
  const clipCenterY = size * PHOTO_CENTER_Y_RATIO + ((state.haloShiftY ?? 0) - (state.photoShiftY ?? 0));
  const dropR = state.dropRadius ?? 0;

  if (dropR > 2.5 && state.dropOffsetX !== undefined && state.dropOffsetY !== undefined) {
    const dropRelX = state.dropOffsetX - (state.haloShiftX ?? 0);
    const dropRelY = state.dropOffsetY - (state.haloShiftY ?? 0);
    const count = extractFusedContour(size, time, state, dropRelX, dropRelY, dropR);
    if (count >= 16) {
      for (let i = 0; i < count; i++) {
        FUSE_RING[i].x = haloCenter + FUSE_SMOOTH_X[i];
        FUSE_RING[i].y = haloCenter + FUSE_SMOOTH_Y[i];
        FUSE_CLIP_RING[i].x = clipCenterX + FUSE_SMOOTH_X[i];
        FUSE_CLIP_RING[i].y = clipCenterY + FUSE_SMOOTH_Y[i];
      }
      const photoPath = buildOpenTopFromFused(count, clipCenterX, clipCenterY, -size, 80);
      if (photoPath) {
        return {
          haloPath: buildClosedBlobPath(count === FUSE_SMOOTH_POINTS ? FUSE_RING : FUSE_RING.slice(0, count)),
          haloClipPath: buildClosedBlobPath(count === FUSE_SMOOTH_POINTS ? FUSE_CLIP_RING : FUSE_CLIP_RING.slice(0, count)),
          photoPath,
        };
      }
    }
  }

  writeAnchorRing(size, time, state, haloCenter, haloCenter, SCRATCH_HALO, clipCenterX, clipCenterY, SCRATCH_CLIP);
  return {
    haloPath: buildClosedBlobPath(SCRATCH_HALO),
    haloClipPath: buildClosedBlobPath(SCRATCH_CLIP),
    photoPath: buildOpenTopClipPath(SCRATCH_CLIP, -size, 40),
  };
}

/**
 * Analytic metaball interaction solver pairing the single rolling ooey-gooey portrait blob with
 * a round cursor droplet fused via smooth-minimum SDF contour extraction.
 * Produces crisp peanut -> dumbbell -> hourglass -> separation necks without blurring the portrait.
 */
export function createPortraitPhysics() {
  let mode: PortraitMagnetMode = 'idle';
  let tethered = false;
  let lastTime = -1;

  let photoShiftX = 0;
  let photoShiftY = 0;
  let haloShiftX = 0;
  let haloShiftY = 0;
  let lobeAmp = 0;
  let lobeAngle = 0;
  let dotScale = 1;
  let dropletX = 0;
  let dropletY = 0;
  let dropletRadius = 0;
  let dropletInit = false;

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

    const hasPointer = px !== null && py !== null && freeMode;
    const dx = hasPointer ? px - cx : 0;
    const dy = hasPointer ? py - cy : 0;
    const dist = hasPointer ? Math.hypot(dx, dy) : Infinity;
    const ux = dist > 0.001 && Number.isFinite(dist) ? dx / dist : 1;
    const uy = dist > 0.001 && Number.isFinite(dist) ? dy / dist : 0;
    const pointerAngle = hasPointer ? Math.atan2(dy, dx) : lobeAngle;

    const liveHaloR = sampleHaloRadius(size, pointerAngle, time, {
      lobeAmp: 0, lobeAngle, rippleAmp: 0, rippleAngle,
    });
    const radialHaloShift = haloShiftX * ux + haloShiftY * uy;
    const liveRim = liveHaloR + radialHaloShift;
    const edgeGap = dist - liveRim;

    const outerGap = CONTACT_GAP_PX + PROXIMITY_RANGE_PX;
    const prevMode = mode;
    let escaped = false;

    if (!hasPointer) {
      if (tethered || prevMode === 'merged' || prevMode === 'bridge') {
        triggerRecoil(time, lobeAngle, -6);
        escaped = tethered || prevMode === 'merged';
      } else if (prevMode === 'attract' && lobeAmp > 0.5) {
        triggerRecoil(time, lobeAngle, 0);
      }
      tethered = false;
      dropletInit = false;
      mode = 'idle';
    } else if (tethered) {
      if (edgeGap > ESCAPE_GAP_PX) {
        tethered = false;
        escaped = true;
        mode = edgeGap <= outerGap ? 'attract' : 'idle';
        triggerRecoil(time, pointerAngle, -8.5);
      } else if (edgeGap <= DEEP_MERGE_GAP_PX) {
        mode = 'merged';
      } else {
        mode = 'bridge';
      }
    } else if (edgeGap <= DEEP_MERGE_GAP_PX) {
      tethered = true;
      mode = 'merged';
      recoilStart = -Infinity;
      if (prevMode !== 'merged') {
        rippleStart = time;
        rippleSeed = 6;
        rippleAngle = pointerAngle;
      }
    } else if (edgeGap <= CONTACT_GAP_PX) {
      tethered = true;
      if (prevMode !== 'bridge' && prevMode !== 'merged') {
        rippleStart = time;
        rippleSeed = 5.5;
        rippleAngle = pointerAngle;
      }
      mode = 'bridge';
      recoilStart = -Infinity;
    } else if (edgeGap <= outerGap) {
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
    // Gently nudge dot size (12px -> 13.8px) during outer approach, then pop to the 28px inverting orb on contact.
    const dotGrowT = hasPointer
      ? smoothstep((outerGap - edgeGap) / PROXIMITY_RANGE_PX)
      : 0;
    const nextDotScale = 1 + (PRE_MERGE_DOT_MAX_SCALE - 1) * dotGrowT;
    let targetDropX = hasPointer ? px : cx;
    let targetDropY = hasPointer ? py : cy;
    let targetDropR = 0;

    if (mode === 'attract' && hasPointer) {
      const w = smoothstep(1 - (edgeGap - CONTACT_GAP_PX) / PROXIMITY_RANGE_PX);
      const w2 = w * w;
      const pullMag = MAX_CURSOR_PULL_PX * w2;
      cursorPullX = -ux * pullMag;
      cursorPullY = -uy * pullMag;
      targetBodyX = ux * MAX_ATTRACT_BODY_PX * w2;
      targetBodyY = uy * MAX_ATTRACT_BODY_PX * w2;
      targetLobe = MAX_ATTRACT_LOBE_PX * w2;
      dropletInit = false;
    } else if (mode === 'merged' && hasPointer) {
      const pullMag = Math.min(dist * 0.14, MAX_MERGED_BODY_PX);
      targetBodyX = ux * pullMag;
      targetBodyY = uy * pullMag;
      targetLobe = 2;
      targetDropX = cx + ux * Math.max(0, liveRim - 26);
      targetDropY = cy + uy * Math.max(0, liveRim - 26);
      targetDropR = 0;
    } else if (mode === 'bridge' && hasPointer) {
      const span = ESCAPE_GAP_PX - DEEP_MERGE_GAP_PX;
      const pullOut = smoothstep((edgeGap - DEEP_MERGE_GAP_PX) / span);
      const depth = 1 - pullOut;

      const lag = prevMode === 'merged' || prevMode === 'bridge' ? 4 * pullOut : 9;
      const dropDist = Math.max(liveRim - 26, dist - lag);
      targetDropX = cx + ux * dropDist;
      targetDropY = cy + uy * dropDist;
      // Keep the Cornflower metaball droplet framing the popped 28px orb cleanly across the bridge, absorbing inside.
      targetDropR = CURSOR_DROPLET_RADIUS * smoothstep((edgeGap - DEEP_MERGE_GAP_PX) / -DEEP_MERGE_GAP_PX);

      const bodyPull = Math.min(dist * 0.14, MAX_MERGED_BODY_PX);
      targetBodyX = ux * bodyPull * (0.45 + 0.55 * depth);
      targetBodyY = uy * bodyPull * (0.45 + 0.55 * depth);
      targetLobe = 2 + (MAX_TETHER_LOBE_PX - 2) * Math.sin(Math.min(1, pullOut) * Math.PI * 0.92);
    }

    const inContact = mode === 'bridge' || mode === 'merged';
    const recoilProgress = (time - recoilStart) / RECOIL_MS;
    if (!inContact && recoilProgress >= 0 && recoilProgress < 1) {
      const decay = elasticDecay(recoilProgress, RECOIL_PERIOD);
      lobeAmp = targetLobe + recoilLobe * decay;
      lobeAngle = recoilAngle;
      photoShiftX = targetBodyX + recoilBodyX * decay;
      photoShiftY = targetBodyY + recoilBodyY * decay;
      const haloEase = fraction(0.18, frames);
      haloShiftX = approach(haloShiftX, photoShiftX, haloEase);
      haloShiftY = approach(haloShiftY, photoShiftY, haloEase);
    } else {
      const bodyEase = fraction(inContact ? 0.2 : 0.14, frames);
      const haloEase = fraction(inContact ? 0.14 : 0.11, frames);
      const lobeEase = fraction(mode === 'bridge' ? 0.24 : 0.18, frames);
      photoShiftX = approach(photoShiftX, targetBodyX, bodyEase);
      photoShiftY = approach(photoShiftY, targetBodyY, bodyEase);
      haloShiftX = approach(haloShiftX, targetBodyX * 1.15, haloEase);
      haloShiftY = approach(haloShiftY, targetBodyY * 1.15, haloEase);
      lobeAmp = approach(lobeAmp, targetLobe, lobeEase);
      if (hasPointer && mode !== 'idle') {
        if (lobeAmp < 0.25) {
          lobeAngle = pointerAngle;
        } else {
          lobeAngle += wrapAngleDiff(pointerAngle, lobeAngle) * fraction(0.24, frames);
        }
      }
    }

    const targetRadius = inContact ? PORTRAIT_ORB_RADIUS : PORTRAIT_FREE_RADIUS;
    dotScale = approach(dotScale, nextDotScale, fraction(0.36, frames), 0.01);

    if (mode === 'bridge') {
      if (!dropletInit || prevMode === 'attract' || prevMode === 'idle') {
        dropletX = targetDropX;
        dropletY = targetDropY;
        dropletRadius = prevMode === 'attract' ? CURSOR_DROPLET_RADIUS : targetDropR;
        dropletInit = true;
      } else {
        const follow = fraction(0.42, frames);
        dropletX = approach(dropletX, targetDropX, follow, 0.15);
        dropletY = approach(dropletY, targetDropY, follow, 0.15);
        dropletRadius = approach(dropletRadius, targetDropR, fraction(0.42, frames), 0.15);
      }
    } else if (mode === 'merged') {
      dropletX = approach(dropletX, targetDropX, fraction(0.38, frames), 0.2);
      dropletY = approach(dropletY, targetDropY, fraction(0.38, frames), 0.2);
      dropletRadius = approach(dropletRadius, 0, fraction(0.42, frames), 0.25);
      if (dropletRadius === 0) dropletInit = false;
    } else {
      dropletRadius = 0;
      dropletInit = false;
    }

    const rippleProgress = (time - rippleStart) / RIPPLE_MS;
    const rippleAmp = rippleProgress >= 0 && rippleProgress < 1
      ? rippleSeed * elasticDecay(rippleProgress, RIPPLE_PERIOD)
      : 0;

    const rimX = (escaped || prevMode === 'bridge') && dropletX ? dropletX : cx + ux * (liveRim + 44);
    const rimY = (escaped || prevMode === 'bridge') && dropletY ? dropletY : cy + uy * (liveRim + 44);

    const droplet: DropletSpec | null = (mode === 'bridge' || mode === 'merged') && hasPointer && dropletRadius > 0.5
      ? { x: dropletX, y: dropletY, radius: dropletRadius }
      : null;

    return {
      mode,
      cursorPullX,
      cursorPullY,
      rimX,
      rimY,
      targetRadius,
      dotScale,
      escaped,
      photoShiftX,
      photoShiftY,
      haloShiftX,
      haloShiftY,
      lobeAmp,
      lobeAngle,
      rippleAmp,
      rippleAngle,
      droplet,
    };
  }

  function release(time: number) {
    if (tethered || mode === 'merged' || mode === 'bridge' || lobeAmp > 0.5) {
      triggerRecoil(time, lobeAngle, tethered || mode === 'merged' ? -6 : 0);
    }
    tethered = false;
    mode = 'idle';
    dropletRadius = 0;
    dropletInit = false;
  }

  return { step, release };
}
