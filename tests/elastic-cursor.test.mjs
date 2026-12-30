import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  FLUID_BASE_RADIUS,
  FLUID_BOX_ORIGIN,
  FLUID_BOX_SIZE,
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
import {
  MACBOOK_REVEAL_APERTURE_PX,
  PORTRAIT_REVEAL_APERTURE_PX,
  REVEAL_CLOSE_LAG_PX,
  REVEAL_COLLAPSE_MS,
  REVEAL_CONTOUR_BOX_SIZE,
  REVEAL_CONTOUR_ORIGIN,
  REVEAL_DWELL_MAX_LAG_PX,
  REVEAL_DWELL_MS,
  REVEAL_MACBOOK_BASE_RADIUS,
  REVEAL_OPEN_MS,
  REVEAL_PORTRAIT_BASE_RADIUS,
  advanceCursorForFrame,
  collectOverlapRevealBounds,
  computeContourScreenBounds,
  createRevealController,
  formatContourStrokeWidth,
  formatContourSvgTransform,
  formatLocalContourSvgTransform,
  formatRoundedRectSvgPath,
  getActiveRevealSnapshot,
  getMagnetRevealEntry,
  hasRegisteredRevealSurfaces,
  mapContourPointToScreen,
  mapScreenToContourUv,
  onRevealClearRequest,
  pickOverlappingRevealSurface,
  registerRevealSurface,
  resolveRevealSurface,
  resolveRevealTargetScale,
  setRevealRuntime,
} from '../src/components/interactive/cursor-reveal.ts';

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

