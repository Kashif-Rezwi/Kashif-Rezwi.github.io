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
  createReturnSwim,
  distanceToRect,
  elasticTail,
  projectToRectEdge,
  projectToViewportEdge,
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

test('portrait magnet pops inner dot into inverting orb right on contact, stays continuous into merged, and hands back seamlessly on escape', () => {
  const { pose, advance, seedPortraitOrb, beginTravel, isLeavingPortrait, isTraveling, hasTravelWaypoint, getGuide } =
    createCursorMotion(1160, 400, 0);

  // 1. Proximity attraction pulls fluid center inward with pure monochrome invert AND nudges dot subtly (~13px).
  for (let i = 1; i <= 45; i++) {
    advance(1160, 400, i * frame, null, {
      mode: 'attract', pullX: -11, pullY: 0, rimX: 1120, rimY: 400,
      targetRadius: FLUID_BASE_RADIUS, dotScale: 1.08, escaped: false,
    });
  }
  assert.ok(pose.x < 1152 && pose.fluidActive, `expected inward magnetic pull, got x=${pose.x}`);
  near(pose.dotScale, 1.08, 0.02);

  // 2. Contact ('bridge') pops the inner dot immediately from ~6.5px radius with elastic overshoot up to the 28px inverting orb.
  advance(1120, 400, 46 * frame, null, {
    mode: 'bridge', pullX: -9, pullY: 0, rimX: 1120, rimY: 400,
    targetRadius: FLUID_ORB_RADIUS, dotScale: 1.15, escaped: false,
  });
  assert.equal(pose.dotOpacity, 0);
  assert.ok(pose.radius > 6.4 && pose.radius < 10.5, `expected contact pop to launch from ~6.5px dot radius, got ${pose.radius}`);
  let peakRadius = pose.radius;
  let moving = true;
  for (let i = 47; i <= 110; i++) {
    moving = advance(1120, 400, i * frame, null, {
      mode: 'bridge', pullX: -9, pullY: 0, rimX: 1120, rimY: 400,
      targetRadius: FLUID_ORB_RADIUS, dotScale: 1.15, escaped: false,
    });
    if (pose.radius > peakRadius) peakRadius = pose.radius;
  }
  assert.ok(peakRadius > FLUID_ORB_RADIUS + 0.5, `expected radial pop overshoot past 14px on contact, got ${peakRadius}`);
  assert.equal(pose.strokeOpacity, 1);
  assert.equal(pose.fluidPath, ORB_FLUID_PATH);
  assert.equal(moving, false);

  // 3. Crossing deeper into 'merged' continues seamlessly with zero second pop or radius drop.
  advance(1040, 400, 111 * frame, null, {
    mode: 'merged', pullX: 0, pullY: 0, rimX: 1120, rimY: 400,
    targetRadius: FLUID_ORB_RADIUS, dotScale: 1.15, escaped: false,
  });
  near(pose.radius, FLUID_ORB_RADIUS, 0.1);
  assert.equal(pose.strokeOpacity, 1);

  // 4. Dragging out through 'bridge' keeps the 28px orb alive right up to escape snap-off.
  for (let i = 112; i <= 135; i++) {
    advance(1154, 400, i * frame, null, {
      mode: 'bridge', pullX: -4, pullY: 0, rimX: 1154, rimY: 400,
      targetRadius: FLUID_ORB_RADIUS, dotScale: 1.15, escaped: false,
    });
  }
  assert.equal(pose.dotOpacity, 0);
  near(pose.radius, FLUID_ORB_RADIUS, 0.15);

  // 5. Escape spawns 50px monochrome inverting fluid at rimX while handing the 28px orb to the center dot to deflate smoothly to 12px.
  const escapedMoving = advance(1210, 400, 136 * frame, null, {
    mode: 'idle', pullX: 0, pullY: 0, rimX: 1154, rimY: 400,
    targetRadius: FLUID_BASE_RADIUS, dotScale: 1, escaped: true,
  });
  assert.equal(escapedMoving, true);
  assert.equal(pose.dotOpacity, 1);
  assert.ok(pose.dotScale > 1.5, `expected dot handoff from 28px orb (~2.33 -> 1.0), got ${pose.dotScale}`);
  assert.ok(Math.abs(pose.x - 1154) < 15, `expected continuous launch from rimX 1154, got ${pose.x}`);
  for (let i = 137; i <= 240; i++) advance(1210, 400, i * frame, null);
  assert.equal(pose.dotOpacity, 1);
  assert.equal(pose.dotScale, 1);
  assert.equal(pose.fluidPath, REST_FLUID_PATH);

  // 6. Seeding portrait home orb starts settled at 28px and leaving portrait detaches cleanly before swimming across screen.
  seedPortraitOrb(1040, 380);
  assert.equal(pose.fluidPath, ORB_FLUID_PATH);
  assert.equal(pose.dotOpacity, 0);
  beginTravel(120, 200);
  assert.equal(isTraveling(), true);
  assert.equal(isLeavingPortrait(), true);
  advance(120, 200, 241 * frame, null, {
    mode: 'bridge', pullX: 0, pullY: 0, rimX: 900, rimY: 350,
    targetRadius: FLUID_ORB_RADIUS, dotScale: 1, escaped: false,
  });
  assert.equal(isLeavingPortrait(), true);
  assert.equal(pose.dotOpacity, 1);
  assert.ok(getGuide().x < 1040);
  advance(120, 200, 242 * frame, null, {
    mode: 'idle', pullX: 0, pullY: 0, rimX: 900, rimY: 350,
    targetRadius: FLUID_BASE_RADIUS, dotScale: 1, escaped: true,
  });
  assert.equal(isLeavingPortrait(), false);
  assert.equal(isTraveling(), true);
  near(pose.radius, FLUID_BASE_RADIUS, 0.5);

  // 7. Navbar lip detour from under the frosted glass dips below the navbar lip before climbing onto the navbar target.
  seedPortraitOrb(1140, 34);
  beginTravel(1200, 32, { x: 1084, y: 103 });
  assert.equal(hasTravelWaypoint(), true);
  let maxDipY = pose.y;
  let clearedWaypoint = false;
  for (let i = 243; i <= 340; i++) {
    advance(1200, 32, i * frame, null, {
      mode: 'merged', pullX: 0, pullY: 0, rimX: 1140, rimY: 103,
      targetRadius: FLUID_ORB_RADIUS, dotScale: 1, escaped: false,
    });
    if (pose.y > maxDipY) maxDipY = pose.y;
    if (!hasTravelWaypoint()) clearedWaypoint = true;
    if (!isTraveling()) break;
  }
  assert.ok(maxDipY >= 89, `expected lip detour to dip cleanly below navbar (>= 89px), got ${maxDipY}`);
  assert.equal(clearedWaypoint, true);
  assert.equal(isTraveling(), false);
  near(pose.x, 1200, 30);
  near(pose.y, 32, 30);
});

