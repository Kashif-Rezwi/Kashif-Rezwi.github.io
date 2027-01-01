// Pure framebuffer projection, contour-mask UV mapping and fragment composition.
// Matches REVEAL_CONTOUR_BOX_SIZE / REVEAL_CONTOUR_ORIGIN in cursor-reveal.ts.
export const CUTAWAY_CONTOUR_BOX_SIZE = 260;
export const CUTAWAY_CONTOUR_ORIGIN = CUTAWAY_CONTOUR_BOX_SIZE / 2;

export type CutawayPreserveVar = 'logoMask' | 'vLegendMask';

export interface CutawayFrameSize { width: number; height: number }

/** A single camera-sized texture, independent of cursor position or input mode. */
export function computeCutawayFrameSize(
  bufW: number, bufH: number, maxW: number, maxH: number, quality = 1,
  out: CutawayFrameSize = { width: 0, height: 0 },
): CutawayFrameSize {
  if (bufW <= 0 || bufH <= 0 || maxW <= 0 || maxH <= 0) {
    out.width = out.height = 0;
    return out;
  }
  const scale = Math.min(1, maxW / bufW, maxH / bufH) * Math.min(1, quality);
  out.width = Math.max(1, Math.round(bufW * scale));
  out.height = Math.max(1, Math.round(bufH * scale));
  return out;
}

export interface CutawayMaskTransform {
  stepX: number;
  stepY: number;
  originX: number;
  originY: number;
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
uniform vec2 uCutawayBufferInv;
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
    // Both passes use the exact same perspective camera and normalized framebuffer coordinates.
    vec2 cwUv = gl_FragCoord.xy * uCutawayBufferInv;
    vec4 cwInterior = texture2D(uCutawayTex, cwUv);
    // The cursor inverts the final pixel. Feed it the complementary intensity
    // so both sides reveal the same theme as the loading poster and keycaps.
    float cwLum = dot(cwInterior.rgb, vec3(0.2126, 0.7152, 0.0722));
    float cwPos = clamp(pow(cwLum / (1.0 + cwLum * 0.14), 0.4545), 0.0, 1.0);
    cwPos = clamp((cwPos - 0.04) / 0.90, 0.0, 1.0);
    // Keep the plate above black and the solder below white. The dark
    // edition needs a gentler shoulder to keep adjacent chip traces distinct.
    float cwLightScreen = 0.055 + 0.87 * cwPos;
    float cwDarkScreen = 0.094 + 0.784 * (1.0 - cwPos);
    float cwS = 1.0 - mix(cwLightScreen, cwDarkScreen, uCutawayPolarity);
    // Compensate for the exterior material's ACES curve before cursor inversion.
    // Invert Three's neutral RRTAndODTFit at exposure 1.0 so the final
    // display transform preserves separation between adjacent density bands.
    float cwDisplay = pow((cwS + 0.055) / 1.055, 2.4);
    float cwA = 1.0 - 0.983729 * cwDisplay;
    float cwB = 0.0245786 - 0.432951 * cwDisplay;
    float cwC = -0.000090537 - 0.238081 * cwDisplay;
    float cwLin = 0.3 * (sqrt(cwB * cwB - 4.0 * cwA * cwC) - cwB) / cwA;
    float cwMix = clamp(cwMask * uCutawayStrength * ${keepExpr} * cwInterior.a, 0.0, 0.97);
    outgoingLight = mix(outgoingLight, vec3(cwLin), cwMix);
  }
}
#include <opaque_fragment>`;

  return fragmentShader
    .replace('#include <common>', uniformsDecl)
    .replace('#include <opaque_fragment>', compositeChunk);
}
