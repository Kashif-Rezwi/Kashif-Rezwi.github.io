import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  FLUID_BASE_RADIUS,
  FLUID_BOX_ORIGIN,
  FLUID_NODE_COUNT,
  FLUID_ORB_RADIUS,
  ORB_FLUID_PATH,
  REST_FLUID_PATH,
  createCursorFluid,
  createCursorMotion,
  createFocusMotion,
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

test('portrait magnet drives seamless metaball handoff, interior inverting orb, and solid-cornflower escape launch', () => {
  const { pose, advance } = createCursorMotion(1160, 400, 0);

  // 1. Proximity attraction pulls fluid center inward with pure monochrome invert AND begins subtle dot growth (~12.6px).
  for (let i = 1; i <= 45; i++) {
    advance(1160, 400, i * frame, null, {
      mode: 'attract', pullX: -11, pullY: 0, rimX: 1120, rimY: 400,
      opacity: 1, targetRadius: FLUID_BASE_RADIUS, strokeOpacity: 1,
      dotOpacity: 1, dotScale: 1.08, escaped: false,
    });
  }
  assert.ok(pose.x < 1152 && pose.fluidActive, `expected inward magnetic pull, got x=${pose.x}`);
  near(pose.dotScale, 1.08, 0.02);

  // 1b. Exterior bridge keeps the inverting dot compact (~14.5px) right up to the portrait rim.
  for (let i = 46; i <= 75; i++) {
    advance(1120, 400, i * frame, null, {
      mode: 'bridge', pullX: -11, pullY: 0, rimX: 1120, rimY: 400,
      opacity: 0, targetRadius: 7.2, strokeOpacity: 0,
      dotOpacity: 1, dotScale: 1.2, escaped: false,
    });
  }
  assert.equal(pose.opacity, 0);
  assert.equal(pose.dotOpacity, 1);
  near(pose.dotScale, 1.2, 0.02);

  // 2. Deep merge starts from that ~14.4px radius and POPS with spring overshoot up to the 28px inverting orb.
  advance(1040, 400, 76 * frame, null, {
    mode: 'merged', pullX: 0, pullY: 0, rimX: 1120, rimY: 400,
    opacity: 1, targetRadius: FLUID_ORB_RADIUS, strokeOpacity: 1,
    dotOpacity: 0, dotScale: 1.2, escaped: false,
  });
  assert.ok(pose.radius > 7.2 && pose.radius < 10.5, `expected handoff start from ~7.2px radius, got ${pose.radius}`);
  let peakRadius = pose.radius;
  let moving = true;
  for (let i = 77; i <= 140; i++) {
    moving = advance(1040, 400, i * frame, null, {
      mode: 'merged', pullX: 0, pullY: 0, rimX: 1120, rimY: 400,
      opacity: 1, targetRadius: FLUID_ORB_RADIUS, strokeOpacity: 1,
      dotOpacity: 0, dotScale: 1.25, escaped: false,
    });
    if (pose.radius > peakRadius) peakRadius = pose.radius;
  }
  assert.ok(peakRadius > FLUID_ORB_RADIUS + 0.5, `expected radial pop overshoot past 14px, got ${peakRadius}`);
  assert.equal(pose.opacity, 1);
  assert.equal(pose.strokeOpacity, 1);
  assert.equal(pose.dotOpacity, 0);
  assert.equal(pose.fluidPath, ORB_FLUID_PATH);
  assert.equal(moving, false);

  // 3. Exit from merged back to exterior bridge deflates smoothly to ~14px before handing 1:1 back to dot.
  const bridgeMagnet = {
    mode: 'bridge', pullX: -11, pullY: 0, rimX: 1154, rimY: 400,
    opacity: 0, targetRadius: 7.2, strokeOpacity: 0,
    dotOpacity: 1, dotScale: 1.2, escaped: false,
  };
  advance(1165, 400, 141 * frame, null, bridgeMagnet);
  assert.equal(pose.opacity, 1);
  assert.ok(pose.strokeOpacity < 1 && pose.strokeOpacity > 0, `expected outline fade-out, got ${pose.strokeOpacity}`);
  for (let i = 142; i <= 185; i++) {
    advance(1165, 400, i * frame, null, bridgeMagnet);
  }
  assert.equal(pose.opacity, 0);
  assert.equal(pose.strokeOpacity, 0);
  assert.equal(pose.dotOpacity, 1);
  near(pose.dotScale, 1.2, 0.02);

  // 4. Escape spawns pure monochrome inverting fluid immediately at rimX and smoothly eases dot back to 12px.
  const preSnapX = pose.x;
  const escapedMoving = advance(1210, 400, 186 * frame, null, {
    mode: 'idle', pullX: 0, pullY: 0, rimX: 1154, rimY: 400,
    opacity: 1, targetRadius: FLUID_BASE_RADIUS, strokeOpacity: 1,
    dotOpacity: 1, dotScale: 1, escaped: true,
  });
  assert.equal(escapedMoving, true);
  assert.equal(pose.opacity, 1);
  assert.ok(pose.dotScale > 1.05, 'expected continuous dot ease back to 12px after escape');
  assert.ok(Math.abs(pose.x - preSnapX) < 15, `expected continuous launch from ${preSnapX}, got ${pose.x}`);
  for (let i = 187; i <= 290; i++) advance(1210, 400, i * frame, null);
  assert.equal(pose.dotOpacity, 1);
  assert.equal(pose.dotScale, 1);
  assert.equal(pose.fluidPath, REST_FLUID_PATH);
});

