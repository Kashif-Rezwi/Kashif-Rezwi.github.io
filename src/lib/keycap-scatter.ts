import type { SpareKeycapData } from '@/data/skill-inventory';

export const SCATTER_VIEWBOX = {
  width: 740,
  height: 450,
} as const;

// Official 13-inch MacBook Air (M3/M4) 1u alphanumeric keycap dimensions & pitch (mm),
// synchronized with scripts/macbook-air/constants.mjs.
export const MACBOOK_AIR_M4_KEY_MM = {
  width: 16.2,
  height: 15.84,
  pitchX: 18.6,
  pitchY: 18.2,
  cornerRadius: 1.42,
} as const;

// True-to-ratio 13-inch MacBook Air M4 1u keycap in virtual viewBox units (~3.09 units/mm):
// 50 / 49 = 1.0204 (within 0.22% of real 16.20 / 15.84 = 1.0227).
export const KEYCAP_SIZE = {
  width: 50,
  height: 49,
} as const;

// Exact 13-inch MacBook Air M4 US ANSI 4-row alphanumeric block (9 + 10 + 9 + 7 = 35 keys)
// with authentic row stagger relative to Digit1 (0u, +0.50u, +0.75u, +1.25u).
const M4_ANSI_ROWS: readonly { readonly startU: number; readonly keys: readonly string[] }[] = [
  { startU: 0.0, keys: ['1', '2', '3', '4', '5', '6', '7', '8', '9'] },
  { startU: 0.5, keys: ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'] },
  { startU: 0.75, keys: ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'] },
  { startU: 1.25, keys: ['Z', 'X', 'C', 'V', 'B', 'N', 'M'] },
];

const M4_ANSI_SLOTS = new Map<string, { row: number; colU: number }>();
M4_ANSI_ROWS.forEach(({ startU, keys }, row) => {
  keys.forEach((label, col) => {
    M4_ANSI_SLOTS.set(label, { row, colU: startU + col });
  });
});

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
  /** Tidy-mode percentage coordinates (real MacBook Air M4 US ANSI stagger & pitch). */
  tidyXPct: number;
  tidyYPct: number;
  /** Uniform 1u MacBook Air M4 keycap dimensions in virtual units. */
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

function computeTidyPositions(items: readonly SpareKeycapData[]): { xPct: number; yPct: number }[] {
  const { width, height } = SCATTER_VIEWBOX;
  const pitchX = KEYCAP_SIZE.width * (MACBOOK_AIR_M4_KEY_MM.pitchX / MACBOOK_AIR_M4_KEY_MM.width);
  const pitchY = KEYCAP_SIZE.height * (MACBOOK_AIR_M4_KEY_MM.pitchY / MACBOOK_AIR_M4_KEY_MM.height);

  // Use the real 4-row US ANSI MacBook Air M4 alphanumeric stagger whenever every key maps into it.
  const mapped = items.map((item) => M4_ANSI_SLOTS.get(item.keyLabel.toUpperCase()));
  if (mapped.length > 0 && mapped.every((slot): slot is { row: number; colU: number } => slot !== undefined)) {
    let minColU = Infinity;
    let maxColU = -Infinity;
    let minRow = Infinity;
    let maxRow = -Infinity;
    for (const { row, colU } of mapped) {
      if (colU < minColU) minColU = colU;
      if (colU > maxColU) maxColU = colU;
      if (row < minRow) minRow = row;
      if (row > maxRow) maxRow = row;
    }
    const spanX = (maxColU - minColU) * pitchX + KEYCAP_SIZE.width;
    const spanY = (maxRow - minRow) * pitchY + KEYCAP_SIZE.height;
    const originX = (width - spanX) * 0.5 + KEYCAP_SIZE.width * 0.5;
    const originY = (height - spanY) * 0.5 + KEYCAP_SIZE.height * 0.5;

    return mapped.map(({ row, colU }) => ({
      xPct: Number((((originX + (colU - minColU) * pitchX) / width) * 100).toFixed(2)),
      yPct: Number((((originY + (row - minRow) * pitchY) / height) * 100).toFixed(2)),
    }));
  }

  // Fallback for arbitrary subsets: centered rows using exact MacBook Air M4 key pitch.
  const count = items.length;
  const cols = Math.min(10, Math.max(1, Math.ceil(count / 4)));
  const rows = Math.ceil(count / cols);
  const totalH = (rows - 1) * pitchY + KEYCAP_SIZE.height;
  const startY = (height - totalH) * 0.5 + KEYCAP_SIZE.height * 0.5;
  const coords: { xPct: number; yPct: number }[] = [];

  for (let row = 0; row < rows; row++) {
    const inRow = Math.min(cols, count - row * cols);
    const rowW = (inRow - 1) * pitchX + KEYCAP_SIZE.width;
    const startX = (width - rowW) * 0.5 + KEYCAP_SIZE.width * 0.5;
    const y = startY + row * pitchY;
    for (let col = 0; col < inRow; col++) {
      const x = startX + col * pitchX;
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
 * MacBook Air M4 logo keycaps, paired with real US ANSI staggered Tidy positions.
 */
export function computeSkillKeycapLayout(
  items: readonly SpareKeycapData[],
  seed = 20261237,
): PlacedKeycap[] {
  const rand = mulberry32(seed);
  const { width, height } = SCATTER_VIEWBOX;
  const edgePadX = 20;
  const edgePadY = 18;
  const minGap = items.length > 27 ? 13 : 17;

  const nodes = items.map((item, idx) => {
    const rawAngle = (rand() * 2 - 1) * 12.5;
    const angle = Number(rawAngle.toFixed(1));
    const { rx, ry } = rotatedExtents(KEYCAP_SIZE.width, KEYCAP_SIZE.height, angle);

    const goldenAngle = idx * 2.399963229728653;
    const normR = Math.pow((idx + 0.55) / Math.max(items.length, 1), 0.54);
    const x = width * 0.5 + Math.cos(goldenAngle) * normR * (width * 0.44) + (rand() - 0.5) * 44;
    const y = height * 0.5 + Math.sin(goldenAngle) * normR * (height * 0.42) + (rand() - 0.5) * 32;

    return {
      item,
      x: clamp(x, edgePadX + rx, width - edgePadX - rx),
      y: clamp(y, edgePadY + ry, height - edgePadY - ry),
      rx,
      ry,
      angle,
      floatDelay: Number((-rand() * 2.2).toFixed(2)),
      floatDuration: Number((3.3 + rand() * 1.2).toFixed(2)),
      mobileAngle: Number(((rand() * 2 - 1) * 4.5).toFixed(1)),
    };
  });

  // Deterministic AABB separation with clear inter-cap padding.
  for (let iter = 0; iter < 500; iter++) {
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

  // Recenter the relaxed cluster's exact visual bounding box to the canvas midpoint.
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

  const tidy = computeTidyPositions(items);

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
