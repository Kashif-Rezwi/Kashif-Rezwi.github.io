// Camera framing, hull-bound auto-distance, and screen-projection helpers for the 3D MacBook.
import * as THREE from 'three';

import { baseDist, cameraElevation, fitDistance, hullPoints, idleLookY, lookZ, verticalFov } from './framing.ts';
export { restPitch, typingPitch, minPitch, maxPitch, idleLookY, typingLookY } from './framing.ts';

const hull = hullPoints.map(([x, y, z]) => new THREE.Vector3(x, y, z));

export function createCameraRig() {
  const lookTarget = new THREE.Vector3(0, idleLookY, lookZ);
  const camDir = new THREE.Vector3(0, Math.sin(cameraElevation), Math.cos(cameraElevation));
  const camera = new THREE.PerspectiveCamera(verticalFov, 1, 0.08, 4.0);
  const fitQuat = new THREE.Quaternion();
  const fitEuler = new THREE.Euler(0, 0, 0, 'XYZ');
  const fitVec = new THREE.Vector3();
  const hingeProj = new THREE.Vector3();

  let camDist = baseDist;
  let lastCamDist = -1;
  let lastLookY = Number.NaN;
  let qPitch = Number.NaN;
  let qYaw = Number.NaN;
  let qRoll = Number.NaN;

  function setQuat(pitch: number, yaw: number, roll = 0) {
    if (pitch === qPitch && yaw === qYaw && roll === qRoll) return;
    qPitch = pitch;
    qYaw = yaw;
    qRoll = roll;
    fitEuler.set(pitch, yaw, roll, 'XYZ');
    fitQuat.setFromEuler(fitEuler);
  }

  function place(dist: number, curLookY: number) {
    camDist = dist;
    if (dist === lastCamDist && curLookY === lastLookY) return;
    lastCamDist = dist;
    lastLookY = curLookY;
    lookTarget.set(0, curLookY, lookZ);
    camera.position.copy(camDir).multiplyScalar(dist).add(lookTarget);
    camera.lookAt(lookTarget);
    camera.updateMatrixWorld();
  }

  function setAspect(aspect: number) {
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }

  function requiredDistance(pitch: number, yaw: number, curLookY: number, typingMode: boolean): number {
    return fitDistance(camera.aspect, pitch, yaw, curLookY, typingMode);
  }

  function projectHingeY(pitch: number, yaw: number, frameHeight: number): number {
    setQuat(pitch, yaw, 0);
    hingeProj.set(0, 0.013, -0.110).applyQuaternion(fitQuat).project(camera);
    const hingeY = (1 - (hingeProj.y * 0.5 + 0.5)) * frameHeight;
    return Math.round(Math.max(52, Math.min(hingeY - 14, frameHeight * 0.52)));
  }

  function lowestHullY(pitch: number, yaw: number, roll: number, floatY: number): number {
    setQuat(pitch, yaw, roll);
    let minY = Infinity;
    for (const pt of hull) {
      const wy = fitVec.copy(pt).applyQuaternion(fitQuat).y + floatY;
      if (wy < minY) minY = wy;
    }
    return minY;
  }

  place(baseDist, idleLookY);

  return {
    camera,
    getDist: () => camDist,
    place,
    setAspect,
    requiredDistance,
    projectHingeY,
    lowestHullY,
  };
}