test('compactOrb contracts the outer border inward into the orb border while growing the inner dot seamlessly into the 28px inverting orb', () => {
  const pill = { cx: 320, cy: 520, width: 170, height: 42, magnetic: true, compactOrb: true };
  const { pose, advance } = createCursorMotion(200, 520, 0);
  advance(370, 520, frame, pill);
  assert.equal(pose.fluidActive, true);
  assert.equal(pose.dotOpacity, 0);
  // Frame 1: outer border contracts strictly inward (never pops outward beyond FLUID_BASE_RADIUS) while inner dot grows from ~6px.
  assert.ok(pose.radius >= 6 && pose.radius < 10.5, `expected inner dot to grow up from ~6px, got ${pose.radius}`);
  assert.ok(
    pose.convergeBorderRadius > FLUID_ORB_RADIUS && pose.convergeBorderRadius < FLUID_BASE_RADIUS,
    `expected outer border shrinking inward (< ${FLUID_BASE_RADIUS}), got ${pose.convergeBorderRadius}`,
  );
  assert.equal(pose.strokeOpacity, 0);
  let maxRadius = pose.radius;
  let maxBorder = pose.convergeBorderRadius;
  let moving = true;
  for (let i = 2; i <= 85; i++) {
    moving = advance(370, 520, i * frame, pill);
    if (pose.radius > maxRadius) maxRadius = pose.radius;
    if (pose.convergeBorderRadius > maxBorder) maxBorder = pose.convergeBorderRadius;
  }
  // No click-like outward pop: neither the converging border nor the growing dot overshoots outward.
  assert.ok(maxBorder < FLUID_BASE_RADIUS, `expected border never to expand past ${FLUID_BASE_RADIUS}, got ${maxBorder}`);
  assert.ok(maxRadius <= FLUID_ORB_RADIUS + 0.05, `expected smooth convergence to ${FLUID_ORB_RADIUS} without pop, got ${maxRadius}`);
  assert.equal(moving, false);
  assert.equal(pose.strokeOpacity, 1);
  assert.equal(pose.convergeBorderRadius, 0);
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
  // Leaving wrapped into compactOrb contracts the border inward and grows the dot from 12px without jumping back to 50px.
  for (let i = 87; i <= 150; i++) advance(480, 520, i * frame, link);
  advance(370, 520, 151 * frame, pill);
  assert.equal(pose.fluidActive, true);
  assert.ok(pose.radius < 12, `expected wrapped->compactOrb to grow from dot radius, got ${pose.radius}`);
  assert.ok(pose.convergeBorderRadius > FLUID_ORB_RADIUS && pose.convergeBorderRadius <= FLUID_BASE_RADIUS);
  // Exiting compactOrb expands smoothly back to REST_FLUID_PATH while iris-opening the inverting dot.
  for (let i = 152; i <= 240; i++) advance(370, 520, i * frame, pill);
  const leaving = advance(395, 520, 241 * frame, null);
  assert.equal(leaving, true);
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

test('projectToViewportEdge intersects rays toward off-screen portrait homes accurately on all edges', () => {
  // Portrait scrolled far above the viewport (e.g. user is on #skills or #contact).
  const top = projectToViewportEdge(480, 420, 1142, -1600, 1440, 900, 48);
  near(top.y, -48, 0.01);
  assert.ok(top.x > 480 && top.x < 1142, `expected top crossing along ray toward portrait, got x=${top.x}`);

  // Portrait below viewport.
  const bottom = projectToViewportEdge(500, 450, 900, 2450, 1440, 900, 64);
  near(bottom.y, 964, 0.01);
  assert.ok(bottom.x > 500 && bottom.x < 900);

  // Portrait already inside expanded bounds returns the exact target point unchanged.
  const inside = projectToViewportEdge(500, 450, 1140, 380, 1440, 900, 48);
  near(inside.x, 1140, 0.01);
  near(inside.y, 380, 0.01);
});

test('createReturnSwim dips around the navbar lip waypoint before heading up toward an off-screen portrait', () => {
  const swim = createReturnSwim();
  swim.start(1220, 32, 1140, -900, 0, { x: 1164, y: 111 });
  assert.equal(swim.hasWaypoint(), true);
  let maxDipY = 32;
  let reachedTop = false;
  for (let i = 1; i <= 90; i++) {
    const cur = swim.step(1180, -64, 1140, -900, 144, 46, false, i * frame);
    if (cur.vy > maxDipY) maxDipY = cur.vy;
    if (!cur.hasWaypoint && cur.vy <= -50) {
      reachedTop = true;
      break;
    }
  }
  assert.ok(maxDipY >= 101, `expected return swim to dip below navbar lip first, got maxDipY=${maxDipY}`);
  assert.equal(swim.hasWaypoint(), false);
  assert.equal(reachedTop, true);
});

test('beginTravel routes a portrait orb behind the navbar around the bottom lip before climbing onto the navbar', () => {
  const motion = createCursorMotion(1140, 35, 0);
  motion.seedPortraitOrb(1140, 35);
  motion.beginTravel(1220, 32, { x: 1084, y: 111 });
  assert.equal(motion.isTraveling(), true);
  assert.equal(motion.isLeavingPortrait(), true);
  assert.equal(motion.hasTravelWaypoint(), true);

  const mergedBias = {
    mode: 'merged',
    pullX: 0,
    pullY: 0,
    rimX: 1140,
    rimY: 35,
    escaped: false,
    targetRadius: FLUID_ORB_RADIUS,
    dotScale: 0,
  };
  let clearedAtY = 0;
  let maxDetourY = 35;
  let t = 0;
  for (let i = 1; i <= 120 && motion.isTraveling(); i++) {
    t = i * frame;
    const wasWay = motion.hasTravelWaypoint();
    motion.advance(1220, 32, t, null, motion.isLeavingPortrait() ? mergedBias : null);
    if (motion.pose.y > maxDetourY) maxDetourY = motion.pose.y;
    if (wasWay && !motion.hasTravelWaypoint()) {
      clearedAtY = motion.pose.y;
      assert.equal(motion.isLeavingPortrait(), false);
    }
  }
  assert.equal(motion.isTraveling(), false);
  assert.equal(motion.hasTravelWaypoint(), false);
  assert.ok(clearedAtY >= 99, `expected z-index flip only after clearing navbar lip (>= 99), got ${clearedAtY}`);
  assert.ok(maxDetourY >= 99, `expected lip detour depth >= 99, got ${maxDetourY}`);
  for (let k = 1; k <= 60; k++) motion.advance(1220, 32, t + k * frame, null, null);
  near(motion.pose.x, 1220, 0.5);
  near(motion.pose.y, 32, 0.5);
});

test('projectToRectEdge, distanceToRect, seedWrapped, and Focus Gooey jelly pulse behave cleanly', () => {
  const rightRim = projectToRectEdge(300, 200, 80, 24, 620, 200);
  near(rightRim.x, 380, 0.01);
  near(rightRim.y, 200, 0.01);
  const bottomRim = projectToRectEdge(300, 200, 80, 24, 320, 500);
  near(bottomRim.y, 224, 0.01);
  assert.ok(bottomRim.x > 300 && bottomRim.x < 320);

  near(distanceToRect(300, 200, 300, 200, 80, 24), 0);
  near(distanceToRect(380, 224, 300, 200, 80, 24), 0);
  near(distanceToRect(410, 200, 300, 200, 80, 24), 30);

  // Budding from Focus Gooey rim inflates smoothly from r=10 to FLUID_BASE_RADIUS and reaches target.
  const bud = createCursorMotion(380, 200, 0);
  bud.beginTravel(410, 200, undefined, 10, true);
  assert.equal(bud.isTraveling(), true);
  near(bud.pose.radius, 10, 0.01);
  let t = 0;
  for (let i = 1; i <= 80; i++) {
    t = i * frame;
    bud.advance(410, 200, t, null);
  }
  assert.equal(bud.isTraveling(), false);
  near(bud.pose.radius, FLUID_BASE_RADIUS, 0.2);
  near(bud.pose.x, 410, 0.5);

  // Direct handoff onto a focused control seeds the exact wrapped box without flashing fluid mode.
  const handoff = createCursorMotion(300, 200, 0);
  handoff.seedWrapped(300, 200, 156, 52, 12);
  assert.equal(handoff.pose.fluidActive, false);
  near(handoff.pose.width, 156);
  near(handoff.pose.height, 52);
  assert.equal(handoff.pose.dotOpacity, 0);
  handoff.seedFluid(340, 220, 10);
  assert.equal(handoff.pose.fluidActive, true);
  near(handoff.pose.x, 340);
  near(handoff.pose.y, 220);
  near(handoff.pose.radius, 10);

  // Focus Gooey absorption swell and budding recoil settle cleanly back to exact scale === 1.
  const fm = createFocusMotion();
  const box = { cx: 420, cy: 140, width: 140, height: 36 };
  for (let i = 1; i <= 70; i++) fm.advance(box, i * frame);
  near(fm.pose.scale, 1);
  fm.pulse(0.055);
  assert.ok(fm.pose.scale > 1.01, `expected positive swell on absorb, got ${fm.pose.scale}`);
  let moving = true;
  for (let i = 71; i <= 150 && moving; i++) moving = fm.advance(box, i * frame);
  assert.equal(moving, false);
  near(fm.pose.scale, 1);
  fm.pulse(-0.045);
  assert.ok(fm.pose.scale < 0.99, `expected recoil pinch on bud, got ${fm.pose.scale}`);
  moving = true;
  for (let i = 151; i <= 230 && moving; i++) moving = fm.advance(box, i * frame);
  assert.equal(moving, false);
  near(fm.pose.scale, 1);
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
