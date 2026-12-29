import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  FLUID_BASE_RADIUS,
  FLUID_BOX_ORIGIN,
  FLUID_NODE_COUNT,
  REST_FLUID_PATH,
  createCursorFluid,
  createCursorMotion,
  elasticTail,
} from '../src/components/interactive/elastic-motion.ts';

const frame = 1000 / 60;
const near = (value, expected, tol = 0.0001) => assert.ok(Math.abs(value - expected) < tol, `${value} ≠ ${expected}`);
const badge = { cx: 1307.4609375, cy: 37, width: 119.0625, height: 44, magnetic: true };

test('free fluid motion bends smoothly around circular curves, sloshes elastically, and settles to an exact circle', () => {
  const { pose, fluid, advance } = createCursorMotion(500, 390, 0);
  assert.equal(advance(500, 390, 0, null), false);
  assert.equal(pose.fluidPath, REST_FLUID_PATH);

  // Drive pointer along a circular arc (radius 110 px) and verify the 6-node spine genuinely bends!
  let maxBend = 0;
  for (let i = 1; i <= 28; i++) {
    const theta = -Math.PI / 2 + i * 0.16;
    const px = 500 + 110 * Math.cos(theta);
    const py = 500 + 110 * Math.sin(theta);
    assert.equal(advance(px, py, i * frame, null), true);
    assert.ok(pose.fluidPath.startsWith('M ') && pose.fluidPath.endsWith(' Z'));
    assert.ok(!pose.fluidPath.includes('NaN') && !pose.fluidPath.includes('Infinity'));

    // Measure perpendicular sagitta of mid-node off the chord from head (0) to tail (N-1).
    const head = fluid.nodes[0];
    const mid = fluid.nodes[2];
    const tail = fluid.nodes[FLUID_NODE_COUNT - 1];
    const chordX = tail.x - head.x;
    const chordY = tail.y - head.y;
    const chordLen = Math.hypot(chordX, chordY);
    if (chordLen > 12) {
      const bend = Math.abs((mid.x - head.x) * chordY - (mid.y - head.y) * chordX) / chordLen;
      if (bend > maxBend) maxBend = bend;
    }
  }
  assert.ok(maxBend > 4.5, `expected genuine curved bending during circular sweep (>4.5px sagitta), got ${maxBend.toFixed(2)}px`);

  // Stop abruptly and verify it settles smoothly back into the exact circular rest contour.
  const stopX = 500 + 110 * Math.cos(-Math.PI / 2 + 28 * 0.16);
  const stopY = 500 + 110 * Math.sin(-Math.PI / 2 + 28 * 0.16);
  let moving = true;
  for (let i = 29; i <= 150; i++) {
    moving = advance(stopX, stopY, i * frame, null);
  }
  assert.equal(moving, false);
  assert.equal(pose.fluidPath, REST_FLUID_PATH);
  near(pose.x, stopX, 0.01);
  near(pose.y, stopY, 0.01);
});

test('magnetic wraps reproduce the measured badge and release without a residual offset', () => {
  const { pose, advance } = createCursorMotion(1354, 37, 0);
  advance(1354, 37, 0, badge);
  assert.equal(pose.fluidActive, false);
  near(pose.pullX, 3);
  near(pose.width, 50 + (135.0625 - 50) * 0.2);
  for (let i = 1; i < 60; i++) advance(1354, 37, i * frame, badge);
  assert.equal(advance(1354, 37, 1000, badge), false);
  near(pose.x, 1325.045625);
  assert.deepEqual([pose.pullX, pose.width, pose.height, pose.radius], [12, 135.0625, 60, 12]);
  const fixed = { ...badge, magnetic: false };
  for (let i = 61; i < 120; i++) advance(1354, 37, i * frame, fixed);
  near(pose.pullX, 0);
  near(pose.x, 1313.045625);
  assert.equal(elasticTail(0, 0.35), 1);
  assert.ok(elasticTail(0.175, 0.35) < 0);
  assert.equal(elasticTail(1, 0.35), 0);
});

