// Shader, material, geometry-splitting, and disposal helpers for the 3D Skills keyboard.
import * as THREE from 'three';

export interface SplitPart {
  geometry: THREE.BufferGeometry;
  cx: number;
  cz: number;
  w: number;
  d: number;
}

export interface SkillBacklightUniforms {
  uLogoGlow: { value: number };
  uSubsurface: { value: number };
  uPress: { value: number };
  uBrandTint: { value: THREE.Color };
}

export interface PassiveBacklightUniforms {
  uLegendGlow: { value: number };
  uPress: { value: number };
}

// Split a merged indexed BufferGeometry into individual connected sub-geometries.
export function splitComponents(geometry: THREE.BufferGeometry): SplitPart[] {
  const pos = geometry.attributes.position;
  const index = geometry.index;
  if (!pos || !index) return [];
  const count = pos.count;
  const parent = new Int32Array(count);
  for (let i = 0; i < count; i++) parent[i] = i;
  const find = (a: number) => {
    while (parent[a] !== a) {
      parent[a] = parent[parent[a]];
      a = parent[a];
    }
    return a;
  };
  const idxArr = index.array;
  for (let t = 0; t < idxArr.length; t += 3) {
    const a = find(idxArr[t]);
    const b = find(idxArr[t + 1]);
    const c = find(idxArr[t + 2]);
    if (b !== a) parent[b] = a;
    if (c !== a) parent[c] = a;
  }

  const groups = new Map<number, { verts: number[]; tris: number[] }>();
  for (let v = 0; v < count; v++) {
    const root = find(v);
    let group = groups.get(root);
    if (!group) {
      group = { verts: [], tris: [] };
      groups.set(root, group);
    }
    group.verts.push(v);
  }
  for (let t = 0; t < idxArr.length; t += 3) {
    groups.get(find(idxArr[t]))!.tris.push(idxArr[t], idxArr[t + 1], idxArr[t + 2]);
  }

  const attrNames = Object.keys(geometry.attributes);
  const parts: SplitPart[] = [];
  for (const { verts, tris } of groups.values()) {
    const map = new Map<number, number>();
    for (let i = 0; i < verts.length; i++) map.set(verts[i], i);
    const sub = new THREE.BufferGeometry();
    for (const name of attrNames) {
      const src = geometry.attributes[name];
      const itemSize = src.itemSize;
      const out = new Float32Array(verts.length * itemSize);
      for (let i = 0; i < verts.length; i++) {
        const v = verts[i];
        for (let k = 0; k < itemSize; k++) out[i * itemSize + k] = src.array[v * itemSize + k];
      }
      sub.setAttribute(name, new THREE.BufferAttribute(out, itemSize));
    }
    const outIdx = new Uint16Array(tris.length);
    for (let i = 0; i < tris.length; i++) outIdx[i] = map.get(tris[i])!;
    sub.setIndex(new THREE.BufferAttribute(outIdx, 1));
    sub.computeBoundingBox();
    sub.computeBoundingSphere();
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    sub.boundingBox!.getCenter(center);
    sub.boundingBox!.getSize(size);
    parts.push({ geometry: sub, cx: center.x, cz: center.z, w: size.x, d: size.z });
  }
  return parts;
}

// Normalize emissive gain by linear luminance so bright brands (white, yellow, cyan)
// keep their true hue under ACES Filmic while deeper blues/greens glow cleanly.
export function brandGain(color: THREE.Color): number {
  const lum = 0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b;
  return THREE.MathUtils.clamp(0.45 / Math.pow(Math.max(lum, 0.08), 0.65), 0.52, 1.8);
}

// Perceptually equalize under-key diffuser brightness across bright (white/yellow/cyan)
// and deeper (blue/green/red) brands so every tech key matches the refined passive key glow.
export function diffuserScale(color: THREE.Color): number {
  const lum = 0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b;
  return THREE.MathUtils.clamp(0.76 / Math.pow(Math.max(lum, 0.14), 0.32), 0.78, 1.25);
}

