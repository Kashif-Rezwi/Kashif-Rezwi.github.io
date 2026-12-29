import type { CursorMagnetBias } from './cursor-magnet';

// Fractions are specified per 60 Hz frame. Preserve the same response on faster displays.
const frameMs = 1000 / 60;
const subStepMs = 1000 / 120; // 120 Hz internal fluid substeps for refresh-rate-independent spring physics.
const fraction = (amount: number, frames: number) => 1 - (1 - amount) ** frames;
const limit = (value: number, max: number) => Math.max(-max, Math.min(value, max));

export const FLUID_NODE_COUNT = 6;
export const FLUID_BOX_SIZE = 260;
export const FLUID_BOX_ORIGIN = FLUID_BOX_SIZE / 2;
export const FLUID_BASE_RADIUS = 24.5;

const MAX_SEG_LEN = 16.5;
const GRID_LIMIT = 30;
const MAX_RAW_STEPS = 420;
const MAX_SMOOTH_POINTS = 24;
const ISO_THRESHOLD = 1;

// Normalized mass distribution (sum === 1.00):
// Head (node 0) is slightly sleeker/pointier because it moves first; trailing belly (nodes 3..5) is wider/plumper.
const NODE_WEIGHTS = [0.09, 0.13, 0.17, 0.21, 0.22, 0.18] as const;

interface FluidNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface FluidSnapshot {
  /** Center of mass of the liquid body in viewport coordinates (CSS px). */
  cx: number;
  cy: number;
  /** Total arc length along the curved fluid spine (0 when settled at rest). */
  spread: number;
  /** True while the fluid nodes are still moving, bending, or wobbling. */
  moving: boolean;
  /** Closed C1 cubic Bézier SVG path in local [0..FLUID_BOX_SIZE] coordinates centered at (cx, cy). */
  path: string;
}

// Reusable flat typed scratch buffers -> zero heap object allocations per frame.
const FIELD = new Float32Array((GRID_LIMIT + 1) * (GRID_LIMIT + 1));
const RAW_X = new Float64Array(MAX_RAW_STEPS);
const RAW_Y = new Float64Array(MAX_RAW_STEPS);
const SMOOTH_X = new Float64Array(MAX_SMOOTH_POINTS);
const SMOOTH_Y = new Float64Array(MAX_SMOOTH_POINTS);
const LOCAL_X = new Float64Array(FLUID_NODE_COUNT);
const LOCAL_Y = new Float64Array(FLUID_NODE_COUNT);
const STRENGTHS = new Float64Array(FLUID_NODE_COUNT);

