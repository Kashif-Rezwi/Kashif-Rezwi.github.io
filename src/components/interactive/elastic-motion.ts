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
export const FLUID_ORB_RADIUS = 14;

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
  /** Current morphed contour radius in CSS px. */
  radius: number;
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

function buildCirclePath(radius: number): string {
  const n = 16;
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n;
    SMOOTH_X[i] = FLUID_BOX_ORIGIN + radius * Math.cos(a);
    SMOOTH_Y[i] = FLUID_BOX_ORIGIN + radius * Math.sin(a);
  }
  return buildClosedPath(SMOOTH_X, SMOOTH_Y, n);
}

export const REST_FLUID_PATH = buildCirclePath(FLUID_BASE_RADIUS);
export const ORB_FLUID_PATH = buildCirclePath(FLUID_ORB_RADIUS);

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

function restPathFor(radius: number): string {
  if (Math.abs(radius - FLUID_BASE_RADIUS) < 0.05) return REST_FLUID_PATH;
  if (Math.abs(radius - FLUID_ORB_RADIUS) < 0.05) return ORB_FLUID_PATH;
  return buildCirclePath(radius);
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
  radius: number,
): string {
  if (spread < 0.45) return restPathFor(radius);

  const scale = radius / FLUID_BASE_RADIUS;
  const stretchBoost = 1 + 0.34 * Math.min(spread / (72 * Math.max(scale, 0.35)), 1);
  const totalStrength = radius * radius * stretchBoost;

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

  const pad = radius + 14;
  minX -= pad;
  minY -= pad;
  maxX += pad;
  maxY += pad;

  const spanX = maxX - minX;
  const spanY = maxY - minY;
  const minCell = Math.max(2.2, 4 * Math.min(scale, 1));
  const cell = Math.max(minCell, Math.max(spanX, spanY) / (GRID_LIMIT - 2));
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

  if (seedIx < 0) return restPathFor(radius);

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

  if (rawLen < 6) return restPathFor(radius);

  let perimeter = 0;
  for (let i = 0; i < rawLen; i++) {
    const next = (i + 1) % rawLen;
    perimeter += Math.hypot(RAW_X[next] - RAW_X[i], RAW_Y[next] - RAW_Y[i]);
  }
  const sampleGap = Math.max(6.5, 11 * Math.min(scale, 1));
  const targetCount = Math.max(16, Math.min(MAX_SMOOTH_POINTS, Math.round(perimeter / sampleGap)));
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

  if (smoothLen < 6) return restPathFor(radius);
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
  let currentRadius = FLUID_BASE_RADIUS;
  let radiusVel = 0;

  function reset(x: number, y: number, radius = currentRadius) {
    currentRadius = radius;
    radiusVel = 0;
    for (let i = 0; i < FLUID_NODE_COUNT; i++) {
      nodes[i].x = x;
      nodes[i].y = y;
      nodes[i].vx = 0;
      nodes[i].vy = 0;
    }
  }

  function step(
    targetX: number,
    targetY: number,
    dtMs: number,
    targetRadius = FLUID_BASE_RADIUS,
    radiusSpring = false,
  ): FluidSnapshot {
    const clampedDt = dtMs > 50 ? frameMs : Math.max(dtMs, 0);
    const subSteps = Math.max(1, Math.min(6, Math.round(clampedDt / subStepMs)));
    const h = clampedDt / subSteps / frameMs;

    if (radiusSpring) {
      for (let s = 0; s < subSteps; s++) {
        radiusVel = (radiusVel + (targetRadius - currentRadius) * 0.25 * h) * (0.72 ** h);
        currentRadius += radiusVel * h;
      }
      if (Math.abs(targetRadius - currentRadius) < 0.05 && Math.abs(radiusVel) < 0.05) {
        currentRadius = targetRadius;
        radiusVel = 0;
      }
    } else {
      radiusVel = 0;
      currentRadius = approach(currentRadius, targetRadius, fraction(0.26, clampedDt / frameMs), 0.05);
    }

    const segCap = MAX_SEG_LEN * (currentRadius / FLUID_BASE_RADIUS);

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
        if (d > segCap) {
          const pull = (d - segCap) / d;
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
    const radiusSettled = currentRadius === targetRadius && radiusVel === 0;
    const moving = headErr > 0.25 || spread > 0.35 || maxSpeed > 0.12 || !radiusSettled;
    if (!moving) {
      reset(targetX, targetY, targetRadius);
      cx = targetX;
      cy = targetY;
      spread = 0;
    }

    const path = buildFluidContourPath(nodes, cx, cy, spread, currentRadius);
    return { cx, cy, spread, radius: currentRadius, moving, path };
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
  compactOrb?: boolean;
}

const PORTRAIT_ORB_START = 6;
const TRAVEL_TRIGGER_PX = 44;
const TRAVEL_DOCK_PX = 28;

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
    strokeOpacity: 1,
    dotOpacity: 1,
    dotScale: 1,
    spread: 0,
    fluidActive: true,
    fluidPath: REST_FLUID_PATH,
  };
  let lastTime = now - frameMs;
  let wrapped = false;
  let merged = false;
  let bridged = false;
  let traveling = false;
  let travelTime = 0;
  let travelSpeed = 0;
  let guideX = x;
  let guideY = y;
  let waveSign = 1;

  function applyFluid(snap: FluidSnapshot) {
    pose.x = snap.cx;
    pose.y = snap.cy;
    pose.spread = snap.spread;
    pose.radius = snap.radius;
    pose.width = snap.radius * 2;
    pose.height = snap.radius * 2;
    pose.fluidPath = snap.path;
  }

  function advanceDot(targetScale: number, rate: number, frames: number, epsilon = 0.01) {
    pose.dotScale = approach(pose.dotScale, targetScale, fraction(rate, frames), epsilon);
    pose.dotOpacity = pose.dotScale > 0.04 ? 1 : 0;
  }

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

    if (traveling) {
      const dx = px - guideX;
      const dy = py - guideY;
      const rem = Math.hypot(dx, dy);
      const poseDist = Math.hypot(px - pose.x, py - pose.y);
      if (rem <= TRAVEL_DOCK_PX && poseDist <= TRAVEL_DOCK_PX) {
        traveling = false;
      } else {
        travelTime += dt;
        const desiredSpeed = Math.min(3600, 900 + rem * 2.4);
        travelSpeed = approach(travelSpeed, desiredSpeed, fraction(0.24, frames), 10);
        const stepDist = rem > 0 ? Math.min(rem, (travelSpeed * dt) / 1000) : 0;
        if (rem > 0) {
          guideX += (dx / rem) * stepDist;
          guideY += (dy / rem) * stepDist;
        }
        const ux = rem > 0 ? dx / rem : 1;
        const uy = rem > 0 ? dy / rem : 0;
        const swayEnv = Math.min(1, travelTime / 70) * Math.min(1, Math.max(0, rem / 180));
        const sway = Math.sin(travelTime * 0.017) * 22 * swayEnv * waveSign;
        pose.fluidActive = true;
        pose.opacity = 1;
        pose.strokeOpacity = approach(pose.strokeOpacity, 1, fraction(0.32, frames), 0.02);
        pose.pullX = approach(pose.pullX, 0, fraction(0.32, frames), 0.1);
        pose.pullY = approach(pose.pullY, 0, fraction(0.32, frames), 0.1);
        advanceDot(1, 0.36, frames);
        const snap = fluid.step(guideX - uy * sway, guideY + ux * sway, dt, FLUID_BASE_RADIUS);
        applyFluid(snap);
        return true;
      }
    }

    if (target) {
      merged = false;
      bridged = false;
      const dx = px - target.cx;
      const dy = py - target.cy;
      const pull = fraction(0.25, frames);
      if (target.compactOrb) {
        if (wrapped) {
          wrapped = false;
          const wrapRadius = Math.max(
            FLUID_ORB_RADIUS,
            Math.min(FLUID_BASE_RADIUS, (Math.min(pose.width, pose.height) - 8) / 2),
          );
          fluid.reset(pose.x, pose.y, wrapRadius);
        }
        pose.fluidActive = true;
        pose.opacity = 1;
        pose.strokeOpacity = approach(pose.strokeOpacity, 1, fraction(0.32, frames), 0.02);
        advanceDot(0, 0.45, frames, 0.03);
        const tx = target.magnetic ? limit(dx * 0.08, 3.5) : 0;
        const ty = target.magnetic ? limit(dy * 0.08, 2.5) : 0;
        pose.pullX = approach(pose.pullX, tx, pull);
        pose.pullY = approach(pose.pullY, ty, pull);
        const snap = fluid.step(px, py, dt, FLUID_ORB_RADIUS);
        applyFluid(snap);
        return (
          snap.moving ||
          pose.strokeOpacity !== 1 ||
          pose.dotScale > 0 ||
          pose.pullX !== tx ||
          pose.pullY !== ty
        );
      }
      wrapped = true;
      pose.fluidActive = false;
      pose.opacity = 1;
      pose.strokeOpacity = 1;
      advanceDot(0, 0.45, frames, 0.03);
      pose.spread = 0;
      const ease = fraction(0.2, frames);
      const tx = target.magnetic ? limit(dx * 0.35, 12) : 0;
      const ty = target.magnetic ? limit(dy * 0.35, 12) : 0;
      pose.pullX = approach(pose.pullX, tx, pull);
      pose.pullY = approach(pose.pullY, ty, pull);
      const cx = target.cx + pose.pullX + limit(dx * 0.12, 10);
      const cy = target.cy + pose.pullY + limit(dy * 0.12, 10);
      pose.x = approach(pose.x, cx, ease);
      pose.y = approach(pose.y, cy, ease);
      fluid.reset(pose.x, pose.y, FLUID_BASE_RADIUS);
      const width = target.width + 16;
      const height = target.height + 16;
      const radius = 12;
      pose.width = approach(pose.width, width, ease);
      pose.height = approach(pose.height, height, ease);
      pose.radius = approach(pose.radius, radius, ease);
      return (
        pose.x !== cx ||
        pose.y !== cy ||
        pose.dotScale > 0 ||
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
      fluid.reset(pose.x, pose.y, FLUID_BASE_RADIUS);
    }
    pose.fluidActive = true;

    if (magnet?.mode === 'merged') {
      const fromActiveOrb = merged || (bridged && pose.opacity > 0.02);
      if (!fromActiveOrb) {
        const startR = Math.max(
          PORTRAIT_ORB_START,
          Math.min(magnet.targetRadius, pose.dotScale * PORTRAIT_ORB_START),
        );
        pose.strokeOpacity = 0;
        fluid.reset(px, py, startR);
      }
      merged = true;
      bridged = false;
      pose.opacity = magnet.opacity;
      pose.dotOpacity = magnet.dotOpacity;
      pose.dotScale = magnet.dotScale;
      pose.strokeOpacity = approach(
        pose.strokeOpacity,
        magnet.strokeOpacity,
        fraction(0.32, frames),
        0.02,
      );
      const snap = fluid.step(px, py, dt, magnet.targetRadius, true);
      applyFluid(snap);
      return snap.moving || pose.strokeOpacity !== magnet.strokeOpacity || magnet.strokeOpacity < 1;
    }

    if (magnet?.mode === 'bridge') {
      const gx = px + magnet.pullX;
      const gy = py + magnet.pullY;
      const hadOrb = merged || (bridged && pose.opacity > 0.02);
      if (hadOrb) {
        const snap = fluid.step(px, py, dt, magnet.targetRadius, true);
        pose.strokeOpacity = approach(pose.strokeOpacity, 0, fraction(0.45, frames), 0.02);
        if (pose.strokeOpacity > 0.04 || Math.abs(snap.radius - magnet.targetRadius) > 0.9) {
          merged = false;
          bridged = true;
          pose.opacity = 1;
          pose.dotOpacity = 0;
          pose.dotScale = snap.radius / PORTRAIT_ORB_START;
          applyFluid(snap);
          return true;
        }
        pose.dotScale = snap.radius / PORTRAIT_ORB_START;
      }

      merged = false;
      bridged = true;
      pose.opacity = 0;
      pose.strokeOpacity = 0;
      pose.dotOpacity = magnet.dotOpacity;
      pose.dotScale = approach(pose.dotScale, magnet.dotScale, fraction(0.36, frames), 0.01);
      pose.x = gx;
      pose.y = gy;
      pose.spread = 0;
      pose.radius = FLUID_BASE_RADIUS;
      pose.width = FLUID_BASE_RADIUS * 2;
      pose.height = FLUID_BASE_RADIUS * 2;
      pose.fluidPath = REST_FLUID_PATH;
      fluid.reset(gx, gy, FLUID_BASE_RADIUS);
      return pose.dotScale !== magnet.dotScale;
    }

    const targetDotScale = magnet?.mode === 'attract' ? magnet.dotScale : 1;
    advanceDot(targetDotScale, 0.32, frames);
    const gx = magnet?.mode === 'attract' ? px + magnet.pullX : px;
    const gy = magnet?.mode === 'attract' ? py + magnet.pullY : py;

    if (merged || bridged || magnet?.escaped) {
      const ax = magnet ? magnet.rimX : pose.x;
      const ay = magnet ? magnet.rimY : pose.y;
      fluid.reset(ax, ay, merged && !bridged && !magnet?.escaped ? pose.radius : FLUID_BASE_RADIUS);
      pose.opacity = 1;
      pose.strokeOpacity = 1;
      merged = false;
      bridged = false;
    } else {
      pose.opacity = 1;
      pose.strokeOpacity = approach(pose.strokeOpacity, 1, fraction(0.32, frames), 0.02);
    }

    const snap = fluid.step(gx, gy, dt, FLUID_BASE_RADIUS);
    applyFluid(snap);
    return snap.moving || pose.strokeOpacity !== 1 || pose.dotScale !== targetDotScale;
  }

  function beginTravel(px: number, py: number) {
    if (Math.hypot(px - pose.x, py - pose.y) <= TRAVEL_TRIGGER_PX) return;
    if (wrapped || merged || bridged) {
      wrapped = false;
      merged = false;
      bridged = false;
      fluid.reset(pose.x, pose.y, Math.min(FLUID_BASE_RADIUS, Math.max(12, pose.radius)));
    }
    if (!traveling) {
      traveling = true;
      travelTime = 0;
      travelSpeed = 0;
      guideX = pose.x;
      guideY = pose.y;
    }
    waveSign = (px - guideX) * (py - guideY) >= 0 ? 1 : -1;
  }

  function isTraveling() {
    return traveling;
  }

  return { pose, fluid, advance, beginTravel, isTraveling };
}

