// Isolated 3D MacBook interior cutaway renderer and shader composite.
// Renders the optional M4 internals GLB into one bounded full-frame texture using the exact
// live perspective camera, then mixes linear light through the live gooey masks into eligible opaque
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
  computeCutawayFrameSize,
  computeCutawayMaskTransform,
  patchCutawayFragmentShader,
  type CutawayMaskTransform,
  type CutawayPreserveVar,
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

// Bounded RGBA8 render target without MSAA; Lambert materials avoid a second PBR pass.
// Step down the texture size when sustained CPU submission time is high.
const RT_MAX_W = 1440;
const RT_MAX_H = 1024;
const MASK_SCALE = 0.5;
const MASK_SIZE = Math.round(REVEAL_CONTOUR_BOX_SIZE * MASK_SCALE);
const WARMUP_FRAMES = 8;
const SLOW_FRAME_STEPDOWN_MS = 6.5;
const SLOW_FRAME_STREAK = 24;
const STEPDOWN_RES_SCALE = 0.75;

// Eight chassis enclosure corners in model-local metres for tight viewport overlap bounds.
const CHASSIS_CORNERS = [
  [-0.15205, 0.00115, -0.1075], [0.15205, 0.00115, -0.1075],
  [-0.15205, 0.00950, -0.1075], [0.15205, 0.00950, -0.1075],
  [-0.15205, 0.00115, 0.1075], [0.15205, 0.00115, 0.1075],
  [-0.15205, 0.00950, 0.1075], [0.15205, 0.00950, 0.1075],
].map(([x, y, z]) => new THREE.Vector3(x, y, z));

interface CutawayMaterialTarget {
  material: THREE.MeshStandardMaterial;
  strength: number;
  preserveVar?: CutawayPreserveVar;
}

interface CutawayUniforms {
  uCutawayTex: { value: THREE.Texture };
  uCutawayMask: { value: THREE.Texture };
  uCutawayBufferInv: { value: THREE.Vector2 };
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
}

interface MacBookCutawayOptions {
  renderer: THREE.WebGLRenderer;
  mainScene: THREE.Scene;
  mainModel: THREE.Group;
  mainCamera: THREE.PerspectiveCamera;
  canvas: HTMLCanvasElement;
  getCanvasRect: () => DOMRect;
  stage: HTMLElement;
  eligibleMaterials: readonly CutawayMaterialTarget[];
  internalsUrl?: string;
  loadInternals: (url: string) => Promise<ArrayBuffer>;
  shouldSkipLoad: () => boolean;
  isInspectableAt: (clientX: number, clientY: number) => boolean;
  canRenderReveal: () => boolean;
  canAcceptPointerReveal: () => boolean;
  onWake: () => void;
}

export interface MacBookCutawayController {
  requestLoad: () => void;
  setTheme: (dark: boolean) => void;
  prepareFrame: () => void;
  clear: (reason: RevealClearReason) => void;
  clearPointer: (reason: RevealClearReason) => void;
  recoverFromRenderError: () => boolean;
  dispose: () => void;
}

