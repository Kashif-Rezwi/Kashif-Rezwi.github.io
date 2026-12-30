// Pure screen-to-buffer tile projection, contour-mask UV mapping, and fragment-shader patching
// helpers for the 3D MacBook cutaway. Zero DOM or bundler-alias dependencies so Node 22 unit
// tests can verify projection and shader invariants directly against installed Three.js.
import * as THREE from 'three';

// Matches REVEAL_CONTOUR_BOX_SIZE / REVEAL_CONTOUR_ORIGIN in cursor-reveal.ts.
export const CUTAWAY_CONTOUR_BOX_SIZE = 260;
export const CUTAWAY_CONTOUR_ORIGIN = CUTAWAY_CONTOUR_BOX_SIZE / 2;

export type CutawayPreserveVar = 'logoMask' | 'vLegendMask';

export interface CutawayTileLayout {
  valid: boolean;
  /** Top-left drawing-buffer pixel coordinates for PerspectiveCamera.setViewOffset. */
  x0: number;
  y0: number;
  tileW: number;
  tileH: number;
  /** Bottom-left drawing-buffer Y origin matching gl_FragCoord.y. */
  glY0: number;
  /** Rendered pixel dimensions inside the fixed-size RenderTarget (never stretched at edges). */
  drawW: number;
  drawH: number;
  /** CSS-to-drawing-buffer scale factors (reflecting capped DPR). */
  sx: number;
  sy: number;
}

export interface CutawayMaskTransform {
  stepX: number;
  stepY: number;
  originX: number;
  originY: number;
}

/**
 * Pure screen-to-buffer tile calculation for an arbitrary viewport bounding box (e.g., Focus Gooey).
 * Clips strictly to [0..bufW] x [0..bufH] without stretching when intersecting canvas edges.
 */
export function computeCutawayBoxTile(
  box: { left: number; top: number; right: number; bottom: number },
  rect: { left: number; top: number; width: number; height: number },
  bufW: number,
  bufH: number,
  rtW: number,
  rtH: number,
  resolutionScale = 1,
  out?: CutawayTileLayout,
): CutawayTileLayout {
  const res: CutawayTileLayout = out ?? {
    valid: false,
    x0: 0,
    y0: 0,
    tileW: 0,
    tileH: 0,
    glY0: 0,
    drawW: 0,
    drawH: 0,
    sx: 1,
    sy: 1,
  };
  if (rect.width <= 0 || rect.height <= 0 || bufW <= 0 || bufH <= 0 || rtW <= 0 || rtH <= 0) {
    res.valid = false;
    return res;
  }
  const sx = bufW / rect.width;
  const sy = bufH / rect.height;
  const leftBuf = Math.floor((box.left - rect.left) * sx) - 2;
  const topBuf = Math.floor((box.top - rect.top) * sy) - 2;
  const rightBuf = Math.ceil((box.right - rect.left) * sx) + 2;
  const bottomBuf = Math.ceil((box.bottom - rect.top) * sy) + 2;

  const x0 = Math.max(0, leftBuf);
  const y0 = Math.max(0, topBuf);
  const x1 = Math.min(bufW, rightBuf);
  const y1 = Math.min(bufH, bottomBuf);
  const tileW = x1 - x0;
  const tileH = y1 - y0;
  if (tileW <= 1 || tileH <= 1) {
    res.valid = false;
    return res;
  }

  const clampScale = Math.min(Math.max(0.25, resolutionScale), rtW / tileW, rtH / tileH);
  res.valid = true;
  res.x0 = x0;
  res.y0 = y0;
  res.tileW = tileW;
  res.tileH = tileH;
  res.glY0 = bufH - y0 - tileH;
  res.drawW = Math.max(1, Math.min(rtW, Math.round(tileW * clampScale)));
  res.drawH = Math.max(1, Math.min(rtH, Math.round(tileH * clampScale)));
  res.sx = sx;
  res.sy = sy;
  return res;
}

/**
 * Pure screen-to-buffer tile calculation for PerspectiveCamera.setViewOffset.
 * Reads drawing-buffer size directly so capped DPR (1.75x) and clipped canvas edges never stretch.
 */
