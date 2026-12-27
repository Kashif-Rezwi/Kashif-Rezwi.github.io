// Native module loaded on demand by SkillDeck. Coordinates in the GLB are metres.
import { Component, createElement as h, useEffect } from 'react';
import { createRoot, extend, useFrame, useThree } from '@react-three/fiber';
import { Environment } from '@react-three/drei/core/Environment.js';
import { Lightformer } from '@react-three/drei/core/Lightformer.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  attachCableFade,
  attachPassiveBacklight,
  attachSkillBacklight,
  brandGain,
  createFloatingShadow,
  createKeyDiffuserMaterial,
  diffuserScale,
  isWhiteBrand,
  releaseObject,
  splitComponents,
} from './shaders.js';
import { advanceSwitch, travel } from './switch.js';

extend(THREE);

const panel = (position, scale, intensity) =>
  h(Lightformer, { position, scale, intensity, target: [0, 0, 0] });

function Studio({ rig, shadow, tick, connect }) {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => connect(invalidate), [connect, invalidate]);
  useFrame((_state, dt) => {
    if (tick(Math.min(dt, 0.05))) invalidate();
  });

  return h('group', null,
    h(Environment, { frames: 1, resolution: 256, background: false },
      h('color', { attach: 'background', args: ['#c6cad0'] }),
      panel([0.0, 5.2, -0.6], [7.8, 5.6, 1], 2.15),
      panel([1.6, 3.4, -4.6], [6.4, 1.1, 1], 2.2),
      panel([-4.4, 2.2, 0.8], [2.4, 4.4, 1], 1.25),
      panel([4.4, 2.0, 0.6], [2.2, 4.4, 1], 1.15),
      panel([0.0, 2.1, 4.6], [7.2, 2.4, 1], 1.55),
      panel([0, -3.6, 0.5], [7, 7, 1], 0.55)),
    h('hemisphereLight', { intensity: 0.68, color: '#ffffff', groundColor: '#aeb2b8' }),
    h('primitive', { object: rig, dispose: null }),
    h('primitive', { object: shadow, dispose: null }));
}

class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.fail(); }
  render() { return this.state.failed ? null : this.props.children; }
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
// Used to dynamically guarantee 0% canvas edge clipping at every 3D angle and aspect ratio.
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