function buildClosedPath(xs: Float64Array, ys: Float64Array, n: number): string {
  if (n < 3) return '';
  let d = `M ${xs[0].toFixed(2)} ${ys[0].toFixed(2)}`;
  for (let i = 0; i < n; i++) {
    const i0 = (i - 1 + n) % n;
    const i2 = (i + 1) % n;
    const i3 = (i + 2) % n;
    const c1x = xs[i] + (xs[i2] - xs[i0]) / 6;
    const c1y = ys[i] + (ys[i2] - ys[i0]) / 6;
    const c2x = xs[i2] - (xs[i3] - xs[i]) / 6;
    const c2y = ys[i2] - (ys[i3] - ys[i]) / 6;
    d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)} ${c2x.toFixed(2)} ${c2y.toFixed(2)} ${xs[i2].toFixed(2)} ${ys[i2].toFixed(2)}`;
  }
  return `${d} Z`;
}

export const REST_FLUID_PATH = (() => {
  const n = 16;
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n;
    SMOOTH_X[i] = FLUID_BOX_ORIGIN + FLUID_BASE_RADIUS * Math.cos(a);
    SMOOTH_Y[i] = FLUID_BOX_ORIGIN + FLUID_BASE_RADIUS * Math.sin(a);
  }
  return buildClosedPath(SMOOTH_X, SMOOTH_Y, n);
})();

function evalField(x: number, y: number): number {
  let sum = 0;
  for (let i = 0; i < FLUID_NODE_COUNT; i++) {
    const dx = x - LOCAL_X[i];
    const dy = y - LOCAL_Y[i];
    sum += STRENGTHS[i] / (dx * dx + dy * dy + 1);
  }
  return sum;
}

/** One analytic Newton-Raphson projection step onto the exact F(x, y) = 1 isosurface, in place. */
function projectToIso(xs: Float64Array, ys: Float64Array, idx: number) {
  const px = xs[idx];
  const py = ys[idx];
  let f = 0;
  let fx = 0;
  let fy = 0;
  for (let i = 0; i < FLUID_NODE_COUNT; i++) {
    const dx = px - LOCAL_X[i];
    const dy = py - LOCAL_Y[i];
    const d2 = dx * dx + dy * dy + 1;
    const inv = STRENGTHS[i] / d2;
    f += inv;
    const g = (-2 * inv) / d2;
    fx += g * dx;
    fy += g * dy;
  }
  const gradSq = fx * fx + fy * fy;
  if (gradSq > 1e-8) {
    const step = Math.max(-4, Math.min(4, (f - ISO_THRESHOLD) / gradSq));
    xs[idx] = px - step * fx;
    ys[idx] = py - step * fy;
  }
}

function isoFrac(a: number, b: number) {
  const denom = b - a;
  return Math.abs(denom) > 1e-6 ? Math.max(0, Math.min(1, (ISO_THRESHOLD - a) / denom)) : 0.5;
}

/**
 * Extract the smooth closed metaball boundary around the curved 6-node liquid spine.
 * Tight-bbox Marching Squares + Newton-Raphson isosurface projection ensures tight circles,
 * S-curves, and 180° hairpins bend organically with zero kinks or self-intersection.
 */
function buildFluidContourPath(
  nodes: readonly FluidNode[],
  cx: number,
  cy: number,
  spread: number,
): string {
  if (spread < 0.45) return REST_FLUID_PATH;

  const stretchBoost = 1 + 0.34 * Math.min(spread / 72, 1);
  const totalStrength = FLUID_BASE_RADIUS * FLUID_BASE_RADIUS * stretchBoost;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (let i = 0; i < FLUID_NODE_COUNT; i++) {
    const lx = FLUID_BOX_ORIGIN + (nodes[i].x - cx);
    const ly = FLUID_BOX_ORIGIN + (nodes[i].y - cy);
    LOCAL_X[i] = lx;
    LOCAL_Y[i] = ly;
    STRENGTHS[i] = NODE_WEIGHTS[i] * totalStrength;
    if (lx < minX) minX = lx;
    if (ly < minY) minY = ly;
    if (lx > maxX) maxX = lx;
    if (ly > maxY) maxY = ly;
  }

  const pad = FLUID_BASE_RADIUS + 14;
  minX -= pad;
  minY -= pad;
  maxX += pad;
  maxY += pad;

  const spanX = maxX - minX;
  const spanY = maxY - minY;
  const cell = Math.max(4, Math.max(spanX, spanY) / (GRID_LIMIT - 2));
  const cols = Math.min(GRID_LIMIT, Math.ceil(spanX / cell) + 1);
  const rows = Math.min(GRID_LIMIT, Math.ceil(spanY / cell) + 1);
  const stride = cols + 1;

  let seedIx = -1;
  let seedIy = -1;
  for (let iy = 0; iy <= rows; iy++) {
    const py = minY + iy * cell;
    const rowOff = iy * stride;
    for (let ix = 0; ix <= cols; ix++) {
      const val = evalField(minX + ix * cell, py);
      FIELD[rowOff + ix] = val;
      if (seedIx < 0 && val >= ISO_THRESHOLD && ix > 0 && iy > 0) {
        seedIx = ix;
        seedIy = iy;
      }
    }
  }

  if (seedIx < 0) return REST_FLUID_PATH;

  const startCx = seedIx - 1;
  const startCy = seedIy - 1;
  const startInEdge = 2;
  let cellX = startCx;
  let cellY = startCy;
  let inEdge = startInEdge;
  let rawLen = 0;

  for (let steps = 0; steps < MAX_RAW_STEPS; steps++) {
    if (cellX < 0 || cellY < 0 || cellX >= cols || cellY >= rows) break;
    const r0 = cellY * stride;
    const r1 = r0 + stride;
    const tl = FIELD[r0 + cellX];
    const tr = FIELD[r0 + cellX + 1];
    const br = FIELD[r1 + cellX + 1];
    const bl = FIELD[r1 + cellX];
    const mask =
      (tl >= ISO_THRESHOLD ? 8 : 0) |
      (tr >= ISO_THRESHOLD ? 4 : 0) |
      (br >= ISO_THRESHOLD ? 2 : 0) |
      (bl >= ISO_THRESHOLD ? 1 : 0);

    let outEdge = -1;
    switch (mask) {
      case 1: case 9: case 13: outEdge = 2; break;
      case 2: case 3: case 11: outEdge = 1; break;
      case 4: case 6: case 7: outEdge = 0; break;
      case 8: case 12: case 14: outEdge = 3; break;
      case 5: {
        const center = evalField(minX + (cellX + 0.5) * cell, minY + (cellY + 0.5) * cell);
        outEdge = inEdge === 3 ? (center >= ISO_THRESHOLD ? 0 : 2) : (center >= ISO_THRESHOLD ? 2 : 0);
        break;
      }
      case 10: {
        const center = evalField(minX + (cellX + 0.5) * cell, minY + (cellY + 0.5) * cell);
        outEdge = inEdge === 0 ? (center >= ISO_THRESHOLD ? 1 : 3) : (center >= ISO_THRESHOLD ? 3 : 1);
        break;
      }
      default: break;
    }
    if (outEdge < 0) break;

    const x0 = minX + cellX * cell;
    const y0 = minY + cellY * cell;
    if (outEdge === 0) {
      RAW_X[rawLen] = x0 + isoFrac(tl, tr) * cell;
      RAW_Y[rawLen] = y0;
      cellY -= 1;
      inEdge = 2;
    } else if (outEdge === 1) {
      RAW_X[rawLen] = x0 + cell;
      RAW_Y[rawLen] = y0 + isoFrac(tr, br) * cell;
      cellX += 1;
      inEdge = 3;
    } else if (outEdge === 2) {
      RAW_X[rawLen] = x0 + (1 - isoFrac(br, bl)) * cell;
      RAW_Y[rawLen] = y0 + cell;
      cellY += 1;
      inEdge = 0;
    } else {
      RAW_X[rawLen] = x0;
      RAW_Y[rawLen] = y0 + (1 - isoFrac(bl, tl)) * cell;
      cellX -= 1;
      inEdge = 1;
    }
    projectToIso(RAW_X, RAW_Y, rawLen);
    rawLen++;

    if (cellX === startCx && cellY === startCy && inEdge === startInEdge) break;
  }

  if (rawLen < 6) return REST_FLUID_PATH;

  let perimeter = 0;
  for (let i = 0; i < rawLen; i++) {
    const next = (i + 1) % rawLen;
    perimeter += Math.hypot(RAW_X[next] - RAW_X[i], RAW_Y[next] - RAW_Y[i]);
  }
  const targetCount = Math.max(16, Math.min(MAX_SMOOTH_POINTS, Math.round(perimeter / 11)));
  const stepDist = perimeter / targetCount;

  let smoothLen = 0;
  let accum = 0;
  let nextSample = 0;
  for (let i = 0; i < rawLen && smoothLen < targetCount; i++) {
    const next = (i + 1) % rawLen;
    const ax = RAW_X[i];
    const ay = RAW_Y[i];
    const dx = RAW_X[next] - ax;
    const dy = RAW_Y[next] - ay;
    const seg = Math.hypot(dx, dy);
    while (nextSample <= accum + seg && smoothLen < targetCount) {
      const t = seg > 1e-5 ? (nextSample - accum) / seg : 0;
      SMOOTH_X[smoothLen] = ax + dx * t;
      SMOOTH_Y[smoothLen] = ay + dy * t;
      projectToIso(SMOOTH_X, SMOOTH_Y, smoothLen);
      smoothLen++;
      nextSample += stepDist;
    }
    accum += seg;
  }

  if (smoothLen < 6) return REST_FLUID_PATH;
  return buildClosedPath(SMOOTH_X, SMOOTH_Y, smoothLen);
}

/**
 * 6-node elastic spring-damper liquid spine solver.
 * Trailing nodes follow the pointer's real curved path with viscous inertia so the
 * metaball silhouette bends naturally around circles/arcs and sloshes on abrupt stops.
 */
export function createCursorFluid(initialX: number, initialY: number) {
  const nodes: FluidNode[] = Array.from({ length: FLUID_NODE_COUNT }, () => ({
    x: initialX,
    y: initialY,
    vx: 0,
    vy: 0,
  }));

  function reset(x: number, y: number) {
    for (let i = 0; i < FLUID_NODE_COUNT; i++) {
      nodes[i].x = x;
      nodes[i].y = y;
      nodes[i].vx = 0;
      nodes[i].vy = 0;
    }
  }

  function step(targetX: number, targetY: number, dtMs: number): FluidSnapshot {
    const clampedDt = dtMs > 50 ? frameMs : Math.max(dtMs, 0);
    const subSteps = Math.max(1, Math.min(6, Math.round(clampedDt / subStepMs)));
    const h = clampedDt / subSteps / frameMs;

    for (let s = 0; s < subSteps; s++) {
      const head = nodes[0];
      const dampHead = 0.66 ** h;
      head.vx = (head.vx + (targetX - head.x) * 0.28 * h) * dampHead;
      head.vy = (head.vy + (targetY - head.y) * 0.28 * h) * dampHead;
      head.x += head.vx * h;
      head.y += head.vy * h;

      for (let i = 1; i < FLUID_NODE_COUNT; i++) {
        const prev = nodes[i - 1];
        const cur = nodes[i];
        const k = 0.29 - i * 0.02;
        const damp = (0.65 + i * 0.012) ** h;
        cur.vx = (cur.vx + (prev.x - cur.x) * k * h) * damp;
        cur.vy = (cur.vy + (prev.y - cur.y) * k * h) * damp;
        cur.x += cur.vx * h;
        cur.y += cur.vy * h;

        const dx = cur.x - prev.x;
        const dy = cur.y - prev.y;
        const d = Math.hypot(dx, dy);
        if (d > MAX_SEG_LEN) {
          const pull = (d - MAX_SEG_LEN) / d;
          cur.x -= dx * pull;
          cur.y -= dy * pull;
          cur.vx *= 0.88;
          cur.vy *= 0.88;
        }
      }
    }

    let cx = 0;
    let cy = 0;
    let spread = 0;
    let maxSpeed = 0;
    for (let i = 0; i < FLUID_NODE_COUNT; i++) {
      const n = nodes[i];
      cx += n.x * NODE_WEIGHTS[i];
      cy += n.y * NODE_WEIGHTS[i];
      const sp = Math.hypot(n.vx, n.vy);
      if (sp > maxSpeed) maxSpeed = sp;
      if (i > 0) {
        spread += Math.hypot(n.x - nodes[i - 1].x, n.y - nodes[i - 1].y);
      }
    }

    const headErr = Math.hypot(targetX - nodes[0].x, targetY - nodes[0].y);
    const moving = headErr > 0.25 || spread > 0.35 || maxSpeed > 0.12;
    if (!moving) {
      reset(targetX, targetY);
      cx = targetX;
      cy = targetY;
      spread = 0;
    }

    const path = buildFluidContourPath(nodes, cx, cy, spread);
    return { cx, cy, spread, moving, path };
  }

  return { nodes, reset, step };
}

function approach(from: number, to: number, amount: number, epsilon = 0.1) {
  const next = from + (to - from) * amount;
  return Math.abs(to - next) < epsilon ? to : next;
}

// Remaining fraction of an amplitude-one elastic tween, including its overshoot.
export function elasticTail(progress: number, period: number) {
  return progress >= 1 ? 0 : 2 ** (-10 * progress) * Math.cos(2 * Math.PI * progress / period);
}

export interface CursorTarget {
  cx: number;
  cy: number;
  width: number;
  height: number;
  magnetic: boolean;
}

export function createCursorMotion(x: number, y: number, now: number) {
  const fluid = createCursorFluid(x, y);
  const pose = {
    x,
    y,
    width: 50,
    height: 50,
    radius: 25,
    pullX: 0,
    pullY: 0,
    opacity: 1,
    tint: 0,
    spread: 0,
    fluidActive: true,
    fluidPath: REST_FLUID_PATH,
  };
  let lastTime = now - frameMs;
  let wrapped = false;
  let merged = false;
  let bridged = false;

  function advance(
    px: number,
    py: number,
    time: number,
    target: CursorTarget | null,
    magnet: CursorMagnetBias | null = null,
  ) {
    // After sleeping, start with one frame rather than interpolating across the idle gap.
    const elapsed = time - lastTime;
    const dt = elapsed > 50 ? frameMs : Math.max(elapsed, 0);
    const frames = dt / frameMs;
    lastTime = time;

    if (target) {
      wrapped = true;
      merged = false;
      bridged = false;
      pose.fluidActive = false;
      pose.opacity = 1;
      pose.tint = 0;
      pose.spread = 0;
      const ease = fraction(0.2, frames);
      const dx = px - target.cx;
      const dy = py - target.cy;
      const pull = fraction(0.25, frames);
      const tx = target.magnetic ? limit(dx * 0.35, 12) : 0;
      const ty = target.magnetic ? limit(dy * 0.35, 12) : 0;
      pose.pullX = approach(pose.pullX, tx, pull);
      pose.pullY = approach(pose.pullY, ty, pull);
      const cx = target.cx + pose.pullX + limit(dx * 0.12, 10);
      const cy = target.cy + pose.pullY + limit(dy * 0.12, 10);
      pose.x = approach(pose.x, cx, ease);
      pose.y = approach(pose.y, cy, ease);
      fluid.reset(pose.x, pose.y);
      const width = target.width + 16;
      const height = target.height + 16;
      const radius = 12;
      pose.width = approach(pose.width, width, ease);
      pose.height = approach(pose.height, height, ease);
      pose.radius = approach(pose.radius, radius, ease);
      return (
        pose.x !== cx ||
        pose.y !== cy ||
        pose.pullX !== tx ||
        pose.pullY !== ty ||
        pose.width !== width ||
        pose.height !== height ||
        pose.radius !== radius
      );
    }

    if (wrapped) {
      wrapped = false;
      pose.width = 50;
      pose.height = 50;
      pose.radius = 25;
      fluid.reset(pose.x, pose.y);
    }
    pose.fluidActive = true;

    if (magnet?.mode === 'merged') {
      merged = true;
      bridged = false;
      const absorb = fraction(0.34, frames);
      pose.x = approach(pose.x, magnet.rimX, absorb);
      pose.y = approach(pose.y, magnet.rimY, absorb);
      pose.opacity = approach(pose.opacity, 0, fraction(0.32, frames), 0.015);
      pose.tint = approach(pose.tint, 1, fraction(0.35, frames), 0.01);
      pose.spread = 0;
      pose.fluidPath = REST_FLUID_PATH;
      fluid.reset(pose.x, pose.y);
      return pose.opacity > 0;
    }

    if (magnet?.mode === 'bridge') {
      const gx = px + magnet.pullX;
      const gy = py + magnet.pullY;
      merged = false;
      bridged = true;
      pose.x = gx;
      pose.y = gy;
      pose.opacity = magnet.opacity;
      pose.tint = magnet.tint;
      pose.spread = 0;
      pose.fluidPath = REST_FLUID_PATH;
      fluid.reset(gx, gy);
      return pose.opacity > 0;
    }

    const gx = magnet?.mode === 'attract' ? px + magnet.pullX : px;
    const gy = magnet?.mode === 'attract' ? py + magnet.pullY : py;
    const targetTint = magnet?.mode === 'attract' ? magnet.tint : 0;

    if (merged || bridged || magnet?.escaped) {
      const ax = magnet ? magnet.rimX : pose.x;
      const ay = magnet ? magnet.rimY : pose.y;
      fluid.reset(ax, ay);
      pose.opacity = 1;
      pose.tint = 1;
      merged = false;
      bridged = false;
    } else {
      pose.opacity = approach(pose.opacity, 1, fraction(0.38, frames), 0.02);
      pose.tint = approach(pose.tint, targetTint, fraction(targetTint > pose.tint ? 0.34 : 0.14, frames), 0.01);
    }

    const snap = fluid.step(gx, gy, dt);
    pose.x = snap.cx;
    pose.y = snap.cy;
    pose.spread = snap.spread;
    pose.fluidPath = snap.path;
    return snap.moving || pose.opacity !== 1 || pose.tint !== targetTint;
  }

  return { pose, fluid, advance };
}