export function computeCutawayTile(
  snapshot: { poseX: number; poseY: number; baseRadius: number; scale: number },
  rect: { left: number; top: number; width: number; height: number },
  bufW: number,
  bufH: number,
  rtW: number,
  rtH: number,
  resolutionScale = 1,
  out?: CutawayTileLayout,
): CutawayTileLayout {
  const res: CutawayTileLayout = out ?? {
    valid: false,
    x0: 0,
    y0: 0,
    tileW: 0,
    tileH: 0,
    glY0: 0,
    drawW: 0,
    drawH: 0,
    sx: 1,
    sy: 1,
  };
  if (rect.width <= 0 || rect.height <= 0 || bufW <= 0 || bufH <= 0 || rtW <= 0 || rtH <= 0) {
    res.valid = false;
    return res;
  }
  const sx = bufW / rect.width;
  const sy = bufH / rect.height;
  const scaledRadius = snapshot.baseRadius * snapshot.scale;
  // Pad generously beyond scaledRadius so bending metaball lobes stay inside the offset tile.
  const halfCss = scaledRadius + Math.max(14, scaledRadius * 0.45);
  const leftBuf = Math.floor((snapshot.poseX - halfCss - rect.left) * sx);
  const topBuf = Math.floor((snapshot.poseY - halfCss - rect.top) * sy);
  const rightBuf = Math.ceil((snapshot.poseX + halfCss - rect.left) * sx);
  const bottomBuf = Math.ceil((snapshot.poseY + halfCss - rect.top) * sy);

  const x0 = Math.max(0, leftBuf);
  const y0 = Math.max(0, topBuf);
  const x1 = Math.min(bufW, rightBuf);
  const y1 = Math.min(bufH, bottomBuf);
  const tileW = x1 - x0;
  const tileH = y1 - y0;
  if (tileW <= 1 || tileH <= 1) {
    res.valid = false;
    return res;
  }

  const clampScale = Math.min(Math.max(0.25, resolutionScale), rtW / tileW, rtH / tileH);
  res.valid = true;
  res.x0 = x0;
  res.y0 = y0;
  res.tileW = tileW;
  res.tileH = tileH;
  res.glY0 = bufH - y0 - tileH;
  res.drawW = Math.max(1, Math.min(rtW, Math.round(tileW * clampScale)));
  res.drawH = Math.max(1, Math.min(rtH, Math.round(tileH * clampScale)));
  res.sx = sx;
  res.sy = sy;
  return res;
}

/**
 * Configure a private PerspectiveCamera copy for the exact drawing-buffer offset tile,
 * restoring mainCamera.aspect after setViewOffset (which overwrites aspect with bufW / bufH).
 */
export function configureOffsetTileCamera(
  tileCamera: THREE.PerspectiveCamera,
  mainCamera: THREE.PerspectiveCamera,
  bufW: number,
  bufH: number,
  tile: Pick<CutawayTileLayout, 'x0' | 'y0' | 'tileW' | 'tileH'>,
): void {
  tileCamera.copy(mainCamera);
  tileCamera.setViewOffset(bufW, bufH, tile.x0, tile.y0, tile.tileW, tile.tileH);
  tileCamera.aspect = mainCamera.aspect;
  tileCamera.updateProjectionMatrix();
  tileCamera.updateMatrixWorld();
}

/**
 * Precompute the affine gl_FragCoord -> [0..1] contour mask UV transform matching mapScreenToContourUv()
 * identically (flipY = false on CanvasTexture so v = 0 is top of the 260x260 local contour box).
 */
export function computeCutawayMaskTransform(
  snapshot: { poseX: number; poseY: number; scale: number },
  rect: { left: number; top: number; height: number },
  sx: number,
  sy: number,
  out?: CutawayMaskTransform,
): CutawayMaskTransform {
  const safeScale = snapshot.scale > 1e-4 ? snapshot.scale : 1;
  const invBox = 1 / CUTAWAY_CONTOUR_BOX_SIZE;
  const stepX = invBox / (sx * safeScale);
  const stepY = -invBox / (sy * safeScale);
  const originX = (CUTAWAY_CONTOUR_ORIGIN + (rect.left - snapshot.poseX) / safeScale) * invBox;
  const originY = (CUTAWAY_CONTOUR_ORIGIN + (rect.top + rect.height - snapshot.poseY) / safeScale) * invBox;
  if (out) {
    out.stepX = stepX;
    out.stepY = stepY;
    out.originX = originX;
    out.originY = originY;
    return out;
  }
  return { stepX, stepY, originX, originY };
}

/**
 * Inject the linear-light interior composite into an eligible exterior MeshStandardMaterial fragment shader.
 * Throws if expected Three.js r180 shader markers are missing so the caller can safely roll back.
 */
