import { modelOffset } from './framing';
// Studio lightbox environment, hardware finishes/LED palettes, and GLB rig preparation
// for the 3D Headless MacBook Air scene.
import * as THREE from 'three';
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
  splitComponents,
  type PassiveBacklightUniforms,
  type SkillBacklightUniforms,
  type SplitPart,
} from './shaders';

// Official Apple MacBook Air (M3/M4) anodized aluminum finishes:
// - Dark theme: Midnight (deep stealthy blue-black anodized aluminum + matching well & MagSafe 3)
// - Light theme: Silver (neutral silver anodized aluminum + matching well & MagSafe 3)
const finishes = {
  midnight: {
    body: '#212d40',
    well: '#1c2637',
    rim: '#344763',
    glass: '#202c3e',
    plug: '#222f43',
    cable: '#2c3648',
    portMetal: '#262d38',
    shadowOpacity: 0.45,
  },
  silver: {
    body: '#d6d8da',
    well: '#c7c9cb',
    rim: '#eef0f2',
    glass: '#d2d4d7',
    plug: '#d6d8da',
    cable: '#e5e7eb',
    portMetal: '#555b63',
    shadowOpacity: 0.26,
  },
};

// Physically calibrated Apple hardware LED spectra:
// - Zero-blue fiery amber-orange (~602 nm) avoids ACES Filmic salmon/pink desaturation
// - Low-blue pure emerald (~526 nm) avoids cyan/mint clipping on dark & light themes
// - Theme-matched frosted translucent micro-lenses match Apple's unlit MagSafe 3 pinhole
export const ledPalette = {
  magsafeOff: { dark: new THREE.Color('#6b778a'), light: new THREE.Color('#eceff3') },
  capsOff: new THREE.Color('#23252a'),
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

// Passive key codes sorted top-to-bottom (row z) and left-to-right (column x).
const passiveRowCodes = [
  ['Escape', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12', 'TouchID'],
  ['Backquote', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit9', 'Digit0', 'Minus', 'Equal', 'Backspace'],
  ['Tab', 'KeyU', 'KeyI', 'KeyP', 'BracketLeft', 'BracketRight', 'Backslash'],
  ['CapsLock', 'KeyA', 'KeyS', 'KeyF', 'KeyH', 'KeyK', 'KeyL', 'Semicolon', 'Quote', 'Enter'],
  ['ShiftLeft', 'KeyV', 'KeyB', 'Comma', 'Period', 'Slash', 'ShiftRight'],
  ['ArrowUp'],
  ['Fn', 'ControlLeft', 'AltLeft', 'MetaLeft', 'Space', 'MetaRight', 'AltRight'],
  ['ArrowLeft', 'ArrowDown', 'ArrowRight'],
];

export interface SkillEntry {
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

export interface PassiveEntry {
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

// Bake the exact 6-panel studio lightbox environment map once via PMREMGenerator.
export function createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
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

  try {
    return pmrem.fromScene(envScene, 0, 0.1, 100);
  } finally {
    panelGeom.dispose();
    for (const mat of materials) mat.dispose();
    pmrem.dispose();
  }
}

function getMesh(root: THREE.Object3D, name: string): THREE.Mesh {
  const obj = root.getObjectByName(name);
  if (!(obj instanceof THREE.Mesh)) {
    throw new Error(`Missing expected mesh "${name}" in Skills GLB`);
  }
  return obj;
}

export function prepareScene(model: THREE.Group, keys: DeckKey[], maxAnisotropy: number) {
  const passiveMesh = getMesh(model, 'Passive_keys');
  const keycapTemplate = passiveMesh.material as THREE.MeshStandardMaterial;
  const anisotropy = Math.min(maxAnisotropy, 16);
  if (keycapTemplate.map) keycapTemplate.map.anisotropy = anisotropy;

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
  const magsafeHalo = createLedHalo(0.0044, 0.25);
  magsafeHalo.position.set(0, 0.000055, 0);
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
    if (capMat.map) capMat.map.anisotropy = anisotropy;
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

  // Split the merged Passive_keys geometry into 62 individually clickable keycaps.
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
  model.position.set(...modelOffset);
  rig.add(model);

  const shadow = createFloatingShadow();
  let baseShadowOpacity = finishes.midnight.shadowOpacity;
  let isDarkTheme = true;

  const unibodyMesh = getMesh(model, 'Unibody');
  const keywellMesh = getMesh(model, 'Keywell');
  const polishedEdgesMesh = getMesh(model, 'Polished_edges');
  const seamsMesh = getMesh(model, 'Seams');
  const trackpadMesh = getMesh(model, 'Trackpad_Glass');
  const glass = trackpadMesh.material as THREE.MeshStandardMaterial;
  const metal = unibodyMesh.material as THREE.MeshStandardMaterial;
  const well = keywellMesh.material as THREE.MeshStandardMaterial;
  const edge = polishedEdgesMesh.material as THREE.MeshStandardMaterial;
  const seamsMat = seamsMesh.material as THREE.MeshStandardMaterial;
  const plugMetal = plug.material as THREE.MeshStandardMaterial;
  const portInteriorObj = model.getObjectByName('Port_Interiors');
  const portMetal = portInteriorObj instanceof THREE.Mesh
    ? (portInteriorObj.material as THREE.MeshStandardMaterial)
    : null;
  const occluders: THREE.Object3D[] = [unibodyMesh, trackpadMesh];
  const inspectableSurfaces = new Set<THREE.Object3D>([unibodyMesh, keywellMesh, trackpadMesh]);
  const cutawayMaterials: Array<{
    material: THREE.MeshStandardMaterial;
    strength: number;
    preserveVar?: 'logoMask' | 'vLegendMask';
  }> = [
    { material: metal, strength: 0.94 },
    { material: edge, strength: 0.92 },
    { material: well, strength: 0.95 },
    { material: seamsMat, strength: 0.95 },
    { material: glass, strength: 0.94 },
  ];
  for (const { cap } of switches.values()) {
    inspectableSurfaces.add(cap);
    cutawayMaterials.push({
      material: cap.material as THREE.MeshStandardMaterial,
      strength: 0.84,
      preserveVar: 'logoMask',
    });
  }
  for (const { cap } of passiveKeys.values()) {
    inspectableSurfaces.add(cap);
    cutawayMaterials.push({
      material: cap.material as THREE.MeshStandardMaterial,
      strength: 0.84,
      preserveVar: 'vLegendMask',
    });
  }

  function finish(dark: boolean) {
    isDarkTheme = dark;
    const palette = dark ? finishes.midnight : finishes.silver;
    metal.color.set(palette.body);
    well.color.set(palette.well);
    edge.color.set(palette.rim);
    glass.color.set(palette.glass);
    plugMetal.color.set(palette.plug);
    cableMat.color.set(palette.cable);
    portMetal?.color.set(palette.portMetal);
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
    // MagSafe halo adapts blending to anodized finish (additive on dark Midnight, rich normal on Silver);
    // Caps Lock sits on a matte-black keycap in both themes, so it always uses additive optical bloom.
    magsafeHalo.material.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
    magsafeHalo.material.uniforms.uDarkMode.value = dark ? 1 : 0;
    magsafeHalo.material.needsUpdate = true;
  }

  return {
    rig,
    shadow,
    occluders,
    inspectableSurfaces,
    cutawayMaterials,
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
