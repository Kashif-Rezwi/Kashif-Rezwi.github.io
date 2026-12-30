export type RGB = readonly [number, number, number];
export type RGBA = readonly [number, number, number, number];
export type SurfacePolarity = 'dark' | 'light' | 'midtone' | 'mixed';
export type HeaderGlassState = 'rest' | 'scrolled' | 'dense';

export interface GlassStateInput {
  scrollY: number;
  headerRect: RectLike;
  denseRects: readonly RectLike[];
  restThresholdPx?: number;
}

/** Returns true when two axis-aligned rectangles have positive overlap area. */
export function rectsOverlap(a: RectLike, b: RectLike): boolean {
  return (
    a.width > 0 &&
    a.height > 0 &&
    b.width > 0 &&
    b.height > 0 &&
    b.bottom > a.top &&
    b.top < a.bottom &&
    b.right > a.left &&
    b.left < a.right
  );
}

/**
 * Classifies `#site-header`'s adaptive glass tier from scroll offset and
 * busy-media intersections (`WorkCard` / case-study covers, portrait blob,
 * 3D Skills canvas):
 * - `dense`: any high-contrast image or 3D surface overlaps the header band.
 * - `rest`: top of page (`scrollY <= 12`) over clean, uniform canvas.
 * - `scrolled`: balanced frosted glass while reading text/card sections.
 */
export function resolveHeaderGlassState(input: GlassStateInput): HeaderGlassState {
  const { scrollY, headerRect, denseRects, restThresholdPx = 12 } = input;
  for (const rect of denseRects) {
    if (rectsOverlap(headerRect, rect)) return 'dense';
  }
  return scrollY <= restThresholdPx ? 'rest' : 'scrolled';
}

export interface RectLike {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface WordmarkSplitState {
  active: boolean;
  ink: string;
  clip: string;
  contrast: number;
}

export const WORDMARK_LIGHT_INK: RGB = [240, 240, 240]; // #f0f0f0
export const WORDMARK_DARK_INK: RGB = [17, 17, 17]; // #111111
export const WORDMARK_LIGHT_HEX = '#f0f0f0';
export const WORDMARK_DARK_HEX = '#111111';
export const MIN_WORDMARK_CONTRAST = 4.5;

const SURFACE_RGB: Record<'dark' | 'light', RGB> = {
  dark: [15, 15, 15], // #0f0f0f
  light: [248, 248, 248], // #f8f8f8
};

const INACTIVE_SPLIT: WordmarkSplitState = {
  active: false,
  ink: WORDMARK_LIGHT_HEX,
  clip: 'inset(0 0 100% 0)',
  contrast: 0,
};

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, n));
}

function clampUnit(n: number): number {
  return Math.max(0, Math.min(1, n));
}

function linearizeChannel(channel: number): number {
  const s = clampByte(channel) / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

/** WCAG 2.x relative luminance for an sRGB triple. */
export function relativeLuminance(rgb: RGB): number {
  return (
    0.2126 * linearizeChannel(rgb[0]) +
    0.7152 * linearizeChannel(rgb[1]) +
    0.0722 * linearizeChannel(rgb[2])
  );
}

/** WCAG 2.x contrast ratio between two sRGB triples. */
export function contrastRatio(a: RGB, b: RGB): number {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

/** Porter-Duff source-over composite of a translucent foreground over an opaque sRGB backdrop. */
export function compositeOver(fg: RGBA, backdrop: RGB): RGB {
  const alpha = clampUnit(fg[3]);
  const inv = 1 - alpha;
  return [
    clampByte(fg[0] * alpha + backdrop[0] * inv),
    clampByte(fg[1] * alpha + backdrop[1] * inv),
    clampByte(fg[2] * alpha + backdrop[2] * inv),
  ];
}

function parseAlpha(raw: string | undefined): number | null {
  if (raw === undefined) return 1;
  const parsed = raw.endsWith('%') ? parseFloat(raw) / 100 : parseFloat(raw);
  return Number.isFinite(parsed) ? clampUnit(parsed) : null;
}

/**
 * Parses computed CSS rgb()/rgba() or srgb color() strings into an RGBA tuple.
 * Supports both legacy comma syntax and modern space/slash syntax.
 */
export function parseCssColor(value: string): RGBA | null {
  const trimmed = value.trim().toLowerCase();
  if (!trimmed || trimmed === 'transparent') return [0, 0, 0, 0];

  const rgbMatch = trimmed.match(/^rgba?\(\s*([^)]+)\s*\)$/);
  if (rgbMatch) {
    const parts = rgbMatch[1].replace(/\s*\/\s*/, ' ').split(/[\s,]+/).filter(Boolean);
    if (parts.length < 3 || parts.length > 4) return null;
    const nums = parts.slice(0, 3).map((p) => (p.endsWith('%') ? (parseFloat(p) / 100) * 255 : parseFloat(p)));
    const alpha = parseAlpha(parts[3]);
    if (nums.some((n) => !Number.isFinite(n)) || alpha === null) return null;
    return [clampByte(nums[0]), clampByte(nums[1]), clampByte(nums[2]), alpha];
  }

  const srgbMatch = trimmed.match(/^color\(\s*srgb\s+([^)]+)\s*\)$/);
  if (srgbMatch) {
    const parts = srgbMatch[1].replace(/\s*\/\s*/, ' ').split(/\s+/).filter(Boolean);
    if (parts.length < 3 || parts.length > 4) return null;
    const r = parseFloat(parts[0]) * 255;
    const g = parseFloat(parts[1]) * 255;
    const b = parseFloat(parts[2]) * 255;
    const alpha = parseAlpha(parts[3]);
    if (![r, g, b].every(Number.isFinite) || alpha === null) return null;
    return [clampByte(r), clampByte(g), clampByte(b), alpha];
  }

  return null;
}

