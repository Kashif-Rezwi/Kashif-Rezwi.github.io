// Self-hosted, lazy-loaded pure Three.js renderer for the 3D Headless MacBook.
// Eliminates external CDNs, import maps, duplicate React, React Three Fiber, and Drei.
// Coordinates in the GLB are metres.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { advanceCursorForFrame } from '@/components/interactive/cursor-reveal';
import type { DeckKey, KeyId } from '@/data/skill-keys';
import { loadSkillInternals, shouldSkipPrewarm } from '@/lib/skill-renderer';
import {
  createCameraRig,
  idleLookY,
  maxPitch,
  minPitch,
  restPitch,
  typingLookY,
  typingPitch,
} from './camera';
import { createMacBookCutaway, type MacBookCutawayController } from './cutaway';
import {
  createStudioEnvironment,
  ledPalette,
  prepareScene,
  type PassiveEntry,
  type SkillEntry,
} from './setup';
import { releaseObject } from './shaders';
import { advanceSwitch, travel } from './switch';

type MagSafeState = 'off' | 'charging' | 'charged';

export type KeyPressEvent =
  | { kind: 'skill'; id: KeyId; capsLock: boolean }
  | { kind: 'passive'; code: string; capsLock: boolean }
  | { kind: 'magsafe'; state: MagSafeState };

export interface SceneControls {
  preview: (id: KeyId | null) => void;
  select: (id: KeyId | null) => void;
  press: (id: KeyId, duration?: number) => void;
  hold: (id: KeyId, down: boolean) => void;
  tap: (code: string, duration?: number) => void;
  holdPassive: (code: string, down: boolean) => void;
  setCapsLock: (on: boolean) => void;
  releaseAllHeld: () => void;
  nudge: (dYaw: number, dPitch: number) => void;
  setTypingView: () => void;
  resetView: () => void;
  setPaused: (paused: boolean) => void;
  dispose: () => void;
}

interface MountOptions {
  signal: AbortSignal;
  modelBytes: Promise<ArrayBuffer>;
  internalsUrl?: string;
  change: (active: KeyId | null, pressed: KeyId | null) => void;
  transform: (rotated: boolean) => void;
  keyPress: (event: KeyPressEvent) => void;
  fail: () => void;
}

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

const minTapPulseMs = 150;

function updateKeyLight(
  light: THREE.PointLight,
  strength: number,
  key: SkillEntry | null,
  dampRate: number,
  activeScale: number,
  idleScale: number,
  dt: number,
  reduced: boolean,
): { strength: number; moving: boolean } {
  const target = key ? 1 : 0;
  const next = reduced ? target : THREE.MathUtils.damp(strength, target, dampRate, dt);
  const snapped = Math.abs(next - target) < 0.002 ? target : next;
  if (key) {
    light.color.copy(key.glowColor);
    light.position.set(key.cap.position.x, key.base + 0.0022, key.cap.position.z);
  }
  light.intensity = snapped * (key ? activeScale * key.gain : idleScale);
  return { strength: snapped, moving: snapped !== target };
}

function sameTarget(a: HitTarget | null, b: HitTarget | null): boolean {
  if (!a || !b || a.kind !== b.kind) return false;
  if (a.kind === 'magsafe') return true;
  return a.kind === 'skill' && b.kind === 'skill'
    ? a.id === b.id
    : a.kind === 'passive' && b.kind === 'passive' && a.code === b.code;
}

