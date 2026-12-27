import type { SpareKeycapData } from '@/data/skill-inventory';

export const SCATTER_VIEWBOX = {
  width: 740,
  height: 450,
} as const;

// True-to-scale 1u MacBook Air keycap dimensions (16.0 mm × 15.6 mm ratio)
// matching the physical key scale on the Headless MacBook.
export const KEYCAP_SIZE = {
  width: 46,
  height: 44,
} as const;

export interface PlacedKeycap {
  id: string;
  /** Center position in virtual viewBox units (scattered mode). */
  x: number;
  y: number;
  /** Percentage coordinates for fluid CSS placement (scattered mode). */
  xPct: number;
  yPct: number;
  /** Gentle natural tilt in degrees (-12.5° to +12.5°). */
  angle: number;
  /** Tidy-mode percentage coordinates (uniform centered rows). */
  tidyXPct: number;
  tidyYPct: number;
  /** Uniform 1u keycap dimensions in virtual units. */
  width: number;
  height: number;
  /** Subtle deterministic zero-gravity float timings. */
  floatDelay: number;
  floatDuration: number;
  /** Gentle compact rotation for mobile staggered layout. */
  mobileAngle: number;
}

// Deterministic PRNG (Mulberry32) so server and client render identical coordinates.
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rotatedExtents(width: number, height: number, angleDeg: number): { rx: number; ry: number } {
  const rad = Math.abs(angleDeg) * (Math.PI / 180);
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    rx: (width * cos + height * sin) * 0.5,
    ry: (width * sin + height * cos) * 0.5,
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function computeTidyPositions(count: number): { xPct: number; yPct: number }[] {
  const { width, height } = SCATTER_VIEWBOX;
  const cols = count > 27 ? Math.min(12, Math.ceil(count / 3)) : 9;
  const gapX = count > 27 ? 14 : 16;
  const gapY = 22;
  const rows = Math.ceil(count / cols);
  const totalH = rows * KEYCAP_SIZE.height + Math.max(0, rows - 1) * gapY;
  const startY = (height - totalH) * 0.5 + KEYCAP_SIZE.height * 0.5;
  const coords: { xPct: number; yPct: number }[] = [];

  for (let row = 0; row < rows; row++) {
    const inRow = Math.min(cols, count - row * cols);
    const rowW = inRow * KEYCAP_SIZE.width + Math.max(0, inRow - 1) * gapX;
    const startX = (width - rowW) * 0.5 + KEYCAP_SIZE.width * 0.5;
    const y = startY + row * (KEYCAP_SIZE.height + gapY);
    for (let col = 0; col < inRow; col++) {
      const x = startX + col * (KEYCAP_SIZE.width + gapX);
      coords.push({
        xPct: Number(((x / width) * 100).toFixed(2)),
        yPct: Number(((y / height) * 100).toFixed(2)),
      });
    }
  }
  return coords;
}

/**
 * Computes deterministic, collision-free, centered scattered coordinates for identical 1u
 * MacBook-scale logo keycaps.
 */
export function computeKeycapScatter(
  items: readonly SpareKeycapData[],
  seed = 20261237,
): PlacedKeycap[] {
  const rand = mulberry32(seed);
  const { width, height } = SCATTER_VIEWBOX;
  const edgePadX = 24;
  const edgePadY = 20;
  const minGap = items.length > 27 ? 15 : 19;

  const nodes = items.map((item, idx) => {
    const rawAngle = (rand() * 2 - 1) * 12.5;
    const angle = Number(rawAngle.toFixed(1));
    const { rx, ry } = rotatedExtents(KEYCAP_SIZE.width, KEYCAP_SIZE.height, angle);

    const goldenAngle = idx * 2.399963229728653;
    const normR = Math.pow((idx + 0.55) / Math.max(items.length, 1), 0.54);
    const x = width * 0.5 + Math.cos(goldenAngle) * normR * (width * 0.43) + (rand() - 0.5) * 44;
    const y = height * 0.5 + Math.sin(goldenAngle) * normR * (height * 0.41) + (rand() - 0.5) * 32;

    return {
      item,
      x: clamp(x, edgePadX + rx, width - edgePadX - rx),
      y: clamp(y, edgePadY + ry, height - edgePadY - ry),
      rx,
      ry,
      angle,
      floatDelay: Number((-rand() * 7).toFixed(2)),
      floatDuration: Number((5.8 + rand() * 2.8).toFixed(2)),
      mobileAngle: Number(((rand() * 2 - 1) * 4.5).toFixed(1)),
    };
  });

  // Deterministic AABB separation with generous clear padding.
  for (let iter = 0; iter < 400; iter++) {
    let moved = false;

    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const overlapX = a.rx + b.rx + minGap - Math.abs(dx);
        const overlapY = a.ry + b.ry + minGap - Math.abs(dy);

        if (overlapX > 0 && overlapY > 0) {
          moved = true;
          const sx = dx === 0 ? (i % 2 === 0 ? 1 : -1) : dx > 0 ? 1 : -1;
          const sy = dy === 0 ? (j % 2 === 0 ? 1 : -1) : dy > 0 ? 1 : -1;
          if (overlapX < overlapY) {
            const push = overlapX * 0.54;
            a.x -= sx * push;
            b.x += sx * push;
          } else {
            const push = overlapY * 0.54;
            a.y -= sy * push;
            b.y += sy * push;
          }
        }
      }

      a.x = clamp(a.x, edgePadX + a.rx, width - edgePadX - a.rx);
      a.y = clamp(a.y, edgePadY + a.ry, height - edgePadY - a.ry);
    }

    if (!moved) break;
  }

  // Recenter the relaxed cluster's exact visual bounding box to the canvas midpoint
  // so scattered keycaps sit vertically and horizontally centered beside the stack card.
  if (nodes.length > 0) {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const node of nodes) {
      minX = Math.min(minX, node.x - node.rx);
      maxX = Math.max(maxX, node.x + node.rx);
      minY = Math.min(minY, node.y - node.ry);
      maxY = Math.max(maxY, node.y + node.ry);
    }
    const shiftX = width * 0.5 - (minX + maxX) * 0.5;
    const shiftY = height * 0.5 - (minY + maxY) * 0.5;
    for (const node of nodes) {
      node.x = clamp(node.x + shiftX, edgePadX + node.rx, width - edgePadX - node.rx);
      node.y = clamp(node.y + shiftY, edgePadY + node.ry, height - edgePadY - node.ry);
    }
  }

  const tidy = computeTidyPositions(items.length);

  return nodes.map((node, idx) => ({
    id: node.item.id,
    x: Number(node.x.toFixed(1)),
    y: Number(node.y.toFixed(1)),
    xPct: Number(((node.x / width) * 100).toFixed(2)),
    yPct: Number(((node.y / height) * 100).toFixed(2)),
    angle: node.angle,
    tidyXPct: tidy[idx].xPct,
    tidyYPct: tidy[idx].yPct,
    width: KEYCAP_SIZE.width,
    height: KEYCAP_SIZE.height,
    floatDelay: node.floatDelay,
    floatDuration: node.floatDuration,
    mobileAngle: node.mobileAngle,
  }));
}