test('compactOrb shrinks outer fluid seamlessly to an inverting orb and blooms back cleanly on exit', () => {
  const pill = { cx: 320, cy: 520, width: 170, height: 42, magnetic: true, compactOrb: true };
  const { pose, advance } = createCursorMotion(200, 520, 0);
  advance(370, 520, frame, pill);
  assert.equal(pose.fluidActive, true);
  assert.equal(pose.opacity, 1);
  let moving = true;
  for (let i = 2; i <= 85; i++) moving = advance(370, 520, i * frame, pill);
  assert.equal(moving, false);
  assert.equal(pose.opacity, 1);
  assert.equal(pose.strokeOpacity, 1);
  assert.equal(pose.dotOpacity, 0);
  assert.equal(pose.dotScale, 0);
  assert.equal(pose.fluidPath, ORB_FLUID_PATH);
  near(pose.width, FLUID_ORB_RADIUS * 2, 0.05);
  near(pose.pullX, 3.5);
  const orbCoords = ORB_FLUID_PATH.match(/-?\d+\.\d+/g).map(Number);
  near(Math.hypot(orbCoords[0] - FLUID_BOX_ORIGIN, orbCoords[1] - FLUID_BOX_ORIGIN), FLUID_ORB_RADIUS, 0.05);
  // Entering wrapped from compactOrb starts at the orb width (28px) instead of snapping to 50px.
  const link = { cx: 480, cy: 520, width: 85, height: 42, magnetic: false };
  advance(480, 520, 86 * frame, link);
  assert.ok(pose.width < 46, `expected seamless launch from ~28px orb width, got ${pose.width}`);
  // Leaving wrapped into compactOrb launches smoothly without jumping back to 50px.
  for (let i = 87; i <= 150; i++) advance(480, 520, i * frame, link);
  advance(370, 520, 151 * frame, pill);
  assert.equal(pose.fluidActive, true);
  // Exiting compactOrb expands smoothly back to REST_FLUID_PATH while iris-opening the inverting dot.
  for (let i = 152; i <= 240; i++) advance(370, 520, i * frame, pill);
  const leaving = advance(395, 520, 241 * frame, null);
  assert.equal(leaving, true);
  assert.equal(pose.opacity, 1);
  assert.equal(pose.dotOpacity, 1);
  assert.ok(pose.dotScale > 0 && pose.dotScale < 1);
  for (let i = 242; i <= 330; i++) moving = advance(395, 520, i * frame, null);
  assert.equal(moving, false);
  assert.equal(pose.dotOpacity, 1);
  assert.equal(pose.dotScale, 1);
  assert.equal(pose.fluidPath, REST_FLUID_PATH);
});