test('fluid physics stays refresh-rate independent and hairpin reversals remain bounded and valid', () => {
  const step = hz => {
    const fluid = createCursorFluid(0, 0);
    let snap;
    for (let i = 1; i <= hz / 10; i++) snap = fluid.step(140, 20, 1000 / hz);
    const snapshot = [snap.cx, snap.cy, snap.spread];
    // Sharp 180° hairpin reversal must stay valid, non-NaN, and inside the 260x260 local box.
    const rev = fluid.step(-120, -40, 1000 / hz);
    assert.ok(rev.path.startsWith('M ') && rev.path.endsWith(' Z') && !rev.path.includes('NaN'));
    const coords = rev.path.match(/-?\d+\.\d+/g).map(Number);
    for (const c of coords) {
      assert.ok(c >= 0 && c <= FLUID_BOX_ORIGIN * 2, `fluid coord ${c} escaped local box`);
    }
    return snapshot;
  };
  const low = step(60);
  const high = step(120);
  near(low[0], high[0], 0.5);
  near(low[1], high[1], 0.5);
  near(low[2], high[2], 0.5);

  // Rest circle path radius matches FLUID_BASE_RADIUS.
  const restCoords = REST_FLUID_PATH.match(/-?\d+\.\d+/g).map(Number);
  near(Math.hypot(restCoords[0] - FLUID_BOX_ORIGIN, restCoords[1] - FLUID_BOX_ORIGIN), FLUID_BASE_RADIUS, 0.05);
});

test('leaving a wide wrapped control launches fluidly from the wrapped center without snapping', () => {
  const wide = { cx: 300, cy: 500, width: 160, height: 44, magnetic: false };
  const { pose, advance } = createCursorMotion(376, 500, 0);
  for (let i = 0; i < 60; i++) advance(376, 500, i * frame, wide);
  const settledX = pose.x;
  assert.ok(settledX < 315, `expected wrapped center near button center, got ${settledX}`);
  const firstRelease = advance(386, 500, 60 * frame, null);
  assert.equal(firstRelease, true);
  assert.equal(pose.fluidActive, true);
  assert.ok(pose.x - settledX < 18, `expected smooth fluid launch, jumped ${pose.x - settledX}px`);
  assert.ok(pose.spread > 0);
  let moving = true;
  for (let i = 61; i <= 180; i++) moving = advance(386, 500, i * frame, null);
  assert.equal(moving, false);
  near(pose.x, 386, 0.01);
  near(pose.y, 500, 0.01);
});

test('portrait magnet drives seamless metaball handoff and solid-cornflower escape launch', () => {
  const { pose, advance } = createCursorMotion(1160, 400, 0);

  // 1. Proximity attraction pulls fluid center inward toward portrait.
  for (let i = 1; i <= 45; i++) {
    advance(1160, 400, i * frame, null, {
      mode: 'attract', pullX: -11, pullY: 0, rimX: 1120, rimY: 400,
      opacity: 1, tint: 0.3, dotOnAccent: false, escaped: false,
    });
  }
  assert.ok(pose.x < 1152 && pose.fluidActive, `expected inward magnetic pull, got x=${pose.x}`);

  // 2. Deep merge absorbs smoothly to opacity 0 and sleeps cleanly.
  let moving = true;
  for (let i = 46; i <= 80; i++) {
    moving = advance(1040, 400, i * frame, null, {
      mode: 'merged', pullX: 0, pullY: 0, rimX: 1120, rimY: 400,
      opacity: 0, tint: 1, dotOnAccent: false, escaped: false,
    });
  }
  assert.equal(pose.opacity, 0);
  assert.equal(moving, false);

  // 3. Bridge keeps z-90 outer hidden while SVG metaball owns the silhouette and pre-positions at droplet center.
  for (let i = 81; i <= 95; i++) {
    advance(1165, 400, i * frame, null, {
      mode: 'bridge', pullX: -11, pullY: 0, rimX: 1154, rimY: 400,
      opacity: 0, tint: 1, dotOnAccent: true, escaped: false,
    });
  }
  assert.equal(pose.opacity, 0);
  assert.equal(pose.tint, 1);

  // 4. Escape spawns solid cornflower fluid immediately at rimX and smoothly fades tint back to 0.
  const preSnapX = pose.x;
  const escapedMoving = advance(1210, 400, 96 * frame, null, {
    mode: 'idle', pullX: 0, pullY: 0, rimX: 1154, rimY: 400,
    opacity: 1, tint: 0, dotOnAccent: false, escaped: true,
  });
  assert.equal(escapedMoving, true);
  assert.equal(pose.opacity, 1);
  assert.equal(pose.tint, 1);
  assert.ok(Math.abs(pose.x - preSnapX) < 15, `expected continuous launch from ${preSnapX}, got ${pose.x}`);
  for (let i = 97; i <= 190; i++) advance(1210, 400, i * frame, null);
  assert.equal(pose.tint, 0);
  assert.equal(pose.fluidPath, REST_FLUID_PATH);
});
