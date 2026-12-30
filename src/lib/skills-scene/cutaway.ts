// Isolated 3D MacBook interior cutaway renderer and shader composite.
// Renders the optional M4 internals GLB into a lightweight cached offset tile using the exact
// live perspective camera and gooey cursor contour, then mixes linear light into eligible opaque
// exterior fragments right before Three.js r180's `opaque_fragment` stage (single ACES + sRGB pass).
// Supports smooth XOR between Focus Gooey (full chassis X-ray) and Mouse Gooey (outer portal when
// hovering over a Tab-focused X-ray MacBook; X-ray lens when hovering without Focus Gooey).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { CURSOR_ELIGIBLE_MEDIA, FOCUS_ELIGIBLE_MEDIA } from '@/components/interactive/cursor-magnet';
import {
  REVEAL_CONTOUR_BOX_SIZE,
  getActiveRevealSnapshot,
  getFocusRevealPose,
  onFocusRevealChange,
  registerRevealSurface,
  type RevealClearReason,
  type RevealContourSnapshot,
  type RevealRegistration,
} from '@/components/interactive/cursor-reveal';
import {
  computeCutawayBoxTile,
  computeCutawayMaskTransform,
  computeCutawayTile,
  configureOffsetTileCamera,
  patchCutawayFragmentShader,
  type CutawayMaskTransform,
  type CutawayPreserveVar,
  type CutawayTileLayout,
} from './cutaway-math';
import { releaseObject } from './shaders';

const REQUIRED_INTERIOR_MESHES = [
  'Chassis_Tray',
  'Logic_Board_PCBs',
  'M4_SoC_Assembly',
  'Battery_Cells',
  'Flex_Cables',
  'Speakers_Assembly',
] as const;

// Lightweight GPU budgets: monochrome radiograph uses a single ultra-fast Lambert shader
// (zero PMREM cubemap, zero MSAA, zero HalfFloat) for flat 60 fps even during Focus-XOR sweeps.
const RT_SIZE = 192;
const FOCUS_RT_MAX_W = 768;
const FOCUS_RT_MAX_H = 544;
const MASK_SCALE = 0.5;
const MASK_SIZE = Math.round(REVEAL_CONTOUR_BOX_SIZE * MASK_SCALE);
const WARMUP_FRAMES = 8;
const SLOW_FRAME_STEPDOWN_MS = 6.5;
const SLOW_FRAME_DISABLE_MS = 9.5;
const SLOW_FRAME_STREAK = 24;
const STEPDOWN_RES_SCALE = 0.65;

// Eight chassis enclosure corners in model-local metres for tight viewport overlap bounds.
const CHASSIS_CORNERS = [
  [-0.15205, 0.00115, -0.1075], [0.15205, 0.00115, -0.1075],
  [-0.15205, 0.00950, -0.1075], [0.15205, 0.00950, -0.1075],
  [-0.15205, 0.00115, 0.1075], [0.15205, 0.00115, 0.1075],
  [-0.15205, 0.00950, 0.1075], [0.15205, 0.00950, 0.1075],
].map(([x, y, z]) => new THREE.Vector3(x, y, z));

export interface CutawayMaterialTarget {
  material: THREE.MeshStandardMaterial;
  strength: number;
  preserveVar?: CutawayPreserveVar;
}

export interface CutawayUniforms {
  uCutawayTex: { value: THREE.Texture };
  uCutawayMask: { value: THREE.Texture };
  uCutawayTileBounds: { value: THREE.Vector4 };
  uCutawayTileUv: { value: THREE.Vector4 };
  uCutawayMaskStep: { value: THREE.Vector2 };
  uCutawayMaskOrigin: { value: THREE.Vector2 };
  uCutawayBoxRect: { value: THREE.Vector4 };
  uCutawayBoxRadius: { value: number };
  uCutawayFocusWeight: { value: number };
  uCutawayMouseWeight: { value: number };
  uCutawayPolarity: { value: number };
}

interface PatchedMaterialRecord {
  material: THREE.MeshStandardMaterial;
  origOnBeforeCompile: THREE.MeshStandardMaterial['onBeforeCompile'];
  origCacheKey: THREE.MeshStandardMaterial['customProgramCacheKey'];
  strengthUniform: { value: number };
}

