import type { CursorMagnetBias } from './cursor-magnet';

// Fractions are specified per 60 Hz frame. Preserve the same response on faster displays.
const frameMs = 1000 / 60;
const fraction = (amount: number, frames: number) => 1 - (1 - amount) ** frames;
const limit = (value: number, max: number) => Math.max(-max, Math.min(value, max));

function approach(from: number, to: number, amount: number, epsilon = 0.1) {
  const next = from + (to - from) * amount;
  return Math.abs(to - next) < epsilon ? to : next;
}

// Remaining fraction of an amplitude-one elastic tween, including its overshoot.
export function elasticTail(progress: number, period: number) {
  return progress >= 1 ? 0 : 2 ** (-10 * progress) * Math.cos(2 * Math.PI * progress / period);
}

export interface CursorTarget {
  cx: number;
  cy: number;
  width: number;
  height: number;
  magnetic: boolean;
}

export function createCursorMotion(x: number, y: number, now: number) {
  const pose = {
    x, y, width: 50, height: 50, radius: 25, angle: 0, sx: 1, sy: 1, pullX: 0, pullY: 0, opacity: 1,
  };
  let freeX = x;
  let freeY = y;
  let startX = x;
  let startY = y;
  let lastTime = now - frameMs;
  let started = now - 1500;
  let wrapped = false;
  let merged = false;

  function advance(
    px: number,
    py: number,
    time: number,
    target: CursorTarget | null,
    magnet: CursorMagnetBias | null = null,
  ) {
    // After sleeping, start with one frame rather than interpolating across the idle gap.
    const elapsed = time - lastTime;
    const dt = elapsed > 50 ? frameMs : Math.max(elapsed, 0);
    const frames = dt / frameMs;
    lastTime = time;

    const ease = fraction(target ? 0.2 : 0.4, frames);
    let width = 50;
    let height = 50;
    let radius = 25;
    let moving: boolean;
    if (target) {
      x = px;
      y = py;
      wrapped = true;
      merged = false;
      pose.opacity = 1;
      const dx = x - target.cx;
      const dy = y - target.cy;
      const pull = fraction(0.25, frames);
      const restore = fraction(0.3, frames);
      const tx = target.magnetic ? limit(dx * 0.35, 12) : 0;
      const ty = target.magnetic ? limit(dy * 0.35, 12) : 0;
      pose.pullX = approach(pose.pullX, tx, pull);
      pose.pullY = approach(pose.pullY, ty, pull);
      const cx = target.cx + pose.pullX + limit(dx * 0.12, 10);
      const cy = target.cy + pose.pullY + limit(dy * 0.12, 10);
      pose.x = approach(pose.x, cx, ease);
      pose.y = approach(pose.y, cy, ease);
      pose.sx = approach(pose.sx, 1, restore, 0.001);
      pose.sy = approach(pose.sy, 1, restore, 0.001);
      pose.angle = 0;
      width = target.width + 16;
      height = target.height + 16;
      radius = 12;
      moving = pose.x !== cx || pose.y !== cy || pose.pullX !== tx || pose.pullY !== ty ||
        pose.sx !== 1 || pose.sy !== 1;
    } else if (magnet?.mode === 'merged') {
      // Absorb the outer blob cleanly into the portrait's rim so the face is never inverted.
      x = px;
      y = py;
      wrapped = false;
      merged = true;
      const absorb = fraction(0.34, frames);
      pose.x = approach(pose.x, magnet.rimX, absorb);
      pose.y = approach(pose.y, magnet.rimY, absorb);
      pose.sx = approach(pose.sx, 0.2, absorb, 0.005);
      pose.sy = approach(pose.sy, 0.2, absorb, 0.005);
      pose.opacity = approach(pose.opacity, 0, fraction(0.36, frames), 0.02);
      pose.angle = 0;
      moving = pose.opacity > 0;
    } else {
      const gx = magnet?.mode === 'attract' ? px + magnet.pullX : px;
      const gy = magnet?.mode === 'attract' ? py + magnet.pullY : py;
      pose.opacity = 1;
      // Coalesce all input since the previous paint into one retarget. On leaving a
      // wrapped control or snapping free from a merged portrait, launch from the boundary.
      if (merged || magnet?.escaped) {
        const ax = magnet ? magnet.rimX : pose.x;
        const ay = magnet ? magnet.rimY : pose.y;
        freeX = startX = ax;
        freeY = startY = ay;
        x = gx;
        y = gy;
        started = time - dt;
        merged = false;
        wrapped = false;
      } else if (wrapped) {
        freeX = startX = pose.x;
        freeY = startY = pose.y;
        x = gx;
        y = gy;
        started = Math.hypot(gx - pose.x, gy - pose.y) < 0.1 ? time - 1500 : time - dt;
        wrapped = false;
      } else if (x !== gx || y !== gy) {
        startX = freeX;
        startY = freeY;
        started = time - dt;
        x = gx;
        y = gy;
      }
      const tail = elasticTail((time - started) / 1500, 0.5);
      freeX = x + (startX - x) * tail;
      freeY = y + (startY - y) * tail;
      const biasX = magnet?.mode === 'attract' ? magnet.pullX * 1.6 : 0;
      const biasY = magnet?.mode === 'attract' ? magnet.pullY * 1.6 : 0;
      const dx = x - freeX + biasX;
      const dy = y - freeY + biasY;
      // Stretch depends on the remaining distance, independent of mouse polling rate.
      const stretch = Math.min(Math.hypot(dx, dy) * 1.2 / 735, 0.35);
      pose.x = freeX;
      pose.y = freeY;
      pose.angle = Math.atan2(dy, dx);
      pose.sx = 1 + stretch;
      pose.sy = 1 - 2 * stretch;
      width += 300 * stretch;
      moving = time - started < 1500;
    }

    pose.width = approach(pose.width, width, ease);
    pose.height = approach(pose.height, height, ease);
    pose.radius = approach(pose.radius, radius, ease);
    if (merged && pose.opacity === 0) return false;
    return moving || pose.width !== width || pose.height !== height || pose.radius !== radius;
  }

  return { pose, advance };
}