function intersectSplitRect(wordmarkRect: RectLike, surfaceRect: RectLike): { clip: string; area: number } | null {
  if (wordmarkRect.width <= 0 || wordmarkRect.height <= 0) return null;

  const ixLeft = Math.max(wordmarkRect.left, surfaceRect.left);
  const ixTop = Math.max(wordmarkRect.top, surfaceRect.top);
  const ixRight = Math.min(wordmarkRect.right, surfaceRect.right);
  const ixBottom = Math.min(wordmarkRect.bottom, surfaceRect.bottom);
  const ixW = ixRight - ixLeft;
  const ixH = ixBottom - ixTop;

  if (ixW < 0.5 || ixH < 0.5) return null;

  const top = Math.max(0, ixTop - wordmarkRect.top);
  const right = Math.max(0, wordmarkRect.right - ixRight);
  const bottom = Math.max(0, wordmarkRect.bottom - ixBottom);
  const left = Math.max(0, ixLeft - wordmarkRect.left);

  return {
    clip: `inset(${top.toFixed(1)}px ${right.toFixed(1)}px ${bottom.toFixed(1)}px ${left.toFixed(1)}px)`,
    area: ixW * ixH,
  };
}

/**
 * Computes the CSS `clip-path: inset(top right bottom left)` string representing
 * the exact overlap of `surfaceRect` inside `wordmarkRect`, or `null` if disjoint.
 */
export function computeSplitClip(wordmarkRect: RectLike, surfaceRect: RectLike): string | null {
  return intersectSplitRect(wordmarkRect, surfaceRect)?.clip ?? null;
}

export interface WordmarkSplitInput {
  wordmarkRect: RectLike;
  baseInk: RGB;
  headerGlass: RGBA;
  surfaces: readonly { rect: RectLike; polarity: SurfacePolarity }[];
  minContrast?: number;
}

/**
 * Variant C contrast-guarded split-clip resolver:
 * - Never activates over midtone/mixed surfaces or opaque glass.
 * - Activates opposite-polarity pure ink (`#f0f0f0` or `#111111`) clipped to the
 *   exact overlapping seam rectangle ONLY when the split ink beats the base ink
 *   AND satisfies the WCAG contrast floor (>= 4.5:1) against the true composite
 *   of header glass over the authored surface.
 */
export function resolveWordmarkSplit(input: WordmarkSplitInput): WordmarkSplitState {
  const { wordmarkRect, baseInk, headerGlass, surfaces, minContrast = MIN_WORDMARK_CONTRAST } = input;
  if (wordmarkRect.width <= 0 || wordmarkRect.height <= 0 || surfaces.length === 0) {
    return INACTIVE_SPLIT;
  }
  // Fully opaque glass (e.g., reduced-transparency or solid fallback) never reveals surface seams.
  if (headerGlass[3] >= 0.98) {
    return INACTIVE_SPLIT;
  }

  const baseIsLight = relativeLuminance(baseInk) > 0.5;
  const splitRgb = baseIsLight ? WORDMARK_DARK_INK : WORDMARK_LIGHT_INK;
  const splitHex = baseIsLight ? WORDMARK_DARK_HEX : WORDMARK_LIGHT_HEX;

  let bestArea = 0;
  let bestState: WordmarkSplitState = INACTIVE_SPLIT;

  for (const surface of surfaces) {
    // Midtones, chromatic brand fills, and busy/mixed media always clamp to paired base ink.
    if (surface.polarity !== 'dark' && surface.polarity !== 'light') continue;

    const hit = intersectSplitRect(wordmarkRect, surface.rect);
    if (!hit) continue;

    const compositeBg = compositeOver(headerGlass, SURFACE_RGB[surface.polarity]);
    const baseContrast = contrastRatio(baseInk, compositeBg);
    const splitContrast = contrastRatio(splitRgb, compositeBg);

    // Guardrail: activate split-clip ONLY when opposite ink is genuinely higher-contrast
    // and safely meets the WCAG AA minimum against the real composite backing.
    if (splitContrast < minContrast || splitContrast <= baseContrast + 0.5) continue;

    if (hit.area > bestArea) {
      bestArea = hit.area;
      bestState = {
        active: true,
        ink: splitHex,
        clip: hit.clip,
        contrast: splitContrast,
      };
    }
  }

  return bestState;
}
