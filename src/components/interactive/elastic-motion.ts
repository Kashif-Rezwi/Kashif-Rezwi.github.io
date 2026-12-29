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

/**
 * Intersect the ray from an interior viewport point `(insideX, insideY)` toward an off-screen point
 * `(outsideX, outsideY)` against the viewport expanded by `margin` px on all four edges.
 */
export function projectToViewportEdge(
  insideX: number,
  insideY: number,
  outsideX: number,
  outsideY: number,
  vw: number,
  vh: number,
  margin: number,
): { x: number; y: number } {
  const dx = outsideX - insideX;
  const dy = outsideY - insideY;
  let tMin = 1;
  if (dx < -1e-3) {
    const t = (-margin - insideX) / dx;
    if (t >= 0 && t < tMin) tMin = t;
  } else if (dx > 1e-3) {
    const t = (vw + margin - insideX) / dx;
    if (t >= 0 && t < tMin) tMin = t;
  }
  if (dy < -1e-3) {
    const t = (-margin - insideY) / dy;
    if (t >= 0 && t < tMin) tMin = t;
  } else if (dy > 1e-3) {
    const t = (vh + margin - insideY) / dy;
    if (t >= 0 && t < tMin) tMin = t;
  }
  return {
    x: insideX + dx * tMin,
    y: insideY + dy * tMin,
  };
}

/**
 * Intersect the ray from `(cx, cy)` toward `(targetX, targetY)` with the rectangle
 * `[cx - halfW, cx + halfW] × [cy - halfH, cy + halfH]` so a budding droplet spawns right on the rim.
 */
export function projectToRectEdge(
  cx: number,
  cy: number,
  halfW: number,
  halfH: number,
  targetX: number,
  targetY: number,
): { x: number; y: number } {
  const dx = targetX - cx;
  const dy = targetY - cy;
  if (Math.abs(dx) < 1e-3 && Math.abs(dy) < 1e-3) return { x: cx, y: cy };
  const tx = Math.abs(dx) > 1e-3 ? halfW / Math.abs(dx) : Infinity;
  const ty = Math.abs(dy) > 1e-3 ? halfH / Math.abs(dy) : Infinity;
  const t = Math.min(1, tx, ty);
  return { x: cx + dx * t, y: cy + dy * t };
}

/** Euclidean gap from `(px, py)` to the exterior of rectangle `(cx, cy, halfW, halfH)` (0 when touching/inside). */
export function distanceToRect(
  px: number,
  py: number,
  cx: number,
  cy: number,
  halfW: number,
  halfH: number,
): number {
  const dx = Math.max(0, Math.abs(px - cx) - halfW);
  const dy = Math.max(0, Math.abs(py - cy) - halfH);
  return Math.hypot(dx, dy);
}

/**
 * Smooth virtual-pointer guide for swimming the cursor gooey back home toward a sanctuary
 * (portrait blob, active Focus Gooey, or the hidden pocket behind the top navbar).
 */
