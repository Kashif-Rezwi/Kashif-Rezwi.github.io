import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCursorMotion, elasticTail } from '../src/components/interactive/elastic-motion.ts';

const frame = 1000 / 60;
const near = (value, expected) => assert.ok(Math.abs(value - expected) < 0.0001, `${value} ≠ ${expected}`);
const badge = { cx: 1307.4609375, cy: 37, width: 119.0625, height: 44, magnetic: true };

test('free motion follows the gap, stretches along it and falls asleep at the pointer', () => {
  const { pose, advance } = createCursorMotion(100, 100, 0);
  assert.equal(advance(100, 100, 0, null), false);
  assert.equal(advance(700, 900, frame, null), true);
  assert.ok(pose.x > 100 && pose.x < 700);
  near(pose.angle, Math.atan2(800, 600));
  near(pose.width, 92);
  near(pose.sx, 1.35);
  near(pose.sy, 0.3);
  let moving;
  let overshot = false;
  for (let i = 2; i <= 110; i++) {
    moving = advance(700, 900, i * frame, null);
    const s = Math.min(Math.hypot(700 - pose.x, 900 - pose.y) * 1.2 / 735, 0.35);
    near(pose.sx, 1 + s);
    near(pose.sy, 1 - 2 * s);
    if (pose.x > 700) overshot = true;
  }
  assert.ok(overshot);
  assert.equal(moving, false);
  assert.deepEqual([pose.x, pose.y, pose.width, pose.height, pose.radius], [700, 900, 50, 50, 25]);
});

test('magnetic wraps reproduce the measured badge and release without a residual offset', () => {
  const { pose, advance } = createCursorMotion(1354, 37, 0);
  advance(1354, 37, 0, badge);
  near(pose.pullX, 3);
  near(pose.width, 50 + (135.0625 - 50) * 0.2);
  for (let i = 1; i < 60; i++) advance(1354, 37, i * frame, badge);
  assert.equal(advance(1354, 37, 1000, badge), false);
  near(pose.x, 1325.045625);
  assert.deepEqual([pose.pullX, pose.width, pose.height, pose.radius, pose.angle], [12, 135.0625, 60, 12, 0]);
  const fixed = { ...badge, magnetic: false };
  for (let i = 61; i < 120; i++) advance(1354, 37, i * frame, fixed);
  near(pose.pullX, 0);
  near(pose.x, 1313.045625);
  assert.equal(elasticTail(0, 0.35), 1);
  assert.ok(elasticTail(0.175, 0.35) < 0);
  assert.equal(elasticTail(1, 0.35), 0);
});

test('geometry interpolation is refresh-rate independent and rapid reversals stay bounded', () => {
  const step = hz => {
    const { pose, advance } = createCursorMotion(0, 0, 0);
    advance(0, 0, 0, null);
    for (let i = 1; i <= hz / 20; i++) advance(1000, 0, i * 1000 / hz, null);
    const snapshot = [pose.x, pose.width];
    advance(-1000, -500, 50 + 1000 / hz, null);
    assert.ok(pose.angle < -Math.PI / 2 && pose.width <= 155 && pose.sy >= 0.3);
    return snapshot;
  };
  const low = step(60);
  const high = step(120);
  near(low[0], high[0]);
  near(low[1], high[1]);
});

test('leaving a wide wrapped control launches elastically from the wrapped center without snapping', () => {
  const wide = { cx: 300, cy: 500, width: 160, height: 44, magnetic: false };
  const { pose, advance } = createCursorMotion(376, 500, 0);
  for (let i = 0; i < 60; i++) advance(376, 500, i * frame, wide);
  const settledX = pose.x;
  assert.ok(settledX < 315, `expected wrapped center near button center, got ${settledX}`);
  const firstRelease = advance(386, 500, 60 * frame, null);
  assert.equal(firstRelease, true);
  assert.ok(pose.x - settledX < 15, `expected smooth elastic release, jumped ${pose.x - settledX}px`);
  assert.ok(pose.sx > 1 && pose.sy < 1);
  let moving = true;
  for (let i = 61; i <= 170; i++) moving = advance(386, 500, i * frame, null);
  assert.equal(moving, false);
  assert.deepEqual([pose.x, pose.y, pose.width, pose.height, pose.radius], [386, 500, 50, 50, 25]);

  // Releasing from the exact settled center finishes once geometry eases back, without a 1.5s tail.
  const centered = createCursorMotion(300, 500, 0);
  for (let i = 0; i < 60; i++) centered.advance(300, 500, i * frame, wide);
  let framesToSleep = 0;
  while (framesToSleep < 40 && centered.advance(300, 500, (60 + framesToSleep) * frame, null)) framesToSleep++;
  assert.ok(framesToSleep > 0 && framesToSleep < 30, `expected quick settle, took ${framesToSleep} frames`);
});

test('portrait magnet pulls outer blob in proximity, absorbs to opacity 0 on merge, and launches from rim on escape', () => {
  const { pose, advance } = createCursorMotion(1160, 400, 0);
  // Proximity pull biases outer blob inward toward portrait (left of pointer) and stretches along the pull.
  for (let i = 1; i <= 40; i++) {
    advance(1160, 400, i * frame, null, {
      mode: 'attract', pullX: -20, pullY: 0, rimX: 1120, rimY: 400, escaped: false,
    });
  }
  assert.ok(pose.x < 1150, `expected magnetic pull left of 1160, got ${pose.x}`);
  assert.ok(pose.sx > 1.02 && pose.opacity === 1);

  // Merge absorbs outer blob into rim until opacity reaches 0 and sleeps cleanly.
  let moving = true;
  for (let i = 41; i <= 70; i++) {
    moving = advance(1060, 400, i * frame, null, {
      mode: 'merged', pullX: 0, pullY: 0, rimX: 1120, rimY: 400, escaped: false,
    });
  }
  assert.equal(pose.opacity, 0);
  assert.equal(moving, false);

  // Escape spawns outer blob at the rim separation point and launches elastically onto the pointer.
  const escapedMoving = advance(1180, 400, 71 * frame, null, {
    mode: 'idle', pullX: 0, pullY: 0, rimX: 1140, rimY: 400, escaped: true,
  });
  assert.equal(escapedMoving, true);
  assert.equal(pose.opacity, 1);
  assert.ok(pose.x > 1138 && pose.x < 1152, `expected launch near rim 1140, got ${pose.x}`);
  assert.ok(pose.sx > 1 && pose.sy < 1);
});