function prepare(model, keys) {
  const passiveMesh = model.getObjectByName('Passive_keys');
  const keycapTemplate = passiveMesh.material;
  if (keycapTemplate.map) keycapTemplate.map.anisotropy = 4;

  const plug = model.getObjectByName('MagSafe_3_Plug');
  const cable = model.getObjectByName('MagSafe_3_Cable');
  const led = model.getObjectByName('MagSafe_3_LED');
  if (!plug || !cable || !led) {
    throw new Error('Missing expected MagSafe 3 geometry in Skills GLB');
  }

  const cableTemplate = cable.material;
  cable.material = cableTemplate.clone();
  attachCableFade(cable.material);
  cableTemplate.dispose();

  // Keep the MagSafe 3 charge indicator unmistakably green under ACES tone mapping.
  led.material.color.set('#0d4a18');
  led.material.emissive.set('#1ee048');
  led.material.emissiveIntensity = 1.45;

  // Dual localized keywell point lights (hover + momentary click/hold) with tight
  // 22 mm cutoff so soft brand spill bathes neighboring keycap skirts & anodized bridges
  // while NEVER reaching the trackpad glass or washing keycaps at grazing angles.
  const hoverLight = new THREE.PointLight('#ffffff', 0, 0.022, 2);
  hoverLight.position.set(0, 0.0102, -0.032);
  model.add(hoverLight);

  const pressLight = new THREE.PointLight('#ffffff', 0, 0.022, 2);
  pressLight.position.set(0, 0.0102, -0.032);
  model.add(pressLight);

  const templates = new Set([keycapTemplate]);
  const replacedTextures = new Set();
  const switches = new Map();
  const capSize = new THREE.Vector3();
  const guideSize = new THREE.Vector3();
  for (const skill of keys) {
    const cap = model.getObjectByName('Key_' + skill.letter);
    const guide = model.getObjectByName('Well_' + skill.letter);
    if (cap?.userData.skillId !== skill.id || !guide) {
      throw new Error(`Missing or mismatched logo on ${skill.letter}`);
    }
    templates.add(cap.material);
    templates.add(guide.material);
    if (guide.material.map) replacedTextures.add(guide.material.map);

    const brand = new THREE.Color(skill.brand);
    const white = isWhiteBrand(brand);
    const glowColor = white ? new THREE.Color('#eef4ff') : brand.clone();
    const lightThemeColor = white
      ? new THREE.Color('#e8f0ff')
      : brand.clone().offsetHSL(0, 0.08, -0.06);
    const gain = brandGain(brand);

    // Clone the matte keycap material so each skill key keeps its original logo colors and independent uniforms.
    cap.material = cap.material.clone();
    if (cap.material.map) cap.material.map.anisotropy = 4;
    cap.material.color.set('#ffffff');
    const uniforms = attachSkillBacklight(cap.material, glowColor);

    // Replace GLB texture plane material with our hollow-center analytic SDF perimeter diffuser
    // (zero polygonOffset, zero interior bleed through pressed caps at grazing angles).
    cap.geometry.computeBoundingBox();
    guide.geometry.computeBoundingBox();
    cap.geometry.boundingBox.getSize(capSize);
    guide.geometry.boundingBox.getSize(guideSize);
    const diffuser = createKeyDiffuserMaterial(glowColor);
    diffuser.uniforms.uCapHalf.value.set(capSize.x * 0.5, capSize.z * 0.5);
    diffuser.uniforms.uQuadHalf.value.set(guideSize.x * 0.5, guideSize.z * 0.5);
    guide.material = diffuser;
    guide.visible = false;
    guide.renderOrder = 1;

    switches.set(skill.id, {
      cap,
      guide,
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
  const passiveKeys = new Map();
  const passiveParts = splitComponents(passiveMesh.geometry);
  const rows = [];
  for (const part of passiveParts) {
    let row = rows.find((entry) => Math.abs(entry.cz - part.cz) < 0.0025);
    if (!row) {
      row = { cz: part.cz, items: [] };
      rows.push(row);
    }
    row.items.push(part);
  }
  rows.sort((a, b) => a.cz - b.cz);
  const passiveList = [];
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
      const entry = {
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
    texture.image?.close?.();
    texture.dispose();
  }

  // Split Touch_ID (Touch ID sensor pad + Caps Lock LED dot) and attach each piece to its keycap.
  let capsLed = null;
  const touchMesh = model.getObjectByName('Touch_ID');
  if (touchMesh) {
    const touchTemplate = touchMesh.material;
    const accents = splitComponents(touchMesh.geometry);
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
        material.emissive.set('#1ee048');
        material.emissiveIntensity = 0;
        capsLed = material;
      }
      nearest.cap.add(piece);
    }
    model.remove(touchMesh);
    touchMesh.geometry.dispose();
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

  const unibodyMesh = model.getObjectByName('Unibody');
  const trackpadMesh = model.getObjectByName('Trackpad_Glass');
  const glass = trackpadMesh.material;
  const metal = unibodyMesh.material;
  const well = model.getObjectByName('Keywell').material;
  const edge = model.getObjectByName('Polished_edges').material;
  const plugMetal = plug.material;
  const cableJacket = cable.material;
  const occluders = [unibodyMesh, trackpadMesh];

  function finish(dark) {
    isDarkTheme = dark;
    const palette = dark ? finishes.midnight : finishes.starlight;
    metal.color.set(palette.body);
    well.color.set(palette.well);
    edge.color.set(palette.rim);
    glass.color.set(palette.glass);
    plugMetal.color.set(palette.plug);
    cableJacket.color.set(palette.cable);
    baseShadowOpacity = palette.shadowOpacity;
    shadow.material.opacity = baseShadowOpacity;

    // Adapt diffuser blending per theme so pure backlit halos shine consistently on both
    // stealthy Midnight aluminum (additive glow) and bright Starlight aluminum (rich optical pool).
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
    // Mirror real MacBook Air ambient-light keyboard backlighting (subtle white legends in dark mode).
    const idleLegend = dark ? 0.14 : 0;
    for (const key of passiveKeys.values()) {
      if (!key.glow) key.uniforms.uLegendGlow.value = idleLegend;
    }
  }
  return {
    rig,
    shadow,
    occluders,
    switches,
    passiveKeys,
    passiveDiffPool,
    capsLed,
    hoverLight,
    pressLight,
    finish,
    isDark: () => isDarkTheme,
    getShadowOpacity: () => baseShadowOpacity,
  };
}

export async function mount(canvas, keys, { signal, change, transform, keyPress, ready, fail }) {
  const url = new URL('./headless-13.glb', import.meta.url);
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('Skills asset unavailable');
  const { scene: model } = await new GLTFLoader().parseAsync(await response.arrayBuffer(), '');
  if (signal.aborted) {
    releaseObject(model);
    signal.throwIfAborted();
  }

  // Camera direction matches the tilted typing perspective (pitch = 0); initial load
  // presents the MacBook flat top-down (restPitch) and smoothly tilts into typing view
  // when keys are typed. Distance and horizontal view offset adapt dynamically so the
  // chassis and fading MagSafe 3 cable never clip any canvas edge or the side stack rail.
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

  function placeCamera(dist, curLookY = lookY) {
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

  function requiredDistance(curPitch, curYaw, curLookY = lookY) {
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

  const root = createRoot(canvas);
  const cleanups = [];
  let shadowMesh = null;
  function dispose() {
    for (const stop of cleanups) stop();
    root.unmount();
    releaseObject(model);
    if (shadowMesh) releaseObject(shadowMesh);
  }

  try {
    const {
      rig, shadow, occluders, switches, passiveKeys, passiveDiffPool, capsLed,
      hoverLight, pressLight, finish, isDark, getShadowOpacity,
    } = prepare(model, keys);
    shadowMesh = shadow;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const preference = matchMedia('(prefers-color-scheme: dark)');
    const cursor = new THREE.Vector2();
    const ray = new THREE.Raycaster();

    // Index all 78 clickable keycaps (10 skill keys + 68 passive keys) alongside
    // chassis occluders so clicks on the underside or sidewalls never hit hidden keys.
    const rayTargets = [...occluders];
    const hitTargets = new Map();
    for (const [id, { cap }] of switches) {
      rayTargets.push(cap);
      hitTargets.set(cap, { kind: 'skill', id });
    }
    for (const [code, { cap }] of passiveKeys) {
      rayTargets.push(cap);
      hitTargets.set(cap, { kind: 'passive', code });
    }

    let wake = () => {};
    let pointerSkill = null, externalSkill = null;
    let hoveredPassive = null, heldTarget = null;
    const heldSkills = new Map();
    const pulseSkills = new Map();
    const heldPassives = new Set();
    const passivePulses = new Map();
    const activePassives = [];
    let prevActivePassives = 0;
    let capsLockOn = false;
    let lastActive = null, lastPressed = null, lastRotated = false;
    let hoverLightStrength = 0;
    let pressLightStrength = 0;

    // 3D orbit/tilt state: starts flat top-down (restPitch), glides to angled
    // perspective (typingPitch) when typing, and returns to restPitch on reset.
    let yaw = 0, pitch = restPitch;
    let targetYaw = 0, targetPitch = restPitch;
    let velYaw = 0, velPitch = 0;
    let floatTime = 0, floatMix = 1;
    let inView = true;
    let drag = null;

    function toggleCapsLock() {
      if (!capsLed) return;
      capsLockOn = !capsLockOn;
      capsLed.emissiveIntensity = capsLockOn ? 1.6 : 0;
    }

    function currentPressedSkill() {
      if (heldTarget?.kind === 'skill') return heldTarget.id;
      for (const id of heldSkills.keys()) return id;
      for (const id of pulseSkills.keys()) return id;
      return null;
    }

    function theme() {
      finish(getComputedStyle(document.documentElement).colorScheme === 'dark');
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
        transform?.(rotated);
      }
    }

    function preview(id) {
      if (id !== externalSkill) {
        externalSkill = id;
        notify();
      }
    }

    function setPointerTarget(target) {
      const nextSkill = target?.kind === 'skill' ? target.id : null;
      const nextPassive = target?.kind === 'passive' ? target.code : null;
      const changed = nextSkill !== pointerSkill || nextPassive !== hoveredPassive;
      pointerSkill = nextSkill;
      hoveredPassive = nextPassive;
      if (changed) notify();
    }

    // Momentary click/tap backlight pulse on a skill key (never locks on after release).
    function press(id, duration = 170) {
      if (!switches.has(id)) return;
      const existing = pulseSkills.get(id);
      if (existing) clearTimeout(existing);
      const tid = setTimeout(() => {
        pulseSkills.delete(id);
        notify();
      }, duration);
      pulseSkills.set(id, tid);
      notify();
    }

    // Hold / release a skill key (lights up while held; long holds release instantly,
    // quick taps complete a crisp 150 ms pulse and turn off — never locks).
    function hold(id, down) {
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

    function tap(code, duration = 110) {
      if (!passiveKeys.has(code)) return;
      const existing = passivePulses.get(code);
      if (existing) clearTimeout(existing);
      const id = setTimeout(() => {
        passivePulses.delete(code);
        wake();
      }, duration);
      passivePulses.set(code, id);
      if (code === 'CapsLock') toggleCapsLock();
      wake();
    }

    function holdPassive(code, down) {
      if (!passiveKeys.has(code)) return false;
      if (down) {
        const wasHeld = heldPassives.has(code);
        heldPassives.add(code);
        if (!wasHeld && code === 'CapsLock') toggleCapsLock();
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

    function setTarget(nextYaw, nextPitch) {
      targetYaw = nextYaw;
      targetPitch = THREE.MathUtils.clamp(nextPitch, minPitch, maxPitch);
      reportTransform();
      wake();
    }

    function nudge(dYaw, dPitch) {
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

    function tick(dt) {
      const reduced = motion.matches;
      const dark = isDark();
      const active = pointerSkill ?? externalSkill;
      let moving = false;

      // Update 3D orientation and vertical framing (crisp, responsive damping or instant under reduced motion).
      const nextYaw = reduced ? targetYaw : THREE.MathUtils.damp(yaw, targetYaw, 14, dt);
      const nextPitch = reduced ? targetPitch : THREE.MathUtils.damp(pitch, targetPitch, 14, dt);
      yaw = Math.abs(nextYaw - targetYaw) < 0.0005 ? targetYaw : nextYaw;
      pitch = Math.abs(nextPitch - targetPitch) < 0.0005 ? targetPitch : nextPitch;
      if (yaw !== targetYaw || pitch !== targetPitch) moving = true;

      const targetLookY = typingMode ? typingLookY : idleLookY;
      const nextLookY = reduced ? targetLookY : THREE.MathUtils.damp(lookY, targetLookY, 12, dt);
      lookY = Math.abs(nextLookY - targetLookY) < 0.0002 ? targetLookY : nextLookY;
      if (lookY !== targetLookY) moving = true;

      // Subtle zero-gravity floating animation when visible and motion is allowed.
      const shouldFloat = !reduced && inView && !document.hidden;
      const mixTarget = drag?.moved ? 0.25 : 1;
      floatMix = reduced ? 0 : THREE.MathUtils.damp(floatMix, mixTarget, 6, dt);
      let floatY = 0, floatPitch = 0, floatRoll = 0, floatYaw = 0;
      if (shouldFloat) {
        floatTime += dt;
        floatY = Math.sin(floatTime * 1.15) * 0.0052 * floatMix;
        floatPitch = Math.sin(floatTime * 0.78 + 0.5) * 0.017 * floatMix;
        floatRoll = Math.cos(floatTime * 0.62) * 0.015 * floatMix;
        floatYaw = Math.sin(floatTime * 0.48 + 1.2) * 0.012 * floatMix;
        moving = true;
      }

      rig.position.set(0, floatY, 0);
      rig.rotation.set(pitch + floatPitch, yaw + floatYaw, floatRoll);

      // Dynamically fit camera distance to current 3D orientation & viewport aspect:
      // pull out immediately when needed (zero single-frame clipping), glide back smoothly.
      const neededDist = requiredDistance(pitch, yaw, lookY);
      let nextDist = neededDist;
      if (!reduced && neededDist < camDist) {
        const damped = THREE.MathUtils.damp(camDist, neededDist, 11, dt);
        nextDist = Math.abs(damped - neededDist) < 0.0005 ? neededDist : damped;
        if (nextDist !== neededDist) moving = true;
      }
      placeCamera(nextDist, lookY);

      // Keep the Sky typing bubble centered in the open "screen" area directly above
      // the projected 3D MacBook hinge so it never overlaps the chassis on any viewport.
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

      // Ground the floating illusion with a breathing shadow strictly below the lowest
      // rotated 3D corner so it can never slice through the trackpad or palm rest.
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

      // Animate the 10 brand skill keys with pure borderless backlighting:
      // gentle glow on hover, consistent click/hold backlight ONLY while clicked or held.
      let activePressedKey = null;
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

      // Animate all 67 passive keyboard keys (0.95 mm scissor switch + backlit legends + Gaussian pool).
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

      // Smooth localized real-time brand spill on hovered and pressed skill keys.
      const updateKeyLight = (light, strength, key, dampRate, activeScale, idleScale) => {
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

      const hoveredKey = active && switches.get(active) !== activePressedKey ? switches.get(active) : null;
      hoverLightStrength = updateKeyLight(hoverLight, hoverLightStrength, hoveredKey, 24, 0.00055, 0.0005);
      pressLightStrength = updateKeyLight(pressLight, pressLightStrength, activePressedKey, 28, 0.00095, 0.00085);

      return moving;
    }

    function hit(event) {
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

    function sameTarget(a, b) {
      if (!a || !b || a.kind !== b.kind) return false;
      return a.kind === 'skill' ? a.id === b.id : a.code === b.code;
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

    function connect(invalidate) {
      wake = invalidate;
      wake();
      const frame = requestAnimationFrame(() => {
        if (!signal.aborted) ready();
      });
      return () => cancelAnimationFrame(frame);
    }

    // Support both crisp clicks on all 78 keys and free 3D drag/tilt/rotate while
    // keeping native page scrolling intact on touch devices.
    const listen = (event, fn) => canvas.addEventListener(event, fn, { signal });
    listen('pointerdown', (event) => {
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
        heldTarget = target;
        setPointerTarget(target);
        if (target.kind === 'passive' && target.code === 'CapsLock') toggleCapsLock();
        notify();
      } else {
        wake();
      }
    });

    listen('pointermove', (event) => {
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
    });

    listen('pointerup', (event) => {
      if (!event.isPrimary || !drag || event.pointerId !== drag.pointerId) return;
      const { moved, target, downTime } = drag;
      const heldMs = performance.now() - downTime;
      releaseDrag();
      if (!moved && target && sameTarget(target, hit(event))) {
        // Clicking any key transitions to typing view (Escape returns to top-down).
        if (target.kind === 'passive' && target.code === 'Escape') {
          resetView();
        } else {
          setTypingView();
        }
        keyPress?.(
          target.kind === 'skill'
            ? { kind: 'skill', id: target.id, capsLock: capsLockOn }
            : { kind: 'passive', code: target.code, capsLock: capsLockOn },
        );
        // Long hold releases immediately on pointerup; quick tap completes a crisp brief pulse then turns off.
        const remaining = minTapPulseMs - heldMs;
        if (remaining > 20) {
          if (target.kind === 'skill') press(target.id, remaining);
          else if (target.code !== 'CapsLock') tap(target.code, Math.min(remaining, 90));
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
    });

    listen('dblclick', (event) => {
      if (hit(event)) return;
      resetView();
    });

    listen('pointerleave', resetPointer);
    listen('pointercancel', () => {
      releaseDrag();
      setPointerTarget(null);
    });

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
    theme();

    // Observe the fixed-ratio frame and any side-docked stack rail inside the stage.
    const frame = canvas.parentElement;
    const stage = frame.closest('[data-skill-stage]') ?? frame;
    const rail = stage.querySelector('[data-skill-rail]');
    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry?.isIntersecting ?? true;
      if (inView) wake();
    });
    visibility.observe(frame);
    cleanups.push(() => visibility.disconnect());

    function syncProjection(width, height) {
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

    const size = () => ({ width: frame.clientWidth, height: frame.clientHeight, top: 0, left: 0 });
    const config = {
      camera, gl: { alpha: true, antialias: true, powerPreference: 'high-performance' },
      frameloop: 'demand', dpr: [1, 1.75],
    };
    const initial = size();
    if (initial.width && initial.height) {
      syncProjection(initial.width, initial.height);
      placeCamera(requiredDistance(pitch, yaw, lookY), lookY);
    }
    await root.configure({ ...config, size: initial });
    signal.throwIfAborted();
    const resize = new ResizeObserver(() => {
      if (signal.aborted) return;
      const next = size();
      if (next.width && next.height) {
        syncProjection(next.width, next.height);
        placeCamera(Math.max(camDist, requiredDistance(pitch, yaw, lookY)), lookY);
      }
      root.configure({ ...config, size: next }).then(() => wake(), fail);
    });
    resize.observe(frame);
    if (rail) resize.observe(rail);
    cleanups.push(
      () => resize.disconnect(),
      () => {
        stage.style.removeProperty('--macbook-center-x');
        stage.style.removeProperty('--macbook-span-w');
        stage.style.removeProperty('--macbook-screen-h');
      },
    );
    root.render(h(SceneBoundary, { fail }, h(Studio, { rig, shadow, tick, connect })));
    return { preview, press, hold, tap, holdPassive, releaseAllHeld, nudge, setTypingView, resetView, dispose };
  } catch (error) {
    dispose();
    throw error;
  }
}