export async function mount(
  canvas: HTMLCanvasElement,
  keys: DeckKey[],
  { signal, modelBytes, internalsUrl, change, transform, keyPress, fail }: MountOptions,
): Promise<SceneControls> {
  // Clone the cached ArrayBuffer so GLTFLoader never mutates or detaches the shared buffer.
  const bytes = (await modelBytes).slice(0);
  signal.throwIfAborted();
  const { scene: model } = await new GLTFLoader().parseAsync(bytes, '');
  if (signal.aborted) {
    releaseObject(model);
    signal.throwIfAborted();
  }

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
  } catch (error) {
    releaseObject(model);
    throw error;
  }
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  let envRT: THREE.WebGLRenderTarget;
  try {
    envRT = createStudioEnvironment(renderer);
  } catch (error) {
    releaseObject(model);
    renderer.dispose();
    throw error;
  }
  scene.environment = envRT.texture;
  scene.add(new THREE.HemisphereLight('#ffffff', '#aeb2b8', 0.68));

  const cameraRig = createCameraRig();
  const { camera } = cameraRig;

  let lastScreenH = -1;
  let typingMode = false;
  let lookY = idleLookY;

  const cleanups: Array<() => void> = [];
  let shadowMesh: THREE.Mesh | null = null;
  let cutaway: MacBookCutawayController | null = null;
  let rafId = 0;
  let disposed = false;

  function cancelFrame() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelFrame();
    cutaway?.dispose();
    cutaway = null;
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
      rig, shadow, occluders, inspectableSurfaces, cutawayMaterials, switches, passiveKeys, passiveDiffPool, capsLed, capsHalo,
      plug, led, ledMat, magsafeHalo, magsafeLight, hoverLight, pressLight, finish, isDark, getShadowOpacity,
    } = prepareScene(model, keys, renderer.capabilities.getMaxAnisotropy());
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
    let selectedSkill: KeyId | null = null;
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
    const frame = canvas.parentElement!;
    const initialFrameRect = frame.getBoundingClientRect();
    let inView =
      initialFrameRect.width > 0 &&
      initialFrameRect.height > 0 &&
      initialFrameRect.bottom > 0 &&
      initialFrameRect.top < window.innerHeight;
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

    const stage = (frame.closest('[data-skill-stage]') ?? frame) as HTMLElement;
    let frameWidth = 0;
    let frameHeight = 0;

    let lastPickX = Number.NaN;
    let lastPickY = Number.NaN;
    let lastPickObject: THREE.Object3D | null = null;
    let pickCacheValid = false;
    let cachedCanvasRect: DOMRect | null = null;

    function invalidateGeometryCache() {
      pickCacheValid = false;
      lastPickObject = null;
      cachedCanvasRect = null;
    }

    function getCanvasRect(): DOMRect {
      cachedCanvasRect ??= canvas.getBoundingClientRect();
      return cachedCanvasRect;
    }

    function pickFirstObject(clientX: number, clientY: number): THREE.Object3D | null {
      if (pickCacheValid && Math.abs(clientX - lastPickX) <= 0.5 && Math.abs(clientY - lastPickY) <= 0.5) {
        return lastPickObject;
      }
      const box = getCanvasRect();
      if (!box.width || !box.height) return null;
      cursor.set(
        2 * (clientX - box.left) / box.width - 1,
        1 - 2 * (clientY - box.top) / box.height,
      );
      ray.setFromCamera(cursor, camera);
      const first = ray.intersectObjects(rayTargets, false)[0]?.object ?? null;
      lastPickX = clientX;
      lastPickY = clientY;
      lastPickObject = first;
      pickCacheValid = true;
      return first;
    }

    function isInspectableAt(clientX: number, clientY: number): boolean {
      const obj = pickFirstObject(clientX, clientY);
      return obj !== null && inspectableSurfaces.has(obj);
    }

    function canDraw(): boolean {
      return !disposed && !paused && inView && !document.hidden;
    }

    function canAcceptPointerReveal(): boolean {
      return canDraw() && drag === null;
    }

    let inRenderFrame = false;
    let wakePending = false;

    function wake() {
      if (!canDraw() || rafId) return;
      if (inRenderFrame) {
        wakePending = true;
        return;
      }
      lastFrameTime = performance.now();
      rafId = requestAnimationFrame(renderFrame);
    }

    function renderFrame(now: number) {
      rafId = 0;
      if (!canDraw()) return;
      const dt = Math.min(Math.max((now - lastFrameTime) / 1000, 0), 0.05);
      lastFrameTime = now;
      inRenderFrame = true;
      wakePending = false;
      try {
        // Advance the rig first so contour eligibility and interior projection use its current pose.
        const keepRunning = tick(dt);
        advanceCursorForFrame(now);
        cutaway?.prepareFrame();
        try {
          renderer.render(scene, camera);
        } catch (renderError) {
          // If an optional cutaway shader/resource ever faults on draw, roll back ONLY the cutaway.
          if (cutaway?.recoverFromRenderError()) {
            renderer.render(scene, camera);
          } else {
            throw renderError;
          }
        }
        if ((keepRunning || wakePending) && canDraw() && !rafId) {
          rafId = requestAnimationFrame(renderFrame);
        }
      } catch {
        fail();
      } finally {
        inRenderFrame = false;
        wakePending = false;
      }
    }

    cutaway = createMacBookCutaway({
      renderer,
      mainScene: scene,
      mainModel: model,
      mainCamera: camera,
      canvas,
      getCanvasRect,
      stage,
      eligibleMaterials: cutawayMaterials,
      internalsUrl,
      loadInternals: loadSkillInternals,
      shouldSkipLoad: shouldSkipPrewarm,
      isInspectableAt,
      canRenderReveal: canDraw,
      canAcceptPointerReveal,
      onWake: wake,
    });

    function setCapsLock(on: boolean) {
      if (capsLockOn === on && stage.dataset.capsLock === String(on)) return;
      capsLockOn = on;
      stage.dataset.capsLock = String(on);
      ledsDirty = true;
      wake();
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
      const dark = getComputedStyle(document.documentElement).colorScheme === 'dark';
      finish(dark);
      cutaway?.setTheme(dark);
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

    function select(id: KeyId | null) {
      if (selectedSkill === id) return;
      selectedSkill = id;
      // Selection is independent of switch travel and camera orientation.
      for (const [keyId, key] of switches) {
        key.guide.material.uniforms.uSelected.value = keyId === id ? 1 : 0;
      }
      wake();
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
        if (heldSkills.has(id)) return;
        heldSkills.set(id, performance.now());
      } else {
        const downAt = heldSkills.get(id);
        if (downAt === undefined) return;
        heldSkills.delete(id);
        const remaining = minTapPulseMs - (performance.now() - downAt);
        if (remaining > 20) {
          press(id, remaining);
          return;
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

    function holdPassive(code: string, down: boolean) {
      if (!passiveKeys.has(code)) return;
      if (heldPassives.has(code) === down) return;
      if (down) heldPassives.add(code);
      else heldPassives.delete(code);
      wake();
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
        cancelFrame();
        cutaway?.clear('surface-unavailable');
        releaseDrag();
        releaseAllHeld();
        setPointerTarget(null);
      } else if (canDraw()) {
        syncSize();
        wake();
      }
    }

    function tick(dt: number): boolean {
      const reduced = motion.matches || document.documentElement.hasAttribute('data-motion-paused');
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
      rig.updateMatrixWorld(true);
      invalidateGeometryCache();

      const neededDist = cameraRig.requiredDistance(pitch, yaw, lookY, typingMode);
      let nextDist = neededDist;
      const curDist = cameraRig.getDist();
      if (!reduced && neededDist < curDist) {
        const damped = THREE.MathUtils.damp(curDist, neededDist, 11, dt);
        nextDist = Math.abs(damped - neededDist) < 0.0005 ? neededDist : damped;
        if (nextDist !== neededDist) moving = true;
      }
      cameraRig.place(nextDist, lookY);

      if (frameHeight > 0) {
        const screenH = cameraRig.projectHingeY(pitch, yaw, frameHeight);
        if (screenH !== lastScreenH) {
          lastScreenH = screenH;
          stage.style.setProperty('--macbook-screen-h', `${screenH}px`);
        }
      }

      const minHullY = cameraRig.lowestHullY(pitch + floatPitch, yaw + floatYaw, floatRoll, floatY);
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
        const hoverTarget = id === active ? 1 : id === selectedSkill ? 0.45 : 0;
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

        const wellBase = Math.max(key.hover * 0.48, key.pressGlow * 0.70);
        const wellOpacity = THREE.MathUtils.clamp(wellBase * (dark ? 1.0 : 0.96), 0, 0.72);
        key.guide.visible = id === selectedSkill || wellOpacity > 0.003;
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

      const hoveredKey = active && switches.get(active) !== activePressedKey ? (switches.get(active) ?? null) : null;
      const nextHoverLight = updateKeyLight(hoverLight, hoverLightStrength, hoveredKey, 24, 0.00055, 0.0005, dt, reduced);
      hoverLightStrength = nextHoverLight.strength;
      if (nextHoverLight.moving) moving = true;

      const nextPressLight = updateKeyLight(pressLight, pressLightStrength, activePressedKey, 28, 0.00095, 0.00085, dt, reduced);
      pressLightStrength = nextPressLight.strength;
      if (nextPressLight.moving) moving = true;

      if (updateLeds(dt, reduced, dark)) moving = true;

      return moving;
    }

    function hit(event: PointerEvent | MouseEvent): HitTarget | null {
      const obj = pickFirstObject(event.clientX, event.clientY);
      return obj ? hitTargets.get(obj) ?? null : null;
    }

    function releaseDrag() {
      const captured = drag?.captured ? drag.pointerId : null;
      drag = null;
      if (captured !== null) {
        try { canvas.releasePointerCapture(captured); } catch {}
      }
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
      cutaway?.clearPointer('pointerdown');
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
      if (event.pointerType === 'mouse' && !event.buttons && canAcceptPointerReveal()) {
        cutaway?.requestLoad();
      }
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
          keyPress({ kind: 'magsafe', state: nextState });
        } else {
          if (target.kind === 'passive' && target.code === 'CapsLock') {
            setCapsLock(!capsLockOn);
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
      } else {
        setPointerTarget(null);
      }
      notify();
    }, { signal });

    canvas.addEventListener('dblclick', (event) => {
      if (hit(event)) return;
      resetView();
    }, { signal });

    canvas.addEventListener('pointerleave', resetPointer, { signal });
    const cancelPointer = (event: PointerEvent) => {
      cutaway?.clearPointer(event.type === 'lostpointercapture' ? 'capture-lost' : 'cancel');
      if (drag?.pointerId !== event.pointerId) return;
      releaseDrag();
      setPointerTarget(null);
    };
    canvas.addEventListener('pointercancel', cancelPointer, { signal });
    canvas.addEventListener('lostpointercapture', cancelPointer, { signal });

    const onVisibility = () => {
      if (document.hidden) {
        // A hidden page may suspend rAF indefinitely. Drop pending work and resume
        // with a fresh frame rather than keeping a stale animation-frame handle.
        cancelFrame();
        cutaway?.clear('visibility');
      } else if (canDraw()) {
        syncSize();
        wake();
      }
    };
    window.addEventListener('scroll', invalidateGeometryCache, { passive: true, signal });
    window.addEventListener('resize', invalidateGeometryCache, { passive: true, signal });
    window.addEventListener('blur', () => {
      cutaway?.clear('blur');
      releaseDrag();
      releaseAllHeld();
      setPointerTarget(null);
    }, { signal });
    document.addEventListener('visibilitychange', onVisibility, { signal });
    preference.addEventListener('change', theme, { signal });
    motion.addEventListener('change', () => {
      if (motion.matches) cutaway?.clear('media');
      wake();
    }, { signal });
    window.addEventListener('portfolio-motion-change', wake, { signal });
    const observer = new MutationObserver(theme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    cleanups.push(
      () => observer.disconnect(),
      () => { for (const id of pulseSkills.values()) clearTimeout(id); pulseSkills.clear(); },
      () => { for (const id of passivePulses.values()) clearTimeout(id); passivePulses.clear(); },
    );

    const visibility = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      inView = entry?.isIntersecting ?? true;
      if (!inView) {
        cancelFrame();
        cutaway?.clear('offscreen');
      } else if (canDraw()) {
        syncSize();
        wake();
      }
    });
    visibility.observe(frame);
    cleanups.push(() => visibility.disconnect());

    function syncSize() {
      const width = frame.clientWidth;
      const height = frame.clientHeight;
      if (!width || !height) return;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75);
      if (renderer.getPixelRatio() !== pixelRatio) renderer.setPixelRatio(pixelRatio);
      if (frameWidth !== width || frameHeight !== height) {
        frameWidth = width;
        frameHeight = height;
        renderer.setSize(width, height, false);
        cameraRig.setAspect(width / height);
      }
      cameraRig.place(Math.max(cameraRig.getDist(), cameraRig.requiredDistance(pitch, yaw, lookY, typingMode)), lookY);
      invalidateGeometryCache();
    }

    theme();
    setCapsLock(false);
    setMagSafe('off');
    syncSize();
    if (!frameHeight) {
      cameraRig.place(cameraRig.requiredDistance(pitch, yaw, lookY, typingMode), lookY);
    }

    // Sync the MagSafe 3 charge indicator LED live with the user's real battery charging status
    // (amber-orange while actively charging, emerald green when plugged in & full, off when unplugged).
    const navWithBattery = navigator as NavigatorWithBattery;
    if (typeof navWithBattery.getBattery === 'function') {
      navWithBattery.getBattery().then((battery) => {
        if (signal.aborted || disposed) return;
        const syncBattery = () => {
          if (signal.aborted || disposed) return;
          if (!battery.charging) {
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
      if (signal.aborted || !canDraw()) return;
      syncSize();
      wake();
    });
    resize.observe(frame);
    cleanups.push(
      () => resize.disconnect(),
      () => {
        stage.style.removeProperty('--macbook-screen-h');
        delete stage.dataset.capsLock;
        delete stage.dataset.magsafe;
      },
    );

    // Submit one lit frame on near-viewport mount before returning controls.
    // Readiness must not depend on rAF, which browsers can suspend in hidden pages.
    // The visibility listener schedules a fresh draw when the page returns.
    tick(0);
    renderer.render(scene, camera);
    wake();

    return {
      preview,
      select,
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