export function createMacBookCutaway({
  renderer,
  mainScene,
  mainModel,
  mainCamera,
  canvas,
  getCanvasRect,
  stage,
  eligibleMaterials,
  internalsUrl,
  loadInternals,
  shouldSkipLoad,
  isInspectableAt,
  canRenderReveal,
  canAcceptPointerReveal,
  onWake,
}: MacBookCutawayOptions): MacBookCutawayController {
  let state: 'idle' | 'loading' | 'ready' | 'disabled' | 'disposed' =
    internalsUrl && typeof Path2D !== 'undefined' ? 'idle' : 'disabled';
  let darkTheme = true;
  let activeVisual = false;
  let quality = 1;
  let warmupRemaining = WARMUP_FRAMES;
  let slowStreak = 0;
  let lastMaskPathVersion = -1;

  // Exact model + camera cache. The cursor never invalidates interior projection.
  const lastRenderedMatrix = new THREE.Matrix4();
  const lastRenderedView = new THREE.Matrix4();
  const lastRenderedProjection = new THREE.Matrix4();
  let hasLastRenderedMatrix = false;

  let revealReg: RevealRegistration | null = null;
  let unsubFocusPose: (() => void) | null = null;
  let interiorScene: THREE.Scene | null = null;
  let interiorRoot: THREE.Group | null = null;
  let interiorModel: THREE.Group | null = null;
  let renderTarget: THREE.WebGLRenderTarget | null = null;
  let maskCtx: CanvasRenderingContext2D | null = null;
  let maskTexture: THREE.CanvasTexture | null = null;
  let sharedUniforms: CutawayUniforms | null = null;
  const patchedMaterials: PatchedMaterialRecord[] = [];

  const bufSize = new THREE.Vector2();
  const frameSize = { width: 0, height: 0 };
  const maskTransform: CutawayMaskTransform = { stepX: 0, stepY: 0, originX: 0, originY: 0 };
  const prevViewport = new THREE.Vector4();
  const prevScissor = new THREE.Vector4();
  const prevClearColor = new THREE.Color();
  const cornerScratch = new THREE.Vector3();
  const hullBounds = { left: 0, top: 0, right: 0, bottom: 0 };

  const eligibleMedia = typeof window !== 'undefined' ? window.matchMedia(CURSOR_ELIGIBLE_MEDIA) : null;
  const focusMedia = typeof window !== 'undefined' ? window.matchMedia(FOCUS_ELIGIBLE_MEDIA) : null;

  function invalidateRenderCache() {
    hasLastRenderedMatrix = false;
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
    // Only the root transform is used by the chassis corners; do not traverse
    // the entire keyboard hierarchy on every contour hit test.
    mainModel.updateWorldMatrix(true, false);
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

  function resetVisualState() {
    activeVisual = false;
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
    if (renderTarget) {
      renderTarget.dispose();
      renderTarget = null;
    }
    if (maskTexture) {
      maskTexture.dispose();
      maskTexture = null;
    }
    maskCtx = null;
    sharedUniforms = null;
  }

  function stopCutaway(nextState: 'disabled' | 'disposed') {
    if (state === nextState || state === 'disposed') return;
    state = nextState;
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
        return `${base}|cutaway-full-frame:${preserveVar ?? 'base'}`;
      };
      mat.onBeforeCompile = function onBeforeCompile(shader, glRenderer) {
        if (typeof origOnBeforeCompile === 'function') {
          origOnBeforeCompile.call(this, shader, glRenderer);
        }
        shader.uniforms.uCutawayTex = uniforms.uCutawayTex;
        shader.uniforms.uCutawayMask = uniforms.uCutawayMask;
        shader.uniforms.uCutawayBufferInv = uniforms.uCutawayBufferInv;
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
      patchedMaterials.push({ material: mat, origOnBeforeCompile, origCacheKey });
    }
  }

  function installInterior(parsedModel: THREE.Group) {
    // Own the parsed model immediately, including validation or setup failures.
    interiorModel = parsedModel;
    // Validate required internal assemblies before enabling cutaway or patching exterior shaders.
    for (const meshName of REQUIRED_INTERIOR_MESHES) {
      const found = parsedModel.getObjectByName(meshName);
      if (!(found instanceof THREE.Mesh)) {
        throw new Error(`Missing interior mesh "${meshName}"`);
      }
    }

    const anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
    const converted = new Map<THREE.MeshStandardMaterial, THREE.MeshLambertMaterial>();
    function toLambert(material: THREE.Material) {
      if (!(material instanceof THREE.MeshStandardMaterial)) return material;
      const existing = converted.get(material);
      if (existing) return existing;
      if (material.map) material.map.anisotropy = anisotropy;
      const fastMaterial = new THREE.MeshLambertMaterial({ color: material.color, map: material.map });
      converted.set(material, fastMaterial);
      return fastMaterial;
    }
    parsedModel.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      node.material = Array.isArray(node.material) ? node.material.map(toLambert) : toLambert(node.material);
    });
    // Preserve shared color textures; disposing a material does not dispose its texture.
    for (const material of converted.keys()) material.dispose();

    const rt = new THREE.WebGLRenderTarget(1, 1, {
      depthBuffer: true,
      stencilBuffer: false,
      type: THREE.UnsignedByteType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      generateMipmaps: false,
      samples: 0,
    });

    renderTarget = rt;
    const mCanvas = document.createElement('canvas');
    mCanvas.width = MASK_SIZE;
    mCanvas.height = MASK_SIZE;
    const mCtx = mCanvas.getContext('2d');
    if (!mCtx) throw new Error('Canvas2D context unavailable for cutaway mask');
    maskCtx = mCtx;
    const mTex = new THREE.CanvasTexture(mCanvas);
    maskTexture = mTex;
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
      uCutawayBufferInv: { value: new THREE.Vector2(1, 1) },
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
    sharedUniforms = uniforms;

    // Compile once while the renderer/resources are still owned by this
    // synchronous installation. Three r180's compileAsync timer can inspect
    // disposed material properties if the view is removed while polling.
    const prevTarget = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(rt);
      renderer.compile(iScene, mainCamera);
    } finally {
      renderer.setRenderTarget(prevTarget);
    }
    attachShaders(uniforms);
    renderer.compile(mainScene, mainCamera);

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
    void loadInternals(internalsUrl)
      .then((bytes) => state === 'loading' ? new GLTFLoader().parseAsync(bytes.slice(0), '') : null)
      .then((gltf) => {
        if (!gltf) return;
        if (state !== 'loading') {
          releaseObject(gltf.scene);
          return;
        }
        installInterior(gltf.scene);
      })
      .catch(() => {
        if (state === 'loading') stopCutaway('disabled');
      });
  }

  function canReuseInteriorRender(): boolean {
    return hasLastRenderedMatrix &&
      lastRenderedMatrix.equals(mainModel.matrixWorld) &&
      lastRenderedView.equals(mainCamera.matrixWorldInverse) &&
      lastRenderedProjection.equals(mainCamera.projectionMatrix);
  }

  function recordInteriorRender() {
    lastRenderedMatrix.copy(mainModel.matrixWorld);
    lastRenderedView.copy(mainCamera.matrixWorldInverse);
    lastRenderedProjection.copy(mainCamera.projectionMatrix);
    hasLastRenderedMatrix = true;
  }

  function prepareFrame() {
    if (state !== 'ready' || !revealReg || !interiorScene || !interiorRoot || !renderTarget || !sharedUniforms) {
      if (activeVisual) resetVisualState();
      return;
    }

    if (!canRenderReveal()) {
      if (activeVisual) resetVisualState();
      return;
    }

    const focusPose = getFocusRevealPose();
    const snap = canAcceptPointerReveal() ? getActiveRevealSnapshot(revealReg.token) : null;
    const focusVisible = focusPose.active && focusPose.opacity > 0.005 && focusPose.width > 1 && focusPose.height > 1;
    const mouseVisible = snap && snap.weight > 0.001 && snap.shape === 'fluid';
    if (!focusVisible && !mouseVisible) {
      if (activeVisual) resetVisualState();
      return;
    }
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
    if (focusVisible) {
      if (
        focusPose.x + focusPose.width * 0.5 > hull.left &&
        focusPose.x - focusPose.width * 0.5 < hull.right &&
        focusPose.y + focusPose.height * 0.5 > hull.top &&
        focusPose.y - focusPose.height * 0.5 < hull.bottom
      ) {
        useFocusBox = true;
      }
    }

    let useMouseFluid = false;
    if (mouseVisible) {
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
    const activeRt = renderTarget;
    computeCutawayFrameSize(bufW, bufH, RT_MAX_W, RT_MAX_H, quality, frameSize);
    if (!frameSize.width || !frameSize.height || !rect.width || !rect.height) {
      if (activeVisual) resetVisualState();
      return;
    }
    const sx = bufW / rect.width;
    const sy = bufH / rect.height;
    let passStart = 0;
    let drewInterior = false;

    try {
      if (activeRt.width !== frameSize.width || activeRt.height !== frameSize.height) {
        activeRt.setSize(frameSize.width, frameSize.height);
        invalidateRenderCache();
      }
      if (useMouseFluid && snap) updateMaskCanvas(snap);

      // projectChassisBounds already synchronized the exterior world matrix.
      if (!canReuseInteriorRender()) {
        passStart = performance.now();
        const prevTarget = renderer.getRenderTarget();
        const prevScissorTest = renderer.getScissorTest();
        renderer.getViewport(prevViewport);
        renderer.getScissor(prevScissor);
        renderer.getClearColor(prevClearColor);
        const prevClearAlpha = renderer.getClearAlpha();

        try {
          interiorRoot.matrix.copy(mainModel.matrixWorld);
          interiorRoot.matrixWorldNeedsUpdate = true;

          // No moving view offset or texture crop: match the main camera at every tilt and input mode.
          activeRt.scissorTest = false;
          renderer.setRenderTarget(activeRt);
          renderer.setClearColor(0x000000, 0);
          renderer.render(interiorScene, mainCamera);
          recordInteriorRender();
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

      sharedUniforms.uCutawayBufferInv.value.set(1 / bufW, 1 / bufH);

      if (useFocusBox) {
        const boxCenterGlX = (focusPose.x - rect.left) * sx;
        const boxCenterGlY = bufH - (focusPose.y - rect.top) * sy;
        sharedUniforms.uCutawayBoxRect.value.set(
          boxCenterGlX,
          boxCenterGlY,
          (focusPose.width * 0.5) * sx,
          (focusPose.height * 0.5) * sy,
        );
        sharedUniforms.uCutawayBoxRadius.value = focusPose.radius * Math.min(sx, sy);
        sharedUniforms.uCutawayFocusWeight.value = focusPose.opacity;
      } else {
        sharedUniforms.uCutawayFocusWeight.value = 0;
      }

      if (useMouseFluid && snap) {
        const m = computeCutawayMaskTransform(snap, rect, sx, sy, maskTransform);
        sharedUniforms.uCutawayMaskStep.value.set(m.stepX, m.stepY);
        sharedUniforms.uCutawayMaskOrigin.value.set(m.originX, m.originY);
        sharedUniforms.uCutawayMouseWeight.value = snap.weight;
      } else {
        sharedUniforms.uCutawayMouseWeight.value = 0;
      }

      activeVisual = true;
      const modeLabel = useFocusBox ? (useMouseFluid ? 'xor' : 'focus') : 'mouse';
      if (stage.dataset.cutawayActive !== 'true') {
        stage.dataset.cutawayActive = 'true';
      }
      if (stage.dataset.cutawayMode !== modeLabel) {
        stage.dataset.cutawayMode = modeLabel;
      }
    } catch {
      stopCutaway('disabled');
      return;
    }

    // Monitor CPU submission time only on frames that actually rendered the interior.
    if (drewInterior) {
      const passMs = performance.now() - passStart;
      if (warmupRemaining > 0) {
        warmupRemaining--;
      } else if (quality > STEPDOWN_RES_SCALE && passMs > SLOW_FRAME_STEPDOWN_MS) {
        if (++slowStreak >= SLOW_FRAME_STREAK) {
          quality = STEPDOWN_RES_SCALE;
          slowStreak = 0;
        }
      } else {
        slowStreak = Math.max(0, slowStreak - 1);
      }
    }
  }

  function clearPointer(reason: RevealClearReason) {
    revealReg?.clear(reason);
  }

  function clear(reason: RevealClearReason) {
    const wasActive = activeVisual;
    resetVisualState();
    clearPointer(reason);
    if (wasActive) onWake();
  }

  function recoverFromRenderError(): boolean {
    if (!patchedMaterials.length) return false;
    stopCutaway('disabled');
    return true;
  }

  function setTheme(dark: boolean) {
    darkTheme = dark;
    if (sharedUniforms) sharedUniforms.uCutawayPolarity.value = dark ? 1 : 0;
  }

  if (state !== 'disabled') {
    const syncFocusPose = () => {
      const fp = getFocusRevealPose();
      if (fp.active && fp.opacity > 0.005 && fp.target === canvas) {
        if (!canRenderReveal()) return;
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
        return canAcceptPointerReveal() ? projectChassisBounds() : null;
      },
      canReveal() {
        if (!canAcceptPointerReveal()) return false;
        if (state === 'idle') requestLoad();
        return state === 'ready';
      },
      onContour: onWake,
      // A registry clear concerns the pointer contour only. The next frame
      // reconciles it with the independent focus pose (including during drag).
      onClear: onWake,
    });
  }

  return {
    requestLoad,
    setTheme,
    prepareFrame,
    clear,
    clearPointer,
    recoverFromRenderError,
    dispose: () => stopCutaway('disposed'),
  };
}
