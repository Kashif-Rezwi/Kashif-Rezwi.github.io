// Self-hosted, lazy-loaded pure Three.js renderer for the 3D Headless MacBook.
// Eliminates external CDNs, import maps, duplicate React, React Three Fiber, and Drei.
// Coordinates in the GLB are metres.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { DeckKey, KeyId } from '@/data/skill-keys';
import {
  attachCableFade,
  attachPassiveBacklight,
  attachSkillBacklight,
  brandGain,
  createFloatingShadow,
  createKeyDiffuserMaterial,
  createLedHalo,
  diffuserScale,
  isWhiteBrand,
  releaseObject,
  splitComponents,
  type PassiveBacklightUniforms,
  type SkillBacklightUniforms,
  type SplitPart,
} from './shaders';
import { advanceSwitch, travel } from './switch';

export type MagSafeState = 'off' | 'charging' | 'charged';

export type KeyPressEvent =
  | { kind: 'skill'; id: KeyId; capsLock: boolean }
  | { kind: 'passive'; code: string; capsLock: boolean }
  | { kind: 'magsafe'; state: MagSafeState; level?: number };

export interface SceneControls {
  preview: (id: KeyId | null) => void;
  press: (id: KeyId, duration?: number) => void;
  hold: (id: KeyId, down: boolean) => void;
  tap: (code: string, duration?: number) => void;
  holdPassive: (code: string, down: boolean) => boolean;
  setCapsLock: (on: boolean) => void;
  releaseAllHeld: () => void;
  nudge: (dYaw: number, dPitch: number) => void;
  setTypingView: () => void;
  resetView: () => void;
  setPaused: (paused: boolean) => void;
  dispose: () => void;
}

export interface MountOptions {
  signal: AbortSignal;
  modelBytes: Promise<ArrayBuffer>;
  ready: () => void;
  change: (active: KeyId | null, pressed: KeyId | null) => void;
  transform: (rotated: boolean) => void;
  keyPress: (event: KeyPressEvent) => void;
  fail: () => void;
}

// Bake the exact 6-panel studio lightbox environment map once via PMREMGenerator.
function createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#c6cad0');

  const panelGeom = new THREE.PlaneGeometry(1, 1);
  const panels: Array<[[number, number, number], [number, number, number], number]> = [
    [[0.0, 5.2, -0.6], [7.8, 5.6, 1], 2.15],
    [[1.6, 3.4, -4.6], [6.4, 1.1, 1], 2.2],
    [[-4.4, 2.2, 0.8], [2.4, 4.4, 1], 1.25],
    [[4.4, 2.0, 0.6], [2.2, 4.4, 1], 1.15],
    [[0.0, 2.1, 4.6], [7.2, 2.4, 1], 1.55],
    [[0, -3.6, 0.5], [7, 7, 1], 0.55],
  ];

  const materials: THREE.MeshBasicMaterial[] = [];
  for (const [pos, scale, intensity] of panels) {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1, 1, 1).multiplyScalar(intensity),
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    materials.push(mat);
    const mesh = new THREE.Mesh(panelGeom, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.scale.set(scale[0], scale[1], scale[2]);
    mesh.lookAt(0, 0, 0);
    envScene.add(mesh);
  }

  const envRT = pmrem.fromScene(envScene, 0, 0.1, 100);
  panelGeom.dispose();
  for (const mat of materials) mat.dispose();
  pmrem.dispose();
  return envRT;
}

// Official Apple MacBook Air (M3/M4) anodized aluminum finishes:
// - Dark theme: Midnight (deep stealthy blue-black anodized aluminum + matching well & MagSafe 3)
// - Light theme: Starlight (luminous warm champagne-silver + matching well & MagSafe 3)
const finishes = {
  midnight: {
    body: '#212d40',
    well: '#1c2637',
    rim: '#344763',
    glass: '#1c2636',
    plug: '#273549',
    cable: '#1d2635',
    shadowOpacity: 0.45,
  },
  starlight: {
    body: '#ebe3d5',
    well: '#e3dbcd',
    rim: '#f7f2e8',
    glass: '#dfd7c8',
    plug: '#eee7da',
    cable: '#e5ddd0',
    shadowOpacity: 0.26,
  },
};

// Physically calibrated Apple hardware LED spectra:
// - Zero-blue fiery amber-orange (~602 nm) avoids ACES Filmic salmon/pink desaturation
// - Low-blue pure emerald (~526 nm) avoids cyan/mint clipping on dark & light themes
// - Theme-matched unlit micro-lenses disappear cleanly into Midnight, Starlight, and matte PBT
const ledPalette = {
  magsafeOff: { dark: new THREE.Color('#18202c'), light: new THREE.Color('#c2bab0') },
  capsOff: new THREE.Color('#0d0d10'),
  amber: {
    lens: new THREE.Color('#421200'),
    emissive: new THREE.Color('#ff4800'),
    core: new THREE.Color('#ffbe52'),
    glow: new THREE.Color('#ff4200'),
  },
  emerald: {
    lens: new THREE.Color('#063414'),
    emissive: new THREE.Color('#14e846'),
    core: new THREE.Color('#c8ffa2'),
    glow: new THREE.Color('#10dc44'),
  },
};

const restPitch = 0.65;
const typingPitch = 0;
const minPitch = -1.15;
const maxPitch = 0.85;
const minTapPulseMs = 150;
const idleLookY = 0;
const typingLookY = 0.025;
const lookZ = -0.004;

// Extreme hull points (metres, in rig-local space with generous float/tilt padding)
// covering all 8 unibody corners + MagSafe 3 plug and visible faded cable envelope.
const hullPoints = [
  [-0.156, -0.014, -0.112], [0.156, -0.014, -0.112],
  [-0.156, 0.016, -0.112], [0.156, 0.016, -0.112],
  [-0.156, -0.014, 0.112], [0.156, -0.014, 0.112],
  [-0.156, 0.016, 0.112], [0.156, 0.016, 0.112],
  [-0.168, 0.008, -0.088], [-0.194, 0.008, -0.095],
  [-0.208, 0.008, -0.120], [-0.214, 0.008, -0.140],
].map(([x, y, z]) => new THREE.Vector3(x, y, z));

