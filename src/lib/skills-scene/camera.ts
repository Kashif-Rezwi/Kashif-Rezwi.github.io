// Camera framing, hull-bound auto-distance, and screen-projection helpers for the 3D MacBook.
import * as THREE from 'three';

export const restPitch = 0.65;
export const typingPitch = 0;
export const minPitch = -1.15;
export const maxPitch = 0.85;
export const idleLookY = 0;
export const typingLookY = 0.025;

const lookZ = -0.004;
const baseDist = 0.73;
const fitMargin = 0.93;

// Extreme hull points (metres, in rig-local space with generous float/tilt padding)
// covering all 8 unibody corners + MagSafe 3 plug and visible faded cable envelope.
const hullPoints = [
  [-0.156, -0.014, -0.112], [0.156, -0.014, -0.112],
  [-0.156, 0.016, -0.112], [0.156, 0.016, -0.112],
  [-0.156, -0.014, 0.112], [0.156, -0.014, 0.112],
  [-0.156, 0.016, 0.112], [0.156, 0.016, 0.112],
  [-0.166, 0.008, -0.094], [-0.190, 0.008, -0.092],
  [-0.206, 0.007, -0.112], [-0.210, 0.006, -0.128],
].map(([x, y, z]) => new THREE.Vector3(x, y, z));

export function createCameraRig() {
  const lookTarget = new THREE.Vector3(0, idleLookY, lookZ);
  const camDir = new THREE.Vector3(0, 0.625, 0.545).normalize();
  const camera = new THREE.PerspectiveCamera(19.2, 1, 0.08, 4.0);
  const camRight = new THREE.Vector3(1, 0, 0);
  const camUp = new THREE.Vector3().crossVectors(camDir, camRight).normalize();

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
    const tanY = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
    const tanX = tanY * Math.max(camera.aspect, 0.5);
    setQuat(pitch, yaw, 0);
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

  function projectHingeY(pitch: number, yaw: number, frameHeight: number): number {
    setQuat(pitch, yaw, 0);
    hingeProj.set(0, 0.013, -0.110).applyQuaternion(fitQuat).project(camera);
    const hingeY = (1 - (hingeProj.y * 0.5 + 0.5)) * frameHeight;
    return Math.round(Math.max(52, Math.min(hingeY - 14, frameHeight * 0.52)));
  }

  function lowestHullY(pitch: number, yaw: number, roll: number, floatY: number): number {
    setQuat(pitch, yaw, roll);
    let minY = Infinity;
    for (const pt of hullPoints) {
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