// Check whether a brand color is effectively achromatic white (Express, Next.js).
export function isWhiteBrand(color: THREE.Color): boolean {
  const maxC = Math.max(color.r, color.g, color.b);
  const minC = Math.min(color.r, color.g, color.b);
  return maxC > 0.85 && (maxC - minC) < 0.08;
}

function injectCapTopMask(vertexShader: string): string {
  return vertexShader
    .replace(
      '#include <common>',
      `#include <common>
varying float vCapTopMask;`,
    )
    .replace(
      '#include <beginnormal_vertex>',
      `#include <beginnormal_vertex>
vCapTopMask = smoothstep(0.55, 0.88, objectNormal.y);`,
    );
}

// Pure backlit shader for skill keycaps (ZERO visible border):
// - Keeps original full brand colors crisp at rest on velvety #0d0d0f matte caps.
// - Backlights the translucent brand mark in its own exact pixel colors.
// - Applies subtle subsurface warmth while pressed and recess depth darkening on depression.
export function attachSkillBacklight(
  material: THREE.MeshStandardMaterial,
  brandColor: THREE.Color,
): SkillBacklightUniforms {
  const uniforms: SkillBacklightUniforms = {
    uLogoGlow: { value: 0 },
    uSubsurface: { value: 0 },
    uPress: { value: 0 },
    uBrandTint: { value: brandColor.clone() },
  };
  material.customProgramCacheKey = () => 'skill-keycap-backlit-v5';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uLogoGlow = uniforms.uLogoGlow;
    shader.uniforms.uSubsurface = uniforms.uSubsurface;
    shader.uniforms.uPress = uniforms.uPress;
    shader.uniforms.uBrandTint = uniforms.uBrandTint;
    shader.vertexShader = injectCapTopMask(shader.vertexShader);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uLogoGlow;
uniform float uSubsurface;
uniform float uPress;
uniform vec3 uBrandTint;
varying float vCapTopMask;`,
      )
      .replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
vec4 sampledDiffuseColor = texture2D( map, vMapUv, -0.45 );
diffuseColor *= sampledDiffuseColor;
#endif
vec3 vRawBrandRgb = diffuseColor.rgb;
float bgDist = length(sqrt(max(diffuseColor.rgb, 0.0)) - vec3(0.0634, 0.0634, 0.0691));
float vSkillBgMask = 1.0 - smoothstep(0.022, 0.055, bgDist);
diffuseColor.rgb *= (1.0 - 0.18 * uPress * vSkillBgMask);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
float nonBlackLogo = smoothstep(0.002, 0.015, max(vRawBrandRgb.r, max(vRawBrandRgb.g, vRawBrandRgb.b)));
float logoMask = (1.0 - vSkillBgMask) * nonBlackLogo * vCapTopMask;
totalEmissiveRadiance += vRawBrandRgb * (logoMask * uLogoGlow);
totalEmissiveRadiance += uBrandTint * (vSkillBgMask * vCapTopMask * uSubsurface);`,
      );
  };
  return uniforms;
}