export function patchCutawayFragmentShader(
  fragmentShader: string,
  preserveVar?: CutawayPreserveVar,
): string {
  if (
    !fragmentShader.includes('#include <common>') ||
    !fragmentShader.includes('#include <opaque_fragment>')
  ) {
    throw new Error('Cutaway shader markers unavailable');
  }
  if (preserveVar && !fragmentShader.includes(preserveVar)) {
    throw new Error(`Cutaway preserve marker "${preserveVar}" unavailable`);
  }

  const keepExpr = preserveVar ? `(1.0 - 0.72 * ${preserveVar})` : '1.0';
  const uniformsDecl = `#include <common>
uniform sampler2D uCutawayTex;
uniform sampler2D uCutawayMask;
uniform vec4 uCutawayTileBounds;
uniform vec4 uCutawayTileUv;
uniform vec2 uCutawayMaskStep;
uniform vec2 uCutawayMaskOrigin;
uniform vec4 uCutawayBoxRect;
uniform float uCutawayBoxRadius;
uniform float uCutawayFocusWeight;
uniform float uCutawayMouseWeight;
uniform float uCutawayPolarity;
uniform float uCutawayStrength;`;

  const compositeChunk = `if (uCutawayFocusWeight > 0.001 || uCutawayMouseWeight > 0.001) {
  float cwFocusMask = 0.0;
  if (uCutawayFocusWeight > 0.001) {
    vec2 cwBp = abs(gl_FragCoord.xy - uCutawayBoxRect.xy) - max(uCutawayBoxRect.zw - vec2(uCutawayBoxRadius), vec2(0.0));
    float cwSdf = length(max(cwBp, 0.0)) + min(max(cwBp.x, cwBp.y), 0.0) - uCutawayBoxRadius;
    cwFocusMask = (1.0 - smoothstep(-0.75, 0.75, cwSdf)) * uCutawayFocusWeight;
  }
  float cwMouseMask = 0.0;
  if (uCutawayMouseWeight > 0.001) {
    vec2 cwMaskUv = gl_FragCoord.xy * uCutawayMaskStep + uCutawayMaskOrigin;
    if (cwMaskUv.x > 0.0 && cwMaskUv.x < 1.0 && cwMaskUv.y > 0.0 && cwMaskUv.y < 1.0) {
      cwMouseMask = texture2D(uCutawayMask, cwMaskUv).a * uCutawayMouseWeight;
    }
  }
  // Smooth XOR:
  // - Mouse gooey alone:          reveals X-ray internals inside the mouse gooey contour.
  // - Focus gooey alone:          reveals full-chassis X-ray internals inside Focus Gooey.
  // - Mouse ON TOP of Focus:      cancels to 0.0 so hovering reveals the normal outer MacBook layer!
  float cwMask = cwFocusMask + cwMouseMask - 2.0 * cwFocusMask * cwMouseMask;
  if (cwMask > 0.002) {
    vec2 cwNorm = (gl_FragCoord.xy - uCutawayTileBounds.xy) * uCutawayTileBounds.zw;
    if (cwNorm.x >= 0.0 && cwNorm.x <= 1.0 && cwNorm.y >= 0.0 && cwNorm.y <= 1.0) {
      vec2 cwMinUv = uCutawayTileUv.zw;
      vec2 cwMaxUv = max(cwMinUv, uCutawayTileUv.xy - uCutawayTileUv.zw);
      vec2 cwTileUv = clamp(cwNorm * uCutawayTileUv.xy, cwMinUv, cwMaxUv);
      vec4 cwInterior = texture2D(uCutawayTex, cwTileUv);
      // Pure monochrome radiographic tonal calibration matching dbrand Light & Dark X-rays
      // (battery pouches, 78-key scissor matrix, flex cables, BGA grids, 3-coil Taptic Engine):
      // - Dark theme (uCutawayPolarity = 1.0): render lifted negative -> gooey inverts -> dbrand Light X-ray
      // - Light theme (uCutawayPolarity = 0.0): render lifted positive -> gooey inverts -> dbrand Dark X-ray
      float cwLum = dot(cwInterior.rgb, vec3(0.2126, 0.7152, 0.0722));
      float cwPos = clamp(pow(cwLum / (1.0 + cwLum * 0.14), 0.4545), 0.0, 1.0);
      cwPos = clamp((cwPos - 0.04) / 0.90, 0.0, 1.0);
      float cwLightScreen = pow(cwPos, 0.80);
      float cwDarkScreen = pow(1.0 - cwPos, 0.72);
      float cwTarget = mix(1.0 - cwDarkScreen, 1.0 - cwLightScreen, uCutawayPolarity);
      float cwS = clamp(cwTarget, 0.02, 0.96);
      float cwLin = pow(cwS, 2.2) * (0.94 + 0.68 * cwS * cwS);
      float cwMix = clamp(cwMask * uCutawayStrength * ${keepExpr} * cwInterior.a, 0.0, 0.97);
      outgoingLight = mix(outgoingLight, vec3(cwLin), cwMix);
    }
  }
}
#include <opaque_fragment>`;

  return fragmentShader
    .replace('#include <common>', uniformsDecl)
    .replace('#include <opaque_fragment>', compositeChunk);
}