export interface MacBookCutawayOptions {
  renderer: THREE.WebGLRenderer;
  mainScene: THREE.Scene;
  mainModel: THREE.Group;
  mainCamera: THREE.PerspectiveCamera;
  canvas: HTMLCanvasElement;
  stage: HTMLElement;
  eligibleMaterials: readonly CutawayMaterialTarget[];
  internalsUrl?: string;
  loadInternals: (url: string) => Promise<ArrayBuffer>;
  shouldSkipLoad: () => boolean;
  isInspectableAt: (clientX: number, clientY: number) => boolean;
  canAcceptReveal: () => boolean;
  onWake: () => void;
}

export interface MacBookCutawayController {
  requestLoad: () => void;
  setTheme: (dark: boolean) => void;
  invalidateRect: () => void;
  prepareFrame: () => void;
  clear: (reason?: RevealClearReason) => void;
  recoverFromRenderError: () => boolean;
  dispose: () => void;
}

export function createMacBookCutaway({
  renderer,
  mainScene,
  mainModel,
  mainCamera,
  canvas,
  stage,
  eligibleMaterials,
  internalsUrl,
  loadInternals,
  shouldSkipLoad,
  isInspectableAt,
  canAcceptReveal,
  onWake,
}: MacBookCutawayOptions): MacBookCutawayController {
  let state: 'idle' | 'loading' | 'ready' | 'disabled' | 'disposed' =
    internalsUrl && typeof Path2D !== 'undefined' ? 'idle' : 'disabled';
  let loadToken = 0;
  let darkTheme = true;
  let activeVisual = false;
  let renderedThisFrame = false;
  let tileResScale = 1;
  let warmupRemaining = WARMUP_FRAMES;
  let slowStreak = 0;
  let lastMaskPathVersion = -1;

  // Cached canvas viewport rect + cached interior render signature (skips redundant offscreen draws).
  let cachedRect: DOMRect | null = null;
  let lastRenderedRt: THREE.WebGLRenderTarget | null = null;
  let lastRenderedX0 = -1;
  let lastRenderedGlY0 = -1;
  let lastRenderedTileW = -1;
  let lastRenderedTileH = -1;
  let lastRenderedDrawW = -1;
  let lastRenderedDrawH = -1;
  let lastRenderedCamY = NaN;
  let lastRenderedCamZ = NaN;
  let lastRenderedCamAspect = NaN;
  const lastRenderedMatrix = new Float32Array(16);
  let hasLastRenderedMatrix = false;

  let revealReg: RevealRegistration | null = null;
  let unsubFocusPose: (() => void) | null = null;
  let interiorScene: THREE.Scene | null = null;
  let interiorRoot: THREE.Group | null = null;
  let interiorModel: THREE.Group | null = null;
  let hemiLight: THREE.HemisphereLight | null = null;
  let keyLight: THREE.DirectionalLight | null = null;
  let rimLight: THREE.DirectionalLight | null = null;
  let botKeyLight: THREE.DirectionalLight | null = null;
  let botRimLight: THREE.DirectionalLight | null = null;
  let renderTarget: THREE.WebGLRenderTarget | null = null;
  let focusRenderTarget: THREE.WebGLRenderTarget | null = null;
  let maskCtx: CanvasRenderingContext2D | null = null;
  let maskTexture: THREE.CanvasTexture | null = null;
  let sharedUniforms: CutawayUniforms | null = null;
  const patchedMaterials: PatchedMaterialRecord[] = [];

  const tileCamera = new THREE.PerspectiveCamera();
  const bufSize = new THREE.Vector2();
  const tileLayout: CutawayTileLayout = {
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
  const maskTransform: CutawayMaskTransform = { stepX: 0, stepY: 0, originX: 0, originY: 0 };
  const prevViewport = new THREE.Vector4();
  const prevScissor = new THREE.Vector4();
  const prevClearColor = new THREE.Color();
  const cornerScratch = new THREE.Vector3();
  const hullBounds = { left: 0, top: 0, right: 0, bottom: 0 };
  const focusBoxScratch = { left: 0, top: 0, right: 0, bottom: 0 };

  const eligibleMedia = typeof window !== 'undefined' ? window.matchMedia(CURSOR_ELIGIBLE_MEDIA) : null;
  const focusMedia = typeof window !== 'undefined' ? window.matchMedia(FOCUS_ELIGIBLE_MEDIA) : null;

  function invalidateRect() {
    cachedRect = null;
  }

  function invalidateRenderCache() {
    hasLastRenderedMatrix = false;
    lastRenderedRt = null;
  }

  function getCanvasRect(): DOMRect {
    cachedRect ??= canvas.getBoundingClientRect();
    return cachedRect;
  }

  function ensureFocusRenderTarget(targetW: number, targetH: number): THREE.WebGLRenderTarget {
    const w = Math.max(RT_SIZE, Math.min(FOCUS_RT_MAX_W, Math.ceil(targetW / 64) * 64));
    const h = Math.max(RT_SIZE, Math.min(FOCUS_RT_MAX_H, Math.ceil(targetH / 64) * 64));
    if (focusRenderTarget && focusRenderTarget.width === w && focusRenderTarget.height === h) {
      return focusRenderTarget;
    }
    focusRenderTarget?.dispose();
    invalidateRenderCache();
    focusRenderTarget = new THREE.WebGLRenderTarget(w, h, {
      depthBuffer: true,
      stencilBuffer: false,
      type: THREE.UnsignedByteType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      generateMipmaps: false,
      samples: 0,
    });
    return focusRenderTarget;
  }

  function projectChassisBounds(): { left: number; top: number; right: number; bottom: number } | null {
    const rect = getCanvasRect();
    if (
      rect.width <= 0 ||
      rect.height <= 0 ||
      rect.bottom <= 0 ||
      rect.top >= window.innerHeight ||
      rect.right <= 0 ||
      rect.left >= window.innerWidth
    ) {
      return null;
    }
    mainModel.parent?.updateMatrixWorld(true);
    mainModel.updateMatrixWorld(true);
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const pt of CHASSIS_CORNERS) {
      cornerScratch.copy(pt).applyMatrix4(mainModel.matrixWorld).project(mainCamera);
      const sx = rect.left + (cornerScratch.x * 0.5 + 0.5) * rect.width;
      const sy = rect.top + (0.5 - cornerScratch.y * 0.5) * rect.height;
      if (sx < minX) minX = sx;
      if (sx > maxX) maxX = sx;
      if (sy < minY) minY = sy;
      if (sy > maxY) maxY = sy;
    }
    if (!Number.isFinite(minX) || maxX <= minX || maxY <= minY) return null;
    hullBounds.left = minX;
    hullBounds.top = minY;
    hullBounds.right = maxX;
    hullBounds.bottom = maxY;
    return hullBounds;
  }

  function syncThemeLights() {
    if (sharedUniforms) {
      // Dark theme (inverting gooey turns canvas bright white) -> polarity 1.0 -> yields dbrand Light X-ray.
      // Light theme (inverting gooey turns canvas deep black)  -> polarity 0.0 -> yields dbrand Dark X-ray.
      sharedUniforms.uCutawayPolarity.value = darkTheme ? 1 : 0;
    }
    if (!hemiLight || !keyLight || !rimLight || !botKeyLight || !botRimLight) return;
    hemiLight.intensity = 0.88;
    keyLight.intensity = 0.44;
    rimLight.intensity = 0.14;
    botKeyLight.intensity = 0.44;
    botRimLight.intensity = 0.14;
  }

  function resetVisualState() {
    activeVisual = false;
    renderedThisFrame = false;
    if (sharedUniforms) {
      sharedUniforms.uCutawayFocusWeight.value = 0;
      sharedUniforms.uCutawayMouseWeight.value = 0;
    }
    delete stage.dataset.cutawayActive;
    delete stage.dataset.cutawayMode;
  }

  function restoreMaterials() {
    for (const rec of patchedMaterials) {
      rec.material.onBeforeCompile = rec.origOnBeforeCompile;
      rec.material.customProgramCacheKey = rec.origCacheKey;
      rec.material.needsUpdate = true;
    }
    patchedMaterials.length = 0;
  }

  function releaseGpuResources() {
    restoreMaterials();
    invalidateRenderCache();
    if (interiorModel) {
      releaseObject(interiorModel);
      interiorModel = null;
    }
    if (interiorScene) {
      interiorScene.environment = null;
      interiorScene.clear();
      interiorScene = null;
    }
    interiorRoot = null;
    hemiLight = null;
    keyLight = null;
    rimLight = null;
    botKeyLight = null;
    botRimLight = null;
    if (renderTarget) {
      renderTarget.dispose();
      renderTarget = null;
    }
    if (focusRenderTarget) {
      focusRenderTarget.dispose();
      focusRenderTarget = null;
    }
    if (maskTexture) {
      maskTexture.dispose();
      maskTexture = null;
    }
    maskCtx = null;
    sharedUniforms = null;
  }

  function disableCutaway() {
    if (state === 'disabled' || state === 'disposed') return;
    state = 'disabled';
    loadToken++;
    resetVisualState();
    revealReg?.unregister();
    revealReg = null;
    unsubFocusPose?.();
    unsubFocusPose = null;
    releaseGpuResources();
    delete stage.dataset.cutawayReady;
  }

  function updateMaskCanvas(snapshot: Readonly<RevealContourSnapshot>) {
    if (!maskCtx || !maskTexture) return;
    if (snapshot.pathVersion === lastMaskPathVersion) return;
    lastMaskPathVersion = snapshot.pathVersion;

    maskCtx.setTransform(1, 0, 0, 1, 0, 0);
    maskCtx.clearRect(0, 0, MASK_SIZE, MASK_SIZE);
    if (!snapshot.fluidPath) {
      maskTexture.needsUpdate = true;
      return;
    }
    // Fill exact fluidPath at 0.5x scale (4x fewer GPU upload bytes) with bilinear smoothing.
    maskCtx.setTransform(MASK_SCALE, 0, 0, MASK_SCALE, 0, 0);
    maskCtx.fillStyle = '#ffffff';
    maskCtx.fill(new Path2D(snapshot.fluidPath));
    maskTexture.needsUpdate = true;
  }

  function attachShaders(uniforms: CutawayUniforms) {
    for (const target of eligibleMaterials) {
      const mat = target.material;
      const origOnBeforeCompile = mat.onBeforeCompile;
      const origCacheKey = mat.customProgramCacheKey;
      const strengthUniform = { value: target.strength };
      const preserveVar = target.preserveVar;

      mat.customProgramCacheKey = function customProgramCacheKey() {
        const base = typeof origCacheKey === 'function' ? origCacheKey.call(this) : '';
        return `${base}|cutaway-v2:${preserveVar ?? 'base'}`;
      };
      mat.onBeforeCompile = function onBeforeCompile(shader, glRenderer) {
        if (typeof origOnBeforeCompile === 'function') {
          origOnBeforeCompile.call(this, shader, glRenderer);
        }
        shader.uniforms.uCutawayTex = uniforms.uCutawayTex;
        shader.uniforms.uCutawayMask = uniforms.uCutawayMask;
        shader.uniforms.uCutawayTileBounds = uniforms.uCutawayTileBounds;
        shader.uniforms.uCutawayTileUv = uniforms.uCutawayTileUv;
        shader.uniforms.uCutawayMaskStep = uniforms.uCutawayMaskStep;
        shader.uniforms.uCutawayMaskOrigin = uniforms.uCutawayMaskOrigin;
        shader.uniforms.uCutawayBoxRect = uniforms.uCutawayBoxRect;
        shader.uniforms.uCutawayBoxRadius = uniforms.uCutawayBoxRadius;
        shader.uniforms.uCutawayFocusWeight = uniforms.uCutawayFocusWeight;
        shader.uniforms.uCutawayMouseWeight = uniforms.uCutawayMouseWeight;
        shader.uniforms.uCutawayPolarity = uniforms.uCutawayPolarity;
        shader.uniforms.uCutawayStrength = strengthUniform;
        shader.fragmentShader = patchCutawayFragmentShader(shader.fragmentShader, preserveVar);
      };
      mat.needsUpdate = true;
      patchedMaterials.push({ material: mat, origOnBeforeCompile, origCacheKey, strengthUniform });
    }
  }

  async function installInterior(parsedModel: THREE.Group, token: number) {
    // Validate required internal assemblies before enabling cutaway or patching exterior shaders.
    for (const meshName of REQUIRED_INTERIOR_MESHES) {
      const found = parsedModel.getObjectByName(meshName);
      if (!(found instanceof THREE.Mesh)) {
        throw new Error(`Missing interior mesh "${meshName}"`);
      }
    }

    const anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
    parsedModel.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      const srcMat = Array.isArray(node.material) ? node.material[0] : node.material;
      if (srcMat instanceof THREE.MeshStandardMaterial) {
        if (srcMat.map) srcMat.map.anisotropy = anisotropy;
        // Convert heavy PBR StandardMaterial (IBL/GGX) -> ultra-light LambertMaterial sharing
        // 1 tiny shader program for monochrome radiographs (cuts offscreen fragment cost ~10x).
        const fastMat = new THREE.MeshLambertMaterial({
          color: srcMat.color.clone(),
          map: srcMat.map,
        });
        node.material = fastMat;
        srcMat.map = null;
        srcMat.dispose();
      }
    });

    const rt = new THREE.WebGLRenderTarget(RT_SIZE, RT_SIZE, {
      depthBuffer: true,
      stencilBuffer: false,
      type: THREE.UnsignedByteType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      generateMipmaps: false,
      samples: 0,
    });

    const mCanvas = document.createElement('canvas');
    mCanvas.width = MASK_SIZE;
    mCanvas.height = MASK_SIZE;
    const mCtx = mCanvas.getContext('2d');
    if (!mCtx) {
      rt.dispose();
      throw new Error('Canvas2D context unavailable for cutaway mask');
    }
    const mTex = new THREE.CanvasTexture(mCanvas);
    mTex.flipY = false;
    mTex.generateMipmaps = false;
    mTex.minFilter = THREE.LinearFilter;
    mTex.magFilter = THREE.LinearFilter;
    mTex.wrapS = THREE.ClampToEdgeWrapping;
    mTex.wrapT = THREE.ClampToEdgeWrapping;

    const iScene = new THREE.Scene();
    // Symmetrical top (+Y) & bottom (-Y) radiographic lighting so front (keyboard side) and
    // flipped backside (underside teardown) render with identical dbrand contrast in both themes.
    const iHemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 0.88);
    const iKey = new THREE.DirectionalLight('#ffffff', 0.44);
    iKey.position.set(0.10, 0.60, 0.18);
    const iRim = new THREE.DirectionalLight('#ffffff', 0.14);
    iRim.position.set(-0.20, 0.40, -0.25);
    const iBotKey = new THREE.DirectionalLight('#ffffff', 0.44);
    iBotKey.position.set(-0.10, -0.60, 0.18);
    const iBotRim = new THREE.DirectionalLight('#ffffff', 0.14);
    iBotRim.position.set(0.20, -0.40, -0.25);
    iScene.add(iHemi, iKey, iRim, iBotKey, iBotRim);

    const iRoot = new THREE.Group();
    iRoot.matrixAutoUpdate = false;
    iRoot.add(parsedModel);
    iScene.add(iRoot);

    const uniforms: CutawayUniforms = {
      uCutawayTex: { value: rt.texture },
      uCutawayMask: { value: mTex },
      uCutawayTileBounds: { value: new THREE.Vector4(0, 0, 1, 1) },
      uCutawayTileUv: { value: new THREE.Vector4(1, 1, 0.5 / RT_SIZE, 0.5 / RT_SIZE) },
      uCutawayMaskStep: { value: new THREE.Vector2(0, 0) },
      uCutawayMaskOrigin: { value: new THREE.Vector2(0, 0) },
      uCutawayBoxRect: { value: new THREE.Vector4(0, 0, 1, 1) },
      uCutawayBoxRadius: { value: 0 },
      uCutawayFocusWeight: { value: 0 },
      uCutawayMouseWeight: { value: 0 },
      uCutawayPolarity: { value: darkTheme ? 1 : 0 },
    };

    interiorScene = iScene;
    interiorRoot = iRoot;
    interiorModel = parsedModel;
    hemiLight = iHemi;
    keyLight = iKey;
    rimLight = iRim;
    botKeyLight = iBotKey;
    botRimLight = iBotRim;
    renderTarget = rt;
    maskCtx = mCtx;
    maskTexture = mTex;
    sharedUniforms = uniforms;
    syncThemeLights();

    // Pre-compile interior and patched exterior shaders asynchronously (KHR_parallel_shader_compile)
    // so first-hover activation never freezes the main thread; abort cleanly if disposed mid-compile.
    attachShaders(uniforms);
    const prevTarget = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(rt);
      if (typeof renderer.compileAsync === 'function') {
        await renderer.compileAsync(iScene, mainCamera);
      } else {
        renderer.compile(iScene, mainCamera);
      }
    } finally {
      renderer.setRenderTarget(prevTarget);
    }
    if (token !== loadToken || state !== 'loading') return;

    if (typeof renderer.compileAsync === 'function') {
      await renderer.compileAsync(mainScene, mainCamera);
    } else {
      renderer.compile(mainScene, mainCamera);
    }
    if (token !== loadToken || state !== 'loading') return;

    // Verify no WebGL context loss or non-runnable cutaway shader program occurred during compilation.
    const gl = renderer.getContext();
    if (gl.isContextLost()) {
      throw new Error('WebGL context lost during cutaway shader compilation');
    }
    const programs = renderer.info.programs as Array<{ diagnostics?: { runnable?: boolean } }> | null;
    if (programs?.some((prog) => prog.diagnostics && prog.diagnostics.runnable === false)) {
      throw new Error('Cutaway shader program failed compilation');
    }

    state = 'ready';
    stage.dataset.cutawayReady = 'true';
    revealReg?.invalidate();
    onWake();
  }

  function requestLoad() {
    if (state !== 'idle' || !internalsUrl) return;
    if (eligibleMedia && !eligibleMedia.matches && (!focusMedia || !focusMedia.matches)) return;
    if (shouldSkipLoad()) return;

    state = 'loading';
    const token = ++loadToken;
    void loadInternals(internalsUrl)
      .then((rawBytes) => {
        if (token !== loadToken || state !== 'loading') return null;
        return new GLTFLoader().parseAsync(rawBytes.slice(0), '');
      })
      .then(async (gltf) => {
        if (!gltf) return;
        if (token !== loadToken || state !== 'loading') {
          releaseObject(gltf.scene);
          return;
        }
        try {
          await installInterior(gltf.scene, token);
        } catch {
          if (interiorModel !== gltf.scene) releaseObject(gltf.scene);
          if (token === loadToken && state === 'loading') disableCutaway();
        }
      })
      .catch(() => {
        if (token !== loadToken || state !== 'loading') return;
        disableCutaway();
      });
  }

  function canReuseInteriorRender(activeRt: THREE.WebGLRenderTarget, tile: CutawayTileLayout): boolean {
    if (
      !hasLastRenderedMatrix ||
      lastRenderedRt !== activeRt ||
      lastRenderedX0 !== tile.x0 ||
      lastRenderedGlY0 !== tile.glY0 ||
      lastRenderedTileW !== tile.tileW ||
      lastRenderedTileH !== tile.tileH ||
      lastRenderedDrawW !== tile.drawW ||
      lastRenderedDrawH !== tile.drawH ||
      Math.abs(mainCamera.position.y - lastRenderedCamY) > 1e-5 ||
      Math.abs(mainCamera.position.z - lastRenderedCamZ) > 1e-5 ||
      Math.abs(mainCamera.aspect - lastRenderedCamAspect) > 1e-5
    ) {
      return false;
    }
    const elems = mainModel.matrixWorld.elements;
    for (let i = 0; i < 16; i++) {
      if (Math.abs(elems[i] - lastRenderedMatrix[i]) > 1e-5) return false;
    }
    return true;
  }

  function recordInteriorRender(activeRt: THREE.WebGLRenderTarget, tile: CutawayTileLayout) {
    lastRenderedRt = activeRt;
    lastRenderedX0 = tile.x0;
    lastRenderedGlY0 = tile.glY0;
    lastRenderedTileW = tile.tileW;
    lastRenderedTileH = tile.tileH;
    lastRenderedDrawW = tile.drawW;
    lastRenderedDrawH = tile.drawH;
    lastRenderedCamY = mainCamera.position.y;
    lastRenderedCamZ = mainCamera.position.z;
    lastRenderedCamAspect = mainCamera.aspect;
    lastRenderedMatrix.set(mainModel.matrixWorld.elements);
    hasLastRenderedMatrix = true;
  }

  function prepareFrame() {
    renderedThisFrame = false;
    if (state !== 'ready' || !revealReg || !interiorScene || !interiorRoot || !renderTarget || !sharedUniforms) {
      if (activeVisual) resetVisualState();
      return;
    }

    if (!canAcceptReveal()) {
      if (activeVisual) resetVisualState();
      return;
    }

    const focusPose = getFocusRevealPose();
    const snap = getActiveRevealSnapshot(revealReg.token);
    const hull = projectChassisBounds();
    if (!hull) {
      if (activeVisual) resetVisualState();
      return;
    }

    // Evaluate BOTH Focus Gooey and Mouse Fluid Gooey independently for smooth XOR layering:
    // - Focus alone -> full-chassis X-ray internals
    // - Mouse alone -> circular 50 px X-ray internals
    // - Mouse ON TOP of Focus -> XOR punches an outer-layer MacBook portal right inside the mouse gooey!
    let useFocusBox = false;
    if (focusPose.active && focusPose.opacity > 0.005 && focusPose.width > 1 && focusPose.height > 1) {
      focusBoxScratch.left = focusPose.x - focusPose.width * 0.5;
      focusBoxScratch.top = focusPose.y - focusPose.height * 0.5;
      focusBoxScratch.right = focusPose.x + focusPose.width * 0.5;
      focusBoxScratch.bottom = focusPose.y + focusPose.height * 0.5;
      if (
        focusBoxScratch.right > hull.left &&
        focusBoxScratch.left < hull.right &&
        focusBoxScratch.bottom > hull.top &&
        focusBoxScratch.top < hull.bottom
      ) {
        useFocusBox = true;
      }
    }

    let useMouseFluid = false;
    if (snap && snap.weight > 0.001 && snap.shape === 'fluid') {
      const gooHalf = snap.baseRadius * snap.scale + 10;
      const overlapsChassis =
        snap.poseX + gooHalf > hull.left &&
        snap.poseX - gooHalf < hull.right &&
        snap.poseY + gooHalf > hull.top &&
        snap.poseY - gooHalf < hull.bottom;
      if (overlapsChassis || isInspectableAt(snap.rawX, snap.rawY)) {
        useMouseFluid = true;
      } else if (!useFocusBox) {
        resetVisualState();
        revealReg.clear('disqualified');
        return;
      }
    }

    if (!useFocusBox && !useMouseFluid) {
      if (activeVisual) resetVisualState();
      return;
    }

    const rect = getCanvasRect();
    renderer.getDrawingBufferSize(bufSize);
    const bufW = bufSize.x;
    const bufH = bufSize.y;
    const activeRt = useFocusBox ? ensureFocusRenderTarget(bufW, bufH) : renderTarget;
    const tile = useFocusBox
      ? computeCutawayBoxTile(
          focusBoxScratch,
          rect,
          bufW,
          bufH,
          activeRt.width,
          activeRt.height,
          tileResScale,
          tileLayout,
        )
      : computeCutawayTile(
          snap!,
          rect,
          bufW,
          bufH,
          activeRt.width,
          activeRt.height,
          tileResScale,
          tileLayout,
        );
    if (!tile.valid) {
      if (activeVisual) resetVisualState();
      return;
    }

    const passStart = performance.now();
    let drewInterior = false;

    try {
      if (useMouseFluid && snap) updateMaskCanvas(snap);

      // Mirror the exterior model's exact world transform (including rig float/tilt and single offset).
      mainModel.parent?.updateMatrixWorld(true);
      mainModel.updateMatrixWorld(true);

      if (!canReuseInteriorRender(activeRt, tile)) {
        const prevTarget = renderer.getRenderTarget();
        const prevScissorTest = renderer.getScissorTest();
        renderer.getViewport(prevViewport);
        renderer.getScissor(prevScissor);
        renderer.getClearColor(prevClearColor);
        const prevClearAlpha = renderer.getClearAlpha();

        try {
          interiorRoot.matrix.copy(mainModel.matrixWorld);
          interiorRoot.matrixWorld.copy(mainModel.matrixWorld);
          interiorRoot.updateMatrixWorld(true);

          configureOffsetTileCamera(tileCamera, mainCamera, bufW, bufH, tile);

          activeRt.viewport.set(0, 0, tile.drawW, tile.drawH);
          activeRt.scissor.set(0, 0, tile.drawW, tile.drawH);
          activeRt.scissorTest = true;
          renderer.setRenderTarget(activeRt);
          renderer.setClearColor(0x000000, 0);
          renderer.clear(true, true, false);
          renderer.render(interiorScene, tileCamera);
          recordInteriorRender(activeRt, tile);
          drewInterior = true;
        } finally {
          renderer.setScissorTest(false);
          renderer.setRenderTarget(prevTarget);
          renderer.setViewport(prevViewport);
          renderer.setScissor(prevScissor);
          renderer.setScissorTest(prevScissorTest);
          renderer.setClearColor(prevClearColor, prevClearAlpha);
        }
      }

      sharedUniforms.uCutawayTex.value = activeRt.texture;
      sharedUniforms.uCutawayTileBounds.value.set(tile.x0, tile.glY0, 1 / tile.tileW, 1 / tile.tileH);
      sharedUniforms.uCutawayTileUv.value.set(
        tile.drawW / activeRt.width,
        tile.drawH / activeRt.height,
        0.5 / activeRt.width,
        0.5 / activeRt.height,
      );

      if (useFocusBox) {
        const boxCenterGlX = (focusPose.x - rect.left) * tile.sx;
        const boxCenterGlY = bufH - (focusPose.y - rect.top) * tile.sy;
        sharedUniforms.uCutawayBoxRect.value.set(
          boxCenterGlX,
          boxCenterGlY,
          (focusPose.width * 0.5) * tile.sx,
          (focusPose.height * 0.5) * tile.sy,
        );
        sharedUniforms.uCutawayBoxRadius.value = focusPose.radius * Math.min(tile.sx, tile.sy);
        sharedUniforms.uCutawayFocusWeight.value = focusPose.opacity;
      } else {
        sharedUniforms.uCutawayFocusWeight.value = 0;
      }

      if (useMouseFluid && snap) {
        const m = computeCutawayMaskTransform(snap, rect, tile.sx, tile.sy, maskTransform);
        sharedUniforms.uCutawayMaskStep.value.set(m.stepX, m.stepY);
        sharedUniforms.uCutawayMaskOrigin.value.set(m.originX, m.originY);
        sharedUniforms.uCutawayMouseWeight.value = snap.weight;
      } else {
        sharedUniforms.uCutawayMouseWeight.value = 0;
      }

      activeVisual = true;
      renderedThisFrame = true;
      const modeLabel = useFocusBox ? (useMouseFluid ? 'xor' : 'focus') : 'mouse';
      if (stage.dataset.cutawayActive !== 'true') {
        stage.dataset.cutawayActive = 'true';
      }
      if (stage.dataset.cutawayMode !== modeLabel) {
        stage.dataset.cutawayMode = modeLabel;
      }
    } catch {
      disableCutaway();
      return;
    }

    // Monitor optional cutaway GPU/CPU pass cost only on frames that actually rendered the interior.
    if (drewInterior) {
      const passMs = performance.now() - passStart;
      if (warmupRemaining > 0) {
        warmupRemaining--;
      } else if (tileResScale > STEPDOWN_RES_SCALE && passMs > SLOW_FRAME_STEPDOWN_MS) {
        if (++slowStreak >= SLOW_FRAME_STREAK) {
          tileResScale = STEPDOWN_RES_SCALE;
          slowStreak = 0;
        }
      } else if (tileResScale <= STEPDOWN_RES_SCALE && passMs > SLOW_FRAME_DISABLE_MS) {
        if (++slowStreak >= SLOW_FRAME_STREAK) {
          disableCutaway();
        }
      } else {
        slowStreak = Math.max(0, slowStreak - 1);
      }
    }
  }

  function clear(reason: RevealClearReason = 'disqualified') {
    const wasActive = activeVisual;
    resetVisualState();
    revealReg?.clear(reason);
    if (wasActive) onWake();
  }

  function recoverFromRenderError(): boolean {
    if (!renderedThisFrame && state !== 'ready') return false;
    disableCutaway();
    return true;
  }

  function setTheme(dark: boolean) {
    darkTheme = dark;
    syncThemeLights();
  }

  function dispose() {
    if (state === 'disposed') return;
    state = 'disposed';
    loadToken++;
    resetVisualState();
    revealReg?.unregister();
    revealReg = null;
    unsubFocusPose?.();
    unsubFocusPose = null;
    releaseGpuResources();
    delete stage.dataset.cutawayReady;
  }

  if (state !== 'disabled') {
    const syncFocusPose = () => {
      const fp = getFocusRevealPose();
      if (fp.active && fp.opacity > 0.005 && fp.target === canvas) {
        if (!canAcceptReveal()) return;
        if (state === 'idle') requestLoad();
        onWake();
      } else if (activeVisual) {
        onWake();
      }
    };
    unsubFocusPose = onFocusRevealChange(syncFocusPose);
    syncFocusPose();
    revealReg = registerRevealSurface({
      kind: 'macbook',
      element: canvas,
      preserveCursorAppearance: true,
      revealOnOverlap: true,
      instantClip: true,
      getBounds() {
        return canAcceptReveal() ? projectChassisBounds() : null;
      },
      canReveal() {
        if (!canAcceptReveal()) return false;
        if (state === 'idle') requestLoad();
        return state === 'ready';
      },
      onContour() {
        onWake();
      },
      onClear() {
        resetVisualState();
        onWake();
      },
    });
  }

  return {
    requestLoad,
    setTheme,
    invalidateRect,
    prepareFrame,
    clear,
    recoverFromRenderError,
    dispose,
  };
}