test('beginTravel ignores short hops, swims like a curved living creature on distant re-entry, and docks cleanly', () => {
  const shortHop = createCursorMotion(500, 390, 0);
  shortHop.beginTravel(530, 390);
  assert.equal(shortHop.isTraveling(), false);

  const motion = createCursorMotion(84, 200, 0);
  const startX = 84;
  const startY = 200;
  const endX = 1160;
  const endY = 620;
  const dx = endX - startX;
  const dy = endY - startY;
  const chordLen = Math.hypot(dx, dy);

  motion.beginTravel(endX, endY);
  assert.equal(motion.isTraveling(), true);

  let travelFrames = 0;
  let maxSpread = 0;
  let maxLateral = 0;
  let moving = true;
  let t = 0;

  for (let i = 1; i <= 120 && moving; i++) {
    t = i * frame;
    moving = motion.advance(endX, endY, t, null);
    if (motion.isTraveling()) {
      travelFrames++;
      assert.equal(motion.pose.fluidActive, true);
      assert.equal(motion.pose.opacity, 1);
      assert.equal(motion.pose.dotOpacity, 1);
      maxSpread = Math.max(maxSpread, motion.pose.spread);
      const mid = motion.fluid.nodes[Math.floor(FLUID_NODE_COUNT / 2)];
      const cross = Math.abs((mid.x - startX) * dy - (mid.y - startY) * dx) / chordLen;
      maxLateral = Math.max(maxLateral, cross);
    }
    assert.ok(!motion.pose.fluidPath.includes('NaN') && !motion.pose.fluidPath.includes('Infinity'));
    const coords = motion.pose.fluidPath.match(/-?\d+\.\d+/g).map(Number);
    for (const c of coords) {
      assert.ok(c >= 0 && c <= FLUID_BOX_ORIGIN * 2, `contour coordinate ${c} out of SVG bounds`);
    }
    if (!motion.isTraveling()) break;
  }

  assert.equal(motion.isTraveling(), false);
  assert.ok(travelFrames >= 10 && travelFrames <= 60, `expected 10..60 swim frames, got ${travelFrames}`);
  assert.ok(maxSpread > 2, `expected fluid stretch during swim, got ${maxSpread}`);
  assert.ok(maxLateral > 1, `expected curved swim bend during travel, got ${maxLateral}`);

  let settling = true;
  for (let k = 1; k <= 80 && settling; k++) {
    settling = motion.advance(endX, endY, t + k * frame, null);
  }
  assert.equal(settling, false);
  near(motion.pose.x, endX, 0.05);
  near(motion.pose.y, endY, 0.05);
  assert.equal(motion.pose.fluidPath, REST_FLUID_PATH);

  // Wrapped button state releases seamlessly into living-creature swim when re-entering elsewhere.
  const fromWrapped = createCursorMotion(badge.cx, badge.cy, 0);
  for (let i = 1; i <= 50; i++) fromWrapped.advance(badge.cx, badge.cy, i * frame, badge);
  assert.equal(fromWrapped.pose.fluidActive, false);
  fromWrapped.beginTravel(120, 620);
  assert.equal(fromWrapped.isTraveling(), true);
  assert.equal(fromWrapped.advance(120, 620, 51 * frame, badge), true);
  assert.equal(fromWrapped.pose.fluidActive, true);

  // Frame-rate independence: 120 Hz travel completes in the same wall-clock budget.
  const hiRes = createCursorMotion(84, 200, 0);
  hiRes.beginTravel(1160, 620);
  const halfFrame = frame / 2;
  let elapsedMs = 0;
  for (let i = 1; i <= 180 && hiRes.isTraveling(); i++) {
    elapsedMs = i * halfFrame;
    hiRes.advance(1160, 620, elapsedMs, null);
  }
  assert.equal(hiRes.isTraveling(), false);
  assert.ok(elapsedMs >= 160 && elapsedMs <= 900, `expected 160..900 ms at 120 Hz, got ${elapsedMs}`);
});

test('createFocusMotion blooms right over the first focused target, glides elastically between stops, resets cleanly, and retracts', () => {
  const { pose, advance, reset } = createFocusMotion();
  assert.equal(advance(null, 0), false);
  assert.equal(pose.opacity, 0);

  const first = { cx: 420, cy: 140, width: 140, height: 36 };
  assert.equal(advance(first, frame), true);
  // First reveal blooms in place at target center rather than flying from (0, 0).
  near(pose.x, 420);
  near(pose.y, 140);
  assert.ok(pose.width > first.width && pose.width < first.width + 16);

  let moving = true;
  let t = frame;
  for (let i = 2; i <= 70 && moving; i++) {
    t = i * frame;
    moving = advance(first, t);
  }
  assert.equal(moving, false);
  assert.equal(pose.opacity, 1);
  near(pose.width, first.width + 16);
  near(pose.height, first.height + 16);
  near(pose.radius, 12);

  // Moving focus to another control glides smoothly across coordinates and size.
  const second = { cx: 880, cy: 520, width: 260, height: 48 };
  assert.equal(advance(second, t + frame), true);
  assert.ok(pose.x > 420 && pose.x < 880);
  assert.ok(pose.y > 140 && pose.y < 520);
  moving = true;
  for (let i = 2; i <= 80 && moving; i++) {
    moving = advance(second, t + i * frame);
  }
  assert.equal(moving, false);
  near(pose.x, 880);
  near(pose.y, 520);
  near(pose.width, 276);
  near(pose.height, 64);

  // Resetting during pointer suppression zeroes opacity so the next focus blooms in place instead of jumping from stale coords.
  reset();
  assert.equal(pose.opacity, 0);
  const third = { cx: 180, cy: 260, width: 120, height: 32 };
  assert.equal(advance(third, t + 90 * frame), true);
  near(pose.x, 180);
  near(pose.y, 260);

  // Clearing focus fades opacity back to 0 without losing position.
  for (let i = 91; i <= 140; i++) moving = advance(null, t + i * frame);
  assert.equal(moving, false);
  assert.equal(pose.opacity, 0);
});