export interface FocusTarget {
  cx: number;
  cy: number;
  width: number;
  height: number;
  radius?: number;
  pad?: number;
}

/** Smoothly glides the gooey focus wrapper across keyboard-focused elements without teleporting from (0, 0). */
export function createFocusMotion() {
  const pose = {
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    radius: 12,
    opacity: 0,
  };
  let lastTime = 0;

  function advance(target: FocusTarget | null, time: number) {
    const elapsed = lastTime ? time - lastTime : frameMs;
    const dt = elapsed > 120 ? frameMs : Math.max(elapsed, 0);
    const frames = dt / frameMs;
    lastTime = time;

    if (!target) {
      if (pose.opacity <= 0) return false;
      pose.opacity = approach(pose.opacity, 0, fraction(0.35, frames), 0.02);
      if (pose.opacity === 0) lastTime = 0;
      return pose.opacity > 0;
    }

    const pad = (target.pad ?? 8) * 2;
    const width = target.width + pad;
    const height = target.height + pad;
    const radius = target.radius ?? 12;

    if (pose.opacity <= 0.02) {
      pose.x = target.cx;
      pose.y = target.cy;
      pose.width = width * 0.9;
      pose.height = height * 0.9;
      pose.radius = radius;
    }

    const ease = fraction(0.36, frames);
    pose.opacity = approach(pose.opacity, 1, fraction(0.42, frames), 0.02);
    pose.x = approach(pose.x, target.cx, ease);
    pose.y = approach(pose.y, target.cy, ease);
    pose.width = approach(pose.width, width, ease);
    pose.height = approach(pose.height, height, ease);
    pose.radius = approach(pose.radius, radius, ease);

    const settled =
      pose.opacity === 1 &&
      pose.x === target.cx &&
      pose.y === target.cy &&
      pose.width === width &&
      pose.height === height &&
      pose.radius === radius;
    if (settled) lastTime = 0;
    return !settled;
  }

  function reset() {
    pose.opacity = 0;
    lastTime = 0;
  }

  return { pose, advance, reset };
}