test('pill buttons wrap consistently with concentric capsule radii and hand back smoothly to fluid', () => {
  const pill = { cx: 320, cy: 520, width: 170, height: 42, radius: 29, magnetic: false };
  const { pose, advance } = createCursorMotion(200, 520, 0);
  let moving = true;
  for (let i = 1; i <= 85; i++) moving = advance(340, 520, i * frame, pill);
  assert.equal(moving, false);
  assert.equal(pose.fluidActive, false);
  assert.equal(pose.dotOpacity, 0);
  assert.equal(pose.dotScale, 0);
  assert.equal(pose.width, 186);
  assert.equal(pose.height, 58);
  assert.equal(pose.radius, 29);
  // Exiting the wrapped pill launches smoothly back to the full 50px fluid contour and iris-opens the dot.
  const leaving = advance(460, 520, 86 * frame, null);
  assert.equal(leaving, true);
  assert.equal(pose.fluidActive, true);
  assert.equal(pose.dotOpacity, 1);
  for (let i = 87; i <= 180; i++) moving = advance(460, 520, i * frame, null);
  assert.equal(moving, false);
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

function createMockElement(name, children = []) {
  const el = {
    name,
    isConnected: true,
    children: new Set(children),
    contains(other) {
      if (!other) return false;
      if (other === el) return true;
      for (const child of el.children) {
        if (child.contains(other)) return true;
      }
      return false;
    },
  };
  return el;
}

function applySvgTranslateScaleTranslate(transformAttr, px, py) {
  if (!transformAttr) return { x: px, y: py };
  const match = transformAttr.match(
    /^translate\((-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)\) scale\((-?\d+(?:\.\d+)?)\) translate\((-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)\)$/,
  );
  assert.ok(match, `unexpected SVG transform: ${transformAttr}`);
  const [, tx1, ty1, s, tx2, ty2] = match.map(Number);
  return {
    x: tx1 + s * (px + tx2),
    y: ty1 + s * (py + ty2),
  };
}

test('shared reveal contour constants and rim/mask/UV transforms stay mathematically identical', () => {
  assert.equal(REVEAL_CONTOUR_BOX_SIZE, FLUID_BOX_SIZE);
  assert.equal(REVEAL_CONTOUR_ORIGIN, FLUID_BOX_ORIGIN);
  assert.equal(REVEAL_PORTRAIT_BASE_RADIUS, FLUID_ORB_RADIUS);
  assert.equal(REVEAL_MACBOOK_BASE_RADIUS, FLUID_BASE_RADIUS);
  assert.equal(formatContourSvgTransform(1), '');
  assert.equal(formatContourStrokeWidth(1), '');

  const poseX = 912.4;
  const poseY = 388.6;
  const surfaceLeft = 740.25;
  const surfaceTop = 195.5;
  const scale = PORTRAIT_REVEAL_APERTURE_PX / (2 * FLUID_ORB_RADIUS);
  const rimTransform = formatContourSvgTransform(scale);
  const localTransform = formatLocalContourSvgTransform(poseX, poseY, surfaceLeft, surfaceTop, scale);
  const strokeWidth = parseFloat(formatContourStrokeWidth(scale));
  near(strokeWidth * scale, 2, 0.001);

  const samplePoints = [
    [130, 130],
    [144, 130],
    [116, 142.5],
    [152.3, 108.7],
    [101.2, 165.9],
  ];
  for (const [px, py] of samplePoints) {
    const direct = mapContourPointToScreen(px, py, poseX, poseY, scale);
    // Rim SVG box [0..260] is positioned by CSS translate3d(poseX, poseY) translate(-50%, -50%).
    const rimLocal = applySvgTranslateScaleTranslate(rimTransform, px, py);
    const rimScreenX = poseX - FLUID_BOX_ORIGIN + rimLocal.x;
    const rimScreenY = poseY - FLUID_BOX_ORIGIN + rimLocal.y;
    near(rimScreenX, direct.x, 0.01);
    near(rimScreenY, direct.y, 0.01);

    // Local consumer clipPath SVG is positioned at (surfaceLeft, surfaceTop).
    const maskLocal = applySvgTranslateScaleTranslate(localTransform, px, py);
    const maskScreenX = surfaceLeft + maskLocal.x;
    const maskScreenY = surfaceTop + maskLocal.y;
    near(maskScreenX, direct.x, 0.02);
    near(maskScreenY, direct.y, 0.02);

    // WebGL mask texture UV maps screen back into [0..1] local contour box.
    const uv = mapScreenToContourUv(direct.x, direct.y, poseX, poseY, scale);
    near(uv.u * FLUID_BOX_SIZE, px, 0.001);
    near(uv.v * FLUID_BOX_SIZE, py, 0.001);
  }

  const bounds = computeContourScreenBounds(
    { poseX, poseY, baseRadius: FLUID_BASE_RADIUS, scale: MACBOOK_REVEAL_APERTURE_PX / (2 * FLUID_BASE_RADIUS) },
    6,
  );
  near(bounds.width, MACBOOK_REVEAL_APERTURE_PX + 12, 0.01);
  near(bounds.height, MACBOOK_REVEAL_APERTURE_PX + 12, 0.01);
  near(bounds.left + bounds.width / 2, poseX, 0.01);
  near(bounds.top + bounds.height / 2, poseY, 0.01);
});

test('shared contour enforces deliberate dwell, tremor stability, fast-pass rejection, and 90 ms lag collapse', () => {
  const portraitEl = createMockElement('portrait-photo');
  const portraitFrames = [];
  const portraitClears = [];
  const portraitEntry = getMagnetRevealEntry({
    kind: 'portrait',
    element: portraitEl,
    canReveal: ctx => ctx.magnetMode === 'merged',
    onContour: snap => portraitFrames.push({ ...snap }),
    onClear: (reason, token) => portraitClears.push({ reason, token }),
  });
  const mergedBias = {
    mode: 'merged',
    pullX: 0,
    pullY: 0,
    rimX: 1000,
    rimY: 360,
    targetRadius: FLUID_ORB_RADIUS,
    dotScale: 0,
    escaped: false,
  };

  // 1. Fast pass across the portrait (lag >> 8 px): never opens an accidental reveal.
  const fastMotion = createCursorMotion(700, 360, 0);
  const fastReveal = createRevealController();
  for (let i = 1; i <= 18; i++) {
    const t = i * frame;
    const rawX = 700 + i * 32; // ~1920 px/s fast pass
    fastMotion.advance(rawX, 360, t, null, mergedBias);
    const out = fastReveal.step({
      time: t,
      rawX,
      rawY: 360,
      poseX: fastMotion.pose.x,
      poseY: fastMotion.pose.y,
      baseRadius: fastMotion.pose.radius,
      fluidPath: fastMotion.pose.fluidPath,
      intentAllowed: true,
      candidate: portraitEntry,
      hit: portraitEl,
      magnetMode: 'merged',
    });
    assert.equal(out.active, false);
    assert.equal(out.weight, 0);
    assert.equal(out.scale, 1);
  }
  assert.equal(portraitFrames.length, 0);
  assert.equal(portraitClears.length, 0);

  // 2. Deliberate hover + small hand tremor (<= 2.5 px) opens smoothly after 100 ms dwell + 140 ms ramp to 48 px, then sleeps.
  const slowMotion = createCursorMotion(1000, 360, 0);
  slowMotion.seedPortraitOrb(1000, 360);
  const reveal = createRevealController();
  let t = 0;
  for (let i = 0; i <= 5; i++) {
    t = i * frame; // 0..83.33 ms (< 100 ms dwell)
    const jitterX = 1000 + Math.sin(i * 1.9) * 1.8;
    const jitterY = 360 + Math.cos(i * 1.7) * 1.5;
    slowMotion.advance(jitterX, jitterY, t, null, mergedBias);
    const out = reveal.step({
      time: t,
      rawX: jitterX,
      rawY: jitterY,
      poseX: slowMotion.pose.x,
      poseY: slowMotion.pose.y,
      baseRadius: slowMotion.pose.radius,
      fluidPath: slowMotion.pose.fluidPath,
      intentAllowed: true,
      candidate: portraitEntry,
      hit: portraitEl,
      magnetMode: 'merged',
    });
    assert.equal(out.active, false, `must stay closed during dwell at t=${t.toFixed(1)}ms`);
    assert.equal(out.phase, 'dwell');
    assert.equal(out.needsFrame, true);
  }
  assert.equal(portraitFrames.length, 0);

  // Continue through dwell completion and 140 ms ramp, then let the 6-node spring settle completely.
  let openOut;
  for (let i = 6; i <= 50; i++) {
    t = i * frame;
    slowMotion.advance(1000, 360, t, null, mergedBias);
    openOut = reveal.step({
      time: t,
      rawX: 1000,
      rawY: 360,
      poseX: slowMotion.pose.x,
      poseY: slowMotion.pose.y,
      baseRadius: slowMotion.pose.radius,
      fluidPath: slowMotion.pose.fluidPath,
      intentAllowed: true,
      candidate: portraitEntry,
      hit: portraitEl,
      magnetMode: 'merged',
    });
  }
  assert.equal(openOut.active, true);
  assert.equal(openOut.phase, 'open');
  near(openOut.weight, 1, 0.001);
  near(openOut.scale, PORTRAIT_REVEAL_APERTURE_PX / (2 * FLUID_ORB_RADIUS), 0.001);
  assert.equal(openOut.needsFrame, false, 'settled open reveal must not keep rAF spinning');
  const settledSnap = reveal.getSnapshot(portraitEntry.token);
  assert.ok(settledSnap);
  assert.equal(settledSnap.fluidPath, ORB_FLUID_PATH);
  near(settledSnap.aperturePx, PORTRAIT_REVEAL_APERTURE_PX, 0.1);
  const settledPathVersion = settledSnap.pathVersion;

  // Additional stationary frame preserves pathVersion (zero redundant mask redraws).
  t += frame;
  slowMotion.advance(1000, 360, t, null, mergedBias);
  reveal.step({
    time: t,
    rawX: 1000,
    rawY: 360,
    poseX: slowMotion.pose.x,
    poseY: slowMotion.pose.y,
    baseRadius: slowMotion.pose.radius,
    fluidPath: slowMotion.pose.fluidPath,
    intentAllowed: true,
    candidate: portraitEntry,
    hit: portraitEl,
    magnetMode: 'merged',
  });
  assert.equal(reveal.getSnapshot(portraitEntry.token).pathVersion, settledPathVersion);

  // 3. Slow tracing within lag hysteresis (<= 16 px) keeps the reveal open smoothly.
  for (let i = 1; i <= 10; i++) {
    t += frame;
    const traceX = 1000 + i * 2.2; // ~132 px/s gentle trace
    slowMotion.advance(traceX, 360, t, null, mergedBias);
    const out = reveal.step({
      time: t,
      rawX: traceX,
      rawY: 360,
      poseX: slowMotion.pose.x,
      poseY: slowMotion.pose.y,
      baseRadius: slowMotion.pose.radius,
      fluidPath: slowMotion.pose.fluidPath,
      intentAllowed: true,
      candidate: portraitEntry,
      hit: portraitEl,
      magnetMode: 'merged',
    });
    assert.equal(out.active, true);
    assert.equal(out.phase, 'open');
  }

  // 4. Rapid flick (lag > 16 px) starts closing and collapses completely within ~90 ms with explicit onClear.
  let closedAtMs = -1;
  const flickStart = t;
  let flickX = 1022;
  for (let i = 1; i <= 10; i++) {
    t += frame;
    flickX += 40; // ~2400 px/s rapid flick
    slowMotion.advance(flickX, 360, t, null, mergedBias);
    const out = reveal.step({
      time: t,
      rawX: flickX,
      rawY: 360,
      poseX: slowMotion.pose.x,
      poseY: slowMotion.pose.y,
      baseRadius: slowMotion.pose.radius,
      fluidPath: slowMotion.pose.fluidPath,
      intentAllowed: true,
      candidate: portraitEntry,
      hit: portraitEl,
      magnetMode: 'merged',
    });
    if (!out.active) {
      closedAtMs = t - flickStart;
      break;
    }
    assert.equal(out.phase, 'closing');
  }
  assert.ok(closedAtMs > 0 && closedAtMs <= REVEAL_COLLAPSE_MS + frame * 1.5, `expected collapse within ~90ms, got ${closedAtMs}ms`);
  assert.deepEqual(portraitClears, [{ reason: 'disqualified', token: portraitEntry.token }]);
});

test('circular curved path keeps bending rim and local consumer masks registered within 0.02 CSS px', () => {
  const canvasEl = createMockElement('macbook-canvas');
  const snapshots = [];
  const reg = registerRevealSurface({
    kind: 'macbook',
    element: canvasEl,
    onContour: snap => snapshots.push({ ...snap }),
    onClear: () => {},
  });
  try {
    const entry = resolveRevealSurface(canvasEl, null);
    assert.ok(entry && entry.token === reg.token);
    const motion = createCursorMotion(640, 420, 0);
    const reveal = createRevealController();

    // Settle and open to full 76 px MacBook aperture.
    let t = 0;
    for (let i = 0; i <= 20; i++) {
      t = i * frame;
      motion.advance(640, 420, t, null);
      reveal.step({
        time: t,
        rawX: 640,
        rawY: 420,
        poseX: motion.pose.x,
        poseY: motion.pose.y,
        baseRadius: motion.pose.radius,
        fluidPath: motion.pose.fluidPath,
        intentAllowed: true,
        candidate: entry,
        hit: canvasEl,
        magnetMode: null,
      });
    }
    const openSnap = reveal.getSnapshot(reg.token);
    assert.ok(openSnap);
    near(openSnap.aperturePx, MACBOOK_REVEAL_APERTURE_PX, 0.1);

    // Replay a deliberate circular inspection trace (~132 px/s) so the 6-node fluid bends organically
    // while staying inside the 16 px lag cap, verifying exact rim == local clipPath == WebGL UV alignment.
    const surfaceLeft = 320.5;
    const surfaceTop = 210.25;
    const startVersions = openSnap.pathVersion;
    let bentFramesChecked = 0;
    let maxDriftPx = 0;
    for (let i = 1; i <= 48; i++) {
      t += frame;
      const angle = (i / 120) * Math.PI * 2;
      const rawX = 640 - 42 + 42 * Math.cos(angle);
      const rawY = 420 + 42 * Math.sin(angle);
      motion.advance(rawX, rawY, t, null);
      const out = reveal.step({
        time: t,
        rawX,
        rawY,
        poseX: motion.pose.x,
        poseY: motion.pose.y,
        baseRadius: motion.pose.radius,
        fluidPath: motion.pose.fluidPath,
        intentAllowed: true,
        candidate: entry,
        hit: canvasEl,
        magnetMode: null,
      });
      assert.equal(out.active, true);
      assert.equal(out.phase, 'open');
      assert.ok(motion.pose.x === snapshots.at(-1).poseX && motion.pose.y === snapshots.at(-1).poseY);
      const snap = snapshots.at(-1);
      assert.ok(snap.lagPx <= REVEAL_CLOSE_LAG_PX, `expected lag <= 16px during deliberate trace, got ${snap.lagPx}`);
      if (snap.fluidPath !== REST_FLUID_PATH) {
        bentFramesChecked++;
        const rimTransform = formatContourSvgTransform(snap.scale);
        const maskTransform = formatLocalContourSvgTransform(snap.poseX, snap.poseY, surfaceLeft, surfaceTop, snap.scale);
        const nums = snap.fluidPath.match(/-?\d+\.\d+/g).map(Number);
        for (let k = 0; k < nums.length; k += 2) {
          const px = nums[k];
          const py = nums[k + 1];
          const rimLocal = applySvgTranslateScaleTranslate(rimTransform, px, py);
          const rimX = snap.poseX - FLUID_BOX_ORIGIN + rimLocal.x;
          const rimY = snap.poseY - FLUID_BOX_ORIGIN + rimLocal.y;
          const maskLocal = applySvgTranslateScaleTranslate(maskTransform, px, py);
          const maskX = surfaceLeft + maskLocal.x;
          const maskY = surfaceTop + maskLocal.y;
          const drift = Math.hypot(rimX - maskX, rimY - maskY);
          if (drift > maxDriftPx) maxDriftPx = drift;
          const uv = mapScreenToContourUv(rimX, rimY, snap.poseX, snap.poseY, snap.scale);
          near(uv.u * FLUID_BOX_SIZE, px, 0.02);
          near(uv.v * FLUID_BOX_SIZE, py, 0.02);
        }
      }
    }
    assert.ok(bentFramesChecked >= 30, `expected curved fluid frames during circular trace, got ${bentFramesChecked}`);
    assert.ok(maxDriftPx < 0.02, `expected rim-to-mask drift < 0.02 CSS px, got ${maxDriftPx}`);
    assert.ok(snapshots.at(-1).pathVersion > startVersions, 'pathVersion must increment when fluid contour bends');

    // Whipping quickly around the same arc (~440 px/s, lag > 16 px) starts closing cleanly instead of trailing a detached scan.
    let collapsedOnWhip = false;
    for (let i = 1; i <= 14; i++) {
      t += frame;
      const angle = (48 / 120 + i / 36) * Math.PI * 2;
      const rawX = 640 - 42 + 42 * Math.cos(angle);
      const rawY = 420 + 42 * Math.sin(angle);
      motion.advance(rawX, rawY, t, null);
      const out = reveal.step({
        time: t,
        rawX,
        rawY,
        poseX: motion.pose.x,
        poseY: motion.pose.y,
        baseRadius: motion.pose.radius,
        fluidPath: motion.pose.fluidPath,
        intentAllowed: true,
        candidate: entry,
        hit: canvasEl,
        magnetMode: null,
      });
      if (!out.active) {
        collapsedOnWhip = true;
        break;
      }
    }
    assert.equal(collapsedOnWhip, true, 'high-speed circular whip must collapse reveal cleanly');
  } finally {
    reg.unregister();
  }
});

test('interrupted paths enforce a single active consumer, deterministic clears, token guards, and frame ordering', () => {
  const portraitEl = createMockElement('portrait-photo');
  const portraitImg = createMockElement('portrait-img');
  portraitEl.children.add(portraitImg);
  const canvasEl = createMockElement('macbook-canvas');
  const overlayEl = createMockElement('overlay-hud');

  const log = [];
  const activeSet = new Set();
  const makeSurface = (kind, element, extra = {}) => ({
    kind,
    element,
    onContour: snap => {
      activeSet.add(kind);
      assert.equal(activeSet.size, 1, `more than one active reveal consumer: ${[...activeSet].join(', ')}`);
      log.push(`${kind}:contour:${snap.phase}`);
    },
    onClear: (reason, token) => {
      activeSet.delete(kind);
      log.push(`${kind}:clear:${reason}:${token}`);
    },
    ...extra,
  });

  const portraitSurface = makeSurface('portrait', portraitEl);
  const macbookSurface = makeSurface('macbook', canvasEl);
  const regMac = registerRevealSurface(macbookSurface);
  const portraitEntry = getMagnetRevealEntry(portraitSurface);
  const clearRequests = [];
  const unsubClearReq = onRevealClearRequest((token, reason) => clearRequests.push({ token, reason }));

  try {
    assert.equal(hasRegisteredRevealSurfaces(), true);
    assert.equal(regMac.isCurrent(), true);
    assert.equal(resolveRevealSurface(portraitImg, portraitSurface)?.token, portraitEntry.token);
    assert.equal(resolveRevealSurface(canvasEl, portraitSurface)?.token, regMac.token);
    assert.equal(resolveRevealSurface(overlayEl, portraitSurface), null);

    const reveal = createRevealController();
    const openSurface = (entry, hit, baseR, startTime) => {
      let t = startTime;
      for (let i = 0; i <= 18; i++) {
        t = startTime + i * frame;
        reveal.step({
          time: t,
          rawX: 500,
          rawY: 360,
          poseX: 500,
          poseY: 360,
          baseRadius: baseR,
          fluidPath: baseR === FLUID_ORB_RADIUS ? ORB_FLUID_PATH : REST_FLUID_PATH,
          intentAllowed: true,
          candidate: entry,
          hit,
          magnetMode: entry.surface.kind === 'portrait' ? 'merged' : null,
        });
      }
      return t;
    };

    // 1. Open Portrait, then switch directly onto MacBook: Portrait receives explicit surface-switch clear first.
    let t = openSurface(portraitEntry, portraitImg, FLUID_ORB_RADIUS, 0);
    assert.equal(reveal.getActiveEntry()?.token, portraitEntry.token);
    const macEntry = resolveRevealSurface(canvasEl, portraitSurface);
    t = openSurface(macEntry, canvasEl, FLUID_BASE_RADIUS, t + frame);
    assert.equal(reveal.getActiveEntry()?.token, regMac.token);
    const portraitClearIdx = log.indexOf(`portrait:clear:surface-switch:${portraitEntry.token}`);
    const firstMacContourIdx = log.findIndex(item => item.startsWith('macbook:contour:'));
    assert.ok(portraitClearIdx >= 0 && firstMacContourIdx > portraitClearIdx, 'previous consumer must clear before next activates');

    // 2. Hard disqualification events clear deterministically once and never duplicate.
    for (const reason of [
      'pointerdown', 'cancel', 'capture-lost', 'blur', 'pagehide',
      'visibility', 'route', 'media', 'offscreen', 'hide', 'sleep', 'unmount',
    ]) {
      t = openSurface(macEntry, canvasEl, FLUID_BASE_RADIUS, t + frame);
      assert.equal(reveal.getSnapshot(regMac.token)?.weight, 1);
      log.length = 0;
      assert.equal(reveal.clear(reason), true);
      assert.equal(reveal.clear(reason), false);
      assert.deepEqual(log, [`macbook:clear:${reason}:${regMac.token}`]);
      assert.equal(reveal.getSnapshot(), null);
      assert.equal(activeSet.size, 0);
    }

    // 3. Consumer-initiated clear & unregister invalidate registration token cleanly.
    t = openSurface(macEntry, canvasEl, FLUID_BASE_RADIUS, t + frame);
    regMac.clear('offscreen');
    assert.deepEqual(clearRequests.at(-1), { token: regMac.token, reason: 'offscreen' });
    assert.equal(reveal.clearIfToken(portraitEntry.token, 'offscreen'), false);
    assert.equal(reveal.clearIfToken(regMac.token, 'offscreen'), true);
    assert.equal(regMac.isCurrent(), true);

    // 4. Runtime idempotent frame coordination & token-scoped snapshot reading.
    t = openSurface(macEntry, canvasEl, FLUID_BASE_RADIUS, t + frame);
    let advancedCount = 0;
    let lastTime = -1;
    const unsubRuntime = setRevealRuntime(
      frameTime => {
        if (frameTime === lastTime) return;
        lastTime = frameTime;
        advancedCount++;
      },
      token => reveal.getSnapshot(token),
    );
    try {
      advanceCursorForFrame(t + frame);
      advanceCursorForFrame(t + frame);
      assert.equal(advancedCount, 1, 'same-frame advanceCursorForFrame must be idempotent');
      assert.equal(getActiveRevealSnapshot(regMac.token)?.kind, 'macbook');
      assert.equal(getActiveRevealSnapshot(portraitEntry.token), null);
    } finally {
      unsubRuntime();
    }

    // 5. Faulty consumer throwing in onContour is isolated and cleared cleanly.
    const brokenEl = createMockElement('broken');
    const brokenClears = [];
    const brokenReg = registerRevealSurface({
      kind: 'macbook',
      element: brokenEl,
      onContour: () => { throw new Error('simulated shader fault'); },
      onClear: (reason, token) => brokenClears.push({ reason, token }),
    });
    const brokenEntry = resolveRevealSurface(brokenEl, null);
    try {
      const safeOut = openSurface(brokenEntry, brokenEl, FLUID_BASE_RADIUS, t + 100);
      assert.ok(safeOut >= 0);
      assert.equal(reveal.getSnapshot(), null);
      assert.ok(brokenClears.some(c => c.reason === 'surface-unavailable' && c.token === brokenReg.token));
    } finally {
      brokenReg.unregister();
    }
  } finally {
    unsubClearReq();
    regMac.unregister();
    assert.equal(regMac.isCurrent(), false);
    assert.equal(hasRegisteredRevealSurfaces(), false);
    assert.equal(REVEAL_DWELL_MS, 100);
    assert.equal(REVEAL_DWELL_MAX_LAG_PX, 8);
    assert.equal(REVEAL_OPEN_MS, 140);
  }
});

test('preserveCursorAppearance locks scale to 1 and wrapped box surfaces emit exact rounded-rect geometry', () => {
  assert.equal(
    resolveRevealTargetScale({ kind: 'portrait', targetAperturePx: 56, preserveCursorAppearance: true }),
    1,
  );
  const rectPath = formatRoundedRectSvgPath(24, 24, 64, 64, 12);
  assert.ok(rectPath.startsWith('M ') && rectPath.includes(' A 12.00 12.00 ') && rectPath.endsWith(' Z'));
  assert.equal(formatRoundedRectSvgPath(24, 24, 0, 64, 12), '');

  const avatarEl = createMockElement('avatar');
  const snaps = [];
  const reg = registerRevealSurface({
    kind: 'portrait',
    element: avatarEl,
    allowWhileWrapped: true,
    preserveCursorAppearance: true,
    revealOnOverlap: true,
    instantClip: true,
    getBounds: () => ({ left: 276, top: 396, right: 324, bottom: 444 }),
    onContour: snap => snaps.push({ ...snap }),
    onClear: () => {},
  });
  try {
    const entry = resolveRevealSurface(avatarEl, null);
    const bounds = [];
    const count = collectOverlapRevealBounds(bounds, null, 1440, 900);
    assert.equal(count, 1);
    // Unwrapped 49px fluid gooey hovering just below-right of avatar overlaps its bottom edge.
    assert.equal(pickOverlappingRevealSurface(bounds, count, 312, 434, 362, 484)?.token, reg.token);
    // Farther outside clears overlap cleanly.
    assert.equal(pickOverlappingRevealSurface(bounds, count, 400, 500, 450, 550), null);

    const reveal = createRevealController();
    // instantClip activates immediately on frame 0 with weight = 1 and scale = 1.
    const out = reveal.step({
      time: 0,
      rawX: 300,
      rawY: 420,
      poseX: 300,
      poseY: 420,
      baseRadius: FLUID_BASE_RADIUS,
      fluidPath: REST_FLUID_PATH,
      shape: 'box',
      boxWidth: 64,
      boxHeight: 64,
      boxRadius: 12,
      intentAllowed: true,
      candidate: entry,
      hit: avatarEl,
      magnetMode: null,
    });
    assert.equal(out.active, true);
    assert.equal(out.weight, 1);
    assert.equal(out.scale, 1);
    assert.equal(out.preserveCursorAppearance, true);
    const snap = snaps.at(-1);
    assert.equal(snap.shape, 'box');
    assert.equal(snap.boxWidth, 64);
    assert.equal(snap.boxHeight, 64);
    assert.equal(snap.boxRadius, 12);
    assert.equal(snap.scale, 1);

    // Clearing overlap on instantClip hides immediately with zero linger.
    const exitOut = reveal.step({
      time: frame,
      rawX: 420,
      rawY: 520,
      poseX: 420,
      poseY: 520,
      baseRadius: FLUID_BASE_RADIUS,
      fluidPath: REST_FLUID_PATH,
      shape: 'fluid',
      intentAllowed: true,
      candidate: null,
      hit: null,
      magnetMode: null,
    });
    assert.equal(exitOut.active, false);
    assert.equal(reveal.getSnapshot(), null);
  } finally {
    reg.unregister();
  }
});