// Pure backlit shader for all 62 passive MacBook Air keycaps:
// illuminates ONLY translucent laser-etched white legends on the top face and darkens during press.
export function attachPassiveBacklight(material: THREE.MeshStandardMaterial): PassiveBacklightUniforms {
  const uniforms: PassiveBacklightUniforms = {
    uLegendGlow: { value: 0 },
    uPress: { value: 0 },
  };
  material.customProgramCacheKey = () => 'passive-keycap-backlit-v4';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uLegendGlow = uniforms.uLegendGlow;
    shader.uniforms.uPress = uniforms.uPress;
    shader.vertexShader = injectCapTopMask(shader.vertexShader);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uLegendGlow;
uniform float uPress;
varying float vCapTopMask;`,
      )
      .replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
vec4 sampledDiffuseColor = texture2D( map, vMapUv, -0.45 );
diffuseColor *= sampledDiffuseColor;
#endif
float vLegendMask = smoothstep(0.015, 0.68, max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b))) * vCapTopMask;
diffuseColor.rgb *= (1.0 - 0.18 * uPress * (1.0 - vLegendMask));`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
totalEmissiveRadiance += vec3(0.93, 0.96, 1.0) * (vLegendMask * uLegendGlow);`,
      );
  };
  return uniforms;
}

// Shared view-angle vertex shader for flush surface diffusers and LED optical halos.
const VIEW_DOT_VERTEX_SHADER = `
varying vec2 vUv;
varying float vViewDot;
void main() {
  vUv = uv;
  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
  vec3 viewDir = normalize(-mvPos.xyz);
  vec3 viewNormal = normalize(normalMatrix * normal);
  vViewDot = dot(viewNormal, viewDir);
  gl_Position = projectionMatrix * mvPos;
}`;

// Unified hollow-center perimeter Gaussian backlight diffuser shader for ALL 78 keys
// (16 skill keys + 62 passive keys of any aspect ratio).
export function createKeyDiffuserMaterial(color: THREE.ColorRepresentation = '#eef4ff'): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: true,
    side: THREE.FrontSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: 0 },
      uSelected: { value: 0 },
      uCapHalf: { value: new THREE.Vector2(0.0081, 0.00792) },
      uQuadHalf: { value: new THREE.Vector2(0.00985, 0.00967) },
    },
    vertexShader: VIEW_DOT_VERTEX_SHADER,
    fragmentShader: `
uniform vec3 uColor;
uniform float uOpacity;
uniform float uSelected;
uniform vec2 uCapHalf;
uniform vec2 uQuadHalf;
varying vec2 vUv;
varying float vViewDot;
void main() {
  if (vViewDot <= 0.01) discard;
  vec2 p = (vUv * 2.0 - 1.0) * uQuadHalf;
  float r = min(0.00142, min(uCapHalf.x, uCapHalf.y) * 0.42);
  vec2 q = abs(p) - (uCapHalf - vec2(r));
  float sdf = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  if (sdf <= -0.00010) discard;
  float inner = smoothstep(-0.00010, 0.00014, sdf);
  float d = max(0.0, sdf - 0.00010);
  float slit = 0.50 * exp(-pow(d / 0.00072, 2.0));
  float spill = 0.38 * exp(-pow(d / 0.00122, 2.0));
  float win = 1.0 - smoothstep(0.00060, 0.00164, sdf);
  float angleFade = smoothstep(0.04, 0.28, vViewDot);
  // A narrow persistent rim identifies pinned inspection independently of the soft backlight.
  float rim = 1.0 - smoothstep(0.00012, 0.00034, abs(sdf - 0.00048));
  float a = max(inner * (slit + spill) * win * uOpacity, rim * uSelected * 0.92) * angleFade;
  if (a < 0.002) discard;
  gl_FragColor = vec4(uColor, a);
}`,
  });
}

// Procedural 2-over-2 woven diamond textile braid + smooth arc-length dissolve on the
// MagSafe 3 cable (phase-locked to the baked 8-strand tubular braid normal map).
export function attachCableFade(material: THREE.MeshStandardMaterial): void {
  material.transparent = true;
  material.depthWrite = false;
  material.customProgramCacheKey = () => 'magsafe-cable-weave-fade-v2';
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec2 vCableUv;`,
      )
      .replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