// Preserve the reviewed scatter when adding the two networking caps in vacant slots.
const NETWORK_SLOTS = [
  { id: 'rest-apis', x: 148, y: 82, angle: -6, floatDelay: -2.1, floatDuration: 7.2, mobileAngle: -2 },
  { id: 'websockets', x: 592, y: 368, angle: 6, floatDelay: -4.3, floatDuration: 6.8, mobileAngle: 2 },
] as const;

export function computeSkillKeycapLayout(items: readonly SpareKeycapData[]): PlacedKeycap[] {
  const existing = items.filter(item => !NETWORK_SLOTS.some(slot => slot.id === item.id));
  if (existing.length !== 33 || items.length !== 35 || !NETWORK_SLOTS.every(slot => items.some(item => item.id === slot.id))) {
    return computeKeycapScatter(items);
  }
  const base = computeKeycapScatter(existing);
  const additions = NETWORK_SLOTS.map(slot => ({
    ...slot,
    xPct: Number((slot.x / SCATTER_VIEWBOX.width * 100).toFixed(2)),
    yPct: Number((slot.y / SCATTER_VIEWBOX.height * 100).toFixed(2)),
    tidyXPct: 0, tidyYPct: 0,
    ...KEYCAP_SIZE,
  }));
  // Fall back to normal placement if a future inventory change fills either slot.
  if (additions.some(slot => base.some(cap => {
    const a = rotatedExtents(slot.width, slot.height, slot.angle);
    const b = rotatedExtents(cap.width, cap.height, cap.angle);
    return Math.abs(slot.x - cap.x) < a.rx + b.rx + 15 &&
      Math.abs(slot.y - cap.y) < a.ry + b.ry + 15;
  }))) return computeKeycapScatter(items);
  const byId = new Map([...base, ...additions].map(cap => [cap.id, cap]));
  const tidy = computeTidyPositions(items.length);
  return items.map((item, i) => ({
    ...byId.get(item.id)!,
    tidyXPct: tidy[i].xPct,
    tidyYPct: tidy[i].yPct,
  }));
}