export function createReturnSwim() {
  let vx = 0;
  let vy = 0;
  let elapsedMs = 0;
  let speed = 0;
  let lastTime = 0;
  let waveSign = 1;
  let hasWay = false;
  let wayX = 0;
  let wayY = 0;
  const out = { x: 0, y: 0, vx: 0, vy: 0, rem: 0, hasWaypoint: false };

  function start(
    startX: number,
    startY: number,
    homeX: number,
    homeY: number,
    now: number,
    waypoint?: { x: number; y: number },
  ) {
    vx = startX;
    vy = startY;
    elapsedMs = 0;
    speed = 0;
    lastTime = now;
    if (waypoint) {
      hasWay = true;
      wayX = waypoint.x;
      wayY = waypoint.y;
    } else {
      hasWay = false;
    }
    waveSign = (homeX - startX) * (homeY - startY) >= 0 ? 1 : -1;
  }

  function step(
    goalX: number,
    goalY: number,
    homeX: number,
    homeY: number,
    homeRadius: number,
    contactGap: number,
    inView: boolean,
    time: number,
    poseY?: number,
  ) {
    const rawDt = lastTime ? time - lastTime : frameMs;
    const dt = rawDt > 50 ? frameMs : Math.max(rawDt, 0);
    lastTime = time;
    elapsedMs += dt;

    if (hasWay) {
      const wRem = Math.hypot(wayX - vx, wayY - vy);
      const clearedY = poseY === undefined ? vy >= wayY - 10 : poseY >= wayY - 12;
      if (wRem <= 16 && clearedY) {
        hasWay = false;
      }
    }

    const legX = hasWay ? wayX : goalX;
    const legY = hasWay ? wayY : goalY;
    const dx = legX - vx;
    const dy = legY - vy;
    const rem = Math.hypot(dx, dy);
    const distCenter = Math.hypot(vx - homeX, vy - homeY);
    const nearRim = !hasWay && inView && distCenter <= homeRadius + contactGap + 12;
    const desiredSpeed = hasWay ? 1150 : nearRim ? 380 : Math.min(2600, 780 + rem * 2.0);
    speed += (desiredSpeed - speed) * fraction(0.24, dt / frameMs);
    const distStep = rem > 0 ? Math.min(rem, (speed * dt) / 1000) : 0;
    const ux = rem > 0 ? dx / rem : 1;
    const uy = rem > 0 ? dy / rem : 0;
    vx += ux * distStep;
    vy += uy * distStep;
    const swayEnv = hasWay
      ? 0
      : inView
        ? Math.min(1, elapsedMs / 70) *
          Math.min(1, Math.max(0, (distCenter - (homeRadius + contactGap + 20)) / 180))
        : Math.min(1, elapsedMs / 70) * Math.min(1, Math.max(0, rem / 160));
    const sway = Math.sin(elapsedMs * 0.015) * 20 * swayEnv * waveSign;
    out.x = vx - uy * sway;
    out.y = vy + ux * sway;
    out.vx = vx;
    out.vy = vy;
    out.rem = hasWay ? Infinity : Math.hypot(goalX - vx, goalY - vy);
    out.hasWaypoint = hasWay;
    return out;
  }

  function hasWaypoint() {
    return hasWay;
  }

  return { start, step, hasWaypoint };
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
    strokeOpacity: 1,
    dotOpacity: 1,
    dotScale: 1,
    spread: 0,
    fluidActive: true,
    fluidPath: REST_FLUID_PATH,
    /** Contracting outer border radius (> 0 while shrinking inward to become compactOrb's border). */
    convergeBorderRadius: 0,
  };
  const guide = { x, y };
  let lastTime = now - frameMs;
  let wrapped = false;
  let compactOrb = false;
  let inPortrait = false;
  let traveling = false;
  let leavingPortrait = false;
  let hasWay = false;
  let wayX = 0;
  let wayY = 0;
  let convergeBorder = 0;
  let travelTime = 0;
  let travelSpeed = 0;
  let guideX = x;
  let guideY = y;
  let waveSign = 1;

  function clearConvergeBorder() {
    convergeBorder = 0;
    pose.convergeBorderRadius = 0;
  }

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
    radiusOverride?: number,
  ) {
    // After sleeping, start with one frame rather than interpolating across the idle gap.
    const elapsed = time - lastTime;
    const dt = elapsed > 50 ? frameMs : Math.max(elapsed, 0);
    const frames = dt / frameMs;
    lastTime = time;

    if (traveling) {
      clearConvergeBorder();
      compactOrb = false;
      if (hasWay) {
        const wRem = Math.hypot(wayX - guideX, wayY - guideY);
        if (wRem <= 16 && pose.y >= wayY - 12) {
          hasWay = false;
          if (leavingPortrait) {
            // Once clear below the navbar lip, cleanly detach from an overlapping portrait to climb onto the navbar.
            leavingPortrait = false;
            inPortrait = false;
            guideX = pose.x;
            guideY = pose.y;
          }
        }
      }

      const legX = hasWay ? wayX : px;
      const legY = hasWay ? wayY : py;

      if (leavingPortrait) {
        const dx = legX - guideX;
        const dy = legY - guideY;
        const rem = Math.hypot(dx, dy);
        if (!magnet || magnet.escaped || (magnet.mode !== 'merged' && magnet.mode !== 'bridge')) {
          leavingPortrait = false;
          inPortrait = false;
          if (magnet) {
            guideX = magnet.rimX;
            guideY = magnet.rimY;
            fluid.reset(magnet.rimX, magnet.rimY, FLUID_BASE_RADIUS);
          } else {
            guideX = pose.x;
            guideY = pose.y;
          }
          pose.strokeOpacity = 1;
        } else {
          // Glide across the portrait rim so the Cornflower metaball neck stretches visibly before snapping off.
          const exitSpeed = Math.min(920, 480 + rem * 0.45);
          const stepDist = rem > 0 ? Math.min(rem, (exitSpeed * dt) / 1000) : 0;
          if (rem > 0) {
            guideX += (dx / rem) * stepDist;
            guideY += (dy / rem) * stepDist;
          }
          pose.fluidActive = true;
          pose.strokeOpacity = approach(pose.strokeOpacity, 1, fraction(0.32, frames), 0.02);
          pose.pullX = approach(pose.pullX, 0, fraction(0.32, frames), 0.1);
          pose.pullY = approach(pose.pullY, 0, fraction(0.32, frames), 0.1);
          // Show the pointer dot immediately at the user's real cursor while the gooey detaches from the portrait.
          advanceDot(1, 0.55, frames);
          const snap = fluid.step(guideX, guideY, dt, FLUID_ORB_RADIUS);
          applyFluid(snap);
          if (!hasWay && rem <= TRAVEL_DOCK_PX) {
            leavingPortrait = false;
            traveling = false;
          }
          return true;
        }
      }

      const dx = legX - guideX;
      const dy = legY - guideY;
      const rem = Math.hypot(dx, dy);
      const poseDist = Math.hypot(px - pose.x, py - pose.y);
      if (!hasWay && rem <= TRAVEL_DOCK_PX && poseDist <= TRAVEL_DOCK_PX) {
        traveling = false;
      } else {
        travelTime += dt;
        const desiredSpeed = hasWay ? 1250 : Math.min(3600, 900 + rem * 2.4);
        travelSpeed = approach(travelSpeed, desiredSpeed, fraction(0.24, frames), 10);
        const stepDist = rem > 0 ? Math.min(rem, (travelSpeed * dt) / 1000) : 0;
        if (rem > 0) {
          guideX += (dx / rem) * stepDist;
          guideY += (dy / rem) * stepDist;
        }
        const ux = rem > 0 ? dx / rem : 1;
        const uy = rem > 0 ? dy / rem : 0;
        const swayEnv = hasWay
          ? 0
          : Math.min(1, travelTime / 70) * Math.min(1, Math.max(0, rem / 180));
        const sway = Math.sin(travelTime * 0.017) * 22 * swayEnv * waveSign;
        pose.fluidActive = true;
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
      inPortrait = false;
      const dx = px - target.cx;
      const dy = py - target.cy;
      const pull = fraction(0.25, frames);
      if (target.compactOrb) {
        if (!compactOrb) {
          // Outer gooey border contracts smoothly inward to become the 28px orb's border
          // while the inner dot smoothly grows outward from 12px to fill the 28px inverting orb.
          const startOuter = wrapped
            ? Math.max(FLUID_ORB_RADIUS, Math.min(FLUID_BASE_RADIUS, Math.min(pose.width, pose.height) / 2))
            : Math.max(FLUID_ORB_RADIUS, Math.min(FLUID_BASE_RADIUS, pose.radius));
          const startDot = wrapped
            ? PORTRAIT_ORB_START
            : Math.max(PORTRAIT_ORB_START, Math.min(FLUID_ORB_RADIUS, pose.dotScale * PORTRAIT_ORB_START));
          wrapped = false;
          convergeBorder = startOuter > FLUID_ORB_RADIUS + 0.5 ? startOuter : 0;
          fluid.reset(px, py, startDot);
        }
        compactOrb = true;
        pose.fluidActive = true;
        pose.dotOpacity = 0;
        pose.dotScale = 0;
        const tx = target.magnetic ? limit(dx * 0.08, 3.5) : 0;
        const ty = target.magnetic ? limit(dy * 0.08, 2.5) : 0;
        pose.pullX = approach(pose.pullX, tx, pull);
        pose.pullY = approach(pose.pullY, ty, pull);
        const snap = fluid.step(px, py, dt, FLUID_ORB_RADIUS, false);
        applyFluid(snap);
        if (convergeBorder > 0) {
          convergeBorder = approach(convergeBorder, FLUID_ORB_RADIUS, fraction(0.24, frames), 0.15);
          if (convergeBorder <= Math.max(FLUID_ORB_RADIUS, snap.radius) + 0.35) {
            clearConvergeBorder();
            pose.strokeOpacity = 1;
          } else {
            pose.convergeBorderRadius = convergeBorder;
            pose.strokeOpacity = 0;
          }
        } else {
          pose.strokeOpacity = approach(pose.strokeOpacity, 1, fraction(0.32, frames), 0.02);
        }
        return (
          snap.moving ||
          convergeBorder > 0 ||
          pose.strokeOpacity !== 1 ||
          pose.pullX !== tx ||
          pose.pullY !== ty
        );
      }
      compactOrb = false;
      clearConvergeBorder();
      wrapped = true;
      pose.fluidActive = false;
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

    compactOrb = false;
    clearConvergeBorder();
    if (wrapped) {
      wrapped = false;
      pose.width = 50;
      pose.height = 50;
      pose.radius = 25;
      fluid.reset(pose.x, pose.y, FLUID_BASE_RADIUS);
    }
    pose.fluidActive = true;

    if (magnet?.mode === 'bridge' || magnet?.mode === 'merged') {
      if (!inPortrait) {
        // The instant the outer gooey touches the profile gooey, pop the inner dot seamlessly into the 28px inverting orb.
        const startR = Math.max(
          PORTRAIT_ORB_START,
          Math.min(magnet.targetRadius, pose.dotScale * PORTRAIT_ORB_START),
        );
        pose.strokeOpacity = 0;
        fluid.reset(px, py, startR);
      }
      inPortrait = true;
      pose.dotOpacity = 0;
      pose.dotScale = magnet.dotScale;
      pose.strokeOpacity = approach(pose.strokeOpacity, 1, fraction(0.32, frames), 0.02);
      const snap = fluid.step(px, py, dt, magnet.targetRadius, true);
      applyFluid(snap);
      return snap.moving || pose.strokeOpacity !== 1;
    }

    const baseRadius = radiusOverride ?? FLUID_BASE_RADIUS;
    const targetDotScale =
      radiusOverride !== undefined && radiusOverride < 18
        ? 0
        : magnet?.mode === 'attract'
          ? magnet.dotScale
          : 1;
    const gx = magnet?.mode === 'attract' ? px + magnet.pullX : px;
    const gy = magnet?.mode === 'attract' ? py + magnet.pullY : py;

    if (inPortrait || magnet?.escaped) {
      const ax = magnet ? magnet.rimX : pose.x;
      const ay = magnet ? magnet.rimY : pose.y;
      // Seamless release: the 28px orb hands off to the center dot and deflates smoothly to 12px
      // while the 50px monochrome outer fluid seamlessly replaces the released Cornflower droplet.
      pose.dotScale = Math.max(targetDotScale, pose.radius / PORTRAIT_ORB_START);
      pose.dotOpacity = 1;
      fluid.reset(ax, ay, baseRadius);
      pose.strokeOpacity = 1;
      inPortrait = false;
    } else {
      pose.strokeOpacity = approach(pose.strokeOpacity, 1, fraction(0.32, frames), 0.02);
    }
    advanceDot(targetDotScale, 0.30, frames);

    const snap = fluid.step(gx, gy, dt, baseRadius);
    applyFluid(snap);
    return snap.moving || pose.strokeOpacity !== 1 || pose.dotScale !== targetDotScale;
  }

  function seedWrapped(cx: number, cy: number, width: number, height: number, radius: number) {
    wrapped = true;
    compactOrb = false;
    inPortrait = false;
    traveling = false;
    leavingPortrait = false;
    hasWay = false;
    clearConvergeBorder();
    fluid.reset(cx, cy, FLUID_BASE_RADIUS);
    pose.x = cx;
    pose.y = cy;
    pose.width = width;
    pose.height = height;
    pose.radius = radius;
    pose.pullX = 0;
    pose.pullY = 0;
    pose.strokeOpacity = 1;
    pose.dotOpacity = 0;
    pose.dotScale = 0;
    pose.spread = 0;
    pose.fluidActive = false;
  }

  function seedPortraitOrb(sx: number, sy: number) {
    wrapped = false;
    compactOrb = false;
    inPortrait = true;
    traveling = false;
    leavingPortrait = false;
    hasWay = false;
    clearConvergeBorder();
    fluid.reset(sx, sy, FLUID_ORB_RADIUS);
    pose.x = sx;
    pose.y = sy;
    pose.width = FLUID_ORB_RADIUS * 2;
    pose.height = FLUID_ORB_RADIUS * 2;
    pose.radius = FLUID_ORB_RADIUS;
    pose.pullX = 0;
    pose.pullY = 0;
    pose.strokeOpacity = 1;
    pose.dotOpacity = 0;
    pose.dotScale = 0;
    pose.spread = 0;
    pose.fluidActive = true;
    pose.fluidPath = ORB_FLUID_PATH;
  }

  function seedFluid(sx: number, sy: number, radius: number) {
    wrapped = false;
    compactOrb = false;
    inPortrait = false;
    traveling = false;
    leavingPortrait = false;
    hasWay = false;
    clearConvergeBorder();
    fluid.reset(sx, sy, radius);
    pose.x = sx;
    pose.y = sy;
    pose.width = radius * 2;
    pose.height = radius * 2;
    pose.radius = radius;
    pose.pullX = 0;
    pose.pullY = 0;
    pose.strokeOpacity = 1;
    pose.spread = 0;
    pose.fluidActive = true;
  }

  function setFluidRadius(radius: number) {
    fluid.reset(pose.x, pose.y, radius);
    pose.radius = radius;
    pose.width = radius * 2;
    pose.height = radius * 2;
  }

  function beginTravel(
    px: number,
    py: number,
    waypoint?: { x: number; y: number },
    startRadius?: number,
    force = false,
  ) {
    if (!force && !waypoint && Math.hypot(px - pose.x, py - pose.y) <= TRAVEL_TRIGGER_PX) {
      if (startRadius !== undefined) setFluidRadius(startRadius);
      return;
    }
    clearConvergeBorder();
    compactOrb = false;
    const fromPortrait = inPortrait;
    if (wrapped) {
      wrapped = false;
      setFluidRadius(startRadius ?? Math.min(FLUID_BASE_RADIUS, Math.max(12, pose.radius)));
    } else if (startRadius !== undefined) {
      setFluidRadius(startRadius);
    }
    if (!traveling) {
      traveling = true;
      leavingPortrait = fromPortrait;
      travelTime = 0;
      travelSpeed = 0;
      guideX = pose.x;
      guideY = pose.y;
    }
    if (waypoint) {
      hasWay = true;
      wayX = waypoint.x;
      wayY = waypoint.y;
    } else {
      hasWay = false;
    }
    waveSign = (px - guideX) * (py - guideY) >= 0 ? 1 : -1;
  }

  function isTraveling() {
    return traveling;
  }

  function isLeavingPortrait() {
    return traveling && leavingPortrait;
  }

  function hasTravelWaypoint() {
    return traveling && hasWay;
  }

  function getGuide() {
    guide.x = guideX;
    guide.y = guideY;
    return guide;
  }

  return {
    pose,
    fluid,
    advance,
    seedFluid,
    seedWrapped,
    seedPortraitOrb,
    beginTravel,
    isTraveling,
    isLeavingPortrait,
    hasTravelWaypoint,
    getGuide,
  };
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
    scale: 1,
  };
  let lastTime = 0;
  let scaleVel = 0;

  function pulse(strength: number) {
    pose.scale = Math.max(0.88, Math.min(1.14, pose.scale + strength * 0.45));
    scaleVel += strength * 0.85;
  }

  function advance(target: FocusTarget | null, time: number) {
    const elapsed = lastTime ? time - lastTime : frameMs;
    const dt = elapsed > 120 ? frameMs : Math.max(elapsed, 0);
    const frames = dt / frameMs;
    lastTime = time;

    if (!target) {
      scaleVel = 0;
      pose.scale = 1;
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
      pose.scale = 1;
      scaleVel = 0;
    }

    if (pose.scale !== 1 || scaleVel !== 0) {
      const subSteps = Math.max(1, Math.min(6, Math.round(dt / subStepMs)));
      const h = dt / subSteps / frameMs;
      for (let s = 0; s < subSteps; s++) {
        scaleVel = (scaleVel + (1 - pose.scale) * 0.24 * h) * (0.72 ** h);
        pose.scale += scaleVel * h;
      }
      if (Math.abs(1 - pose.scale) < 0.001 && Math.abs(scaleVel) < 0.001) {
        pose.scale = 1;
        scaleVel = 0;
      }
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
      pose.scale === 1 &&
      scaleVel === 0 &&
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
    pose.scale = 1;
    scaleVel = 0;
    lastTime = 0;
  }

  return { pose, advance, pulse, reset };
}
