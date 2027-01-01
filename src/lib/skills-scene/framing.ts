export const restPitch = 0.65;
export const typingPitch = 0;
export const minPitch = -1.15;
export const maxPitch = 0.85;
export const idleLookY = 0;
export const typingLookY = 0.025;

export const lookZ = -0.004;
export const baseDist = 0.73;
const fitMargin = 0.93;

// Extreme hull points (metres, in rig-local space with generous float/tilt padding)
// covering all 8 unibody corners + MagSafe 3 plug and visible faded cable envelope.
export const hullPoints = [
  [-0.156, -0.014, -0.112], [0.156, -0.014, -0.112],
  [-0.156, 0.016, -0.112], [0.156, 0.016, -0.112],
  [-0.156, -0.014, 0.112], [0.156, -0.014, 0.112],
  [-0.156, 0.016, 0.112], [0.156, 0.016, 0.112],
  [-0.166, 0.008, -0.094], [-0.190, 0.008, -0.092],
  [-0.206, 0.007, -0.112], [-0.210, 0.006, -0.128],
] as const;


export const verticalFov = 19.2;
export const cameraElevation = Math.atan2(0.625, 0.545);
export const posterWidth = 1280;
export const posterHeight = 905;
export const modelOffset = [0, -0.006, -0.004] as const;
const tanHalfFov = Math.tan(verticalFov * Math.PI / 360);
const up = Math.sin(cameraElevation);
const forward = Math.cos(cameraElevation);

// Project the same padded chassis and cable bounds without loading Three.js.
export function fitDistance(aspect: number, pitch: number, yaw: number, lookY: number, typing: boolean) {
  const tanX = tanHalfFov * Math.max(aspect, 0.5);
  const sinX = Math.sin(pitch), cosX = Math.cos(pitch);
  const sinY = Math.sin(yaw), cosY = Math.cos(yaw);
  let distance = baseDist;
  for (const [x, y, z] of hullPoints) {
    // XYZ Euler order applies yaw before pitch.
    const rx = x * cosY + z * sinY;
    const depth = z * cosY - x * sinY;
    const ry = y * cosX - depth * sinX - lookY;
    const rz = y * sinX + depth * cosX - lookZ;
    const height = ry * forward - rz * up;
    const along = ry * up + rz * forward;
    const margin = typing && height > 0 ? 0.62 : fitMargin;
    distance = Math.max(distance, along + Math.abs(rx) / (fitMargin * tanX),
      along + Math.abs(height) / (margin * tanHalfFov));
  }
  return distance;
}

// Map the atlas's X/Z plane onto the opening camera, including perspective.
// The deck height lies between the trackpad (8.46 mm) and key tops (9.48 mm).
export function posterTransform(width: number, height: number) {
  const distance = fitDistance(width / height, restPitch, 0, idleLookY, false);
  const focal = height / (2 * tanHalfFov);
  const angle = Math.PI / 2 - cameraElevation - restPitch;
  const y = modelOffset[1] + 0.0088;
  const z = modelOffset[2];
  const centerY = -y * Math.sin(angle) + z * Math.cos(angle) + idleLookY * forward - lookZ * up;
  const centerDepth = y * Math.cos(angle) + z * Math.sin(angle) - idleLookY * up - lookZ * forward;
  const scale = focal / (distance - centerDepth);
  return `perspective(${focal}px) translateY(${centerY * scale}px) rotateX(${angle}rad) scale(${scale * 0.3041 / posterWidth}, ${scale * 0.215 / posterHeight})`;
}