vCableUv = uv;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec2 vCableUv;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
vec2 bc = vCableUv * 8.0;
float ba = bc.x + bc.y;
float bb = bc.x - bc.y;
float ia = floor(ba);
float ib = floor(bb);
float fa = fract(ba);
float fb = fract(bb);
float overA = step(mod(ia - ib, 4.0), 1.5);
float profA = sin(fa * 3.14159265);
float profB = sin(fb * 3.14159265);
float ribA = 0.94 + 0.06 * cos(fa * 18.849556);
float ribB = 0.94 + 0.06 * cos(fb * 18.849556);
float hA = profA * (0.72 + 0.28 * sin(fb * 3.14159265)) * ribA;
float hB = profB * (0.72 + 0.28 * sin(fa * 3.14159265)) * ribB;
float yarnH = mix(hB, hA, overA);
float plyTone = mix(0.93, 1.06, overA);
float braidFw = max(fwidth(ba), fwidth(bb));
float braidAa = 1.0 - smoothstep(0.35, 1.15, braidFw);
float weaveShade = mix(1.0, mix(0.64, 1.16, smoothstep(0.06, 0.92, yarnH)) * plyTone, braidAa);
diffuseColor.rgb *= weaveShade;
float cableFade = 1.0 - smoothstep(1.8, 5.2, vCableUv.y);
diffuseColor.a *= cableFade * cableFade;
if (diffuseColor.a < 0.002) discard;`,
      );
  };
}

// Physically-inspired multi-zone optical LED shader for Caps Lock and MagSafe 3 indicators:
// hot frosted micro-lens core -> tight diffraction ring -> soft Lorentzian scatter veil
// with viewing-angle attenuation so it stays flush and authentic from any 3D orbit angle.
export function createLedHalo(
  diameter: number,
  coreRadius = 0.25,
): THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  const geometry = new THREE.PlaneGeometry(diameter, diameter);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: true,
    side: THREE.FrontSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uCoreColor: { value: new THREE.Color('#ffbe52') },
      uGlowColor: { value: new THREE.Color('#ff4200') },
      uOpacity: { value: 0 },
      uCoreRadius: { value: coreRadius },
      uDarkMode: { value: 1 },
    },
    vertexShader: VIEW_DOT_VERTEX_SHADER,
    fragmentShader: `
uniform vec3 uCoreColor;
uniform vec3 uGlowColor;
uniform float uOpacity;
uniform float uCoreRadius;
uniform float uDarkMode;
varying vec2 vUv;
varying float vViewDot;
void main() {
  if (vViewDot <= 0.01) discard;
  float r = length(vUv * 2.0 - 1.0);
  if (r >= 1.0) discard;
  float core = exp(-pow(r / uCoreRadius, 2.6));
  float ring = exp(-pow(r / (uCoreRadius * 2.0), 2.0));
  float edgeMask = smoothstep(1.0, 0.22, r);
  float veil = (1.0 / (1.0 + pow(r / (uCoreRadius * 1.9), 2.5))) * edgeMask;
  float angleFade = smoothstep(0.03, 0.34, vViewDot);
  float intensity = core * 1.08 + ring * mix(0.56, 0.64, uDarkMode) + veil * mix(0.20, 0.42, uDarkMode);
  float alpha = clamp(intensity, 0.0, 1.0) * angleFade * uOpacity;
  if (alpha < 0.002) discard;
  vec3 col = mix(uGlowColor, uCoreColor, smoothstep(0.18, 0.85, core));
  col *= mix(1.0, 1.0 + 0.35 * core, uDarkMode);
  gl_FragColor = vec4(col, alpha);
  #include <colorspace_fragment>
}`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.visible = false;
  mesh.renderOrder = 2;
  return mesh;
}

// Soft floating shadow below the suspended deck that breathes gently with zero-G height
// and dynamically clears the lowest rotated 3D corner.
export function createFloatingShadow(): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
  const size = 256;
  const surface = document.createElement('canvas');
  surface.width = size;
  surface.height = size;
  const ctx = surface.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.06, size / 2, size / 2, size * 0.48);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
    grad.addColorStop(0.42, 'rgba(0, 0, 0, 0.34)');
    grad.addColorStop(0.76, 'rgba(0, 0, 0, 0.07)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(surface);
  const geometry = new THREE.PlaneGeometry(0.42, 0.31);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(0, -0.044, 0.006);
  mesh.renderOrder = -1;
  return mesh;
}

// Dispose all geometries, materials, and textures owned by an Object3D subtree.
export function releaseObject(object: THREE.Object3D): void {
  const resources = new Set<THREE.BufferGeometry | THREE.Material | THREE.Texture>();
  object.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    resources.add(node.geometry);
    const mats = Array.isArray(node.material) ? node.material : [node.material];
    for (const mat of mats) {
      resources.add(mat);
      for (const value of Object.values(mat)) {
        if (value instanceof THREE.Texture) resources.add(value);
      }
    }
  });
  for (const resource of resources) {
    if (resource instanceof THREE.Texture && resource.image && typeof resource.image.close === 'function') {
      resource.image.close();
    }
    resource.dispose();
  }
}