// Passive key codes sorted top-to-bottom (row z) and left-to-right (column x).
const passiveRowCodes = [
  ['Escape', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12', 'TouchID'],
  ['Backquote', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal', 'Backspace'],
  ['Tab', 'KeyQ', 'KeyW', 'KeyY', 'KeyU', 'KeyI', 'BracketLeft', 'BracketRight', 'Backslash'],
  ['CapsLock', 'KeyA', 'KeyS', 'KeyF', 'KeyH', 'KeyK', 'KeyL', 'Semicolon', 'Quote', 'Enter'],
  ['ShiftLeft', 'KeyZ', 'KeyX', 'KeyV', 'KeyB', 'Comma', 'Period', 'Slash', 'ShiftRight'],
  ['ArrowUp'],
  ['Fn', 'ControlLeft', 'AltLeft', 'MetaLeft', 'Space', 'MetaRight', 'AltRight'],
  ['ArrowLeft', 'ArrowDown', 'ArrowRight'],
];

type HitTarget =
  | { kind: 'skill'; id: KeyId }
  | { kind: 'passive'; code: string }
  | { kind: 'magsafe' };

interface BatteryManagerLike extends EventTarget {
  charging: boolean;
  level: number;
}

interface NavigatorWithBattery extends Navigator {
  getBattery?: () => Promise<BatteryManagerLike>;
}

interface SkillEntry {
  cap: THREE.Mesh;
  guide: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  glowColor: THREE.Color;
  lightThemeColor: THREE.Color;
  white: boolean;
  gain: number;
  uniforms: SkillBacklightUniforms;
  base: number;
  lift: number;
  velocity: number;
  hover: number;
  pressGlow: number;
}

interface PassiveEntry {
  code: string;
  cap: THREE.Mesh;
  uniforms: PassiveBacklightUniforms;
  cx: number;
  cz: number;
  w: number;
  d: number;
  base: number;
  lift: number;
  velocity: number;
  glow: number;
}

function getMesh(root: THREE.Object3D, name: string): THREE.Mesh {
  const obj = root.getObjectByName(name);
  if (!(obj instanceof THREE.Mesh)) {
    throw new Error(`Missing expected mesh "${name}" in Skills GLB`);
  }
  return obj;
}

function prepare(model: THREE.Group, keys: DeckKey[]) {
  const passiveMesh = getMesh(model, 'Passive_keys');
  const keycapTemplate = passiveMesh.material as THREE.MeshStandardMaterial;
  if (keycapTemplate.map) keycapTemplate.map.anisotropy = 4;

  const plug = getMesh(model, 'MagSafe_3_Plug');
  const cable = getMesh(model, 'MagSafe_3_Cable');
  const led = getMesh(model, 'MagSafe_3_LED');

  const cableTemplate = cable.material as THREE.MeshStandardMaterial;
  const cableMat = cableTemplate.clone();
  attachCableFade(cableMat);
  cable.material = cableMat;
  cableTemplate.dispose();

  // MagSafe 3 charge indicator micro-lens + optical halo + subtle localized metallic bounce light.
  const ledMat = led.material as THREE.MeshStandardMaterial;
  ledMat.metalness = 0.04;
  ledMat.roughness = 0.34;
  ledMat.color.copy(ledPalette.magsafeOff.dark);
  ledMat.emissive.set('#000000');
  ledMat.emissiveIntensity = 0;
  const magsafeHalo = createLedHalo(0.0050, 0.24);
  magsafeHalo.position.set(0, 0.00010, 0);
  led.add(magsafeHalo);
  const magsafeLight = new THREE.PointLight('#ff4a00', 0, 0.028, 2);
  magsafeLight.position.set(0, 0.0018, 0);
  led.add(magsafeLight);

  // Dual localized keywell point lights (hover + momentary click/hold) with tight 22 mm cutoff.
  const hoverLight = new THREE.PointLight('#ffffff', 0, 0.022, 2);
  hoverLight.position.set(0, 0.0102, -0.032);
  model.add(hoverLight);

  const pressLight = new THREE.PointLight('#ffffff', 0, 0.022, 2);
  pressLight.position.set(0, 0.0102, -0.032);
  model.add(pressLight);

  const templates = new Set<THREE.Material>([keycapTemplate]);
  const replacedTextures = new Set<THREE.Texture>();
  const switches = new Map<KeyId, SkillEntry>();
  const capSize = new THREE.Vector3();
  const guideSize = new THREE.Vector3();

  for (const skill of keys) {
    const cap = getMesh(model, 'Key_' + skill.letter);
    const guide = getMesh(model, 'Well_' + skill.letter);
    if (cap.userData.skillId !== skill.id) {
      throw new Error(`Missing or mismatched logo on ${skill.letter}`);
    }
    const origCapMat = cap.material as THREE.MeshStandardMaterial;
    const origGuideMat = guide.material as THREE.MeshStandardMaterial;
    templates.add(origCapMat);
    templates.add(origGuideMat);
    if (origGuideMat.map) replacedTextures.add(origGuideMat.map);

    const brand = new THREE.Color(skill.brand);
    const white = isWhiteBrand(brand);
    const glowColor = white ? new THREE.Color('#eef4ff') : brand.clone();
    const lightThemeColor = white
      ? new THREE.Color('#e8f0ff')
      : brand.clone().offsetHSL(0, 0.08, -0.06);
    const gain = brandGain(brand);

    const capMat = origCapMat.clone();
    if (capMat.map) capMat.map.anisotropy = 4;
    capMat.color.set('#ffffff');
    const uniforms = attachSkillBacklight(capMat, glowColor);
    cap.material = capMat;

    cap.geometry.computeBoundingBox();
    guide.geometry.computeBoundingBox();
    cap.geometry.boundingBox!.getSize(capSize);
    guide.geometry.boundingBox!.getSize(guideSize);
    const diffuser = createKeyDiffuserMaterial(glowColor);
    diffuser.uniforms.uCapHalf.value.set(capSize.x * 0.5, capSize.z * 0.5);
    diffuser.uniforms.uQuadHalf.value.set(guideSize.x * 0.5, guideSize.z * 0.5);
    guide.material = diffuser;
    guide.visible = false;
    guide.renderOrder = 1;

    switches.set(skill.id, {
      cap,
      guide: guide as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>,
      glowColor,
      lightThemeColor,
      white,
      gain,
      uniforms,
      base: cap.position.y,
      lift: 0,
      velocity: 0,
      hover: 0,
      pressGlow: 0,
    });
  }

  // Lightweight pool of exact-aspect hollow-center SDF white under-key diffusers for active passive keys.
  const passiveDiffGeom = new THREE.PlaneGeometry(1, 1);
  passiveDiffGeom.rotateX(-Math.PI / 2);
  const passiveDiffPool = Array.from({ length: 6 }, () => {
    const mesh = new THREE.Mesh(passiveDiffGeom, createKeyDiffuserMaterial('#eef4ff'));
    mesh.visible = false;
    mesh.renderOrder = 1;
    model.add(mesh);
    return mesh;
  });

  // Split the merged Passive_keys geometry into 67 individually clickable keycaps.
  const passiveKeys = new Map<string, PassiveEntry>();
  const passiveParts = splitComponents(passiveMesh.geometry);
  const rows: Array<{ cz: number; items: SplitPart[] }> = [];
  for (const part of passiveParts) {
    let row = rows.find((entry) => Math.abs(entry.cz - part.cz) < 0.0025);
    if (!row) {
      row = { cz: part.cz, items: [] };
      rows.push(row);
    }
    row.items.push(part);
  }
  rows.sort((a, b) => a.cz - b.cz);
  const passiveList: PassiveEntry[] = [];
  rows.forEach((row, rowIndex) => {
    row.items.sort((a, b) => a.cx - b.cx);
    const rowCodes = passiveRowCodes[rowIndex] ?? [];
    row.items.forEach((part, colIndex) => {
      const code = rowCodes[colIndex] ?? `Key_${rowIndex}_${colIndex}`;
      const material = keycapTemplate.clone();
      const uniforms = attachPassiveBacklight(material);
      const cap = new THREE.Mesh(part.geometry, material);
      cap.name = `Passive_${code}`;
      model.add(cap);
      const entry: PassiveEntry = {
        code,
        cap,
        uniforms,
        cx: part.cx,
        cz: part.cz,
        w: part.w,
        d: part.d,
        base: 0,
        lift: 0,
        velocity: 0,
        glow: 0,
      };
      passiveKeys.set(code, entry);
      passiveList.push(entry);
    });
  });
  model.remove(passiveMesh);
  passiveMesh.geometry.dispose();
  for (const material of templates) material.dispose();
  for (const texture of replacedTextures) {
    if (texture.image && typeof texture.image.close === 'function') texture.image.close();
    texture.dispose();
  }

  // Split Touch_ID (Touch ID sensor pad + Caps Lock LED dot) and attach each piece to its keycap.
  let capsLed: THREE.MeshStandardMaterial | null = null;
  let capsHalo: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> | null = null;
  const touchObj = model.getObjectByName('Touch_ID');
  if (touchObj instanceof THREE.Mesh) {
    const touchTemplate = touchObj.material as THREE.MeshStandardMaterial;
    const accents = splitComponents(touchObj.geometry);
    for (const part of accents) {
      let nearest = passiveList[0];
      let bestDist = Infinity;
      for (const candidate of passiveList) {
        const dist = Math.hypot(candidate.cx - part.cx, candidate.cz - part.cz);
        if (dist < bestDist) {
          bestDist = dist;
          nearest = candidate;
        }
      }
      const material = touchTemplate.clone();
      const piece = new THREE.Mesh(part.geometry, material);
      if (nearest.code === 'CapsLock') {
        material.metalness = 0.02;
        material.roughness = 0.72;
        material.color.copy(ledPalette.capsOff);
        material.emissive.copy(ledPalette.emerald.emissive);
        material.emissiveIntensity = 0;
        capsLed = material;
        const ledCenter = new THREE.Vector3();
        part.geometry.boundingBox!.getCenter(ledCenter);
        capsHalo = createLedHalo(0.0036, 0.28);
        capsHalo.material.uniforms.uCoreColor.value.copy(ledPalette.emerald.core);
        capsHalo.material.uniforms.uGlowColor.value.copy(ledPalette.emerald.glow);
        capsHalo.position.set(ledCenter.x, part.geometry.boundingBox!.max.y + 0.00009, ledCenter.z);
        nearest.cap.add(capsHalo);
      }
      nearest.cap.add(piece);
    }
    model.remove(touchObj);
    touchObj.geometry.dispose();
    touchTemplate.dispose();
  }

  // Center the unibody inside a rig group so 3D rotation and tilt pivot cleanly around the deck center.
  const rig = new THREE.Group();
  rig.rotation.order = 'XYZ';
  model.position.set(0, -0.006, -0.004);
  rig.add(model);

  const shadow = createFloatingShadow();
  let baseShadowOpacity = finishes.midnight.shadowOpacity;
  let isDarkTheme = true;

  const unibodyMesh = getMesh(model, 'Unibody');
  const trackpadMesh = getMesh(model, 'Trackpad_Glass');
  const glass = trackpadMesh.material as THREE.MeshStandardMaterial;
  const metal = unibodyMesh.material as THREE.MeshStandardMaterial;
  const well = getMesh(model, 'Keywell').material as THREE.MeshStandardMaterial;
  const edge = getMesh(model, 'Polished_edges').material as THREE.MeshStandardMaterial;
  const plugMetal = plug.material as THREE.MeshStandardMaterial;
  const occluders: THREE.Object3D[] = [unibodyMesh, trackpadMesh];

  function finish(dark: boolean) {
    isDarkTheme = dark;
    const palette = dark ? finishes.midnight : finishes.starlight;
    metal.color.set(palette.body);
    well.color.set(palette.well);
    edge.color.set(palette.rim);
    glass.color.set(palette.glass);
    plugMetal.color.set(palette.plug);
    cableMat.color.set(palette.cable);
    baseShadowOpacity = palette.shadowOpacity;
    shadow.material.opacity = baseShadowOpacity;

    for (const key of switches.values()) {
      const useAdditive = dark || key.white;
      key.guide.material.blending = useAdditive ? THREE.AdditiveBlending : THREE.NormalBlending;
      if (dark) {
        key.guide.material.uniforms.uColor.value.copy(key.glowColor).multiplyScalar(diffuserScale(key.glowColor));
      } else {
        key.guide.material.uniforms.uColor.value.copy(key.lightThemeColor);
      }
      key.guide.material.needsUpdate = true;
    }
    for (const diff of passiveDiffPool) {
      diff.material.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
      diff.material.uniforms.uColor.value.set(dark ? '#eef4ff' : '#bfd8ff');
      diff.material.needsUpdate = true;
    }
    const idleLegend = dark ? 0.14 : 0;
    for (const key of passiveKeys.values()) {
      if (!key.glow) key.uniforms.uLegendGlow.value = idleLegend;
    }
    // MagSafe halo adapts blending to anodized finish (additive on dark Midnight, rich normal on Starlight);
    // Caps Lock sits on a matte-black keycap in both themes, so it always uses additive optical bloom.
    magsafeHalo.material.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
    magsafeHalo.material.uniforms.uDarkMode.value = dark ? 1 : 0;
    magsafeHalo.material.needsUpdate = true;
  }

  return {
    rig,
    shadow,
    occluders,
    switches,
    passiveKeys,
    passiveDiffPool,
    capsLed,
    capsHalo,
    plug,
    led,
    ledMat,
    magsafeHalo,
    magsafeLight,
    hoverLight,
    pressLight,
    finish,
    isDark: () => isDarkTheme,
    getShadowOpacity: () => baseShadowOpacity,
  };
}

export async function mount(
  canvas: HTMLCanvasElement,
  keys: DeckKey[],
  { signal, modelBytes, change, transform, keyPress, ready, fail }: MountOptions,
): Promise<SceneControls> {
  // Clone the cached ArrayBuffer so GLTFLoader never mutates or detaches the shared buffer.
  const bytes = (await modelBytes).slice(0);
  signal.throwIfAborted();
  const { scene: model } = await new GLTFLoader().parseAsync(bytes, '');
  if (signal.aborted) {
    releaseObject(model);
    signal.throwIfAborted();
  }

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const envRT = createStudioEnvironment(renderer);
  scene.environment = envRT.texture;
  const hemi = new THREE.HemisphereLight('#ffffff', '#aeb2b8', 0.68);
  scene.add(hemi);

  const lookTarget = new THREE.Vector3(0, idleLookY, lookZ);
  const camDir = new THREE.Vector3(0, 0.625, 0.545).normalize();
  const baseDist = 0.80;
  const camera = new THREE.PerspectiveCamera(19.2, 1, 0.08, 4.0);
  const camRight = new THREE.Vector3(1, 0, 0);
  const camUp = new THREE.Vector3().crossVectors(camDir, camRight).normalize();
  const fitQuat = new THREE.Quaternion();
  const fitEuler = new THREE.Euler(0, 0, 0, 'XYZ');
  const fitVec = new THREE.Vector3();
  const hingeProj = new THREE.Vector3();
  const fitMargin = 0.90;

  let camDist = baseDist;
  let lastCamDist = -1;
  let lastLookY = Number.NaN;
  let lastScreenH = -1;
  let availXFraction = 1;
  let typingMode = false;
  let lookY = idleLookY;

  function placeCamera(dist: number, curLookY = lookY) {
    camDist = dist;
    if (dist === lastCamDist && curLookY === lastLookY) return;
    lastCamDist = dist;
    lastLookY = curLookY;
    lookTarget.set(0, curLookY, lookZ);
    camera.position.copy(camDir).multiplyScalar(dist).add(lookTarget);
    camera.lookAt(lookTarget);
    camera.updateMatrixWorld();
  }
  placeCamera(baseDist, idleLookY);

  function requiredDistance(curPitch: number, curYaw: number, curLookY = lookY): number {
    const tanY = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
    const tanX = tanY * Math.max(camera.aspect, 0.5) * availXFraction;
    fitEuler.set(curPitch, curYaw, 0, 'XYZ');
    fitQuat.setFromEuler(fitEuler);
    let needed = baseDist;
    const topMargin = typingMode ? 0.62 : fitMargin;
    for (const pt of hullPoints) {
      fitVec.copy(pt).applyQuaternion(fitQuat);
      fitVec.y -= curLookY;
      fitVec.z -= lookZ;
      const rx = Math.abs(fitVec.dot(camRight));
      const ry = fitVec.dot(camUp);
      const rz = fitVec.dot(camDir);
      const distX = rz + rx / (fitMargin * tanX);
      const marginY = ry > 0 ? topMargin : fitMargin;
      const distY = rz + Math.abs(ry) / (marginY * tanY);
      if (distX > needed) needed = distX;
      if (distY > needed) needed = distY;
    }
    return needed;
  }

  const cleanups: Array<() => void> = [];
  let shadowMesh: THREE.Mesh | null = null;
  let rafId = 0;
  let disposed = false;

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    for (const stop of cleanups) stop();
    scene.environment = null;
    envRT.dispose();
    releaseObject(model);
    if (shadowMesh) releaseObject(shadowMesh);
    renderer.renderLists.dispose();
    renderer.dispose();
  }

  try {
    const {
      rig, shadow, occluders, switches, passiveKeys, passiveDiffPool, capsLed, capsHalo,
      plug, led, ledMat, magsafeHalo, magsafeLight, hoverLight, pressLight, finish, isDark, getShadowOpacity,
    } = prepare(model, keys);
    shadowMesh = shadow;
    scene.add(rig);
    scene.add(shadow);

    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const preference = matchMedia('(prefers-color-scheme: dark)');
    const cursor = new THREE.Vector2();
    const ray = new THREE.Raycaster();

    const rayTargets: THREE.Object3D[] = [...occluders, plug, led];
    const hitTargets = new Map<THREE.Object3D, HitTarget>([
      [plug, { kind: 'magsafe' }],
      [led, { kind: 'magsafe' }],
    ]);
    for (const [id, { cap }] of switches) {
      rayTargets.push(cap);
      hitTargets.set(cap, { kind: 'skill', id });
    }
    for (const [code, { cap }] of passiveKeys) {
      rayTargets.push(cap);
      hitTargets.set(cap, { kind: 'passive', code });
    }

    let pointerSkill: KeyId | null = null;
    let externalSkill: KeyId | null = null;
    let hoveredPassive: string | null = null;
    let heldTarget: HitTarget | null = null;
    const heldSkills = new Map<KeyId, number>();
    const pulseSkills = new Map<KeyId, number>();
    const heldPassives = new Set<string>();
    const passivePulses = new Map<string, number>();
    const activePassives: PassiveEntry[] = [];
    let prevActivePassives = 0;
    let capsLockOn = false;
    let capsLevel = 0;
    let magsafeState: MagSafeState = 'off';
    let magsafeLevel = 0;
    let magsafeMix = 0; // 0 = charging amber, 1 = charged emerald
    let ledsDirty = true;
    let batteryCharging = false;
    let batteryLevel: number | undefined;
    const ledColorScratch = new THREE.Color();
    let lastActive: KeyId | null = null;
    let lastPressed: KeyId | null = null;
    let lastRotated = false;
    let hoverLightStrength = 0;
    let pressLightStrength = 0;

    // 3D orbit/tilt state: starts flat top-down (restPitch), smoothly ramps zero-G float from 0
    // so the initial frame opens completely level and glides seamlessly into weightless motion.
    let yaw = 0;
    let pitch = restPitch;
    let targetYaw = 0;
    let targetPitch = restPitch;
    let velYaw = 0;
    let velPitch = 0;
    let floatTime = 0;
    let floatMix = 0;
    let inView = true;
    let paused = false;
    let lastFrameTime = 0;
    let drag: {
      x: number;
      y: number;
      lastX: number;
      lastY: number;
      downTime: number;
      lastTime: number;
      target: HitTarget | null;
      moved: boolean;
      captured: boolean;
      pointerId: number;
      pointerType: string;
    } | null = null;

    const frame = canvas.parentElement!;
    const stage = (frame.closest('[data-skill-stage]') ?? frame) as HTMLElement;
    const rail = stage.querySelector('[data-skill-rail]') as HTMLElement | null;

    function wake() {
      if (disposed || paused || rafId) return;
      lastFrameTime = performance.now();
      rafId = requestAnimationFrame(renderFrame);
    }

    function renderFrame(now: number) {
      rafId = 0;
      if (disposed || paused) return;
      const dt = Math.min(Math.max((now - lastFrameTime) / 1000, 0), 0.05);
      lastFrameTime = now;
      try {
        const keepRunning = tick(dt);
        renderer.render(scene, camera);
        if (keepRunning && !disposed && !paused) {
          rafId = requestAnimationFrame(renderFrame);
        }
      } catch {
        fail();
      }
    }

    function setCapsLock(on: boolean) {
      if (capsLockOn === on && stage.dataset.capsLock === String(on)) return;
      capsLockOn = on;
      stage.dataset.capsLock = String(on);
      ledsDirty = true;
      wake();
    }

    function toggleCapsLock() {
      setCapsLock(!capsLockOn);
    }

    function setMagSafe(next: MagSafeState) {
      if (magsafeState === next && stage.dataset.magsafe === next) return;
      if (magsafeLevel < 0.01 && next !== 'off') {
        magsafeMix = next === 'charged' ? 1 : 0;
      }
      magsafeState = next;
      stage.dataset.magsafe = next;
      ledsDirty = true;
      wake();
    }

    function cycleMagSafe() {
      const next: MagSafeState = magsafeState === 'off'
        ? 'charging'
        : magsafeState === 'charging'
          ? 'charged'
          : 'off';
      setMagSafe(next);
      return next;
    }

    function updateLeds(dt: number, reduced: boolean, dark: boolean): boolean {
      const capsTarget = capsLockOn ? 1 : 0;
      const magTarget = magsafeState === 'off' ? 0 : 1;
      const magMixTarget = magsafeState === 'charged' ? 1 : magsafeState === 'charging' ? 0 : magsafeMix;
      if (!ledsDirty && capsLevel === capsTarget && magsafeLevel === magTarget && magsafeMix === magMixTarget) {
        return false;
      }

      const nextCaps = reduced ? capsTarget : THREE.MathUtils.damp(capsLevel, capsTarget, 28, dt);
      capsLevel = Math.abs(nextCaps - capsTarget) < 0.002 ? capsTarget : nextCaps;

      const nextMag = reduced ? magTarget : THREE.MathUtils.damp(magsafeLevel, magTarget, 12, dt);
      magsafeLevel = Math.abs(nextMag - magTarget) < 0.002 ? magTarget : nextMag;

      const nextMix = reduced ? magMixTarget : THREE.MathUtils.damp(magsafeMix, magMixTarget, 10, dt);
      magsafeMix = Math.abs(nextMix - magMixTarget) < 0.002 ? magMixTarget : nextMix;

      ledsDirty = false;

      if (capsLed) {
        capsLed.color.copy(ledPalette.capsOff).lerp(ledPalette.emerald.lens, capsLevel);
        capsLed.roughness = THREE.MathUtils.lerp(0.72, 0.20, capsLevel);
        capsLed.emissiveIntensity = capsLevel * (dark ? 1.60 : 1.45);
      }
      if (capsHalo) {
        capsHalo.visible = capsLevel > 0.003;
        capsHalo.material.uniforms.uOpacity.value = capsLevel * (dark ? 0.96 : 0.92);
      }

      const offColor = dark ? ledPalette.magsafeOff.dark : ledPalette.magsafeOff.light;
      ledColorScratch.copy(ledPalette.amber.lens).lerp(ledPalette.emerald.lens, magsafeMix);
      ledMat.color.copy(offColor).lerp(ledColorScratch, magsafeLevel);
      ledMat.roughness = THREE.MathUtils.lerp(0.34, 0.18, magsafeLevel);
      ledMat.emissive.copy(ledPalette.amber.emissive).lerp(ledPalette.emerald.emissive, magsafeMix);
      ledMat.emissiveIntensity = magsafeLevel * (dark ? 1.65 : 1.42);

      magsafeHalo.visible = magsafeLevel > 0.003;
      magsafeHalo.material.uniforms.uCoreColor.value
        .copy(ledPalette.amber.core).lerp(ledPalette.emerald.core, magsafeMix);
      magsafeHalo.material.uniforms.uGlowColor.value
        .copy(ledPalette.amber.glow).lerp(ledPalette.emerald.glow, magsafeMix);
      magsafeHalo.material.uniforms.uOpacity.value = magsafeLevel * (dark ? 0.96 : 0.90);

      magsafeLight.color.copy(ledMat.emissive);
      magsafeLight.intensity = magsafeLevel * (dark ? 0.00058 : 0.00018);

      return capsLevel !== capsTarget || magsafeLevel !== magTarget || magsafeMix !== magMixTarget;
    }

    function currentPressedSkill(): KeyId | null {
      if (heldTarget?.kind === 'skill') return heldTarget.id;
      for (const id of heldSkills.keys()) return id;
      for (const id of pulseSkills.keys()) return id;
      return null;
    }

    function theme() {
      finish(getComputedStyle(document.documentElement).colorScheme === 'dark');
      ledsDirty = true;
      wake();
    }

    function notify() {
      const active = pointerSkill ?? externalSkill;
      const pressedSkill = currentPressedSkill();
      if (active !== lastActive || pressedSkill !== lastPressed) {
        lastActive = active;
        lastPressed = pressedSkill;
        change(active, pressedSkill);
      }
      wake();
    }

    function reportTransform() {
      const rotated = typingMode
        || Math.abs(targetYaw) > 0.02
        || Math.abs(targetPitch - restPitch) > 0.02;
      if (rotated !== lastRotated) {
        lastRotated = rotated;
        transform(rotated);
      }
    }

    function preview(id: KeyId | null) {
      if (id !== externalSkill) {
        externalSkill = id;
        notify();
      }
    }

    function setPointerTarget(target: HitTarget | null) {
      const nextSkill = target?.kind === 'skill' ? target.id : null;
      const nextPassive = target?.kind === 'passive' ? target.code : null;
      const changed = nextSkill !== pointerSkill || nextPassive !== hoveredPassive;
      pointerSkill = nextSkill;
      hoveredPassive = nextPassive;
      if (changed) notify();
    }

    function press(id: KeyId, duration = 170) {
      if (!switches.has(id)) return;
      const existing = pulseSkills.get(id);
      if (existing) clearTimeout(existing);
      const tid = window.setTimeout(() => {
        pulseSkills.delete(id);
        notify();
      }, duration);
      pulseSkills.set(id, tid);
      notify();
    }

    function hold(id: KeyId, down: boolean) {
      if (!switches.has(id)) return;
      if (down) {
        const existing = pulseSkills.get(id);
        if (existing) {
          clearTimeout(existing);
          pulseSkills.delete(id);
        }
        if (!heldSkills.has(id)) heldSkills.set(id, performance.now());
      } else {
        const downAt = heldSkills.get(id);
        heldSkills.delete(id);
        if (downAt !== undefined) {
          const remaining = minTapPulseMs - (performance.now() - downAt);
          if (remaining > 20) {
            press(id, remaining);
            return;
          }
        }
      }
      notify();
    }

    function tap(code: string, duration = 110) {
      if (!passiveKeys.has(code)) return;
      const existing = passivePulses.get(code);
      if (existing) clearTimeout(existing);
      const id = window.setTimeout(() => {
        passivePulses.delete(code);
        wake();
      }, duration);
      passivePulses.set(code, id);
      wake();
    }

    function holdPassive(code: string, down: boolean): boolean {
      if (!passiveKeys.has(code)) return false;
      if (down) {
        heldPassives.add(code);
      } else {
        heldPassives.delete(code);
      }
      wake();
      return true;
    }

    function releaseAllHeld() {
      const changed = heldSkills.size > 0
        || heldPassives.size > 0
        || pulseSkills.size > 0
        || passivePulses.size > 0;
      heldSkills.clear();
      heldPassives.clear();
      for (const id of pulseSkills.values()) clearTimeout(id);
      pulseSkills.clear();
      for (const id of passivePulses.values()) clearTimeout(id);
      passivePulses.clear();
      if (changed) notify();
    }

    function setTarget(nextYaw: number, nextPitch: number) {
      targetYaw = nextYaw;
      targetPitch = THREE.MathUtils.clamp(nextPitch, minPitch, maxPitch);
      reportTransform();
      wake();
    }

    function nudge(dYaw: number, dPitch: number) {
      setTarget(targetYaw + dYaw, targetPitch + dPitch);
    }

    function normalizeYaw() {
      const turn = Math.PI * 2;
      yaw = ((yaw + Math.PI) % turn + turn) % turn - Math.PI;
      velYaw = 0;
      velPitch = 0;
    }

    function setTypingView() {
      normalizeYaw();
      typingMode = true;
      setTarget(0, typingPitch);
    }

    function resetView() {
      normalizeYaw();
      typingMode = false;
      setTarget(0, restPitch);
    }

    function setPaused(nextPaused: boolean) {
      if (paused === nextPaused) return;
      paused = nextPaused;
      if (paused) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        if (drag?.captured) {
          try { canvas.releasePointerCapture(drag.pointerId); } catch {}
        }
        drag = null;
        heldTarget = null;
        releaseAllHeld();
        setPointerTarget(null);
      } else {
        syncSize();
        wake();
      }
    }

    function tick(dt: number): boolean {
      const reduced = motion.matches;
      const dark = isDark();
      const active = pointerSkill ?? externalSkill;
      let moving = false;

      const nextYaw = reduced ? targetYaw : THREE.MathUtils.damp(yaw, targetYaw, 14, dt);
      const nextPitch = reduced ? targetPitch : THREE.MathUtils.damp(pitch, targetPitch, 14, dt);
      yaw = Math.abs(nextYaw - targetYaw) < 0.0005 ? targetYaw : nextYaw;
      pitch = Math.abs(nextPitch - targetPitch) < 0.0005 ? targetPitch : nextPitch;
      if (yaw !== targetYaw || pitch !== targetPitch) moving = true;

      const targetLookY = typingMode ? typingLookY : idleLookY;
      const nextLookY = reduced ? targetLookY : THREE.MathUtils.damp(lookY, targetLookY, 12, dt);
      lookY = Math.abs(nextLookY - targetLookY) < 0.0002 ? targetLookY : nextLookY;
      if (lookY !== targetLookY) moving = true;

      // Subtle zero-gravity floating animation starting smoothly from rest (floatMix: 0 -> 1).
      const shouldFloat = !reduced && inView && !document.hidden;
      const mixTarget = drag?.moved ? 0.25 : 1;
      floatMix = reduced ? 0 : THREE.MathUtils.damp(floatMix, mixTarget, 2.4, dt);
      let floatY = 0;
      let floatPitch = 0;
      let floatRoll = 0;
      let floatYaw = 0;
      if (shouldFloat) {
        floatTime += dt;
        floatY = Math.sin(floatTime * 1.15) * 0.0052 * floatMix;
        floatPitch = Math.sin(floatTime * 0.78) * 0.017 * floatMix;
        floatRoll = Math.sin(floatTime * 0.62) * 0.015 * floatMix;
        floatYaw = Math.sin(floatTime * 0.48) * 0.012 * floatMix;
        moving = true;
      }

      rig.position.set(0, floatY, 0);
      rig.rotation.set(pitch + floatPitch, yaw + floatYaw, floatRoll);

      const neededDist = requiredDistance(pitch, yaw, lookY);
      let nextDist = neededDist;
      if (!reduced && neededDist < camDist) {
        const damped = THREE.MathUtils.damp(camDist, neededDist, 11, dt);
        nextDist = Math.abs(damped - neededDist) < 0.0005 ? neededDist : damped;
        if (nextDist !== neededDist) moving = true;
      }
      placeCamera(nextDist, lookY);

      if (frame.clientHeight > 0) {
        fitEuler.set(pitch, yaw, 0, 'XYZ');
        fitQuat.setFromEuler(fitEuler);
        hingeProj.set(0, 0.013, -0.110).applyQuaternion(fitQuat).project(camera);
        const hingeY = (1 - (hingeProj.y * 0.5 + 0.5)) * frame.clientHeight;
        const screenH = Math.round(Math.max(52, Math.min(hingeY - 14, frame.clientHeight * 0.52)));
        if (Math.abs(screenH - lastScreenH) >= 1) {
          lastScreenH = screenH;
          stage.style.setProperty('--macbook-screen-h', `${screenH}px`);
        }
      }

      fitEuler.set(pitch + floatPitch, yaw + floatYaw, floatRoll, 'XYZ');
      fitQuat.setFromEuler(fitEuler);
      let minHullY = Infinity;
      for (const pt of hullPoints) {
        const wy = fitVec.copy(pt).applyQuaternion(fitQuat).y + floatY;
        if (wy < minHullY) minHullY = wy;
      }
      shadow.position.y = Math.min(-0.044, minHullY - 0.026);
      const liftRatio = (floatY + 0.0052) / 0.0104;
      const underFade = THREE.MathUtils.smoothstep(pitch, -0.95, -0.35);
      const tiltSoften = 1 - 0.35 * THREE.MathUtils.smoothstep(Math.abs(pitch), 0.22, 0.65);
      const yawStretch = 1 - 0.14 * Math.abs(Math.sin(yaw));
      shadow.scale.set((1 + liftRatio * 0.04) * yawStretch, 1, 1 + liftRatio * 0.04);
      const shadowOpacity = getShadowOpacity() * (1 - liftRatio * 0.16) * underFade * tiltSoften;
      shadow.material.opacity = shadowOpacity;
      shadow.visible = shadowOpacity > 0.002;

      let activePressedKey: SkillEntry | null = null;
      for (const [id, key] of switches) {
        const hoverTarget = id === active ? 1 : 0;
        const pressed = (heldTarget?.kind === 'skill' && heldTarget.id === id)
          || heldSkills.has(id)
          || pulseSkills.has(id);
        const pressTarget = pressed ? 1 : 0;
        if (pressed) activePressedKey = key;

        if (!hoverTarget && !pressTarget
          && !key.hover && !key.pressGlow && !key.lift && !key.velocity) {
          continue;
        }

        const hoverRate = hoverTarget > key.hover ? 32 : 18;
        const nextHover = reduced ? hoverTarget : THREE.MathUtils.damp(key.hover, hoverTarget, hoverRate, dt);
        key.hover = Math.abs(nextHover - hoverTarget) < 0.002 ? hoverTarget : nextHover;

        const pressRate = pressTarget > key.pressGlow ? 36 : 20;
        const nextPress = reduced ? pressTarget : THREE.MathUtils.damp(key.pressGlow, pressTarget, pressRate, dt);
        key.pressGlow = Math.abs(nextPress - pressTarget) < 0.002 ? pressTarget : nextPress;

        if (advanceSwitch(key, pressed, dt, reduced)
          || key.hover !== hoverTarget
          || key.pressGlow !== pressTarget) {
          moving = true;
        }

        key.cap.position.y = key.base - key.lift * travel;
        key.uniforms.uPress.value = key.lift;

        const wellBase = Math.max(key.hover * 0.38, key.pressGlow * 0.70);
        const wellOpacity = THREE.MathUtils.clamp(wellBase * (dark ? 1.0 : 0.96), 0, 0.72);
        key.guide.visible = wellOpacity > 0.003;
        key.guide.material.uniforms.uOpacity.value = wellOpacity;

        const cappedGain = Math.min(key.gain, 1.05);
        key.uniforms.uLogoGlow.value = Math.max(key.hover * 0.16, key.pressGlow * 0.36) * cappedGain;
        key.uniforms.uSubsurface.value = key.pressGlow * (key.white ? 0.002 : 0.004 * cappedGain);
      }

      const idleLegend = dark ? 0.14 : 0;
      activePassives.length = 0;
      for (const [code, key] of passiveKeys) {
        const pressed = (heldTarget?.kind === 'passive' && heldTarget.code === code)
          || heldPassives.has(code)
          || passivePulses.has(code);
        const glowTarget = pressed ? 1 : (code === hoveredPassive ? 0.52 : 0);

        if (!pressed && !glowTarget && !key.glow && !key.lift && !key.velocity) continue;

        const glowRate = glowTarget > key.glow ? 34 : 18;
        const nextGlow = reduced ? glowTarget : THREE.MathUtils.damp(key.glow, glowTarget, glowRate, dt);
        key.glow = Math.abs(nextGlow - glowTarget) < 0.002 ? glowTarget : nextGlow;

        if (advanceSwitch(key, pressed, dt, reduced) || key.glow !== glowTarget) {
          moving = true;
        }
        key.cap.position.y = key.base - key.lift * travel;
        key.uniforms.uPress.value = key.lift;
        key.uniforms.uLegendGlow.value = idleLegend + key.glow * (dark ? 0.95 : 0.72);
        if (key.glow > 0.004) activePassives.push(key);
      }

      if (activePassives.length > 0 || prevActivePassives > 0) {
        if (activePassives.length > 1) activePassives.sort((a, b) => b.glow - a.glow);
        for (let i = 0; i < passiveDiffPool.length; i++) {
          const diff = passiveDiffPool[i];
          const key = activePassives[i];
          if (key) {
            const quadW = key.w + 0.0035;
            const quadD = key.d + 0.0035;
            diff.visible = true;
            diff.position.set(key.cx, 0.008245, key.cz);
            diff.scale.set(quadW, 1, quadD);
            diff.material.uniforms.uCapHalf.value.set(key.w * 0.5, key.d * 0.5);
            diff.material.uniforms.uQuadHalf.value.set(quadW * 0.5, quadD * 0.5);
            diff.material.uniforms.uOpacity.value = THREE.MathUtils.clamp(key.glow * (dark ? 0.64 : 0.58), 0, 0.68);
          } else if (diff.visible) {
            diff.visible = false;
            diff.material.uniforms.uOpacity.value = 0;
          }
        }
        prevActivePassives = activePassives.length;
      }

      const updateKeyLight = (
        light: THREE.PointLight,
        strength: number,
        key: SkillEntry | null,
        dampRate: number,
        activeScale: number,
        idleScale: number,
      ) => {
        const target = key ? 1 : 0;
        const next = reduced ? target : THREE.MathUtils.damp(strength, target, dampRate, dt);
        const snapped = Math.abs(next - target) < 0.002 ? target : next;
        if (key) {
          light.color.copy(key.glowColor);
          light.position.set(key.cap.position.x, key.base + 0.0022, key.cap.position.z);
        }
        light.intensity = snapped * (key ? activeScale * key.gain : idleScale);
        if (snapped !== target) moving = true;
        return snapped;
      };

      const hoveredKey = active && switches.get(active) !== activePressedKey ? (switches.get(active) ?? null) : null;
      hoverLightStrength = updateKeyLight(hoverLight, hoverLightStrength, hoveredKey, 24, 0.00055, 0.0005);
      pressLightStrength = updateKeyLight(pressLight, pressLightStrength, activePressedKey, 28, 0.00095, 0.00085);

      if (updateLeds(dt, reduced, dark)) moving = true;

      return moving;
    }

    function hit(event: PointerEvent | MouseEvent): HitTarget | null {
      const box = canvas.getBoundingClientRect();
      if (!box.width || !box.height) return null;
      cursor.set(
        2 * (event.clientX - box.left) / box.width - 1,
        1 - 2 * (event.clientY - box.top) / box.height,
      );
      ray.setFromCamera(cursor, camera);
      const first = ray.intersectObjects(rayTargets, false)[0];
      return first ? hitTargets.get(first.object) ?? null : null;
    }

    function sameTarget(a: HitTarget | null, b: HitTarget | null): boolean {
      if (!a || !b || a.kind !== b.kind) return false;
      if (a.kind === 'magsafe') return true;
      return a.kind === 'skill' && b.kind === 'skill'
        ? a.id === b.id
        : a.kind === 'passive' && b.kind === 'passive' && a.code === b.code;
    }

    function releaseDrag() {
      if (drag?.captured) {
        try { canvas.releasePointerCapture(drag.pointerId); } catch {}
      }
      drag = null;
      heldTarget = null;
      canvas.style.cursor = 'grab';
      notify();
    }

    function resetPointer() {
      if (!drag?.moved) {
        releaseDrag();
        canvas.style.cursor = '';
      }
      setPointerTarget(null);
      wake();
    }

    canvas.addEventListener('pointerdown', (event) => {
      if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
      const target = hit(event);
      const now = performance.now();
      drag = {
        x: event.clientX,
        y: event.clientY,
        lastX: event.clientX,
        lastY: event.clientY,
        downTime: now,
        lastTime: now,
        target,
        moved: false,
        captured: false,
        pointerId: event.pointerId,
        pointerType: event.pointerType,
      };
      velYaw = 0;
      velPitch = 0;
      if (target) {
        heldTarget = target.kind === 'magsafe' ? null : target;
        setPointerTarget(target);
        notify();
      } else {
        wake();
      }
    }, { signal });

    canvas.addEventListener('pointermove', (event) => {
      if (!event.isPrimary) return;
      if (drag && event.pointerId === drag.pointerId) {
        const totalDx = event.clientX - drag.x;
        const totalDy = event.clientY - drag.y;
        if (!drag.moved) {
          const threshold = drag.pointerType === 'touch' ? 9 : 5;
          if (Math.hypot(totalDx, totalDy) < threshold) return;
          drag.moved = true;
          heldTarget = null;
          setPointerTarget(null);
          if (drag.pointerType !== 'touch') {
            try {
              canvas.setPointerCapture(event.pointerId);
              drag.captured = true;
            } catch {}
          }
          canvas.style.cursor = 'grabbing';
        }
        const now = performance.now();
        const dt = Math.max((now - drag.lastTime) / 1000, 0.008);
        const dx = event.clientX - drag.lastX;
        const dy = event.clientY - drag.lastY;
        drag.lastX = event.clientX;
        drag.lastY = event.clientY;
        drag.lastTime = now;

        const dYaw = dx * 0.0085;
        const dPitch = dy * 0.0072;
        velYaw = THREE.MathUtils.lerp(velYaw, dYaw / dt, 0.45);
        velPitch = THREE.MathUtils.lerp(velPitch, dPitch / dt, 0.45);
        setTarget(targetYaw + dYaw, targetPitch + dPitch);
        return;
      }

      if (event.pointerType === 'touch') return;
      const target = hit(event);
      canvas.style.cursor = target ? 'pointer' : 'grab';
      setPointerTarget(target);
    }, { signal });

    canvas.addEventListener('pointerup', (event) => {
      if (!event.isPrimary || !drag || event.pointerId !== drag.pointerId) return;
      const { moved, target, downTime } = drag;
      const heldMs = performance.now() - downTime;
      releaseDrag();
      if (!moved && target && sameTarget(target, hit(event))) {
        if (target.kind === 'magsafe') {
          const nextState = cycleMagSafe();
          const showLevel = batteryCharging && nextState === 'charging' ? batteryLevel : undefined;
          keyPress({ kind: 'magsafe', state: nextState, level: showLevel });
        } else {
          if (target.kind === 'passive' && target.code === 'CapsLock') {
            toggleCapsLock();
          } else if (target.kind === 'passive' && target.code === 'Escape') {
            resetView();
          } else {
            setTypingView();
          }
          keyPress(
            target.kind === 'skill'
              ? { kind: 'skill', id: target.id, capsLock: capsLockOn }
              : { kind: 'passive', code: target.code, capsLock: capsLockOn },
          );
          const remaining = minTapPulseMs - heldMs;
          if (remaining > 20) {
            if (target.kind === 'skill') press(target.id, remaining);
            else tap(target.code, Math.min(remaining, 90));
          }
        }
      } else if (moved && !motion.matches) {
        setTarget(
          targetYaw + THREE.MathUtils.clamp(velYaw * 0.14, -0.6, 0.6),
          targetPitch + THREE.MathUtils.clamp(velPitch * 0.1, -0.35, 0.35),
        );
      }
      if (event.pointerType !== 'touch') {
        const next = hit(event);
        canvas.style.cursor = next ? 'pointer' : 'grab';
        setPointerTarget(next);
      }
      notify();
    }, { signal });

    canvas.addEventListener('dblclick', (event) => {
      if (hit(event)) return;
      resetView();
    }, { signal });

    canvas.addEventListener('pointerleave', resetPointer, { signal });
    canvas.addEventListener('pointercancel', () => {
      releaseDrag();
      setPointerTarget(null);
    }, { signal });

    const onVisibility = () => { if (!document.hidden) wake(); };
    window.addEventListener('blur', () => { releaseDrag(); releaseAllHeld(); setPointerTarget(null); }, { signal });
    document.addEventListener('visibilitychange', onVisibility, { signal });
    preference.addEventListener('change', theme, { signal });
    motion.addEventListener('change', () => wake(), { signal });
    const observer = new MutationObserver(theme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    cleanups.push(
      () => observer.disconnect(),
      () => { for (const id of pulseSkills.values()) clearTimeout(id); pulseSkills.clear(); },
      () => { for (const id of passivePulses.values()) clearTimeout(id); passivePulses.clear(); },
    );

    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry?.isIntersecting ?? true;
      if (inView) wake();
    });
    visibility.observe(frame);
    cleanups.push(() => visibility.disconnect());

    function syncProjection(width: number, height: number) {
      if (!width || !height) return;
      let rightInset = 0;
      if (rail) {
        const frameRect = frame.getBoundingClientRect();
        const railRect = rail.getBoundingClientRect();
        const overlapsY = railRect.bottom > frameRect.top + 8 && railRect.top < frameRect.bottom - 8;
        const onRight = railRect.left > frameRect.left + frameRect.width * 0.5;
        if (overlapsY && onRight && railRect.width > 0) {
          rightInset = Math.max(0, Math.min(frameRect.right - railRect.left + 16, frameRect.width * 0.42));
        }
      }
      availXFraction = Math.max((width - rightInset) / width, 0.52);
      camera.aspect = width / height;
      if (rightInset > 1) {
        camera.setViewOffset(width, height, rightInset * 0.5, 0, width, height);
      } else {
        camera.clearViewOffset();
      }
      camera.updateProjectionMatrix();
      const centerX = (width - rightInset) * 0.5;
      const spanW = Math.max(width - rightInset - 28, 220);
      stage.style.setProperty('--macbook-center-x', `${centerX.toFixed(1)}px`);
      stage.style.setProperty('--macbook-span-w', `${spanW.toFixed(1)}px`);
    }

    function syncSize() {
      const width = frame.clientWidth;
      const height = frame.clientHeight;
      if (!width || !height) return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      renderer.setSize(width, height, false);
      syncProjection(width, height);
      placeCamera(Math.max(camDist, requiredDistance(pitch, yaw, lookY)), lookY);
    }

    theme();
    setCapsLock(false);
    setMagSafe('off');
    syncSize();
    placeCamera(requiredDistance(pitch, yaw, lookY), lookY);

    // Sync the MagSafe 3 charge indicator LED live with the user's real battery charging status
    // (amber-orange while actively charging, emerald green when plugged in & full, off when unplugged).
    const navWithBattery = navigator as NavigatorWithBattery;
    if (typeof navWithBattery.getBattery === 'function') {
      navWithBattery.getBattery().then((battery) => {
        if (signal.aborted || disposed) return;
        const syncBattery = () => {
          if (signal.aborted || disposed) return;
          batteryCharging = Boolean(battery.charging);
          batteryLevel = typeof battery.level === 'number' ? battery.level : undefined;
          if (!batteryCharging) {
            setMagSafe('off');
          } else if (battery.level < 0.995) {
            setMagSafe('charging');
          } else {
            setMagSafe('charged');
          }
        };
        syncBattery();
        battery.addEventListener('chargingchange', syncBattery, { signal });
        battery.addEventListener('levelchange', syncBattery, { signal });
      }).catch(() => {});
    }

    const resize = new ResizeObserver(() => {
      if (signal.aborted || paused) return;
      if (!frame.clientWidth || !frame.clientHeight) return;
      syncSize();
      wake();
    });
    resize.observe(frame);
    if (rail) resize.observe(rail);
    cleanups.push(
      () => resize.disconnect(),
      () => {
        stage.style.removeProperty('--macbook-center-x');
        stage.style.removeProperty('--macbook-span-w');
        stage.style.removeProperty('--macbook-screen-h');
        delete stage.dataset.capsLock;
        delete stage.dataset.magsafe;
      },
    );

    // Paint the first lit frame synchronously before signaling ready so the fade-in reveals a finished scene.
    tick(0);
    renderer.render(scene, camera);
    let innerFrame = 0;
    const outerFrame = requestAnimationFrame(() => {
      innerFrame = requestAnimationFrame(() => {
        if (!signal.aborted && !disposed) {
          ready();
          wake();
        }
      });
    });
    cleanups.push(() => {
      cancelAnimationFrame(outerFrame);
      cancelAnimationFrame(innerFrame);
    });

    return {
      preview,
      press,
      hold,
      tap,
      holdPassive,
      setCapsLock,
      releaseAllHeld,
      nudge,
      setTypingView,
      resetView,
      setPaused,
      dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
